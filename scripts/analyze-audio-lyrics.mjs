import { existsSync, readFileSync, statSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import ffprobe from 'ffprobe-static';
import { findAudioFile, loadProject, parseArgs, ROOT_DIR, seconds } from './config.mjs';

const API_URL = 'https://api.openai.com/v1/audio/transcriptions';
const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
const DEFAULT_MODEL = 'whisper-1';
const DEFAULT_LANGUAGE = 'es';
const DEFAULT_INTERVAL_SECONDS = 5;
const DEFAULT_PROMPT = [
  'Cancion infantil en espanol latino.',
  'Nombres importantes: Dinocho, Numa, Papa Dino.',
  'Palabras esperadas: bloque, bloques, torre, panza, pancita, enojo, perder, ganar, respiro, uno dos tres, fuu fuu fuu, jugar, aprender.'
].join(' ');

const MIME_BY_EXTENSION = new Map([
  ['.mp3', 'audio/mpeg'],
  ['.wav', 'audio/wav'],
  ['.m4a', 'audio/mp4'],
  ['.aac', 'audio/aac'],
  ['.ogg', 'audio/ogg'],
  ['.flac', 'audio/flac'],
  ['.wma', 'audio/x-ms-wma']
]);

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
  loadEnvFile(path.resolve(ROOT_DIR, String(args.env || '.env')));

  const context = await resolveContext();
  const audioPath = context.audioPath;

  if (!audioPath || !existsSync(audioPath)) {
    throw new Error('No encontre el audio. Usa --project <carpeta> o --audio <archivo.mp3>.');
  }

  const model = String(args.model || DEFAULT_MODEL);
  if (model !== DEFAULT_MODEL) {
    console.warn(`Aviso: los timestamps por palabra estan pensados para ${DEFAULT_MODEL}. Modelo recibido: ${model}`);
  }

  const language = String(args.language || DEFAULT_LANGUAGE);
  const intervalSeconds = parsePositiveNumber(args.interval, DEFAULT_INTERVAL_SECONDS);
  const audioStats = statSync(audioPath);

  if (audioStats.size > MAX_AUDIO_BYTES) {
    throw new Error(
      `El audio pesa ${formatBytes(audioStats.size)}. La API de transcripcion acepta archivos menores a ${formatBytes(MAX_AUDIO_BYTES)}. Conviene comprimirlo o partirlo.`
    );
  }

  const outDir = path.resolve(context.projectDir, String(args['out-dir'] || '01_documentos/audio_analysis'));
  await mkdir(outDir, { recursive: true });

  const manifestPath = path.join(outDir, 'analysis_manifest.json');
  const rawPath = path.join(outDir, 'transcripcion_verbose.json');
  const source = {
    audioPath,
    audioBytes: audioStats.size,
    audioMtimeMs: Math.trunc(audioStats.mtimeMs),
    model,
    language
  };

  const prompt = await resolvePrompt(context.projectDir);
  const duration = probeDuration(audioPath);
  const transcription = await getTranscription({
    audioPath,
    apiKey: process.env.OPENAI_API_KEY,
    force: Boolean(args.force),
    language,
    manifestPath,
    model,
    prompt,
    rawPath,
    source
  });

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
    prompt,
    rawPath,
    secondsTimeline,
    source,
    transcription
  });

  console.log(`Audio analizado: ${audioPath}`);
  console.log(`Duracion: ${formatClock(normalized.duration)} | Palabras: ${normalized.words.length} | Segmentos: ${normalized.segments.length}`);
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

async function getTranscription(options) {
  const cached = await readCache(options);
  if (cached) {
    console.log('Usando transcripcion cacheada. Usa --force para volver a transcribir.');
    return cached;
  }

  if (!options.apiKey) {
    throw new Error(
      'Falta OPENAI_API_KEY. Crea un archivo .env con OPENAI_API_KEY=tu_clave o define la variable de entorno.'
    );
  }

  console.log('Transcribiendo audio con timestamps por palabra...');
  const result = await transcribeAudio(options);

  await writeFile(options.rawPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
  await writeFile(
    options.manifestPath,
    `${JSON.stringify(
      {
        ...options.source,
        apiUrl: API_URL,
        createdAt: new Date().toISOString(),
        rawFile: path.basename(options.rawPath)
      },
      null,
      2
    )}\n`,
    'utf8'
  );

  return result;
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

    if (!matches) {
      return null;
    }

    return JSON.parse(await readFile(rawPath, 'utf8'));
  } catch {
    return null;
  }
}

