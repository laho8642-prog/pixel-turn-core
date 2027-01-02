// Âm thanh ult bám theo giờ cutscene: mở màn -> tụ lực -> khoảng lặng -> nổ -> bật lại.
const SILENCE = 0.3; // lặng trước khi nổ
const RELEASE = 0.14; // trùng lúc boss bật lại trong impact_core.js

// Mỗi hệ một chất âm: kiểu sóng, nốt đầu -> nốt cuối khi tụ lực, tần số tiếng gió/nước/đá
const VOICES = {
  rayquaza: { wave: "triangle", from: 220, to: 1100, air: 2600 },
  groudon: { wave: "sawtooth", from: 45, to: 190, air: 320 },
  kyogre: { wave: "sine", from: 110, to: 520, air: 900 },
  giratina: { wave: "square", from: 70, to: 300, air: 1500 },
};

let getContext = () => null;
export const bindUltSound = (fn) => { getContext = fn; };

let ac = null;
let out = null;
let noiseBuf = null;
let drone = [];
let last = 0;
const live = new Set();

function ready() {
  const next = getContext();
  if (!next) return false;
  if (next !== ac) {
    ac = next;
    out = ac.createDynamicsCompressor(); // chống rè khi nhiều lớp chồng nhau
    out.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
  }
  return true;
}

function play(src, nodes, peak, dur, attack, delay) {
  const t = ac.currentTime + delay;
  const gain = ac.createGain();
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(peak, t + attack);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  [src, ...nodes, gain, out].reduce((a, b) => (a.connect(b), b));
  const item = { src, gain };
  live.add(item);
  src.onended = () => { live.delete(item); gain.disconnect(); };
  src.start(t);
  src.stop(t + dur + 0.02);
  return item;
}

function tone(wave, from, to, dur, peak, { attack = 0.008, delay = 0 } = {}) {
  const o = ac.createOscillator();
  o.type = wave;
  o.frequency.setValueAtTime(from, ac.currentTime + delay);
  o.frequency.exponentialRampToValueAtTime(to, ac.currentTime + delay + dur);
  return play(o, [], peak, dur, attack, delay);
}

function noise(from, to, dur, peak, { attack = 0.005, delay = 0 } = {}) {
  const s = ac.createBufferSource();
  s.buffer = noiseBuf;
  s.loop = true;
  const f = ac.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.setValueAtTime(from, ac.currentTime + delay);
  f.frequency.exponentialRampToValueAtTime(to, ac.currentTime + delay + dur);
  return play(s, [f], peak, dur, attack, delay);
}

function cut(items) {
  for (const { src, gain } of items) {
    const t = ac.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setTargetAtTime(0.0001, t, 0.012);
    try { src.stop(t + 0.06); } catch { /* đã dừng */ }
  }
}

function startDrone(v, len) {
  if (len < 0.2) return;
  // Âm lượng và cao độ tăng dần tới sát lúc lặng
  drone = [
    tone(v.wave, v.from, v.to, len + 0.5, 0.06, { attack: len }),
    tone("sine", v.from * 1.5, v.to * 1.52, len + 0.5, 0.035, { attack: len }),
    noise(v.air * 0.3, v.air, len + 0.5, 0.05, { attack: len }),
  ];
}

function stopDrone() {
  if (drone.length) cut(drone);
  drone = [];
}

function boom(v) {
  tone("sine", 150, 36, 0.7, 0.5); // trầm: nghe rõ bằng tai nghe
  tone("triangle", 420, 80, 0.25, 0.25); // trung: loa điện thoại vẫn nghe được
  noise(6000, 180, 0.5, 0.4);
  noise(v.air * 2, v.air * 0.4, 0.9, 0.12, { delay: 0.08 });
}

function release(v) {
  tone("square", 220, 55, 0.14, 0.14);
  noise(2500, 300, 0.18, 0.18);
  for (let i = 0; i < 8; i += 1) tone("square", v.to + i * 60, v.to + i * 60, 0.035, 0.035, { delay: 0.05 + i * 0.05 });
}

export function ultSoundStop() {
  if (ac) cut(live);
  drone = [];
}

// Gọi khi bắt đầu (at = 0) hoặc khi người chơi tua
export function ultSoundStart(theme, at = 0) {
  ultSoundStop();
  last = at - 0.001;
  if (!ready()) return;
  const v = VOICES[theme.id] || VOICES.rayquaza;
  if (at === 0) noise(300, v.air * 2, 0.45, 0.16, { attack: 0.3 });
  startDrone(v, theme.hitTime - SILENCE - at);
}

// Gọi mỗi khung hình với giờ thật của cutscene
export function ultSoundTick(theme, now) {
  const prev = last;
  last = now;
  if (!ready()) return;
  const v = VOICES[theme.id] || VOICES.rayquaza;
  const hit = theme.hitTime;
  const crossed = (t) => prev < t && now >= t;

  // Tiếng lướt mỗi lần chuyển cảnh
  for (const t of Object.values(theme.phaseTimes || {})) {
    if (t < hit - SILENCE && crossed(t)) {
      noise(v.air * 2, v.air * 0.25, 0.3, 0.14, { attack: 0.08 });
      tone(v.wave, v.to * 0.8, v.from, 0.22, 0.07);
    }
  }
  if (crossed(hit - SILENCE)) stopDrone();
  if (crossed(hit)) { stopDrone(); boom(v); }
  if (crossed(hit + RELEASE)) release(v);
}
