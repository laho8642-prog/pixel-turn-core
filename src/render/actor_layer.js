const RAYQUAZA_IMG_SRC = "./assets/rayquaza_back.webp";
const RAY_MAX_W = 96;
const RAY_MAX_H = 84;
const SLICE_H = 2; // Chiều cao mỗi lát (px logic) — giữ mượt 60 FPS và không hở khe

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function createGrid(w, h) {
  const data = new Array(w * h).fill(".");
  const put = (x, y, ch) => {
    const ix = Math.round(x);
    const iy = Math.round(y);
    if (ix < 0 || iy < 0 || ix >= w || iy >= h) return;
    data[iy * w + ix] = ch;
  };
  const rect = (x, y, rw, rh, ch) => {
    for (let dy = 0; dy < rh; dy += 1) {
      for (let dx = 0; dx < rw; dx += 1) put(x + dx, y + dy, ch);
    }
  };
  const applyOutline = (ch = "o") => {
    const snap = data.slice();
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        if (snap[y * w + x] !== ".") continue;
        const near =
          (x > 0 && snap[y * w + x - 1] !== ".") ||
          (x < w - 1 && snap[y * w + x + 1] !== ".") ||
          (y > 0 && snap[(y - 1) * w + x] !== ".") ||
          (y < h - 1 && snap[(y + 1) * w + x] !== ".");
        if (near) data[y * w + x] = ch;
      }
    }
  };
  const mergeFrom = (other) => {
    for (let i = 0; i < data.length; i += 1) {
      if (other.data[i] !== ".") data[i] = other.data[i];
    }
  };
  return { w, h, data, put, rect, applyOutline, mergeFrom };
}

