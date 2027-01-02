import { clamp01, ease, easeIn, lerp, rand, hexToRgba } from "./helpers.js";

function buildMountains(width, height) {
  const makeRidge = (seed, baseY, amp, stepCount) => {
    const pts = [];
    for (let i = 0; i <= stepCount; i += 1) {
      const t = i / stepCount;
      const x = lerp(-24, width + 32, t);
      const peak =
        Math.sin(t * Math.PI * 3.1 + seed) * amp * 0.58 +
        Math.cos(t * Math.PI * 6.4 - seed * 1.4) * amp * 0.28 +
        (rand(i * 7 + seed * 13) - 0.5) * amp * 0.34;
      pts.push({ x, y: baseY - peak });
    }
    return pts;
  };
  return {
    back: makeRidge(1.2, height * 0.62, height * 0.16, 14),
    front: makeRidge(3.7, height * 0.74, height * 0.13, 12),
  };
}

function buildTreeBranches(seed, trunkH, unit) {
  const segs = [
    { x1: 0, y1: 0, x2: -2 * unit, y2: -trunkH * 0.58, lw: 1.8 * unit },
    { x1: -2 * unit, y1: -trunkH * 0.58, x2: -7 * unit, y2: -trunkH * 0.94, lw: 1.1 * unit },
    { x1: -2 * unit, y1: -trunkH * 0.58, x2: 5 * unit, y2: -trunkH * 0.98, lw: 1.1 * unit },
    { x1: -1 * unit, y1: -trunkH * 0.36, x2: -10 * unit, y2: -trunkH * 0.72, lw: 0.95 * unit },
    { x1: -1 * unit, y1: -trunkH * 0.42, x2: 9 * unit, y2: -trunkH * 0.78, lw: 0.95 * unit },
  ];
  const bend = (rand(seed + 19) - 0.5) * 4 * unit;
  return segs.map((s, idx) => ({
    x1: s.x1 + (idx > 0 ? bend * 0.3 : 0),
    y1: s.y1,
    x2: s.x2 + bend,
    y2: s.y2,
    lw: s.lw,
  }));
}

function buildFloatingIslands(width, height, unit) {
  const makeIsland = (cx, cy, rx, ry, seed, withTree, treeOffsetX = 0) => ({
    cx,
    cy,
    bobPhase: rand(seed + 3) * Math.PI * 2,
    bobAmp: (2.2 + rand(seed + 9) * 2.8) * unit,
    pts: [
      { x: -rx * 0.92, y: -ry * 0.42 },
      { x: -rx * 0.25, y: -ry * 0.62 },
      { x: rx * 0.72, y: -ry * 0.48 },
      { x: rx, y: -ry * 0.08 },
      { x: rx * 0.64, y: ry * 0.62 },
      { x: -rx * 0.06, y: ry },
      { x: -rx * 0.78, y: ry * 0.38 },
    ],
    shadePts: [
      { x: rx * 0.06, y: -ry * 0.52 },
      { x: rx * 0.72, y: -ry * 0.48 },
      { x: rx, y: -ry * 0.08 },
      { x: rx * 0.64, y: ry * 0.62 },
      { x: -rx * 0.06, y: ry },
    ],
    rimPts: [
      { x: -rx * 0.92, y: -ry * 0.42 },
      { x: -rx * 0.25, y: -ry * 0.62 },
      { x: rx * 0.72, y: -ry * 0.48 },
      { x: rx * 0.24, y: -ry * 0.16 },
      { x: -rx * 0.56, y: -ry * 0.12 },
    ],
    treeX: treeOffsetX * unit,
    treeY: -ry * 0.5,
    tree: withTree ? buildTreeBranches(seed, ry * 1.15, unit) : null,
  });

  return [
    makeIsland(width * 0.19, height * 0.64, 17 * unit, 21 * unit, 11, true, -2),
    makeIsland(width * 0.74, height * 0.54, 29 * unit, 36 * unit, 23, true, 6),
    makeIsland(width * 0.15, height * 0.14, 34 * unit, 20 * unit, 37, false),
    makeIsland(width * 0.85, height * 0.14, 18 * unit, 22 * unit, 53, false),
  ];
}

function buildTiltedSpire(width, height, unit) {
  return [
    { x: width + 24, y: height * 0.06 },
    { x: width - 16 * unit, y: height * 0.16 },
    { x: width - 22 * unit, y: height * 0.27 },
    { x: width - 48 * unit, y: height * 0.22 },
    { x: width - 58 * unit, y: height * 0.34 },
    { x: width - 38 * unit, y: height * 0.46 },
    { x: width - 92 * unit, y: height * 0.38 },
    { x: width - 82 * unit, y: height * 0.58 },
    { x: width - 26 * unit, y: height * 0.76 },
    { x: width + 24, y: height * 0.72 },
  ];
}

