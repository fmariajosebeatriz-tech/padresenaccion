import { existsSync } from 'node:fs';
import { cp, mkdir, readFile, rm, stat, writeFile } from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { createCanvas, loadImage, registerFont } from 'canvas';
import ffmpegPath from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';
import {
  ensureDir,
  loadProject,
  parseArgs,
  projectPath,
  ROOT_DIR,
  seconds
} from './config.mjs';

const args = parseArgs();
const { config, projectDir } = await loadProject(args.project || 'Videos/Dinocho_Palabras_Magicas');
const repoDir = ROOT_DIR;
const sourceVideo = projectPath(projectDir, args.source || config.finalOutput || config.output);
const endcardVideo = path.join(repoDir, 'Canal', '01_branding', 'shorts', 'shorts_endcard_logo_suscribete_4s.mp4');
const capcutRoot = 'C:/Users/user/AppData/Local/CapCut/User Data/Projects/com.lveditor.draft';
const capcutTemplateDraft = `${capcutRoot}/0604`;
const capcutCliPath = path.resolve(repoDir, 'tmp/package/dist/index.js');

const shortsDir = path.join(projectDir, '05_shorts');
const renderDir = path.join(shortsDir, 'render');
const previewDir = path.join(shortsDir, 'previews');
const tmpDir = path.join(shortsDir, 'tmp', 'palabras_magicas_shorts');
const overlayDir = path.join(tmpDir, 'overlays');
const thumbnailDir = path.join(projectDir, '03_assets', 'miniaturas');

const format = {
  width: 1080,
  height: 1920,
  fps: 30,
  crf: String(args.crf || 18),
  audioBitrate: '192k'
};

const capcutFont = 'C:/Users/user/AppData/Local/CapCut/Apps/8.7.0.3685/Resources/Font/SystemFont/CapCutSansText-Bold.otf';
const playfulFont = 'C:/Windows/Fonts/comicbd.ttf';
if (existsSync(capcutFont)) registerFont(capcutFont, { family: 'CapCut Sans' });
if (existsSync(playfulFont)) registerFont(playfulFont, { family: 'Playful Letters' });

if (!existsSync(sourceVideo)) {
  throw new Error(`No encontre el video fuente: ${sourceVideo}`);
}
if (!existsSync(endcardVideo)) {
  throw new Error(`No encontre la placa final de Shorts: ${endcardVideo}`);
}

await Promise.all([
  ensureDir(renderDir),
  ensureDir(previewDir),
  ensureDir(tmpDir),
  ensureDir(overlayDir),
  ensureDir(thumbnailDir)
]);

const shorts = buildShorts();
const endcardDuration = await probeDuration(endcardVideo);
const results = [];

for (const short of shorts) {
  const outputPath = path.join(renderDir, short.output);
  const mainPath = path.join(tmpDir, `${short.id}_main.mp4`);
  const previewPath = path.join(previewDir, `${short.id}.jpg`);
  const thumbnailPath = path.join(thumbnailDir, short.thumbnail);
  const metadataPath = path.join(shortsDir, `${short.id}.config.json`);
  const overlays = await createOverlaySet(short);

  await renderMainSegment({ short, overlays, outputPath: mainPath });
  await concatWithEndcard({ mainPath, outputPath });
  await renderStill(outputPath, previewPath, 1.1);
  await writeThumbnail(short, thumbnailPath);

  const mediaDuration = await probeDuration(outputPath);
  await writeShortConfig({ short, outputPath, thumbnailPath, mediaDuration, metadataPath });

  let capcutDraft = null;
  if (!args['skip-capcut']) {
    capcutDraft = await createCapCutDraft({ short, outputPath, duration: mediaDuration });
  }

  results.push({
    id: short.id,
    title: short.title,
    output: relativeToRoot(outputPath),
    preview: relativeToRoot(previewPath),
    thumbnail: relativeToRoot(thumbnailPath),
    metadata: relativeToRoot(metadataPath),
    capcutDraft,
    durationSeconds: seconds(mediaDuration),
    contentStartSeconds: short.start,
    contentDurationSeconds: short.contentDuration,
    bytes: (await stat(outputPath)).size
  });
}

await writePack(results);
await writePreviewSheet(results);

