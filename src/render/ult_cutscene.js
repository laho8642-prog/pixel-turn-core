import { getSpriteEntry } from "./actor_layer.js";
import { createUltHelpers } from "./ult/helpers.js";
import { createClassicUlt } from "./ult/classic.js";
import { createKyogreUlt } from "./ult/kyogre.js";
import { createGiratinaUlt } from "./ult/giratina.js";
import { createRayquazaUlt } from "./ult/rayquaza.js";
import { createGroudonUlt } from "./ult/groudon.js";
import { HIT_STOP, visualTime, drawImpact } from "./ult/impact_core.js";
import { ultSoundStart, ultSoundTick, ultSoundStop } from "../core/ult_audio.js";




// Schema mở & Registry: mỗi Pokémon chọn `mode` riêng, thêm con mới chỉ gắn 1 dòng handler.
export const ULT_PRESETS = Object.freeze({
    rayquaza: Object.freeze({
    id: "rayquaza",
    mode: "dragon_ascent",
    duration: 5.05,
    hitTime: 3.45,
    skipAfter: 0.55,
    phaseTimes: Object.freeze({
      horizonStart: 1.28,
      meteorStart: 1.98,
      nebulaStart: 2.92,
    }),
    sprite: "./assets/rayquaza_front.webp",
    spriteBack: "./assets/rayquaza_back.webp",
    spriteSil: "./assets/rayquaza_cloud_sil.webp",
    faceLeft: true,
    skillName: "HỌA LONG ĐIỂM TÌNH",
    motif: "rings",
    bgIntro: "#052a2b",
    bgCharge: "#0b0820",
    bgDive: "#100826",
    bgImpact: "#0b1130",
    flashHit: "#fefce8",
    flashMid: "#92400e",
    primary: "#10b981",
    glow: "#5eead4",
    accent: "#fef08a",
    spark: "#fde047",
    gold: "#fde047",
    meteorOrange: "#f97316",
    lineCharge: "#059669",
    lineDive: "#f5d0fe",
    sil: "#059669",
    dark: "#064e3b",
    flashSprite: "#fefce8",
    stroke: "#022c22",
    ring3: "#fdba74",
  }),
  groudon: Object.freeze({
    id: "groudon",
    mode: "precipice_blades",
    duration: 9.1,
    hitTime: 6.75,
    skipAfter: 0.55,
    phaseTimes: Object.freeze({
      orbsStart: 2.35,
      desertStart: 4.15,
      waveStart: 5.15,
      bladeStart: 6.05,
    }),
    sprite: "./assets/groudon_front.webp",
    spriteBack: "./assets/groudon_back.webp",
    faceLeft: true,
    skillName: "ĐOẠN NHAI CHI KIẾM",
    motif: "quake",
    bgIntro: "#12090e",
    bgCharge: "#2a0804",
    bgDive: "#0a1752",
    bgImpact: "#050819",
    flashHit: "#fff7ed",
    flashMid: "#7c2d12",
    primary: "#ef4444",
    glow: "#f97316",
    accent: "#fde047",
    spark: "#fb923c",
    lineCharge: "#9a3412",
    lineDive: "#fdba74",
    sil: "#ea580c",
    dark: "#3b0d06",
    flashSprite: "#ffedd5",
    stroke: "#1c0603",
    ring3: "#f43f5e",
  }),
  kyogre: Object.freeze({
    id: "kyogre",
    mode: "two_phase_tide",
        duration: 8.8,
    hitTime: 6.35,
    skipAfter: 0.55,
    phaseTimes: Object.freeze({
      wipeStart: 2.65,
      wipeEnd: 2.93,
      dropStart: 5.0,
    }),
    sprite: "./assets/kyogre_front.webp",
    spriteBack: "./assets/kyogre_back.webp",
    faceLeft: true,
    skillName: "CĂN NGUYÊN BA ĐỘNG",
    motif: "tide",
    bgIntro: "#020917",
    bgCharge: "#03142e",
    bgDive: "#021836",
    bgImpact: "#020a1c",
    flashHit: "#f0f9ff",
    flashMid: "#075985",
    primary: "#0284c7",
    glow: "#38bdf8",
    accent: "#e0f2fe",
    spark: "#7dd3fc",
    primalAccent: "#fb7185",
    lineCharge: "#0369a1",
    lineDive: "#bae6fd",
    sil: "#0284c7",
    dark: "#072540",
    flashSprite: "#f0f9ff",
    stroke: "#021024",
    ring3: "#7dd3fc",
  }),
  giratina: Object.freeze({
    id: "giratina",
    mode: "shadow_force",
    duration: 8.8,
    hitTime: 6.3,
    skipAfter: 0.55,
    phaseTimes: Object.freeze({
      flashStart: 2.35,
      riftStart: 2.59,
      strikeStart: 4.45,
    }),
    sprite: "./assets/giratina_front.webp",
    spriteBack: "./assets/giratina_back.webp",
    faceLeft: true,
    skillName: "ÁM ẢNH TIỀM KÍCH",
    motif: "rift",
    bgIntro: "#080b12",
    bgCharge: "#18062a",
    bgDive: "#11041f",
    bgImpact: "#07020d",
    flashHit: "#faf5ff",
    flashMid: "#3b0764",
    primary: "#a855f7",
    glow: "#c084fc",
    accent: "#f5d0fe",
    spark: "#f43f5e",
    crimson: "#f43f5e",
    crimsonDark: "#9f1239",
    lineCharge: "#6b21a8",
    lineDive: "#fda4af",
    sil: "#9333ea",
    dark: "#2e1065",
    flashSprite: "#fdf4ff",
    stroke: "#0d0217",
    ring3: "#fda4af",
  }),
});

