import { MAIN_UNIT, ROSTER, STAGES, SUPPORT_UNITS } from "../data/units.js";

const MAIN_MAX_W = 96;
const MAIN_MAX_H = 84;
const BOSS_MAX_W = 84;
const BOSS_MAX_H = 80;
const SLICE_H = 2; // Chiều cao lát (px logic) cho uốn lượn Rayquaza

const MAIN_IDLE_PROFILES = Object.freeze({
  rayquaza: Object.freeze({
    baseZ: 4.5,
    hoverAmp: 2.4,
    hoverSecondaryAmp: 0,
    swayAmp: 0,
    idleTilt: 0,
    tiltMult: 1,
    tiltAnchor: "center",
    phaseSpeed: 3.0,
    breathX: 0.018,
    breathY: 0.018,
    lungeLift: 12,
    snakeWave: true,
    alphaWave: 0,
    ghostEcho: false,
    shadowRx: 34,
    shadowRy: 7,
    shadowAlpha: 0.48,
    shadowColor: "3, 7, 14",
    idleFx: "none",
  }),
  groudon: Object.freeze({
    baseZ: 0, // Khóa chặt mặt đất, không bay
    hoverAmp: 0,
    hoverSecondaryAmp: 0,
    swayAmp: 0,
    idleTilt: 0,
    tiltMult: 0.48,
    tiltAnchor: "bottom",
    phaseSpeed: 1.85,
    breathX: 0.02,
    breathY: 0.032,
    lungeLift: 2,
    snakeWave: false,
    alphaWave: 0,
    ghostEcho: false,
    shadowRx: 44,
    shadowRy: 9,
    shadowAlpha: 0.72,
    shadowColor: "8, 3, 2",
    idleFx: "magma_base",
  }),
  kyogre: Object.freeze({
    baseZ: 2, // Trôi thấp sát lớp sương sóng
    hoverAmp: 1.8,
    hoverSecondaryAmp: 0,
    swayAmp: 2.2, // Ghép sin(0.5p) & sin(p) tạo quỹ đạo số 8
    idleTilt: 0.03,
    tiltMult: 0.85,
    tiltAnchor: "center",
    phaseSpeed: 2.35,
    breathX: 0.014,
    breathY: 0.022,
    lungeLift: 7,
    snakeWave: false,
    alphaWave: 0,
    ghostEcho: false,
    shadowRx: 44,
    shadowRy: 9,
    shadowAlpha: 0.54,
    shadowColor: "2, 18, 38",
    idleFx: "water_ripple",
  }),
  giratina: Object.freeze({
    baseZ: 5.5,
    hoverAmp: 2.1,
    hoverSecondaryAmp: 0.9, // Nhịp bay không đều kiểu bóng ma
    swayAmp: 1.6,
    idleTilt: 0.016,
    tiltMult: 0.9,
    tiltAnchor: "center",
    phaseSpeed: 2.2,
    breathX: 0.012,
    breathY: 0.02,
    lungeLift: 9,
    snakeWave: false,
    alphaWave: 0.08,
    ghostEcho: true,
    shadowRx: 26,
    shadowRy: 5,
    shadowAlpha: 0.34,
    shadowColor: "18, 6, 30",
    idleFx: "shadow_rift",
  }),
});

const FALLBACK_MAIN_PROFILE = Object.freeze({
  baseZ: 0,
  hoverAmp: 0,
  hoverSecondaryAmp: 0,
  swayAmp: 0,
  idleTilt: 0,
  tiltMult: 0.7,
  tiltAnchor: "bottom",
  phaseSpeed: 2.0,
  breathX: 0.016,
  breathY: 0.024,
  lungeLift: 4,
  snakeWave: false,
  alphaWave: 0,
  ghostEcho: false,
  shadowRx: 38,
  shadowRy: 8,
  shadowAlpha: 0.6,
  shadowColor: "3, 7, 14",
  idleFx: "none",
});

