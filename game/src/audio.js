// Synthesized Web Audio sounds: bell tolls, flare hiss, splashes, distant thunder.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted || !ensureCtx()) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(gain, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function noiseBurst(dur, gain, filterFreq) {
  if (muted || !ensureCtx()) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = filterFreq;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t);
}

export const sfx = {
  move: () => noiseBurst(0.12, 0.05, 900),
  hit: () => { tone(180, 0.16, 'square', 0.08, 70); noiseBurst(0.1, 0.06, 1600); },
  miss: () => tone(620, 0.18, 'sine', 0.05, 240),
  bell: () => { tone(523, 0.7, 'sine', 0.12); tone(784, 0.55, 'sine', 0.07); tone(1046, 0.4, 'sine', 0.04); },
  flare: () => { noiseBurst(0.3, 0.09, 3200); tone(880, 0.25, 'sawtooth', 0.03, 1400); },
  splash: () => noiseBurst(0.45, 0.12, 700),
  thunder: () => noiseBurst(0.9, 0.1, 220),
  select: () => tone(440, 0.07, 'triangle', 0.05),
  win: () => { tone(523, 0.3, 'triangle', 0.1); setTimeout(() => tone(659, 0.3, 'triangle', 0.1), 160); setTimeout(() => tone(784, 0.55, 'triangle', 0.12), 320); },
  lose: () => tone(220, 0.9, 'triangle', 0.1, 110),
};
