import { existsSync, readFileSync, statSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { pipeline, env } from '@xenova/transformers';
import ffmpegPath from 'ffmpeg-static';
import ffprobe from 'ffprobe-static';
import { findAudioFile, loadProject, parseArgs, ROOT_DIR, seconds } from './config.mjs';

const DEFAULT_MODEL = 'Xenova/whisper-tiny';
const DEFAULT_LANGUAGE = 'spanish';
const DEFAULT_INTERVAL_SECONDS = 5;
const SAMPLE_RATE = 16000;

const args = parseArgs();

if (args.help || args.h) {
  printUsage();
  process.exit(0);
}

try {
  await main();
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}

async function main() {
  const context = await resolveContext();
  const audioPath = context.audioPath;

  if (!audioPath || !existsSync(audioPath)) {
    throw new Error('No encontré el audio. Usa --project <carpeta> o --audio <archivo.mp3>.');
  }

  const model = String(args.model || DEFAULT_MODEL);
  const language = String(args.language || DEFAULT_LANGUAGE);
  const intervalSeconds = parsePositiveNumber(args.interval, DEFAULT_INTERVAL_SECONDS);
  const outDir = path.resolve(context.projectDir, String(args['out-dir'] || '01_documentos/audio_analysis_local'));
  const tempDir = path.resolve(context.projectDir, 'tmp', 'audio_analysis_local');
  const wavPath = path.join(tempDir, 'audio_16k_mono.wav');

  await mkdir(outDir, { recursive: true });
  await mkdir(tempDir, { recursive: true });

  const audioStats = statSync(audioPath);
  const manifestPath = path.join(outDir, 'analysis_manifest.json');
  const rawPath = path.join(outDir, 'transcripcion_local_raw.json');
  const source = {
    audioPath,
    audioBytes: audioStats.size,
    audioMtimeMs: Math.trunc(audioStats.mtimeMs),
    model,
    language,
    engine: '@xenova/transformers'
  };

  const cached = await readCache({ force: Boolean(args.force), manifestPath, rawPath, source });
  let transcription;
  let duration = await probeDuration(audioPath);

  if (cached) {
    console.log('Usando transcripción local cacheada. Usa --force para recalcular.');
    transcription = cached;
  } else {
    await convertToWav(audioPath, wavPath);
    const samples = readWavMono16(wavPath);
    duration = seconds(samples.length / SAMPLE_RATE);

    env.cacheDir = path.resolve(ROOT_DIR, '.cache', 'transformers');
    env.allowLocalModels = true;
    env.allowRemoteModels = true;

    console.log(`Cargando modelo local: ${model}`);
    const transcriber = await pipeline('automatic-speech-recognition', model);
    console.log(`Transcribiendo MP3 localmente: ${path.basename(audioPath)}`);
    transcription = await transcriber(samples, {
      language,
      task: 'transcribe',
      chunk_length_s: Number(args['chunk-length'] || 30),
      stride_length_s: Number(args['stride-length'] || 5),
      return_timestamps: args.words ? 'word' : true
    });

    await writeFile(rawPath, `${JSON.stringify(transcription, null, 2)}\n`, 'utf8');
  }

  const normalized = normalizeTranscription(transcription, duration);
  const secondsTimeline = buildBuckets(normalized.words, normalized.segments, normalized.duration, 1);
  const intervalTimeline = buildBuckets(normalized.words, normalized.segments, normalized.duration, intervalSeconds);
  const files = await writeAnalysisFiles({
    audioPath,
    duration: normalized.duration,
    intervalSeconds,
    intervalTimeline,
    manifestPath,
    model,
    outDir,
    rawPath,
    secondsTimeline,
    source,
    transcription
  });

  console.log(`Audio analizado localmente: ${audioPath}`);
  console.log(`Duración: ${formatClock(normalized.duration)} | Segmentos: ${normalized.segments.length} | Palabras estimadas: ${normalized.words.length}`);
  console.log(`Salida: ${outDir}`);
  for (const file of files) {
    console.log(`- ${file}`);
  }
}

async function resolveContext() {
  if (args.project) {
    const { config, projectDir } = await loadProject(String(args.project));
    return {
      config,
      projectDir,
      audioPath: await findAudioFile(projectDir, config, args.audio ? String(args.audio) : null)
    };
  }

  if (args.audio) {
    const audioPath = resolvePath(String(args.audio));
    return {
      config: {},
      projectDir: path.dirname(audioPath),
      audioPath
    };
  }

  printUsage();
  throw new Error('Falta --project o --audio.');
}

async function convertToWav(inputPath, outputPath) {
  await run(ffmpegPath, [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-i',
    inputPath,
    '-ar',
    String(SAMPLE_RATE),
    '-ac',
    '1',
    '-acodec',
    'pcm_s16le',
    outputPath
  ]);
}

function readWavMono16(filePath) {
  const buf = readFileSync(filePath);
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('El archivo intermedio no es WAV RIFF.');
  }

  let offset = 12;
  let fmt = null;
  let dataOffset = -1;
  let dataSize = 0;

  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const size = buf.readUInt32LE(offset + 4);
    const start = offset + 8;

    if (id === 'fmt ') {
      fmt = {
        audioFormat: buf.readUInt16LE(start),
        channels: buf.readUInt16LE(start + 2),
        sampleRate: buf.readUInt32LE(start + 4),
        bitsPerSample: buf.readUInt16LE(start + 14)
      };
    }

    if (id === 'data') {
      dataOffset = start;
      dataSize = size;
      break;
    }

    offset = start + size + (size % 2);
  }

  if (!fmt || dataOffset < 0) {
    throw new Error('El WAV no tiene chunks fmt/data.');
  }

  if (fmt.audioFormat !== 1 || fmt.channels !== 1 || fmt.sampleRate !== SAMPLE_RATE || fmt.bitsPerSample !== 16) {
    throw new Error(`WAV intermedio no soportado: ${JSON.stringify(fmt)}`);
  }

  const samples = new Float32Array(dataSize / 2);
  for (let index = 0; index < samples.length; index += 1) {
    samples[index] = Math.max(-1, Math.min(1, buf.readInt16LE(dataOffset + index * 2) / 32768));
  }

  return samples;
}

