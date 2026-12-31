// Âm thanh tổng hợp bằng WebAudio, không cần file âm thanh.
export function createAudio(bus, events, isEnabled) {
  let ac = null;
  const unlock = () => {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac ||= new AC();
    if (ac.state === "suspended") ac.resume();
  };
  // Cảm ứng chỉ mở được âm thanh khi nhấc tay (pointerup).
  for (const type of ["pointerdown", "pointerup", "keydown"]) {
    window.addEventListener(type, unlock, true);
  }

  function tone(from, to, dur, type) {
    if (!ac || !isEnabled()) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, t);
    osc.frequency.exponentialRampToValueAtTime(to, t + dur);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur);
  }

  bus.on(events.ACTION_HIT, () => tone(180, 60, 0.1, "square"));
  bus.on(events.SP_CAST, () => tone(520, 1040, 0.2, "triangle"));
  bus.on(events.HEAL, () => tone(660, 880, 0.18, "sine"));
  bus.on(events.ULT_START, () => tone(120, 720, 0.6, "sawtooth"));
  bus.on(events.ARMOR_BREAK, () => tone(900, 90, 0.3, "sawtooth"));
  bus.on(events.BATTLE_END, ({ outcome }) =>
    outcome === "win" ? tone(523, 1046, 0.7, "triangle") : tone(220, 70, 0.7, "triangle"));
}