const manifest = {
  generatedAt: new Date().toISOString(),
  project: relativeToRoot(projectDir),
  sourceVideo: relativeToRoot(sourceVideo),
  endcard: relativeToRoot(endcardVideo),
  endcardDurationSeconds: seconds(endcardDuration),
  format: {
    width: format.width,
    height: format.height,
    fps: format.fps,
    aspect: '9:16'
  },
  capcut: {
    enabled: !args['skip-capcut'],
    root: capcutRoot,
    cli: existsSync(capcutCliPath) ? relativeToRoot(capcutCliPath) : null
  },
  results
};

await writeJson(path.join(shortsDir, 'render_manifest_palabras_magicas.json'), manifest);
console.log(JSON.stringify(manifest, null, 2));

function buildShorts() {
  return [
    {
      id: 'short_01_hola',
      slug: 'dinocho-short-hola',
      start: 28.2,
      contentDuration: 14.8,
      image: '03_assets/imagenes_shorts_9x16/short_01_hola_vertical.png',
      output: 'short_01_hola_palabra_magica.mp4',
      thumbnail: 'miniatura_short_01_hola_palabra_magica.jpg',
      thumbnailScene: '03_assets/imagenes_shorts_9x16/short_01_hola_vertical.png',
      title: 'Hola, hola con Dinocho | Palabras Mágicas #Shorts',
      hook: 'HOLA',
      subhook: 'canta con Dinocho',
      hookColor: '#40cfff',
      accentColor: '#f7d95d',
      description:
        'Dinocho canta una palabra mágica muy fácil de repetir: hola.\n\nUn Short infantil alegre para practicar saludos y buenos modales jugando.\n\nSuscríbete a Padres en Acción para más canciones infantiles, cuentos y aventuras para crecer jugando.\n\n#Shorts #Dinocho #HolaYGracias #CancionesInfantiles #PalabrasMagicas',
      tags: [
        'shorts',
        'Dinocho',
        'hola para niños',
        'palabras mágicas',
        'buenos modales para niños',
        'canciones infantiles',
        'canción infantil',
        'videos para niños',
        'Padres en Acción'
      ],
      wordPops: [
        line('HOLA, HOLA', 0.45, 2.1, '#40cfff', -0.02),
        line('BUEN DÍA', 2.25, 3.95, '#76d76c', 0.04),
        line('GRACIAS', 3.75, 5.45, '#ff9bd2', -0.03),
        line('PALABRAS MÁGICAS', 10.3, 13.35, '#ff8c2f', 0)
      ],
      idea: 'Gancho de saludo: mejor parte del coro con letra grande y nueva imagen vertical completa.'
    },
    {
      id: 'short_02_gracias',
      slug: 'dinocho-short-gracias',
      start: 31.6,
      contentDuration: 13.8,
      image: '03_assets/imagenes_shorts_9x16/short_02_gracias_vertical.png',
      output: 'short_02_gracias_palabra_magica.mp4',
      thumbnail: 'miniatura_short_02_gracias_palabra_magica.jpg',
      thumbnailScene: '03_assets/imagenes_shorts_9x16/short_02_gracias_vertical.png',
      title: 'Gracias con Dinocho | Palabras Mágicas #Shorts',
      hook: 'GRACIAS',
      subhook: 'palabra amable',
      hookColor: '#ff9bd2',
      accentColor: '#88df89',
      description:
        'Dinocho descubre que decir gracias hace que el día se sienta más amable.\n\nUn Short infantil para practicar buenos modales con música, ternura y juego.\n\nSuscríbete a Padres en Acción para más canciones infantiles, cuentos y aventuras para crecer jugando.\n\n#Shorts #Dinocho #Gracias #CancionesInfantiles #BuenosModales',
      tags: [
        'shorts',
        'Dinocho',
        'gracias para niños',
        'palabras mágicas',
        'buenos modales infantiles',
        'canciones infantiles',
        'educación emocional',
        'videos para niños',
        'Padres en Acción'
      ],
      wordPops: [
        line('GRACIAS', 0.25, 1.75, '#ff9bd2', -0.02),
        line('HACE BRILLAR', 4.35, 6.65, '#ff8c2f', 0.03),
        line('DINOCHO CANTA', 7.05, 9.4, '#76d76c', -0.02),
        line('PALABRAS MÁGICAS', 9.55, 12.85, '#ff9bd2', 0)
      ],
      idea: 'Momento de gratitud: imagen nueva vertical y letra enfocada en gracias, brillar y palabras mágicas.'
    },
    {
      id: 'short_03_hola_gracias',
      slug: 'dinocho-short-hola-y-gracias',
      start: 68.6,
      contentDuration: 18.45,
      image: '03_assets/imagenes_shorts_9x16/short_03_hola_gracias_vertical.png',
      output: 'short_03_hola_y_gracias.mp4',
      thumbnail: 'miniatura_short_03_hola_y_gracias.jpg',
      thumbnailScene: '03_assets/imagenes_shorts_9x16/short_03_hola_gracias_vertical.png',
      title: 'Hola y gracias | Canción Infantil con Dinocho #Shorts',
      hook: 'HOLA + GRACIAS',
      subhook: 'palabras mágicas',
      hookColor: '#53d5ff',
      accentColor: '#ff9bd2',
      description:
        'Hola y gracias se vuelven una canción alegre con Dinocho.\n\nUn Short infantil para repetir palabras amables y aprender buenos modales jugando.\n\nSuscríbete a Padres en Acción para más canciones infantiles, cuentos y aventuras para crecer jugando.\n\n#Shorts #Dinocho #HolaYGracias #CancionesInfantiles #PalabrasMagicas',
      tags: [
        'shorts',
        'Dinocho',
        'hola y gracias',
        'palabras mágicas',
        'canciones infantiles',
        'buenos modales para niños',
        'videos educativos para niños',
        'Padres en Acción'
      ],
      wordPops: [
        line('TODOS QUIEREN CANTAR', 0.45, 2.95, '#ff8c2f', 0),
        line('HOLA, HOLA', 3.15, 5.05, '#40cfff', -0.02),
        line('GRACIAS', 6.15, 7.75, '#ff9bd2', 0.04),
        line('DINOCHO CANTA', 11.9, 14.1, '#76d76c', -0.02),
        line('PALABRAS MÁGICAS', 14.15, 17.15, '#ff8c2f', 0)
      ],
      idea: 'Coro final: mejor parte de repetición con letra grande y nueva imagen vertical de grupo.'
    }
  ];
}

