import { createCanvas, loadImage } from 'canvas';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PROJECT_DIR = path.join(ROOT_DIR, 'Videos', 'Dinocho_Visita_a_sus_Abuelos');
const IMAGE_DIR = path.join(PROJECT_DIR, '03_assets', 'imagenes');
const MINI_DIR = path.join(PROJECT_DIR, '03_assets', 'miniaturas');
const W = 1920;
const H = 1080;

const paths = {
  dinocho: path.join(ROOT_DIR, 'Canal', '01_branding', 'personajes', 'dinocho', 'recortes', 'dinocho_canonico_fullbody_transparente_recortado.png'),
  dinochoBook: path.join(ROOT_DIR, 'Canal', '01_branding', 'personajes', 'papa_dino', 'recortes', 'papa_dino_3d_transparente_v1.png'),
  mama: path.join(ROOT_DIR, 'Canal', '01_branding', 'personajes', 'mama_dino', 'recortes', 'mama_dino_3d_transparente_v1.png'),
  reference: path.join(PROJECT_DIR, '03_assets', 'referencia_ia_abuelos.png'),
  logo: path.join(ROOT_DIR, 'Canal', '01_branding', 'assets_recomendados', 'watermark_dinocho_800x800.png')
};

await mkdir(IMAGE_DIR, { recursive: true });
await mkdir(MINI_DIR, { recursive: true });

const assets = {};
for (const [key, file] of Object.entries(paths)) {
  if (existsSync(file)) assets[key] = await loadImage(file);
}

const audioDuration = await probeAudioDuration();
const scenes = buildScenes(audioDuration);

for (const [index, scene] of scenes.entries()) {
  const canvas = createCanvas(W, H);
  const ctx = canvas.getContext('2d');
  drawScene(ctx, scene, index);
  const filename = `${String(index + 1).padStart(2, '0')}_${scene.slug}.png`;
  await writeFile(path.join(IMAGE_DIR, filename), canvas.toBuffer('image/png'));
  scene.image = `03_assets/imagenes/${filename}`;
}

await writeThumbnail();
await writeMetadata(scenes);
await writeConfig(scenes, audioDuration);
await writePromptList(scenes);

console.log(`Imagenes generadas: ${scenes.length}`);
console.log(`Duracion audio: ${audioDuration.toFixed(3)}s`);
console.log(`Carpeta: ${IMAGE_DIR}`);

async function probeAudioDuration() {
  const audio = path.join(PROJECT_DIR, '03_assets', 'audio', 'dinocho_visita_a_sus_abuelos.mp3');
  const fallback = 173.112;
  if (!existsSync(audio)) return fallback;
  try {
    const ffprobe = (await import('ffprobe-static')).default.path;
    const { spawnSync } = await import('node:child_process');
    const result = spawnSync(ffprobe, [
      '-v', 'error',
      '-show_entries', 'format=duration',
      '-of', 'default=nw=1:nk=1',
      audio
    ], { encoding: 'utf8' });
    const duration = Number(result.stdout.trim());
    return Number.isFinite(duration) && duration > 0 ? duration : fallback;
  } catch {
    return fallback;
  }
}

