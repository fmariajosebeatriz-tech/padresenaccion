import { existsSync } from 'node:fs';
import { mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  createContactSheet,
  extractFrame,
  fileInfo,
  loadShortsConfig,
  pickProjectVideoPath,
  probeMedia,
  relativeToRoot,
  runFfmpeg,
  slash,
  writeJson
} from './video-toolkit.mjs';
import { ensureDir, loadProject, parseArgs, projectPath, ROOT_DIR, seconds } from './config.mjs';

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
  const { config, projectDir } = await loadProject(args.project || 'Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad');
  const shortsConfig = await loadShortsConfig(projectDir, args.config);

  if (!shortsConfig.config) {
    throw new Error(
      `No encontre config de shorts. Crea ${relativeToRoot(shortsConfig.path)} o usa --config <archivo>.`
    );
  }

  const sourceVideo = resolveSourceVideo(projectDir, config, shortsConfig.config);
  const sourceExists = existsSync(sourceVideo);
  if (!sourceExists && !args['dry-run']) {
    throw new Error(`No existe video fuente: ${sourceVideo}`);
  }

  const shorts = Array.isArray(shortsConfig.config.shorts) ? shortsConfig.config.shorts : [];
  if (!shorts.length) {
    throw new Error('La config no tiene shorts[].');
  }

  const limit = args.limit ? Number(args.limit) : shorts.length;
  const selectedShorts = shorts.slice(0, limit);
  const renderDir = path.join(projectDir, '05_shorts', 'render');
  const previewDir = path.join(projectDir, '05_shorts', 'previews');
  const tmpDir = path.join(projectDir, '05_shorts', 'tmp');
  const thumbnailDir = path.join(projectDir, '03_assets', 'miniaturas');
  await Promise.all([
    mkdir(renderDir, { recursive: true }),
    mkdir(previewDir, { recursive: true }),
    mkdir(tmpDir, { recursive: true }),
    mkdir(thumbnailDir, { recursive: true })
  ]);

  const endcard = resolveEndcard(shortsConfig.config);
  const results = [];

  for (const short of selectedShorts) {
    const prepared = prepareShort(short, projectDir);
    if (args['dry-run']) {
      results.push({ ...prepared, dryRun: true });
      continue;
    }

    const mainPath = path.join(tmpDir, `${prepared.id}_main.mp4`);
    await renderVerticalSegment({
      sourceVideo,
      start: prepared.start,
      duration: prepared.duration,
      outputPath: mainPath
    });

    if (endcard && existsSync(endcard)) {
      await concatWithEndcard({
        mainPath,
        endcardPath: endcard,
        outputPath: prepared.outputPath,
        concatListPath: path.join(tmpDir, `${prepared.id}_concat.txt`)
      });
    } else {
      await copyCompatible(mainPath, prepared.outputPath);
    }

    await extractFrame({
      inputPath: prepared.outputPath,
      outputPath: prepared.previewPath,
      timeSeconds: Number(prepared.previewAt || 1),
      width: 540
    });

    if (prepared.thumbnailPath && !existsSync(prepared.thumbnailPath)) {
      await extractFrame({
        inputPath: prepared.outputPath,
        outputPath: prepared.thumbnailPath,
        timeSeconds: Number(prepared.thumbnailAt || prepared.previewAt || 1),
        width: 720
      });
    }

    const outputInfo = probeMedia(prepared.outputPath);
    const metadataPath = path.join(projectDir, '05_shorts', `${prepared.id}.config.json`);
    await writeJson(metadataPath, {
      slug: prepared.slug || prepared.id,
      title: prepared.title,
      description: prepared.description,
      tags: prepared.tags || [],
      categoryId: prepared.categoryId || config.categoryId || '27',
      privacyStatus: prepared.privacyStatus || config.privacyStatus || 'private',
      madeForKids: prepared.madeForKids ?? config.madeForKids ?? true,
      language: prepared.language || config.language || 'es',
      output: relativeToProject(projectDir, prepared.outputPath),
      thumbnail: prepared.thumbnailPath ? relativeToProject(projectDir, prepared.thumbnailPath) : null,
      durationSeconds: seconds(outputInfo.duration),
      source: relativeToRoot(sourceVideo),
      start: prepared.start,
      contentDuration: prepared.duration
    });

    results.push({
      id: prepared.id,
      output: fileInfo(prepared.outputPath),
      preview: relativeToRoot(prepared.previewPath),
      thumbnail: prepared.thumbnailPath ? relativeToRoot(prepared.thumbnailPath) : null,
      metadata: relativeToRoot(metadataPath),
      durationSeconds: seconds(outputInfo.duration),
      bytes: (await stat(prepared.outputPath)).size
    });
  }

  if (!args['dry-run']) {
    const previewImages = results.map((item) => path.resolve(ROOT_DIR, item.preview)).filter((item) => existsSync(item));
    if (previewImages.length) {
      await createContactSheet({
        imagePaths: previewImages,
        outputPath: path.join(previewDir, 'shorts_contact_sheet.jpg'),
        columns: Math.min(3, previewImages.length),
        tileWidth: 300,
        tileHeight: 533
      });
    }
  }

  const manifest = {
    generatedAt: new Date().toISOString(),
    project: relativeToRoot(projectDir),
    config: relativeToRoot(shortsConfig.path),
    sourceVideo: relativeToRoot(sourceVideo),
    sourceExists,
    endcard: endcard ? relativeToRoot(endcard) : null,
    endcardExists: endcard ? existsSync(endcard) : false,
    dryRun: Boolean(args['dry-run']),
    results
  };
  await writeJson(path.join(projectDir, '05_shorts', 'render_manifest_generic.json'), manifest);
  return manifest;
}

