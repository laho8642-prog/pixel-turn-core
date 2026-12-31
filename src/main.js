import { createBattleEngine, PHASE } from "./battle/battle_engine.js";
import { CONFIG } from "./core/config.js";
import { installErrorOverlay, reportError } from "./core/error_overlay.js";
import { BATTLE_EVENTS, createEventBus } from "./core/event_bus.js";
import { createGameLoop } from "./core/game_loop.js";
import { ELEMENT_LABELS, SKILLS } from "./data/skills.js";
import { STATUSES } from "./data/statuses.js";
import { BOSS_UNIT, MAIN_UNIT, SUPPORT_UNITS } from "./data/units.js";

installErrorOverlay({ enabled: CONFIG.dev.enableErrorOverlay });

function validateDataIntegrity() {
  for (const id of Object.values(MAIN_UNIT.skills)) {
    if (!SKILLS[id]) throw new Error(`Thieu skill Main: ${id}`);
  }
  for (const sp of SUPPORT_UNITS) {
    if (!SKILLS[sp.skillId]) throw new Error(`Thieu skill ${sp.id}: ${sp.skillId}`);
  }
  for (const id of BOSS_UNIT.pattern) {
    if (!SKILLS[id]) throw new Error(`Thieu skill Boss: ${id}`);
  }
  for (const sk of Object.values(SKILLS)) {
    if (!ELEMENT_LABELS[sk.element]) throw new Error(`Thieu he cho ${sk.id}`);
    if (Array.isArray(sk.statuses)) {
      for (const st of sk.statuses) {
        if (!STATUSES[st.id]) throw new Error(`Sai status ${st.id} trong ${sk.id}`);
      }
    }
  }
}

function hitRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

function statusTags(ids) {
  return ids.map((id) => STATUSES[id]?.shortTag || id).join(" ");
}

