function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function createGrid(w, h) {
  const data = new Array(w * h).fill(".");
  const get = (x, y) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= w || iy >= h) return ".";
    return data[iy * w + ix];
  };
  const put = (x, y, ch) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= w || iy >= h) return;
    data[iy * w + ix] = ch;
  };
  const rect = (x, y, rw, rh, ch) => {
    for (let dy = 0; dy < rh; dy += 1) {
      for (let dx = 0; dx < rw; dx += 1) put(x + dx, y + dy, ch);
    }
  };
  const stampAscii = (ox, oy, rows) => {
    for (let y = 0; y < rows.length; y += 1) {
      const row = rows[y];
      for (let x = 0; x < row.length; x += 1) {
        const ch = row[x];
        if (ch !== ".") put(ox + x, oy + y, ch);
      }
    }
  };
  const applyOutline = (ch = "o") => {
    const snap = data.slice();
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        if (snap[y * w + x] !== ".") continue;
        const near =
          (x > 0 && snap[y * w + x - 1] !== ".") ||
          (x < w - 1 && snap[y * w + x + 1] !== ".") ||
          (y > 0 && snap[(y - 1) * w + x] !== ".") ||
          (y < h - 1 && snap[(y + 1) * w + x] !== ".");
        if (near) data[y * w + x] = ch;
      }
    }
  };
  const mergeFrom = (other) => {
    for (let i = 0; i < data.length; i += 1) {
      if (other.data[i] !== ".") data[i] = other.data[i];
    }
  };
  return { w, h, data, get, put, rect, stampAscii, applyOutline, mergeFrom };
}

