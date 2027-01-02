import { clamp01, ease, easeIn, lerp, rand, hexToRgba } from "./helpers.js";

function buildPlateRows(width, height, unit) {
  return {
    backLeft: [
      { x: -24, y: height * 0.5 },
      { x: width * 0.14, y: height * 0.34 },
      { x: width * 0.38, y: height * 0.56 },
      { x: width * 0.44, y: height + 24 },
      { x: -24, y: height + 24 },
    ],
    backRight: [
      { x: width + 24, y: height * 0.46 },
      { x: width * 0.84, y: height * 0.42 },
      { x: width * 0.58, y: height * 0.62 },
      { x: width * 0.54, y: height + 24 },
      { x: width + 24, y: height + 24 },
    ],
    frontLeft: [
      { x: -24, y: height * 0.72 },
      { x: width * 0.16, y: height * 0.6 },
      { x: width * 0.34, y: height * 0.74 },
      { x: width * 0.43, y: height + 28 },
      { x: -24, y: height + 28 },
    ],
    frontRight: [
      { x: width + 24, y: height * 0.68 },
      { x: width * 0.78, y: height * 0.58 },
      { x: width * 0.6, y: height * 0.76 },
      { x: width * 0.55, y: height + 28 },
      { x: width + 24, y: height + 28 },
    ],
    frontCenter: [
      { x: width * 0.25, y: height + 26 },
      { x: width * 0.38, y: height * 0.83 },
      { x: width * 0.52, y: height * 0.78 },
      { x: width * 0.68, y: height * 0.87 },
      { x: width * 0.76, y: height + 26 },
    ],
    seamLeft: [
      { x: -16, y: height * 0.64 },
      { x: width * 0.16, y: height * 0.6 },
      { x: width * 0.34, y: height * 0.74 },
      { x: width * 0.44, y: height * 0.94 },
    ],
    seamRight: [
      { x: width + 16, y: height * 0.62 },
      { x: width * 0.78, y: height * 0.58 },
      { x: width * 0.6, y: height * 0.76 },
      { x: width * 0.52, y: height * 0.96 },
    ],
    rimWidth: 2.2 * unit,
  };
}

function buildCanyonPillars(width, height, unit) {
  return [
    { x: width * 0.08, w: 34 * unit, h: height * 0.92, col: "#3d1208" },
    { x: width * 0.21, w: 20 * unit, h: height * 0.82, col: "#2a0c06" },
    { x: width * 0.77, w: 22 * unit, h: height * 0.86, col: "#2a0c06" },
    { x: width * 0.9, w: 38 * unit, h: height * 0.95, col: "#3d1208" },
  ];
}

function buildFloatingChunks(width, height, unit, count = 14) {
  const chunks = [];
  for (let i = 0; i < count; i += 1) {
    const s = 17 + i * 19;
    const sz = (5 + rand(s) * 9) * unit;
    chunks.push({
      x: rand(s + 3) * width,
      y: height * (0.28 + rand(s + 5) * 0.64),
      spd: (18 + rand(s + 7) * 38) * unit,
      pts: [
        { x: -sz * 0.9, y: -sz * 0.2 },
        { x: -sz * 0.15, y: -sz * 0.85 },
        { x: sz * 0.8, y: -sz * 0.35 },
        { x: sz * 0.62, y: sz * 0.72 },
        { x: -sz * 0.55, y: sz * 0.6 },
      ],
      drift: (rand(s + 11) - 0.5) * 14 * unit,
    });
  }
  return chunks;
}

function buildStars(width, height, count = 46) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    const s = 41 + i * 13;
    stars.push({
      x: rand(s) * width,
      y: rand(s + 2) * height * 0.74,
      sz: i % 6 === 0 ? 2.6 : i % 2 === 0 ? 1.8 : 1.2,
      phase: rand(s + 5) * Math.PI * 2,
      warm: i % 7 === 0,
    });
  }
  return stars;
}

function buildDesertCracks(width, height) {
  const hy = height * 0.64;
  return [
    [
      { x: width * 0.3, y: height * 0.82 },
      { x: width * 0.42, y: height * 0.75 },
      { x: width * 0.51, y: height * 0.77 },
      { x: width * 0.66, y: hy + 14 },
    ],
    [
      { x: width * 0.3, y: height * 0.82 },
      { x: width * 0.38, y: height * 0.89 },
      { x: width * 0.56, y: height * 0.92 },
    ],
    [
      { x: width * 0.42, y: height * 0.75 },
      { x: width * 0.49, y: height * 0.68 },
      { x: width * 0.61, y: hy + 8 },
    ],
  ];
}

function buildRockWave(unit) {
  return {
    main: [
      { x: -120 * unit, y: 92 * unit },
      { x: -92 * unit, y: 12 * unit },
      { x: -58 * unit, y: -38 * unit },
      { x: -24 * unit, y: -62 * unit },
      { x: 18 * unit, y: -44 * unit },
      { x: 54 * unit, y: -8 * unit },
      { x: 82 * unit, y: 38 * unit },
      { x: 102 * unit, y: 92 * unit },
    ],
    shade: [
      { x: -120 * unit, y: 92 * unit },
      { x: -58 * unit, y: -38 * unit },
      { x: -28 * unit, y: -20 * unit },
      { x: 8 * unit, y: 18 * unit },
      { x: 48 * unit, y: 92 * unit },
    ],
    rim: [
      { x: -58 * unit, y: -38 * unit },
      { x: -24 * unit, y: -62 * unit },
      { x: 18 * unit, y: -44 * unit },
      { x: 54 * unit, y: -8 * unit },
      { x: 24 * unit, y: -12 * unit },
      { x: -18 * unit, y: -32 * unit },
    ],
  };
}

