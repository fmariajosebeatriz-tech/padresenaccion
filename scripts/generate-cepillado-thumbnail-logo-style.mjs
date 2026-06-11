import { createCanvas, loadImage } from 'canvas';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PROJECT_DIR = path.join(ROOT_DIR, 'Videos', 'Dinocho_Se_Cepilla_Los_Dientes');
const OUT_DIR = path.join(PROJECT_DIR, '03_assets', 'miniaturas');

const WIDTH = 1280;
const HEIGHT = 720;

const sourcePath = path.join(OUT_DIR, 'miniatura_dinocho_cepilla_dientes_youtube.jpg');
const previousPath = path.join(OUT_DIR, 'miniatura_dinocho_cepilla_dientes_dinocho_style_final.jpg');
const logoPath = path.join(
  ROOT_DIR,
  'Canal',
  '01_branding',
  'assets_recomendados',
  'watermark_dinocho_800x800.png'
);
const outputPath = path.join(OUT_DIR, 'miniatura_dinocho_cepilla_dientes_logo_canal_cepillo_3d.jpg');
const comparisonPath = path.join(OUT_DIR, 'comparativa_miniatura_logo_canal_cepillo_3d.jpg');

await mkdir(OUT_DIR, { recursive: true });

const [base, logo] = await Promise.all([loadImage(sourcePath), loadImage(logoPath)]);
const canvas = createCanvas(WIDTH, HEIGHT);
const ctx = canvas.getContext('2d');

drawCover(ctx, base, 70, 0, WIDTH, HEIGHT);
drawWarmFocus(ctx);
drawLeftPanel(ctx);
drawRoutineBadge(ctx);
drawTextCard(ctx);
drawCartoonToothbrush(ctx);
drawChannelLogo(ctx, logo);
drawBorder(ctx);

await writeFile(outputPath, canvas.toBuffer('image/jpeg', { quality: 0.94 }));

try {
  const previous = await loadImage(previousPath);
  const updated = await loadImage(outputPath);
  const sheet = createCanvas(1280, 420);
  const sctx = sheet.getContext('2d');
  sctx.fillStyle = '#f7fbff';
  sctx.fillRect(0, 0, sheet.width, sheet.height);
  drawComparisonTile(sctx, previous, 28, 24, 590, 332, 'Antes: firma generica');
  drawComparisonTile(sctx, updated, 662, 24, 590, 332, 'Ahora: logo canal + cepillo 3D');
  await writeFile(comparisonPath, sheet.toBuffer('image/jpeg', { quality: 0.92 }));
} catch (error) {
  console.warn(`No pude crear comparativa: ${error.message}`);
}

console.log(`Miniatura: ${outputPath}`);
console.log(`Comparativa: ${comparisonPath}`);

function drawCover(target, image, x, y, w, h) {
  const scale = Math.max(w / image.width, h / image.height);
  const sw = w / scale;
  const sh = h / scale;
  const sx = (image.width - sw) / 2;
  const sy = (image.height - sh) / 2;
  target.drawImage(image, sx, sy, sw, sh, x, y, w, h);
}

function roundedRect(target, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  target.beginPath();
  target.moveTo(x + radius, y);
  target.lineTo(x + w - radius, y);
  target.quadraticCurveTo(x + w, y, x + w, y + radius);
  target.lineTo(x + w, y + h - radius);
  target.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  target.lineTo(x + radius, y + h);
  target.quadraticCurveTo(x, y + h, x, y + h - radius);
  target.lineTo(x, y + radius);
  target.quadraticCurveTo(x, y, x + radius, y);
  target.closePath();
}

function fillRounded(target, x, y, w, h, r, fill) {
  roundedRect(target, x, y, w, h, r);
  target.fillStyle = fill;
  target.fill();
}

