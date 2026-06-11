import { existsSync } from 'node:fs';
import path from 'node:path';
import {
  describeExpectedFormat,
  findFiles,
  listVideoProjects,
  loadProjectByArg,
  markdownTable,
  pickProjectVideoPath,
  probeMedia,
  projectSummary,
  relativeToRoot,
  scoreStatus,
  writeJson,
  writeText
} from './video-toolkit.mjs';
import {
  ensureDir,
  findAudioFile,
  parseArgs,
  projectPath,
  ROOT_DIR,
  seconds
} from './config.mjs';

const args = parseArgs();

if (args.help || args.h) {
  printUsage();
  process.exit(0);
}

try {
  const results = args.all
    ? await validateAllProjects()
    : [await validateProject(args.project || 'Videos/Dinocho_Tiene_Miedo_a_la_Oscuridad')];

  const report = buildReport(results);
  const outputDir = path.join(ROOT_DIR, 'Canal', '02_bitacora', 'tooling');
  await ensureDir(outputDir);
  await writeJson(path.join(outputDir, 'validation_report.json'), {
    generatedAt: new Date().toISOString(),
    status: report.status,
    totals: report.totals,
    results
  });
  await writeText(path.join(outputDir, 'validation_report.md'), report.markdown);

  if (args.json) {
    console.log(JSON.stringify({ status: report.status, totals: report.totals, results }, null, 2));
  } else {
    console.log(report.markdown);
    console.log(`\nReporte: ${path.join(outputDir, 'validation_report.md')}`);
  }

  process.exit(report.totals.errors > 0 ? 1 : 0);
} catch (error) {
  console.error(`Error: ${error.message}`);
  process.exit(1);
}

async function validateAllProjects() {
  const projects = await listVideoProjects();
  const results = [];

  for (const project of projects) {
    results.push(await validateProject(project.project));
  }

  return results;
}

export async function validateProject(projectArg) {
  const errors = [];
  const warnings = [];
  const suggestions = [];
  const { config, configPath, projectDir } = await loadProjectByArg(projectArg);
  const expected = describeExpectedFormat(config);
  const summary = await projectSummary(relativeToRoot(projectDir));

  validateMetadata(config, errors, warnings, suggestions);
  await validateAssets(config, projectDir, errors, warnings);
  validateScenes(config, projectDir, errors, warnings, suggestions);
  await validateRender(config, projectDir, expected, errors, warnings);
  await validateShorts(projectDir, warnings, suggestions);

  return {
    project: relativeToRoot(projectDir),
    configPath: relativeToRoot(configPath),
    status: scoreStatus(errors, warnings),
    errors,
    warnings,
    suggestions,
    summary
  };
}

function validateMetadata(config, errors, warnings, suggestions) {
  if (!config.title) errors.push('Falta title.');
  if (!config.description && config.format !== 'short') warnings.push('Falta description.');
  if (!Array.isArray(config.tags) || config.tags.length < 5) warnings.push('Tags insuficientes o ausentes.');
  if (config.madeForKids !== true && config.format !== 'short') warnings.push('madeForKids no esta en true.');
  if (!config.language) warnings.push('Falta language.');
  if (!config.thumbnail && config.format !== 'short') warnings.push('Falta thumbnail.');
  if (!config.categoryId && config.format !== 'short') warnings.push('Falta categoryId.');
  if (!config.privacyStatus && config.format !== 'short') suggestions.push('Definir privacyStatus explicitamente.');
}

async function validateAssets(config, projectDir, errors, warnings) {
  if (config.thumbnail) {
    const thumbnailPath = projectPath(projectDir, config.thumbnail);
    if (!existsSync(thumbnailPath)) {
      errors.push(`No existe thumbnail: ${config.thumbnail}`);
    }
  }

  const audioPath = await findAudioFile(projectDir, config);
  if (!audioPath && config.format !== 'short' && !config.sourceVideos) {
    warnings.push('No encontre audio configurado ni archivo de audio en audioDir.');
  }
}