const BOSS_IDLE_PROFILES = Object.freeze({
  aggron: Object.freeze({
    baseZ: 0,
    hoverAmp: 0,
    hoverSecondaryAmp: 0,
    swayAmp: 0,
    idleTilt: 0,
    tiltMult: 0.55,
    tiltAnchor: "bottom",
    phaseSpeed: 1.8,
    breathX: 0.018,
    breathY: 0.028,
    lungeLift: 2,
    shadowRx: 34,
    shadowRy: 8,
    shadowAlpha: 0.68,
    shadowColor: "3, 7, 14",
  }),
  deoxys: Object.freeze({
    baseZ: 4.5,
    hoverAmp: 2.2,
    hoverSecondaryAmp: 0.6,
    swayAmp: 1.6,
    idleTilt: 0.02,
    tiltMult: 1,
    tiltAnchor: "center",
    phaseSpeed: 2.5,
    breathX: 0.016,
    breathY: 0.022,
    lungeLift: 10,
    shadowRx: 24,
    shadowRy: 5,
    shadowAlpha: 0.4,
    shadowColor: "3, 7, 14",
  }),
});

const FALLBACK_BOSS_PROFILE = Object.freeze({
  baseZ: 0,
  hoverAmp: 0,
  hoverSecondaryAmp: 0,
  swayAmp: 0,
  idleTilt: 0,
  tiltMult: 0.85,
  tiltAnchor: "bottom",
  phaseSpeed: 2.1,
  breathX: 0.02,
  breathY: 0.025,
  lungeLift: 6,
  shadowRx: 30,
  shadowRy: 7,
  shadowAlpha: 0.58,
  shadowColor: "3, 7, 14",
});

const spriteCache = new Map();
const unitByName = new Map();
const unitByRosterId = new Map();

function registerUnit(u) {
  if (u?.name) unitByName.set(u.name, u);
  if (u?.rosterId) unitByRosterId.set(u.rosterId, u);
}
registerUnit(MAIN_UNIT);
if (Array.isArray(ROSTER)) {
  for (const r of ROSTER) registerUnit(r);
}
for (const sp of SUPPORT_UNITS) registerUnit(sp);
for (const st of STAGES) registerUnit(st?.boss);

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function resolveActorProfile(actor, snap) {
  if (actor.isBoss) {
    const key = String(snap?.boss?.name || "").trim().toLowerCase();
    return BOSS_IDLE_PROFILES[key] || FALLBACK_BOSS_PROFILE;
  }
  const u = snap?.main;
  if (u?.rosterId && MAIN_IDLE_PROFILES[u.rosterId]) {
    return MAIN_IDLE_PROFILES[u.rosterId];
  }
  const def = unitByName.get(u?.name);
  if (def?.rosterId && MAIN_IDLE_PROFILES[def.rosterId]) {
    return MAIN_IDLE_PROFILES[def.rosterId];
  }
  const lowerName = String(u?.name || "").trim().toLowerCase();
  if (MAIN_IDLE_PROFILES[lowerName]) return MAIN_IDLE_PROFILES[lowerName];
  if (!u) return MAIN_IDLE_PROFILES[MAIN_UNIT.rosterId] || FALLBACK_MAIN_PROFILE;
  return FALLBACK_MAIN_PROFILE;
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

// Chỉ xóa nền nếu 4 góc đặc (không trong suốt) và đồng màu; đã trong suốt thì giữ nguyên
function removeOpaqueEdgeBg(data, w, h) {
  const corners = [
    0,
    (w - 1) * 4,
    (h - 1) * w * 4,
    ((h - 1) * w + (w - 1)) * 4,
  ];
  let alphaSum = 0;
  for (let i = 0; i < corners.length; i += 1) {
    alphaSum += data[corners[i] + 3];
  }
  if (alphaSum / 4 < 180) return;

  const r0 = data[0];
  const g0 = data[1];
  const b0 = data[2];
  let matchCorners = 0;
  for (let i = 0; i < corners.length; i += 1) {
    const o = corners[i];
    const diff =
      Math.abs(data[o] - r0) +
      Math.abs(data[o + 1] - g0) +
      Math.abs(data[o + 2] - b0);
    if (diff <= 24) matchCorners += 1;
  }
  if (matchCorners < 3) return;

  const total = w * h;
  const visited = new Uint8Array(total);
  const queue = new Int32Array(total);
  let head = 0;
  let tail = 0;

  const isBg = (p) => {
    const o = p * 4;
    if (data[o + 3] < 24) return true;
    return (
      Math.abs(data[o] - r0) +
        Math.abs(data[o + 1] - g0) +
        Math.abs(data[o + 2] - b0) <=
      22
    );
  };
  const push = (x, y) => {
    if (x < 0 || y < 0 || x >= w || y >= h) return;
    const p = y * w + x;
    if (!visited[p] && isBg(p)) {
      visited[p] = 1;
      queue[tail++] = p;
    }
  };

  for (let x = 0; x < w; x += 1) {
    push(x, 0);
    push(x, h - 1);
  }
  for (let y = 1; y < h - 1; y += 1) {
    push(0, y);
    push(w - 1, y);
  }

  while (head < tail) {
    const p = queue[head++];
    data[p * 4 + 3] = 0;
    const x = p % w;
    const y = (p / w) | 0;
    push(x - 1, y);
    push(x + 1, y);
    push(x, y - 1);
    push(x, y + 1);
  }

  // Nền đen trùng màu viền -> bù nhẹ 1px viền đậm sát phần thân sáng để giữ sắc nét
  if ((r0 + g0 + b0) / 3 < 28) {
    const snap = new Uint8Array(total);
    for (let p = 0; p < total; p += 1) {
      if (data[p * 4 + 3] > 24) snap[p] = 1;
    }
    const isBright = (p) => {
      const o = p * 4;
      return data[o] + data[o + 1] + data[o + 2] > 80;
    };
    for (let y = 0; y < h; y += 1) {
      for (let x = 0; x < w; x += 1) {
        const p = y * w + x;
        if (snap[p] || !visited[p]) continue;
        const nearBright =
          (x > 0 && snap[p - 1] && isBright(p - 1)) ||
          (x < w - 1 && snap[p + 1] && isBright(p + 1)) ||
          (y > 0 && snap[p - w] && isBright(p - w)) ||
          (y < h - 1 && snap[p + w] && isBright(p + w));
        if (nearBright) {
          const o = p * 4;
          data[o] = 7;
          data[o + 1] = 12;
          data[o + 2] = 22;
          data[o + 3] = 255;
        }
      }
    }
  }
}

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

  const imgData = rctx.getImageData(0, 0, w, h);
  const { data } = imgData;
  removeOpaqueEdgeBg(data, w, h);
  rctx.putImageData(imgData, 0, 0);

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
    color: colorCanvas,
    white: makeWhiteFlashCanvas(colorCanvas),
    w: sw,
    h: sh,
  };
}