function buildRiftThreads(width, height, unit) {
  return [
    { x: width * 0.21, sway: 0.4, curve: 8 * unit, lw: 1.15 * unit, alpha: 0.7 },
    { x: width * 0.83, sway: 1.9, curve: -18 * unit, lw: 1.45 * unit, alpha: 0.78 },
    { x: width * 0.89, sway: 3.1, curve: -9 * unit, lw: 1.0 * unit, alpha: 0.62 },
    { x: width * 0.94, sway: 4.5, curve: -22 * unit, lw: 1.2 * unit, alpha: 0.55 },
  ];
}

function buildCloudWalls(height, unit) {
  const puffs = [];
  for (let i = 0; i < 11; i += 1) {
    puffs.push({
      y: (i / 10) * (height + 36 * unit) - 18 * unit,
      rx: (38 + rand(i + 15) * 34) * unit,
      ry: (24 + rand(i + 31) * 18) * unit,
      phase: rand(i + 47) * Math.PI * 2,
      dark: i % 2 === 0,
    });
  }
  return puffs;
}

function buildMistRibbons(width, height, unit) {
  return [
    { yFrac: 0.2, amp: 24 * unit, lw: 10 * unit, speed: 0.85, alpha: 0.44, bright: true },
    { yFrac: 0.34, amp: -16 * unit, lw: 6 * unit, speed: 1.15, alpha: 0.32, bright: true },
    { yFrac: 0.77, amp: 14 * unit, lw: 18 * unit, speed: 0.9, alpha: 0.55, bright: false },
    { yFrac: 0.85, amp: -10 * unit, lw: 22 * unit, speed: -1.1, alpha: 0.72, bright: false },
    { yFrac: 0.92, amp: 8 * unit, lw: 28 * unit, speed: 0.65, alpha: 0.9, bright: false },
    { yFrac: 0.82, amp: 12 * unit, lw: 8 * unit, speed: 1.45, alpha: 0.42, bright: true },
  ];
}

function buildOrbitShards(count = 28) {
  const shards = [];
  for (let i = 0; i < count; i += 1) {
    shards.push({
      angle: rand(i + 7) * Math.PI * 2,
      dist: 0.28 + rand(i + 19) * 0.72,
      speed: (i % 2 === 0 ? 1 : -1) * (0.65 + rand(i + 29) * 1.1),
      w: 2.5 + rand(i + 43) * 4.5,
      h: 2 + rand(i + 59) * 3.5,
    });
  }
  return shards;
}