function renderGridToCanvas(grid, palette, scale = 2) {
  const c = document.createElement("canvas");
  c.width = grid.w * scale;
  c.height = grid.h * scale;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  for (let y = 0; y < grid.h; y += 1) {
    for (let x = 0; x < grid.w; x += 1) {
      const ch = grid.data[y * grid.w + x];
      if (ch === ".") continue;
      const color = palette[ch];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return c;
}

function makeWhiteFlashCanvas(srcCanvas) {
  const c = document.createElement("canvas");
  c.width = srcCanvas.width;
  c.height = srcCanvas.height;
  const ctx = c.getContext("2d");
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(srcCanvas, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, c.width, c.height);
  return c;
}

// Tự cắt sát viền trong suốt quanh sprite để căn tâm & bóng đổ chuẩn trên bệ đá
function prepareSpriteCanvas(img) {
  const w = img.naturalWidth || img.width;
  const h = img.naturalHeight || img.height;
  if (!w || !h) throw new Error("Kích thước ảnh không hợp lệ");

  const raw = document.createElement("canvas");
  raw.width = w;
  raw.height = h;
  const rctx = raw.getContext("2d", { willReadFrequently: true });
  rctx.imageSmoothingEnabled = false;
  rctx.drawImage(img, 0, 0, w, h);

  const { data } = rctx.getImageData(0, 0, w, h);
  let minX = w;
  let minY = h;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (data[(y * w + x) * 4 + 3] > 16) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  const sx = maxX >= minX ? minX : 0;
  const sy = maxY >= minY ? minY : 0;
  const sw = maxX >= minX ? maxX - minX + 1 : w;
  const sh = maxY >= minY ? maxY - minY + 1 : h;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = sw;
  colorCanvas.height = sh;
  const cctx = colorCanvas.getContext("2d");
  cctx.imageSmoothingEnabled = false;
  cctx.drawImage(raw, sx, sy, sw, sh, 0, 0, sw, sh);

  return {
    colorCanvas,
    whiteCanvas: makeWhiteFlashCanvas(colorCanvas),
  };
}

function bakePlaceholderSprite() {
  const g = createGrid(20, 20);
  g.rect(7, 2, 6, 3, "G");
  g.rect(5, 5, 10, 10, "G");
  g.rect(7, 7, 6, 6, "y");
  g.rect(8, 8, 4, 4, "d");
  g.rect(7, 15, 6, 3, "r");
  g.applyOutline("o");
  const color = renderGridToCanvas(
    g,
    {
      o: "#04120d",
      d: "#0b4a33",
      G: "#1db363",
      y: "#eab308",
      r: "#d62839",
    },
    2
  );
  return { color, white: makeWhiteFlashCanvas(color) };
}

function drawSlicedSprite(ctx, sprite, x, y, drawW, drawH, actor, elapsed) {
  const srcW = sprite.naturalWidth || sprite.width;
  const srcH = sprite.naturalHeight || sprite.height;
  if (!srcW || !srcH || drawW <= 0 || drawH <= 0) return;

  const isLunging = actor.lungeTimer > 0;
  const lungePhase = isLunging ? 1 - actor.lungeTimer / actor.lungeDuration : 0;
  const lungeArc = isLunging ? Math.sin(lungePhase * Math.PI) : 0;

  const isRecoiling = actor.recoilTimer > 0;
  const recoilRatio = isRecoiling ? actor.recoilTimer / actor.recoilDuration : 0;

  for (let dy = 0; dy < drawH; dy += SLICE_H) {
    const h = Math.min(SLICE_H, drawH - dy);
    const v = (dy + h * 0.5) / drawH;

    let mask;
    if (v < 0.2) {
      mask = ((0.2 - v) / 0.2) * 0.55;
    } else if (v <= 0.4) {
      mask = 0.08;
    } else {
      const bodyT = (v - 0.4) / 0.6;
      mask = 0.14 + Math.pow(bodyT, 1.25) * 1.15;
    }

    const idleAmp = isLunging ? 3.2 : 2.3;
    let waveX = Math.sin(v * 7.4 - elapsed * 3.6) * idleAmp * mask;

    if (isLunging) {
      const dragT = Math.max(0, v - 0.32);
      waveX -= dragT * 9.5 * lungeArc;
    }

    if (isRecoiling) {
      const whip = Math.sin(v * 18 - elapsed * 38) * 4.8 * recoilRatio;
      waveX += whip * (0.25 + v * 0.9);
    }

    const sTop = Math.min(srcH - 1, Math.max(0, Math.floor((dy / drawH) * srcH)));
    const sBot = Math.floor(((dy + h) / drawH) * srcH);
    const sh = Math.max(1, Math.min(srcH - sTop, sBot - sTop));

    ctx.drawImage(
      sprite,
      0,
      sTop,
      srcW,
      sh,
      Math.round(x + waveX),
      Math.round(y + dy),
      drawW,
      h
    );
  }
}

const GOLEM_PALETTE = {
  o: "#070c16",
  s: "#1e293b",
  m: "#475569",
  S: "#64748b",
  h: "#94a3b8",
  H: "#cbd5e1",
  w: "#f1f5f9",
  y: "#eab308",
  Y: "#fef08a",
  r: "#ef4444",
  R: "#fca5a5",
  c: "#dc2626",
  k: "#0b1120",
  a: "#f97316",
};

function bakeGolemFrame(mode = "normal") {
  const W = 36;
  const H = 36;
  const master = createGrid(W, H);
  const isCharge = mode === "charge";
  const isBroken = mode === "broken";
  const slump = isBroken ? 3 : 0;

  const legs = createGrid(W, H);
  legs.rect(11, 25 + slump, 5, 8 - slump, "m");
  legs.rect(11, 25 + slump, 2, 8 - slump, "h");
  legs.rect(10, 32, 7, 2, "s");
  legs.rect(20, 25 + slump, 5, 8 - slump, "m");
  legs.rect(20, 25 + slump, 2, 8 - slump, "S");
  legs.rect(19, 32, 7, 2, "s");
  legs.applyOutline("o");
  master.mergeFrom(legs);

  const body = createGrid(W, H);
  body.rect(10, 12 + slump, 16, 13, "S");
  body.rect(10, 12 + slump, 3, 13, "H");
  body.rect(23, 12 + slump, 3, 13, "s");
  body.rect(11, 22 + slump, 14, 3, "m");
  body.rect(16, 22 + slump, 4, 3, isBroken ? "m" : "y");
  body.rect(12, 13 + slump, 12, 3, "h");
  const coreOuter = isBroken ? "k" : isCharge ? "r" : "c";
  const coreInner = isBroken ? "s" : isCharge ? "Y" : "a";
  body.rect(15, 16 + slump, 6, 4, coreOuter);
  body.rect(16, 17 + slump, 4, 2, coreInner);
  if (isBroken) {
    body.put(13, 15 + slump, "Y");
    body.put(14, 16 + slump, "y");
    body.put(18, 20 + slump, "y");
    body.put(20, 18 + slump, "Y");
    body.put(21, 14 + slump, "y");
  }
  body.applyOutline("o");
  master.mergeFrom(body);

  const helm = createGrid(W, H);
  helm.rect(13, 6 + slump, 10, 6, "S");
  helm.rect(13, 6 + slump, 2, 6, "H");
  helm.rect(21, 6 + slump, 2, 6, "s");
  helm.rect(14, 5 + slump, 8, 1, "h");
  helm.rect(11, 4 + slump, 2, 4, "h");
  helm.put(10, 3 + slump, "w");
  helm.rect(23, 4 + slump, 2, 4, "m");
  helm.put(25, 3 + slump, "h");
  helm.rect(14, 8 + slump, 7, 2, "k");
  const eyeColor = isBroken ? "y" : isCharge ? "R" : "r";
  helm.put(15, 8 + slump, eyeColor);
  helm.put(18, 8 + slump, eyeColor);
  if (isCharge) {
    helm.put(15, 9 + slump, "r");
    helm.put(18, 9 + slump, "r");
  }
  helm.applyOutline("o");
  master.mergeFrom(helm);

  const plates = createGrid(W, H);
  const pShiftY = isBroken ? 5 : isCharge ? -1 : 0;
  plates.rect(3, 10 + pShiftY, 6, 9, "S");
  plates.rect(3, 10 + pShiftY, 2, 9, "H");
  plates.rect(4, 13 + pShiftY, 4, 2, isCharge ? "r" : isBroken ? "y" : "m");
  plates.rect(27, 10 + pShiftY, 6, 9, "m");
  plates.rect(27, 10 + pShiftY, 2, 9, "h");
  plates.rect(28, 13 + pShiftY, 4, 2, isCharge ? "r" : isBroken ? "y" : "s");
  plates.applyOutline("o");
  master.mergeFrom(plates);

  const fists = createGrid(W, H);
  const fistRaise = isCharge ? -3 : isBroken ? 3 : 0;
  fists.rect(5, 20 + fistRaise, 6, 7, "m");
  fists.rect(5, 20 + fistRaise, 2, 6, "h");
  fists.rect(6, 24 + fistRaise, 4, 2, isCharge ? "a" : "s");
  fists.rect(25, 20 + fistRaise, 6, 7, "m");
  fists.rect(25, 20 + fistRaise, 2, 6, "S");
  fists.rect(26, 24 + fistRaise, 4, 2, isCharge ? "a" : "s");
  fists.applyOutline("o");
  master.mergeFrom(fists);

  return renderGridToCanvas(master, GOLEM_PALETTE, 2);
}

function createActorState({ id, homeX, homeY, baseW, baseH, isBoss = false }) {
  return {
    id,
    homeX,
    homeY,
    baseW,
    baseH,
    isBoss,
    x: homeX,
    y: homeY,
    z: isBoss ? 0 : 4,
    alpha: 1,
    defeatProgress: 0,
    scaleX: 1,
    scaleY: 1,
    lungeTimer: 0,
    lungeDuration: 0.34,
    lungeTargetX: homeX,
    lungeTargetY: homeY,
    lungeColor: "#22c55e",
    recoilTimer: 0,
    recoilDuration: 0.28,
    recoilOffset: 0,
    phase: isBoss ? 1.7 : 0,
  };
}

export function createActorLayer(trailBuffer = null) {
  const placeholder = bakePlaceholderSprite();

  let raySprite = null;
  let rayWhite = null;
  let rayLoadState = "loading";
  let introTimer = 0.42;
  const introDuration = 0.42;

  const main = createActorState({
    id: "main",
    homeX: 154,
    homeY: 190,
    baseW: 88,
    baseH: 78,
    isBoss: false,
  });

  const boss = createActorState({
    id: "boss",
    homeX: 322,
    homeY: 138,
    baseW: 72,
    baseH: 72,
    isBoss: true,
  });

  function applyFittedSize(spriteW, spriteH) {
    const fit = Math.min(RAY_MAX_W / spriteW, RAY_MAX_H / spriteH);
    main.baseW = Math.max(24, Math.round(spriteW * fit));
    main.baseH = Math.max(24, Math.round(spriteH * fit));
  }

  const rayImg = new Image();
  rayImg.decoding = "async";
  rayImg.onload = () => {
    try {
      const processed = prepareSpriteCanvas(rayImg);
      raySprite = processed.colorCanvas;
      rayWhite = processed.whiteCanvas;
      applyFittedSize(raySprite.width, raySprite.height);
      rayLoadState = "ready";
    } catch (err) {
      console.warn("[actor_layer] Không cắt viền tự động được, dùng ảnh gốc:", err);
      raySprite = rayImg;
      rayWhite = null;
      applyFittedSize(rayImg.naturalWidth || 96, rayImg.naturalHeight || 84);
      rayLoadState = "ready";
    }
  };
  rayImg.onerror = () => {
    rayLoadState = "error";
    console.warn(`[actor_layer] Không tải được ảnh sprite: ${RAYQUAZA_IMG_SRC}`);
  };
  rayImg.src = RAYQUAZA_IMG_SRC;

  const golemNormal = bakeGolemFrame("normal");
  const golemCharge = bakeGolemFrame("charge");
  const golemBroken = bakeGolemFrame("broken");
  const golemNormalWhite = makeWhiteFlashCanvas(golemNormal);
  const golemChargeWhite = makeWhiteFlashCanvas(golemCharge);
  const golemBrokenWhite = makeWhiteFlashCanvas(golemBroken);

  let elapsed = 0;

  function playAttack(side, color = "#22c55e") {
    const actor = side === "boss" ? boss : main;
    const target = side === "boss" ? main : boss;

    actor.lungeDuration = side === "boss" ? 0.38 : 0.34;
    actor.lungeTimer = actor.lungeDuration;
    actor.lungeTargetX = actor.homeX + (target.homeX - actor.homeX) * 0.5;
    actor.lungeTargetY = actor.homeY + (target.homeY - actor.homeY) * 0.46;
    actor.lungeColor = color;
    actor.scaleX = 1.16;
    actor.scaleY = 0.88;

    if (trailBuffer) {
      trailBuffer.addStroke({
        x1: actor.isBoss ? actor.homeX : actor.homeX + actor.baseW * 0.26,
        y1: actor.homeY - actor.baseH * (actor.isBoss ? 0.48 : 0.64),
        x2: actor.lungeTargetX + (actor.isBoss ? 0 : 18),
        y2: actor.lungeTargetY - target.baseH * 0.46,
        color,
        widthPx: side === "boss" ? 7 : 5,
        life: 0.32,
      });
    }
  }

  function playHit(side, { isBroken = false, isHeavy = false } = {}) {
    const actor = side === "boss" ? boss : main;
    actor.recoilDuration = isHeavy ? 0.34 : 0.26;
    actor.recoilTimer = actor.recoilDuration;
    actor.recoilOffset = side === "boss" ? 16 : -14;
    actor.scaleX = 0.86;
    actor.scaleY = 1.14;
    actor.z = Math.max(actor.z, isHeavy ? 10 : 7);

    if (trailBuffer) {
      const hitColor = side === "boss" ? (isBroken ? "#facc15" : "#4ade80") : "#ef4444";
      trailBuffer.addBurst({
        x: actor.homeX,
        y: actor.homeY - actor.baseH * 0.45,
        radius: isHeavy ? 22 : 15,
        color: hitColor,
        life: 0.28,
      });
    }
  }

  function resetActors() {
    introTimer = introDuration;
    for (const a of [main, boss]) {
      a.x = a.homeX + (a.isBoss ? 24 : -28);
      a.y = a.homeY + (a.isBoss ? -12 : 10);
      a.z = a.isBoss ? 6 : 10;
      a.alpha = 1;
      a.defeatProgress = 0;
      a.scaleX = 1;
      a.scaleY = 1;
      a.lungeTimer = 0;
      a.recoilTimer = 0;
      a.recoilOffset = 0;
    }
    if (trailBuffer) trailBuffer.clear();
  }

  function updateActor(actor, dt, snap) {
    actor.phase += dt * (actor.isBoss ? 2.2 : 3.0);

    const isDefeated =
      (actor.isBoss && (snap?.phase === "win" || snap?.boss?.hp <= 0)) ||
      (!actor.isBoss && (snap?.phase === "lose" || snap?.main?.hp <= 0));

    if (isDefeated) {
      actor.defeatProgress = Math.min(1, actor.defeatProgress + dt * 2.1);
    } else {
      actor.defeatProgress = Math.max(0, actor.defeatProgress - dt * 5);
    }

    const introRatio = introTimer > 0 ? introTimer / introDuration : 0;
    const easeIntro = introRatio * introRatio;

    const idleHover = actor.isBoss
      ? Math.max(0, Math.sin(actor.phase)) * 1.4
      : 4 + Math.sin(actor.phase) * 2.4;

    let offsetX = actor.isBoss ? easeIntro * 28 : -easeIntro * 30;
    let offsetY = actor.isBoss ? -easeIntro * 14 : easeIntro * 8;
    let jumpZ = idleHover;

    if (actor.lungeTimer > 0) {
      actor.lungeTimer = Math.max(0, actor.lungeTimer - dt);
      const t = 1 - actor.lungeTimer / actor.lungeDuration;
      const arc = Math.sin(t * Math.PI);
      offsetX += (actor.lungeTargetX - actor.homeX) * arc;
      offsetY += (actor.lungeTargetY - actor.homeY) * arc;
      jumpZ += arc * 12;

      if (trailBuffer && Math.random() < 0.72) {
        trailBuffer.addStroke({
          x1: actor.homeX + offsetX - (actor.isBoss ? 10 : -16),
          y1: actor.homeY + offsetY - actor.baseH * (actor.isBoss ? 0.45 : 0.6),
          x2: actor.homeX + offsetX,
          y2: actor.homeY + offsetY - actor.baseH * 0.48,
          color: actor.lungeColor,
          widthPx: 3,
          life: 0.16,
        });
      }
    }

    if (actor.recoilTimer > 0) {
      actor.recoilTimer = Math.max(0, actor.recoilTimer - dt);
      const rArc = Math.sin((1 - actor.recoilTimer / actor.recoilDuration) * Math.PI);
      offsetX += actor.recoilOffset * rArc;
      offsetY -= Math.abs(actor.recoilOffset) * 0.16 * rArc;
    }

    offsetY += actor.defeatProgress * 18;
    actor.alpha = clamp(1 - introRatio * 0.55 - actor.defeatProgress * 0.85, 0.08, 1);

    actor.x += (actor.homeX + offsetX - actor.x) * Math.min(1, dt * 18);
    actor.y += (actor.homeY + offsetY - actor.y) * Math.min(1, dt * 18);
    actor.z = actor.isBoss && (snap?.boss?.isBroken || isDefeated) ? 0 : jumpZ;

    const breathSquash = Math.sin(actor.phase) * (actor.isBoss ? 0.025 : 0.018);
    const targetScaleX = 1 - breathSquash + actor.defeatProgress * 0.08;
    const targetScaleY = 1 + breathSquash - actor.defeatProgress * 0.22;
    actor.scaleX += (targetScaleX - actor.scaleX) * Math.min(1, dt * 11);
    actor.scaleY += (targetScaleY - actor.scaleY) * Math.min(1, dt * 11);
  }

  function update(dt, snap) {
    elapsed += dt;
    if (introTimer > 0) introTimer = Math.max(0, introTimer - dt);
    updateActor(main, dt, snap);
    updateActor(boss, dt, snap);
  }

  function drawShadow(ctx, actor) {
    const heightFactor = clamp(1 - actor.z / 30, 0.5, 1);
    const fade = clamp(1 - actor.defeatProgress * 0.7, 0.2, 1);
    const rx = (actor.isBoss ? 30 : 38) * heightFactor;
    const ry = (actor.isBoss ? 7 : 8) * heightFactor;

    ctx.save();
    ctx.fillStyle = `rgba(3, 7, 14, ${(0.58 * heightFactor * fade).toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(Math.round(actor.x), Math.round(actor.homeY + 1), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMainAuras(ctx, drawX, drawY, drawW, drawH, unitSnap) {
    const cx = drawX + drawW * 0.5;
    const cy = drawY + drawH * 0.5;

    if (unitSnap.shield > 0) {
      const pulse = 0.5 + 0.3 * Math.sin(elapsed * 5);
      ctx.save();
      ctx.strokeStyle = `rgba(56, 189, 248, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(Math.round(cx), Math.round(cy + 2), drawW * 0.52, drawH * 0.48, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "rgba(56, 189, 248, 0.08)";
      ctx.fill();
      ctx.restore();
    }
  }

  function drawBossAuras(ctx, drawX, drawY, drawW, drawH, unitSnap) {
    const cx = drawX + drawW * 0.5;
    const cy = drawY + drawH * 0.5;

    if (unitSnap.isBroken) {
      ctx.save();
      for (let i = 0; i < 3; i += 1) {
        const ang = elapsed * 4 + (Math.PI * 2 * i) / 3;
        const sx = Math.round(cx + Math.cos(ang) * 18);
        const sy = Math.round(drawY + 6 + Math.sin(ang) * 5);
        ctx.fillStyle = i === 0 ? "#fef08a" : "#facc15";
        ctx.fillRect(sx - 2, sy, 5, 2);
        ctx.fillRect(sx, sy - 2, 2, 5);
      }
      ctx.restore();
    } else if (unitSnap.telegraph) {
      const pulse = 0.45 + 0.4 * Math.sin(elapsed * 9);
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(Math.round(cx), Math.round(cy + 2), drawW * 0.54, drawH * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawMainActor(ctx, drawX, drawY, drawW, drawH, unitSnap, flashTimer) {
    if (rayLoadState !== "ready" || !raySprite) {
      const fallback = flashTimer > 0 ? placeholder.white : placeholder.color;
      ctx.drawImage(fallback, Math.round(drawX + drawW * 0.25), Math.round(drawY + drawH * 0.22), 40, 40);
      drawMainAuras(ctx, drawX, drawY, drawW, drawH, unitSnap);
      return;
    }

    const useSprite = flashTimer > 0 && rayWhite ? rayWhite : raySprite;

    let tilt = -main.defeatProgress * 0.24;
    if (main.lungeTimer > 0) {
      tilt += 0.11 * Math.sin((1 - main.lungeTimer / main.lungeDuration) * Math.PI);
    }
    if (main.recoilTimer > 0) {
      tilt -= 0.12 * Math.sin((1 - main.recoilTimer / main.recoilDuration) * Math.PI);
    }

    if (Math.abs(tilt) > 0.005) {
      ctx.save();
      ctx.imageSmoothingEnabled = false;
      ctx.translate(Math.round(drawX + drawW * 0.5), Math.round(drawY + drawH * 0.5));
      ctx.rotate(tilt);
      drawSlicedSprite(ctx, useSprite, -drawW * 0.5, -drawH * 0.5, drawW, drawH, main, elapsed);
      ctx.restore();
    } else {
      drawSlicedSprite(ctx, useSprite, drawX, drawY, drawW, drawH, main, elapsed);
    }

    drawMainAuras(ctx, drawX, drawY, drawW, drawH, unitSnap);
  }

  function drawActor(ctx, actor, unitSnap, flashTimer) {
    const u = unitSnap || {};
    const drawW = Math.round(actor.baseW * actor.scaleX);
    const drawH = Math.round(actor.baseH * actor.scaleY);
    const drawX = Math.round(actor.x - drawW / 2);
    const drawY = Math.round(actor.y - drawH - actor.z);

    ctx.save();
    ctx.globalAlpha = actor.alpha;

    if (actor.isBoss) {
      let sprite;
      if (u.isBroken) sprite = flashTimer > 0 ? golemBrokenWhite : golemBroken;
      else if (u.telegraph) sprite = flashTimer > 0 ? golemChargeWhite : golemCharge;
      else sprite = flashTimer > 0 ? golemNormalWhite : golemNormal;
      ctx.drawImage(sprite, drawX, drawY, drawW, drawH);
      drawBossAuras(ctx, drawX, drawY, drawW, drawH, u);
      ctx.restore();
      return;
    }

    drawMainActor(ctx, drawX, drawY, drawW, drawH, u, flashTimer);
    ctx.restore();
  }

  function render(ctx, snap) {
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    drawShadow(ctx, boss);
    drawShadow(ctx, main);
    drawActor(ctx, boss, snap?.boss, snap?.hitFlash?.boss || 0);
    drawActor(ctx, main, snap?.main, snap?.hitFlash?.main || 0);
    ctx.restore();
  }

  return Object.freeze({
    playAttack,
    playHit,
    resetActors,
    update,
    render,
  });
}