function strokeRounded(target, x, y, w, h, r, stroke, lineWidth = 6) {
  roundedRect(target, x, y, w, h, r);
  target.strokeStyle = stroke;
  target.lineWidth = lineWidth;
  target.stroke();
}

function drawWarmFocus(target) {
  const vignette = target.createRadialGradient(770, 350, 120, 770, 350, 760);
  vignette.addColorStop(0, 'rgba(255,255,255,0.04)');
  vignette.addColorStop(0.62, 'rgba(255,185,63,0.02)');
  vignette.addColorStop(1, 'rgba(7,32,54,0.22)');
  target.fillStyle = vignette;
  target.fillRect(0, 0, WIDTH, HEIGHT);

  const rightWarm = target.createLinearGradient(880, 0, WIDTH, 0);
  rightWarm.addColorStop(0, 'rgba(255,255,255,0)');
  rightWarm.addColorStop(1, 'rgba(255,202,76,0.14)');
  target.fillStyle = rightWarm;
  target.fillRect(0, 0, WIDTH, HEIGHT);
}

function drawLeftPanel(target) {
  target.save();
  target.beginPath();
  target.moveTo(0, 0);
  target.lineTo(340, 0);
  target.lineTo(360, HEIGHT);
  target.lineTo(0, HEIGHT);
  target.closePath();
  const gradient = target.createLinearGradient(0, 0, 370, HEIGHT);
  gradient.addColorStop(0, '#00a7e6');
  gradient.addColorStop(0.55, '#087fd6');
  gradient.addColorStop(1, '#ff8a34');
  target.fillStyle = gradient;
  target.fill();

  target.globalAlpha = 0.18;
  target.fillStyle = '#ffffff';
  for (let i = -120; i < 420; i += 92) {
    target.beginPath();
    target.moveTo(i, 0);
    target.lineTo(i + 52, 0);
    target.lineTo(i + 190, HEIGHT);
    target.lineTo(i + 138, HEIGHT);
    target.closePath();
    target.fill();
  }
  target.globalAlpha = 1;

  target.shadowColor = 'rgba(0,0,0,0.2)';
  target.shadowBlur = 18;
  target.shadowOffsetX = 10;
  target.strokeStyle = 'rgba(255,255,255,0.72)';
  target.lineWidth = 4;
  target.beginPath();
  target.moveTo(340, 0);
  target.lineTo(360, HEIGHT);
  target.stroke();
  target.restore();
}

function drawRoutineBadge(target) {
  target.save();
  target.shadowColor = 'rgba(4, 45, 84, 0.28)';
  target.shadowBlur = 12;
  target.shadowOffsetY = 5;
  fillRounded(target, 42, 32, 286, 132, 28, '#fffdf1');
  target.shadowColor = 'transparent';
  strokeRounded(target, 42, 32, 286, 132, 28, '#ffffff', 8);

  target.fillStyle = '#ffdd4d';
  roundedRect(target, 188, 48, 120, 94, 18);
  target.fill();

  target.textAlign = 'left';
  target.textBaseline = 'alphabetic';
  target.lineJoin = 'round';
  target.font = '700 50px Arial Black, Arial, sans-serif';
  target.strokeStyle = '#ffffff';
  target.lineWidth = 8;
  target.strokeText('RUTINA', 60, 88);
  target.fillStyle = '#173c68';
  target.fillText('RUTINA', 60, 88);

  target.font = '700 42px Arial Black, Arial, sans-serif';
  target.strokeStyle = '#ffffff';
  target.lineWidth = 7;
  target.strokeText('FÁCIL', 62, 135);
  target.fillStyle = '#ff4d89';
  target.fillText('FÁCIL', 62, 135);

  drawStar(target, 330, 119, 20, '#fff45a', '#ffffff');
  target.restore();
}

