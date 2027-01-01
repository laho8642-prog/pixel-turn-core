import { CONFIG } from "../core/config.js";
import { BATTLE_EVENTS } from "../core/event_bus.js";
import { SKILLS } from "../data/skills.js";
import { STATUSES } from "../data/statuses.js";
import { BOSS_UNIT, MAIN_UNIT, SUPPORT_UNITS } from "../data/units.js";
import { applyBreakDamage, canApplyControl, recoverBreakIfNeeded } from "./break_system.js";
import {
  adjustAvOnSpeedChange,
  advanceToNextActor,
  calcBaseAv,
  createInterruptQueue,
  getEffectiveSpd,
  peekOrder,
  resetActorAv,
} from "./turn_queue.js";

export const PHASE = Object.freeze({
  PLAYER_TURN: "player_turn",
  RESOLVING: "resolving",
  WIN: "win",
  LOSE: "lose",
});

// DURATION.ult rút gọn vì nhịp nổ + bảng dame đã giữ trong cutscene trước khi engine đếm tiếp
const DURATION = Object.freeze({ main: 0.55, boss: 0.6, sp: 0.45, ult: 0.38 });

function toStatusDetails(statusMap) {
  return Object.entries(statusMap || {}).map(([id, entry]) => ({
    id,
    turns: Number.isFinite(entry?.remaining) ? entry.remaining : 0,
  }));
}

