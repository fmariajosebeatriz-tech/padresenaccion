import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCanvas, loadImage } from 'canvas';
import { ensureDir, ROOT_DIR, seconds } from './config.mjs';

const projectDir = path.join(ROOT_DIR, 'Videos', 'Dinocho_y_las_Banderas_del_Mundo');
const imageDir = path.join(projectDir, '03_assets', 'imagenes_16x9');
const docsDir = path.join(projectDir, '01_documentos');
const promptsDir = path.join(projectDir, '02_prompts');
const WIDTH = 1920;
const HEIGHT = 1080;

const palette = {
  sky: '#c8f0ff',
  sky2: '#fff1b8',
  floor: '#ffe7b0',
  ink: '#223044',
  dino: '#63c85c',
  dinoDark: '#28984a',
  belly: '#fff1c4',
  spine: '#ff9a37',
  coral: '#ff6f61',
  teal: '#35b7b4',
  blue: '#4a90e2',
  yellow: '#ffd35a',
  purple: '#8b6ee8',
  white: '#fffaf0'
};

const flagFiles = {
  Argentina: 'argentina_w640.png',
  México: 'mexico_w640.png',
  Brasil: 'brasil_w640.png',
  Canadá: 'canada_w640.png',
  España: 'espana_w640.png',
  Japón: 'japon_w640.png',
  India: 'india_w640.png',
  Sudáfrica: 'sudafrica_w640.png',
  Australia: 'australia_w640.png'
};

