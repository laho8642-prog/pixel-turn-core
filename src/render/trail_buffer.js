export function createTrailBuffer(width = 480, height = 270) {
  const buffer = document.createElement("canvas");
  buffer.width = width;
  buffer.height = height;

  const ctx = buffer.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const strokes = [];

  function addStroke({ x1, y1, x2, y2, color = "#fb923c", widthPx = 4, life = 0.24 }) {
    strokes.push({
      x1,
      y1,
      x2,
      y2,
      color,
      widthPx,
      life,
      maxLife: Math.max(0.01, life),
    });
  }

  function addBurst({ x, y, radius = 14, color = "#facc15", life = 0.22 }) {
    strokes.push({
      kind: "ring",
      x,
      y,
      radius,
      color,
      life,
      maxLife: Math.max(0.01, life),
    });
  }

  function update(dt) {
    // Làm tan buffer cũ theo alpha để tạo dư ảnh mượt trên nền tối
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    const fadeAlpha = Math.min(0.65, Math.max(0.12, dt * 5.2));
    ctx.fillStyle = `rgba(0, 0, 0, ${fadeAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    for (let i = strokes.length - 1; i >= 0; i -= 1) {
      const s = strokes[i];
      s.life -= dt;
      if (s.life <= 0) {
        strokes.splice(i, 1);
        continue;
      }

      const ratio = s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ratio));
      ctx.strokeStyle = s.color;
      ctx.lineCap = "round";

      if (s.kind === "ring") {
        const curR = Math.max(2, radiusGrow(s.radius, ratio));
        ctx.lineWidth = Math.max(1, Math.round(3 * ratio));
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, curR * 1.4, curR * 0.55, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.lineWidth = Math.max(1, s.widthPx * ratio);
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function radiusGrow(baseR, ratio) {
    return baseR * (1.45 - ratio * 0.75);
  }

  function render(targetCtx) {
    targetCtx.drawImage(buffer, 0, 0);
  }

  function clear() {
    strokes.length = 0;
    ctx.clearRect(0, 0, width, height);
  }

  return Object.freeze({ addStroke, addBurst, update, render, clear });
}
