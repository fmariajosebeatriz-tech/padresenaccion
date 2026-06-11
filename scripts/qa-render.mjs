import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  createContactSheet,
  describeExpectedFormat,
  extractFrame,
  fileInfo,
  formatBytes,
  formatDuration,
  markdownTable,
  pickProjectVideoPath,
  probeMedia,
  relativeToRoot,
  runFfmpeg,
  scoreStatus,
  writeJson,
  writeText
} from './video-toolkit.mjs';
import { ensureDir, loadProject, parseArgs, ROOT_DIR, seconds } from './config.mjs';

const args = parseArgs();

if (args.help || args.h) {
  printUsage();
  process.exit(0);
}

try {
  const result = await runQa();
  if (args.json) {
    console.log(JSON.stringify(result, null, 2));
  } else {
    console.log(result.markdown);
    console.log(`Reporte: ${result.reportPath}`);
  }
  process.exit(result.errors.length ? 1 : 0);
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}

async function runQa() {
  const context = await resolveInput();
  if (!existsSync(context.videoPath)) {
    throw new Error(`No existe el video para QA: ${context.videoPath}`);
  }

  const outDir = path.resolve(context.projectDir || ROOT_DIR, args['out-dir'] || defaultOutputDir(context));
  const capturesDir = path.join(outDir, 'captures');
  await ensureDir(capturesDir);

  const media = probeMedia(context.videoPath);
  const errors = [];
  const warnings = [];
  const suggestions = [];
  const expected = context.expected;

  if (!media.width || !media.height) errors.push('No pude leer resolucion del video.');
  if (!media.hasAudio) warnings.push('El video no tiene stream de audio.');
  if (expected?.width && expected?.height && (media.width !== expected.width || media.height !== expected.height)) {
    warnings.push(`Resolucion ${media.width}x${media.height}; esperada ${expected.width}x${expected.height}.`);
  }
  if (media.duration <= 0) errors.push('Duracion invalida.');
  if (media.fps && expected?.fps && Math.abs(media.fps - expected.fps) > 1) {
    suggestions.push(`FPS ${media.fps.toFixed(2)}; esperado cercano a ${expected.fps}.`);
  }

  const captureTimes = buildCaptureTimes(media.duration);
  const captures = [];
  for (const item of captureTimes) {
    const outputPath = path.join(capturesDir, `${item.label}_${String(Math.round(item.time)).padStart(4, '0')}s.jpg`);
    await extractFrame({ inputPath: context.videoPath, outputPath, timeSeconds: item.time, width: 640 });
    captures.push(outputPath);
  }

  const contactSheet = path.join(outDir, 'contact_sheet.jpg');
  await createContactSheet({ imagePaths: captures, outputPath: contactSheet, columns: captures.length });

  const silence = await detectSilence(context.videoPath);
  const black = await detectBlackFrames(context.videoPath);
  if (silence.summary) suggestions.push(silence.summary);
  if (black.summary) suggestions.push(black.summary);

  const status = scoreStatus(errors, warnings);
  const report = {
    generatedAt: new Date().toISOString(),
    status,
    project: context.project ? relativeToRoot(context.projectDir) : null,
    video: relativeToRoot(context.videoPath),
    expected,
    media: {
      durationSeconds: seconds(media.duration),
      duration: formatDuration(media.duration),
      size: formatBytes(media.size),
      width: media.width,
      height: media.height,
      fps: Number(media.fps.toFixed(3)),
      videoCodec: media.videoCodec,
      audioCodec: media.audioCodec,
      hasAudio: media.hasAudio
    },
    captures: captures.map(relativeToRoot),
    contactSheet: relativeToRoot(contactSheet),
    silence,
    black,
    errors,
    warnings,
    suggestions
  };

  const markdown = buildMarkdown(report);
  const reportPath = path.join(outDir, 'qa_render.md');
  await writeJson(path.join(outDir, 'qa_render.json'), report);
  await writeText(reportPath, markdown);

  return {
    ...report,
    reportPath,
    markdown
  };
}

async function resolveInput() {
  if (args.file) {
    const videoPath = path.resolve(ROOT_DIR, args.file);
    return {
      videoPath,
      project: null,
      projectDir: path.dirname(videoPath),
      expected: args.aspect === '9:16'
        ? { width: 1080, height: 1920, fps: 30, aspect: '9:16' }
        : args.aspect === '16:9'
          ? { width: 1920, height: 1080, fps: 30, aspect: '16:9' }
          : null
    };
  }

  const { config, projectDir } = await loadProject(args.project || 'Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad');
  return {
    videoPath: pickProjectVideoPath(projectDir, config, args.input),
    project: args.project || relativeToRoot(projectDir),
    projectDir,
    expected: describeExpectedFormat(config)
  };
}

