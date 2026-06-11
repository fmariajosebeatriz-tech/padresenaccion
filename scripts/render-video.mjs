import { existsSync } from 'node:fs';
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import ffmpegPath from 'ffmpeg-static';
import ffprobe from 'ffprobe-static';
import {
  ensureDir,
  findAudioFile,
  loadProject,
  parseArgs,
  projectPath,
  seconds
} from './config.mjs';

process.on('uncaughtException', handleFatalError);
process.on('unhandledRejection', handleFatalError);

const args = parseArgs();

if (args.help) {
  console.log('Uso: node scripts/render-video.mjs --project <carpeta> [--audio <archivo>] [--allow-silence] [--no-effects]');
  process.exit(0);
}

const { config, projectDir } = await loadProject(args.project);
const outputPath = path.resolve(projectDir, args.output || config.output || 'render/video.mp4');
const tempDir = path.resolve(projectDir, 'tmp', 'render');
const audioPath = await findAudioFile(projectDir, config, args.audio);

if (!audioPath && !args['allow-silence']) {
  throw new Error(
    `No encontre una cancion. Pone un audio en ${path.join(projectDir, config.audioDir || 'audio')} o usa --audio <archivo>.`
  );
}

const format = {
  width: Number(config.format?.width || 1920),
  height: Number(config.format?.height || 1080),
  fps: Number(config.format?.fps || 30),
  videoCrf: String(config.format?.videoCrf || 18),
  audioBitrate: String(config.format?.audioBitrate || '192k')
};
const motion = buildMotionConfig(config.motion, args);
const effects = buildEffectsConfig(config.effects, args);

await ensureDir(path.dirname(outputPath));
await ensureDir(tempDir);

const scenes = await buildScenes(config, projectDir, audioPath);
const totalDuration = seconds(scenes.reduce((sum, scene) => sum + scene.duration, 0));
const videoFilter = buildVideoFilterComplex(scenes, format, motion);
const filters = [videoFilter.filterComplex];
const effectsFilter = applyVideoEffects(filters, videoFilter.outputLabel, format, effects, totalDuration);
const filterComplex = filters.join(';');
const outputLabel = effectsFilter.outputLabel;
const transitionDuration = videoFilter.transitionDuration;

const ffmpegArgs = [
  '-y',
  '-hide_banner'
];

for (const scene of scenes) {
  ffmpegArgs.push('-i', scene.imagePath);
}

if (audioPath) {
  ffmpegArgs.push('-i', audioPath);
} else {
  ffmpegArgs.push('-f', 'lavfi', '-t', String(totalDuration), '-i', 'anullsrc=channel_layout=stereo:sample_rate=44100');
}

const audioInputIndex = scenes.length;

ffmpegArgs.push(
  '-filter_complex',
  filterComplex,
  '-map',
  `[${outputLabel}]`,
  '-map',
  `${audioInputIndex}:a:0`,
  '-c:v',
  'libx264',
  '-preset',
  'veryfast',
  '-crf',
  format.videoCrf,
  '-c:a',
  'aac',
  '-b:a',
  format.audioBitrate,
  '-shortest',
  '-movflags',
  '+faststart',
  outputPath
);

console.log(`Renderizando ${path.relative(process.cwd(), outputPath)}`);
console.log(`Escenas: ${scenes.length} | Duracion: ${formatDuration(totalDuration)} | Audio: ${audioPath ? path.basename(audioPath) : 'silencio'}`);
console.log(`Movimiento: ${motion.enabled ? `zoom/paneos + fundidos de ${transitionDuration}s` : 'desactivado'}`);
console.log(`Efectos: ${effectsFilter.summary}`);

await run(ffmpegPath, ffmpegArgs);

console.log(`Video listo: ${outputPath}`);

