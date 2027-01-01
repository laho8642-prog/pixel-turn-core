// Cutscene Nộ 3s: gồng -> cận mắt -> xuyên mây -> bổ nhào -> va chạm.
const SPRITE_SRC = "./assets/rayquaza_back.webp";
const EYE = { x: 77.5, y: 31 }; // pixel của mắt trong ảnh gốc; đổi ảnh thì đổi số này
const DURATION = 3.0;
const T_EYE = 0.4, T_SKY = 1.15, T_DIVE = 1.8, T_HIT = 2.2;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => 1 - (1 - clamp01(v)) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const rand = (i) => (Math.sin(i * 91.7) * 43758.5453 + 100000) % 1;

export function createUltCutscene({ width, height, target, onImpact }) {
  let time = -1;
  let damage = 0;
  let glow = null;
  const img = new Image();
  img.onload = () => {
    glow = document.createElement("canvas");
    glow.width = img.naturalWidth;
    glow.height = img.naturalHeight;
    const g = glow.getContext("2d");
    g.drawImage(img, 0, 0);
    g.globalCompositeOperation = "source-in";
    g.fillStyle = "#5be393";
    g.fillRect(0, 0, glow.width, glow.height);
  };
  img.onerror = () => console.error("Không nạp được ảnh cutscene:", SPRITE_SRC);
  img.src = SPRITE_SRC;

  function fill(ctx, color, alpha = 1) {
    ctx.globalAlpha = clamp01(alpha);
    ctx.fillStyle = color;
    ctx.fillRect(-16, -16, width + 32, height + 32);
    ctx.globalAlpha = 1;
  }

  function sprite(ctx, source, x, y, scale, rot = 0, alpha = 1) {
    if (!source || !img.naturalWidth) return;
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.translate(Math.round(x), Math.round(y));
    ctx.rotate(rot);
    ctx.drawImage(source, -w / 2, -h / 2, w, h);
    ctx.restore();
  }

  function speedLines(ctx, angle, color, count, speed) {
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    for (let i = 0; i < count; i += 1) {
      const x = 320 - ((rand(i + 3) * 640 + time * speed) % 640);
      ctx.fillRect(x, rand(i + 41) * 420 - 210, 24 + rand(i) * 80, 1 + (i % 2));
    }
    ctx.restore();
  }

  function star(ctx, x, y, arm, thick, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x - arm, y - thick / 2, arm * 2, thick);
    ctx.fillRect(x - thick / 2, y - arm, thick, arm * 2);
  }

  // Cảnh 1: bóng sáng hiện dần thành màu, hạt năng lượng hút vào
  function charge(ctx, p) {
    fill(ctx, "#030a10", Math.min(1, p * 3));
    ctx.fillStyle = "#fef08a";
    for (let i = 0; i < 40; i += 1) {
      const a = rand(i) * Math.PI * 2;
      const r = (1 - ((p + rand(i + 9)) % 1)) * 190;
      ctx.fillRect(240 + Math.cos(a) * r, 135 + Math.sin(a) * r, 3, 3);
    }
    const s = lerp(1.6, 2.2, ease(p));
    for (const [dx, dy] of [[-3, 0], [3, 0], [0, -3], [0, 3]]) {
      sprite(ctx, glow, 240 + dx, 135 + dy, s);
    }
    sprite(ctx, img, 240, 135, s, 0, p);
  }

  // Cảnh 2: camera lia cận vào mắt, mắt loé sáng
  function eyeShot(ctx, p) {
    fill(ctx, "#041412");
    speedLines(ctx, 0, "#14532d", 40, 520);
    const s = lerp(9, 7.5, ease(p));
    const ex = lerp(390, 290, ease(p));
    const ey = 128;
    sprite(ctx, img, ex - (EYE.x - img.naturalWidth / 2) * s, ey - (EYE.y - img.naturalHeight / 2) * s, s);
    if (p > 0.6) {
      const k = Math.sin(clamp01((p - 0.6) / 0.4) * Math.PI);
      star(ctx, ex, ey, 150 * k, 4 * k, "#fef08a");
      star(ctx, ex, ey, 34 * k, 10 * k, "#ffffff");
    }
  }

  // Cảnh 3: bay vọt qua 3 lớp mây parallax
  function skyShot(ctx, p) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#0b2a4a");
    sky.addColorStop(1, "#5fb8ad");
    ctx.fillStyle = sky;
    ctx.fillRect(-16, -16, width + 32, height + 32);
    const clouds = (layer) => {
      ctx.fillStyle = ["#7fc4c4", "#b5e0dc", "#ecfeff"][layer];
      for (let i = 0; i < 5; i += 1) {
        const n = layer * 10 + i;
        const y = ((rand(n) * 380 + time * (130 + layer * 170)) % 380) - 60;
        const x = rand(n + 7) * 520 - 60;
        const w = 50 + layer * 30;
        ctx.fillRect(x, y, w, 10);
        ctx.fillRect(x + 12, y - 8, w - 28, 8);
        ctx.fillRect(x + 22, y + 10, w - 20, 6);
      }
    };
    clouds(0);
    clouds(1);
    const at = (k) => [lerp(70, 360, k), lerp(300, 40, k)];
    for (let i = 3; i >= 1; i -= 1) {
      sprite(ctx, glow, ...at(ease(p) - i * 0.07), 2.4, -0.4, 0.4 - i * 0.1);
    }
    sprite(ctx, img, ...at(ease(p)), 2.4, -0.4);
    clouds(2);
  }

  // Cảnh 4: bổ nhào xuống Boss
  function diveShot(ctx, p) {
    fill(ctx, "#07122b");
    speedLines(ctx, 0.5, "#93c5fd", 60, 1100);
    const at = (k) => [lerp(20, target.x - 20, k), lerp(-30, target.y, k)];
    const k = p * p;
    for (let i = 4; i >= 1; i -= 1) {
      sprite(ctx, glow, ...at(k - i * 0.08), 2, 0.9, 0.45 - i * 0.09);
    }
    sprite(ctx, img, ...at(k), lerp(2.6, 1.5, p), 0.9);
  }

  // Cảnh 5: nổ ngay trên Boss thật, đếm sát thương
  function impact(ctx, p) {
    const fade = 1 - clamp01((p - 0.6) / 0.4);
    const out = ease(p);
    fill(ctx, "#030a10", 0.55 * fade);
    ctx.globalAlpha = fade;
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const r = Math.max(0, out - i * 0.16) * 190;
      ctx.strokeStyle = ["#fef08a", "#4ade80", "#e0f2fe"][i];
      ctx.beginPath();
      ctx.ellipse(target.x, target.y + 10, r, r * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    star(ctx, target.x, target.y, 40 + out * 190, 18 * (1 - p), "#4ade80");
    star(ctx, target.x, target.y, 30 + out * 150, 7 * (1 - p), "#ffffff");
    for (let i = 0; i < 36; i += 1) {
      const a = rand(i) * Math.PI * 2;
      const r = out * (40 + rand(i + 5) * 130);
      ctx.fillStyle = i % 2 ? "#facc15" : "#4ade80";
      ctx.fillRect(target.x + Math.cos(a) * r, target.y + Math.sin(a) * r + p * p * 60, 4, 4);
    }
    if (damage > 0) {
      ctx.textAlign = "center";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#1c1002";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.strokeText("TỔNG SÁT THƯƠNG", 150, 82);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText("TỔNG SÁT THƯƠNG", 150, 82);
      const text = String(Math.round(damage * ease(p / 0.55)));
      ctx.font = "900 36px system-ui, sans-serif";
      ctx.strokeText(text, 150, 118);
      ctx.fillStyle = "#facc15";
      ctx.fillText(text, 150, 118);
    }
    ctx.globalAlpha = 1;
  }

  function render(ctx) {
    if (time < 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (time < T_EYE) charge(ctx, time / T_EYE);
    else if (time < T_SKY) eyeShot(ctx, (time - T_EYE) / (T_SKY - T_EYE));
    else if (time < T_DIVE) skyShot(ctx, (time - T_SKY) / (T_DIVE - T_SKY));
    else if (time < T_HIT) diveShot(ctx, (time - T_DIVE) / (T_HIT - T_DIVE));
    else impact(ctx, (time - T_HIT) / (DURATION - T_HIT));

    for (const cut of [T_EYE, T_SKY, T_DIVE, T_HIT]) {
      const k = (time - cut) / 0.12;
      if (k >= 0 && k < 1) fill(ctx, "#f0fdf4", (1 - k) * 0.9);
    }

    const bar = Math.round(28 * clamp01(Math.min(time / 0.15, (DURATION - time) / 0.2)));
    ctx.fillStyle = "#030806";
    ctx.fillRect(-16, -16, width + 32, bar + 16);
    ctx.fillRect(-16, height - bar, width + 32, bar + 16);
    if (bar > 20) {
      const label = time < T_EYE ? "TRIỆU HỒI THIÊN KHÔNG..." : time < T_SKY ? "ĐỒNG TỬ KHAI MỞ" : "HỌA LONG ĐIỂM TÌNH";
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fef08a";
      ctx.fillText(label, width / 2, height - 10);
    }
    ctx.restore();
  }

  return Object.freeze({
    start() { time = 0; damage = 0; },
    cancel() { time = -1; },
    isPlaying: () => time >= 0,
    setDamage(v) { damage = v; },
    update(dt) {
      if (time < 0) return;
      const before = time;
      time += dt;
      if (before < T_HIT && time >= T_HIT) onImpact?.();
      if (time >= DURATION) time = -1;
    },
    render,
  });
}
