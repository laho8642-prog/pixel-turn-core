// Cutscene Nộ mới 7.65s (7 cảnh):
// Triệu hồi toàn thân -> Chớp mắt khai mở -> Phá vân -> Long hống -> Tụ long tức -> Bổ nhào dư ảnh -> Va chạm thiên trụ.
import { createRig } from "./ult_rig.js";

const T_EYE = 1.35;
const T_SKY = 2.25;
const T_ROAR = 3.75;
const T_CHARGE = 4.75;
const T_DIVE = 5.65;
const T_HIT = 6.45;
const DURATION = 7.65;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => 1 - (1 - clamp01(v)) ** 3;
const easeIn = (v) => clamp01(v) ** 2.4;
const lerp = (a, b, k) => a + (b - a) * k;
const rand = (i) => (Math.sin(i * 91.7) * 43758.5453 + 100000) % 1;

export function createUltCutscene({ width, height, target, onImpact }) {
  let time = -1;
  let damage = 0;
  let hitFired = false;
  const rig = createRig();
  const unit = Math.min(width / 480, height / 270);

  const getTarget = () => ({
    x: target?.x ?? width * 0.74,
    y: target?.y ?? height * 0.56,
  });

  // Chạm vào màn đấu để tua nhanh tới đòn bổ nhào
  window.addEventListener("pointerdown", (e) => {
    if (time > 0.35 && time < T_DIVE && e?.target?.tagName === "CANVAS") {
      time = T_DIVE;
    }
  });

  function fill(ctx, color, alpha = 1) {
    ctx.globalAlpha = clamp01(alpha);
    ctx.fillStyle = color;
    ctx.fillRect(-24, -24, width + 48, height + 48);
    ctx.globalAlpha = 1;
  }

  function speedLines(ctx, angle, color, count, speed) {
    const spanX = Math.max(width, height) + 200;
    const spanY = height + 200;
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    for (let i = 0; i < count; i += 1) {
      const x = spanX / 2 - ((rand(i + 3) * spanX + time * speed) % spanX);
      const y = rand(i + 41) * spanY - spanY / 2;
      ctx.fillRect(x, y, (24 + rand(i) * 86) * unit, 1 + (i % 2));
    }
    ctx.restore();
  }

  function star(ctx, x, y, arm, thick, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x - arm, y - thick / 2, arm * 2, thick);
    ctx.fillRect(x - thick / 2, y - arm, thick, arm * 2);
  }

  function circle(ctx, x, y, r, color, stroke, lw = 2) {
    if (r <= 0) return;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (stroke) {
      ctx.strokeStyle = color;
      ctx.lineWidth = lw;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function particles(ctx, p, cx, cy, reach, color = "#fef08a", count = 36) {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i += 1) {
      const a = rand(i) * Math.PI * 2;
      const r = (1 - ((p + rand(i + 9)) % 1)) * reach;
      const sz = (i % 3 === 0 ? 4 : 2.5) * unit;
      ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, sz, sz);
    }
  }

  // Ấn trận vòng tròn vàng mang mô-típ hoa văn Rayquaza (O--O)
  function seal(ctx, cx, cy, radius, spin, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spin);
    ctx.globalAlpha = clamp01(alpha);
    circle(ctx, 0, 0, radius, "#fde047", true, 2 * unit);
    circle(ctx, 0, 0, radius * 0.72, "#4ade80", true, 1.5 * unit);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const rx = Math.cos(a) * radius * 0.86;
      const ry = Math.sin(a) * radius * 0.86;
      circle(ctx, rx, ry, radius * 0.1, "#fef08a", true, 2 * unit);
    }
    ctx.restore();
  }

  function lightning(ctx, x1, y1, x2, y2, seed, color, lw) {
    const steps = 6;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    for (let i = 1; i < steps; i += 1) {
      const t = i / steps;
      const jitter = (rand(seed + i * 7.3) - 0.5) * 38 * unit;
      ctx.lineTo(lerp(x1, x2, t) + jitter, lerp(y1, y2, t) + jitter * 0.35);
    }
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw;
    ctx.stroke();
  }

  // Cảnh 1: Triệu hồi toàn thân + ấn trận + sét ngọc lục bảo
  function awakening(ctx, p) {
    fill(ctx, "#030b0e", clamp01(0.75 + p * 3));
    const cx = width / 2;
    const cy = height / 2 + 2 * unit;

    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, height * 0.65);
    glow.addColorStop(0, "rgba(16, 185, 129, 0.38)");
    glow.addColorStop(0.55, "rgba(6, 78, 59, 0.22)");
    glow.addColorStop(1, "rgba(3, 11, 14, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    seal(ctx, cx, cy, height * 0.38 * ease(p * 1.4), p * 0.9, 0.45 + 0.35 * Math.sin(p * Math.PI));
    particles(ctx, p * 1.8, cx, cy, Math.min(width, height) * 0.72, "#6ee7b7", 30);

    const flashIdx = Math.floor(time * 18);
    if (p < 0.38 || (p > 0.65 && p < 0.8)) {
      lightning(ctx, cx - 140 * unit, 0, cx - 50 * unit, height, flashIdx, "#a7f3d0", 2.5 * unit);
      lightning(ctx, cx + 150 * unit, 0, cx + 70 * unit, height, flashIdx + 19, "#fde047", 1.8 * unit);
    }

    const bob = Math.sin(p * 6) * 4 * unit;
    const showSil = p < 0.34;
    const drawn = rig.drawFull(
      ctx,
      cx,
      cy + bob,
      height * lerp(0.68, 0.80, ease(p)),
      showSil
    );

    if (!drawn) {
      const k = lerp(0.68, 0.92, ease(p));
      rig.dragon(
        ctx,
        (s) => [cx + width * 0.24 * k * Math.cos(s), cy + height * 0.26 * k * Math.sin(s)],
        p * 5 - 1.5,
        k
      );
    } else if (p > 0.34 && p < 0.48) {
      fill(ctx, "#ecfdf5", (1 - (p - 0.34) / 0.14) * 0.72);
    }
  }

  // Cảnh 2: Khung cắt chéo kiểu anime + mí mắt chớp mở + tia sáng chữ thập
  function eyeShot(ctx, p) {
    fill(ctx, "#020806");

    ctx.save();
    const tilt = height * 0.10;
    const bandTop = height * 0.23;
    const bandBot = height * 0.77;
    ctx.beginPath();
    ctx.moveTo(-24, bandTop + tilt);
    ctx.lineTo(width + 24, bandTop - tilt);
    ctx.lineTo(width + 24, bandBot - tilt);
    ctx.lineTo(-24, bandBot + tilt);
    ctx.closePath();
    ctx.clip();

    fill(ctx, "#04221a");
    speedLines(ctx, -0.1, "#15803d", 48, 760);

    const ex = lerp(width * 0.62, width * 0.50, ease(p * 1.4));
    const ey = height * 0.50;
    const k = lerp(2.35, 1.95, ease(p)) * unit;
    rig.part(ctx, "eye", ex, ey, -0.06, k);

    // Mí mắt khép -> mở bật
    if (p < 0.40) {
      const close = p < 0.24 ? 1 : 1 - ease((p - 0.24) / 0.16);
      const lidH = 26 * unit * close;
      ctx.fillStyle = "#064e3b";
      ctx.fillRect(ex - 110 * unit, ey - lidH, 220 * unit, lidH * 2);
      ctx.fillStyle = "#021810";
      ctx.fillRect(ex - 96 * unit, ey - 2 * unit, 192 * unit, 4 * unit);
    }

    if (p >= 0.36) {
      const q = clamp01((p - 0.36) / 0.64);
      const f = Math.sin(q * Math.PI);
      star(ctx, ex, ey, 220 * unit * f, 5 * unit * f, "#fef08a");
      star(ctx, ex, ey, 44 * unit * f, 12 * unit * f, "#ffffff");
    }
    ctx.restore();

    // Viền sáng khung cắt chéo
    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 3 * unit;
    ctx.beginPath();
    ctx.moveTo(-24, bandTop + tilt);
    ctx.lineTo(width + 24, bandTop - tilt);
    ctx.moveTo(-24, bandBot + tilt);
    ctx.lineTo(width + 24, bandBot - tilt);
    ctx.stroke();
  }

  // Cảnh 3: Phá vân xuyên 3 tầng mây bằng đầu cổ dài + thân đa đốt xen kẽ
  function skyShot(ctx, p) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#071d38");
    sky.addColorStop(0.55, "#0f4c5c");
    sky.addColorStop(1, "#5fb8ad");
    ctx.fillStyle = sky;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    if (Math.sin(time * 22) > 0.94) {
      lightning(ctx, width * 0.78, 0, width * 0.64, height * 0.62, Math.floor(time * 20), "rgba(224,242,254,0.7)", 2 * unit);
    }

    const wrapW = width + 200;
    const clouds = (layer) => {
      ctx.fillStyle = ["#6ab5b8", "#a8dcd8", "#ecfeff"][layer];
      for (let i = 0; i < 4; i += 1) {
        const n = layer * 10 + i;
        const x = width + 60 - ((rand(n) * wrapW + time * (110 + layer * 190)) % wrapW);
        const y = rand(n + 7) * (height * 0.8) + 18;
        const w = (54 + layer * 30) * unit;
        ctx.fillRect(x, y, w, 10 * unit);
        ctx.fillRect(x + 12 * unit, y - 8 * unit, w - 26 * unit, 8 * unit);
        ctx.fillRect(x + 20 * unit, y + 10 * unit, w - 20 * unit, 6 * unit);
      }
    };

    clouds(0);
    clouds(1);

    const path = (s) => [s * (width * 0.28) - 24, height * 0.54 + height * 0.17 * Math.sin(s * 3.1)];
    const sNow = 0.9 + p * 2.55;

    ctx.save();
    ctx.strokeStyle = "rgba(167, 243, 208, 0.35)";
    ctx.lineWidth = 10 * unit;
    ctx.beginPath();
    for (let i = 0; i <= 14; i += 1) {
      const [wx, wy] = path(sNow - i * 0.14);
      if (i === 0) ctx.moveTo(wx, wy);
      else ctx.lineTo(wx, wy);
    }
    ctx.stroke();
    ctx.restore();

    rig.dragon(ctx, path, sNow, 1.0 * unit, "headLong");
    clouds(2);
  }

  // Cảnh 4: Long hống 3/4 trực diện + rung màn hình + đập tên chiêu
  function roarShot(ctx, p) {
    fill(ctx, "#04261c");
    speedLines(ctx, 0.26, "#166534", 66, 1020);

    const mag = p > 0.2 ? (1 - p * 0.55) * 9 * unit : 0;
    const sx = (rand(Math.floor(time * 45)) - 0.5) * mag;
    const sy = (rand(Math.floor(time * 45) + 17) - 0.5) * mag;
    const k = lerp(1.42, 2.08, ease(p * 1.45)) * unit;
    const rx = width * 0.625 + sx;
    const ry = height * 0.44 + sy;

    ctx.save();
    ctx.strokeStyle = "rgba(253, 224, 71, 0.22)";
    ctx.lineWidth = 2 * unit;
    for (let i = 0; i < 4; i += 1) {
      const q = (p * 2.3 + i / 4) % 1;
      if (q > 0.1) {
        circle(ctx, rx + 20 * k, ry + 26 * k, q * 240 * unit, `rgba(254, 240, 138, ${(1 - q).toFixed(2)})`, true, 3 * unit);
      }
    }
    ctx.restore();

    rig.part(ctx, "roar", rx, ry, -0.04, k);

    // Thanh tên chiêu đập ngang
    const x = lerp(-280 * unit, 18 * unit, ease((p - 0.18) * 3.2));
    const y = height - 42 * unit;
    ctx.font = `900 ${Math.round(24 * unit)}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.lineWidth = 5 * unit;
    ctx.strokeStyle = "#03120d";
    ctx.fillStyle = "#fef08a";
    ctx.strokeText("HỌA LONG ĐIỂM TÌNH", x, y);
    ctx.fillText("HỌA LONG ĐIỂM TÌNH", x, y);
  }

  // Cảnh 5: Tụ long tức xoắn ốc thẳng vào hàm mở
  function chargeShot(ctx, p) {
    fill(ctx, "#02090d");
    const wave = (s) => [
      width * 0.56 + s * (width * 0.25),
      height * 0.50 + 30 * unit * clamp01((-s - 0.25) * 1.6) * Math.sin(s * 3.2 + time * 5.2),
    ];

    const head = rig.dragon(ctx, wave, 0, 0.88 * unit, "open");
    const mx = head.mouthX;
    const my = head.mouthY;

    seal(ctx, mx, my, (76 - 46 * ease(p)) * unit, -p * 4.5, 0.55);

    ctx.fillStyle = "#86efac";
    for (let i = 0; i < 28; i += 1) {
      const t = (p * 1.6 + rand(i)) % 1;
      const a = rand(i + 13) * Math.PI * 2 + (1 - t) * 4.2;
      const r = (1 - t) * 130 * unit;
      ctx.fillRect(mx + Math.cos(a) * r, my + Math.sin(a) * r, 3.5 * unit, 3.5 * unit);
    }

    const r = (4 + 16 * ease(p) + Math.sin(time * 42) * 1.6) * unit;
    circle(ctx, mx, my, r * 1.9, "rgba(74, 222, 128, 0.28)");
    circle(ctx, mx, my, r * 1.35, "rgba(253, 224, 71, 0.45)");
    circle(ctx, mx, my, r, "#fde047");
    circle(ctx, mx, my, r * 0.55, "#ffffff");
  }

  // Cảnh 6: Thiên giáng bổ nhào + 3 lớp bóng dư ảnh
  function diveShot(ctx, p) {
    const t = getTarget();
    const startX = width * 0.10;
    const startY = height * 0.14;
    const diveAngle = Math.atan2(t.y - startY, t.x - startX);
    fill(ctx, "#051026", 0.78);
    speedLines(ctx, diveAngle, "#7dd3fc", 68, 1280);

    const path = (s) => [
      lerp(startX, t.x, s),
      lerp(startY, t.y, s) + 12 * unit * Math.sin(s * 8) * (1 - s),
    ];
    const sNow = 0.24 + 0.76 * easeIn(p);
    const k = lerp(1.06, 0.86, p) * unit;

    // 3 bóng dư ảnh xanh ngọc đuổi phía sau
    for (let g = 3; g >= 1; g -= 1) {
      const gs = Math.max(0.05, sNow - g * 0.085);
      ctx.save();
      ctx.globalAlpha = 0.1 + (3 - g) * 0.08;
      rig.dragon(ctx, path, gs, k * (0.94 + g * 0.02), "open");
      ctx.restore();
    }

    const head = rig.dragon(ctx, path, sNow, k, "open");
    circle(ctx, head.mouthX, head.mouthY, 32 * unit * (0.75 + 0.35 * p), "rgba(74, 222, 128, 0.34)");
    circle(ctx, head.mouthX, head.mouthY, 14 * unit, "rgba(254, 240, 138, 0.85)");
    star(ctx, head.mouthX, head.mouthY, 44 * unit, 4 * unit, "#fef08a");
  }

  // Cảnh 7: Impact frame -> Cột sáng thiên trụ -> Sóng chấn động -> Tổng sát thương
  function impact(ctx, p) {
    const t = getTarget();

    // Impact frame chớp trắng/đen kiểu anime ở 2–3 frame đầu
    if (p < 0.07) {
      fill(ctx, p < 0.035 ? "#f0fdf4" : "#042f2e", 0.96);
      star(ctx, t.x, t.y, Math.max(width, height), 18 * unit, p < 0.035 ? "#022c22" : "#fef08a");
      return;
    }

    const fade = 1 - clamp01((p - 0.62) / 0.38);
    const out = ease(p);
    const shake = (1 - out) * 14 * unit;
    const sx = (rand(Math.floor(time * 50)) - 0.5) * shake;
    const sy = (rand(Math.floor(time * 50) + 9) - 0.5) * shake;

    ctx.save();
    ctx.translate(sx, sy);
    fill(ctx, "#020b09", 0.60 * fade);
    ctx.globalAlpha = fade;

    // Cột sáng thiên trụ giáng xuống mục tiêu
    const beamW = (110 * (1 - p * 0.72)) * unit;
    if (beamW > 2) {
      const grad = ctx.createLinearGradient(t.x - beamW, 0, t.x + beamW, 0);
      grad.addColorStop(0, "rgba(74, 222, 128, 0)");
      grad.addColorStop(0.5, "rgba(220, 252, 231, 0.88)");
      grad.addColorStop(1, "rgba(74, 222, 128, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(t.x - beamW, -24, beamW * 2, t.y + 42 * unit);
    }

    ctx.lineWidth = 3.5 * unit;
    for (let i = 0; i < 3; i += 1) {
      const r = Math.max(0, out - i * 0.14) * 200 * unit;
      ctx.strokeStyle = ["#fef08a", "#4ade80", "#e0f2fe"][i];
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 10 * unit, r, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    star(ctx, t.x, t.y, (46 + out * 195) * unit, 18 * (1 - p) * unit, "#4ade80");
    star(ctx, t.x, t.y, (32 + out * 155) * unit, 7 * (1 - p) * unit, "#ffffff");

    for (let i = 0; i < 44; i += 1) {
      const a = rand(i) * Math.PI * 2;
      const r = out * (40 + rand(i + 5) * 145) * unit;
      const sz = (i % 3 === 0 ? 5 : 3.5) * unit;
      ctx.fillStyle = i % 2 ? "#facc15" : "#4ade80";
      ctx.fillRect(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r + p * p * 68 * unit, sz, sz);
    }

    if (damage > 0) {
      const rawX = t.x > width * 0.5 ? Math.min(150 * unit, t.x - 165 * unit) : Math.max(width - 150 * unit, t.x + 165 * unit);
      const dmgX = Math.max(85 * unit, Math.min(width - 85 * unit, rawX));
      ctx.textAlign = "center";
      ctx.lineWidth = 5 * unit;
      ctx.strokeStyle = "#1c1002";
      ctx.font = `bold ${Math.round(11 * unit)}px system-ui, sans-serif`;
      ctx.strokeText("TỔNG SÁT THƯƠNG", dmgX, 82 * unit);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText("TỔNG SÁT THƯƠNG", dmgX, 82 * unit);
      const text = String(Math.round(damage * ease(p / 0.5)));
      ctx.font = `900 ${Math.round(36 * unit)}px system-ui, sans-serif`;
      ctx.strokeText(text, dmgX, 118 * unit);
      ctx.fillStyle = "#facc15";
      ctx.fillText(text, dmgX, 118 * unit);
    }

    ctx.restore();
    ctx.globalAlpha = 1;
  }

  const SHOTS = [
    [0, awakening, "TRIỆU HỒI THIÊN KHÔNG..."],
    [T_EYE, eyeShot, "ĐỒNG TỬ KHAI MỞ"],
    [T_SKY, skyShot, "PHÁ VÂN THƯỢNG THIÊN"],
    [T_ROAR, roarShot, ""],
    [T_CHARGE, chargeShot, "TỤ LONG TỨC"],
    [T_DIVE, diveShot, "HỌA LONG ĐIỂM TÌNH"],
    [T_HIT, impact, ""],
  ];

  function render(ctx) {
    if (time < 0) return;
    let i = SHOTS.length - 1;
    while (time < SHOTS[i][0]) i -= 1;
    const [from, shot, label] = SHOTS[i];
    const to = SHOTS[i + 1]?.[0] ?? DURATION;

    ctx.save();
    ctx.imageSmoothingEnabled = false;
    shot(ctx, clamp01((time - from) / (to - from)));

    if (i > 0 && time - from < 0.09) {
      fill(ctx, "#ecfdf5", (1 - (time - from) / 0.09) * 0.85);
    }

    const bar = Math.round(26 * unit * clamp01(Math.min(time / 0.18, (DURATION - time) / 0.25)));
    ctx.fillStyle = "#020605";
    ctx.fillRect(-24, -24, width + 48, bar + 24);
    ctx.fillRect(-24, height - bar, width + 48, bar + 24);
    if (bar > 18 * unit) {
      ctx.font = `bold ${Math.round(12 * unit)}px system-ui, sans-serif`;
      ctx.textAlign = "center";
      ctx.fillStyle = "#fef08a";
      ctx.fillText(label, width / 2, height - 9 * unit);
      if (time < T_DIVE) {
        ctx.textAlign = "right";
        ctx.fillStyle = "#64748b";
        ctx.fillText("chạm để bỏ qua »", width - 10 * unit, 17 * unit);
      }
    }
    ctx.restore();
  }

  return Object.freeze({
    start() {
      time = 0;
      damage = 0;
      hitFired = false;
    },
    cancel() {
      time = -1;
      hitFired = false;
    },
    isPlaying: () => time >= 0,
    setDamage(v) {
      damage = v;
    },
    update(dt) {
      if (time < 0) return;
      time += Math.max(0, Math.min(0.1, dt));
      if (!hitFired && time >= T_HIT) {
        hitFired = true;
        onImpact?.();
      }
      if (time >= DURATION) time = -1;
    },
    render,
  });
}