function drawTextCard(target) {
  target.save();
  target.translate(50, 220);
  target.rotate((-2.2 * Math.PI) / 180);
  target.shadowColor = 'rgba(5, 37, 73, 0.32)';
  target.shadowBlur = 14;
  target.shadowOffsetY = 7;
  fillRounded(target, 0, 0, 424, 176, 24, '#ffffff');
  target.shadowColor = 'transparent';
  strokeRounded(target, 0, 0, 424, 176, 24, '#0a3c78', 8);

  target.textAlign = 'left';
  target.textBaseline = 'alphabetic';
  target.font = '800 43px Arial Black, Arial, sans-serif';
  target.fillStyle = '#1265d8';
  target.fillText('¡A CEPILLAR!', 32, 72);

  target.font = '800 37px Arial Black, Arial, sans-serif';
  target.fillStyle = '#ff5b2b';
  target.fillText('LOS DIENTES', 32, 130);
  target.restore();
}

function drawChannelLogo(target, logoImage) {
  target.save();
  const x = 30;
  const y = 603;
  const w = 350;
  const h = 92;

  target.shadowColor = 'rgba(4, 30, 60, 0.35)';
  target.shadowBlur = 12;
  target.shadowOffsetY = 5;
  fillRounded(target, x, y, w, h, 26, '#ffffff');
  target.shadowColor = 'transparent';
  strokeRounded(target, x, y, w, h, 26, '#ffd94c', 6);

  const avatarSize = 72;
  target.save();
  roundedRect(target, x + 13, y + 10, avatarSize, avatarSize, 36);
  target.clip();
  target.drawImage(logoImage, x + 13, y + 10, avatarSize, avatarSize);
  target.restore();

  target.textAlign = 'left';
  target.textBaseline = 'alphabetic';
  target.font = '800 35px Arial Black, Arial, sans-serif';
  target.lineWidth = 5;
  target.strokeStyle = '#ffffff';
  target.strokeText('Padres', x + 98, y + 45);
  target.fillStyle = '#15365f';
  target.fillText('Padres', x + 98, y + 45);

  target.font = '800 30px Arial Black, Arial, sans-serif';
  target.strokeText('en Acción', x + 98, y + 78);
  target.fillStyle = '#2b8b44';
  target.fillText('en Acción', x + 98, y + 78);
  target.restore();
}

function drawToothIcon(target) {
  target.save();
  target.translate(1110, 540);
  target.shadowColor = 'rgba(0, 44, 94, 0.34)';
  target.shadowBlur = 14;
  target.shadowOffsetY = 8;

  const enamel = target.createLinearGradient(-62, -74, 56, 54);
  enamel.addColorStop(0, '#ffffff');
  enamel.addColorStop(0.42, '#f4fcff');
  enamel.addColorStop(1, '#cdeaff');
  target.fillStyle = enamel;
  target.beginPath();
  target.moveTo(-62, -28);
  target.bezierCurveTo(-62, -78, -20, -96, 0, -60);
  target.bezierCurveTo(22, -96, 64, -78, 64, -28);
  target.bezierCurveTo(64, 4, 44, 25, 34, 58);
  target.bezierCurveTo(28, 78, 7, 77, 1, 52);
  target.bezierCurveTo(-6, 77, -29, 78, -35, 58);
  target.bezierCurveTo(-45, 25, -62, 4, -62, -28);
  target.closePath();
  target.fill();

  target.shadowColor = 'transparent';
  target.strokeStyle = '#1777db';
  target.lineWidth = 7;
  target.stroke();

  target.globalAlpha = 0.72;
  const gloss = target.createLinearGradient(-45, -76, 24, 24);
  gloss.addColorStop(0, 'rgba(255,255,255,0.95)');
  gloss.addColorStop(1, 'rgba(255,255,255,0)');
  target.fillStyle = gloss;
  target.beginPath();
  target.ellipse(-24, -44, 24, 34, -0.5, 0, Math.PI * 2);
  target.fill();
  target.restore();
}

