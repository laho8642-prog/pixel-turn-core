const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const SUPPORT_META = {
  shield: { label: "KHIÊN TRẬN", color: "#38bdf8" },
  heal: { label: "LƯU QUANG", color: "#34d399" },
  blind: { label: "LÔI MÙ", color: "#a78bfa" },
};

const MAIN_CENTER = { x: 152, y: 146 };
const MAIN_MOUTH = { x: 184, y: 129 };
const BOSS_CENTER = { x: 322, y: 104 };

export function createFxOverlay(width = 480, height = 270) {
  let shakeTime = 0;
  let shakeDuration = 0.28;
  let shakeMagnitude = 0;
  let hitStopTime = 0;

  let ultTimer = 0;
  const ultDuration = 2.2;

  let cutInTimer = 0;
  const cutInDuration = 0.42;
  let cutInLabel = "";
  let cutInColor = "#38bdf8";

  let spEffectId = "";
  let spEffectTimer = 0;
  const spEffectDuration = 0.5;

  let breakVignette = 0;
  let flashAlpha = 0;
  let flashColor = "#ffffff";

  function triggerShake(magnitude = 4, duration = 0.16) {
    shakeMagnitude = Math.max(shakeMagnitude, magnitude);
    shakeDuration = Math.max(0.08, Math.max(shakeTime, duration));
    shakeTime = Math.max(shakeTime, duration);
  }

  function triggerHitStop(duration = 0.045) {
    hitStopTime = Math.max(hitStopTime, duration);
  }

  function triggerUltCutscene() {
    ultTimer = ultDuration;
    flashColor = "#4ade80";
    flashAlpha = 0.22;
    triggerHitStop(0.1);
    triggerShake(8.5, 0.55);
  }

  function triggerSupportCutIn(id) {
    const meta = SUPPORT_META[id] || { label: String(id || "SP").toUpperCase(), color: "#38bdf8" };
    cutInLabel = meta.label;
    cutInColor = meta.color;
    cutInTimer = cutInDuration;
  }

  function triggerSupportCast(id) {
    spEffectId = id;
    spEffectTimer = spEffectDuration;
    if (id === "shield") {
      flashColor = "#38bdf8";
      flashAlpha = 0.18;
    } else if (id === "heal") {
      flashColor = "#34d399";
      flashAlpha = 0.18;
    } else if (id === "blind") {
      flashColor = "#a78bfa";
      flashAlpha = 0.24;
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
    if (ultTimer > 0) ultTimer = Math.max(0, ultTimer - dt);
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
    if (cutInTimer <= 0) return;
    const t = 1 - cutInTimer / cutInDuration;
    const slide = t < 0.2 ? t / 0.2 : t > 0.8 ? (1 - t) / 0.2 : 1;
    const barW = 148;
    const x = Math.round(-barW + (barW + 12) * slide);
    const y = 148;

    ctx.save();
    ctx.fillStyle = "rgba(8, 13, 24, 0.92)";
    ctx.fillRect(x, y, barW, 22);
    ctx.fillStyle = cutInColor;
    ctx.fillRect(x, y, 5, 22);
    ctx.fillRect(x + barW - 3, y, 3, 22);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.fillText(cutInLabel, x + 12, y + 14);
    ctx.restore();
  }

  function drawSupportCastEffect(ctx) {
    if (spEffectTimer <= 0 || !spEffectId) return;
    const p = 1 - spEffectTimer / spEffectDuration;
    const alpha = Math.max(0, 1 - p);

    ctx.save();
    if (spEffectId === "shield") {
      const rx = 42 + p * 24;
      const ry = 32 + p * 16;
      ctx.strokeStyle = `rgba(56, 189, 248, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(MAIN_CENTER.x, MAIN_CENTER.y, rx, ry, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (spEffectId === "heal") {
      ctx.fillStyle = `rgba(74, 222, 128, ${(alpha * 0.9).toFixed(2)})`;
      for (let i = 0; i < 7; i += 1) {
        const px = MAIN_CENTER.x - 32 + i * 11;
        const py = Math.round(MAIN_CENTER.y + 28 - p * 44 - (i % 3) * 8);
        ctx.fillRect(px, py, 3, 9);
        ctx.fillRect(px - 3, py + 3, 9, 3);
      }
    } else if (spEffectId === "blind") {
      const x1 = BOSS_CENTER.x - 10;
      const y1 = 12;
      ctx.strokeStyle = `rgba(167, 139, 250, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x1 + 18, 44);
      ctx.lineTo(x1 - 12, 70);
      ctx.lineTo(BOSS_CENTER.x, BOSS_CENTER.y);
      ctx.stroke();

      ctx.strokeStyle = `rgba(245, 243, 255, ${alpha.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCrossStar(ctx, cx, cy, armLen, thickness, color, alpha) {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(cx - armLen), Math.round(cy - thickness * 0.5), Math.round(armLen * 2), thickness);
    ctx.fillRect(Math.round(cx - thickness * 0.5), Math.round(cy - armLen), thickness, Math.round(armLen * 2));
    ctx.restore();
  }

  function drawRayquazaEyeCut(ctx, progress) {
    const bandY = Math.round(height * 0.34);
    const bandH = 82;
    const slideX = Math.round((progress - 0.5) * 44);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, bandY, width, bandH);
    ctx.clip();

    ctx.fillStyle = "#041412";
    ctx.fillRect(0, bandY, width, bandH);

    // Viền mây sáng kiểu ngược sáng trăng
    ctx.fillStyle = "rgba(186, 230, 253, 0.16)";
    for (let i = 0; i < 6; i += 1) {
      const cx = ((i * 110 - Math.round(progress * 180)) % (width + 140)) - 70;
      ctx.fillRect(cx, bandY + 8 + (i % 3) * 18, 96, 10);
    }

    // Dải đầu/mắt Rayquaza tối giản 2D
    const headX = Math.round(width * 0.44 + slideX);
    ctx.fillStyle = "#0f766e";
    ctx.fillRect(headX - 96, bandY + 20, 192, 42);
    ctx.fillStyle = "#1db363";
    ctx.fillRect(headX - 74, bandY + 26, 148, 28);

    // Vệt vàng đặc trưng
    ctx.fillStyle = "#facc15";
    ctx.fillRect(headX - 52, bandY + 24, 18, 32);
    ctx.fillRect(headX + 18, bandY + 24, 14, 32);

    // Mắt rực sáng
    ctx.fillStyle = "#fef08a";
    ctx.fillRect(headX + 38, bandY + 35, 22, 8);
    ctx.fillStyle = "#dc2626";
    ctx.fillRect(headX + 44, bandY + 37, 10, 4);

    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, bandY, width, 2);
    ctx.fillRect(0, bandY + bandH - 2, width, 2);
    ctx.restore();
  }

  function drawUltCutscene(ctx) {
    if (ultTimer <= 0) return;
    const t = 1 - ultTimer / ultDuration;
    const bandTarget = t < 0.1 ? t / 0.1 : t > 0.92 ? (1 - t) / 0.08 : 1;
    const bandH = Math.round(Math.max(0, bandTarget) * 32);

    ctx.save();
    // Nền tối vũ trụ + trăng ngược sáng (Cảnh 1 xuyên suốt tới trước lúc bùng nổ)
    const dimAlpha = t < 0.12 ? (t / 0.12) * 0.86 : t > 0.9 ? ((1 - t) / 0.1) * 0.86 : 0.86;
    ctx.fillStyle = `rgba(3, 10, 16, ${dimAlpha.toFixed(2)})`;
    ctx.fillRect(0, 0, width, height);

    const moonX = Math.round(width * 0.72);
    const moonY = Math.round(height * 0.34);
    ctx.fillStyle = "rgba(224, 242, 254, 0.14)";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(254, 249, 195, 0.88)";
    ctx.beginPath();
    ctx.arc(moonX, moonY, 26, 0, Math.PI * 2);
    ctx.fill();

    // Mây cuộn ngang
    ctx.fillStyle = "rgba(15, 23, 42, 0.75)";
    for (let i = 0; i < 6; i += 1) {
      const mx = Math.round(((t * 360 + i * 105) % (width + 160)) - 160);
      const my = bandH + 18 + (i % 4) * 44;
      ctx.fillRect(mx, my, 126, 12);
    }

    // Dải điện ảnh đen-lục + viền vàng
    ctx.fillStyle = "rgba(4, 14, 10, 0.96)";
    ctx.fillRect(0, 0, width, bandH);
    ctx.fillRect(0, height - bandH, width, bandH);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(0, bandH - 2, width, 2);
    ctx.fillRect(0, height - bandH, width, 2);

    if (t < 0.25) {
      // Cảnh 1 (0.00–0.55s): Tụ quang xanh ngọc + vòng xoáy
      const p = t / 0.25;
      const r1 = Math.round(14 + (1 - p) * 52);
      ctx.strokeStyle = "rgba(29, 179, 99, 0.95)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(MAIN_MOUTH.x, MAIN_MOUTH.y, r1, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = "#fef08a";
      ctx.beginPath();
      ctx.arc(MAIN_MOUTH.x, MAIN_MOUTH.y, Math.max(5, Math.round(p * 14)), 0, Math.PI * 2);
      ctx.fill();
    } else if (t < 0.52) {
      // Cảnh 2 (0.55–1.15s): Cận cảnh đầu/mắt Rayquaza trượt ngang
      drawRayquazaEyeCut(ctx, (t - 0.25) / 0.27);
    } else if (t < 0.78) {
      // Cảnh 3 (1.15–1.72s): Tia rồng đỏ–lục–vàng xé chéo xuống Boss
      const strikeT = (t - 0.52) / 0.26;
      const startX = 36;
      const startY = bandH + 4;
      const headX = Math.round(startX + (BOSS_CENTER.x + 96 - startX) * strikeT);
      const headY = Math.round(startY + (BOSS_CENTER.y + 46 - startY) * strikeT);

      ctx.lineCap = "round";
      ctx.strokeStyle = "#d62839";
      ctx.lineWidth = 30;
      ctx.beginPath();
      ctx.moveTo(startX, startY);
      ctx.lineTo(headX, headY);
      ctx.stroke();

      ctx.strokeStyle = "#1db363";
      ctx.lineWidth = 18;
      ctx.stroke();

      ctx.strokeStyle = "#fef08a";
      ctx.lineWidth = 7;
      ctx.stroke();
    } else {
      // Cảnh 4 (1.72–2.20s): Tia chớp chữ thập (+) chói sáng + vòng chấn động
      const burstT = (t - 0.78) / 0.22;
      const fade = Math.max(0, 1 - burstT);
      const arm = 28 + burstT * 124;

      drawCrossStar(ctx, BOSS_CENTER.x, BOSS_CENTER.y, arm, 16 * fade + 2, "#4ade80", fade * 0.75);
      drawCrossStar(ctx, BOSS_CENTER.x, BOSS_CENTER.y, arm * 0.88, 7 * fade + 1, "#fef08a", fade);

      ctx.strokeStyle = `rgba(254, 240, 138, ${fade.toFixed(2)})`;
      ctx.lineWidth = Math.max(1, Math.round(4 * fade));
      ctx.beginPath();
      ctx.ellipse(BOSS_CENTER.x, BOSS_CENTER.y, 20 + burstT * 72, 12 + burstT * 42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const label =
      t < 0.25
        ? "TRIỆU HỒI THIÊN KHÔNG..."
        : t < 0.52
          ? "ĐỒNG TỬ KHAI MỞ"
          : "HỌA LONG ĐIỂM TÌNH";
    ctx.font = "bold 13px system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "#04120d";
    ctx.fillText(label, width * 0.5 + 1, height - bandH - 9);
    ctx.fillStyle = t < 0.52 ? "#5be393" : "#fef08a";
    ctx.fillText(label, width * 0.5, height - bandH - 10);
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
    drawUltCutscene(ctx);
  }

  return Object.freeze({
    isHitStopped: () => hitStopTime > 0,
    triggerShake,
    triggerHitStop,
    triggerUltCutscene,
    triggerSupportCutIn,
    triggerSupportCast,
    triggerBreakFlash,
    update,
    getShakeOffset,
    render,
  });
}
