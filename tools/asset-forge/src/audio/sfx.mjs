// Procedural sound effects: 22.05 kHz mono 16-bit WAV, generated deterministically.
//
// The bat samples are the important set — master plan §35 wants contact quality to
// be audible, so middle / edge / mishit are three genuinely different timbres
// rather than one sample at three volumes.

import { createRandom } from '../lib/rng.mjs';

export const SAMPLE_RATE = 22050;

/** @param {Float32Array} samples */
export function encodeWav(samples, sampleRate = SAMPLE_RATE) {
  const bytes = samples.length * 2;
  const buffer = Buffer.alloc(44 + bytes);
  buffer.write('RIFF', 0, 'latin1');
  buffer.writeUInt32LE(36 + bytes, 4);
  buffer.write('WAVE', 8, 'latin1');
  buffer.write('fmt ', 12, 'latin1');
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20); // PCM
  buffer.writeUInt16LE(1, 22); // mono
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36, 'latin1');
  buffer.writeUInt32LE(bytes, 40);
  for (let i = 0; i < samples.length; i += 1) {
    const clamped = Math.max(-1, Math.min(1, samples[i]));
    buffer.writeInt16LE(Math.round(clamped * 32767), 44 + i * 2);
  }
  return buffer;
}

const seconds = (n) => Math.round(n * SAMPLE_RATE);

function normalise(samples, peak = 0.9) {
  let max = 0;
  for (const s of samples) max = Math.max(max, Math.abs(s));
  if (max === 0) return samples;
  const gain = peak / max;
  for (let i = 0; i < samples.length; i += 1) samples[i] *= gain;
  return samples;
}

function lowpass(samples, cutoffHz) {
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / SAMPLE_RATE;
  const alpha = dt / (rc + dt);
  let prev = 0;
  for (let i = 0; i < samples.length; i += 1) {
    prev += alpha * (samples[i] - prev);
    samples[i] = prev;
  }
  return samples;
}

function highpass(samples, cutoffHz) {
  const rc = 1 / (2 * Math.PI * cutoffHz);
  const dt = 1 / SAMPLE_RATE;
  const alpha = rc / (rc + dt);
  let prevIn = samples[0];
  let prevOut = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const input = samples[i];
    prevOut = alpha * (prevOut + input - prevIn);
    prevIn = input;
    samples[i] = prevOut;
  }
  return samples;
}

/**
 * @param {number} duration
 * @param {(t: number, i: number) => number} fn
 */
function render(duration, fn) {
  const out = new Float32Array(seconds(duration));
  for (let i = 0; i < out.length; i += 1) out[i] = fn(i / SAMPLE_RATE, i);
  return out;
}

const decay = (t, tau) => Math.exp(-t / tau);
const sine = (t, hz) => Math.sin(2 * Math.PI * hz * t);
const square = (t, hz) => (Math.sin(2 * Math.PI * hz * t) >= 0 ? 1 : -1);

function impact({ duration, tau, partials, noiseLevel, noiseCutoff, seed, click = 0 }) {
  const rng = createRandom(seed);
  const noise = render(duration, () => rng.signed(1));
  lowpass(noise, noiseCutoff);
  const out = render(duration, (t) => {
    const env = decay(t, tau);
    let value = 0;
    for (const [hz, level] of partials) value += sine(t, hz) * level;
    return value * env + click * decay(t, tau * 0.15);
  });
  for (let i = 0; i < out.length; i += 1) {
    out[i] += noise[i] * noiseLevel * decay(i / SAMPLE_RATE, tau * 0.8);
  }
  return normalise(out);
}

function batMiddle() {
  return impact({
    duration: 0.22,
    tau: 0.045,
    partials: [
      [1180, 0.7],
      [2360, 0.35],
      [3400, 0.15],
    ],
    noiseLevel: 0.55,
    noiseCutoff: 6000,
    seed: 0x1101,
    click: 0.5,
  });
}

function batEdge() {
  const out = impact({
    duration: 0.14,
    tau: 0.026,
    partials: [
      [2450, 0.6],
      [3900, 0.4],
      [5200, 0.2],
    ],
    noiseLevel: 0.7,
    noiseCutoff: 9000,
    seed: 0x1102,
    click: 0.35,
  });
  highpass(out, 900);
  return normalise(out, 0.62);
}