const scenes = [
  scene('A001', 'IMG001', 0, 5, '01_feria_en_el_jardin.png', 'Intro', 'Dinocho mira banderas, ¡cuántas hay para aprender!', 'Dinocho llega a una feria cultural dentro del jardín y mira banderines de colores.', 'curious', 'fair', []),
  scene('A002', 'IMG002', 5, 10, '02_cuantas_hay_para_aprender.png', 'Intro', '¿Cuántas hay para aprender?', 'Dinocho abre los ojos al ver muchas banderas y un globo terráqueo.', 'surprised', 'globe', []),
  scene('A003', 'IMG003', 10, 15, '03_maestra_acompana.png', 'Intro', 'La maestra dice suave...', 'La maestra se agacha a su altura y lo acompaña con una sonrisa.', 'calm', 'teacher', []),
  scene('A004', 'IMG004', 15, 19, '04_vamos_una_por_vez.png', 'Intro', '"Vamos una por vez".', 'La maestra muestra tres tarjetas de colores para enseñar paso a paso.', 'relieved', 'tool', []),
  scene('A005', 'IMG005', 19, 24, '05_miro_pregunto_saludo.png', 'Hook', 'Miro, pregunto, saludo.', 'Dinocho practica la herramienta: mirar, levantar la mano y saludar.', 'happy', 'tool', []),
  scene('A006', 'IMG006', 24, 31, '06_hola_hola_mundo.png', 'Hook', 'Hola, hola, mundo.', 'Dinocho y dos niños saludan alrededor del globo con banderines seguros.', 'dance', 'dance', []),
  scene('A007', 'IMG007', 31, 38, '07_aprendo_y_canto_junto.png', 'Hook', 'Aprendo y canto junto.', 'La ronda empieza a moverse con palmas suaves y banderas pequeñas.', 'dance', 'fair', []),
  scene('A008', 'IMG008', 38, 44.8, '08_argentina_celeste_blanco_sol.png', 'Países 1', 'Argentina tiene cielo, blanco y sol para mirar.', 'Dinocho señala la bandera de Argentina en una mesa de exploración.', 'curious', 'country', ['Argentina']),
  scene('A009', 'IMG009', 44.8, 48.5, '09_mexico_tres_colores_escudo.png', 'Países 1', 'México trae tres colores y un escudo especial.', 'Dinocho observa la bandera de México con respeto, sin tocar el escudo.', 'curious', 'country', ['México']),
  scene('A010', 'IMG010', 48.5, 52.5, '10_brasil_verde_amarillo_azul.png', 'Países 1', 'Brasil tiene verde grande, amarillo y azul también.', 'Dinocho compara verde, amarillo y azul junto a la bandera de Brasil.', 'happy', 'country', ['Brasil']),
  scene('A011', 'IMG011', 52.5, 55.2, '11_canada_hoja_roja.png', 'Países 1', 'Canadá muestra una hoja roja.', 'La bandera de Canadá aparece clara con una hoja roja grande.', 'happy', 'country', ['Canadá']),
  scene('A012', 'IMG012', 55.2, 62.8, '12_no_es_carrera_ni_concurso.png', 'Valor', 'No es carrera, no es concurso, nadie tiene que ganar.', 'La maestra retira un cronómetro y muestra una ronda tranquila, sin competir.', 'calm', 'noContest', []),
  scene('A013', 'IMG013', 62.8, 67, '13_cada_bandera_cuenta_historia.png', 'Valor', 'Cada bandera en el viento una historia quiere contar.', 'Banderas ondean como cuentos visuales alrededor de una biblioteca infantil.', 'wonder', 'story', []),
  scene('A014', 'IMG014', 67, 76, '14_coro_miro_pregunto_saludo.png', 'Coro', 'Miro, pregunto, saludo, hola, hola, mundo.', 'Dinocho repite la herramienta con tres gestos grandes y claros.', 'dance', 'tool', []),
  scene('A015', 'IMG015', 76, 85, '15_color_por_color_forma_por_forma.png', 'Coro', 'Color por color, forma por forma.', 'Mesa educativa con círculos, franjas, estrellas, hojas y soles de juguete.', 'curious', 'shapes', []),
  scene('A016', 'IMG016', 85, 100, '16_espana_y_japon.png', 'Países 2', 'España rojo y amarillo; Japón tiene un círculo rojo.', 'Dinocho mira dos tarjetas: España y Japón, con sus banderas reales.', 'curious', 'twoCountries', ['España', 'Japón']),
  scene('A017', 'IMG017', 100, 116, '17_india_y_sudafrica.png', 'Países 2', 'India tiene tres franjas y rueda azul; Sudáfrica muchos colores.', 'Dinocho y la maestra observan banderas de India y Sudáfrica.', 'happy', 'twoCountries', ['India', 'Sudáfrica']),
  scene('A018', 'IMG018', 116, 124, '18_australia_estrellas.png', 'Países 3', 'Australia tiene estrellas en un cielo azul profundo.', 'La bandera de Australia aparece como una tarjeta grande junto a estrellas decorativas.', 'wonder', 'country', ['Australia']),
  scene('A019', 'IMG019', 124, 132, '19_hay_muchas_mas_banderas.png', 'Países 3', 'Y hay muchas, muchas más banderas por el mundo.', 'Un mapa infantil muestra muchos puntos de colores sin competir ni rankear.', 'wonder', 'map', []),
  scene('A020', 'IMG020', 132, 139, '20_no_sabe_todas_pero_empieza.png', 'Aprendizaje', 'Dinocho no sabe todas, pero ya sabe empezar.', 'Dinocho sostiene un cuaderno con dibujos de formas, acompañado por la maestra.', 'relieved', 'notebook', []),
  scene('A021', 'IMG021', 139, 148, '21_mirar_con_ojos_curiosos.png', 'Aprendizaje', 'Mirar con ojos curiosos, preguntar y saludar.', 'Dinocho mira con lupa una bandera y luego saluda a un niño nuevo.', 'curious', 'magnifier', []),
  scene('A022', 'IMG022', 148, 160, '22_coro_ronda_del_mundo.png', 'Coro', 'Miro, pregunto, saludo, aprendo y canto junto.', 'Todos hacen una ronda alrededor de un globo grande con banderas verificadas pequeñas.', 'dance', 'round', ['Argentina', 'México', 'Brasil', 'Canadá']),
  scene('A023', 'IMG023', 160, 168, '23_rayas_hojas_soles.png', 'Puente', 'Rayas, hojas, soles.', 'Dinocho organiza tarjetas de rayas, hojas y soles por forma, no por país.', 'focused', 'shapes', []),
  scene('A024', 'IMG024', 168, 176, '24_estrellas_circulos_colores.png', 'Puente', 'Estrellas, círculos y colores, todo puedo preguntar.', 'Estrellas y círculos flotan como materiales de clase, con Dinocho preguntando.', 'curious', 'shapes', []),
  scene('A025', 'IMG025', 176, 186, '25_palmas_una_vez_otra_vez.png', 'Puente', 'Palmas, palmas, una vez. Palmas, palmas, otra vez.', 'Dinocho y los niños dan palmas suaves en la ronda.', 'dance', 'clap', []),
  scene('A026', 'IMG026', 186, 196, '26_respeto_y_amigos.png', 'Puente', 'Si respeto lo que miro, un amigo puedo hacer.', 'Dinocho saluda con respeto a un niño que trae una banderita familiar.', 'warm', 'friend', []),
  scene('A027', 'IMG027', 196, 206, '27_coro_final_hola_mundo.png', 'Coro final', 'Miro, pregunto, saludo, hola, hola, mundo.', 'Gran coro final: banderas ondean arriba y Dinocho baila sin ropa ni accesorios.', 'dance', 'finale', []),
  scene('A028', 'IMG028', 206, 214, '28_argentina_mexico_brasil.png', 'Coro final', 'Argentina, México, Brasil.', 'Tres tarjetas verificadas: Argentina, México y Brasil, bien legibles.', 'happy', 'flagRow', ['Argentina', 'México', 'Brasil']),
  scene('A029', 'IMG029', 214, 221, '29_canada_espana_japon_india.png', 'Coro final', 'Canadá y España también. Japón, India...', 'Cuatro tarjetas verificadas: Canadá, España, Japón e India.', 'happy', 'flagRow', ['Canadá', 'España', 'Japón', 'India']),
  scene('A030', 'IMG030', 221, 226, '30_sudafrica_australia.png', 'Coro final', 'Sudáfrica, Australia quiero aprender.', 'Dos tarjetas verificadas: Sudáfrica y Australia con Dinocho celebrando.', 'dance', 'flagRow', ['Sudáfrica', 'Australia']),
  scene('A031', 'IMG031', 226, 228.96, '31_saludo_al_mundo.png', 'Outro', 'Con respeto y alegría, el mundo puedo saludar.', 'Dinocho saluda al mundo con brillo suave, listo para el outro del canal.', 'warm', 'goodbye', [])
];

await ensureDir(imageDir);
await ensureDir(docsDir);
await ensureDir(promptsDir);

const flags = {};
for (const [country, fileName] of Object.entries(flagFiles)) {
  flags[country] = await loadImage(path.join(projectDir, '03_assets', 'banderas_verificadas', fileName));
}

for (const [index, item] of scenes.entries()) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');
  drawScene(ctx, item, index);
  await writeFile(path.join(imageDir, item.imageFile), canvas.toBuffer('image/png'));
}

await writeTimelineFiles();
await updateVideoConfig();

console.log(JSON.stringify({
  ok: true,
  project: projectDir,
  images: scenes.length,
  duration: seconds(scenes.at(-1).end),
  imageDir
}, null, 2));