function line(text, start, end, color, xShift = 0) {
  return {
    text,
    start,
    end,
    color,
    xShift,
    relative: true
  };
}

async function createOverlaySet(short) {
  const dir = path.join(overlayDir, short.id);
  await ensureDir(dir);
  const hook = await createSticker({
    filePath: path.join(dir, 'hook.png'),
    label: short.hook,
    sublabel: short.subhook,
    fillColor: short.hookColor,
    accentColor: short.accentColor,
    fontSize: short.hook.length > 10 ? 58 : 74,
    width: 860
  });

  const words = [];
  for (const [index, pop] of short.wordPops.entries()) {
    const stickerWidth = Math.min(980, Math.max(560, pop.text.length * 48));
    const stickerFont = pop.text.length > 16 ? 50 : pop.text.length > 10 ? 58 : pop.text.length > 7 ? 68 : 76;
    words.push({
      ...pop,
      asset: await createSticker({
        filePath: path.join(dir, `word_${index + 1}.png`),
        label: pop.text,
        fillColor: pop.color,
        accentColor: '#fff2a8',
        fontSize: stickerFont,
        width: stickerWidth
      })
    });
  }

  return { hook, words };
}

async function createSticker({ filePath, label, sublabel = '', fillColor, accentColor, fontSize, width }) {
  const height = sublabel ? 190 : 150;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);

  ctx.save();
  ctx.shadowColor = 'rgba(33, 54, 72, 0.25)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  roundRect(ctx, 16, 16, width - 32, height - 32, 44);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.93)';
  ctx.fill();
  ctx.restore();

  const gradient = ctx.createLinearGradient(28, 22, width - 28, height - 22);
  gradient.addColorStop(0, fillColor);
  gradient.addColorStop(0.56, '#ffffff');
  gradient.addColorStop(1, accentColor);
  roundRect(ctx, 30, 30, width - 60, height - 60, 34);
  ctx.fillStyle = gradient;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.font = `900 ${fontSize}px "Playful Letters", "CapCut Sans", Arial, sans-serif`;
  const y = sublabel ? 78 : height / 2 + 4;
  ctx.lineWidth = 12;
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.98)';
  ctx.strokeText(label, width / 2, y);
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(31, 78, 100, 0.44)';
  ctx.strokeText(label, width / 2, y);
  ctx.fillStyle = fillColor;
  ctx.fillText(label, width / 2, y);

  if (sublabel) {
    ctx.font = '800 34px "CapCut Sans", Arial, sans-serif';
    ctx.lineWidth = 7;
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.strokeText(sublabel.toUpperCase(), width / 2, 135);
    ctx.fillStyle = '#2e5a64';
    ctx.fillText(sublabel.toUpperCase(), width / 2, 135);
  }

  drawStar(ctx, 78, 54, 24, '#fff28a');
  drawStar(ctx, width - 88, height - 58, 20, '#ffffff');
  await writeFile(filePath, canvas.toBuffer('image/png'));
  return { path: filePath, width, height };
}

