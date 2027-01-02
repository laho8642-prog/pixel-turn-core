// Rayquaza 8.8s: bóng trong mây -> bay vút -> gầm -> toàn cảnh -> sao băng -> khựng -> dư chấn
// rayquaza_front nhìn TRÁI, rayquaza_back nhìn PHẢI (hướng về boss).
import { clamp01, ease, easeIn, lerp, rand, hexToRgba } from "./helpers.js";
import { getSpriteEntry } from "../actor_layer.js";

export function createRayquazaUlt(h) {
  const { width: W, height: H, unit: u } = h;
  const layer = document.createElement("canvas");
  layer.width = W;
  layer.height = H;
  const sil = new Image();
  sil.src = "./assets/rayquaza_cloud_sil.webp";
  let marks = null;

  // Pixel vàng trên sprite, dùng làm vân phát sáng
  function getMarks(url) {
    const src = getSpriteEntry(url);
    if (marks || src?.state !== "ready") return marks;
    const c = document.createElement("canvas");
    c.width = src.color.width;
    c.height = src.color.height;
    const g = c.getContext("2d");
    g.drawImage(src.color, 0, 0);
    const img = g.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!(d[i] > 160 && d[i + 1] > 130 && d[i + 2] < 100)) d[i + 3] = 0;
    }
    g.putImageData(img, 0, 0);
    marks = { canvas: c, w: src.w, h: src.h };
    return marks;
  }

  function sky(ctx, top, bottom) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.fillRect(-24, -24, W + 48, H + 48);
  }

  function stars(ctx, time) {
    ctx.fillStyle = "#e2e8f0";
    for (let i = 0; i < 45; i += 1) {
      ctx.globalAlpha = 0.4 + 0.5 * Math.abs(Math.sin(time * 2 + i));
      ctx.fillRect(Math.round(rand(i + 1) * W), Math.round(rand(i + 51) * H * 0.75), 1 + (i % 2), 1 + (i % 2));
    }
    ctx.globalAlpha = 1;
  }

  function clouds(ctx, y, drift, color) {
    ctx.fillStyle = color;
    for (let i = -1; i < 12; i += 1) {
      const x = ((((i * 52 * u + drift) % (W + 110)) + W + 110) % (W + 110)) - 55;
      const r = (26 + rand(i + 9) * 22) * u;
      ctx.beginPath();
      ctx.arc(x, y + rand(i + 3) * 10 * u, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillRect(-24, y + 8 * u, W + 48, H);
  }

  const back = (ctx, theme, x, y, size, opts = {}) =>
    h.drawUnit(ctx, theme, x, y, size, { spriteUrl: theme.spriteBack, maxW: W * 0.8, ...opts });

  function boss(ctx, theme, visual, size, opts = {}) {
    const t = h.getTarget();
    h.drawUnit(ctx, theme, t.x, t.y + 46 * u, size, {
      spriteUrl: visual.sprite, maxW: 104 * u, anchor: "bottom", fallbackColor: visual.color, ...opts,
    });
  }

  function ground(ctx) {
    const y = h.getTarget().y + 44 * u;
    ctx.fillStyle = "#1c1917";
    ctx.fillRect(-24, y, W + 48, H);
    ctx.fillStyle = "#57534e";
    ctx.fillRect(-24, y, W + 48, 2 * u);
  }

  // 0 – 1.4s
  function reveal(ctx, theme, time) {
    const p = time / 1.4;
    sky(ctx, "#041f20", "#0f766e");
    if (sil.complete && sil.naturalWidth) {
      const z = lerp(1, 1.16, ease(p));
      ctx.globalAlpha = clamp01(p * 2.5);
      ctx.drawImage(sil, (W - W * z) / 2, (H - H * z) / 2 + lerp(30, 0, ease(p)) * u, W * z, H * z);
      ctx.globalAlpha = 1;
    }
    clouds(ctx, 235 * u, time * 40 * u, "rgba(45,212,191,0.35)");
    clouds(ctx, 258 * u, -time * 65 * u, "rgba(15,118,110,0.85)");
    if (time > 0.55) h.drawSkillBanner(ctx, theme, ease((time - 0.55) / 0.35));
  }

  // 1.4 – 2.8s: bay vút lên, đầu hướng lên phải
  function ascent(ctx, theme, time) {
    const a = time - 1.4;
    const k = ease(a / 1.1);
    sky(ctx, "#0b1b3a", "#0f766e");
    h.speedLines(ctx, Math.PI / 2, "rgba(204,251,241,0.45)", 40, 700, time);
    const y = lerp(380, 128, k) * u - easeIn((a - 1.1) / 0.3) * 260 * u;
    const x = lerp(150, 250, k) * u;
    for (let i = 3; i > 0; i -= 1) back(ctx, theme, x - i * 12 * u, y + i * 34 * u * (1.2 - k), 200 * u, { mode: "sil", alpha: 0.14 * (4 - i) });
    back(ctx, theme, x, y, 200 * u);
    clouds(ctx, lerp(200, 330, k) * u, time * 30 * u, "#99f6e4");
  }

  // 2.8 – 4.1s: gầm, vân vàng sáng, sóng âm
  function roar(ctx, theme, time) {
    const a = time - 2.8;
    const cx = 240 * u;
    const cy = 136 * u;
    const size = lerp(225, 250, a / 1.3) * u;
    const power = clamp01((a - 0.3) / 0.6);
    sky(ctx, "#020617", "#1e1b4b");
    stars(ctx, time);
    for (let i = 0; i < 3; i += 1) {
      const k = (a - 0.5 - i * 0.18) / 0.6;
      if (k <= 0 || k >= 1) continue;
      h.circle(ctx, cx, cy, k * 320 * u, hexToRgba(theme.accent, 1 - k), true, 4 * u);
    }
    if (a > 0.5 && a < 1) ctx.translate((rand(Math.floor(time * 40)) - 0.5) * 7 * u, (rand(Math.floor(time * 40) + 3) - 0.5) * 7 * u);
    h.drawUnit(ctx, theme, cx, cy, size, { maxW: W * 0.8, flipX: h.shouldFlip(theme, 1) });
    const m = getMarks(theme.sprite);
    if (!m) return;
    const s = Math.min(size / m.h, (W * 0.8) / m.w);
    ctx.save();
    ctx.translate(Math.round(cx), Math.round(cy));
    if (h.shouldFlip(theme, 1)) ctx.scale(-1, 1);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = power;
    ctx.shadowColor = theme.accent;
    ctx.shadowBlur = 16 * u;
    ctx.drawImage(m.canvas, (-m.w * s) / 2, (-m.h * s) / 2, m.w * s, m.h * s);
    ctx.restore();
  }

  // Quầng lửa sao băng kéo đuôi ngược hướng lao
  function comet(ctx, x, y, angle, r, time) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    [["#ea580c", 1], ["#fbbf24", 0.68], ["#fefce8", 0.34]].forEach(([color, k], i) => {
      const flick = 1 + 0.08 * Math.sin(time * 40 + i * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.75;
      ctx.beginPath();
      ctx.moveTo(-r * 4.5 * k * flick, 0);
      ctx.quadraticCurveTo(-r * k, -r * k, r * 0.5 * k, -r * 0.7 * k);
      ctx.quadraticCurveTo(r * 1.3 * k, 0, r * 0.5 * k, r * 0.7 * k);
      ctx.quadraticCurveTo(-r * k, r * k, -r * 4.5 * k * flick, 0);
      ctx.fill();
    });
    ctx.restore();
  }

  // 4.1 – 6.35s: toàn cảnh rồi bổ nhào, khựng từ 6.05s
  function dive(ctx, theme, time, visual) {
    const t = h.getTarget();
    const T = Math.min(time, 6.05);
    // Lượn trên cao, vút khỏi khung, rồi lao xuống gần 50 độ từ đỉnh màn hình
    const p = clamp01((T - 5) / 1.05) ** 1.5;
    const leave = easeIn((T - 4.65) / 0.35);
    const diving = T >= 5;
    const sx = t.x - 160 * u;
    const sy = -30 * u;
    const ex = t.x - 72 * u;
    const ey = t.y - 38 * u;
    const x = diving ? lerp(sx, ex, p) : 95 * u + leave * 60 * u;
    const y = diving ? lerp(sy, ey, p) : 62 * u + Math.sin(T * 3) * 4 * u - leave * 170 * u;
    const angle = Math.atan2(ey - sy, ex - sx);
    sky(ctx, "#020617", "#4c1d95");
    stars(ctx, T);
    if (T >= 5) h.speedLines(ctx, angle, "rgba(254,240,138,0.35)", 36, -900, T);
    ground(ctx);
    boss(ctx, theme, visual, lerp(54, 92, p) * u);
    const size = diving ? lerp(110, 190, p) * u : 72 * u;
    if (diving) comet(ctx, x, y, angle, lerp(34, 60, p) * u, T);
    back(ctx, theme, x, y, size, { rot: diving ? 1.75 : 0 });
    if (time >= 6.05) h.fill(ctx, "#020617", 0.3);
  }

  function aftermath(ctx, theme, a, damage, visual, time) {
    const t = h.getTarget();
    const floor = t.y + 46 * u;
    sky(ctx, "#0b1130", "#7c2d12");
    stars(ctx, time);
    const beam = clamp01(1 - a / 1.2);
    ctx.fillStyle = hexToRgba(theme.accent, beam * 0.7);
    ctx.fillRect(t.x - 45 * u * beam, -24, 90 * u * beam, floor + 24);
    ground(ctx);
    for (let i = 0; i < 3; i += 1) {
      const k = clamp01(a / 1.4 - i * 0.14);
      ctx.globalAlpha = 1 - k;
      ctx.strokeStyle = i === 1 ? theme.primary : theme.accent;
      ctx.lineWidth = 4 * u;
      ctx.beginPath();
      ctx.ellipse(t.x, floor, (25 + 200 * ease(k)) * u, (6 + 40 * ease(k)) * u, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 24; i += 1) {
      const s = Math.round((3 + (i % 3) * 2) * u);
      const y = floor + (-(120 + rand(i + 4) * 170) * a + 240 * a * a) * u;
      ctx.fillStyle = i % 4 ? "#57534e" : theme.spark;
      if (y <= floor) ctx.fillRect(Math.round(t.x + (rand(i + 14) - 0.5) * 300 * a * u), Math.round(y), s, s);
    }
    const sway = Math.sin(a * 8) * 0.16 * clamp01(1 - (a - 0.5) / 1.6);
    boss(ctx, theme, visual, 92 * u, { rot: sway, alpha: clamp01((a - 0.35) / 0.25) });
    const k = ease((a - 0.6) / 0.8);
    back(ctx, theme, lerp(-90, 100, k) * u, lerp(110, 198, k) * u + Math.sin(a * 3) * 4 * u, 140 * u);
    h.drawDamageCounter(ctx, theme, damage, a);
  }

  return Object.freeze({
    getActorMask(theme, time) {
      return { hideMain: time >= 0, hideBoss: time >= 0 && time < theme.hitTime };
    },
    getSkipTarget(theme, time) {
      if (time < theme.phaseTimes.s4) return theme.phaseTimes.s4;
      if (time < theme.hitTime) return theme.hitTime;
      if (time >= theme.hitTime + 0.35 && time < theme.duration) return theme.duration;
      return null;
    },
    render(ctx, theme, { time, damage, bossVisual }) {
      const g = layer.getContext("2d");
      const p = theme.phaseTimes;
      g.save();
      g.imageSmoothingEnabled = false;
      g.clearRect(0, 0, W, H);
      if (time < p.s2) reveal(g, theme, time);
      else if (time < p.s3) ascent(g, theme, time);
      else if (time < p.s4) roar(g, theme, time);
      else if (time < theme.hitTime) dive(g, theme, time, bossVisual);
      else aftermath(g, theme, time - theme.hitTime, damage, bossVisual, time);
      g.restore();
      ctx.save();
      ctx.globalAlpha = clamp01((theme.duration - time) / 0.4);
      ctx.drawImage(layer, 0, 0);
      ctx.restore();
    },
  });
}
