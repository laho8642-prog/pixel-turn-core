import { clamp01, ease, easeIn, lerp, rand, hexToRgba } from "./helpers.js";

function buildRainDrops(width, height, count = 42) {
  const drops = [];
  for (let i = 0; i < count; i += 1) {
    drops.push({
      x: rand(i + 5) * (width + 80),
      y: rand(i + 17) * height,
      speed: 240 + rand(i + 29) * 190,
      len: 10 + rand(i + 41) * 12,
      bright: i % 4 === 0,
    });
  }
  return drops;
}

function buildFoamNodes(count = 20) {
  const nodes = [];
  for (let i = 0; i < count; i += 1) {
    nodes.push({
      frac: rand(i + 61),
      bobOffset: rand(i + 73) * Math.PI * 2,
      lift: 2 + rand(i + 83) * 10,
      size: i % 3 === 0 ? 3 : 2,
    });
  }
  return nodes;
}

function buildSplashDrops(count = 36) {
  const drops = [];
  for (let i = 0; i < count; i += 1) {
    const spread = (rand(i + 101) - 0.5) * 1.45;
    drops.push({
      vx: Math.sin(spread) * (75 + rand(i + 113) * 145),
      vy: -(95 + rand(i + 127) * 155),
      size: i % 3 === 0 ? 4 : i % 2 === 0 ? 3 : 2,
      tint: i % 3 === 0 ? "accent" : i % 2 === 0 ? "glow" : "spark",
    });
  }
  return drops;
}

