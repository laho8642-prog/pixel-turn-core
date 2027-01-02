// Kyogre 8.8s: bóng dưới biển -> phá mặt nước -> tụ lực -> sóng thần -> trùm sóng -> khựng -> dư chấn
import { clamp01, ease, easeIn, lerp, rand, hexToRgba } from "./helpers.js";
import { getSpriteEntry } from "../actor_layer.js";

export function createKyogreUlt(h) {
  const { width: W, height: H, unit: u } = h;
  const layer = document.createElement("canvas");
  layer.width = W;
  layer.height = H;
  let veins = null;

  // Lọc riêng các pixel đỏ của sprite để làm vân phát sáng
  function getVeins(url) {
    const src = getSpriteEntry(url);
    if (veins || src?.state !== "ready") return veins;
    const c = document.createElement("canvas");
    c.width = src.color.width;
    c.height = src.color.height;
    const g = c.getContext("2d");
    g.drawImage(src.color, 0, 0);
    const img = g.getImageData(0, 0, c.width, c.height);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      if (!(d[i] > 150 && d[i + 1] < 90 && d[i + 2] < 110)) d[i + 3] = 0;
    }
    g.putImageData(img, 0, 0);
    veins = { canvas: c, w: src.w, h: src.h };
    return veins;
  }

  function sky(ctx, time, flash = 0) {
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#020817");
    g.addColorStop(1, "#0b2a4a");
    ctx.fillStyle = g;
    ctx.fillRect(-24, -24, W + 48, H + 48);
    if (flash > 0) h.fill(ctx, "#e0f2fe", flash);
  }

  function rain(ctx, time) {
    ctx.fillStyle = "rgba(186,230,253,0.35)";
    for (let i = 0; i < 40; i += 1) {
      const y = (rand(i + 3) * H + time * (260 + rand(i) * 160)) % H;
      ctx.fillRect(Math.round((rand(i + 9) * W * 1.2 - y * 0.18) % W), Math.round(y), 1, Math.round(9 * u));
    }
  }

  function sea(ctx, y, time, color, amp = 4) {
    ctx.beginPath();
    ctx.moveTo(-24, H + 24);
    for (let x = -24; x <= W + 24; x += 8) ctx.lineTo(x, y + Math.sin(x * 0.035 + time * 2.4) * amp * u);
    ctx.lineTo(W + 24, H + 24);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.strokeStyle = "rgba(186,230,253,0.6)";
    ctx.lineWidth = 2 * u;
    ctx.stroke();
  }

  function kyogre(ctx, theme, x, y, size, opts = {}) {
    h.drawUnit(ctx, theme, x, y, size, { maxW: W * 0.8, flipX: h.shouldFlip(theme, 1), ...opts });
  }

  function boss(ctx, theme, visual, size, opts = {}) {
    const t = h.getTarget();
    h.drawUnit(ctx, theme, t.x, t.y + 46 * u, size, {
      spriteUrl: visual.sprite, maxW: 104 * u, anchor: "bottom", fallbackColor: visual.color, ...opts,
    });
  }

  function spray(ctx, x, y, age, count, power) {
    ctx.fillStyle = "#bae6fd";
    for (let i = 0; i < count; i += 1) {
      const vx = (rand(i + 21) - 0.5) * power * 1.6;
      const vy = -power * (0.5 + rand(i + 33));
      const s = Math.round((2 + (i % 3)) * u);
      ctx.fillRect(Math.round(x + vx * age * u), Math.round(y + (vy * age + 240 * age * age) * u), s, s);
    }
  }

  // 0 – 1.2s: bóng khổng lồ lướt dưới mặt biển
  function shadow(ctx, theme, time) {
    const p = time / 1.2;
    sky(ctx, time, time > 0.75 && time < 0.82 ? 0.35 : 0);
    sea(ctx, 130 * u, time, "#06213f");
    const x = lerp(-60, 300, p) * u;
    sea(ctx, 196 * u, time + 2, "rgba(3,30,58,0.6)");
    kyogre(ctx, theme, x, 185 * u, lerp(110, 175, p) * u, { mode: "sil", alpha: lerp(0.18, 0.55, p) });
    ctx.strokeStyle = "rgba(186,230,253,0.5)";
    ctx.beginPath();
    ctx.ellipse(x, 133 * u, 60 * u * p + 10, 5 * u, 0, 0, Math.PI * 2);
    ctx.stroke();
    rain(ctx, time);
  }

  // 1.2 – 2.6s: phá mặt nước
  function breach(ctx, theme, time) {
    const a = time - 1.2;
    const rise = ease(a / 0.55);
    sky(ctx, time, a < 0.1 ? 0.6 : 0);
    const shake = Math.max(0, 1 - a / 0.8) * 9 * u;
    ctx.translate((rand(Math.floor(time * 40)) - 0.5) * shake, (rand(Math.floor(time * 40) + 7) - 0.5) * shake);
    ctx.fillStyle = hexToRgba(theme.glow, 0.35);
    ctx.fillRect(170 * u, (1 - rise) * H, 140 * u, H);
    kyogre(ctx, theme, 240 * u, lerp(360, 118, rise) * u - Math.sin(a * 3) * 4 * u, 190 * u);
    sea(ctx, 208 * u, time, "#063159", 7);
    spray(ctx, 240 * u, 210 * u, a, 60, 230);
    rain(ctx, time);
    if (a > 0.3) h.drawSkillBanner(ctx, theme, ease((a - 0.3) / 0.3));
  }

  // 2.6 – 3.8s: cận cảnh tụ lực, mưa ngừng rơi, nước bay ngược
  function charge(ctx, theme, time) {
    const p = (time - 2.6) / 1.2;
    const cx = 240 * u;
    const cy = 138 * u;
    const size = lerp(215, 250, p) * u;
    sky(ctx, time);
    const pulse = p * (0.65 + 0.35 * Math.sin(p * p * 30));
    const glow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 190 * u);
    glow.addColorStop(0, hexToRgba(theme.primalAccent, pulse * 0.5));
    glow.addColorStop(1, hexToRgba(theme.primalAccent, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    kyogre(ctx, theme, cx, cy, size);
    const v = getVeins(theme.sprite);
    if (v) {
      const k = Math.min(size / v.h, (W * 0.8) / v.w);
      ctx.save();
      ctx.translate(Math.round(cx), Math.round(cy));
      if (h.shouldFlip(theme, 1)) ctx.scale(-1, 1);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = clamp01(pulse);
      ctx.shadowColor = theme.primalAccent;
      ctx.shadowBlur = 14 * u;
      ctx.drawImage(v.canvas, (-v.w * k) / 2, (-v.h * k) / 2, v.w * k, v.h * k);
      ctx.restore();
    }
    ctx.fillStyle = "#e0f2fe";
    for (let i = 0; i < 34; i += 1) {
      const y = H - ((rand(i + 5) * H + (time - 2.6) * (50 + rand(i) * 90) * u) % H);
      ctx.fillRect(Math.round(rand(i + 15) * W), Math.round(y), Math.round(2 * u), Math.round(4 * u));
    }
  }

  // Tường sóng có đỉnh cuộn về phía trước
  function wave(ctx, frontX, tall, curl, time) {
    const base = 160 * u;
    const top = base - tall * u;
    ctx.beginPath();
    ctx.moveTo(-24, base);
    ctx.lineTo(-24, top + 40 * u);
    ctx.quadraticCurveTo(frontX * 0.6, top - 18 * u, frontX, top);
    ctx.quadraticCurveTo(frontX + 95 * curl * u, top + 2 * u, frontX + 80 * curl * u, top + 62 * curl * u);
    ctx.quadraticCurveTo(frontX + 45 * curl * u, top + 20 * u, frontX, top + 36 * u);
    ctx.quadraticCurveTo(frontX - 25 * u, base - 30 * u, frontX + 25 * u, base);
    ctx.closePath();
    ctx.fillStyle = "#075985";
    ctx.fill();
    ctx.strokeStyle = "#e0f2fe";
    ctx.lineWidth = 3 * u;
    ctx.stroke();
    for (let i = 0; i < 18; i += 1) {
      const s = Math.round((2 + (i % 3)) * u);
      ctx.fillStyle = "#bae6fd";
      ctx.fillRect(frontX + (rand(i + 2) * 110 * curl - 30) * u, top + (rand(i + 8) * 30 - 12 + Math.sin(time * 9 + i) * 4) * u, s, s);
    }
  }

  // 3.8 – 5.0s toàn cảnh, 5.0 – 6.35s sóng trùm (khựng hình từ 6.05s)
  function tsunami(ctx, theme, time, visual) {
    const t = h.getTarget();
    const T = Math.min(time, 6.05);
    const grow = ease((T - 3.8) / 1.2);
    const push = clamp01((T - 5) / 1.05) ** 1.5;
    sky(ctx, T);
    wave(ctx, lerp(130 * u, t.x - 55 * u, push), lerp(20, 145, grow) + push * 15, lerp(0.25, 1.15, push), T);
    sea(ctx, 150 * u, T, "#052c52");
    kyogre(ctx, theme, lerp(95, 75, push) * u, (150 + Math.sin(T * 3) * 3) * u, 82 * u);
    boss(ctx, theme, visual, lerp(56, 92, push) * u);
    boss(ctx, theme, visual, lerp(56, 92, push) * u, { mode: "dark", alpha: push * 0.6 });
    rain(ctx, T);
    if (time >= 6.05) h.fill(ctx, "#020617", 0.3);
  }

  // Sau va chạm: nước nổ, sóng rút, boss lảo đảo, Kyogre hiện lớn
  function aftermath(ctx, theme, a, time, damage, visual) {
    const t = h.getTarget();
    sky(ctx, time, a < 0.12 ? 0.5 : 0);
    sea(ctx, 152 * u + 70 * u * (1 - ease(a / 1.2)) * -0.4, time, "#052c52", 4 + 10 * (1 - clamp01(a)));
    kyogre(ctx, theme, 105 * u, lerp(340, 205, ease((a - 0.4) / 0.7)) * u, 130 * u);
    const fade = clamp01(1 - a / 1.4);
    ctx.fillStyle = hexToRgba(theme.glow, fade * 0.55);
    ctx.fillRect(t.x - 38 * u * fade, -24, 76 * u * fade, t.y + 70 * u);
    ctx.strokeStyle = "#e0f2fe";
    for (let i = 0; i < 3; i += 1) {
      const k = clamp01(a / 1.5 - i * 0.14);
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 3 * u;
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 46 * u, (20 + 170 * ease(k)) * u, (5 + 34 * ease(k)) * u, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    const sway = Math.sin(a * 8) * 0.16 * clamp01(1 - (a - 0.5) / 1.6);
    boss(ctx, theme, visual, 92 * u, { rot: sway, alpha: clamp01((a - 0.35) / 0.25) });
    spray(ctx, t.x, t.y + 46 * u, a, 46, 210);
    rain(ctx, time);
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
      if (time < p.s2) shadow(g, theme, time);
      else if (time < p.s3) breach(g, theme, time);
      else if (time < p.s4) charge(g, theme, time);
      else if (time < theme.hitTime) tsunami(g, theme, time, bossVisual);
      else aftermath(g, theme, time - theme.hitTime, time, damage, bossVisual);
      g.restore();
      ctx.save();
      ctx.globalAlpha = clamp01((theme.duration - time) / 0.4); // mờ dần về trận đấu
      ctx.drawImage(layer, 0, 0);
      ctx.restore();
    },
  });
}
