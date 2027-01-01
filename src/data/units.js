export const MAIN_UNIT = Object.freeze({
  id: "main",
  name: "Rayquaza",
  element: "ember", // Giữ khóa "ember" để khớp logic điểm yếu/CSS hiện tại (hiển thị là "Long")
  color: "#22c55e",
  hp: 820,
  maxHp: 820,
  def: 60,
  startEnergy: 0,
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
    roleTag: "KHIÊN+CÔNG",
    element: "guard",
    color: "#38bdf8",
    skillId: "sp_shield_buff",
    chargeGain: 34,
    chargeMult: 1,
    maxCharge: 100,
    startCharge: 0,
  }),
  Object.freeze({
    id: "heal",
    name: "Lưu Quang",
    roleTag: "HỒI+TỐC",
    element: "frost",
    color: "#34d399",
    skillId: "sp_heal_haste",
    chargeGain: 34,
    chargeMult: 1,
    maxCharge: 100,
    startCharge: 0,
  }),
  Object.freeze({
    id: "blind",
    name: "Lôi Mù",
    roleTag: "ĐÁNH+MÙ",
    element: "spark",
    color: "#a78bfa",
    skillId: "sp_spark_blind",
    chargeGain: 34,
    chargeMult: 1,
    maxCharge: 100,
    startCharge: 0,
  }),
]);

export const BOSS_UNIT = Object.freeze({
  id: "boss",
  name: "Hộ Pháp Thiết",
  element: "steel",
  color: "#94a3b8",
  weaknesses: Object.freeze(["ember", "spark"]),
  hp: 2650,
  maxHp: 2650,
  def: 80,
  atk: 112,
  spd: 96,
  maxToughness: 120,
  breakMult: 1.5,
  recoverToughness: 120,
  pattern: Object.freeze(["boss_strike", "boss_charge", "boss_slam"]),
});

export const BOSS_2_UNIT = Object.freeze({
  id: "boss", // Giữ id "boss" để khớp hàng lượt, float-pop và lớp vẽ hiện tại
  name: "Ảnh Lôi Sát",
  element: "spark",
  color: "#a78bfa",
  weaknesses: Object.freeze(["ember"]),
  hp: 2100,
  maxHp: 2100,
  def: 65,
  atk: 116,
  spd: 116,
  maxToughness: 90,
  breakMult: 1.65,
  recoverToughness: 90,
  pattern: Object.freeze(["boss2_slash", "boss2_charge", "boss2_blitz"]),
});

export const STAGES = Object.freeze([
  Object.freeze({
    id: "boss_1",
    label: "MÀN 1",
    tagline: "Chậm · Giáp dày · Yếu Long/Lôi",
    unlockAfter: null,
    boss: BOSS_UNIT,
  }),
  Object.freeze({
    id: "boss_2",
    label: "MÀN 2",
    tagline: "Nhanh · Mỏng · Nạp đòn rát",
    unlockAfter: null, // Đổi thành "boss_1" khi muốn thắng Màn 1 mới mở
    boss: BOSS_2_UNIT,
  }),
]);
