import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCanvas, loadImage } from 'canvas';
import { ensureDir, ROOT_DIR } from './config.mjs';

const projectDir = path.join(ROOT_DIR, 'Videos', 'Dinocho_y_las_Banderas_del_Mundo');
const outDir = path.join(projectDir, '03_assets', 'miniaturas');
const outPath = path.join(outDir, 'miniatura_dinocho_banderas_del_mundo.jpg');
const WIDTH = 1920;
const HEIGHT = 1080;
const ink = '#223044';

const flagPaths = [
  ['Argentina', 'argentina_w640.png'],
  ['México', 'mexico_w640.png'],
  ['Brasil', 'brasil_w640.png'],
  ['Canadá', 'canada_w640.png'],
  ['Japón', 'japon_w640.png']
];

await ensureDir(outDir);
const flags = [];
for (const [country, file] of flagPaths) {
  flags.push([country, await loadImage(path.join(projectDir, '03_assets', 'banderas_verificadas', file))]);
}

const canvas = createCanvas(WIDTH, HEIGHT);
const ctx = canvas.getContext('2d');

const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
gradient.addColorStop(0, '#baf2ff');
gradient.addColorStop(0.55, '#fff0a8');
gradient.addColorStop(1, '#ffb8c6');
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, WIDTH, HEIGHT);

ctx.fillStyle = 'rgba(255,255,255,0.55)';
roundRect(ctx, 85, 95, 1750, 870, 52);
ctx.fill();
ctx.strokeStyle = 'rgba(34,48,68,0.14)';
ctx.lineWidth = 8;
ctx.stroke();

drawDinocho(ctx, 510, 675, 1.55);
drawFlagFan(ctx);
drawTitle(ctx);
drawSparkles(ctx);

await writeFile(outPath, canvas.toBuffer('image/jpeg', { quality: 0.92 }));
console.log(`Miniatura: ${outPath}`);

function drawTitle(ctx) {
  ctx.save();
  ctx.translate(1165, 650);
  ctx.rotate(-0.025);
  ctx.fillStyle = 'rgba(255,255,255,0.94)';
  roundRect(ctx, -420, -210, 760, 390, 44);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = ink;
  ctx.font = '900 104px Arial';
  ctx.fillText('BANDERAS', -40, -65);
  ctx.fillStyle = '#ff5a4f';
  ctx.font = '900 112px Arial';
  ctx.fillText('DEL MUNDO', -40, 70);
  ctx.restore();
}

function drawFlagFan(ctx) {
  flags.forEach(([country, img], i) => {
    const x = 850 + i * 165;
    const y = 245 + Math.sin(i) * 28;
    const rotation = -0.18 + i * 0.09;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rotation);
    ctx.fillStyle = '#fffaf0';
    roundRect(ctx, -92, -60, 184, 120, 14);
    ctx.fill();
    ctx.drawImage(img, -82, -50, 164, 100);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 4;
    roundRect(ctx, -82, -50, 164, 100, 6);
    ctx.stroke();
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px Arial';
    ctx.fillText(country, 0, 88);
    ctx.restore();
  });
}

function drawDinocho(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ink;
  ctx.lineWidth = 9;
  ctx.fillStyle = 'rgba(34,48,68,0.16)';
  ctx.beginPath();
  ctx.ellipse(10, 205, 230, 52, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#28984a';
  ctx.beginPath();
  ctx.moveTo(-125, 120);
  ctx.bezierCurveTo(-260, 170, -315, 240, -370, 205);
  ctx.bezierCurveTo(-285, 286, -182, 240, -70, 188);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#63c85c';
  roundRect(ctx, -130, 10, 295, 315, 120);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#fff1c4';
  ctx.beginPath();
  ctx.ellipse(32, 178, 108, 132, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#63c85c';
  ctx.beginPath();
  ctx.ellipse(-10, -120, 190, 150, -0.04, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ff9a37';
  for (let i = 0; i < 6; i += 1) drawTriangle(ctx, -138 + i * 56, -250 - Math.abs(i - 2.5) * 8, 44, 60);
  ctx.strokeStyle = ink;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.moveTo(-98, 95);
  ctx.quadraticCurveTo(-180, 70, -198, -5);
  ctx.moveTo(132, 95);
  ctx.quadraticCurveTo(230, 60, 258, -35);
  ctx.stroke();
  ctx.fillStyle = '#28984a';
  roundRect(ctx, -110, 310, 70, 76, 28);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, 68, 310, 70, 76, 28);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(-72, -145, 38, 46, 0, 0, Math.PI * 2);
  ctx.ellipse(50, -145, 38, 46, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = ink;
  circle(ctx, -62, -140, 13);
  ctx.fill();
  circle(ctx, 58, -140, 13);
  ctx.fill();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(-8, -86, 74, 0.12, Math.PI - 0.12);
  ctx.stroke();
  ctx.restore();
}

function drawSparkles(ctx) {
  const colors = ['#ff5a4f', '#ffd35a', '#35b7b4', '#8b6ee8'];
  for (let i = 0; i < 30; i += 1) {
    drawStar(ctx, 90 + ((i * 313) % 1740), 105 + ((i * 181) % 820), 14 + (i % 3) * 8, colors[i % colors.length], 0.55);
  }
}

function drawStar(ctx, x, y, r, color, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const radius = i % 2 === 0 ? r : r * 0.44;
    const a = (Math.PI * 2 * i) / 10;
    const px = Math.cos(a) * radius;
    const py = Math.sin(a) * radius;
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

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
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