function buildScenes(totalDuration) {
  const base = [
    ['prepara_dibujo', 'Dinocho prepara un dibujo para los abuelos.', 'cuarto', 'dibujo', 'alegria'],
    ['elige_flor', 'Dinocho elige una flor de papel.', 'cuarto', 'flor', 'cuidado'],
    ['sale_con_papa', 'Dinocho sale con Papá Dino hacia la visita.', 'camino', 'dibujo', 'expectativa'],
    ['camina_jardin', 'Camina por un jardín tranquilo.', 'camino', 'jardin', 'alegria'],
    ['ve_casa_abuelos', 'Ve la casa cálida de sus abuelos.', 'casaExterior', 'casa', 'bienvenida'],
    ['abuelos_en_puerta', 'Abuela Dina y Abuelo Tato esperan en la puerta.', 'casaExterior', 'puerta', 'ternura'],
    ['quiere_correr', 'Dinocho quiere correr de emoción.', 'casaExterior', 'movimiento', 'impaciencia'],
    ['respira_123', 'Dinocho respira uno, dos, tres.', 'puerta', 'respirar', 'calma'],
    ['toca_puerta', 'Toca la puerta con suavidad.', 'puerta', 'mano', 'respeto'],
    ['saludo_carinio', 'Saluda con cariño antes de entrar.', 'sala', 'saludo', 'carinio'],
    ['abrazo_suavecito', 'Abrazo suavecito con los abuelos.', 'sala', 'abrazo', 'ternura'],
    ['muestra_dibujo', 'Dinocho muestra su dibujo.', 'sala', 'dibujo', 'orgullo'],
    ['merienda_mantel', 'Abuela Dina prepara la merienda.', 'comedor', 'merienda', 'hogar'],
    ['pan_con_miel', 'Pan, fruta y vasitos en la mesa.', 'comedor', 'pan', 'calidez'],
    ['album_familiar', 'Abuela Dina abre el álbum familiar.', 'sala', 'album', 'curiosidad'],
    ['mira_fotos', 'Dinocho mira las fotos con atención.', 'sala', 'fotos', 'asombro'],
    ['abuelo_cuenta', 'Abuelo Tato cuenta una historia.', 'sala', 'historia', 'atencion'],
    ['dinocho_pregunta', 'Dinocho pregunta con la manito levantada.', 'sala', 'pregunta', 'curiosidad'],
    ['tren_bloques', 'Arman un tren de bloques.', 'juego', 'tren', 'juego'],
    ['turno_abuelo', 'El abuelo mueve el tren por turnos.', 'juego', 'turnos', 'paciencia'],
    ['turno_dinocho', 'Dinocho espera y juega su turno.', 'juego', 'turnos', 'alegria'],
    ['abuela_canta', 'Abuela Dina canta con dulzura.', 'sala', 'cancion', 'musica'],
    ['palmas_familia', 'Todos hacen palmas suaves.', 'sala', 'palmas', 'celebracion'],
    ['pone_servilletas', 'Dinocho pone servilletas en la mesa.', 'comedor', 'servilletas', 'ayuda'],
    ['lleva_flor', 'Dinocho lleva una flor para decorar.', 'comedor', 'flor', 'cuidado'],
    ['riega_planta', 'Riega una planta con Abuelo Tato.', 'jardin', 'planta', 'cuidado'],
    ['merienda_todos', 'Todos comparten la merienda.', 'comedor', 'familia', 'union'],
    ['foto_familiar', 'Foto familiar imaginaria.', 'sala', 'foto', 'recuerdo'],
    ['guarda_corazon', 'Dinocho guarda el recuerdo en el corazón.', 'sala', 'corazon', 'amor'],
    ['hasta_pronto', 'Hasta pronto en la puerta, con alegría.', 'casaExterior', 'despedida', 'cierre']
  ];
  const duration = totalDuration / base.length;
  return base.map(([slug, note, location, prop, emotion], index) => ({
    id: index + 1,
    slug,
    note,
    location,
    prop,
    emotion,
    duration: Number(duration.toFixed(3))
  }));
}

function drawScene(ctx, scene, index) {
  drawBackground(ctx, scene.location, index);
  drawAmbientProps(ctx, scene.location, scene.prop, index);
  drawCharacters(ctx, scene, index);
  drawForegroundProps(ctx, scene.prop, index);
  drawWarmGrade(ctx);
}

function drawBackground(ctx, location, index) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#fff4c8');
  sky.addColorStop(0.42, location.includes('casa') || location === 'camino' ? '#bee9f8' : '#ffd99b');
  sky.addColorStop(1, '#f6ad6d');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  if (location === 'camino' || location === 'casaExterior' || location === 'jardin' || location === 'puerta') {
    drawOutdoor(ctx, location, index);
  } else {
    drawRoom(ctx, location, index);
  }
}

