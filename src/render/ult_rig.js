// Rig rồng nâng cấp: tự bóc tách mảnh từ ./assets/ray_sheet.png (bất kể độ phân giải),
// tự dự phòng về ./assets/ray_parts.png nếu chưa upload sheet mới.

const LEGACY_PARTS = {
  head: [0, 0, 86, 91, 24, 66, 0.23],
  open: [88, 0, 78, 95, 27, 62, 0.25],
  roar: [168, 0, 100, 100, 50, 50, 0],
  neck: [325, 0, 46, 57, 23, 28, -0.94],
  torso: [373, 0, 61, 55, 30, 27, 0.5],
  tail: [436, 0, 47, 39, 23, 20, -0.46],
  fin: [485, 0, 58, 42, 50, 34, 0.46],
  arm: [545, 0, 54, 59, 8, 12, 0.6],
  plate: [601, 0, 34, 52, 17, 26, 0],
  eye: [637, 0, 105, 81, 47, 50, 0],
};

const ALIASES = {
  headLong: "head",
  headSnarl: "head",
  torsoAlt: "torso",
  tailAlt: "tail",
  backFin: "plate",
};

// Vùng tìm tâm mảnh theo tỷ lệ 0..1 của sheet mới, khớp bố cục 1798803389184.png
const SHEET_SPECS = {
  full:      { box: [0.000, 0.005, 0.248, 0.535], ax: 0.50, ay: 0.50, base: 0.00, refW: 220 },
  head:      { box: [0.242, 0.030, 0.335, 0.220], ax: 0.28, ay: 0.72, base: 0.23, refW: 86 },
  open:      { box: [0.335, 0.030, 0.436, 0.235], ax: 0.35, ay: 0.65, base: 0.25, refW: 78 },
  headLong:  { box: [0.436, 0.025, 0.572, 0.235], ax: 0.47, ay: 0.78, base: 0.30, refW: 112 },
  headSnarl: { box: [0.668, 0.025, 0.770, 0.235], ax: 0.35, ay: 0.68, base: 0.28, refW: 92 },
  roar:      { box: [0.766, 0.025, 0.896, 0.245], ax: 0.50, ay: 0.50, base: 0.00, refW: 100 },
  eye:       { box: [0.890, 0.028, 0.998, 0.125], ax: 0.45, ay: 0.62, base: 0.00, refW: 105 },
  neck:      { box: [0.300, 0.365, 0.368, 0.525], ax: 0.50, ay: 0.49, base: -0.94, refW: 46 },
  backFin:   { box: [0.742, 0.365, 0.808, 0.520], ax: 0.50, ay: 0.72, base: 0.00, refW: 48 },
  torsoAlt:  { box: [0.008, 0.525, 0.102, 0.680], ax: 0.49, ay: 0.49, base: 0.50, refW: 61 },
  torso:     { box: [0.100, 0.525, 0.195, 0.680], ax: 0.49, ay: 0.49, base: 0.50, refW: 61 },
  plate:     { box: [0.655, 0.525, 0.722, 0.680], ax: 0.50, ay: 0.50, base: 0.00, refW: 34 },
  tail:      { box: [0.008, 0.685, 0.088, 0.840], ax: 0.49, ay: 0.51, base: -0.32, refW: 47 },
  tailAlt:   { box: [0.086, 0.685, 0.162, 0.840], ax: 0.49, ay: 0.51, base: -0.22, refW: 50 },
  fin:       { box: [0.655, 0.685, 0.758, 0.840], ax: 0.86, ay: 0.81, base: 0.46, refW: 58 },
  arm:       { box: [0.055, 0.865, 0.185, 0.995], ax: 0.16, ay: 0.22, base: 0.55, refW: 54 },
};

// Từ cổ tới đuôi: [mảnh, khoảng cách khớp, cỡ]
const SEGMENTS = [
  ["neck", 13, 0.80],
  ["torso", 14, 0.76],
  ["torsoAlt", 16, 0.86],
  ["torso", 17, 0.95],
  ["torsoAlt", 18, 1.02],
  ["torso", 19, 1.04],
  ["torsoAlt", 18, 0.97],
  ["torso", 17, 0.90],
  ["tail", 15, 0.88],
  ["tailAlt", 14, 0.80],
  ["tail", 12, 0.72],
  ["tailAlt", 11, 0.62],
  ["fin", 10, 0.80],
];

