export const MAIN_UNIT = Object.freeze({
  id: "main",
  name: "Rayquaza",
  element: "ember", // Giữ khóa "ember" để khớp logic điểm yếu/CSS hiện tại (hiển thị là "Long")
  color: "#22c55e",
  sprite: null, // Hiện dùng ray_sheet.png cho cutscene; gắn ảnh tĩnh sau khi có file riêng
  spriteBack: null,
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
    name: "Groudon",
    roleTag: "KHIÊN+CÔNG",
    element: "guard",
    color: "#ef4444",
    sprite: "./assets/sprites/groudon_front.webp",
    spriteBack: "./assets/sprites/groudon_back.webp",
    skillId: "sp_shield_buff",
    chargeGain: 34,
    chargeMult: 1,
    maxCharge: 100,
    startCharge: 0,
  }),
  Object.freeze({
    id: "heal",
    name: "Kyogre",
    roleTag: "HỒI+TỐC",
    element: "frost",
    color: "#38bdf8",
    sprite: "./assets/sprites/kyogre_front.webp",
    spriteBack: "./assets/sprites/kyogre_back.webp",
    skillId: "sp_heal_haste",
    chargeGain: 34,
    chargeMult: 1,
    maxCharge: 100,
    startCharge: 0,
  }),
  Object.freeze({
    id: "blind",
    name: "Giratina",
    roleTag: "ĐÁNH+MÙ",
    element: "spark",
    color: "#a855f7",
    sprite: "./assets/sprites/giratina_front.webp",
    spriteBack: "./assets/sprites/giratina_back.webp",
    skillId: "sp_spark_blind",
    chargeGain: 34,
    chargeMult: 1,
    maxCharge: 100,
    startCharge: 0,
  }),
]);

export const BOSS_UNIT = Object.freeze({
  id: "boss",
  name: "Aggron",
  element: "steel",
  color: "#94a3b8",
  sprite: "./assets/sprites/aggron_front.webp",
  spriteBack: "./assets/sprites/aggron_back.webp",
  weaknesses: Object.freeze(["ember", "spark"]),
  hp: 2550,
  maxHp: 2550,
  def: 85,
  atk: 118,
  spd: 94,
  maxToughness: 120,
  breakMult: 1.5,
  recoverToughness: 120,
  pattern: Object.freeze(["boss_strike", "boss_charge", "boss_slam"]),
});

export const BOSS_2_UNIT = Object.freeze({
  id: "boss", // Giữ id "boss" để khớp hàng lượt, float-pop và lớp vẽ hiện tại
  name: "Deoxys",
  element: "spark",
  color: "#f97316",
  sprite: "./assets/sprites/deoxys_front.webp",
  spriteBack: "./assets/sprites/deoxys_back.webp",
  weaknesses: Object.freeze(["ember"]),
  hp: 2050,
  maxHp: 2050,
  def: 60,
  atk: 124,
  spd: 118,
  maxToughness: 90,
  breakMult: 1.65,
  recoverToughness: 90,
  pattern: Object.freeze(["boss2_slash", "boss2_charge", "boss2_blitz"]),
});

export const STAGES = Object.freeze([
  Object.freeze({
    id: "boss_1",
    label: "MÀN 1",
    tagline: "Chậm · Giáp dày · Yếu Long/Ảnh",
    unlockAfter: null,
    boss: BOSS_UNIT,
  }),
  Object.freeze({
    id: "boss_2",
    label: "MÀN 2",
    tagline: "Nhanh · Mỏng · Nạp đòn rát",
    unlockAfter: null, // Chặng 6C sẽ đổi thành "boss_1"
    boss: BOSS_2_UNIT,
  }),
]);
