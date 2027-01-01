import { clamp01, ease, easeIn, lerp, rand, hexToRgba } from "./helpers.js";

export function createClassicUlt(h) {
  const { width, height, unit } = h;

  function introShot(ctx, theme, time, p) {
    const t = h.getTarget();
    const dir = t.x >= width * 0.5 ? 1 : -1;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const restX = cx - dir * width * 0.06;

    h.fill(ctx, theme.bgIntro, lerp(0.55, 0.88, ease(p * 1.8)));

    const glow = ctx.createRadialGradient(restX, cy, 8, restX, cy, height * 0.65);
    glow.addColorStop(0, hexToRgba(theme.glow, 0.36));
    glow.addColorStop(0.55, hexToRgba(theme.dark, 0.28));
    glow.addColorStop(1, hexToRgba(theme.bgIntro, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    h.drawMotif(ctx, theme, restX, cy, height * 0.4 * ease(p * 1.3), p * 1.2, 0.58);
    h.speedLines(ctx, dir > 0 ? 0 : Math.PI, hexToRgba(theme.glow, 0.32), 32, 620, time);

    const k = ease(p);
    const x = lerp(cx - dir * width * 0.3, restX, k);
    const y = lerp(cy + 14 * unit, cy, k);
    const sz = height * lerp(0.6, 0.76, k);

    h.drawUnit(ctx, theme, x, y, sz, {
      flipX: h.shouldFlip(theme, dir),
      mode: p < 0.32 ? "dark" : "normal",
    });
    if (p >= 0.32 && p < 0.46) {
      h.fill(ctx, theme.flashSprite, (1 - (p - 0.32) / 0.14) * 0.42);
    }
  }

  function chargeShot(ctx, theme, time, p) {
    const t = h.getTarget();
    const dir = t.x >= width * 0.5 ? 1 : -1;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const restX = cx - dir * width * 0.06;

    h.fill(ctx, theme.bgCharge, 0.9);
    h.speedLines(ctx, dir > 0 ? -0.08 : Math.PI + 0.08, theme.lineCharge, 46, 940, time);

    const shake = p > 0.25 ? (rand(Math.floor(time * 48)) - 0.5) * 6 * unit : 0;
    const glow = ctx.createRadialGradient(restX, cy, 8, restX, cy, height * 0.72);
    glow.addColorStop(0, hexToRgba(theme.accent, 0.24));
    glow.addColorStop(0.5, hexToRgba(theme.primary, 0.3));
    glow.addColorStop(1, hexToRgba(theme.bgCharge, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    for (let i = 0; i < 3; i += 1) {
      const q = (p * 1.9 + i / 3) % 1;
      h.circle(ctx, restX, cy, q * height * 0.95, hexToRgba(theme.accent, 0.75 * (1 - q)), true, 2.5 * unit);
    }

    ctx.fillStyle = theme.accent;
    for (let i = 0; i < 28; i += 1) {
      const q = (p * 1.6 + rand(i)) % 1;
      const a = rand(i + 13) * Math.PI * 2 + (1 - q) * 3.5;
      const r = (1 - q) * height * 0.65;
      ctx.fillRect(restX + Math.cos(a) * r, cy + Math.sin(a) * r, 3 * unit, 3 * unit);
    }

    const bob = Math.sin(p * 10) * 3 * unit;
    const sz = height * lerp(0.76, 0.86, ease(p));
    h.drawUnit(ctx, theme, restX + shake, cy + bob + shake * 0.5, sz, {
      flipX: h.shouldFlip(theme, dir),
      mode: p > 0.86 ? "flash" : "normal",
    });

    h.drawSkillBanner(ctx, theme, ease(clamp01(p * 3.2)));
  }

  function diveShot(ctx, theme, time, p) {
    const t = h.getTarget();
    const dir = t.x >= width * 0.5 ? 1 : -1;
    const cx = width * 0.5;
    const cy = height * 0.5;
    const restX = cx - dir * width * 0.06;
    const backX = restX - dir * width * 0.08;
    const angle = Math.atan2(t.y - cy, t.x - backX);

    h.fill(ctx, theme.bgDive, 0.82);
    h.speedLines(ctx, angle, theme.lineDive, 64, 1320, time);

    if (p < 0.22) {
      const k = ease(p / 0.22);
      h.drawUnit(ctx, theme, lerp(restX, backX, k), cy, height * 0.86, {
        flipX: h.shouldFlip(theme, dir),
        rot: -0.06 * dir,
        mode: p > 0.12 ? "flash" : "normal",
      });
      return;
    }

    const q = (p - 0.22) / 0.78;
    const go = easeIn(q);
    const curX = lerp(backX, t.x, go);
    const curY = lerp(cy, t.y, go);
    const sz = height * lerp(0.86, 0.54, go);

    for (let g = 2; g >= 1; g -= 1) {
      const gk = easeIn(Math.max(0, q - g * 0.12));
      h.drawUnit(ctx, theme, lerp(backX, t.x, gk), lerp(cy, t.y, gk), sz * (0.98 + g * 0.03), {
        flipX: h.shouldFlip(theme, dir),
        rot: 0.14 * dir,
        alpha: g === 2 ? 0.18 : 0.34,
        mode: "sil",
      });
    }

    h.drawUnit(ctx, theme, curX, curY, sz, { flipX: h.shouldFlip(theme, dir), rot: 0.14 * dir });
    const fx = curX + dir * sz * 0.26;
    h.circle(ctx, fx, curY, 26 * unit, hexToRgba(theme.glow, 0.32));
    h.flare(ctx, fx, curY, 54 * unit, 26 * unit, 4 * unit, theme.accent);
  }

  function impact(ctx, theme, time, damage, p) {
    const t = h.getTarget();

    if (p < 0.07) {
      h.fill(ctx, p < 0.035 ? theme.flashHit : theme.flashMid, 0.94);
      h.flare(
        ctx,
        t.x,
        t.y,
        Math.max(width, height),
        Math.max(width, height) * 0.28,
        16 * unit,
        p < 0.035 ? theme.stroke : theme.accent
      );
      return;
    }

    const fade = 1 - clamp01((p - 0.62) / 0.38);
    const out = ease(p);
    const shake = (1 - out) * 14 * unit;
    const sx = (rand(Math.floor(time * 50)) - 0.5) * shake;
    const sy = (rand(Math.floor(time * 50) + 9) - 0.5) * shake;

    ctx.save();
    ctx.translate(sx, sy);
    h.fill(ctx, theme.bgImpact, 0.58 * fade);
    ctx.globalAlpha = fade;

    const glow = ctx.createRadialGradient(t.x, t.y, 4, t.x, t.y, 140 * unit * (0.4 + out * 0.7));
    glow.addColorStop(0, hexToRgba(theme.accent, 0.85));
    glow.addColorStop(0.45, hexToRgba(theme.glow, 0.42));
    glow.addColorStop(1, hexToRgba(theme.glow, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(t.x, t.y + 6 * unit, 150 * unit, 64 * unit, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 3 * unit;
    const ringColors = [theme.accent, theme.glow, theme.ring3];
    for (let i = 0; i < 3; i += 1) {
      const r = Math.max(0.1, (out - i * 0.14) * 195 * unit);
      ctx.strokeStyle = ringColors[i];
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 10 * unit, r, Math.max(0.1, r * 0.42), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    h.flare(ctx, t.x, t.y, (56 + out * 160) * unit, (56 + out * 140) * unit, 13 * (1 - p) * unit, theme.glow);
    h.flare(ctx, t.x, t.y, (36 + out * 112) * unit, (36 + out * 92) * unit, 6 * (1 - p) * unit, "#ffffff");

    for (let i = 0; i < 36; i += 1) {
      const a = rand(i) * Math.PI * 2;
      const r = out * (36 + rand(i + 5) * 145) * unit;
      const sz = (i % 3 === 0 ? 4.5 : 3) * unit;
      ctx.fillStyle = i % 2 ? theme.spark : theme.glow;
      ctx.fillRect(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r + p * p * 66 * unit, sz, sz);
    }

    h.drawDamageCounter(ctx, theme, damage, p);
    ctx.restore();
  }

  return Object.freeze({
    getActorMask: () => ({ hideMain: false, hideBoss: false }),
    getSkipTarget(theme, time) {
      const diveStart = theme.phaseTimes?.diveStart ?? theme.hitTime - 0.5;
      if (time < diveStart) return diveStart;
      if (time < theme.hitTime) return theme.hitTime;
      if (time >= theme.hitTime + 0.35 && time < theme.duration) return theme.duration;
      return null;
    },
    render(ctx, theme, { time, damage }) {
      const chargeStart = theme.phaseTimes?.chargeStart ?? 0.85;
      const diveStart = theme.phaseTimes?.diveStart ?? 1.95;
      if (time < chargeStart) {
        introShot(ctx, theme, time, time / chargeStart);
      } else if (time < diveStart) {
        chargeShot(ctx, theme, time, (time - chargeStart) / (diveStart - chargeStart));
      } else if (time < theme.hitTime) {
        diveShot(ctx, theme, time, (time - diveStart) / (theme.hitTime - diveStart));
      } else {
        impact(ctx, theme, time, damage, (time - theme.hitTime) / (theme.duration - theme.hitTime));
      }
    },
  });
}
