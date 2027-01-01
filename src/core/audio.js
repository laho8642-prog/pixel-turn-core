// Âm thanh tổng hợp bằng WebAudio, không cần file âm thanh ngoài.
const UNLOCK_EVENTS = ["pointerdown", "pointerup", "keydown"];

export function createAudio(bus, events, isEnabled) {
  let ac = null;
  let unlocked = false;
  const lastCueAt = new Map();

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

  function tone(from, to, dur, type, { gainPeak = 0.07, cue = "", minGapMs = 60, delay = 0 } = {}) {
    if (!ac || ac.state !== "running" || !isSoundOn()) return;
    if (cue) {
      const now = performance.now();
      const prev = lastCueAt.get(cue) ?? 0;
      if (now - prev < minGapMs) return;
      lastCueAt.set(cue, now);
    }
    try {
      const t = ac.currentTime + delay;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(1, from), t);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, to), t + dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(gainPeak, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain).connect(ac.destination);
      osc.onended = () => {
        osc.disconnect();
        gain.disconnect();
      };
      osc.start(t);
      osc.stop(t + dur + 0.01);
    } catch {
      // Bỏ qua nếu WebAudio tạm bị gián đoạn.
    }
  }

  function playTap(kind = "ui") {
    unlock();
    if (kind === "skill") {
      tone(360, 520, 0.06, "triangle", { gainPeak: 0.045, cue: "tap", minGapMs: 55 });
    } else if (kind === "ult") {
      tone(440, 740, 0.09, "triangle", { gainPeak: 0.055, cue: "tap", minGapMs: 55 });
    } else {
      tone(480, 390, 0.045, "sine", { gainPeak: 0.04, cue: "tap", minGapMs: 55 });
    }
  }

  const validEvents = new Set(Object.values(events || {}));
  const on = (eventName, handler) => {
    if (bus && typeof bus.on === "function" && eventName && validEvents.has(eventName)) {
      bus.on(eventName, handler);
    }
  };

  on(events?.ACTION_HIT, (p = {}) => {
    if (p.absorbed > 0 && p.hpDamage === 0) {
      tone(320, 210, 0.09, "triangle", { gainPeak: 0.06, cue: "block", minGapMs: 70 });
    } else {
      tone(190, 62, 0.1, "square", { gainPeak: 0.065, cue: "hit", minGapMs: 75 });
    }
  });
  on(events?.ACTION_MISS, () => tone(290, 140, 0.14, "sine", { gainPeak: 0.06, cue: "miss", minGapMs: 80 }));
  on(events?.SHIELD_APPLIED, () => {
    tone(420, 620, 0.14, "triangle", { gainPeak: 0.055, cue: "shield", minGapMs: 80 });
    tone(620, 840, 0.12, "sine", { gainPeak: 0.04, delay: 0.05 });
  });
  on(events?.SP_QUEUED, () => tone(620, 760, 0.07, "sine", { gainPeak: 0.045, cue: "queue", minGapMs: 60 }));
  on(events?.SP_CAST, () => tone(520, 1040, 0.2, "triangle", { gainPeak: 0.065, cue: "sp", minGapMs: 80 }));
  on(events?.HEAL, () => {
    tone(587, 784, 0.16, "sine", { gainPeak: 0.06, cue: "heal", minGapMs: 80 });
    tone(784, 988, 0.18, "sine", { gainPeak: 0.045, delay: 0.06 });
  });
  on(events?.ULT_START, () => {
    tone(140, 720, 0.52, "sawtooth", { gainPeak: 0.065, cue: "ult", minGapMs: 120 });
    tone(280, 980, 0.44, "triangle", { gainPeak: 0.04, delay: 0.08 });
  });
  on(events?.ARMOR_BREAK, () => {
    tone(920, 90, 0.3, "sawtooth", { gainPeak: 0.075, cue: "break", minGapMs: 100 });
    tone(220, 75, 0.26, "square", { gainPeak: 0.05, delay: 0.04 });
  });
  on(events?.BATTLE_END, ({ outcome } = {}) => {
    if (outcome === "win") {
      tone(523, 659, 0.18, "triangle", { gainPeak: 0.07, cue: "end", minGapMs: 200 });
      tone(659, 784, 0.2, "triangle", { gainPeak: 0.07, delay: 0.14 });
      tone(784, 1046, 0.42, "triangle", { gainPeak: 0.075, delay: 0.28 });
    } else if (outcome === "lose") {
      tone(294, 220, 0.24, "triangle", { gainPeak: 0.07, cue: "end", minGapMs: 200 });
      tone(220, 110, 0.45, "triangle", { gainPeak: 0.07, delay: 0.2 });
    }
  });

  return Object.freeze({
    unlock,
    playTap,
    dispose: () => {
      detachUnlock();
      lastCueAt.clear();
      if (ac && typeof ac.close === "function" && ac.state !== "closed") {
        ac.close().catch(() => {});
      }
      ac = null;
    },
  });
}
