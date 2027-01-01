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
    mode: "two_phase_tide", // Chặng 7A Vertical Slice
    duration: 4.5,
    hitTime: 3.15,
    skipAfter: 0.55,
    phaseTimes: Object.freeze({
      freezeEnd: 0.9,
      snapStart: 1.65,
      snapEnd: 1.82,
      diveStart: 2.65,
    }),
    sprite: "./assets/kyogre_front.webp",
    spriteBack: "./assets/kyogre_back.webp",
    backAnchor: "bottom", // Bám đáy + che mép cắt ngang dưới lớp sương sóng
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
    primalAccent: "#fb7185", // Vạch đỏ nguyên thủy đặc trưng của Kyogre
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

// Tiền tính hình răng cưa viền băng & khe nứt 1 lần để giữ ổn định 60 FPS không tạo rác bộ nhớ
function buildFrostRingPoints(segments = 36) {
  const pts = [];
  for (let i = 0; i < segments; i += 1) {
    const a = (i / segments) * Math.PI * 2;
    const jag =
      0.86 +
      0.16 * Math.sin(a * 5 + 0.4) +
      0.12 * Math.sin(a * 11 + 1.9) +
      (rand(i + 7) - 0.5) * 0.16;
    pts.push({ cos: Math.cos(a), sin: Math.sin(a), jag });
  }
  return pts;
}

function buildFrostCracks(width, height, count = 16) {
  const cracks = [];
  for (let i = 0; i < count; i += 1) {
    const edge = i % 4;
    const frac = 0.08 + rand(i + 21) * 0.84;
    let x = 0;
    let y = 0;
    let angle = 0;
    if (edge === 0) {
      x = frac * width;
      y = -4;
      angle = Math.PI * 0.5 + (rand(i + 3) - 0.5) * 0.9;
    } else if (edge === 1) {
      x = width + 4;
      y = frac * height;
      angle = Math.PI + (rand(i + 5) - 0.5) * 0.9;
    } else if (edge === 2) {
      x = frac * width;
      y = height + 4;
      angle = -Math.PI * 0.5 + (rand(i + 9) - 0.5) * 0.9;
    } else {
      x = -4;
      y = frac * height;
      angle = (rand(i + 11) - 0.5) * 0.9;
    }
    const segs = [];
    let cx = x;
    let cy = y;
    let curA = angle;
    for (let s = 0; s < 4; s += 1) {
      const len = 18 + rand(i * 7 + s * 3) * 26;
      const nx = cx + Math.cos(curA) * len;
      const ny = cy + Math.sin(curA) * len;
      segs.push({ x1: cx, y1: cy, x2: nx, y2: ny });
      cx = nx;
      cy = ny;
      curA += (rand(i * 13 + s * 5) - 0.5) * 0.72;
    }
    cracks.push({ delay: rand(i + 31) * 0.4, segs });
  }
  return cracks;
}

function buildShatterShards(width, height, count = 14) {
  const shards = [];
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * Math.PI * 2 + (rand(i + 51) - 0.5) * 0.35;
    shards.push({
      cos: Math.cos(a),
      sin: Math.sin(a),
      dist: 40 + rand(i + 61) * (Math.max(width, height) * 0.55),
      size: 10 + rand(i + 71) * 18,
      spin: (rand(i + 81) - 0.5) * 5,
      angle: rand(i + 91) * Math.PI,
    });
  }
  return shards;
}