function buildEmbers(width, height, count = 26) {
  const arr = [];
  for (let i = 0; i < count; i += 1) {
    const s = 9 + i * 23;
    arr.push({
      x: rand(s) * width,
      yOff: rand(s + 3),
      spd: 0.35 + rand(s + 5) * 0.65,
      sz: i % 3 === 0 ? 3.2 : 2.1,
      sway: rand(s + 7) * Math.PI * 2,
      gold: i % 2 === 0,
    });
  }
  return arr;
}

function buildExplShards(count = 34) {
  const arr = [];
  for (let i = 0; i < count; i += 1) {
    const a = rand(i + 17) * Math.PI * 2;
    const spd = 46 + rand(i + 39) * 165;
    arr.push({
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      sz: i % 3 === 0 ? 5.2 : i % 2 === 0 ? 3.4 : 2.2,
      rock: i % 3 === 0,
      gold: i % 4 === 0,
    });
  }
  return arr;
}

function buildBladeGeometry(peakX, peakY, width, height, unit) {
  const baseL = -34 * unit;
  const baseR = width * 0.56;
  const baseY = height + 36 * unit;
  const midX = lerp(baseL, peakX, 0.54);
  const midY = lerp(baseY, peakY, 0.48);

  return {
    key: `${Math.round(peakX)},${Math.round(peakY)}`,
    peakX,
    peakY,
    main: [
      { x: baseL, y: baseY },
      { x: -16 * unit, y: height * 0.46 },
      { x: width * 0.14, y: height * 0.34 },
      { x: width * 0.25, y: height * 0.5 },
      { x: midX + 6 * unit, y: midY - 10 * unit },
      { x: peakX, y: peakY },
      { x: midX + 38 * unit, y: midY + 42 * unit },
      { x: baseR, y: baseY },
    ],
    shade: [
      { x: baseL, y: baseY },
      { x: -16 * unit, y: height * 0.46 },
      { x: width * 0.14, y: height * 0.34 },
      { x: width * 0.26, y: height * 0.62 },
      { x: width * 0.32, y: baseY },
    ],
    rim: [
      { x: width * 0.25, y: height * 0.5 },
      { x: midX + 6 * unit, y: midY - 10 * unit },
      { x: peakX, y: peakY },
      { x: midX + 18 * unit, y: midY + 14 * unit },
      { x: width * 0.28, y: height * 0.64 },
    ],
    ridgeLine: [
      { x: width * 0.14, y: height * 0.34 },
      { x: width * 0.25, y: height * 0.5 },
      { x: midX + 6 * unit, y: midY - 10 * unit },
      { x: peakX, y: peakY },
    ],
    floating: [
      { x: peakX - 66 * unit, y: peakY + 46 * unit, s: 7 * unit },
      { x: peakX + 34 * unit, y: peakY + 52 * unit, s: 8 * unit },
      { x: peakX + 68 * unit, y: peakY + 86 * unit, s: 5 * unit },
      { x: peakX - 24 * unit, y: peakY + 88 * unit, s: 6 * unit },
      { x: peakX - 112 * unit, y: peakY + 18 * unit, s: 5 * unit },
    ],
  };
}

function tracePoly(ctx, pts, ox = 0, oy = 0) {
  if (!pts || pts.length < 3) return;
  ctx.beginPath();
  ctx.moveTo(pts[0].x + ox, pts[0].y + oy);
  for (let i = 1; i < pts.length; i += 1) {
    ctx.lineTo(pts[i].x + ox, pts[i].y + oy);
  }
  ctx.closePath();
}

function strokePolyline(ctx, pts, ratio = 1, ox = 0, oy = 0) {
  if (!pts || pts.length < 2 || ratio <= 0.01) return;
  const maxSeg = pts.length - 1;
  const drawF = clamp01(ratio) * maxSeg;
  const fullSegs = Math.floor(drawF);
  const partial = drawF - fullSegs;

  ctx.beginPath();
  ctx.moveTo(pts[0].x + ox, pts[0].y + oy);
  for (let i = 0; i < fullSegs; i += 1) {
    ctx.lineTo(pts[i + 1].x + ox, pts[i + 1].y + oy);
  }
  if (fullSegs < maxSeg && partial > 0.01) {
    const a = pts[fullSegs];
    const b = pts[fullSegs + 1];
    ctx.lineTo(lerp(a.x, b.x, partial) + ox, lerp(a.y, b.y, partial) + oy);
  }
  ctx.stroke();
}

