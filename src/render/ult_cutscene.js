// Cutscene Nộ 8.4s: cuộn mình -> cận mắt -> xuyên mây -> gầm -> tụ lực -> bổ nhào -> va chạm.
import { createRig } from "./ult_rig.js";

const T_DIVE = 6.4, T_HIT = 7.0, DURATION = 8.4;

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const ease = (v) => 1 - (1 - clamp01(v)) ** 3;
const lerp = (a, b, k) => a + (b - a) * k;
const rand = (i) => (Math.sin(i * 91.7) * 43758.5453 + 100000) % 1;

export function createUltCutscene({ width, height, target, onImpact }) {
  let time = -1;
  let damage = 0;
  const rig = createRig();
  // Chạm vào màn đấu để tua tới đòn bổ nhào
  window.addEventListener("pointerdown", (e) => {
    if (time > 0.4 && time < T_DIVE && e.target.tagName === "CANVAS") time = T_DIVE;
  });

  function fill(ctx, color, alpha = 1) {
    ctx.globalAlpha = clamp01(alpha);
    ctx.fillStyle = color;
    ctx.fillRect(-16, -16, width + 32, height + 32);
    ctx.globalAlpha = 1;
  }

  function speedLines(ctx, angle, color, count, speed) {
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(angle);
    ctx.fillStyle = color;
    for (let i = 0; i < count; i += 1) {
      const x = 320 - ((rand(i + 3) * 640 + time * speed) % 640);
      ctx.fillRect(x, rand(i + 41) * 420 - 210, 24 + rand(i) * 80, 1 + (i % 2));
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
    fill(ctx, "#030a10", p * 4);
    particles(ctx, p * 2, 240, 140, 200);
    const k = lerp(0.65, 0.9, ease(p));
    rig.dragon(ctx, (s) => [240 + 120 * k * Math.cos(s), 145 + 72 * k * Math.sin(s)], p * 5 - 1.5, k);
  }

  function eyeShot(ctx, p) {
    fill(ctx, "#041412");
    speedLines(ctx, 0, "#14532d", 40, 520);
    const ex = lerp(370, 270, ease(p));
    rig.part(ctx, "eye", ex, 130, 0, lerp(9, 7, ease(p)));
    if (p > 0.55) {
      const k = Math.sin(clamp01((p - 0.55) / 0.45) * Math.PI);
      star(ctx, ex, 130, 160 * k, 4 * k, "#fef08a");
      star(ctx, ex, 130, 36 * k, 10 * k, "#ffffff");
    }
  }

  function skyShot(ctx, p) {
    const sky = ctx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, "#0b2a4a");
    sky.addColorStop(1, "#5fb8ad");
    ctx.fillStyle = sky;
    ctx.fillRect(-16, -16, width + 32, height + 32);
    const clouds = (layer) => {
      ctx.fillStyle = ["#7fc4c4", "#b5e0dc", "#ecfeff"][layer];
      for (let i = 0; i < 4; i += 1) {
        const n = layer * 10 + i;
        const x = 520 - ((rand(n) * 640 + time * (80 + layer * 160)) % 640);
        const y = rand(n + 7) * 220 + 20;
        const w = 50 + layer * 30;
        ctx.fillRect(x, y, w, 10);
        ctx.fillRect(x + 12, y - 8, w - 28, 8);
        ctx.fillRect(x + 22, y + 10, w - 20, 6);
      }
    };
    clouds(0);
    clouds(1);
    rig.dragon(ctx, (s) => [s * 150 - 40, 135 + 55 * Math.sin(s * 3)], p * 3.8, 0.8);
    clouds(2);
  }

  function roar(ctx, p) {
    fill(ctx, "#052e23");
    speedLines(ctx, 0.3, "#166534", 60, 900);
    const shake = p > 0.3 ? (rand(Math.floor(time * 40)) - 0.5) * 10 : 0;
    const k = lerp(1.6, 2.4, ease(p * 1.5));
    rig.part(ctx, "roar", 225 + shake, 132 + shake, 0, k);
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const q = (p * 2 + i / 3) % 1;
      circle(ctx, 225 + 22 * k, 132 + 27 * k, q * 230, `rgba(254, 240, 138, ${(1 - q).toFixed(2)})`, true);
    }
    ctx.font = "900 24px system-ui, sans-serif";
    ctx.textAlign = "left";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#04120d";
    ctx.fillStyle = "#fef08a";
    const x = lerp(-260, 16, ease((p - 0.25) * 3));
    ctx.strokeText("HỌA LONG ĐIỂM TÌNH", x, 225);
    ctx.fillText("HỌA LONG ĐIỂM TÌNH", x, 225);
  }

  function chargeShot(ctx, p) {
    fill(ctx, "#030a10");
    const wave = (s) => [290 + s * 110, 118 + 34 * Math.sin(s * 3.5 + time * 6)];
    const head = rig.dragon(ctx, wave, 0, 0.85, "open");
    const x = head.x + Math.cos(head.angle) * 52;
    const y = head.y + Math.sin(head.angle) * 52 + 6;
    particles(ctx, p * 3, x, y, 120);
    const r = 5 + 30 * ease(p) + Math.sin(time * 40) * 2;
    circle(ctx, x, y, r * 1.5, "rgba(74, 222, 128, 0.35)");
    circle(ctx, x, y, r, "#fde047");
    circle(ctx, x, y, r * 0.55, "#ffffff");
  }

  function diveShot(ctx, p) {
    fill(ctx, "#07122b");
    speedLines(ctx, 0.5, "#93c5fd", 60, 1100);
    const path = (s) => [20 + s * (target.x - 40), -10 + s * Math.abs(s) * target.y];
    rig.dragon(ctx, path, 0.15 + 0.85 * p * p, lerp(1, 0.75, p), "open");
  }

  // Cảnh 5: nổ ngay trên Boss thật, đếm sát thương
  function impact(ctx, p) {
    const fade = 1 - clamp01((p - 0.6) / 0.4);
    const out = ease(p);
    fill(ctx, "#030a10", 0.55 * fade);
    ctx.globalAlpha = fade;
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      const r = Math.max(0, out - i * 0.16) * 190;
      ctx.strokeStyle = ["#fef08a", "#4ade80", "#e0f2fe"][i];
      ctx.beginPath();
      ctx.ellipse(target.x, target.y + 10, r, r * 0.45, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    star(ctx, target.x, target.y, 40 + out * 190, 18 * (1 - p), "#4ade80");
    star(ctx, target.x, target.y, 30 + out * 150, 7 * (1 - p), "#ffffff");
    for (let i = 0; i < 36; i += 1) {
      const a = rand(i) * Math.PI * 2;
      const r = out * (40 + rand(i + 5) * 130);
      ctx.fillStyle = i % 2 ? "#facc15" : "#4ade80";
      ctx.fillRect(target.x + Math.cos(a) * r, target.y + Math.sin(a) * r + p * p * 60, 4, 4);
    }
    if (damage > 0) {
      ctx.textAlign = "center";
      ctx.lineWidth = 5;
      ctx.strokeStyle = "#1c1002";
      ctx.font = "bold 11px system-ui, sans-serif";
      ctx.strokeText("TỔNG SÁT THƯƠNG", 150, 82);
      ctx.fillStyle = "#f8fafc";
      ctx.fillText("TỔNG SÁT THƯƠNG", 150, 82);
      const text = String(Math.round(damage * ease(p / 0.55)));
      ctx.font = "900 36px system-ui, sans-serif";
      ctx.strokeText(text, 150, 118);
      ctx.fillStyle = "#facc15";
      ctx.fillText(text, 150, 118);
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
    shot(ctx, (time - from) / (to - from));
    if (i > 0 && time - from < 0.12) fill(ctx, "#f0fdf4", (1 - (time - from) / 0.12) * 0.9);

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
    start() { time = 0; damage = 0; },
    cancel() { time = -1; },
    isPlaying: () => time >= 0,
    setDamage(v) { damage = v; },
    update(dt) {
      if (time < 0) return;
      const before = time;
      time += dt;
      if (before < T_HIT && time >= T_HIT) onImpact?.();
      if (time >= DURATION) time = -1;
    },
    render,
  });
}
