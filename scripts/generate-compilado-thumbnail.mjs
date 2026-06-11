import { mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCanvas, loadImage } from 'canvas';
import { ROOT_DIR } from './config.mjs';

const WIDTH = 1280;
const HEIGHT = 720;
const PROJECT_DIR = path.join(ROOT_DIR, 'Videos', 'Dinocho_Compilado_Canciones');
const OUT_DIR = path.join(PROJECT_DIR, '03_assets', 'miniaturas');
const OUT_FILE = path.join(OUT_DIR, 'miniatura_compilado_canciones.jpg');

const assets = {
  hero: path.join(ROOT_DIR, 'Canal', '01_branding', 'heygen', 'dinocho_face_heygen_upper_body.png'),
  escuela: path.join(ROOT_DIR, 'Videos', 'Dinocho_Va_a_la_Escuela', '03_assets', 'imagenes', '03_escuela_esperando.png'),
  noche: path.join(ROOT_DIR, 'Videos', 'Dinocho_Tiene_Miedo_a_la_Oscuridad', '03_assets', 'imagenes', '08_la_noche_es_amiga.png'),
  perder: path.join(ROOT_DIR, 'Videos', 'Dinocho_Aprende_a_Perder', '03_assets', 'imagenes', '03_torre_caida_enojo.png'),
  compartir: path.join(ROOT_DIR, 'Videos', 'Dinocho_Aprende_a_Compartir', '03_assets', 'imagenes', '05_juegan_por_turnos.png')
};

await mkdir(OUT_DIR, { recursive: true });

const loaded = Object.fromEntries(
  await Promise.all(Object.entries(assets).map(async ([key, file]) => [key, await loadImage(file)]))
);

const canvas = createCanvas(WIDTH, HEIGHT);
const ctx = canvas.getContext('2d');

drawBackground(ctx);
drawHero(ctx, loaded.hero);
drawCards(ctx, loaded);
drawTitle(ctx);
drawStars(ctx);
drawBorder(ctx);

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
  text: ['4 AVENTURAS', 'DE DINOCHO'],
  strategy: 'Dinocho grande + cuatro recuerdos visuales + texto corto de alto contraste.'
}, null, 2));

