// Lõi va chạm dùng chung: impact frame -> hit-stop -> squash & văng lùi.
import { clamp01, ease, lerp } from "./helpers.js";

export const HIT_STOP = 0.09; // giây hình cutscene bị đóng băng
const FLASH = 0.05;
const FREEZE = FLASH + HIT_STOP;
const END = 0.7;

// Đổi giờ thật sang giờ hình: đứng yên HIT_STOP giây ngay sau impact frame.
export function visualTime(time, hitTime) {
  const a = time - hitTime;
  if (a <= FLASH) return time;
  return a <= FREEZE ? hitTime + FLASH : time - HIT_STOP;
}

export function drawImpact(h, ctx, theme, age, bossVisual) {
  if (age < 0 || age >= END || !bossVisual.sprite) return;
  const { unit, width } = h;
  const t = h.getTarget();
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const dir = t.x >= width / 2 ? 1 : -1;
  const size = 92 * unit;

  let mode = "normal";
  let sx = 1;
  let sy = 1;
  let push = 0;
  let alpha = 1;

  if (age < FLASH) {
    // Khung 1: nền trắng, boss thành bóng đen
    h.fill(ctx, calm ? theme.dark : theme.flashHit);
    mode = calm ? "flash" : "dark";
    sx = 1.15;
    sy = 0.88;
  } else if (age < FREEZE) {
    // Hit-stop: mọi thứ đứng yên, boss bị ép dẹt
    h.fill(ctx, theme.stroke, 0.82);
    mode = "flash";
    sx = 1.35;
    sy = 0.68;
    push = 6;
  } else {
    // Bật lại kiểu lò xo tắt dần, văng lùi rồi trả về chỗ
    const k = (age - FREEZE) / (END - FREEZE);
    const spring = Math.cos(k * Math.PI * 3) * (1 - k) ** 2;
    sx = 1 + 0.35 * spring;
    sy = 1 - 0.32 * spring;
    push = k < 0.25 ? lerp(6, 30, ease(k / 0.25)) : lerp(30, 0, ease((k - 0.25) / 0.75));
    if (k < 0.3 && Math.floor(k * 30) % 2 === 0) mode = "flash";
    alpha = clamp01((1 - k) * 3);
    h.fill(ctx, theme.stroke, 0.45 * (1 - k));
  }

  ctx.save();
  // Tâm co giãn đặt ở chân boss
  ctx.translate(t.x + dir * push * unit, t.y + size / 2);
  ctx.scale(sx, sy);
  h.drawUnit(ctx, theme, 0, 0, size, {
    spriteUrl: bossVisual.sprite,
    maxW: 104 * unit,
    anchor: "bottom",
    mode,
    alpha,
  });
  ctx.restore();
}