export function createGroudonUlt(h) {
  const { width, height, unit } = h;
  const plates = buildPlateRows(width, height, unit);
  const pillars = buildCanyonPillars(width, height, unit);
  const chunks = buildFloatingChunks(width, height, unit, 14);
  const stars = buildStars(width, height, 46);
  const desertCracks = buildDesertCracks(width, height);
  const rockWave = buildRockWave(unit);
  const embers = buildEmbers(width, height, 26);
  const explShards = buildExplShards(34);
  let cachedBlade = null;

  function getPeakCoords(t) {
    const peakX = Math.min(width * 0.78, Math.max(width * 0.58, t.x));
    const peakY = Math.min(height * 0.44, Math.max(height * 0.24, t.y - 18 * unit));
    return { peakX, peakY };
  }

  function getBlade(t) {
    const { peakX, peakY } = getPeakCoords(t);
    const key = `${Math.round(peakX)},${Math.round(peakY)}`;
    if (!cachedBlade || cachedBlade.key !== key) {
      cachedBlade = buildBladeGeometry(peakX, peakY, width, height, unit);
    }
    return cachedBlade;
  }

  function drawStars(ctx, time, alphaScale) {
    if (alphaScale <= 0.01) return;
    ctx.save();
    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i];
      const tw = 0.4 + 0.6 * (0.5 + 0.5 * Math.sin(time * 2.4 + s.phase));
      const a = tw * alphaScale;
      ctx.fillStyle = s.warm ? hexToRgba("#fef08a", a) : hexToRgba("#e2e8f0", a);
      const sz = Math.round(s.sz * unit);
      ctx.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
    }
    ctx.restore();
  }

  function drawEmbers(ctx, time, alphaScale, speedMult = 1) {
    if (alphaScale <= 0.01) return;
    ctx.save();
    for (let i = 0; i < embers.length; i += 1) {
      const e = embers[i];
      const q = (time * e.spd * speedMult + e.yOff) % 1;
      const px = e.x + Math.sin(time * 2.2 + e.sway) * 14 * unit;
      const py = height - q * height * 1.05;
      const a = alphaScale * (1 - q * 0.72);
      ctx.fillStyle = e.gold ? hexToRgba("#fde047", a) : hexToRgba("#fb923c", a);
      ctx.fillRect(Math.round(px), Math.round(py), e.sz * unit, e.sz * unit);
    }
    ctx.restore();
  }

  function drawSweepArc(ctx, cx, cy, x1, y1, cx1, cy1, x2, y2, thickness, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = hexToRgba("#ea580c", alpha * 0.48);
    ctx.lineWidth = thickness * 2.1;
    ctx.beginPath();
    ctx.moveTo(cx + x1, cy + y1);
    ctx.quadraticCurveTo(cx + cx1, cy + cy1, cx + x2, cy + y2);
    ctx.stroke();

    ctx.strokeStyle = hexToRgba("#fde047", alpha * 0.92);
    ctx.lineWidth = thickness * 1.1;
    ctx.beginPath();
    ctx.moveTo(cx + x1, cy + y1);
    ctx.quadraticCurveTo(cx + cx1, cy + cy1, cx + x2, cy + y2);
    ctx.stroke();

    ctx.strokeStyle = hexToRgba("#fefce8", alpha * 0.96);
    ctx.lineWidth = thickness * 0.42;
    ctx.beginPath();
    ctx.moveTo(cx + x1, cy + y1);
    ctx.quadraticCurveTo(cx + cx1, cy + cy1, cx + x2, cy + y2);
    ctx.stroke();
    ctx.restore();
  }

  function drawPlasmaOrb(ctx, x, y, r, pulse) {
    if (r <= 1) return;
    h.circle(ctx, x, y, r * 1.62, hexToRgba("#dc2626", 0.34 * pulse));
    h.circle(ctx, x, y, r * 1.28, hexToRgba("#f97316", 0.62 * pulse));
    h.circle(ctx, x, y, r, "#fde047");
    h.circle(ctx, x, y, r * 0.68, "#fefce8");
  }

  function drawPrecipiceBlade(ctx, blade, ox, oy, withRim = true) {
    ctx.save();
    tracePoly(ctx, blade.main, ox, oy);
    ctx.fillStyle = "#3f2e26";
    ctx.fill();

    tracePoly(ctx, blade.shade, ox, oy);
    ctx.fillStyle = "#18100d";
    ctx.fill();

    if (withRim) {
      tracePoly(ctx, blade.rim, ox, oy);
      ctx.fillStyle = "#7c604d";
      ctx.fill();

      ctx.strokeStyle = "rgba(253, 224, 71, 0.35)";
      ctx.lineWidth = 1.6 * unit;
      strokePolyline(ctx, blade.ridgeLine, 1, ox, oy);
    }
    ctx.restore();
  }

  function beat1MagmaAwakening(ctx, theme, time, rawP) {
    const p = clamp01(rawP);
    const erupt = clamp01((p - 0.3) / 0.7);
    const canyonIn = clamp01((p - 0.56) / 0.44);
    const shakeAmp = p < 0.25 ? p * 3.5 * unit : (0.9 + erupt * 3.4) * unit;
    const sx = (rand(Math.floor(time * 42)) - 0.5) * shakeAmp;
    const sy = (rand(Math.floor(time * 42) + 7) - 0.5) * shakeAmp * 0.7;

    ctx.save();
    ctx.translate(sx, sy);

    // Dark obsidian volcanic backdrop (never pitch-dead black at t=0)
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, "#12090e");
    bg.addColorStop(0.55, erupt > 0 ? "#3f0f08" : "#1c0e16");
    bg.addColorStop(1, erupt > 0 ? "#9a3412" : "#14090e");
    ctx.fillStyle = bg;
    ctx.fillRect(-28, -28, width + 56, height + 56);

    // Vertical molten shafts erupting behind rock walls
    if (erupt > 0.04) {
      const mGlow = ctx.createRadialGradient(
        width * 0.5,
        height * 0.85,
        8 * unit,
        width * 0.5,
        height * 0.72,
        215 * unit
      );
      mGlow.addColorStop(0, hexToRgba("#fde047", 0.58 * erupt));
      mGlow.addColorStop(0.36, hexToRgba("#f97316", 0.45 * erupt));
      mGlow.addColorStop(0.75, hexToRgba("#dc2626", 0.2 * erupt));
      mGlow.addColorStop(1, "rgba(18, 9, 14, 0)");
      ctx.fillStyle = mGlow;
      ctx.fillRect(-24, -24, width + 48, height + 48);
    }

    // Distant canyon pillars sliding in during roaring rise
    if (canyonIn > 0.02) {
      ctx.save();
      ctx.globalAlpha = ease(canyonIn) * 0.86;
      for (let i = 0; i < pillars.length; i += 1) {
        const pl = pillars[i];
        const lift = lerp(38 * unit, 0, ease(canyonIn));
        ctx.fillStyle = pl.col;
        ctx.fillRect(Math.round(pl.x - pl.w * 0.5), Math.round(height - pl.h + lift), Math.round(pl.w), Math.round(pl.h + 24));
        ctx.fillStyle = hexToRgba("#f97316", 0.36 * erupt);
        ctx.fillRect(Math.round(pl.x - pl.w * 0.5), Math.round(height - pl.h + lift), Math.round(3 * unit), Math.round(pl.h));
      }
      ctx.restore();
    }

    // Back tectonic basalt plates parting slightly as Groudon wakes
    const split = ease(erupt) * 18 * unit;
    ctx.fillStyle = "#190c12";
    tracePoly(ctx, plates.backLeft, -split, split * 0.22);
    ctx.fill();
    tracePoly(ctx, plates.backRight, split, split * 0.22);
    ctx.fill();

    // Rim highlight faintly revealing tectonic plates from frame 0
    ctx.strokeStyle = hexToRgba(erupt > 0.15 ? "#f97316" : "#6d3b47", 0.28 + erupt * 0.55);
    ctx.lineWidth = 1.6 * unit;
    tracePoly(ctx, plates.backLeft, -split, split * 0.22);
    ctx.stroke();
    tracePoly(ctx, plates.backRight, split, split * 0.22);
    ctx.stroke();

    // Two crisp vertical golden-white fissure light beams (reference frame 2)
    if (p > 0.32 && p < 0.78) {
      const bp = (p - 0.32) / 0.46;
      const ba = Math.sin(clamp01(bp) * Math.PI);
      const bx1 = width * 0.44;
      const bx2 = width * 0.68;
      ctx.fillStyle = hexToRgba("#fde047", 0.72 * ba);
      ctx.fillRect(bx1 - 1.2 * unit, 0, 2.4 * unit, height);
      ctx.fillRect(bx2 - 1.0 * unit, 0, 2.0 * unit, height);
      ctx.fillStyle = hexToRgba("#fefce8", 0.9 * ba);
      ctx.fillRect(bx1 - 0.5 * unit, 0, 1.0 * unit, height);
    }

    // Rising Groudon back sprite concealed smoothly behind front plates
    if (erupt > 0.08) {
      const rise = ease(clamp01((p - 0.34) / 0.56));
      const gX = width * 0.48;
      const gBottom = lerp(height + 64 * unit, height + 6 * unit, rise);
      const gH = lerp(110 * unit, 174 * unit, rise);
      h.drawMotif(ctx, theme, gX, gBottom - 86 * unit, lerp(36, 76, rise) * unit, p, 0.2 * erupt);
      h.drawUnit(ctx, theme, gX, gBottom, gH, {
        spriteUrl: theme.spriteBack || theme.sprite,
        maxW: width * 0.68,
        anchor: "bottom",
        flipX: false,
        mode: p > 0.88 ? "flash" : "normal",
      });
    }

    // Floating shattered rock chunks lifted by tremors
    if (erupt > 0.14) {
      ctx.save();
      ctx.fillStyle = "#2b1612";
      for (let i = 0; i < chunks.length; i += 1) {
        const c = chunks[i];
        const oy = -erupt * c.spd;
        const ox = erupt * c.drift;
        tracePoly(ctx, c.pts, c.x + ox, c.y + oy);
        ctx.fill();
      }
      ctx.restore();
    }

    // Foreground basalt slabs sealing cropped bottom edge of groudon_back.webp
    const fSplit = ease(erupt) * 14 * unit;
    ctx.fillStyle = "#160a0d";
    tracePoly(ctx, plates.frontLeft, -fSplit, fSplit * 0.18);
    ctx.fill();
    tracePoly(ctx, plates.frontRight, fSplit, fSplit * 0.18);
    ctx.fill();
    ctx.fillStyle = "#241114";
    tracePoly(ctx, plates.frontCenter, 0, lerp(10 * unit, 0, erupt));
    ctx.fill();

    // Glowing lava seam veins racing along foreground plate edges
    const crackK = clamp01((p - 0.18) / 0.42);
    if (crackK > 0.01) {
      ctx.strokeStyle = hexToRgba("#ef4444", 0.85 * crackK);
      ctx.lineWidth = 4.5 * unit;
      strokePolyline(ctx, plates.seamLeft, crackK, -fSplit, fSplit * 0.18);
      strokePolyline(ctx, plates.seamRight, crackK, fSplit, fSplit * 0.18);

      ctx.strokeStyle = hexToRgba("#fde047", 0.9 * crackK);
      ctx.lineWidth = 1.6 * unit;
      strokePolyline(ctx, plates.seamLeft, crackK, -fSplit, fSplit * 0.18);
      strokePolyline(ctx, plates.seamRight, crackK, fSplit, fSplit * 0.18);
    }

    // Sharp horizontal red flare sweep announcing Groudon's wake
    if (p > 0.42 && p < 0.72) {
      const fp = (p - 0.42) / 0.3;
      const fa = Math.sin(clamp01(fp) * Math.PI);
      h.flare(ctx, width * 0.5, height * 0.78, width * 0.65, 10 * unit * fa, 2.5 * unit, "#ef4444");
    }

    drawEmbers(ctx, time, 0.25 + erupt * 0.75, 0.85);
    if (p > 0.62) {
      h.drawSkillBanner(ctx, theme, ease(clamp01((p - 0.62) * 3.2)));
    }
    ctx.restore();
  }

  function beat2TwinOrbs(ctx, theme, time, rawP) {
    const p = clamp01(rawP);
    const slam = clamp01((p - 0.66) / 0.34);
    const cx = width * 0.5;
    const cy = height * 0.54;
    const pulse = 0.88 + 0.12 * Math.sin(time * 28);

    const sx = (rand(Math.floor(time * 48)) - 0.5) * (2.5 + slam * 8) * unit;
    const sy = (rand(Math.floor(time * 48) + 9) - 0.5) * (2.0 + slam * 6) * unit;

    ctx.save();
    ctx.translate(sx, sy);

    // Blazing volcanic amber-orange furnace backdrop
    const bg = ctx.createRadialGradient(cx, height * 0.62, 10 * unit, cx, height * 0.5, width * 0.68);
    bg.addColorStop(0, "#fde047");
    bg.addColorStop(0.28, "#f97316");
    bg.addColorStop(0.68, "#7c2d12");
    bg.addColorStop(1, "#2a0804");
    ctx.fillStyle = bg;
    ctx.fillRect(-28, -28, width + 56, height + 56);

    // Dark side canyon silhouette framing center focus
    ctx.fillStyle = "rgba(38, 10, 6, 0.72)";
    ctx.fillRect(-24, -24, width * 0.14, height + 48);
    ctx.fillRect(width * 0.86, -24, width * 0.14 + 24, height + 48);

    // Groudon front sprite commanding center (no heavy pixel-breaking zoom)
    const gScale = lerp(136, 152, ease(clamp01(p * 1.1))) * unit;
    const gY = lerp(height * 0.88, height * 0.96, easeIn(slam));
    h.drawUnit(ctx, theme, cx, gY, gScale, {
      spriteUrl: theme.sprite,
      maxW: width * 0.6,
      anchor: "bottom",
      flipX: false,
      mode: p < 0.08 ? "flash" : "normal",
    });

    // Opening crimson horizontal lens-flare slash
    if (p < 0.24) {
      const fp = 1 - p / 0.24;
      h.flare(ctx, cx, height * 0.44, width * 0.78, 14 * unit * fp, 3.2 * unit, "#ef4444");
      h.flare(ctx, cx, height * 0.44, width * 0.54, 6 * unit * fp, 1.5 * unit, "#fefce8");
    }

    // Sweeping jagged golden arcs arching outward over Groudon
    if (p > 0.1 && p < 0.88) {
      const ap = clamp01((p - 0.1) / 0.56);
      const aa = Math.sin(clamp01((p - 0.1) / 0.78) * Math.PI);
      const thick = lerp(5.5, 9.5, ap) * unit * aa;
      drawSweepArc(ctx, cx, cy, -86 * unit, 28 * unit, -125 * unit, -84 * unit, -18 * unit, -108 * unit, thick, aa);
      drawSweepArc(ctx, cx, cy, 86 * unit, 28 * unit, 132 * unit, -92 * unit, 18 * unit, -112 * unit, thick, aa);
      drawSweepArc(ctx, cx, cy, -74 * unit, 10 * unit, -46 * unit, -92 * unit, 96 * unit, -58 * unit, thick * 0.7, aa * 0.85);
    }

    // Twin blazing solar-gold plasma orbs surging then slamming downward
    const orbStart = clamp01((p - 0.08) / 0.3);
    const orbDrop = easeIn(slam) * 44 * unit;
    const orbXOff = lerp(74 * unit, 92 * unit, ease(orbStart)) - easeIn(slam) * 24 * unit;
    const orbY = lerp(height * 0.58, height * 0.66, orbStart) + orbDrop;
    const orbR = lerp(8, 28, ease(orbStart)) * (1 + slam * 0.22) * unit;

    drawPlasmaOrb(ctx, cx - orbXOff, orbY, orbR, pulse);
    drawPlasmaOrb(ctx, cx + orbXOff, orbY + 8 * unit, orbR * 0.94, pulse);

    // Foreground basalt jaws rising sharply on slam
    if (slam > 0.04) {
      const jawLift = lerp(38 * unit, 0, ease(slam));
      ctx.fillStyle = "#160a0d";
      tracePoly(ctx, plates.frontLeft, 0, jawLift);
      ctx.fill();
      tracePoly(ctx, plates.frontRight, 0, jawLift);
      ctx.fill();

      h.flare(ctx, cx, height * 0.88, width * 0.55 * slam, 28 * unit * slam, 5 * unit, "#fefce8");
    }

    drawEmbers(ctx, time, 0.85, 1.35);

    if (p < 0.26) {
      h.drawSkillBanner(ctx, theme, 1 - ease(p / 0.26));
    }

    if (slam > 0.72) {
      h.fill(ctx, "#fef3c7", ((slam - 0.72) / 0.28) * 0.75);
    }
    ctx.restore();
  }

  function beat3DesertCrack(ctx, theme, time, bossVisual, rawP) {
    const p = clamp01(rawP);
    const hy = height * 0.64;
    const shake = (1 - ease(p) * 0.4) * 3.5 * unit;
    const sx = (rand(Math.floor(time * 40)) - 0.5) * shake;
    const sy = (rand(Math.floor(time * 40) + 5) - 0.5) * shake;

    ctx.save();
    ctx.translate(sx, sy);

    // Sudden high-contrast flip: cobalt twilight sky over dusty ochre desert
    const sky = ctx.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, "#0b1a5c");
    sky.addColorStop(0.65, "#1f429c");
    sky.addColorStop(1, "#4c6a9c");
    ctx.fillStyle = sky;
    ctx.fillRect(-24, -24, width + 48, hy + 28);

    // Dark billowing dust plume rising from crater mouth behind ground edge
    const plumeR = lerp(42, 68, ease(p)) * unit;
    ctx.fillStyle = "rgba(42, 34, 48, 0.62)";
    ctx.beginPath();
    ctx.arc(width * 0.26, hy - 8 * unit, plumeR, 0, Math.PI * 2);
    ctx.arc(width * 0.36, hy + 4 * unit, plumeR * 0.72, 0, Math.PI * 2);
    ctx.fill();

    // Dusty brown desert plain
    const gnd = ctx.createLinearGradient(0, hy, 0, height);
    gnd.addColorStop(0, "#7c563a");
    gnd.addColorStop(0.42, "#5c3f2a");
    gnd.addColorStop(1, "#352116");
    ctx.fillStyle = gnd;
    ctx.fillRect(-24, hy, width + 48, height - hy + 24);

    // Glowing magma fissure mouth bursting upward lower-left
    const mx = width * 0.3;
    const my = height * 0.82;
    const glow = ctx.createRadialGradient(mx, my, 4 * unit, mx, my, 66 * unit);
    glow.addColorStop(0, "#fef08a");
    glow.addColorStop(0.32, "#f97316");
    glow.addColorStop(0.68, "rgba(220, 38, 38, 0.48)");
    glow.addColorStop(1, "rgba(53, 33, 22, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(mx - 70 * unit, my - 70 * unit, 140 * unit, 140 * unit);

    // Sharp jagged cracks tearing right toward the stage Boss
    const ck = ease(clamp01(p * 1.35));
    ctx.lineCap = "round";
    for (let i = 0; i < desertCracks.length; i += 1) {
      ctx.strokeStyle = "#1a0f0a";
      ctx.lineWidth = (4.2 - i * 0.8) * unit;
      strokePolyline(ctx, desertCracks[i], ck);
      ctx.strokeStyle = hexToRgba("#fb923c", 0.72);
      ctx.lineWidth = (1.6 - i * 0.3) * unit;
      strokePolyline(ctx, desertCracks[i], ck);
    }

    // Cracked dark basalt rim lifting slightly at crater mouth
    ctx.fillStyle = "#2b1912";
    ctx.beginPath();
    ctx.moveTo(mx - 42 * unit, height + 20);
    ctx.lineTo(mx - 24 * unit, my - 8 * unit);
    ctx.lineTo(mx + 4 * unit, my + 2 * unit);
    ctx.lineTo(mx + 34 * unit, my - 10 * unit);
    ctx.lineTo(mx + 56 * unit, height + 20);
    ctx.closePath();
    ctx.fill();

    // Actual Boss standing cleanly on the desert ridge right in front of the crack
    h.drawUnit(ctx, theme, width * 0.68, hy + 14 * unit, 52 * unit, {
      spriteUrl: bossVisual.sprite,
      maxW: 62 * unit,
      anchor: "bottom",
      fallbackColor: bossVisual.color,
    });

    ctx.restore();
  }

  function beat4RockWave(ctx, theme, time, bossVisual, rawP) {
    const p = clamp01(rawP);
    const hy = height * 0.66;
    const waveX = lerp(width * 0.14, width * 0.68, ease(p));
    const sx = (rand(Math.floor(time * 48)) - 0.5) * 6.5 * unit;
    const sy = (rand(Math.floor(time * 48) + 3) - 0.5) * 5.0 * unit;

    ctx.save();
    ctx.translate(sx, sy);

    const sky = ctx.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, "#0a1752");
    sky.addColorStop(0.7, "#1e3a8a");
    sky.addColorStop(1, "#3b5998");
    ctx.fillStyle = sky;
    ctx.fillRect(-28, -28, width + 56, hy + 28);

    h.speedLines(ctx, -0.18, hexToRgba("#e2e8f0", 0.2), 26, 980, time);

    const gnd = ctx.createLinearGradient(0, hy, 0, height);
    gnd.addColorStop(0, "#755238");
    gnd.addColorStop(1, "#352116");
    ctx.fillStyle = gnd;
    ctx.fillRect(-28, hy, width + 56, height - hy + 28);

    // Distant brown cliff peaks right side
    ctx.fillStyle = "#3f2618";
    ctx.fillRect(width * 0.78, hy - 22 * unit, width * 0.28, 28 * unit);

    // Billowing sand/dust plume behind rock wave
    ctx.fillStyle = "rgba(180, 134, 96, 0.52)";
    ctx.beginPath();
    ctx.arc(waveX - 54 * unit, hy - 6 * unit, 48 * unit, 0, Math.PI * 2);
    ctx.arc(waveX - 18 * unit, hy + 4 * unit, 38 * unit, 0, Math.PI * 2);
    ctx.fill();

    // Giant jagged rock-wave crest tearing horizontally across the desert
    const wy = hy - 10 * unit;
    tracePoly(ctx, rockWave.main, waveX, wy);
    ctx.fillStyle = "#5b4130";
    ctx.fill();
    tracePoly(ctx, rockWave.shade, waveX, wy);
    ctx.fillStyle = "#22140e";
    ctx.fill();
    tracePoly(ctx, rockWave.rim, waveX, wy);
    ctx.fillStyle = "#a3836b";
    ctx.fill();

    // Glowing energy core rushing along the front of the surging rock wave
    const coreX = waveX + 54 * unit;
    const coreY = hy - 22 * unit;
    drawPlasmaOrb(ctx, coreX, coreY, 13 * unit, 1);

    // Boss launched skyward as the crest reaches it
    const launch = clamp01((p - 0.56) / 0.44);
    const bossX = width * 0.72 + launch * 18 * unit;
    const bossY = hy + 6 * unit - easeIn(launch) * 112 * unit;
    h.drawUnit(ctx, theme, bossX, bossY, 54 * unit, {
      spriteUrl: bossVisual.sprite,
      maxW: 64 * unit,
      anchor: "bottom",
      rot: launch * 0.42,
      mode: launch > 0.1 ? "flash" : "normal",
      fallbackColor: bossVisual.color,
    });

    ctx.restore();
  }

  function beat5BladeAscent(ctx, theme, time, bossVisual, rawP) {
    const p = clamp01(rawP);
    const t = h.getTarget();
    const blade = getBlade(t);
    const thrust = ease(clamp01(p / 0.46));
    const hold = clamp01((p - 0.58) / 0.42);

    // Deep starry indigo night sky darkening slightly during pre-impact hold
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, hold > 0 ? "#030511" : "#060b21");
    sky.addColorStop(0.6, "#0e1d52");
    sky.addColorStop(1, "#1e3a8a");
    ctx.fillStyle = sky;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    drawStars(ctx, time, 0.88);

    // Towering diagonal Precipice Blade rock pillar surging upward from bottom-left
    const bx = lerp(-86 * unit, 0, thrust);
    const by = lerp(112 * unit, 0, thrust);
    drawPrecipiceBlade(ctx, blade, bx, by, true);

    // Boss hanging near the soaring blade tip
    const bossX = blade.peakX - 18 * unit;
    const bossY = blade.peakY - 6 * unit - Math.sin(clamp01(p) * Math.PI) * 10 * unit;
    h.drawUnit(ctx, theme, bossX, bossY, 46 * unit, {
      spriteUrl: bossVisual.sprite,
      maxW: 54 * unit,
      rot: -0.14 + hold * 0.12,
      mode: hold > 0.72 ? "flash" : "normal",
      fallbackColor: bossVisual.color,
    });

    // Crisp white glint + orange targeting ring near blade summit (reference frame 8)
    if (p > 0.18 && p < 0.72) {
      const rp = clamp01((p - 0.18) / 0.48);
      const rx = blade.peakX + 26 * unit;
      const ry = blade.peakY + 14 * unit;
      const ringR = Math.max(2, lerp(28, 12, rp) * unit);
      h.circle(ctx, rx, ry, ringR, hexToRgba("#f97316", 0.9 * (1 - rp * 0.35)), true, 2.8 * unit);
      h.circle(ctx, rx, ry, ringR * 0.56, "#fde047");
      h.circle(ctx, blade.peakX + 4 * unit, blade.peakY - 22 * unit, 3.5 * unit, "#fefce8");
    }

    // Weighted Pre-Impact Hold: crimson tip spark pulsing intensely right before detonation
    if (hold > 0.02) {
      h.fill(ctx, "#040614", hold * 0.32);
      const r = lerp(4, 20, Math.sin(hold * Math.PI * 0.9)) * unit;
      h.circle(ctx, blade.peakX, blade.peakY, r * 2.1, hexToRgba("#ef4444", 0.48 * hold));
      h.circle(ctx, blade.peakX, blade.peakY, r, "#dc2626");
      h.circle(ctx, blade.peakX, blade.peakY, r * 0.48, "#fefce8");
      h.flare(ctx, blade.peakX, blade.peakY, (24 + hold * 68) * unit, (24 + hold * 68) * unit, 3.6 * unit, "#fde047");
    }
  }

  function beat6Explode(ctx, theme, time, damage, rawP) {
    const p = clamp01(rawP);
    const t = h.getTarget();
    const blade = getBlade(t);

    if (p < 0.055) {
      const warm = p < 0.028;
      h.fill(ctx, warm ? theme.flashHit : theme.flashMid, 0.95);
      h.flare(
        ctx,
        blade.peakX,
        blade.peakY,
        Math.max(width, height),
        Math.max(width, height) * 0.34,
        15 * unit,
        warm ? "#ffffff" : "#f97316"
      );
      return;
    }

    const fade = 1 - clamp01((p - 0.64) / 0.36);
    const out = ease(p);
    const shake = (1 - clamp01(p * 1.4)) * 15 * unit;
    const sx = (rand(Math.floor(time * 54)) - 0.5) * shake;
    const sy = (rand(Math.floor(time * 54) + 11) - 0.5) * shake;
    const dir = t.x >= width * 0.5 ? 1 : -1;

    ctx.save();
    ctx.translate(sx, sy);

    // Night sky with starry zenith & vivid rose-magenta / orange horizon aftermath
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, hexToRgba("#050819", 0.9 * fade));
    sky.addColorStop(0.45, hexToRgba("#172554", 0.86 * fade));
    sky.addColorStop(0.76, hexToRgba("#be185d", 0.55 * fade));
    sky.addColorStop(1, hexToRgba("#ea580c", 0.6 * fade));
    ctx.fillStyle = sky;
    ctx.fillRect(-28, -28, width + 56, height + 56);

    drawStars(ctx, time, 0.82 * fade);

    // Towering Groudon front silhouette standing triumphantly in the fiery dusk haze
    h.drawUnit(ctx, theme, width * 0.5 - dir * 24 * unit, height * 0.6, lerp(118, 146, ease(clamp01(p * 1.5))) * unit, {
      spriteUrl: theme.sprite,
      maxW: width * 0.56,
      flipX: h.shouldFlip(theme, dir),
      alpha: clamp01(p * 3.5) * 0.52 * fade,
      mode: p < 0.14 ? "flash" : "normal",
    });

    ctx.globalAlpha = fade;

    // Expanding volcanic blast glow around actual Boss coordinate (t.x, t.y)
    const ig = ctx.createRadialGradient(t.x, t.y, 6, t.x, t.y, 175 * unit * (0.45 + out * 0.6));
    ig.addColorStop(0, hexToRgba("#fef08a", 0.82));
    ig.addColorStop(0.36, hexToRgba("#f97316", 0.54));
    ig.addColorStop(0.72, hexToRgba("#be185d", 0.25));
    ig.addColorStop(1, "rgba(5, 8, 25, 0)");
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 180 * unit, 0, Math.PI * 2);
    ctx.fill();

    // Stark silhouetted diagonal Precipice Blade cutting across the night sky
    drawPrecipiceBlade(ctx, blade, 0, out * 10 * unit, true);

    // Drifting floating rock shards surrounding the blade summit (reference frame 9)
    ctx.fillStyle = "#2b1c17";
    for (let i = 0; i < blade.floating.length; i += 1) {
      const f = blade.floating[i];
      const fx = f.x + Math.sin(time * 1.6 + i) * 4 * unit;
      const fy = f.y - out * 14 * unit;
      ctx.fillRect(Math.round(fx), Math.round(fy), f.s, f.s * 0.72);
    }

    // Expanding shockwave rings from impact
    const ringColors = ["#fef08a", "#f97316", "#f43f5e"];
    ctx.lineWidth = 3 * unit;
    for (let i = 0; i < 3; i += 1) {
      const r = Math.max(0.5, (out - i * 0.14) * 200 * unit);
      ctx.strokeStyle = ringColors[i];
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 4 * unit, r, Math.max(0.5, r * 0.42), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Peak starburst flash dissipating smoothly
    if (p < 0.36) {
      const fl = 1 - p / 0.36;
      h.flare(ctx, blade.peakX, blade.peakY, (48 + out * 140) * unit, (42 + out * 115) * unit, 10 * fl * unit, "#f97316");
      h.flare(ctx, blade.peakX, blade.peakY, (28 + out * 92) * unit, (28 + out * 76) * unit, 4.5 * fl * unit, "#fefce8");
    }

    // Scattered rock & ember debris flying outward from Boss target
    const tNorm = clamp01((p - 0.04) / 0.96);
    for (let i = 0; i < explShards.length; i += 1) {
      const d = explShards[i];
      ctx.fillStyle = d.gold ? "#fde047" : d.rock ? "#291b14" : "#fb923c";
      ctx.fillRect(
        Math.round(t.x + d.vx * ease(tNorm) * unit),
        Math.round(t.y + d.vy * ease(tNorm) * unit + tNorm * tNorm * 58 * unit),
        d.sz * unit,
        d.sz * unit
      );
    }

    drawEmbers(ctx, time, 0.72 * fade, 0.6);
    h.drawDamageCounter(ctx, theme, damage, p);
    ctx.restore();
  }

  return Object.freeze({
    getActorMask(theme, time) {
      if (time < 0) return { hideMain: false, hideBoss: false };
      return {
        hideMain: true,
        hideBoss: time < theme.hitTime,
      };
    },
    getSkipTarget(theme, time) {
      const pt = theme.phaseTimes;
      if (time < pt.desertStart) return pt.desertStart;
      if (time < theme.hitTime) return theme.hitTime;
      if (time >= theme.hitTime + 0.45 && time < theme.duration) return theme.duration;
      return null;
    },
    render(ctx, theme, { time, damage, bossVisual }) {
      const pt = theme.phaseTimes;
      if (time < pt.orbsStart) {
        beat1MagmaAwakening(ctx, theme, time, time / pt.orbsStart);
      } else if (time < pt.desertStart) {
        beat2TwinOrbs(ctx, theme, time, (time - pt.orbsStart) / (pt.desertStart - pt.orbsStart));
      } else if (time < pt.waveStart) {
        beat3DesertCrack(ctx, theme, time, bossVisual, (time - pt.desertStart) / (pt.waveStart - pt.desertStart));
      } else if (time < pt.bladeStart) {
        beat4RockWave(ctx, theme, time, bossVisual, (time - pt.waveStart) / (pt.bladeStart - pt.waveStart));
      } else if (time < theme.hitTime) {
        beat5BladeAscent(ctx, theme, time, bossVisual, (time - pt.bladeStart) / (theme.hitTime - pt.bladeStart));
      } else {
        beat6Explode(ctx, theme, time, damage, (time - theme.hitTime) / (theme.duration - theme.hitTime));
      }
    },
  });
}
