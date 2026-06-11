import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import { ensureDir, loadProject, projectPath } from './config.mjs';

const draftName = 'Dinocho_Palabras_Magicas_Profesional';
const displayName = 'Dinocho Palabras Magicas Profesional';
const repoDir = process.cwd();
const { config, projectDir } = await loadProject('Videos/Dinocho_Palabras_Magicas');

const capcutRoot = 'C:/Users/user/AppData/Local/CapCut/User Data/Projects/com.lveditor.draft';
const templateDraft = `${capcutRoot}/0604`;
const draftPath = `${capcutRoot}/${draftName}`;
const draftContentPath = `${draftPath}/draft_content.json`;
const timelineDir = `${draftPath}/Timelines`;
const mainTimelineId = randomUUID().toUpperCase();
const draftId = randomUUID().toUpperCase();
const cliPath = path.resolve(repoDir, 'tmp/package/dist/index.js');
const emptyTemplatePath = `${templateDraft}/draft_content.json.bak`;
const existingDraftPath = `${templateDraft}/draft_content.json`;
const metaTemplatePath = `${templateDraft}/draft_meta_info.json`;
const rootMetaPath = `${capcutRoot}/root_meta_info.json`;
const audioPath = 'Videos/Dinocho_Palabras_Magicas/03_assets/audio/dinocho_palabras_magicas_nueva_cancion.mp3';
const outroPath = config.channelOutro?.video || 'Canal/01_branding/outro/outro_dinocho_heygen_aprobado_16x9_suscribete_estrellas_megusta.mp4';
const songDuration = 42.96;
const songLoops = 2;
const musicDuration = songDuration * songLoops;
const outroDuration = 5.506;
const totalDuration = musicDuration + outroDuration;

if (!existsSync(cliPath)) {
  throw new Error(`No encontre capcut-cli extraido en ${cliPath}. Ejecuta: npm.cmd pack capcut-cli@0.9.0 --pack-destination tmp && tar -xf tmp\\capcut-cli-0.9.0.tgz -C tmp`);
}
if (!existsSync(emptyTemplatePath) || !existsSync(metaTemplatePath) || !existsSync(rootMetaPath)) {
  throw new Error('No encontre las plantillas locales de CapCut para Windows.');
}
if (!existsSync(path.resolve(repoDir, audioPath))) {
  throw new Error(`No encontre el audio: ${audioPath}`);
}

await mkdir(draftPath, { recursive: true });
await safeRemove(`${draftPath}/assets`);
await safeRemove(`${draftPath}/Timelines`);
await safeRemove(`${draftPath}/Resources`);
await safeRemove(`${draftPath}/adjust_mask`);
await safeRemove(`${draftPath}/common_attachment`);
await safeRemove(`${draftPath}/matting`);
await safeRemove(`${draftPath}/qr_upload`);
await safeRemove(`${draftPath}/smart_crop`);
await safeRemove(`${draftPath}/subdraft`);
await seedWindowsDraft();

const calmScenes = buildCalmSceneList(config.scenes);
const sceneDuration = musicDuration / calmScenes.length;
const videoSegments = [];

for (const [index, scene] of calmScenes.entries()) {
  const start = round(index * sceneDuration);
  const duration = index === calmScenes.length - 1 ? round(musicDuration - start) : round(sceneDuration);
  const scenePath = relativeToRepo(projectPath(projectDir, scene.image));
  const response = runCapcut('add-video', [
    draftPath,
    scenePath,
    start,
    duration,
    '--track-name',
    'Escenas Dinocho'
  ]);
  videoSegments.push({ ...response, start, duration, scene });

  if (index > 0) {
    optionalCapcut('transition', [
      draftPath,
      response.segment_id,
      'dissolve',
      '--duration',
      '0.55'
    ]);
  }
}

const outro = runCapcut('add-video', [
  draftPath,
  outroPath,
  round(musicDuration),
  round(outroDuration),
  '--track-name',
  'Escenas Dinocho'
]);
optionalCapcut('transition', [draftPath, outro.segment_id, 'dissolve', '--duration', '0.22']);

