import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCanvas, loadImage } from 'canvas';

const ROOT = process.cwd();
const PROJECT_REL = 'Videos/Dinocho_y_las_Banderas_del_Mundo';
const PROJECT_DIR = path.join(ROOT, PROJECT_REL);
const WIDTH = 1920;
const HEIGHT = 1080;

const configPath = path.join(PROJECT_DIR, 'video.config.json');
const timelinePath = path.join(PROJECT_DIR, '03_assets', 'scene_timeline.json');
const outputDir = path.join(PROJECT_DIR, '03_assets', 'imagenes_16x9_3d_ref');
const thumbnailPath = path.join(PROJECT_DIR, '03_assets', 'miniaturas', 'miniatura_dinocho_banderas_del_mundo.jpg');
const metadataPath = path.join(PROJECT_DIR, '03_assets', 'image_scene_metadata_3d_ref.json');
const promptsPath = path.join(PROJECT_DIR, '02_prompts', 'prompts_imagenes_3d_ref.md');
const contactSheetPath = path.join(PROJECT_DIR, '01_documentos', 'contact_sheet_escenas_3d_ref.jpg');

const reference = {
  perder: (file) => path.join(ROOT, 'Videos', 'Dinocho_Aprende_a_Perder', '03_assets', 'imagenes', file),
  compartir: (file) => path.join(ROOT, 'Videos', 'Dinocho_Aprende_a_Compartir', '03_assets', 'imagenes', file),
  pantalla: (file) => path.join(ROOT, 'Videos', 'Dinocho_Apaga_la_Pantalla', '03_assets', 'imagenes_16x9', file)
};

const flags = {
  Argentina: {
    file: 'argentina_w640.png',
    label: 'Argentina',
    hint: 'cielo, blanco y sol'
  },
  Mexico: {
    file: 'mexico_w640.png',
    label: 'M\u00e9xico',
    hint: 'tres colores y escudo'
  },
  Brasil: {
    file: 'brasil_w640.png',
    label: 'Brasil',
    hint: 'verde, amarillo y azul'
  },
  Canada: {
    file: 'canada_w640.png',
    label: 'Canad\u00e1',
    hint: 'hoja roja'
  },
  Espana: {
    file: 'espana_w640.png',
    label: 'Espa\u00f1a',
    hint: 'rojo y amarillo'
  },
  Japon: {
    file: 'japon_w640.png',
    label: 'Jap\u00f3n',
    hint: 'circulo rojo'
  },
  India: {
    file: 'india_w640.png',
    label: 'India',
    hint: 'rueda azul'
  },
  Sudafrica: {
    file: 'sudafrica_w640.png',
    label: 'Sud\u00e1frica',
    hint: 'muchos colores juntos'
  },
  Australia: {
    file: 'australia_w640.png',
    label: 'Australia',
    hint: 'estrellas'
  }
};

const flagAliases = new Map([
  ['Argentina', 'Argentina'],
  ['M\u00e9xico', 'Mexico'],
  ['Mexico', 'Mexico'],
  ['Brasil', 'Brasil'],
  ['Canad\u00e1', 'Canada'],
  ['Canada', 'Canada'],
  ['Espa\u00f1a', 'Espana'],
  ['Espana', 'Espana'],
  ['Jap\u00f3n', 'Japon'],
  ['Japon', 'Japon'],
  ['India', 'India'],
  ['Sud\u00e1frica', 'Sudafrica'],
  ['Sudafrica', 'Sudafrica'],
  ['Australia', 'Australia']
]);