function scene(audioId, imageId, start, end, imageFile, section, lyricCue, visualDescription, emotion, visualKind, countries) {
  return {
    audioId,
    imageId,
    start: seconds(start),
    end: seconds(end),
    duration: seconds(end - start),
    imageFile,
    imagePath: `03_assets/imagenes_16x9/${imageFile}`,
    section,
    lyricCue,
    visualDescription,
    emotion,
    visualKind,
    countries,
    keywords: [
      section,
      lyricCue,
      visualDescription,
      ...countries
    ].join(' ')
  };
}

function drawScene(ctx, item, index) {
  drawBackground(ctx, item.visualKind, index);
  drawClassroomDepth(ctx);
  drawBunting(ctx, index);

  if (['teacher', 'tool', 'noContest', 'story', 'notebook', 'friend'].includes(item.visualKind)) {
    drawTeacher(ctx, 1420, 620, 1.05, item.visualKind === 'noContest' ? 'calm' : 'happy');
  }

  if (item.visualKind === 'globe') drawGlobe(ctx, 1240, 520, 220);
  if (item.visualKind === 'map') drawMapPanel(ctx, 1030, 520, 1);
  if (item.visualKind === 'magnifier') drawMagnifier(ctx, 1170, 520);
  if (item.visualKind === 'shapes') drawShapeTable(ctx, item.imageId === 'IMG023' ? 'rayas-hojas-soles' : 'estrellas-circulos');
  if (item.visualKind === 'round') drawRoundOfFlags(ctx, item.countries);
  if (item.visualKind === 'dance' || item.visualKind === 'fair' || item.visualKind === 'finale') drawChildren(ctx, index);
  if (item.visualKind === 'clap') drawClapChildren(ctx);
  if (item.visualKind === 'story') drawStoryFlags(ctx);
  if (item.visualKind === 'noContest') drawNoContestObjects(ctx);
  if (item.visualKind === 'notebook') drawNotebook(ctx);

  drawCountryContent(ctx, item);
  drawDinocho(ctx, dinoPosition(item).x, dinoPosition(item).y, dinoPosition(item).scale, item.emotion);
  drawEducationalBadge(ctx, item);
  drawForegroundSparkles(ctx, index, item.visualKind === 'finale' || item.section.includes('Coro'));
}

function dinoPosition(item) {
  if (item.visualKind === 'country') return { x: 455, y: 705, scale: 1.08 };
  if (item.visualKind === 'twoCountries' || item.visualKind === 'flagRow') return { x: 310, y: 720, scale: 0.96 };
  if (item.visualKind === 'goodbye') return { x: 680, y: 695, scale: 1.18 };
  if (item.visualKind === 'map' || item.visualKind === 'globe') return { x: 520, y: 720, scale: 1.08 };
  if (item.visualKind === 'round') return { x: 500, y: 735, scale: 0.98 };
  return { x: 610, y: 720, scale: 1.06 };
}

function drawBackground(ctx, kind, index) {
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  if (kind === 'country' || kind === 'twoCountries' || kind === 'flagRow') {
    gradient.addColorStop(0, '#dff8ff');
    gradient.addColorStop(0.6, '#fff3c7');
    gradient.addColorStop(1, '#ffd7aa');
  } else if (kind === 'goodbye' || kind === 'finale') {
    gradient.addColorStop(0, '#d8fbff');
    gradient.addColorStop(0.55, '#ffe8a9');
    gradient.addColorStop(1, '#ffc2ce');
  } else {
    gradient.addColorStop(0, palette.sky);
    gradient.addColorStop(0.7, '#fff5cc');
    gradient.addColorStop(1, '#ffd8b0');
  }
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  for (let i = 0; i < 15; i += 1) {
    const x = 80 + ((i * 271 + index * 37) % 1760);
    const y = 90 + ((i * 191 + index * 29) % 360);
    cloud(ctx, x, y, 0.55 + (i % 3) * 0.18);
  }
}

function drawClassroomDepth(ctx) {
  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  roundRect(ctx, 100, 145, 1720, 735, 42);
  ctx.fill();
  ctx.strokeStyle = 'rgba(34,48,68,0.14)';
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = palette.floor;
  ctx.beginPath();
  ctx.moveTo(0, 780);
  ctx.lineTo(WIDTH, 780);
  ctx.lineTo(WIDTH, HEIGHT);
  ctx.lineTo(0, HEIGHT);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(166,112,58,0.18)';
  ctx.lineWidth = 4;
  for (let x = -120; x < WIDTH; x += 160) {
    ctx.beginPath();
    ctx.moveTo(x, HEIGHT);
    ctx.lineTo(x + 440, 780);
    ctx.stroke();
  }
}

