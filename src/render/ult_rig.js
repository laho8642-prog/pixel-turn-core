// Rig rồng: mảnh cắt từ assets/ray_parts.png, xếp thành chuỗi đốt bám theo đường bay.
// [x, y, rộng, cao, khớpX, khớpY, góc gốc]
const PARTS = {
  head: [0, 0, 86, 91, 24, 66, 0.23],
  open: [88, 0, 78, 95, 27, 62, 0.25],
  roar: [168, 0, 100, 100, 50, 50, 0],
  eye: [637, 0, 105, 81, 56, 52, 0],
  neck: [325, 0, 46, 57, 23, 28, -0.99],
  torso: [373, 0, 61, 55, 30, 27, 0.45],
  tail: [436, 0, 47, 39, 23, 20, -0.38],
  fin: [485, 0, 58, 42, 50, 34, 0.48],
  arm: [545, 0, 54, 59, 8, 12, 0.6],
  plate: [601, 0, 34, 52, 17, 26, 0],
};
// Từ cổ tới đuôi: [mảnh, khoảng cách khớp, cỡ]
const SEGMENTS = [ // khoảng khớp ngắn để các đốt gối lên nhau, không hở
  ["torso", 16, 0.62], ["torso", 17, 0.7], ["torso", 19, 0.8], ["torso", 22, 0.92],
  ["torso", 24, 1], ["torso", 24, 1], ["torso", 22, 0.92], ["tail", 20, 0.92],
  ["tail", 17, 0.82], ["tail", 15, 0.72], ["tail", 13, 0.62], ["fin", 12, 0.75],
];
const angleOf = (a, b) => Math.atan2(a[1] - b[1], a[0] - b[0]);

export function createRig(src = "./assets/ray_parts.png") {
  const sheet = new Image();
  sheet.onerror = () => console.error("Không nạp được", src);
  sheet.src = src;

  function part(ctx, name, x, y, angle, k) {
    const [sx, sy, w, h, ax, ay, base] = PARTS[name];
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
    const pts = [path(s0)];
    let [px, py] = pts[0];
    let acc = 0;
    for (let s = s0; pts.length <= SEGMENTS.length && s > s0 - 30; s -= 0.008) {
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
      const x = name === "fin" ? front[0] : (front[0] + back[0]) / 2;
      const y = name === "fin" ? front[1] : (front[1] + back[1]) / 2;
      if (name === "torso" && (i === 3 || i === 5)) part(ctx, "plate", x, y - 9 * k, a, k * size * 0.9);
      part(ctx, name, x, y, a, k * size);
      if (i === 3) {
        const side = Math.cos(a) < 0 ? -1 : 1;
        part(ctx, "arm", x, y + 6 * k, a + side * (0.8 + Math.sin(s0 * 6) * 0.35), k * 0.8);
      }
    }
    const angle = pts[1] ? angleOf(pts[0], pts[1]) : 0;
    part(ctx, head, pts[0][0], pts[0][1], angle, k);
    return { x: pts[0][0], y: pts[0][1], angle };
  }

  return { part, dragon };
}
