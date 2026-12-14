// audio.js — every sound in Emberlight Cove is synthesised with
// WebAudio oscillators and filtered noise: no audio files, no network.
// Gentle water laps underneath; plinks, splashes and a little catch
// arpeggio mark the moments that matter. M toggles mute.

let ctx = null;
let master = null;
let muted = false;
let ambienceStarted = false;

function ensureContext() {
  if (ctx) return ctx;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.5;
  master.connect(ctx.destination);
  return ctx;
}

export function unlockAudio() {
  const c = ensureContext();
  if (c && c.state === 'suspended') c.resume();
  if (c && !ambienceStarted) {
    ambienceStarted = true;
    startAmbience(c);
  }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

export function isMuted() { return muted; }

function noiseBuffer(c, seconds) {
  const buffer = c.createBuffer(1, c.sampleRate * seconds, c.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

// Slow filtered-noise swells: water lapping against the dock posts.
function startAmbience(c) {
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, 4);
  src.loop = true;
  const filter = c.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  const gain = c.createGain();
  gain.gain.value = 0.035;
  const lfo = c.createOscillator();
  lfo.frequency.value = 0.11;
  const lfoGain = c.createGain();
  lfoGain.gain.value = 0.02;
  lfo.connect(lfoGain).connect(gain.gain);
  src.connect(filter).connect(gain).connect(master);
  src.start();
  lfo.start();
}

function tone(freq, dur, { type = 'sine', gain = 0.16, slideTo = null, delay = 0 } = {}) {
  const c = ensureContext();
  if (!c) return;
  const t0 = c.currentTime + delay;
  const osc = c.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

function splashNoise(dur, gain, cutoff) {
  const c = ensureContext();
  if (!c) return;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c, dur);
  const filter = c.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = cutoff;
  filter.Q.value = 0.7;
  const g = c.createGain();
  g.gain.setValueAtTime(gain, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + dur);
  src.connect(filter).connect(g).connect(master);
  src.start();
}

export const sfx = {
  cast() { tone(520, 0.28, { type: 'triangle', gain: 0.05, slideTo: 180 }); },
  plink() { tone(1180, 0.16, { gain: 0.1, slideTo: 760 }); splashNoise(0.14, 0.05, 2400); },
  nibble() { tone(880, 0.07, { gain: 0.05 }); },
  bite() { tone(1320, 0.12, { type: 'triangle', gain: 0.14 }); tone(1760, 0.16, { gain: 0.1, delay: 0.07 }); },
  hook() { splashNoise(0.3, 0.16, 1500); tone(300, 0.2, { type: 'triangle', gain: 0.1, slideTo: 520 }); },
  reelTick() { tone(2100, 0.03, { type: 'square', gain: 0.018 }); },
  strain() { tone(140, 0.18, { type: 'sawtooth', gain: 0.035, slideTo: 110 }); },
  snap() { splashNoise(0.1, 0.2, 3200); tone(900, 0.25, { gain: 0.08, slideTo: 240 }); },
  escape() { splashNoise(0.4, 0.12, 1100); tone(440, 0.35, { gain: 0.06, slideTo: 220 }); },
  land() {
    splashNoise(0.5, 0.2, 900);
    [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, { type: 'triangle', gain: 0.11, delay: i * 0.09 }));
  },
  coin() { tone(1568, 0.1, { gain: 0.09 }); tone(2093, 0.22, { gain: 0.09, delay: 0.07 }); },
  buy() { tone(784, 0.12, { type: 'triangle', gain: 0.1 }); tone(1175, 0.2, { type: 'triangle', gain: 0.1, delay: 0.08 }); },
  denied() { tone(196, 0.2, { type: 'triangle', gain: 0.09, slideTo: 147 }); },
  click() { tone(990, 0.05, { gain: 0.045 }); },
};
