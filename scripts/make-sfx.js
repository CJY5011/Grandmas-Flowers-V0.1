'use strict';

// Synthesizes the farm sound effects as 16-bit mono 44.1 kHz WAV files in
// assets/sound/. Every sound is built from seeded noise and sine partials, so
// rerunning this script always reproduces the same files.
//   node scripts/make-sfx.js

const fs = require('fs');
const path = require('path');

const SR = 44100;
const OUT_DIR = path.join(__dirname, '..', 'assets', 'sound');

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeBuf(seconds) {
  return new Float64Array(Math.ceil(seconds * SR));
}

// RBJ biquad coefficients (lowpass, highpass, bandpass), normalised by a0.
function biquad(kind, freq, q) {
  const w = (2 * Math.PI * freq) / SR;
  const cs = Math.cos(w);
  const al = Math.sin(w) / (2 * q);
  let b0;
  let b1;
  let b2;
  if (kind === 'lp') {
    b0 = (1 - cs) / 2; b1 = 1 - cs; b2 = (1 - cs) / 2;
  } else if (kind === 'hp') {
    b0 = (1 + cs) / 2; b1 = -(1 + cs); b2 = (1 + cs) / 2;
  } else {
    b0 = al; b1 = 0; b2 = -al;
  }
  const a0 = 1 + al;
  return {
    b0: b0 / a0, b1: b1 / a0, b2: b2 / a0,
    a1: (-2 * cs) / a0, a2: (1 - al) / a0,
  };
}

function filterInPlace(buf, c) {
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < buf.length; i++) {
    const x = buf[i];
    const y = c.b0 * x + c.b1 * x1 + c.b2 * x2 - c.a1 * y1 - c.a2 * y2;
    x2 = x1; x1 = x;
    y2 = y1; y1 = y;
    buf[i] = y;
  }
  return buf;
}

// Filtered noise burst with an attack and an exponential decay.
function addNoise(dst, start, o) {
  const n = Math.floor(o.dur * SR);
  const r = rng(o.seed);
  const src = new Float64Array(n);
  for (let i = 0; i < n; i++) src[i] = r() * 2 - 1;
  filterInPlace(src, biquad(o.type, o.f, o.q));
  const i0 = Math.floor(start * SR);
  const att = Math.max(1, o.attack * SR);
  for (let i = 0; i < n && i0 + i < dst.length; i++) {
    const t = i / SR;
    const env = Math.min(1, i / att) * Math.exp(-t / o.decay);
    dst[i0 + i] += src[i] * env * o.amp;
  }
}

// Sine tone whose pitch glides from f0 to f1 (exponential, time constant sweep).
function addTone(dst, start, o) {
  const n = Math.floor(o.dur * SR);
  const i0 = Math.floor(start * SR);
  const att = Math.max(1, (o.attack || 0.002) * SR);
  let phase = 0;
  for (let i = 0; i < n && i0 + i < dst.length; i++) {
    const t = i / SR;
    const f = o.f1 + (o.f0 - o.f1) * Math.exp(-t / o.sweep);
    phase += (2 * Math.PI * f) / SR;
    const env = Math.min(1, i / att) * Math.exp(-t / o.decay);
    dst[i0 + i] += Math.sin(phase) * env * o.amp;
  }
}

// Normalise to a target peak and apply tiny fades so nothing clicks.
function finish(buf, peak) {
  let max = 0;
  for (let i = 0; i < buf.length; i++) max = Math.max(max, Math.abs(buf[i]));
  const gain = peak / max;
  const fadeIn = Math.floor(0.001 * SR);
  const fadeOut = Math.floor(0.012 * SR);
  for (let i = 0; i < buf.length; i++) {
    let v = buf[i] * gain;
    if (i < fadeIn) v *= i / fadeIn;
    const fromEnd = buf.length - 1 - i;
    if (fromEnd < fadeOut) v *= fromEnd / fadeOut;
    buf[i] = v;
  }
  return buf;
}

function writeWav(file, buf) {
  const data = Buffer.alloc(buf.length * 2);
  for (let i = 0; i < buf.length; i++) {
    const v = Math.max(-1, Math.min(1, buf[i]));
    data.writeInt16LE(Math.round(v * 32767), i * 2);
  }
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + data.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(SR, 24);
  header.writeUInt32LE(SR * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(data.length, 40);
  fs.writeFileSync(file, Buffer.concat([header, data]));
}

// Spade stab into the soil with a short crunch.
function tillSoil() {
  const b = makeBuf(0.5);
  addTone(b, 0, { dur: 0.25, f0: 150, f1: 55, sweep: 0.05, amp: 0.9, decay: 0.06 });
  addNoise(b, 0.005, { dur: 0.3, amp: 0.7, decay: 0.09, attack: 0.002, type: 'lp', f: 1600, q: 0.7, seed: 1 });
  return finish(b, 0.8);
}

// A small scoop of earth: gritty dig, a low dirt thump, then the soil settling.
function plantSeed() {
  const b = makeBuf(0.4);
  addNoise(b, 0, { dur: 0.15, amp: 0.6, decay: 0.06, attack: 0.003, type: 'bp', f: 900, q: 1.0, seed: 4 });
  addTone(b, 0, { dur: 0.15, f0: 120, f1: 70, sweep: 0.04, amp: 0.5, decay: 0.05 });
  addNoise(b, 0.1, { dur: 0.2, amp: 0.35, decay: 0.07, attack: 0.005, type: 'lp', f: 1400, q: 0.7, seed: 5 });
  return finish(b, 0.7);
}

// A short pour of water over the bed.
function waterPlant() {
  const b = makeBuf(1.0);
  addNoise(b, 0, { dur: 0.9, amp: 0.35, decay: 0.35, attack: 0.08, type: 'bp', f: 2000, q: 0.9, seed: 6 });
  addNoise(b, 0, { dur: 0.9, amp: 0.15, decay: 0.3, attack: 0.1, type: 'hp', f: 4500, q: 0.7, seed: 7 });
  return finish(b, 0.7);
}

// Two bright bell notes (E6 then B6) with inharmonic partials and a little
// shimmer, like a coin dropping into a pouch.
function coinCollect() {
  const b = makeBuf(1.0);
  const partials = [[1, 1.0, 1.0], [2, 0.5, 0.5], [2.76, 0.25, 0.35], [5.4, 0.1, 0.2]];
  const bell = (start, f, amp, decay) => {
    for (const [ratio, a, dm] of partials) {
      addTone(b, start, { dur: decay * 6, f0: f * ratio, f1: f * ratio, sweep: 1, amp: amp * a, decay: decay * dm, attack: 0.001 });
    }
  };
  bell(0, 1318.5, 0.6, 0.12);
  bell(0.075, 1975.5, 0.6, 0.3);
  bell(0.075, 1981, 0.3, 0.3);
  addNoise(b, 0, { dur: 0.02, amp: 0.15, decay: 0.004, attack: 0.0002, type: 'hp', f: 7000, q: 0.7, seed: 9 });
  return finish(b, 0.75);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
const sounds = {
  'till-soil.wav': tillSoil(),
  'plant-seed.wav': plantSeed(),
  'water-plant.wav': waterPlant(),
  'coin-collect.wav': coinCollect(),
};
for (const [name, buf] of Object.entries(sounds)) {
  writeWav(path.join(OUT_DIR, name), buf);
  console.log(`${name}: ${(buf.length / SR).toFixed(2)}s`);
}