function resolveSourceVideo(projectDir, projectConfig, shortsConfig) {
  if (args.source) return path.resolve(ROOT_DIR, args.source);
  if (shortsConfig.source) return path.resolve(projectDir, shortsConfig.source);
  return pickProjectVideoPath(projectDir, projectConfig);
}

function resolveEndcard(shortsConfig) {
  const value = args.endcard || shortsConfig.endcard || 'Canal/01_branding/shorts/shorts_endcard_logo_suscribete_4s.mp4';
  if (value === 'none') return null;
  return path.resolve(ROOT_DIR, value);
}

function prepareShort(short, projectDir) {
  const id = String(short.id || `short_${Date.now()}`);
  const outputPath = projectPath(projectDir, short.output || `05_shorts/render/${id}.mp4`);
  const previewPath = projectPath(projectDir, short.preview || `05_shorts/previews/${id}.jpg`);
  const thumbnailPath = short.thumbnail ? projectPath(projectDir, short.thumbnail) : null;

  return {
    ...short,
    id,
    outputPath,
    previewPath,
    thumbnailPath,
    start: Number(short.start || 0),
    duration: Number(short.duration || short.contentDuration || 15)
  };
}

async function renderVerticalSegment({ sourceVideo, start, duration, outputPath }) {
  await ensureDir(path.dirname(outputPath));
  const filter = [
    '[0:v]split=2[bg][fg]',
    '[bg]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,gblur=sigma=24,eq=brightness=-0.06:saturation=1.12[bgv]',
    '[fg]scale=1080:-2[fgv]',
    '[bgv][fgv]overlay=(W-w)/2:(H-h)/2,setsar=1,format=yuv420p[v]'
  ].join(';');

  await runFfmpeg([
    '-y',
    '-hide_banner',
    '-ss',
    String(start),
    '-t',
    String(duration),
    '-i',
    sourceVideo,
    '-filter_complex',
    filter,
    '-map',
    '[v]',
    '-map',
    '0:a:0',
    '-c:v',
    'libx264',
    '-preset',
    'medium',
    '-crf',
    '18',
    '-r',
    '30',
    '-c:a',
    'aac',
    '-b:a',
    '192k',
    '-ar',
    '48000',
    '-movflags',
    '+faststart',
    outputPath
  ]);
}

async function concatWithEndcard({ mainPath, endcardPath, outputPath, concatListPath }) {
  await ensureDir(path.dirname(outputPath));
  await writeFile(
    concatListPath,
    [`file '${slash(mainPath)}'`, `file '${slash(endcardPath)}'`].join('\n') + '\n',
    'utf8'
  );

  await runFfmpeg([
    '-y',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    concatListPath,
    '-c',
    'copy',
    '-movflags',
    '+faststart',
    outputPath
  ]);
}

async function copyCompatible(inputPath, outputPath) {
  await ensureDir(path.dirname(outputPath));
  await runFfmpeg([
    '-y',
    '-i',
    inputPath,
    '-c',
    'copy',
    '-movflags',
    '+faststart',
    outputPath
  ]);
}

function relativeToProject(projectDir, filePath) {
  return path.relative(projectDir, filePath).replaceAll(path.sep, '/');
}

function printUsage() {
  console.log(`
Uso:
  node scripts/create-shorts.mjs --project Videos/Dinocho_Aprende_a_Perder
  node scripts/create-shorts.mjs --project Videos/Dinocho_Aprende_a_Perder --config presets/shorts.config.example.json --dry-run

Config esperada:
  Videos/<Proyecto>/05_shorts/shorts.config.json

Opciones:
  --source <mp4>        Fuente alternativa.
  --endcard <mp4|none>  Cierre de shorts.
  --limit <n>           Procesa solo los primeros N.
  --dry-run             No renderiza, solo valida la config.
`);
}