function drawOutdoor(ctx, location, index) {
  const sun = ctx.createRadialGradient(1550, 160, 10, 1550, 160, 240);
  sun.addColorStop(0, 'rgba(255,244,160,0.95)');
  sun.addColorStop(1, 'rgba(255,244,160,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, H);

  drawCloud(ctx, 230 + (index % 3) * 90, 145, 1);
  drawCloud(ctx, 1320, 115 + (index % 2) * 30, 0.75);

  ctx.fillStyle = '#62c96e';
  ctx.beginPath();
  ctx.moveTo(0, 740);
  ctx.bezierCurveTo(380, 650, 780, 830, 1160, 720);
  ctx.bezierCurveTo(1460, 640, 1690, 720, W, 680);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ffe2a7';
  ctx.beginPath();
  ctx.moveTo(690, H);
  ctx.bezierCurveTo(780, 900, 890, 830, 980, 740);
  ctx.bezierCurveTo(1020, 830, 1100, 930, 1260, H);
  ctx.closePath();
  ctx.fill();

  if (location !== 'camino' && location !== 'jardin') drawHouse(ctx, location === 'puerta');
  for (let i = 0; i < 5; i += 1) drawFlower(ctx, 120 + i * 90, 855 + (i % 2) * 18, ['#ff6c8e', '#ffd44d', '#63d6ff'][i % 3]);
  for (let i = 0; i < 4; i += 1) drawFlower(ctx, 1450 + i * 78, 830 + (i % 2) * 22, ['#ff8758', '#b66cff', '#ffe35a'][i % 3]);
}

function drawHouse(ctx, closeDoor = false) {
  ctx.save();
  ctx.translate(closeDoor ? 1040 : 1120, closeDoor ? 210 : 250);
  const scale = closeDoor ? 1.18 : 0.95;
  ctx.scale(scale, scale);
  ctx.fillStyle = '#f6c987';
  roundRect(ctx, 0, 190, 560, 410, 18);
  ctx.fill();
  ctx.fillStyle = '#d9724a';
  ctx.beginPath();
  ctx.moveTo(-40, 205);
  ctx.lineTo(280, 0);
  ctx.lineTo(600, 205);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ff9f5d';
  ctx.beginPath();
  ctx.moveTo(16, 210);
  ctx.lineTo(280, 42);
  ctx.lineTo(544, 210);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#56a6c4';
  roundRect(ctx, 232, 310, 120, 290, 18);
  ctx.fill();
  ctx.fillStyle = '#2d6b83';
  roundRect(ctx, 246, 326, 92, 250, 12);
  ctx.fill();
  ctx.fillStyle = '#ffd75a';
  ctx.beginPath();
  ctx.arc(328, 452, 10, 0, Math.PI * 2);
  ctx.fill();
  drawWindow(ctx, 80, 285);
  drawWindow(ctx, 410, 285);
  ctx.restore();
}

function drawWindow(ctx, x, y) {
  ctx.fillStyle = '#e7fbff';
  roundRect(ctx, x, y, 110, 96, 12);
  ctx.fill();
  ctx.strokeStyle = '#3d92b2';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x + 55, y + 8);
  ctx.lineTo(x + 55, y + 88);
  ctx.moveTo(x + 8, y + 48);
  ctx.lineTo(x + 102, y + 48);
  ctx.stroke();
}

function drawRoom(ctx, location, index) {
  const wall = ctx.createLinearGradient(0, 0, W, H);
  wall.addColorStop(0, '#ffd59c');
  wall.addColorStop(0.45, '#ffbd79');
  wall.addColorStop(1, '#f19a5a');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#d98954';
  ctx.fillRect(0, 742, W, 338);
  ctx.fillStyle = 'rgba(255,255,255,0.11)';
  for (let x = 0; x < W; x += 120) ctx.fillRect(x, 742, 36, 338);

  ctx.fillStyle = '#e8a26a';
  roundRect(ctx, 1050, 360, 500, 285, 18);
  ctx.fill();
  ctx.fillStyle = '#bf7547';
  ctx.fillRect(1090, 420, 420, 28);
  ctx.fillRect(1090, 510, 420, 28);
  drawBookStack(ctx, 1130, 458, 0.7);
  drawPlant(ctx, 1430, 445, 0.8);

  ctx.fillStyle = '#f7d3a1';
  roundRect(ctx, 115, 345, 480, 300, 38);
  ctx.fill();
  ctx.fillStyle = '#e99873';
  roundRect(ctx, 85, 520, 540, 220, 32);
  ctx.fill();

  drawLamp(ctx, 755, 260, 0.9);
  drawBunting(ctx);

  if (location === 'comedor') drawTable(ctx, 1060, 780, 1.04);
  if (location === 'juego') drawRug(ctx, 1040, 855, 1.1);
  if (location === 'sala' && index % 2 === 0) drawFamilyFrames(ctx);
}

function drawBunting(ctx) {
  ctx.strokeStyle = 'rgba(103,75,55,0.38)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(1070, 115);
  ctx.quadraticCurveTo(1300, 185, 1640, 105);
  ctx.stroke();
  const colors = ['#ff6f59', '#ffd166', '#6dd3ce', '#7fc768', '#ef8bd0'];
  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    const x = 1105 + i * 82;
    const y = 124 + Math.sin(i) * 18;
    ctx.moveTo(x, y);
    ctx.lineTo(x + 48, y + 8);
    ctx.lineTo(x + 18, y + 78);
    ctx.closePath();
    ctx.fill();
  }
}

