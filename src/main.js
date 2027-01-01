import { createBattleEngine } from "./battle/battle_engine.js";
import { createAudio } from "./core/audio.js";
import { CONFIG } from "./core/config.js";
import { installErrorOverlay, reportError } from "./core/error_overlay.js";
import { BATTLE_EVENTS, createEventBus } from "./core/event_bus.js";
import { createGameLoop } from "./core/game_loop.js";
import {
  DEFAULT_MAIN_ID,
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
import { ROSTER, STAGES, buildLineup } from "./data/units.js";
import { createActorLayer } from "./render/actor_layer.js";
import { createBgLayer } from "./render/bg_layer.js";
import { createFxOverlay } from "./render/fx_overlay.js";
import { createTrailBuffer } from "./render/trail_buffer.js";
import { createHudLayout } from "./ui/hud_layout.js";
import { bindInputHandlers } from "./ui/input_handler.js";

installErrorOverlay({ enabled: CONFIG.dev.enableErrorOverlay });

function validateDataIntegrity({ roster, stages }) {
  if (!Array.isArray(roster) || roster.length < 4) {
    throw new Error("Thiếu danh sách ROSTER (cần ít nhất 4 Pokémon).");
  }
  const rosterIds = new Set();
  const supportIds = new Set();
  for (const u of roster) {
    if (!u?.rosterId || rosterIds.has(u.rosterId)) {
      throw new Error(`rosterId thiếu hoặc trùng: ${u?.rosterId}`);
    }
    rosterIds.add(u.rosterId);
    if (!u.supportId || supportIds.has(u.supportId)) {
      throw new Error(`supportId thiếu hoặc trùng: ${u.supportId}`);
    }
    supportIds.add(u.supportId);
    if (!ELEMENT_LABELS[u.element]) {
      throw new Error(`Sai hệ ${u.element} ở ${u.rosterId}`);
    }
    if (!u.skills) throw new Error(`Thiếu skills cho ${u.rosterId}`);
    for (const id of Object.values(u.skills)) {
      if (!SKILLS[id]) throw new Error(`Thiếu skill Main (${u.rosterId}): ${id}`);
    }
    if (!SKILLS[u.supportSkillId]) {
      throw new Error(`Thiếu skill Support (${u.rosterId}): ${u.supportSkillId}`);
    }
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
    for (const group of [sk.statuses, sk.selfStatuses]) {
      if (Array.isArray(group)) {
        for (const st of group) {
          if (!STATUSES[st.id]) throw new Error(`Sai status ${st.id} trong ${sk.id}`);
        }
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

function resolveActiveMainId(save) {
  const found = ROSTER.find((u) => u.rosterId === save?.selectedMain);
  return found ? found.rosterId : DEFAULT_MAIN_ID;
}

function bindBattleFxEvents({
  bus,
  engine,
  actorLayer,
  fxOverlay,
  hud,
  getMainDef,
  getBossDef,
  getSupportDefs,
  pushLog,
  clearLogs,
}) {
  const validEvents = new Set(Object.values(BATTLE_EVENTS || {}));
  const handlers = new Map();

  handlers.set(BATTLE_EVENTS.BATTLE_RESET, () => {
    clearLogs();
    hud.clearFloats();
    actorLayer.resetActors();
    const snap = engine.getSnapshot();
    const mainName = snap?.main?.name || getMainDef().name;
    const bossName = snap?.boss?.name || getBossDef().name;
    pushLog(`Bắt đầu trận mới — ${mainName} vs ${bossName}.`);
  });

  handlers.set(BATTLE_EVENTS.ACTION_START, (p = {}) => {
    const bossDef = getBossDef();
    const skName = SKILLS[p.skillId]?.name || p.skillId;
    const actorName = p.casterId === bossDef.id ? bossDef.name : getMainDef().name;
    pushLog(`${actorName}: ${skName}`);
  });

  handlers.set(BATTLE_EVENTS.SP_CAST, (p = {}) => {
    // Phát hiệu ứng hỗ trợ trực tiếp theo sự kiện nguồn (đủ cả 4 ID)
    if (p.id) fxOverlay.triggerSupportCast(p.id);
    const spDef = getSupportDefs().find((x) => x.id === p.id);
    if (spDef) {
      pushLog(`Hỗ trợ ${spDef.name}: ${SKILLS[p.skillId]?.name || p.skillId}`);
    }
  });

  handlers.set(BATTLE_EVENTS.ACTION_HIT, (p = {}) => {
    const isBossTarget = p.targetId === getBossDef().id;
    const side = isBossTarget ? "boss" : "main";
    const absorbed = Number(p.absorbed) || 0;
    const hpDamage = Number(p.hpDamage) || 0;
    const rawDamage = Number(p.damage) || 0;
    const isUlt = Boolean(p.isUlt) || p.skillId === getMainDef().skills.ult;
    const isSupport = Boolean(p.isSupport);

    if (absorbed > 0) {
      hud.pushFloat(side, `CHẮN ${absorbed}`, "shield");
    }
    if (hpDamage > 0 || absorbed === 0) {
      const val = hpDamage > 0 ? hpDamage : rawDamage;
      const isBrokenHit = isBossTarget && Boolean(engine.getSnapshot()?.boss?.isBroken);
      const kind = isUlt ? "ult" : isBrokenHit ? "dmg-heavy" : "dmg";
      if (isUlt && isBossTarget) fxOverlay.setUltDamage(val);
      else hud.pushFloat(side, `-${val}`, kind);
    }

    // Chỉ diễn hoạt chủ thể thật sự ra đòn: SP đánh sẽ không kéo Main lao theo
    if (isBossTarget) {
      if (!isUlt) {
        if (!isSupport) {
          actorLayer.playAttack("main", getMainDef().color || "#22c55e");
        }
        actorLayer.playHit("boss", {
          isBroken: Boolean(engine.getSnapshot()?.boss?.isBroken),
          isHeavy: isSupport,
        });
        fxOverlay.triggerShake(isSupport ? 4.0 : 3.5, 0.14);
      }
    } else {
      actorLayer.playAttack("boss", "#ef4444");
      actorLayer.playHit("main", { isHeavy: hpDamage > 0 });
      fxOverlay.triggerShake(hpDamage > 0 ? 5.5 : 3.0, hpDamage > 0 ? 0.22 : 0.14);
      if (hpDamage > 0) fxOverlay.triggerHitStop(0.05);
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
    const mainDef = getMainDef();
    const spDef = getSupportDefs().find((x) => x.id === p.id);
    const queueLabel =
      p.id === "ult" ? SKILLS[mainDef.skills.ult]?.name || "Tuyệt kỹ" : spDef?.name || p.id;
    if (p.id !== "ult") fxOverlay.triggerSupportCutIn(p.id);
    pushLog(`Xếp hàng ${queueLabel} → #${p.position}`);
  });

  handlers.set(BATTLE_EVENTS.ACTION_MISS, () => {
    hud.pushFloat("main", "HỤT!", "miss");
    pushLog(`${getBossDef().name} đánh hụt (MÙ)!`);
  });

  handlers.set(BATTLE_EVENTS.ULT_START, (p = {}) => {
    const curMain = getMainDef();
    fxOverlay.triggerUltCutscene({ id: p.rosterId || curMain.rosterId });
    const ultName = SKILLS[p.skillId || curMain.skills.ult]?.name || "Tuyệt kỹ";
    pushLog(`Tung Nộ: ${ultName}!`);
  });

  handlers.set(BATTLE_EVENTS.BATTLE_END, (p = {}) => {
    pushLog(`Kết thúc: ${p.outcome === "win" ? "THẮNG" : "THUA"} (${p.turns ?? 0} lượt).`);
  });

  for (const [eventName, fn] of handlers.entries()) {
    if (validEvents.has(eventName)) {
      bus.on(eventName, fn);
    }
  }
}

function bootStage6C() {
  const roster = ROSTER;
  const stages = STAGES;

  validateDataIntegrity({ roster, stages });

  const save = loadSave();
  let activeStage = resolveActiveStage(save);
  let activeMainId = resolveActiveMainId(save);
  let activeLineup = buildLineup(activeMainId);
  const slotKeys = activeLineup.supportDefs.map((s) => s.id); // Khớp cố định 3 nút DOM

  save.selectedStage = activeStage.id;
  save.selectedMain = activeMainId;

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
    mainDef: activeLineup.mainDef,
    bossDef: activeStage.boss,
    supportDefs: activeLineup.supportDefs,
  });
  const bgLayer = createBgLayer(W, H);
  const trailBuffer = createTrailBuffer(W, H);
  const actorLayer = createActorLayer(trailBuffer);
  const fxOverlay = createFxOverlay(W, H, {
    onUltImpact: () => engine.commitPendingUlt(),
  });

  fxOverlay.setUltTheme(activeLineup.mainDef.rosterId);

  let fps = 0;
  let hud = null;

  function getNextUnlockedStage() {
    const idx = stages.findIndex((st) => st.id === activeStage.id);
    if (idx < 0 || idx + 1 >= stages.length) return null;
    const next = stages[idx + 1];
    return isStageUnlocked(save, next) ? next : null;
  }

  function renderHudNow(snap = engine.getSnapshot()) {
    if (!hud) return;
    const nextStage = getNextUnlockedStage();
    hud.render(snap, {
      fps,
      logs,
      records: getStageRecord(save, activeStage.id),
      stageLabel: activeStage.label,
      nextStageLabel: nextStage ? nextStage.label : "",
      activeMainId: activeLineup.mainDef.rosterId,
      getStageInfo,
    });
  }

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

  function switchMain(rosterId) {
    const target = roster.find((u) => u.rosterId === rosterId);
    if (!target) return;
    audio.playTap("ui");
    if (target.rosterId === activeMainId) {
      hud.setStageOpen(false);
      renderHudNow();
      return;
    }
    activeMainId = target.rosterId;
    activeLineup = buildLineup(activeMainId);
    save.selectedMain = activeMainId;
    writeSave(save);
    engine.setLineup(activeLineup.mainDef, activeLineup.supportDefs);
    fxOverlay.cancelUltCutscene();
    fxOverlay.setUltTheme(activeMainId);
    hud.clearFloats();
    hud.setStageOpen(false);
    engine.reset();
    renderHudNow();
  }

  function resolveSupportId(rawId) {
    const snap = engine.getSnapshot();
    const idx = slotKeys.indexOf(rawId);
    if (idx >= 0 && snap.supports[idx]) return snap.supports[idx].id;
    return rawId;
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
    hud.clearFloats();
    hud.setStageOpen(false);
    engine.reset();
    fxOverlay.cancelUltCutscene();
    renderHudNow();
  }

  function goNextStage() {
    if (hud.isStageOpen() || fxOverlay.isUltPlaying()) return;
    const next = getNextUnlockedStage();
    if (next) switchStage(next.id);
  }

  hud = createHudLayout(hudRoot, {
    buildTag: CONFIG.build,
    supports: activeLineup.supportDefs,
    elementLabels: ELEMENT_LABELS,
    statuses: STATUSES,
    skills: SKILLS,
    mainUnit: activeLineup.mainDef,
    roster,
    stages,
    onSelectMain: switchMain,
    onNextStage: goNextStage,
  });

  bindBattleFxEvents({
    bus,
    engine,
    actorLayer,
    fxOverlay,
    hud,
    getMainDef: () => activeLineup.mainDef,
    getBossDef: () => activeStage.boss,
    getSupportDefs: () => activeLineup.supportDefs,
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
    onSupport: (rawId) => {
      if (hud.isStageOpen() || fxOverlay.isUltPlaying()) return;
      audio.playTap("skill");
      engine.queueSupport(resolveSupportId(rawId));
    },
    onReset: () => {
      audio.playTap("ui");
      if (hud.armResetConfirm()) {
        hud.clearFloats();
        engine.reset();
        fxOverlay.cancelUltCutscene();
      }
      renderHudNow();
    },
    onReplay: () => {
      audio.playTap("ui");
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
        // Full state reinitialization: dọn sạch key cũ trên save, đồng bộ lại Boss/Lineup/VFX
        const fresh = resetSave();
        for (const key of Object.keys(save)) delete save[key];
        Object.assign(save, fresh);

        activeStage = resolveActiveStage(save);
        activeMainId = resolveActiveMainId(save);
        activeLineup = buildLineup(activeMainId);
        save.selectedStage = activeStage.id;
        save.selectedMain = activeMainId;

        engine.setBoss(activeStage.boss);
        engine.setLineup(activeLineup.mainDef, activeLineup.supportDefs);
        fxOverlay.setUltTheme(activeMainId);
        fxOverlay.cancelUltCutscene();
        hud.clearFloats();
        engine.reset();

        showSound();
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
    actorLayer.render(ctx, snap, fxOverlay.getActorMask());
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
  bootStage6C();
} catch (err) {
  reportError("BOOT ERROR", err.message || String(err), err.stack || "");
}