// Dùng chung giữa actor_layer.js và fx_overlay.js để không giải mã trùng ảnh
export function getSpriteEntry(src) {
  if (!src) return null;
  let entry = spriteCache.get(src);
  if (entry) return entry;

  entry = { state: "loading", color: null, white: null, w: 0, h: 0 };
  spriteCache.set(src, entry);

  const img = new Image();
  img.decoding = "async";
  img.onload = () => {
    try {
      const processed = prepareSpriteCanvas(img);
      entry.color = processed.color;
      entry.white = processed.white;
      entry.w = processed.w;
      entry.h = processed.h;
      entry.state = "ready";
    } catch (err) {
      console.warn(`[actor_layer] Dùng ảnh gốc cho ${src}:`, err);
      entry.color = img;
      entry.white = null;
      entry.w = img.naturalWidth || 96;
      entry.h = img.naturalHeight || 96;
      entry.state = "ready";
    }
  };
  img.onerror = () => {
    entry.state = "error";
    console.warn(`[actor_layer] Không tải được ảnh sprite: ${src}`);
  };
  img.src = src;

  return entry;
}

function fitSize(srcW, srcH, maxW, maxH) {
  if (!srcW || !srcH) return { w: maxW, h: maxH };
  const fit = Math.min(maxW / srcW, maxH / srcH);
  return {
    w: Math.max(24, Math.round(srcW * fit)),
    h: Math.max(24, Math.round(srcH * fit)),
  };
}

function resolveMainSpriteUrl(snap) {
  const u = snap?.main;
  if (u?.spriteBack) return u.spriteBack;
  if (u?.sprite) return u.sprite;
  const def =
    (u?.rosterId && unitByRosterId.get(u.rosterId)) ||
    unitByName.get(u?.name) ||
    MAIN_UNIT;
  if (def?.spriteBack) return def.spriteBack;
  if (def?.sprite) return def.sprite;
  if (def?.name === "Rayquaza") return "./assets/rayquaza_back.webp";
  return null;
}