const sceneBase = {
  IMG001: reference.perder('01_portada_bloques.png'),
  IMG002: reference.perder('02_numa_gana.png'),
  IMG003: reference.perder('04_papa_nombra_enojo.png'),
  IMG004: reference.perder('18_papa_invita_respirar.png'),
  IMG005: reference.perder('19_dinocho_pide_ayuda.png'),
  IMG006: reference.perder('21_amigo_brilla.png'),
  IMG007: reference.compartir('05_juegan_por_turnos.png'),
  IMG008: reference.perder('07_dinocho_elige_bloques.png'),
  IMG009: reference.perder('08_numa_llega_a_jugar.png'),
  IMG010: reference.perder('09_torre_crece_dinocho.png'),
  IMG011: reference.perder('10_numa_termina_torre.png'),
  IMG012: reference.perder('06_vuelven_a_intentar.png'),
  IMG013: reference.pantalla('15_cuentos_con_mama.png'),
  IMG014: reference.perder('20_dinocho_empieza_de_nuevo.png'),
  IMG015: reference.perder('01_portada_bloques.png'),
  IMG016: reference.perder('05_respiro_y_felicito.png'),
  IMG017: reference.perder('08_numa_llega_a_jugar.png'),
  IMG018: reference.perder('21_amigo_brilla.png'),
  IMG019: reference.perder('02_numa_gana.png'),
  IMG020: reference.perder('19_dinocho_pide_ayuda.png'),
  IMG021: reference.pantalla('17_dinocho_brilla_sin_pantalla.png'),
  IMG022: reference.compartir('06_compartir_hace_grande_el_juego.png'),
  IMG023: reference.perder('22_torre_vuelve_a_armar.png'),
  IMG024: reference.perder('01_portada_bloques.png'),
  IMG025: reference.compartir('05_juegan_por_turnos.png'),
  IMG026: reference.perder('06_vuelven_a_intentar.png'),
  IMG027: reference.perder('21_amigo_brilla.png'),
  IMG028: reference.perder('20_dinocho_empieza_de_nuevo.png'),
  IMG029: reference.perder('05_respiro_y_felicito.png'),
  IMG030: reference.perder('21_amigo_brilla.png'),
  IMG031: reference.pantalla('17_dinocho_brilla_sin_pantalla.png')
};

const explicitCountries = {
  IMG001: ['Argentina', 'Mexico', 'Brasil', 'Canada', 'Japon'],
  IMG002: ['Argentina', 'Mexico', 'Brasil', 'Canada', 'Espana', 'Japon'],
  IMG006: ['Argentina', 'Mexico', 'Brasil'],
  IMG007: ['Canada', 'Espana', 'Japon'],
  IMG016: ['Espana', 'Japon'],
  IMG017: ['India', 'Sudafrica'],
  IMG018: ['Australia'],
  IMG019: ['Argentina', 'Mexico', 'Brasil', 'Canada', 'Japon', 'Australia'],
  IMG021: ['Japon'],
  IMG022: ['Argentina', 'Mexico', 'Brasil', 'Canada', 'Japon'],
  IMG028: ['Argentina', 'Mexico', 'Brasil'],
  IMG029: ['Canada', 'Espana', 'Japon', 'India'],
  IMG030: ['Sudafrica', 'Australia']
};

const imageCache = new Map();

const config = JSON.parse(await readFile(configPath, 'utf8'));
const timeline = JSON.parse(await readFile(timelinePath, 'utf8'));
await mkdir(outputDir, { recursive: true });
await mkdir(path.dirname(thumbnailPath), { recursive: true });

const generatedMetadata = [];

for (const scene of config.scenes) {
  const timelineScene = timeline.scenes.find((item) => item.imageId === scene.id);
  const imageFile = path.basename(scene.image);
  const outPath = path.join(outputDir, imageFile);
  const countries = countriesForScene(scene);
  await renderScene({ scene, timelineScene, countries, outPath });
  scene.image = `03_assets/imagenes_16x9_3d_ref/${imageFile}`;
  generatedMetadata.push(buildMetadata(scene, timelineScene, countries, imageFile));
}

config.imageMetadata = '03_assets/image_scene_metadata_3d_ref.json';
config.productionNotes = {
  ...config.productionNotes,
  visualCorrection: 'Set 3D corregido: Dinocho y personajes se toman de referencias aprobadas del canal; las banderas son overlays verificados.'
};