const audioA = runCapcut('add-audio', [
  draftPath,
  audioPath,
  '0',
  round(songDuration),
  '--track-name',
  'Musica Dinocho',
  '--volume',
  '0.92'
]);
const audioB = runCapcut('add-audio', [
  draftPath,
  audioPath,
  round(songDuration),
  round(songDuration),
  '--track-name',
  'Musica Dinocho',
  '--volume',
  '0.92'
]);
optionalCapcut('audio-fade', [draftPath, audioA.segment_id, '--in', '0.12']);
optionalCapcut('audio-fade', [draftPath, audioB.segment_id, '--fade-out', '0.32']);

optionalCapcut('add-filter', [draftPath, 'warm', '0', round(musicDuration), '--track-name', 'Color canal']);
for (const [start, duration] of magicEffectCues()) {
  optionalCapcut('add-effect', [draftPath, 'light-leak', round(start), round(duration), '--track-name', 'Magia suave']);
}

const textSegments = [];
textSegments.push(await addStyledText({
  text: 'HOLA Y GRACIAS',
  start: 0.35,
  duration: 2.45,
  x: -0.45,
  y: -0.72,
  color: '#F9FBFF',
  fontSize: 31,
  track: 'Titulo'
}));

for (let cycle = 0; cycle < songLoops; cycle += 1) {
  const offset = cycle * songDuration;
  for (const cue of lyricCues()) {
    textSegments.push(await addStyledText({
      ...cue,
      start: offset + cue.start,
      cycle
    }));
  }
}

await finalizeDraft({ videoSegments, textSegments, audioSegments: [audioA, audioB], outro });
await writeEditPlan({ videoSegments, textSegments });

console.log(JSON.stringify({
  ok: true,
  draftName,
  draftPath,
  durationSeconds: round(totalDuration),
  scenes: videoSegments.length,
  textSegments: textSegments.length,
  audioSegments: 2
}, null, 2));

async function seedWindowsDraft() {
  const emptyDraft = JSON.parse(await readFile(emptyTemplatePath, 'utf8'));
  const currentDraft = JSON.parse(await readFile(existingDraftPath, 'utf8'));
  const nowMs = Date.now();

  emptyDraft.id = mainTimelineId;
  emptyDraft.name = displayName;
  emptyDraft.duration = 0;
  emptyDraft.create_time = nowMs * 1000;
  emptyDraft.update_time = nowMs * 1000;
  emptyDraft.canvas_config = {
    ratio: 'original',
    width: 1920,
    height: 1080,
    background: null
  };
  emptyDraft.platform = currentDraft.platform || emptyDraft.platform;
  emptyDraft.last_modified_platform = currentDraft.last_modified_platform || emptyDraft.platform;
  emptyDraft.extra_info = {
    ...(emptyDraft.extra_info || {}),
    created_via: 'codex_capcut_professional_draft',
    channel: 'Padres en Accion',
    project: 'Dinocho y las Palabras Magicas'
  };
  emptyDraft.draft_type = 'video';
  emptyDraft.render_index_track_mode_on = true;

  await writeJson(draftContentPath, emptyDraft);
  await writeJson(`${draftPath}/draft_info.json`, {
    id: draftId,
    name: displayName,
    duration: 0,
    fps: 30,
    canvas_config: emptyDraft.canvas_config,
    platform: emptyDraft.platform,
    extra_info: emptyDraft.extra_info
  });

  for (const dirName of [
    'adjust_mask',
    'common_attachment',
    'matting',
    'qr_upload',
    'Resources',
    'smart_crop',
    'subdraft',
    'Timelines'
  ]) {
    await mkdir(`${draftPath}/${dirName}`, { recursive: true });
  }

  for (const fileName of [
    'draft_agency_config.json',
    'draft_biz_config.json',
    'draft_settings',
    'draft_virtual_store.json',
    'timeline_layout.json'
  ]) {
    const source = `${templateDraft}/${fileName}`;
    if (existsSync(source)) {
      await cp(source, `${draftPath}/${fileName}`, { force: true });
    }
  }
}

