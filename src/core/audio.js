// Âm thanh tổng hợp bằng WebAudio, không cần file âm thanh ngoài.
const UNLOCK_EVENTS = ["pointerdown", "pointerup", "keydown"];

export function createAudio(bus, events, isEnabled) {
  let ac = null;
  let unlocked = false;

  const isSoundOn = () =>
    typeof isEnabled === "function" ? Boolean(isEnabled()) : Boolean(isEnabled);

  const detachUnlock = () => {
    if (unlocked) return;
    unlocked = true;
    for (const type of UNLOCK_EVENTS) {
      window.removeEventListener(type, unlock, true);
    }
  };

  const unlock = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) {
      detachUnlock();
      return;
    }
    try {
      ac ||= new AC();
      if (ac.state === "running") {
        detachUnlock();
        return;
      }
      if (ac.state === "suspended") {
        ac.resume()
          .then(() => {
            if (ac && ac.state === "running") detachUnlock();
          })
          .catch(() => {});
      }
    } catch {
      detachUnlock();
    }
  };

  for (const type of UNLOCK_EVENTS) {
    window.addEventListener(type, unlock, true);
  }

  function tone(from, to, dur, type) {
    if (!ac || ac.state !== "running" || !isSoundOn()) return;
    try {
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(from, t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
      gain.gain.setValueAtTime(0.08, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(ac.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(t);
      osc.stop(t + dur);
    } catch {
      // Bỏ qua nếu WebAudio tạm bị gián đoạn.
    }
  }

  const validEvents = new Set(Object.values(events || {}));
  const on = (eventName, handler) => {
    if (bus && typeof bus.on === "function" && eventName && validEvents.has(eventName)) {
      bus.on(eventName, handler);
    }
  };

  on(events?.ACTION_HIT, () => tone(180, 60, 0.1, "square"));
  on(events?.ACTION_MISS, () => tone(260, 140, 0.12, "sine"));
  on(events?.SP_CAST, () => tone(520, 1040, 0.2, "triangle"));
  on(events?.HEAL, () => tone(660, 880, 0.18, "sine"));
  on(events?.ULT_START, () => tone(120, 720, 0.6, "sawtooth"));
  on(events?.ARMOR_BREAK, () => tone(900, 90, 0.3, "sawtooth"));
  on(events?.BATTLE_END, ({ outcome } = {}) => {
    if (outcome === "win") tone(523, 1046, 0.7, "triangle");
    else if (outcome === "lose") tone(220, 70, 0.7, "triangle");
  });

  return Object.freeze({
    unlock,
    dispose: () => {
      detachUnlock();
      if (ac && typeof ac.close === "function" && ac.state !== "closed") {
        ac.close().catch(() => {});
      }
      ac = null;
    },
  });
}
