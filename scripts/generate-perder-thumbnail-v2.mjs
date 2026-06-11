import { mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCanvas, loadImage } from 'canvas';
import { ROOT_DIR } from './config.mjs';

const WIDTH = 1920;
const HEIGHT = 1080;
const PROJECT_DIR = path.join(ROOT_DIR, 'Videos', 'Dinocho_Aprende_a_Perder');
const SOURCE_SCENE = path.join(PROJECT_DIR, '03_assets', 'imagenes', '14_pancita_roja_close.png');
const OUT_DIR = path.join(PROJECT_DIR, '03_assets', 'miniaturas');
const OUT_FILE = path.join(OUT_DIR, 'miniatura_perder_v2_aprender_a_perder.jpg');

await mkdir(OUT_DIR, { recursive: true });

const scene = await loadImage(SOURCE_SCENE);
const canvas = createCanvas(WIDTH, HEIGHT);
const ctx = canvas.getContext('2d');

drawCoverImage(ctx, scene, 0, 0, WIDTH, HEIGHT);
drawWarmPop(ctx);
drawFocusVignette(ctx);
drawEmotionHighlight(ctx);
drawMainTitle(ctx);
drawSupportPills(ctx);
drawStars(ctx);

let quality = 0.92;
let buffer = canvas.toBuffer('image/jpeg', { quality, progressive: true, chromaSubsampling: false });

while (buffer.length > 1_900_000 && quality > 0.72) {
  quality -= 0.04;
  buffer = canvas.toBuffer('image/jpeg', { quality, progressive: true, chromaSubsampling: false });
}

await writeFile(OUT_FILE, buffer);

const info = await stat(OUT_FILE);
console.log(JSON.stringify({
  ok: true,
  file: OUT_FILE,
  bytes: info.size,
  quality: Number(quality.toFixed(2)),
  strategy: [
    'escena real del video',
    'emocion visible sin susto',
    'texto corto y legible en movil',
    'colores vivos con contraste',
    'promesa pedagogica: respirar y volver a intentar'
  ]
}, null, 2));

function drawCoverImage(context, image, x, y, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const scaledWidth = image.width * scale;
  const scaledHeight = image.height * scale;
  const dx = x + (width - scaledWidth) / 2;
  const dy = y + (height - scaledHeight) / 2;
  context.drawImage(image, dx, dy, scaledWidth, scaledHeight);
}

