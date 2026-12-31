export function createBgLayer(width = 480, height = 270) {
  const dust = [];
  for (let i = 0; i < 24; i += 1) {
    dust.push({
      x: (i * 53) % width,
      y: 24 + ((i * 37) % (height - 48)),
      speed: 4 + (i % 5) * 2.2,
      drift: 0.4 + (i % 4) * 0.25,
      size: i % 3 === 0 ? 2 : 1,
      phase: i * 1.3,
    });
  }

  let time = 0;

  function update(dt) {
    time += dt;
    for (const p of dust) {
      p.y -= p.speed * dt;
      p.x += Math.sin(time * p.drift + p.phase) * 5 * dt;
      if (p.y < 12) {
        p.y = height - 20;
        p.x = (p.x + 97) % width;
      }
      if (p.x < 0) p.x += width;
      if (p.x >= width) p.x -= width;
    }
  }

  function drawSky(ctx) {
    // 3 dải màu trời kiểu pixel (không dùng gradient mượt để giữ chất retro)
    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, width, 46);
    ctx.fillStyle = "#111c30";
    ctx.fillRect(0, 46, width, 38);
    ctx.fillStyle = "#182842";
    ctx.fillRect(0, 84, width, 34);
    ctx.fillStyle = "#223656";
    ctx.fillRect(0, 118, width, 10);

    // Trăng lạnh góc trên trái (nguồn sáng chính)
    ctx.fillStyle = "#2b4266";
    ctx.fillRect(62, 24, 34, 34);
    ctx.fillStyle = "#dbeafe";
    ctx.fillRect(68, 30, 22, 22);
    ctx.fillStyle = "#eff6ff";
    ctx.fillRect(72, 34, 14, 14);
  }

  function drawMidRuins(ctx) {
    // Đường chân trời đổ nát xa
    ctx.fillStyle = "#152136";
    ctx.fillRect(0, 104, width, 24);
    ctx.fillRect(18, 86, 26, 20);
    ctx.fillRect(48, 92, 18, 14);
    ctx.fillRect(110, 88, 38, 18);
    ctx.fillRect(198, 78, 22, 28);
    ctx.fillRect(390, 82, 30, 24);
    ctx.fillRect(432, 90, 26, 16);

    // Trụ đá gãy hai bên sân (Mid layer)
    const pillars = [
      { x: 34, y: 66, w: 18, h: 66 },
      { x: 84, y: 84, w: 14, h: 48 },
      { x: 382, y: 58, w: 20, h: 74 },
      { x: 424, y: 78, w: 16, h: 54 },
    ];
    for (const p of pillars) {
      ctx.fillStyle = "#1b283b";
      ctx.fillRect(p.x, p.y, p.w, p.h);
      // Cạnh sáng bên trái đón ánh trăng
      ctx.fillStyle = "#344a6b";
      ctx.fillRect(p.x, p.y, 3, p.h);
      // Vết mẻ đỉnh trụ
      ctx.fillStyle = "#0f1726";
      ctx.fillRect(p.x + p.w - 5, p.y, 5, 6);
    }
  }

  function drawArenaFloor(ctx) {
    // Mặt đất phế tích chính
    ctx.fillStyle = "#141d2e";
    ctx.fillRect(0, 128, width, height - 128);
    ctx.fillStyle = "#1b273b";
    ctx.fillRect(0, 128, width, 3);

    // Các mảng đá lát lớn tạo cảm giác phối cảnh
    ctx.fillStyle = "#101722";
    for (let x = 24; x < width; x += 64) {
      ctx.fillRect(x, 128, 2, height - 128);
    }
    ctx.fillRect(0, 162, width, 2);
    ctx.fillRect(0, 206, width, 2);

    // Bệ đứng Boss (trên phải, xa camera)
    ctx.fillStyle = "#0d1420";
    ctx.fillRect(278, 132, 100, 18);
    ctx.fillStyle = "#26364d";
    ctx.fillRect(282, 128, 92, 14);
    ctx.fillStyle = "#4c6587";
    ctx.fillRect(286, 128, 84, 2);

    // Bệ đứng Main (dưới trái, gần camera sau vai)
    ctx.fillStyle = "#0d1420";
    ctx.fillRect(94, 182, 124, 24);
    ctx.fillStyle = "#2a3c56";
    ctx.fillRect(98, 176, 116, 20);
    ctx.fillStyle = "#4c6587";
    ctx.fillRect(102, 176, 108, 2);
  }

  function drawDust(ctx) {
    for (const p of dust) {
      const alpha = 0.25 + 0.35 * (Math.sin(time * 2 + p.phase) * 0.5 + 0.5);
      ctx.fillStyle = `rgba(191, 219, 254, ${alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
  }

  function render(ctx) {
    drawSky(ctx);
    drawMidRuins(ctx);
    drawArenaFloor(ctx);
    drawDust(ctx);
  }

  return Object.freeze({ update, render });
}