function drawCartoonToothbrush(target) {
  target.save();
  target.translate(1162, 143);
  target.rotate((-8 * Math.PI) / 180);
  target.scale(0.72, 0.72);
  target.shadowColor = 'rgba(0, 37, 80, 0.32)';
  target.shadowBlur = 18;
  target.shadowOffsetX = 5;
  target.shadowOffsetY = 10;

  const handle = target.createLinearGradient(-28, 42, 42, 288);
  handle.addColorStop(0, '#49c6ff');
  handle.addColorStop(0.22, '#159bf2');
  handle.addColorStop(0.6, '#0871c8');
  handle.addColorStop(1, '#0354a8');
  target.fillStyle = handle;
  target.beginPath();
  target.moveTo(-19, 32);
  target.bezierCurveTo(-33, 70, -31, 188, -15, 258);
  target.bezierCurveTo(-9, 286, 28, 288, 36, 258);
  target.bezierCurveTo(50, 188, 47, 70, 32, 32);
  target.quadraticCurveTo(7, 44, -19, 32);
  target.closePath();
  target.fill();

  target.shadowColor = 'transparent';
  target.strokeStyle = 'rgba(0, 68, 126, 0.45)';
  target.lineWidth = 4;
  target.stroke();

  const handleHighlight = target.createLinearGradient(-18, 44, 20, 238);
  handleHighlight.addColorStop(0, 'rgba(255,255,255,0.72)');
  handleHighlight.addColorStop(0.42, 'rgba(255,255,255,0.2)');
  handleHighlight.addColorStop(1, 'rgba(255,255,255,0)');
  target.fillStyle = handleHighlight;
  target.beginPath();
  target.moveTo(-9, 50);
  target.bezierCurveTo(-17, 94, -17, 190, -7, 232);
  target.bezierCurveTo(-3, 248, 8, 246, 9, 230);
  target.bezierCurveTo(4, 174, 4, 90, 13, 48);
  target.closePath();
  target.fill();

  const grip = target.createLinearGradient(-9, 126, 31, 190);
  grip.addColorStop(0, 'rgba(185,235,255,0.82)');
  grip.addColorStop(1, 'rgba(255,255,255,0.28)');
  for (let i = 0; i < 4; i += 1) {
    fillRounded(target, -6, 128 + i * 22, 34, 9, 5, grip);
  }

  target.fillStyle = 'rgba(255, 234, 97, 0.95)';
  target.beginPath();
  target.ellipse(11, 247, 13, 13, 0, 0, Math.PI * 2);
  target.fill();
  target.strokeStyle = 'rgba(255,255,255,0.65)';
  target.lineWidth = 3;
  target.stroke();

  const neck = target.createLinearGradient(-20, 10, 42, 72);
  neck.addColorStop(0, '#71d7ff');
  neck.addColorStop(0.55, '#1395ed');
  neck.addColorStop(1, '#0065c4');
  target.fillStyle = neck;
  target.beginPath();
  target.moveTo(-20, 18);
  target.bezierCurveTo(-22, 46, -5, 72, 16, 80);
  target.bezierCurveTo(42, 64, 48, 32, 31, 10);
  target.bezierCurveTo(15, 20, -3, 21, -20, 18);
  target.closePath();
  target.fill();

  target.save();
  target.translate(-25, -38);
  target.rotate((2 * Math.PI) / 180);

  target.shadowColor = 'rgba(0, 55, 105, 0.2)';
  target.shadowBlur = 10;
  target.shadowOffsetY = 4;
  const head = target.createLinearGradient(-78, -30, 88, 44);
  head.addColorStop(0, '#ffffff');
  head.addColorStop(0.38, '#f8fdff');
  head.addColorStop(0.72, '#dff4ff');
  head.addColorStop(1, '#9fd8f5');
  fillRounded(target, -82, -31, 162, 66, 28, head);
  target.shadowColor = 'transparent';
  target.strokeStyle = 'rgba(255,255,255,0.88)';
  target.lineWidth = 5;
  target.stroke();

  const underside = target.createLinearGradient(-58, 10, 74, 32);
  underside.addColorStop(0, 'rgba(0,75,140,0.04)');
  underside.addColorStop(1, 'rgba(0,75,140,0.24)');
  fillRounded(target, -58, 8, 120, 17, 9, underside);

  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 8; col += 1) {
      const x = -63 + col * 17 + (row % 2) * 4;
      const y = -54 + row * 12;
      const h = 30 + ((col + row) % 3) * 5;
      const tuft = target.createLinearGradient(x, y - h, x, y + 6);
      tuft.addColorStop(0, '#ffffff');
      tuft.addColorStop(0.58, '#e8fbff');
      tuft.addColorStop(1, '#87ddf2');
      target.fillStyle = tuft;
      roundedRect(target, x, y - h, 9, h + 12, 5);
      target.fill();
      target.fillStyle = 'rgba(255,255,255,0.68)';
      roundedRect(target, x + 2, y - h + 4, 3, h - 2, 2);
      target.fill();
    }
  }

  target.strokeStyle = 'rgba(56, 160, 202, 0.22)';
  target.lineWidth = 2;
  for (let i = 0; i < 5; i += 1) {
    target.beginPath();
    target.moveTo(-58 + i * 25, -47);
    target.lineTo(-50 + i * 25, 20);
    target.stroke();
  }

  target.restore();

  target.globalAlpha = 0.9;
  drawSpark(target, 72, -58, 11);
  target.restore();
}

