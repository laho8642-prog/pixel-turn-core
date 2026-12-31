export const MAIN_UNIT = Object.freeze({
  id: "main",
  name: "Chiến Binh Hỏa",
  element: "fire",
  color: "#f97316",
  hp: 820,
  atk: 128,
  spd: 108,
  maxEnergy: 100,
  skills: Object.freeze({
    basic: "flame_slash",
    skill: "cinder_burst",
    ult: "solar_cataclysm",
  }),
});

export const SUPPORT_UNITS = Object.freeze([
  Object.freeze({
    id: "shield",
    name: "Khiên Ảnh",
    element: "ice",
    color: "#38bdf8",
    skillId: "aegis_ward",
    chargeGain: 34,
  }),
  Object.freeze({
    id: "heal",
    name: "Lưu Dược",
    element: "wind",
    color: "#34d399",
    skillId: "verdant_pulse",
    chargeGain: 34,
  }),
  Object.freeze({
    id: "blind",
    name: "Lôi Mù",
    element: "thunder",
    color: "#a78bfa",
    skillId: "static_veil",
    chargeGain: 34,
  }),
]);

export const BOSS_UNIT = Object.freeze({
  id: "boss",
  name: "Hộ Pháp Thiết",
  element: "steel",
  color: "#94a3b8",
  weaknesses: Object.freeze(["fire", "thunder"]),
  hp: 2650,
  atk: 112,
  spd: 96,
  maxToughness: 120,
  breakMult: 1.5,
  recoverToughness: 60,
  pattern: Object.freeze(["iron_cleave", "quake_slam", "siege_charge"]),
});