function renderGridToCanvas(grid, palette, scale = 2) {
  const c = document.createElement("canvas");
  c.width = grid.w * scale;
  c.height = grid.h * scale;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < grid.h; y += 1) {
    for (let x = 0; x < grid.w; x += 1) {
      const ch = grid.data[y * grid.w + x];
      if (ch === ".") continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return c;
}

function makeWhiteFlashCanvas(srcCanvas) {
  const c = document.createElement("canvas");
  c.width = srcCanvas.width;
  c.height = srcCanvas.height;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(srcCanvas, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

// ---------- Rayquaza (sprite 50×40 scale ×2, hướng phải) ----------
const RAYQUAZA_PALETTE = {
  o: "#04120d",
  d: "#0b4a33",
  g: "#0f7548",
  G: "#1db363",
  l: "#5be393",
  y: "#eab308",
  Y: "#fef08a",
  r: "#d62839",
  R: "#ff6b6b",
  m: "#b91c1c",
  s: "#7f1d1d",
  k: "#1e293b",
  K: "#0b1220",
  w: "#f8fafc",
};

// Đầu Rayquaza 25×16: 2 cặp sừng vươn sau viền đỏ, viền mắt đen + mắt vàng, mõm góc cạnh
const RAYQUAZA_HEAD_IDLE = [
  "rr.......................",
  "rRy......................",
  ".rGGyy......rr...........",
  "..rGGGyy...rRy...........",
  "...gGGGGy.rGGy...........",
  "...gGGGGGgGGGGGg.........",
  "..rrGGGGGllGGGGGGgg......",
  ".rRGGGGGGKKKGGGGGllGGg...",
  ".rgGGGGgKYYkGGGGGGGGGGGg.",
  "..rGGGGggKKKGGGGgKgGGGGg.",
  "...gGGGGgKKgKKKKKKKKKKKg.",
  "...rGGGGgGGGgGgwGgwGGGG..",
  "..rRyGGGgGGggGGGGGGGGg...",
  ".rr..gGGyGgg..gggggg.....",
  ".....dGGdG...............",
  ".....gGGgG...............",
];

const RAYQUAZA_HEAD_ROAR = [
  "rr.......................",
  "rRy......................",
  ".rGGyy......rr...........",
  "..rGGGyy...rRy...........",
  "...gGGGGy.rGGy...........",
  "...gGGGGGgGGGGGg.........",
  "..rrGGGGGllGGGGGGgg......",
  ".rRGGGGGGKKKGGGGGllGGg...",
  ".rgGGGGgKYYkGGGGGGGGGGGg.",
  "..rGGGGggKKKGGGGgKgGGGGg.",
  "...gGGGGgKKgGGwGGwGGGGGg.",
  "...rGGGGgGmmssrrYYrrRm...",
  "..rRyGGGgGmmssrrYYrrRms..",
  ".rr..gGGyGggGgwGGwGGGGg..",
  ".....dGGdGggGGGGGGGGg....",
  ".....gGGgG...gggggg......",
];

function lerpPt(a, b, t) {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function sampleChain(pts, steps) {
  const out = [];
  for (let i = 0; i <= steps; i += 1) {
    const u = (i / steps) * (pts.length - 1);
    const idx = Math.min(pts.length - 2, Math.floor(u));
    const t = u - idx;
    out.push({ ...lerpPt(pts[idx], pts[idx + 1], t), t: i / steps });
  }
  return out;
}

function paintBodyTube(grid, samples, radiusFn, { darkSide = false } = {}) {
  for (const p of samples) {
    const r = radiusFn(p.t);
    const r2 = r * r;
    const lim = Math.ceil(r);
    for (let dy = -lim; dy <= lim; dy += 1) {
      for (let dx = -lim; dx <= lim; dx += 1) {
        if (dx * dx + dy * dy > r2) continue;
        const ny = dy / Math.max(0.5, r);
        let ch = darkSide ? "g" : "G";
        if (ny < -0.5) ch = darkSide ? "G" : "l";
        else if (ny > 0.72) ch = Math.abs(dx) < 1 ? "k" : "d";
        else if (ny > 0.3) ch = darkSide ? "d" : "g";
        grid.put(p.x + dx, p.y + dy, ch);
      }
    }
  }
}

// Vòng hoa văn vàng rỗng đặc trưng của Rayquaza (chỉ vẽ lên vùng thân đã tô)
function stampYellowRing(grid, cx, cy, rx, ry) {
  const limX = Math.ceil(rx + 1);
  const limY = Math.ceil(ry + 1);
  for (let dy = -limY; dy <= limY; dy += 1) {
    for (let dx = -limX; dx <= limX; dx += 1) {
      const dist = Math.hypot(dx / rx, dy / ry);
      if (dist >= 0.65 && dist <= 1.12) {
        const px = Math.round(cx + dx);
        const py = Math.round(cy + dy);
        if (grid.get(px, py) !== ".") {
          grid.put(px, py, dy < 0 ? "Y" : "y");
        }
      }
    }
  }
}

function stampYellowDash(grid, x1, y1, x2, y2) {
  const steps = Math.max(2, Math.ceil(Math.hypot(x2 - x1, y2 - y1) * 1.4));
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const px = Math.round(x1 + (x2 - x1) * t);
    const py = Math.round(y1 + (y2 - y1) * t);
    if (grid.get(px, py) !== ".") grid.put(px, py, "y");
  }
}

// Vây bánh lái bản vuông/trapezoid viền đỏ đặc trưng
function paintRayquazaFin(grid, bx, by, dirX, dirY, len, widthBase, { isBack = false } = {}) {
  const mag = Math.hypot(dirX, dirY) || 1;
  const ux = dirX / mag;
  const uy = dirY / mag;
  for (let i = 0; i <= len; i += 1) {
    const t = i / len;
    const fx = bx + ux * i;
    const fy = by + uy * i;
    const w = t < 0.78 ? widthBase * (0.9 + 0.14 * Math.sin(t * Math.PI)) : widthBase * (1 - (t - 0.78) * 2.1);
    const lim = Math.ceil(Math.max(0.6, w));
    for (let s = -lim; s <= lim; s += 1) {
      if (Math.abs(s) > w + 0.25) continue;
      const px = fx - uy * s;
      const py = fy + ux * s;
      const isEdge = Math.abs(s) >= w - 0.78 || i >= len - 1;
      let ch;
      if (isEdge && t > 0.1) ch = isBack ? "r" : s < 0 ? "R" : "r";
      else ch = isBack ? "g" : t > 0.25 && Math.abs(s) < 0.5 ? "l" : "G";
      grid.put(px, py, ch);
    }
  }
}

function bakeRayquazaFrame(phaseOffset = 0, isRoar = false) {
  const W = 50;
  const H = 40;
  const master = createGrid(W, H);

  const w1 = Math.sin(phaseOffset) * 0.9;
  const w2 = Math.sin(phaseOffset + 1.45) * 1.0;
  const w3 = Math.sin(phaseOffset + 2.9) * 0.85;

  // Lớp 1: vòng đuôi dưới + chóp vây đuôi 3 nhánh + vây bánh lái sau
  const tailLayer = createGrid(W, H);
  const tailPts = [
    { x: 8, y: 29 + w1 },
    { x: 14, y: 33 + w2 },
    { x: 24, y: 33 + w2 * 0.7 },
    { x: 33, y: 28 + w3 },
    { x: 32, y: 22 + w3 * 0.5 },
    { x: 27, y: 21 + w3 * 0.4 },
  ];
  // Vây chóp đuôi 3 nhánh
  paintRayquazaFin(tailLayer, 8, 29 + w1, -0.78, -0.62, 6, 1.4);
  paintRayquazaFin(tailLayer, 8, 29 + w1, -1, 0, 5, 1.0);
  paintRayquazaFin(tailLayer, 8, 29 + w1, -0.76, 0.65, 6, 1.35);
  // Cặp vây bánh lái vòng đuôi
  paintRayquazaFin(tailLayer, 19, 33 + w2 * 0.7, -0.4, 0.92, 4, 1.45, { isBack: true });
  paintRayquazaFin(tailLayer, 33, 28 + w3, 0.88, -0.35, 6, 1.55);

  const tailSamples = sampleChain(tailPts, 34);
  paintBodyTube(tailLayer, tailSamples, (t) => 1.3 + Math.sin(t * Math.PI * 0.85) * 2.1, { darkSide: true });
  stampYellowDash(tailLayer, 16, 33 + w2 * 0.85, 22, 33 + w2 * 0.72);
  stampYellowDash(tailLayer, 26, 32 + w2 * 0.5, 31, 28 + w3);
  stampYellowRing(tailLayer, 14, 33 + w2, 1.9, 1.4);
  stampYellowRing(tailLayer, 24, 33 + w2 * 0.7, 2.3, 1.65);
  stampYellowRing(tailLayer, 32, 27 + w3, 2.1, 1.65);
  tailLayer.applyOutline("o");
  master.mergeFrom(tailLayer);

  // Lớp 2: vây vai xa phía sau cổ
  const farFinLayer = createGrid(W, H);
  paintRayquazaFin(farFinLayer, 21, 12 + w1 * 0.4, -0.72, -0.68, 9, 1.75, { isBack: true });
  farFinLayer.applyOutline("o");
  master.mergeFrom(farFinLayer);

  // Lớp 3: cặp vây vai rộng viền đỏ nổi bật phía lưng trái
  const finLayer = createGrid(W, H);
  paintRayquazaFin(finLayer, 15, 16 + w2 * 0.4, -0.8, -0.6, 12, 2.45);
  paintRayquazaFin(finLayer, 15, 20 + w2 * 0.4, -0.96, 0.1, 10, 1.95);
  finLayer.applyOutline("o");
  master.mergeFrom(finLayer);

  // Lớp 4: thân chính uốn chữ S + hoa văn vòng vàng + tay 3 vuốt
  const bodyLayer = createGrid(W, H);
  const torsoPts = [
    { x: 27, y: 21 + w3 * 0.4 },
    { x: 20, y: 21 + w2 * 0.6 },
    { x: 14, y: 17 + w2 * 0.5 },
    { x: 16, y: 12 + w1 * 0.4 },
    { x: 22, y: 11 + w1 * 0.3 },
    { x: 29, y: 13 + w1 * 0.25 },
    { x: 30, y: 16 + w1 * 0.2 },
  ];
  const torsoSamples = sampleChain(torsoPts, 38);
  paintBodyTube(bodyLayer, torsoSamples, (t) => 3.7 - t * 0.9);
  stampYellowDash(bodyLayer, 19, 19 + w2 * 0.5, 16, 16 + w2 * 0.4);
  stampYellowDash(bodyLayer, 18, 13 + w1 * 0.35, 22, 11 + w1 * 0.3);
  stampYellowRing(bodyLayer, 21, 21 + w2 * 0.5, 2.0, 1.5);
  stampYellowRing(bodyLayer, 16, 16 + w2 * 0.4, 2.4, 1.8);
  stampYellowRing(bodyLayer, 23, 11 + w1 * 0.3, 2.05, 1.55);

  // Cánh tay ngắn 3 vuốt trắng sắc đặc trưng
  const armY = Math.round(16 + w1 * 0.3);
  bodyLayer.rect(25, armY, 4, 2, "G");
  bodyLayer.rect(27, armY + 1, 3, 2, "g");
  bodyLayer.put(30, armY + 1, "w");
  bodyLayer.put(31, armY + 1, "w");
  bodyLayer.put(31, armY + 2, "w");
  bodyLayer.put(30, armY + 3, "w");
  bodyLayer.put(29, armY + 3, "w");

  bodyLayer.applyOutline("o");
  master.mergeFrom(bodyLayer);

  // Lớp 5: đầu Rayquaza (idle / há hàm gầm khi tung đòn & Nộ)
  const headLayer = createGrid(W, H);
  const headX = isRoar ? 24 : 23;
  const headY = Math.max(1, Math.round(1 + w1 * 0.25));
  headLayer.stampAscii(headX, headY, isRoar ? RAYQUAZA_HEAD_ROAR : RAYQUAZA_HEAD_IDLE);
  headLayer.applyOutline("o");
  master.mergeFrom(headLayer);

  return renderGridToCanvas(master, RAYQUAZA_PALETTE, 2);
}

// ---------- Boss Hộ Pháp Thiết (hướng trái, 3 trạng thái) ----------
const GOLEM_PALETTE = {
  o: "#070c16",
  s: "#1e293b",
  m: "#475569",
  S: "#64748b",
  h: "#94a3b8",
  H: "#cbd5e1",
  w: "#f1f5f9",
  y: "#eab308",
  Y: "#fef08a",
  r: "#ef4444",
  R: "#fca5a5",
  c: "#dc2626",
  k: "#0b1120",
  a: "#f97316",
};

function bakeGolemFrame(mode = "normal") {
  const W = 36;
  const H = 36;
  const master = createGrid(W, H);
  const isCharge = mode === "charge";
  const isBroken = mode === "broken";
  const slump = isBroken ? 3 : 0;

  const legs = createGrid(W, H);
  legs.rect(11, 25 + slump, 5, 8 - slump, "m");
  legs.rect(11, 25 + slump, 2, 8 - slump, "h");
  legs.rect(10, 32, 7, 2, "s");
  legs.rect(20, 25 + slump, 5, 8 - slump, "m");
  legs.rect(20, 25 + slump, 2, 8 - slump, "S");
  legs.rect(19, 32, 7, 2, "s");
  legs.applyOutline("o");
  master.mergeFrom(legs);

  const body = createGrid(W, H);
  body.rect(10, 12 + slump, 16, 13, "S");
  body.rect(10, 12 + slump, 3, 13, "H");
  body.rect(23, 12 + slump, 3, 13, "s");
  body.rect(11, 22 + slump, 14, 3, "m");
  body.rect(16, 22 + slump, 4, 3, isBroken ? "m" : "y");
  body.rect(12, 13 + slump, 12, 3, "h");
  const coreOuter = isBroken ? "k" : isCharge ? "r" : "c";
  const coreInner = isBroken ? "s" : isCharge ? "Y" : "a";
  body.rect(15, 16 + slump, 6, 4, coreOuter);
  body.rect(16, 17 + slump, 4, 2, coreInner);
  if (isBroken) {
    body.put(13, 15 + slump, "Y");
    body.put(14, 16 + slump, "y");
    body.put(18, 20 + slump, "y");
    body.put(20, 18 + slump, "Y");
    body.put(21, 14 + slump, "y");
  }
  body.applyOutline("o");
  master.mergeFrom(body);

  const helm = createGrid(W, H);
  helm.rect(13, 6 + slump, 10, 6, "S");
  helm.rect(13, 6 + slump, 2, 6, "H");
  helm.rect(21, 6 + slump, 2, 6, "s");
  helm.rect(14, 5 + slump, 8, 1, "h");
  helm.rect(11, 4 + slump, 2, 4, "h");
  helm.put(10, 3 + slump, "w");
  helm.rect(23, 4 + slump, 2, 4, "m");
  helm.put(25, 3 + slump, "h");
  helm.rect(14, 8 + slump, 7, 2, "k");
  const eyeColor = isBroken ? "y" : isCharge ? "R" : "r";
  helm.put(15, 8 + slump, eyeColor);
  helm.put(18, 8 + slump, eyeColor);
  if (isCharge) {
    helm.put(15, 9 + slump, "r");
    helm.put(18, 9 + slump, "r");
  }
  helm.applyOutline("o");
  master.mergeFrom(helm);

  const plates = createGrid(W, H);
  const pShiftY = isBroken ? 5 : isCharge ? -1 : 0;
  plates.rect(3, 10 + pShiftY, 6, 9, "S");
  plates.rect(3, 10 + pShiftY, 2, 9, "H");
  plates.rect(4, 13 + pShiftY, 4, 2, isCharge ? "r" : isBroken ? "y" : "m");
  plates.rect(27, 10 + pShiftY, 6, 9, "m");
  plates.rect(27, 10 + pShiftY, 2, 9, "h");
  plates.rect(28, 13 + pShiftY, 4, 2, isCharge ? "r" : isBroken ? "y" : "s");
  plates.applyOutline("o");
  master.mergeFrom(plates);

  const fists = createGrid(W, H);
  const fistRaise = isCharge ? -3 : isBroken ? 3 : 0;
  fists.rect(5, 20 + fistRaise, 6, 7, "m");
  fists.rect(5, 20 + fistRaise, 2, 6, "h");
  fists.rect(6, 24 + fistRaise, 4, 2, isCharge ? "a" : "s");
  fists.rect(25, 20 + fistRaise, 6, 7, "m");
  fists.rect(25, 20 + fistRaise, 2, 6, "S");
  fists.rect(26, 24 + fistRaise, 4, 2, isCharge ? "a" : "s");
  fists.applyOutline("o");
  master.mergeFrom(fists);

  return renderGridToCanvas(master, GOLEM_PALETTE, 2);
}

function createActorState({ id, homeX, homeY, baseW, baseH, isBoss = false }) {
  return {
    id,
    homeX,
    homeY,
    baseW,
    baseH,
    isBoss,
    x: homeX,
    y: homeY,
    z: isBoss ? 0 : 6,
    scaleX: 1,
    scaleY: 1,
    lungeTimer: 0,
    lungeDuration: 0.34,
    lungeTargetX: homeX,
    lungeTargetY: homeY,
    lungeColor: "#22c55e",
    roarHold: 0,
    recoilTimer: 0,
    recoilDuration: 0.28,
    recoilOffset: 0,
    phase: isBoss ? 1.7 : 0,
  };
}

export function createActorLayer(trailBuffer = null) {
  const rayquazaIdle = [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5].map((p) => bakeRayquazaFrame(p, false));
  const rayquazaIdleWhite = rayquazaIdle.map(makeWhiteFlashCanvas);
  const rayquazaRoar = bakeRayquazaFrame(0.55, true);
  const rayquazaRoarWhite = makeWhiteFlashCanvas(rayquazaRoar);

  const golemNormal = bakeGolemFrame("normal");
  const golemCharge = bakeGolemFrame("charge");
  const golemBroken = bakeGolemFrame("broken");
  const golemNormalWhite = makeWhiteFlashCanvas(golemNormal);
  const golemChargeWhite = makeWhiteFlashCanvas(golemCharge);
  const golemBrokenWhite = makeWhiteFlashCanvas(golemBroken);

  const main = createActorState({
    id: "main",
    homeX: 152,
    homeY: 190,
    baseW: 100,
    baseH: 80,
    isBoss: false,
  });

  const boss = createActorState({
    id: "boss",
    homeX: 322,
    homeY: 138,
    baseW: 72,
    baseH: 72,
    isBoss: true,
  });

  let elapsed = 0;

  function playAttack(side, color = "#22c55e") {
    const actor = side === "boss" ? boss : main;
    const target = side === "boss" ? main : boss;

    actor.lungeDuration = side === "boss" ? 0.38 : 0.34;
    actor.lungeTimer = actor.lungeDuration;
    actor.lungeTargetX = actor.homeX + (target.homeX - actor.homeX) * 0.5;
    actor.lungeTargetY = actor.homeY + (target.homeY - actor.homeY) * 0.46;
    actor.lungeColor = color;
    actor.scaleX = 1.16;
    actor.scaleY = 0.88;
    if (!actor.isBoss) {
      actor.roarHold = color === "#facc15" ? 0.8 : 0.46;
    }

    if (trailBuffer) {
      trailBuffer.addStroke({
        x1: actor.isBoss ? actor.homeX : actor.homeX + 30,
        y1: actor.homeY - actor.baseH * (actor.isBoss ? 0.48 : 0.62),
        x2: actor.lungeTargetX + (actor.isBoss ? 0 : 18),
        y2: actor.lungeTargetY - target.baseH * 0.46,
        color,
        widthPx: side === "boss" ? 7 : 5,
        life: 0.32,
      });
    }
  }

  function playHit(side, { isBroken = false, isHeavy = false } = {}) {
    const actor = side === "boss" ? boss : main;
    actor.recoilDuration = isHeavy ? 0.34 : 0.26;
    actor.recoilTimer = actor.recoilDuration;
    actor.recoilOffset = side === "boss" ? 16 : -14;
    actor.scaleX = 0.84;
    actor.scaleY = 1.16;
    actor.z = Math.max(actor.z, isHeavy ? 10 : 7);

    if (trailBuffer) {
      const hitColor = side === "boss" ? (isBroken ? "#facc15" : "#4ade80") : "#ef4444";
      trailBuffer.addBurst({
        x: actor.homeX,
        y: actor.homeY - actor.baseH * 0.45,
        radius: isHeavy ? 22 : 15,
        color: hitColor,
        life: 0.28,
      });
    }
  }

  function resetActors() {
    for (const a of [main, boss]) {
      a.x = a.homeX;
      a.y = a.homeY;
      a.z = a.isBoss ? 0 : 6;
      a.scaleX = 1;
      a.scaleY = 1;
      a.lungeTimer = 0;
      a.roarHold = 0;
      a.recoilTimer = 0;
      a.recoilOffset = 0;
    }
    if (trailBuffer) trailBuffer.clear();
  }

  function updateActor(actor, dt, snap) {
    actor.phase += dt * (actor.isBoss ? 2.2 : 3.1);
    if (actor.roarHold > 0) actor.roarHold = Math.max(0, actor.roarHold - dt);

    const idleHover = actor.isBoss
      ? Math.max(0, Math.sin(actor.phase)) * 1.4
      : 5 + Math.sin(actor.phase) * 2.5;

    let offsetX = 0;
    let offsetY = 0;
    let jumpZ = idleHover;

    if (actor.lungeTimer > 0) {
      actor.lungeTimer = Math.max(0, actor.lungeTimer - dt);
      const t = 1 - actor.lungeTimer / actor.lungeDuration;
      const arc = Math.sin(t * Math.PI);
      offsetX += (actor.lungeTargetX - actor.homeX) * arc;
      offsetY += (actor.lungeTargetY - actor.homeY) * arc;
      jumpZ += arc * 12;

      if (trailBuffer && Math.random() < 0.72) {
        trailBuffer.addStroke({
          x1: actor.homeX + offsetX - (actor.isBoss ? 10 : -16),
          y1: actor.homeY + offsetY - actor.baseH * (actor.isBoss ? 0.45 : 0.6),
          x2: actor.homeX + offsetX,
          y2: actor.homeY + offsetY - actor.baseH * 0.48,
          color: actor.lungeColor,
          widthPx: 3,
          life: 0.16,
        });
      }
    }

    if (actor.recoilTimer > 0) {
      actor.recoilTimer = Math.max(0, actor.recoilTimer - dt);
      const rArc = Math.sin((1 - actor.recoilTimer / actor.recoilDuration) * Math.PI);
      offsetX += actor.recoilOffset * rArc;
      offsetY -= Math.abs(actor.recoilOffset) * 0.16 * rArc;
    }

    actor.x += (actor.homeX + offsetX - actor.x) * Math.min(1, dt * 18);
    actor.y += (actor.homeY + offsetY - actor.y) * Math.min(1, dt * 18);
    actor.z = actor.isBoss && snap?.boss?.isBroken ? 0 : jumpZ;

    const breathSquash = Math.sin(actor.phase) * 0.025;
    const targetScaleX = 1 - breathSquash;
    const targetScaleY = 1 + breathSquash;
    actor.scaleX += (targetScaleX - actor.scaleX) * Math.min(1, dt * 11);
    actor.scaleY += (targetScaleY - actor.scaleY) * Math.min(1, dt * 11);
  }

  function update(dt, snap) {
    elapsed += dt;
    updateActor(main, dt, snap);
    updateActor(boss, dt, snap);
  }

  function drawShadow(ctx, actor) {
    const heightFactor = clamp(1 - actor.z / 30, 0.5, 1);
    const rx = (actor.isBoss ? 30 : 38) * heightFactor;
    const ry = (actor.isBoss ? 7 : 8) * heightFactor;

    ctx.save();
    ctx.fillStyle = `rgba(3, 7, 14, ${(0.58 * heightFactor).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(Math.round(actor.x), Math.round(actor.homeY + 1), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMainAuras(ctx, drawX, drawY, drawW, drawH, unitSnap) {
    const cx = drawX + drawW * 0.5;
    const cy = drawY + drawH * 0.5;

    if (unitSnap.shield > 0) {
      const pulse = 0.5 + 0.3 * Math.sin(elapsed * 5);
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(Math.round(cx), Math.round(cy + 2), drawW * 0.52, drawH * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBossAuras(ctx, drawX, drawY, drawW, drawH, unitSnap) {
    const cx = drawX + drawW * 0.5;
    const cy = drawY + drawH * 0.5;

    if (unitSnap.isBroken) {
      ctx.save();
      for (let i = 0; i < 3; i += 1) {
        const ang = elapsed * 4 + (Math.PI * 2 * i) / 3;
        const sx = Math.round(cx + Math.cos(ang) * 18);
        const sy = Math.round(drawY + 6 + Math.sin(ang) * 5);
        ctx.fillStyle = i === 0 ? "#fef08a" : "#facc15";
        ctx.fillRect(sx - 2, sy, 5, 2);
        ctx.fillRect(sx, sy - 2, 2, 5);
      }
      ctx.restore();
    } else if (unitSnap.telegraph) {
      const pulse = 0.45 + 0.4 * Math.sin(elapsed * 9);
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(Math.round(cx), Math.round(cy + 2), drawW * 0.54, drawH * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawActor(ctx, actor, unitSnap, flashTimer) {
    const u = unitSnap || {};
    const drawW = Math.round(actor.baseW * actor.scaleX);
    const drawH = Math.round(actor.baseH * actor.scaleY);
    const drawX = Math.round(actor.x - drawW / 2);
    const drawY = Math.round(actor.y - drawH - actor.z);

    let sprite = null;
    if (actor.isBoss) {
      if (u.isBroken) sprite = flashTimer > 0 ? golemBrokenWhite : golemBroken;
      else if (u.telegraph) sprite = flashTimer > 0 ? golemChargeWhite : golemCharge;
      else sprite = flashTimer > 0 ? golemNormalWhite : golemNormal;
    } else {
      const isRoar = actor.lungeTimer > 0 || actor.roarHold > 0;
      if (isRoar) {
        sprite = flashTimer > 0 ? rayquazaRoarWhite : rayquazaRoar;
      } else {
        const frameIdx = Math.floor(elapsed * 5) % rayquazaIdle.length;
        sprite = flashTimer > 0 ? rayquazaIdleWhite[frameIdx] : rayquazaIdle[frameIdx];
      }
    }

    ctx.drawImage(sprite, drawX, drawY, drawW, drawH);

    if (actor.isBoss) drawBossAuras(ctx, drawX, drawY, drawW, drawH, u);
    else drawMainAuras(ctx, drawX, drawY, drawW, drawH, u);
  }

  function render(ctx, snap) {
    drawShadow(ctx, boss);
    drawShadow(ctx, main);
    drawActor(ctx, boss, snap?.boss, snap?.hitFlash?.boss || 0);
    drawActor(ctx, main, snap?.main, snap?.hitFlash?.main || 0);
  }

  return Object.freeze({ playAttack, playHit, resetActors, update, render });
}