async function renderMainSegment({ short, overlays, outputPath }) {
  const imagePath = projectPath(projectDir, short.image);
  if (!existsSync(imagePath)) {
    throw new Error(`No encontre la imagen vertical del Short: ${imagePath}`);
  }

  const ffmpegArgs = [
    '-y',
    '-hide_banner',
    '-ss',
    String(short.start),
    '-t',
    String(short.contentDuration),
    '-i',
    sourceVideo,
    '-loop',
    '1',
    '-t',
    String(short.contentDuration),
    '-i',
    imagePath,
    '-loop',
    '1',
    '-t',
    '2.75',
    '-i',
    overlays.hook.path
  ];

  const overlayEvents = [
    {
      asset: overlays.hook,
      inputIndex: 2,
      start: 0.25,
      duration: 2.75,
      x: Math.round((format.width - overlays.hook.width) / 2),
      y: 136
    }
  ];

  overlays.words.forEach((item, index) => {
    const relativeStart = item.relative ? item.start : item.start - short.start;
    const duration = Math.max(0.72, item.end - item.start + 0.18);
    if (relativeStart < -0.2 || relativeStart > short.contentDuration - 0.2) return;
    ffmpegArgs.push('-loop', '1', '-t', String(duration), '-i', item.asset.path);
    overlayEvents.push({
      asset: item.asset,
      inputIndex: 3 + index,
      start: Math.max(0, relativeStart - 0.08),
      duration,
      x: Math.round((format.width - item.asset.width) / 2 + item.xShift * format.width),
      y: 1235
    });
  });

  const filters = [
    '[1:v]split=2[bg][fg]',
    '[bg]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=23,eq=brightness=-0.08:saturation=1.13[bgv]',
    '[fg]scale=1080:1920:force_original_aspect_ratio=decrease[fgv]',
    '[bgv][fgv]overlay=(W-w)/2:(H-h)/2,setsar=1,format=yuv420p[v0]',
    `[0:a]aresample=48000,afade=t=in:st=0:d=0.14,afade=t=out:st=${seconds(Math.max(0, short.contentDuration - 0.45))}:d=0.45[aout]`
  ];

  overlayEvents.forEach((event, index) => {
    const fade = Math.min(0.22, event.duration / 3);
    const fadeOutStart = seconds(Math.max(0.01, event.duration - fade));
    const overlayLabel = `ov${index}`;
    const outputLabel = `v${index + 1}`;
    filters.push(
      `[${event.inputIndex}:v]format=rgba,` +
      `fade=t=in:st=0:d=${seconds(fade)}:alpha=1,` +
      `fade=t=out:st=${fadeOutStart}:d=${seconds(fade)}:alpha=1,` +
      `setpts=PTS-STARTPTS+${seconds(event.start)}/TB[${overlayLabel}]`
    );
    filters.push(
      `[v${index}][${overlayLabel}]overlay=x=${event.x}:y=${event.y}:format=auto:eof_action=pass[${outputLabel}]`
    );
  });

  filters.push(`[v${overlayEvents.length}]format=yuv420p[vout]`);

  ffmpegArgs.push(
    '-filter_complex',
    filters.join(';'),
    '-map',
    '[vout]',
    '-map',
    '[aout]',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    format.crf,
    '-r',
    String(format.fps),
    '-c:a',
    'aac',
    '-b:a',
    format.audioBitrate,
    '-ar',
    '48000',
    '-movflags',
    '+faststart',
    outputPath
  );

  await run(ffmpegPath, ffmpegArgs);
}

