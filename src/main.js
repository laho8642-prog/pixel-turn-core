import { CONFIG } from "./core/config.js";
import { installErrorOverlay, reportError } from "./core/error_overlay.js";
import { BATTLE_EVENTS, createEventBus } from "./core/event_bus.js";
import { createGameLoop } from "./core/game_loop.js";
import { ELEMENT_LABELS, SKILLS } from "./data/skills.js";
import { STATUSES } from "./data/statuses.js";
import { BOSS_UNIT, MAIN_UNIT, SUPPORT_UNITS } from "./data/units.js";

installErrorOverlay({ enabled: CONFIG.dev.enableErrorOverlay });

function validateDataIntegrity() {
  const mainSkillIds = Object.values(MAIN_UNIT.skills);
  for (const id of mainSkillIds) {
    if (!SKILLS[id]) throw new Error(`Thiếu skill của Main: ${id}`);
  }
  for (const sp of SUPPORT_UNITS) {
    if (!SKILLS[sp.skillId]) throw new Error(`Thiếu skill của ${sp.id}: ${sp.skillId}`);
  }
  for (const id of BOSS_UNIT.pattern) {
    if (!SKILLS[id]) throw new Error(`Thiếu skill của Boss: ${id}`);
  }
  for (const skill of Object.values(SKILLS)) {
    if (!ELEMENT_LABELS[skill.element]) {
      throw new Error(`Thiếu nhãn hệ cho skill ${skill.id}: ${skill.element}`);
    }
    if (Array.isArray(skill.statuses)) {
      for (const entry of skill.statuses) {
        if (!STATUSES[entry.id]) {
          throw new Error(`Skill ${skill.id} trỏ sai status: ${entry.id}`);
        }
      }
    }
  }
  const { minBars, maxBars } = CONFIG.breakSystem;
  if (BOSS_UNIT.maxToughness < minBars || BOSS_UNIT.maxToughness > maxBars) {
    throw new Error(`Break của Boss (${BOSS_UNIT.maxToughness}) ngoài khoảng ${minBars}-${maxBars}`);
  }
}

function bootStage1() {
  validateDataIntegrity();

  const canvas = document.getElementById("game-canvas");
  if (!canvas) throw new Error("Không tìm thấy #game-canvas.");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Không khởi tạo được Canvas 2D.");

  const { logicalWidth: W, logicalHeight: H, maxDt } = CONFIG.display;
  canvas.width = W;
  canvas.height = H;
  ctx.imageSmoothingEnabled = false;

  const bus = createEventBus();
  const state = {
    fps: 0,
    lastDt: 0,
    pulse: 0,
    tapCount: 0,
    lastEvent: "chờ chạm...",
    lastPos: null,
  };

  bus.on(BATTLE_EVENTS.TURN_CHANGED, (payload) => {
    state.lastEvent = `event_bus OK #${payload.count} (${payload.x},${payload.y})`;
  });

  canvas.addEventListener("pointerdown", (event) => {
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(W - 1, Math.round(((event.clientX - rect.left) * W) / rect.width)));
    const y = Math.max(0, Math.min(H - 1, Math.round(((event.clientY - rect.top) * H) / rect.height)));
    state.tapCount += 1;
    state.lastPos = { x, y };
    bus.emit(BATTLE_EVENTS.TURN_CHANGED, { count: state.tapCount, x, y });
  });

  const testBtn = document.getElementById("dev-error-btn");
  if (testBtn) {
    testBtn.addEventListener("click", () => {
      setTimeout(() => {
        throw new Error("Test chuông báo cháy Tầng 1 — loop vẫn an toàn.");
      }, 0);
    });
  }

  function update(dt) {
    state.pulse += dt * 4;
  }

  function render() {
    ctx.fillStyle = "#141c2b";
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "#38bdf8";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, W - 2, H - 2);

    ctx.fillStyle = "#0b1018";
    ctx.fillRect(10, 10, W - 20, 26);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "10px monospace";
    ctx.fillText(
      `TANG 1 DATA OK | ${W}x${H} | FPS:${state.fps} | dt<=${maxDt}`,
      18,
      26
    );

    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(`MAIN: ${MAIN_UNIT.name} | HP ${MAIN_UNIT.maxHp} | SPD ${MAIN_UNIT.spd}`, 18, 56);
    ctx.fillStyle = "#94a3b8";
    ctx.fillText(
      `BOSS: ${BOSS_UNIT.name} | HP ${BOSS_UNIT.maxHp} | BREAK ${BOSS_UNIT.maxToughness} (${BOSS_UNIT.weaknesses.map((e) => ELEMENT_LABELS[e]).join("/")})`,
      18,
      74
    );

    ctx.fillStyle = "#cbd5e1";
    ctx.fillText("SUPPORT (3 slot doc lap):", 18, 102);
    SUPPORT_UNITS.forEach((sp, i) => {
      const y = 120 + i * 20;
      const skill = SKILLS[sp.skillId];
      ctx.fillStyle = sp.color;
      ctx.fillRect(18, y - 8, 8, 8);
      ctx.fillStyle = "#e2e8f0";
      ctx.fillText(
        `${sp.id} ${sp.name} [${sp.roleLabel}] -> ${skill.name} (${sp.startCharge}%)`,
        32,
        y
      );
    });

    const totalSkills = Object.keys(SKILLS).length;
    const totalStatuses = Object.keys(STATUSES).length;
    ctx.fillStyle = "#facc15";
    ctx.fillText(`DATA: ${totalSkills} skills | ${totalStatuses} statuses | 0 loi cheo`, 18, 194);

    // Nhịp tim game_loop
    const pulseX = 18 + Math.round((Math.sin(state.pulse) * 0.5 + 0.5) * 120);
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(18, 212, 132, 8);
    ctx.fillStyle = "#22c55e";
    ctx.fillRect(pulseX, 212, 12, 8);

    ctx.fillStyle = "#94a3b8";
    ctx.fillText(`BUS: ${state.lastEvent}`, 18, 240);

    if (state.lastPos) {
      ctx.fillStyle = "#f43f5e";
      ctx.fillRect(state.lastPos.x - 4, state.lastPos.y, 9, 1);
      ctx.fillRect(state.lastPos.x, state.lastPos.y - 4, 1, 9);
    }
  }

  const loop = createGameLoop({
    update,
    render,
    maxDt,
    onFps: (fps, dt) => {
      state.fps = fps;
      state.lastDt = dt;
    },
    onFatalError: (err) => {
      reportError("LOOP STOPPED", err.message || String(err), err.stack || "");
    },
  });

  loop.start();
}

try {
  bootStage1();
} catch (err) {
  reportError("BOOT ERROR", err.message || String(err), err.stack || "");
}