function drawCharacters(ctx, scene, index) {
  const showPapa = ['sale_con_papa', 'camina_jardin', 'quiere_correr', 'respira_123', 'toca_puerta', 'hasta_pronto'].includes(scene.slug);
  const showGrandparents = !['prepara_dibujo', 'elige_flor', 'sale_con_papa', 'camina_jardin'].includes(scene.slug);
  const showDinocho = true;

  if (showGrandparents) {
    if (['abuelos_en_puerta', 'abrazo_suavecito', 'saludo_carinio', 'foto_familiar', 'merienda_todos'].includes(scene.slug)) {
      drawGrandma(ctx, 520, 725, 1.02, 'wave');
      drawGrandpa(ctx, 1320, 725, 1.05, 'smile');
    } else {
      drawGrandma(ctx, 1260, 720, 0.88, scene.slug.includes('abuela') ? 'sing' : 'smile');
      drawGrandpa(ctx, 1510, 725, 0.92, scene.slug.includes('abuelo') || scene.slug.includes('tren') ? 'story' : 'smile');
    }
  }

  if (showPapa && assets.dinochoBook) {
    drawImageFit(ctx, assets.dinochoBook, 215, 805, 380, 520, false);
  }

  if (showDinocho && assets.dinocho) {
    let x = 730;
    let y = 842;
    let w = 440;
    let h = 620;
    if (['prepara_dibujo', 'elige_flor'].includes(scene.slug)) { x = 610; y = 850; w = 520; h = 720; }
    if (['abrazo_suavecito', 'saludo_carinio', 'foto_familiar'].includes(scene.slug)) { x = 740; y = 855; w = 430; h = 600; }
    if (['album_familiar', 'mira_fotos', 'abuelo_cuenta', 'dinocho_pregunta'].includes(scene.slug)) { x = 560; y = 865; w = 390; h = 560; }
    if (['tren_bloques', 'turno_abuelo', 'turno_dinocho'].includes(scene.slug)) { x = 520; y = 900; w = 370; h = 520; }
    if (['pone_servilletas', 'lleva_flor', 'riega_planta'].includes(scene.slug)) { x = 600; y = 870; w = 390; h = 560; }
    drawImageFit(ctx, assets.dinocho, x, y, w, h, false);
  }
}