async function buildScenes(projectConfig, baseDir, selectedAudioPath) {
  const configuredScenes = projectConfig.scenes || [];

  if (!configuredScenes.length) {
    throw new Error('El video.config.json no tiene escenas.');
  }

  for (const scene of configuredScenes) {
    const imagePath = projectPath(baseDir, scene.image);
    if (!existsSync(imagePath)) {
      throw new Error(`No encontre la imagen de escena: ${imagePath}`);
    }
  }

  let scale = 1;

  if (selectedAudioPath && projectConfig.fitScenesToAudio !== false) {
    const audioDuration = probeDuration(selectedAudioPath);
    const configuredDuration = configuredScenes.reduce((sum, scene) => sum + Number(scene.duration || 0), 0);

    if (audioDuration > 0 && configuredDuration > 0) {
      scale = audioDuration / configuredDuration;
    }
  }

  return configuredScenes.map((scene) => ({
    imagePath: projectPath(baseDir, scene.image),
    duration: Math.max(1, seconds(Number(scene.duration || 1) * scale)),
    motion: scene.motion
  }));
}

function buildMotionConfig(projectMotion = {}, renderArgs = {}) {
  return {
    enabled: !renderArgs.static && renderArgs['no-motion'] !== true && projectMotion.enabled !== false,
    zoom: Number(projectMotion.zoom || 0.08),
    transitionDuration: Number(projectMotion.transitionDuration || 1.2),
    transitions: projectMotion.transitions?.length ? projectMotion.transitions : ['fade'],
    variants: projectMotion.variants?.length
      ? projectMotion.variants
      : ['zoomIn', 'panRight', 'zoomOut', 'panLeft', 'panDown', 'panUp']
  };
}

function buildEffectsConfig(projectEffects = {}, renderArgs = {}) {
  return {
    enabled: renderArgs['no-effects'] !== true && projectEffects.enabled === true,
    colorPop: projectEffects.colorPop !== false,
    sparkles: projectEffects.sparkles !== false,
    lightSweep: projectEffects.lightSweep !== false,
    vignette: projectEffects.vignette !== false,
    finale: projectEffects.finale !== false,
    contrast: clamp(Number(projectEffects.contrast || 1.04), 0.8, 1.3),
    saturation: clamp(Number(projectEffects.saturation || 1.1), 0.8, 1.35),
    brightness: clamp(Number(projectEffects.brightness || 0.01), -0.08, 0.08),
    lightSweepOpacity: clamp(Number(projectEffects.lightSweepOpacity || 0.045), 0.01, 0.12),
    lightSweepSpeed: clamp(Number(projectEffects.lightSweepSpeed || 160), 40, 420),
    finaleDuration: clamp(Number(projectEffects.finaleDuration || 26), 6, 60),
    pedagogyOverlay: projectEffects.pedagogyOverlay === true
  };
}

function buildVideoFilterComplex(scenes, format, motion) {
  const transitionEnabled = motion.enabled && motion.transitionDuration > 0 && scenes.length > 1;
  const maxSafeTransition = Math.min(...scenes.map((scene) => scene.duration / 3));
  const transitionDuration = transitionEnabled ? seconds(Math.min(motion.transitionDuration, maxSafeTransition)) : 0;
  const filters = [];

  scenes.forEach((scene, index) => {
    const clipDuration = transitionDuration && index < scenes.length - 1
      ? seconds(scene.duration + transitionDuration)
      : scene.duration;
    const frames = Math.max(1, Math.round(clipDuration * format.fps));
    const motionExpression = buildMotionExpression(scene.motion || motion.variants[index % motion.variants.length], frames, motion.zoom);

    filters.push(
      `[${index}:v]` +
      `scale=${format.width}:${format.height}:force_original_aspect_ratio=increase,` +
      `crop=${format.width}:${format.height},` +
      'setsar=1,' +
      `zoompan=${motionExpression}:d=${frames}:s=${format.width}x${format.height}:fps=${format.fps},` +
      `trim=duration=${clipDuration},` +
      'setpts=PTS-STARTPTS,settb=AVTB,format=yuv420p' +
      `[v${index}]`
    );
  });

  if (transitionDuration > 0) {
    let previousLabel = 'v0';
    let offset = scenes[0].duration;

    for (let index = 1; index < scenes.length; index += 1) {
      const transition = motion.transitions[(index - 1) % motion.transitions.length];
      const nextLabel = index === scenes.length - 1 ? 'vout' : `xf${index}`;

      filters.push(
        `[${previousLabel}][v${index}]` +
        `xfade=transition=${transition}:duration=${transitionDuration}:offset=${seconds(offset)},` +
        'format=yuv420p,settb=AVTB' +
        `[${nextLabel}]`
      );

      previousLabel = nextLabel;
      offset += scenes[index].duration;
    }
  } else if (scenes.length === 1) {
    filters.push('[v0]null[vout]');
  } else {
    const inputs = scenes.map((_, index) => `[v${index}]`).join('');
    filters.push(`${inputs}concat=n=${scenes.length}:v=1:a=0,format=yuv420p[vout]`);
  }

  return {
    filterComplex: filters.join(';'),
    outputLabel: 'vout',
    transitionDuration
  };
}

