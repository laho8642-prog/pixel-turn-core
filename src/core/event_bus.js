export const BATTLE_EVENTS = Object.freeze({
  ACTION_START: "action_start",
  ACTION_HIT: "action_hit",
  ACTION_MISS: "action_miss",
  ARMOR_BREAK: "armor_break",
  BREAK_RECOVER: "break_recover",
  SP_CHARGED: "sp_charged",
  SP_QUEUED: "sp_queued",
  SP_CAST: "sp_cast",
  SP_PRESERVED: "sp_preserved",
  ULT_START: "ult_start",
  HEAL: "heal",
  SHIELD_APPLIED: "shield_applied",
  STATUS_APPLIED: "status_applied",
  STATUS_EXPIRED: "status_expired",
  TURN_CHANGED: "turn_changed",
  DEATH: "death",
  BATTLE_RESET: "battle_reset",
  BATTLE_END: "battle_end",
});

export function createEventBus() {
  const channels = new Map();

  function on(eventName, listener) {
    if (typeof eventName !== "string" || !eventName || typeof listener !== "function") {
      throw new Error("EventBus.on cần tên sự kiện hợp lệ và hàm listener.");
    }
    let set = channels.get(eventName);
    if (!set) {
      set = new Set();
      channels.set(eventName, set);
    }
    set.add(listener);
    return () => off(eventName, listener);
  }

  function off(eventName, listener) {
    const set = channels.get(eventName);
    if (!set) return;
    set.delete(listener);
    if (set.size === 0) channels.delete(eventName);
  }

  function emit(eventName, payload = null) {
    const set = channels.get(eventName);
    if (!set || set.size === 0) return;
    const snapshot = Array.from(set);
    for (const listener of snapshot) {
      listener(payload);
    }
  }

  function clear() {
    channels.clear();
  }

  return Object.freeze({ on, off, emit, clear });
}