function drawGrandma(ctx, x, y, s = 1, mood = 'smile') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  drawDinoBody(ctx, '#8fd867', '#f7d778', '#f1997f', '#eaa1c7', mood === 'wave' ? -1 : 0);
  ctx.fillStyle = '#f4eee7';
  for (let i = 0; i < 10; i += 1) {
    ctx.beginPath();
    ctx.ellipse(-75 + i * 16, -355 + Math.sin(i) * 10, 28, 34, i * 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#d27aa8';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(-32, -260, 34, 26, 0, 0, Math.PI * 2);
  ctx.ellipse(54, -260, 34, 26, 0, 0, Math.PI * 2);
  ctx.moveTo(2, -260);
  ctx.lineTo(20, -260);
  ctx.stroke();
  if (mood === 'sing') {
    drawMusicNote(ctx, 142, -360, 1);
    drawMusicNote(ctx, 186, -300, 0.8);
  }
  ctx.restore();
}

function drawGrandpa(ctx, x, y, s = 1, mood = 'smile') {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  drawDinoBody(ctx, '#8cc95e', '#f5d477', '#ee9150', '#b68452', mood === 'story' ? 1 : 0);
  ctx.fillStyle = '#f3eee4';
  ctx.beginPath();
  ctx.ellipse(-62, -335, 32, 16, -0.15, 0, Math.PI * 2);
  ctx.ellipse(48, -335, 32, 16, 0.15, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-4, -204, 75, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#343434';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.ellipse(-36, -260, 36, 28, 0, 0, Math.PI * 2);
  ctx.ellipse(52, -260, 36, 28, 0, 0, Math.PI * 2);
  ctx.moveTo(0, -260);
  ctx.lineTo(14, -260);
  ctx.stroke();
  if (mood === 'story') drawSpark(ctx, -150, -390, 20);
  ctx.restore();
}

function drawDinoBody(ctx, skin, belly, spike, clothing, armPose = 0) {
  ctx.save();
  ctx.shadowColor = 'rgba(70,35,10,0.22)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 14;
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(0, -35, 150, 210, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(0, -265, 130, 118, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.fillStyle = belly;
  ctx.beginPath();
  ctx.ellipse(0, 5, 86, 145, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = clothing;
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.ellipse(0, -45, 160, 88, 0, Math.PI, 0);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = spike;
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.ellipse(100 + i * 15, -350 + i * 70, 22, 34, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(-44, -270, 30, 40, 0, 0, Math.PI * 2);
  ctx.ellipse(46, -270, 30, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5b361a';
  ctx.beginPath();
  ctx.arc(-38, -265, 13, 0, Math.PI * 2);
  ctx.arc(40, -265, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#23410f';
  ctx.beginPath();
  ctx.ellipse(-25, -230, 10, 6, 0, 0, Math.PI * 2);
  ctx.ellipse(18, -230, 10, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#67280f';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(2, -202, 42, 0.1, Math.PI - 0.1);
  ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(-88, -48, 38, 100, armPose < 0 ? -0.5 : 0.22, 0, Math.PI * 2);
  ctx.ellipse(96, -48, 38, 100, armPose > 0 ? 0.55 : -0.18, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.ellipse(-65, 178, 58, 34, 0, 0, Math.PI * 2);
  ctx.ellipse(68, 178, 58, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAmbientProps(ctx, location, prop, index) {
  if (prop === 'dibujo') drawDrawingPaper(ctx, 1270, 640, 1.15);
  if (prop === 'flor') drawVase(ctx, 1280, 665, 1);
  if (prop === 'album' || prop === 'fotos' || prop === 'foto') drawPhotoAlbum(ctx, 1030, 790, 1.05);
  if (prop === 'historia') drawStoryBubble(ctx, 1000, 330, 1);
  if (prop === 'pregunta') drawQuestionIcons(ctx, 1040, 300);
  if (prop === 'tren' || prop === 'turnos') drawToyTrain(ctx, 980, 865, 1.15);
  if (prop === 'servilletas') drawNapkins(ctx, 1180, 760, 1.2);
  if (prop === 'planta') drawBigPlant(ctx, 1280, 735, 1.08);
  if (prop === 'familia') drawTable(ctx, 1040, 780, 1.18);
  if (prop === 'corazon') drawHeartGlow(ctx, 1120, 450, 1.2);
}

function drawForegroundProps(ctx, prop, index) {
  if (prop === 'merienda' || prop === 'pan') drawTable(ctx, 1020, 810, 1.12);
  if (prop === 'cancion' || prop === 'palmas') {
    drawMusicNote(ctx, 820, 270, 1.1);
    drawMusicNote(ctx, 930, 210, 0.85);
    drawMusicNote(ctx, 1500, 300, 0.95);
  }
  for (let i = 0; i < 10; i += 1) {
    if ((i + index) % 4 === 0) drawSpark(ctx, 260 + i * 145, 190 + (i % 3) * 85, 9 + (i % 3) * 3);
  }
}

function drawWarmGrade(ctx) {
  const grade = ctx.createRadialGradient(1040, 470, 120, 1040, 470, 1200);
  grade.addColorStop(0, 'rgba(255,255,255,0.04)');
  grade.addColorStop(0.65, 'rgba(255,196,80,0.05)');
  grade.addColorStop(1, 'rgba(70,30,10,0.18)');
  ctx.fillStyle = grade;
  ctx.fillRect(0, 0, W, H);
}

function drawImageFit(ctx, img, cx, baseline, boxW, boxH, flip = false) {
  ctx.save();
  const scale = Math.min(boxW / img.width, boxH / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  const x = cx - w / 2;
  const y = baseline - h;
  ctx.shadowColor = 'rgba(45,25,10,0.25)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 14;
  if (flip) {
    ctx.translate(cx, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(img, -w / 2, y, w, h);
  } else {
    ctx.drawImage(img, x, y, w, h);
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.lineTo(x + w - rr, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
  ctx.lineTo(x + w, y + h - rr);
  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
  ctx.lineTo(x + rr, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
  ctx.lineTo(x, y + rr);
  ctx.quadraticCurveTo(x, y, x + rr, y);
  ctx.closePath();
}

function drawCloud(ctx, x, y, s) {
  ctx.fillStyle = 'rgba(255,255,255,0.78)';
  ctx.beginPath();
  ctx.ellipse(x, y, 92 * s, 48 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 72 * s, y - 22 * s, 76 * s, 54 * s, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 146 * s, y + 2 * s, 95 * s, 48 * s, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawFlower(ctx, x, y, color) {
  ctx.strokeStyle = '#4d9c55';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x, y + 44);
  ctx.lineTo(x, y);
  ctx.stroke();
  ctx.fillStyle = color;
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.ellipse(x + Math.cos(i) * 18, y + Math.sin(i) * 18, 14, 9, i, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff06a';
  ctx.beginPath();
  ctx.arc(x, y, 10, 0, Math.PI * 2);
  ctx.fill();
}

function drawDrawingPaper(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.12);
  ctx.scale(s, s);
  ctx.fillStyle = '#fff8dd';
  roundRect(ctx, -130, -100, 260, 200, 18);
  ctx.fill();
  ctx.strokeStyle = '#e5c77a';
  ctx.lineWidth = 5;
  ctx.stroke();
  drawSimpleDino(ctx, 0, 15, 0.9);
  drawHeart(ctx, -78, -50, 20, '#ff6d8b');
  drawHeart(ctx, 78, -45, 18, '#ff9460');
  ctx.restore();
}

function drawSimpleDino(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#8fd867';
  ctx.beginPath();
  ctx.ellipse(0, 18, 42, 54, 0, 0, Math.PI * 2);
  ctx.ellipse(0, -36, 46, 38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff944d';
  for (let i = 0; i < 4; i += 1) {
    ctx.beginPath();
    ctx.ellipse(32, -60 + i * 28, 9, 14, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(-14, -42, 10, 0, Math.PI * 2);
  ctx.arc(16, -42, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#47220f';
  ctx.beginPath();
  ctx.arc(-11, -40, 4, 0, Math.PI * 2);
  ctx.arc(18, -40, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#6b2d12';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(4, -22, 17, 0.2, Math.PI - 0.2);
  ctx.stroke();
  ctx.restore();
}

function drawVase(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = '#4f9e55';
  ctx.lineWidth = 8;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 120);
    ctx.quadraticCurveTo(i * 38, 40, i * 50, -18);
    ctx.stroke();
    drawFlower(ctx, i * 50, -28, ['#ff6e8a', '#ffd85d', '#85d8ff', '#ff9f6e', '#b58cff'][i + 2]);
  }
  ctx.fillStyle = '#6fc7d5';
  roundRect(ctx, -80, 68, 160, 120, 32);
  ctx.fill();
  ctx.restore();
}

function drawTable(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#c97a42';
  ctx.beginPath();
  ctx.ellipse(0, 0, 360, 76, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e6a25f';
  ctx.beginPath();
  ctx.ellipse(0, -18, 360, 72, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff1ce';
  ctx.beginPath();
  ctx.ellipse(-120, -54, 105, 32, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f0bf62';
  for (let i = 0; i < 5; i += 1) {
    ctx.beginPath();
    ctx.ellipse(-175 + i * 28, -70, 22, 13, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  drawFruitBowl(ctx, 115, -60, 0.9);
  ctx.restore();
}

function drawFruitBowl(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#e68b48';
  ctx.beginPath();
  ctx.ellipse(0, 36, 120, 42, 0, 0, Math.PI);
  ctx.fill();
  const fruits = ['#df3333', '#8fcb47', '#ffcf3b', '#7b4fb0', '#ff8138'];
  for (let i = 0; i < 12; i += 1) {
    ctx.fillStyle = fruits[i % fruits.length];
    ctx.beginPath();
    ctx.arc(-75 + i * 14, -3 - Math.sin(i) * 20, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPhotoAlbum(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#f9f2d9';
  ctx.beginPath();
  ctx.moveTo(-240, 0);
  ctx.quadraticCurveTo(-130, -45, 0, 0);
  ctx.quadraticCurveTo(130, -45, 240, 0);
  ctx.lineTo(220, 150);
  ctx.quadraticCurveTo(120, 110, 0, 150);
  ctx.quadraticCurveTo(-120, 110, -220, 150);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#d4aa65';
  ctx.lineWidth = 5;
  ctx.stroke();
  drawSimpleDino(ctx, -115, 70, 0.55);
  drawHeart(ctx, 120, 55, 24, '#ff7a8f');
  ctx.restore();
}

function drawStoryBubble(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = 'rgba(255,255,255,0.74)';
  roundRect(ctx, -220, -90, 440, 180, 44);
  ctx.fill();
  ctx.fillStyle = '#74c766';
  ctx.beginPath();
  ctx.ellipse(-65, 20, 60, 40, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#59a7e6';
  ctx.beginPath();
  ctx.arc(70, 18, 38, 0, Math.PI * 2);
  ctx.fill();
  drawSpark(ctx, 150, -34, 18);
  ctx.restore();
}

function drawQuestionIcons(ctx, x, y) {
  drawSpark(ctx, x - 80, y, 24);
  drawSpark(ctx, x + 40, y - 45, 16);
  drawHeart(ctx, x + 95, y + 30, 26, '#ff7c90');
}

function drawToyTrain(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const colors = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2'];
  for (let i = 0; i < 4; i += 1) {
    ctx.fillStyle = colors[i];
    roundRect(ctx, -260 + i * 150, -70, 120, 90, 16);
    ctx.fill();
    ctx.fillStyle = '#2d3a4a';
    ctx.beginPath();
    ctx.arc(-230 + i * 150, 30, 22, 0, Math.PI * 2);
    ctx.arc(-170 + i * 150, 30, 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.moveTo(-260, -70);
  ctx.lineTo(-210, -130);
  ctx.lineTo(-140, -70);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawNapkins(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const colors = ['#fff2b5', '#9fe7ff', '#ffc1d4'];
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = colors[i];
    ctx.save();
    ctx.rotate(-0.15 + i * 0.1);
    roundRect(ctx, -90 + i * 42, -45 + i * 8, 120, 95, 14);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawBigPlant(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.strokeStyle = '#4e9b53';
  ctx.lineWidth = 12;
  for (let i = -3; i <= 3; i += 1) {
    ctx.beginPath();
    ctx.moveTo(0, 120);
    ctx.quadraticCurveTo(i * 55, 30, i * 75, -75);
    ctx.stroke();
    ctx.fillStyle = '#65c76e';
    ctx.beginPath();
    ctx.ellipse(i * 75, -75, 44, 23, i * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#e58b55';
  roundRect(ctx, -90, 95, 180, 150, 24);
  ctx.fill();
  ctx.restore();
}

function drawFamilyFrames(ctx) {
  ctx.fillStyle = '#b87946';
  roundRect(ctx, 1380, 180, 220, 150, 16);
  ctx.fill();
  ctx.fillStyle = '#ffe8b5';
  roundRect(ctx, 1395, 195, 190, 120, 12);
  ctx.fill();
  drawSimpleDino(ctx, 1488, 260, 0.56);
}

function drawBookStack(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const colors = ['#ff6f59', '#ffd166', '#118ab2'];
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = colors[i];
    roundRect(ctx, 0, i * 32, 170, 26, 8);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlant(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#58b060';
  for (let i = 0; i < 6; i += 1) {
    ctx.beginPath();
    ctx.ellipse(Math.cos(i) * 34, Math.sin(i) * 18 - 30, 22, 48, i, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#d4864c';
  roundRect(ctx, -42, 8, 84, 72, 14);
  ctx.fill();
  ctx.restore();
}

function drawLamp(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#8bc5c8';
  ctx.fillRect(-8, 120, 16, 230);
  ctx.fillStyle = '#ffe49e';
  ctx.beginPath();
  ctx.moveTo(-105, 110);
  ctx.lineTo(105, 110);
  ctx.lineTo(68, -40);
  ctx.lineTo(-68, -40);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawRug(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#ffc976';
  ctx.beginPath();
  ctx.ellipse(0, 0, 520, 120, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ff8a65';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.restore();
}

function drawHeartGlow(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  const glow = ctx.createRadialGradient(0, 0, 5, 0, 0, 190);
  glow.addColorStop(0, 'rgba(255,120,150,0.7)');
  glow.addColorStop(1, 'rgba(255,120,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-220, -220, 440, 440);
  drawHeart(ctx, 0, 0, 80, '#ff6f90');
  ctx.restore();
}

function drawHeart(ctx, x, y, r, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, r);
  ctx.bezierCurveTo(-r * 1.4, 0, -r, -r, 0, -r * 0.35);
  ctx.bezierCurveTo(r, -r, r * 1.4, 0, 0, r);
  ctx.fill();
  ctx.restore();
}

function drawMusicNote(ctx, x, y, s) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.fillStyle = '#5bb3ff';
  ctx.fillRect(0, -92, 16, 100);
  ctx.fillRect(15, -92, 55, 14);
  ctx.beginPath();
  ctx.ellipse(-4, 16, 30, 22, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSpark(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#fff06a';
  ctx.shadowColor = 'rgba(255,214,0,0.7)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(size * 0.2, -size * 0.2, size, 0);
  ctx.quadraticCurveTo(size * 0.2, size * 0.2, 0, size);
  ctx.quadraticCurveTo(-size * 0.2, size * 0.2, -size, 0);
  ctx.quadraticCurveTo(-size * 0.2, -size * 0.2, 0, -size);
  ctx.fill();
  ctx.restore();
}

async function writeThumbnail() {
  const canvas = createCanvas(1280, 720);
  const ctx = canvas.getContext('2d');
  if (assets.reference) drawCover(ctx, assets.reference, 0, 0, 1280, 720);
  else {
    ctx.fillStyle = '#ffc981';
    ctx.fillRect(0, 0, 1280, 720);
  }
  const grad = ctx.createLinearGradient(0, 0, 520, 0);
  grad.addColorStop(0, 'rgba(15,67,116,0.92)');
  grad.addColorStop(1, 'rgba(15,67,116,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 620, 720);
  ctx.fillStyle = '#fff7cc';
  roundRect(ctx, 38, 86, 455, 210, 30);
  ctx.fill();
  ctx.strokeStyle = '#ffdd4d';
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.font = '900 72px Arial Black, Arial, sans-serif';
  ctx.fillStyle = '#173c68';
  ctx.fillText('MIS', 82, 172);
  ctx.fillStyle = '#f25c5c';
  ctx.fillText('ABUELOS', 82, 255);
  if (assets.logo) {
    ctx.fillStyle = '#fff';
    roundRect(ctx, 42, 590, 330, 92, 25);
    ctx.fill();
    ctx.drawImage(assets.logo, 58, 604, 66, 66);
    ctx.fillStyle = '#173c68';
    ctx.font = '800 33px Arial Black, Arial, sans-serif';
    ctx.fillText('Padres', 138, 636);
    ctx.fillStyle = '#2b8b44';
    ctx.fillText('en Acción', 138, 672);
  }
  await writeFile(path.join(MINI_DIR, 'miniatura_dinocho_visita_abuelos.jpg'), canvas.toBuffer('image/jpeg', { quality: 0.94 }));
}

function drawCover(ctx, image, x, y, w, h) {
  const scale = Math.max(w / image.width, h / image.height);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (image.width - sw) / 2;
  const sy = (image.height - sh) / 2;
  ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
}

async function writeMetadata(scenes) {
  const metadata = {
    project: 'Dinocho visita a sus abuelos',
    styleGuide: {
      format: '16:9',
      visualStyle: '3D cartoon infantil cálido, luz dorada de hogar, colores vivos y amables.',
      dinocho: 'Dinosaurio pequeño verde, panza crema, espinas naranjas, ojos grandes.',
      safety: 'Sin tristeza pesada, enfermedad, hospitales, soledad, logotipos, texto accidental ni símbolos religiosos.'
    },
    scenes: scenes.map((scene) => ({
      id: scene.id,
      image: scene.image,
      scene: scene.slug.replaceAll('_', ' '),
      mainAction: scene.note,
      emotion: scene.emotion,
      prop: scene.prop,
      visualPrompt: `Ilustración infantil 16:9 de Dinocho visita a sus abuelos. ${scene.note} Estilo 3D cartoon cálido, luz de hogar, colores vivos, sin texto accidental, sin tristeza, sin enfermedad.`
    }))
  };
  await writeFile(path.join(PROJECT_DIR, '03_assets', 'image_scene_metadata.json'), `${JSON.stringify(metadata, null, 2)}\n`, 'utf8');
}

async function writeConfig(scenes, audioDuration) {
  const configPath = path.join(PROJECT_DIR, 'video.config.json');
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  config.audio = '03_assets/audio/dinocho_visita_a_sus_abuelos.mp3';
  config.thumbnail = '03_assets/miniaturas/miniatura_dinocho_visita_abuelos.jpg';
  config.targetDuration = Number(audioDuration.toFixed(3));
  config.scenes = scenes.map((scene) => ({
    image: scene.image,
    duration: scene.duration,
    note: scene.note
  }));
  await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
}

async function writePromptList(scenes) {
  const lines = [
    '# Prompts visuales - Dinocho visita a sus abuelos',
    '',
    'Estilo base: ilustración infantil 16:9, 3D cartoon cálido, luz dorada de hogar, personajes tiernos, sin texto accidental, sin marcas, sin enfermedad ni tristeza pesada.',
    '',
    ...scenes.flatMap((scene, index) => [
      `## ${String(index + 1).padStart(2, '0')} - ${scene.slug.replaceAll('_', ' ')}`,
      '',
      `Archivo: \`${scene.image}\``,
      '',
      `Prompt: Dinocho visita a sus abuelos. ${scene.note} Estilo 3D cartoon infantil cálido, colores vivos y amables, composición limpia, sin texto accidental, sin logos, sin enfermedad, sin hospitales, sin tristeza pesada.`,
      ''
    ])
  ];
  await writeFile(path.join(PROJECT_DIR, '02_prompts', 'prompts_imagenes.md'), `${lines.join('\n')}\n`, 'utf8');
}