function normalizeTranscription(transcription, probedDuration) {
  const segments = [];
  const words = [];

  for (const chunk of transcription.chunks || []) {
    const timestamp = Array.isArray(chunk.timestamp) ? chunk.timestamp : [chunk.timestamp?.[0], chunk.timestamp?.[1]];
    const start = safeSeconds(timestamp?.[0]);
    const end = safeSeconds(timestamp?.[1], start + 1);
    const text = cleanText(chunk.text || '');

    if (!text) {
      continue;
    }

    if (chunk.text && Array.isArray(chunk.timestamp) && !chunk.text.includes('[Música]')) {
      const wordList = text.split(/\s+/).filter(Boolean);
      const span = Math.max(0.2, end - start);
      wordList.forEach((word, index) => {
        const wordStart = seconds(start + (span * index) / wordList.length);
        const wordEnd = seconds(start + (span * (index + 1)) / wordList.length);
        words.push({ start: wordStart, end: wordEnd, text: word });
      });
    }

    segments.push({
      start,
      end,
      text
    });
  }

  const duration = seconds(Math.max(probedDuration || 0, ...segments.map((segment) => segment.end), ...words.map((word) => word.end)));
  return { duration, segments, words };
}

function buildBuckets(words, segments, duration, bucketSeconds) {
  const buckets = [];
  const totalBuckets = Math.ceil(duration / bucketSeconds);

  for (let index = 0; index < totalBuckets; index += 1) {
    const start = seconds(index * bucketSeconds);
    const end = seconds(Math.min(duration, start + bucketSeconds));
    const bucketWords = words.filter((word) => word.start >= start && word.start < end);
    const contextSegments = segments.filter((segment) => overlaps(start, end, segment.start, segment.end));

    buckets.push({
      start,
      end,
      time: `${formatClock(start)}-${formatClock(end)}`,
      text: joinWords(bucketWords),
      context: contextSegments.map((segment) => segment.text).join(' / '),
      words: bucketWords
    });
  }

  return buckets;
}

