import { createBattleEngine } from "./battle/battle_engine.js";
import { createAudio } from "./core/audio.js";
import { CONFIG } from "./core/config.js";
import { installErrorOverlay, reportError } from "./core/error_overlay.js";
import { BATTLE_EVENTS, createEventBus } from "./core/event_bus.js";
import { createGameLoop } from "./core/game_loop.js";
import {
  DEFAULT_STAGE_ID,
  bindRecords,
  getStageRecord,
  isStageUnlocked,
  loadSave,
  resetSave,
  writeSave,
} from "./core/save.js";
import { ELEMENT_LABELS, SKILLS } from "./data/skills.js";
import { STATUSES } from "./data/statuses.js";
import { MAIN_UNIT, STAGES, SUPPORT_UNITS } from "./data/units.js";
import { createActorLayer } from "./render/actor_layer.js";
import { createBgLayer } from "./render/bg_layer.js";
import { createFxOverlay } from "./render/fx_overlay.js";
import { createTrailBuffer } from "./render/trail_buffer.js";
import { createHudLayout } from "./ui/hud_layout.js";
import { bindInputHandlers } from "./ui/input_handler.js";

installErrorOverlay({ enabled: CONFIG.dev.enableErrorOverlay });

function normalizeStatusList(list) {
  if (!Array.isArray(list)) return [];
  return list.map((st) => {
    if (typeof st === "string") return { id: st, turns: 0 };
    if (st && typeof st === "object") {
      return {
        id: String(st.id ?? st.key ?? st.type ?? st.name ?? ""),
        turns: Number.isFinite(st.turns) ? st.turns : 0,
      };
    }
    return { id: String(st ?? ""), turns: 0 };
  });
}

function getStatusKey(list) {
  return normalizeStatusList(list)
    .map((s) => `${s.id}:${s.turns}`)
    .join(",");
}

function hasStatusId(list, targetId) {
  return normalizeStatusList(list).some((s) => s.id === targetId);
}

function validateDataIntegrity({ mainDef, stages, supportDefs }) {
  if (!mainDef?.skills) throw new Error("Thiếu cấu hình skills cho Main.");
  for (const id of Object.values(mainDef.skills)) {
    if (!SKILLS[id]) throw new Error(`Thiếu skill Main: ${id}`);
  }
  for (const sp of supportDefs) {
    if (!SKILLS[sp.skillId]) throw new Error(`Thiếu skill ${sp.id}: ${sp.skillId}`);
  }
  if (!Array.isArray(stages) || stages.length === 0) {
    throw new Error("Thiếu danh sách STAGES.");
  }
  const stageIds = new Set();
  for (const st of stages) {
    if (!st?.id || typeof st.id !== "string") throw new Error("Có màn chơi thiếu id.");
    if (stageIds.has(st.id)) throw new Error(`Trùng stage id: ${st.id}`);
    stageIds.add(st.id);
    const bossDef = st.boss;
    if (!bossDef || !Array.isArray(bossDef.pattern) || bossDef.pattern.length === 0) {
      throw new Error(`Boss màn ${st.id} thiếu pattern.`);
    }
    for (const id of bossDef.pattern) {
      if (!SKILLS[id]) throw new Error(`Thiếu skill Boss (${st.id}): ${id}`);
    }
    if (!Array.isArray(bossDef.weaknesses)) {
      throw new Error(`Boss màn ${st.id} thiếu danh sách weaknesses.`);
    }
    for (const elKey of bossDef.weaknesses) {
      if (!ELEMENT_LABELS[elKey]) throw new Error(`Sai hệ điểm yếu ${elKey} ở màn ${st.id}`);
    }
    if (!Number.isFinite(bossDef.maxHp) || bossDef.maxHp <= 0) {
      throw new Error(`maxHp không hợp lệ ở màn ${st.id}`);
    }
    if (!Number.isFinite(bossDef.maxToughness) || bossDef.maxToughness <= 0) {
      throw new Error(`maxToughness không hợp lệ ở màn ${st.id}`);
    }
    if (
      bossDef.recoverToughness !== undefined &&
      (!Number.isFinite(bossDef.recoverToughness) ||
        bossDef.recoverToughness <= 0 ||
        bossDef.recoverToughness > bossDef.maxToughness)
    ) {
      throw new Error(`recoverToughness không hợp lệ ở màn ${st.id}`);
    }
    if (
      bossDef.breakMult !== undefined &&
      (!Number.isFinite(bossDef.breakMult) || bossDef.breakMult < 1)
    ) {
      throw new Error(`breakMult không hợp lệ ở màn ${st.id}`);
    }
  }
  for (const st of stages) {
    if (st.unlockAfter && (!stageIds.has(st.unlockAfter) || st.unlockAfter === st.id)) {
      throw new Error(`unlockAfter không hợp lệ ở màn ${st.id}: ${st.unlockAfter}`);
    }
  }
  for (const sk of Object.values(SKILLS)) {
    if (!ELEMENT_LABELS[sk.element]) throw new Error(`Thiếu nhãn hệ cho ${sk.id}`);
    if (sk.chargeKey && !Object.prototype.hasOwnProperty.call(CONFIG.supportCharge, sk.chargeKey)) {
      throw new Error(`Thiếu chargeKey ${sk.chargeKey} trong ${sk.id}`);
    }
    if (sk.consumesStatus && !STATUSES[sk.consumesStatus]) {
      throw new Error(`Sai consumesStatus ${sk.consumesStatus} trong ${sk.id}`);
    }
    if (Array.isArray(sk.statuses)) {
      for (const st of sk.statuses) {
        if (!STATUSES[st.id]) throw new Error(`Sai status ${st.id} trong ${sk.id}`);
      }
    }
  }
}

