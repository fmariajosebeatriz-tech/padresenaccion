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
const outputDir = path.join(PROJECT_DIR, '03_assets', 'imagenes_16x9_escuela_feria');
const thumbnailPath = path.join(PROJECT_DIR, '03_assets', 'miniaturas', 'miniatura_dinocho_banderas_del_mundo.jpg');
const metadataPath = path.join(PROJECT_DIR, '03_assets', 'image_scene_metadata_escuela_feria.json');
const promptsPath = path.join(PROJECT_DIR, '02_prompts', 'prompts_imagenes_escuela_feria.md');
const contactSheetPath = path.join(PROJECT_DIR, '01_documentos', 'contact_sheet_escenas_escuela_feria.jpg');

const school = (file) => path.join(ROOT, 'Videos', 'Dinocho_Va_a_la_Escuela', '03_assets', 'imagenes', file);
const garden = (file) => path.join(ROOT, 'Videos', 'Dinocho_Va_al_Jardin', '03_assets', 'imagenes', file);

const flags = {
  Argentina: { file: 'argentina_w640.png', label: 'Argentina', hint: 'cielo, blanco y sol' },
  Mexico: { file: 'mexico_w640.png', label: 'M\u00e9xico', hint: 'tres colores y escudo' },
  Brasil: { file: 'brasil_w640.png', label: 'Brasil', hint: 'verde, amarillo y azul' },
  Canada: { file: 'canada_w640.png', label: 'Canad\u00e1', hint: 'hoja roja' },
  Espana: { file: 'espana_w640.png', label: 'Espa\u00f1a', hint: 'rojo y amarillo' },
  Japon: { file: 'japon_w640.png', label: 'Jap\u00f3n', hint: 'circulo rojo' },
  India: { file: 'india_w640.png', label: 'India', hint: 'rueda azul' },
  Sudafrica: { file: 'sudafrica_w640.png', label: 'Sud\u00e1frica', hint: 'muchos colores juntos' },
  Australia: { file: 'australia_w640.png', label: 'Australia', hint: 'estrellas' }
};

const defaultCountries = ['Argentina', 'Mexico', 'Brasil', 'Canada', 'Espana', 'Japon'];

const groupBuntingScenes = new Set(['IMG006', 'IMG007', 'IMG012', 'IMG022', 'IMG025', 'IMG027', 'IMG031']);
const teacherMomentScenes = new Set(['IMG003', 'IMG026']);
const phraseMethodScenes = new Set(['IMG005', 'IMG014', 'IMG022', 'IMG027']);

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

const childFont = '"Comic Sans MS", "Trebuchet MS", Arial';

const sceneBase = {
  IMG001: school('03_escuela_esperando.png'),
  IMG002: school('17_letras_cuentos_pizarron.png'),
  IMG003: school('15_maestra_hola.png'),
  IMG004: school('17_letras_cuentos_pizarron.png'),
  IMG005: school('17_letras_cuentos_pizarron.png'),
  IMG006: school('13_risa_cancion.png'),
  IMG007: school('28_amigos_cantar_seguir.png'),
  IMG008: school('17_letras_cuentos_pizarron.png'),
  IMG009: school('17_letras_cuentos_pizarron.png'),
  IMG010: school('17_letras_cuentos_pizarron.png'),
  IMG011: school('17_letras_cuentos_pizarron.png'),
  IMG012: school('18_nuevos_amigos.png'),
  IMG013: school('21_aprender_jugando_brilla.png'),
  IMG014: school('17_letras_cuentos_pizarron.png'),
  IMG015: school('17_letras_cuentos_pizarron.png'),
  IMG016: school('17_letras_cuentos_pizarron.png'),
  IMG017: school('17_letras_cuentos_pizarron.png'),
  IMG018: school('17_letras_cuentos_pizarron.png'),
  IMG019: school('17_letras_cuentos_pizarron.png'),
  IMG020: school('17_letras_cuentos_pizarron.png'),
  IMG021: school('17_letras_cuentos_pizarron.png'),
  IMG022: school('17_letras_cuentos_pizarron.png'),
  IMG023: school('17_letras_cuentos_pizarron.png'),
  IMG024: school('17_letras_cuentos_pizarron.png'),
  IMG025: school('13_risa_cancion.png'),
  IMG026: school('15_maestra_hola.png'),
  IMG027: school('17_letras_cuentos_pizarron.png'),
  IMG028: school('17_letras_cuentos_pizarron.png'),
  IMG029: school('17_letras_cuentos_pizarron.png'),
  IMG030: school('17_letras_cuentos_pizarron.png'),
  IMG031: school('28_amigos_cantar_seguir.png')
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
  scene.image = `03_assets/imagenes_16x9_escuela_feria/${imageFile}`;
  generatedMetadata.push(buildMetadata(scene, timelineScene, countries, imageFile));
}