async function writeAnalysisFiles(options) {
  const files = [];
  const secondsJsonPath = path.join(options.outDir, 'letra_por_segundo.json');
  const secondsCsvPath = path.join(options.outDir, 'letra_por_segundo.csv');
  const secondsMdPath = path.join(options.outDir, 'letra_por_segundo.md');
  const intervalJsonPath = path.join(options.outDir, 'letra_por_intervalos.json');
  const intervalMdPath = path.join(options.outDir, 'letra_por_intervalos.md');
  const srtPath = path.join(options.outDir, 'transcripcion.srt');

  await writeFile(secondsJsonPath, `${JSON.stringify(options.secondsTimeline, null, 2)}\n`, 'utf8');
  await writeFile(secondsCsvPath, buildCsv(options.secondsTimeline), 'utf8');
  await writeFile(secondsMdPath, buildMarkdownTable({
    title: 'Letra por segundo',
    description: `Audio: ${path.basename(options.audioPath)}. Duración: ${formatClock(options.duration)}. Transcripción local, revisar frases con música fuerte.`,
    rows: options.secondsTimeline
  }), 'utf8');
  await writeFile(intervalJsonPath, `${JSON.stringify(options.intervalTimeline, null, 2)}\n`, 'utf8');
  await writeFile(intervalMdPath, buildMarkdownTable({
    title: `Letra por intervalos de ${options.intervalSeconds}s`,
    description: 'Vista para decidir cambios de imagen o escenas. Transcripción local con Whisper tiny.',
    rows: options.intervalTimeline
  }), 'utf8');
  await writeFile(srtPath, buildSrt(options.transcription, options.intervalTimeline), 'utf8');
  await writeFile(
    options.manifestPath,
    `${JSON.stringify(
      {
        ...options.source,
        createdAt: new Date().toISOString(),
        duration: options.duration,
        intervalSeconds: options.intervalSeconds,
        rawFile: path.basename(options.rawPath),
        outputs: [
          path.basename(options.rawPath),
          path.basename(secondsJsonPath),
          path.basename(secondsCsvPath),
          path.basename(secondsMdPath),
          path.basename(intervalJsonPath),
          path.basename(intervalMdPath),
          path.basename(srtPath)
        ],
        note: 'Fallback local. Para máxima precisión usar scripts/analyze-audio-lyrics.mjs con OPENAI_API_KEY.'
      },
      null,
      2
    )}\n`,
    'utf8'
  );

  files.push(secondsJsonPath, secondsCsvPath, secondsMdPath, intervalJsonPath, intervalMdPath, srtPath);
  return files;
}

async function readCache({ force, manifestPath, rawPath, source }) {
  if (force || !existsSync(rawPath) || !existsSync(manifestPath)) {
    return null;
  }

  try {
    const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
    const matches =
      manifest.audioPath === source.audioPath &&
      manifest.audioBytes === source.audioBytes &&
      manifest.audioMtimeMs === source.audioMtimeMs &&
      manifest.model === source.model &&
      manifest.language === source.language;

    return matches ? JSON.parse(await readFile(rawPath, 'utf8')) : null;
  } catch {
    return null;
  }
}

function buildCsv(rows) {
  const lines = [['inicio', 'fin', 'rango', 'texto', 'contexto', 'palabras'].map(csvCell).join(',')];

  for (const row of rows) {
    lines.push(
      [
        row.start,
        row.end,
        row.time,
        row.text,
        row.context,
        row.words.map((word) => `${word.text}@${word.start}`).join(' ')
      ]
        .map(csvCell)
        .join(',')
    );
  }

  return `${lines.join('\n')}\n`;
}

function buildMarkdownTable({ description, rows, title }) {
  const lines = [`# ${title}`, '', description, '', '| Tiempo | Letra detectada | Contexto |', '|---|---|---|'];

  for (const row of rows) {
    lines.push(`| ${row.time} | ${escapeMarkdown(row.text || '-')} | ${escapeMarkdown(shorten(row.context || '-'))} |`);
  }

  lines.push('');
  return lines.join('\n');
}