async function addStyledText(cue) {
  const start = round(cue.start);
  const duration = round(cue.duration || (cue.end - cue.start));
  const response = runCapcut('add-text', [
    draftPath,
    start,
    duration,
    cue.text,
    '--font-size',
    String(cue.fontSize || fontSizeFor(cue.text)),
    '--color',
    cue.color || '#FFFFFF',
    '--align',
    '1',
    '--x',
    String(cue.x ?? 0),
    '--y',
    String(cue.y ?? 0.62),
    '--track-name',
    cue.track || 'Palabras importantes'
  ]);

  optionalCapcut('text-style', [
    draftPath,
    response.segment_id,
    '--shadow',
    '--shadow-alpha',
    '0.72',
    '--shadow-angle',
    '55',
    '--shadow-color',
    '#123A50',
    '--shadow-distance',
    '8',
    '--shadow-smoothing',
    '4',
    '--border-width',
    '6',
    '--border-color',
    '#FFFFFF',
    '--border-alpha',
    '1',
    '--bg-color',
    cue.bg || '#FFFFFF',
    '--bg-alpha',
    '0.34',
    '--bg-style',
    '1',
    '--bg-round-radius',
    '0.32'
  ]);
  optionalCapcut('text-anim', [
    draftPath,
    response.segment_id,
    '--intro',
    'fade-in',
    '--outro',
    'fade-out',
    '--intro-duration',
    '0.2',
    '--outro-duration',
    '0.22'
  ]);

  return { ...response, ...cue, start, duration };
}

function lyricCues() {
  return [
    cue('HOLA', 19.72, 21.18, 0, 0.64, '#40CFFF'),
    cue('GRACIAS', 23.1, 24.18, 0, 0.64, '#FF9BD2'),
    cue('HOLA', 29.02, 30.48, 0, 0.64, '#40CFFF'),
    cue('GRACIAS', 32.05, 33.18, 0, 0.64, '#FF9BD2')
  ];
}

function cue(text, start, end, x, y, color, fontSize) {
  return {
    text,
    start,
    end,
    duration: Math.max(0.35, end - start),
    x,
    y,
    color,
    fontSize
  };
}

function buildCalmSceneList(scenes) {
  const firstLoop = [0, 1, 2, 4, 5, 6, 8, 9, 10, 14];
  const secondLoop = [15, 16, 17, 19, 20, 21, 23, 24, 25, 29];
  return [...firstLoop, ...secondLoop].map((index) => scenes[index]).filter(Boolean);
}

function magicEffectCues() {
  const base = [
    [19.72, 1.46],
    [23.1, 1.08],
    [29.02, 1.46],
    [32.05, 1.13]
  ];
  return [
    ...base,
    ...base.map(([start, duration]) => [start + songDuration, duration])
  ];
}

function fontSizeFor(text) {
  if (text.length > 13) return 34;
  if (text.length > 9) return 38;
  return 43;
}

async function finalizeDraft(summary) {
  const content = JSON.parse(await readFile(draftContentPath, 'utf8'));
  content.id = mainTimelineId;
  content.name = displayName;
  content.duration = Math.round(totalDuration * 1_000_000);
  content.update_time = Date.now() * 1000;
  content.canvas_config = {
    ratio: 'original',
    width: 1920,
    height: 1080,
    background: null
  };
  await writeJson(draftContentPath, content);
  await writeJson(`${draftPath}/draft_info.json`, {
    id: draftId,
    name: displayName,
    duration: content.duration,
    fps: 30,
    canvas_config: content.canvas_config,
    platform: content.platform,
    extra_info: content.extra_info
  });

  await mkdir(`${timelineDir}/${mainTimelineId}`, { recursive: true });
  await writeJson(`${timelineDir}/project.json`, {
    config: {
      color_space: -1,
      render_index_track_mode_on: false,
      use_float_render: false
    },
    create_time: Date.now() * 1000,
    id: draftId,
    main_timeline_id: mainTimelineId,
    timelines: [
      {
        create_time: Date.now() * 1000,
        id: mainTimelineId,
        is_marked_delete: false,
        name: 'Linea de tiempo 01',
        update_time: Date.now() * 1000
      }
    ],
    update_time: Date.now() * 1000,
    version: 0
  });
  await writeJson(`${timelineDir}/${mainTimelineId}/draft_content.json`, content);
  await writeJson(`${timelineDir}/${mainTimelineId}/draft_info.json`, content);

  await createDraftCover();
  await writeDraftMeta(content, summary);
  await updateRootMeta(content);
}