function drawStar(target, x, y, radius, fill, stroke) {
  target.save();
  target.translate(x, y);
  target.beginPath();
  for (let i = 0; i < 10; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 === 0 ? radius : radius * 0.43;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) target.moveTo(px, py);
    else target.lineTo(px, py);
  }
  target.closePath();
  target.shadowColor = 'rgba(255,206,0,0.35)';
  target.shadowBlur = 8;
  target.fillStyle = fill;
  target.fill();
  target.shadowColor = 'transparent';
  target.strokeStyle = stroke;
  target.lineWidth = 3;
  target.stroke();
  target.restore();
}

function drawSpark(target, x, y, size) {
  target.save();
  target.translate(x, y);
  target.fillStyle = '#fff36a';
  target.shadowColor = 'rgba(255,211,0,0.7)';
  target.shadowBlur = 10;
  target.beginPath();
  target.moveTo(0, -size);
  target.quadraticCurveTo(size * 0.18, -size * 0.18, size, 0);
  target.quadraticCurveTo(size * 0.18, size * 0.18, 0, size);
  target.quadraticCurveTo(-size * 0.18, size * 0.18, -size, 0);
  target.quadraticCurveTo(-size * 0.18, -size * 0.18, 0, -size);
  target.fill();
  target.restore();
}

function drawBorder(target) {
  target.save();
  target.strokeStyle = '#ffe149';
  target.lineWidth = 8;
  target.strokeRect(8, 8, WIDTH - 16, HEIGHT - 16);
  target.strokeStyle = '#173c68';
  target.lineWidth = 3;
  target.strokeRect(14, 14, WIDTH - 28, HEIGHT - 28);
  target.restore();
}

function drawComparisonTile(target, image, x, y, w, h, label) {
  target.save();
  target.shadowColor = 'rgba(13, 44, 80, 0.12)';
  target.shadowBlur = 10;
  target.shadowOffsetY = 4;
  fillRounded(target, x, y, w, h + 44, 14, '#ffffff');
  target.shadowColor = 'transparent';
  drawCover(target, image, x + 10, y + 10, w - 20, h - 20);
  target.fillStyle = '#203040';
  target.textAlign = 'center';
  target.textBaseline = 'middle';
  target.font = '700 25px Arial, sans-serif';
  target.fillText(label, x + w / 2, y + h + 18);
  target.restore();
}
