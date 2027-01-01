export const ROSTER = Object.freeze([
  Object.freeze({
    rosterId: "rayquaza",
    name: "Rayquaza",
    element: "ember", // Giữ khóa "ember" để khớp logic điểm yếu/CSS hiện tại (hiển thị là "Long")
    mainTag: "Sát thương",
    color: "#22c55e",
    sprite: "./assets/rayquaza_front.webp",
    spriteBack: "./assets/rayquaza_back.webp",
    hp: 820,
    maxHp: 820,
    def: 60,
    startEnergy: 0,
    atk: 132,
    spd: 108,
    maxEnergy: 100,
    skills: Object.freeze({
      basic: "main_basic",
      skill: "main_skill",
      ult: "main_ult",
    }),
    supportId: "rayquaza",
    supportRoleTag: "PHÁ+CÔNG",
    supportSkillId: "sp_ray_strike",
  }),
  Object.freeze({
    rosterId: "groudon",
    name: "Groudon",
    element: "guard",
    mainTag: "Khiên công",
    color: "#ef4444",
    sprite: "./assets/groudon_front.webp",
    spriteBack: "./assets/groudon_back.webp",
    hp: 980,
    maxHp: 980,
    def: 82,
    startEnergy: 0,
    atk: 118,
    spd: 96,
    maxEnergy: 100,
    skills: Object.freeze({
      basic: "groudon_basic",
      skill: "groudon_skill",
      ult: "groudon_ult",
    }),
    supportId: "shield",
    supportRoleTag: "KHIÊN+CÔNG",
    supportSkillId: "sp_shield_buff",
  }),
  Object.freeze({
    rosterId: "kyogre",
    name: "Kyogre",
    element: "frost",
    mainTag: "Hồi tốc",
    color: "#38bdf8",
    sprite: "./assets/kyogre_front.webp",
    spriteBack: "./assets/kyogre_back.webp",
    hp: 860,
    maxHp: 860,
    def: 68,
    startEnergy: 0,
    atk: 114,
    spd: 114,
    maxEnergy: 100,
    skills: Object.freeze({
      basic: "kyogre_basic",
      skill: "kyogre_skill",
      ult: "kyogre_ult",
    }),
    supportId: "heal",
    supportRoleTag: "HỒI+TỐC",
    supportSkillId: "sp_heal_haste",
  }),
  Object.freeze({
    rosterId: "giratina",
    name: "Giratina",
    element: "spark",
    mainTag: "Đánh mù",
    color: "#a855f7",
    sprite: "./assets/giratina_front.webp",
    spriteBack: "./assets/giratina_back.webp",
    hp: 900,
    maxHp: 900,
    def: 74,
    startEnergy: 0,
    atk: 120,
    spd: 106,
    maxEnergy: 100,
    skills: Object.freeze({
      basic: "giratina_basic",
      skill: "giratina_skill",
      ult: "giratina_ult",
    }),
    supportId: "blind",
    supportRoleTag: "ĐÁNH+MÙ",
    supportSkillId: "sp_spark_blind",
  }),
]);

const ROSTER_BY_ID = new Map(ROSTER.map((u) => [u.rosterId, u]));
const BASE_SUPPORT_ORDER = Object.freeze(["groudon", "kyogre", "giratina"]);

function toMainDef(entry) {
  return Object.freeze({
    id: "main", // Giữ id "main" để khớp hàng lượt, float-pop và các listener hiện tại
    rosterId: entry.rosterId,
    name: entry.name,
    element: entry.element,
    color: entry.color,
    sprite: entry.sprite,
    spriteBack: entry.spriteBack,
    hp: entry.hp,
    maxHp: entry.maxHp,
    def: entry.def,
    startEnergy: entry.startEnergy,
    atk: entry.atk,
    spd: entry.spd,
    maxEnergy: entry.maxEnergy,
    skills: entry.skills,
  });
}

function toSupportDef(entry) {
  return Object.freeze({
    id: entry.supportId,
    rosterId: entry.rosterId,
    name: entry.name,
    roleTag: entry.supportRoleTag,
    element: entry.element,
    color: entry.color,
    sprite: entry.sprite,
    spriteBack: entry.spriteBack,
    skillId: entry.supportSkillId,
    chargeMult: 1,
    maxCharge: 100,
    startCharge: 0,
  });
}

export function buildLineup(mainRosterId = "rayquaza") {
  const mainEntry = ROSTER_BY_ID.get(mainRosterId) || ROSTER[0];
  const supportDefs = BASE_SUPPORT_ORDER.map((rid) =>
    toSupportDef(rid === mainEntry.rosterId ? ROSTER_BY_ID.get("rayquaza") : ROSTER_BY_ID.get(rid))
  );
  return Object.freeze({
    mainDef: toMainDef(mainEntry),
    supportDefs: Object.freeze(supportDefs),
  });
}

const DEFAULT_LINEUP = buildLineup("rayquaza");
export const MAIN_UNIT = DEFAULT_LINEUP.mainDef;
export const SUPPORT_UNITS = DEFAULT_LINEUP.supportDefs;

export const BOSS_UNIT = Object.freeze({
  id: "boss",
  name: "Aggron",
  element: "steel",
  color: "#94a3b8",
  sprite: "./assets/aggron_front.webp",
  spriteBack: "./assets/aggron_back.webp",
  weaknesses: Object.freeze(["ember", "guard", "spark"]),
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
  sprite: "./assets/deoxys_front.webp",
  spriteBack: "./assets/deoxys_back.webp",
  weaknesses: Object.freeze(["ember", "frost", "spark"]),
  hp: 2250,
  maxHp: 2250,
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
    tagline: "Chậm · Giáp dày · Yếu Long/Địa/Ảnh",
    unlockAfter: null,
    boss: BOSS_UNIT,
  }),
  Object.freeze({
    id: "boss_2",
    label: "MÀN 2",
    tagline: "Nhanh · Giáp mỏng · Yếu Long/Thủy/Ảnh",
    unlockAfter: "boss_1", // Chặng 6C: thắng Màn 1 để mở khóa
    boss: BOSS_2_UNIT,
  }),
]);