async function concatWithEndcard({ mainPath, outputPath }) {
  await run(ffmpegPath, [
    '-y',
    '-hide_banner',
    '-i',
    mainPath,
    '-i',
    endcardVideo,
    '-filter_complex',
    [
      `[0:v]scale=${format.width}:${format.height},setsar=1,fps=${format.fps},format=yuv420p[v0]`,
      `[1:v]scale=${format.width}:${format.height},setsar=1,fps=${format.fps},format=yuv420p[v1]`,
      '[0:a]aresample=48000[a0]',
      '[1:a]aresample=48000[a1]',
      '[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]'
    ].join(';'),
    '-map',
    '[v]',
    '-map',
    '[a]',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    format.crf,
    '-r',
    String(format.fps),
    '-c:a',
    'aac',
    '-b:a',
    format.audioBitrate,
    '-ar',
    '48000',
    '-movflags',
    '+faststart',
    outputPath
  ]);
}

async function renderStill(videoPath, outputPath, at) {
  await run(ffmpegPath, [
    '-y',
    '-hide_banner',
    '-ss',
    String(at),
    '-i',
    videoPath,
    '-frames:v',
    '1',
    '-update',
    '1',
    '-q:v',
    '2',
    outputPath
  ]);
}

async function writeThumbnail(short, outputPath) {
  const scenePath = projectPath(projectDir, short.thumbnailScene);
  const scene = await loadImage(scenePath);
  const canvas = createCanvas(1280, 720);
  const ctx = canvas.getContext('2d');

  drawCover(ctx, scene, 1280, 720);
  const shade = ctx.createLinearGradient(0, 0, 1280, 720);
  shade.addColorStop(0, 'rgba(255, 245, 210, 0.04)');
  shade.addColorStop(0.52, 'rgba(255,255,255,0.00)');
  shade.addColorStop(1, 'rgba(24, 45, 58, 0.28)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, 1280, 720);

  ctx.save();
  ctx.shadowColor = 'rgba(20, 36, 48, 0.30)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 9;
  roundRect(ctx, 42, 34, 560, 162, 38);
  ctx.fillStyle = 'rgba(255, 250, 235, 0.94)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.lineWidth = 7;
  ctx.strokeStyle = '#ffffff';
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = fitFont(ctx, short.hook, 58, 470);
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText(short.hook, 76, 92);
  ctx.fillStyle = short.hookColor;
  ctx.fillText(short.hook, 76, 92);
  ctx.font = fitFont(ctx, short.subhook.toUpperCase(), 36, 490);
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#ffffff';
  ctx.strokeText(short.subhook.toUpperCase(), 76, 153);
  ctx.fillStyle = '#2e5a64';
  ctx.fillText(short.subhook.toUpperCase(), 76, 153);
  ctx.restore();

  drawStar(ctx, 650, 94, 32, '#fff28a');
  drawStar(ctx, 1170, 586, 36, '#ffffff');
  drawStar(ctx, 104, 612, 28, short.accentColor);

  let quality = 0.92;
  let buffer = canvas.toBuffer('image/jpeg', { quality, progressive: true, chromaSubsampling: false });
  while (buffer.length > 1_900_000 && quality > 0.74) {
    quality -= 0.04;
    buffer = canvas.toBuffer('image/jpeg', { quality, progressive: true, chromaSubsampling: false });
  }
  await writeFile(outputPath, buffer);
}

async function writeShortConfig({ short, outputPath, thumbnailPath, mediaDuration, metadataPath }) {
  await writeJson(metadataPath, {
    slug: short.slug,
    title: short.title,
    description: short.description,
    tags: short.tags,
    categoryId: config.categoryId || '27',
    privacyStatus: 'private',
    madeForKids: true,
    language: config.language || 'es',
    thumbnail: relativeToProject(thumbnailPath),
    output: relativeToProject(outputPath),
    source: relativeToProject(sourceVideo),
    image: short.image,
    durationSeconds: seconds(mediaDuration),
    format: {
      width: format.width,
      height: format.height,
      fps: format.fps,
      aspect: '9:16'
    },
    channelOutro: {
      enabled: true,
      video: relativeToRoot(endcardVideo),
      note: 'Cierre vertical estándar de Shorts; no usa el outro 16:9 del video largo.'
    },
    shortTiming: {
      startSeconds: short.start,
      contentDurationSeconds: short.contentDuration,
      endcardDurationSeconds: seconds(endcardDuration),
      idea: short.idea
    }
  });
}

async function createCapCutDraft({ short, outputPath, duration }) {
  if (!existsSync(capcutCliPath)) {
    return { status: 'skipped', reason: `No encontre capcut-cli en ${capcutCliPath}` };
  }

  const required = [
    `${capcutTemplateDraft}/draft_content.json.bak`,
    `${capcutTemplateDraft}/draft_content.json`,
    `${capcutTemplateDraft}/draft_meta_info.json`,
    `${capcutRoot}/root_meta_info.json`
  ];
  const missing = required.find((filePath) => !existsSync(filePath));
  if (missing) {
    return { status: 'skipped', reason: `No encontre plantilla local de CapCut: ${missing}` };
  }

  const draftName = `Dinocho_Palabras_Magicas_${short.id}`;
  const displayName = `Dinocho Palabras Magicas ${short.id.replaceAll('_', ' ')}`;
  const draftPath = `${capcutRoot}/${draftName}`;
  const draftContentPath = `${draftPath}/draft_content.json`;
  const timelineId = randomUUID().toUpperCase();
  const draftId = randomUUID().toUpperCase();
  const nowUs = Date.now() * 1000;

  await mkdir(draftPath, { recursive: true });
  await safeRemove(`${draftPath}/assets`, draftPath);
  await safeRemove(`${draftPath}/Timelines`, draftPath);
  await safeRemove(`${draftPath}/Resources`, draftPath);
  await safeRemove(`${draftPath}/adjust_mask`, draftPath);
  await safeRemove(`${draftPath}/common_attachment`, draftPath);
  await safeRemove(`${draftPath}/matting`, draftPath);
  await safeRemove(`${draftPath}/qr_upload`, draftPath);
  await safeRemove(`${draftPath}/smart_crop`, draftPath);
  await safeRemove(`${draftPath}/subdraft`, draftPath);

  const emptyDraft = JSON.parse(await readFile(`${capcutTemplateDraft}/draft_content.json.bak`, 'utf8'));
  const currentDraft = JSON.parse(await readFile(`${capcutTemplateDraft}/draft_content.json`, 'utf8'));
  emptyDraft.id = timelineId;
  emptyDraft.name = displayName;
  emptyDraft.duration = 0;
  emptyDraft.create_time = nowUs;
  emptyDraft.update_time = nowUs;
  emptyDraft.canvas_config = {
    ratio: 'original',
    width: format.width,
    height: format.height,
    background: null
  };
  emptyDraft.platform = currentDraft.platform || emptyDraft.platform;
  emptyDraft.last_modified_platform = currentDraft.last_modified_platform || emptyDraft.platform;
  emptyDraft.extra_info = {
    ...(emptyDraft.extra_info || {}),
    created_via: 'codex_capcut_shorts',
    channel: 'Padres en Accion',
    project: 'Dinocho Palabras Magicas',
    short: short.id
  };
  emptyDraft.draft_type = 'video';
  emptyDraft.render_index_track_mode_on = true;

  await writeJson(draftContentPath, emptyDraft);
  await writeJson(`${draftPath}/draft_info.json`, {
    id: draftId,
    name: displayName,
    duration: 0,
    fps: format.fps,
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
    const source = `${capcutTemplateDraft}/${fileName}`;
    if (existsSync(source)) await cp(source, `${draftPath}/${fileName}`, { force: true });
  }

  const clip = runCapcut('add-video', [
    draftPath,
    relativeToRoot(outputPath),
    '0',
    seconds(duration),
    '--track-name',
    'Short final 9x16'
  ]);

  const content = JSON.parse(await readFile(draftContentPath, 'utf8'));
  content.id = timelineId;
  content.name = displayName;
  content.duration = Math.round(duration * 1_000_000);
  content.update_time = nowUs;
  content.canvas_config = {
    ratio: 'original',
    width: format.width,
    height: format.height,
    background: null
  };
  await writeJson(draftContentPath, content);
  await writeJson(`${draftPath}/draft_info.json`, {
    id: draftId,
    name: displayName,
    duration: content.duration,
    fps: format.fps,
    canvas_config: content.canvas_config,
    platform: content.platform,
    extra_info: content.extra_info
  });

  const timelineDir = `${draftPath}/Timelines`;
  await mkdir(`${timelineDir}/${timelineId}`, { recursive: true });
  await writeJson(`${timelineDir}/project.json`, {
    config: {
      color_space: -1,
      render_index_track_mode_on: false,
      use_float_render: false
    },
    create_time: nowUs,
    id: draftId,
    main_timeline_id: timelineId,
    timelines: [
      {
        create_time: nowUs,
        id: timelineId,
        is_marked_delete: false,
        name: 'Linea de tiempo 01',
        update_time: nowUs
      }
    ],
    update_time: nowUs,
    version: 0
  });
  await writeJson(`${timelineDir}/${timelineId}/draft_content.json`, content);
  await writeJson(`${timelineDir}/${timelineId}/draft_info.json`, content);

  await createDraftCover({ draftPath, outputPath });
  await writeDraftMeta({ draftPath, draftId, displayName, content, clip, outputPath, duration, nowUs });
  await updateRootMeta({ draftPath, draftId, displayName, content, nowUs });

  return {
    status: 'created',
    name: displayName,
    path: normalizePath(draftPath)
  };
}

async function createDraftCover({ draftPath, outputPath }) {
  await run(ffmpegPath, [
    '-y',
    '-hide_banner',
    '-ss',
    '1',
    '-i',
    outputPath,
    '-vf',
    'scale=360:640:force_original_aspect_ratio=increase,crop=360:640',
    '-frames:v',
    '1',
    `${draftPath}/draft_cover.jpg`
  ]);
}

async function writeDraftMeta({ draftPath, draftId, displayName, content, clip, outputPath, duration, nowUs }) {
  const meta = JSON.parse(await readFile(`${capcutTemplateDraft}/draft_meta_info.json`, 'utf8'));
  const foldPath = normalizePath(draftPath);
  meta.draft_fold_path = foldPath;
  meta.draft_id = draftId;
  meta.draft_name = displayName;
  meta.draft_root_path = capcutRoot.replaceAll('/', '\\');
  meta.tm_duration = content.duration;
  meta.tm_draft_create = nowUs;
  meta.tm_draft_modified = nowUs;
  meta.draft_materials = [
    {
      type: 0,
      value: [
        {
          ai_group_type: '',
          create_time: Math.floor(nowUs / 1_000_000),
          duration: Math.round(duration * 1_000_000),
          enter_from: 0,
          extra_info: path.basename(outputPath),
          file_Path: normalizePath(outputPath),
          height: format.height,
          id: clip.material_id,
          import_time: Math.floor(nowUs / 1_000_000),
          import_time_ms: Math.floor(nowUs / 1000),
          item_source: 1,
          md5: '',
          metetype: 'video',
          roughcut_time_range: {
            duration: Math.round(duration * 1_000_000),
            start: 0
          },
          sub_time_range: {
            duration: -1,
            start: -1
          },
          type: 0,
          width: format.width
        }
      ]
    },
    { type: 1, value: [] },
    { type: 2, value: [] },
    { type: 3, value: [] },
    { type: 6, value: [] },
    { type: 7, value: [] }
  ];
  await writeJson(`${draftPath}/draft_meta_info.json`, meta);
}

async function updateRootMeta({ draftPath, draftId, displayName, content, nowUs }) {
  const rootMetaPath = `${capcutRoot}/root_meta_info.json`;
  const root = JSON.parse(await readFile(rootMetaPath, 'utf8'));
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
  root.all_draft_store = (root.all_draft_store || []).filter(
    (item) => item.draft_fold_path !== foldPath && item.draft_name !== displayName
  );
  root.all_draft_store.push(entry);
  root.draft_ids = root.all_draft_store.length;
  root.root_path = capcutRoot;
  await writeJson(rootMetaPath, root);
}

async function writePack(results) {
  const lines = [
    '# Shorts Pack - Dinocho Palabras Magicas',
    '',
    `Fuente: \`${relativeToProject(sourceVideo)}\``,
    `Cierre vertical: \`${relativeToRoot(endcardVideo)}\``,
    '',
    'Criterio del canal:',
    '',
    '- Formato 9:16 para YouTube Shorts.',
    '- Imagenes nuevas verticales, creadas especialmente para Shorts.',
    '- Solo se refuerzan HOLA y GRACIAS como palabras magicas.',
    '- Letra de la cancion sincronizada en frases cortas tipo karaoke infantil.',
    '- La imagen principal va completa, sin recortar personajes ni accion.',
    '- Efectos breves, sin cortes agresivos ni mareo visual.',
    '- Cierre oficial vertical del canal con logo y Suscribete.',
    '',
    ...results.flatMap((item, index) => {
      const short = shorts[index];
      return [
        `## Short ${index + 1}: ${short.hook}`,
        '',
        `Archivo: \`${item.output}\``,
        `Preview: \`${item.preview}\``,
        `Miniatura: \`${item.thumbnail}\``,
        `Borrador CapCut: \`${item.capcutDraft?.path || 'Pendiente'}\``,
        `Duracion: ${item.durationSeconds}s`,
        `Titulo: ${short.title}`,
        '',
        `Idea: ${short.idea}`,
        '',
        'Descripcion:',
        '',
        short.description,
        ''
      ];
    })
  ];
  await writeFile(path.join(shortsDir, 'shorts_pack.md'), `${lines.join('\n')}\n`, 'utf8');
}

async function writePreviewSheet(results) {
  const previews = await Promise.all(
    results.map((item) => loadImage(path.resolve(repoDir, item.preview)))
  );
  const tileW = 270;
  const tileH = 480;
  const gap = 18;
  const canvas = createCanvas(previews.length * tileW + (previews.length + 1) * gap, tileH + gap * 2);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#f7fbff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  previews.forEach((image, index) => {
    const x = gap + index * (tileW + gap);
    const y = gap;
    drawCover(ctx, image, tileW, tileH, x, y);
  });
  await writeFile(path.join(previewDir, 'palabras_magicas_shorts_contact_sheet.jpg'), canvas.toBuffer('image/jpeg', { quality: 0.92 }));
}

