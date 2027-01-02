import { clamp01, ease, easeIn, lerp, rand, hexToRgba } from "./helpers.js";

const DEFAULT_SIL_URL = "./assets/rayquaza_cloud_sil.webp";

function buildPixelClouds(width, height, unit, isFront) {
  const clouds = [];
  const count = isFront ? 10 : 8;
  for (let i = 0; i < count; i += 1) {
    const seed = isFront ? 101 + i * 17 : 31 + i * 13;
    const baseW = (isFront ? 54 + rand(seed) * 68 : 72 + rand(seed) * 86) * unit;
    const baseH = (isFront ? 11 + rand(seed + 3) * 10 : 9 + rand(seed + 5) * 9) * unit;
    const yBand = isFront
      ? lerp(height * 0.28, height * 0.96, i / Math.max(1, count - 1))
      : lerp(height * 0.08, height * 0.78, i / Math.max(1, count - 1));
    clouds.push({
      x: rand(seed + 7) * (width + baseW) - baseW * 0.5,
      y: yBand,
      w: baseW,
      h: baseH,
      speed: (isFront ? 28 + rand(seed + 9) * 34 : 11 + rand(seed + 11) * 14) * unit,
      dir: i % 2 === 0 ? 1 : -1,
      alpha: isFront ? 0.55 + rand(seed + 2) * 0.34 : 0.24 + rand(seed + 4) * 0.22,
      capOffset: (rand(seed + 6) - 0.5) * baseW * 0.36,
      capW: baseW * (0.42 + rand(seed + 8) * 0.26),
      lower: i >= count - 3,
    });
  }
  return clouds;
}

function buildStars(width, height, count = 42) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    const s = 17 + i * 11;
    stars.push({
      x: rand(s) * width,
      y: rand(s + 3) * height,
      size: i % 5 === 0 ? 3 : i % 2 === 0 ? 2 : 1.4,
      phase: rand(s + 7) * Math.PI * 2,
      warm: i % 6 === 0,
    });
  }
  return stars;
}

function buildNebulaBlobs(width, height, unit) {
  return [
    { x: width * 0.08, y: height * 0.42, r: 165 * unit, col: "#c026d3", a: 0.44 },
    { x: width * 0.14, y: height * 0.78, r: 145 * unit, col: "#7c3aed", a: 0.46 },
    { x: width * 0.92, y: height * 0.38, r: 170 * unit, col: "#a855f7", a: 0.45 },
    { x: width * 0.88, y: height * 0.76, r: 150 * unit, col: "#ec4899", a: 0.36 },
    { x: width * 0.5, y: height * 0.48, r: 175 * unit, col: "#1d4ed8", a: 0.42 },
    { x: width * 0.5, y: height * 0.28, r: 130 * unit, col: "#312e81", a: 0.48 },
  ];
}

function buildStarRain(width, height, unit) {
  return [
    { x: 0.11, y: 0.24, r: 34, fl: 68, d: 0.06, dur: 0.48, dbl: false, tint: "gold" },
    { x: 0.3, y: 0.29, r: 24, fl: 38, d: 0.11, dur: 0.44, dbl: true, tint: "gold" },
    { x: 0.88, y: 0.22, r: 38, fl: 64, d: 0.14, dur: 0.48, dbl: false, tint: "gold" },
    { x: 0.16, y: 0.56, r: 46, fl: 82, d: 0.19, dur: 0.52, dbl: true, tint: "peach" },
    { x: 0.65, y: 0.22, r: 21, fl: 32, d: 0.22, dur: 0.42, dbl: true, tint: "white" },
    { x: 0.79, y: 0.76, r: 30, fl: 58, d: 0.27, dur: 0.48, dbl: false, tint: "gold" },
    { x: 0.67, y: 0.58, r: 19, fl: 30, d: 0.31, dur: 0.4, dbl: true, tint: "white" },
    { x: 0.38, y: 0.82, r: 36, fl: 60, d: 0.36, dur: 0.46, dbl: false, tint: "gold" },
    { x: 0.81, y: 0.19, r: 15, fl: 22, d: 0.41, dur: 0.38, dbl: false, tint: "peach" },
    { x: 0.54, y: 0.16, r: 14, fl: 24, d: 0.46, dur: 0.38, dbl: false, tint: "white" },
    { x: 0.27, y: 0.48, r: 26, fl: 44, d: 0.51, dur: 0.44, dbl: false, tint: "white" },
    { x: 0.62, y: 0.78, r: 16, fl: 26, d: 0.55, dur: 0.38, dbl: true, tint: "gold" },
  ].map((s) => ({
    x: s.x * width,
    y: s.y * height,
    r: s.r * unit,
    fl: s.fl * unit,
    d: s.d,
    dur: s.dur,
    dbl: s.dbl,
    tint: s.tint,
  }));
}

