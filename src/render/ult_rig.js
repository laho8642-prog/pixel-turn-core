// Rig rồng: mảnh cắt từ assets/ray_parts.png, xếp thành chuỗi đốt bám theo đường bay.
// [x, y, rộng, cao, khớpX, khớpY, góc gốc]
const PARTS = {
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

// Từ cổ tới đuôi: [mảnh, khoảng cách khớp, cỡ]
const SEGMENTS = [
  ["neck", 13, 0.8],
  ["torso", 14, 0.76],
  ["torso", 16, 0.86],
  ["torso", 17, 0.94],
  ["torso", 18, 1.0],
  ["torso", 19, 1.02],
  ["torso", 18, 0.96],
  ["torso", 17, 0.9],
  ["tail", 15, 0.88],
  ["tail", 14, 0.8],
  ["tail", 12, 0.72],
  ["tail", 11, 0.62],
  ["fin", 10, 0.78],
];

const angleOf = (a, b) => Math.atan2(a[1] - b[1], a[0] - b[0]);

function localToWorld(name, x, y, angle, k, px, py) {
  const [, , , , ax, ay, base] = PARTS[name];
  const dx = (px - ax) * k;
  const dy = (py - ay) * k;
  const cb = Math.cos(-base);
  const sb = Math.sin(-base);
  const rx = dx * cb - dy * sb;
  const ry = (dx * sb + dy * cb) * (Math.cos(angle) < 0 ? -1 : 1);
  const ca = Math.cos(angle);
  const sa = Math.sin(angle);
  return [x + rx * ca - ry * sa, y + rx * sa + ry * ca];
}

export function createRig(src = "./assets/ray_parts.png") {
  const sheet = new Image();
  sheet.onerror = () => console.error("Không nạp được", src);
  sheet.src = src;

  function part(ctx, name, x, y, angle, k) {
    if (!sheet.complete || !sheet.naturalWidth) return;
    const spec = PARTS[name];
    if (!spec) return;
    const [sx, sy, w, h, ax, ay, base] = spec;
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(angle);
    if (Math.cos(angle) < 0) ctx.scale(1, -1); // bay sang trái vẫn không lộn bụng
    ctx.rotate(-base);
    ctx.drawImage(sheet, sx, sy, w, h, -ax * k, -ay * k, w * k, h * k);
    ctx.restore();
  }

  // path(s) -> [x, y]; đầu ở path(s0), thân đi lại đúng đường đầu vừa qua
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

      if (name === "torso" && (i === 4 || i === 6)) {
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
        ? localToWorld("open", pts[0][0], pts[0][1], angle, k, 81, 72)
        : localToWorld(head, pts[0][0], pts[0][1], angle, k, 74, 72);

    return { x: pts[0][0], y: pts[0][1], angle, mouthX, mouthY };
  }

  return { part, dragon };
}
