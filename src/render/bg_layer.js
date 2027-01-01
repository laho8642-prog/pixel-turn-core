const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function drawDitherBand(ctx, width, yStart, height, colorTop, colorBot) {
  ctx.fillStyle = colorTop;
  ctx.fillRect(0, yStart, width, height);
  ctx.fillStyle = colorBot;
  for (let y = 0; y < height; y += 2) {
    const level = (y / Math.max(1, height)) * 16;
    for (let x = 0; x < width; x += 2) {
      const b = BAYER_4X4[(y >> 1) & 3][(x >> 1) & 3];
      if (b < level) ctx.fillRect(x, yStart + y, 2, 2);
    }
  }
}

function drawStoneDais(ctx, cx, topY, w, h, { runeColor = "#34d399" } = {}) {
  const x = Math.round(cx - w / 2);
  const faceH = 12;

  // Bóng nền dưới bệ
  ctx.fillStyle = "#080d16";
  ctx.fillRect(x - 6, topY + h - 4, w + 12, faceH + 8);

  // Thân đá trước bệ
  ctx.fillStyle = "#162235";
  ctx.fillRect(x, topY + h - 2, w, faceH);
  ctx.fillStyle = "#26374f";
  ctx.fillRect(x + 2, topY + h - 2, 6, faceH);
  ctx.fillStyle = "#0d1421";
  ctx.fillRect(x + w - 10, topY + h - 2, 10, faceH);
  // Khe gạch dọc
  for (let gx = x + 16; gx < x + w - 12; gx += 20) {
    ctx.fillRect(gx, topY + h - 2, 2, faceH);
  }

  // Mặt trên bệ (hình bát giác pixel)
  ctx.fillStyle = "#283b54";
  ctx.fillRect(x + 4, topY, w - 8, h);
  ctx.fillRect(x, topY + 3, w, h - 6);
  // Viền sáng đón ánh trăng
  ctx.fillStyle = "#5b7699";
  ctx.fillRect(x + 6, topY, w - 12, 2);
  ctx.fillRect(x + 2, topY + 2, 4, 2);
  // Viền tối mép dưới
  ctx.fillStyle = "#141f30";
  ctx.fillRect(x + 4, topY + h - 2, w - 8, 2);

  // Vòng phù văn khắc chìm giữa mặt bệ
  ctx.strokeStyle = runeColor;
  ctx.globalAlpha = 0.25;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.ellipse(Math.round(cx), Math.round(topY + h * 0.5), Math.round(w * 0.34), Math.round(h * 0.28), 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
}

function buildStaticBackdrop(width, height) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  ctx.imageSmoothingEnabled = false;

  // Bầu trời đêm có dither 4x4 kiểu GBA/SNES
  drawDitherBand(ctx, width, 0, 32, "#070c18", "#0d1629");
  drawDitherBand(ctx, width, 32, 34, "#0d1629", "#152540");
  drawDitherBand(ctx, width, 66, 36, "#152540", "#1e3454");
  drawDitherBand(ctx, width, 102, 28, "#1e3454", "#274166");

  // Sao tĩnh rải đều trên trời
  for (let i = 0; i < 38; i += 1) {
    const sx = (i * 89 + 17) % width;
    const sy = 6 + ((i * 41 + 11) % 88);
    if (sx > 48 && sx < 108 && sy > 14 && sy < 68) continue;
    ctx.fillStyle = i % 5 === 0 ? "#fef9c3" : i % 2 === 0 ? "#dbeafe" : "#64748b";
    ctx.fillRect(sx, sy, i % 9 === 0 ? 2 : 1, i % 9 === 0 ? 2 : 1);
  }

  // Trăng rằm sáng góc trên trái + vầng sáng bậc thang
  ctx.fillStyle = "rgba(147, 197, 253, 0.14)";
  ctx.fillRect(48, 12, 56, 56);
  ctx.fillStyle = "rgba(191, 219, 254, 0.22)";
  ctx.fillRect(56, 20, 40, 40);
  ctx.fillStyle = "#dbeafe";
  ctx.fillRect(62, 26, 28, 28);
  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(66, 28, 20, 22);
  // Hố trăng mờ
  ctx.fillStyle = "#bfdbfe";
  ctx.fillRect(76, 34, 6, 4);
  ctx.fillRect(68, 42, 4, 4);

  // Dải mây thấp phát sáng xanh nhạt + đảo đá bay xa (cảm giác Sky Pillar)
  ctx.fillStyle = "#1d314d";
  ctx.fillRect(148, 60, 46, 8);
  ctx.fillRect(156, 54, 28, 6);
  ctx.fillStyle = "#142238";
  ctx.fillRect(162, 68, 18, 10);
  ctx.fillRect(168, 78, 6, 6);
  ctx.fillStyle = "#2b4366";
  ctx.fillRect(150, 58, 42, 2);

  // Rặng núi xa
  ctx.fillStyle = "#121d30";
  const peaks = [
    [0, 102, 74],
    [60, 88, 92],
    [138, 96, 84],
    [214, 82, 104],
    [304, 94, 90],
    [382, 84, 106],
  ];
  for (const [px, py, pw] of peaks) {
    for (let y = py; y < 130; y += 4) {
      const spread = Math.round(((y - py) / (130 - py)) * (pw * 0.5));
      ctx.fillRect(px + Math.round(pw * 0.5) - spread, y, Math.max(8, spread * 2), 4);
    }
  }

  // Hàng đổ nát đường chân trời
  ctx.fillStyle = "#162338";
  ctx.fillRect(0, 108, width, 24);
  const spires = [
    [16, 86, 22, 24],
    [104, 90, 32, 20],
    [192, 76, 18, 34],
    [252, 92, 24, 18],
    [364, 84, 26, 26],
    [438, 92, 28, 18],
  ];
  for (const [sx, sy, sw, sh] of spires) {
    ctx.fillRect(sx, sy, sw, sh);
    ctx.fillStyle = "#2c4160";
    ctx.fillRect(sx, sy, 2, sh);
    ctx.fillStyle = "#162338";
  }

  // Bốn trụ đá chính hai bên sân (chừa sạch khoảng giữa cho 2 nhân vật)
  const pillars = [
    { x: 24, y: 62, w: 20, h: 72 },
    { x: 74, y: 80, w: 14, h: 54 },
    { x: 392, y: 54, w: 22, h: 80 },
    { x: 432, y: 74, w: 16, h: 60 },
  ];
  for (const p of pillars) {
    ctx.fillStyle = "#19263a";
    ctx.fillRect(p.x, p.y, p.w, p.h);
    // Đế & đầu trụ
    ctx.fillStyle = "#22344f";
    ctx.fillRect(p.x - 2, p.y + p.h - 6, p.w + 4, 6);
    ctx.fillRect(p.x - 2, p.y, p.w + 4, 5);
    // Cạnh sáng trái đón ánh trăng
    ctx.fillStyle = "#486182";
    ctx.fillRect(p.x, p.y, 3, p.h);
    // Khe nứt
    ctx.fillStyle = "#0e1522";
    ctx.fillRect(p.x + p.w - 5, p.y, 5, 7);
    ctx.fillRect(p.x + 6, p.y + 18, 2, 16);
  }

  // Sàn đấu phối cảnh
  ctx.fillStyle = "#101826";
  ctx.fillRect(0, 128, width, height - 128);
  ctx.fillStyle = "#22324a";
  ctx.fillRect(0, 128, width, 2);
  ctx.fillStyle = "#162235";
  ctx.fillRect(0, 130, width, 26);
  ctx.fillStyle = "#111b2b";
  ctx.fillRect(0, 156, width, 44);
  ctx.fillStyle = "#0c1420";
  ctx.fillRect(0, 200, width, height - 200);

  // Ron đá lát sàn xiên nhẹ về trung tâm xa
  ctx.fillStyle = "#0a101b";
  for (let i = -4; i <= 4; i += 1) {
    ctx.beginPath();
    ctx.moveTo(240 + i * 38, 128);
    ctx.lineTo(240 + i * 74, height);
    ctx.lineTo(242 + i * 74, height);
    ctx.lineTo(241 + i * 38, 128);
    ctx.fill();
  }
  ctx.fillRect(0, 154, width, 2);
  ctx.fillRect(0, 198, width, 2);
  ctx.fillRect(0, 240, width, 2);

  // Bệ đá Boss (xa phải, tâm x=322, mặt trên y=126..142)
  drawStoneDais(ctx, 322, 126, 98, 16, { runeColor: "#f87171" });

  // Bệ đá Main (gần trái, tâm x=156, mặt trên y=176..196)
  drawStoneDais(ctx, 156, 176, 120, 20, { runeColor: "#34d399" });

  return canvas;
}

