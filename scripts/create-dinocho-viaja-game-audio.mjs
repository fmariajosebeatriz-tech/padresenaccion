import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 48000;
const CHANNELS = 2;
const OUT_DIR = path.resolve('Juegos/Dinocho_Viaja_Aventura/tmp/dinocho-shorts-audio');

const LEVELS = [
  {
    id: 1,
    slug: 'nivel-1-banderas',
    duration: 29,
    key: 'C',
    tempo: 136,
    motif: ['C5', 'E5', 'G5', 'E5', 'A5', 'G5', 'E5', 'D5'],
    events: [2.3, 5.7, 9.2, 12.8, 16.2, 20.2, 23.7, 26.4],
    jumps: [4.8, 13.7, 21.4],
    ambience: 'park'
  },
  {
    id: 2,
    slug: 'nivel-2-mapa-avioneta',
    duration: 39,
    key: 'D',
    tempo: 142,
    motif: ['D5', 'F#5', 'A5', 'F#5', 'B5', 'A5', 'F#5', 'E5'],
    events: [3.4, 7.5, 11.8, 16.1, 20.2, 24.9, 30.6, 35.2],
    jumps: [],
    ambience: 'plane'
  },
  {
    id: 3,
    slug: 'nivel-3-amigos',
    duration: 28,
    key: 'G',
    tempo: 138,
    motif: ['G5', 'B5', 'D6', 'B5', 'E6', 'D6', 'B5', 'A5'],
    events: [2.1, 5.8, 8.9, 12.7, 16.4, 19.9, 23.3, 25.4],
    jumps: [3.9, 10.8, 18.8],
    ambience: 'park'
  },
  {
    id: 4,
    slug: 'nivel-4-estrellas',
    duration: 26,
    key: 'F',
    tempo: 140,
    motif: ['F5', 'A5', 'C6', 'A5', 'D6', 'C6', 'A5', 'G5'],
    events: [1.8, 4.6, 7.6, 10.7, 14.1, 17.2, 20.1, 23.1],
    jumps: [6.5, 15.6],
    ambience: 'sparkle'
  }
];

mkdirSync(OUT_DIR, { recursive: true });

for (const level of LEVELS) {
  const samples = Math.ceil(level.duration * SAMPLE_RATE);
  const left = new Float32Array(samples);
  const right = new Float32Array(samples);
  renderLevel(level, left, right);
  softLimit(left, right);
  const outPath = path.join(OUT_DIR, `dinocho-viaja-${level.slug}-game-audio.wav`);
  writeFileSync(outPath, encodeWav(left, right));
  console.log(outPath);
}

function renderLevel(level, left, right) {
  const beat = 60 / level.tempo;
  const eighth = beat / 2;
  const bassRoot = `${level.key}3`;
  const bassFifth = fifthOf(level.key);

  addIntroSparkle(left, right);

  for (let t = 0; t < level.duration; t += eighth) {
    const index = Math.floor((t / eighth) % level.motif.length);
    const note = level.motif[index];
    const pan = index % 2 === 0 ? -0.18 : 0.18;
    addTone(left, right, t, eighth * 0.76, noteFreq(note), 0.075, pan, 'retro');
  }

  for (let t = 0; t < level.duration; t += beat) {
    const note = Math.round(t / beat) % 4 === 2 ? bassFifth : bassRoot;
    addTone(left, right, t, beat * 0.72, noteFreq(note), 0.045, 0, 'triangle');
    addKick(left, right, t, 0.055);
  }

  for (let t = beat * 1.5; t < level.duration; t += beat * 2) {
    addSoftClick(left, right, t, 0.022, -0.25);
    addSoftClick(left, right, t + beat, 0.016, 0.25);
  }

  for (const t of level.events) {
    addCoin(left, right, t);
  }

  for (const t of level.jumps) {
    addJump(left, right, t);
  }

  if (level.ambience === 'plane') {
    addPropeller(left, right, 0.25, level.duration - 0.7);
    addWind(left, right, 0.4, level.duration - 0.8);
  } else if (level.ambience === 'sparkle') {
    for (let t = 0.9; t < level.duration - 2.2; t += 2.65) {
      addStarTwinkle(left, right, t, 0.035);
    }
  } else {
    for (let t = 1.2; t < level.duration - 2; t += 3.2) {
      addStarTwinkle(left, right, t, 0.023);
    }
  }

  addLevelComplete(left, right, Math.max(0.5, level.duration - 2.45));
  addFade(left, right, level.duration - 0.45, 0.45);
}