function buildDebris(count = 32) {
  const arr = [];
  for (let i = 0; i < count; i += 1) {
    const a = rand(i + 23) * Math.PI * 2;
    const spd = 55 + rand(i + 41) * 165;
    arr.push({
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: i % 3 === 0 ? 4.2 : i % 2 === 0 ? 3 : 2.1,
      tint: i % 4 === 0 ? "gold" : i % 3 === 0 ? "white" : i % 2 === 0 ? "primary" : "pink",
    });
  }
  return arr;
}

const RAY_ANGLES = [-2.74, -2.14, -1.06, -0.44, 0.12, 0.68, 1.88, 2.54];
const CHAIN_OFFSETS = [0.46, 0.34, 0.22, 0.11, 0];
const CHAIN_RADII = [5.5, 9, 13.5, 19, 27];

export function createRayquazaUlt(h) {
  const { width, height, unit } = h;
  const backClouds = buildPixelClouds(width, height, unit, false);
  const frontClouds = buildPixelClouds(width, height, unit, true);
  const stars = buildStars(width, height, 44);
  const nebulaBlobs = buildNebulaBlobs(width, height, unit);
  const starRain = buildStarRain(width, height, unit);
  const debris = buildDebris(32);

  // Lightweight local cache for full-frame 16:9 silhouette asset
  const silCache = new Map();
  function getSilImg(url) {
    const key = url || DEFAULT_SIL_URL;
    let img = silCache.get(key);
    if (!img) {
      img = new Image();
      img.decoding = "async";
      img.src = key;
      silCache.set(key, img);
    }
    return img;
  }
  getSilImg(DEFAULT_SIL_URL);

  function drawCloudBank(ctx, list, time, colorTop, colorBase, alphaScale) {
    if (alphaScale <= 0.01) return;
    ctx.save();
    for (let i = 0; i < list.length; i += 1) {
      const c = list[i];
      const span = width + c.w * 1.4;
      const moved = ((c.x + c.dir * time * c.speed) % span + span) % span;
      const cx = moved - c.w * 0.7;
      const cy = c.y;
      const a = clamp01(c.alpha * alphaScale);
      if (a <= 0.01) continue;

      ctx.fillStyle = hexToRgba(colorBase, a * 0.85);
      ctx.fillRect(Math.round(cx), Math.round(cy), Math.round(c.w), Math.round(c.h));
      ctx.fillStyle = hexToRgba(colorTop, a);
      ctx.fillRect(
        Math.round(cx + (c.w - c.capW) * 0.5 + c.capOffset),
        Math.round(cy - c.h * 0.52),
        Math.round(c.capW),
        Math.round(c.h * 0.58)
      );
      if (c.lower) {
        ctx.fillStyle = hexToRgba(colorBase, a * 0.96);
        ctx.fillRect(
          Math.round(cx - c.w * 0.12),
          Math.round(cy + c.h * 0.45),
          Math.round(c.w * 1.24),
          Math.round(c.h * 0.9)
        );
      }
    }
    ctx.restore();
  }

  function drawStars(ctx, time, alphaScale) {
    if (alphaScale <= 0.01) return;
    ctx.save();
    for (let i = 0; i < stars.length; i += 1) {
      const s = stars[i];
      const tw = 0.42 + 0.58 * (0.5 + 0.5 * Math.sin(time * 2.6 + s.phase));
      const a = tw * alphaScale;
      ctx.fillStyle = s.warm ? hexToRgba("#fef08a", a) : hexToRgba("#e2e8f0", a);
      const sz = Math.round(s.size * unit);
      ctx.fillRect(Math.round(s.x), Math.round(s.y), sz, sz);
    }
    ctx.restore();
  }

  function drawQuadSegment(ctx, x0, y0, x1, y1, x2, y2, tStart, tEnd, lw, color, alpha) {
    if (alpha <= 0.01 || tEnd <= tStart) return;
    const steps = 16;
    ctx.save();
    ctx.strokeStyle = hexToRgba(color, alpha);
    ctx.lineWidth = lw;
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i <= steps; i += 1) {
      const t = lerp(tStart, tEnd, i / steps);
      const inv = 1 - t;
      const px = inv * inv * x0 + 2 * inv * t * x1 + t * t * x2;
      const py = inv * inv * y0 + 2 * inv * t * y1 + t * t * y2;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  function drawGoldCutIn(ctx, theme, rawP) {
    const p = clamp01(rawP);
    if (p <= 0.01) return;
    const open = ease(clamp01(p * 2.4));
    const bandH = lerp(2 * unit, 44 * unit, open);
    const cy = height * 0.48;
    const gold = theme.gold || "#fde047";

    ctx.save();
    ctx.fillStyle = "rgba(4, 24, 22, 0.94)";
    ctx.fillRect(-20, cy - bandH * 0.5, width + 40, bandH);

    ctx.fillStyle = hexToRgba(gold, 0.9);
    ctx.fillRect(-20, cy - bandH * 0.5, width + 40, 2.2 * unit);
    ctx.fillRect(-20, cy + bandH * 0.5 - 2.2 * unit, width + 40, 2.2 * unit);

    // Sweeping Rayquaza emerald & gold ring markings across letterbox
    ctx.beginPath();
    ctx.rect(0, cy - bandH * 0.5, width, bandH);
    ctx.clip();

    const stripX = lerp(-width * 0.35, width * 1.15, ease(p));
    ctx.fillStyle = hexToRgba("#059669", 0.55);
    ctx.fillRect(0, cy - 11 * unit, width, 22 * unit);

    ctx.strokeStyle = gold;
    ctx.lineWidth = 3.2 * unit;
    for (let i = 0; i < 4; i += 1) {
      const rx = stripX - i * 86 * unit;
      ctx.beginPath();
      ctx.arc(rx, cy, 13 * unit, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(rx + 13 * unit, cy);
      ctx.lineTo(rx + 73 * unit, cy);
      ctx.stroke();
    }

    if (p > 0.62) {
      const flash = (p - 0.62) / 0.38;
      h.flare(ctx, width * 0.5, cy, width * 0.72 * flash, 26 * unit * flash, 5 * unit, "#fefce8");
    }
    ctx.restore();
  }

  function beat1CloudLayer(ctx, theme, time, rawP) {
    const p = clamp01(rawP);
    const intro = ease(clamp01(p * 1.8));
    const gold = theme.gold || "#fde047";

    const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
    skyGrad.addColorStop(0, "#052a2b");
    skyGrad.addColorStop(0.54, "#0d5949");
    skyGrad.addColorStop(1, "#139463");
    ctx.fillStyle = skyGrad;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    // Subtle emerald backlight halo behind Rayquaza silhouette
    const halo = ctx.createRadialGradient(
      width * 0.5,
      height * 0.52,
      10 * unit,
      width * 0.5,
      height * 0.52,
      200 * unit
    );
    halo.addColorStop(0, hexToRgba("#5eead4", 0.24 * intro));
    halo.addColorStop(0.6, hexToRgba("#10b981", 0.1 * intro));
    halo.addColorStop(1, "rgba(5, 42, 43, 0)");
    ctx.fillStyle = halo;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    // Back parallax pixel clouds
    drawCloudBank(ctx, backClouds, time, "#6ee7b7", "#1f8a78", 0.78);

    // Full-frame isolated Rayquaza silhouette (.webp)
    const silImg = getSilImg(theme.spriteSil || DEFAULT_SIL_URL);
    const bob = Math.sin(time * 2.1) * 3.5 * unit;
    const zoom = lerp(1.0, 1.07, ease(p));
    if (silImg.complete && silImg.naturalWidth > 0) {
      const iw = silImg.naturalWidth;
      const ih = silImg.naturalHeight;
      const scale = Math.max(width / iw, height / ih) * zoom;
      const dw = iw * scale;
      const dh = ih * scale;
      const dx = (width - dw) * 0.5;
      const dy = height - dh + bob + 3 * unit;
      ctx.save();
      ctx.globalAlpha = clamp01(0.45 + intro * 0.55);
      ctx.drawImage(silImg, Math.round(dx), Math.round(dy), Math.round(dw), Math.round(dh));
      ctx.restore();
    } else {
      h.drawUnit(ctx, theme, width * 0.5, height * 0.92 + bob, 165 * unit, {
        spriteUrl: theme.sprite,
        maxW: width * 0.72,
        anchor: "bottom",
        mode: "dark",
      });
    }

    // Front parallax pixel clouds overlapping mid-body & sealing bottom seam
    drawCloudBank(ctx, frontClouds, time, "#99f6e4", "#2f9f8e", 0.88);

    // Soft jade bottom fade locking the seam completely
    const seamGrad = ctx.createLinearGradient(0, height * 0.78, 0, height + 10);
    seamGrad.addColorStop(0, "rgba(19, 148, 99, 0)");
    seamGrad.addColorStop(1, "rgba(16, 128, 90, 0.88)");
    ctx.fillStyle = seamGrad;
    ctx.fillRect(-24, height * 0.76, width + 48, height * 0.28);

    if (p > 0.08 && p < 0.76) {
      h.drawSkillBanner(ctx, theme, ease(clamp01((p - 0.08) * 3.5)));
    }
    if (p > 0.7) {
      drawGoldCutIn(ctx, theme, (p - 0.7) / 0.3);
    }

    // Subtle rising emerald-gold spark flecks before cut
    if (p > 0.48) {
      const k = (p - 0.48) / 0.52;
      ctx.save();
      for (let i = 0; i < 10; i += 1) {
        const px = rand(i + 83) * width;
        const py = height - ((k * 1.4 + rand(i + 29)) % 1) * height * 0.9;
        ctx.fillStyle = i % 2 === 0 ? hexToRgba(gold, 0.75 * k) : hexToRgba("#5eead4", 0.65 * k);
        ctx.fillRect(Math.round(px), Math.round(py), 3 * unit, 3 * unit);
      }
      ctx.restore();
    }
  }

  function beat2HorizonAndLaunch(ctx, theme, time, bossVisual, rawP) {
    const p = clamp01(rawP);
    const gold = theme.gold || "#fde047";
    const orange = theme.meteorOrange || "#f97316";

    if (p < 0.44) {
      const hp = p / 0.44;
      const horizonY = height * 0.49;

      // Desolate dusk sky
      const sky = ctx.createLinearGradient(0, 0, 0, horizonY);
      sky.addColorStop(0, "#3b3544");
      sky.addColorStop(0.68, "#5c5360");
      sky.addColorStop(1, "#a7b4ba");
      ctx.fillStyle = sky;
      ctx.fillRect(-24, -24, width + 48, horizonY + 26);

      // Pale glow at exact horizon center behind distant Boss
      const hg = ctx.createRadialGradient(width * 0.5, horizonY, 6 * unit, width * 0.5, horizonY, 130 * unit);
      hg.addColorStop(0, "rgba(241, 245, 249, 0.85)");
      hg.addColorStop(1, "rgba(167, 180, 186, 0)");
      ctx.fillStyle = hg;
      ctx.fillRect(-24, 0, width + 48, horizonY + 12);

      // Dusty flat plain below horizon
      const gnd = ctx.createLinearGradient(0, horizonY, 0, height);
      gnd.addColorStop(0, "#242129");
      gnd.addColorStop(0.45, "#473c38");
      gnd.addColorStop(1, "#3b322e");
      ctx.fillStyle = gnd;
      ctx.fillRect(-24, horizonY, width + 48, height - horizonY + 24);

      // Low horizon ridge band
      ctx.fillStyle = "#19171e";
      ctx.fillRect(-24, horizonY - 4 * unit, width + 48, 8 * unit);

      // Small distant Boss standing alone against horizon
      h.drawUnit(ctx, theme, width * 0.5, horizonY + 24 * unit, lerp(42, 48, hp) * unit, {
        spriteUrl: bossVisual.sprite,
        maxW: 54 * unit,
        anchor: "bottom",
        fallbackColor: bossVisual.color,
      });

      if (hp > 0.78) {
        h.fill(ctx, "#fef9c3", (hp - 0.78) / 0.22 * 0.65);
      }
      return;
    }

    // Sub-phase 2b: Cosmic starry sky + golden meteor arc shooting upward
    const mp = (p - 0.44) / 0.56;
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#0b0820");
    sky.addColorStop(0.55, "#191242");
    sky.addColorStop(1, "#120d2e");
    ctx.fillStyle = sky;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    drawStars(ctx, time, 0.9);

    const x0 = width * 0.28;
    const y0 = height + 18 * unit;
    const x1 = width * 0.36;
    const y1 = height * 0.26;
    const x2 = width * 0.66;
    const y2 = height * 0.14;
    const headT = ease(clamp01(mp * 1.12));
    const tailT = Math.max(0, headT - 0.68);

    drawQuadSegment(ctx, x0, y0, x1, y1, x2, y2, tailT, headT, 20 * unit, orange, 0.42);
    drawQuadSegment(ctx, x0, y0, x1, y1, x2, y2, tailT, headT, 11 * unit, gold, 0.88);
    drawQuadSegment(ctx, x0, y0, x1, y1, x2, y2, tailT + 0.08, headT, 4.5 * unit, "#fefce8", 0.98);

    const inv = 1 - headT;
    const hx = inv * inv * x0 + 2 * inv * headT * x1 + headT * headT * x2;
    const hy = inv * inv * y0 + 2 * inv * headT * y1 + headT * headT * y2;
    h.circle(ctx, hx, hy, 22 * unit, hexToRgba(orange, 0.35));
    h.circle(ctx, hx, hy, 9 * unit, "#fefce8");
    h.flare(ctx, hx, hy, 34 * unit, 34 * unit, 3.8 * unit, gold);
  }

  function beat3MeteorChain(ctx, theme, time, rawP) {
    const p = clamp01(rawP);
    const gold = theme.gold || "#fde047";
    const orange = theme.meteorOrange || "#f97316";
    const crimson = "#ef4444";

    // Cosmic indigo-violet sky with faint warm meteor atmosphere glow
    const bg = ctx.createLinearGradient(0, 0, 0, height);
    bg.addColorStop(0, "#0b0824");
    bg.addColorStop(0.6, "#18133d");
    bg.addColorStop(1, "#0f0b29");
    ctx.fillStyle = bg;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    const leadX = lerp(width * 0.14, width * 0.92, ease(clamp01(p / 0.78)));
    const haze = ctx.createRadialGradient(leadX - 40 * unit, height * 0.5, 10, leadX - 40 * unit, height * 0.5, 195 * unit);
    haze.addColorStop(0, "rgba(251, 146, 60, 0.2)");
    haze.addColorStop(1, "rgba(15, 11, 41, 0)");
    ctx.fillStyle = haze;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    drawStars(ctx, time, 0.85);

    // Subtle red-orange lightning spark flickering upper-left
    if (p > 0.1 && p < 0.62 && Math.sin(time * 38) > -0.3) {
      ctx.save();
      ctx.strokeStyle = hexToRgba("#fb923c", 0.78);
      ctx.lineWidth = 2.4 * unit;
      ctx.beginPath();
      ctx.moveTo(width * 0.16, height * 0.16);
      ctx.lineTo(width * 0.14, height * 0.24);
      ctx.lineTo(width * 0.17, height * 0.29);
      ctx.lineTo(width * 0.15, height * 0.37);
      ctx.stroke();
      ctx.restore();
    }

    const x0 = width * 0.08;
    const y0 = height * 0.45;
    const x1 = width * 0.54;
    const y1 = height * 0.41;
    const x2 = width * 1.05;
    const y2 = height * 0.5;
    const headT = lerp(0.18, 0.96, ease(clamp01(p / 0.8)));

    // Thin golden trajectory rail
    drawQuadSegment(ctx, x0, y0, x1, y1, x2, y2, 0, Math.min(1, headT + 0.06), 2.5 * unit, gold, 0.78);

    // Growing golden meteor chain orbs with red-orange halo on lead spheres
    for (let i = 0; i < CHAIN_OFFSETS.length; i += 1) {
      const ot = headT - CHAIN_OFFSETS[i];
      if (ot <= 0 || ot >= 1.02) continue;
      const inv = 1 - ot;
      const ox = inv * inv * x0 + 2 * inv * ot * x1 + ot * ot * x2;
      const oy = inv * inv * y0 + 2 * inv * ot * y1 + ot * ot * y2;
      const r = CHAIN_RADII[i] * unit;
      const isLead = i >= 3;

      if (isLead) {
        h.circle(ctx, ox, oy, r * 1.55, hexToRgba(crimson, 0.34));
        h.circle(ctx, ox, oy, r * 1.28, hexToRgba(orange, 0.55));
      } else {
        h.circle(ctx, ox, oy, r * 1.32, hexToRgba(orange, 0.28));
      }
      h.circle(ctx, ox, oy, r, gold);
      h.circle(ctx, ox, oy, r * 0.62, "#fefce8");

      if (isLead) {
        h.flare(ctx, ox, oy, r * 2.5, r * 2.5, 2.8 * unit, "#fef9c3");
      }
    }

    // Brief target reticle lock diving down at end of Beat 3
    if (p > 0.72) {
      const lp = (p - 0.72) / 0.28;
      const rx = width * 0.5;
      const ry = height * 0.5;
      const rad = Math.max(2, lerp(110, 26, ease(lp)) * unit);
      h.circle(ctx, rx, ry, rad, hexToRgba(gold, 0.85 * lp), true, 2.6 * unit);
      h.circle(ctx, rx, ry, rad * 0.68, hexToRgba(orange, 0.75 * lp), true, 1.8 * unit);
      h.flare(ctx, rx, ry, (40 + lp * 70) * unit, (40 + lp * 70) * unit, 4 * unit, "#fefce8");
    }
  }

  function beat4FireAndNebula(ctx, theme, time, bossVisual, rawP) {
    const p = clamp01(rawP);
    const gold = theme.gold || "#fde047";
    const orange = theme.meteorOrange || "#f97316";

    if (p < 0.34) {
      // Vertical golden-white flame pillar wipe
      const fp = p / 0.34;
      h.fill(ctx, "#3f2e15", 0.92);
      const pw = lerp(width * 0.26, width * 0.72, Math.sin(clamp01(fp) * Math.PI));
      const cx = width * 0.5;

      const outer = ctx.createLinearGradient(cx - pw * 0.7, 0, cx + pw * 0.7, 0);
      outer.addColorStop(0, "rgba(249, 115, 22, 0)");
      outer.addColorStop(0.26, hexToRgba(orange, 0.88));
      outer.addColorStop(0.5, "#fefce8");
      outer.addColorStop(0.74, hexToRgba(orange, 0.88));
      outer.addColorStop(1, "rgba(249, 115, 22, 0)");
      ctx.fillStyle = outer;
      ctx.fillRect(cx - pw * 0.7, -24, pw * 1.4, height + 48);

      ctx.fillStyle = gold;
      ctx.fillRect(cx - pw * 0.34, -24, pw * 0.68, height + 48);
      ctx.fillStyle = "#fefce8";
      ctx.fillRect(cx - pw * 0.16, -24, pw * 0.32, height + 48);
      return;
    }

    // Sub-phase 4b: Cosmic nebula violet-pink dive framing Boss upper-left & Rayquaza rising bottom
    const sp = (p - 0.34) / 0.66;
    const t = h.getTarget();

    h.fill(ctx, "#100826", 1);
    for (let i = 0; i < nebulaBlobs.length; i += 1) {
      const b = nebulaBlobs[i];
      const ng = ctx.createRadialGradient(b.x, b.y, 8 * unit, b.x, b.y, b.r);
      ng.addColorStop(0, hexToRgba(b.col, b.a * 0.92));
      ng.addColorStop(1, "rgba(16, 8, 38, 0)");
      ctx.fillStyle = ng;
      ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }

    drawStars(ctx, time, 0.7);
    h.speedLines(ctx, -0.58, hexToRgba("#f5d0fe", 0.24), 34, 960, time);

    // Boss hovering upper-left in the cosmic rift
    const bossX = lerp(width * 0.38, width * 0.35, sp);
    const bossY = lerp(height * 0.27, height * 0.24, sp);
    h.drawUnit(ctx, theme, bossX, bossY, 62 * unit, {
      spriteUrl: bossVisual.sprite,
      maxW: 72 * unit,
      mode: sp > 0.78 ? "flash" : "normal",
      fallbackColor: bossVisual.color,
    });

    // Rayquaza surging upward from bottom edge (seams sealed by violet cloud bank)
    const rise = ease(clamp01(sp * 1.4));
    const rX = width * 0.5;
    const rBottom = lerp(height + 46 * unit, height + 6 * unit, rise);
    const rH = lerp(118 * unit, 164 * unit, rise);
    h.drawUnit(ctx, theme, rX, rBottom, rH, {
      spriteUrl: theme.spriteBack || theme.sprite,
      maxW: width * 0.62,
      anchor: "bottom",
      flipX: false,
      mode: sp > 0.85 ? "flash" : "normal",
    });

    const bottomFade = ctx.createLinearGradient(0, height * 0.74, 0, height + 10);
    bottomFade.addColorStop(0, "rgba(49, 10, 74, 0)");
    bottomFade.addColorStop(1, "rgba(30, 7, 56, 0.94)");
    ctx.fillStyle = bottomFade;
    ctx.fillRect(-24, height * 0.72, width + 48, height * 0.32);

    // Final quick convergence flash directly onto target coordinates
    if (sp > 0.78) {
      const k = (sp - 0.78) / 0.22;
      h.circle(ctx, t.x, t.y, lerp(92, 16, ease(k)) * unit, hexToRgba(gold, 0.65 * k), true, 3 * unit);
      h.flare(ctx, t.x, t.y, lerp(40, 140, k) * unit, lerp(40, 140, k) * unit, 5 * unit, "#fefce8");
    }
  }

  function beat5Starburst(ctx, theme, time, damage, rawP) {
    const p = clamp01(rawP);
    const t = h.getTarget();
    const gold = theme.gold || "#fde047";
    const orange = theme.meteorOrange || "#f97316";
    const pink = "#f472b6";

    if (p < 0.065) {
      h.fill(ctx, p < 0.032 ? theme.flashHit : theme.flashMid, 0.95);
      h.flare(
        ctx,
        t.x,
        t.y,
        Math.max(width, height),
        Math.max(width, height) * 0.3,
        14 * unit,
        p < 0.032 ? "#ffffff" : gold
      );
      return;
    }

    const fade = 1 - clamp01((p - 0.62) / 0.38);
    const out = ease(p);
    const shake = (1 - out) * 13 * unit;
    const sx = (rand(Math.floor(time * 52)) - 0.5) * shake;
    const sy = (rand(Math.floor(time * 52) + 9) - 0.5) * shake;
    const dir = t.x >= width * 0.5 ? 1 : -1;

    ctx.save();
    ctx.translate(sx, sy);

    // Rich cosmic blue center framed by vivid violet-pink nebula clouds
    h.fill(ctx, "#0b1130", 0.78 * fade);
    for (let i = 0; i < nebulaBlobs.length; i += 1) {
      const b = nebulaBlobs[i];
      const ng = ctx.createRadialGradient(b.x, b.y, 10 * unit, b.x, b.y, b.r);
      ng.addColorStop(0, hexToRgba(b.col, b.a * fade));
      ng.addColorStop(1, "rgba(11, 17, 48, 0)");
      ctx.fillStyle = ng;
      ctx.fillRect(b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
    }

    drawStars(ctx, time, 0.72 * fade);

    // Looming Rayquaza front sprite suspended above the starburst
    const rH = lerp(112, 140, ease(clamp01(p * 1.4))) * unit;
    h.drawUnit(ctx, theme, width * 0.5 - dir * 18 * unit, height * 0.44, rH, {
      spriteUrl: theme.sprite,
      maxW: width * 0.52,
      flipX: h.shouldFlip(theme, dir),
      alpha: clamp01(p * 3.5) * 0.58 * fade,
      mode: p < 0.14 ? "flash" : "normal",
    });

    ctx.globalAlpha = fade;

    // 8 radial starburst rays shooting from exact center (early beat 5)
    if (p < 0.62) {
      const rayLife = 1 - clamp01((p - 0.24) / 0.38);
      const maxLen = Math.max(width, height) * 0.92;
      const cx = width * 0.5;
      const cy = height * 0.46;
      ctx.save();
      ctx.lineCap = "round";
      for (let i = 0; i < RAY_ANGLES.length; i += 1) {
        const a = RAY_ANGLES[i];
        const ex = cx + Math.cos(a) * maxLen;
        const ey = cy + Math.sin(a) * maxLen;
        ctx.strokeStyle = hexToRgba(orange, 0.45 * rayLife);
        ctx.lineWidth = (15 - (i % 2) * 3) * unit;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        ctx.strokeStyle = hexToRgba(gold, 0.85 * rayLife);
        ctx.lineWidth = (8 - (i % 2) * 1.5) * unit;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();

        ctx.strokeStyle = hexToRgba("#fefce8", 0.95 * rayLife);
        ctx.lineWidth = 3 * unit;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(ex, ey);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Giant crescent rings hugging left & right edges
    const edgeR = Math.max(10, (0.72 + out * 0.35) * height * 0.62);
    const edgeA = clamp01(1 - (p - 0.52) / 0.48) * 0.8;
    if (edgeA > 0.02) {
      h.circle(ctx, -edgeR * 0.42, height * 0.64, edgeR, hexToRgba("#fed7aa", edgeA), true, 4.8 * unit);
      h.circle(ctx, width + edgeR * 0.42, height * 0.56, edgeR * 1.05, hexToRgba(gold, edgeA * 0.9), true, 4.5 * unit);
    }

    // Impact glow at actual Boss coordinate (t.x, t.y)
    const ig = ctx.createRadialGradient(t.x, t.y, 4, t.x, t.y, 130 * unit * (0.4 + out * 0.55));
    ig.addColorStop(0, hexToRgba("#fefce8", 0.78));
    ig.addColorStop(0.4, hexToRgba(gold, 0.46));
    ig.addColorStop(1, "rgba(11, 17, 48, 0)");
    ctx.fillStyle = ig;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 135 * unit, 0, Math.PI * 2);
    ctx.fill();

    // Sequential concentric star-rain flares (Visual Multi-Hit, Single-Commit)
    for (let i = 0; i < starRain.length; i += 1) {
      const s = starRain[i];
      const sp = (p - s.d) / s.dur;
      if (sp <= 0 || sp >= 1) continue;
      const vis = Math.sin(sp * Math.PI);
      const col = s.tint === "white" ? "#f8fafc" : s.tint === "peach" ? "#fdba74" : gold;
      const ringR = Math.max(1, s.r * lerp(0.55, 1.12, ease(sp)));
      h.circle(ctx, s.x, s.y, ringR, hexToRgba(col, 0.8 * vis), true, 1.6 * unit);
      if (s.dbl) {
        h.circle(ctx, s.x, s.y, Math.max(1, ringR * 0.72), hexToRgba("#fefce8", 0.65 * vis), true, 1.2 * unit);
      }
      const flLen = s.fl * lerp(0.65, 1.05, vis);
      h.flare(ctx, s.x, s.y, flLen, flLen, 3.2 * vis * unit, col);
      h.flare(ctx, s.x, s.y, flLen * 0.58, flLen * 0.58, 1.4 * vis * unit, "#ffffff");
    }

    // Explosive gold / emerald / magenta pixel debris
    const tNorm = clamp01((p - 0.05) / 0.95);
    for (let i = 0; i < debris.length; i += 1) {
      const d = debris[i];
      ctx.fillStyle =
        d.tint === "gold"
          ? gold
          : d.tint === "white"
          ? "#fefce8"
          : d.tint === "pink"
          ? pink
          : theme.primary;
      ctx.fillRect(
        Math.round(t.x + d.vx * ease(tNorm) * unit),
        Math.round(t.y + d.vy * ease(tNorm) * unit + tNorm * tNorm * 42 * unit),
        d.size * unit,
        d.size * unit
      );
    }

    h.drawDamageCounter(ctx, theme, damage, p);
    ctx.restore();
  }

  return Object.freeze({
    getActorMask(theme, time) {
      if (time < 0) return { hideMain: false, hideBoss: false };
      return {
        hideMain: true,
        hideBoss: time < theme.hitTime,
      };
    },
    getSkipTarget(theme, time) {
      const pt = theme.phaseTimes;
      if (time < pt.meteorStart) return pt.meteorStart;
      if (time < theme.hitTime) return theme.hitTime;
      if (time >= theme.hitTime + 0.35 && time < theme.duration) return theme.duration;
      return null;
    },
    render(ctx, theme, { time, damage, bossVisual }) {
      const pt = theme.phaseTimes;
      if (time < pt.horizonStart) {
        beat1CloudLayer(ctx, theme, time, time / pt.horizonStart);
      } else if (time < pt.meteorStart) {
        beat2HorizonAndLaunch(ctx, theme, time, bossVisual, (time - pt.horizonStart) / (pt.meteorStart - pt.horizonStart));
      } else if (time < pt.nebulaStart) {
        beat3MeteorChain(ctx, theme, time, (time - pt.meteorStart) / (pt.nebulaStart - pt.meteorStart));
      } else if (time < theme.hitTime) {
        beat4FireAndNebula(ctx, theme, time, bossVisual, (time - pt.nebulaStart) / (theme.hitTime - pt.nebulaStart));
      } else {
        beat5Starburst(ctx, theme, time, damage, (time - theme.hitTime) / (theme.duration - theme.hitTime));
      }
    },
  });
}
    