await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
await writeFile(metadataPath, `${JSON.stringify({
  project: 'Dinocho y las Banderas del Mundo',
  generatedAt: new Date().toISOString(),
  visualStandard: 'Composiciones 16:9 con referencias 3D aprobadas del canal y banderas verificadas como capas exactas.',
  scenes: generatedMetadata
}, null, 2)}\n`, 'utf8');
await writeFile(promptsPath, buildPromptDoc(generatedMetadata), 'utf8');

timeline.scenes = timeline.scenes.map((item) => ({
  ...item,
  imagePath: `03_assets/imagenes_16x9_3d_ref/${item.imageFile}`
}));
if (!timeline.note.includes('Set visual corregido a referencias 3D del canal.')) {
  timeline.note = `${timeline.note} Set visual corregido a referencias 3D del canal.`;
}
await writeFile(timelinePath, `${JSON.stringify(timeline, null, 2)}\n`, 'utf8');

await renderThumbnail();
await renderContactSheet(config.scenes);

console.log(`Escenas corregidas: ${outputDir}`);
console.log(`Miniatura corregida: ${thumbnailPath}`);
console.log(`Metadata: ${metadataPath}`);
console.log(`Hoja de contacto: ${contactSheetPath}`);

async function renderScene({ scene, timelineScene, countries, outPath }) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');
  const basePath = sceneBase[scene.id] || reference.perder('01_portada_bloques.png');
  const base = await cachedImage(basePath);

  drawCoverImage(ctx, base, 0, 0, WIDTH, HEIGHT);
  drawWarmFinish(ctx);

  const layout = countries.length >= 4 ? 'grid' : countries.length >= 2 ? 'pair' : countries.length === 1 ? 'single' : 'story';

  if (layout === 'single') {
    await drawLargeFlagLesson(ctx, countries[0], scene, timelineScene);
  } else if (layout === 'pair') {
    await drawPairFlagLesson(ctx, countries, scene);
  } else if (layout === 'grid') {
    await drawFlagGridLesson(ctx, countries, scene);
  } else {
    await drawStoryLesson(ctx, scene, timelineScene);
  }

  await writeFile(outPath, canvas.toBuffer('image/png'));
}

