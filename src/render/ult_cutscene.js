import { getSpriteEntry } from "./actor_layer.js";

// Schema mở: mỗi Pokémon tự định nghĩa duration / hitTime / skipAfter / phaseTimes / mode.
export const ULT_PRESETS = Object.freeze({
  rayquaza: Object.freeze({
    id: "rayquaza",
    mode: "classic",
    duration: 3.6,
    hitTime: 2.45,
    skipAfter: 0.5,
    phaseTimes: Object.freeze({ chargeStart: 0.85, diveStart: 1.95 }),
    sprite: "./assets/rayquaza_front.webp",
    spriteBack: "./assets/rayquaza_back.webp",
    faceLeft: true,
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
    mode: "classic",
    duration: 3.6,
    hitTime: 2.45,
    skipAfter: 0.5,
    phaseTimes: Object.freeze({ chargeStart: 0.85, diveStart: 1.95 }),
    sprite: "./assets/groudon_front.webp",
    spriteBack: "./assets/groudon_back.webp",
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
    mode: "two_phase_tide", // Chặng 7A v2 Vertical Slice: Biển dâng -> Splash Wipe -> Góc ngang đối đầu -> Rơi nổ cột nước
    duration: 5.0,
    hitTime: 3.55,
    skipAfter: 0.55,
    phaseTimes: Object.freeze({
      wipeStart: 1.5,
      wipeEnd: 1.72,
      dropStart: 2.85,
    }),
    sprite: "./assets/kyogre_front.webp",
    spriteBack: "./assets/kyogre_back.webp",
    faceLeft: true,
    skillName: "CĂN NGUYÊN BA ĐỘNG",
    motif: "tide",
    bgIntro: "#020917",
    bgCharge: "#03142e",
    bgDive: "#021836",
    bgImpact: "#020a1c",
    flashHit: "#f0f9ff",
    flashMid: "#075985",
    primary: "#0284c7",
    glow: "#38bdf8",
    accent: "#e0f2fe",
    spark: "#7dd3fc",
    primalAccent: "#fb7185",
    lineCharge: "#0369a1",
    lineDive: "#bae6fd",
    sil: "#0284c7",
    dark: "#072540",
    flashSprite: "#f0f9ff",
    stroke: "#021024",
    ring3: "#7dd3fc",
  }),
  giratina: Object.freeze({
    id: "giratina",
    mode: "classic",
    duration: 3.6,
    hitTime: 2.45,
    skipAfter: 0.5,
    phaseTimes: Object.freeze({ chargeStart: 0.85, diveStart: 1.95 }),
    sprite: "./assets/giratina_front.webp",
    spriteBack: "./assets/giratina_back.webp",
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
const easeIn = (v) => clamp01(v) ** 2.4;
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

// Tiền tính hạt mưa & vệt bọt sóng để không tạo rác bộ nhớ trong vòng lặp 60 FPS
function buildRainDrops(width, height, count = 42) {
  const drops = [];
  for (let i = 0; i < count; i += 1) {
    drops.push({
      x: rand(i + 5) * (width + 80),
      y: rand(i + 17) * height,
      speed: 240 + rand(i + 29) * 190,
      len: 10 + rand(i + 41) * 12,
      bright: i % 4 === 0,
    });
  }
  return drops;
}

function buildFoamNodes(count = 20) {
  const nodes = [];
  for (let i = 0; i < count; i += 1) {
    nodes.push({
      frac: rand(i + 61),
      bobOffset: rand(i + 73) * Math.PI * 2,
      lift: 2 + rand(i + 83) * 10,
      size: i % 3 === 0 ? 3 : 2,
    });
  }
  return nodes;
}

function buildSplashDrops(count = 36) {
  const drops = [];
  for (let i = 0; i < count; i += 1) {
    const spread = (rand(i + 101) - 0.5) * 1.45;
    drops.push({
      vx: Math.sin(spread) * (75 + rand(i + 113) * 145),
      vy: -(95 + rand(i + 127) * 155),
      size: i % 3 === 0 ? 4 : i % 2 === 0 ? 3 : 2,
      tint: i % 3 === 0 ? "accent" : i % 2 === 0 ? "glow" : "spark",
    });
  }
  return drops;
}

export function createUltCutscene({ width, height, target, onImpact, theme: initialTheme }) {
  let time = -1;
  let damage = 0;
  let hitFired = false;
  let theme = resolveTheme(initialTheme, ULT_PRESETS.rayquaza);
  let bossVisual = { sprite: null, color: "#94a3b8" };

  // Tải trước cả mặt trước lẫn mặt sau của cả 4 Pokémon
  for (const preset of Object.values(ULT_PRESETS)) {
    if (preset.sprite) getSpriteEntry(preset.sprite);
    if (preset.spriteBack) getSpriteEntry(preset.spriteBack);
  }

  const unit = Math.min(width / 480, height / 270) || 1;
  const rainDrops = buildRainDrops(width, height, 42);
  const foamNodes = buildFoamNodes(20);
  const splashDrops = buildSplashDrops(36);

  const getTarget = () => ({
    x: target?.x ?? width * 0.67,
    y: target?.y ?? height * 0.39,
  });
  // Chân Boss thực trên sân đấu khớp homeY = 138 trong actor_layer.js
  const getBossFeetY = () => Math.round(getTarget().y + 34 * unit);
  const shouldFlip = (dir) => (dir > 0 ? Boolean(theme.faceLeft) : !theme.faceLeft);

  // Chạm màn đấu để tua nhanh an toàn (không mất sát thương, không trừ lặp)
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (time < 0 || e?.target?.tagName !== "CANVAS") return;
      const skipAfter = theme.skipAfter ?? 0.5;
      if (time < skipAfter) return;
      if (theme.mode === "two_phase_tide") {
        const pt = theme.phaseTimes;
        if (time < pt.wipeEnd) {
          time = pt.wipeEnd;
        } else if (time < theme.hitTime) {
          time = theme.hitTime;
        } else if (time >= theme.hitTime + 0.35 && time < theme.duration) {
          time = theme.duration;
        }
        return;
      }
      const diveStart = theme.phaseTimes?.diveStart ?? theme.hitTime - 0.5;
      if (time < diveStart) {
        time = diveStart;
      } else if (time < theme.hitTime) {
        time = theme.hitTime;
      } else if (time >= theme.hitTime + 0.35 && time < theme.duration) {
        time = theme.duration;
      }
    },
    { passive: true }
  );

  function setTheme(configOrId) {
    theme = resolveTheme(configOrId, theme);
    if (theme.sprite) getSpriteEntry(theme.sprite);
    if (theme.spriteBack) getSpriteEntry(theme.spriteBack);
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

  function drawSkipHint(ctx) {
    const skipAfter = theme.skipAfter ?? 0.5;
    if (time < skipAfter || time >= theme.hitTime) return;
    ctx.save();
    ctx.font = `700 ${Math.round(9 * unit)}px system-ui, sans-serif`;
    ctx.textAlign = "right";
    ctx.fillStyle = "rgba(241, 245, 249, 0.72)";
    ctx.fillText("CHẠM ĐỂ TUA ›", width - 10 * unit, 16 * unit);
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

  function drawUnit(ctx, x, y, targetH, opts = {}) {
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
    // Xoay TRƯỚC khi lật ngang để góc nghiêng luôn đúng hướng khi lật ảnh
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

  function drawDamageCounter(ctx, p) {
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

  function drawSkillBanner(ctx, slide) {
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

  // ==================== KYOGRE V2 (5 NHỊP, THUẦN BIỂN DÂNG & MƯA GIÔNG) ====================

  // Bầu trời giông tối ở nửa trên (không phủ đục xuống mặt nước)
  function drawStormSky(ctx, maxY, alpha = 0.78, lightning = 0) {
    if (alpha <= 0.01) return;
    ctx.save();
    const grad = ctx.createLinearGradient(0, 0, 0, Math.max(20, maxY + 36 * unit));
    grad.addColorStop(0, hexToRgba("#020817", alpha));
    grad.addColorStop(0.65, hexToRgba("#061936", alpha * 0.82));
    grad.addColorStop(1, hexToRgba("#082f49", alpha * 0.25));
    ctx.fillStyle = grad;
    ctx.fillRect(-24, -24, width + 48, maxY + 60 * unit);

    // Dải mây bão cuộn mờ sát đỉnh màn
    ctx.fillStyle = hexToRgba("#010510", alpha * 0.6);
    for (let i = 0; i < 6; i += 1) {
      const cx = ((i * 112 + time * (10 + (i % 3) * 4)) % (width + 180)) - 90;
      const cy = 12 * unit + (i % 2) * 14 * unit;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 76 * unit, 22 * unit, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (lightning > 0.02) {
      ctx.fillStyle = hexToRgba(theme.accent, lightning * 0.3);
      ctx.fillRect(-24, -24, width + 48, maxY + 24);
    }
    ctx.restore();
  }

  // Tia mưa chéo rơi gọn ở vùng bầu trời phía trên mặt nước
  function drawRain(ctx, bottomY, alpha = 0.65) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.lineWidth = 1.2 * unit;
    for (let i = 0; i < rainDrops.length; i += 1) {
      const d = rainDrops[i];
      const y = (d.y + time * d.speed) % Math.max(40, bottomY + 30);
      const x = ((d.x - time * d.speed * 0.22) % (width + 80) + (width + 80)) % (width + 80) - 40;
      ctx.strokeStyle = d.bright
        ? hexToRgba(theme.accent, alpha * 0.55)
        : hexToRgba(theme.glow, alpha * 0.32);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - d.len * 0.22, y + d.len);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Tầng sóng sin nước biển + viền bọt trắng sắc nét (không vết nứt, không góc băng)
  function drawWaveLayer(ctx, surfaceY, amp, freq, phase, color, foamColor, alpha = 1) {
    if (alpha <= 0.01 || surfaceY > height + 36) return;
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.beginPath();
    ctx.moveTo(-24, height + 36);
    for (let x = -24; x <= width + 32; x += 16) {
      const y =
        surfaceY -
        Math.sin(x * freq + phase) * amp -
        Math.cos(x * freq * 1.8 - phase * 1.25) * (amp * 0.38);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width + 32, height + 36);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    if (foamColor) {
      ctx.beginPath();
      for (let x = -24; x <= width + 32; x += 16) {
        const y =
          surfaceY -
          Math.sin(x * freq + phase) * amp -
          Math.cos(x * freq * 1.8 - phase * 1.25) * (amp * 0.38);
        if (x === -24) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = foamColor;
      ctx.lineWidth = 2 * unit;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFoamSprinkles(ctx, surfaceY, amp, alpha = 0.85, speed = 78) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.fillStyle = hexToRgba(theme.accent, alpha);
    for (let i = 0; i < foamNodes.length; i += 1) {
      const n = foamNodes[i];
      const x = ((n.frac * (width + 40) + time * speed) % (width + 40)) - 20;
      const y =
        surfaceY -
        Math.sin(x * 0.025 + time * 2.8 + n.bobOffset) * amp -
        n.lift * unit * 0.55;
      ctx.fillRect(Math.round(x), Math.round(y), n.size * unit, n.size * unit);
    }
    ctx.restore();
  }

  function drawEnergyOrb(ctx, x, y, r, pulse) {
    if (r <= 0.5) return;
    circle(ctx, x, y, r * (1.85 + pulse * 0.35), hexToRgba(theme.primary, 0.36));
    circle(ctx, x, y, r * (1.28 + pulse * 0.16), hexToRgba(theme.glow, 0.7));
    circle(ctx, x, y, r * 0.72, theme.accent);
    circle(ctx, x, y, r * 0.42, "#ffffff");
  }

  // Nhịp 1 (0 -> 1.50s): Nước biển dâng ngập nửa dưới sân đấu (chân Boss mờ trong nước) + kyogre_back.webp
  function kyogreBeat1Flood(ctx, p) {
    const rise = ease(clamp01(p * 1.45));
    const charge = clamp01((p - 0.3) / 0.7);
    const lightning =
      (p > 0.33 && p < 0.39) || (p > 0.74 && p < 0.8) ? 0.85 : 0;

    // Nửa trên: trời giông bão + mưa rơi chéo (đủ mờ để thấy phần trên Boss thật)
    const waterY = lerp(height + 16 * unit, 124 * unit, rise);
    drawStormSky(ctx, waterY, lerp(0.18, 0.72, rise), lightning);
    drawRain(ctx, waterY + 12 * unit, lerp(0.25, 0.68, rise));

    // Nửa dưới: sóng biển cuộn từ đáy & 2 bên ngập chân Boss (boss.homeY = 138)
    const s = time * 2.9;
    drawWaveLayer(
      ctx,
      waterY - 4 * unit,
      (4 + charge * 3) * unit,
      0.022,
      s,
      hexToRgba("#03244a", 0.52 + rise * 0.18),
      hexToRgba(theme.glow, 0.65),
      1
    );
    drawWaveLayer(
      ctx,
      waterY + 10 * unit,
      (5 + charge * 4) * unit,
      0.029,
      -s * 1.25,
      hexToRgba("#043866", 0.62 + rise * 0.2),
      hexToRgba(theme.accent, 0.55),
      1
    );

    // Đáy 2 bên vồng sóng nhẹ tạo cảm giác biển tràn vào khung
    ctx.save();
    ctx.fillStyle = hexToRgba("#021d3b", 0.32 * rise);
    ctx.beginPath();
    ctx.ellipse(-18 * unit, height - 38 * unit, 108 * unit, 68 * unit, 0, 0, Math.PI * 2);
    ctx.ellipse(width + 18 * unit, height - 38 * unit, 108 * unit, 68 * unit, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Hào quang + vòng đỏ nguyên thủy mờ sau lưng Kyogre khi bắt đầu gồng
    const kx = lerp(154 * unit, width * 0.38, rise);
    const kBottom = lerp(190 * unit, height + 2 * unit, rise);
    const shake = charge > 0.2 ? (rand(Math.floor(time * 50)) - 0.5) * 4 * charge * unit : 0;
    const kH = lerp(66 * unit, 174 * unit, rise) + charge * 10 * unit;
    const kMaxW = lerp(104 * unit, width * 0.68, rise);

    if (charge > 0.05) {
      const auraX = kx;
      const auraY = kBottom - 76 * unit;
      const g = ctx.createRadialGradient(auraX, auraY, 6, auraX, auraY, 150 * unit);
      g.addColorStop(0, hexToRgba(theme.accent, 0.28 * charge));
      g.addColorStop(0.5, hexToRgba(theme.primary, 0.3 * charge));
      g.addColorStop(1, hexToRgba(theme.bgIntro, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-24, -24, width + 48, height + 48);

      const q = (charge * 1.9) % 1;
      circle(
        ctx,
        auraX,
        auraY,
        (1 - q) * 105 * unit,
        hexToRgba(theme.primalAccent || theme.spark, 0.48 * q),
        true,
        1.8 * unit
      );
    }

    // Vẽ kyogre_back.webp neo đáy + che mép cắt ngang hoàn toàn bằng dải sóng tiền cảnh
    drawUnit(ctx, kx + shake, kBottom + shake * 0.4, kH, {
      spriteUrl: theme.spriteBack || theme.sprite,
      maxW: kMaxW,
      anchor: "bottom",
      flipX: false,
      mode: charge > 0.88 ? "flash" : "normal",
    });

    // 3 quả cầu nước sáng nổi quanh lưng Kyogre (theo đúng nhịp 00:05 video mẫu)
    if (charge > 0.08) {
      const orbGrow = ease(clamp01((charge - 0.08) / 0.35));
      const pull = clamp01((charge - 0.72) / 0.28);
      const offsets = [
        { ox: -54 * unit, oy: -102 * unit },
        { ox: 0, oy: -132 * unit },
        { ox: 54 * unit, oy: -102 * unit },
      ];
      for (let i = 0; i < offsets.length; i += 1) {
        const pulse = Math.sin(time * 9 + i * 2.1) * 0.5 + 0.5;
        const ox = lerp(offsets[i].ox, offsets[i].ox * 0.55, pull);
        const oy = lerp(offsets[i].oy, -90 * unit, pull) + Math.sin(time * 5 + i) * 3 * unit;
        drawEnergyOrb(ctx, kx + ox, kBottom + oy, (7.5 + pulse * 1.5) * orbGrow * unit, pulse);
      }
    }

    // Dải sóng dày phía trước giấu trọn đường cắt cụt đáy của kyogre_back.webp
    const crestY = lerp(height + 16 * unit, height - 24 * unit, rise);
    drawWaveLayer(
      ctx,
      crestY - 4 * unit,
      (5 + charge * 3) * unit,
      0.025,
      s * 1.15,
      hexToRgba("#052f59", 0.94),
      hexToRgba(theme.glow, 0.9),
      1
    );
    drawWaveLayer(
      ctx,
      crestY + 8 * unit,
      (4 + charge * 2.5) * unit,
      0.036,
      -s * 1.5,
      hexToRgba("#074d82", 0.96),
      hexToRgba(theme.accent, 0.92),
      1
    );
    drawFoamSprinkles(ctx, crestY, 5 * unit, 0.85 * rise, 92);

    if (charge > 0.04) {
      drawSkillBanner(ctx, ease(clamp01(charge * 3.0)));
    }
  }

  // Nhịp 2 (1.50 -> 1.72s): Màn sóng bọt quét ngang che trọn cú cắt đổi góc _back -> góc ngang
  function kyogreBeat2SplashWipe(ctx, p) {
    let leftX = -40;
    let rightX = width + 60;
    if (p < 0.45) {
      rightX = lerp(-40, width + 60, ease(p / 0.45));
    } else if (p > 0.55) {
      leftX = lerp(-40, width + 60, ease((p - 0.55) / 0.45));
    }

    ctx.save();
    const grad = ctx.createLinearGradient(leftX, 0, Math.max(leftX + 10, rightX), 0);
    grad.addColorStop(0, "#03244a");
    grad.addColorStop(0.5, "#0284c7");
    grad.addColorStop(0.88, "#38bdf8");
    grad.addColorStop(1, "#e0f2fe");
    ctx.fillStyle = grad;
    ctx.fillRect(leftX, -24, Math.max(0, rightX - leftX), height + 48);

    // Mép sóng bọt răng cưa ở đầu tường nước
    const edgeX = p < 0.45 ? rightX : leftX;
    ctx.fillStyle = theme.accent;
    for (let y = -16; y < height + 24; y += 16) {
      const wobble = Math.sin(y * 0.09 + time * 26) * 14 * unit;
      ctx.beginPath();
      ctx.arc(edgeX + wobble, y, (10 + (y % 3) * 4) * unit, 0, Math.PI * 2);
      ctx.fill();
    }

    if (p >= 0.44 && p <= 0.56) {
      fill(ctx, theme.accent, 0.36);
    }
    ctx.restore();
  }

  // Nhịp 3 (1.72 -> 2.85s): Góc ngang đối mặt (Kyogre trái <-> Boss thật phải)
  function kyogreBeat3SideShot(ctx, p) {
    const seaY = 178 * unit;
    const kxBase = 114 * unit;
    const kyBase = 152 * unit;
    const mouthX = 162 * unit;
    const mouthY = 148 * unit;
    const bxBase = 366 * unit;
    const bossFeetY = seaY + 12 * unit;

    const chargeEnd = 0.36;
    const hitPoint = 0.7;

    // 1. Nền biển bão tối kín (không lộ sân đấu cũ phía sau)
    const skyGrad = ctx.createLinearGradient(0, 0, 0, seaY);
    skyGrad.addColorStop(0, "#020714");
    skyGrad.addColorStop(1, "#07284a");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-24, -24, width + 48, seaY + 30);

    // Đường tốc độ mờ ngang tạo lực đẩy
    if (p >= chargeEnd && p <= hitPoint + 0.08) {
      speedLines(ctx, 0, hexToRgba(theme.glow, 0.25), 34, 1180);
    }
    drawRain(ctx, seaY, 0.5);

    // Sóng nền sau lưng 2 Pokémon
    const s = time * 3.8;
    drawWaveLayer(ctx, seaY - 6 * unit, 4 * unit, 0.025, s, "#04294f", hexToRgba(theme.glow, 0.55), 1);

    // 2. Kyogre mặt trước quay phải (flipX: true)
    const pullBack = p < chargeEnd ? ease(p / chargeEnd) * 14 * unit : Math.max(0, 1 - (p - chargeEnd) * 5) * 14 * unit;
    const kyogreX = kxBase - pullBack;
    const kyogreY = kyBase + Math.sin(time * 5.2) * 3 * unit;
    drawUnit(ctx, kyogreX, kyogreY, 102 * unit, {
      spriteUrl: theme.sprite,
      maxW: 158 * unit,
      flipX: shouldFlip(1),
      rot: p < chargeEnd ? -0.05 : 0.04,
      mode: p > chargeEnd - 0.06 && p < chargeEnd + 0.05 ? "flash" : "normal",
    });

    // 3. Boss thật ở bên phải (lấy động từ snap.boss.sprite)
    let bx = bxBase;
    let by = bossFeetY;
    let bRot = 0;
    let bMode = "normal";
    let bAlpha = 1;

    if (p >= hitPoint) {
      const hp = (p - hitPoint) / (1 - hitPoint);
      const launch = easeIn(hp * 1.15);
      bx = lerp(bxBase, width + 64 * unit, launch);
      by = lerp(bossFeetY, -34 * unit, ease(hp));
      bRot = hp * 0.92;
      bMode = hp < 0.24 ? "flash" : "normal";
      bAlpha = 1 - clamp01((hp - 0.72) / 0.28);
    }

    drawUnit(ctx, bx, by, 86 * unit, {
      spriteUrl: bossVisual.sprite,
      maxW: 96 * unit,
      anchor: "bottom",
      flipX: false,
      rot: bRot,
      alpha: bAlpha,
      mode: bMode,
      fallbackColor: bossVisual.color,
    });

    // 4. Sóng tiền cảnh ngập qua bụng dưới Kyogre & chân Boss
    drawWaveLayer(ctx, seaY + 6 * unit, 5 * unit, 0.032, -s * 1.35, hexToRgba("#03325e", 0.92), hexToRgba(theme.accent, 0.78), 1);

    // 5. Ba quả cầu nước hợp nhất -> bắn đạn Cầu-Sóng Lưỡi Liềm đẩy ngang
    if (p < chargeEnd) {
      const k = ease(p / chargeEnd);
      const offsets = [
        { x: -34 * unit, y: -38 * unit },
        { x: 10 * unit, y: -50 * unit },
        { x: -16 * unit, y: 26 * unit },
      ];
      for (let i = 0; i < 3; i += 1) {
        const ox = lerp(kyogreX + offsets[i].x, mouthX, k);
        const oy = lerp(kyogreY + offsets[i].y, mouthY, k);
        drawEnergyOrb(ctx, ox, oy, lerp(6.5, 9, k) * unit, 0.5 + 0.5 * Math.sin(time * 14 + i));
      }
      if (k > 0.72) {
        const coreK = (k - 0.72) / 0.28;
        circle(ctx, mouthX, mouthY, coreK * 22 * unit, hexToRgba(theme.glow, 0.45));
      }
    } else if (p < hitPoint) {
      const tp = easeIn((p - chargeEnd) / (hitPoint - chargeEnd));
      const px = lerp(mouthX, bxBase - 22 * unit, tp);
      const py = mouthY + 2 * unit;

      // Đuôi tia nước nối từ miệng Kyogre tới đầu đạn
      const tailX = Math.max(mouthX - 8 * unit, px - 145 * unit);
      const beamGrad = ctx.createLinearGradient(tailX, py, px, py);
      beamGrad.addColorStop(0, hexToRgba(theme.primary, 0));
      beamGrad.addColorStop(0.65, hexToRgba(theme.glow, 0.68));
      beamGrad.addColorStop(1, hexToRgba(theme.accent, 0.94));
      ctx.save();
      ctx.fillStyle = beamGrad;
      ctx.fillRect(tailX, py - 9 * unit, Math.max(4, px - tailX), 18 * unit);

      // Lõi cầu năng lượng trắng-xanh (Origin Pulse)
      drawEnergyOrb(ctx, px, py, 12.5 * unit, 0.7);

      // Vòm sóng lưỡi liềm bọc trước đầu đạn
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 5 * unit;
      ctx.beginPath();
      ctx.arc(px - 8 * unit, py, 26 * unit, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();

      ctx.strokeStyle = theme.glow;
      ctx.lineWidth = 9 * unit;
      ctx.beginPath();
      ctx.arc(px - 15 * unit, py, 30 * unit, -Math.PI * 0.36, Math.PI * 0.36);
      ctx.stroke();

      // Bọt nước văng dọc mặt biển ngay dưới đường bay của đạn
      ctx.fillStyle = theme.accent;
      for (let i = 0; i < 6; i += 1) {
        const sx = px - i * 16 * unit;
        const sy = seaY - (4 + (i % 3) * 5) * unit;
        if (sx >= mouthX - 10 * unit) {
          ctx.fillRect(Math.round(sx), Math.round(sy), 4 * unit, 3 * unit);
        }
      }
      ctx.restore();
    } else {
      // Vụ nổ chớp trắng & vòng sóng hất văng Boss lên trời
      const hp = (p - hitPoint) / (1 - hitPoint);
      if (hp < 0.22) {
        fill(ctx, theme.accent, (1 - hp / 0.22) * 0.42);
      }
      ctx.save();
      const ringR = (18 + ease(hp) * 105) * unit;
      ctx.strokeStyle = hexToRgba(theme.accent, (1 - hp) * 0.92);
      ctx.lineWidth = Math.max(1, (1 - hp) * 5 * unit);
      ctx.beginPath();
      ctx.ellipse(bxBase - 8 * unit, mouthY, ringR * 0.55, ringR, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Hạt bọt nước bắn chéo lên góc phải theo quỹ đạo hất văng
      ctx.fillStyle = hexToRgba(theme.accent, 1 - hp);
      for (let i = 0; i < 14; i += 1) {
        const fx = bxBase + (rand(i + 2) * 110 + 18) * ease(hp) * unit;
        const fy = mouthY - (rand(i + 15) * 125 + 8) * ease(hp) * unit;
        ctx.fillRect(Math.round(fx), Math.round(fy), 3.5 * unit, 3.5 * unit);
      }
      ctx.restore();
    }

    // Dọn banner mượt ở đầu Nhịp 3
    if (p < 0.28) {
      drawSkillBanner(ctx, 1 - ease(p / 0.28));
    }
  }

  // Nhịp 4 (2.85 -> 3.55s): Sân đấu ngập nước + khoảng lặng mưa rơi -> Boss rơi thẳng đập mặt nước
  function kyogreBeat4Drop(ctx, p) {
    const t = getTarget();
    const groundY = getBossFeetY();
    const waterY = 128 * unit;
    const pauseEnd = 0.36;

    // Giữ thấy mờ sân đấu thật ngập nước dưới bầu trời mưa bão
    drawStormSky(ctx, waterY, 0.72, 0);
    drawRain(ctx, height, 0.58);
    drawWaveLayer(ctx, waterY, 3.5 * unit, 0.024, time * 2.4, hexToRgba("#032852", 0.68), hexToRgba(theme.glow, 0.62), 1);

    // Vòng sóng báo hiệu ngay đúng vị trí Boss sắp rơi đập xuống
    const ringPulse = (time * 2.1) % 1;
    ctx.save();
    ctx.strokeStyle = hexToRgba(theme.accent, (1 - ringPulse) * 0.62);
    ctx.lineWidth = 1.6 * unit;
    ctx.beginPath();
    ctx.ellipse(t.x, groundY - 4 * unit, (14 + ringPulse * 34) * unit, (5 + ringPulse * 9) * unit, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Cột ánh sáng mảnh dẫn mắt vào đúng điểm rơi
    if (p >= pauseEnd - 0.06) {
      const shaftAlpha = clamp01((p - (pauseEnd - 0.06)) / 0.25) * 0.28;
      ctx.fillStyle = hexToRgba(theme.glow, shaftAlpha);
      ctx.fillRect(t.x - 16 * unit, -24, 32 * unit, groundY + 24);
    }
    ctx.restore();

    if (p >= pauseEnd) {
      const fp = easeIn((p - pauseEnd) / (1 - pauseEnd));
      const dropY = lerp(-44 * unit, groundY, fp);
      const dropRot = lerp(0.55, 0.04, fp);

      // Vệt gió rơi thẳng đứng phía trên Boss
      ctx.save();
      ctx.strokeStyle = hexToRgba(theme.accent, 0.65 * fp);
      ctx.lineWidth = 2 * unit;
      for (let i = -1; i <= 1; i += 1) {
        const lx = t.x + i * 20 * unit;
        ctx.beginPath();
        ctx.moveTo(lx, Math.max(-24, dropY - 96 * unit));
        ctx.lineTo(lx, Math.max(-24, dropY - 38 * unit));
        ctx.stroke();
      }
      ctx.restore();

      drawUnit(ctx, t.x, dropY, 76 * unit, {
        spriteUrl: bossVisual.sprite,
        maxW: 84 * unit,
        anchor: "bottom",
        flipX: false,
        rot: dropRot,
        fallbackColor: bossVisual.color,
      });
    }
  }

  // Nhịp 5 (3.55 -> 5.00s): Chạm mặt nước -> commitPendingUlt -> Cột nước phun dựng đứng & 3 vòng sóng đồng tâm
  function kyogreBeat5Geyser(ctx, p) {
    const t = getTarget();
    const groundY = getBossFeetY();
    const impactY = groundY - 4 * unit;

    if (p < 0.065) {
      fill(ctx, p < 0.032 ? theme.flashHit : theme.flashMid, 0.94);
      flare(
        ctx,
        t.x,
        impactY,
        Math.max(width, height),
        Math.max(width, height) * 0.24,
        14 * unit,
        p < 0.032 ? theme.stroke : theme.accent
      );
      return;
    }

    const fade = 1 - clamp01((p - 0.56) / 0.44);
    const out = ease(p);
    const shake = (1 - out) * 14 * unit;
    const sx = (rand(Math.floor(time * 52)) - 0.5) * shake;
    const sy = (rand(Math.floor(time * 52) + 9) - 0.5) * shake;

    ctx.save();
    ctx.translate(sx, sy);

    // Nước biển rút dần xuống đáy sân khi kết thúc chiêu (p: 0.48 -> 1.0)
    const drain = easeIn(clamp01((p - 0.48) / 0.52));
    const waterY = lerp(128 * unit, height + 30 * unit, drain);
    drawStormSky(ctx, waterY, 0.52 * fade, 0);
    drawRain(ctx, height, 0.35 * fade);
    drawWaveLayer(ctx, waterY, 4 * unit * fade, 0.025, time * 2.8, hexToRgba("#032c59", 0.62 * fade), hexToRgba(theme.glow, 0.58 * fade), 1);

    ctx.globalAlpha = fade;

    // 1. Vùng sáng mặt nước + 3 vòng sóng đồng tâm lan rộng (theo nhịp 00:10-00:11 video)
    const glow = ctx.createRadialGradient(t.x, impactY, 4, t.x, impactY, 155 * unit * (0.4 + out * 0.72));
    glow.addColorStop(0, hexToRgba(theme.accent, 0.85));
    glow.addColorStop(0.45, hexToRgba(theme.glow, 0.42));
    glow.addColorStop(1, hexToRgba(theme.primary, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(t.x, impactY, 165 * unit, 62 * unit, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 3 * unit;
    const ringColors = [theme.accent, theme.glow, theme.primary];
    for (let i = 0; i < 3; i += 1) {
      const r = Math.max(0.1, (out - i * 0.14) * 208 * unit);
      ctx.strokeStyle = ringColors[i];
      ctx.beginPath();
      ctx.ellipse(t.x, impactY, r, Math.max(0.1, r * 0.35), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 2. Cột nước phun dựng đứng (Geyser) ngay tại vị trí Boss đáp nước (như 00:09 video)
    const geyserLife = 1 - clamp01((p - 0.16) / 0.64);
    if (geyserLife > 0.02) {
      const gW = lerp(16, 62, Math.sin(clamp01(p * 1.4) * Math.PI)) * unit;
      const gH = lerp(40, 215, ease(p * 2.1)) * unit;
      const gGrad = ctx.createLinearGradient(t.x - gW, impactY, t.x + gW, impactY);
      gGrad.addColorStop(0, hexToRgba(theme.primary, 0));
      gGrad.addColorStop(0.28, hexToRgba(theme.glow, 0.68 * geyserLife));
      gGrad.addColorStop(0.5, hexToRgba(theme.accent, 0.9 * geyserLife));
      gGrad.addColorStop(0.72, hexToRgba(theme.glow, 0.68 * geyserLife));
      gGrad.addColorStop(1, hexToRgba(theme.primary, 0));
      ctx.fillStyle = gGrad;
      ctx.fillRect(t.x - gW, impactY - gH, gW * 2, gH + 14 * unit);

      // Vương miện bọt sóng bắn tóe ngay dưới gốc cột nước
      ctx.fillStyle = hexToRgba(theme.accent, 0.85 * geyserLife);
      for (let i = -3; i <= 3; i += 1) {
        const crownX = t.x + i * (gW * 0.32);
        const crownH = (16 + (3 - Math.abs(i)) * 11) * geyserLife * unit;
        ctx.beginPath();
        ctx.moveTo(crownX - 8 * unit, impactY + 4 * unit);
        ctx.lineTo(crownX + i * 3 * unit, impactY - crownH);
        ctx.lineTo(crownX + 8 * unit, impactY + 4 * unit);
        ctx.closePath();
        ctx.fill();
      }
    }

    // 3. Hạt nước văng bắn parabol theo trọng lực
    const gravT = clamp01((p - 0.06) / 0.94);
    for (let i = 0; i < splashDrops.length; i += 1) {
      const d = splashDrops[i];
      const dx = t.x + d.vx * gravT * 0.95 * unit;
      const dy = impactY + (d.vy * gravT + 260 * gravT * gravT) * unit;
      ctx.fillStyle =
        d.tint === "accent" ? theme.accent : d.tint === "glow" ? theme.glow : theme.spark;
      ctx.fillRect(Math.round(dx), Math.round(dy), d.size * unit, d.size * unit);
    }

    drawDamageCounter(ctx, p);
    ctx.restore();
  }

  // ==================== CLASSIC FALLBACK (RAYQUAZA / GROUDON / GIRATINA) ====================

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

    drawSkillBanner(ctx, ease(clamp01(p * 3.2)));
  }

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
      const r = Math.max(0.1, (out - i * 0.14) * 195 * unit);
      ctx.strokeStyle = ringColors[i];
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 10 * unit, r, Math.max(0.1, r * 0.42), 0, 0, Math.PI * 2);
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

    drawDamageCounter(ctx, p);
    ctx.restore();
  }

  // ==================== LIFECYCLE ====================

  function getActorMask() {
    if (time < 0 || theme.mode !== "two_phase_tide") {
      return { hideMain: false, hideBoss: false };
    }
    const pt = theme.phaseTimes;
    const wipeMid = lerp(pt.wipeStart, pt.wipeEnd, 0.45);
    return {
      hideMain: time >= 0,
      hideBoss: time >= wipeMid && time < theme.hitTime,
    };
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

  function update(dt, snap = null) {
    if (snap?.boss?.sprite) {
      bossVisual = {
        sprite: snap.boss.sprite,
        color: snap.boss.color || "#94a3b8",
      };
      getSpriteEntry(snap.boss.sprite);
    }
    if (time < 0) return;
    time += dt;
    if (!hitFired && time >= theme.hitTime) {
      hitFired = true;
      if (typeof onImpact === "function") onImpact();
    }
    if (time >= theme.duration) {
      time = -1;
      hitFired = false;
    }
  }

  function render(ctx) {
    if (time < 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (theme.mode === "two_phase_tide") {
      const pt = theme.phaseTimes;
      if (time < pt.wipeStart) {
        kyogreBeat1Flood(ctx, time / pt.wipeStart);
      } else if (time < pt.wipeEnd) {
        kyogreBeat2SplashWipe(ctx, (time - pt.wipeStart) / (pt.wipeEnd - pt.wipeStart));
      } else if (time < pt.dropStart) {
        kyogreBeat3SideShot(ctx, (time - pt.wipeEnd) / (pt.dropStart - pt.wipeEnd));
      } else if (time < theme.hitTime) {
        kyogreBeat4Drop(ctx, (time - pt.dropStart) / (theme.hitTime - pt.dropStart));
      } else {
        kyogreBeat5Geyser(ctx, (time - theme.hitTime) / (theme.duration - theme.hitTime));
      }
    } else {
      const chargeStart = theme.phaseTimes?.chargeStart ?? 0.85;
      const diveStart = theme.phaseTimes?.diveStart ?? 1.95;
      if (time < chargeStart) {
        introShot(ctx, time / chargeStart);
      } else if (time < diveStart) {
        chargeShot(ctx, (time - chargeStart) / (diveStart - chargeStart));
      } else if (time < theme.hitTime) {
        diveShot(ctx, (time - diveStart) / (theme.hitTime - diveStart));
      } else {
        impact(ctx, (time - theme.hitTime) / (theme.duration - theme.hitTime));
      }
    }

    drawSkipHint(ctx);
    ctx.restore();
  }

  return Object.freeze({
    start,
    cancel,
    setDamage,
    setTheme,
    isPlaying: () => time >= 0,
    getActorMask,
    update,
    render,
  });
}