function drawBunting(ctx, seed) {
  ctx.save();
  ctx.strokeStyle = 'rgba(34,48,68,0.45)';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(150, 150);
  ctx.quadraticCurveTo(WIDTH / 2, 245 + Math.sin(seed) * 8, WIDTH - 150, 150);
  ctx.stroke();

  const colors = ['#ff6f61', '#ffd35a', '#35b7b4', '#4a90e2', '#8b6ee8', '#ffffff'];
  for (let i = 0; i < 18; i += 1) {
    const t = i / 17;
    const x = 170 + t * (WIDTH - 340);
    const y = 153 + Math.sin(t * Math.PI) * 92;
    ctx.fillStyle = colors[(i + seed) % colors.length];
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x - 26, y);
    ctx.lineTo(x + 26, y);
    ctx.lineTo(x + 18, y + 62);
    ctx.lineTo(x - 18, y + 62);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawCountryContent(ctx, item) {
  if (item.visualKind === 'country') {
    const country = item.countries[0];
    drawFlagDisplay(ctx, country, 1000, 420, 560, 350, true);
    drawSymbolHint(ctx, country, 1430, 720);
    return;
  }

  if (item.visualKind === 'twoCountries') {
    drawFlagDisplay(ctx, item.countries[0], 850, 410, 430, 270, true);
    drawFlagDisplay(ctx, item.countries[1], 1380, 410, 430, 270, true);
    return;
  }

  if (item.visualKind === 'flagRow') {
    const count = item.countries.length;
    const startX = count === 2 ? 850 : count === 3 ? 690 : 580;
    const gap = count === 4 ? 335 : 410;
    item.countries.forEach((country, i) => drawFlagDisplay(ctx, country, startX + i * gap, 430, count === 4 ? 300 : 340, count === 4 ? 195 : 215, true));
  }
}

function drawFlagDisplay(ctx, country, x, y, width, height, label) {
  const image = flags[country];
  ctx.save();
  ctx.shadowColor = 'rgba(34,48,68,0.22)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 18;
  ctx.fillStyle = '#fffaf0';
  roundRect(ctx, x - width / 2 - 24, y - height / 2 - 24, width + 48, height + 96, 30);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.drawImage(image, x - width / 2, y - height / 2, width, height);
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 5;
  roundRect(ctx, x - width / 2, y - height / 2, width, height, 8);
  ctx.stroke();

  if (label) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = fitFont(ctx, country, Math.min(48, width / 6), width + 20, 'Arial', 'bold');
    ctx.fillStyle = palette.ink;
    ctx.fillText(country, x, y + height / 2 + 48);
  }
  ctx.restore();
}

function drawSymbolHint(ctx, country, x, y) {
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  roundRect(ctx, x - 165, y - 92, 330, 184, 34);
  ctx.fill();
  ctx.strokeStyle = 'rgba(34,48,68,0.28)';
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = palette.ink;
  ctx.textAlign = 'center';
  ctx.font = 'bold 34px Arial';

  if (country === 'Argentina') {
    drawSun(ctx, x, y - 16, 46, '#ffd35a');
    ctx.fillText('sol', x, y + 62);
  } else if (country === 'Canadá') {
    drawLeaf(ctx, x, y - 8, 0.9);
    ctx.fillText('hoja roja', x, y + 62);
  } else if (country === 'Brasil') {
    drawDiamond(ctx, x, y - 12, 105, '#ffd35a');
    ctx.fillText('verde y azul', x, y + 62);
  } else if (country === 'México') {
    drawThreeBars(ctx, x, y - 18);
    ctx.fillText('tres colores', x, y + 62);
  } else if (country === 'Australia') {
    drawStar(ctx, x, y - 12, 58, '#4a90e2');
    ctx.fillText('estrellas', x, y + 62);
  }
  ctx.restore();
}

