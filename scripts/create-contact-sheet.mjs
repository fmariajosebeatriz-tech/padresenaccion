import { readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCanvas, loadImage } from 'canvas';
import { ensureDir, parseArgs, ROOT_DIR } from './config.mjs';

const args = parseArgs();

if (!args.input || !args.output) {
  throw new Error('Uso: node scripts/create-contact-sheet.mjs --input <carpeta> --output <archivo>');
}

const inputDir = path.resolve(ROOT_DIR, args.input);
const outputPath = path.resolve(ROOT_DIR, args.output);
const columns = Number(args.columns || 3);
const tileWidth = Number(args.tileWidth || 520);
const tileHeight = Number(args.tileHeight || 330);
const labelHeight = 46;
const gap = 18;

const entries = (await readdir(inputDir, { withFileTypes: true }))
  .filter((entry) => entry.isFile() && /\.(png|jpe?g|webp)$/i.test(entry.name))
  .sort((a, b) => a.name.localeCompare(b.name));

if (!entries.length) {
  throw new Error(`No encontre imagenes en ${inputDir}`);
}

const rows = Math.ceil(entries.length / columns);
const width = columns * tileWidth + (columns + 1) * gap;
const height = rows * (tileHeight + labelHeight) + (rows + 1) * gap;
const canvas = createCanvas(width, height);
const ctx = canvas.getContext('2d');

ctx.fillStyle = '#f4f7fb';
ctx.fillRect(0, 0, width, height);

for (let index = 0; index < entries.length; index += 1) {
  const entry = entries[index];
  const image = await loadImage(path.join(inputDir, entry.name));
  const col = index % columns;
  const row = Math.floor(index / columns);
  const x = gap + col * (tileWidth + gap);
  const y = gap + row * (tileHeight + labelHeight + gap);

  ctx.fillStyle = '#ffffff';
  roundRect(ctx, x, y, tileWidth, tileHeight + labelHeight, 14);
  ctx.fill();

  const scale = Math.min(tileWidth / image.width, tileHeight / image.height);
  const drawWidth = image.width * scale;
  const drawHeight = image.height * scale;
  const drawX = x + (tileWidth - drawWidth) / 2;
  const drawY = y + (tileHeight - drawHeight) / 2;

  ctx.drawImage(image, drawX, drawY, drawWidth, drawHeight);
  ctx.fillStyle = '#1f2937';
  ctx.font = '22px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(entry.name, x + tileWidth / 2, y + tileHeight + labelHeight / 2);
}

await ensureDir(path.dirname(outputPath));
await writeFile(outputPath, canvas.toBuffer('image/jpeg', { quality: 0.9 }));
console.log(`Contact sheet: ${outputPath}`);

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
