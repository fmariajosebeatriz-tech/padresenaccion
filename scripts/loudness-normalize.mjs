import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  fileInfo,
  isAudioFile,
  pickProjectVideoPath,
  relativeToRoot,
  runFfmpeg,
  writeJson
} from './video-toolkit.mjs';
import { ensureDir, findAudioFile, loadProject, parseArgs, ROOT_DIR } from './config.mjs';

const args = parseArgs();

if (args.help || args.h) {
  printUsage();
  process.exit(0);
}

try {
  const result = await main();
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}

async function main() {
  const context = await resolveInput();
  if (!existsSync(context.inputPath)) {
    throw new Error(`No existe el archivo fuente: ${context.inputPath}`);
  }

  const outputDir = path.resolve(context.projectDir, args['out-dir'] || 'tmp/loudness');
  await ensureDir(outputDir);

  const ext = isAudioFile(context.inputPath) ? '.m4a' : '.mp4';
  const outputPath = path.resolve(outputDir, args.output || `${path.parse(context.inputPath).name}_loudnorm${ext}`);
  const targetI = String(args.i || args.I || -16);
  const targetTp = String(args.tp || -1.5);
  const targetLra = String(args.lra || 11);

  const ffmpegArgs = [
    '-y',
    '-hide_banner',
    '-i',
    context.inputPath
  ];

  if (isAudioFile(context.inputPath)) {
    ffmpegArgs.push(
      '-af',
      `loudnorm=I=${targetI}:TP=${targetTp}:LRA=${targetLra}`,
      '-c:a',
      'aac',
      '-b:a',
      String(args['audio-bitrate'] || '192k'),
      outputPath
    );
  } else {
    ffmpegArgs.push(
      '-af',
      `loudnorm=I=${targetI}:TP=${targetTp}:LRA=${targetLra}`,
      '-c:v',
      'copy',
      '-c:a',
      'aac',
      '-b:a',
      String(args['audio-bitrate'] || '192k'),
      '-movflags',
      '+faststart',
      outputPath
    );
  }

  await runFfmpeg(ffmpegArgs);

  const manifest = {
    generatedAt: new Date().toISOString(),
    source: relativeToRoot(context.inputPath),
    output: fileInfo(outputPath),
    target: {
      integratedLufs: Number(targetI),
      truePeakDb: Number(targetTp),
      loudnessRange: Number(targetLra)
    }
  };
  await writeJson(path.join(outputDir, 'loudness_manifest.json'), manifest);
  return manifest;
}

async function resolveInput() {
  if (args.file) {
    const inputPath = path.resolve(ROOT_DIR, args.file);
    return {
      inputPath,
      projectDir: path.dirname(inputPath)
    };
  }

  const { config, projectDir } = await loadProject(args.project || 'Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad');
  const inputPath = args.audio
    ? path.resolve(ROOT_DIR, args.audio)
    : args.video
      ? pickProjectVideoPath(projectDir, config, args.video)
      : (await findAudioFile(projectDir, config)) || pickProjectVideoPath(projectDir, config);

  return {
    inputPath,
    projectDir
  };
}

function printUsage() {
  console.log(`
Uso:
  node scripts/loudness-normalize.mjs --project Videos/Dinocho_Aprende_a_Perder
  node scripts/loudness-normalize.mjs --file Videos/.../04_render/video.mp4

Default: I=-16 LUFS, TP=-1.5 dB, LRA=11.
`);
}