function drawDinocho(ctx, x, y, scale, emotion) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 8;

  ctx.fillStyle = 'rgba(34,48,68,0.16)';
  ctx.beginPath();
  ctx.ellipse(15, 210, 220, 48, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = palette.dinoDark;
  ctx.beginPath();
  ctx.moveTo(-120, 120);
  ctx.bezierCurveTo(-250, 170, -292, 235, -355, 205);
  ctx.bezierCurveTo(-278, 282, -180, 240, -70, 188);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.dino;
  roundRect(ctx, -125, 10, 285, 310, 120);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.belly;
  ctx.beginPath();
  ctx.ellipse(30, 178, 102, 128, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.dino;
  ctx.beginPath();
  ctx.ellipse(-10, -120, 185, 145, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = palette.spine;
  for (let i = 0; i < 6; i += 1) {
    drawTriangle(ctx, -135 + i * 54, -248 - Math.abs(i - 2.5) * 8, 42, 58);
  }

  const armLift = emotion === 'dance' || emotion === 'happy' ? -40 : 0;
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(-95, 95);
  ctx.quadraticCurveTo(-170, 110 + armLift, -185, 25 + armLift);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(130, 95);
  ctx.quadraticCurveTo(205, 105 + armLift, 222, 28 + armLift);
  ctx.stroke();

  ctx.fillStyle = palette.dinoDark;
  roundRect(ctx, -105, 310, 65, 72, 28);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, 65, 310, 65, 72, 28);
  ctx.fill();
  ctx.stroke();

  drawFace(ctx, emotion);
  ctx.restore();
}

function drawFace(ctx, emotion) {
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(-72, -145, 37, 45, 0, 0, Math.PI * 2);
  ctx.ellipse(48, -145, 37, 45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.fillStyle = palette.ink;
  const pupilOffset = emotion === 'curious' || emotion === 'surprised' ? 8 : 0;
  circle(ctx, -62 + pupilOffset, -140, 13);
  ctx.fill();
  circle(ctx, 58 + pupilOffset, -140, 13);
  ctx.fill();

  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 7;
  if (emotion === 'surprised') {
    circle(ctx, -8, -67, 28);
    ctx.stroke();
  } else if (emotion === 'focused') {
    ctx.beginPath();
    ctx.moveTo(-70, -83);
    ctx.quadraticCurveTo(-8, -42, 56, -83);
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.arc(-8, -86, 70, 0.12, Math.PI - 0.12);
    ctx.stroke();
  }

  if (emotion === 'confused') {
    ctx.font = 'bold 64px Arial';
    ctx.fillStyle = palette.purple;
    ctx.fillText('?', 125, -220);
  }
}

function drawTeacher(ctx, x, y, scale, emotion) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineWidth = 7;
  ctx.strokeStyle = palette.ink;
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.beginPath();
  ctx.ellipse(0, 184, 155, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#6aa4ff';
  roundRect(ctx, -78, -10, 156, 210, 58);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffe0bd';
  circle(ctx, 0, -90, 72);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7b4a2f';
  ctx.beginPath();
  ctx.arc(0, -112, 86, Math.PI, 0);
  ctx.lineTo(86, -70);
  ctx.lineTo(-86, -70);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = palette.ink;
  circle(ctx, -25, -92, 7);
  ctx.fill();
  circle(ctx, 25, -92, 7);
  ctx.fill();
  ctx.strokeStyle = palette.ink;
  ctx.beginPath();
  ctx.arc(0, -70, 28, 0.1, Math.PI - 0.1);
  ctx.stroke();
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 9;
  ctx.beginPath();
  ctx.moveTo(-70, 35);
  ctx.lineTo(-145, 75);
  ctx.moveTo(70, 35);
  ctx.lineTo(145, emotion === 'calm' ? 45 : 75);
  ctx.stroke();
  ctx.restore();
}

function drawChildren(ctx, seed) {
  drawChild(ctx, 260, 715, 0.72, '#ffb84d', seed % 2 ? 'left' : 'right');
  drawChild(ctx, 1640, 715, 0.72, '#e68cff', seed % 3 ? 'right' : 'left');
}

function drawClapChildren(ctx) {
  drawChild(ctx, 1060, 720, 0.75, '#4a90e2', 'clap');
  drawChild(ctx, 1420, 720, 0.75, '#ffb84d', 'clap');
}

function drawChild(ctx, x, y, scale, shirt, pose) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 7;
  ctx.fillStyle = 'rgba(34,48,68,0.12)';
  ctx.beginPath();
  ctx.ellipse(0, 188, 115, 28, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = shirt;
  roundRect(ctx, -65, 10, 130, 175, 48);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd7b5';
  circle(ctx, 0, -62, 62);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#5a3a2a';
  ctx.beginPath();
  ctx.arc(0, -83, 72, Math.PI, 0);
  ctx.lineTo(72, -52);
  ctx.lineTo(-72, -52);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = palette.ink;
  circle(ctx, -22, -58, 7);
  ctx.fill();
  circle(ctx, 22, -58, 7);
  ctx.fill();
  ctx.strokeStyle = palette.ink;
  ctx.beginPath();
  ctx.arc(0, -42, 25, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-60, 55);
  ctx.lineTo(pose === 'clap' ? -15 : -120, pose === 'left' ? 10 : 45);
  ctx.moveTo(60, 55);
  ctx.lineTo(pose === 'clap' ? 15 : 120, pose === 'right' ? 10 : 45);
  ctx.stroke();
  ctx.restore();
}

function drawEducationalBadge(ctx, item) {
  const showBadge = ['tool', 'noContest', 'goodbye'].includes(item.visualKind);
  if (!showBadge) return;
  const text = item.visualKind === 'noContest' ? 'No es concurso' : item.visualKind === 'goodbye' ? 'Respeto y alegría' : 'Miro · pregunto · saludo';
  ctx.save();
  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  ctx.strokeStyle = 'rgba(34,48,68,0.24)';
  ctx.lineWidth = 5;
  roundRect(ctx, 685, 230, 650, 95, 32);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = palette.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = fitFont(ctx, text, 50, 600, 'Arial', 'bold');
  ctx.fillText(text, 1010, 278);
  ctx.restore();
}

function drawGlobe(ctx, x, y, radius) {
  ctx.save();
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 8;
  drawGlow(ctx, x, y, radius * 1.04, 'rgba(74,144,226,0.2)', 50);
  ctx.fillStyle = '#7ed8ff';
  circle(ctx, x, y, radius);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#65c56f';
  blob(ctx, x - 72, y - 44, 85, 55, 0.2);
  blob(ctx, x + 70, y + 42, 110, 65, -0.12);
  blob(ctx, x + 20, y - 110, 60, 34, 0.3);
  ctx.fill();
  ctx.strokeStyle = 'rgba(34,48,68,0.32)';
  ctx.lineWidth = 4;
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.ellipse(x, y, radius * (1 - Math.abs(i) * 0.13), radius, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  for (let i = -2; i <= 2; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x - radius, y + i * 70);
    ctx.quadraticCurveTo(x, y + i * 95, x + radius, y + i * 70);
    ctx.stroke();
  }
  ctx.restore();
}

function drawMapPanel(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  roundRect(ctx, -430, -250, 860, 500, 36);
  ctx.fill();
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 6;
  ctx.stroke();
  ctx.fillStyle = '#b5e7ff';
  roundRect(ctx, -385, -200, 770, 400, 28);
  ctx.fill();
  ctx.fillStyle = '#7ac96d';
  blob(ctx, -170, -35, 180, 88, 0.25);
  blob(ctx, 130, 40, 220, 95, -0.12);
  blob(ctx, 80, -115, 130, 60, 0.2);
  ctx.fill();
  ['Argentina', 'México', 'Brasil', 'Canadá', 'Japón', 'Australia'].forEach((country, i) => {
    const px = -300 + (i % 3) * 290;
    const py = -140 + Math.floor(i / 3) * 230;
    drawMiniFlag(ctx, flags[country], px, py, 120, 75);
  });
  ctx.restore();
}

function drawRoundOfFlags(ctx, countries) {
  const list = countries.length ? countries : ['Argentina', 'México', 'Brasil', 'Canadá'];
  list.forEach((country, i) => {
    const angle = -0.8 + i * 0.52;
    drawMiniFlag(ctx, flags[country], 1120 + Math.cos(angle) * 420, 505 + Math.sin(angle) * 130, 150, 95);
  });
  drawGlobe(ctx, 1260, 570, 160);
}

function drawShapeTable(ctx, mode) {
  ctx.save();
  ctx.fillStyle = '#b77a43';
  roundRect(ctx, 870, 645, 760, 110, 36);
  ctx.fill();
  ctx.fillStyle = '#fff5cc';
  roundRect(ctx, 820, 420, 860, 260, 42);
  ctx.fill();
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 6;
  ctx.stroke();
  const items = mode === 'rayas-hojas-soles'
    ? ['stripe', 'leaf', 'sun', 'stripe', 'leaf']
    : ['star', 'circle', 'color', 'star', 'circle'];
  items.forEach((kind, i) => {
    const x = 930 + i * 155;
    const y = 545 + Math.sin(i) * 18;
    if (kind === 'stripe') drawStripeCard(ctx, x, y);
    if (kind === 'leaf') drawLeaf(ctx, x, y, 0.55);
    if (kind === 'sun') drawSun(ctx, x, y, 48, palette.yellow);
    if (kind === 'star') drawStar(ctx, x, y, 52, palette.purple);
    if (kind === 'circle') {
      ctx.fillStyle = palette.coral;
      circle(ctx, x, y, 52);
      ctx.fill();
      ctx.stroke();
    }
    if (kind === 'color') drawColorWheel(ctx, x, y);
  });
  ctx.restore();
}

function drawMagnifier(ctx, x, y) {
  ctx.save();
  drawFlagDisplay(ctx, 'Japón', x, y - 30, 340, 215, true);
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 16;
  circle(ctx, x - 185, y - 115, 75);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x - 130, y - 60);
  ctx.lineTo(x - 55, y + 15);
  ctx.stroke();
  ctx.restore();
}

function drawStoryFlags(ctx) {
  ctx.save();
  ctx.fillStyle = '#8b5e3c';
  roundRect(ctx, 870, 505, 630, 95, 30);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    const x = 910 + i * 145;
    ctx.fillStyle = ['#ff6f61', '#ffd35a', '#4a90e2', '#35b7b4'][i];
    roundRect(ctx, x, 340 + Math.sin(i) * 18, 105, 150, 18);
    ctx.fill();
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.restore();
}

function drawNoContestObjects(ctx) {
  ctx.save();
  ctx.translate(980, 555);
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 10;
  ctx.fillStyle = '#ffffff';
  roundRect(ctx, -180, -135, 360, 270, 36);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff6f61';
  circle(ctx, -60, -20, 70);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = palette.ink;
  ctx.beginPath();
  ctx.moveTo(-110, -70);
  ctx.lineTo(10, 50);
  ctx.moveTo(10, -70);
  ctx.lineTo(-110, 50);
  ctx.stroke();
  ctx.fillStyle = palette.teal;
  drawHeart(ctx, 95, 18, 62);
  ctx.restore();
}

function drawNotebook(ctx) {
  ctx.save();
  ctx.translate(1050, 560);
  ctx.rotate(-0.04);
  ctx.fillStyle = '#fffaf0';
  roundRect(ctx, -290, -180, 580, 360, 30);
  ctx.fill();
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.strokeStyle = 'rgba(34,48,68,0.18)';
  ctx.lineWidth = 4;
  for (let y = -110; y <= 130; y += 60) {
    ctx.beginPath();
    ctx.moveTo(-235, y);
    ctx.lineTo(235, y);
    ctx.stroke();
  }
  drawSun(ctx, -130, -45, 35, palette.yellow);
  drawStar(ctx, 70, -50, 40, palette.purple);
  drawLeaf(ctx, -15, 80, 0.45);
  ctx.restore();
}

function drawForegroundSparkles(ctx, seed, active) {
  if (!active) return;
  const colors = [palette.yellow, palette.teal, palette.coral, palette.purple];
  for (let i = 0; i < 18; i += 1) {
    const x = 100 + ((i * 313 + seed * 79) % 1720);
    const y = 120 + ((i * 181 + seed * 43) % 740);
    drawStar(ctx, x, y, 12 + (i % 3) * 6, colors[(i + seed) % colors.length], 0.52);
  }
}

function drawMiniFlag(ctx, image, x, y, width, height) {
  ctx.save();
  ctx.fillStyle = '#fffaf0';
  roundRect(ctx, x - width / 2 - 8, y - height / 2 - 8, width + 16, height + 16, 12);
  ctx.fill();
  ctx.drawImage(image, x - width / 2, y - height / 2, width, height);
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 3;
  roundRect(ctx, x - width / 2, y - height / 2, width, height, 4);
  ctx.stroke();
  ctx.restore();
}

function drawThreeBars(ctx, x, y) {
  const w = 150;
  const h = 85;
  ctx.fillStyle = '#0a8f45';
  ctx.fillRect(x - w / 2, y - h / 2, w / 3, h);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x - w / 6, y - h / 2, w / 3, h);
  ctx.fillStyle = '#ce2b37';
  ctx.fillRect(x + w / 6, y - h / 2, w / 3, h);
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 4;
  roundRect(ctx, x - w / 2, y - h / 2, w, h, 5);
  ctx.stroke();
}

