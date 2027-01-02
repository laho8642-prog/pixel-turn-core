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

function buildCavernArena(width, height) {
  const fy = height * 0.65;
  const cx = width * 0.48;
  return {
    floorY: fy,
    wallCracks: [
      [
        { x: width * 0.08, y: height * 0.14 },
        { x: width * 0.19, y: height * 0.21 },
        { x: width * 0.24, y: height * 0.34 },
        { x: width * 0.32, y: height * 0.4 },
      ],
      [
        { x: width * 0.68, y: height * 0.08 },
        { x: width * 0.74, y: height * 0.22 },
        { x: width * 0.65, y: height * 0.31 },
        { x: width * 0.71, y: height * 0.44 },
      ],
      [
        { x: width * 0.82, y: height * 0.16 },
        { x: width * 0.91, y: height * 0.28 },
        { x: width * 0.87, y: height * 0.42 },
      ],
      [
        { x: width * 0.32, y: height * 0.06 },
        { x: width * 0.37, y: height * 0.16 },
        { x: width * 0.44, y: height * 0.22 },
      ],
      [
        { x: width * 0.55, y: height * 0.11 },
        { x: width * 0.51, y: height * 0.23 },
        { x: width * 0.59, y: height * 0.32 },
      ],
    ],
    bgRidge: [
      { x: -30, y: fy + 24 },
      { x: -20, y: height * 0.44 },
      { x: width * 0.12, y: height * 0.36 },
      { x: width * 0.24, y: height * 0.51 },
      { x: width * 0.34, y: height * 0.56 },
      { x: width * 0.43, y: height * 0.61 },
      { x: width * 0.56, y: height * 0.59 },
      { x: width * 0.66, y: height * 0.48 },
      { x: width * 0.76, y: height * 0.42 },
      { x: width * 0.88, y: height * 0.34 },
      { x: width + 30, y: height * 0.46 },
      { x: width + 30, y: fy + 24 },
    ],
    midLeft: [
      { x: -36, y: -32 },
      { x: width * 0.22, y: -32 },
      { x: width * 0.14, y: height * 0.21 },
      { x: width * 0.21, y: height * 0.45 },
      { x: width * 0.14, y: height * 0.69 },
      { x: -36, y: height * 0.76 },
    ],
    midLeftRim: [
      { x: width * 0.22, y: -10 },
      { x: width * 0.14, y: height * 0.21 },
      { x: width * 0.21, y: height * 0.45 },
      { x: width * 0.14, y: height * 0.69 },
    ],
    midRight: [
      { x: width + 36, y: -32 },
      { x: width * 0.79, y: -32 },
      { x: width * 0.85, y: height * 0.19 },
      { x: width * 0.78, y: height * 0.41 },
      { x: width * 0.84, y: height * 0.67 },
      { x: width + 36, y: height * 0.76 },
    ],
    midRightRim: [
      { x: width * 0.79, y: -10 },
      { x: width * 0.85, y: height * 0.19 },
      { x: width * 0.78, y: height * 0.41 },
      { x: width * 0.84, y: height * 0.67 },
    ],
    floorCracks: [
      [
        { x: cx - width * 0.03, y: height * 0.78 },
        { x: width * 0.34, y: height * 0.82 },
        { x: width * 0.21, y: height * 0.9 },
        { x: width * 0.08, y: height * 0.98 },
      ],
      [
        { x: cx - width * 0.06, y: height * 0.73 },
        { x: width * 0.28, y: height * 0.74 },
        { x: width * 0.11, y: height * 0.71 },
      ],
      [
        { x: cx - width * 0.01, y: height * 0.82 },
        { x: width * 0.41, y: height * 0.9 },
        { x: width * 0.35, y: height + 16 },
      ],
      [
        { x: cx + width * 0.04, y: height * 0.82 },
        { x: width * 0.56, y: height * 0.89 },
        { x: width * 0.64, y: height + 16 },
      ],
      [
        { x: cx + width * 0.07, y: height * 0.76 },
        { x: width * 0.63, y: height * 0.79 },
        { x: width * 0.78, y: height * 0.87 },
        { x: width * 0.93, y: height * 0.96 },
      ],
      [
        { x: cx + width * 0.08, y: height * 0.71 },
        { x: width * 0.69, y: height * 0.7 },
        { x: width * 0.87, y: height * 0.68 },
      ],
    ],
    fgLeft: [
      { x: -38, y: height + 34 },
      { x: -38, y: height * 0.44 },
      { x: width * 0.09, y: height * 0.48 },
      { x: width * 0.16, y: height * 0.63 },
      { x: width * 0.21, y: height * 0.77 },
      { x: width * 0.28, y: height + 34 },
    ],
    fgLeftLit: [
      { x: width * 0.09, y: height * 0.48 },
      { x: width * 0.16, y: height * 0.63 },
      { x: width * 0.21, y: height * 0.77 },
      { x: width * 0.28, y: height + 34 },
      { x: width * 0.2, y: height + 34 },
      { x: width * 0.14, y: height * 0.75 },
      { x: width * 0.06, y: height * 0.57 },
    ],
    fgLeftRim: [
      { x: width * 0.09, y: height * 0.48 },
      { x: width * 0.16, y: height * 0.63 },
      { x: width * 0.21, y: height * 0.77 },
      { x: width * 0.27, y: height * 0.96 },
    ],
    fgRight: [
      { x: width + 38, y: height + 34 },
      { x: width * 0.72, y: height + 34 },
      { x: width * 0.75, y: height * 0.77 },
      { x: width * 0.82, y: height * 0.54 },
      { x: width * 0.89, y: height * 0.42 },
      { x: width * 0.94, y: height * 0.29 },
      { x: width + 38, y: height * 0.37 },
    ],
    fgRightLit: [
      { x: width * 0.72, y: height + 34 },
      { x: width * 0.75, y: height * 0.77 },
      { x: width * 0.82, y: height * 0.54 },
      { x: width * 0.89, y: height * 0.42 },
      { x: width * 0.94, y: height * 0.29 },
      { x: width * 0.92, y: height * 0.54 },
      { x: width * 0.83, y: height * 0.77 },
      { x: width * 0.79, y: height + 34 },
    ],
    fgRightRim: [
      { x: width * 0.94, y: height * 0.29 },
      { x: width * 0.89, y: height * 0.42 },
      { x: width * 0.82, y: height * 0.54 },
      { x: width * 0.75, y: height * 0.77 },
      { x: width * 0.72, y: height * 0.98 },
    ],
    fgBottomLip: [
      { x: -32, y: height + 32 },
      { x: -24, y: height * 0.86 },
      { x: width * 0.14, y: height * 0.92 },
      { x: width * 0.31, y: height * 0.89 },
      { x: width * 0.49, y: height * 0.95 },
      { x: width * 0.67, y: height * 0.9 },
      { x: width * 0.85, y: height * 0.93 },
      { x: width + 32, y: height * 0.84 },
      { x: width + 32, y: height + 32 },
    ],
    heatBands: [
      { y: height * 0.7, h: height * 0.04, a: 0.14 },
      { y: height * 0.79, h: height * 0.05, a: 0.18 },
      { y: height * 0.87, h: height * 0.04, a: 0.15 },
    ],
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

function buildRockWave(width, height, unit) {
  const hy = height * 0.65;
  const bossX = width * 0.68;
  const baseY = hy + 34 * unit;
  const ventX = width * 0.25;
  const ventY = height * 0.81;

  // Shared faceted basalt crater kept across Beat 3 -> Beat 4 (Single Source of Truth)
  const crater = {
    x: ventX,
    y: ventY,
    backRim: [
      { x: ventX - 48 * unit, y: ventY + 14 * unit },
      { x: ventX - 31 * unit, y: ventY - 12 * unit },
      { x: ventX - 10 * unit, y: ventY - 19 * unit },
      { x: ventX + 12 * unit, y: ventY - 14 * unit },
      { x: ventX + 34 * unit, y: ventY - 18 * unit },
      { x: ventX + 52 * unit, y: ventY + 16 * unit },
    ],
    frontMain: [
      { x: ventX - 66 * unit, y: height + 28 },
      { x: ventX - 46 * unit, y: ventY + 8 * unit },
      { x: ventX - 24 * unit, y: ventY - 8 * unit },
      { x: ventX - 4 * unit, y: ventY + 5 * unit },
      { x: ventX + 20 * unit, y: ventY - 9 * unit },
      { x: ventX + 42 * unit, y: ventY + 4 * unit },
      { x: ventX + 68 * unit, y: height + 28 },
    ],
    frontShade: [
      { x: ventX - 66 * unit, y: height + 28 },
      { x: ventX - 46 * unit, y: ventY + 8 * unit },
      { x: ventX - 24 * unit, y: ventY - 8 * unit },
      { x: ventX - 16 * unit, y: height + 28 },
    ],
    frontLit: [
      { x: ventX + 20 * unit, y: ventY - 9 * unit },
      { x: ventX + 42 * unit, y: ventY + 4 * unit },
      { x: ventX + 68 * unit, y: height + 28 },
      { x: ventX + 36 * unit, y: height + 28 },
      { x: ventX + 12 * unit, y: ventY + 10 * unit },
    ],
    rimEdge: [
      { x: ventX - 24 * unit, y: ventY - 8 * unit },
      { x: ventX - 4 * unit, y: ventY + 5 * unit },
      { x: ventX + 20 * unit, y: ventY - 9 * unit },
      { x: ventX + 42 * unit, y: ventY + 4 * unit },
    ],
  };

  // Continuous main rupture shared between Beat 3 crack-opening & Beat 4 magma-surge
  const fissurePts = [
    { x: ventX + 8 * unit, y: ventY - 2 * unit },
    { x: width * 0.31, y: height * 0.72 },
    { x: width * 0.39, y: hy + 9 * unit },
    { x: width * 0.51, y: hy + 5 * unit },
    { x: bossX, y: hy + 5 * unit },
    { x: width * 0.74, y: hy + 7 * unit },
  ];

  // Secondary Beat 3 foreground cracks anchored to the same crater & main path
  const leadCracks = [
    fissurePts,
    [
      { x: ventX - 6 * unit, y: ventY + 6 * unit },
      { x: width * 0.38, y: height * 0.89 },
      { x: width * 0.56, y: height * 0.94 },
    ],
    [
      { x: width * 0.31, y: height * 0.72 },
      { x: width * 0.44, y: hy + 18 * unit },
      { x: width * 0.58, y: hy + 11 * unit },
    ],
  ];

  const farRidge = [
    { x: width * 0.74, y: hy + 4 },
    { x: width * 0.79, y: hy - 14 * unit },
    { x: width * 0.87, y: hy - 10 * unit },
    { x: width * 0.93, y: hy - 22 * unit },
    { x: width + 36, y: hy - 16 * unit },
    { x: width + 36, y: hy + 4 },
  ];

  const branchCracks = [
    {
      triggerP: 0.14,
      pts: [
        { x: width * 0.31, y: height * 0.72 },
        { x: width * 0.28, y: hy + 30 * unit },
        { x: width * 0.2, y: hy + 48 * unit },
      ],
    },
    {
      triggerP: 0.32,
      pts: [
        { x: width * 0.51, y: hy + 5 * unit },
        { x: width * 0.58, y: hy + 24 * unit },
        { x: width * 0.51, y: hy + 46 * unit },
      ],
    },
  ];

  // Asymmetric irregular basalt spires (breaks uniform shark-fin silhouette)
  const spireSpecs = [
    { xf: 0.22, hw: 17 * unit, ph: hy * 0.22, lean: 11 * unit, startP: 0.11, riseDur: 0.17, bury: 4 * unit, lit: 0 },
    { xf: 0.35, hw: 34 * unit, ph: hy * 0.36, lean: 9 * unit, startP: 0.23, riseDur: 0.19, bury: 10 * unit, lit: 1 },
    { xf: 0.49, hw: 24 * unit, ph: hy * 0.44, lean: 24 * unit, startP: 0.38, riseDur: 0.16, bury: 6 * unit, lit: 0 },
    { xf: 0.68, hw: 47 * unit, ph: hy * 0.62, lean: 29 * unit, startP: 0.51, riseDur: 0.15, bury: 12 * unit, lit: 2 },
  ];

  const spires = spireSpecs.map((sp) => {
    const x = width * sp.xf;
    const hw = sp.hw;
    const peakH = sp.ph;
    const lean = sp.lean;
    const tipX = x + lean;
    const tipY = hy - peakH + sp.bury * 0.25;
    return {
      x,
      hw,
      peakH,
      tipY,
      bury: sp.bury,
      travelY: peakH + 26 * unit,
      startP: sp.startP,
      riseDur: sp.riseDur,
      hero: sp.lit === 2,
      main: [
        { x: x - hw * 1.08, y: baseY },
        { x: x - hw * 0.86, y: hy - peakH * 0.3 },
        { x: x - hw * 0.46 + lean * 0.18, y: hy - peakH * 0.62 },
        { x: x - hw * 0.18 + lean * 0.55, y: hy - peakH * 0.84 },
        { x: tipX, y: tipY },
        { x: x + hw * 0.38 + lean * 0.52, y: hy - peakH * 0.58 },
        { x: x + hw * 0.74 + lean * 0.2, y: hy - peakH * 0.28 },
        { x: x + hw * 1.06, y: baseY },
      ],
      shade: [
        { x: x - hw * 1.08, y: baseY },
        { x: x - hw * 0.86, y: hy - peakH * 0.3 },
        { x: x - hw * 0.46 + lean * 0.18, y: hy - peakH * 0.62 },
        { x: x - hw * 0.18 + lean * 0.55, y: hy - peakH * 0.84 },
        { x: tipX, y: tipY },
        { x: x - hw * 0.06 + lean * 0.24, y: hy - peakH * 0.38 },
        { x: x - hw * 0.16, y: baseY },
      ],
      rim: [
        { x: tipX, y: tipY },
        { x: x + hw * 0.38 + lean * 0.52, y: hy - peakH * 0.58 },
        { x: x + hw * 0.74 + lean * 0.2, y: hy - peakH * 0.28 },
        { x: x + hw * 0.46, y: hy - peakH * 0.14 },
        { x: x + hw * 0.18 + lean * 0.26, y: hy - peakH * 0.44 },
      ],
      ridge: [
        { x: x - hw * 0.18 + lean * 0.55, y: hy - peakH * 0.84 },
        { x: tipX, y: tipY },
        { x: x + hw * 0.38 + lean * 0.52, y: hy - peakH * 0.58 },
      ],
    };
  });

  // Ragged upturned earth lips sitting strictly over the hy+10*unit clip seam
  const turfLips = spires.map((sp, i) => {
    const dir = i % 2 === 0 ? 1 : -1;
    const lipShift = sp.bury * 0.1;
    return {
      startP: sp.startP,
      fill: i === 3 ? "#3f2719" : "#4b3020",
      pts: [
        { x: sp.x - sp.hw * 1.15, y: hy + 26 * unit },
        { x: sp.x - sp.hw * 0.88, y: hy + 7 * unit + lipShift },
        { x: sp.x - sp.hw * 0.42, y: hy + 1 * unit - dir * 2.5 * unit },
        { x: sp.x + sp.hw * 0.08, y: hy + 7.5 * unit + dir * 1.5 * unit },
        { x: sp.x + sp.hw * 0.54, y: hy + 0.5 * unit },
        { x: sp.x + sp.hw * 0.96, y: hy + 6.5 * unit + lipShift },
        { x: sp.x + sp.hw * 1.22, y: hy + 26 * unit },
      ],
      topEdge: [
        { x: sp.x - sp.hw * 0.88, y: hy + 7 * unit + lipShift },
        { x: sp.x - sp.hw * 0.42, y: hy + 1 * unit - dir * 2.5 * unit },
        { x: sp.x + sp.hw * 0.08, y: hy + 7.5 * unit + dir * 1.5 * unit },
        { x: sp.x + sp.hw * 0.54, y: hy + 0.5 * unit },
        { x: sp.x + sp.hw * 0.96, y: hy + 6.5 * unit + lipShift },
      ],
    };
  });

  // Longer-lived dust collars so rock bases stay grounded through the end of Beat 4
  const dustPuffs = [];
  for (let i = 0; i < spires.length; i += 1) {
    const sp = spires[i];
    dustPuffs.push({
      x: sp.x - sp.hw * 0.58,
      y: hy + 9 * unit,
      rBase: (16 + (i === 3 ? 8 : i * 2.5)) * unit,
      driftX: (-18 - i * 4) * unit,
      startP: sp.startP,
      dur: 0.58,
    });
    dustPuffs.push({
      x: sp.x + sp.hw * 0.52,
      y: hy + 11 * unit,
      rBase: (14 + (i === 3 ? 7 : i * 3)) * unit,
      driftX: (18 + i * 5) * unit,
      startP: sp.startP,
      dur: 0.55,
    });
    dustPuffs.push({
      x: sp.x + (i % 2 === 0 ? -4 : 6) * unit,
      y: hy + 13 * unit,
      rBase: (13 + i * 2) * unit,
      driftX: (i % 2 === 0 ? 10 : -12) * unit,
      startP: sp.startP + 0.05,
      dur: 0.62,
    });
  }

  const chips = [];
  for (let i = 0; i < 16; i += 1) {
    const spIdx = Math.min(spires.length - 1, Math.floor(i / 4));
    const sp = spires[spIdx];
    const seed = 73 + i * 17;
    chips.push({
      x: sp.x + (rand(seed) - 0.5) * sp.hw * 1.1,
      y: hy + 4 * unit,
      vx: (rand(seed + 3) - 0.5) * (95 + spIdx * 24) * unit,
      vy: -(90 + rand(seed + 5) * (95 + spIdx * 28)) * unit,
      sz: (2.8 + rand(seed + 7) * 3.6) * unit,
      startP: sp.startP,
      magma: i % 4 === 0,
    });
  }

  return { hy, bossX, crater, leadCracks, farRidge, fissurePts, branchCracks, spires, turfLips, dustPuffs, chips };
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
  const cavern = buildCavernArena(width, height);
  const pillars = buildCanyonPillars(width, height, unit);
  const chunks = buildFloatingChunks(width, height, unit, 14);
  const stars = buildStars(width, height, 46);
  const desertCracks = buildDesertCracks(width, height);
  const rockWave = buildRockWave(width, height, unit);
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

  // Smooth fiery energy sphere with soft radial bloom, spinning corona & tilted orbital ring
  function drawPlasmaOrb(ctx, x, y, r, time, intensity = 1) {
    if (r <= 1) return;
    const pulse = 0.92 + 0.08 * Math.sin(time * 24 + x * 0.05);
    const outerR = Math.max(2, r * 2.35 * pulse);

    ctx.save();
    const grad = ctx.createRadialGradient(x, y, r * 0.15, x, y, outerR);
    grad.addColorStop(0, hexToRgba("#fefce8", clamp01(intensity)));
    grad.addColorStop(0.28, hexToRgba("#fde047", clamp01(0.96 * intensity)));
    grad.addColorStop(0.52, hexToRgba("#f97316", clamp01(0.72 * intensity)));
    grad.addColorStop(0.76, hexToRgba("#dc2626", clamp01(0.32 * intensity)));
    grad.addColorStop(1, "rgba(220, 38, 38, 0)");
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, outerR, 0, Math.PI * 2);
    ctx.fill();

    // Jagged rotating magma corona spikes hugging the core
    ctx.fillStyle = hexToRgba("#fef08a", clamp01(0.66 * intensity));
    const spikeCount = 6;
    for (let i = 0; i < spikeCount; i += 1) {
      const a = time * (x % 2 === 0 ? 3.2 : -2.8) + (i / spikeCount) * Math.PI * 2;
      const tipR = r * (1.26 + 0.22 * Math.sin(time * 19 + i * 2.1));
      const baseOff = 0.28;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(a) * tipR, y + Math.sin(a) * tipR);
      ctx.lineTo(x + Math.cos(a - baseOff) * r * 0.72, y + Math.sin(a - baseOff) * r * 0.72);
      ctx.lineTo(x + Math.cos(a + baseOff) * r * 0.72, y + Math.sin(a + baseOff) * r * 0.72);
      ctx.closePath();
      ctx.fill();
    }

    // Tilted fiery orbital ring wrapping the core
    ctx.strokeStyle = hexToRgba("#fef08a", clamp01(0.72 * intensity));
    ctx.lineWidth = Math.max(1.2, 2 * unit);
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(1, r * 1.48), Math.max(0.5, r * 0.44), Math.sin(time * 2 + x) * 0.28 - 0.35, 0, Math.PI * 2);
    ctx.stroke();

    // Crisp hot center
    h.circle(ctx, x, y, r * 0.82, hexToRgba("#fef08a", clamp01(0.95 * intensity)));
    h.circle(ctx, x, y, r * 0.58, "#fefce8");
    ctx.restore();
  }

  function drawEnergyTendril(ctx, x0, y0, cx1, cy1, x1, y1, lw, alpha) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.lineCap = "round";
    ctx.strokeStyle = hexToRgba("#f97316", alpha * 0.5);
    ctx.lineWidth = lw * 2.4;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx1, cy1, x1, y1);
    ctx.stroke();

    ctx.strokeStyle = hexToRgba("#fde047", alpha * 0.9);
    ctx.lineWidth = lw;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx1, cy1, x1, y1);
    ctx.stroke();

    ctx.strokeStyle = hexToRgba("#fefce8", alpha);
    ctx.lineWidth = lw * 0.42;
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.quadraticCurveTo(cx1, cy1, x1, y1);
    ctx.stroke();
    ctx.restore();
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

    // Two crisp vertical golden-white fissure light beams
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
      ctx.lineJoin = "round";
      ctx.lineCap = "round";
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

  // Rebuilt deep volcanic cavern with perspective magma ground, rim-lit cliffs & asymmetric twin orbs
  function beat2TwinOrbs(ctx, theme, time, rawP) {
    const p = clamp01(rawP);
    const charge = ease(clamp01((p - 0.1) / 0.54));
    const slam = clamp01((p - 0.72) / 0.28);
    const camPush = ease(p);
    const cx = width * 0.48;
    const fy = cavern.floorY;
    const lightPower = clamp01(0.28 + charge * 0.65 + slam * 0.28);

    const shakeAmp = (1.6 + charge * 2.2 + slam * 7.8) * unit;
    const sx = (rand(Math.floor(time * 48)) - 0.5) * shakeAmp;
    const sy = (rand(Math.floor(time * 48) + 9) - 0.5) * shakeAmp * 0.72;

    ctx.save();
    ctx.translate(sx, sy);

    // 1. Dark obsidian cavern wall backdrop (high contrast against glowing magma & orbs)
    const wallGrad = ctx.createLinearGradient(0, 0, 0, fy + 24);
    wallGrad.addColorStop(0, "#0b0506");
    wallGrad.addColorStop(0.55, "#230e0c");
    wallGrad.addColorStop(1, "#4d1a10");
    ctx.fillStyle = wallGrad;
    ctx.fillRect(-32, -32, width + 64, fy + 58);

    // Central crater heat backlight glowing strictly behind Groudon & canyon notch
    const riftGrad = ctx.createRadialGradient(
      cx,
      fy + 4 * unit,
      8 * unit,
      cx,
      height * 0.56,
      width * (0.36 + lightPower * 0.18)
    );
    riftGrad.addColorStop(0, hexToRgba("#fef08a", 0.34 * lightPower));
    riftGrad.addColorStop(0.35, hexToRgba("#f97316", 0.42 * lightPower));
    riftGrad.addColorStop(0.7, hexToRgba("#9a3412", 0.26 * lightPower));
    riftGrad.addColorStop(1, "rgba(11, 5, 6, 0)");
    ctx.fillStyle = riftGrad;
    ctx.fillRect(-32, -32, width + 64, height + 64);

    // Subtle dark fracture lines carved across the upper cavern wall
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    for (let i = 0; i < cavern.wallCracks.length; i += 1) {
      ctx.strokeStyle = "rgba(8, 3, 4, 0.78)";
      ctx.lineWidth = 2.8 * unit;
      strokePolyline(ctx, cavern.wallCracks[i], 1);
      if (lightPower > 0.4) {
        ctx.strokeStyle = hexToRgba("#f97316", (lightPower - 0.36) * 0.22);
        ctx.lineWidth = 1.0 * unit;
        strokePolyline(ctx, cavern.wallCracks[i], 1);
      }
    }

    // 2. Distant volcanic ridge silhouette behind Groudon
    tracePoly(ctx, cavern.bgRidge, 0, lerp(10 * unit, -4 * unit, camPush));
    ctx.fillStyle = "#19090a";
    ctx.fill();
    ctx.strokeStyle = hexToRgba("#fb923c", 0.16 + lightPower * 0.32);
    ctx.lineWidth = 1.4 * unit;
    ctx.stroke();

    // 3. Perspective scorched ground floor + molten lava fissure network
    const floorGrad = ctx.createLinearGradient(0, fy, 0, height + 24);
    floorGrad.addColorStop(0, "#3b1810");
    floorGrad.addColorStop(0.38, "#260f0b");
    floorGrad.addColorStop(1, "#120606");
    ctx.fillStyle = floorGrad;
    ctx.fillRect(-32, fy, width + 64, height - fy + 48);

    // Soft glowing horizon heat seam separating floor from canyon wall
    const seamGlow = ctx.createLinearGradient(0, fy - 8 * unit, 0, fy + 22 * unit);
    seamGlow.addColorStop(0, "rgba(249, 115, 22, 0)");
    seamGlow.addColorStop(0.45, hexToRgba("#ea580c", 0.28 + lightPower * 0.34));
    seamGlow.addColorStop(1, "rgba(234, 88, 12, 0)");
    ctx.fillStyle = seamGlow;
    ctx.fillRect(-32, fy - 8 * unit, width + 64, 30 * unit);

    // Perspective glowing magma cracks radiating beneath Groudon
    const crackGrow = ease(clamp01(p * 1.45));
    for (let i = 0; i < cavern.floorCracks.length; i += 1) {
      const cr = cavern.floorCracks[i];
      ctx.strokeStyle = hexToRgba("#dc2626", 0.65 * lightPower);
      ctx.lineWidth = 5.4 * unit;
      strokePolyline(ctx, cr, crackGrow);
      ctx.strokeStyle = hexToRgba("#f97316", 0.85 * lightPower);
      ctx.lineWidth = 2.8 * unit;
      strokePolyline(ctx, cr, crackGrow);
      ctx.strokeStyle = hexToRgba("#fef08a", 0.9 * lightPower);
      ctx.lineWidth = 1.15 * unit;
      strokePolyline(ctx, cr, crackGrow);
    }

    // Subtle shifting horizontal heat-haze bands hovering over the cracked floor
    for (let i = 0; i < cavern.heatBands.length; i += 1) {
      const hb = cavern.heatBands[i];
      const wobble = Math.sin(time * 9 + i * 2.1) * 4 * unit;
      ctx.fillStyle = hexToRgba("#fb923c", hb.a * lightPower * 0.35);
      ctx.fillRect(-20, hb.y + wobble, width + 40, hb.h);
    }

    // 4. Midground jagged canyon walls (parallax drifting gently outward)
    const midShift = camPush * 11 * unit;
    tracePoly(ctx, cavern.midLeft, -midShift, 0);
    ctx.fillStyle = "#160808";
    ctx.fill();
    ctx.strokeStyle = hexToRgba("#fb923c", 0.25 + lightPower * 0.58);
    ctx.lineWidth = 2.1 * unit;
    strokePolyline(ctx, cavern.midLeftRim, 1, -midShift, 0);

    tracePoly(ctx, cavern.midRight, midShift, 0);
    ctx.fillStyle = "#160808";
    ctx.fill();
    ctx.strokeStyle = hexToRgba("#fb923c", 0.25 + lightPower * 0.58);
    ctx.lineWidth = 2.1 * unit;
    strokePolyline(ctx, cavern.midRightRim, 1, midShift, 0);

    // 5. Perspective ground shockwave ring & grounded contact shadow beneath Groudon
    const groundY = height * 0.855;
    const ringR = Math.max(12, lerp(68, 134, charge) * unit + slam * 26 * unit);
    ctx.strokeStyle = hexToRgba("#f97316", 0.26 + lightPower * 0.42);
    ctx.lineWidth = 4.2 * unit;
    ctx.beginPath();
    ctx.ellipse(cx, groundY, ringR, ringR * 0.22, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = hexToRgba("#fef08a", 0.3 + lightPower * 0.52);
    ctx.lineWidth = 1.6 * unit;
    ctx.beginPath();
    ctx.ellipse(cx, groundY, ringR * 0.84, ringR * 0.18, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Soft dark shadow + fiery rim right under Groudon's claws & tail
    ctx.fillStyle = "rgba(8, 3, 3, 0.72)";
    ctx.beginPath();
    ctx.ellipse(cx - 4 * unit, groundY + 4 * unit, 64 * unit, 13 * unit, 0, 0, Math.PI * 2);
    ctx.fill();

    // 6. Grounded Groudon front sprite (subtle forward scale push + heavy slam dip)
    const gScale = lerp(136, 158, camPush) * unit;
    const gBottom = lerp(height * 0.885, height * 0.935, easeIn(slam));
    h.drawUnit(ctx, theme, cx, gBottom, gScale, {
      spriteUrl: theme.sprite,
      maxW: width * 0.58,
      anchor: "bottom",
      flipX: false,
      mode: p < 0.07 ? "flash" : "normal",
    });

    // Sub-beat 2a: Sharp crimson-gold horizontal eye flare slicing the dark cavern
    if (p < 0.3) {
      const fp = 1 - p / 0.3;
      const eyeX = cx - 24 * unit;
      const eyeY = gBottom - gScale * 0.69;
      h.flare(ctx, eyeX, eyeY, width * 0.82, 13 * unit * fp, 3.0 * unit, "#ef4444");
      h.flare(ctx, eyeX, eyeY, width * 0.58, 5.5 * unit * fp, 1.5 * unit, "#fef08a");
      h.circle(ctx, eyeX, eyeY, Math.max(1.5, 6 * fp * unit), "#fefce8");
    }

    // 7. Asymmetric blazing twin orbs + ground-fed magma tendrils (replaces floating cage arcs)
    const orbDrop = easeIn(slam) * 44 * unit;
    const leftX = cx - Math.min(82 * unit, width * 0.175) + easeIn(slam) * 14 * unit;
    const leftY = height * 0.59 + orbDrop;
    const rightX = cx + Math.min(72 * unit, width * 0.155) - easeIn(slam) * 12 * unit;
    const rightY = height * 0.69 + orbDrop * 0.85;

    const baseOrbR = lerp(7.5, 25, ease(clamp01((p - 0.06) / 0.48))) * (1 + slam * 0.24) * unit;
    const orbAlpha = clamp01(0.45 + p * 1.4);

    if (p > 0.12 && p < 0.96) {
      const tAlpha = Math.sin(clamp01((p - 0.12) / 0.84) * Math.PI) * 0.88;
      // Tendrils pulling molten force straight up from the cracked floor into each orb
      drawEnergyTendril(ctx, width * 0.24, height * 0.87, leftX - 42 * unit, height * 0.72, leftX, leftY, 3.2 * unit, tAlpha);
      drawEnergyTendril(ctx, cx, height * 0.88, leftX + 20 * unit, height * 0.78, leftX, leftY, 2.4 * unit, tAlpha * 0.85);
      drawEnergyTendril(ctx, width * 0.67, height * 0.9, rightX + 38 * unit, height * 0.76, rightX, rightY, 3.4 * unit, tAlpha);
      drawEnergyTendril(ctx, cx + 12 * unit, height * 0.88, rightX - 18 * unit, height * 0.82, rightX, rightY, 2.6 * unit, tAlpha * 0.9);
    }

    drawPlasmaOrb(ctx, leftX, leftY, baseOrbR * 0.88, time, orbAlpha);
    drawPlasmaOrb(ctx, rightX, rightY, baseOrbR * 1.12, time + 0.7, orbAlpha);

    // 8. Foreground jagged basalt boulders framing both sides & catching dynamic rim light
    const fgShift = camPush * 19 * unit;
    const fgLift = lerp(12 * unit, -6 * unit, easeIn(slam));
    const rimAlpha = clamp01(0.32 + lightPower * 0.68);

    tracePoly(ctx, cavern.fgLeft, -fgShift, fgLift);
    ctx.fillStyle = "#0e0505";
    ctx.fill();
    tracePoly(ctx, cavern.fgLeftLit, -fgShift, fgLift);
    ctx.fillStyle = hexToRgba("#5c2414", 0.55 + lightPower * 0.35);
    ctx.fill();
    ctx.strokeStyle = hexToRgba("#fde047", rimAlpha * 0.78);
    ctx.lineWidth = 2.6 * unit;
    strokePolyline(ctx, cavern.fgLeftRim, 1, -fgShift, fgLift);

    tracePoly(ctx, cavern.fgRight, fgShift, fgLift);
    ctx.fillStyle = "#0e0505";
    ctx.fill();
    tracePoly(ctx, cavern.fgRightLit, fgShift, fgLift);
    ctx.fillStyle = hexToRgba("#6c2916", 0.55 + lightPower * 0.35);
    ctx.fill();
    ctx.strokeStyle = hexToRgba("#fde047", rimAlpha * 0.85);
    ctx.lineWidth = 2.8 * unit;
    strokePolyline(ctx, cavern.fgRightRim, 1, fgShift, fgLift);

    tracePoly(ctx, cavern.fgBottomLip, 0, fgLift * 0.55);
    ctx.fillStyle = "#0c0404";
    ctx.fill();

    // Hot floor flare erupting between the foreground jaws right on slam
    if (slam > 0.06) {
      h.flare(ctx, cx, height * 0.9, width * 0.68 * slam, 28 * unit * slam, 5.2 * unit, "#f97316");
      h.flare(ctx, cx, height * 0.9, width * 0.44 * slam, 14 * unit * slam, 2.8 * unit, "#fefce8");
    }

    drawEmbers(ctx, time, 0.65 + lightPower * 0.35, 1.45);

    if (p < 0.25) {
      h.drawSkillBanner(ctx, theme, 1 - ease(p / 0.25));
    }

    if (slam > 0.76) {
      h.fill(ctx, "#fef3c7", ((slam - 0.76) / 0.24) * 0.72);
    }
    ctx.restore();
  }

    // BẮT ĐẦU MẢNH 1 (thay thế beat3DesertCrack cũ)
  function drawDesertScene(ctx, time, smokeAlpha, speedAlpha = 0) {
    const { hy, farRidge, crater } = rockWave;
    const sky = ctx.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, "#0b1a5c");
    sky.addColorStop(0.65, "#1f429c");
    sky.addColorStop(1, "#4c6a9c");
    ctx.fillStyle = sky;
    ctx.fillRect(-32, -32, width + 64, hy + 36);

    if (speedAlpha > 0.01) {
      h.speedLines(ctx, -0.22, hexToRgba("#e2e8f0", speedAlpha), 22, 980, time);
    }
    if (smokeAlpha > 0.02) {
      const drift = Math.sin(time * 3.2) * 5 * unit;
      ctx.fillStyle = hexToRgba("#2a2230", smokeAlpha);
      ctx.beginPath();
      ctx.arc(crater.x - 10 * unit + drift, hy - 8 * unit, Math.max(1, 52 * unit), 0, Math.PI * 2);
      ctx.arc(crater.x + 28 * unit - drift * 0.6, hy + 4 * unit, Math.max(1, 38 * unit), 0, Math.PI * 2);
      ctx.arc(crater.x - 36 * unit, hy + 18 * unit, Math.max(1, 32 * unit), 0, Math.PI * 2);
      ctx.fill();
    }

    const gnd = ctx.createLinearGradient(0, hy, 0, height + 24);
    gnd.addColorStop(0, "#755238");
    gnd.addColorStop(0.55, "#4c3222");
    gnd.addColorStop(1, "#2c1a11");
    ctx.fillStyle = gnd;
    ctx.fillRect(-32, hy, width + 64, height - hy + 56);

    tracePoly(ctx, farRidge);
    ctx.fillStyle = "#3f2618";
    ctx.fill();
  }

  function drawCraterMound(ctx, heat) {
    const { crater } = rockWave;
    const hVal = clamp01(heat);
    const glowR = Math.max(8, 62 * unit);

    tracePoly(ctx, crater.backRim); ctx.fillStyle = "#1a0f0a"; ctx.fill();
    if (hVal > 0.02) {
      const g = ctx.createRadialGradient(crater.x, crater.y - 2 * unit, 3 * unit, crater.x, crater.y - 2 * unit, glowR);
      g.addColorStop(0, hexToRgba("#fef08a", 0.92 * hVal));
      g.addColorStop(0.32, hexToRgba("#f97316", 0.72 * hVal));
      g.addColorStop(0.68, hexToRgba("#dc2626", 0.36 * hVal));
      g.addColorStop(1, "rgba(44, 26, 17, 0)");
      ctx.fillStyle = g;
      ctx.fillRect(crater.x - glowR, crater.y - glowR, glowR * 2, glowR * 1.45);
    }

    tracePoly(ctx, crater.frontMain); ctx.fillStyle = "#3f281c"; ctx.fill();
    tracePoly(ctx, crater.frontShade); ctx.fillStyle = "#1d110b"; ctx.fill();
    tracePoly(ctx, crater.frontLit); ctx.fillStyle = "#7d5940"; ctx.fill();

    ctx.lineJoin = "round"; ctx.lineCap = "round";
    ctx.strokeStyle = hexToRgba("#fde047", 0.25 + 0.65 * hVal);
    ctx.lineWidth = 1.9 * unit;
    strokePolyline(ctx, crater.rimEdge, 1);
  }

  function beat3DesertCrack(ctx, theme, time, bossVisual, rawP) {
    const p = clamp01(rawP);
    const { hy, bossX, leadCracks } = rockWave;
    const shake = (1 - ease(p) * 0.35) * 3.6 * unit;
    ctx.save();
    ctx.translate((rand(Math.floor(time * 40)) - 0.5) * shake, (rand(Math.floor(time * 40) + 5) - 0.5) * shake);

    drawDesertScene(ctx, time, 0.52 + ease(p) * 0.14);

    const ck = ease(clamp01(p * 1.25));
    const heatBoost = p > 0.7 ? (p - 0.7) / 0.3 : 0;
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    for (let i = 0; i < leadCracks.length; i += 1) {
      ctx.strokeStyle = "#160c08"; ctx.lineWidth = (i === 0 ? 6.8 : 3.8) * unit;
      strokePolyline(ctx, leadCracks[i], ck);
      ctx.strokeStyle = hexToRgba(i === 0 && heatBoost > 0 ? "#fde047" : "#fb923c", (i === 0 ? 0.65 : 0.48) + heatBoost * 0.28);
      ctx.lineWidth = (i === 0 ? 2.0 : 1.3) * unit;
      strokePolyline(ctx, leadCracks[i], ck);
    }

    drawCraterMound(ctx, 0.58 + ease(p) * 0.4);
    h.drawUnit(ctx, theme, bossX, hy + 12 * unit, 54 * unit, {
      spriteUrl: bossVisual.sprite, maxW: 64 * unit, anchor: "bottom", fallbackColor: bossVisual.color,
    });
    ctx.restore();
  }
  // KẾT THÚC MẢNH 1

    // BẮT ĐẦU MẢNH 2 (thay thế beat4RockWave cũ)
  function beat4RockWave(ctx, theme, time, bossVisual, rawP) {
    const p = clamp01(rawP);
    const { hy, bossX, fissurePts, branchCracks, spires, turfLips, dustPuffs, chips } = rockWave;
    const impactPulse = p >= 0.51 && p < 0.72 ? 1 - (p - 0.51) / 0.21 : 0;
    const shake = (2.6 + p * 1.6 + impactPulse * 6.8) * unit;
    ctx.save();
    ctx.translate((rand(Math.floor(time * 52)) - 0.5) * shake, (rand(Math.floor(time * 52) + 3) - 0.5) * shake * 0.8);

    drawDesertScene(ctx, time, lerp(0.64, 0.22, p), 0.14 + impactPulse * 0.16);

    const fp = clamp01(p / 0.54);
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = "#160c08"; ctx.lineWidth = 7.4 * unit; strokePolyline(ctx, fissurePts, 1);
    ctx.strokeStyle = hexToRgba("#dc2626", 0.85); ctx.lineWidth = 4.4 * unit; strokePolyline(ctx, fissurePts, fp);
    ctx.strokeStyle = hexToRgba("#fde047", 0.94); ctx.lineWidth = 1.7 * unit; strokePolyline(ctx, fissurePts, fp);

    for (let i = 0; i < branchCracks.length; i += 1) {
      const bk = clamp01((p - branchCracks[i].triggerP) / 0.16);
      if (bk <= 0.01) continue;
      ctx.strokeStyle = "#1a0f0a"; ctx.lineWidth = 3.2 * unit; strokePolyline(ctx, branchCracks[i].pts, bk);
      ctx.strokeStyle = hexToRgba("#f97316", 0.72); ctx.lineWidth = 1.3 * unit; strokePolyline(ctx, branchCracks[i].pts, bk);
    }

    const hero = spires[spires.length - 1];
    const heroRise = clamp01((p - hero.startP) / hero.riseDur);
    const heroFast = 1 - Math.pow(1 - heroRise, 3);
    const heroBump = heroRise > 0.72 ? Math.sin(((heroRise - 0.72) / 0.28) * Math.PI) * 0.06 : 0;
    const heroTipY = hero.tipY + (1 - (heroFast + heroBump)) * hero.travelY;

    ctx.save();
    ctx.beginPath(); ctx.rect(-36, -36, width + 72, hy + 10 * unit + 36); ctx.clip();
    for (let i = 0; i < spires.length; i += 1) {
      const sp = spires[i];
      const r = clamp01((p - sp.startP) / sp.riseDur);
      if (r <= 0.005) continue;
      const fast = 1 - Math.pow(1 - r, 3);
      const bump = r > 0.72 ? Math.sin(((r - 0.72) / 0.28) * Math.PI) * 0.06 : 0;
      const oy = (1 - (fast + bump)) * sp.travelY;
      tracePoly(ctx, sp.main, 0, oy); ctx.fillStyle = sp.hero ? "#533b2c" : "#5e4332"; ctx.fill();
      tracePoly(ctx, sp.shade, 0, oy); ctx.fillStyle = "#1e120c"; ctx.fill();
      tracePoly(ctx, sp.rim, 0, oy); ctx.fillStyle = sp.hero ? "#b08c70" : "#9c7b63"; ctx.fill();
      ctx.strokeStyle = hexToRgba("#fde047", sp.hero ? 0.48 : 0.26);
      ctx.lineWidth = 1.4 * unit; strokePolyline(ctx, sp.ridge, 1, 0, oy);
    }
    ctx.restore();

    for (let i = 0; i < turfLips.length; i += 1) {
      const tl = turfLips[i];
      const tr = clamp01((p - (tl.startP - 0.04)) / 0.14);
      if (tr <= 0.01) continue;
      const oy = lerp(10 * unit, 0, ease(tr));
      tracePoly(ctx, tl.pts, 0, oy); ctx.fillStyle = tl.fill; ctx.fill();
      ctx.strokeStyle = "#8c6244"; ctx.lineWidth = 1.5 * unit; strokePolyline(ctx, tl.topEdge, 1, 0, oy);
    }
    for (let i = 0; i < spires.length; i += 1) {
      const sp = spires[i];
      const age = p - sp.startP;
      if (age <= 0) continue;
      const flash = clamp01(1 - age / 0.36);
      const ventR = Math.max(4, sp.hw * (sp.hero ? 1.3 : 1.05));
      const vg = ctx.createRadialGradient(sp.x, hy + 8 * unit, 2, sp.x, hy + 8 * unit, ventR);
      vg.addColorStop(0, hexToRgba("#fef08a", 0.72 * flash + 0.22));
      vg.addColorStop(0.45, hexToRgba("#f97316", 0.54 * flash + 0.16));
      vg.addColorStop(1, "rgba(249, 115, 22, 0)");
      ctx.fillStyle = vg; ctx.fillRect(sp.x - ventR, hy - ventR * 0.5, ventR * 2, ventR * 1.1);
    }
    for (let i = 0; i < dustPuffs.length; i += 1) {
      const d = dustPuffs[i];
      const dp = clamp01((p - d.startP) / d.dur);
      if (dp <= 0.01 || dp >= 1) continue;
      ctx.fillStyle = hexToRgba("#a87d56", Math.sin(dp * Math.PI) * 0.62);
      ctx.beginPath();
      ctx.arc(d.x + d.driftX * ease(dp), d.y - dp * 9 * unit, Math.max(1, d.rBase * lerp(0.55, 1.38, ease(dp))), 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < chips.length; i += 1) {
      const c = chips[i];
      const cp = clamp01((p - c.startP) / 0.42);
      if (cp <= 0.01 || cp >= 1) continue;
      ctx.fillStyle = c.magma ? "#fb923c" : "#2e1c14";
      ctx.fillRect(Math.round(c.x + c.vx * cp), Math.round(c.y + c.vy * cp + cp * cp * 118 * unit), c.sz, c.sz * 0.8);
    }

    drawCraterMound(ctx, lerp(0.95, 0.24, p));

    const launch = clamp01((p - 0.515) / 0.465);
    const bossBaseY = hy + 12 * unit;
    const bossY = heroRise > 0 ? Math.min(bossBaseY - (1 - Math.pow(1 - launch, 2.15)) * (hy * 0.7), heroTipY + 10 * unit) : bossBaseY;
    const curBossX = bossX + launch * 14 * unit;
    h.drawUnit(ctx, theme, curBossX, bossY, 54 * unit, {
      spriteUrl: bossVisual.sprite, maxW: 64 * unit, anchor: "bottom",
      rot: launch * 0.44, mode: launch > 0.03 && launch < 0.34 ? "flash" : "normal", fallbackColor: bossVisual.color,
    });

    if (impactPulse > 0.02) {
      h.flare(ctx, hero.x + 8 * unit, hy - 4 * unit, 64 * unit * impactPulse, 26 * unit * impactPulse, 3.6 * unit, "#fef08a");
      h.flare(ctx, hero.x + 8 * unit, hy - 4 * unit, 44 * unit * impactPulse, 14 * unit * impactPulse, 2 * unit, "#ef4444");
    }
    ctx.restore();
  }
  // KẾT THÚC MẢNH 2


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

    // Crisp white glint + orange targeting ring near blade summit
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

    // Drifting floating rock shards surrounding the blade summit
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
