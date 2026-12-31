export const MAIN_UNIT = Object.freeze({
  id: "main",
  name: "Chiến Binh Hỏa",
  element: "ember",
  color: "#f97316",
  hp: 820,
  atk: 128,
  spd: 108,
  maxEnergy: 100,
  skills: Object.freeze({
    basic: "main_basic",
    skill: "main_skill",
    ult: "main_ult",
  }),
});

export const SUPPORT_UNITS = Object.freeze([
  Object.freeze({
    id: "shield",
    name: "Khiên Trận",
    element: "guard",
    color: "#38bdf8",
    skillId: "sp_shield_buff",
    chargeGain: 34,
  }),
  Object.freeze({
    id: "heal",
    name: "Lưu Quang",
    element: "frost",
    color: "#34d399",
    skillId: "sp_heal_haste",
    chargeGain: 34,
  }),
  Object.freeze({
    id: "blind",
    name: "Lôi Mù",
    element: "spark",
    color: "#a78bfa",
    skillId: "sp_spark_blind",
    chargeGain: 34,
  }),
]);

export const BOSS_UNIT = Object.freeze({
  id: "boss",
  name: "Hộ Pháp Thiết",
  element: "steel",
  color: "#94a3b8",
  weaknesses: Object.freeze(["ember", "spark"]),
  hp: 2650,
  atk: 112,
  spd: 96,
  maxToughness: 120,
  breakMult: 1.5,
  recoverToughness: 60,
  pattern: Object.freeze(["boss_strike", "boss_charge", "boss_slam"]),
});