function addIntroSparkle(left, right) {
  addTone(left, right, 0.04, 0.1, noteFreq('C6'), 0.04, -0.2, 'sine');
  addTone(left, right, 0.14, 0.1, noteFreq('E6'), 0.04, 0.2, 'sine');
  addTone(left, right, 0.24, 0.16, noteFreq('G6'), 0.045, 0, 'sine');
}

function addCoin(left, right, start) {
  const notes = ['E6', 'G6', 'C7'];
  notes.forEach((note, index) => {
    addTone(left, right, start + index * 0.045, 0.09, noteFreq(note), 0.13 - index * 0.014, index === 1 ? 0.15 : -0.12, 'sine');
  });
}

function addStarTwinkle(left, right, start, amp) {
  addTone(left, right, start, 0.08, noteFreq('A6'), amp, -0.3, 'sine');
  addTone(left, right, start + 0.06, 0.1, noteFreq('D7'), amp * 0.85, 0.28, 'sine');
}

function addJump(left, right, start) {
  addSweep(left, right, start, 0.23, 320, 760, 0.09, 0, 'sine');
}

function addLevelComplete(left, right, start) {
  const notes = ['C5', 'E5', 'G5', 'C6', 'G6'];
  notes.forEach((note, index) => {
    addTone(left, right, start + index * 0.16, 0.16, noteFreq(note), 0.09, index % 2 ? 0.18 : -0.18, 'retro');
  });
  addTone(left, right, start + 0.86, 0.55, noteFreq('C6'), 0.07, 0, 'triangle');
}

function addPropeller(left, right, start, duration) {
  const startSample = Math.max(0, Math.floor(start * SAMPLE_RATE));
  const endSample = Math.min(left.length, Math.floor((start + duration) * SAMPLE_RATE));
  let seed = 12345;
  for (let i = startSample; i < endSample; i += 1) {
    const t = i / SAMPLE_RATE - start;
    const fadeIn = Math.min(1, t / 0.7);
    const fadeOut = Math.min(1, (duration - t) / 0.7);
    const env = Math.max(0, Math.min(fadeIn, fadeOut));
    const pulse = 0.5 + 0.5 * Math.sin(2 * Math.PI * 18 * t);
    const motor = Math.sin(2 * Math.PI * 86 * t) * 0.022 + Math.sin(2 * Math.PI * 172 * t) * 0.012;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const noise = ((seed / 0xffffffff) * 2 - 1) * 0.008;
    const value = (motor * (0.55 + pulse * 0.55) + noise) * env;
    left[i] += value * 0.92;
    right[i] += value * 1.08;
  }
}

function addWind(left, right, start, duration) {
  const startSample = Math.max(0, Math.floor(start * SAMPLE_RATE));
  const endSample = Math.min(left.length, Math.floor((start + duration) * SAMPLE_RATE));
  let seed = 98765;
  let last = 0;
  for (let i = startSample; i < endSample; i += 1) {
    const t = i / SAMPLE_RATE - start;
    const fadeIn = Math.min(1, t / 1.2);
    const fadeOut = Math.min(1, (duration - t) / 1.1);
    const env = Math.max(0, Math.min(fadeIn, fadeOut));
    seed = (seed * 1103515245 + 12345) >>> 0;
    const raw = (seed / 0xffffffff) * 2 - 1;
    last = last * 0.97 + raw * 0.03;
    const value = last * 0.018 * env;
    left[i] += value * 0.85;
    right[i] -= value * 0.85;
  }
}

function addKick(left, right, start, amp) {
  const duration = 0.11;
  const startSample = Math.floor(start * SAMPLE_RATE);
  const endSample = Math.min(left.length, startSample + Math.floor(duration * SAMPLE_RATE));
  for (let i = startSample; i < endSample; i += 1) {
    const t = (i - startSample) / SAMPLE_RATE;
    const env = Math.exp(-t * 34);
    const freq = 115 - 58 * (t / duration);
    const value = Math.sin(2 * Math.PI * freq * t) * amp * env;
    left[i] += value;
    right[i] += value;
  }
}

function addSoftClick(left, right, start, amp, pan) {
  const startSample = Math.floor(start * SAMPLE_RATE);
  const durationSamples = Math.floor(0.045 * SAMPLE_RATE);
  let seed = 777 + startSample;
  for (let i = 0; i < durationSamples; i += 1) {
    const sampleIndex = startSample + i;
    if (sampleIndex >= left.length) break;
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const env = 1 - i / durationSamples;
    const value = ((seed / 0xffffffff) * 2 - 1) * amp * env * env;
    panAdd(left, right, sampleIndex, value, pan);
  }
}