function batMishit() {
  const out = impact({
    duration: 0.26,
    tau: 0.085,
    partials: [
      [300, 0.75],
      [610, 0.3],
      [880, 0.12],
    ],
    noiseLevel: 0.35,
    noiseCutoff: 1400,
    seed: 0x1103,
    click: 0.2,
  });
  return normalise(out, 0.72);
}

function ballBounce() {
  return impact({
    duration: 0.18,
    tau: 0.055,
    partials: [
      [190, 0.8],
      [420, 0.3],
    ],
    noiseLevel: 0.45,
    noiseCutoff: 2200,
    seed: 0x1104,
    click: 0.25,
  });
}

function stumpsShatter() {
  const duration = 0.55;
  const rng = createRandom(0x1105);
  const out = new Float32Array(seconds(duration));
  // Three staggered wooden clacks: ball on stump, then bails landing.
  const hits = [
    [0.0, 1.0, 980],
    [0.045, 0.6, 1460],
    [0.16, 0.4, 1220],
    [0.29, 0.28, 1650],
  ];
  for (const [offset, level, hz] of hits) {
    const start = seconds(offset);
    for (let i = start; i < out.length; i += 1) {
      const t = (i - start) / SAMPLE_RATE;
      const env = decay(t, 0.035);
      out[i] += (sine(t, hz) * 0.6 + sine(t, hz * 1.9) * 0.3 + rng.signed(0.5)) * env * level;
    }
  }
  lowpass(out, 7000);
  return normalise(out);
}

function catchSlap() {
  const rng = createRandom(0x1106);
  const out = render(0.16, () => rng.signed(1));
  lowpass(out, 2600);
  for (let i = 0; i < out.length; i += 1) {
    const t = i / SAMPLE_RATE;
    out[i] = out[i] * decay(t, 0.028) + sine(t, 240) * decay(t, 0.05) * 0.4;
  }
  return normalise(out, 0.8);
}

function crowdCheer() {
  const rng = createRandom(0x1107);
  const duration = 1.8;
  const out = render(duration, () => rng.signed(1));
  lowpass(out, 1500);
  highpass(out, 220);
  for (let i = 0; i < out.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.18);
    const release = t > 0.7 ? Math.exp(-(t - 0.7) / 0.55) : 1;
    const wobble = 1 + 0.12 * sine(t, 5.5) + 0.07 * sine(t, 8.3);
    out[i] *= attack * release * wobble;
  }
  return normalise(out, 0.75);
}

function crowdMurmur() {
  const rng = createRandom(0x1108);
  const duration = 2.4;
  const out = render(duration, () => rng.signed(1));
  lowpass(out, 700);
  highpass(out, 140);
  const fade = seconds(0.25);
  for (let i = 0; i < out.length; i += 1) {
    const t = i / SAMPLE_RATE;
    // Cross-faded ends so the clip loops without a seam.
    let gain = 1;
    if (i < fade) gain = i / fade;
    if (i > out.length - fade) gain = (out.length - i) / fade;
    out[i] *= gain * (1 + 0.08 * sine(t, 0.7));
  }
  return normalise(out, 0.35);
}

function uiSelect() {
  return normalise(
    render(0.09, (t) => {
      const hz = 760 + 900 * Math.min(1, t / 0.05);
      return square(t, hz) * decay(t, 0.024) * 0.5;
    }),
    0.5,
  );
}

function uiMove() {
  return normalise(
    render(0.05, (t) => square(t, 430) * decay(t, 0.015) * 0.4),
    0.4,
  );
}

function umpireWhistleCue() {
  return normalise(
    render(0.3, (t) => {
      const env = Math.min(1, t / 0.02) * decay(t, 0.09);
      return (sine(t, 1580) * 0.6 + sine(t, 2370) * 0.25) * env;
    }),
    0.55,
  );
}

/** Bigger, more resonant than `batMiddle` — the "that's gone all the way" contact. */
function batSix() {
  const out = impact({
    duration: 0.34,
    tau: 0.075,
    partials: [
      [980, 0.65],
      [1470, 0.4],
      [1960, 0.22],
      [2940, 0.1],
    ],
    noiseLevel: 0.5,
    noiseCutoff: 5500,
    seed: 0x1109,
    click: 0.6,
  });
  // A sub-bass thump under the crack sells the extra power without just being louder.
  for (let i = 0; i < out.length; i += 1) {
    const t = i / SAMPLE_RATE;
    out[i] += sine(t, 95) * decay(t, 0.14) * 0.35;
  }
  return normalise(out);
}