async function renderThumbnail() {
  const canvas = createCanvas(1280, 720);
  const ctx = canvas.getContext('2d');
  const base = await cachedImage(reference.perder('21_amigo_brilla.png'));

  drawCoverImage(ctx, base, 0, 0, 1280, 720);
  const gradient = ctx.createLinearGradient(0, 330, 0, 720);
  gradient.addColorStop(0, 'rgba(11, 29, 54, 0)');
  gradient.addColorStop(0.55, 'rgba(11, 29, 54, 0.48)');
  gradient.addColorStop(1, 'rgba(11, 29, 54, 0.74)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 720);

  drawRoundedPanel(ctx, 52, 418, 706, 232, 24, 'rgba(255,255,255,0.94)', 'rgba(12,32,60,0.28)');
  drawTextFit(ctx, 'BANDERAS', 84, 452, 640, 76, {
    font: '900 72px Arial',
    color: '#0f2745',
    strokeColor: 'rgba(255,255,255,0.8)',
    strokeWidth: 8
  });
  drawTextFit(ctx, 'DEL MUNDO', 84, 534, 640, 76, {
    font: '900 66px Arial',
    color: '#ff5656',
    strokeColor: 'rgba(255,255,255,0.9)',
    strokeWidth: 8
  });

  await drawThumbnailFlagStrip(ctx, ['Argentina', 'Mexico', 'Brasil', 'Canada', 'Japon'], 534, 34, 110, 74, 14);
  drawRoundedPanel(ctx, 56, 48, 358, 72, 20, '#ffd54a', 'rgba(12,32,60,0.18)');
  drawTextFit(ctx, 'CANCI\u00d3N INFANTIL', 88, 64, 306, 38, {
    font: '900 32px Arial',
    color: '#123055',
    strokeColor: 'rgba(255,255,255,0.72)',
    strokeWidth: 5
  });
  drawSparkles(ctx, 1280, 720, 16);
  await writeFile(thumbnailPath, canvas.toBuffer('image/jpeg', { quality: 0.94 }));
}

async function renderContactSheet(scenes) {
  const cols = 4;
  const thumbW = 430;
  const thumbH = 242;
  const labelH = 48;
  const gap = 22;
  const pad = 26;
  const rows = Math.ceil(scenes.length / cols);
  const sheetW = pad * 2 + cols * thumbW + (cols - 1) * gap;
  const sheetH = pad * 2 + rows * (thumbH + labelH) + (rows - 1) * gap;
  const canvas = createCanvas(sheetW, sheetH);
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f3f6fb';
  ctx.fillRect(0, 0, sheetW, sheetH);

  for (let index = 0; index < scenes.length; index += 1) {
    const scene = scenes[index];
    const col = index % cols;
    const row = Math.floor(index / cols);
    const x = pad + col * (thumbW + gap);
    const y = pad + row * (thumbH + labelH + gap);
    const img = await cachedImage(path.join(PROJECT_DIR, scene.image));

    drawRoundedPanel(ctx, x - 5, y - 5, thumbW + 10, thumbH + labelH + 10, 12, '#ffffff', 'rgba(12,32,60,0.12)');
    drawCoverImage(ctx, img, x, y, thumbW, thumbH);
    ctx.fillStyle = '#26374f';
    ctx.font = '700 22px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${scene.id}  ${path.basename(scene.image)}`, x + thumbW / 2, y + thumbH + labelH / 2);
  }

  await writeFile(contactSheetPath, canvas.toBuffer('image/jpeg', { quality: 0.92 }));
}

function countriesForScene(scene) {
  if (explicitCountries[scene.id]) {
    return explicitCountries[scene.id];
  }

  return (scene.countries || [])
    .map((country) => flagAliases.get(country) || country)
    .filter((country) => flags[country]);
}

function buildMetadata(scene, timelineScene, countries, imageFile) {
  return {
    audioCueId: scene.audioCueId,
    imageId: scene.id,
    start: scene.start,
    end: scene.end,
    duration: scene.duration,
    imageFile,
    imagePath: `03_assets/imagenes_16x9_3d_ref/${imageFile}`,
    lyricCue: scene.lyricCue,
    visualDescription: timelineScene?.visualDescription || scene.note,
    visualCorrection: 'Referencia 3D aprobada del canal con Dinocho consistente; banderas reales colocadas como capas verificadas.',
    countries: countries.map((country) => flags[country].label),
    overlayType: countries.length ? 'flag lesson card' : 'story/pedagogy card',
    safetyNotes: 'Sin competencia, burla, sustos ni estereotipos. La bandera se presenta como simbolo de lugares, historias y respeto.'
  };
}

function buildPromptDoc(metadata) {
  const lines = [
    '# Prompts visuales corregidos - Dinocho y las Banderas del Mundo',
    '',
    'Regla base: mantener Dinocho 3D del canal, verde con panza crema, sin ropa ni accesorios nuevos. Las banderas no se generan con IA: se insertan como overlays verificados.',
    ''
  ];

  for (const scene of metadata) {
    lines.push(`## ${scene.imageId} / ${scene.audioCueId} / ${scene.start}s-${scene.end}s`);
    lines.push(`- Archivo: \`${scene.imagePath}\``);
    lines.push(`- Letra: ${scene.lyricCue}`);
    lines.push(`- Descripcion: ${scene.visualDescription}`);
    lines.push(`- Paises/banderas: ${scene.countries.length ? scene.countries.join(', ') : 'ninguno especifico; contexto cultural general'}`);
    lines.push(`- Nota visual: ${scene.visualCorrection}`);
    lines.push('');
  }

  return `${lines.join('\n')}\n`;
}

async function drawLargeFlagLesson(ctx, country, scene, timelineScene) {
  const x = scene.id === 'IMG021' ? 76 : 1218;
  const y = scene.id === 'IMG021' ? 90 : 138;
  const w = scene.id === 'IMG021' ? 500 : 572;
  const h = 412;
  await drawFlagCard(ctx, country, x, y, w, h, { large: true });
  drawLessonCaption(ctx, scene, timelineScene, x, y + h + 22, w);
}

async function drawPairFlagLesson(ctx, countries, scene) {
  const panelX = 890;
  const panelY = 105;
  const panelW = 790;
  const panelH = 526;
  drawRoundedPanel(ctx, panelX, panelY, panelW, panelH, 24, 'rgba(255,255,255,0.9)', 'rgba(18,38,70,0.18)');
  drawTitle(ctx, panelX + 42, panelY + 36, 'Miramos dos banderas');

  const cardW = 320;
  const cardH = 252;
  await drawFlagCard(ctx, countries[0], panelX + 54, panelY + 128, cardW, cardH, { large: false });
  await drawFlagCard(ctx, countries[1], panelX + 414, panelY + 128, cardW, cardH, { large: false });
  drawSmallText(ctx, 'Color por color, forma por forma', panelX + 58, panelY + 430, panelW - 116, 34, '#173255');
}

async function drawFlagGridLesson(ctx, countries, scene) {
  const panelX = scene.id === 'IMG019' ? 780 : 650;
  const panelY = 88;
  const panelW = scene.id === 'IMG019' ? 1000 : 1110;
  const panelH = countries.length > 4 ? 660 : 440;
  drawRoundedPanel(ctx, panelX, panelY, panelW, panelH, 24, 'rgba(255,255,255,0.9)', 'rgba(18,38,70,0.18)');
  drawTitle(ctx, panelX + 42, panelY + 32, scene.id === 'IMG019' ? 'Hay muchas mas' : 'Banderas que vimos');

  const cols = countries.length > 4 ? 3 : countries.length;
  const cardW = countries.length > 4 ? 270 : 240;
  const cardH = countries.length > 4 ? 206 : 188;
  const gap = countries.length > 4 ? 30 : 24;
  const startX = panelX + 48;
  const startY = panelY + 118;

  for (let i = 0; i < countries.length; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    await drawFlagCard(ctx, countries[i], startX + col * (cardW + gap), startY + row * (cardH + 34), cardW, cardH, { compact: true });
  }
}

async function drawStoryLesson(ctx, scene, timelineScene) {
  if (['IMG003', 'IMG004', 'IMG005', 'IMG014', 'IMG020'].includes(scene.id)) {
    drawMethodPanel(ctx, scene.id);
    return;
  }

  if (scene.id === 'IMG012') {
    drawNoContestPanel(ctx);
    return;
  }

  if (['IMG015', 'IMG023', 'IMG024'].includes(scene.id)) {
    drawShapesPanel(ctx);
    return;
  }

  if (scene.id === 'IMG013') {
    drawStoryBookPanel(ctx);
    return;
  }

  drawRoundedPanel(ctx, 1035, 86, 676, 380, 24, 'rgba(255,255,255,0.86)', 'rgba(18,38,70,0.16)');
  drawTitle(ctx, 1078, 124, scene.id === 'IMG031' ? 'Respeto y alegria' : 'Hola, hola, mundo');
  await drawMiniFlagStrip(ctx, ['Argentina', 'Mexico', 'Brasil', 'Canada', 'Japon'], 1082, 198, 104, 80, 18);
  drawSmallText(ctx, shortCaption(scene, timelineScene), 1080, 320, 586, 42, '#173255');
}

function drawMethodPanel(ctx, sceneId) {
  const x = 1035;
  const y = 82;
  const w = 660;
  const h = sceneId === 'IMG020' ? 430 : 388;
  drawRoundedPanel(ctx, x, y, w, h, 24, 'rgba(255,255,255,0.88)', 'rgba(18,38,70,0.18)');
  drawTitle(ctx, x + 44, y + 38, sceneId === 'IMG004' ? 'Una por vez' : 'Miro, pregunto, saludo');

  const steps = [
    ['1', 'MIRO', '#5fc9ff'],
    ['2', 'PREGUNTO', '#ffd35d'],
    ['3', 'SALUDO', '#69d781']
  ];

  for (let i = 0; i < steps.length; i += 1) {
    const [num, label, color] = steps[i];
    const sx = x + 52 + i * 202;
    const sy = y + 132;
    drawRoundedPanel(ctx, sx, sy, 160, 160, 20, color, 'rgba(18,38,70,0.14)');
    ctx.fillStyle = '#123055';
    ctx.font = '900 62px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(num, sx + 80, sy + 58);
    drawSmallText(ctx, label, sx + 12, sy + 106, 136, 30, '#123055');
  }

  drawSmallText(ctx, 'Aprendo con calma y respeto', x + 72, y + 326, w - 144, 34, '#173255');
}

function drawNoContestPanel(ctx) {
  const x = 1025;
  const y = 92;
  drawRoundedPanel(ctx, x, y, 642, 390, 24, 'rgba(255,255,255,0.9)', 'rgba(18,38,70,0.18)');
  drawTitle(ctx, x + 48, y + 42, 'No es concurso');

  ctx.strokeStyle = '#ff5964';
  ctx.lineWidth = 18;
  ctx.beginPath();
  ctx.arc(x + 128, y + 192, 62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 86, y + 150);
  ctx.lineTo(x + 170, y + 234);
  ctx.stroke();

  drawRoundedPanel(ctx, x + 246, y + 130, 214, 136, 18, '#ddf7e9', 'rgba(18,38,70,0.12)');
  ctx.fillStyle = '#28a46b';
  ctx.font = '900 84px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('\u2665', x + 353, y + 198);
  drawSmallText(ctx, 'Nadie tiene que ganar', x + 78, y + 304, 492, 38, '#173255');
}

function drawShapesPanel(ctx) {
  const x = 1000;
  const y = 82;
  drawRoundedPanel(ctx, x, y, 682, 424, 24, 'rgba(255,255,255,0.88)', 'rgba(18,38,70,0.18)');
  drawTitle(ctx, x + 46, y + 38, 'Color por color');

  const shapes = [
    ['stripe', '#5fc9ff'],
    ['circle', '#ff5964'],
    ['star', '#ffd35d'],
    ['leaf', '#69d781'],
    ['sun', '#ff9f43']
  ];

  for (let i = 0; i < shapes.length; i += 1) {
    const sx = x + 56 + i * 118;
    const sy = y + 150;
    drawRoundedPanel(ctx, sx, sy, 92, 92, 18, '#ffffff', 'rgba(18,38,70,0.12)');
    ctx.fillStyle = shapes[i][1];
    if (shapes[i][0] === 'stripe') {
      ctx.fillRect(sx + 20, sy + 20, 52, 14);
      ctx.fillRect(sx + 20, sy + 44, 52, 14);
      ctx.fillRect(sx + 20, sy + 68, 52, 8);
    } else if (shapes[i][0] === 'circle') {
      ctx.beginPath();
      ctx.arc(sx + 46, sy + 46, 30, 0, Math.PI * 2);
      ctx.fill();
    } else if (shapes[i][0] === 'star') {
      drawStar(ctx, sx + 46, sy + 46, 34, 15);
    } else if (shapes[i][0] === 'leaf') {
      ctx.save();
      ctx.translate(sx + 46, sy + 48);
      ctx.rotate(-0.65);
      ctx.beginPath();
      ctx.ellipse(0, 0, 34, 18, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else {
      ctx.beginPath();
      ctx.arc(sx + 46, sy + 46, 28, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  drawSmallText(ctx, 'Rayas, hojas, soles, estrellas y circulos', x + 72, y + 310, 538, 38, '#173255');
}

function drawStoryBookPanel(ctx) {
  const x = 990;
  const y = 96;
  drawRoundedPanel(ctx, x, y, 700, 410, 24, 'rgba(255,255,255,0.9)', 'rgba(18,38,70,0.18)');
  drawTitle(ctx, x + 48, y + 42, 'Cada bandera cuenta');
  drawRoundedPanel(ctx, x + 72, y + 140, 250, 166, 20, '#ffecc7', 'rgba(18,38,70,0.12)');
  drawRoundedPanel(ctx, x + 334, y + 140, 250, 166, 20, '#dcefff', 'rgba(18,38,70,0.12)');
  drawSmallText(ctx, 'una historia', x + 94, y + 196, 206, 32, '#173255');
  drawSmallText(ctx, 'un lugar', x + 378, y + 196, 166, 32, '#173255');
  drawSmallText(ctx, 'Miramos con curiosidad y respeto', x + 82, y + 332, 540, 34, '#173255');
}

async function drawFlagCard(ctx, country, x, y, w, h, options = {}) {
  const flag = flags[country];
  const img = await cachedImage(path.join(PROJECT_DIR, '03_assets', 'banderas_verificadas', flag.file));
  const radius = options.compact ? 14 : 20;
  drawRoundedPanel(ctx, x, y, w, h, radius, 'rgba(255,255,255,0.96)', 'rgba(18,38,70,0.2)');

  const pad = options.compact ? 16 : 22;
  const labelSpace = options.compact ? 46 : options.large ? 82 : 66;
  const ix = x + pad;
  const iy = y + pad;
  const iw = w - pad * 2;
  const ih = h - pad * 2 - labelSpace;
  drawImageContain(ctx, img, ix, iy, iw, ih);

  ctx.fillStyle = '#173255';
  ctx.font = options.large ? '900 44px Arial' : options.compact ? '800 24px Arial' : '900 34px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(flag.label, x + w / 2, y + h - labelSpace / 2 + (options.compact ? 4 : 0));

}

async function drawMiniFlagStrip(ctx, countries, x, y, cardW, cardH, gap) {
  for (let i = 0; i < countries.length; i += 1) {
    await drawFlagCard(ctx, countries[i], x + i * (cardW + gap), y, cardW, cardH, { compact: true });
  }
}

async function drawThumbnailFlagStrip(ctx, countries, x, y, cardW, cardH, gap) {
  for (let i = 0; i < countries.length; i += 1) {
    const country = countries[i];
    const flag = flags[country];
    const img = await cachedImage(path.join(PROJECT_DIR, '03_assets', 'banderas_verificadas', flag.file));
    const cardX = x + i * (cardW + gap);
    drawRoundedPanel(ctx, cardX, y, cardW, cardH, 12, 'rgba(255,255,255,0.94)', 'rgba(12,32,60,0.18)');
    drawImageContain(ctx, img, cardX + 10, y + 9, cardW - 20, cardH - 18);
  }
}

function drawLessonCaption(ctx, scene, timelineScene, x, y, w) {
  drawRoundedPanel(ctx, x, y, w, 122, 20, 'rgba(255,255,255,0.86)', 'rgba(18,38,70,0.14)');
  drawSmallText(ctx, shortCaption(scene, timelineScene), x + 34, y + 36, w - 68, 34, '#173255');
}

function shortCaption(scene, timelineScene) {
  const text = timelineScene?.visualDescription || scene.note || scene.lyricCue || '';

  if (scene.id === 'IMG031') return 'Saludamos al mundo con respeto y alegria';
  if (scene.id === 'IMG001') return 'Dinocho descubre una feria llena de colores';
  if (scene.id === 'IMG002') return 'Hay muchas banderas para aprender';
  if (scene.id === 'IMG022') return 'La ronda vuelve: hola, hola, mundo';
  if (text.length <= 56) return text;
  return `${text.slice(0, 53).trim()}...`;
}

function drawTitle(ctx, x, y, text) {
  ctx.font = '900 44px Arial';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(255,255,255,0.78)';
  ctx.strokeText(text, x, y + 42);
  ctx.fillStyle = '#123055';
  ctx.fillText(text, x, y + 42);
}

function drawSmallText(ctx, text, x, y, w, lineHeight, color) {
  ctx.fillStyle = color;
  ctx.font = '800 30px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const words = text.split(/\s+/);
  const lines = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > w && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }

  if (current) lines.push(current);

  const startY = y + (lineHeight * Math.max(0, 2 - lines.length)) / 2;
  for (let i = 0; i < Math.min(lines.length, 3); i += 1) {
    ctx.fillText(lines[i], x + w / 2, startY + i * lineHeight);
  }
}

function drawTextFit(ctx, text, x, y, w, h, options) {
  let size = Number(options.font.match(/(\d+)px/)?.[1] || 48);
  const weight = options.font.split(' ')[0] || '900';
  const family = options.font.replace(/^.*px\s+/, '') || 'Arial';

  do {
    ctx.font = `${weight} ${size}px ${family}`;
    size -= 2;
  } while (ctx.measureText(text).width > w && size > 18);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  if (options.strokeColor && options.strokeWidth) {
    ctx.lineWidth = options.strokeWidth;
    ctx.strokeStyle = options.strokeColor;
    ctx.strokeText(text, x, y + h / 2);
  }
  ctx.fillStyle = options.color;
  ctx.fillText(text, x, y + h / 2);
}

function drawScenePill(ctx, imageId, audioCueId, start, end) {
  const label = `${imageId} / ${audioCueId} / ${start}s-${end}s`;
  ctx.save();
  ctx.globalAlpha = 0.74;
  drawRoundedPanel(ctx, 44, 1000, 330, 42, 14, 'rgba(255,255,255,0.72)', 'rgba(18,38,70,0.08)');
  ctx.restore();
  ctx.fillStyle = 'rgba(18,38,70,0.72)';
  ctx.font = '700 20px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 209, 1021);
}

function drawWarmFinish(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, 'rgba(255,244,214,0.08)');
  gradient.addColorStop(0.58, 'rgba(255,255,255,0.00)');
  gradient.addColorStop(1, 'rgba(255,197,120,0.08)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawSparkles(ctx, WIDTH, HEIGHT, 9);
}

function drawSparkles(ctx, w, h, count) {
  const points = [
    [0.72, 0.18], [0.86, 0.22], [0.64, 0.74], [0.91, 0.68], [0.52, 0.15],
    [0.78, 0.86], [0.34, 0.2], [0.44, 0.78], [0.18, 0.18], [0.58, 0.52],
    [0.12, 0.72], [0.95, 0.45], [0.48, 0.37], [0.26, 0.88], [0.82, 0.5],
    [0.66, 0.33]
  ];
  for (let i = 0; i < Math.min(count, points.length); i += 1) {
    const [px, py] = points[i];
    drawStar(ctx, px * w, py * h, 15 + (i % 3) * 5, 6 + (i % 2) * 3, `rgba(255,216,82,${0.42 + (i % 4) * 0.08})`);
  }
}

function drawCoverImage(ctx, img, x, y, w, h) {
  const scale = Math.max(w / img.width, h / img.height);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (img.width - sw) / 2;
  const sy = (img.height - sh) / 2;
  ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
}

function drawImageContain(ctx, img, x, y, w, h) {
  const scale = Math.min(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
}

function drawRoundedPanel(ctx, x, y, w, h, radius, fill, shadow) {
  ctx.save();
  if (shadow) {
    ctx.shadowColor = shadow;
    ctx.shadowBlur = 20;
    ctx.shadowOffsetY = 8;
  }
  roundRect(ctx, x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawStar(ctx, cx, cy, outer, inner, fill = 'rgba(255,216,82,0.72)') {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (Math.PI * i) / 5;
    const radius = i % 2 === 0 ? outer : inner;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

async function cachedImage(filePath) {
  if (!imageCache.has(filePath)) {
    imageCache.set(filePath, await loadImage(filePath));
  }
  return imageCache.get(filePath);
}
