const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

const SUPPORT_META = {
  shield: { label: "KHIÊN ẢNH", color: "#38bdf8" },
  heal: { label: "LƯU DƯỢC", color: "#34d399" },
  blind: { label: "LÔI MÙ", color: "#a78bfa" },
};

export function createFxOverlay(width = 480, height = 270) {
  let shakeTime = 0;
  let shakeMagnitude = 0;
  let hitStopTime = 0;

  let ultTimer = 0;
  const ultDuration = 0.55;

  let cutInTimer = 0;
  const cutInDuration = 0.42;
  let cutInLabel = "";
  let cutInColor = "#38bdf8";

  let frostAmount = 0;
  let flashAlpha = 0;
  let flashColor = "#ffffff";

  function triggerShake(magnitude = 4, duration = 0.16) {
    shakeMagnitude = Math.max(shakeMagnitude, magnitude);
    shakeTime = Math.max(shakeTime, duration);
  }

  function triggerHitStop(duration = 0.045) {
    hitStopTime = Math.max(hitStopTime, duration);
  }

  function triggerUltCutscene() {
    ultTimer = ultDuration;
    flashColor = "#facc15";
    flashAlpha = 0.35;
    triggerShake(5, 0.22);
  }

  function triggerSupportCutIn(id) {
    const meta = SUPPORT_META[id] || { label: String(id || "SP").toUpperCase(), color: "#38bdf8" };
    cutInLabel = meta.label;
    cutInColor = meta.color;
    cutInTimer = cutInDuration;
  }

  function triggerBreakFlash(canceledCharge = false) {
    flashColor = canceledCharge ? "#facc15" : "#fb923c";
    flashAlpha = 0.42;
    triggerShake(7, 0.28);
    triggerHitStop(0.06);
  }

  function update(dt, snap) {
    if (hitStopTime > 0) {
      hitStopTime = Math.max(0, hitStopTime - dt);
    }
    if (shakeTime > 0) {
      shakeTime = Math.max(0, shakeTime - dt);
      if (shakeTime === 0) shakeMagnitude = 0;
    }
    if (ultTimer > 0) {
      ultTimer = Math.max(0, ultTimer - dt);
    }
    if (cutInTimer > 0) {
      cutInTimer = Math.max(0, cutInTimer - dt);
    }
    if (flashAlpha > 0) {
      flashAlpha = Math.max(0, flashAlpha - dt * 2.4);
    }

    const wantFrost = snap?.boss?.isBroken ? 0.22 : 0;
    frostAmount += (wantFrost - frostAmount) * Math.min(1, dt * 5);
  }

  function getShakeOffset() {
    if (shakeTime <= 0 || shakeMagnitude <= 0) return { x: 0, y: 0 };
    const strength = shakeMagnitude * (shakeTime / 0.28);
    return {
      x: Math.round((Math.random() * 2 - 1) * strength),
      y: Math.round((Math.random() * 2 - 1) * strength),
    };
  }

  function drawBayerFrost(ctx) {
    if (frostAmount < 0.03) return;
    const threshold = frostAmount * 16;
    ctx.save();
    ctx.fillStyle = "rgba(125, 211, 252, 0.22)";
    for (let y = 0; y < height; y += 4) {
      for (let x = 0; x < width; x += 4) {
        const bayer = BAYER_4X4[(y >> 2) & 3][(x >> 2) & 3];
        if (bayer < threshold && (x < 64 || x > width - 64 || y < 36)) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }
    ctx.restore();
  }

  function drawSupportCutIn(ctx) {
    if (cutInTimer <= 0) return;
    const t = 1 - cutInTimer / cutInDuration;
    const slide = t < 0.2 ? t / 0.2 : t > 0.8 ? (1 - t) / 0.2 : 1;
    const barW = 148;
    const x = Math.round(-barW + (barW + 14) * slide);
    const y = 144;

    ctx.save();
    ctx.fillStyle = "rgba(9, 14, 24, 0.9)";
    ctx.fillRect(x, y, barW, 24);
    ctx.fillStyle = cutInColor;
    ctx.fillRect(x, y, 5, 24);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "bold 10px system-ui, sans-serif";
    ctx.fillText(cutInLabel, x + 12, y + 15);
    ctx.restore();
  }

  function drawUltCutscene(ctx) {
    if (ultTimer <= 0) return;
    const t = 1 - ultTimer / ultDuration;
    const bandH = Math.round(Math.sin(Math.min(1, t * 1.2) * Math.PI) * 34);

    ctx.save();
    ctx.fillStyle = "rgba(6, 10, 18, 0.86)";
    ctx.fillRect(0, 0, width, bandH);
    ctx.fillRect(0, height - bandH, width, bandH);

    const beamX = Math.round(t * (width + 120) - 60);
    ctx.fillStyle = "rgba(250, 204, 21, 0.45)";
    ctx.fillRect(beamX, height * 0.45, 72, 10);

    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 14px system-ui, sans-serif";
    ctx.fillText("NỘ KÍCH PHÁ GIỚI", 168, height * 0.5 + 4);
    ctx.restore();
  }

  function render(ctx) {
    drawBayerFrost(ctx);

    if (flashAlpha > 0.01) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.5, flashAlpha);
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
    triggerBreakFlash,
    update,
    getShakeOffset,
    render,
  });
}
