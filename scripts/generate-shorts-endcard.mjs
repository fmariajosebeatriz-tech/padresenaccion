import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createCanvas, loadImage } from 'canvas';
import ffmpegPath from 'ffmpeg-static';
import { ROOT_DIR } from './config.mjs';

const outDir = path.join(ROOT_DIR, 'Canal', '01_branding', 'shorts');
const logoPath = path.join(
  ROOT_DIR,
  'Canal',
  '01_branding',
  'assets_recomendados',
  'picture_dinocho_800x800.png'
);

const outputPng = path.join(outDir, 'shorts_endcard_logo_suscribete_1080x1920.png');
const outputVideo = path.join(outDir, 'shorts_endcard_logo_suscribete_4s.mp4');
const outputPreview = path.join(outDir, 'shorts_endcard_logo_suscribete_preview.jpg');
const outputMeta = path.join(outDir, 'shorts_endcard_logo_suscribete.metadata.json');

await mkdir(outDir, { recursive: true });

const logo = await loadImage(logoPath);
const canvas = createCanvas(1080, 1920);
const ctx = canvas.getContext('2d');

drawBackground(ctx);
drawStars(ctx);
drawLogo(ctx, logo);
drawSubscribeBlock(ctx);
drawFooter(ctx);

await writeFile(outputPng, canvas.toBuffer('image/png'));
await writeFile(outputPreview, canvas.toBuffer('image/jpeg', { quality: 0.92, progressive: true }));
await renderVideo(outputPng, outputVideo);
await writeFile(
  outputMeta,
  JSON.stringify(
    {
      purpose: 'Placa final estándar para Shorts del canal Padres en Acción.',
      format: '1080x1920, 9:16',
      usage:
        'Usar como cierre estático o placa animada simple en Shorts. No usar el video final/outro 16:9 de videos largos.',
      text: ['Padres en Acción', 'Suscríbete', 'Canciones y cuentos para crecer jugando'],
      sourceLogo: path.relative(ROOT_DIR, logoPath).replaceAll('\\', '/'),
      outputs: {
        png: path.relative(ROOT_DIR, outputPng).replaceAll('\\', '/'),
        video: path.relative(ROOT_DIR, outputVideo).replaceAll('\\', '/'),
        preview: path.relative(ROOT_DIR, outputPreview).replaceAll('\\', '/')
      }
    },
    null,
    2
  ) + '\n',
  'utf8'
);

console.log(JSON.stringify({ ok: true, outputPng, outputVideo, outputPreview, outputMeta }, null, 2));

function drawBackground(context) {
  const gradient = context.createLinearGradient(0, 0, 1080, 1920);
  gradient.addColorStop(0, '#8eddf2');
  gradient.addColorStop(0.42, '#fff4be');
  gradient.addColorStop(1, '#ffb2bf');
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1080, 1920);

  context.save();
  context.globalAlpha = 0.32;
  context.fillStyle = '#ffffff';
  for (let y = -80; y < 2000; y += 180) {
    for (let x = -60; x < 1140; x += 180) {
      context.beginPath();
      context.arc(x + ((y / 180) % 2) * 70, y, 42, 0, Math.PI * 2);
      context.fill();
    }
  }
  context.restore();

  const glow = context.createRadialGradient(540, 780, 40, 540, 780, 760);
  glow.addColorStop(0, 'rgba(255,255,255,0.58)');
  glow.addColorStop(0.48, 'rgba(255,255,255,0.14)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = glow;
  context.fillRect(0, 0, 1080, 1920);
}

function drawLogo(context, image) {
  context.save();
  context.shadowColor = 'rgba(36, 48, 66, 0.28)';
  context.shadowBlur = 28;
  context.shadowOffsetY = 16;
  roundRect(context, 185, 178, 710, 710, 72);
  context.fillStyle = 'rgba(255,255,255,0.92)';
  context.fill();
  context.restore();

  context.save();
  context.beginPath();
  roundRect(context, 210, 203, 660, 660, 56);
  context.clip();
  context.drawImage(image, 210, 203, 660, 660);
  context.restore();

  context.save();
  context.lineWidth = 10;
  context.strokeStyle = '#ffffff';
  roundRect(context, 210, 203, 660, 660, 56);
  context.stroke();
  context.lineWidth = 8;
  context.strokeStyle = '#65c94d';
  roundRect(context, 226, 219, 628, 628, 46);
  context.stroke();
  context.restore();
}