function drawStripeCard(ctx, x, y) {
  ctx.save();
  ctx.fillStyle = '#fff';
  roundRect(ctx, x - 58, y - 48, 116, 96, 14);
  ctx.fill();
  ['#ff6f61', '#fff', '#4a90e2'].forEach((color, i) => {
    ctx.fillStyle = color;
    ctx.fillRect(x - 58, y - 48 + i * 32, 116, 32);
  });
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 4;
  roundRect(ctx, x - 58, y - 48, 116, 96, 14);
  ctx.stroke();
  ctx.restore();
}

function drawColorWheel(ctx, x, y) {
  const colors = [palette.coral, palette.yellow, palette.teal, palette.blue, palette.purple];
  for (let i = 0; i < colors.length; i += 1) {
    ctx.fillStyle = colors[i];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.arc(x, y, 56, (Math.PI * 2 * i) / colors.length, (Math.PI * 2 * (i + 1)) / colors.length);
    ctx.closePath();
    ctx.fill();
  }
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 4;
  circle(ctx, x, y, 56);
  ctx.stroke();
}

function drawSun(ctx, x, y, radius, color) {
  ctx.save();
  ctx.fillStyle = color;
  for (let i = 0; i < 12; i += 1) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((Math.PI * 2 * i) / 12);
    roundRect(ctx, radius * 0.9, -5, radius * 0.55, 10, 5);
    ctx.fill();
    ctx.restore();
  }
  circle(ctx, x, y, radius * 0.72);
  ctx.fill();
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 4;
  ctx.stroke();
  ctx.restore();
}