async function probeDuration(filePath) {
  const result = spawnSync(ffprobeStatic.path, [
    '-v',
    'error',
    '-show_entries',
    'format=duration',
    '-of',
    'default=noprint_wrappers=1:nokey=1',
    filePath
  ], { encoding: 'utf8' });
  if (result.status !== 0) {
    throw new Error(`No pude leer duracion de ${filePath}: ${result.stderr || result.stdout}`);
  }
  return Number.parseFloat(result.stdout.trim());
}

function drawCover(ctx, image, width, height, x = 0, y = 0) {
  const scale = Math.max(width / image.width, height / image.height);
  const scaledWidth = image.width * scale;
  const scaledHeight = image.height * scale;
  ctx.drawImage(image, x + (width - scaledWidth) / 2, y + (height - scaledHeight) / 2, scaledWidth, scaledHeight);
}

function fitFont(ctx, text, maxSize, maxWidth) {
  let size = maxSize;
  do {
    ctx.font = `900 ${size}px "Playful Letters", "CapCut Sans", Arial, sans-serif`;
    if (ctx.measureText(text).width <= maxWidth) return ctx.font;
    size -= 2;
  } while (size > 24);
  return ctx.font;
}

function roundRect(ctx, x, y, width, height, radius) {
  const value = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + value, y);
  ctx.lineTo(x + width - value, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + value);
  ctx.lineTo(x + width, y + height - value);
  ctx.quadraticCurveTo(x + width, y + height, x + width - value, y + height);
  ctx.lineTo(x + value, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - value);
  ctx.lineTo(x, y + value);
  ctx.quadraticCurveTo(x, y, x + value, y);
  ctx.closePath();
}

