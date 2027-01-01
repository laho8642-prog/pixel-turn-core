const MAX_ITEMS = 64;

export function createTrailBuffer(width = 480, height = 270) {
  const buffer = document.createElement("canvas");
  buffer.width = width;
  buffer.height = height;

  const ctx = buffer.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  const items = [];

  function pushItem(item) {
    if (items.length >= MAX_ITEMS) items.shift();
    items.push(item);
  }

  function addStroke({ x1, y1, x2, y2, color = "#fb923c", widthPx = 4, life = 0.24 }) {
    pushItem({
      kind: "stroke",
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
    pushItem({
      kind: "ring",
      x,
      y,
      radius,
      color,
      life,
      maxLife: Math.max(0.01, life),
    });
    const count = radius >= 20 ? 10 : 6;
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = (radius >= 20 ? 64 : 44) + Math.random() * 34;
      addSpark({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 14,
        color: i % 2 === 0 ? "#fef08a" : color,
        size: i % 3 === 0 ? 3 : 2,
        life: 0.22 + Math.random() * 0.14,
      });
    }
  }

  function addSpark({ x, y, vx = 0, vy = -20, color = "#fde047", size = 2, life = 0.28 }) {
    pushItem({
      kind: "spark",
      x,
      y,
      vx,
      vy,
      color,
      size,
      life,
      maxLife: Math.max(0.01, life),
    });
  }

  function radiusGrow(baseR, ratio) {
    return baseR * (1.45 - ratio * 0.72);
  }

  function update(dt) {
    ctx.save();
    ctx.globalCompositeOperation = "destination-out";
    const fadeAlpha = Math.min(0.62, Math.max(0.14, dt * 5.8));
    ctx.fillStyle = `rgba(0, 0, 0, ${fadeAlpha.toFixed(3)})`;
    ctx.fillRect(0, 0, width, height);
    ctx.restore();

    for (let i = items.length - 1; i >= 0; i -= 1) {
      const s = items[i];
      s.life -= dt;
      if (s.life <= 0) {
        items.splice(i, 1);
        continue;
      }

      const ratio = s.life / s.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, Math.min(1, ratio));

      if (s.kind === "ring") {
        const curR = Math.max(2, radiusGrow(s.radius, ratio));
        ctx.strokeStyle = s.color;
        ctx.lineWidth = Math.max(1, Math.round(3 * ratio));
        ctx.beginPath();
        ctx.ellipse(Math.round(s.x), Math.round(s.y), curR * 1.38, curR * 0.56, 0, 0, Math.PI * 2);
        ctx.stroke();
      } else if (s.kind === "spark") {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        s.vy += 120 * dt;
        const sz = Math.max(1, Math.round(s.size * (0.4 + 0.6 * ratio)));
        ctx.fillStyle = s.color;
        ctx.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
      } else {
        ctx.lineCap = "round";
        ctx.strokeStyle = s.color;
        ctx.lineWidth = Math.max(1, s.widthPx * ratio);
        ctx.beginPath();
        ctx.moveTo(Math.round(s.x1), Math.round(s.y1));
        ctx.lineTo(Math.round(s.x2), Math.round(s.y2));
        ctx.stroke();

        ctx.strokeStyle = "#fef9c3";
        ctx.lineWidth = Math.max(1, Math.round(s.widthPx * ratio * 0.35));
        ctx.beginPath();
        ctx.moveTo(Math.round(s.x1), Math.round(s.y1));
        ctx.lineTo(Math.round(s.x2), Math.round(s.y2));
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function render(targetCtx) {
    targetCtx.drawImage(buffer, 0, 0);
  }

  function clear() {
    items.length = 0;
    ctx.clearRect(0, 0, width, height);
  }

  return Object.freeze({ addStroke, addBurst, addSpark, update, render, clear });
}