function drawLeaf(ctx, x, y, scale = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#e53935';
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(0, -78);
  ctx.bezierCurveTo(48, -28, 78, 4, 34, 24);
  ctx.bezierCurveTo(66, 46, 28, 76, 0, 32);
  ctx.bezierCurveTo(-28, 76, -66, 46, -34, 24);
  ctx.bezierCurveTo(-78, 4, -48, -28, 0, -78);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, 32);
  ctx.lineTo(0, 92);
  ctx.stroke();
  ctx.restore();
}

function drawDiamond(ctx, x, y, size, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(x, y - size / 2);
  ctx.lineTo(x + size / 2, y);
  ctx.lineTo(x, y + size / 2);
  ctx.lineTo(x - size / 2, y);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawHeart(ctx, x, y, size) {
  ctx.beginPath();
  ctx.moveTo(x, y + size * 0.45);
  ctx.bezierCurveTo(x - size, y - size * 0.1, x - size * 0.55, y - size * 0.85, x, y - size * 0.45);
  ctx.bezierCurveTo(x + size * 0.55, y - size * 0.85, x + size, y - size * 0.1, x, y + size * 0.45);
  ctx.fill();
  ctx.stroke();
}

function drawStar(ctx, x, y, radius, color, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const r = i % 2 === 0 ? radius : radius * 0.44;
    const a = (Math.PI * 2 * i) / 10;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawTriangle(ctx, x, y, width, height) {
  ctx.beginPath();
  ctx.moveTo(x, y - height / 2);
  ctx.lineTo(x + width / 2, y + height / 2);
  ctx.lineTo(x - width / 2, y + height / 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
}

function blob(ctx, x, y, rx, ry, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.restore();
}

function cloud(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.beginPath();
  ctx.ellipse(0, 0, 110, 42, 0, 0, Math.PI * 2);
  ctx.ellipse(-55, -15, 55, 42, 0, 0, Math.PI * 2);
  ctx.ellipse(40, -23, 70, 50, 0, 0, Math.PI * 2);
  ctx.ellipse(100, 0, 45, 35, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGlow(ctx, x, y, radius, color, blur) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.fillStyle = color;
  circle(ctx, x, y, radius);
  ctx.fill();
  ctx.restore();
}

function circle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function fitFont(ctx, text, maxSize, maxWidth, family, weight) {
  let size = maxSize;
  while (size > 18) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) return ctx.font;
    size -= 2;
  }
  return `${weight} ${size}px ${family}`;
}

function formatClock(value) {
  const total = Math.max(0, Number(value) || 0);
  const minutes = Math.floor(total / 60);
  const secondsPart = Math.floor(total % 60);
  return `${String(minutes).padStart(2, '0')}:${String(secondsPart).padStart(2, '0')}`;
}

function formatSrtTime(value) {
  const totalMilliseconds = Math.max(0, Math.round((Number(value) || 0) * 1000));
  const hours = Math.floor(totalMilliseconds / 3600000);
  const minutes = Math.floor((totalMilliseconds % 3600000) / 60000);
  const secondsPart = Math.floor((totalMilliseconds % 60000) / 1000);
  const milliseconds = totalMilliseconds % 1000;
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secondsPart).padStart(2, '0')},${String(milliseconds).padStart(3, '0')}`;
}

async function writeTimelineFiles() {
  const timeline = {
    project: 'Dinocho y las Banderas del Mundo',
    audio: '03_assets/audio/dinocho_banderas_pedagogica_suno_v1.mp3',
    generatedAt: new Date().toISOString(),
    note: 'Transcripción curada para edición: se apoya en los tiempos del MP3 y corrige frases contra la letra aprobada. La transcripción automática local está en 01_documentos/audio_analysis_local.',
    scenes
  };

  await writeFile(path.join(projectDir, '03_assets', 'scene_timeline.json'), `${JSON.stringify(timeline, null, 2)}\n`, 'utf8');

  const metadata = {
    project: 'Dinocho y las Banderas del Mundo',
    generatedAt: timeline.generatedAt,
    continuityRules: {
      dinocho: 'Dinocho siempre verde, panza crema, espinas naranjas, sin ropa ni accesorios.',
      flags: 'Las banderas de países nombrados se insertan como PNG verificados, no generadas por IA.',
      safety: 'Sin competencia, burla, sustos, castigos ni estereotipos.'
    },
    assets: scenes.map((item) => ({
      id: item.imageId,
      audioCueId: item.audioId,
      time: `${formatClock(item.start)}-${formatClock(item.end)}`,
      path: item.imagePath,
      sceneDescription: item.visualDescription,
      action: actionFor(item),
      characters: item.visualKind.includes('country') || item.visualKind === 'flagRow' ? ['Dinocho'] : ['Dinocho', 'maestra', 'niños'],
      visibleEmotion: [item.emotion],
      props: propsFor(item),
      location: 'Feria cultural del jardín infantil',
      onScreenText: onScreenTextFor(item),
      audioKeywords: keywordListFor(item),
      narrativeMoment: `${item.section}: ${item.lyricCue}`,
      visualPrompt: promptFor(item),
      safetyNotes: 'Escena segura, amable, sin burlas ni ranking de países. Banderas exactas como overlays verificados cuando corresponde.'
    }))
  };
  await writeFile(path.join(projectDir, '03_assets', 'image_scene_metadata.json'), `${JSON.stringify(metadata, null, 2)}\n`, 'utf8');

  const mdLines = [
    '# Transcripción curada por escenas',
    '',
    'Nota: la transcripción automática local de una canción puede confundir palabras cantadas. Esta tabla usa los tiempos reales detectados y corrige los textos contra la letra aprobada para edición visual.',
    '',
    '| Audio ID | Imagen ID | Tiempo | Sección | Texto/entrada de audio | Descripción visual |',
    '|---|---|---|---|---|---|',
    ...scenes.map((item) => `| ${item.audioId} | ${item.imageId} | ${formatClock(item.start)}-${formatClock(item.end)} | ${item.section} | ${escapeMd(item.lyricCue)} | ${escapeMd(item.visualDescription)} |`),
    ''
  ];
  await writeFile(path.join(docsDir, 'transcripcion_escenas_curada.md'), mdLines.join('\n'), 'utf8');

  const srt = scenes
    .map((item, index) => [String(index + 1), `${formatSrtTime(item.start)} --> ${formatSrtTime(item.end)}`, item.lyricCue].join('\n'))
    .join('\n\n');
  await writeFile(path.join(docsDir, 'transcripcion_escenas_curada.srt'), `${srt}\n`, 'utf8');

  const prompts = [
    '# Prompts de imágenes por escena',
    '',
    'Regla de continuidad: Dinocho verde, panza crema, espinas naranjas, sin ropa ni accesorios. Las banderas exactas deben colocarse como overlays PNG verificados.',
    '',
    ...scenes.flatMap((item) => [
      `## ${item.imageId} / ${item.audioId} - ${formatClock(item.start)}-${formatClock(item.end)}`,
      '',
      `**Descripción:** ${item.visualDescription}`,
      '',
      `**Prompt visual:** ${promptFor(item)}`,
      ''
    ])
  ];
  await writeFile(path.join(promptsDir, 'prompts_imagenes.md'), prompts.join('\n'), 'utf8');
}