/** Short excited ripple for a boundary four — smaller and quicker than a six/wicket roar. */
function crowdFour() {
  const rng = createRandom(0x110a);
  const duration = 1.1;
  const out = render(duration, () => rng.signed(1));
  lowpass(out, 1800);
  highpass(out, 260);
  for (let i = 0; i < out.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.06);
    const release = t > 0.35 ? Math.exp(-(t - 0.35) / 0.32) : 1;
    const wobble = 1 + 0.15 * sine(t, 7.2);
    out[i] *= attack * release * wobble;
  }
  return normalise(out, 0.68);
}

/** Sharp gasp that swells into the biggest cheer in the set — a wicket falling. */
function crowdWicket() {
  const rng = createRandom(0x110b);
  const duration = 2.1;
  const gasp = render(0.22, () => rng.signed(1));
  lowpass(gasp, 2600);
  highpass(gasp, 500);
  const roar = render(duration, () => rng.signed(1));
  lowpass(roar, 1600);
  highpass(roar, 200);

  const out = new Float32Array(seconds(duration));
  for (let i = 0; i < gasp.length; i += 1) {
    out[i] += gasp[i] * decay(i / SAMPLE_RATE, 0.05) * 0.9;
  }
  const roarStart = seconds(0.12);
  for (let i = 0; i < roar.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const attack = Math.min(1, t / 0.12);
    const release = t > 0.9 ? Math.exp(-(t - 0.9) / 0.6) : 1;
    const wobble = 1 + 0.14 * sine(t, 6.1) + 0.08 * sine(t, 9.4);
    const j = roarStart + i;
    if (j < out.length) out[j] += roar[i] * attack * release * wobble * 0.85;
  }
  return normalise(out, 0.85);
}

/** Non-verbal crowd swell for an appeal — rises and holds, no cheer resolution. */
function crowdAppeal() {
  const rng = createRandom(0x110c);
  const duration = 1.15;
  const out = render(duration, () => rng.signed(1));
  lowpass(out, 2000);
  highpass(out, 350);
  for (let i = 0; i < out.length; i += 1) {
    const t = i / SAMPLE_RATE;
    const rise = Math.min(1, t / 0.75);
    out[i] *= rise * rise * (1 + 0.1 * sine(t, 8.6));
  }
  return normalise(out, 0.6);
}

/** Quick foot-on-turf scuff for running between the wickets. */
function footstep() {
  const rng = createRandom(0x110d);
  const out = render(0.1, () => rng.signed(1));
  lowpass(out, 2200);
  for (let i = 0; i < out.length; i += 1) {
    out[i] *= decay(i / SAMPLE_RATE, 0.022);
  }
  return normalise(out, 0.55);
}

/** Soft padded thud — ball meeting the boundary boards rather than the turf. */
function ropeThump() {
  const out = impact({
    duration: 0.16,
    tau: 0.05,
    partials: [
      [140, 0.7],
      [260, 0.3],
    ],
    noiseLevel: 0.3,
    noiseCutoff: 1100,
    seed: 0x110e,
    click: 0.15,
  });
  return normalise(out, 0.65);
}

export const SFX = [
  { name: 'bat_middle', build: batMiddle },
  { name: 'bat_edge', build: batEdge },
  { name: 'bat_mishit', build: batMishit },
  { name: 'bat_six', build: batSix },
  { name: 'ball_bounce', build: ballBounce },
  { name: 'rope_thump', build: ropeThump },
  { name: 'footstep', build: footstep },
  { name: 'stumps_shatter', build: stumpsShatter },
  { name: 'catch', build: catchSlap },
  { name: 'crowd_cheer', build: crowdCheer },
  { name: 'crowd_four', build: crowdFour },
  { name: 'crowd_wicket', build: crowdWicket },
  { name: 'crowd_appeal', build: crowdAppeal },
  { name: 'crowd_murmur', build: crowdMurmur },
  { name: 'ui_select', build: uiSelect },
  { name: 'ui_move', build: uiMove },
  { name: 'umpire_cue', build: umpireWhistleCue },
];
