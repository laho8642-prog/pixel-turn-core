// Rig rồng v3: lọc pixel theo đúng từng mảnh (loại mảnh đỏ thừa cạnh mắt),
// khóa đúng HEAD #6 há miệng gầm và HEAD #4 nằm ngang theo tỷ lệ ảnh,
// giữ viền đen pixel sắc nét và ghép thân liền mạch bằng 1 kiểu đốt chuẩn.

const LEGACY_PARTS = {
  head: [0, 0, 86, 91, 24, 66, 0.23],
  headSide: [0, 0, 86, 91, 24, 66, 0.23],
  open: [88, 0, 78, 95, 27, 62, 0.25],
  roar: [168, 0, 100, 100, 50, 50, 0],
  torso: [373, 0, 61, 55, 30, 27, 0.56],
  fin: [485, 0, 58, 42, 50, 34, 0.52],
  arm: [545, 0, 54, 59, 8, 12, 0.6],
  plate: [601, 0, 34, 52, 17, 26, 0],
  eye: [637, 0, 105, 81, 47, 50, 0],
};

// Miệng tương đối (relX, relY) để gắn cầu tụ lực và sóng xung kích đúng hàm
const MOUTH_ANCHOR = {
  open: [0.95, 0.74],
  roar: [0.68, 0.73],
  headSide: [0.88, 0.72],
  head: [0.80, 0.76],
};

// Từ cổ tới đuôi: [mảnh, khoảng khớp, cỡ] - 1 kiểu đốt torso[0] chuẩn thuôn dần
const SEGMENTS = [
  ["torso", 12, 0.78],
  ["torso", 14, 0.86],
  ["torso", 15, 0.92],
  ["torso", 16, 0.94],
  ["torso", 16, 0.90],
  ["torso", 15, 0.83],
  ["torso", 14, 0.74],
  ["torso", 12, 0.64],
  ["torso", 11, 0.54],
  ["torso", 10, 0.45],
  ["torso", 9, 0.37],
  ["fin", 8, 0.76],
];

const angleOf = (a, b) => Math.atan2(a[1] - b[1], a[0] - b[0]);

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, w);
  c.height = Math.max(1, h);
  return c;
}

