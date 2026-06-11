import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

const inputPath = path.resolve(readArg("--events", "tmp/dinocho-game-sound-events-24s.json"));
const outputPath = path.resolve(readArg("--output", "tmp/dinocho-game-sound-events-24s.wav"));
const sampleRate = 48000;
const channels = 2;
const source = JSON.parse(await readFile(inputPath, "utf8"));
const durationSeconds = Number(readArg("--duration", source.durationSeconds || 24));
const samples = Math.ceil(durationSeconds * sampleRate);
const left = new Float32Array(samples);
const right = new Float32Array(samples);
const events = dedupeEvents(source.events || []);
let randomSeed = 123456789;

for (const event of events) {
  addGameEvent(event);
}

writeWav(outputPath, left, right);
console.log(JSON.stringify({ outputPath, durationSeconds, events: events.length }, null, 2));

function addGameEvent(event) {
  if (event.type === "collect") {
    addMelody(event.time, [784, 988, 1175], 0.055, 0.055, "triangle");
    addTone(event.time + 0.13, 1568, 0.12, 0.028, "sine", 2093);
    addNoise(event.time + 0.02, 0.16, 0.022, 2200, 5200);
  } else if (event.type === "jump") {
    addTone(event.time, 330, 0.14, 0.048, "triangle", 560);
    addTone(event.time + 0.04, 660, 0.08, 0.024, "sine", 880);
  } else if (event.type === "breath") {
    addNoise(event.time, 0.5, 0.035, 380, 1700);
    addMelody(event.time, [392, 523, 659, 784], 0.105, 0.046, "triangle");
  } else if (event.type === "ready") {
    addMelody(event.time, [659, 784, 988, 1319], 0.075, 0.052, "triangle");
    addChord(event.time + 0.28, [523, 659, 784], 0.2, 0.018, "sine");
  } else if (event.type === "levelComplete") {
    addMelody(event.time, [523, 659, 784, 1047, 1319], 0.09, 0.056, "triangle");
    addChord(event.time + 0.46, [523, 659, 784, 1047], 0.55, 0.02, "sine");
    addNoise(event.time + 0.18, 0.42, 0.03, 2200, 5200);
  }
}

function dedupeEvents(rawEvents) {
  const minGap = {
    jump: 0.24,
    breath: 0.42,
    collect: 0.08,
    ready: 0.2,
    levelComplete: 0.2,
  };
  const lastByType = new Map();

  return rawEvents
    .filter((event) => Number.isFinite(event.time) && event.time >= 0 && event.time < durationSeconds)
    .sort((a, b) => a.time - b.time)
    .filter((event) => {
      const previous = lastByType.get(event.type) ?? Number.NEGATIVE_INFINITY;
      const gap = minGap[event.type] ?? 0.1;
      if (event.time - previous < gap) return false;
      lastByType.set(event.type, event.time);
      return true;
    });
}

function addMelody(start, notes, stepDuration, volume, type) {
  notes.forEach((note, index) => {
    addTone(start + index * stepDuration * 0.85, note, stepDuration, volume, type, note * 1.015);
  });
}

function addChord(start, notes, duration, volume, type) {
  notes.forEach((note) => addTone(start, note, duration, volume, type));
}

function addTone(start, frequency, duration, volume, type = "sine", endFrequency = frequency) {
  const startSample = Math.max(0, Math.floor(start * sampleRate));
  const endSample = Math.min(samples, Math.ceil((start + duration + 0.03) * sampleRate));
  const pan = 0.5 + 0.16 * Math.sin(start * 1.9);
  let phase = 0;

  for (let i = startSample; i < endSample; i += 1) {
    const t = i / sampleRate - start;
    if (t < 0) continue;
    const progress = Math.min(1, t / Math.max(0.001, duration));
    const freq = frequency * Math.pow(Math.max(0.001, endFrequency / frequency), progress);
    phase += (Math.PI * 2 * freq) / sampleRate;
    const wave = type === "triangle" ? triangle(phase) : Math.sin(phase);
    const amp = envelope(t, duration, 0.018) * volume * 3.8;
    mix(i, wave * amp, pan);
  }
}

function addNoise(start, duration, volume, startFrequency, endFrequency) {
  const startSample = Math.max(0, Math.floor(start * sampleRate));
  const endSample = Math.min(samples, Math.ceil((start + duration + 0.03) * sampleRate));
  const pan = 0.5 + 0.1 * Math.cos(start * 2.2);
  let last = 0;

  for (let i = startSample; i < endSample; i += 1) {
    const t = i / sampleRate - start;
    if (t < 0) continue;
    const progress = Math.min(1, t / Math.max(0.001, duration));
    const cutoff = startFrequency + (endFrequency - startFrequency) * progress;
    const alpha = Math.min(0.9, cutoff / sampleRate);
    const white = seededRandom() * 2 - 1;
    last = last + alpha * (white - last);
    const amp = envelope(t, duration, 0.03) * volume * 2.6;
    mix(i, last * amp, pan);
  }
}

function triangle(phase) {
  return (2 / Math.PI) * Math.asin(Math.sin(phase));
}

function envelope(t, duration, attack) {
  if (t > duration) return 0;
  if (t < attack) {
    return Math.max(0.0001, t / attack);
  }
  const progress = (t - attack) / Math.max(0.001, duration - attack);
  return Math.max(0.0001, Math.pow(0.0001, progress));
}

function mix(index, value, pan) {
  const l = Math.cos(pan * Math.PI * 0.5);
  const r = Math.sin(pan * Math.PI * 0.5);
  left[index] += value * l;
  right[index] += value * r;
}

function seededRandom() {
  randomSeed = (1664525 * randomSeed + 1013904223) >>> 0;
  return randomSeed / 0x100000000;
}

function writeWav(filePath, leftChannel, rightChannel) {
  const dataBytes = samples * channels * 2;
  const buffer = Buffer.alloc(44 + dataBytes);
  buffer.write("RIFF", 0);
  buffer.writeUInt32LE(36 + dataBytes, 4);
  buffer.write("WAVE", 8);
  buffer.write("fmt ", 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(channels, 22);
  buffer.writeUInt32LE(sampleRate, 24);
  buffer.writeUInt32LE(sampleRate * channels * 2, 28);
  buffer.writeUInt16LE(channels * 2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write("data", 36);
  buffer.writeUInt32LE(dataBytes, 40);

  let offset = 44;
  for (let i = 0; i < samples; i += 1) {
    buffer.writeInt16LE(toPcm(leftChannel[i]), offset);
    buffer.writeInt16LE(toPcm(rightChannel[i]), offset + 2);
    offset += 4;
  }

  return writeFile(filePath, buffer);
}

function toPcm(value) {
  const clipped = Math.max(-0.98, Math.min(0.98, value));
  return Math.round(clipped * 32767);
}

function readArg(name, fallback) {
  const index = process.argv.indexOf(name);
  if (index === -1) return fallback;
  return process.argv[index + 1] || fallback;
}
