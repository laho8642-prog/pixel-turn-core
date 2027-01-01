// Cutscene Nộ 8.4s: cuộn mình -> cận mắt -> xuyên mây -> gầm -> tụ lực -> bổ nhào -> va chạm.
import { createRig } from "./ult_rig.js";

const T_DIVE = 6.2, T_HIT = 7.2, DURATION = 8.4;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => 1 - (1 - clamp01(v)) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const rand = (i) => (Math.sin(i * 91.7) * 43758.5453 + 100000) % 1;

export function createUltCutscene({ width, height, target, onImpact }) {
  let time = -1;
  let damage = 0;
  let hitFired = false;
  const rig = createRig();

  const getTarget = () => ({
    x: target?.x ?? width * 0.74,
    y: target?.y ?? height * 0.56,
  });

  // Chạm vào màn đấu để tua tới đòn bổ nhào
  window.addEventListener("pointerdown", (e) => {
    if (time > 0.4 && time < T_DIVE && e?.target?.tagName === "CANVAS") {
      time = T_DIVE;
    }
  });

  function fill(ctx, color, alpha = 1) {
    ctx.globalAlpha = clamp01(alpha);
    ctx.fillStyle = color;
    ctx.fillRect(-16, -16, width + 32, height + 32);
    ctx.globalAlpha = 1;
  }

  function speedLines(ctx, angle, color, count, speed) {
    const spanX = Math.max(width, height) + 160;
    const spanY = height + 160;
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    for (let i = 0; i < count; i += 1) {
      const x = spanX / 2 - ((rand(i + 3) * spanX + time * speed) % spanX);
      const y = rand(i + 41) * spanY - spanY / 2;
      ctx.fillRect(x, y, 24 + rand(i) * 80, 1 + (i % 2));
    }
    ctx.restore();
  }

  function star(ctx, x, y, arm, thick, color) {
    ctx.fillStyle = color;
    ctx.fillRect(x - arm, y - thick / 2, arm * 2, thick);
    ctx.fillRect(x - thick / 2, y - arm, thick, arm * 2);
  }

  function particles(ctx, p, cx, cy, reach) {
    ctx.fillStyle = "#fef08a";
    for (let i = 0; i < 40; i += 1) {
      const a = rand(i) * Math.PI * 2;
      const r = (1 - ((p + rand(i + 9)) % 1)) * reach;
      ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 3, 3);
    }
  }

  function circle(ctx, x, y, r, color, stroke) {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, r), 0, Math.PI * 2);
    if (stroke) {
      ctx.strokeStyle = color;
      ctx.stroke();
    } else {
      ctx.fillStyle = color;
      ctx.fill();
    }
  }

  function coil(ctx, p) {
    fill(ctx, "#030a10", clamp01(0.65 + p * 3.5));
    const cx = width / 2;
    const cy = height / 2 + 5;
    particles(ctx, p * 2, cx, cy, Math.min(width, height) * 0.78);
    const k = lerp(0.68, 0.92, ease(p));
    rig.dragon(
      ctx,
      (s) => [cx + width * 0.24 * k * Math.cos(s), cy + height * 0.26 * k * Math.sin(s)],
      p * 5 - 1.5,
      k
    );
  }

  function eyeShot(ctx, p) {
    fill(ctx, "#041412");
    speedLines(ctx, 0, "#14532d", 40, 520);
    const ex = lerp(width * 0.62, width * 0.5, ease(p));
    const ey = height * 0.51;
    rig.part(ctx, "eye", ex, ey, 0, lerp(2.35, 1.95, ease(p)));
    if (p > 0.5) {
      const k = Math.sin(clamp01((p - 0.5) / 0.5) * Math.PI);
      star(ctx, ex, ey, 160 * k, 4 * k, "#fef08a");
      star(ctx, ex, ey, 36 * k, 10 * k, "#ffffff");
    }
  }

  function skyShot(ctx, p) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#0b2a4a");
    sky.addColorStop(1, "#5fb8ad");
    ctx.fillStyle = sky;
    ctx.fillRect(-16, -16, width + 32, height + 32);

    const wrapW = width + 160;
    const clouds = (layer) => {
      ctx.fillStyle = ["#7fc4c4", "#b5e0dc", "#ecfeff"][layer];
      for (let i = 0; i < 4; i += 1) {
        const n = layer * 10 + i;
        const x = width + 40 - ((rand(n) * wrapW + time * (80 + layer * 160)) % wrapW);
        const y = rand(n + 7) * (height * 0.8) + 20;
        const w = 50 + layer * 30;
        ctx.fillRect(x, y, w, 10);
        ctx.fillRect(x + 12, y - 8, w - 28, 8);
        ctx.fillRect(x + 22, y + 10, w - 20, 6);
      }
    };

    clouds(0);
    clouds(1);
    rig.dragon(
      ctx,
      (s) => [s * (width * 0.25) - 20, height * 0.52 + height * 0.16 * Math.sin(s * 3)],
      1 + p * 2.3,
      1
    );
    clouds(2);
  }

  function roar(ctx, p) {
    fill(ctx, "#052e23");
    speedLines(ctx, 0.3, "#166534", 60, 900);
    const shake = p > 0.3 ? (rand(Math.floor(time * 40)) - 0.5) * 10 : 0;
    const k = lerp(1.5, 2.05, ease(p * 1.5));
    const rx = width * 0.635 + shake;
    const ry = height * 0.44 + shake;
    rig.part(ctx, "roar", rx, ry, 0, k);
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const q = (p * 2 + i / 3) % 1;
      if (q > 0.15) {
        circle(
          ctx,
          rx + 22 * k,
          ry + 27 * k,
          q * 230,
          `rgba(254, 240, 138, ${(1 - q).toFixed(2)})`,
          true
        );
      }
    }
    ctx.font = "900 24px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#04120d";
    ctx.fillStyle = "#fef08a";
    const x = lerp(-260, 16, ease((p - 0.25) * 3));
    const y = height - 42;
    ctx.strokeText("HỌA LONG ĐIỂM TÌNH", x, y);
    ctx.fillText("HỌA LONG ĐIỂM TÌNH", x, y);
  }

  function chargeShot(ctx, p) {
    fill(ctx, "#030a10");
    const wave = (s) => [
      width * 0.56 + s * (width * 0.25),
      height * 0.5 + 32 * clamp01((-s - 0.3) * 1.5) * Math.sin(s * 3.2 + time * 5),
    ];
    const head = rig.dragon(ctx, wave, 0, 0.85, "open");
    const x = head.mouthX;
    const y = head.mouthY;
    particles(ctx, p * 3, x, y, 120);
    const r = 4 + 14 * ease(p) + Math.sin(time * 40) * 1.5;
    circle(ctx, x, y, r * 1.55, "rgba(74, 222, 128, 0.35)");
    circle(ctx, x, y, r, "#fde047");
    circle(ctx, x, y, r * 0.55, "#ffffff");
  }

  function diveShot(ctx, p) {
    const t = getTarget();
    const startX = width * 0.14;
    const startY = height * 0.18;
    const diveAngle = Math.atan2(t.y - startY, t.x - startX);
    fill(ctx, "#07122b", 0.72);
    speedLines(ctx, diveAngle, "#93c5fd", 60, 1100);
    const path = (s) => [
      lerp(startX, t.x, s),
      lerp(startY, t.y, s) + 12 * Math.sin(s * 8) * (1 - s),
    ];
    const head = rig.dragon(ctx, path, 0.25 + 0.75 * p * p, lerp(1.05, 0.85, p), "open");
    circle(ctx, head.mouthX, head.mouthY, 26 * (0.7 + 0.4 * p), "rgba(74, 222, 128, 0.32)");
    circle(ctx, head.mouthX, head.mouthY, 12, "rgba(254, 240, 138, 0.75)");
  }

  // Cảnh cuối: nổ ngay trên Boss thật, đếm sát thương ở phía đối diện
  function impact(ctx, p) {
    const t = getTarget();
    const fade = 1 - clamp01((p - 0.6) / 0.4);
    const out = ease(p);
    fill(ctx, "#030a10", 0.55 * fade);
    ctx.globalAlpha = fade;
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const r = Math.max(0, out - i * 0.16) * 190;
      ctx.strokeStyle = ["#fef08a", "#4ade80", "#e0f2fe"][i];
      ctx.beginPath();
      ctx.ellipse(t.x, t.y + 10, r, r * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    star(ctx, t.x, t.y, 40 + out * 190, 18 * (1 - p), "#4ade80");
    star(ctx, t.x, t.y, 30 + out * 150, 7 * (1 - p), "#ffffff");
    for (let i = 0; i < 36; i += 1) {
      const a = rand(i) * Math.PI * 2;
      const r = out * (40 + rand(i + 5) * 130);
      ctx.fillStyle = i % 2 ? "#facc15" : "#4ade80";
      ctx.fillRect(t.x + Math.cos(a) * r, t.y + Math.sin(a) * r + p * p * 60, 4, 4);
    }
    if (damage > 0) {
      const rawX = t.x > width * 0.5 ? Math.min(150, t.x - 165) : Math.max(width - 150, t.x + 165);
      const dmgX = Math.max(85, Math.min(width - 85, rawX));
      ctx.textAlign = "center";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#1c1002";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.strokeText("TỔNG SÁT THƯƠNG", dmgX, 82);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText("TỔNG SÁT THƯƠNG", dmgX, 82);
      const text = String(Math.round(damage * ease(p / 0.55)));
      ctx.font = "900 36px system-ui, sans-serif";
      ctx.strokeText(text, dmgX, 118);
      ctx.fillStyle = "#facc15";
      ctx.fillText(text, dmgX, 118);
    }
    ctx.globalAlpha = 1;
  }

  const SHOTS = [
    [0, coil, "TRIỆU HỒI THIÊN KHÔNG..."],
    [1.6, eyeShot, "ĐỒNG TỬ KHAI MỞ"],
    [2.6, skyShot, "PHÁ VÂN"],
    [4.4, roar, ""],
    [5.4, chargeShot, "TỤ LONG TỨC"],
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
    if (i > 0 && time - from < 0.12) {
      fill(ctx, "#f0fdf4", (1 - (time - from) / 0.12) * 0.9);
    }

    const bar = Math.round(26 * clamp01(Math.min(time / 0.2, (DURATION - time) / 0.25)));
    ctx.fillStyle = "#030806";
    ctx.fillRect(-16, -16, width + 32, bar + 16);
    ctx.fillRect(-16, height - bar, width + 32, bar + 16);
    if (bar > 20) {
      ctx.font = "bold 12px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillStyle = "#fef08a";
      ctx.fillText(label, width / 2, height - 9);
      if (time < T_DIVE) {
        ctx.textAlign = "right";
        ctx.fillStyle = "#64748b";
        ctx.fillText("chạm để bỏ qua »", width - 10, 17);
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
      const step = Math.max(0, Math.min(0.1, dt));
      time += step;
      if (!hitFired && time >= T_HIT) {
        hitFired = true;
        onImpact?.();
      }
      if (time >= DURATION) time = -1;
    },
    render,
  });
}