function buildTint(srcCanvas, r, g, b) {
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

function detectYellowPupil(canvas) {
  const cw = canvas.width;
  const ch = canvas.height;
  const d = canvas
    .getContext("2d", { willReadFrequently: true })
    .getImageData(0, 0, cw, ch).data;
  let sx = 0,
    sy = 0,
    cnt = 0;
  for (let y = 0; y < ch; y += 1) {
    for (let x = 0; x < cw; x += 1) {
      const o = (y * cw + x) * 4;
      if (
        d[o + 3] > 128 &&
        d[o] > 175 &&
        d[o + 1] > 140 &&
        d[o + 2] < 115 &&
        d[o] - d[o + 2] > 85
      ) {
        sx += x;
        sy += y;
        cnt += 1;
      }
    }
  }
  if (cnt >= 4) return [sx / cnt / cw, sy / cnt / ch];
  return [0.45, 0.58];
}

function cropMasked(sheet, comp, natW, natH, scanScale, sw, sh, labels, isSolid) {
  const inv = 1 / scanScale;
  const pad = isSolid ? 1 : 0;
  const sx = Math.max(0, Math.floor(comp.x0 * inv) - pad);
  const sy = Math.max(0, Math.floor(comp.y0 * inv) - pad);
  const ex = Math.min(natW, Math.ceil((comp.x1 + 1) * inv) + pad);
  const ey = Math.min(natH, Math.ceil((comp.y1 + 1) * inv) + pad);
  const cw = Math.max(1, ex - sx);
  const ch = Math.max(1, ey - sy);

  const canvas = makeCanvas(cw, ch);
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  ctx.drawImage(sheet, sx, sy, cw, ch, 0, 0, cw, ch);

  const img = ctx.getImageData(0, 0, cw, ch);
  const d = img.data;
  const id = comp.id;

  // Chỉ giữ pixel thuộc đúng mảnh này (loại sạch mảnh đỏ hàng xóm lọt vào khung)
  // và giữ lại viền tối sát cạnh mảnh để nổi rõ trên nền trời sáng.
  for (let y = 0; y < ch; y += 1) {
    const my = Math.min(sh - 1, Math.floor((sy + y) * scanScale));
    const rowOff = my * sw;
    for (let x = 0; x < cw; x += 1) {
      const mx = Math.min(sw - 1, Math.floor((sx + x) * scanScale));
      const o = (y * cw + x) * 4;
      const mp = rowOff + mx;
      if (labels[mp] === id) continue;

      if (isSolid) {
        const lum = Math.max(d[o], d[o + 1], d[o + 2]);
        const touchesSprite =
          (mx > 0 && labels[mp - 1] === id) ||
          (mx + 1 < sw && labels[mp + 1] === id) ||
          (my > 0 && labels[mp - sw] === id) ||
          (my + 1 < sh && labels[mp + sw] === id);
        if (touchesSprite && lum <= 72 && d[o + 3] > 28) continue;
      }
      d[o + 3] = 0;
    }
  }
  ctx.putImageData(img, 0, 0);
  return { canvas, w: cw, h: ch };
}

function pickLargest(comps, pred) {
  let best = null;
  for (const c of comps) {
    if (pred(c) && (!best || c.count > best.count)) best = c;
  }
  return best;
}

function extractSheet(sheet) {
  try {
    const natW = sheet.naturalWidth;
    const natH = sheet.naturalHeight;
    if (!natW || !natH) return null;

    const scanScale = Math.min(1, 1300 / natW);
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
    const avgAlpha =
      (d[cIdx[0] + 3] + d[cIdx[1] + 3] + d[cIdx[2] + 3] + d[cIdx[3] + 3]) / 4;
    const isSolid = avgAlpha >= 140;
    const bg = [d[0], d[1], d[2]];

    const isFg = (p) => {
      const o = p * 4;
      if (!isSolid) return d[o + 3] > 28;
      if (d[o + 3] < 28) return false;
      return (
        Math.abs(d[o] - bg[0]) +
          Math.abs(d[o + 1] - bg[1]) +
          Math.abs(d[o + 2] - bg[2]) >
        42
      );
    };

    const total = sw * sh;
    const labels = new Int32Array(total);
    const queue = new Int32Array(total);
    const comps = [];
    let nextId = 1;

    for (let start = 0; start < total; start += 1) {
      if (labels[start] || !isFg(start)) continue;
      const id = nextId++;
      let head = 0;
      let tail = 0;
      labels[start] = id;
      queue[tail++] = start;

      let x0 = sw,
        y0 = sh,
        x1 = 0,
        y1 = 0;
      let count = 0,
        colored = 0,
        sumX = 0,
        sumY = 0;

      while (head < tail) {
        const p = queue[head++];
        const x = p % sw;
        const y = (p / sw) | 0;
        const o = p * 4;
        const r = d[o],
          g = d[o + 1],
          b = d[o + 2];

        count += 1;
        sumX += x;
        sumY += y;
        if (Math.max(r, g, b) - Math.min(r, g, b) > 26 || r + g + b > 480) {
          colored += 1;
        }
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
            if (!labels[np] && isFg(np)) {
              labels[np] = id;
              queue[tail++] = np;
            }
          }
        }
      }

      if (count >= Math.max(20, total * 0.00004) && colored >= 8 && colored / count >= 0.14) {
        comps.push({
          id,
          x0,
          y0,
          x1,
          y1,
          count,
          nx: sumX / count / sw,
          ny: sumY / count / sh,
        });
      }
    }

    const sprites = {};
    const save = (name, comp, ax, ay, base, refW, opts = {}) => {
      if (!comp) return null;
      const { canvas, w, h } = cropMasked(
        sheet,
        comp,
        natW,
        natH,
        scanScale,
        sw,
        sh,
        labels,
        isSolid
      );
      let finalAx = ax;
      let finalAy = ay;
      if (opts.autoPupil) {
        [finalAx, finalAy] = detectYellowPupil(canvas);
      }
      const spr = {
        canvas,
        sil: opts.sil ? buildTint(canvas, 8, 56, 42) : null,
        tint: null,
        w,
        h,
        ax: finalAx,
        ay: finalAy,
        base,
        refW,
      };
      sprites[name] = spr;
      return spr;
    };

    // 1. Toàn thân bên trái
    const fullComp = pickLargest(comps, (c) => c.nx < 0.25 && c.ny < 0.54);
    save("full", fullComp, 0.5, 0.5, 0, 220, { sil: true });

    // 2. Hàng 6 đầu (HEAD VARIATIONS) lọc theo vùng + kích thước tỷ lệ ảnh
    const minHeadArea = total * 0.0006;
    const headRow = comps
      .filter(
        (c) =>
          c.nx >= 0.24 &&
          c.nx <= 0.895 &&
          c.ny >= 0.025 &&
          c.ny <= 0.255 &&
          c.count >= minHeadArea
      )
      .sort((a, b) => a.nx - b.nx);

    const headComp =
      pickLargest(headRow, (c) => c.nx >= 0.24 && c.nx < 0.34) || headRow[0];
    const openComp =
      pickLargest(headRow, (c) => c.nx >= 0.34 && c.nx < 0.44) || headRow[1];
    const sideComp =
      pickLargest(headRow, (c) => c.nx >= 0.565 && c.nx < 0.675) ||
      headRow[3] ||
      headComp;
    const roarComp =
      pickLargest(headRow, (c) => c.nx >= 0.755 && c.nx <= 0.895) ||
      headRow[headRow.length - 1] ||
      openComp;

    save("head", headComp, 0.30, 0.72, 0.24, 86);
    save("open", openComp, 0.32, 0.68, 0.25, 80);
    save("headSide", sideComp, 0.34, 0.68, 0.24, 92);
    save("roar", roarComp, 0.50, 0.50, 0.0, 112);

    if (!sprites.roar && sprites.open) sprites.roar = sprites.open;
    if (!sprites.headSide && sprites.head) sprites.headSide = sprites.head;

    // 3. Mảnh mắt/mõm JAW PARTS #1 (tự bắt đúng tâm con ngươi vàng)
    const eyeComp = pickLargest(
      comps,
      (c) => c.nx >= 0.89 && c.ny >= 0.015 && c.ny <= 0.145
    );
    save("eye", eyeComp, 0.45, 0.58, 0.0, 105, { autoPupil: true });

    // 4. Đốt thân chuẩn nhất (TORSO #1)
    const torsoRow = comps
      .filter(
        (c) =>
          c.nx >= 0.005 &&
          c.nx <= 0.64 &&
          c.ny >= 0.525 &&
          c.ny <= 0.68 &&
          c.count >= total * 0.00025
      )
      .sort((a, b) => a.nx - b.nx);
    save("torso", torsoRow[0], 0.50, 0.50, 0.60, 60);

    // 5. Vây lưng nhỏ gọn (SIDE FINS #1)
    const plateRow = comps
      .filter(
        (c) =>
          c.nx >= 0.65 &&
          c.nx <= 0.99 &&
          c.ny >= 0.52 &&
          c.ny <= 0.685 &&
          c.count >= total * 0.00012
      )
      .sort((a, b) => a.nx - b.nx);
    save("plate", plateRow[0], 0.50, 0.52, 0.0, 32);

    // 6. Vây đuôi (TAIL FINS #1)
    const finRow = comps
      .filter(
        (c) =>
          c.nx >= 0.65 &&
          c.nx <= 0.99 &&
          c.ny >= 0.68 &&
          c.ny <= 0.845 &&
          c.count >= total * 0.00012
      )
      .sort((a, b) => a.nx - b.nx);
    save("fin", finRow[0], 0.84, 0.78, 0.56, 58);

    // 7. Tay/vuốt (ARMS LEFT)
    const armComp = pickLargest(
      comps,
      (c) => c.nx >= 0.04 && c.nx <= 0.21 && c.ny >= 0.85 && c.ny <= 0.995
    );
    save("arm", armComp, 0.16, 0.22, 0.65, 52);

    if (!sprites.torso || Object.keys(sprites).length < 5) return null;
    return sprites;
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
    return sprites[name] || sprites.headSide || sprites.head || null;
  }

  function resolveLegacy(name) {
    return LEGACY_PARTS[name] || LEGACY_PARTS.head;
  }

  function mouthOf(name, x, y, angle, k) {
    const [relX, relY] = MOUTH_ANCHOR[name] || [0.85, 0.72];
    let dx = 0,
      dy = 0,
      base = 0;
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

  function part(ctx, name, x, y, angle, k, useTint = false) {
    if (mode === "loading" || k <= 0) return;
    if (mode === "sheet") {
      const spr = resolveSheet(name);
      if (!spr) return;
      if (useTint && !spr.tint) spr.tint = buildTint(spr.canvas, 74, 222, 128);
      const img = useTint ? spr.tint : spr.canvas;
      const unit = spr.refW / spr.w;
      const drawW = spr.w * unit * k;
      const drawH = spr.h * unit * k;
      ctx.save();
      ctx.translate(Math.round(x), Math.round(y));
      ctx.rotate(angle);
      if (Math.cos(angle) < 0) ctx.scale(1, -1);
      ctx.rotate(-spr.base);
      ctx.drawImage(img, -spr.ax * drawW, -spr.ay * drawH, drawW, drawH);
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
    ctx.drawImage(
      img,
      Math.round(x - drawW / 2),
      Math.round(y - drawH / 2),
      drawW,
      drawH
    );
    return true;
  }

  function dragon(ctx, path, s0, k, head = "headSide", opts = {}) {
    const start = path(s0);
    if (k <= 0) {
      return {
        x: start[0],
        y: start[1],
        angle: 0,
        mouthX: start[0],
        mouthY: start[1],
      };
    }
    const useTint = Boolean(opts.tint);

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

    // Lõi liền mạch dưới thân để tuyệt đối không hở khe ở khúc cua
    if (!useTint && pts.length > 2) {
      ctx.save();
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (let i = pts.length - 2; i >= 0; i -= 1) {
        const size = SEGMENTS[i][2];
        if (SEGMENTS[i][0] === "fin") continue;
        ctx.strokeStyle = "#042117";
        ctx.lineWidth = Math.max(2, 22 * size * k);
        ctx.beginPath();
        ctx.moveTo(pts[i][0], pts[i][1]);
        ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
        ctx.stroke();

        ctx.strokeStyle = "#197e59";
        ctx.lineWidth = Math.max(1, 15 * size * k);
        ctx.beginPath();
        ctx.moveTo(pts[i][0], pts[i][1]);
        ctx.lineTo(pts[i + 1][0], pts[i + 1][1]);
        ctx.stroke();
      }
      ctx.restore();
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

      // Vây lưng thu gọn, ôm sát thân thay vì phình rời
      if (!useTint && name === "torso" && (i === 2 || i === 5)) {
        part(
          ctx,
          "plate",
          x + backX * 2.5 * k * size,
          y + backY * 2.5 * k * size,
          a,
          k * size * 0.52
        );
      }

      part(ctx, name, x, y, a, k * size, useTint);

      // Cặp tay/vuốt gọn sát ngay sau cổ (i = 1)
      if (!useTint && i === 1) {
        part(
          ctx,
          "arm",
          x - backX * 2.5 * k * size,
          y - backY * 2.5 * k * size,
          a + upSign * (0.55 + Math.sin(s0 * 5) * 0.16),
          k * 0.55
        );
      }
    }

    const angle = pts[1] ? angleOf(pts[0], pts[1]) : 0;
    part(ctx, head, pts[0][0], pts[0][1], angle, k, useTint);
    const [mouthX, mouthY] = mouthOf(head, pts[0][0], pts[0][1], angle, k);

    return { x: pts[0][0], y: pts[0][1], angle, mouthX, mouthY };
  }

  return {
    part,
    drawFull,
    dragon,
    mouthOf,
    isSheet: () => mode === "sheet",
  };
}
