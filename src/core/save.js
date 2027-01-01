// Lưu thành tích và cài đặt. Đổi cấu trúc thì tăng VERSION và cập nhật migrateSave / normalizeSave.
const KEY = "ptc_save";
const VERSION = 3;

export const DEFAULT_STAGE_ID = "boss_1";
export const DEFAULT_MAIN_ID = "rayquaza";
const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function toNonNegInt(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

function safeId(value, fallback) {
  if (typeof value !== "string") return fallback;
  const clean = value.trim();
  if (!clean || FORBIDDEN_KEYS.has(clean)) return fallback;
  return clean;
}

function normalizeStageRecord(rec) {
  if (!rec || typeof rec !== "object") {
    return { wins: 0, losses: 0, bestTurns: 0 };
  }
  return {
    wins: toNonNegInt(rec.wins, 0),
    losses: toNonNegInt(rec.losses, 0),
    bestTurns: toNonNegInt(rec.bestTurns, 0),
  };
}

function normalizeStages(rawStages) {
  const out = {};
  if (!rawStages || typeof rawStages !== "object" || Array.isArray(rawStages)) {
    return out;
  }
  for (const [id, rec] of Object.entries(rawStages)) {
    if (!id || typeof id !== "string" || FORBIDDEN_KEYS.has(id)) continue;
    out[id] = normalizeStageRecord(rec);
  }
  return out;
}

const blank = () => ({
  save_version: VERSION,
  wins: 0,
  losses: 0,
  bestTurns: 0,
  sound: true,
  selectedStage: DEFAULT_STAGE_ID,
  selectedMain: DEFAULT_MAIN_ID,
  stages: {
    [DEFAULT_STAGE_ID]: { wins: 0, losses: 0, bestTurns: 0 },
  },
});

function normalizeSave(data) {
  const base = blank();
  if (!data || typeof data !== "object") return base;
  const stages = normalizeStages(data.stages);
  if (!Object.prototype.hasOwnProperty.call(stages, DEFAULT_STAGE_ID)) {
    stages[DEFAULT_STAGE_ID] = { wins: 0, losses: 0, bestTurns: 0 };
  }
  return {
    save_version: VERSION,
    wins: toNonNegInt(data.wins, base.wins),
    losses: toNonNegInt(data.losses, base.losses),
    bestTurns: toNonNegInt(data.bestTurns, base.bestTurns),
    sound: typeof data.sound === "boolean" ? data.sound : base.sound,
    selectedStage: safeId(data.selectedStage, DEFAULT_STAGE_ID),
    selectedMain: safeId(data.selectedMain, DEFAULT_MAIN_ID),
    stages,
  };
}

function migrateSave(data) {
  if (!data || typeof data !== "object") return blank();
  const version = Number(data.save_version);
  if (!Number.isFinite(version) || version < 1 || version > VERSION) {
    return blank();
  }
  if (version === 1) {
    const wins = toNonNegInt(data.wins, 0);
    const losses = toNonNegInt(data.losses, 0);
    const bestTurns = toNonNegInt(data.bestTurns, 0);
    const sound = typeof data.sound === "boolean" ? data.sound : true;
    return normalizeSave({
      save_version: VERSION,
      wins,
      losses,
      bestTurns,
      sound,
      selectedStage: DEFAULT_STAGE_ID,
      selectedMain: DEFAULT_MAIN_ID,
      stages: {
        [DEFAULT_STAGE_ID]: { wins, losses, bestTurns },
      },
    });
  }
  if (version === 2) {
    return normalizeSave({
      ...data,
      save_version: VERSION,
      selectedMain: DEFAULT_MAIN_ID,
    });
  }
  return normalizeSave(data);
}

export function getStageRecord(save, stageId = DEFAULT_STAGE_ID) {
  const id = safeId(stageId, DEFAULT_STAGE_ID);
  return normalizeStageRecord(save?.stages?.[id]);
}

export function isStageUnlocked(save, stage) {
  const req = stage?.unlockAfter;
  if (!req) return true;
  return getStageRecord(save, req).wins > 0;
}

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return blank();
    const data = JSON.parse(raw);
    return migrateSave(data);
  } catch {
    // Dữ liệu hỏng hoặc trình duyệt chặn lưu: dùng mặc định.
    return blank();
  }
}

export function writeSave(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(normalizeSave(data)));
  } catch {
    // Không lưu được thì game vẫn chạy.
  }
}

export function resetSave() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Bỏ qua nếu trình duyệt chặn storage.
  }
  return blank();
}

export function bindRecords(bus, events, save, pushLog, getStageId = null) {
  if (!bus || typeof bus.on !== "function" || !save || typeof pushLog !== "function") {
    return;
  }
  const validEvents = new Set(Object.values(events || {}));
  const resolveStageId = () => {
    const raw =
      typeof getStageId === "function" ? getStageId() : getStageId ?? save.selectedStage;
    return safeId(raw, DEFAULT_STAGE_ID);
  };

  const line = () => {
    const stageId = resolveStageId();
    const rec = getStageRecord(save, stageId);
    const totalWins = toNonNegInt(save.wins);
    const totalLosses = toNonNegInt(save.losses);
    const best = rec.bestTurns || "-";
    return `Thành tích màn này: thắng ${rec.wins}, thua ${rec.losses}, nhanh nhất ${best} lượt (tổng: ${totalWins} thắng, ${totalLosses} thua).`;
  };

  if (events?.BATTLE_RESET && validEvents.has(events.BATTLE_RESET)) {
    bus.on(events.BATTLE_RESET, () => pushLog(line()));
  }

  if (events?.BATTLE_END && validEvents.has(events.BATTLE_END)) {
    bus.on(events.BATTLE_END, ({ outcome, turns } = {}) => {
      const stageId = resolveStageId();
      save.stages = normalizeStages(save.stages);
      const rec = normalizeStageRecord(save.stages[stageId]);

      if (outcome === "win") {
        rec.wins += 1;
        save.wins = toNonNegInt(save.wins) + 1;
        if (Number.isFinite(turns) && turns > 0) {
          const cleanTurns = Math.floor(turns);
          rec.bestTurns = rec.bestTurns ? Math.min(rec.bestTurns, cleanTurns) : cleanTurns;
          const curBest = toNonNegInt(save.bestTurns);
          save.bestTurns = curBest ? Math.min(curBest, cleanTurns) : cleanTurns;
        }
      } else if (outcome === "lose") {
        rec.losses += 1;
        save.losses = toNonNegInt(save.losses) + 1;
      } else {
        return;
      }

      save.stages[stageId] = rec;
      writeSave(save);
      pushLog(line());
    });
  }

  pushLog(line());
}
