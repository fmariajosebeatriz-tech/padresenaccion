import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCanvas, loadImage } from 'canvas';

const ROOT = process.cwd();
const PROJECT_DIR = path.join(ROOT, 'Videos', 'Dinocho_y_las_Banderas_del_Mundo');
const OUT_DIR = path.join(PROJECT_DIR, '03_assets', 'miniaturas');
const OUT_PATH = path.join(OUT_DIR, 'miniatura_dinocho_banderas_del_mundo.jpg');
const ALT_PATH = path.join(OUT_DIR, 'miniatura_dinocho_banderas_del_mundo_cine.jpg');
const W = 1280;
const H = 720;

const basePath = path.join(ROOT, 'Videos', 'Dinocho_Va_a_la_Escuela', '03_assets', 'imagenes', '03_escuela_esperando.png');
const flagsDir = path.join(PROJECT_DIR, '03_assets', 'banderas_verificadas');
const flags = [
  ['Argentina', 'argentina_w640.png', 792, 104, -0.09],
  ['México', 'mexico_w640.png', 982, 84, 0.08],
  ['Brasil', 'brasil_w640.png', 1148, 132, -0.07]
];

await mkdir(OUT_DIR, { recursive: true });

const canvas = createCanvas(W, H);
const ctx = canvas.getContext('2d');
const base = await loadImage(basePath);

drawBase(ctx, base);
drawCinematicFinish(ctx);
await drawFlagConstellation(ctx);
drawHeroText(ctx);
drawSparkles(ctx);

const buffer = canvas.toBuffer('image/jpeg', { quality: 0.94 });
await writeFile(OUT_PATH, buffer);
await writeFile(ALT_PATH, buffer);

console.log(JSON.stringify({
  ok: true,
  thumbnail: OUT_PATH,
  alt: ALT_PATH
}, null, 2));

function drawBase(ctx, img) {
  ctx.save();
  ctx.filter = 'saturate(1.12) contrast(1.08) brightness(1.02)';
  // Crop in so Dinocho becomes the emotional anchor, not a small full-body prop.
  ctx.drawImage(img, 80, 24, 1540, 866, 0, 0, W, H);
  ctx.restore();
}

function drawCinematicFinish(ctx) {
  let grad = ctx.createLinearGradient(0, 0, W, 0);
  grad.addColorStop(0, 'rgba(255,224,118,0.10)');
  grad.addColorStop(0.42, 'rgba(255,255,255,0.00)');
  grad.addColorStop(0.68, 'rgba(5,37,76,0.24)');
  grad.addColorStop(1, 'rgba(5,37,76,0.52)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  grad = ctx.createLinearGradient(0, H, W, 0);
  grad.addColorStop(0, 'rgba(255,202,72,0.22)');
  grad.addColorStop(0.45, 'rgba(255,255,255,0.00)');
  grad.addColorStop(1, 'rgba(0,0,0,0.08)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  ctx.save();
  ctx.globalAlpha = 0.20;
  ctx.fillStyle = '#05254c';
  ctx.beginPath();
  ctx.moveTo(666, 0);
  ctx.lineTo(W, 0);
  ctx.lineTo(W, H);
  ctx.lineTo(606, H);
  ctx.bezierCurveTo(682, 526, 684, 186, 666, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

async function drawFlagConstellation(ctx) {
  for (const [label, file, x, y, rotation] of flags) {
    const img = await loadImage(path.join(flagsDir, file));
    drawFlag(ctx, img, label, x, y, rotation);
  }
}

function drawFlag(ctx, img, label, x, y, rotation) {
  const w = 132;
  const h = 82;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.shadowColor = 'rgba(0,0,0,0.30)';
  ctx.shadowBlur = 16;
  ctx.shadowOffsetY = 8;
  roundRect(ctx, -w / 2 - 8, -h / 2 - 8, w + 16, h + 16, 12);
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  ctx.fill();
  ctx.shadowColor = 'transparent';
  roundRect(ctx, -w / 2, -h / 2, w, h, 8);
  ctx.clip();
  drawImageContain(ctx, img, -w / 2, -h / 2, w, h);
  ctx.restore();

  drawCountryLabel(ctx, label, x, y + 68, rotation);
}

function drawCountryLabel(ctx, label, x, y, rotation) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation * 0.6);
  ctx.font = '900 23px "Comic Sans MS", "Trebuchet MS", Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.fillStyle = '#08335c';
  ctx.strokeText(label, 0, 0);
  ctx.fillText(label, 0, 0);
  ctx.restore();
}

function drawHeroText(ctx) {
  drawTextLine(ctx, 'BANDERAS', 706, 338, 486, 104, '#ffd84f', '#08335c', 13);
  drawTextLine(ctx, 'DEL MUNDO', 706, 468, 510, 92, '#ffffff', '#ef4048', 13);

  ctx.save();
  ctx.fillStyle = '#ef4048';
  ctx.shadowColor = 'rgba(0,0,0,0.18)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 4;
  roundRect(ctx, 712, 584, 470, 18, 9);
  ctx.fill();
  ctx.fillStyle = '#62c9ff';
  roundRect(ctx, 712, 614, 316, 13, 7);
  ctx.fill();
  ctx.restore();
}

function drawTextLine(ctx, text, x, y, maxW, maxH, fill, stroke, strokeW, preferredSize = maxH) {
  ctx.save();
  let size = preferredSize;
  do {
    ctx.font = `900 ${size}px Arial Black, Impact, Arial`;
    size -= 2;
  } while (ctx.measureText(text).width > maxW && size > 24);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.lineJoin = 'round';
  ctx.lineWidth = strokeW;
  ctx.strokeStyle = stroke;
  ctx.fillStyle = fill;
  ctx.shadowColor = 'rgba(0,0,0,0.28)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 8;
  ctx.strokeText(text, x, y);
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawSparkles(ctx) {
  const points = [
    [626, 102, 24, '#ffd84f'],
    [1182, 254, 30, '#ffd84f'],
    [696, 622, 18, '#70d98b'],
    [1128, 498, 21, '#62c9ff'],
    [440, 116, 20, '#ffd84f'],
    [1214, 94, 15, '#ffffff']
  ];
  for (const [x, y, outer, color] of points) {
    drawStar(ctx, x, y, outer, outer * 0.42, color);
  }
}

function drawStar(ctx, cx, cy, outer, inner, fill) {
  ctx.save();
  ctx.globalAlpha = 0.86;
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
  ctx.shadowColor = 'rgba(0,0,0,0.18)';
  ctx.shadowBlur = 8;
  ctx.fill();
  ctx.restore();
}

function drawImageContain(ctx, img, x, y, w, h) {
  const scale = Math.min(w / img.width, h / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  const dx = x + (w - dw) / 2;
  const dy = y + (h - dh) / 2;
  ctx.drawImage(img, dx, dy, dw, dh);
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
