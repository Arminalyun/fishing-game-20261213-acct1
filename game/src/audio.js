// DEEP CURRENT — synthesized WebAudio: gentle night waves, sonar pings,
// reel clicks, splashes and catch chimes. No audio files, everything is
// generated so the game plays offline from its own folder.

let ctx = null;
let master = null;
let ambientStarted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  startAmbientWaves();
  return ctx;
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function noiseBurst(dur, vol, filterFreq, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = filterFreq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(gain).connect(master);
  src.start(t0);
}

// Looping filtered noise whose gain swells and fades like slow night surf.
function startAmbientWaves() {
  if (!ctx || ambientStarted) return;
  ambientStarted = true;
  const len = ctx.sampleRate * 4;
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.97 + white * 0.03; // brown-ish, soft
    data[i] = last * 3.2;
  }
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = ctx.createGain();
  gain.gain.value = 0.05;
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 0.09;
  const lfoGain = ctx.createGain();
  lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}

export const sfx = {
  cast() { noiseBurst(0.35, 0.12, 1800); tone(700, 0.3, 'sine', 0.05, 240); },
  plip() { tone(520, 0.14, 'sine', 0.16, 180); noiseBurst(0.1, 0.08, 1200); },
  sonar() { tone(1240, 0.5, 'sine', 0.07, 1180); tone(2480, 0.3, 'sine', 0.025, 2360, 0.02); },
  nibble() { tone(880, 0.08, 'triangle', 0.12); tone(880, 0.08, 'triangle', 0.12, null, 0.13); },
  bite() { tone(1180, 0.16, 'square', 0.1, 1560); noiseBurst(0.22, 0.16, 900); },
  hook() { tone(392, 0.12, 'triangle', 0.2); tone(587, 0.18, 'triangle', 0.2, null, 0.09); },
  reelClick() { noiseBurst(0.03, 0.05, 3200); },
  surge() { tone(196, 0.4, 'sawtooth', 0.07, 147); },
  splash(big = false) { noiseBurst(big ? 0.7 : 0.4, big ? 0.3 : 0.18, 750); },
  snap() { tone(1400, 0.12, 'square', 0.14, 300); noiseBurst(0.18, 0.14, 2400); },
  coin() { tone(1318, 0.1, 'triangle', 0.16); tone(1760, 0.22, 'triangle', 0.16, null, 0.08); },
  buy() { tone(784, 0.1, 'triangle', 0.16); tone(1046, 0.14, 'triangle', 0.16, null, 0.08); tone(1568, 0.24, 'triangle', 0.14, null, 0.16); },
  denied() { tone(220, 0.2, 'square', 0.08, 185); },
  quest() { [659, 880, 1108, 1318].forEach((f, i) => tone(f, 0.22, 'triangle', 0.15, null, i * 0.1)); },
  legendary() { [523, 659, 784, 1046, 1318, 1568].forEach((f, i) => tone(f, 0.5, 'sine', 0.16, null, i * 0.13)); },
};
