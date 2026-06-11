import fs from 'node:fs/promises';
import path from 'node:path';
import { createCanvas, loadImage } from 'canvas';

const root = process.cwd();
const outDir = path.join(root, 'Canal', '01_branding', 'assets_recomendados');
const imageDir = path.join(root, 'Videos', 'Dinocho_Aprende_a_Perder', '03_assets', 'imagenes');

const source = {
  banner: path.join(imageDir, '01_portada_bloques.png'),
  profile: path.join(imageDir, '01_portada_bloques.png'),
};

const palette = {
  navy: '#1F2A3D',
  green: '#6CCB4F',
  yellow: '#FFD84D',
  cream: '#FFF4D2',
  coral: '#FF6B5E',
  sky: '#73C7F2',
};

function fillRoundedRect(ctx, x, y, width, height, radius) {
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
  ctx.fill();
}

function drawCover(ctx, image, x, y, width, height, crop = {}) {
  const scale = Math.max(width / image.width, height / image.height) * (crop.zoom ?? 1);
  const sw = width / scale;
  const sh = height / scale;
  const sx = Math.max(0, Math.min(image.width - sw, ((image.width - sw) / 2) + (crop.offsetX ?? 0)));
  const sy = Math.max(0, Math.min(image.height - sh, ((image.height - sh) / 2) + (crop.offsetY ?? 0)));
  ctx.drawImage(image, sx, sy, sw, sh, x, y, width, height);
}