function resolveActiveStage(save) {
  const saved = STAGES.find((st) => st.id === save?.selectedStage);
  if (saved && isStageUnlocked(save, saved)) return saved;
  return (
    STAGES.find((st) => st.id === DEFAULT_STAGE_ID) ||
    STAGES.find((st) => isStageUnlocked(save, st)) ||
    STAGES[0]
  );
}

function bindBattleFxEvents({
  bus,
  engine,
  actorLayer,
  fxOverlay,
  hud,
  mainDef,
  getBossDef,
  supportDefs,
  pushLog,
  clearLogs,
}) {
  const validEvents = new Set(Object.values(BATTLE_EVENTS || {}));
  const handlers = new Map();

  const initSnap = engine.getSnapshot();
  let prevMainHp = initSnap?.main?.hp ?? 0;
  let prevMainShield = initSnap?.main?.shield ?? 0;
  let prevBossHp = initSnap?.boss?.hp ?? 0;
  let prevBossHasBlind = hasStatusId(initSnap?.boss?.statuses, "blind");
  let prevTurn = initSnap?.turnCount ?? 1;
  let suppressBossHitUntil = 0;

  function syncPrev(snap, turnCount) {
    prevMainHp = snap.main.hp;
    prevMainShield = snap.main.shield ?? 0;
    prevBossHp = snap.boss.hp;
    prevBossHasBlind = hasStatusId(snap.boss.statuses, "blind");
    prevTurn = turnCount;
  }

  function syncDelta(snap) {
    if (!snap?.main || !snap?.boss) return;
    const turnCount = snap.turnCount ?? prevTurn;
    const isReset =
      turnCount < prevTurn ||
      (turnCount === 1 && snap.boss.hp === snap.boss.maxHp && prevMainHp === 0);

    if (isReset) {
      suppressBossHitUntil = 0;
      actorLayer.resetActors();
      syncPrev(snap, turnCount);
      return;
    }

    const curShield = snap.main.shield ?? 0;
    if (curShield > prevMainShield) fxOverlay.triggerSupportCast("shield");
    if (snap.main.hp > prevMainHp) fxOverlay.triggerSupportCast("heal");

    const curBossHasBlind = hasStatusId(snap.boss.statuses, "blind");
    if (curBossHasBlind && !prevBossHasBlind) {
      fxOverlay.triggerSupportCast("blind");
    }

    if (snap.boss.hp < prevBossHp) {
      if (suppressBossHitUntil > performance.now() || fxOverlay.isUltPlaying()) {
        suppressBossHitUntil = 0;
      } else {
        actorLayer.playAttack("main", mainDef.color || "#22c55e");
        actorLayer.playHit("boss", { isBroken: Boolean(snap.boss.isBroken), isHeavy: false });
        fxOverlay.triggerShake(3.5, 0.14);
      }
    }

    if (snap.main.hp < prevMainHp) {
      actorLayer.playAttack("boss", "#ef4444");
      actorLayer.playHit("main", { isHeavy: true });
      fxOverlay.triggerShake(5.5, 0.22);
      fxOverlay.triggerHitStop(0.05);
    }

    syncPrev(snap, turnCount);
  }

  handlers.set(BATTLE_EVENTS.BATTLE_RESET, () => {
    clearLogs();
    hud.clearFloats();
    suppressBossHitUntil = 0;
    actorLayer.resetActors();
    const snap = engine.getSnapshot();
    if (snap?.main && snap?.boss) {
      syncPrev(snap, snap.turnCount ?? 1);
    }
    pushLog(`Bắt đầu trận mới — ${getBossDef().name}.`);
  });

  handlers.set(BATTLE_EVENTS.ACTION_START, (p = {}) => {
    const bossDef = getBossDef();
    const skName = SKILLS[p.skillId]?.name || p.skillId;
    const actorName = p.casterId === bossDef.id ? bossDef.name : mainDef.name;
    pushLog(`${actorName}: ${skName}`);
  });

  handlers.set(BATTLE_EVENTS.ACTION_HIT, (p = {}) => {
    const isBossTarget = p.targetId === getBossDef().id;
    const side = isBossTarget ? "boss" : "main";
    const absorbed = Number(p.absorbed) || 0;
    const hpDamage = Number(p.hpDamage) || 0;
    const rawDamage = Number(p.damage) || 0;

    if (absorbed > 0) {
      hud.pushFloat(side, `CHẮN ${absorbed}`, "shield");
    }
    if (hpDamage > 0 || absorbed === 0) {
      const val = hpDamage > 0 ? hpDamage : rawDamage;
      const isUlt = p.skillId === mainDef.skills.ult;
      const isBrokenHit = isBossTarget && Boolean(engine.getSnapshot()?.boss?.isBroken);
      const kind = isUlt ? "ult" : isBrokenHit ? "dmg-heavy" : "dmg";
      if (isUlt && isBossTarget) fxOverlay.setUltDamage(val);
      else hud.pushFloat(side, `-${val}`, kind);
    }
  });

  handlers.set(BATTLE_EVENTS.HEAL, (p = {}) => {
    const amount = Number(p.amount) || 0;
    const side = p.targetId === getBossDef().id ? "boss" : "main";
    hud.pushFloat(side, amount > 0 ? `HỒI +${amount}` : "ĐẦY HP", "heal");
  });

  handlers.set(BATTLE_EVENTS.SHIELD_APPLIED, (p = {}) => {
    const amount = Number(p.amount) || 0;
    const side = p.targetId === getBossDef().id ? "boss" : "main";
    hud.pushFloat(side, `KHIÊN ${amount}`, "shield");
  });

  handlers.set(BATTLE_EVENTS.ARMOR_BREAK, (p = {}) => {
    actorLayer.playHit("boss", { isBroken: true, isHeavy: true });
    fxOverlay.triggerBreakFlash(Boolean(p.canceledCharge));
    hud.pushFloat("boss", p.canceledCharge ? "VỠ GIÁP! HỦY ĐÒN!" : "VỠ GIÁP!", "break");
    pushLog(`VỠ GIÁP (-${p.applied ?? 0})!${p.canceledCharge ? " (Hủy đòn NGUY!)" : ""}`);
  });

  handlers.set(BATTLE_EVENTS.BREAK_RECOVER, (p = {}) => {
    hud.pushFloat("boss", `HỒI GIÁP ${p.toughness ?? ""}`.trim(), "info");
    pushLog(`${getBossDef().name} hồi ${p.toughness ?? "?"} giáp + gắn KHÁNG.`);
  });

  handlers.set(BATTLE_EVENTS.SP_QUEUED, (p = {}) => {
    const spDef = supportDefs.find((x) => x.id === p.id);
    const queueLabel =
      p.id === "ult"
        ? SKILLS[mainDef.skills.ult]?.name || "Tuyệt kỹ"
        : spDef?.name || p.id;
    if (p.id !== "ult") fxOverlay.triggerSupportCutIn(p.id);
    pushLog(`Xếp hàng ${queueLabel} → #${p.position}`);
  });

  handlers.set(BATTLE_EVENTS.ACTION_MISS, () => {
    hud.pushFloat("main", "HỤT!", "miss");
    pushLog(`${getBossDef().name} đánh hụt (MÙ)!`);
  });

  handlers.set(BATTLE_EVENTS.ULT_START, (p = {}) => {
    suppressBossHitUntil = performance.now() + 4500;
    fxOverlay.triggerUltCutscene();
    const ultName = SKILLS[p.skillId || mainDef.skills.ult]?.name || "Tuyệt kỹ";
    pushLog(`Tung Nộ: ${ultName}!`);
  });

  handlers.set(BATTLE_EVENTS.BATTLE_END, (p = {}) => {
    syncDelta(engine.getSnapshot());
    pushLog(`Kết thúc: ${p.outcome === "win" ? "THẮNG" : "THUA"} (${p.turns ?? 0} lượt).`);
  });

  for (const [eventName, fn] of handlers.entries()) {
    if (validEvents.has(eventName)) {
      bus.on(eventName, fn);
    }
  }

  return { syncDelta };
}

