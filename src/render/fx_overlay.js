import { SKILLS } from "../data/skills.js";
import { ROSTER } from "../data/units.js";
import { getSpriteEntry } from "./actor_layer.js";
import { createUltCutscene } from "./ult_cutscene.js";

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const SUB_TEXT_COLORS = {
  rayquaza: "#86efac",
  shield: "#fca5a5",
  groudon: "#fca5a5",
  heal: "#7dd3fc",
  kyogre: "#7dd3fc",
  blind: "#d8b4fe",
  giratina: "#d8b4fe",
};

const SUPPORT_META = new Map();
for (const u of ROSTER) {
  const meta = {
    label: u.name.toUpperCase(),
    skillName: SKILLS[u.supportSkillId]?.name || u.supportRoleTag || "",
    color: u.color || "#38bdf8",
    subColor: SUB_TEXT_COLORS[u.supportId] || SUB_TEXT_COLORS[u.rosterId] || "#fde047",
    sprite: u.sprite || null,
  };
  SUPPORT_META.set(u.supportId, meta);
  SUPPORT_META.set(u.rosterId, meta);
}

const MAIN_CENTER = { x: 152, y: 146 };
const BOSS_CENTER = { x: 322, y: 104 };

export function createFxOverlay(width = 480, height = 270, { onUltImpact = null } = {}) {
  let shakeTime = 0;
  let shakeDuration = 0.28;
  let shakeMagnitude = 0;
  let hitStopTime = 0;

  let cutInTimer = 0;
  const cutInDuration = 0.72;
  let cutInMeta = null;

  let spEffectId = "";
  let spEffectTimer = 0;
  const spEffectDuration = 0.52;

  let breakVignette = 0;
  let flashAlpha = 0;
  let flashColor = "#ffffff";

  // Tải trước cả mặt trước lẫn mặt sau của Bộ Tứ để đổi Main/Support không bị chớp
  for (const u of ROSTER) {
    if (u.sprite) getSpriteEntry(u.sprite);
    if (u.spriteBack) getSpriteEntry(u.spriteBack);
  }

  function triggerShake(magnitude = 4, duration = 0.16) {
    shakeMagnitude = Math.max(shakeMagnitude, magnitude);
    shakeDuration = Math.max(0.08, Math.max(shakeTime, duration));
    shakeTime = Math.max(shakeTime, duration);
  }

  function triggerHitStop(duration = 0.045) {
    hitStopTime = Math.max(hitStopTime, duration);
  }

  const ult = createUltCutscene({
    width,
    height,
    target: BOSS_CENTER,
    onImpact: () => {
      triggerShake(9, 0.45);
      triggerHitStop(0.08);
      if (typeof onUltImpact === "function") onUltImpact();
    },
  });

  function triggerSupportCutIn(id) {
    cutInMeta = SUPPORT_META.get(id) || {
      label: String(id || "SP").toUpperCase(),
      skillName: "",
      color: "#38bdf8",
      subColor: "#fde047",
      sprite: null,
    };
    cutInTimer = cutInDuration;
  }

  function triggerSupportCast(id) {
    spEffectId = id;
    spEffectTimer = spEffectDuration;
    if (id === "shield" || id === "groudon") {
      flashColor = "#f59e0b";
      flashAlpha = 0.2;
    } else if (id === "heal" || id === "kyogre") {
      flashColor = "#38bdf8";
      flashAlpha = 0.2;
    } else if (id === "blind" || id === "giratina") {
      flashColor = "#a855f7";
      flashAlpha = 0.24;
      triggerShake(4.5, 0.18);
    } else if (id === "rayquaza") {
      flashColor = "#22c55e";
      flashAlpha = 0.22;
      triggerShake(4.5, 0.18);
    }
  }

  function triggerBreakFlash(canceledCharge = false) {
    flashColor = canceledCharge ? "#facc15" : "#fb923c";
    flashAlpha = 0.44;
    triggerShake(7.5, 0.3);
    triggerHitStop(0.06);
  }

  function update(dt, snap) {
    if (hitStopTime > 0) hitStopTime = Math.max(0, hitStopTime - dt);
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime === 0) shakeMagnitude = 0;
    }
    ult.update(dt, snap);
    if (cutInTimer > 0) cutInTimer = Math.max(0, cutInTimer - dt);
    if (spEffectTimer > 0) spEffectTimer = Math.max(0, spEffectTimer - dt);
    if (flashAlpha > 0) flashAlpha = Math.max(0, flashAlpha - dt * 2.2);

    const wantBreak = snap?.boss?.isBroken ? 0.26 : 0;
    breakVignette += (wantBreak - breakVignette) * Math.min(1, dt * 5);
  }

  function getShakeOffset() {
    if (shakeTime <= 0 || shakeMagnitude <= 0) return { x: 0, y: 0 };
    const strength = shakeMagnitude * (shakeTime / Math.max(0.08, shakeDuration));
    return {
      x: Math.round((Math.random() * 2 - 1) * strength),
      y: Math.round((Math.random() * 2 - 1) * strength),
    };
  }

  function drawBreakVignette(ctx) {
    if (breakVignette < 0.03) return;
    const threshold = breakVignette * 16;
    ctx.save();
    ctx.fillStyle = "rgba(250, 204, 21, 0.24)";
    for (let y = 0; y < height; y += 4) {
      for (let x = 0; x < width; x += 4) {
        if (x >= 56 && x <= width - 56 && y >= 32) continue;
        const bayer = BAYER_4X4[(y >> 2) & 3][(x >> 2) & 3];
        if (bayer < threshold) ctx.fillRect(x, y, 2, 2);
      }
    }
    ctx.restore();
  }

  function drawSupportCutIn(ctx) {
    if (cutInTimer <= 0 || !cutInMeta) return;
    const t = 1 - cutInTimer / cutInDuration;
    const slide =
      t < 0.18
        ? 1 - (1 - t / 0.18) ** 3
        : t > 0.82
        ? Math.max(0, (1 - t) / 0.18)
        : 1;

    const barW = 172;
    const barH = 38;
    const x = Math.round(-barW + (barW + 8) * slide);
    const y = 106;

    ctx.save();
    ctx.imageSmoothingEnabled = false;

    ctx.fillStyle = "rgba(8, 13, 24, 0.94)";
    ctx.fillRect(x, y, barW, barH);
    ctx.fillStyle = cutInMeta.color;
    ctx.fillRect(x, y, 4, barH);
    ctx.fillRect(x + barW - 3, y, 3, barH);
    ctx.fillRect(x + 4, y + barH - 1, barW - 7, 1);

    ctx.globalAlpha = 0.22;
    ctx.fillStyle = cutInMeta.color;
    ctx.fillRect(x + 4, y, 38, barH - 1);
    ctx.globalAlpha = 1;

    const entry = cutInMeta.sprite ? getSpriteEntry(cutInMeta.sprite) : null;
    if (entry?.state === "ready") {
      ctx.save();
      ctx.beginPath();
      ctx.rect(x + 5, y + 1, 36, barH - 2);
      ctx.clip();
      const scale = Math.min(34 / entry.w, 34 / entry.h);
      const dw = Math.max(1, Math.round(entry.w * scale));
      const dh = Math.max(1, Math.round(entry.h * scale));
      ctx.drawImage(
        entry.color,
        Math.round(x + 23 - dw / 2),
        Math.round(y + barH / 2 - dh / 2),
        dw,
        dh
      );
      ctx.restore();
    }

    const tx = x + 47;
    const maxTextW = barW - 54;
    ctx.fillStyle = "#f8fafc";
    ctx.font = "900 11px system-ui, sans-serif";
    ctx.fillText(cutInMeta.label, tx, y + 16, maxTextW);
    if (cutInMeta.skillName) {
      ctx.fillStyle = cutInMeta.subColor;
      ctx.font = "bold 9px system-ui, sans-serif";
      ctx.fillText(cutInMeta.skillName, tx, y + 29, maxTextW);
    }

    ctx.restore();
  }

  function drawSupportCastEffect(ctx) {
    if (spEffectTimer <= 0 || !spEffectId) return;
    const p = 1 - spEffectTimer / spEffectDuration;
    const alpha = Math.max(0, 1 - p);

    ctx.save();
    if (spEffectId === "shield" || spEffectId === "groudon") {
      const rx = 42 + p * 26;
      const ry = 32 + p * 18;
      ctx.strokeStyle = `rgba(251, 191, 36, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(MAIN_CENTER.x, MAIN_CENTER.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = `rgba(239, 68, 68, ${(alpha * 0.7).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(MAIN_CENTER.x, MAIN_CENTER.y, rx - 7, ry - 5, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (spEffectId === "heal" || spEffectId === "kyogre") {
      ctx.fillStyle = `rgba(56, 189, 248, ${(alpha * 0.92).toFixed(2)})`;
      for (let i = 0; i < 7; i += 1) {
        const px = MAIN_CENTER.x - 32 + i * 11;
        const py = Math.round(MAIN_CENTER.y + 28 - p * 44 - (i % 3) * 8);
        ctx.fillRect(px, py, 3, 9);
        ctx.fillRect(px - 3, py + 3, 9, 3);
      }
      ctx.fillStyle = `rgba(186, 230, 253, ${(alpha * 0.85).toFixed(2)})`;
      for (let i = 0; i < 4; i += 1) {
        const px = MAIN_CENTER.x - 22 + i * 15;
        const py = Math.round(MAIN_CENTER.y + 18 - p * 38 - (i % 2) * 10);
        ctx.fillRect(px, py, 2, 4);
      }
    } else if (spEffectId === "blind" || spEffectId === "giratina") {
      const x1 = BOSS_CENTER.x - 12;
      ctx.strokeStyle = `rgba(168, 85, 247, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x1, 10);
      ctx.lineTo(x1 + 20, 44);
      ctx.lineTo(x1 - 12, 72);
      ctx.lineTo(BOSS_CENTER.x, BOSS_CENTER.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(243, 232, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    } else if (spEffectId === "rayquaza") {
      const shift = (p - 0.5) * 44;
      ctx.strokeStyle = `rgba(34, 197, 94, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(BOSS_CENTER.x - 42 + shift * 0.5, BOSS_CENTER.y - 34);
      ctx.lineTo(BOSS_CENTER.x + 42 + shift * 0.5, BOSS_CENTER.y + 30);
      ctx.stroke();
      ctx.strokeStyle = `rgba(254, 240, 138, ${(alpha * 0.92).toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(BOSS_CENTER.x - 36 + shift * 0.6, BOSS_CENTER.y + 26);
      ctx.lineTo(BOSS_CENTER.x + 38 + shift * 0.6, BOSS_CENTER.y - 28);
      ctx.stroke();
    }
    ctx.restore();
  }

  function render(ctx) {
    drawBreakVignette(ctx);
    drawSupportCastEffect(ctx);

    if (flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.48, flashAlpha);
      ctx.fillStyle = flashColor;
      ctx.fillRect(0, 0, width, height);
      ctx.restore();
    }

    drawSupportCutIn(ctx);
    ult.render(ctx);
  }

  return Object.freeze({
    isHitStopped: () => hitStopTime > 0,
    triggerShake,
    triggerHitStop,
    triggerUltCutscene: ult.start,
    cancelUltCutscene: ult.cancel,
    isUltPlaying: ult.isPlaying,
    getActorMask: ult.getActorMask,
    setUltDamage: ult.setDamage,
    setUltTheme: ult.setTheme,
    triggerSupportCutIn,
    triggerSupportCast,
    triggerBreakFlash,
    update,
    getShakeOffset,
    render,
  });
}
