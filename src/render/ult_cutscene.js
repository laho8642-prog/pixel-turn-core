// Cutscene Nộ 7.65s (7 cảnh) - bản hoàn chỉnh:
// sao kim cương vuốt nhọn, mắt sạch chuẩn tâm ngươi, dải gió vuốt đuôi,
// sóng xung kích phát đúng hàm gầm, dư ảnh silhouette mượt, cột sáng tỏa đáy.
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
  const unit = Math.min(width / 480, height / 270) || 1;

  const getTarget = () => ({
    x: target?.x ?? width * 0.74,
    y: target?.y ?? height * 0.56,
  });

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
      ctx.fillRect(x, y, (28 + rand(i) * 90) * unit, 1 + (i % 2));
    }
    ctx.restore();
  }

  // Sao kim cương 4 cánh vuốt nhọn thay cho chữ + thô
  function flare(ctx, x, y, armX, armY, waist, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - armY);
    ctx.lineTo(x + waist, y - waist);
    ctx.lineTo(x + armX, y);
    ctx.lineTo(x + waist, y + waist);
    ctx.lineTo(x, y + armY);
    ctx.lineTo(x - waist, y + waist);
    ctx.lineTo(x - armX, y);
    ctx.lineTo(x - waist, y - waist);
    ctx.closePath();
    ctx.fill();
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

  function particles(ctx, p, cx, cy, reach, color = "#fef08a", count = 34) {
    ctx.fillStyle = color;
    for (let i = 0; i < count; i += 1) {
      const a = rand(i) * Math.PI * 2;
      const r = (1 - ((p + rand(i + 9)) % 1)) * reach;
      const sz = (i % 3 === 0 ? 3.5 : 2) * unit;
      ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, sz, sz);
    }
  }

  function seal(ctx, cx, cy, radius, spin, alpha) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(spin);
    ctx.globalAlpha = clamp01(alpha);
    circle(ctx, 0, 0, radius, "#fde047", true, 2 * unit);
    circle(ctx, 0, 0, radius * 0.72, "#4ade80", true, 1.5 * unit);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      circle(
        ctx,
        Math.cos(a) * radius * 0.86,
        Math.sin(a) * radius * 0.86,
        radius * 0.1,
        "#fef08a",
        true,
        2 * unit
      );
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

  // Cảnh 1: Triệu hồi toàn thân + hào quang ngọc lục bảo
  function awakening(ctx, p) {
    fill(ctx, "#030b0e", clamp01(0.75 + p * 3));
    const cx = width / 2;
    const cy = height / 2 + 2 * unit;

    const glowA = p < 0.34 ? 0.52 : 0.42;
    const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, height * 0.68);
    glow.addColorStop(0, `rgba(52, 211, 153, ${glowA})`);
    glow.addColorStop(0.55, "rgba(6, 78, 59, 0.28)");
    glow.addColorStop(1, "rgba(3, 11, 14, 0)");
    ctx.fillStyle = glow;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    seal(
      ctx,
      cx,
      cy,
      height * 0.38 * ease(p * 1.4),
      p * 0.9,
      0.5 + 0.3 * Math.sin(p * Math.PI)
    );
    particles(ctx, p * 1.8, cx, cy, Math.min(width, height) * 0.72, "#6ee7b7", 30);

    const flashIdx = Math.floor(time * 18);
    if (p < 0.36 || (p > 0.64 && p < 0.78)) {
      lightning(
        ctx,
        cx - 140 * unit,
        0,
        cx - 50 * unit,
        height,
        flashIdx,
        "#a7f3d0",
        2.4 * unit
      );
      lightning(
        ctx,
        cx + 150 * unit,
        0,
        cx + 70 * unit,
        height,
        flashIdx + 19,
        "#fde047",
        1.8 * unit
      );
    }

    const bob = Math.sin(p * 6) * 4 * unit;
    const drawn = rig.drawFull(
      ctx,
      cx,
      cy + bob,
      height * lerp(0.68, 0.84, ease(p)),
      p < 0.32
    );

    if (!drawn) {
      const k = lerp(0.68, 0.9, ease(p));
      rig.dragon(
        ctx,
        (s) => [
          cx + width * 0.22 * k * Math.cos(s),
          cy + height * 0.24 * k * Math.sin(s),
        ],
        p * 5 - 1.5,
        k
      );
    } else if (p >= 0.32 && p < 0.44) {
      fill(ctx, "#ecfdf5", (1 - (p - 0.32) / 0.12) * 0.62);
    }
  }

  // Cảnh 2: Đồng tử khai mở - mảnh mắt sạch + sao kim cương đúng tâm con ngươi
  function eyeShot(ctx, p) {
    fill(ctx, "#020806");

    ctx.save();
    const tilt = height * 0.10;
    const bandTop = height * 0.24;
    const bandBot = height * 0.76;
    ctx.beginPath();
    ctx.moveTo(-24, bandTop + tilt);
    ctx.lineTo(width + 24, bandTop - tilt);
    ctx.lineTo(width + 24, bandBot - tilt);
    ctx.lineTo(-24, bandBot + tilt);
    ctx.closePath();
    ctx.clip();

    fill(ctx, "#04221a");
    speedLines(ctx, -0.1, "#15803d", 48, 760);

    const ex = lerp(width * 0.56, width * 0.50, ease(p * 1.4));
    const ey = height * 0.50;
    const k = lerp(2.05, 1.78, ease(p)) * unit;
    rig.part(ctx, "eye", ex, ey, -0.04, k);

    // Màn chớp mở kiểu anime từ giữa khung
    if (p < 0.34) {
      const openK = ease((p - 0.08) / 0.26);
      const halfGap = height * 0.36 * openK;
      ctx.fillStyle = "#02120c";
      ctx.fillRect(-24, -24, width + 48, Math.max(0, ey - halfGap + 24));
      ctx.fillRect(-24, ey + halfGap, width + 48, height);
    }

    if (p >= 0.32) {
      const q = clamp01((p - 0.32) / 0.68);
      const f = Math.sin(q * Math.PI);
      flare(
        ctx,
        ex,
        ey,
        170 * unit * f,
        48 * unit * f,
        3.5 * unit * f,
        "rgba(254, 240, 138, 0.92)"
      );
      flare(ctx, ex, ey, 58 * unit * f, 20 * unit * f, 2.5 * unit * f, "#ffffff");
    }
    ctx.restore();

    ctx.strokeStyle = "#4ade80";
    ctx.lineWidth = 2.5 * unit;
    ctx.beginPath();
    ctx.moveTo(-24, bandTop + tilt);
    ctx.lineTo(width + 24, bandTop - tilt);
    ctx.moveTo(-24, bandBot + tilt);
    ctx.lineTo(width + 24, bandBot - tilt);
    ctx.stroke();
  }

  // Cảnh 3: Phá vân - thân liền mạch bằng 1 kiểu đốt chuẩn + dải gió vuốt đuôi
  function skyShot(ctx, p) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#071d38");
    sky.addColorStop(0.55, "#0f4c5c");
    sky.addColorStop(1, "#5fb8ad");
    ctx.fillStyle = sky;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    if (Math.sin(time * 22) > 0.94) {
      lightning(
        ctx,
        width * 0.78,
        0,
        width * 0.64,
        height * 0.62,
        Math.floor(time * 20),
        "rgba(224,242,254,0.65)",
        1.8 * unit
      );
    }

    const wrapW = width + 200;
    const clouds = (layer) => {
      ctx.fillStyle = [
        "rgba(125,211,220,0.45)",
        "rgba(186,230,227,0.65)",
        "rgba(236,254,255,0.88)",
      ][layer];
      for (let i = 0; i < 4; i += 1) {
        const n = layer * 10 + i;
        const x =
          width + 60 - ((rand(n) * wrapW + time * (120 + layer * 195)) % wrapW);
        const y = rand(n + 7) * (height * 0.8) + 18;
        const w = (54 + layer * 28) * unit;
        ctx.fillRect(x, y, w, 9 * unit);
        ctx.fillRect(x + 12 * unit, y - 7 * unit, w - 26 * unit, 7 * unit);
        ctx.fillRect(x + 20 * unit, y + 9 * unit, w - 20 * unit, 5 * unit);
      }
    };

    clouds(0);
    clouds(1);

    const path = (s) => [
      s * (width * 0.28) - 24,
      height * 0.54 + height * 0.14 * Math.sin(s * 2.8),
    ];
    const sNow = 0.9 + p * 2.55;

    // Dải gió vuốt nhọn dần về cuối đuôi
    ctx.save();
    ctx.lineCap = "round";
    for (let i = 0; i < 12; i += 1) {
      const [ax, ay] = path(sNow - i * 0.16);
      const [bx, by] = path(sNow - (i + 1) * 0.16);
      const k = 1 - i / 12;
      ctx.strokeStyle = `rgba(167, 243, 208, ${(0.34 * k).toFixed(2)})`;
      ctx.lineWidth = 11 * unit * k;
      ctx.beginPath();
      ctx.moveTo(ax, ay);
      ctx.lineTo(bx, by);
      ctx.stroke();
    }
    ctx.restore();

    rig.dragon(ctx, path, sNow, 1.0 * unit, "headSide");
    clouds(2);
  }

  // Cảnh 4: Long hống đúng HEAD #6 há miệng gầm + sóng xung kích phát đúng hàm
  function roarShot(ctx, p) {
    fill(ctx, "#04261c");
    speedLines(ctx, 0.24, "#166534", 66, 1020);

    const mag = p > 0.16 ? (1 - p * 0.52) * 9 * unit : 0;
    const sx = (rand(Math.floor(time * 45)) - 0.5) * mag;
    const sy = (rand(Math.floor(time * 45) + 17) - 0.5) * mag;
    const k = lerp(1.32, 1.82, ease(p * 1.4)) * unit;
    const rx = width * 0.57 + sx;
    const ry = height * 0.44 + sy;

    const [mx, my] = rig.mouthOf("roar", rx, ry, -0.04, k);

    for (let i = 0; i < 4; i += 1) {
      const q = (p * 2.2 + i / 4) % 1;
      if (q > 0.08) {
        circle(
          ctx,
          mx,
          my,
          q * 240 * unit,
          `rgba(254, 240, 138, ${(1 - q).toFixed(2)})`,
          true,
          3 * unit
        );
      }
    }

    rig.part(ctx, "roar", rx, ry, -0.04, k);

    // Chữ tên chiêu vào gọn, có nền sẫm nổi bật
    const slide = ease(clamp01(p * 3.8));
    const tx = lerp(-240 * unit, 18 * unit, slide);
    const ty = height - 42 * unit;
    ctx.fillStyle = "rgba(3, 18, 13, 0.55)";
    ctx.fillRect(-24, ty - 24 * unit, width * 0.72 * slide, 31 * unit);
    ctx.font = `900 ${Math.round(23 * unit)}px system-ui, sans-serif`;
    ctx.textAlign = "left";
    ctx.lineWidth = 4.5 * unit;
    ctx.strokeStyle = "#03120d";
    ctx.fillStyle = "#fef08a";
    ctx.strokeText("HỌA LONG ĐIỂM TÌNH", tx, ty);
    ctx.fillText("HỌA LONG ĐIỂM TÌNH", tx, ty);
  }

  // Cảnh 5: Tụ long tức có quầng xoáy năng lượng sau nền
  function chargeShot(ctx, p) {
    fill(ctx, "#02090d");
    const wave = (s) => [
      width * 0.56 + s * (width * 0.25),
      height * 0.50 +
        26 * unit * clamp01((-s - 0.25) * 1.6) * Math.sin(s * 3.0 + time * 5.2),
    ];

    // Quầng tụ lực xanh lục bảo giúp nền có chiều sâu
    const orbBg = ctx.createRadialGradient(
      width * 0.64,
      height * 0.52,
      8,
      width * 0.64,
      height * 0.52,
      height * 0.85
    );
    orbBg.addColorStop(0, "rgba(16, 185, 129, 0.28)");
    orbBg.addColorStop(1, "rgba(2, 9, 13, 0)");
    ctx.fillStyle = orbBg;
    ctx.fillRect(-24, -24, width + 48, height + 48);

    const head = rig.dragon(ctx, wave, 0, 0.88 * unit, "open");
    const mx = head.mouthX;
    const my = head.mouthY;

    seal(ctx, mx, my, (74 - 46 * ease(p)) * unit, -p * 4.5, 0.58);

    ctx.fillStyle = "#86efac";
    for (let i = 0; i < 28; i += 1) {
      const t = (p * 1.6 + rand(i)) % 1;
      const a = rand(i + 13) * Math.PI * 2 + (1 - t) * 4.2;
      const r = (1 - t) * 126 * unit;
      ctx.fillRect(mx + Math.cos(a) * r, my + Math.sin(a) * r, 3 * unit, 3 * unit);
    }

    const r = (4 + 15 * ease(p) + Math.sin(time * 42) * 1.5) * unit;
    circle(ctx, mx, my, r * 1.9, "rgba(74, 222, 128, 0.28)");
    circle(ctx, mx, my, r * 1.35, "rgba(253, 224, 71, 0.45)");
    circle(ctx, mx, my, r, "#fde047");
    circle(ctx, mx, my, r * 0.55, "#ffffff");
  }

  // Cảnh 6: Bổ nhào kèm 2 bóng silhouette xanh ngọc mượt & mũi sao kim cương
  function diveShot(ctx, p) {
    const t = getTarget();
    const startX = width * 0.10;
    const startY = height * 0.14;
    const diveAngle = Math.atan2(t.y - startY, t.x - startX);
    fill(ctx, "#051026", 0.78);
    speedLines(ctx, diveAngle, "#7dd3fc", 68, 1280);

    const path = (s) => [
      lerp(startX, t.x, s),
      lerp(startY, t.y, s) + 10 * unit * Math.sin(s * 7) * (1 - s),
    ];
    const sNow = 0.26 + 0.72 * easeIn(p);
    const k = lerp(1.02, 0.84, p) * unit;

    // 2 bóng silhouette xanh ngọc (sạch hơn việc chồng nguyên sprite gốc)
    for (let g = 2; g >= 1; g -= 1) {
      const gs = Math.max(0.05, sNow - g * 0.08);
      ctx.save();
      ctx.globalAlpha = g === 2 ? 0.14 : 0.26;
      rig.dragon(ctx, path, gs, k * (0.95 + g * 0.02), "open", { tint: true });
      ctx.restore();
    }

    const head = rig.dragon(ctx, path, sNow, k, "open");
    circle(
      ctx,
      head.mouthX,
      head.mouthY,
      34 * unit * (0.7 + 0.35 * p),
      "rgba(74, 222, 128, 0.30)"
    );
    circle(
      ctx,
      head.mouthX,
      head.mouthY,
      13 * unit,
      "rgba(254, 240, 138, 0.88)"
    );
    flare(ctx, head.mouthX, head.mouthY, 54 * unit, 28 * unit, 4 * unit, "#fef08a");
  }

  // Cảnh 7: Impact frame -> Cột sáng tỏa đáy -> Sóng chấn động -> Tổng sát thương
  function impact(ctx, p) {
    const t = getTarget();

    if (p < 0.06) {
      fill(ctx, p < 0.03 ? "#f0fdf4" : "#042f2e", 0.94);
      flare(
        ctx,
        t.x,
        t.y,
        Math.max(width, height),
        Math.max(width, height) * 0.3,
        18 * unit,
        p < 0.03 ? "#022c22" : "#fef08a"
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
    fill(ctx, "#020b09", 0.60 * fade);
    ctx.globalAlpha = fade;

    // Cột sáng thiên trụ + quầng nổ tỏa tròn ở chân mục tiêu (hết viền cắt ngang)
    const beamW = 96 * (1 - p * 0.7) * unit;
    if (beamW > 2) {
      const grad = ctx.createLinearGradient(t.x - beamW, 0, t.x + beamW, 0);
      grad.addColorStop(0, "rgba(74, 222, 128, 0)");
      grad.addColorStop(0.5, "rgba(220, 252, 231, 0.88)");
      grad.addColorStop(1, "rgba(74, 222, 128, 0)");
      ctx.fillStyle = grad;
      ctx.fillRect(t.x - beamW, -24, beamW * 2, t.y + 24);
    }

    const baseGlow = ctx.createRadialGradient(
      t.x,
      t.y + 6 * unit,
      4,
      t.x,
      t.y + 6 * unit,
      130 * unit * (0.4 + out * 0.7)
    );
    baseGlow.addColorStop(0, "rgba(254, 240, 138, 0.85)");
    baseGlow.addColorStop(0.4, "rgba(74, 222, 128, 0.45)");
    baseGlow.addColorStop(1, "rgba(74, 222, 128, 0)");
    ctx.fillStyle = baseGlow;
    ctx.beginPath();
    ctx.ellipse(t.x, t.y + 8 * unit, 140 * unit, 52 * unit, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = 3 * unit;
    for (let i = 0; i < 3; i += 1) {
      const r = Math.max(0, out - i * 0.14) * 200 * unit;
      ctx.strokeStyle = ["#fef08a", "#4ade80", "#e0f2fe"][i];
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 10 * unit, r, r * 0.42, 0, 0, Math.PI * 2);
      ctx.stroke();
    }

    flare(
      ctx,
      t.x,
      t.y,
      (56 + out * 160) * unit,
      (56 + out * 140) * unit,
      14 * (1 - p) * unit,
      "#4ade80"
    );
    flare(
      ctx,
      t.x,
      t.y,
      (38 + out * 115) * unit,
      (38 + out * 95) * unit,
      6 * (1 - p) * unit,
      "#ffffff"
    );

    for (let i = 0; i < 40; i += 1) {
      const a = rand(i) * Math.PI * 2;
      const r = out * (40 + rand(i + 5) * 145) * unit;
      const sz = (i % 3 === 0 ? 4.5 : 3) * unit;
      ctx.fillStyle = i % 2 ? "#facc15" : "#4ade80";
      ctx.fillRect(
        t.x + Math.cos(a) * r,
        t.y + Math.sin(a) * r + p * p * 68 * unit,
        sz,
        sz
      );
    }

    if (damage > 0) {
      const rawX =
        t.x > width * 0.5
          ? Math.min(150 * unit, t.x - 165 * unit)
          : Math.max(width - 150 * unit, t.x + 165 * unit);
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

    // Chớp chuyển cảnh gọn, không làm mờ mất rồng ở cảnh bổ nhào
    if (i > 0 && time - from < 0.055) {
      fill(ctx, "#ecfdf5", (1 - (time - from) / 0.055) * 0.5);
    }

    const bar = Math.round(
      26 * unit * clamp01(Math.min(time / 0.18, (DURATION - time) / 0.25))
    );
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
