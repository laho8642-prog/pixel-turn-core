import { getSpriteEntry } from "./actor_layer.js";

// 1 khuôn cutscene Nộ 3.6s dùng chung cho cả 4 Pokémon (nhận sprite/màu/tên chiêu qua setTheme / start).
const T_CHARGE = 0.85;
const T_DIVE = 1.95;
const T_HIT = 2.45;
const DURATION = 3.6;

export const ULT_PRESETS = Object.freeze({
  rayquaza: Object.freeze({
    id: "rayquaza",
    sprite: "./assets/rayquaza_front.webp",
    faceLeft: false, // Đổi thành true nếu ảnh rayquaza_front.webp quay mặt sang trái
    skillName: "HỌA LONG ĐIỂM TÌNH",
    motif: "seal",
    bgIntro: "#030c10",
    bgCharge: "#041813",
    bgDive: "#051126",
    bgImpact: "#020b09",
    flashHit: "#f0fdf4",
    flashMid: "#042f2e",
    primary: "#22c55e",
    glow: "#4ade80",
    accent: "#fef08a",
    spark: "#facc15",
    lineCharge: "#166534",
    lineDive: "#7dd3fc",
    sil: "#10b981",
    dark: "#063024",
    flashSprite: "#ecfdf5",
    stroke: "#03120d",
    ring3: "#e0f2fe",
  }),
  groudon: Object.freeze({
    id: "groudon",
    sprite: "./assets/groudon_front.webp",
    faceLeft: true,
    skillName: "ĐOẠN NHAI CHI KIẾM",
    motif: "quake",
    bgIntro: "#140604",
    bgCharge: "#240904",
    bgDive: "#1c0705",
    bgImpact: "#120403",
    flashHit: "#fff7ed",
    flashMid: "#431407",
    primary: "#ef4444",
    glow: "#f97316",
    accent: "#fde047",
    spark: "#fb923c",
    lineCharge: "#9a3412",
    lineDive: "#fdba74",
    sil: "#ea580c",
    dark: "#3b0d06",
    flashSprite: "#ffedd5",
    stroke: "#1c0603",
    ring3: "#fef08a",
  }),
  kyogre: Object.freeze({
    id: "kyogre",
    sprite: "./assets/kyogre_front.webp",
    faceLeft: true,
    skillName: "CĂN NGUYÊN BA ĐỘNG",
    motif: "tide",
    bgIntro: "#020917",
    bgCharge: "#04152d",
    bgDive: "#031c3d",
    bgImpact: "#020814",
    flashHit: "#f0f9ff",
    flashMid: "#082f49",
    primary: "#0ea5e9",
    glow: "#38bdf8",
    accent: "#e0f2fe",
    spark: "#7dd3fc",
    lineCharge: "#0369a1",
    lineDive: "#bae6fd",
    sil: "#0284c7",
    dark: "#082f49",
    flashSprite: "#f0f9ff",
    stroke: "#021024",
    ring3: "#38bdf8",
  }),
  giratina: Object.freeze({
    id: "giratina",
    sprite: "./assets/giratina_front.webp",
    faceLeft: true,
    skillName: "ÁM ẢNH TIỀM KÍCH",
    motif: "rift",
    bgIntro: "#090312",
    bgCharge: "#18062a",
    bgDive: "#11041f",
    bgImpact: "#07020d",
    flashHit: "#faf5ff",
    flashMid: "#2e1065",
    primary: "#a855f7",
    glow: "#c084fc",
    accent: "#f5d0fe",
    spark: "#f43f5e",
    lineCharge: "#6b21a8",
    lineDive: "#fda4af",
    sil: "#9333ea",
    dark: "#2e1065",
    flashSprite: "#fdf4ff",
    stroke: "#0d0217",
    ring3: "#fda4af",
  }),
});

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => 1 - (1 - clamp01(v)) ** 3;
const easeIn = (v) => clamp01(v) ** 2.6;
const lerp = (a, b, k) => a + (b - a) * k;
const rand = (i) => (Math.sin(i * 91.7) * 43758.5453 + 100000) % 1;

const tintCache = new WeakMap();

