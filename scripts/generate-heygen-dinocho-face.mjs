import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCanvas, loadImage } from 'canvas';

const rootDir = process.cwd();
const outputDir = path.join(rootDir, 'Canal', '01_branding', 'heygen');
const sourcePath = path.join(
  rootDir,
  'Videos',
  'Dinocho_Va_al_Jardin',
  '03_assets',
  'imagenes',
  '01_mochila_nervios.png',
);

await mkdir(outputDir, { recursive: true });

const source = await loadImage(sourcePath);

const variants = [
  {
    file: 'dinocho_face_heygen_square.png',
    size: 2048,
    crop: { x: 520, y: 0, width: 780, height: 780 },
    title: 'Dinocho face close-up for HeyGen',
  },
  {
    file: 'dinocho_face_heygen_upper_body.png',
    size: 2048,
    crop: { x: 440, y: 0, width: 900, height: 900 },
    title: 'Dinocho upper body for HeyGen',
  },
  {
    file: 'dinocho_face_heygen_soft_close.png',
    size: 2048,
    crop: { x: 575, y: 0, width: 650, height: 650 },
    title: 'Dinocho soft face close-up for HeyGen',
  },
];

for (const variant of variants) {
  await renderSquareVariant(variant);
}

await writeReadme();

console.log(`Caras de Dinocho listas en: ${outputDir}`);

async function renderSquareVariant({ file, size, crop, title }) {
  const canvas = createCanvas(size, size);
  const ctx = canvas.getContext('2d');

  drawBackground(ctx, size);

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  ctx.drawImage(
    source,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    size,
    size,
  );

  ctx.restore();

  drawSoftVignette(ctx, size);
  drawSafeAreaGuide(ctx, size);

  await writeFile(path.join(outputDir, file), canvas.toBuffer('image/png'));

  const preview = createCanvas(1024, 1024);
  const pctx = preview.getContext('2d');
  pctx.imageSmoothingEnabled = true;
  pctx.imageSmoothingQuality = 'high';
  pctx.drawImage(canvas, 0, 0, 1024, 1024);
  await writeFile(path.join(outputDir, file.replace('.png', '_preview.jpg')), preview.toBuffer('image/jpeg', { quality: 0.92 }));

  console.log(`${title}: ${file}`);
}

function drawBackground(ctx, size) {
  const gradient = ctx.createLinearGradient(0, 0, size, size);
  gradient.addColorStop(0, '#fff1d6');
  gradient.addColorStop(0.46, '#eaf8f4');
  gradient.addColorStop(1, '#e1f5ff');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
}

function drawSoftVignette(ctx, size) {
  const gradient = ctx.createRadialGradient(size / 2, size / 2, size * 0.34, size / 2, size / 2, size * 0.77);
  gradient.addColorStop(0, 'rgba(255,255,255,0)');
  gradient.addColorStop(1, 'rgba(255,255,255,0.20)');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
}

function drawSafeAreaGuide(ctx, size) {
  ctx.save();
  ctx.globalAlpha = 0.0001;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.strokeRect(size * 0.08, size * 0.08, size * 0.84, size * 0.84);
  ctx.restore();
}

async function writeReadme() {
  const readme = `# Dinocho para HeyGen

Imágenes limpias para intentar animar a Dinocho en HeyGen sin que el plugin invente otro estilo.

## Archivos

- \`dinocho_face_heygen_square.png\`: opción principal, rostro/cuerpo superior de Dinocho, 2048x2048.
- \`dinocho_face_heygen_upper_body.png\`: más cuerpo visible, útil si HeyGen necesita torso.
- \`dinocho_face_heygen_soft_close.png\`: rostro más cercano.
- \`*_preview.jpg\`: vistas rápidas para revisar.

## Criterio

Usar una imagen real del universo Dinocho, sin borde circular, sin texto, sin marca de agua y con los ojos bien visibles. Si HeyGen sigue sin detectar cara, no conviene dejar que genere un avatar desde cero porque cambia el estilo hacia peluche.
`;

  await writeFile(path.join(outputDir, 'README.md'), readme, 'utf8');
}
