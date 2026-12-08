// Tiny synthesized SFX via WebAudio — no external assets.
let ctx: AudioContext | null = null;
let muted = false;

function ac(): AudioContext | null {
  if (muted) return null;
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    if (ctx.state === "suspended") void ctx.resume();
    return ctx;
  } catch {
    return null;
  }
}

export function setMuted(m: boolean) {
  muted = m;
}
export function isMuted() {
  return muted;
}

function tone(freq: number, dur: number, type: OscillatorType = "square", vol = 0.08, slide = 0, delay = 0) {
  const a = ac();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = type;
  const t0 = a.currentTime + delay;
  o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
  g.gain.setValueAtTime(vol, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g).connect(a.destination);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
}

function noise(dur: number, vol = 0.06, delay = 0) {
  const a = ac();
  if (!a) return;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = a.createBufferSource();
  s.buffer = buf;
  const g = a.createGain();
  g.gain.value = vol;
  const f = a.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = 1800;
  s.connect(f).connect(g).connect(a.destination);
  s.start(a.currentTime + delay);
}

export const sfx = {
  click: () => tone(520, 0.06, "square", 0.05),
  spin: () => {
    tone(180, 0.25, "sawtooth", 0.05, 120);
    noise(0.2, 0.03);
  },
  tick: () => tone(900, 0.03, "square", 0.025),
  stop: () => {
    tone(140, 0.09, "square", 0.08, -40);
    noise(0.06, 0.05);
  },
  line: () => {
    tone(660, 0.1, "square", 0.07);
    tone(880, 0.12, "square", 0.07, 0, 0.1);
    tone(1320, 0.18, "square", 0.07, 0, 0.2);
  },
  jackpot: () => {
    [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.25, "square", 0.08, 0, i * 0.09));
    noise(0.5, 0.04, 0.3);
  },
  coin: () => {
    tone(1200, 0.06, "square", 0.04);
    tone(1800, 0.1, "square", 0.04, 0, 0.05);
  },
  hit: () => {
    noise(0.07, 0.05);
    tone(200, 0.06, "square", 0.04, -80);
  },
  summon: () => {
    tone(440, 0.12, "triangle", 0.08, 220);
    tone(880, 0.2, "triangle", 0.06, 0, 0.1);
  },
  absorb: () => {
    tone(300, 0.2, "sawtooth", 0.06, 500);
    tone(900, 0.15, "triangle", 0.06, 0, 0.18);
  },
  promote: () => {
    [392, 494, 587, 784].forEach((f, i) => tone(f, 0.2, "triangle", 0.08, 0, i * 0.1));
  },
  win: () => {
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, "square", 0.07, 0, i * 0.12));
  },
  lose: () => {
    [392, 349, 311, 262].forEach((f, i) => tone(f, 0.35, "sawtooth", 0.06, 0, i * 0.18));
  },
  battle: () => {
    tone(110, 0.4, "sawtooth", 0.08, 60);
    noise(0.3, 0.05);
  },
  error: () => tone(160, 0.15, "square", 0.06, -40),
  nudge: () => {
    tone(300, 0.08, "square", 0.06, -60);
    noise(0.05, 0.04);
  },
};