function drawWarmPop(context) {
  const gradient = context.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, 'rgba(255, 216, 89, 0.18)');
  gradient.addColorStop(0.45, 'rgba(255, 255, 255, 0.04)');
  gradient.addColorStop(1, 'rgba(60, 190, 180, 0.12)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawFocusVignette(context) {
  const gradient = context.createRadialGradient(WIDTH * 0.55, HEIGHT * 0.48, 170, WIDTH * 0.55, HEIGHT * 0.48, 980);
  gradient.addColorStop(0, 'rgba(255,255,255,0)');
  gradient.addColorStop(0.58, 'rgba(255,255,255,0)');
  gradient.addColorStop(1, 'rgba(20,26,40,0.34)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawEmotionHighlight(context) {
  context.save();
  context.lineWidth = 16;
  context.strokeStyle = 'rgba(255, 222, 72, 0.86)';
  context.shadowColor = 'rgba(32, 48, 72, 0.28)';
  context.shadowBlur = 18;
  context.beginPath();
  context.ellipse(1018, 720, 255, 190, -0.02, 0, Math.PI * 2);
  context.stroke();

  context.lineWidth = 20;
  context.lineCap = 'round';
  context.strokeStyle = '#ffde4d';
  context.beginPath();
  context.moveTo(554, 500);
  context.bezierCurveTo(706, 565, 795, 640, 833, 722);
  context.stroke();
  drawArrowHead(context, 833, 722, 0.86, '#ffde4d');
  context.restore();
}

function drawMainTitle(context) {
  context.save();
  context.shadowColor = 'rgba(32,48,72,0.35)';
  context.shadowBlur = 24;
  context.shadowOffsetY = 9;
  context.fillStyle = 'rgba(255, 250, 220, 0.92)';
  roundRect(context, 52, 44, 790, 390, 54);
  context.fill();
  context.shadowColor = 'transparent';
  context.lineWidth = 9;
  context.strokeStyle = '#ffffff';
  roundRect(context, 52, 44, 790, 390, 54);
  context.stroke();
  context.lineWidth = 5;
  context.strokeStyle = 'rgba(35,48,72,0.22)';
  roundRect(context, 60, 52, 774, 374, 48);
  context.stroke();

  context.textAlign = 'left';
  context.textBaseline = 'alphabetic';

  drawOutlinedText(context, 'APRENDER A', 104, 160, 86, '#243042', '#ffffff', 8);
  drawOutlinedText(context, 'PERDER', 100, 300, 142, '#ff6860', '#243042', 11);

  context.font = '900 52px Arial';
  context.fillStyle = '#2c8b4b';
  context.lineWidth = 7;
  context.strokeStyle = '#ffffff';
  context.strokeText('con Dinocho', 110, 374);
  context.fillText('con Dinocho', 110, 374);
  context.restore();
}

function drawSupportPills(context) {
  context.save();
  drawPill(context, 66, 464, 570, 106, '#67c7eb', '#ffffff', '1 2 3  RESPIRO', 54);
  drawPill(context, 1190, 900, 590, 96, '#6cc84f', '#ffffff', 'CANCIÓN INFANTIL', 48);
  drawPill(context, 1185, 62, 435, 78, '#ffcf55', '#243042', 'VUELVO A INTENTAR', 36);
  context.restore();
}

function drawPill(context, x, y, width, height, fill, textColor, text, size) {
  context.save();
  context.shadowColor = 'rgba(32,48,72,0.30)';
  context.shadowBlur = 18;
  context.shadowOffsetY = 7;
  context.fillStyle = fill;
  roundRect(context, x, y, width, height, height / 2);
  context.fill();
  context.shadowColor = 'transparent';
  context.lineWidth = 5;
  context.strokeStyle = 'rgba(255,255,255,0.85)';
  roundRect(context, x + 2, y + 2, width - 4, height - 4, height / 2);
  context.stroke();

  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = `900 ${size}px Arial`;
  context.lineWidth = 7;
  context.strokeStyle = textColor === '#ffffff' ? 'rgba(35,48,72,0.45)' : 'rgba(255,255,255,0.78)';
  context.strokeText(text, x + width / 2, y + height / 2 + 3);
  context.fillStyle = textColor;
  context.fillText(text, x + width / 2, y + height / 2 + 3);
  context.restore();
}

function drawStars(context) {
  const stars = [
    [1786, 792, 44, '#ffde4d'],
    [178, 640, 42, '#ffde4d'],
    [830, 912, 35, '#ffffff'],
    [1740, 336, 32, '#ffffff'],
    [1435, 808, 30, '#ffffff']
  ];

  context.save();
  context.shadowColor = 'rgba(32,48,72,0.25)';
  context.shadowBlur = 10;
  for (const [x, y, radius, color] of stars) {
    drawStar(context, x, y, radius, color);
  }
  context.restore();
}

function drawOutlinedText(context, text, x, y, size, fill, stroke, strokeWidth) {
  context.font = `900 ${size}px Arial`;
  context.lineWidth = strokeWidth;
  context.strokeStyle = stroke;
  context.strokeText(text, x, y);
  context.fillStyle = fill;
  context.fillText(text, x, y);
}

function drawArrowHead(context, x, y, rotation, fill) {
  context.save();
  context.translate(x, y);
  context.rotate(rotation);
  context.fillStyle = fill;
  context.beginPath();
  context.moveTo(0, 0);
  context.lineTo(58, -28);
  context.lineTo(48, 38);
  context.closePath();
  context.fill();
  context.restore();
}

function drawStar(context, x, y, radius, fill) {
  context.save();
  context.translate(x, y);
  context.fillStyle = fill;
  context.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const currentRadius = point % 2 === 0 ? radius : radius * 0.44;
    const angle = -Math.PI / 2 + point * Math.PI / 5;
    const px = Math.cos(angle) * currentRadius;
    const py = Math.sin(angle) * currentRadius;
    if (point === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  }
  context.closePath();
  context.fill();
  context.restore();
}

function roundRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.lineTo(x + width - r, y);
  context.quadraticCurveTo(x + width, y, x + width, y + r);
  context.lineTo(x + width, y + height - r);
  context.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  context.lineTo(x + r, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - r);
  context.lineTo(x, y + r);
  context.quadraticCurveTo(x, y, x + r, y);
  context.closePath();
}