function promptFor(item) {
  const flagsText = item.countries.length ? ` Usar overlays verificados de: ${item.countries.join(', ')}.` : '';
  return `Ilustración infantil 16:9 para video musical de Dinocho. ${item.visualDescription} Dinocho debe verse siempre igual: dinosaurio pequeño verde, panza crema, espinas naranjas, sin ropa ni accesorios, ojos grandes y expresión ${item.emotion}. Estilo cuento infantil 3D/cartoon limpio, luz cálida, aula segura, colores vivos, sin marcas de agua, sin texto accidental.${flagsText}`;
}

function propsFor(item) {
  const base = ['globo terráqueo', 'banderines', 'mesa de aula'];
  return [...base, ...item.countries.map((country) => `bandera verificada de ${country}`)];
}

function actionFor(item) {
  if (item.countries.length) return `Dinocho observa con respeto ${item.countries.join(', ')}.`;
  if (item.visualKind === 'tool') return 'Dinocho practica mirar, preguntar y saludar.';
  if (item.visualKind === 'noContest') return 'La maestra muestra que aprender banderas no es una carrera.';
  if (item.visualKind === 'clap') return 'Dinocho y los niños siguen el ritmo con palmas suaves.';
  return item.visualDescription;
}

function onScreenTextFor(item) {
  if (item.visualKind === 'tool') return 'Miro · pregunto · saludo';
  if (item.visualKind === 'noContest') return 'No es concurso';
  if (item.visualKind === 'goodbye') return 'Respeto y alegría';
  if (item.countries.length) return item.countries.join(', ');
  return '';
}

function keywordListFor(item) {
  return [
    item.section,
    ...item.lyricCue.split(/[,\s.¿?¡!";:]+/).filter((word) => word.length > 3),
    ...item.countries
  ];
}

function escapeMd(value) {
  return String(value).replace(/\|/g, '\\|');
}

async function updateVideoConfig() {
  const configPath = path.join(projectDir, 'video.config.json');
  const config = JSON.parse(await readFile(configPath, 'utf8'));
  config.fitScenesToAudio = false;
  config.targetDuration = seconds(scenes.at(-1).end);
  config.imageMetadata = '03_assets/image_scene_metadata.json';
  config.scenes = scenes.map((item) => ({
    id: item.imageId,
    audioCueId: item.audioId,
    start: item.start,
    end: item.end,
    image: item.imagePath,
    duration: item.duration,
    note: item.visualDescription,
    lyricCue: item.lyricCue,
    countries: item.countries
  }));
  config.effects = {
    ...config.effects,
    enabled: true,
    colorPop: true,
    sparkles: true,
    lightSweep: true,
    vignette: true,
    finale: true,
    finaleDuration: 18,
    saturation: 1.08,
    contrast: 1.03,
    brightness: 0.01,
    lightSweepOpacity: 0.025,
    lightSweepSpeed: 90
  };
  config.motion = {
    ...config.motion,
    enabled: true,
    zoom: 0.035,
    transitionDuration: 0.45,
    transitions: ['fade']
  };
  await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');
}