function buildSrt(transcription, fallbackRows) {
  const chunks = transcription.chunks || [];
  const rows = chunks.length
    ? chunks
        .map((chunk) => ({
          start: safeSeconds(chunk.timestamp?.[0]),
          end: safeSeconds(chunk.timestamp?.[1], safeSeconds(chunk.timestamp?.[0]) + 1),
          text: cleanText(chunk.text || '')
        }))
        .filter((row) => row.text)
    : fallbackRows.filter((row) => row.text);

  return `${rows
    .map((row, index) => [String(index + 1), `${formatSrtTime(row.start)} --> ${formatSrtTime(row.end)}`, row.text].join('\n'))
    .join('\n\n')}\n`;
}

function probeDuration(filePath) {
  return new Promise((resolve) => {
    const child = spawn(ffprobe.path, [
      '-v',
      'error',
      '-show_entries',
      'format=duration',
      '-of',
      'default=noprint_wrappers=1:nokey=1',
      filePath
    ], { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] });

    let stdout = '';
    child.stdout.on('data', (chunk) => {
      stdout += chunk;
    });
    child.on('close', () => {
      resolve(seconds(Number.parseFloat(stdout.trim()) || 0));
    });
  });
}

function run(command, commandArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, { windowsHide: true, stdio: 'inherit' });

    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`${path.basename(command)} terminó con código ${code}`));
    });
  });
}

function safeSeconds(value, fallback = 0) {
  const parsed = Number.parseFloat(value);
  return seconds(Number.isFinite(parsed) ? parsed : fallback);
}

function resolvePath(value, baseDir = ROOT_DIR) {
  return path.isAbsolute(value) ? path.resolve(value) : path.resolve(baseDir, value);
}

function parsePositiveNumber(value, fallback) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function cleanText(value) {
  return String(value).replace(/\s+/g, ' ').trim();
}

function joinWords(words) {
  return cleanText(words.map((word) => word.text).join(' '));
}

function overlaps(startA, endA, startB, endB) {
  return startA < endB && startB < endA;
}

function csvCell(value) {
  const text = String(value ?? '');
  return `"${text.replace(/"/g, '""')}"`;
}

function escapeMarkdown(value) {
  return String(value).replace(/\|/g, '\\|');
}

function shorten(value, maxLength = 110) {
  const text = cleanText(value);
  return text.length > maxLength ? `${text.slice(0, maxLength - 3)}...` : text;
}

function formatClock(value) {
  const totalSeconds = Math.max(0, Number(value) || 0);
  const minutes = Math.floor(totalSeconds / 60);
  const secondsPart = Math.floor(totalSeconds % 60);
  return `${String(minutes).padStart(2, '0')}:${String(secondsPart).padStart(2, '0')}`;
}

function formatSrtTime(value) {
  const totalMilliseconds = Math.max(0, Math.round((Number(value) || 0) * 1000));
  const hours = Math.floor(totalMilliseconds / 3600000);
  const minutes = Math.floor((totalMilliseconds % 3600000) / 60000);
  const secondsPart = Math.floor((totalMilliseconds % 60000) / 1000);
  const milliseconds = totalMilliseconds % 1000;

  return [
    String(hours).padStart(2, '0'),
    String(minutes).padStart(2, '0'),
    String(secondsPart).padStart(2, '0')
  ].join(':') + `,${String(milliseconds).padStart(3, '0')}`;
}

function printUsage() {
  console.log(`
Uso:
  node scripts/analyze-audio-lyrics-local.mjs --project Videos/Dinocho_Aprende_a_Perder
  node scripts/analyze-audio-lyrics-local.mjs --audio "C:\\ruta\\cancion.mp3" --out-dir audio_analysis_local

Opciones:
  --project <carpeta>       Usa el audio configurado en un proyecto de video.
  --audio <archivo>         Usa un MP3/WAV/etc específico.
  --model <modelo>          Modelo Transformers.js. Default: ${DEFAULT_MODEL}.
  --interval <segundos>     Agrupa también por intervalos largos. Default: ${DEFAULT_INTERVAL_SECONDS}.
  --language <idioma>       Idioma para Whisper. Default: ${DEFAULT_LANGUAGE}.
  --force                   Ignora cache y vuelve a transcribir.

Nota: este fallback corre localmente y puede ser menos preciso con canciones que el transcriptor de OpenAI.
`);
}