export function createKyogreUlt(h) {
  const { width, height, unit } = h;
  const rainDrops = buildRainDrops(width, height, 42);
  const foamNodes = buildFoamNodes(20);
  const splashDrops = buildSplashDrops(36);
  const getBossFeetY = () => Math.round(h.getTarget().y + 34 * unit);

  function drawStormSky(ctx, theme, time, maxY, alpha = 0.78, lightning = 0) {
    if (alpha <= 0.01) return;
    ctx.save();
    const grad = ctx.createLinearGradient(0, 0, 0, Math.max(20, maxY + 36 * unit));
    grad.addColorStop(0, hexToRgba("#020817", alpha));
    grad.addColorStop(0.65, hexToRgba("#061936", alpha * 0.82));
    grad.addColorStop(1, hexToRgba("#082f49", alpha * 0.25));
    ctx.fillStyle = grad;
    ctx.fillRect(-24, -24, width + 48, maxY + 60 * unit);

    ctx.fillStyle = hexToRgba("#010510", alpha * 0.6);
    for (let i = 0; i < 6; i += 1) {
      const cx = ((i * 112 + time * (10 + (i % 3) * 4)) % (width + 180)) - 90;
      const cy = 12 * unit + (i % 2) * 14 * unit;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 76 * unit, 22 * unit, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    if (lightning > 0.02) {
      ctx.fillStyle = hexToRgba(theme.accent, lightning * 0.3);
      ctx.fillRect(-24, -24, width + 48, maxY + 24);
    }
    ctx.restore();
  }

  function drawRain(ctx, theme, time, bottomY, alpha = 0.65) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.lineWidth = 1.2 * unit;
    for (let i = 0; i < rainDrops.length; i += 1) {
      const d = rainDrops[i];
      const y = (d.y + time * d.speed) % Math.max(40, bottomY + 30);
      const x = (((d.x - time * d.speed * 0.22) % (width + 80)) + (width + 80)) % (width + 80) - 40;
      ctx.strokeStyle = d.bright
        ? hexToRgba(theme.accent, alpha * 0.55)
        : hexToRgba(theme.glow, alpha * 0.32);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - d.len * 0.22, y + d.len);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawWaveLayer(ctx, surfaceY, amp, freq, phase, color, foamColor, alpha = 1) {
    if (alpha <= 0.01 || surfaceY > height + 36) return;
    ctx.save();
    ctx.globalAlpha = clamp01(alpha);
    ctx.beginPath();
    ctx.moveTo(-24, height + 36);
    for (let x = -24; x <= width + 32; x += 16) {
      const y =
        surfaceY -
        Math.sin(x * freq + phase) * amp -
        Math.cos(x * freq * 1.8 - phase * 1.25) * (amp * 0.38);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width + 32, height + 36);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    if (foamColor) {
      ctx.beginPath();
      for (let x = -24; x <= width + 32; x += 16) {
        const y =
          surfaceY -
          Math.sin(x * freq + phase) * amp -
          Math.cos(x * freq * 1.8 - phase * 1.25) * (amp * 0.38);
        if (x === -24) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = foamColor;
      ctx.lineWidth = 2 * unit;
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawFoamSprinkles(ctx, theme, time, surfaceY, amp, alpha = 0.85, speed = 78) {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.fillStyle = hexToRgba(theme.accent, alpha);
    for (let i = 0; i < foamNodes.length; i += 1) {
      const n = foamNodes[i];
      const x = ((n.frac * (width + 40) + time * speed) % (width + 40)) - 20;
      const y = surfaceY - Math.sin(x * 0.025 + time * 2.8 + n.bobOffset) * amp - n.lift * unit * 0.55;
      ctx.fillRect(Math.round(x), Math.round(y), n.size * unit, n.size * unit);
    }
    ctx.restore();
  }

  function drawEnergyOrb(ctx, theme, x, y, r, pulse) {
    if (r <= 0.5) return;
    h.circle(ctx, x, y, r * (1.85 + pulse * 0.35), hexToRgba(theme.primary, 0.36));
    h.circle(ctx, x, y, r * (1.28 + pulse * 0.16), hexToRgba(theme.glow, 0.7));
    h.circle(ctx, x, y, r * 0.72, theme.accent);
    h.circle(ctx, x, y, r * 0.42, "#ffffff");
  }

  function beat1Flood(ctx, theme, time, p) {
    const rise = ease(clamp01(p * 1.45));
    const charge = clamp01((p - 0.3) / 0.7);
    const lightning = (p > 0.33 && p < 0.39) || (p > 0.74 && p < 0.8) ? 0.85 : 0;
    const waterY = lerp(height + 16 * unit, 124 * unit, rise);

    drawStormSky(ctx, theme, time, waterY, lerp(0.18, 0.72, rise), lightning);
    drawRain(ctx, theme, time, waterY + 12 * unit, lerp(0.25, 0.68, rise));

    const s = time * 2.9;
    drawWaveLayer(ctx, waterY - 4 * unit, (4 + charge * 3) * unit, 0.022, s, hexToRgba("#03244a", 0.52 + rise * 0.18), hexToRgba(theme.glow, 0.65), 1);
    drawWaveLayer(ctx, waterY + 10 * unit, (5 + charge * 4) * unit, 0.029, -s * 1.25, hexToRgba("#043866", 0.62 + rise * 0.2), hexToRgba(theme.accent, 0.55), 1);

    ctx.save();
    ctx.fillStyle = hexToRgba("#021d3b", 0.32 * rise);
    ctx.beginPath();
    ctx.ellipse(-18 * unit, height - 38 * unit, 108 * unit, 68 * unit, 0, 0, Math.PI * 2);
    ctx.ellipse(width + 18 * unit, height - 38 * unit, 108 * unit, 68 * unit, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    const kx = lerp(154 * unit, width * 0.38, rise);
    const kBottom = lerp(190 * unit, height + 2 * unit, rise);
    const shake = charge > 0.2 ? (rand(Math.floor(time * 50)) - 0.5) * 4 * charge * unit : 0;
    const kH = lerp(66 * unit, 174 * unit, rise) + charge * 10 * unit;
    const kMaxW = lerp(104 * unit, width * 0.68, rise);

    if (charge > 0.05) {
      const auraY = kBottom - 76 * unit;
      const g = ctx.createRadialGradient(kx, auraY, 6, kx, auraY, 150 * unit);
      g.addColorStop(0, hexToRgba(theme.accent, 0.28 * charge));
      g.addColorStop(0.5, hexToRgba(theme.primary, 0.3 * charge));
      g.addColorStop(1, hexToRgba(theme.bgIntro, 0));
      ctx.fillStyle = g;
      ctx.fillRect(-24, -24, width + 48, height + 48);

      const q = (charge * 1.9) % 1;
      h.circle(ctx, kx, auraY, (1 - q) * 105 * unit, hexToRgba(theme.primalAccent || theme.spark, 0.48 * q), true, 1.8 * unit);
    }

    h.drawUnit(ctx, theme, kx + shake, kBottom + shake * 0.4, kH, {
      spriteUrl: theme.spriteBack || theme.sprite,
      maxW: kMaxW,
      anchor: "bottom",
      flipX: false,
      mode: charge > 0.88 ? "flash" : "normal",
    });

    if (charge > 0.08) {
      const orbGrow = ease(clamp01((charge - 0.08) / 0.35));
      const pull = clamp01((charge - 0.72) / 0.28);
      const offsets = [
        { ox: -54 * unit, oy: -102 * unit },
        { ox: 0, oy: -132 * unit },
        { ox: 54 * unit, oy: -102 * unit },
      ];
      for (let i = 0; i < offsets.length; i += 1) {
        const pulse = Math.sin(time * 9 + i * 2.1) * 0.5 + 0.5;
        const ox = lerp(offsets[i].ox, offsets[i].ox * 0.55, pull);
        const oy = lerp(offsets[i].oy, -90 * unit, pull) + Math.sin(time * 5 + i) * 3 * unit;
        drawEnergyOrb(ctx, theme, kx + ox, kBottom + oy, (7.5 + pulse * 1.5) * orbGrow * unit, pulse);
      }
    }

    const crestY = lerp(height + 16 * unit, height - 24 * unit, rise);
    drawWaveLayer(ctx, crestY - 4 * unit, (5 + charge * 3) * unit, 0.025, s * 1.15, hexToRgba("#052f59", 0.94), hexToRgba(theme.glow, 0.9), 1);
    drawWaveLayer(ctx, crestY + 8 * unit, (4 + charge * 2.5) * unit, 0.036, -s * 1.5, hexToRgba("#074d82", 0.96), hexToRgba(theme.accent, 0.92), 1);
    drawFoamSprinkles(ctx, theme, time, crestY, 5 * unit, 0.85 * rise, 92);

    if (charge > 0.04) h.drawSkillBanner(ctx, theme, ease(clamp01(charge * 3.0)));
  }

  function beat2SplashWipe(ctx, theme, time, p) {
    let leftX = -40;
    let rightX = width + 60;
    if (p < 0.45) rightX = lerp(-40, width + 60, ease(p / 0.45));
    else if (p > 0.55) leftX = lerp(-40, width + 60, ease((p - 0.55) / 0.45));

    ctx.save();
    const grad = ctx.createLinearGradient(leftX, 0, Math.max(leftX + 10, rightX), 0);
    grad.addColorStop(0, "#03244a");
    grad.addColorStop(0.5, "#0284c7");
    grad.addColorStop(0.88, "#38bdf8");
    grad.addColorStop(1, "#e0f2fe");
    ctx.fillStyle = grad;
    ctx.fillRect(leftX, -24, Math.max(0, rightX - leftX), height + 48);

    const edgeX = p < 0.45 ? rightX : leftX;
    ctx.fillStyle = theme.accent;
    for (let y = -16; y < height + 24; y += 16) {
      const wobble = Math.sin(y * 0.09 + time * 26) * 14 * unit;
      ctx.beginPath();
      ctx.arc(edgeX + wobble, y, (10 + (y % 3) * 4) * unit, 0, Math.PI * 2);
      ctx.fill();
    }
    if (p >= 0.44 && p <= 0.56) h.fill(ctx, theme.accent, 0.36);
    ctx.restore();
  }

  function beat3SideShot(ctx, theme, time, bossVisual, p) {
    const seaY = 178 * unit;
    const kxBase = 114 * unit;
    const kyBase = 152 * unit;
    const mouthX = 162 * unit;
    const mouthY = 148 * unit;
    const bxBase = 366 * unit;
    const bossFeetY = seaY + 12 * unit;
    const chargeEnd = 0.36;
    const hitPoint = 0.7;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, seaY);
    skyGrad.addColorStop(0, "#020714");
    skyGrad.addColorStop(1, "#07284a");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-24, -24, width + 48, seaY + 30);

    if (p >= chargeEnd && p <= hitPoint + 0.08) {
      h.speedLines(ctx, 0, hexToRgba(theme.glow, 0.25), 34, 1180, time);
    }
    drawRain(ctx, theme, time, seaY, 0.5);

    const s = time * 3.8;
    drawWaveLayer(ctx, seaY - 6 * unit, 4 * unit, 0.025, s, "#04294f", hexToRgba(theme.glow, 0.55), 1);

    const pullBack = p < chargeEnd ? ease(p / chargeEnd) * 14 * unit : Math.max(0, 1 - (p - chargeEnd) * 5) * 14 * unit;
    const kyogreX = kxBase - pullBack;
    const kyogreY = kyBase + Math.sin(time * 5.2) * 3 * unit;
    h.drawUnit(ctx, theme, kyogreX, kyogreY, 102 * unit, {
      spriteUrl: theme.sprite,
      maxW: 158 * unit,
      flipX: h.shouldFlip(theme, 1),
      rot: p < chargeEnd ? -0.05 : 0.04,
      mode: p > chargeEnd - 0.06 && p < chargeEnd + 0.05 ? "flash" : "normal",
    });

    let bx = bxBase;
    let by = bossFeetY;
    let bRot = 0;
    let bMode = "normal";
    let bAlpha = 1;

    if (p >= hitPoint) {
      const hp = (p - hitPoint) / (1 - hitPoint);
      bx = lerp(bxBase, width + 64 * unit, easeIn(hp * 1.15));
      by = lerp(bossFeetY, -34 * unit, ease(hp));
      bRot = hp * 0.92;
      bMode = hp < 0.24 ? "flash" : "normal";
      bAlpha = 1 - clamp01((hp - 0.72) / 0.28);
    }

    h.drawUnit(ctx, theme, bx, by, 86 * unit, {
      spriteUrl: bossVisual.sprite,
      maxW: 96 * unit,
      anchor: "bottom",
      flipX: false,
      rot: bRot,
      alpha: bAlpha,
      mode: bMode,
      fallbackColor: bossVisual.color,
    });

    drawWaveLayer(ctx, seaY + 6 * unit, 5 * unit, 0.032, -s * 1.35, hexToRgba("#03325e", 0.92), hexToRgba(theme.accent, 0.78), 1);

    if (p < chargeEnd) {
      const k = ease(p / chargeEnd);
      const offsets = [
        { x: -34 * unit, y: -38 * unit },
        { x: 10 * unit, y: -50 * unit },
        { x: -16 * unit, y: 26 * unit },
      ];
      for (let i = 0; i < 3; i += 1) {
        drawEnergyOrb(ctx, theme, lerp(kyogreX + offsets[i].x, mouthX, k), lerp(kyogreY + offsets[i].y, mouthY, k), lerp(6.5, 9, k) * unit, 0.5 + 0.5 * Math.sin(time * 14 + i));
      }
      if (k > 0.72) h.circle(ctx, mouthX, mouthY, ((k - 0.72) / 0.28) * 22 * unit, hexToRgba(theme.glow, 0.45));
    } else if (p < hitPoint) {
      const tp = easeIn((p - chargeEnd) / (hitPoint - chargeEnd));
      const px = lerp(mouthX, bxBase - 22 * unit, tp);
      const py = mouthY + 2 * unit;
      const tailX = Math.max(mouthX - 8 * unit, px - 145 * unit);
      const beamGrad = ctx.createLinearGradient(tailX, py, px, py);
      beamGrad.addColorStop(0, hexToRgba(theme.primary, 0));
      beamGrad.addColorStop(0.65, hexToRgba(theme.glow, 0.68));
      beamGrad.addColorStop(1, hexToRgba(theme.accent, 0.94));
      ctx.save();
      ctx.fillStyle = beamGrad;
      ctx.fillRect(tailX, py - 9 * unit, Math.max(4, px - tailX), 18 * unit);

      drawEnergyOrb(ctx, theme, px, py, 12.5 * unit, 0.7);
      ctx.strokeStyle = theme.accent;
      ctx.lineWidth = 5 * unit;
      ctx.beginPath();
      ctx.arc(px - 8 * unit, py, 26 * unit, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();

      ctx.strokeStyle = theme.glow;
      ctx.lineWidth = 9 * unit;
      ctx.beginPath();
      ctx.arc(px - 15 * unit, py, 30 * unit, -Math.PI * 0.36, Math.PI * 0.36);
      ctx.stroke();

      ctx.fillStyle = theme.accent;
      for (let i = 0; i < 6; i += 1) {
        const sx = px - i * 16 * unit;
        if (sx >= mouthX - 10 * unit) ctx.fillRect(Math.round(sx), Math.round(seaY - (4 + (i % 3) * 5) * unit), 4 * unit, 3 * unit);
      }
      ctx.restore();
    } else {
      const hp = (p - hitPoint) / (1 - hitPoint);
      if (hp < 0.22) h.fill(ctx, theme.accent, (1 - hp / 0.22) * 0.42);
      ctx.save();
      const ringR = (18 + ease(hp) * 105) * unit;
      ctx.strokeStyle = hexToRgba(theme.accent, (1 - hp) * 0.92);
      ctx.lineWidth = Math.max(1, (1 - hp) * 5 * unit);
      ctx.beginPath();
      ctx.ellipse(bxBase - 8 * unit, mouthY, ringR * 0.55, ringR, 0, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = hexToRgba(theme.accent, 1 - hp);
      for (let i = 0; i < 14; i += 1) {
        ctx.fillRect(
          Math.round(bxBase + (rand(i + 2) * 110 + 18) * ease(hp) * unit),
          Math.round(mouthY - (rand(i + 15) * 125 + 8) * ease(hp) * unit),
          3.5 * unit,
          3.5 * unit
        );
      }
      ctx.restore();
    }

    if (p < 0.28) h.drawSkillBanner(ctx, theme, 1 - ease(p / 0.28));
  }

  function beat4Drop(ctx, theme, time, bossVisual, p) {
    const t = h.getTarget();
    const groundY = getBossFeetY();
    const waterY = 128 * unit;
    const pauseEnd = 0.36;

    drawStormSky(ctx, theme, time, waterY, 0.72, 0);
    drawRain(ctx, theme, time, height, 0.58);
    drawWaveLayer(ctx, waterY, 3.5 * unit, 0.024, time * 2.4, hexToRgba("#032852", 0.68), hexToRgba(theme.glow, 0.62), 1);

    const ringPulse = (time * 2.1) % 1;
    ctx.save();
    ctx.strokeStyle = hexToRgba(theme.accent, (1 - ringPulse) * 0.62);
    ctx.lineWidth = 1.6 * unit;
    ctx.beginPath();
    ctx.ellipse(t.x, groundY - 4 * unit, (14 + ringPulse * 34) * unit, (5 + ringPulse * 9) * unit, 0, 0, Math.PI * 2);
    ctx.stroke();

    if (p >= pauseEnd - 0.06) {
      ctx.fillStyle = hexToRgba(theme.glow, clamp01((p - (pauseEnd - 0.06)) / 0.25) * 0.28);
      ctx.fillRect(t.x - 16 * unit, -24, 32 * unit, groundY + 24);
    }
    ctx.restore();

    if (p >= pauseEnd) {
      const fp = easeIn((p - pauseEnd) / (1 - pauseEnd));
      const dropY = lerp(-44 * unit, groundY, fp);
      ctx.save();
      ctx.strokeStyle = hexToRgba(theme.accent, 0.65 * fp);
      ctx.lineWidth = 2 * unit;
      for (let i = -1; i <= 1; i += 1) {
        const lx = t.x + i * 20 * unit;
        ctx.beginPath();
        ctx.moveTo(lx, Math.max(-24, dropY - 96 * unit));
        ctx.lineTo(lx, Math.max(-24, dropY - 38 * unit));
        ctx.stroke();
      }
      ctx.restore();

      h.drawUnit(ctx, theme, t.x, dropY, 76 * unit, {
        spriteUrl: bossVisual.sprite,
        maxW: 84 * unit,
        anchor: "bottom",
        flipX: false,
        rot: lerp(0.55, 0.04, fp),
        fallbackColor: bossVisual.color,
      });
    }
  }

  function beat5Geyser(ctx, theme, time, damage, p) {
    const t = h.getTarget();
    const groundY = getBossFeetY();
    const impactY = groundY - 4 * unit;

    if (p < 0.065) {
      h.fill(ctx, p < 0.032 ? theme.flashHit : theme.flashMid, 0.94);
      h.flare(ctx, t.x, impactY, Math.max(width, height), Math.max(width, height) * 0.24, 14 * unit, p < 0.032 ? theme.stroke : theme.accent);
      return;
    }

    const fade = 1 - clamp01((p - 0.56) / 0.44);
    const out = ease(p);
    const shake = (1 - out) * 14 * unit;
    ctx.save();
    ctx.translate((rand(Math.floor(time * 52)) - 0.5) * shake, (rand(Math.floor(time * 52) + 9) - 0.5) * shake);

    const drain = easeIn(clamp01((p - 0.48) / 0.52));
    const waterY = lerp(128 * unit, height + 30 * unit, drain);
    drawStormSky(ctx, theme, time, waterY, 0.52 * fade, 0);
    drawRain(ctx, theme, time, height, 0.35 * fade);
    drawWaveLayer(ctx, waterY, 4 * unit * fade, 0.025, time * 2.8, hexToRgba("#032c59", 0.62 * fade), hexToRgba(theme.glow, 0.58 * fade), 1);

    ctx.globalAlpha = fade;
    const glow = ctx.createRadialGradient(t.x, impactY, 4, t.x, impactY, 155 * unit * (0.4 + out * 0.72));
    glow.addColorStop(0, hexToRgba(theme.accent, 0.85));
    glow.addColorStop(0.45, hexToRgba(theme.glow, 0.42));
    glow.addColorStop(1, hexToRgba(theme.primary, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.ellipse(t.x, impactY, 165 * unit, 62 * unit, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 3 * unit;
    const ringColors = [theme.accent, theme.glow, theme.primary];
    for (let i = 0; i < 3; i += 1) {
      const r = Math.max(0.1, (out - i * 0.14) * 208 * unit);
      ctx.strokeStyle = ringColors[i];
      ctx.beginPath();
      ctx.ellipse(t.x, impactY, r, Math.max(0.1, r * 0.35), 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    const geyserLife = 1 - clamp01((p - 0.16) / 0.64);
    if (geyserLife > 0.02) {
      const gW = lerp(16, 62, Math.sin(clamp01(p * 1.4) * Math.PI)) * unit;
      const gH = lerp(40, 215, ease(p * 2.1)) * unit;
      const gGrad = ctx.createLinearGradient(t.x - gW, impactY, t.x + gW, impactY);
      gGrad.addColorStop(0, hexToRgba(theme.primary, 0));
      gGrad.addColorStop(0.28, hexToRgba(theme.glow, 0.68 * geyserLife));
      gGrad.addColorStop(0.5, hexToRgba(theme.accent, 0.9 * geyserLife));
      gGrad.addColorStop(0.72, hexToRgba(theme.glow, 0.68 * geyserLife));
      gGrad.addColorStop(1, hexToRgba(theme.primary, 0));
      ctx.fillStyle = gGrad;
      ctx.fillRect(t.x - gW, impactY - gH, gW * 2, gH + 14 * unit);

      ctx.fillStyle = hexToRgba(theme.accent, 0.85 * geyserLife);
      for (let i = -3; i <= 3; i += 1) {
        const crownX = t.x + i * (gW * 0.32);
        const crownH = (16 + (3 - Math.abs(i)) * 11) * geyserLife * unit;
        ctx.beginPath();
        ctx.moveTo(crownX - 8 * unit, impactY + 4 * unit);
        ctx.lineTo(crownX + i * 3 * unit, impactY - crownH);
        ctx.lineTo(crownX + 8 * unit, impactY + 4 * unit);
        ctx.closePath();
        ctx.fill();
      }
    }

    const gravT = clamp01((p - 0.06) / 0.94);
    for (let i = 0; i < splashDrops.length; i += 1) {
      const d = splashDrops[i];
      ctx.fillStyle = d.tint === "accent" ? theme.accent : d.tint === "glow" ? theme.glow : theme.spark;
      ctx.fillRect(Math.round(t.x + d.vx * gravT * 0.95 * unit), Math.round(impactY + (d.vy * gravT + 260 * gravT * gravT) * unit), d.size * unit, d.size * unit);
    }

    h.drawDamageCounter(ctx, theme, damage, p);
    ctx.restore();
  }

  return Object.freeze({
    getActorMask(theme, time) {
      if (time < 0) return { hideMain: false, hideBoss: false };
      const pt = theme.phaseTimes;
      const wipeMid = lerp(pt.wipeStart, pt.wipeEnd, 0.45);
      return {
        hideMain: true,
        hideBoss: time >= wipeMid && time < time < theme.hitTime,
      };
    },
    getSkipTarget(theme, time) {
      const pt = theme.phaseTimes;
      if (time < pt.wipeEnd) return pt.wipeEnd;
      if (time < theme.hitTime) return theme.hitTime;
      if (time >= theme.hitTime + 0.35 && time < theme.duration) return theme.duration;
      return null;
    },
    render(ctx, theme, { time, damage, bossVisual }) {
      const pt = theme.phaseTimes;
      if (time < pt.wipeStart) beat1Flood(ctx, theme, time, time / pt.wipeStart);
      else if (time < pt.wipeEnd) beat2SplashWipe(ctx, theme, time, (time - pt.wipeStart) / (pt.wipeEnd - pt.wipeStart));
      else if (time < pt.dropStart) beat3SideShot(ctx, theme, time, bossVisual, (time - pt.wipeEnd) / (pt.dropStart - pt.wipeEnd));
      else if (time < theme.hitTime) beat4Drop(ctx, theme, time, bossVisual, (time - pt.dropStart) / (theme.hitTime - pt.dropStart));
      else beat5Geyser(ctx, theme, time, damage, (time - theme.hitTime) / (theme.duration - theme.hitTime));
    },
  });
}
