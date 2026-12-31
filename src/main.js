import { createBattleEngine } from "./battle/battle_engine.js";
import { createAudio } from "./core/audio.js";
import { CONFIG } from "./core/config.js";
import { installErrorOverlay, reportError } from "./core/error_overlay.js";
import { BATTLE_EVENTS, createEventBus } from "./core/event_bus.js";
import { createGameLoop } from "./core/game_loop.js";
import { ELEMENT_LABELS, SKILLS } from "./data/skills.js";
import { bindRecords, loadSave, writeSave } from "./core/save.js";
import { STATUSES } from "./data/statuses.js";
import { BOSS_UNIT, MAIN_UNIT, SUPPORT_UNITS } from "./data/units.js";
import { createActorLayer } from "./render/actor_layer.js";
import { createBgLayer } from "./render/bg_layer.js";
import { createFxOverlay } from "./render/fx_overlay.js";
import { createTrailBuffer } from "./render/trail_buffer.js";
import { createHudLayout } from "./ui/hud_layout.js";
import { bindInputHandlers } from "./ui/input_handler.js";

installErrorOverlay({ enabled: CONFIG.dev.enableErrorOverlay });

function validateDataIntegrity() {
  for (const id of Object.values(MAIN_UNIT.skills)) {
    if (!SKILLS[id]) throw new Error(`Thiếu skill Main: ${id}`);
  }
  for (const sp of SUPPORT_UNITS) {
    if (!SKILLS[sp.skillId]) throw new Error(`Thiếu skill ${sp.id}: ${sp.skillId}`);
  }
  for (const id of BOSS_UNIT.pattern) {
    if (!SKILLS[id]) throw new Error(`Thiếu skill Boss: ${id}`);
  }
  for (const sk of Object.values(SKILLS)) {
    if (!ELEMENT_LABELS[sk.element]) throw new Error(`Thiếu nhãn hệ cho ${sk.id}`);
    if (Array.isArray(sk.statuses)) {
      for (const st of sk.statuses) {
        if (!STATUSES[st.id]) throw new Error(`Sai status ${st.id} trong ${sk.id}`);
      }
    }
  }
}

function bindBattleFxEvents({ bus, engine, actorLayer, fxOverlay, pushLog, clearLogs }) {
  const validEvents = new Set(Object.values(BATTLE_EVENTS || {}));
  const handlers = new Map();

  const initSnap = engine.getSnapshot();
  let prevMainHp = initSnap?.main?.hp ?? 0;
  let prevMainShield = initSnap?.main?.shield ?? 0;
  let prevBossHp = initSnap?.boss?.hp ?? 0;
  let prevBossStatuses = (initSnap?.boss?.statuses || []).join(",");
  let prevTurn = initSnap?.turnCount ?? 1;

  function syncDelta(snap) {
    if (!snap?.main || !snap?.boss) return;
    const turnCount = snap.turnCount ?? prevTurn;
    const isReset =
      turnCount < prevTurn ||
      (turnCount === 1 && snap.boss.hp === snap.boss.maxHp && prevMainHp === 0);

    if (isReset) {
      actorLayer.resetActors();
      prevMainHp = snap.main.hp;
      prevMainShield = snap.main.shield ?? 0;
      prevBossHp = snap.boss.hp;
      prevBossStatuses = (snap.boss.statuses || []).join(",");
      prevTurn = turnCount;
      return;
    }

    const curShield = snap.main.shield ?? 0;
    if (curShield > prevMainShield) fxOverlay.triggerSupportCast("shield");
    if (snap.main.hp > prevMainHp) fxOverlay.triggerSupportCast("heal");
    const curBossStatuses = (snap.boss.statuses || []).join(",");
    if (curBossStatuses.includes("blind") && !prevBossStatuses.includes("blind")) {
      fxOverlay.triggerSupportCast("blind");
    }

    if (snap.boss.hp < prevBossHp) {
      actorLayer.playAttack("main", "#fb923c");
      actorLayer.playHit("boss", { isBroken: Boolean(snap.boss.isBroken), isHeavy: false });
      fxOverlay.triggerShake(3.5, 0.14);
    }
    if (snap.main.hp < prevMainHp) {
      actorLayer.playAttack("boss", "#ef4444");
      actorLayer.playHit("main", { isHeavy: true });
      fxOverlay.triggerShake(5.5, 0.22);
      fxOverlay.triggerHitStop(0.05);
    }

    prevMainHp = snap.main.hp;
    prevMainShield = curShield;
    prevBossHp = snap.boss.hp;
    prevBossStatuses = curBossStatuses;
    prevTurn = turnCount;
  }

  handlers.set(BATTLE_EVENTS.BATTLE_RESET, () => {
    clearLogs();
    actorLayer.resetActors();
    const snap = engine.getSnapshot();
    prevMainHp = snap?.main?.hp ?? 0;
    prevMainShield = snap?.main?.shield ?? 0;
    prevBossHp = snap?.boss?.hp ?? 0;
    prevBossStatuses = (snap?.boss?.statuses || []).join(",");
    prevTurn = snap?.turnCount ?? 1;
    pushLog("Bắt đầu trận mới — dữ liệu sạch.");
  });

  handlers.set(BATTLE_EVENTS.ARMOR_BREAK, (p = {}) => {
    actorLayer.playHit("boss", { isBroken: true, isHeavy: true });
    fxOverlay.triggerBreakFlash(Boolean(p.canceledCharge));
    pushLog(`VỠ GIÁP!${p.canceledCharge ? " (Hủy đòn NGUY!)" : ""}`);
  });

  handlers.set(BATTLE_EVENTS.BREAK_RECOVER, () => {
    pushLog("Boss hồi giáp + gắn KHÁNG.");
  });

  handlers.set(BATTLE_EVENTS.SP_QUEUED, (p = {}) => {
    fxOverlay.triggerSupportCutIn(p.id);
    pushLog(`Xếp hàng ${p.id} → #${p.position}`);
  });

  handlers.set(BATTLE_EVENTS.ACTION_MISS, () => {
    pushLog("Boss đánh hụt (MÙ)!");
  });

  handlers.set(BATTLE_EVENTS.ULT_START, () => {
    actorLayer.playAttack("main", "#facc15");
    actorLayer.playHit("boss", { isBroken: Boolean(engine.getSnapshot()?.boss?.isBroken), isHeavy: true });
    fxOverlay.triggerUltCutscene();
    pushLog("Tung NỘ (cut-scene Tầng 4).");
  });

  handlers.set(BATTLE_EVENTS.BATTLE_END, (p = {}) => {
    syncDelta(engine.getSnapshot());
    pushLog(`Kết thúc: ${p.outcome === "win" ? "THẮNG" : "THUA"} (${p.turns ?? 0} lượt).`);
  });

  const boundNames = [];
  for (const [eventName, fn] of handlers.entries()) {
    if (validEvents.has(eventName)) {
      bus.on(eventName, fn);
      boundNames.push(eventName);
    }
  }

  return { boundNames, syncDelta };
}

