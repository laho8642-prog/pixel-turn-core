// Lưu thành tích và cài đặt. Đổi cấu trúc thì tăng VERSION và cập nhật migrateSave / normalizeSave.
const KEY = "ptc_save";
const VERSION = 1;

const blank = () => ({
  save_version: VERSION,
  wins: 0,
  losses: 0,
  bestTurns: 0,
  sound: true,
});

function toNonNegInt(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

function normalizeSave(data) {
  const base = blank();
  if (!data || typeof data !== "object") return base;
  return {
    save_version: VERSION,
    wins: toNonNegInt(data.wins, base.wins),
    losses: toNonNegInt(data.losses, base.losses),
    bestTurns: toNonNegInt(data.bestTurns, base.bestTurns),
    sound: typeof data.sound === "boolean" ? data.sound : base.sound,
  };
}

function migrateSave(data) {
  if (!data || typeof data !== "object") return blank();
  const version = Number(data.save_version);
  if (!Number.isFinite(version) || version < 1 || version > VERSION) {
    return blank();
  }
  if (version === VERSION) {
    return normalizeSave(data);
  }
  // Khi tăng VERSION (ví dụ thêm tiến độ mở khóa màn), thêm logic chuyển đổi từng bậc tại đây:
  // if (version === 1) { ... }
  return normalizeSave(data);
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

export function bindRecords(bus, events, save, pushLog) {
  if (!bus || typeof bus.on !== "function" || !save || typeof pushLog !== "function") {
    return;
  }
  const validEvents = new Set(Object.values(events || {}));
  const line = () => {
    const wins = toNonNegInt(save.wins);
    const losses = toNonNegInt(save.losses);
    const best = toNonNegInt(save.bestTurns);
    return `Thành tích: thắng ${wins}, thua ${losses}, nhanh nhất ${best || "-"} lượt.`;
  };

  if (events?.BATTLE_RESET && validEvents.has(events.BATTLE_RESET)) {
    bus.on(events.BATTLE_RESET, () => pushLog(line()));
  }

  if (events?.BATTLE_END && validEvents.has(events.BATTLE_END)) {
    bus.on(events.BATTLE_END, ({ outcome, turns } = {}) => {
      if (outcome === "win") {
        save.wins = toNonNegInt(save.wins) + 1;
        if (Number.isFinite(turns) && turns > 0) {
          const curBest = toNonNegInt(save.bestTurns);
          const cleanTurns = Math.floor(turns);
          save.bestTurns = curBest ? Math.min(curBest, cleanTurns) : cleanTurns;
        }
      } else if (outcome === "lose") {
        save.losses = toNonNegInt(save.losses) + 1;
      } else {
        return;
      }
      writeSave(save);
      pushLog(line());
    });
  }

  pushLog(line());
}
