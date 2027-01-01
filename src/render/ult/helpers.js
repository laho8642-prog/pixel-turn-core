import { getSpriteEntry } from "../actor_layer.js";

export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const ease = (v) => 1 - (1 - clamp01(v)) ** 3;
export const easeIn = (v) => clamp01(v) ** 2.4;
export const lerp = (a, b, k) => a + (b - a) * k;
export const rand = (i) => (Math.sin(i * 91.7) * 43758.5453 + 100000) % 1;

const tintCache = new WeakMap();

export function hexToRgba(hex, alpha) {
  const clean = String(hex || "#ffffff").replace("#", "");
  const full =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : clean.padEnd(6, "0").slice(0, 6);
  const n = Number.parseInt(full, 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r}, ${g}, ${b}, ${clamp01(alpha).toFixed(2)})`;
}

function makeTintCanvas(src, color) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, src.width || src.naturalWidth || 1);
  c.height = Math.max(1, src.height || src.naturalHeight || 1);
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, c.width, c.height);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

function getTintedSet(baseCanvas, theme) {
  let byKey = tintCache.get(baseCanvas);
  if (!byKey) {
    byKey = new Map();
    tintCache.set(baseCanvas, byKey);
  }
  const key = `${theme.sil}|${theme.dark}|${theme.flashSprite}`;
  let set = byKey.get(key);
  if (!set) {
    set = {
      sil: makeTintCanvas(baseCanvas, theme.sil),
      dark: makeTintCanvas(baseCanvas, theme.dark),
      flash: makeTintCanvas(baseCanvas, theme.flashSprite),
    };
    byKey.set(key, set);
  }
  return set;
}

export function createUltHelpers({ width, height, target }) {
  const unit = Math.min(width / 480, height / 270) || 1;
  const getTarget = () => ({
    x: target?.x ?? width * 0.67,
    y: target?.y ?? height * 0.39,
  });
  const shouldFlip = (theme, dir) => (dir > 0 ? Boolean(theme.faceLeft) : !theme.faceLeft);

  function fill(ctx, color, alpha = 1) {
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.fillStyle = color;
    ctx.fillRect(-24, -24, width + 48, height + 48);
    ctx.restore();
  }

  function circle(ctx, x, y, r, color, stroke, lw = 2) {
    if (r <= 0) return;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (stroke) {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function flare(ctx, x, y, armX, armY, waist, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - armY);
    ctx.lineTo(x + waist, y - waist);
    ctx.lineTo(x + armX, y);
    ctx.lineTo(x + waist, y + waist);
    ctx.lineTo(x, y + armY);
    ctx.lineTo(x - waist, y + waist);
    ctx.lineTo(x - armX, y);
    ctx.lineTo(x - waist, y - waist);
    ctx.closePath();
    ctx.fill();
  }

  function speedLines(ctx, angle, color, count, speed, time) {
    const spanX = Math.max(width, height) + 200;
    const spanY = height + 200;
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    for (let i = 0; i < count; i += 1) {
      const x = spanX / 2 - ((rand(i + 3) * spanX + time * speed) % spanX);
      const y = rand(i + 41) * spanY - spanY / 2;
      ctx.fillRect(x, y, (28 + rand(i) * 90) * unit, 1 + (i % 2));
    }
    ctx.restore();
  }

  function drawSkipHint(ctx, theme, time) {
    const skipAfter = theme.skipAfter ?? 0.5;
    if (time < skipAfter || time >= theme.hitTime) return;
    ctx.save();
    ctx.font = `700 ${Math.round(9 * unit)}px system-ui, sans-serif`;
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(241, 245, 249, 0.72)";
    ctx.fillText("CHẠM ĐỂ TUA ›", width - 10 * unit, 16 * unit);
    ctx.restore();
  }

  function drawMotif(ctx, theme, cx, cy, radius, spin, alpha) {
    if (radius <= 0) return;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spin);
    ctx.globalAlpha = clamp01(alpha);

    if (theme.motif === "quake") {
      circle(ctx, 0, 0, radius, theme.accent, true, 2 * unit);
      ctx.strokeStyle = theme.glow;
      ctx.lineWidth = 2.2 * unit;
      ctx.beginPath();
      ctx.moveTo(0, -radius * 0.92);
      ctx.lineTo(radius * 0.92, 0);
      ctx.lineTo(0, radius * 0.92);
      ctx.lineTo(-radius * 0.92, 0);
      ctx.closePath();
      ctx.stroke();
      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 2 + Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * radius * 0.45, Math.sin(a) * radius * 0.45);
        ctx.lineTo(Math.cos(a) * radius * 1.12, Math.sin(a) * radius * 1.12);
        ctx.stroke();
      }
    } else if (theme.motif === "rift") {
      ctx.strokeStyle = theme.glow;
      ctx.lineWidth = 2 * unit;
      ctx.beginPath();
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        const px = Math.cos(a) * radius;
        const py = Math.sin(a) * radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.strokeStyle = theme.spark;
      ctx.lineWidth = 1.6 * unit;
      ctx.beginPath();
      ctx.ellipse(0, 0, Math.max(0.1, radius * 0.85), Math.max(0.1, radius * 0.38), Math.PI / 5, 0, Math.PI * 2);
      ctx.stroke();
      circle(ctx, 0, 0, radius * 0.56, theme.accent, true, 1.4 * unit);
    } else {
      circle(ctx, 0, 0, radius, theme.accent, true, 2 * unit);
      circle(ctx, 0, 0, radius * 0.72, theme.glow, true, 1.5 * unit);
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2;
        circle(
          ctx,
          Math.cos(a) * radius * 0.86,
          Math.sin(a) * radius * 0.86,
          radius * 0.1,
          theme.accent,
          true,
          2 * unit
        );
      }
    }
    ctx.restore();
  }

  function drawUnit(ctx, theme, x, y, targetH, opts = {}) {
    const {
      alpha = 1,
      rot = 0,
      flipX = false,
      mode = "normal",
      spriteUrl = theme.sprite,
      maxW = width * 0.48,
      anchor = "center",
      fallbackColor = theme.glow,
    } = opts;
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.translate(Math.round(x), Math.round(y));
    if (rot) ctx.rotate(rot);
    if (flipX) ctx.scale(-1, 1);

    const entry = spriteUrl ? getSpriteEntry(spriteUrl) : null;
    if (entry?.state === "ready" && entry.color) {
      let pic = entry.color;
      if (mode === "sil" || mode === "dark" || mode === "flash") {
        const tints = getTintedSet(entry.color, theme);
        pic = mode === "sil" ? tints.sil : mode === "dark" ? tints.dark : tints.flash;
      }
      const scale = Math.min(targetH / entry.h, maxW / entry.w);
      const dw = entry.w * scale;
      const dh = entry.h * scale;
      const drawY = anchor === "bottom" ? -dh : -dh / 2;
      ctx.drawImage(pic, -dw / 2, drawY, dw, dh);
    } else {
      const r = targetH * 0.24;
      const oy = anchor === "bottom" ? -r * 1.4 : 0;
      circle(ctx, 0, oy, r * 1.45, hexToRgba(fallbackColor, 0.3));
      circle(ctx, 0, oy, r, fallbackColor);
      circle(ctx, 0, oy, r * 0.48, theme.accent);
    }
    ctx.restore();
  }

  function drawDamageCounter(ctx, theme, damage, p) {
    if (damage <= 0) return;
    const t = getTarget();
    const rawX =
      t.x > width * 0.5
        ? Math.min(150 * unit, t.x - 165 * unit)
        : Math.max(width - 150 * unit, t.x + 165 * unit);
    const dmgX = Math.max(85 * unit, Math.min(width - 85 * unit, rawX));
    ctx.textAlign = "center";
    ctx.lineWidth = 5 * unit;
    ctx.strokeStyle = theme.stroke;
    ctx.font = `bold ${Math.round(11 * unit)}px system-ui, sans-serif`;
    ctx.strokeText("TỔNG SÁT THƯƠNG", dmgX, 96 * unit);
    ctx.fillStyle = "#f8fafc";
    ctx.fillText("TỔNG SÁT THƯƠNG", dmgX, 96 * unit);
    const text = String(Math.round(damage * ease(p / 0.45)));
    ctx.font = `900 ${Math.round(36 * unit)}px system-ui, sans-serif`;
    ctx.strokeText(text, dmgX, 132 * unit);
    ctx.fillStyle = theme.accent;
    ctx.fillText(text, dmgX, 132 * unit);
  }

  function drawSkillBanner(ctx, theme, slide) {
    const ty = height - 42 * unit;
    ctx.fillStyle = hexToRgba(theme.stroke, 0.72);
    ctx.fillRect(-24, ty - 23 * unit, width * 0.78 * slide, 30 * unit);
    ctx.fillStyle = theme.primary;
    ctx.fillRect(-24, ty + 7 * unit, width * 0.78 * slide, 2 * unit);

    ctx.font = `900 ${Math.round(21 * unit)}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.lineWidth = 4.5 * unit;
    ctx.strokeStyle = theme.stroke;
    ctx.fillStyle = theme.accent;
    const tx = lerp(-260 * unit, 18 * unit, slide);
    const maxW = width * 0.72;
    ctx.strokeText(theme.skillName, tx, ty, maxW);
    ctx.fillText(theme.skillName, tx, ty, maxW);
  }

  return Object.freeze({
    width,
    height,
    unit,
    getTarget,
    shouldFlip,
    fill,
    circle,
    flare,
    speedLines,
    drawSkipHint,
    drawMotif,
    drawUnit,
    drawDamageCounter,
    drawSkillBanner,
  });
}