function resolveTheme(configOrId, fallback = ULT_PRESETS.rayquaza) {
  if (typeof configOrId === "string" && ULT_PRESETS[configOrId]) {
    return ULT_PRESETS[configOrId];
  }
  if (configOrId && typeof configOrId === "object") {
    const base = ULT_PRESETS[configOrId.id] || fallback || ULT_PRESETS.rayquaza;
    return { ...base, ...configOrId };
  }
  return fallback || ULT_PRESETS.rayquaza;
}

export function createUltCutscene({ width, height, target, onImpact, theme: initialTheme }) {
  let time = -1;
  let damage = 0;
  let hitFired = false;
  let theme = resolveTheme(initialTheme, ULT_PRESETS.rayquaza);
  let bossVisual = { sprite: null, color: "#94a3b8" };

  for (const preset of Object.values(ULT_PRESETS)) {
    if (preset.sprite) getSpriteEntry(preset.sprite);
    if (preset.spriteBack) getSpriteEntry(preset.spriteBack);
  }

  const helpers = createUltHelpers({ width, height, target });
  const classicHandler = createClassicUlt(helpers);
    const handlers = {
    classic: classicHandler,
    two_phase_tide: createKyogreUlt(helpers),
    shadow_force: createGiratinaUlt(helpers),
    dragon_ascent: createRayquazaUlt(helpers),
    precipice_blades: createGroudonUlt(helpers),
  };
  const getHandler = () => handlers[theme.mode] || classicHandler;

  window.addEventListener(
    "pointerdown",
    (e) => {
      if (time < 0 || e?.target?.tagName !== "CANVAS") return;
      if (time < (theme.skipAfter ?? 0.5)) return;
      const nextTime = getHandler().getSkipTarget(theme, visualTime(time, theme.hitTime));
      if (nextTime === null) return;
      time = nextTime > theme.hitTime ? nextTime + HIT_STOP : nextTime;
      ultSoundStart(theme, time);
    },
    { passive: true }
  );

  function setTheme(configOrId) {
    theme = resolveTheme(configOrId, theme);
    if (theme.sprite) getSpriteEntry(theme.sprite);
    if (theme.spriteBack) getSpriteEntry(theme.spriteBack);
  }

  function getActorMask() {
    if (time < 0) return { hideMain: false, hideBoss: false };
    return getHandler().getActorMask(theme, visualTime(time, theme.hitTime));
  }

  function start(override = null) {
    if (override && typeof override === "object") {
      if (override.theme || override.id || override.skillName || override.sprite) {
        setTheme(override.theme || override);
      }
      if (override.damage != null) damage = Math.max(0, Number(override.damage) || 0);
    }
    time = 0;
    hitFired = false;
    ultSoundStart(theme);
  }

  function cancel() {
    ultSoundStop();
    time = -1;
    hitFired = false;
    damage = 0;
  }

  function setDamage(val) {
    damage = Math.max(0, Number(val) || 0);
  }

  function update(dt, snap = null) {
    if (snap?.boss?.sprite) {
      bossVisual = {
        sprite: snap.boss.sprite,
        color: snap.boss.color || "#94a3b8",
      };
      getSpriteEntry(snap.boss.sprite);
    }
    if (time < 0) return;
    time += dt;
    ultSoundTick(theme, time);
    if (!hitFired && time >= theme.hitTime) {
      hitFired = true;
      if (typeof onImpact === "function") onImpact();
    }
    if (time >= theme.duration + HIT_STOP) {
      time = -1;
      hitFired = false;
    }
  }

  function render(ctx) {
    if (time < 0) return;
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    const shown = visualTime(time, theme.hitTime);
    getHandler().render(ctx, theme, { time: shown, damage, bossVisual });
    drawImpact(helpers, ctx, theme, time - theme.hitTime, bossVisual);
    helpers.drawSkipHint(ctx, theme, shown);
    ctx.restore();
  }

  return Object.freeze({
    start,
    cancel,
    setDamage,
    setTheme,
    isPlaying: () => time >= 0,
    getActorMask,
    update,
    render,
  });
}