function fitFont(ctx, text, maxWidth, startSize, minSize, family = 'Arial') {
  for (let size = startSize; size >= minSize; size -= 2) {
    ctx.font = `900 ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) return size;
  }
  return minSize;
}

function drawTextWithStroke(ctx, text, x, y, fill, stroke, strokeWidth) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke;
  ctx.lineWidth = strokeWidth;
  ctx.strokeText(text, x, y);
  ctx.fillStyle = fill;
  ctx.fillText(text, x, y);
}

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth || !line) {
      line = next;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function drawStar(ctx, cx, cy, outer, inner, points, fill) {
  ctx.save();
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outer : inner;
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    const x = cx + Math.cos(angle) * radius;
    const y = cy + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.shadowColor = 'rgba(255, 216, 77, 0.55)';
  ctx.shadowBlur = outer * 0.45;
  ctx.fill();
  ctx.restore();
}

function drawCircularImage(ctx, image, cx, cy, radius, crop = {}) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, radius, 0, Math.PI * 2);
  ctx.clip();

  const size = radius * 2;
  const scale = Math.max(size / image.width, size / image.height) * (crop.zoom ?? 1);
  const sw = size / scale;
  const sh = size / scale;
  const sx = Math.max(0, Math.min(image.width - sw, ((image.width - sw) / 2) + (crop.offsetX ?? 0)));
  const sy = Math.max(0, Math.min(image.height - sh, ((image.height - sh) / 2) + (crop.offsetY ?? 0)));
  ctx.drawImage(image, sx, sy, sw, sh, cx - radius, cy - radius, size, size);
  ctx.restore();
}

async function writePng(canvas, fileName) {
  await fs.writeFile(path.join(outDir, fileName), canvas.toBuffer('image/png'));
}

async function createBanner() {
  const image = await loadImage(source.banner);
  const width = 2560;
  const height = 1440;
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');

  drawCover(ctx, image, 0, 0, width, height, { zoom: 1.03, offsetX: 0, offsetY: 0 });

  const warm = ctx.createLinearGradient(0, 0, width, height);
  warm.addColorStop(0, 'rgba(255, 244, 210, 0.08)');
  warm.addColorStop(0.45, 'rgba(255, 216, 77, 0.05)');
  warm.addColorStop(1, 'rgba(115, 199, 242, 0.16)');
  ctx.fillStyle = warm;
  ctx.fillRect(0, 0, width, height);

  const safe = {
    x: 507,
    y: 508,
    width: 1546,
    height: 423,
  };

  const panelX = safe.x + 390;
  const panelY = safe.y + 42;
  const panelW = safe.width - 475;
  const panelH = safe.height - 84;

  const panel = ctx.createLinearGradient(panelX, panelY, panelX + panelW, panelY + panelH);
  panel.addColorStop(0, 'rgba(255, 244, 210, 0.88)');
  panel.addColorStop(1, 'rgba(255, 244, 210, 0.54)');
  ctx.fillStyle = panel;
  fillRoundedRect(ctx, panelX, panelY, panelW, panelH, 54);

  ctx.textBaseline = 'top';
  const title = 'Padres en Acción';
  const titleSize = fitFont(ctx, title, 850, 90, 76);
  ctx.font = `900 ${titleSize}px Arial`;
  const textX = panelX + 70;
  drawTextWithStroke(ctx, title, textX, safe.y + 86, palette.navy, 'rgba(255,255,255,0.82)', 9);

  const subtitle = 'Canciones, cuentos y aventuras para niños';
  let subtitleSize = 42;
  let lines = [];
  do {
    ctx.font = `800 ${subtitleSize}px Arial`;
    lines = wrapLines(ctx, subtitle, 850);
    subtitleSize -= 2;
  } while (lines.length > 2 && subtitleSize >= 34);

  const lineHeight = 50;
  let y = safe.y + 184;
  for (const line of lines.slice(0, 3)) {
    drawTextWithStroke(ctx, line, textX, y, palette.navy, 'rgba(255,255,255,0.78)', 6);
    y += lineHeight;
  }

  ctx.font = '800 34px Arial';
  drawTextWithStroke(ctx, 'Con Dinocho y sus amigos', textX, y + 14, '#2E6B31', 'rgba(255,255,255,0.82)', 5);

  const ctaX = safe.x + 1105;
  const ctaY = safe.y + 292;
  const ctaW = 330;
  const ctaH = 74;
  ctx.fillStyle = palette.coral;
  fillRoundedRect(ctx, ctaX, ctaY, ctaW, ctaH, 37);
  ctx.fillStyle = 'rgba(255,255,255,0.24)';
  fillRoundedRect(ctx, ctaX + 8, ctaY + 8, ctaW - 16, 18, 9);
  ctx.beginPath();
  ctx.moveTo(ctaX + 38, ctaY + 24);
  ctx.lineTo(ctaX + 38, ctaY + 50);
  ctx.lineTo(ctaX + 62, ctaY + 37);
  ctx.closePath();
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.font = '900 36px Arial';
  drawTextWithStroke(ctx, 'Suscríbete', ctaX + 82, ctaY + 17, '#FFFFFF', 'rgba(31,42,61,0.32)', 4);

  drawStar(ctx, safe.x + 338, safe.y + 108, 34, 15, 5, palette.yellow);
  drawStar(ctx, safe.x + 1010, safe.y + 304, 34, 15, 5, palette.yellow);
  drawStar(ctx, safe.x + 172, safe.y + 84, 25, 12, 5, palette.yellow);

  await writePng(canvas, 'banner_dinocho_padres_en_accion_safe_2560x1440.png');

  const preview = createCanvas(safe.width, safe.height);
  const previewCtx = preview.getContext('2d');
  previewCtx.drawImage(canvas, safe.x, safe.y, safe.width, safe.height, 0, 0, safe.width, safe.height);
  await writePng(preview, 'banner_preview_area_segura_all_devices.png');
}

async function createProfile() {
  const image = await loadImage(source.profile);
  const size = 800;
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  const bg = ctx.createRadialGradient(250, 210, 60, 400, 400, 620);
  bg.addColorStop(0, '#FFF4D2');
  bg.addColorStop(0.56, '#FFD3B5');
  bg.addColorStop(1, '#73C7F2');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, size, size);

  drawStar(ctx, 625, 155, 46, 21, 5, palette.yellow);
  drawStar(ctx, 665, 650, 25, 11, 5, palette.yellow);

  ctx.save();
  ctx.beginPath();
  ctx.arc(400, 400, 348, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(image, 130, 25, 770, 770, 25, 20, 760, 760);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(400, 400, 354, 0, Math.PI * 2);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 22;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(400, 400, 367, 0, Math.PI * 2);
  ctx.strokeStyle = palette.green;
  ctx.lineWidth = 12;
  ctx.stroke();

  await writePng(canvas, 'picture_dinocho_800x800.png');
}

async function createWatermark(size) {
  const image = await loadImage(source.profile);
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const center = size / 2;
  const radius = size * 0.46;

  ctx.clearRect(0, 0, size, size);
  ctx.globalAlpha = 0.94;
  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(center, center, radius * 0.91, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(image, 170, 40, 700, 700, size * 0.03, size * 0.03, size * 0.94, size * 0.94);
  ctx.restore();

  ctx.beginPath();
  ctx.arc(center, center, radius, 0, Math.PI * 2);
  ctx.strokeStyle = palette.yellow;
  ctx.lineWidth = Math.max(4, Math.round(size * 0.045));
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(center, center, radius * 0.93, 0, Math.PI * 2);
  ctx.strokeStyle = palette.green;
  ctx.lineWidth = Math.max(3, Math.round(size * 0.025));
  ctx.stroke();

  const suffix = size === 150 ? '_youtube_menor_1mb' : '';
  await writePng(canvas, `watermark_dinocho_${size}x${size}${suffix}.png`);
}

async function main() {
  await fs.mkdir(outDir, { recursive: true });
  await createBanner();
  await createProfile();
  await createWatermark(800);
  await createWatermark(150);
  console.log(`Assets created in ${outDir}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