function applyVideoEffects(filters, inputLabel, format, effects, totalDuration) {
  if (!effects.enabled) {
    return {
      outputLabel: inputLabel,
      summary: 'desactivados'
    };
  }

  const chain = [];
  const names = [];

  if (effects.colorPop) {
    chain.push(`eq=contrast=${effects.contrast}:saturation=${effects.saturation}:brightness=${effects.brightness}`);
    names.push('color');
  }

  if (effects.vignette) {
    chain.push('vignette=angle=PI/12');
    names.push('borde suave');
  }

  if (effects.lightSweep) {
    chain.push(
      `drawbox=x='mod(t*${effects.lightSweepSpeed}\\,w+520)-260':y=0:w=95:h=ih:` +
      `color=white@${effects.lightSweepOpacity}:t=fill`
    );
    names.push('barrido de luz');
  }

  if (effects.sparkles) {
    chain.push(...buildSparkleFilters(format));
    names.push('destellos');
  }

  if (effects.finale) {
    chain.push(...buildFinaleFilters(totalDuration, effects.finaleDuration));
    names.push('cierre brillante');
  }

  if (effects.pedagogyOverlay) {
    chain.push(...buildPedagogyOverlayFilters(format));
    names.push('MIRO/PREGUNTO/SALUDO');
  }

  if (!chain.length) {
    return {
      outputLabel: inputLabel,
      summary: 'configurados sin filtros activos'
    };
  }

  const outputLabel = 'vfx';
  filters.push(`[${inputLabel}]${chain.join(',')},format=yuv420p[${outputLabel}]`);

  return {
    outputLabel,
    summary: names.join(' + ')
  };
}

function buildSparkleFilters(format) {
  const safeRight = Math.max(1000, format.width - 260);
  const safeBottom = Math.max(620, format.height - 180);
  const specs = [
    { text: '*', color: 'white', opacity: 0.58, size: 42, x: '120+70*sin(t*0.8)', y: '110+22*cos(t*1.4)', period: 9, visible: 4.2 },
    { text: '+', color: 'yellow', opacity: 0.42, size: 34, x: `${safeRight}+55*sin(t*0.7)`, y: '150+35*cos(t*1.1)', period: 7, visible: 3.1 },
    { text: '*', color: 'cyan', opacity: 0.32, size: 30, x: '420+80*sin(t*0.5)', y: `${safeBottom}+18*cos(t*1.8)`, period: 8, visible: 2.9 },
    { text: '.', color: 'white', opacity: 0.44, size: 54, x: `${format.width - 520}+35*sin(t*1.1)`, y: `${format.height - 360}+24*cos(t*0.9)`, period: 6, visible: 2.4 },
    { text: '+', color: 'magenta', opacity: 0.28, size: 32, x: `${format.width / 2}+120*sin(t*0.45)`, y: '90+28*cos(t*1.2)', period: 10, visible: 4.5 }
  ];

  return specs.map((spec) => buildDrawText(spec, `lt(mod(t\\,${spec.period})\\,${spec.visible})`));
}

function buildFinaleFilters(totalDuration, finaleDuration) {
  const start = seconds(Math.max(0, totalDuration - finaleDuration));
  const enable = `gte(t\\,${start})`;
  const specs = [
    { text: '*', color: 'yellow', opacity: 0.6, size: 46, x: '180+mod(t*95\\,420)', y: '110+42*sin(t*1.4)' },
    { text: '+', color: 'cyan', opacity: 0.42, size: 38, x: '1420+mod(t*70\\,260)', y: '180+54*cos(t*1.2)' },
    { text: '*', color: 'white', opacity: 0.48, size: 40, x: '860+160*sin(t*0.8)', y: '95+30*cos(t*1.7)' },
    { text: '.', color: 'magenta', opacity: 0.32, size: 58, x: '520+180*sin(t*0.5)', y: '750+40*cos(t*1.1)' }
  ];

  return specs.map((spec) => buildDrawText(spec, enable));
}