function drawBackground(context) {
  const gradient = context.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, '#ffe8a8');
  gradient.addColorStop(0.45, '#ffd0b5');
  gradient.addColorStop(1, '#76d0ee');
  context.fillStyle = gradient;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  const glow = context.createRadialGradient(390, 315, 80, 390, 315, 560);
  glow.addColorStop(0, 'rgba(255,255,255,0.62)');
  glow.addColorStop(0.62, 'rgba(255,216,77,0.18)');
  glow.addColorStop(1, 'rgba(255,216,77,0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, WIDTH, HEIGHT);

  context.fillStyle = 'rgba(31,42,61,0.16)';
  context.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawHero(context, image) {
  context.save();
  context.shadowColor = 'rgba(31,42,61,0.35)';
  context.shadowBlur = 30;
  context.shadowOffsetY = 10;
  drawCoverImage(context, image, -112, 84, 560, 640);
  context.restore();

  const fade = context.createLinearGradient(390, 0, 585, 0);
  fade.addColorStop(0, 'rgba(255,211,181,0)');
  fade.addColorStop(1, 'rgba(255,211,181,0.84)');
  context.fillStyle = fade;
  context.fillRect(388, 0, 220, HEIGHT);
}

function drawCards(context, imageMap) {
  const cards = [
    ['ESCUELA', imageMap.escuela, 496, 222, '#6ccb4f'],
    ['NOCHE', imageMap.noche, 802, 222, '#4c7dff'],
    ['PERDER', imageMap.perder, 496, 462, '#ff6b5e'],
    ['COMPARTIR', imageMap.compartir, 802, 462, '#73c7f2']
  ];

  for (const [label, image, x, y, color] of cards) {
    context.save();
    context.shadowColor = 'rgba(31,42,61,0.32)';
    context.shadowBlur = 18;
    context.shadowOffsetY = 8;
    roundRect(context, x, y, 255, 226, 28);
    context.fillStyle = '#fff7e8';
    context.fill();
    context.shadowColor = 'transparent';
    context.lineWidth = 7;
    context.strokeStyle = '#ffffff';
    context.stroke();
    roundRect(context, x + 13, y + 13, 229, 150, 20);
    context.clip();
    drawCoverImage(context, image, x + 13, y + 13, 229, 150);
    context.restore();

    context.save();
    roundRect(context, x + 20, y + 174, 215, 48, 24);
    context.fillStyle = color;
    context.fill();
    context.lineWidth = 4;
    context.strokeStyle = 'rgba(255,255,255,0.9)';
    context.stroke();
    drawOutlinedText(context, label, x + 128, y + 210, 29, '#ffffff', 'rgba(31,42,61,0.62)', 5, 'center');
    context.restore();
  }
}

function drawTitle(context) {
  context.save();
  context.shadowColor = 'rgba(31,42,61,0.32)';
  context.shadowBlur = 24;
  context.shadowOffsetY = 8;
  roundRect(context, 384, 34, 834, 154, 42);
  context.fillStyle = 'rgba(255,250,226,0.94)';
  context.fill();
  context.shadowColor = 'transparent';
  context.lineWidth = 8;
  context.strokeStyle = '#ffffff';
  context.stroke();

  drawOutlinedText(context, '4 AVENTURAS', 424, 95, 74, '#ff6b5e', '#1f2a3d', 9, 'left');
  drawOutlinedText(context, 'DE DINOCHO', 430, 156, 48, '#2f9a50', '#ffffff', 7, 'left');

  roundRect(context, 98, 58, 280, 58, 29);
  context.fillStyle = '#ffd84d';
  context.fill();
  drawOutlinedText(context, 'COMPILADO', 238, 89, 32, '#1f2a3d', '#ffffff', 5, 'center');
  context.restore();
}

function drawStars(context) {
  const stars = [
    [572, 44, 30, '#ffd84d'],
    [1180, 36, 42, '#ffd84d'],
    [1185, 650, 36, '#ffd84d'],
    [510, 606, 28, '#ffffff'],
    [96, 620, 34, '#ffd84d']
  ];

  context.save();
  context.shadowColor = 'rgba(31,42,61,0.22)';
  context.shadowBlur = 10;
  for (const [x, y, radius, color] of stars) {
    drawStar(context, x, y, radius, color);
  }
  context.restore();
}

function drawBorder(context) {
  context.save();
  context.lineWidth = 10;
  context.strokeStyle = '#ffd84d';
  context.strokeRect(8, 8, WIDTH - 16, HEIGHT - 16);
  context.lineWidth = 3;
  context.strokeStyle = '#1f2a3d';
  context.strokeRect(12, 12, WIDTH - 24, HEIGHT - 24);
  context.restore();
}

function drawCoverImage(context, image, x, y, width, height) {
  const scale = Math.max(width / image.width, height / image.height);
  const scaledWidth = image.width * scale;
  const scaledHeight = image.height * scale;
  const dx = x + (width - scaledWidth) / 2;
  const dy = y + (height - scaledHeight) / 2;
  context.drawImage(image, dx, dy, scaledWidth, scaledHeight);
}

function drawOutlinedText(context, text, x, y, size, fill, stroke, strokeWidth, align) {
  context.font = `900 ${size}px Arial`;
  context.textAlign = align;
  context.textBaseline = 'middle';
  context.lineWidth = strokeWidth;
  context.strokeStyle = stroke;
  context.strokeText(text, x, y);
  context.fillStyle = fill;
  context.fillText(text, x, y);
}

function roundRect(context, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  context.beginPath();
  context.moveTo(x + r, y);
  context.arcTo(x + width, y, x + width, y + height, r);
  context.arcTo(x + width, y + height, x, y + height, r);
  context.arcTo(x, y + height, x, y, r);
  context.arcTo(x, y, x + width, y, r);
  context.closePath();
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