function resolveBossSpriteUrl(snap) {
  const u = snap?.boss;
  if (u?.sprite) return u.sprite;
  const def = unitByName.get(u?.name) || STAGES[0]?.boss;
  return def?.sprite || null;
}

function drawPlaceholder(ctx, drawX, drawY, drawW, drawH, color, isFlash) {
  const cx = Math.round(drawX + drawW * 0.5);
  const cy = Math.round(drawY + drawH * 0.55);
  const bw = Math.round(drawW * 0.52);
  const bh = Math.round(drawH * 0.52);
  ctx.fillStyle = "#070c16";
  ctx.fillRect(cx - bw / 2 - 2, cy - bh / 2 - 2, bw + 4, bh + 4);
  ctx.fillStyle = isFlash ? "#ffffff" : color;
  ctx.fillRect(cx - bw / 2, cy - bh / 2, bw, bh);
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  ctx.fillRect(cx - bw / 2 + 4, cy - bh / 2 + 4, bw - 8, 5);
}

function drawSlicedSprite(ctx, sprite, x, y, drawW, drawH, actor, elapsed) {
  const srcW = sprite.naturalWidth || sprite.width;
  const srcH = sprite.naturalHeight || sprite.height;
  if (!srcW || !srcH || drawW <= 0 || drawH <= 0) return;

  const isLunging = actor.lungeTimer > 0;
  const lungeArc = isLunging
    ? Math.sin((1 - actor.lungeTimer / actor.lungeDuration) * Math.PI)
    : 0;
  const isRecoiling = actor.recoilTimer > 0;
  const recoilRatio = isRecoiling ? actor.recoilTimer / actor.recoilDuration : 0;

  for (let dy = 0; dy < drawH; dy += SLICE_H) {
    const h = Math.min(SLICE_H, drawH - dy);
    const v = (dy + h * 0.5) / drawH;

    let mask;
    if (v < 0.2) mask = ((0.2 - v) / 0.2) * 0.55;
    else if (v <= 0.4) mask = 0.08;
    else mask = 0.14 + Math.pow((v - 0.4) / 0.6, 1.25) * 1.15;

    let waveX = Math.sin(v * 7.4 - elapsed * 3.6) * (isLunging ? 3.2 : 2.3) * mask;
    if (isLunging) waveX -= Math.max(0, v - 0.32) * 9.5 * lungeArc;
    if (isRecoiling) {
      waveX +=
        Math.sin(v * 18 - elapsed * 38) * 4.8 * recoilRatio * (0.25 + v * 0.9);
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
    z: 0,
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
  let introTimer = 0.42;
  const introDuration = 0.42;
  let elapsed = 0;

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
    baseW: 76,
    baseH: 76,
    isBoss: true,
  });

  // Tải trước toàn bộ sprite mặt sau của 4 Main và toàn bộ Boss để đổi đội không nhấp nháy
  if (Array.isArray(ROSTER) && ROSTER.length > 0) {
    for (const r of ROSTER) {
      if (r?.spriteBack) getSpriteEntry(r.spriteBack);
    }
  } else {
    const mainPreload = resolveMainSpriteUrl({ main: MAIN_UNIT });
    if (mainPreload) getSpriteEntry(mainPreload);
  }
  for (const st of STAGES) {
    if (st?.boss?.sprite) getSpriteEntry(st.boss.sprite);
  }

  function playAttack(side, color = "#22c55e") {
    const actor = side === "boss" ? boss : main;
    const target = side === "boss" ? main : boss;

    actor.lungeDuration = side === "boss" ? 0.38 : 0.34;
    actor.lungeTimer = actor.lungeDuration;
    actor.lungeTargetX = actor.homeX + (target.homeX - actor.homeX) * 0.5;
    actor.lungeTargetY = actor.homeY + (target.homeY - actor.homeY) * 0.46;
    actor.lungeColor = color;
    actor.scaleX = 1.14;
    actor.scaleY = 0.9;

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
    actor.scaleX = 0.88;
    actor.scaleY = 1.12;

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
      a.z = 0;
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
    const profile = resolveActorProfile(actor, snap);
    actor.phase += dt * profile.phaseSpeed;

    const isDefeated =
      (actor.isBoss && (snap?.phase === "win" || snap?.boss?.hp <= 0)) ||
      (!actor.isBoss && (snap?.phase === "lose" || snap?.main?.hp <= 0));
    actor.defeatProgress = isDefeated
      ? Math.min(1, actor.defeatProgress + dt * 2.1)
      : Math.max(0, actor.defeatProgress - dt * 5);

    const introRatio = introTimer > 0 ? introTimer / introDuration : 0;
    const easeIntro = introRatio * introRatio;
    const liveWeight = 1 - actor.defeatProgress;

    const idleHover =
      profile.baseZ +
      (profile.hoverAmp ? Math.sin(actor.phase) * profile.hoverAmp : 0) +
      (profile.hoverSecondaryAmp
        ? Math.sin(actor.phase * 1.85 + 0.8) * profile.hoverSecondaryAmp
        : 0);

    let offsetX =
      (actor.isBoss ? easeIntro * 28 : -easeIntro * 30) +
      (profile.swayAmp ? Math.sin(actor.phase * 0.5) * profile.swayAmp * liveWeight : 0);
    let offsetY = actor.isBoss ? -easeIntro * 14 : easeIntro * 8;
    let jumpZ = Math.max(0, idleHover);

    if (actor.lungeTimer > 0) {
      actor.lungeTimer = Math.max(0, actor.lungeTimer - dt);
      const arc = Math.sin((1 - actor.lungeTimer / actor.lungeDuration) * Math.PI);
      offsetX += (actor.lungeTargetX - actor.homeX) * arc;
      offsetY += (actor.lungeTargetY - actor.homeY) * arc;
      jumpZ += arc * profile.lungeLift;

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
      // Chỉ bật nảy nhẹ với con lơ lửng; con chạm đất giữ chân trượt chắc trên sàn
      if (profile.baseZ > 0) {
        offsetY -= Math.abs(actor.recoilOffset) * 0.14 * rArc;
      }
    }

    offsetY += actor.defeatProgress * 18;
    actor.alpha = clamp(1 - introRatio * 0.55 - actor.defeatProgress * 0.85, 0.08, 1);
    actor.x += (actor.homeX + offsetX - actor.x) * Math.min(1, dt * 18);
    actor.y += (actor.homeY + offsetY - actor.y) * Math.min(1, dt * 18);
    actor.z =
      actor.isBoss && snap?.boss?.isBroken ? 0 : Math.max(0, jumpZ * liveWeight);

    const b = Math.sin(actor.phase) * liveWeight;
    const targetScaleX = 1 - b * profile.breathX + actor.defeatProgress * 0.08;
    const targetScaleY = 1 + b * profile.breathY - actor.defeatProgress * 0.22;
    actor.scaleX += (targetScaleX - actor.scaleX) * Math.min(1, dt * 11);
    actor.scaleY += (targetScaleY - actor.scaleY) * Math.min(1, dt * 11);
  }

  function update(dt, snap) {
    elapsed += dt;
    if (introTimer > 0) introTimer = Math.max(0, introTimer - dt);
    updateActor(main, dt, snap);
    updateActor(boss, dt, snap);
  }

  function drawShadow(ctx, actor, profile) {
    const heightFactor = clamp(1 - actor.z / 30, 0.48, 1);
    const fade = clamp(1 - actor.defeatProgress * 0.72, 0.18, 1);
    const rx = Math.max(1, profile.shadowRx * heightFactor);
    const ry = Math.max(1, profile.shadowRy * heightFactor);
    const alpha = profile.shadowAlpha * heightFactor * fade;
    ctx.save();
    ctx.fillStyle = `rgba(${profile.shadowColor || "3, 7, 14"}, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(Math.round(actor.x), Math.round(actor.homeY + 1), rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawGroundBackFx(ctx, actor, profile) {
    if (!profile.idleFx || profile.idleFx === "none") return;
    const live = clamp(1 - actor.defeatProgress, 0, 1);
    if (live <= 0.02) return;

    const fx = Math.round(actor.x);
    const fy = Math.round(actor.homeY + 1);
    ctx.save();

    if (profile.idleFx === "magma_base") {
      // Hơi nóng & khe nứt dung nham sát đất dưới chân Groudon
      const pulse = 0.5 + 0.5 * Math.sin(actor.phase);
      ctx.fillStyle = `rgba(239, 68, 68, ${((0.12 + pulse * 0.1) * live).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(fx, fy + 1, 46, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(251, 146, 60, ${((0.36 + pulse * 0.3) * live).toFixed(2)})`;
      ctx.fillRect(fx - 26, fy + 1, 11, 1);
      ctx.fillRect(fx - 15, fy + 2, 7, 1);
      ctx.fillRect(fx + 8, fy + 2, 14, 1);
      ctx.fillRect(fx + 22, fy + 1, 6, 1);
    } else if (profile.idleFx === "water_ripple") {
      // 2 vòng sóng nước lan dần dưới chân Kyogre
      ctx.lineWidth = 1;
      for (let i = 0; i < 2; i += 1) {
        const t = (elapsed * 0.52 + i * 0.5) % 1;
        const rx = 28 + t * 28;
        const ry = 5 + t * 6;
        const a = (1 - t) * 0.42 * live;
        ctx.strokeStyle = `rgba(56, 189, 248, ${a.toFixed(2)})`;
        ctx.beginPath();
        ctx.ellipse(fx, fy, rx, ry, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (profile.idleFx === "shadow_rift") {
      // Khe nứt Thế Giới Ngược nhỏ nằm tách rời dưới Giratina
      const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.4);
      ctx.fillStyle = `rgba(46, 16, 101, ${(0.5 * live).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(fx, fy, 30, 6, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(168, 85, 247, ${((0.32 + pulse * 0.2) * live).toFixed(2)})`;
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i += 1) {
        const a0 = elapsed * 0.9 + (Math.PI * 0.5) * i;
        ctx.beginPath();
        ctx.ellipse(fx, fy, 31, 6.5, 0, a0, a0 + 0.65);
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  function drawBaseFrontFx(ctx, actor, profile, drawX, drawY, drawW, drawH) {
    if (!profile.idleFx || profile.idleFx === "none") return;
    const live = clamp(1 - actor.defeatProgress, 0, 1);
    if (live <= 0.02) return;

    const cx = Math.round(drawX + drawW * 0.5);
    const by = Math.round(drawY + drawH);
    const lungeFade =
      actor.lungeTimer > 0
        ? 1 - Math.sin((1 - actor.lungeTimer / actor.lungeDuration) * Math.PI) * 0.45
        : 1;
    const aScale = live * lungeFade;

    ctx.save();

    if (profile.idleFx === "water_ripple") {
      // Lớp sương sóng ôm gọn mép cắt ngang đáy sprite Kyogre
      const rx = Math.max(8, drawW * 0.52);
      ctx.fillStyle = `rgba(12, 74, 110, ${(0.5 * aScale).toFixed(2)})`;
      ctx.beginPath();
      ctx.ellipse(cx, by - 1, rx, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = `rgba(186, 230, 253, ${(0.54 * aScale).toFixed(2)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(cx, by - 1, rx * 0.92, 3.2, 0, 0.08 * Math.PI, 0.92 * Math.PI);
      ctx.stroke();

      ctx.fillStyle = `rgba(224, 242, 254, ${(0.65 * aScale).toFixed(2)})`;
      for (let i = 0; i < 3; i += 1) {
        const slide = Math.sin(elapsed * 2.1 + i * 2.09) * (drawW * 0.34);
        const bob = Math.cos(elapsed * 3.4 + i * 1.4) * 1.1;
        ctx.fillRect(Math.round(cx + slide - 1), Math.round(by - 2 + bob), 3, 1);
      }
    } else if (profile.idleFx === "magma_base") {
      // Vài tàn lửa nhỏ bốc nhẹ sát đế chân Groudon (không bọc toàn thân)
      for (let i = 0; i < 3; i += 1) {
        const t = (elapsed * 0.72 + i * 0.33) % 1;
        const ex = cx + (i - 1) * Math.round(drawW * 0.24) + Math.sin(elapsed * 4 + i * 2) * 3;
        const ey = by - 1 - t * 14;
        const ea = (1 - t) * 0.78 * aScale;
        ctx.fillStyle =
          i === 1
            ? `rgba(253, 224, 71, ${ea.toFixed(2)})`
            : `rgba(249, 115, 22, ${ea.toFixed(2)})`;
        ctx.fillRect(Math.round(ex), Math.round(ey), 2, 2);
      }
    } else if (profile.idleFx === "shadow_rift") {
      // Hạt sương tối trôi lên quanh nửa dưới Giratina
      for (let i = 0; i < 3; i += 1) {
        const t = (elapsed * 0.55 + i * 0.34) % 1;
        const gx = cx + (i - 1) * Math.round(drawW * 0.28) + Math.cos(elapsed * 2.3 + i * 2) * 4;
        const gy = by - 2 - t * 22;
        const ga = (1 - t) * 0.65 * aScale;
        ctx.fillStyle =
          i === 0
            ? `rgba(248, 113, 113, ${(ga * 0.75).toFixed(2)})`
            : `rgba(192, 132, 252, ${ga.toFixed(2)})`;
        ctx.fillRect(Math.round(gx), Math.round(gy), 2, 2);
      }
    }

    ctx.restore();
  }

  function drawMainAuras(ctx, drawX, drawY, drawW, drawH, unitSnap) {
    if (!(unitSnap?.shield > 0)) return;
    const pulse = 0.5 + 0.3 * Math.sin(elapsed * 5);
    ctx.save();
    // Khiên vàng đất khớp Groudon — tách rõ màu xanh hồi máu của Kyogre
    ctx.strokeStyle = `rgba(251, 191, 36, ${pulse.toFixed(2)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(
      Math.round(drawX + drawW * 0.5),
      Math.round(drawY + drawH * 0.5 + 2),
      drawW * 0.52,
      drawH * 0.48,
      0,
      0,
      Math.PI * 2
    );
    ctx.stroke();
    ctx.fillStyle = "rgba(251, 191, 36, 0.08)";
    ctx.fill();
    ctx.restore();
  }

  function drawBossAuras(ctx, drawX, drawY, drawW, drawH, unitSnap) {
    const cx = drawX + drawW * 0.5;
    if (unitSnap?.isBroken) {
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
    } else if (unitSnap?.telegraph) {
      const pulse = 0.45 + 0.4 * Math.sin(elapsed * 9);
      ctx.save();
      ctx.strokeStyle = `rgba(239, 68, 68, ${pulse.toFixed(2)})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(
        Math.round(cx),
        Math.round(drawY + drawH * 0.5 + 2),
        drawW * 0.54,
        drawH * 0.5,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawSpriteWithTilt(ctx, sprite, drawX, drawY, drawW, drawH, tilt, anchor, actor, useSnakeWave) {
    if (Math.abs(tilt) <= 0.005) {
      if (useSnakeWave) {
        drawSlicedSprite(ctx, sprite, drawX, drawY, drawW, drawH, actor, elapsed);
      } else {
        ctx.drawImage(sprite, drawX, drawY, drawW, drawH);
      }
      return;
    }

    const pivotX = Math.round(drawX + drawW * 0.5);
    const pivotY =
      anchor === "bottom"
        ? Math.round(drawY + drawH)
        : Math.round(drawY + drawH * 0.5);
    const localY = anchor === "bottom" ? -drawH : -drawH * 0.5;

    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(tilt);
    if (useSnakeWave) {
      drawSlicedSprite(ctx, sprite, -drawW * 0.5, localY, drawW, drawH, actor, elapsed);
    } else {
      ctx.drawImage(sprite, -drawW * 0.5, localY, drawW, drawH);
    }
    ctx.restore();
  }

  function drawActor(ctx, actor, snap, unitSnap, flashTimer, profile) {
    const spriteUrl = actor.isBoss
      ? resolveBossSpriteUrl(snap)
      : resolveMainSpriteUrl(snap);
    const entry = getSpriteEntry(spriteUrl);

    if (entry?.state === "ready") {
      const fitted = actor.isBoss
        ? fitSize(entry.w, entry.h, BOSS_MAX_W, BOSS_MAX_H)
        : fitSize(entry.w, entry.h, MAIN_MAX_W, MAIN_MAX_H);
      actor.baseW = fitted.w;
      actor.baseH = fitted.h;
    }

    const drawW = Math.round(actor.baseW * actor.scaleX);
    const drawH = Math.round(actor.baseH * actor.scaleY);
    const drawX = Math.round(actor.x - drawW / 2);
    const drawY = Math.round(actor.y - drawH - actor.z);

    ctx.save();
    const isFlashing = flashTimer > 0;
    const alphaPulse =
      !actor.isBoss && profile.alphaWave && !isFlashing
        ? 1 - profile.alphaWave * (0.5 + 0.5 * Math.sin(elapsed * 2.6))
        : 1;
    ctx.globalAlpha = actor.alpha * alphaPulse;

    if (!entry || entry.state !== "ready") {
      const def = unitByName.get(unitSnap?.name);
      drawPlaceholder(
        ctx,
        drawX,
        drawY,
        drawW,
        drawH,
        def?.color || (actor.isBoss ? "#94a3b8" : "#22c55e"),
        isFlashing
      );
      if (actor.isBoss) drawBossAuras(ctx, drawX, drawY, drawW, drawH, unitSnap);
      else drawMainAuras(ctx, drawX, drawY, drawW, drawH, unitSnap);
      ctx.restore();
      return;
    }

    const useSprite = isFlashing && entry.white ? entry.white : entry.color;
    const liveWeight = 1 - actor.defeatProgress;
    const idleTilt = profile.idleTilt
      ? Math.cos(actor.phase * 0.5) * profile.idleTilt * liveWeight
      : 0;
    const lungeArc =
      actor.lungeTimer > 0
        ? Math.sin((1 - actor.lungeTimer / actor.lungeDuration) * Math.PI)
        : 0;
    const recoilArc =
      actor.recoilTimer > 0
        ? Math.sin((1 - actor.recoilTimer / actor.recoilDuration) * Math.PI)
        : 0;

    let tilt = actor.isBoss
      ? actor.defeatProgress * 0.2 + idleTilt + recoilArc * 0.1 * profile.tiltMult
      : -actor.defeatProgress * 0.24 +
        idleTilt +
        (lungeArc * 0.11 - recoilArc * 0.12) * profile.tiltMult;

    if (!actor.isBoss && profile.ghostEcho && !isFlashing && actor.defeatProgress < 0.85) {
      const gx = Math.round(drawX - 3 + Math.sin(elapsed * 2.1) * 2.6);
      const gy = Math.round(drawY - 1 + Math.cos(elapsed * 1.7) * 1.6);
      const echoAlpha = actor.alpha * (0.17 + 0.07 * Math.sin(elapsed * 2.9));
      ctx.save();
      ctx.globalAlpha = echoAlpha;
      drawSpriteWithTilt(
        ctx,
        entry.color,
        gx,
        gy,
        drawW,
        drawH,
        tilt * 0.6,
        profile.tiltAnchor,
        actor,
        false
      );
      ctx.restore();
    }

    drawSpriteWithTilt(
      ctx,
      useSprite,
      drawX,
      drawY,
      drawW,
      drawH,
      tilt,
      profile.tiltAnchor,
      actor,
      !actor.isBoss && Boolean(profile.snakeWave)
    );

    if (actor.isBoss) {
      drawBossAuras(ctx, drawX, drawY, drawW, drawH, unitSnap);
    } else {
      ctx.globalAlpha = actor.alpha;
      drawBaseFrontFx(ctx, actor, profile, drawX, drawY, drawW, drawH);
      drawMainAuras(ctx, drawX, drawY, drawW, drawH, unitSnap);
    }

    ctx.restore();
  }

  function render(ctx, snap, { hideMain = false, hideBoss = false } = {}) {
    const bossProfile = resolveActorProfile(boss, snap);
    const mainProfile = resolveActorProfile(main, snap);
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (!hideBoss) drawShadow(ctx, boss, bossProfile);
    if (!hideMain) {
      drawShadow(ctx, main, mainProfile);
      drawGroundBackFx(ctx, main, mainProfile);
    }
    if (!hideBoss) drawActor(ctx, boss, snap, snap?.boss, snap?.hitFlash?.boss || 0, bossProfile);
    if (!hideMain) drawActor(ctx, main, snap, snap?.main, snap?.hitFlash?.main || 0, mainProfile);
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
