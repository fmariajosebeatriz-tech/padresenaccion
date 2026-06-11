import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import ffprobe from 'ffprobe-static';

const repoDir = process.cwd();
const projectRel = 'Videos/Dinocho_y_las_Banderas_del_Mundo';
const projectDir = path.resolve(repoDir, projectRel);
const configPath = path.join(projectDir, 'video.config.json');
const capcutRoot = 'C:/Users/user/AppData/Local/CapCut/User Data/Projects/com.lveditor.draft';
const draftName = 'Dinocho_Banderas_Mundo_3D_Ref';
const displayName = 'Dinocho Banderas Mundo 3D Ref';
const draftPath = path.join(capcutRoot, draftName);
const cliPath = path.resolve(repoDir, 'tmp/package/dist/index.js');
const initTemplate = path.resolve(repoDir, 'tmp/package/templates/_init');
const summaryPath = path.join(projectDir, '01_documentos', 'capcut_draft_3d_ref.json');
const docPath = path.join(projectDir, '01_documentos', 'capcut_draft_3d_ref.md');

if (!existsSync(cliPath)) {
  throw new Error(`No encontre capcut-cli en ${cliPath}`);
}
if (!existsSync(initTemplate)) {
  throw new Error(`No encontre la plantilla init de capcut-cli en ${initTemplate}`);
}
if (!existsSync(capcutRoot)) {
  throw new Error(`No encontre el root local de CapCut en ${capcutRoot}`);
}

const config = JSON.parse(await readFile(configPath, 'utf8'));
const audioPath = path.resolve(projectDir, config.audio);
const thumbnailPath = path.resolve(projectDir, config.thumbnail);
const outroPath = path.resolve(repoDir, config.channelOutro?.video || 'Canal/01_branding/outro/outro_dinocho_heygen_aprobado_16x9_suscribete_estrellas_megusta.mp4');
const songDuration = round(config.scenes.reduce((sum, scene) => sum + Number(scene.duration || 0), 0));
const outroDuration = round(probeDuration(outroPath) || 5.506);
const totalDuration = round(songDuration + outroDuration);

await safeRemoveDraft(draftPath, capcutRoot);

runCapcut('init', [
  draftName,
  '--template',
  initTemplate,
  '--drafts',
  capcutRoot
]);

const videoSegments = [];
let cursor = 0;

for (const [index, scene] of config.scenes.entries()) {
  const duration = round(Number(scene.duration || 0));
  const start = round(cursor);
  const scenePath = path.resolve(projectDir, scene.image);
  const response = runCapcut('add-video', [
    draftPath,
    scenePath,
    start,
    duration,
    '--track-name',
    'Escenas Dinocho 3D'
  ]);

  videoSegments.push({
    id: scene.id,
    audioCueId: scene.audioCueId,
    segmentId: response.segment_id,
    start,
    duration,
    image: scene.image
  });

  if (index > 0) {
    optionalCapcut('transition', [draftPath, response.segment_id, 'dissolve', '--duration', '0.12']);
  }

  optionalCapcut('image-anim', [
    draftPath,
    response.segment_id,
    '--combo',
    index % 2 === 0 ? 'pulsing-zooms' : 'zoom-out',
    '--combo-duration',
    Math.min(duration, 7)
  ]);

  cursor += duration;
}

const outro = runCapcut('add-video', [
  draftPath,
  outroPath,
  songDuration,
  outroDuration,
  '--track-name',
  'Escenas Dinocho 3D'
]);
optionalCapcut('transition', [draftPath, outro.segment_id, 'dissolve', '--duration', '0.3']);

const mainAudio = runCapcut('add-audio', [
  draftPath,
  audioPath,
  '0',
  songDuration,
  '--track-name',
  'Audio Suno Dinocho',
  '--volume',
  '0.94'
]);
optionalCapcut('audio-fade', [draftPath, mainAudio.segment_id, '--in', '0.12', '--fade-out', '0.35']);
optionalCapcut('add-audio', [
  draftPath,
  outroPath,
  songDuration,
  outroDuration,
  '--track-name',
  'Audio Outro',
  '--volume',
  '1'
]);

optionalCapcut('add-filter', [draftPath, 'warm', '0', totalDuration, '--track-name', 'Color calido']);
optionalCapcut('add-effect', [draftPath, 'vignette', '0', totalDuration, '--track-name', 'Borde suave']);
for (const cue of [
  [0.2, 5.0],
  [66.8, 8.0],
  [145.0, 7.0],
  [218.0, 8.0]
]) {
  optionalCapcut('add-effect', [draftPath, 'light-leak', round(cue[0]), round(cue[1]), '--track-name', 'Luz suave']);
}

const pedagogyTextSegments = addPedagogyTextOverlays();
optionalCapcut('add-cover', [draftPath, thumbnailPath]);

const lint = runCapcut('lint', [draftPath], { allowFailure: true });
const summary = {
  ok: true,
  draftName,
  displayName,
  draftPath: normalizePath(draftPath),
  project: projectRel,
  songDuration,
  outroDuration,
  totalDuration,
  scenes: videoSegments.length,
  pedagogyTextSegments,
  mainAudioSegmentId: mainAudio.segment_id,
  outroSegmentId: outro.segment_id,
  lint
};