export function createBattleEngine({
  bus,
  rng = Math.random,
  mainDef = MAIN_UNIT,
  bossDef = BOSS_UNIT,
  supportDefs = SUPPORT_UNITS,
} = {}) {
  let activeMainDef = mainDef;
  let activeBossDef = bossDef;
  let activeSupportDefs = Array.isArray(supportDefs) ? supportDefs : SUPPORT_UNITS;
  const queue = createInterruptQueue();
  const s = {
    phase: PHASE.PLAYER_TURN,
    turnCount: 1,
    skillPoints: 0,
    main: null,
    boss: null,
    supports: [],
    activeAction: null,
    pendingUlt: null,
    actionTimer: 0,
    resumeMode: "advance",
    banner: "",
    lastResult: null,
    hitFlash: { main: 0, boss: 0 },
  };

  function emit(name, payload) {
    if (bus) bus.emit(name, payload);
  }

  // Hợp đồng: sau khi gọi setBoss / setLineup phải gọi reset() để dựng lại s.boss / s.main
  function setBoss(nextBossDef) {
    if (!nextBossDef || typeof nextBossDef !== "object") return false;
    activeBossDef = nextBossDef;
    return true;
  }

  function setLineup(nextMainDef, nextSupportDefs) {
    if (!nextMainDef || typeof nextMainDef !== "object" || !nextMainDef.skills) {
      return false;
    }
    if (!Array.isArray(nextSupportDefs) || nextSupportDefs.length === 0) {
      return false;
    }
    activeMainDef = nextMainDef;
    activeSupportDefs = nextSupportDefs;
    return true;
  }

  function applyStatus(target, statusId, duration, { justApplied = false } = {}) {
    const def = STATUSES[statusId];
    if (!def) return false;
    if (def.kind === "control" && !canApplyControl(target)) return false;

    const oldSpd = getEffectiveSpd(target, STATUSES);
    target.statuses[statusId] = {
      remaining: duration ?? def.defaultDuration,
      justApplied,
    };
    const newSpd = getEffectiveSpd(target, STATUSES);
    if (newSpd !== oldSpd) adjustAvOnSpeedChange(target, oldSpd, newSpd);

    emit(BATTLE_EVENTS.STATUS_APPLIED, {
      targetId: target.id,
      statusId,
      duration: target.statuses[statusId].remaining,
    });
    return true;
  }

  function tickStatuses(target) {
    const oldSpd = getEffectiveSpd(target, STATUSES);
    for (const [id, entry] of Object.entries(target.statuses)) {
      if (id === "charged" || id === "broken") continue;
      if (entry.justApplied) {
        entry.justApplied = false;
        continue;
      }
      entry.remaining -= 1;
      if (entry.remaining <= 0) {
        delete target.statuses[id];
        if (id === "shield") target.shield = 0;
        emit(BATTLE_EVENTS.STATUS_EXPIRED, { targetId: target.id, statusId: id });
      }
    }
    const newSpd = getEffectiveSpd(target, STATUSES);
    if (newSpd !== oldSpd) adjustAvOnSpeedChange(target, oldSpd, newSpd);
  }

  function computeDamage(attacker, target, skill) {
    const atkBonus = attacker.statuses.atk_up ? STATUSES.atk_up.atkMultBonus : 0;
    const effAtk = attacker.atk * (1 + atkBonus);
    const defC = CONFIG.battle.defFormulaConstant;
    const defMult = defC / (defC + target.def);
    const targetBreakMult =
      Number.isFinite(target.breakMult) && target.breakMult >= 1
        ? target.breakMult
        : CONFIG.breakSystem.brokenDmgMult;
    const brokenMult = target.isBroken ? targetBreakMult : 1;
    return Math.max(1, Math.round(effAtk * skill.powerMult * defMult * brokenMult));
  }

  function chargeSupports(baseAmount, excludeId = null) {
    if (baseAmount <= 0) return;
    for (const sp of s.supports) {
      if (sp.id === excludeId || sp.charge >= sp.maxCharge) continue;
      const gain = Math.round(baseAmount * (sp.chargeMult ?? 1));
      sp.charge = Math.min(sp.maxCharge, sp.charge + gain);
      emit(BATTLE_EVENTS.SP_CHARGED, { id: sp.id, charge: sp.charge, gain });
    }
  }

  function dealDamage(attacker, target, skill, { isSupport = false } = {}) {
    const raw = computeDamage(attacker, target, skill);
    let absorbed = 0;
    let hpDmg = raw;

    if (target.shield > 0) {
      absorbed = Math.min(target.shield, raw);
      target.shield -= absorbed;
      hpDmg = raw - absorbed;
      if (target.shield === 0) delete target.statuses.shield;
    }

    target.hp = Math.max(0, target.hp - hpDmg);
    s.hitFlash[target.side] = 0.25;

    emit(BATTLE_EVENTS.ACTION_HIT, {
      casterId: attacker.id,
      casterSide: attacker.side,
      targetId: target.id,
      skillId: skill.id,
      isSupport: Boolean(isSupport),
      isUlt: skill.slot === "ult",
      damage: raw,
      hpDamage: hpDmg,
      absorbed,
    });

    let breakRes = { applied: 0, brokenNow: false, canceledCharge: false };
    if (target.side === "boss" && skill.breakValue > 0) {
      breakRes = applyBreakDamage(target, skill.element, skill.breakValue, {
        pushbackRatio: CONFIG.breakSystem.defaultPushbackRatio,
        actionValueBase: CONFIG.battle.actionValueBase,
        toughnessPerBar: CONFIG.breakSystem.toughnessPerBar,
        bus,
        events: BATTLE_EVENTS,
      });
      if (breakRes.brokenNow) {
        chargeSupports(CONFIG.supportCharge.onMainBreak, isSupport ? attacker.id : null);
      }
    }

    if (target.hp === 0) {
      emit(BATTLE_EVENTS.DEATH, { unitId: target.id, side: target.side });
    }
    return { raw, hpDmg, absorbed, breakRes };
  }

  function preserveRemainingQueue() {
    while (queue.size() > 0) {
      const item = queue.dequeue();
      if (item.type === "sp") {
        const sp = s.supports.find((x) => x.id === item.id);
        emit(BATTLE_EVENTS.SP_PRESERVED, { id: item.id, charge: sp ? sp.charge : 0 });
      }
    }
  }

  function finishBattle(outcome) {
    preserveRemainingQueue();
    s.phase = outcome;
    s.activeAction = null;
    s.pendingUlt = null;
    s.actionTimer = 0;
    s.banner = outcome === PHASE.WIN ? "THẮNG!" : "THUA!";
    s.lastResult = outcome;
    emit(BATTLE_EVENTS.BATTLE_END, { outcome, turns: s.turnCount });
  }

  function executeSkill(caster, skill, { isSupport = false } = {}) {
    const target = skill.target === "enemy" ? s.boss : skill.target === "main" ? s.main : caster;
    // Hồi máu / tạo khiên / selfStatuses của phe mình luôn trỏ về Main dù chiêu có target: "enemy"
    const allyTarget = caster.side === "main" ? s.main : caster;
    const parts = [];

    if (skill.healAmount) {
      const before = allyTarget.hp;
      allyTarget.hp = Math.min(allyTarget.maxHp, allyTarget.hp + skill.healAmount);
      const healed = allyTarget.hp - before;
      emit(BATTLE_EVENTS.HEAL, { targetId: allyTarget.id, amount: healed });
      parts.push(`HỒI +${healed}`);
    }
    if (skill.shieldAmount) {
      allyTarget.shield = Math.max(allyTarget.shield, skill.shieldAmount);
      applyStatus(allyTarget, "shield", STATUSES.shield.defaultDuration, {
        justApplied: caster.side === allyTarget.side,
      });
      emit(BATTLE_EVENTS.SHIELD_APPLIED, { targetId: allyTarget.id, amount: allyTarget.shield });
      parts.push(`KHIÊN ${allyTarget.shield}`);
    }
    if (skill.powerMult > 0) {
      const res = dealDamage(caster, target, skill, { isSupport });
      if (res.absorbed > 0) {
        parts.push(`-${res.hpDmg} (chắn ${res.absorbed})`);
      } else {
        parts.push(res.breakRes.brokenNow ? `VỠ GIÁP! -${res.raw}` : `-${res.raw}`);
      }
    }
    if (Array.isArray(skill.selfStatuses)) {
      for (const st of skill.selfStatuses) {
        applyStatus(allyTarget, st.id, st.duration, { justApplied: caster.id === allyTarget.id });
      }
    }
    if (Array.isArray(skill.statuses)) {
      for (const st of skill.statuses) {
        const stTarget = skill.target === "enemy" ? s.boss : target;
        applyStatus(stTarget, st.id, st.duration, { justApplied: caster.id === stTarget.id });
      }
      if (skill.telegraphDanger && Array.isArray(caster.pattern) && caster.pattern.length > 0) {
        caster.telegraph = caster.pattern[(caster.patternIndex + 1) % caster.pattern.length];
        return "NẠP ĐÒN!";
      }
    }
    return parts.join(" · ") || skill.name || skill.id;
  }

  // Two-Phase Commit: chỉ chốt máu, giáp, hồi/khiên/mù đúng tại khung va chạm của cutscene
  function commitPendingUlt() {
    const pending = s.pendingUlt;
    if (!pending) return false;
    s.pendingUlt = null; // Idempotency guard: xóa trước khi thực thi để không bao giờ trừ lặp
    if (s.phase !== PHASE.RESOLVING) return false;
    const skill = SKILLS[pending.skillId];
    if (!skill) return false;
    const note = executeSkill(s.main, skill);
    s.banner = `${skill.name}! ${note}`;
    return true;
  }

  function startMainAction(skillId) {
    const skill = SKILLS[skillId];
    if (s.phase !== PHASE.PLAYER_TURN || !skill) return { ok: false, reason: "busy" };
    if (skill.spDelta < 0 && s.skillPoints < Math.abs(skill.spDelta)) {
      return { ok: false, reason: "no_sp" };
    }

    s.skillPoints = Math.max(
      0,
      Math.min(CONFIG.battle.maxSkillPoints, s.skillPoints + (skill.spDelta || 0))
    );
    s.main.energy = Math.min(s.main.maxEnergy, s.main.energy + (skill.energyGain || 0));

    s.phase = PHASE.RESOLVING;
    s.resumeMode = "advance";
    s.activeAction = { kind: "main", id: skill.id, actor: s.main };
    s.actionTimer = DURATION.main;
    emit(BATTLE_EVENTS.ACTION_START, { casterId: s.main.id, skillId: skill.id });

    const note = executeSkill(s.main, skill);
    s.banner = `${skill.name} ${note}`;
    chargeSupports(CONFIG.supportCharge[skill.chargeKey] || 0);
    tickStatuses(s.main);
    resetActorAv(s.main, CONFIG.battle.actionValueBase, STATUSES);
    return { ok: true };
  }

  function startInterrupt(item, resumeMode) {
    s.resumeMode = resumeMode;
    if (item.type === "ult") {
      if (s.main.energy < s.main.maxEnergy) return false;
      const skill = SKILLS[activeMainDef.skills.ult];
      if (!skill) return false;
      s.main.energy = 0;
      s.phase = PHASE.RESOLVING;
      s.activeAction = { kind: "ult", id: skill.id, actor: s.main };
      s.actionTimer = DURATION.ult;
      s.pendingUlt = {
        skillId: skill.id,
        casterId: s.main.id,
        rosterId: s.main.rosterId,
      };
      s.banner = `${skill.name}!`;
      emit(BATTLE_EVENTS.ULT_START, {
        casterId: s.main.id,
        rosterId: s.main.rosterId,
        skillId: skill.id,
      });
      return true;
    }

    const sp = s.supports.find((x) => x.id === item.id);
    if (!sp || sp.charge < sp.maxCharge) return false;
    const skill = SKILLS[sp.skillId];
    if (!skill) return false;
    sp.charge = 0;
    s.phase = PHASE.RESOLVING;
    s.activeAction = { kind: "sp", id: sp.id, actor: sp };
    s.actionTimer = DURATION.sp;
    emit(BATTLE_EVENTS.SP_CAST, { id: sp.id, skillId: skill.id });
    const fakeCaster = { ...sp, atk: s.main.atk, side: "main", statuses: s.main.statuses };
    s.banner = `${skill.name || sp.name} ${executeSkill(fakeCaster, skill, { isSupport: true })}`;
    return true;
  }

  function startBossTurn() {
    const boss = s.boss;
    const recovered = recoverBreakIfNeeded(boss, {
      recoverControlImmuneTurns: CONFIG.breakSystem.recoverControlImmuneTurns,
      bus,
      events: BATTLE_EVENTS,
    });

    s.phase = PHASE.RESOLVING;
    s.resumeMode = "advance";
    s.activeAction = { kind: "boss", id: boss.id, actor: boss };
    s.actionTimer = DURATION.boss;

    const pattern = Array.isArray(boss.pattern) ? boss.pattern : [];
    const skillId = pattern[boss.patternIndex];
    const skill = SKILLS[skillId];
    if (!skill) {
      throw new Error(`Thiếu skill trong pattern Boss (${boss.id}): ${skillId}`);
    }
    emit(BATTLE_EVENTS.ACTION_START, { casterId: boss.id, skillId });

    if (skill.consumesStatus && boss.statuses[skill.consumesStatus]) {
      delete boss.statuses[skill.consumesStatus];
      boss.telegraph = null;
    }

    const canMiss = skill.powerMult > 0 && boss.statuses.blind;
    if (canMiss && rng() < STATUSES.blind.missChance) {
      emit(BATTLE_EVENTS.ACTION_MISS, { casterId: boss.id, targetId: s.main.id, skillId });
      s.banner = recovered ? `HỒI GIÁP | ${skill.name} (HỤT!)` : `${skill.name} (HỤT!)`;
    } else {
      const note = executeSkill(boss, skill);
      const body = skill.telegraphDanger ? `${skill.name}!` : `${skill.name} ${note}`;
      s.banner = recovered ? `HỒI GIÁP | ${body}` : body;
    }

    boss.patternIndex = (boss.patternIndex + 1) % pattern.length;
    tickStatuses(boss);
    chargeSupports(CONFIG.supportCharge.baseTurnGain);
    resetActorAv(boss, CONFIG.battle.actionValueBase, STATUSES);
  }

  function proceedTurn() {
    const next = advanceToNextActor([s.main, s.boss]);
    if (next.side === "main") {
      s.turnCount += 1;
      s.phase = PHASE.PLAYER_TURN;
      s.activeAction = null;
      s.banner = `LƯỢT ${s.turnCount} - CHỌN CHIÊU`;
      emit(BATTLE_EVENTS.TURN_CHANGED, { actor: "main", turn: s.turnCount });
    } else {
      emit(BATTLE_EVENTS.TURN_CHANGED, { actor: "boss", turn: s.turnCount });
      startBossTurn();
    }
  }

  function afterResolved() {
    if (s.main.hp <= 0) return finishBattle(PHASE.LOSE);
    if (s.boss.hp <= 0) return finishBattle(PHASE.WIN);

    while (queue.size() > 0) {
      const nextItem = queue.dequeue();
      if (startInterrupt(nextItem, s.resumeMode)) return;
    }

    if (s.resumeMode === "main_turn") {
      s.phase = PHASE.PLAYER_TURN;
      s.activeAction = null;
      s.banner = `LƯỢT ${s.turnCount} - CHỌN CHIÊU`;
      return;
    }
    proceedTurn();
  }

  function queueSupport(supportId) {
    if (s.phase === PHASE.WIN || s.phase === PHASE.LOSE) return { ok: false, reason: "ended" };
    const sp = s.supports.find((x) => x.id === supportId);
    if (!sp || sp.charge < sp.maxCharge) return { ok: false, reason: "not_ready" };
    const res = queue.enqueue("sp", supportId);
    if (!res.ok) return res;
    emit(BATTLE_EVENTS.SP_QUEUED, { id: supportId, position: res.position });
    if (s.phase === PHASE.PLAYER_TURN) startInterrupt(queue.dequeue(), "main_turn");
    return res;
  }

  function queueUlt() {
    if (s.phase === PHASE.WIN || s.phase === PHASE.LOSE) return { ok: false, reason: "ended" };
    if (s.main.energy < s.main.maxEnergy) return { ok: false, reason: "not_ready" };
    const res = queue.enqueue("ult", activeMainDef.skills.ult);
    if (!res.ok) return res;
    emit(BATTLE_EVENTS.SP_QUEUED, { id: "ult", position: res.position });
    if (s.phase === PHASE.PLAYER_TURN) startInterrupt(queue.dequeue(), "main_turn");
    return res;
  }

  function reset() {
    queue.clear();
    const avBase = CONFIG.battle.actionValueBase;
    s.phase = PHASE.PLAYER_TURN;
    s.turnCount = 1;
    s.skillPoints = CONFIG.battle.startSkillPoints;
    s.activeAction = null;
    s.pendingUlt = null;
    s.actionTimer = 0;
    s.resumeMode = "advance";
    s.banner = "TRẬN MỚI - LƯỢT 1";
    s.hitFlash = { main: 0, boss: 0 };

    s.main = {
      id: "main", // Giữ id "main" để khớp hàng lượt, float-pop và các listener hiện tại
      rosterId: activeMainDef.rosterId || activeMainDef.id || "rayquaza",
      side: "main",
      name: activeMainDef.name,
      element: activeMainDef.element,
      color: activeMainDef.color,
      sprite: activeMainDef.sprite || null,
      spriteBack: activeMainDef.spriteBack || null,
      ultSkillId: activeMainDef.skills?.ult || null,
      hp: activeMainDef.maxHp,
      maxHp: activeMainDef.maxHp,
      shield: 0,
      atk: activeMainDef.atk,
      def: activeMainDef.def,
      baseSpd: activeMainDef.spd,
      energy: activeMainDef.startEnergy ?? 0,
      maxEnergy: activeMainDef.maxEnergy ?? 100,
      statuses: {},
      actionValue: calcBaseAv(activeMainDef.spd, avBase),
    };
    s.boss = {
      id: activeBossDef.id,
      side: "boss",
      name: activeBossDef.name,
      element: activeBossDef.element,
      color: activeBossDef.color,
      sprite: activeBossDef.sprite || null,
      hp: activeBossDef.maxHp,
      maxHp: activeBossDef.maxHp,
      shield: 0,
      atk: activeBossDef.atk,
      def: activeBossDef.def,
      baseSpd: activeBossDef.spd,
      toughness: activeBossDef.maxToughness,
      maxToughness: activeBossDef.maxToughness,
      breakMult: activeBossDef.breakMult ?? CONFIG.breakSystem.brokenDmgMult,
      recoverToughness: activeBossDef.recoverToughness ?? activeBossDef.maxToughness,
      weaknesses: Array.isArray(activeBossDef.weaknesses) ? [...activeBossDef.weaknesses] : [],
      pattern: Array.isArray(activeBossDef.pattern) ? [...activeBossDef.pattern] : [],
      isBroken: false,
      patternIndex: 0,
      telegraph: null,
      statuses: {},
      actionValue: calcBaseAv(activeBossDef.spd, avBase),
    };
    s.supports = activeSupportDefs.map((sp) => ({
      ...sp,
      charge: sp.startCharge ?? 0,
      maxCharge: sp.maxCharge ?? CONFIG.supportCharge.maxCharge,
      chargeMult: sp.chargeMult ?? 1,
      statuses: {},
    }));
    advanceToNextActor([s.main, s.boss]);
    emit(BATTLE_EVENTS.BATTLE_RESET, {
      turn: 1,
      mainId: s.main.rosterId,
      bossId: activeBossDef.id,
    });
  }

  function update(dt) {
    s.hitFlash.main = Math.max(0, s.hitFlash.main - dt);
    s.hitFlash.boss = Math.max(0, s.hitFlash.boss - dt);
    if (s.phase !== PHASE.RESOLVING) return;
    s.actionTimer -= dt;
    if (s.actionTimer <= 0) {
      // Fail-safe auto-commit: chống soft-lock nếu cutscene lỗi hoặc bỏ lỡ callback va chạm
      if (s.pendingUlt) commitPendingUlt();
      afterResolved();
    }
  }

  function getSnapshot() {
    const telegraphSkillId = s.boss.telegraph;
    const telegraphName = telegraphSkillId ? SKILLS[telegraphSkillId]?.name || telegraphSkillId : null;
    return {
      phase: s.phase,
      turnCount: s.turnCount,
      skillPoints: s.skillPoints,
      maxSkillPoints: CONFIG.battle.maxSkillPoints,
      banner: s.banner,
      lastResult: s.lastResult,
      hitFlash: { ...s.hitFlash },
      main: {
        ...s.main,
        statuses: Object.keys(s.main.statuses),
        statusDetails: toStatusDetails(s.main.statuses),
      },
      boss: {
        ...s.boss,
        weaknesses: [...s.boss.weaknesses],
        pattern: [...s.boss.pattern],
        breakTurns: s.boss.statuses.broken?.remaining ?? 0,
        telegraphSkillId,
        telegraphName,
        statuses: Object.keys(s.boss.statuses),
        statusDetails: toStatusDetails(s.boss.statuses),
      },
      supports: s.supports.map((sp) => ({
        ...sp,
        ready: sp.charge >= sp.maxCharge,
        queuePos: queue.getPosition("sp", sp.id),
      })),
      ultQueuePos: queue.getPosition("ult", activeMainDef.skills.ult),
      queueCount: queue.size(),
      order: peekOrder([s.main, s.boss], 5, CONFIG.battle.actionValueBase, STATUSES),
    };
  }

  reset();

  return Object.freeze({
    reset,
    setBoss,
    setLineup,
    update,
    playerBasic: () => startMainAction(activeMainDef.skills.basic),
    playerSkill: () => startMainAction(activeMainDef.skills.skill),
    queueSupport,
    queueUlt,
    commitPendingUlt,
    getSnapshot,
  });
}