function defaultOutputDir(context) {
  if (context.project) {
    return path.join('01_documentos', 'qa_render');
  }

  return 'qa_render';
}

function buildCaptureTimes(duration) {
  const safeDuration = Math.max(1, Number(duration || 0));
  return [
    { label: 'inicio', time: Math.min(2, safeDuration * 0.1) },
    { label: 'medio', time: safeDuration / 2 },
    { label: 'cierre', time: Math.max(0, safeDuration - 2) }
  ];
}

async function detectSilence(videoPath) {
  const result = await runFfmpeg([
    '-hide_banner',
    '-i',
    videoPath,
    '-af',
    'silencedetect=noise=-38dB:d=1.2',
    '-f',
    'null',
    '-'
  ], { capture: true, allowFailure: true });

  const text = `${result.stderr}\n${result.stdout}`;
  const starts = [...text.matchAll(/silence_start:\s*([0-9.]+)/g)].map((match) => Number(match[1]));
  const ends = [...text.matchAll(/silence_end:\s*([0-9.]+)\s*\|\s*silence_duration:\s*([0-9.]+)/g)].map((match) => ({
    end: Number(match[1]),
    duration: Number(match[2])
  }));
  const longest = ends.reduce((max, item) => Math.max(max, item.duration), 0);

  return {
    count: starts.length,
    longestSeconds: seconds(longest),
    summary: starts.length ? `Silencios detectados: ${starts.length}; mas largo ${seconds(longest)}s.` : null
  };
}

async function detectBlackFrames(videoPath) {
  const result = await runFfmpeg([
    '-hide_banner',
    '-i',
    videoPath,
    '-vf',
    'blackdetect=d=0.6:pix_th=0.08',
    '-an',
    '-f',
    'null',
    '-'
  ], { capture: true, allowFailure: true });

  const text = `${result.stderr}\n${result.stdout}`;
  const matches = [...text.matchAll(/black_start:\s*([0-9.]+)\s*black_end:\s*([0-9.]+)\s*black_duration:\s*([0-9.]+)/g)];
  const longest = matches.reduce((max, match) => Math.max(max, Number(match[3])), 0);

  return {
    count: matches.length,
    longestSeconds: seconds(longest),
    summary: matches.length ? `Frames negros detectados: ${matches.length}; mas largo ${seconds(longest)}s.` : null
  };
}

function buildMarkdown(report) {
  const rows = [
    ['Archivo', report.video],
    ['Duracion', `${report.media.duration} (${report.media.durationSeconds}s)`],
    ['Tamano', report.media.size],
    ['Resolucion', `${report.media.width}x${report.media.height}`],
    ['FPS', report.media.fps],
    ['Video codec', report.media.videoCodec || ''],
    ['Audio codec', report.media.audioCodec || 'sin audio'],
    ['Contact sheet', report.contactSheet]
  ];

  const lines = [
    '# QA render',
    '',
    `Generado: ${report.generatedAt}`,
    `Estado: ${report.status}`,
    '',
    markdownTable(['Campo', 'Valor'], rows),
    '',
    '## Observaciones',
    ''
  ];

  if (!report.errors.length && !report.warnings.length && !report.suggestions.length) {
    lines.push('- OK sin observaciones.');
  } else {
    for (const error of report.errors) lines.push(`- ERROR: ${error}`);
    for (const warning of report.warnings) lines.push(`- WARNING: ${warning}`);
    for (const suggestion of report.suggestions) lines.push(`- SUGERENCIA: ${suggestion}`);
  }

  lines.push('', '## Capturas', '');
  for (const capture of report.captures) {
    lines.push(`- ${capture}`);
  }

  return `${lines.join('\n')}\n`;
}

function printUsage() {
  console.log(`
Uso:
  node scripts/qa-render.mjs --project Videos/Dinocho_Aprende_a_Perder
  node scripts/qa-render.mjs --file Videos/Dinocho_Aprende_a_Perder/04_render/video.mp4 --aspect 16:9

Opciones:
  --input <archivo>   Fuerza archivo dentro del proyecto.
  --out-dir <dir>     Carpeta de salida del QA.
  --json              Imprime JSON.
`);
}