function bootStage2() {
  validateDataIntegrity();

  const canvas = document.getElementById("game-canvas");
  if (!canvas) throw new Error("Khong tim thay #game-canvas.");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Khong tao duoc Canvas 2D.");

  const { logicalWidth: W, logicalHeight: H, maxDt } = CONFIG.display;
  canvas.width = W;
  canvas.height = H;
  ctx.imageSmoothingEnabled = false;

  const bus = createEventBus();
  const logs = [];
  let matchesPlayed = 0;

  function pushLog(msg) {
    logs.unshift(msg);
    if (logs.length > 3) logs.length = 3;
  }

  bus.on(BATTLE_EVENTS.BATTLE_RESET, () => {
    logs.length = 0;
    pushLog("RESET sach -> san sang tran moi");
  });
  bus.on(BATTLE_EVENTS.ARMOR_BREAK, (p) => pushLog(`EV: ARMOR_BREAK ${p.canceledCharge ? "(HUY NGUY!)" : ""}`));
  bus.on(BATTLE_EVENTS.BREAK_RECOVER, () => pushLog("EV: BREAK_RECOVER + KHANG"));
  bus.on(BATTLE_EVENTS.SP_QUEUED, (p) => pushLog(`EV: QUEUE ${p.id} -> #${p.position}`));
  bus.on(BATTLE_EVENTS.SP_PRESERVED, (p) => pushLog(`EV: BAO LUU ${p.id} (${p.charge}%)`));
  bus.on(BATTLE_EVENTS.ACTION_MISS, () => pushLog("EV: BOSS MISS (MU)"));
  bus.on(BATTLE_EVENTS.ULT_START, () => pushLog("EV: ULT_START (full cut-scene T4)"));
  bus.on(BATTLE_EVENTS.BATTLE_END, (p) => {
    matchesPlayed += 1;
    pushLog(`EV: KET THUC ${p.outcome.toUpperCase()} | Tran #${matchesPlayed}`);
  });

  const engine = createBattleEngine({ bus });

  const BTN = {
    sp0: { x: 8, y: 158, w: 68, h: 54, id: "sp_01", label: "SP1 KHIEN" },
    sp1: { x: 82, y: 158, w: 68, h: 54, id: "sp_02", label: "SP2 HOI" },
    sp2: { x: 156, y: 158, w: 68, h: 54, id: "sp_03", label: "SP3 MU" },
    basic: { x: 256, y: 158, w: 68, h: 54, label: "DANH (+1)" },
    skill: { x: 330, y: 158, w: 68, h: 54, label: "KY (-1)" },
    ult: { x: 404, y: 158, w: 68, h: 54, label: "NO (ULT)" },
    reset: { x: 400, y: 226, w: 72, h: 36, label: "RESET" },
  };

  let fps = 0;

  canvas.addEventListener("pointerdown", (ev) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((ev.clientX - rect.left) * W) / rect.width;
    const y = ((ev.clientY - rect.top) * H) / rect.height;

    if (hitRect(x, y, BTN.reset)) return engine.reset();
    if (hitRect(x, y, BTN.sp0)) return engine.queueSupport(BTN.sp0.id);
    if (hitRect(x, y, BTN.sp1)) return engine.queueSupport(BTN.sp1.id);
    if (hitRect(x, y, BTN.sp2)) return engine.queueSupport(BTN.sp2.id);
    if (hitRect(x, y, BTN.basic)) return engine.playerBasic();
    if (hitRect(x, y, BTN.skill)) return engine.playerSkill();
    if (hitRect(x, y, BTN.ult)) return engine.queueUlt();
  });

  const errBtn = document.getElementById("dev-error-btn");
  if (errBtn) {
    errBtn.addEventListener("click", () => {
      setTimeout(() => {
        throw new Error("Test chuong bao chay Tang 2.");
      }, 0);
    });
  }

  function drawBar(x, y, w, h, ratio, fill, bg = "#0b1018") {
    ctx.fillStyle = bg;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = fill;
    ctx.fillRect(x, y, Math.round(w * Math.max(0, Math.min(1, ratio))), h);
  }

  function drawBtn(r, topText, subText, active, accent, badge = 0) {
    ctx.fillStyle = active ? "#1e293b" : "#111827";
    ctx.fillRect(r.x, r.y, r.w, r.h);
    ctx.strokeStyle = active ? accent : "#334155";
    ctx.lineWidth = active ? 2 : 1;
    ctx.strokeRect(r.x + 1, r.y + 1, r.w - 2, r.h - 2);

    ctx.fillStyle = active ? "#f8fafc" : "#64748b";
    ctx.font = "9px monospace";
    ctx.fillText(topText, r.x + 5, r.y + 18);
    ctx.fillStyle = active ? accent : "#475569";
    ctx.fillText(subText, r.x + 5, r.y + 34);

    if (badge > 0) {
      ctx.fillStyle = "#facc15";
      ctx.fillRect(r.x + r.w - 17, r.y + 3, 14, 14);
      ctx.fillStyle = "#0b1018";
      ctx.fillText(String(badge), r.x + r.w - 13, r.y + 13);
    }
  }

  function render() {
    const snap = engine.getSnapshot();
    const isMyTurn = snap.phase === PHASE.PLAYER_TURN;
    const ended = snap.phase === PHASE.WIN || snap.phase === PHASE.LOSE;

    ctx.fillStyle = "#141c2b";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, W - 2, H - 2);

    // Thanh top: Luot + SP diem + thu tu
    ctx.fillStyle = "#0b1018";
    ctx.fillRect(6, 5, 410, 18);
    ctx.fillStyle = "#38bdf8";
    ctx.font = "9px monospace";
    const orderStr = snap.order.map((o) => (o === "main" ? "M" : "B")).join(">");
    ctx.fillText(
      `T2 | L${snap.turnCount} | SP:${snap.skillPoints}/${snap.maxSkillPoints} | ${orderStr} | FPS:${fps}`,
      12,
      17
    );

    // Hop Boss info
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(246, 28, 224, 38);
    drawBar(252, 33, 140, 8, snap.boss.hp / snap.boss.maxHp, "#ef4444");
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(`HP ${snap.boss.hp}/${snap.boss.maxHp}`, 398, 40);

    // Vach Break (4 vach)
    for (let i = 0; i < snap.boss.maxToughness; i += 1) {
      ctx.fillStyle = i < snap.boss.toughness ? "#facc15" : "#334155";
      ctx.fillRect(252 + i * 26, 46, 22, 6);
    }
    ctx.fillStyle = snap.boss.telegraph ? "#ef4444" : "#cbd5e1";
    const bossTag = snap.boss.telegraph ? "NGUY!" : statusTags(snap.boss.statuses);
    ctx.fillText(bossTag || "YEU: LUA/LOI", 362, 52);

    // San dau hop xam
    ctx.fillStyle = snap.hitFlash.main > 0 ? "#ffffff" : snap.main.color;
    ctx.fillRect(36, 78, 44, 44);
    drawBar(26, 128, 92, 7, snap.main.hp / snap.main.maxHp, "#22c55e");
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(`M:${snap.main.hp}/${snap.main.maxHp} K:${snap.main.shield}`, 26, 146);
    ctx.fillStyle = "#facc15";
    ctx.fillText(`NO:${snap.main.energy}% ${statusTags(snap.main.statuses)}`, 126, 134);

    ctx.fillStyle = snap.hitFlash.boss > 0 ? "#ffffff" : snap.boss.color;
    ctx.fillRect(360, 74, 58, 48);
    if (snap.boss.isBroken) {
      ctx.strokeStyle = "#f43f5e";
      ctx.lineWidth = 2;
      ctx.strokeRect(358, 72, 62, 52);
    }

    // Banner trung tam
    ctx.fillStyle = "rgba(11,16,24,0.8)";
    ctx.fillRect(102, 78, 240, 26);
    ctx.fillStyle = ended ? (snap.phase === PHASE.WIN ? "#4ade80" : "#f87171") : "#f8fafc";
    ctx.font = "10px monospace";
    ctx.fillText(snap.banner, 110, 95);

    // 3 nut SP trai
    [BTN.sp0, BTN.sp1, BTN.sp2].forEach((r, idx) => {
      const sp = snap.supports[idx];
      drawBtn(r, r.label, sp.ready ? "SAN SANG" : `${sp.charge}%`, !ended && sp.ready, sp.color, sp.queuePos);
    });

    // 3 nut Main phai
    drawBtn(BTN.basic, BTN.basic.label, "+22 NO", isMyTurn, "#22c55e");
    drawBtn(BTN.skill, BTN.skill.label, "2 BREAK", isMyTurn && snap.skillPoints > 0, "#fb923c");
    drawBtn(BTN.ult, BTN.ult.label, `${snap.main.energy}%`, !ended && snap.main.energy >= snap.main.maxEnergy, "#facc15", snap.ultQueuePos);

    // Log Event Bus + nut Reset
    ctx.fillStyle = "#0b1018";
    ctx.fillRect(8, 222, 386, 42);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "9px monospace";
    for (let i = 0; i < 3; i += 1) {
      ctx.fillText(logs[i] || "-", 14, 234 + i * 12);
    }
    drawBtn(BTN.reset, "RESET", `#${matchesPlayed}`, true, "#38bdf8");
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
  bootStage2();
} catch (err) {
  reportError("BOOT ERROR", err.message || String(err), err.stack || "");
}