config.imageMetadata = '03_assets/image_scene_metadata_escuela_feria.json';
config.productionNotes = {
  ...config.productionNotes,
  visualCorrection: 'Set escuela/feria cultural: pancarta y banderines infantiles; banderas verificadas sin fichas rigidas; frases como palabras flotantes.'
};

await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
await writeFile(metadataPath, `${JSON.stringify({
  project: 'Dinocho y las Banderas del Mundo',
  generatedAt: new Date().toISOString(),
  visualStandard: 'Feria cultural escolar 3D con pancartas, banderines, pizarron y palabras flotantes; banderas reales como capas verificadas.',
  scenes: generatedMetadata
}, null, 2)}\n`, 'utf8');
await writeFile(promptsPath, buildPromptDoc(generatedMetadata), 'utf8');

timeline.scenes = timeline.scenes.map((item) => ({
  ...item,
  imagePath: `03_assets/imagenes_16x9_escuela_feria/${item.imageFile}`
}));
if (!timeline.note.includes('Set escuela/feria cultural')) {
  timeline.note = `${timeline.note} Set escuela/feria cultural con banderas en pizarron, mural o stand.`;
}
await writeFile(timelinePath, `${JSON.stringify(timeline, null, 2)}\n`, 'utf8');

await renderThumbnail();
await renderContactSheet(config.scenes);

console.log(`Escenas escuela/feria: ${outputDir}`);
console.log(`Miniatura escuela/feria: ${thumbnailPath}`);
console.log(`Metadata: ${metadataPath}`);
console.log(`Hoja de contacto: ${contactSheetPath}`);

async function renderScene({ scene, timelineScene, countries, outPath }) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');
  const base = await cachedImage(sceneBase[scene.id] || school('17_letras_cuentos_pizarron.png'));

  drawCoverImage(ctx, base, 0, 0, WIDTH, HEIGHT);
  drawWarmFinish(ctx);

  if (scene.id === 'IMG001') {
    await drawEntranceFairSign(ctx, countries);
  } else if (phraseMethodScenes.has(scene.id)) {
    drawMethodBlackboard(ctx, scene.id);
  } else if (teacherMomentScenes.has(scene.id)) {
    await drawTeacherMomentDetails(ctx, countries);
  } else if (groupBuntingScenes.has(scene.id)) {
    await drawGroupBuntingDetails(ctx, countries, scene);
  } else if (['IMG004', 'IMG020'].includes(scene.id)) {
    drawMethodBlackboard(ctx, scene.id);
  } else if (scene.id === 'IMG012') {
    drawNoContestBoard(ctx);
  } else if (['IMG015', 'IMG023', 'IMG024'].includes(scene.id)) {
    drawShapesBlackboard(ctx);
  } else if (scene.id === 'IMG013') {
    drawStoryExhibit(ctx);
  } else if (countries.length === 1) {
    await drawSingleCountryBoard(ctx, countries[0], scene, timelineScene);
  } else if (countries.length === 2) {
    await drawPairCountryBoard(ctx, countries);
  } else if (countries.length >= 3) {
    await drawGridCountryBoard(ctx, countries, scene);
  } else {
    await drawGeneralFairBoard(ctx, scene, timelineScene);
  }

  await writeFile(outPath, canvas.toBuffer('image/png'));
}