function drawStar(ctx, x, y, radius, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const current = point % 2 === 0 ? radius : radius * 0.43;
    const angle = -Math.PI / 2 + point * Math.PI / 5;
    const px = Math.cos(angle) * current;
    const py = Math.sin(angle) * current;
    if (point === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function runCapcut(command, commandArgs) {
  const result = spawnSync(process.execPath, [capcutCliPath, command, ...commandArgs.map(String)], {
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

async function safeRemove(targetPath, draftPath) {
  const normalizedTarget = path.resolve(targetPath);
  const normalizedDraft = path.resolve(draftPath);
  if (!normalizedTarget.startsWith(normalizedDraft) || normalizedTarget === normalizedDraft) {
    throw new Error(`Ruta insegura para borrar: ${targetPath}`);
  }
  await rm(normalizedTarget, { recursive: true, force: true });
}

async function writeJson(filePath, value) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function relativeToRoot(filePath) {
  return path.relative(repoDir, filePath).replaceAll(path.sep, '/');
}

function relativeToProject(filePath) {
  return path.relative(projectDir, filePath).replaceAll(path.sep, '/');
}

function normalizePath(value) {
  return path.resolve(value).replaceAll('\\', '/');
}

function run(command, commandArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, {
      cwd: repoDir,
      stdio: 'inherit',
      windowsHide: true
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
        return;
      }
      reject(new Error(`${path.basename(command)} salio con codigo ${code}`));
    });
  });
}