async function createDraftCover() {
  const coverPath = `${draftPath}/draft_cover.jpg`;
  const firstImage = projectPath(projectDir, config.scenes[0].image);
  const result = spawnSync(ffmpegPath, [
    '-y',
    '-hide_banner',
    '-i',
    firstImage,
    '-vf',
    'scale=640:360:force_original_aspect_ratio=increase,crop=640:360',
    '-frames:v',
    '1',
    coverPath
  ], { encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(`No pude crear draft_cover.jpg: ${result.stderr || result.stdout}`);
  }
}

async function writeDraftMeta(content, summary) {
  const meta = JSON.parse(await readFile(metaTemplatePath, 'utf8'));
  const nowUs = Date.now() * 1000;
  meta.draft_fold_path = normalizePath(draftPath);
  meta.draft_id = draftId;
  meta.draft_name = displayName;
  meta.draft_root_path = capcutRoot.replaceAll('/', '\\');
  meta.tm_duration = content.duration;
  meta.tm_draft_create = nowUs;
  meta.tm_draft_modified = nowUs;
  meta.draft_materials = buildDraftMaterials(summary, nowUs);
  await writeJson(`${draftPath}/draft_meta_info.json`, meta);
}

async function updateRootMeta(content) {
  const root = JSON.parse(await readFile(rootMetaPath, 'utf8'));
  const nowUs = Date.now() * 1000;
  const foldPath = normalizePath(draftPath);
  const entryTemplate = root.all_draft_store?.[0] || {};
  const entry = {
    ...entryTemplate,
    draft_cover: `${foldPath}\\draft_cover.jpg`,
    draft_fold_path: foldPath,
    draft_id: draftId,
    draft_is_ai_shorts: false,
    draft_is_cloud_temp_draft: false,
    draft_is_invisible: false,
    draft_is_web_article_video: false,
    draft_json_file: `${foldPath}\\draft_content.json`,
    draft_name: displayName,
    draft_root_path: capcutRoot.replaceAll('/', '\\'),
    draft_timeline_materials_size: 0,
    draft_type: '',
    streaming_edit_draft_ready: true,
    tm_draft_create: nowUs,
    tm_draft_modified: nowUs,
    tm_duration: content.duration
  };
  root.all_draft_store = (root.all_draft_store || []).filter((item) => item.draft_fold_path !== foldPath && item.draft_name !== displayName);
  root.all_draft_store.push(entry);
  root.draft_ids = root.all_draft_store.length;
  root.root_path = capcutRoot;
  await writeJson(rootMetaPath, root);
}

function buildDraftMaterials(summary, nowUs) {
  const photoItems = summary.videoSegments.map((item) => materialMeta({
    id: item.material_id,
    pathValue: projectPath(projectDir, item.scene.image),
    duration: Math.round(item.duration * 1_000_000),
    width: 1920,
    height: 1080,
    metetype: 'photo',
    nowUs
  }));
  const outroItem = materialMeta({
    id: summary.outro.material_id,
    pathValue: path.resolve(repoDir, outroPath),
    duration: Math.round(outroDuration * 1_000_000),
    width: 1920,
    height: 1080,
    metetype: 'video',
    nowUs
  });
  const audioItems = summary.audioSegments.map((item, index) => materialMeta({
    id: item.material_id,
    pathValue: path.resolve(repoDir, audioPath),
    duration: Math.round(songDuration * 1_000_000),
    width: 0,
    height: 0,
    metetype: 'audio',
    nowUs: nowUs + index
  }));

  return [
    { type: 0, value: [...photoItems, outroItem] },
    { type: 1, value: audioItems },
    { type: 2, value: [] },
    { type: 3, value: [] },
    { type: 6, value: [] },
    { type: 7, value: [] }
  ];
}

function materialMeta({ id, pathValue, duration, width, height, metetype, nowUs }) {
  return {
    ai_group_type: '',
    create_time: Math.floor(nowUs / 1_000_000),
    duration,
    enter_from: 0,
    extra_info: path.basename(pathValue),
    file_Path: normalizePath(pathValue),
    height,
    id,
    import_time: Math.floor(nowUs / 1_000_000),
    import_time_ms: Math.floor(nowUs / 1000),
    item_source: 1,
    md5: '',
    metetype,
    roughcut_time_range: {
      duration,
      start: 0
    },
    sub_time_range: {
      duration: -1,
      start: -1
    },
    type: metetype === 'audio' ? 1 : 0,
    width
  };
}

async function writeEditPlan({ videoSegments, textSegments }) {
  const docDir = path.resolve(projectDir, '01_documentos');
  await ensureDir(docDir);
  const lines = [
    '# Edicion CapCut profesional - Dinocho Palabras Magicas',
    '',
    `Borrador CapCut: ${normalizePath(draftPath)}`,
    `Duracion musica: ${musicDuration.toFixed(3)}s (2 vueltas de ${songDuration.toFixed(3)}s)`,
    `Duracion final con outro: ${totalDuration.toFixed(3)}s`,
    '',
    '## Criterio del canal',
    '',
    '- Dinocho queda como centro emocional: tierno, seguro y alegre.',
    '- Solo HOLA y GRACIAS aparecen como palabras magicas en pantalla.',
    '- Las palabras aparecen como golpes breves de atencion, no como subtitulos largos.',
    '- Efectos suaves solo cuando suenan HOLA y GRACIAS para no saturar a ninos.',
    '- Outro aprobado del canal agregado al final.',
    '',
    '## Escenas',
    '',
    ...videoSegments.map((item, index) => `${index + 1}. ${secondsLabel(item.start)}-${secondsLabel(item.start + item.duration)} ${path.basename(item.scene.image)} - ${item.scene.note || ''}`),
    '',
    '## Palabras sincronizadas',
    '',
    ...textSegments.map((item) => `- ${secondsLabel(item.start)}-${secondsLabel(item.start + item.duration)} ${item.text}`)
  ];
  await writeFile(path.join(docDir, 'capcut_profesional_timing.md'), `${lines.join('\n')}\n`, 'utf8');
}

function runCapcut(command, args) {
  const result = spawnSync(process.execPath, [cliPath, command, ...args.map(String)], {
    cwd: repoDir,
    encoding: 'utf8'
  });
  if (result.status !== 0) {
    throw new Error(`capcut ${command} fallo:\n${result.stdout}\n${result.stderr}`);
  }
  try {
    return JSON.parse(result.stdout.trim());
  } catch {
    return { ok: true, output: result.stdout.trim() };
  }
}

function optionalCapcut(command, args) {
  try {
    return runCapcut(command, args);
  } catch (error) {
    console.warn(`[opcional omitido] ${command}: ${error.message.split('\n')[0]}`);
    return null;
  }
}

async function safeRemove(targetPath) {
  const normalizedTarget = path.resolve(targetPath);
  const normalizedDraft = path.resolve(draftPath);
  if (!normalizedTarget.startsWith(normalizedDraft) || normalizedTarget === normalizedDraft) {
    throw new Error(`Ruta insegura para borrar: ${targetPath}`);
  }
  await rm(normalizedTarget, { recursive: true, force: true });
}

async function writeJson(filePath, value) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, JSON.stringify(value), 'utf8');
}

function normalizePath(value) {
  return path.resolve(value).replaceAll('\\', '/');
}

function relativeToRepo(value) {
  return path.relative(repoDir, value).replaceAll('\\', '/');
}

function round(value) {
  return Number(value.toFixed(3));
}

function secondsLabel(value) {
  return `${value.toFixed(2)}s`;
}