const angleOf = (a, b) => Math.atan2(a[1] - b[1], a[0] - b[0]);

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
}

function stripOuterSolidBg(ctx, cw, ch, bg) {
  const img = ctx.getImageData(0, 0, cw, ch);
  const d = img.data;
  const total = cw * ch;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBg = (p) => {
    const o = p * 4;
    if (d[o + 3] < 24) return true;
    return Math.abs(d[o] - bg[0]) + Math.abs(d[o + 1] - bg[1]) + Math.abs(d[o + 2] - bg[2]) <= 68;
  };

  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= cw || y >= ch) return;
    const p = y * cw + x;
    if (visited[p] || !isBg(p)) return;
    visited[p] = 1;
    queue[tail++] = p;
  };

  for (let x = 0; x < cw; x += 1) {
    push(x, 0);
    push(x, ch - 1);
  }
  for (let y = 1; y < ch - 1; y += 1) {
    push(0, y);
    push(cw - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    d[p * 4 + 3] = 0;
    const x = p % cw;
    const y = (p / cw) | 0;
    push(x - 1, y);
    push(x + 1, y);
    push(x, y - 1);
    push(x, y + 1);
  }
  ctx.putImageData(img, 0, 0);
}

function buildSilhouette(srcCanvas, r = 6, g = 46, b = 36) {
  const cw = srcCanvas.width;
  const ch = srcCanvas.height;
  const c = makeCanvas(cw, ch);
  const ctx = c.getContext("2d");
  ctx.drawImage(srcCanvas, 0, 0);
  const img = ctx.getImageData(0, 0, cw, ch);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] > 32) {
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function extractSheet(sheet) {
  try {
    const natW = sheet.naturalWidth;
    const natH = sheet.naturalHeight;
    if (!natW || !natH) return null;

    const scanScale = Math.min(1, 1024 / natW);
    const sw = Math.max(1, Math.round(natW * scanScale));
    const sh = Math.max(1, Math.round(natH * scanScale));
    const scanCanvas = makeCanvas(sw, sh);
    const sctx = scanCanvas.getContext("2d", { willReadFrequently: true });
    sctx.drawImage(sheet, 0, 0, sw, sh);
    const { data: d } = sctx.getImageData(0, 0, sw, sh);

    const cIdx = [
      0,
      (sw - 1) * 4,
      (sh - 1) * sw * 4,
      ((sh - 1) * sw + (sw - 1)) * 4,
    ];
    const avgAlpha = (d[cIdx[0] + 3] + d[cIdx[1] + 3] + d[cIdx[2] + 3] + d[cIdx[3] + 3]) / 4;
    const isSolid = avgAlpha >= 140;
    const bg = [d[0], d[1], d[2]];

    const isFg = (p) => {
      const o = p * 4;
      if (!isSolid) return d[o + 3] > 28;
      if (d[o + 3] < 28) return false;
      return Math.abs(d[o] - bg[0]) + Math.abs(d[o + 1] - bg[1]) + Math.abs(d[o + 2] - bg[2]) > 48;
    };

    const total = sw * sh;
    const visited = new Uint8Array(total);
    const queue = new Int32Array(total);
    const comps = [];

    for (let start = 0; start < total; start += 1) {
      if (visited[start] || !isFg(start)) continue;
      let head = 0;
      let tail = 0;
      visited[start] = 1;
      queue[tail++] = start;

      let x0 = sw, y0 = sh, x1 = 0, y1 = 0;
      let count = 0, colored = 0, sumX = 0, sumY = 0;

      while (head < tail) {
        const p = queue[head++];
        const x = p % sw;
        const y = (p / sw) | 0;
        const o = p * 4;
        const r = d[o], g = d[o + 1], b = d[o + 2];

        count += 1;
        sumX += x;
        sumY += y;
        if (Math.max(r, g, b) - Math.min(r, g, b) > 26 || r + g + b > 480) colored += 1;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;

        for (let dy = -1; dy <= 1; dy += 1) {
          const ny = y + dy;
          if (ny < 0 || ny >= sh) continue;
          const row = ny * sw;
          for (let dx = -1; dx <= 1; dx += 1) {
            const nx = x + dx;
            if (nx < 0 || nx >= sw) continue;
            const np = row + nx;
            if (!visited[np] && isFg(np)) {
              visited[np] = 1;
              queue[tail++] = np;
            }
          }
        }
      }

      if (count >= 16 && colored >= 8 && colored / count >= 0.12) {
        comps.push({
          x0, y0, x1, y1, count,
          nx: sumX / count / sw,
          ny: sumY / count / sh,
        });
      }
    }

    const inv = 1 / scanScale;
    const pad = isSolid ? 0 : 1;
    const sprites = {};
    let foundCount = 0;

    for (const [name, spec] of Object.entries(SHEET_SPECS)) {
      const [rx0, ry0, rx1, ry1] = spec.box;
      let best = null;
      for (const c of comps) {
        if (c.nx >= rx0 && c.nx <= rx1 && c.ny >= ry0 && c.ny <= ry1) {
          if (!best || c.count > best.count) best = c;
        }
      }
      if (!best) continue;

      const sx = Math.max(0, Math.floor(best.x0 * inv) - pad);
      const sy = Math.max(0, Math.floor(best.y0 * inv) - pad);
      const ex = Math.min(natW, Math.ceil((best.x1 + 1) * inv) + pad);
      const ey = Math.min(natH, Math.ceil((best.y1 + 1) * inv) + pad);
      const cw = Math.max(1, ex - sx);
      const ch = Math.max(1, ey - sy);

      const canvas = makeCanvas(cw, ch);
      const ctx = canvas.getContext("2d");
      ctx.drawImage(sheet, sx, sy, cw, ch, 0, 0, cw, ch);
      if (isSolid) stripOuterSolidBg(ctx, cw, ch, bg);

      sprites[name] = {
        canvas,
        sil: name === "full" ? buildSilhouette(canvas, 8, 56, 42) : null,
        w: cw,
        h: ch,
        ax: spec.ax,
        ay: spec.ay,
        base: spec.base,
        refW: spec.refW,
      };
      foundCount += 1;
    }

    return foundCount >= 6 ? sprites : null;
  } catch (err) {
    console.warn("Bỏ qua ray_sheet.png, dùng bản dự phòng:", err);
    return null;
  }
}

export function createRig(
  src = "./assets/ray_sheet.png",
  fallbackSrc = "./assets/ray_parts.png"
) {
  let mode = "loading";
  let sprites = null;
  const sheet = new Image();
  const legacy = new Image();

  function startLegacy() {
    if (mode === "legacy" || mode === "sheet") return;
    legacy.onload = () => {
      if (mode !== "sheet") mode = "legacy";
    };
    legacy.onerror = () => console.error("Không nạp được", fallbackSrc);
    legacy.src = fallbackSrc;
  }

  sheet.onload = () => {
    const parsed = extractSheet(sheet);
    if (parsed) {
      sprites = parsed;
      mode = "sheet";
    } else {
      startLegacy();
    }
  };
  sheet.onerror = () => startLegacy();
  sheet.src = src;

  function resolveSheet(name) {
    if (!sprites) return null;
    return sprites[name] || sprites[ALIASES[name]] || sprites.head || null;
  }

  function resolveLegacy(name) {
    return LEGACY_PARTS[name] || LEGACY_PARTS[ALIASES[name]] || LEGACY_PARTS.head;
  }

  function localToWorld(name, x, y, angle, k, relX, relY) {
    let dx = 0;
    let dy = 0;
    let base = 0;
    if (mode === "sheet") {
      const spr = resolveSheet(name);
      if (!spr) return [x, y];
      const unit = spr.refW / spr.w;
      dx = (relX - spr.ax) * spr.w * unit * k;
      dy = (relY - spr.ay) * spr.h * unit * k;
      base = spr.base;
    } else if (mode === "legacy") {
      const [, , w, h, ax, ay, b] = resolveLegacy(name);
      dx = (relX * w - ax) * k;
      dy = (relY * h - ay) * k;
      base = b;
    } else {
      return [x, y];
    }
    const cb = Math.cos(-base);
    const sb = Math.sin(-base);
    const rx = dx * cb - dy * sb;
    const ry = (dx * sb + dy * cb) * (Math.cos(angle) < 0 ? -1 : 1);
    const ca = Math.cos(angle);
    const sa = Math.sin(angle);
    return [x + rx * ca - ry * sa, y + rx * sa + ry * ca];
  }

  function part(ctx, name, x, y, angle, k) {
    if (mode === "loading" || k <= 0) return;
    if (mode === "sheet") {
      const spr = resolveSheet(name);
      if (!spr) return;
      const unit = spr.refW / spr.w;
      const drawW = spr.w * unit * k;
      const drawH = spr.h * unit * k;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(angle);
      if (Math.cos(angle) < 0) ctx.scale(1, -1);
      ctx.rotate(-spr.base);
      ctx.drawImage(spr.canvas, -spr.ax * drawW, -spr.ay * drawH, drawW, drawH);
      ctx.restore();
      return;
    }
    if (!legacy.complete || !legacy.naturalWidth) return;
    const [sx, sy, w, h, ax, ay, base] = resolveLegacy(name);
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    if (Math.cos(angle) < 0) ctx.scale(1, -1);
    ctx.rotate(-base);
    ctx.drawImage(legacy, sx, sy, w, h, -ax * k, -ay * k, w * k, h * k);
    ctx.restore();
  }

  function drawFull(ctx, x, y, targetH, silhouette = false) {
    if (mode !== "sheet" || !sprites?.full) return false;
    const spr = sprites.full;
    const img = silhouette && spr.sil ? spr.sil : spr.canvas;
    const scale = targetH / spr.h;
    const drawW = spr.w * scale;
    const drawH = spr.h * scale;
    ctx.drawImage(img, Math.round(x - drawW / 2), Math.round(y - drawH / 2), drawW, drawH);
    return true;
  }

  function dragon(ctx, path, s0, k, head = "head") {
    const start = path(s0);
    if (k <= 0) {
      return { x: start[0], y: start[1], angle: 0, mouthX: start[0], mouthY: start[1] };
    }

    const pts = [start];
    let [px, py] = start;
    let acc = 0;

    for (let s = s0; pts.length <= SEGMENTS.length && s > s0 - 40; s -= 0.005) {
      const [x, y] = path(s);
      acc += Math.hypot(x - px, y - py);
      px = x;
      py = y;
      if (acc >= SEGMENTS[pts.length - 1][1] * k) {
        pts.push([x, y]);
        acc = 0;
      }
    }

    for (let i = pts.length - 2; i >= 0; i -= 1) {
      const [front, back] = [pts[i], pts[i + 1]];
      const [name, , size] = SEGMENTS[i];
      const a = angleOf(front, back);
      const upSign = Math.cos(a) < 0 ? -1 : 1;
      const backX = Math.sin(a) * upSign;
      const backY = -Math.cos(a) * upSign;
      const x = name === "fin" ? front[0] : (front[0] + back[0]) / 2;
      const y = name === "fin" ? front[1] : (front[1] + back[1]) / 2;

      if (mode === "sheet" && sprites?.backFin && (i === 2 || i === 7)) {
        part(
          ctx,
          "backFin",
          x + backX * 5 * k * size,
          y + backY * 5 * k * size,
          a,
          k * size * 0.72
        );
      }

      if ((name === "torso" || name === "torsoAlt") && (i === 4 || i === 6)) {
        part(
          ctx,
          "plate",
          x + backX * 7 * k * size,
          y + backY * 7 * k * size,
          a,
          k * size * 0.88
        );
      }

      part(ctx, name, x, y, a, k * size);

      if (i === 3) {
        part(
          ctx,
          "arm",
          x - backX * 5 * k * size,
          y - backY * 5 * k * size,
          a + upSign * (0.75 + Math.sin(s0 * 6) * 0.32),
          k * 0.82
        );
      }
    }

    const angle = pts[1] ? angleOf(pts[0], pts[1]) : 0;
    part(ctx, head, pts[0][0], pts[0][1], angle, k);

    const [mouthX, mouthY] =
      head === "open"
        ? localToWorld("open", pts[0][0], pts[0][1], angle, k, 1.04, 0.76)
        : localToWorld(head, pts[0][0], pts[0][1], angle, k, 0.86, 0.78);

    return { x: pts[0][0], y: pts[0][1], angle, mouthX, mouthY };
  }

  return {
    part,
    drawFull,
    dragon,
    isSheet: () => mode === "sheet",
  };
}