function bootStage4() {
  validateDataIntegrity();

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

  const engine = createBattleEngine({ bus });
  const bgLayer = createBgLayer(W, H);
  const trailBuffer = createTrailBuffer(W, H);
  const actorLayer = createActorLayer(trailBuffer);
  const fxOverlay = createFxOverlay(W, H);
  const hud = createHudLayout(hudRoot, { buildTag: CONFIG.build, supports: SUPPORT_UNITS });

  const { boundNames, syncDelta } = bindBattleFxEvents({
    bus,
    engine,
    actorLayer,
    fxOverlay,
    pushLog,
    clearLogs,
  });

  const save = loadSave();
  bindRecords(bus, BATTLE_EVENTS, save, pushLog);
  createAudio(bus, BATTLE_EVENTS, () => save.sound);
  const { soundBtn } = hud.elements;
  const showSound = () => (soundBtn.textContent = save.sound ? "ÂM BẬT" : "ÂM TẮT");
  soundBtn.addEventListener("click", () => {
    save.sound = !save.sound;
    writeSave(save);
    showSound();
  });
  showSound();

  let lastObservedSnapKey = "";
  function observeSnapshotFx(snap) {
    if (!snap?.main || !snap?.boss) return;
    const statusKey = (snap.boss.statuses || []).join(",");
    const key = `${snap.turnCount}|${snap.phase}|${snap.main.hp}|${snap.main.shield ?? 0}|${snap.boss.hp}|${statusKey}`;
    if (key === lastObservedSnapKey) return;
    lastObservedSnapKey = key;
    if (!boundNames.includes("turn_end")) {
      syncDelta(snap);
    }
  }

  let fps = 0;

  bindInputHandlers(hud.elements, {
    onBasic: () => engine.playerBasic(),
    onSkill: () => engine.playerSkill(),
    onUlt: () => engine.queueUlt(),
    onSupport: (id) => engine.queueSupport(id),
    onReset: () => {
      if (hud.armResetConfirm()) engine.reset();
      hud.render(engine.getSnapshot(), { fps, logs });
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

    hud.render(snap, { fps, logs });
  }

  const loop = createGameLoop({
    update: (dt) => {
      engine.update(dt);
      bgLayer.update(dt);
      const snap = engine.getSnapshot();
      observeSnapshotFx(snap);
      if (!fxOverlay.isHitStopped()) {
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
  bootStage4();
} catch (err) {
  reportError("BOOT ERROR", err.message || String(err), err.stack || "");
}