function buildExplShards(count = 34) {
  const shards = [];
  for (let i = 0; i < count; i += 1) {
    const a = rand(i + 13) * Math.PI * 2;
    const spd = 48 + rand(i + 37) * 155;
    shards.push({
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: i % 3 === 0 ? 4.5 : i % 2 === 0 ? 3 : 2.2,
      tint: i % 4 === 0 ? "accent" : i % 3 === 0 ? "crimson" : i % 2 === 0 ? "glow" : "dark",
    });
  }
  return shards;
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

export function createGiratinaUlt(h) {
  const { width, height, unit } = h;
  const mountains = buildMountains(width, height);
  const islands = buildFloatingIslands(width, height, unit);
  const spire = buildTiltedSpire(width, height, unit);
  const threads = buildRiftThreads(width, height, unit);
  const cloudWalls = buildCloudWalls(height, unit);
  const mistRibbons = buildMistRibbons(width, height, unit);
  const orbitShards = buildOrbitShards(28);
  const explShards = buildExplShards(34);

  function drawRidge(ctx, pts, yOffset, color, alpha = 1) {
    if (alpha <= 0.01 || pts.length < 2) return;
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-24, height + 36);
    for (let i = 0; i < pts.length; i += 1) {
      ctx.lineTo(pts[i].x, pts[i].y + yOffset);
    }
    ctx.lineTo(width + 32, height + 36);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMistRibbon(ctx, r, time, alphaScale, yShift = 0) {
    const a = r.alpha * alphaScale;
    if (a <= 0.01) return;
    const baseY = height * r.yFrac + yShift;
    const wave = Math.sin(time * r.speed + r.yFrac * 10) * 6 * unit;
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = r.bright
      ? hexToRgba("#e2e8f0", a)
      : hexToRgba("#1e2430", a);
    ctx.lineWidth = r.lw;
    ctx.beginPath();
    ctx.moveTo(-36, baseY + r.amp * 0.6 + wave);
    ctx.bezierCurveTo(
      width * 0.32,
      baseY - r.amp + wave * 0.5,
      width * 0.68,
      baseY + r.amp * 0.9 - wave * 0.6,
      width + 36,
      baseY - r.amp * 0.5 + wave
    );
    ctx.stroke();
    ctx.restore();
  }

  function drawCloudWallBanks(ctx, theme, time, pushRatio, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    const edgeSpan = lerp(width * 0.28, width * 0.09, clamp01(pushRatio));
    for (let i = 0; i < cloudWalls.length; i += 1) {
      const p = cloudWalls[i];
      const sway = Math.sin(time * 1.9 + p.phase) * 9 * unit;
      const col = p.dark ? hexToRgba("#0f172a", alpha * 0.88) : hexToRgba("#334155", alpha * 0.68);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.ellipse(-10 * unit + edgeSpan * 0.55 + sway, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(width + 10 * unit - edgeSpan * 0.55 - sway, p.y, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawCrimsonBlade(ctx, theme, x1, y1, x2, y2, widthPeak, alpha) {
    if (alpha <= 0.01) return;
    const dx = x2 - x1;
    const dy = y2 - y1;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    const mx = (x1 + x2) * 0.5 + nx * widthPeak * 0.14;
    const my = (y1 + y2) * 0.5 + ny * widthPeak * 0.14;

    const layers = [
      { w: widthPeak * 1.55, col: theme.crimsonDark || "#9f1239", a: alpha * 0.45 },
      { w: widthPeak * 0.9, col: theme.crimson || "#f43f5e", a: alpha * 0.9 },
      { w: widthPeak * 0.36, col: "#ffe4e6", a: alpha * 0.95 },
    ];
    ctx.save();
    for (let i = 0; i < layers.length; i += 1) {
      const l = layers[i];
      ctx.fillStyle = hexToRgba(l.col, l.a);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(mx + nx * l.w, my + ny * l.w);
      ctx.lineTo(x2, y2);
      ctx.lineTo(mx - nx * l.w * 0.6, my - ny * l.w * 0.6);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawTwinEyeSlashes(ctx, theme, p, fade) {
    if (p < 0.44 || p > 0.96 || fade <= 0.02) return;
    const sp = (p - 0.44) / 0.52;
    const vis = Math.sin(clamp01(sp) * Math.PI);
    const sweep = ease(clamp01(sp * 1.55));
    const xEnd = lerp(-20, width + 36, sweep);
    const xStart = Math.max(-28, xEnd - width * 0.72);
    const crimson = theme.crimson || "#f43f5e";

    ctx.save();
    drawCrimsonBlade(ctx, theme, xStart, height * 0.34, xEnd, height * 0.28, 7 * unit * vis, 0.85 * vis);
    drawCrimsonBlade(ctx, theme, width - xStart, height * 0.68, width - xEnd, height * 0.74, 6 * unit * vis, 0.78 * vis);
    ctx.strokeStyle = hexToRgba(crimson, 0.45 * vis);
    ctx.lineWidth = 1.6 * unit;
    ctx.beginPath();
    ctx.moveTo(xStart, height * 0.34);
    ctx.lineTo(xEnd, height * 0.28);
    ctx.stroke();
    ctx.restore();
  }

  function beat1MistSummon(ctx, theme, time, rawP) {
    const p = clamp01(rawP);
    const rise = ease(clamp01(p * 1.4));
    const charge = clamp01((p - 0.34) / 0.66);

    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, "#0b101b");
    skyGrad.addColorStop(0.55, "#1b2434");
    skyGrad.addColorStop(1, "#0f141e");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    // Subtle dark slate-blue mountain ridges shrouded behind fog
    const mShift = lerp(18 * unit, 0, rise);
    drawRidge(ctx, mountains.back, mShift, "#1a2b3c", 0.58 * rise);
    h.fill(ctx, "#334155", 0.16 * rise);
    drawRidge(ctx, mountains.front, mShift * 0.6, "#101b29", 0.78 * rise);

    // Mist wind arcs curling behind Giratina
    drawMistRibbon(ctx, mistRibbons[0], time, rise * 0.9);
    drawMistRibbon(ctx, mistRibbons[1], time, rise * 0.85);

    const gx = lerp(width * 0.35, width * 0.44, rise);
    const gBottom = lerp(202 * unit, height + 6 * unit, rise);
    const gH = lerp(74 * unit, 170 * unit, rise) + charge * 10 * unit;
    const gMaxW = lerp(108 * unit, width * 0.66, rise);
    const shake = charge > 0.22 ? (rand(Math.floor(time * 48)) - 0.5) * 4 * charge * unit : 0;

    if (charge > 0.04) {
      const auraY = gBottom - 78 * unit;
      const glow = ctx.createRadialGradient(gx, auraY, 8, gx, auraY, 152 * unit);
      glow.addColorStop(0, hexToRgba(theme.primary, 0.32 * charge));
      glow.addColorStop(0.45, hexToRgba(theme.crimson || "#f43f5e", 0.16 * charge));
      glow.addColorStop(1, hexToRgba(theme.bgIntro, 0));
      ctx.fillStyle = glow;
      ctx.fillRect(-24, -24, width + 48, height + 48);
    }

    h.drawMotif(ctx, theme, gx, gBottom - 84 * unit, lerp(28, 72, rise) * unit, time * 0.55, 0.22 + charge * 0.28);
  
    h.drawUnit(ctx, theme, gx + shake, gBottom + shake * 0.35, gH, {
      spriteUrl: theme.spriteBack || theme.sprite,
      maxW: gMaxW,
      anchor: "bottom",
      flipX: false,
      mode: charge > 0.88 ? "flash" : "normal",
    });

    // Foreground mist bands sealing the cropped bottom edge of giratina_back.webp
    const fogGrad = ctx.createLinearGradient(0, height * 0.66, 0, height + 10);
    fogGrad.addColorStop(0, "rgba(15, 20, 30, 0)");
    fogGrad.addColorStop(0.58, "rgba(30, 36, 48, 0.72)");
    fogGrad.addColorStop(1, "rgba(13, 17, 26, 0.98)");
    ctx.fillStyle = fogGrad;
    ctx.fillRect(-24, height * 0.64, width + 48, height * 0.42);

    for (let i = 2; i < mistRibbons.length; i += 1) {
      drawMistRibbon(ctx, mistRibbons[i], time, 0.35 + rise * 0.65);
    }

    if (charge > 0.08) {
      ctx.save();
      for (let i = 0; i < 16; i += 1) {
        const q = (charge * 1.4 + rand(i + 71)) % 1;
        const px = gx + (rand(i + 17) - 0.5) * 170 * unit;
        const py = height - q * 155 * unit;
        ctx.fillStyle = i % 3 === 0 ? hexToRgba(theme.crimson || "#f43f5e", 0.75 * (1 - q)) : hexToRgba(theme.glow, 0.55 * (1 - q));
        ctx.fillRect(Math.round(px), Math.round(py), 3 * unit, 3 * unit);
      }
      ctx.restore();
    }

    if (charge > 0.05) h.drawSkillBanner(ctx, theme, ease(clamp01(charge * 3.0)));
  }

  function beat2RiftFlash(ctx, theme, rawP) {
    const p = clamp01(rawP);
    const cx = width * 0.5;
    h.fill(ctx, "#0b0414", 0.96);

    if (p < 0.46) {
      const k = ease(p / 0.46);
      const halfW = lerp(3, width * 0.14, k) * unit;
      const g = ctx.createLinearGradient(cx - halfW * 2, 0, cx + halfW * 2, 0);
      g.addColorStop(0, "rgba(168, 85, 247, 0)");
      g.addColorStop(0.35, hexToRgba(theme.primary, 0.85));
      g.addColorStop(0.5, "#faf5ff");
      g.addColorStop(0.65, hexToRgba(theme.accent, 0.85));
      g.addColorStop(1, "rgba(168, 85, 247, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - halfW * 2, -24, halfW * 4, height + 48);

      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = lerp(2, 5, k) * unit;
      ctx.beginPath();
      ctx.moveTo(cx - 8 * unit, -12);
      ctx.lineTo(cx + 10 * unit, height * 0.28);
      ctx.lineTo(cx - 12 * unit, height * 0.54);
      ctx.lineTo(cx + 8 * unit, height * 0.78);
      ctx.lineTo(cx - 4 * unit, height + 16);
      ctx.stroke();
    } else {
      const k = ease((p - 0.46) / 0.54);
      const halfW = lerp(width * 0.14, width * 0.65, k);
      h.fill(ctx, theme.accent, 0.55 * (1 - k * 0.4));
      const g = ctx.createLinearGradient(cx - halfW, 0, cx + halfW, 0);
      g.addColorStop(0, "rgba(226, 232, 240, 0)");
      g.addColorStop(0.28, "rgba(241, 245, 249, 0.92)");
      g.addColorStop(0.5, "#ffffff");
      g.addColorStop(0.72, "rgba(241, 245, 249, 0.92)");
      g.addColorStop(1, "rgba(226, 232, 240, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(cx - halfW, -24, halfW * 2, height + 48);
    }
  }

  function beat3DistortionWorld(ctx, theme, time, bossVisual, rawP) {
    const p = clamp01(rawP);
    const cx = width * 0.5;
    const cy = height * 0.47;

    // Inverted pale blue-white void
    const bgGrad = ctx.createRadialGradient(cx, cy - 16 * unit, 18 * unit, cx, cy, width * 0.68);
    bgGrad.addColorStop(0, "#ffffff");
    bgGrad.addColorStop(0.36, "#e2e8f0");
    bgGrad.addColorStop(0.7, "#64748b");
    bgGrad.addColorStop(1, "#1e293b");
    ctx.fillStyle = bgGrad;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    // Bright vertical beam fading after the initial rift tear
    if (p < 0.36) {
      const beamAlpha = 1 - p / 0.36;
      const bw = lerp(width * 0.24, width * 0.44, p / 0.36);
      const bGrad = ctx.createLinearGradient(cx - bw, 0, cx + bw, 0);
      bGrad.addColorStop(0, "rgba(255,255,255,0)");
      bGrad.addColorStop(0.5, hexToRgba("#ffffff", 0.72 * beamAlpha));
      bGrad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = bGrad;
      ctx.fillRect(cx - bw, -24, bw * 2, height + 48);
    }

    // Tilted ruined spire silhouette on far right edge
    ctx.save();
    ctx.fillStyle = "rgba(30, 41, 59, 0.78)";
    tracePoly(ctx, spire, lerp(16 * unit, 0, ease(p * 1.4)), Math.sin(time * 1.1) * 2 * unit);
    ctx.fill();
    ctx.restore();

    // Floating angular islands & dead branching trees
    ctx.save();
    for (let i = 0; i < islands.length; i += 1) {
      const isl = islands[i];
      const bob = Math.sin(time * 1.45 + isl.bobPhase) * isl.bobAmp;
      const driftX = (i % 2 === 0 ? -1 : 1) * p * 10 * unit;
      const ox = isl.cx + driftX;
      const oy = isl.cy + bob;

      tracePoly(ctx, isl.pts, ox, oy);
      ctx.fillStyle = "#475569";
      ctx.fill();

      tracePoly(ctx, isl.shadePts, ox, oy);
      ctx.fillStyle = "#1e293b";
      ctx.fill();

      tracePoly(ctx, isl.rimPts, ox, oy);
      ctx.fillStyle = "#cbd5e1";
      ctx.fill();

      if (isl.tree) {
        ctx.strokeStyle = "#0f172a";
        ctx.lineCap = "round";
        for (let b = 0; b < isl.tree.length; b += 1) {
          const seg = isl.tree[b];
          ctx.lineWidth = seg.lw;
          ctx.beginPath();
          ctx.moveTo(ox + isl.treeX + seg.x1, oy + isl.treeY + seg.y1);
          ctx.lineTo(ox + isl.treeX + seg.x2, oy + isl.treeY + seg.y2);
          ctx.stroke();
        }
      }
    }
    ctx.restore();

    // Dark ink fragments orbiting around suspended Boss
    ctx.save();
    ctx.fillStyle = "#0f172a";
    for (let i = 0; i < orbitShards.length; i += 1) {
      const s = orbitShards[i];
      const a = s.angle + time * s.speed;
      const pull = lerp(1.0, 0.72, ease(p));
      const rx = s.dist * width * 0.25 * pull;
      const ry = s.dist * height * 0.26 * pull;
      const sx = cx + Math.cos(a) * rx;
      const sy = cy + Math.sin(a) * ry;
      ctx.fillRect(Math.round(sx), Math.round(sy), s.w * unit, s.h * unit);
    }
    ctx.restore();

    // Suspended Boss pulled dynamically from current stage
    const bossBob = Math.sin(time * 2.4) * 5 * unit;
    h.drawUnit(ctx, theme, cx, cy + bossBob, 86 * unit, {
      spriteUrl: bossVisual.sprite,
      maxW: 96 * unit,
      flipX: false,
      rot: Math.sin(time * 1.9) * 0.08,
      mode: p > 0.86 ? "dark" : "normal",
      fallbackColor: bossVisual.color,
    });

    // Subtle spatial fracture rays closing in near the end of Beat 3
    if (p > 0.56) {
      const fp = (p - 0.56) / 0.44;
      ctx.save();
      ctx.strokeStyle = hexToRgba("#0f172a", 0.5 * fp);
      ctx.lineWidth = 1.6 * unit;
      for (let i = 0; i < 6; i += 1) {
        const a = (i / 6) * Math.PI * 2 + 0.35;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 18 * unit, cy + Math.sin(a) * 18 * unit);
        ctx.lineTo(cx + Math.cos(a) * lerp(36, 195, ease(fp)) * unit, cy + Math.sin(a) * lerp(36, 195, ease(fp)) * unit);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Thick smoky cloud banks framing left & right tunnel walls
    const wallPush = p < 0.78 ? ease(p / 0.78) * 0.9 : lerp(0.9, 0.25, (p - 0.78) / 0.22);
    drawCloudWallBanks(ctx, theme, time, wallPush, 0.82);

    // Thin black spatial threads swaying vertically
    ctx.save();
    for (let i = 0; i < threads.length; i += 1) {
      const th = threads[i];
      const sway = Math.sin(time * 2.2 + th.sway) * 4 * unit;
      ctx.strokeStyle = hexToRgba("#020617", th.alpha);
      ctx.lineWidth = th.lw;
      ctx.beginPath();
      ctx.moveTo(th.x + sway * 0.5, -18);
      ctx.quadraticCurveTo(th.x + th.curve + sway, height * 0.5, th.x - sway * 0.3, height + 20);
      ctx.stroke();
    }
    ctx.restore();

    if (p < 0.28) h.drawSkillBanner(ctx, theme, 1 - ease(p / 0.28));
  }

  function beat4CrimsonStrike(ctx, theme, time, bossVisual, rawP) {
    const p = clamp01(rawP);
    const t = h.getTarget();
    const slashEnd = 0.58;
    const cx = width * 0.5;
    const midY = height * 0.58;

    if (p < slashEnd) {
      const sp = p / slashEnd;
      // Rushing dark ash-grey smoke backdrop
      const bg = ctx.createLinearGradient(0, 0, 0, height);
      bg.addColorStop(0, "#1c1518");
      bg.addColorStop(0.5, "#3a3236");
      bg.addColorStop(1, "#171316");
      ctx.fillStyle = bg;
      ctx.fillRect(-24, -24, width + 48, height + 48);

      h.speedLines(ctx, 0, hexToRgba("#e2e8f0", 0.22), 42, 1280, time);

      // Looming shadowy silhouette of Giratina behind rushing fog
      h.drawUnit(ctx, theme, cx, height * 0.34, 182 * unit, {
        spriteUrl: theme.sprite,
        maxW: width * 0.65,
        mode: "dark",
        alpha: lerp(0.18, 0.38, sp),
      });

      const shake = sp > 0.55 ? (rand(Math.floor(time * 55)) - 0.5) * 6 * sp * unit : 0;
      h.drawUnit(ctx, theme, cx + shake, midY + shake * 0.5, 82 * unit, {
        spriteUrl: bossVisual.sprite,
        maxW: 92 * unit,
        mode: sp > 0.78 ? "flash" : "normal",
        fallbackColor: bossVisual.color,
      });

      // Twin crimson V-shaped wing/claw energy slashes converging onto target
      const go = easeIn(clamp01(sp * 1.18));
      const lx1 = lerp(-24, cx - 86 * unit, go * 0.48);
      const ly1 = lerp(height * 0.14, midY - 62 * unit, go * 0.48);
      const lx2 = lerp(width * 0.14, cx - 4 * unit, go);
      const ly2 = lerp(height * 0.24, midY, go);

      const rx1 = lerp(width + 24, cx + 86 * unit, go * 0.48);
      const ry1 = ly1;
      const rx2 = lerp(width * 0.86, cx + 4 * unit, go);
      const ry2 = ly2;

      const bladeW = lerp(9, 17, Math.sin(clamp01(sp) * Math.PI)) * unit;
      drawCrimsonBlade(ctx, theme, lx1, ly1, lx2, ly2, bladeW, 0.96);
      drawCrimsonBlade(ctx, theme, rx1, ry1, rx2, ry2, bladeW, 0.96);

      if (sp > 0.7) {
        const pop = (sp - 0.7) / 0.3;
        h.circle(ctx, cx, midY, (16 + pop * 34) * unit, hexToRgba(theme.crimson || "#f43f5e", 0.48 * pop));
        h.flare(ctx, cx, midY, (42 + pop * 88) * unit, (14 + pop * 34) * unit, 6 * unit, "#ffe4e6");
      }
      return;
    }

    // Sub-phase 4b: Blackout inhale pulling directly onto (t.x, t.y)
    const ip = (p - slashEnd) / (1 - slashEnd);
    const lock = ease(ip);
    const orbX = lerp(cx, t.x, lock);
    const orbY = lerp(midY, t.y, lock);

    h.fill(ctx, "#07020d", lerp(0.76, 0.96, lock));

    // Contracting shockwave rings
    for (let i = 0; i < 3; i += 1) {
      const q = clamp01(ip * 1.15 - i * 0.18);
      const r = Math.max(0.1, lerp(168, 12, ease(q)) * unit);
      ctx.strokeStyle = hexToRgba(i === 1 ? theme.crimson || "#f43f5e" : theme.primary, 0.75 * q);
      ctx.lineWidth = (2.5 - i * 0.4) * unit;
      ctx.beginPath();
      ctx.arc(orbX, orbY, r, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Inrushing dark shards
    ctx.save();
    for (let i = 0; i < orbitShards.length; i += 1) {
      const s = orbitShards[i];
      const a = s.angle + time * s.speed * 2.2;
      const dist = lerp(135, 6, easeIn(ip)) * s.dist * unit;
      ctx.fillStyle = i % 3 === 0 ? theme.crimson || "#f43f5e" : theme.glow;
      ctx.fillRect(
        Math.round(orbX + Math.cos(a) * dist),
        Math.round(orbY + Math.sin(a) * dist),
        s.w * 0.85 * unit,
        s.h * 0.85 * unit
      );
    }
    ctx.restore();

    h.drawUnit(ctx, theme, orbX, orbY, lerp(80, 48, lock) * unit, {
      spriteUrl: bossVisual.sprite,
      maxW: 90 * unit,
      alpha: 1 - lock * 0.65,
      mode: "dark",
      fallbackColor: bossVisual.color,
    });

    // Compressing singularity core quivering before detonation
    const jx = (rand(Math.floor(time * 60)) - 0.5) * 4 * ip * unit;
    const jy = (rand(Math.floor(time * 60) + 5) - 0.5) * 4 * ip * unit;
    const coreR = Math.max(2, lerp(30, 8, ease(ip)) * unit);
    h.circle(ctx, orbX + jx, orbY + jy, coreR * 1.9, hexToRgba(theme.crimson || "#f43f5e", 0.42));
    h.circle(ctx, orbX + jx, orbY + jy, coreR * 1.25, theme.primary);
    h.circle(ctx, orbX + jx, orbY + jy, coreR * 0.85, "#05010a");
    h.circle(ctx, orbX + jx, orbY + jy, coreR * 0.9, theme.accent, true, 1.8 * unit);
  }

  function beat5Singularity(ctx, theme, time, damage, rawP) {
    const p = clamp01(rawP);
    const t = h.getTarget();
    const crimson = theme.crimson || "#f43f5e";

    if (p < 0.04) {
      h.fill(ctx, p < 0.02 ? theme.flashHit : theme.flashMid, 0.95);
      h.flare(
        ctx,
        t.x,
        t.y,
        Math.max(width, height),
        Math.max(width, height) * 0.28,
        15 * unit,
        p < 0.02 ? theme.stroke : crimson
      );
      return;
    }

    const fade = 1 - clamp01((p - 0.58) / 0.42);
    const out = ease(p);
    const shake = (1 - out) * 14 * unit;
    const sx = (rand(Math.floor(time * 52)) - 0.5) * shake;
    const sy = (rand(Math.floor(time * 52) + 9) - 0.5) * shake;
    const dir = t.x >= width * 0.5 ? 1 : -1;

    ctx.save();
    ctx.translate(sx, sy);

    // Dark void backdrop fading back to battlefield
    h.fill(ctx, theme.bgImpact, 0.72 * fade);

    // Looming Giratina front sprite rising out of the distortion shadow
    const gScale = lerp(124, 156, ease(clamp01(p * 1.4))) * unit;
    const gAlpha = clamp01(p * 3.8) * 0.64 * fade;
    h.drawUnit(ctx, theme, width * 0.5 - dir * 24 * unit, height * 0.52, gScale, {
      spriteUrl: theme.sprite,
      maxW: width * 0.62,
      flipX: h.shouldFlip(theme, dir),
      alpha: gAlpha,
      mode: p < 0.16 ? "dark" : "normal",
    });

    ctx.globalAlpha = fade;

    // Singularity crimson-violet bloom
    const glow = ctx.createRadialGradient(t.x, t.y, 4, t.x, t.y, 160 * unit * (0.45 + out * 0.68));
    glow.addColorStop(0, hexToRgba(crimson, 0.85));
    glow.addColorStop(0.42, hexToRgba(theme.primary, 0.52));
    glow.addColorStop(1, hexToRgba(theme.bgImpact, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(t.x, t.y + 4 * unit, 170 * unit, 76 * unit, 0, 0, Math.PI * 2);
    ctx.fill();

    // Expanding distortion rings
    ctx.lineWidth = 3 * unit;
    const ringColors = [theme.accent, crimson, theme.primary];
    for (let i = 0; i < 3; i += 1) {
      const r = Math.max(0.1, (out - i * 0.13) * 204 * unit);
      ctx.strokeStyle = ringColors[i];
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 6 * unit, r, Math.max(0.1, r * 0.42), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Black-hole sphere surging then releasing right over target
    const sphereLife = 1 - clamp01((p - 0.14) / 0.46);
    if (sphereLife > 0.02) {
      const sr = lerp(18, 66, ease(clamp01(p * 3.0))) * sphereLife * unit;
      h.circle(ctx, t.x, t.y, sr * 1.18, hexToRgba(crimson, 0.78 * sphereLife));
      h.circle(ctx, t.x, t.y, sr, "#05010a");
      h.circle(ctx, t.x, t.y, sr, theme.accent, true, 2.2 * unit);
    }

    if (p < 0.44) {
      const fLife = 1 - p / 0.44;
      h.flare(ctx, t.x, t.y, (46 + out * 150) * unit, (42 + out * 120) * unit, 11 * fLife * unit, crimson);
      h.flare(ctx, t.x, t.y, (28 + out * 96) * unit, (28 + out * 82) * unit, 5 * fLife * unit, "#ffffff");
    }

    // Explosive dark/crimson/violet pixel debris
    const tNorm = clamp01((p - 0.05) / 0.95);
    for (let i = 0; i < explShards.length; i += 1) {
      const d = explShards[i];
      ctx.fillStyle =
        d.tint === "accent"
          ? theme.accent
          : d.tint === "crimson"
          ? crimson
          : d.tint === "glow"
          ? theme.glow
          : "#0f071a";
      ctx.fillRect(
        Math.round(t.x + d.vx * ease(tNorm) * unit),
        Math.round(t.y + d.vy * ease(tNorm) * unit + tNorm * tNorm * 58 * unit),
        d.size * unit,
        d.size * unit
      );
    }

    // Twin red slash lines tearing across dispersing dark fog
    drawTwinEyeSlashes(ctx, theme, p, fade);

    h.drawDamageCounter(ctx, theme, damage, p);
    ctx.restore();
  }

  return Object.freeze({
    getActorMask(theme, time) {
      if (time < 0) return { hideMain: false, hideBoss: false };
      const pt = theme.phaseTimes;
      const flashMid = lerp(pt.flashStart, pt.riftStart, 0.45);
      return {
        hideMain: true,
        hideBoss: time >= flashMid && time < theme.hitTime,
      };
    },
    getSkipTarget(theme, time) {
      const pt = theme.phaseTimes;
      if (time < pt.riftStart) return pt.riftStart;
      if (time < theme.hitTime) return theme.hitTime;
      if (time >= theme.hitTime + 0.35 && time < theme.duration) return theme.duration;
      return null;
    },
    render(ctx, theme, { time, damage, bossVisual }) {
      const pt = theme.phaseTimes;
      if (time < pt.flashStart) {
        beat1MistSummon(ctx, theme, time, time / pt.flashStart);
      } else if (time < pt.riftStart) {
        beat2RiftFlash(ctx, theme, (time - pt.flashStart) / (pt.riftStart - pt.flashStart));
      } else if (time < pt.strikeStart) {
        beat3DistortionWorld(ctx, theme, time, bossVisual, (time - pt.riftStart) / (pt.strikeStart - pt.riftStart));
      } else if (time < theme.hitTime) {
        beat4CrimsonStrike(ctx, theme, time, bossVisual, (time - pt.strikeStart) / (theme.hitTime - pt.strikeStart));
      } else {
        beat5Singularity(ctx, theme, time, damage, (time - theme.hitTime) / (theme.duration - theme.hitTime));
      }
    },
  });
}
