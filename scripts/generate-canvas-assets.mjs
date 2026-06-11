import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCanvas } from 'canvas';
import { ensureDir, loadProject, parseArgs } from './config.mjs';

const args = parseArgs();
const { projectDir } = await loadProject(args.project);
const outputDir = path.join(projectDir, '03_assets', 'canvas');

const WIDTH = 1920;
const HEIGHT = 1080;

await ensureDir(outputDir);

const cards = [
  ['20_canvas_luna_saluda.png', 'La luna', 'saluda', 'moon'],
  ['21_canvas_sombras_luz.png', 'Sombras', 'y luz', 'shadow'],
  ['22_canvas_no_hay_monstruos.png', 'No hay monstruos', 'solo juego', 'soft-shadow'],
  ['23_canvas_respira_1.png', '1', 'respiro', 'breathe-1'],
  ['24_canvas_respira_2.png', '2', 'despacio', 'breathe-2'],
  ['25_canvas_respira_3.png', '3', 'calma', 'breathe-3'],
  ['26_canvas_luna_estrellitas.png', 'Luna', 'y estrellitas', 'stars'],
  ['27_canvas_noche_amiga.png', 'Noche amiga', 'trae paz', 'night-friend'],
  ['28_canvas_duerme_dinocho.png', 'Duerme', 'Dinocho', 'sleep']
].map(([file, title, subtitle, theme]) => ({ file, title, subtitle, theme }));

for (const card of cards) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  drawBackground(ctx);
  drawCurtains(ctx);
  drawTheme(ctx, card.theme);
  drawTitle(ctx, card.title, card.subtitle);
  drawVignette(ctx);

  await writeFile(path.join(outputDir, card.file), canvas.toBuffer('image/png'));
}

console.log(`Generadas ${cards.length} transiciones canvas en ${outputDir}`);

function drawBackground(ctx) {
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, '#07142e');
  gradient.addColorStop(0.52, '#16447a');
  gradient.addColorStop(1, '#040914');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  for (let i = 0; i < 140; i += 1) {
    const x = seeded(90, WIDTH - 90, i);
    const y = seeded(70, HEIGHT - 150, i + 41);
    const radius = seeded(1.5, 5.5, i + 82);
    const alpha = seeded(0.2, 0.9, i + 123);
    drawGlowCircle(ctx, x, y, radius, `rgba(255, 232, 164, ${alpha})`, 16);
  }
}

function drawCurtains(ctx) {
  ctx.save();
  ctx.globalAlpha = 0.82;

  const left = ctx.createLinearGradient(0, 0, 250, 0);
  left.addColorStop(0, '#0e2a69');
  left.addColorStop(1, '#2856b0');
  ctx.fillStyle = left;
  ctx.fillRect(0, 0, 245, HEIGHT);

  const right = ctx.createLinearGradient(WIDTH - 250, 0, WIDTH, 0);
  right.addColorStop(0, '#2856b0');
  right.addColorStop(1, '#0e2a69');
  ctx.fillStyle = right;
  ctx.fillRect(WIDTH - 245, 0, 245, HEIGHT);

  ctx.strokeStyle = 'rgba(255, 226, 140, 0.5)';
  ctx.lineWidth = 8;
  for (let x = 45; x < 230; x += 44) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.bezierCurveTo(x - 22, 250, x + 36, 690, x - 8, HEIGHT);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(WIDTH - x, 0);
    ctx.bezierCurveTo(WIDTH - x + 22, 250, WIDTH - x - 36, 690, WIDTH - x + 8, HEIGHT);
    ctx.stroke();
  }

  ctx.restore();
}

function drawTheme(ctx, theme) {
  if (theme === 'moon') {
    drawMoon(ctx, WIDTH * 0.68, HEIGHT * 0.3, 104);
    drawMoonbeam(ctx);
    drawStar(ctx, WIDTH * 0.3, HEIGHT * 0.66, 58, '#ffd66e');
  }

  if (theme === 'shadow' || theme === 'soft-shadow') {
    drawLamp(ctx, WIDTH * 0.25, HEIGHT * 0.69);
    drawFriendlyShadow(ctx, WIDTH * 0.63, HEIGHT * 0.52, theme === 'soft-shadow');
  }

  if (theme.startsWith('breathe')) {
    drawBreathingRings(ctx, Number(theme.split('-')[1]));
  }

  if (theme === 'stars') {
    drawMoon(ctx, WIDTH * 0.28, HEIGHT * 0.27, 82);
    for (let i = 0; i < 9; i += 1) {
      drawStar(ctx, WIDTH * (0.4 + i * 0.06), HEIGHT * (0.27 + Math.sin(i * 1.3) * 0.08), 24 + (i % 3) * 8, '#ffe28d');
    }
  }

  if (theme === 'night-friend') {
    drawMoon(ctx, WIDTH * 0.35, HEIGHT * 0.25, 72);
    drawCloud(ctx, WIDTH * 0.63, HEIGHT * 0.63, 1.15);
    for (let i = 0; i < 22; i += 1) {
      drawGlowCircle(ctx, WIDTH * 0.5 + Math.cos(i * 0.62) * 360, HEIGHT * 0.56 + Math.sin(i * 0.62) * 170, 7, 'rgba(156,230,255,0.9)', 26);
    }
  }

  if (theme === 'sleep') {
    drawMoon(ctx, WIDTH * 0.72, HEIGHT * 0.27, 74);
    drawCloud(ctx, WIDTH * 0.42, HEIGHT * 0.68, 1.38);
    drawStar(ctx, WIDTH * 0.52, HEIGHT * 0.5, 72, '#ffe08a');
  }
}