function hexToRgba(hex, alpha) {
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

function resolveTheme(configOrId, fallback = ULT_PRESETS.rayquaza) {
  if (typeof configOrId === "string" && ULT_PRESETS[configOrId]) {
    return ULT_PRESETS[configOrId];
  }
  if (configOrId && typeof configOrId === "object") {
    const base = ULT_PRESETS[configOrId.id] || fallback || ULT_PRESETS.rayquaza;
    return { ...base, ...configOrId };
  }
  return fallback || ULT_PRESETS.rayquaza;
}

export function createUltCutscene({ width, height, target, onImpact, theme: initialTheme }) {
  let time = -1;
  let damage = 0;
  let hitFired = false;
  let theme = resolveTheme(initialTheme, ULT_PRESETS.rayquaza);

  // Tải trước ảnh mặt trước của cả 4 Pokémon để đổi Main xong bấm Nộ hiện ngay
  for (const preset of Object.values(ULT_PRESETS)) {
    getSpriteEntry(preset.sprite);
  }

  const unit = Math.min(width / 480, height / 270) || 1;
  const getTarget = () => ({
    x: target?.x ?? width * 0.74,
    y: target?.y ?? height * 0.56,
  });
  const shouldFlip = (dir) => (dir > 0 ? Boolean(theme.faceLeft) : !theme.faceLeft);

  // Chạm màn đấu để tua nhanh tới đòn lao vào Boss
  window.addEventListener("pointerdown", (e) => {
    if (time > 0.3 && time < T_DIVE && e?.target?.tagName === "CANVAS") {
      time = T_DIVE;
    }
  });

  function setTheme(configOrId) {
    theme = resolveTheme(configOrId, theme);
    if (theme.sprite) getSpriteEntry(theme.sprite);
  }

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

  function speedLines(ctx, angle, color, count, speed) {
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

  function drawMotif(ctx, cx, cy, radius, spin, alpha) {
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
    } else if (theme.motif === "tide") {
      circle(ctx, 0, 0, radius, theme.glow, true, 2.2 * unit);
      circle(ctx, 0, 0, radius * 0.78, theme.accent, true, 1.5 * unit);
      circle(ctx, 0, 0, radius * 0.54, theme.primary, true, 1.5 * unit);
      for (let i = 0; i < 8; i += 1) {
        const a = (i / 8) * Math.PI * 2;
        circle(
          ctx,
          Math.cos(a) * radius * 0.9,
          Math.sin(a) * radius * 0.9,
          3.2 * unit,
          theme.accent
        );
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
      ctx.ellipse(0, 0, radius * 0.85, radius * 0.38, Math.PI / 5, 0, Math.PI * 2);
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

  function drawUnit(ctx, x, y, targetH, opts = {}) {
    const { alpha = 1, rot = 0, flipX = false, mode = "normal" } = opts;
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.translate(Math.round(x), Math.round(y));
    // Xoay TRƯỚC khi lật ngang để góc nghiêng lao tới khớp hướng nhìn khi flip ảnh
    if (rot) ctx.rotate(rot);
    if (flipX) ctx.scale(-1, 1);

    const entry = theme.sprite ? getSpriteEntry(theme.sprite) : null;
    if (entry?.state === "ready" && entry.color) {
      let pic = entry.color;
      if (mode === "sil" || mode === "dark" || mode === "flash") {
        const tints = getTintedSet(entry.color, theme);
        pic = mode === "sil" ? tints.sil : mode === "dark" ? tints.dark : tints.flash;
      }
      const scale = Math.min(targetH / entry.h, (width * 0.48) / entry.w);
      const dw = entry.w * scale;
      const dh = entry.h * scale;
      ctx.drawImage(pic, -dw / 2, -dh / 2, dw, dh);
    } else {
      const r = targetH * 0.24;
      circle(ctx, 0, 0, r * 1.45, hexToRgba(theme.primary, 0.3));
      circle(ctx, 0, 0, r, theme.glow);
      circle(ctx, 0, 0, r * 0.48, theme.accent);
    }
    ctx.restore();
  }

  // Cảnh 1 (0 - 0.85s): Ấn trận xoay + Pokémon lướt từ bóng tối vào giữa
  function introShot(ctx, p) {
    const t = getTarget();
    const dir = t.x >= width * 0.5 ? 1 : -1;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const restX = cx - dir * width * 0.06;

    fill(ctx, theme.bgIntro, lerp(0.55, 0.88, ease(p * 1.8)));

    const glow = ctx.createRadialGradient(restX, cy, 8, restX, cy, height * 0.65);
    glow.addColorStop(0, hexToRgba(theme.glow, 0.36));
    glow.addColorStop(0.55, hexToRgba(theme.dark, 0.28));
    glow.addColorStop(1, hexToRgba(theme.bgIntro, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    drawMotif(ctx, restX, cy, height * 0.4 * ease(p * 1.3), p * 1.2, 0.58);
    speedLines(ctx, dir > 0 ? 0 : Math.PI, hexToRgba(theme.glow, 0.32), 32, 620);

    const k = ease(p);
    const x = lerp(cx - dir * width * 0.3, restX, k);
    const y = lerp(cy + 14 * unit, cy, k);
    const h = height * lerp(0.6, 0.76, k);

    drawUnit(ctx, x, y, h, {
      flipX: shouldFlip(dir),
      mode: p < 0.32 ? "dark" : "normal",
    });
    if (p >= 0.32 && p < 0.46) {
      fill(ctx, theme.flashSprite, (1 - (p - 0.32) / 0.14) * 0.42);
    }
  }

  // Cảnh 2 (0.85 - 1.95s): Gồng khí + sóng năng lượng + tên chiêu
  function chargeShot(ctx, p) {
    const t = getTarget();
    const dir = t.x >= width * 0.5 ? 1 : -1;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const restX = cx - dir * width * 0.06;

    fill(ctx, theme.bgCharge, 0.9);
    speedLines(ctx, dir > 0 ? -0.08 : Math.PI + 0.08, theme.lineCharge, 46, 940);

    const shake = p > 0.25 ? (rand(Math.floor(time * 48)) - 0.5) * 6 * unit : 0;
    const glow = ctx.createRadialGradient(restX, cy, 8, restX, cy, height * 0.72);
    glow.addColorStop(0, hexToRgba(theme.accent, 0.24));
    glow.addColorStop(0.5, hexToRgba(theme.primary, 0.3));
    glow.addColorStop(1, hexToRgba(theme.bgCharge, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    for (let i = 0; i < 3; i += 1) {
      const q = (p * 1.9 + i / 3) % 1;
      circle(
        ctx,
        restX,
        cy,
        q * height * 0.95,
        hexToRgba(theme.accent, 0.75 * (1 - q)),
        true,
        2.5 * unit
      );
    }

    ctx.fillStyle = theme.accent;
    for (let i = 0; i < 28; i += 1) {
      const q = (p * 1.6 + rand(i)) % 1;
      const a = rand(i + 13) * Math.PI * 2 + (1 - q) * 3.5;
      const r = (1 - q) * height * 0.65;
      ctx.fillRect(restX + Math.cos(a) * r, cy + Math.sin(a) * r, 3 * unit, 3 * unit);
    }

    const bob = Math.sin(p * 10) * 3 * unit;
    const h = height * lerp(0.76, 0.86, ease(p));
    drawUnit(ctx, restX + shake, cy + bob + shake * 0.5, h, {
      flipX: shouldFlip(dir),
      mode: p > 0.86 ? "flash" : "normal",
    });

    const slide = ease(clamp01(p * 3.2));
    const ty = height - 42 * unit;
    ctx.fillStyle = hexToRgba(theme.stroke, 0.68);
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

  // Cảnh 3 (1.95 - 2.45s): Lấy đà rồi lao thẳng tới Boss kèm 2 bóng dư ảnh
  function diveShot(ctx, p) {
    const t = getTarget();
    const dir = t.x >= width * 0.5 ? 1 : -1;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const restX = cx - dir * width * 0.06;
    const backX = restX - dir * width * 0.08;
    const angle = Math.atan2(t.y - cy, t.x - backX);

    fill(ctx, theme.bgDive, 0.82);
    speedLines(ctx, angle, theme.lineDive, 64, 1320);

    if (p < 0.22) {
      const k = ease(p / 0.22);
      const x = lerp(restX, backX, k);
      drawUnit(ctx, x, cy, height * 0.86, {
        flipX: shouldFlip(dir),
        rot: -0.06 * dir,
        mode: p > 0.12 ? "flash" : "normal",
      });
      return;
    }

    const q = (p - 0.22) / 0.78;
    const go = easeIn(q);
    const curX = lerp(backX, t.x, go);
    const curY = lerp(cy, t.y, go);
    const h = height * lerp(0.86, 0.54, go);

    for (let g = 2; g >= 1; g -= 1) {
      const gk = easeIn(Math.max(0, q - g * 0.12));
      drawUnit(ctx, lerp(backX, t.x, gk), lerp(cy, t.y, gk), h * (0.98 + g * 0.03), {
        flipX: shouldFlip(dir),
        rot: 0.14 * dir,
        alpha: g === 2 ? 0.18 : 0.34,
        mode: "sil",
      });
    }

    drawUnit(ctx, curX, curY, h, { flipX: shouldFlip(dir), rot: 0.14 * dir });
    const fx = curX + dir * h * 0.26;
    circle(ctx, fx, curY, 26 * unit, hexToRgba(theme.glow, 0.32));
    flare(ctx, fx, curY, 54 * unit, 26 * unit, 4 * unit, theme.accent);
  }

  // Cảnh 4 (2.45 - 3.60s): Nổ thẳng lên Boss + bảng TỔNG SÁT THƯƠNG
  function impact(ctx, p) {
    const t = getTarget();

    if (p < 0.07) {
      fill(ctx, p < 0.035 ? theme.flashHit : theme.flashMid, 0.94);
      flare(
        ctx,
        t.x,
        t.y,
        Math.max(width, height),
        Math.max(width, height) * 0.28,
        16 * unit,
        p < 0.035 ? theme.stroke : theme.accent
      );
      return;
    }

    const fade = 1 - clamp01((p - 0.62) / 0.38);
    const out = ease(p);
    const shake = (1 - out) * 14 * unit;
    const sx = (rand(Math.floor(time * 50)) - 0.5) * shake;
    const sy = (rand(Math.floor(time * 50) + 9) - 0.5) * shake;

    ctx.save();
    ctx.translate(sx, sy);
    fill(ctx, theme.bgImpact, 0.58 * fade);
    ctx.globalAlpha = fade;

    const glow = ctx.createRadialGradient(
      t.x,
      t.y,
      4,
      t.x,
      t.y,
      140 * unit * (0.4 + out * 0.7)
    );
    glow.addColorStop(0, hexToRgba(theme.accent, 0.85));
    glow.addColorStop(0.45, hexToRgba(theme.glow, 0.42));
    glow.addColorStop(1, hexToRgba(theme.glow, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(t.x, t.y + 6 * unit, 150 * unit, 64 * unit, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 3 * unit;
    const ringColors = [theme.accent, theme.glow, theme.ring3];
    for (let i = 0; i < 3; i += 1) {
      const r = Math.max(0, out - i * 0.14) * 195 * unit;
      ctx.strokeStyle = ringColors[i];
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 10 * unit, r, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    flare(
      ctx,
      t.x,
      t.y,
      (56 + out * 160) * unit,
      (56 + out * 140) * unit,
      13 * (1 - p) * unit,
      theme.glow
    );
    flare(
      ctx,
      t.x,
      t.y,
      (36 + out * 112) * unit,
      (36 + out * 92) * unit,
      6 * (1 - p) * unit,
      "#ffffff"
    );

    for (let i = 0; i < 36; i += 1) {
      const a = rand(i) * Math.PI * 2;
      const r = out * (36 + rand(i + 5) * 145) * unit;
      const sz = (i % 3 === 0 ? 4.5 : 3) * unit;
      ctx.fillStyle = i % 2 ? theme.spark : theme.glow;
      ctx.fillRect(
        t.x + Math.cos(a) * r,
        t.y + Math.sin(a) * r + p * p * 66 * unit,
        sz,
        sz
      );
    }

    if (damage > 0) {
      const rawX =
        t.x > width * 0.5
          ? Math.min(150 * unit, t.x - 165 * unit)
          : Math.max(width - 150 * unit, t.x + 165 * unit);
      const dmgX = Math.max(85 * unit, Math.min(width - 85 * unit, rawX));
      ctx.textAlign = "center";
      ctx.lineWidth = 5 * unit;
      ctx.strokeStyle = theme.stroke;
      ctx.font = `bold ${Math.round(11 * unit)}px system-ui, sans-serif`;
      ctx.strokeText("TỔNG SÁT THƯƠNG", dmgX, 82 * unit);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText("TỔNG SÁT THƯƠNG", dmgX, 82 * unit);
      const text = String(Math.round(damage * ease(p / 0.5)));
      ctx.font = `900 ${Math.round(36 * unit)}px system-ui, sans-serif`;
      ctx.strokeText(text, dmgX, 118 * unit);
      ctx.fillStyle = theme.accent;
      ctx.fillText(text, dmgX, 118 * unit);
    }

    ctx.restore();
  }

  function start(override = null) {
    if (override && typeof override === "object") {
      if (override.theme || override.id || override.skillName || override.sprite) {
        setTheme(override.theme || override);
      }
      if (override.damage != null) {
        damage = Math.max(0, Number(override.damage) || 0);
      }
    }
    time = 0;
    hitFired = false;
  }

  function cancel() {
    time = -1;
    hitFired = false;
    damage = 0;
  }

  function setDamage(val) {
    damage = Math.max(0, Number(val) || 0);
  }

  function update(dt) {
    if (time < 0) return;
    time += dt;
    if (!hitFired && time >= T_HIT) {
      hitFired = true;
      if (typeof onImpact === "function") onImpact();
    }
    if (time >= DURATION) {
      time = -1;
      hitFired = false;
    }
  }

  function render(ctx) {
    if (time < 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (time < T_CHARGE) {
      introShot(ctx, time / T_CHARGE);
    } else if (time < T_DIVE) {
      chargeShot(ctx, (time - T_CHARGE) / (T_DIVE - T_CHARGE));
    } else if (time < T_HIT) {
      diveShot(ctx, (time - T_DIVE) / (T_HIT - T_DIVE));
    } else {
      impact(ctx, (time - T_HIT) / (DURATION - T_HIT));
    }
    ctx.restore();
  }

  return Object.freeze({
    start,
    cancel,
    setDamage,
    setTheme,
    isPlaying: () => time >= 0,
    update,
    render,
  });
}