function bootStage5() {
  const mainDef = MAIN_UNIT;
  const stages = STAGES;
  const supportDefs = SUPPORT_UNITS;

  validateDataIntegrity({ mainDef, stages, supportDefs });

  const save = loadSave();
  let activeStage = resolveActiveStage(save);
  save.selectedStage = activeStage.id;

  const canvas = document.getElementById("game-canvas");
  if (!canvas) throw new Error("Không tìm thấy #game-canvas.");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Không tạo được Canvas 2D.");

  const hudRoot = document.getElementById("hud-layer");
  if (!hudRoot) throw new Error("Không tìm thấy #hud-layer.");

  const { logicalWidth: W, logicalHeight: H, maxDt } = CONFIG.display;
  canvas.width = W;
  canvas.height = H;
  ctx.imageSmoothingEnabled = false;

  const bus = createEventBus();
  const logs = [];
  const pushLog = (msg) => {
    logs.unshift(msg);
    if (logs.length > 16) logs.length = 16;
  };
  const clearLogs = () => {
    logs.length = 0;
  };

  const engine = createBattleEngine({
    bus,
    mainDef,
    bossDef: activeStage.boss,
    supportDefs,
  });
  const bgLayer = createBgLayer(W, H);
  const trailBuffer = createTrailBuffer(W, H);
  const actorLayer = createActorLayer(trailBuffer);
  const fxOverlay = createFxOverlay(W, H);
  const hud = createHudLayout(hudRoot, {
    buildTag: CONFIG.build,
    supports: supportDefs,
    elementLabels: ELEMENT_LABELS,
    statuses: STATUSES,
    skills: SKILLS,
    mainUnit: mainDef,
    stages,
  });

  const { syncDelta } = bindBattleFxEvents({
    bus,
    engine,
    actorLayer,
    fxOverlay,
    hud,
    mainDef,
    getBossDef: () => activeStage.boss,
    supportDefs,
    pushLog,
    clearLogs,
  });

  bindRecords(bus, BATTLE_EVENTS, save, pushLog, () => activeStage.id);
  const audio = createAudio(bus, BATTLE_EVENTS, () => save.sound);
  const { soundBtn } = hud.elements;
  const showSound = () => {
    soundBtn.textContent = save.sound ? "ÂM BẬT" : "ÂM TẮT";
  };
  showSound();

  const recordsLine = () => {
    const rec = getStageRecord(save, activeStage.id);
    return `Thành tích ${activeStage.label}: thắng ${rec.wins}, thua ${rec.losses}, nhanh nhất ${rec.bestTurns || "-"} lượt.`;
  };

  function getStageInfo(st) {
    const rec = getStageRecord(save, st.id);
    return {
      active: st.id === activeStage.id,
      unlocked: isStageUnlocked(save, st),
      wins: rec.wins,
      losses: rec.losses,
      bestTurns: rec.bestTurns,
    };
  }

  let fps = 0;
  let lastObservedSnapKey = "";

  function renderHudNow(snap = engine.getSnapshot()) {
    hud.render(snap, {
      fps,
      logs,
      records: getStageRecord(save, activeStage.id),
      stageLabel: activeStage.label,
      getStageInfo,
    });
  }

  function observeSnapshotFx(snap) {
    if (!snap?.main || !snap?.boss) return;
    const statusSig = getStatusKey(snap.boss.statuses);
    const key = `${activeStage.id}|${snap.turnCount}|${snap.phase}|${snap.main.hp}|${snap.main.shield ?? 0}|${snap.boss.hp}|${statusSig}`;
    if (key === lastObservedSnapKey) return;
    lastObservedSnapKey = key;
    syncDelta(snap);
  }

  function switchStage(stageId) {
    const target = stages.find((st) => st.id === stageId);
    if (!target || !isStageUnlocked(save, target)) return;
    audio.playTap("ui");
    if (target.id === activeStage.id) {
      hud.setStageOpen(false);
      renderHudNow();
      return;
    }
    activeStage = target;
    save.selectedStage = target.id;
    writeSave(save);
    engine.setBoss(activeStage.boss);
    lastObservedSnapKey = "";
    hud.clearFloats();
    hud.setStageOpen(false);
    engine.reset();
    fxOverlay.cancelUltCutscene();
    renderHudNow();
  }

  bindInputHandlers(hud.elements, {
    onBasic: () => {
      if (hud.isStageOpen() || fxOverlay.isUltPlaying()) return;
      audio.playTap("basic");
      engine.playerBasic();
    },
    onSkill: () => {
      if (hud.isStageOpen() || fxOverlay.isUltPlaying()) return;
      audio.playTap("skill");
      engine.playerSkill();
    },
    onUlt: () => {
      if (hud.isStageOpen() || fxOverlay.isUltPlaying()) return;
      audio.playTap("ult");
      engine.queueUlt();
    },
    onSupport: (id) => {
      if (hud.isStageOpen() || fxOverlay.isUltPlaying()) return;
      audio.playTap("skill");
      engine.queueSupport(id);
    },
    onReset: () => {
      audio.playTap("ui");
      if (hud.armResetConfirm()) {
        lastObservedSnapKey = "";
        hud.clearFloats();
        engine.reset();
        fxOverlay.cancelUltCutscene();
      }
      renderHudNow();
    },
    onReplay: () => {
      audio.playTap("ui");
      lastObservedSnapKey = "";
      hud.clearFloats();
      engine.reset();
      fxOverlay.cancelUltCutscene();
      renderHudNow();
    },
    onToggleStages: () => {
      if (fxOverlay.isUltPlaying()) return;
      audio.playTap("ui");
      hud.toggleStage();
      renderHudNow();
    },
    onOpenStages: () => {
      if (fxOverlay.isUltPlaying()) return;
      audio.playTap("ui");
      hud.setStageOpen(true);
      renderHudNow();
    },
    onCloseStages: () => {
      audio.playTap("ui");
      hud.setStageOpen(false);
      renderHudNow();
    },
    onSelectStage: switchStage,
    onEscape: () => {
      if (hud.isStageOpen()) hud.setStageOpen(false);
      else hud.setLogOpen(false);
      renderHudNow();
    },
    onToggleSound: () => {
      save.sound = !save.sound;
      writeSave(save);
      showSound();
      if (save.sound) audio.playTap("ui");
    },
    onResetSave: () => {
      if (hud.armResetSaveConfirm()) {
        Object.assign(save, resetSave());
        const nextStage = resolveActiveStage(save);
        if (nextStage.id !== activeStage.id) {
          activeStage = nextStage;
          engine.setBoss(activeStage.boss);
          lastObservedSnapKey = "";
          hud.clearFloats();
          engine.reset();
          fxOverlay.cancelUltCutscene();
        }
        showSound();
        clearLogs();
        pushLog("Đã xóa toàn bộ dữ liệu lưu.");
        pushLog(recordsLine());
        renderHudNow();
      }
    },
    onToggleLog: () => hud.toggleLog(),
    onCloseLog: () => hud.setLogOpen(false),
  });

  function render() {
    const snap = engine.getSnapshot();
    const shake = fxOverlay.getShakeOffset();

    ctx.save();
    ctx.translate(shake.x, shake.y);
    bgLayer.render(ctx);
    trailBuffer.render(ctx);
    actorLayer.render(ctx, snap);
    fxOverlay.render(ctx);
    ctx.restore();

    renderHudNow(snap);
  }

  const loop = createGameLoop({
    update: (dt) => {
      // Đứng hình trận đấu tới khi cutscene xong, Boss không đánh chen ngang
      if (!fxOverlay.isUltPlaying()) engine.update(dt);
      bgLayer.update(dt);
      const snap = engine.getSnapshot();
      observeSnapshotFx(snap);
      if (!fxOverlay.isHitStopped() && !fxOverlay.isUltPlaying()) {
        trailBuffer.update(dt);
        actorLayer.update(dt, snap);
      }
      fxOverlay.update(dt, snap);
    },
    render,
    maxDt,
    onFps: (v) => {
      fps = v;
    },
    onFatalError: (err) => reportError("LOOP STOPPED", err.message || String(err), err.stack || ""),
  });

  loop.start();
}

try {
  bootStage5();
} catch (err) {
  reportError("BOOT ERROR", err.message || String(err), err.stack || "");
}