async function renderThumbnail() {
  const canvas = createCanvas(1280, 720);
  const ctx = canvas.getContext('2d');
  const base = await cachedImage(school('03_escuela_esperando.png'));

  drawCoverImage(ctx, base, 0, 0, 1280, 720);
  const gradient = ctx.createLinearGradient(0, 0, 1280, 720);
  gradient.addColorStop(0, 'rgba(12,32,60,0.04)');
  gradient.addColorStop(0.58, 'rgba(12,32,60,0.18)');
  gradient.addColorStop(1, 'rgba(12,32,60,0.52)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 1280, 720);

  drawMiniChalkboard(ctx, 690, 80, 440, 286, 'FERIA DE BANDERAS');
  await drawFlagRow(ctx, ['Argentina', 'Mexico', 'Brasil'], 740, 184, 102, 68, 24, { label: false });
  await drawFlagRow(ctx, ['Canada', 'Espana', 'Japon'], 740, 276, 102, 68, 24, { label: false });

  drawRoundedPanel(ctx, 56, 456, 650, 180, 24, 'rgba(255,255,255,0.94)', 'rgba(12,32,60,0.24)');
  drawTextFit(ctx, 'BANDERAS', 90, 492, 590, 70, {
    font: '900 68px Arial',
    color: '#102a49',
    strokeColor: 'rgba(255,255,255,0.75)',
    strokeWidth: 8
  });
  drawTextFit(ctx, 'EN LA ESCUELA', 90, 562, 590, 58, {
    font: '900 50px Arial',
    color: '#ff5b5f',
    strokeColor: 'rgba(255,255,255,0.82)',
    strokeWidth: 8
  });

  drawRoundedPanel(ctx, 58, 50, 316, 68, 18, '#ffd54a', 'rgba(12,32,60,0.16)');
  drawTextFit(ctx, 'CANCI\u00d3N INFANTIL', 86, 66, 264, 36, {
    font: '900 30px Arial',
    color: '#123055',
    strokeColor: 'rgba(255,255,255,0.72)',
    strokeWidth: 5
  });
  drawSparkles(ctx, 1280, 720, 13);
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

  ctx.fillStyle = '#eef4f6';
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

async function drawEntranceFairSign(ctx, countries) {
  await drawFairCulturalBanner(ctx, countries.slice(0, 4), {
    x: 1166,
    y: 500,
    w: 650
  });
}

async function drawGeneralFairBoard(ctx, scene, timelineScene) {
  drawBoardPatch(ctx, 'FERIA CULTURAL');
  await drawFlagRow(ctx, ['Argentina', 'Mexico', 'Brasil', 'Canada'], 1036, 204, 142, 128, 28, { label: true, pin: false, tinyLabel: true });
  drawFloatingPhrase(ctx, shortCaption(scene, timelineScene), 1070, 438, 520, '#ffd75a', 31, -0.02);
}

async function drawSingleCountryBoard(ctx, country, scene, timelineScene) {
  drawBoardPatch(ctx, 'FERIA CULTURAL');
  await drawPinnedFlag(ctx, country, 1132, 184, 402, 298, { label: true, big: true, pin: false });
  drawFloatingPhrase(ctx, flags[country].hint, 1070, 508, 520, '#62c9ff', 30, 0.03);
}

async function drawPairCountryBoard(ctx, countries) {
  drawBoardPatch(ctx, 'FERIA CULTURAL');
  await drawPinnedFlag(ctx, countries[0], 1054, 226, 244, 194, { label: true, pin: false });
  await drawPinnedFlag(ctx, countries[1], 1370, 226, 244, 194, { label: true, pin: false });
  drawFloatingPhrase(ctx, 'Miramos colores y formas', 1072, 504, 520, '#70d98b', 30, -0.02);
}

async function drawGridCountryBoard(ctx, countries, scene) {
  drawBoardPatch(ctx, scene.id === 'IMG019' ? 'MURAL DE BANDERAS' : 'FERIA CULTURAL');

  const many = countries.length > 4;
  const four = countries.length === 4;
  const cols = many ? 3 : countries.length;
  const cardW = many ? 164 : four ? 136 : 166;
  const cardH = many ? 130 : four ? 118 : 132;
  const gap = many ? 22 : four ? 18 : 22;
  const startX = many ? 1048 : four ? 1044 : 1046;
  const startY = many ? 192 : four ? 244 : 236;
  await drawFlagGridOnBoard(ctx, countries, startX, startY, cardW, cardH, gap, cols, { label: true, pin: false, tinyLabel: many || four });
}

function drawMethodBlackboard(ctx, sceneId) {
  if (sceneId === 'IMG004' || sceneId === 'IMG020') {
    drawFloatingPhrase(ctx, sceneId === 'IMG004' ? 'Una por vez' : 'Empiezo mirando', 1024, 168, 520, '#ffd75a', 52, -0.04);
    drawFloatingWord(ctx, 'calma', 1160, 328, '#62c9ff', 48, 0.08);
    drawFloatingWord(ctx, 'respeto', 1358, 406, '#70d98b', 48, -0.06);
    drawAirShapes(ctx, 1098, 254);
    return;
  }

  drawAirShapes(ctx, 1134, 248);
}

function drawNoContestBoard(ctx) {
  drawBoardPatch(ctx, 'NO ES CONCURSO');
  ctx.save();
  ctx.strokeStyle = '#ff6970';
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(1168, 316, 50, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(1132, 280);
  ctx.lineTo(1204, 352);
  ctx.stroke();
  ctx.restore();

  drawRoundedPanel(ctx, 1340, 270, 168, 108, 18, '#dff8e9', 'rgba(0,0,0,0.1)');
  ctx.fillStyle = '#25a969';
  ctx.font = '900 64px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('\u2665', 1424, 326);
  drawChalkText(ctx, 'Nadie tiene que ganar', 1056, 492, 25, '#fff7cc', 560, 'center');
}

function drawShapesBlackboard(ctx) {
  drawBoardPatch(ctx, 'FORMAS Y COLORES');
  const items = [
    ['rayas', '#62c9ff'],
    ['sol', '#ffd75a'],
    ['hoja', '#70d98b'],
    ['estrella', '#ffd75a'],
    ['circulo', '#ff6970']
  ];
  for (let i = 0; i < items.length; i += 1) {
    const x = 1060 + i * 104;
    const y = 270;
    ctx.fillStyle = items[i][1];
    if (items[i][0] === 'rayas') {
      ctx.fillRect(x + 18, y + 21, 40, 10);
      ctx.fillRect(x + 18, y + 38, 40, 10);
      ctx.fillRect(x + 18, y + 55, 40, 7);
    } else if (items[i][0] === 'sol' || items[i][0] === 'circulo') {
      ctx.beginPath();
      ctx.arc(x + 38, y + 38, 23, 0, Math.PI * 2);
      ctx.fill();
    } else if (items[i][0] === 'estrella') {
      drawStar(ctx, x + 38, y + 38, 28, 12, items[i][1]);
    } else {
      ctx.save();
      ctx.translate(x + 38, y + 39);
      ctx.rotate(-0.6);
      ctx.beginPath();
      ctx.ellipse(0, 0, 26, 14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  drawFloatingPhrase(ctx, 'Rayas, hojas, soles y estrellas', 1062, 488, 548, '#ffffff', 30, -0.02);
}

function drawStoryExhibit(ctx) {
  drawSmallWallPoster(ctx, 72, 70, 292, 174, 'CADA BANDERA');
  drawFloatingWord(ctx, 'lugar', 96, 142, '#62c9ff', 30, -0.08);
  drawFloatingWord(ctx, 'historia', 212, 168, '#ffd75a', 28, 0.06);
  drawFloatingWord(ctx, 'respeto', 112, 216, '#70d98b', 30, 0.03);
}

async function drawTeacherMomentDetails(ctx, countries) {
  const list = countries.length ? countries : defaultCountries;
  await drawFlagBunting(ctx, list, {
    x: 500,
    y: 14,
    w: 64,
    h: 40,
    gap: 18,
    sag: 18,
    max: 6
  });
}

async function drawGroupBuntingDetails(ctx, countries, scene) {
  const list = countries.length ? countries : defaultCountries;
  const isOutside = ['IMG007', 'IMG027', 'IMG031'].includes(scene.id);
  await drawFlagBunting(ctx, list, {
    x: isOutside ? 120 : 150,
    y: isOutside ? 64 : 50,
    w: isOutside ? 92 : 76,
    h: isOutside ? 58 : 48,
    gap: isOutside ? 28 : 18,
    sag: isOutside ? 38 : 30,
    max: isOutside ? 7 : 6
  });

  if (scene.id === 'IMG012') {
    drawSmallWallPoster(ctx, 1312, 74, 260, 144, 'APRENDEMOS JUNTOS');
    ctx.fillStyle = '#ff6970';
    ctx.font = '900 62px Arial';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('\u2665', 1442, 166);
  }
}

async function drawFairCulturalBanner(ctx, countries, options) {
  const x = options.x;
  const y = options.y;
  const w = options.w;
  const list = countries.length ? countries : defaultCountries.slice(0, 4);

  drawRibbonTitle(ctx, 'FERIA CULTURAL', x + 18, y, w - 36, 86, '#ffd45a', '#ff6b5f');

  ctx.save();
  ctx.strokeStyle = 'rgba(255,247,204,0.9)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x + 40, y + 126);
  ctx.quadraticCurveTo(x + w / 2, y + 158, x + w - 40, y + 126);
  ctx.stroke();
  ctx.restore();

  const flagW = 116;
  const flagH = 72;
  const gap = 32;
  const total = list.length * flagW + (list.length - 1) * gap;
  const startX = x + (w - total) / 2;

  for (let i = 0; i < list.length; i += 1) {
    const px = startX + i * (flagW + gap);
    const py = y + 134 + Math.sin((i / Math.max(1, list.length - 1)) * Math.PI) * 24;
    await drawPinnedFlag(ctx, list[i], px, py, flagW, 118, {
      label: true,
      pin: false,
      tinyLabel: true,
      tilt: i % 2 === 0 ? -0.035 : 0.035
    });
  }

  drawAirShapes(ctx, x + 72, y + 48);
}

function drawRibbonTitle(ctx, text, x, y, w, h, fill, accent) {
  ctx.save();
  ctx.shadowColor = 'rgba(12,32,60,0.22)';
  ctx.shadowBlur = 18;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x + 34, y);
  ctx.lineTo(x + w - 34, y);
  ctx.lineTo(x + w, y + h / 2);
  ctx.lineTo(x + w - 34, y + h);
  ctx.lineTo(x + 34, y + h);
  ctx.lineTo(x, y + h / 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = accent;
  ctx.fillRect(x + 46, y + h - 12, w - 92, 8);
  ctx.restore();

  drawBoardLabel(ctx, text, x + 58, y + 19, w - 116, h - 38, '#102a49');
}

async function drawFlagBunting(ctx, countries, options) {
  const list = countries.slice(0, options.max || countries.length);
  const total = list.length * options.w + (list.length - 1) * options.gap;
  const startX = options.x + Math.max(0, (WIDTH - options.x * 2 - total) / 2);
  const lineY = options.y;

  ctx.save();
  ctx.strokeStyle = 'rgba(255,247,204,0.82)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(startX - 28, lineY);
  for (let i = 0; i < list.length; i += 1) {
    const px = startX + i * (options.w + options.gap) + options.w / 2;
    const py = lineY + Math.sin((i / Math.max(1, list.length - 1)) * Math.PI) * options.sag;
    if (i === 0) ctx.lineTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.lineTo(startX + total + 28, lineY);
  ctx.stroke();
  ctx.restore();

  for (let i = 0; i < list.length; i += 1) {
    const x = startX + i * (options.w + options.gap);
    const y = lineY + 8 + Math.sin((i / Math.max(1, list.length - 1)) * Math.PI) * options.sag;
    await drawPinnedFlag(ctx, list[i], x, y, options.w, options.h, { label: false, pin: false, tiny: true, tilt: i % 2 === 0 ? -0.03 : 0.03 });
  }
}

async function drawFlagGridOnBoard(ctx, countries, x, y, cardW, cardH, gap, cols, options) {
  for (let i = 0; i < countries.length; i += 1) {
    const col = i % cols;
    const row = Math.floor(i / cols);
    await drawPinnedFlag(ctx, countries[i], x + col * (cardW + gap), y + row * (cardH + gap), cardW, cardH, options);
  }
}

async function drawFlagRow(ctx, countries, x, y, cardW, cardH, gap, options = {}) {
  for (let i = 0; i < countries.length; i += 1) {
    await drawPinnedFlag(ctx, countries[i], x + i * (cardW + gap), y, cardW, cardH, options);
  }
}

async function drawPinnedFlag(ctx, country, x, y, w, h, options = {}) {
  const flag = flags[country];
  const img = await cachedImage(path.join(PROJECT_DIR, '03_assets', 'banderas_verificadas', flag.file));
  const labelSpace = options.label ? (options.big ? 76 : options.tinyLabel ? 32 : 46) : 0;
  const inset = options.tiny ? 0 : options.big ? 12 : 8;
  const flagTop = y + (options.tiny ? 0 : options.big ? 18 : 12);
  const flagHeight = h - (flagTop - y) - labelSpace - (options.big ? 18 : 8);

  drawFlagImage(ctx, img, x + inset, flagTop, w - inset * 2, flagHeight, {
    tilt: options.tilt || 0,
    shadow: !options.tiny
  });

  if (options.label) {
    drawCountryLabel(ctx, flag.label, x + 14, y + h - labelSpace + 2, w - 28, labelSpace - 6, {
      big: options.big,
      tiny: options.tinyLabel
    });
  }
}

function drawFlagImage(ctx, img, x, y, w, h, options = {}) {
  const scale = Math.min(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  const cx = dx + dw / 2;
  const cy = dy + dh / 2;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(options.tilt || 0);
  if (options.shadow) {
    ctx.shadowColor = 'rgba(12,32,60,0.24)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetY = 7;
  }
  roundRect(ctx, -dw / 2 - 5, -dh / 2 - 5, dw + 10, dh + 10, 7);
  ctx.fillStyle = 'rgba(255,250,232,0.86)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  roundRect(ctx, -dw / 2, -dh / 2, dw, dh, 5);
  ctx.clip();
  ctx.drawImage(img, -dw / 2, -dh / 2, dw, dh);
  ctx.restore();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(options.tilt || 0);
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4;
  roundRect(ctx, -dw / 2 - 3, -dh / 2 - 3, dw + 6, dh + 6, 7);
  ctx.stroke();
  ctx.restore();
}

function drawCountryLabel(ctx, text, x, y, w, h, options = {}) {
  ctx.save();
  let size = options.big ? 46 : options.tiny ? 19 : 27;
  do {
    ctx.font = `900 ${size}px ${childFont}`;
    size -= 1;
  } while (ctx.measureText(text).width > w && size > 12);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = options.big ? 7 : 4;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.fillStyle = '#102a49';
  ctx.strokeText(text, x + w / 2, y + h / 2);
  ctx.fillText(text, x + w / 2, y + h / 2);
  ctx.restore();
}

function drawTape(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.12);
  ctx.fillStyle = 'rgba(255,216,108,0.72)';
  ctx.fillRect(-size / 2, -7, size, 14);
  ctx.restore();
}

function drawBlackboard(ctx, x, y, w, h, title) {
  drawRoundedPanel(ctx, x - 18, y - 18, w + 36, h + 36, 22, '#b87943', 'rgba(0,0,0,0.28)');
  drawRoundedPanel(ctx, x, y, w, h, 14, '#235f43', 'rgba(0,0,0,0.12)');
  ctx.save();
  ctx.globalAlpha = 0.12;
  ctx.strokeStyle = '#ffffff';
  for (let i = 0; i < 18; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 24 + i * 44, y + 18);
    ctx.lineTo(x + 10 + i * 44, y + h - 18);
    ctx.stroke();
  }
  ctx.restore();
  drawChalkText(ctx, title, x + 44, y + 52, 38, '#fff7cc', w - 88, 'left');
}

function drawBoardPatch(ctx, title, x = 1014, y = 84, w = 656, h = 456) {
  drawRoundedPanel(ctx, x, y, w, h, 12, 'rgba(35,95,67,0.88)', 'rgba(0,0,0,0.08)');
  ctx.save();
  ctx.strokeStyle = 'rgba(255,247,204,0.22)';
  ctx.lineWidth = 4;
  roundRect(ctx, x + 8, y + 8, w - 16, h - 16, 10);
  ctx.stroke();
  ctx.restore();
  drawChalkText(ctx, title, x + 34, y + 52, 30, '#fff7cc', w - 68, 'left');
}

function drawOutdoorStand(ctx, x, y, w, h, title) {
  drawRoundedPanel(ctx, x, y, w, h, 24, 'rgba(255,253,244,0.92)', 'rgba(12,32,60,0.2)');
  ctx.fillStyle = '#ffcf5a';
  ctx.fillRect(x + 26, y + 24, w - 52, 72);
  drawBoardLabel(ctx, title, x + 54, y + 38, w - 108, 44, '#102a49');
  ctx.fillStyle = '#8b5a2b';
  ctx.fillRect(x + 78, y + h - 22, 34, 220);
  ctx.fillRect(x + w - 112, y + h - 22, 34, 220);
}

function drawCorkBoard(ctx, x, y, w, h, title) {
  drawRoundedPanel(ctx, x - 18, y - 18, w + 36, h + 36, 22, '#9a622e', 'rgba(0,0,0,0.28)');
  drawRoundedPanel(ctx, x, y, w, h, 14, '#c78b51', 'rgba(0,0,0,0.12)');
  drawBoardLabel(ctx, title, x + 42, y + 40, w - 84, 40, '#fff7cc');
}

function drawSmallWallPoster(ctx, x, y, w, h, title) {
  drawRoundedPanel(ctx, x - 8, y - 8, w + 16, h + 16, 14, '#b87943', 'rgba(0,0,0,0.16)');
  drawRoundedPanel(ctx, x, y, w, h, 10, '#235f43', 'rgba(0,0,0,0.08)');
  drawBoardLabel(ctx, title, x + 16, y + 22, w - 32, 30, '#fff7cc');
}

function drawMiniChalkboard(ctx, x, y, w, h, title) {
  drawRoundedPanel(ctx, x - 12, y - 12, w + 24, h + 24, 20, '#b87943', 'rgba(0,0,0,0.24)');
  drawRoundedPanel(ctx, x, y, w, h, 14, '#235f43', 'rgba(0,0,0,0.12)');
  drawChalkText(ctx, title, x + 44, y + 64, 34, '#fff7cc', w - 88, 'center');
}

function drawPinnedNote(ctx, x, y, w, h, text) {
  drawRoundedPanel(ctx, x, y, w, h, 14, '#fff9d9', 'rgba(0,0,0,0.18)');
  drawPin(ctx, x + w / 2, y + 18);
  drawBoardLabel(ctx, text, x + 22, y + 58, w - 44, 36, '#102a49');
}

function drawPin(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = '#ff6b5e';
  ctx.beginPath();
  ctx.arc(x, y, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(90,35,30,0.3)';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function drawChalkText(ctx, text, x, y, size, color, maxWidth, align = 'left') {
  ctx.save();
  ctx.fillStyle = color;
  ctx.font = `900 ${size}px Arial`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(255,255,255,0.32)';
  ctx.shadowBlur = 1.5;
  const lines = wrapText(ctx, text, maxWidth);
  for (let i = 0; i < Math.min(lines.length, 3); i += 1) {
    const lineX = align === 'center' ? x + maxWidth / 2 : x;
    ctx.fillText(lines[i], lineX, y + i * (size * 1.15));
  }
  ctx.restore();
}

function drawBoardLabel(ctx, text, x, y, w, h, color) {
  ctx.save();
  let size = Math.min(36, h);
  do {
    ctx.font = `900 ${size}px Arial`;
    size -= 1;
  } while (ctx.measureText(text).width > w && size > 16);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.strokeText(text, x + w / 2, y + h / 2);
  ctx.fillText(text, x + w / 2, y + h / 2);
  ctx.restore();
}

function drawFloatingPhrase(ctx, text, x, y, w, color, baseSize, rotation = 0) {
  const safeText = String(text || '').replace(/\s+/g, ' ').trim();
  if (!safeText) return;

  ctx.save();
  ctx.translate(x + w / 2, y);
  ctx.rotate(rotation);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(12,32,60,0.18)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 4;

  let size = baseSize;
  do {
    ctx.font = `900 ${size}px ${childFont}`;
    size -= 1;
  } while (ctx.measureText(safeText).width > w && size > 19);

  ctx.lineWidth = 7;
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.fillStyle = color;
  ctx.strokeText(safeText, 0, 0);
  ctx.fillText(safeText, 0, 0);
  ctx.restore();
}

function drawFloatingWord(ctx, text, x, y, color, size, rotation = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${size}px ${childFont}`;
  ctx.shadowColor = 'rgba(12,32,60,0.18)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  ctx.lineWidth = Math.max(5, Math.round(size / 10));
  ctx.strokeStyle = 'rgba(255,255,255,0.92)';
  ctx.fillStyle = color;
  ctx.strokeText(text, 0, 0);
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

function drawAirShapes(ctx, x, y) {
  ctx.save();
  const shapes = [
    ['star', x, y, '#ffd75a'],
    ['circle', x + 94, y + 54, '#62c9ff'],
    ['triangle', x + 250, y - 10, '#70d98b'],
    ['star', x + 408, y + 82, '#ff6970'],
    ['circle', x + 520, y + 2, '#ffd75a']
  ];

  for (const [type, sx, sy, color] of shapes) {
    ctx.globalAlpha = 0.72;
    ctx.fillStyle = color;
    if (type === 'star') {
      drawStar(ctx, sx, sy, 24, 10, color);
    } else if (type === 'circle') {
      ctx.beginPath();
      ctx.arc(sx, sy, 19, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      ctx.moveTo(sx, sy - 22);
      ctx.lineTo(sx - 25, sy + 21);
      ctx.lineTo(sx + 25, sy + 21);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.restore();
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

function drawWarmFinish(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, 'rgba(255,244,214,0.08)');
  gradient.addColorStop(0.58, 'rgba(255,255,255,0)');
  gradient.addColorStop(1, 'rgba(255,197,120,0.08)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  drawSparkles(ctx, WIDTH, HEIGHT, 8);
}

function drawSparkles(ctx, w, h, count) {
  const points = [[0.18, 0.18], [0.72, 0.15], [0.86, 0.24], [0.64, 0.76], [0.91, 0.68], [0.34, 0.2], [0.44, 0.82], [0.78, 0.86], [0.52, 0.15], [0.58, 0.52], [0.12, 0.72], [0.95, 0.45], [0.48, 0.37]];
  for (let i = 0; i < Math.min(count, points.length); i += 1) {
    const [px, py] = points[i];
    drawStar(ctx, px * w, py * h, 15 + (i % 3) * 5, 6 + (i % 2) * 3, `rgba(255,216,82,${0.38 + (i % 4) * 0.08})`);
  }
}

function drawStar(ctx, cx, cy, outer, inner, fill = 'rgba(255,216,82,0.7)') {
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
    imagePath: `03_assets/imagenes_16x9_escuela_feria/${imageFile}`,
    lyricCue: scene.lyricCue,
    visualDescription: timelineScene?.visualDescription || scene.note,
    visualCorrection: 'Dinocho se ubica en aula, entrada escolar o feria cultural; banderas verificadas integradas como pancarta, banderines o pizarron, sin fichas rigidas.',
    countries: countries.map((country) => flags[country].label),
    overlayType: countries.length ? 'pancarta, banderines o pizarron escolar con banderas' : 'palabras flotantes, formas y feria cultural',
    safetyNotes: 'Sin competencia, burla, sustos ni estereotipos. La bandera se presenta como simbolo de lugares, historias y respeto.'
  };
}

function buildPromptDoc(metadata) {
  const lines = [
    '# Prompts visuales corregidos - escuela/feria cultural',
    '',
    'Regla base: Dinocho debe estar en escuela, jardin, aula, entrada escolar o feria cultural. Las banderas van como pancarta, banderines, pizarron o feria cultural; evitar fichas rigidas y carteles que tapen personajes. No usar escena de casa/juego domestico como base principal.',
    ''
  ];

  for (const scene of metadata) {
    lines.push(`## ${scene.imageId} / ${scene.audioCueId} / ${scene.start}s-${scene.end}s`);
    lines.push(`- Archivo: \`${scene.imagePath}\``);
    lines.push(`- Letra: ${scene.lyricCue}`);
    lines.push(`- Descripcion: ${scene.visualDescription}`);
    lines.push(`- Paises/banderas: ${scene.countries.length ? scene.countries.join(', ') : 'contexto cultural general'}`);
    lines.push(`- Nota visual: ${scene.visualCorrection}`);
    lines.push('');
  }

  return `${lines.join('\n')}\n`;
}

function shortCaption(scene, timelineScene) {
  const text = timelineScene?.visualDescription || scene.note || scene.lyricCue || '';
  if (scene.id === 'IMG031') return 'Saludamos al mundo con respeto y alegria';
  if (scene.id === 'IMG002') return 'Hay muchas banderas para aprender';
  if (scene.id === 'IMG022') return 'La ronda vuelve: hola, hola, mundo';
  if (text.length <= 52) return text;
  return `${text.slice(0, 49).trim()}...`;
}

function wrapText(ctx, text, maxWidth) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let current = '';
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width > maxWidth && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  }
  if (current) lines.push(current);
  return lines;
}

async function cachedImage(filePath) {
  if (!imageCache.has(filePath)) {
    imageCache.set(filePath, await loadImage(filePath));
  }
  return imageCache.get(filePath);
}