function drawSubscribeBlock(context) {
  context.save();
  context.textAlign = 'center';
  context.textBaseline = 'middle';

  context.font = '900 72px Arial';
  context.lineWidth = 12;
  context.strokeStyle = 'rgba(255,255,255,0.9)';
  context.strokeText('Padres en Acción', 540, 1010);
  context.fillStyle = '#243042';
  context.fillText('Padres en Acción', 540, 1010);

  context.shadowColor = 'rgba(36, 48, 66, 0.32)';
  context.shadowBlur = 24;
  context.shadowOffsetY = 12;
  context.fillStyle = '#ff3653';
  roundRect(context, 116, 1100, 848, 190, 95);
  context.fill();

  context.shadowColor = 'transparent';
  context.lineWidth = 9;
  context.strokeStyle = '#ffffff';
  roundRect(context, 116, 1100, 848, 190, 95);
  context.stroke();

  context.fillStyle = '#ffffff';
  context.beginPath();
  context.moveTo(240, 1160);
  context.lineTo(240, 1230);
  context.lineTo(302, 1195);
  context.closePath();
  context.fill();

  context.font = fitFont(context, 'Suscríbete', 92, 570, 'Arial');
  context.lineWidth = 8;
  context.strokeStyle = 'rgba(156, 25, 52, 0.45)';
  context.strokeText('Suscríbete', 610, 1197);
  context.fillStyle = '#ffffff';
  context.fillText('Suscríbete', 610, 1197);

  context.font = '700 42px Arial';
  context.fillStyle = '#31505b';
  context.fillText('Canciones y cuentos para crecer jugando', 540, 1370);

  context.restore();
}

function drawFooter(context) {
  context.save();
  context.fillStyle = 'rgba(255,255,255,0.72)';
  roundRect(context, 170, 1502, 740, 126, 63);
  context.fill();
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '800 44px Arial';
  context.fillStyle = '#328a52';
  context.fillText('Nuevas aventuras con Dinocho', 540, 1566);
  context.restore();
}

function drawStars(context) {
  const stars = [
    [120, 130, 34, '#fff27b'],
    [940, 154, 42, '#ffffff'],
    [112, 920, 28, '#65c94d'],
    [930, 968, 32, '#ffdb4f'],
    [168, 1360, 36, '#ffffff'],
    [924, 1420, 38, '#ffdb4f'],
    [210, 1710, 26, '#65c94d'],
    [860, 1738, 26, '#ffffff']
  ];
  for (const [x, y, radius, color] of stars) {
    star(context, x, y, radius, color);
  }
}

function fitFont(context, text, maxSize, maxWidth, family) {
  let size = maxSize;
  do {
    context.font = `900 ${size}px ${family}`;
    if (context.measureText(text).width <= maxWidth) return context.font;
    size -= 2;
  } while (size > 44);
  return context.font;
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

function star(context, x, y, radius, color) {
  context.save();
  context.translate(x, y);
  context.fillStyle = color;
  context.shadowColor = 'rgba(36, 48, 66, 0.18)';
  context.shadowBlur = 8;
  context.beginPath();
  for (let point = 0; point < 10; point += 1) {
    const currentRadius = point % 2 === 0 ? radius : radius * 0.42;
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

function renderVideo(imagePath, videoPath) {
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, [
      '-y',
      '-loop', '1',
      '-framerate', '30',
      '-i', imagePath,
      '-f', 'lavfi',
      '-t', '4',
      '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000',
      '-t', '4',
      '-filter_complex', '[0:v]scale=1080:1920,setsar=1,format=yuv420p[v]',
      '-map', '[v]',
      '-map', '1:a:0',
      '-c:v', 'libx264',
      '-preset', 'medium',
      '-crf', '18',
      '-r', '30',
      '-c:a', 'aac',
      '-b:a', '192k',
      '-ar', '48000',
      '-movflags', '+faststart',
      videoPath
    ], { stdio: ['ignore', 'ignore', 'pipe'] });

    let stderr = '';
    child.stderr.on('data', (data) => {
      stderr += data.toString();
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code !== 0) {
        reject(new Error(`ffmpeg salio con codigo ${code}\n${stderr}`));
        return;
      }
      resolve();
    });
  });
}