function buildPedagogyOverlayFilters(format) {
  const fontFile = 'C\\:/Windows/Fonts/comicbd.ttf';
  const cues = [19.0, 67.0, 148.0, 196.0];
  const steps = [
    { text: 'MIRO', color: '0x62c9ff', size: 82, x: Math.round(format.width * 0.52), y: Math.round(format.height * 0.22), drift: 86, start: 0, end: 2.15 },
    { text: 'PREGUNTO', color: '0xffd75a', size: 72, x: Math.round(format.width * 0.57), y: Math.round(format.height * 0.36), drift: 70, start: 1.05, end: 3.85 },
    { text: 'SALUDO', color: '0x70d98b', size: 78, x: Math.round(format.width * 0.70), y: Math.round(format.height * 0.50), drift: 82, start: 2.65, end: 5.4 }
  ];
  const filters = [];

  for (const cue of cues) {
    for (const step of steps) {
      const start = seconds(cue + step.start);
      const end = seconds(cue + step.end);
      const enable = `between(t\\,${start}\\,${end})`;
      const x = `${step.x}+${step.drift}*(t-${start})`;
      const y = `${step.y}+18*sin((t-${start})*5)`;
      filters.push(
        `drawtext=fontfile=${fontFile}:text='${step.text}':fontcolor=${step.color}:fontsize=${step.size}:` +
        `x='${x}':y='${y}':borderw=7:bordercolor=0xffffff@0.92:` +
        `shadowcolor=0x102a49@0.25:shadowx=3:shadowy=4:enable='${enable}'`
      );
    }
  }

  return filters;
}

function buildDrawText(spec, enableExpression) {
  return (
    `drawtext=text='${spec.text}':fontcolor=${spec.color}@${spec.opacity}:` +
    `fontsize=${spec.size}:x='${spec.x}':y='${spec.y}':enable='${enableExpression}'`
  );
}

function buildMotionExpression(variant, frames, zoomAmount) {
  const lastFrame = Math.max(1, frames - 1);
  const zoom = clamp(Number(zoomAmount) || 0.08, 0, 0.18);
  const maxZoom = seconds(1 + zoom);
  const centerX = "'iw/2-(iw/zoom/2)'";
  const centerY = "'ih/2-(ih/zoom/2)'";
  const zoomIn = `'1+${zoom}*on/${lastFrame}'`;
  const zoomOut = `'${maxZoom}-${zoom}*on/${lastFrame}'`;

  switch (variant) {
    case 'zoomOut':
      return `z=${zoomOut}:x=${centerX}:y=${centerY}`;
    case 'panRight':
      return `z='${maxZoom}':x='(iw-iw/zoom)*on/${lastFrame}':y=${centerY}`;
    case 'panLeft':
      return `z='${maxZoom}':x='(iw-iw/zoom)*(1-on/${lastFrame})':y=${centerY}`;
    case 'panDown':
      return `z='${maxZoom}':x=${centerX}:y='(ih-ih/zoom)*on/${lastFrame}'`;
    case 'panUp':
      return `z='${maxZoom}':x=${centerX}:y='(ih-ih/zoom)*(1-on/${lastFrame})'`;
    case 'zoomIn':
    default:
      return `z=${zoomIn}:x=${centerX}:y=${centerY}`;
  }
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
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
  ], { encoding: 'utf8' });

  if (result.status !== 0) {
    throw new Error(`No pude leer la duracion del audio: ${result.stderr || result.stdout}`);
  }

  return Number.parseFloat(result.stdout.trim());
}

function run(command, commandArgs) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, commandArgs, { stdio: 'inherit' });

    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`ffmpeg termino con codigo ${code}`));
    });
  });
}

function formatDuration(totalSeconds) {
  const minutes = Math.floor(totalSeconds / 60);
  const secondsPart = Math.round(totalSeconds % 60).toString().padStart(2, '0');
  return `${minutes}:${secondsPart}`;
}

function handleFatalError(error) {
  console.error(`Error: ${error.message || error}`);
  process.exit(1);
}
