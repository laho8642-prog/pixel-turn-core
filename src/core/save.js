// Lưu thành tích và cài đặt. Đổi cấu trúc thì tăng VERSION và thêm bước chuyển đổi.
const KEY = "ptc_save";
const VERSION = 1;
const blank = () => ({ save_version: VERSION, wins: 0, losses: 0, bestTurns: 0, sound: true });

export function loadSave() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (data?.save_version === VERSION) return { ...blank(), ...data };
  } catch {
    // Dữ liệu hỏng hoặc trình duyệt chặn lưu: dùng mặc định.
  }
  return blank();
}

export function writeSave(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Không lưu được thì game vẫn chạy.
  }
}

export function bindRecords(bus, events, save, pushLog) {
  const line = () =>
    `Thành tích: thắng ${save.wins}, thua ${save.losses}, nhanh nhất ${save.bestTurns || "-"} lượt.`;
  bus.on(events.BATTLE_RESET, () => pushLog(line()));
  bus.on(events.BATTLE_END, ({ outcome, turns }) => {
    if (outcome === "win") {
      save.wins += 1;
      save.bestTurns = save.bestTurns ? Math.min(save.bestTurns, turns) : turns;
    } else {
      save.losses += 1;
    }
    writeSave(save);
    pushLog(line());
  });
  pushLog(line());
}
