import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  fileInfo,
  pickProjectVideoPath,
  probeMedia,
  relativeToRoot,
  runFfmpeg,
  writeJson
} from './video-toolkit.mjs';
import { ensureDir, loadProject, parseArgs, ROOT_DIR } from './config.mjs';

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
    throw new Error(`No existe el video fuente: ${context.inputPath}`);
  }

  const source = probeMedia(context.inputPath);
  const width = Number(args.width || 1280);
  const crf = String(args.crf || 28);
  const outputDir = path.resolve(context.projectDir, args['out-dir'] || 'tmp/proxy');
  const outputPath = path.resolve(
    outputDir,
    args.output || `${path.parse(context.inputPath).name}_proxy_${width}w.mp4`
  );

  await ensureDir(outputDir);
  await runFfmpeg([
    '-y',
    '-hide_banner',
    '-i',
    context.inputPath,
    '-vf',
    `scale=${width}:-2`,
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    crf,
    '-c:a',
    'aac',
    '-b:a',
    String(args['audio-bitrate'] || '128k'),
    '-movflags',
    '+faststart',
    outputPath
  ]);

  const manifest = {
    generatedAt: new Date().toISOString(),
    source: relativeToRoot(context.inputPath),
    sourceInfo: {
      width: source.width,
      height: source.height,
      durationSeconds: source.duration
    },
    proxy: fileInfo(outputPath),
    width,
    crf
  };
  await writeJson(path.join(outputDir, 'proxy_manifest.json'), manifest);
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
  return {
    inputPath: pickProjectVideoPath(projectDir, config, args.input),
    projectDir
  };
}

function printUsage() {
  console.log(`
Uso:
  node scripts/create-proxy.mjs --project Videos/Dinocho_Aprende_a_Perder
  node scripts/create-proxy.mjs --file Videos/.../04_render/video.mp4 --width 960
`);
}