async function transcribeAudio({ apiKey, audioPath, language, model, prompt }) {
  const extension = path.extname(audioPath).toLowerCase();
  const audioBytes = await readFile(audioPath);
  const audioBlob = new Blob([audioBytes], {
    type: MIME_BY_EXTENSION.get(extension) || 'application/octet-stream'
  });

  const formData = new FormData();
  formData.append('file', audioBlob, path.basename(audioPath));
  formData.append('model', model);
  formData.append('response_format', 'verbose_json');
  formData.append('language', language);
  formData.append('timestamp_granularities[]', 'word');
  formData.append('timestamp_granularities[]', 'segment');

  if (prompt) {
    formData.append('prompt', prompt);
  }

  const response = await fetch(API_URL, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`
    },
    body: formData
  });

  const text = await response.text();
  if (!response.ok) {
    throw new Error(`OpenAI transcriptions fallo (${response.status}): ${text}`);
  }

  return JSON.parse(text);
}

function normalizeTranscription(transcription, probedDuration) {
  const segments = normalizeSegments(transcription.segments);
  let words = normalizeWords(transcription.words);

  if (!words.length && segments.length) {
    words = estimateWordsFromSegments(segments);
  }

  const lastWordEnd = words.reduce((max, word) => Math.max(max, word.end), 0);
  const lastSegmentEnd = segments.reduce((max, segment) => Math.max(max, segment.end), 0);
  const duration = seconds(Math.max(probedDuration || 0, transcription.duration || 0, lastWordEnd, lastSegmentEnd));

  return { duration, segments, words };
}

function normalizeWords(words = []) {
  if (!Array.isArray(words)) {
    return [];
  }

  return words
    .map((word) => ({
      text: cleanText(word.word ?? word.text ?? ''),
      start: seconds(Number(word.start || 0)),
      end: seconds(Number(word.end || word.start || 0))
    }))
    .filter((word) => word.text && Number.isFinite(word.start) && Number.isFinite(word.end))
    .sort((a, b) => a.start - b.start || a.end - b.end);
}

function normalizeSegments(segments = []) {
  if (!Array.isArray(segments)) {
    return [];
  }

  return segments
    .map((segment) => ({
      id: segment.id,
      text: cleanText(segment.text ?? ''),
      start: seconds(Number(segment.start || 0)),
      end: seconds(Number(segment.end || segment.start || 0))
    }))
    .filter((segment) => segment.text && Number.isFinite(segment.start) && Number.isFinite(segment.end))
    .sort((a, b) => a.start - b.start || a.end - b.end);
}

function estimateWordsFromSegments(segments) {
  const words = [];

  for (const segment of segments) {
    const pieces = segment.text.split(/\s+/).filter(Boolean);
    const span = Math.max(0.1, segment.end - segment.start);
    const step = span / Math.max(1, pieces.length);

    pieces.forEach((piece, index) => {
      words.push({
        text: piece,
        start: seconds(segment.start + step * index),
        end: seconds(segment.start + step * (index + 1))
      });
    });
  }

  return words;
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
    description: `Audio: ${path.basename(options.audioPath)}. Duracion: ${formatClock(options.duration)}.`,
    rows: options.secondsTimeline
  }), 'utf8');
  await writeFile(intervalJsonPath, `${JSON.stringify(options.intervalTimeline, null, 2)}\n`, 'utf8');
  await writeFile(intervalMdPath, buildMarkdownTable({
    title: `Letra por intervalos de ${options.intervalSeconds}s`,
    description: 'Esta vista sirve para decidir cambios de imagen o escenas.',
    rows: options.intervalTimeline
  }), 'utf8');
  await writeFile(srtPath, buildSrt(options.transcription, options.intervalTimeline), 'utf8');
  await writeFile(
    options.manifestPath,
    `${JSON.stringify(
      {
        ...options.source,
        apiUrl: API_URL,
        createdAt: new Date().toISOString(),
        duration: options.duration,
        intervalSeconds: options.intervalSeconds,
        model: options.model,
        prompt: options.prompt,
        outputs: [
          path.basename(options.rawPath),
          path.basename(secondsJsonPath),
          path.basename(secondsCsvPath),
          path.basename(secondsMdPath),
          path.basename(intervalJsonPath),
          path.basename(intervalMdPath),
          path.basename(srtPath)
        ]
      },
      null,
      2
    )}\n`,
    'utf8'
  );

  files.push(secondsJsonPath, secondsCsvPath, secondsMdPath, intervalJsonPath, intervalMdPath, srtPath);
  return files;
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
  const segments = normalizeSegments(transcription.segments);
  const rows = segments.length ? segments : fallbackRows.filter((row) => row.text);

  return `${rows
    .map((row, index) => {
      const text = row.text || row.context || '';
      return [String(index + 1), `${formatSrtTime(row.start)} --> ${formatSrtTime(row.end)}`, text].join('\n');
    })
    .join('\n\n')}\n`;
}

async function resolvePrompt(projectDir) {
  if (args.prompt === false || args.prompt === 'false' || args.prompt === 'none') {
    return '';
  }

  if (typeof args.prompt === 'string') {
    return args.prompt;
  }

  if (args['prompt-file']) {
    const promptFile = resolvePath(String(args['prompt-file']), projectDir);
    return cleanPrompt(await readFile(promptFile, 'utf8'));
  }

  return DEFAULT_PROMPT;
}

function probeDuration(filePath) {
  const result = spawnSync(ffprobe.path, [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    filePath
  ], {
    encoding: 'utf8'
  });

  if (result.status !== 0) {
    return 0;
  }

  return seconds(Number.parseFloat(result.stdout.trim()) || 0);
}

function loadEnvFile(filePath) {
  if (!existsSync(filePath)) {
    return;
  }

  const content = readFileSync(filePath, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    const separator = trimmed.indexOf('=');
    if (separator === -1) {
      continue;
    }

    const key = trimmed.slice(0, separator).trim();
    const rawValue = trimmed.slice(separator + 1).trim();
    const value = rawValue.replace(/^["']|["']$/g, '');

    if (key && !process.env[key]) {
      process.env[key] = value;
    }
  }
}

function resolvePath(value, baseDir = ROOT_DIR) {
  return path.isAbsolute(value) ? path.resolve(value) : path.resolve(baseDir, value);
}

function parsePositiveNumber(value, fallback) {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

function cleanPrompt(value) {
  return cleanText(value).slice(0, 1600);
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

function formatBytes(bytes) {
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function printUsage() {
  console.log(`
Uso:
  node scripts/analyze-audio-lyrics.mjs --project Videos/Dinocho_Aprende_a_Perder
  node scripts/analyze-audio-lyrics.mjs --audio "C:\\ruta\\cancion.mp3" --out-dir audio_analysis

Opciones:
  --project <carpeta>       Usa el audio configurado en un proyecto de video.
  --audio <archivo>         Usa un MP3/WAV/etc especifico.
  --interval <segundos>     Agrupa tambien por intervalos largos. Default: ${DEFAULT_INTERVAL_SECONDS}.
  --language <codigo>       Idioma del audio. Default: ${DEFAULT_LANGUAGE}.
  --prompt <texto>          Ayuda de vocabulario para Whisper.
  --prompt-file <archivo>   Archivo de texto para usar como ayuda de vocabulario.
  --out-dir <carpeta>       Carpeta de salida relativa al proyecto/audio.
  --force                   Ignora cache y vuelve a transcribir.

Requiere OPENAI_API_KEY en el entorno o en .env.
`);
}
