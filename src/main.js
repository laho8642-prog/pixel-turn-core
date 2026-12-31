import { createBattleEngine } from "./battle/battle_engine.js";
import { CONFIG } from "./core/config.js";
import { installErrorOverlay, reportError } from "./core/error_overlay.js";
import { BATTLE_EVENTS, createEventBus } from "./core/event_bus.js";
import { createGameLoop } from "./core/game_loop.js";
import { ELEMENT_LABELS, SKILLS } from "./data/skills.js";
import { STATUSES } from "./data/statuses.js";
import { BOSS_UNIT, MAIN_UNIT, SUPPORT_UNITS } from "./data/units.js";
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

function drawArenaPlaceholder(ctx, W, H, snap) {
  // Nền tối dịu 2 tầng để kiểm tra tương phản trước Tầng 4
  ctx.fillStyle = "#162033";
  ctx.fillRect(0, 0, W, 118);
  ctx.fillStyle = "#1b283f";
  ctx.fillRect(0, 118, W, H - 118);
  ctx.fillStyle = "#263654";
  ctx.fillRect(0, 117, W, 2);

  // Bệ đứng Boss (góc trên-phải, xa camera)
  ctx.fillStyle = "#0e1524";
  ctx.fillRect(284, 130, 88, 16);
  ctx.fillStyle = "#283952";
  ctx.fillRect(288, 126, 80, 14);

  // Bệ đứng Main (góc dưới-trái, sau vai)
  ctx.fillStyle = "#0e1524";
  ctx.fillRect(102, 180, 108, 22);
  ctx.fillStyle = "#2e415e";
  ctx.fillRect(106, 174, 100, 20);

  // Khối đại diện Boss
  ctx.fillStyle = snap.hitFlash.boss > 0 ? "#ffffff" : snap.boss.color;
  ctx.fillRect(300, 76, 56, 56);
  if (snap.boss.isBroken) {
    ctx.strokeStyle = "#f43f5e";
    ctx.lineWidth = 2;
    ctx.strokeRect(298, 74, 60, 60);
  } else if (snap.boss.telegraph) {
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;
    ctx.strokeRect(296, 72, 64, 64);
  }

  // Khối đại diện Main (sau vai)
  ctx.fillStyle = snap.hitFlash.main > 0 ? "#ffffff" : snap.main.color;
  ctx.fillRect(130, 126, 52, 54);
  if (snap.main.shield > 0) {
    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.strokeRect(126, 122, 60, 62);
  }
}

function bootStage3() {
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
  function pushLog(msg) {
    logs.unshift(msg);
    if (logs.length > 16) logs.length = 16;
  }

  bus.on(BATTLE_EVENTS.BATTLE_RESET, () => {
    logs.length = 0;
    pushLog("Bắt đầu trận mới — dữ liệu sạch.");
  });
  bus.on(BATTLE_EVENTS.ARMOR_BREAK, (p) => {
    pushLog(`VỠ GIÁP!${p.canceledCharge ? " (Hủy đòn NGUY!)" : ""}`);
  });
  bus.on(BATTLE_EVENTS.BREAK_RECOVER, () => pushLog("Boss hồi giáp + gắn KHÁNG."));
  bus.on(BATTLE_EVENTS.SP_QUEUED, (p) => pushLog(`Xếp hàng ${p.id} → #${p.position}`));
  bus.on(BATTLE_EVENTS.SP_PRESERVED, (p) => pushLog(`Bảo lưu ${p.id} (${p.charge}%)`));
  bus.on(BATTLE_EVENTS.ACTION_MISS, () => pushLog("Boss đánh hụt (MÙ)!"));
  bus.on(BATTLE_EVENTS.ULT_START, () => pushLog("Tung NỘ (sẽ cắm cut-scene ở Tầng 4)."));
  bus.on(BATTLE_EVENTS.BATTLE_END, (p) => {
    pushLog(`Kết thúc: ${p.outcome === "win" ? "THẮNG" : "THUA"} (${p.turns} lượt).`);
  });

  const engine = createBattleEngine({ bus });
  const hud = createHudLayout(hudRoot, { buildTag: CONFIG.build, supports: SUPPORT_UNITS });

  bindInputHandlers(hud.elements, {
    onBasic: () => engine.playerBasic(),
    onSkill: () => engine.playerSkill(),
    onUlt: () => engine.queueUlt(),
    onSupport: (id) => engine.queueSupport(id),
    onReset: () => engine.reset(),
    onToggleLog: () => hud.toggleLog(),
    onCloseLog: () => hud.setLogOpen(false),
    onDevError: () => {
      setTimeout(() => {
        throw new Error(`Test chuông báo cháy (${CONFIG.build}).`);
      }, 0);
    },
  });

  let fps = 0;

  function render() {
    const snap = engine.getSnapshot();
    drawArenaPlaceholder(ctx, W, H, snap);
    hud.render(snap, { fps, logs });
  }

  const loop = createGameLoop({
    update: (dt) => engine.update(dt),
    render,
    maxDt,
    onFps: (v) => { fps = v; },
    onFatalError: (err) => reportError("LOOP STOPPED", err.message || String(err), err.stack || ""),
  });

  loop.start();
}

try {
  bootStage3();
} catch (err) {
  reportError("BOOT ERROR", err.message || String(err), err.stack || "");
}