function addTone(left, right, start, duration, freq, amp, pan, wave) {
  const startSample = Math.max(0, Math.floor(start * SAMPLE_RATE));
  const endSample = Math.min(left.length, Math.floor((start + duration) * SAMPLE_RATE));
  for (let i = startSample; i < endSample; i += 1) {
    const local = (i - startSample) / SAMPLE_RATE;
    const phase = 2 * Math.PI * freq * local;
    const env = envelope(local, duration);
    const value = oscillator(phase, wave) * amp * env;
    panAdd(left, right, i, value, pan);
  }
}

function addSweep(left, right, start, duration, fromFreq, toFreq, amp, pan, wave) {
  const startSample = Math.max(0, Math.floor(start * SAMPLE_RATE));
  const endSample = Math.min(left.length, Math.floor((start + duration) * SAMPLE_RATE));
  let phase = 0;
  for (let i = startSample; i < endSample; i += 1) {
    const local = (i - startSample) / SAMPLE_RATE;
    const pct = local / duration;
    const freq = fromFreq + (toFreq - fromFreq) * pct;
    phase += 2 * Math.PI * freq / SAMPLE_RATE;
    const value = oscillator(phase, wave) * amp * envelope(local, duration);
    panAdd(left, right, i, value, pan);
  }
}

function envelope(local, duration) {
  const attack = Math.min(0.018, duration * 0.3);
  const release = Math.min(0.06, duration * 0.45);
  const fadeIn = attack <= 0 ? 1 : Math.min(1, local / attack);
  const fadeOut = release <= 0 ? 1 : Math.min(1, (duration - local) / release);
  return Math.max(0, Math.min(fadeIn, fadeOut));
}

function oscillator(phase, wave) {
  if (wave === 'triangle') {
    return (2 / Math.PI) * Math.asin(Math.sin(phase));
  }
  if (wave === 'retro') {
    return (
      Math.sin(phase) +
      Math.sin(phase * 3) * 0.38 +
      Math.sin(phase * 5) * 0.18
    ) / 1.56;
  }
  return Math.sin(phase);
}

function panAdd(left, right, index, value, pan = 0) {
  const l = Math.cos((pan + 1) * Math.PI / 4);
  const r = Math.sin((pan + 1) * Math.PI / 4);
  left[index] += value * l;
  right[index] += value * r;
}

function addFade(left, right, start, duration) {
  const startSample = Math.max(0, Math.floor(start * SAMPLE_RATE));
  for (let i = startSample; i < left.length; i += 1) {
    const t = (i - startSample) / SAMPLE_RATE;
    const gain = Math.max(0, 1 - t / duration);
    left[i] *= gain;
    right[i] *= gain;
  }
}

function softLimit(left, right) {
  let peak = 0;
  for (let i = 0; i < left.length; i += 1) {
    left[i] = Math.tanh(left[i] * 1.15) / 1.15;
    right[i] = Math.tanh(right[i] * 1.15) / 1.15;
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
  }
  const gain = peak > 0 ? Math.min(1.9, 0.82 / peak) : 1;
  for (let i = 0; i < left.length; i += 1) {
    left[i] *= gain;
    right[i] *= gain;
  }
}

function encodeWav(left, right) {
  const frames = left.length;
  const bytesPerSample = 2;
  const blockAlign = CHANNELS * bytesPerSample;
  const dataSize = frames * blockAlign;
  const buffer = Buffer.alloc(44 + dataSize);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(CHANNELS, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * blockAlign, 28);
  buffer.writeUInt16LE(blockAlign, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < frames; i += 1) {
    buffer.writeInt16LE(toI16(left[i]), offset);
    buffer.writeInt16LE(toI16(right[i]), offset + 2);
    offset += 4;
  }

  return buffer;
}

function toI16(value) {
  const clamped = Math.max(-1, Math.min(1, value));
  return Math.round(clamped * 32767);
}

function noteFreq(note) {
  const match = /^([A-G])(#?)(-?\d)$/.exec(note);
  if (!match) throw new Error(`Nota invalida: ${note}`);
  const [, letter, sharp, octaveText] = match;
  const octave = Number(octaveText);
  const semitoneMap = {
    C: 0,
    D: 2,
    E: 4,
    F: 5,
    G: 7,
    A: 9,
    B: 11
  };
  const midi = (octave + 1) * 12 + semitoneMap[letter] + (sharp ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

function fifthOf(key) {
  const fifths = {
    C: 'G3',
    D: 'A3',
    G: 'D4',
    F: 'C4'
  };
  return fifths[key] || 'G3';
}