export function createUltCutscene({ width, height, target, onImpact, theme: initialTheme }) {
  let time = -1;
  let damage = 0;
  let hitFired = false;
  let theme = resolveTheme(initialTheme, ULT_PRESETS.rayquaza);

  // Tải trước cả mặt trước lẫn mặt sau của cả 4 Pokémon để đổi Main xong bấm Nộ hiện ngay
  for (const preset of Object.values(ULT_PRESETS)) {
    if (preset.sprite) getSpriteEntry(preset.sprite);
    if (preset.spriteBack) getSpriteEntry(preset.spriteBack);
  }

  const unit = Math.min(width / 480, height / 270) || 1;
  const frostRing = buildFrostRingPoints(36);
  const frostCracks = buildFrostCracks(width, height, 16);
  const shatterShards = buildShatterShards(width, height, 14);

  const getTarget = () => ({
    x: target?.x ?? width * 0.74,
    y: target?.y ?? height * 0.56,
  });
  const shouldFlip = (dir) => (dir > 0 ? Boolean(theme.faceLeft) : !theme.faceLeft);

  // Chạm màn đấu để tua nhanh an toàn (không mất sát thương, bỏ qua qua đúng khung lao / nổ)
  window.addEventListener(
    "pointerdown",
    (e) => {
      if (time < 0 || e?.target?.tagName !== "CANVAS") return;
      const skipAfter = theme.skipAfter ?? 0.5;
      if (time < skipAfter) return;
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
          i % 2 === 0 ? theme.accent : theme.primalAccent || theme.glow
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
    } = opts;
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.translate(Math.round(x), Math.round(y));
    // Xoay TRƯỚC khi lật ngang để góc nghiêng lao tới khớp hướng nhìn khi flip ảnh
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
      circle(ctx, 0, oy, r * 1.45, hexToRgba(theme.primary, 0.3));
      circle(ctx, 0, oy, r, theme.glow);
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

  // ==================== KYOGRE VERTICAL SLICE (2 PHASE) ====================

  // Mặt nạ băng lan hữu cơ từ 4 rìa vào giữa (evenodd), giữ nền mờ ở trung tâm
  function drawFrostEdgeMask(ctx, progress, alpha = 1) {
    const k = clamp01(progress);
    if (k <= 0.01 || alpha <= 0.01) return;

    const cx = width * 0.5;
    const cy = height * 0.47;
    const holeRx = lerp(width * 0.85, width * 0.28, ease(k));
    const holeRy = lerp(height * 0.92, height * 0.3, ease(k));

    ctx.save();
    ctx.globalAlpha = clamp01(alpha);

    // 1. Khung băng sẫm bò dần từ 4 cạnh vào tâm, chừa cửa sổ mờ thấy sân đấu
    ctx.fillStyle = hexToRgba(theme.bgDive, 0.78);
    ctx.beginPath();
    ctx.rect(-24, -24, width + 48, height + 48);
    for (let i = 0; i < frostRing.length; i += 1) {
      const pt = frostRing[i];
      const wobble = 1 + 0.03 * Math.sin(time * 2.5 + i * 0.9);
      const px = cx + pt.cos * holeRx * pt.jag * wobble;
      const py = cy + pt.sin * holeRy * pt.jag * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill("evenodd");

    // 2. Viền răng băng trắng-xanh bám ngay mép đang ăn lan
    ctx.beginPath();
    for (let i = 0; i < frostRing.length; i += 1) {
      const pt = frostRing[i];
      const wobble = 1 + 0.03 * Math.sin(time * 2.5 + i * 0.9);
      const px = cx + pt.cos * holeRx * pt.jag * wobble;
      const py = cy + pt.sin * holeRy * pt.jag * wobble;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.strokeStyle = hexToRgba(theme.glow, 0.72);
    ctx.lineWidth = 6 * unit;
    ctx.stroke();
    ctx.strokeStyle = hexToRgba(theme.accent, 0.9);
    ctx.lineWidth = 2 * unit;
    ctx.stroke();

    // 3. Các vết nứt băng mảnh mọc từ rìa vào (Residual Cracks)
    for (let i = 0; i < frostCracks.length; i += 1) {
      const crack = frostCracks[i];
      const grow = clamp01((k - crack.delay) / 0.55);
      if (grow <= 0) continue;
      const maxSeg = crack.segs.length * grow;
      ctx.strokeStyle =
        i % 3 === 0 ? hexToRgba(theme.accent, 0.75) : hexToRgba(theme.glow, 0.52);
      ctx.lineWidth = (i % 4 === 0 ? 1.8 : 1.1) * unit;
      ctx.beginPath();
      for (let s = 0; s < crack.segs.length; s += 1) {
        if (s >= maxSeg) break;
        const seg = crack.segs[s];
        const frac = Math.min(1, maxSeg - s);
        ctx.moveTo(seg.x1, seg.y1);
        ctx.lineTo(lerp(seg.x1, seg.x2, frac), lerp(seg.y1, seg.y2, frac));
      }
      ctx.stroke();
    }

    ctx.restore();
  }

  // Lớp sương & bọt sóng cuộn ngang che kín mép cắt ngang đáy sprite kyogre_back.webp
  function drawFoamCrest(ctx, baseY, surgeAmt, alpha = 1) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);

    const drawWaveBand = (offsetY, amp, freq, phase, color) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-24, height + 28);
      for (let x = -24; x <= width + 32; x += 12) {
        const y =
          baseY +
          offsetY -
          Math.sin(x * freq + phase) * amp -
          Math.cos(x * freq * 1.9 - phase * 1.3) * (amp * 0.45);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(width + 32, height + 28);
      ctx.closePath();
      ctx.fill();
    };

    const p = time * (2.6 + surgeAmt * 2.4);
    drawWaveBand(-6 * unit, (5 + surgeAmt * 4) * unit, 0.022, p, hexToRgba(theme.dark, 0.92));
    drawWaveBand(0, (6 + surgeAmt * 5) * unit, 0.028, -p * 1.15, hexToRgba(theme.primary, 0.88));
    drawWaveBand(7 * unit, (4 + surgeAmt * 3) * unit, 0.036, p * 1.4, hexToRgba(theme.glow, 0.92));

    // Các hạt bọt trắng nảy dọc đỉnh sóng
    ctx.fillStyle = theme.accent;
    for (let i = 0; i < 18; i += 1) {
      const fx = ((i * 31 + time * 92) % (width + 40)) - 20;
      const fy =
        baseY +
        Math.sin(fx * 0.028 - p * 1.15) * (6 * unit) -
        rand(i + 5) * (10 + surgeAmt * 8) * unit;
      const sz = (i % 3 === 0 ? 3 : 2) * unit;
      ctx.fillRect(Math.round(fx), Math.round(fy), sz, sz);
    }

    ctx.restore();
  }

  // Phase 1 (0 -> 1.65s): Đóng băng lan rìa + phóng to kyogre_back.webp từ đúng vị trí sân đấu
  function kyogrePhase1(ctx, freezeEnd, snapStart) {
    const freezeP = clamp01(time / freezeEnd);
    const chargeP = time > freezeEnd ? clamp01((time - freezeEnd) / (snapStart - freezeEnd)) : 0;

    // Giữ sân đấu mờ xuyên thấu thay vì đen đặc
    fill(ctx, theme.bgIntro, lerp(0.08, 0.56, ease(freezeP)) + chargeP * 0.16);
    drawFrostEdgeMask(ctx, lerp(0.06, 0.94, freezeP) + chargeP * 0.08, 1);

    // Điểm sáng hội tụ sau lưng khi bước vào đoạn gồng
    const kx = lerp(154 * unit, width * 0.37, ease(freezeP));
    const kBottom = lerp(190 * unit, height - 2 * unit, ease(freezeP));
    const shake = chargeP > 0.15 ? (rand(Math.floor(time * 52)) - 0.5) * 5 * chargeP * unit : 0;
    const targetH = lerp(64 * unit, 168 * unit, ease(freezeP)) + chargeP * 14 * unit;
    const maxW = lerp(104 * unit, width * 0.68, ease(freezeP));

    if (chargeP > 0) {
      const auraX = kx;
      const auraY = kBottom - 70 * unit;
      const glow = ctx.createRadialGradient(auraX, auraY, 6, auraX, auraY, 150 * unit);
      glow.addColorStop(0, hexToRgba(theme.accent, 0.32 * chargeP));
      glow.addColorStop(0.45, hexToRgba(theme.primary, 0.36 * chargeP));
      glow.addColorStop(1, hexToRgba(theme.bgIntro, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(-24, -24, width + 48, height + 48);

      // Các đường năng lượng đỏ nguyên thủy đặc trưng Kyogre + giọt nước hút vào lưng
      ctx.strokeStyle = hexToRgba(theme.primalAccent || theme.spark, 0.6 * chargeP);
      ctx.lineWidth = 2 * unit;
      for (let i = 0; i < 2; i += 1) {
        const q = (chargeP * 1.8 + i * 0.5) % 1;
        circle(ctx, auraX, auraY, (1 - q) * 105 * unit, hexToRgba(theme.primalAccent || theme.spark, 0.55 * q), true, 1.8 * unit);
      }

      ctx.fillStyle = theme.accent;
      for (let i = 0; i < 26; i += 1) {
        const q = (chargeP * 1.7 + rand(i)) % 1;
        const a = rand(i + 17) * Math.PI * 2 + (1 - q) * 3.0;
        const r = (1 - q) * 145 * unit;
        ctx.fillRect(
          Math.round(auraX + Math.cos(a) * r),
          Math.round(auraY + Math.sin(a) * r),
          (i % 4 === 0 ? 3.5 : 2.5) * unit,
          (i % 4 === 0 ? 3.5 : 2.5) * unit
        );
      }
    }

    // Vẽ kyogre_back.webp bám đáy, giấu mép cắt cụt vào dải bọt sóng phía trước
    drawUnit(ctx, kx + shake, kBottom + shake * 0.4, targetH, {
      spriteUrl: theme.spriteBack || theme.sprite,
      maxW,
      anchor: "bottom",
      flipX: false,
      mode: chargeP > 0.86 ? "flash" : "normal",
    });

    const crestY = lerp(height + 16 * unit, height - 22 * unit, ease(freezeP));
    drawFoamCrest(ctx, crestY, chargeP, ease(freezeP * 1.3));

    if (chargeP > 0.04) {
      drawSkillBanner(ctx, ease(clamp01(chargeP * 2.8)));
    }
  }

  // Khoảnh khắc chớp đảo góc (1.65s -> 1.82s): kính băng vỡ + chém chéo nước che phép đổi _back -> _front
  function kyogreSnapCut(ctx, p) {
    if (p < 0.48) {
      fill(ctx, theme.flashHit, 0.94);
      flare(ctx, width * 0.45, height * 0.5, width * 0.95, height * 0.24, 14 * unit, theme.glow);
    } else {
      const k = (p - 0.48) / 0.52;
      fill(ctx, theme.bgDive, lerp(0.9, 0.72, k));
      ctx.save();
      ctx.translate(width * 0.5, height * 0.5);
      for (let i = 0; i < shatterShards.length; i += 1) {
        const s = shatterShards[i];
        const px = s.cos * s.dist * k;
        const py = s.sin * s.dist * k;
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(s.angle + s.spin * k);
        ctx.globalAlpha = 1 - k;
        ctx.fillStyle = i % 2 === 0 ? theme.accent : theme.glow;
        ctx.beginPath();
        ctx.moveTo(0, -s.size * 0.6);
        ctx.lineTo(s.size * 0.55, s.size * 0.2);
        ctx.lineTo(-s.size * 0.35, s.size * 0.55);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }
  }

  // Phase 2A (1.82 -> 2.65s): Lộ kyogre_front.webp quay phải + tường sóng cuộn + nhịp nín thở lấy đà
  function kyogreFrontShot(ctx, p) {
    const t = getTarget();
    const dir = t.x >= width * 0.5 ? 1 : -1;
    const baseX = width * 0.36;
    const baseY = height * 0.5;
    const anticipation = p > 0.74 ? (p - 0.74) / 0.26 : 0;

    fill(ctx, theme.bgDive, 0.84);
    speedLines(ctx, dir > 0 ? -0.05 : Math.PI + 0.05, theme.lineCharge, 44, 980);
    drawFrostEdgeMask(ctx, 0.82 - p * 0.14, 0.75);

    drawMotif(ctx, baseX, baseY, height * lerp(0.28, 0.44, ease(p * 1.4)), p * 1.6, 0.58);

    // Đợt sóng dâng cao phía sau Kyogre
    drawFoamCrest(ctx, lerp(height - 10 * unit, height - 48 * unit, ease(p)), 0.75 + anticipation * 0.5, 0.72);

    const x = lerp(width * 0.2, baseX, ease(p * 1.8)) - anticipation * 18 * dir * unit;
    const y = baseY + Math.sin(p * 14) * 2.5 * unit;
    const h = height * lerp(0.58, 0.74, ease(p * 1.3));

    drawUnit(ctx, x, y, h, {
      spriteUrl: theme.sprite,
      flipX: shouldFlip(dir),
      rot: -0.08 * dir * anticipation,
      mode: anticipation > 0.55 ? "flash" : "normal",
    });

    // Tụ mũi giáo nước trước trán đúng nhịp nín thở
    if (anticipation > 0.1) {
      const fx = x + dir * 48 * unit;
      circle(ctx, fx, y, 22 * unit * anticipation, hexToRgba(theme.glow, 0.4));
      flare(ctx, fx, y, 42 * unit * anticipation, 18 * unit * anticipation, 3 * unit, theme.accent);
    }

    drawSkillBanner(ctx, 1 - ease(clamp01((p - 0.55) / 0.45)));
  }

  // Phase 2B (2.65 -> 3.15s): Cưỡi sóng lao chéo thẳng tới Boss
  function kyogreDiveShot(ctx, p) {
    const t = getTarget();
    const dir = t.x >= width * 0.5 ? 1 : -1;
    const startX = width * 0.31;
    const startY = height * 0.5;
    const angle = Math.atan2(t.y - startY, t.x - startX);
    const go = easeIn(p);
    const curX = lerp(startX, t.x, go);
    const curY = lerp(startY, t.y, go);
    const h = height * lerp(0.74, 0.5, go);

    fill(ctx, theme.bgDive, 0.78);
    speedLines(ctx, angle, theme.lineDive, 68, 1460);

    // Dải sóng thần quét ngang sau lưng Kyogre
    ctx.save();
    ctx.strokeStyle = hexToRgba(theme.glow, 0.65);
    ctx.lineWidth = 18 * unit;
    ctx.beginPath();
    ctx.moveTo(startX - 40 * dir * unit, startY);
    ctx.lineTo(curX, curY);
    ctx.stroke();
    ctx.strokeStyle = hexToRgba(theme.accent, 0.85);
    ctx.lineWidth = 6 * unit;
    ctx.stroke();
    ctx.restore();

    for (let g = 2; g >= 1; g -= 1) {
      const gk = easeIn(Math.max(0, p - g * 0.12));
      drawUnit(ctx, lerp(startX, t.x, gk), lerp(startY, t.y, gk), h * (1 + g * 0.04), {
        spriteUrl: theme.sprite,
        flipX: shouldFlip(dir),
        rot: 0.14 * dir,
        alpha: g === 2 ? 0.2 : 0.38,
        mode: "sil",
      });
    }

    drawUnit(ctx, curX, curY, h, {
      spriteUrl: theme.sprite,
      flipX: shouldFlip(dir),
      rot: 0.14 * dir,
    });

    const fx = curX + dir * h * 0.28;
    circle(ctx, fx, curY, 28 * unit, hexToRgba(theme.glow, 0.38));
    flare(ctx, fx, curY, 58 * unit, 28 * unit, 5 * unit, theme.accent);
  }

  // Phase 2C (3.15 -> 4.50s): Cột sóng thần bùng nổ + vết băng nứt hằn lại tan dần (Residual VFX)
  function kyogreImpactShot(ctx, p) {
    const t = getTarget();

    if (p < 0.075) {
      fill(ctx, p < 0.038 ? theme.flashHit : theme.flashMid, 0.95);
      flare(
        ctx,
        t.x,
        t.y,
        Math.max(width, height),
        Math.max(width, height) * 0.26,
        16 * unit,
        p < 0.038 ? theme.stroke : theme.accent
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
    fill(ctx, theme.bgImpact, 0.56 * fade);

    // Vết nứt băng & vệt xước đóng băng hằn lại ở 4 rìa rồi tan dần theo fade
    drawFrostEdgeMask(ctx, lerp(0.95, 0.52, p), fade * 0.72);

    ctx.globalAlpha = fade;

    // Cột sóng thần bắn vọt lên ngay vị trí Boss
    const pillarW = lerp(74, 18, out) * unit;
    const pillarGrad = ctx.createLinearGradient(t.x - pillarW, t.y, t.x + pillarW, t.y);
    pillarGrad.addColorStop(0, hexToRgba(theme.primary, 0));
    pillarGrad.addColorStop(0.5, hexToRgba(theme.accent, 0.78));
    pillarGrad.addColorStop(1, hexToRgba(theme.primary, 0));
    ctx.fillStyle = pillarGrad;
    ctx.fillRect(t.x - pillarW, -24, pillarW * 2, height + 48);

    // Vết xước chém nước lưu lại chéo qua Boss
    ctx.strokeStyle = hexToRgba(theme.accent, 0.85);
    ctx.lineWidth = Math.max(1, (1 - p) * 5 * unit);
    ctx.beginPath();
    ctx.moveTo(t.x - 92 * unit, t.y + 44 * unit);
    ctx.lineTo(t.x + 88 * unit, t.y - 46 * unit);
    ctx.stroke();

    const glow = ctx.createRadialGradient(t.x, t.y, 4, t.x, t.y, 150 * unit * (0.4 + out * 0.75));
    glow.addColorStop(0, hexToRgba(theme.accent, 0.88));
    glow.addColorStop(0.45, hexToRgba(theme.glow, 0.45));
    glow.addColorStop(1, hexToRgba(theme.glow, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(t.x, t.y + 6 * unit, 155 * unit, 66 * unit, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 3 * unit;
    const ringColors = [theme.accent, theme.glow, theme.primalAccent || theme.ring3];
    for (let i = 0; i < 3; i += 1) {
      const r = Math.max(0.1, (out - i * 0.13) * 205 * unit);
      ctx.strokeStyle = ringColors[i];
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 10 * unit, r, Math.max(0.1, r * 0.4), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    for (let i = 0; i < 40; i += 1) {
      const a = rand(i) * Math.PI * 2;
      const r = out * (34 + rand(i + 5) * 155) * unit;
      const sz = (i % 3 === 0 ? 4.5 : 3) * unit;
      ctx.fillStyle = i % 5 === 0 ? theme.primalAccent || theme.accent : i % 2 ? theme.spark : theme.accent;
      ctx.fillRect(
        t.x + Math.cos(a) * r,
        t.y + Math.sin(a) * r + p * p * 74 * unit,
        sz,
        sz
      );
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
      if (time < pt.snapStart) {
        kyogrePhase1(ctx, pt.freezeEnd, pt.snapStart);
      } else if (time < pt.snapEnd) {
        kyogreSnapCut(ctx, (time - pt.snapStart) / (pt.snapEnd - pt.snapStart));
      } else if (time < pt.diveStart) {
        kyogreFrontShot(ctx, (time - pt.snapEnd) / (pt.diveStart - pt.snapEnd));
      } else if (time < theme.hitTime) {
        kyogreDiveShot(ctx, (time - pt.diveStart) / (theme.hitTime - pt.diveStart));
      } else {
        kyogreImpactShot(ctx, (time - theme.hitTime) / (theme.duration - theme.hitTime));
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
    update,
    render,
  });
}