function drawTitle(ctx, title, subtitle) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
  ctx.shadowBlur = 22;
  ctx.shadowOffsetY = 10;

  ctx.font = `900 ${title.length <= 2 ? 230 : 108}px Arial, sans-serif`;
  ctx.fillStyle = '#fff5c9';
  ctx.fillText(title, WIDTH / 2, HEIGHT * 0.45);

  ctx.font = '700 76px Arial, sans-serif';
  ctx.fillStyle = '#ffd978';
  ctx.fillText(subtitle, WIDTH / 2, HEIGHT * 0.62);
  ctx.restore();
}

function drawVignette(ctx) {
  const gradient = ctx.createRadialGradient(WIDTH / 2, HEIGHT / 2, HEIGHT * 0.25, WIDTH / 2, HEIGHT / 2, WIDTH * 0.72);
  gradient.addColorStop(0, 'rgba(0,0,0,0)');
  gradient.addColorStop(1, 'rgba(0,0,0,0.48)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawMoon(ctx, x, y, radius) {
  drawGlowCircle(ctx, x, y, radius, 'rgba(255,248,217,0.95)', 55);
  ctx.fillStyle = '#fff8d9';
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(184, 207, 230, 0.35)';
  ctx.beginPath();
  ctx.arc(x - radius * 0.25, y - radius * 0.12, radius * 0.18, 0, Math.PI * 2);
  ctx.arc(x + radius * 0.22, y + radius * 0.17, radius * 0.12, 0, Math.PI * 2);
  ctx.fill();
}

function drawMoonbeam(ctx) {
  const beam = ctx.createLinearGradient(WIDTH * 0.7, HEIGHT * 0.25, WIDTH * 0.35, HEIGHT * 0.86);
  beam.addColorStop(0, 'rgba(210,236,255,0.42)');
  beam.addColorStop(1, 'rgba(210,236,255,0)');
  ctx.fillStyle = beam;
  ctx.beginPath();
  ctx.moveTo(WIDTH * 0.65, HEIGHT * 0.22);
  ctx.lineTo(WIDTH * 0.79, HEIGHT * 0.25);
  ctx.lineTo(WIDTH * 0.45, HEIGHT * 0.9);
  ctx.lineTo(WIDTH * 0.28, HEIGHT * 0.86);
  ctx.closePath();
  ctx.fill();
}

function drawLamp(ctx, x, y) {
  drawGlowCircle(ctx, x, y, 80, 'rgba(255,202,100,0.82)', 130);
  ctx.fillStyle = '#70411d';
  roundRect(ctx, x - 36, y + 50, 72, 18, 8);
  ctx.fill();
  ctx.fillStyle = '#ffd77a';
  roundRect(ctx, x - 50, y - 30, 100, 90, 24);
  ctx.fill();
  ctx.strokeStyle = '#a7682d';
  ctx.lineWidth = 8;
  roundRect(ctx, x - 50, y - 30, 100, 90, 24);
  ctx.stroke();
}

function drawFriendlyShadow(ctx, x, y, softer) {
  ctx.save();
  ctx.fillStyle = softer ? 'rgba(31, 36, 61, 0.55)' : 'rgba(13, 18, 36, 0.72)';
  ctx.beginPath();
  ctx.ellipse(x, y, 180, 125, -0.08, 0, Math.PI * 2);
  ctx.ellipse(x + 140, y - 95, 105, 80, 0.3, 0, Math.PI * 2);
  ctx.ellipse(x - 110, y - 90, 55, 65, 0.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 228, 150, 0.55)';
  ctx.beginPath();
  ctx.arc(x + 98, y - 110, 12, 0, Math.PI * 2);
  ctx.arc(x + 170, y - 100, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBreathingRings(ctx, count) {
  const centerX = WIDTH / 2;
  const centerY = HEIGHT * 0.48;
  const colors = ['rgba(255,222,125,0.42)', 'rgba(123,220,255,0.28)', 'rgba(255,180,103,0.25)'];

  for (let i = 0; i < count; i += 1) {
    ctx.strokeStyle = colors[i % colors.length];
    ctx.lineWidth = 18 - i * 3;
    ctx.beginPath();
    ctx.arc(centerX, centerY, 145 + i * 95, 0, Math.PI * 2);
    ctx.stroke();
    drawStar(ctx, centerX - 190 + i * 190, centerY - 240 + Math.sin(i) * 35, 38, '#ffdf83');
  }
}

function drawCloud(ctx, x, y, scale) {
  ctx.save();
  ctx.fillStyle = 'rgba(204, 234, 255, 0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y, 210 * scale, 70 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x - 110 * scale, y - 20 * scale, 90 * scale, 70 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 65 * scale, y - 35 * scale, 115 * scale, 85 * scale, 0, 0, Math.PI * 2);
  ctx.ellipse(x + 160 * scale, y - 5 * scale, 80 * scale, 60 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawStar(ctx, x, y, radius, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 28;
  ctx.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? radius : radius * 0.45;
    const px = x + Math.cos(angle) * r;
    const py = y + Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawGlowCircle(ctx, x, y, radius, color, glow) {
  ctx.save();
  ctx.shadowColor = color;
  ctx.shadowBlur = glow;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function roundRect(ctx, x, y, width, height, radius) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function seeded(min, max, seed) {
  const value = Math.sin(seed * 9301 + 49297) * 233280;
  const normalized = value - Math.floor(value);
  return min + normalized * (max - min);
}