await mkdir(path.dirname(summaryPath), { recursive: true });
await writeFile(summaryPath, `${JSON.stringify(summary, null, 2)}\n`, 'utf8');
await writeFile(docPath, buildDoc(summary, videoSegments), 'utf8');

console.log(JSON.stringify(summary, null, 2));

function runCapcut(command, args, options = {}) {
  const result = spawnSync(process.execPath, [cliPath, command, ...args.map(String)], {
    cwd: repoDir,
    encoding: 'utf8'
  });

  if (result.status !== 0 && !options.allowFailure) {
    throw new Error(`capcut ${command} fallo:\n${result.stdout}\n${result.stderr}`);
  }

  const output = `${result.stdout || ''}${result.stderr || ''}`.trim();
  const parsed = parseJsonLine(output);
  return parsed || {
    status: result.status,
    stdout: result.stdout,
    stderr: result.stderr
  };
}

function optionalCapcut(command, args) {
  try {
    return runCapcut(command, args, { allowFailure: true });
  } catch {
    return null;
  }
}

function addPedagogyTextOverlays() {
  const created = [];
  const cues = [19.0, 67.0, 148.0, 196.0];
  const steps = [
    { text: 'MIRO', trackName: 'Metodo MIRO', color: '#62C9FF', x: 0.06, y: -0.48, offset: 0, duration: 2.15 },
    { text: 'PREGUNTO', trackName: 'Metodo PREGUNTO', color: '#FFD75A', x: 0.18, y: -0.20, offset: 1.05, duration: 2.8 },
    { text: 'SALUDO', trackName: 'Metodo SALUDO', color: '#70D98B', x: 0.45, y: 0.04, offset: 2.65, duration: 2.75 }
  ];

  for (const cue of cues) {
    for (const step of steps) {
      const start = round(cue + step.offset);
      const response = runCapcut('add-text', [
        draftPath,
        start,
        round(step.duration),
        step.text,
        '--font-size',
        '58',
        '--color',
        step.color,
        '--align',
        '1',
        '--x',
        step.x,
        '--y',
        step.y,
        '--track-name',
        step.trackName
      ]);

      const segmentId = response.segment_id;
      created.push({
        text: step.text,
        start,
        duration: round(step.duration),
        segmentId
      });

      optionalCapcut('text-style', [
        draftPath,
        segmentId,
        '--border-width',
        '5',
        '--border-color',
        '#FFFFFF',
        '--border-alpha',
        '0.95',
        '--shadow',
        '--shadow-alpha',
        '0.28',
        '--shadow-distance',
        '5'
      ]);
      optionalCapcut('text-anim', [
        draftPath,
        segmentId,
        '--intro',
        'pop-up',
        '--outro',
        'fade-out',
        '--intro-duration',
        '0.25',
        '--outro-duration',
        '0.18'
      ]);
    }
  }

  return created;
}

function parseJsonLine(text) {
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) continue;
    try {
      return JSON.parse(trimmed);
    } catch {
      // Keep scanning; some commands append human text after JSON.
    }
  }
  return null;
}

async function safeRemoveDraft(targetPath, rootPath) {
  if (!existsSync(targetPath)) return;

  const resolvedTarget = path.resolve(targetPath);
  const resolvedRoot = path.resolve(rootPath);
  if (!resolvedTarget.startsWith(resolvedRoot) || resolvedTarget === resolvedRoot) {
    throw new Error(`No borro una ruta fuera del root de CapCut: ${resolvedTarget}`);
  }

  await rm(resolvedTarget, { recursive: true, force: true });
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
  return Number.parseFloat(result.stdout);
}

function buildDoc(summary, segments) {
  const lines = [
    '# Borrador CapCut - Dinocho y las Banderas del Mundo',
    '',
    `Draft: \`${summary.draftPath}\``,
    `Duracion total: ${summary.totalDuration}s`,
    `Escenas: ${summary.scenes}`,
    '',
    '## Edicion aplicada',
    '',
    '- 31 imagenes 3D corregidas por escena.',
    '- Audio Suno sincronizado con duracion de escenas.',
    '- Transiciones dissolve de 0.12s para evitar mezcla borrosa entre banderas.',
    '- Animacion de imagen suave para paneo/zoom.',
    '- Textos animados editables para MIRO / PREGUNTO / SALUDO, sin fichas de fondo.',
    '- Filtro calido, borde suave y luz ligera en momentos de coro/final.',
    '- Cover de miniatura corregida.',
    '',
    '## Escenas',
    ''
  ];

  for (const segment of segments) {
    lines.push(`- ${segment.id} / ${segment.audioCueId} / ${segment.start}s / ${segment.duration}s / \`${segment.image}\``);
  }

  lines.push('');
  lines.push('## Lint');
  lines.push('');
  lines.push('```json');
  lines.push(JSON.stringify(summary.lint, null, 2));
  lines.push('```');
  lines.push('');

  return `${lines.join('\n')}\n`;
}

function normalizePath(value) {
  return path.resolve(value).replaceAll('/', '\\');
}

function round(value) {
  return Math.round(Number(value) * 1000) / 1000;
}