function validateScenes(config, projectDir, errors, warnings, suggestions) {
  if (!Array.isArray(config.scenes) || config.scenes.length === 0) {
    if (!config.sourceVideos && config.format !== 'short') {
      warnings.push('No hay scenes; si es compilado o short, documentar sourceVideos/shorts config.');
    }
    return;
  }

  let total = 0;
  const seenImages = new Set();

  config.scenes.forEach((scene, index) => {
    const label = `scene ${index + 1}`;
    if (!scene.image) {
      errors.push(`${label}: falta image.`);
    } else {
      const imagePath = projectPath(projectDir, scene.image);
      if (!existsSync(imagePath)) {
        errors.push(`${label}: no existe ${scene.image}`);
      }
      seenImages.add(scene.image);
    }

    const duration = Number(scene.duration || 0);
    if (!Number.isFinite(duration) || duration <= 0) {
      errors.push(`${label}: duration invalida.`);
    }

    total += duration;
  });

  if (total < 30) warnings.push(`Duracion total de escenas baja: ${seconds(total)}s.`);
  if (seenImages.size < config.scenes.length / 2) {
    suggestions.push('Hay muchas escenas reutilizando la misma imagen; revisar ritmo visual.');
  }
}

async function validateRender(config, projectDir, expected, errors, warnings) {
  const outputPath = pickProjectVideoPath(projectDir, config);
  if (!existsSync(outputPath)) {
    warnings.push(`No existe render esperado: ${relativeToRoot(outputPath)}`);
    return;
  }

  try {
    const media = probeMedia(outputPath);
    if (!media.width || !media.height) {
      warnings.push('El render existe, pero no pude obtener resolucion.');
      return;
    }

    if (expected.width && expected.height && (media.width !== expected.width || media.height !== expected.height)) {
      warnings.push(`Resolucion ${media.width}x${media.height}, esperada ${expected.width}x${expected.height}.`);
    }

    if (!media.hasAudio) {
      warnings.push('El render no tiene stream de audio.');
    }
  } catch (error) {
    warnings.push(`No pude inspeccionar render: ${error.message}`);
  }
}

async function validateShorts(projectDir, warnings, suggestions) {
  const shortsDir = path.join(projectDir, '05_shorts');
  if (!existsSync(shortsDir)) {
    suggestions.push('Crear 05_shorts/ si el video largo tendra derivados.');
    return;
  }

  const renderedShorts = await findFiles(shortsDir, new Set(['.mp4']), 50);
  const shortConfigs = await findFiles(shortsDir, new Set(['.json']), 50);
  if (renderedShorts.length && !shortConfigs.length) {
    warnings.push('Hay shorts renderizados sin configs JSON en 05_shorts.');
  }
}

function buildReport(results) {
  const totals = {
    projects: results.length,
    errors: results.reduce((sum, item) => sum + item.errors.length, 0),
    warnings: results.reduce((sum, item) => sum + item.warnings.length, 0),
    suggestions: results.reduce((sum, item) => sum + item.suggestions.length, 0)
  };
  const status = totals.errors ? 'error' : totals.warnings ? 'warning' : 'ok';
  const rows = results.map((item) => [
    item.status,
    item.project,
    item.summary.scenes,
    item.summary.format ? `${item.summary.format.width}x${item.summary.format.height}` : '',
    item.summary.audioExists ? 'si' : 'no',
    item.summary.outputExists ? 'si' : 'no',
    item.errors.length,
    item.warnings.length
  ]);

  const lines = [
    '# Validacion de proyectos Padres en Accion',
    '',
    `Generado: ${new Date().toISOString()}`,
    '',
    `Estado: ${status}`,
    '',
    markdownTable(['Estado', 'Proyecto', 'Escenas', 'Formato', 'Audio', 'Render', 'Errores', 'Warnings'], rows),
    ''
  ];

  for (const item of results) {
    lines.push(`## ${item.project}`, '');
    if (!item.errors.length && !item.warnings.length && !item.suggestions.length) {
      lines.push('- OK sin observaciones.', '');
      continue;
    }

    for (const error of item.errors) lines.push(`- ERROR: ${error}`);
    for (const warning of item.warnings) lines.push(`- WARNING: ${warning}`);
    for (const suggestion of item.suggestions) lines.push(`- SUGERENCIA: ${suggestion}`);
    lines.push('');
  }

  return {
    status,
    totals,
    markdown: `${lines.join('\n')}\n`
  };
}

function printUsage() {
  console.log(`
Uso:
  node scripts/validate-project.mjs --project Videos/Dinocho_Aprende_a_Perder
  node scripts/validate-project.mjs --all

Opciones:
  --json     Imprime JSON ademas de guardar reporte.
`);
}