export function createBgLayer(width = 480, height = 270) {
  const staticBg = buildStaticBackdrop(width, height);

  const motes = [];
  for (let i = 0; i < 24; i += 1) {
    motes.push({
      x: (i * 53) % width,
      y: 22 + ((i * 37) % (height - 44)),
      speed: 5 + (i % 5) * 2.4,
      drift: 0.45 + (i % 4) * 0.25,
      size: i % 4 === 0 ? 2 : 1,
      phase: i * 1.3,
      jade: i % 5 === 0,
    });
  }

  let time = 0;

  function update(dt) {
    time += dt;
    for (const p of motes) {
      p.y -= p.speed * dt;
      p.x += Math.sin(time * p.drift + p.phase) * 5 * dt;
      if (p.y < 14) {
        p.y = height - 18;
        p.x = (p.x + 97) % width;
      }
      if (p.x < 0) p.x += width;
      if (p.x >= width) p.x -= width;
    }
  }

  function drawBanners(ctx) {
    const swayA = Math.round(Math.sin(time * 2.1));
    const swayB = Math.round(Math.sin(time * 2.1 + 1.4));
    // Cờ ngọc bên trụ trái
    ctx.fillStyle = "#166534";
    ctx.fillRect(30, 72, 6, 18);
    ctx.fillRect(30 + swayA, 90, 5, 10);
    ctx.fillStyle = "#facc15";
    ctx.fillRect(32, 76, 2, 10);
    // Cờ sắt đỏ bên trụ phải
    ctx.fillStyle = "#7f1d1d";
    ctx.fillRect(400, 66, 7, 20);
    ctx.fillRect(400 + swayB, 86, 6, 12);
    ctx.fillStyle = "#cbd5e1";
    ctx.fillRect(402, 70, 2, 12);
  }

  function drawRunePulse(ctx) {
    const pulse = 0.14 + 0.14 * (Math.sin(time * 2.8) * 0.5 + 0.5);
    ctx.save();
    ctx.strokeStyle = `rgba(74, 222, 128, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.ellipse(156, 186, 42, 6, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function drawMotes(ctx) {
    for (const p of motes) {
      const alpha = 0.22 + 0.36 * (Math.sin(time * 2 + p.phase) * 0.5 + 0.5);
      ctx.fillStyle = p.jade
        ? `rgba(74, 222, 128, ${alpha.toFixed(2)})`
        : `rgba(191, 219, 254, ${alpha.toFixed(2)})`;
      ctx.fillRect(Math.round(p.x), Math.round(p.y), p.size, p.size);
    }
  }

  function render(ctx) {
    ctx.drawImage(staticBg, 0, 0);
    drawBanners(ctx);
    drawRunePulse(ctx);
    drawMotes(ctx);
  }

  return Object.freeze({ update, render });
}
