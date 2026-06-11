import { mkdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { createCanvas, loadImage } from 'canvas';
import ffmpegPath from 'ffmpeg-static';

const rootDir = process.cwd();
const outputDir = path.join(rootDir, 'Canal', '01_branding', 'outro');
const tempDir = path.join(outputDir, 'tmp_frames');
const profilePath = path.join(
  rootDir,
  'Canal',
  '01_branding',
  'assets_recomendados',
  'picture_dinocho_800x800.png',
);

const fps = 30;
const duration = 6;
const totalFrames = fps * duration;

if (!existsSync(profilePath)) {
  throw new Error(`No encontré la imagen de Dinocho: ${profilePath}`);
}

await mkdir(outputDir, { recursive: true });
await rm(tempDir, { recursive: true, force: true });
await mkdir(tempDir, { recursive: true });

const dinocho = await loadImage(profilePath);

await renderVariant({
  name: 'outro_dinocho_suscribete_16x9',
  width: 1920,
  height: 1080,
  draw: drawHorizontal,
});

await renderVariant({
  name: 'outro_dinocho_suscribete_9x16',
  width: 1080,
  height: 1920,
  draw: drawVertical,
});

await writeReadme();
await rm(tempDir, { recursive: true, force: true });

console.log(`Outros listos en: ${outputDir}`);

async function renderVariant({ name, width, height, draw }) {
  const framesDir = path.join(tempDir, name);
  await mkdir(framesDir, { recursive: true });

  for (let frame = 0; frame < totalFrames; frame += 1) {
    const canvas = createCanvas(width, height);
    const ctx = canvas.getContext('2d');
    draw(ctx, {
      frame,
      t: frame / fps,
      progress: frame / (totalFrames - 1),
      width,
      height,
    });

    const framePath = path.join(framesDir, `${String(frame).padStart(4, '0')}.png`);
    await writeFile(framePath, canvas.toBuffer('image/png'));

    if (frame === Math.round(fps * 1.5)) {
      await writeFile(path.join(outputDir, `${name}_preview.jpg`), canvas.toBuffer('image/jpeg', { quality: 0.92 }));
    }
  }

  const outputPath = path.join(outputDir, `${name}.mp4`);
  const args = [
    '-y',
    '-hide_banner',
    '-framerate',
    String(fps),
    '-i',
    path.join(framesDir, '%04d.png'),
    '-f',
    'lavfi',
    '-t',
    String(duration),
    '-i',
    'anullsrc=channel_layout=stereo:sample_rate=44100',
    '-map',
    '0:v:0',
    '-map',
    '1:a:0',
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-crf',
    '17',
    '-pix_fmt',
    'yuv420p',
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-shortest',
    '-movflags',
    '+faststart',
    outputPath,
  ];

  await run(ffmpegPath, args);
}

function drawHorizontal(ctx, state) {
  const { width, height, t, progress } = state;
  const fade = fadeInOut(progress);
  drawPlayroomBackground(ctx, width, height, t);
  drawTopFlags(ctx, width, t);
  drawSoftFloor(ctx, width, height);
  drawStars(ctx, width, height, t);

  const dinoX = 365 + Math.sin(t * 2.3) * 12;
  const dinoY = 160 + Math.sin(t * 2.9) * 8;
  drawDinochoCircle(ctx, dinoX, dinoY, 650, t, {
    wave: true,
    scalePulse: 0.035,
    rotation: 0.055,
  });

  ctx.save();
  ctx.globalAlpha = fade;
  drawMarketingText(ctx, 990, 218, 740);
  drawSubscribeButton(ctx, 1010, 585, 565, 138, t);
  drawEndLine(ctx, 1010, 765, 650, 'con Dinocho y sus amigos');
  drawBlocks(ctx, 1525, 835, 1.05, t);
  ctx.restore();

  drawFade(ctx, width, height, progress);
}

function drawVertical(ctx, state) {
  const { width, height, t, progress } = state;
  const fade = fadeInOut(progress);
  drawPlayroomBackground(ctx, width, height, t);
  drawTopFlags(ctx, width, t);
  drawSoftFloor(ctx, width, height);
  drawStars(ctx, width, height, t);

  const dinoX = 172 + Math.sin(t * 2.1) * 9;
  const dinoY = 166 + Math.sin(t * 2.9) * 8;
  drawDinochoCircle(ctx, dinoX, dinoY, 735, t, {
    wave: true,
    scalePulse: 0.032,
    rotation: 0.052,
  });

  ctx.save();
  ctx.globalAlpha = fade;
  drawCenteredText(ctx, 'Más canciones y cuentos', 1110, 58, '#17304d', '900');
  drawCenteredText(ctx, 'para crecer jugando', 1202, 42, '#31506b', '800');
  drawSubscribeButton(ctx, 190, 1328, 700, 158, t);
  drawCenteredText(ctx, 'Padres en Acción', 1550, 43, '#27684b', '900');
  drawCenteredText(ctx, 'Canciones, cuentos y aventuras para niños', 1608, 32, '#4d667a', '700');
  drawBlocks(ctx, 395, 1790, 1.1, t);
  ctx.restore();

  drawFade(ctx, width, height, progress);
}

function drawPlayroomBackground(ctx, width, height, t) {
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#fff3d8');
  bg.addColorStop(0.45, '#e7f7ff');
  bg.addColorStop(1, '#dff7ea');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalAlpha = 0.35;
  for (let i = 0; i < 10; i += 1) {
    const x = ((i * 247 + Math.sin(t * 0.35 + i) * 24) % (width + 220)) - 110;
    const y = height * (0.17 + (i % 5) * 0.13);
    ctx.fillStyle = ['#ffcf6b', '#8ed1c9', '#ff9f8a', '#9cb8ff'][i % 4];
    roundedRect(ctx, x, y, 190, 112, 24);
    ctx.fill();
  }
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.11;
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 16; i += 1) {
    ctx.beginPath();
    ctx.arc((i * 173 + 80) % width, 120 + ((i * 97) % (height - 240)), 38 + (i % 4) * 16, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawTopFlags(ctx, width, t) {
  ctx.save();
  ctx.strokeStyle = '#79b6c8';
  ctx.lineWidth = 8;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(95, 96);
  ctx.bezierCurveTo(width * 0.35, 38 + Math.sin(t) * 8, width * 0.65, 152, width - 85, 86);
  ctx.stroke();

  const colors = ['#ff846f', '#f4c345', '#71c46a', '#78a8ff', '#f6a1c6'];
  for (let i = 0; i < 17; i += 1) {
    const x = 130 + i * ((width - 260) / 16);
    const y = 92 + Math.sin(i * 0.8) * 25;
    ctx.fillStyle = colors[i % colors.length];
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 44, y + 8);
    ctx.lineTo(x + 18, y + 62);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawSoftFloor(ctx, width, height) {
  const floorY = height * 0.77;
  const floor = ctx.createLinearGradient(0, floorY, 0, height);
  floor.addColorStop(0, 'rgba(255,255,255,0)');
  floor.addColorStop(1, 'rgba(255,210,150,0.78)');
  ctx.fillStyle = floor;
  ctx.fillRect(0, floorY, width, height - floorY);

  ctx.save();
  ctx.globalAlpha = 0.55;
  ctx.fillStyle = '#fff7e9';
  ctx.beginPath();
  ctx.ellipse(width * 0.42, height * 0.87, width * 0.36, height * 0.075, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawDinochoCircle(ctx, x, y, size, t, options = {}) {
  const wave = options.wave === true;
  const scalePulse = Number(options.scalePulse || 0);
  const rotationAmount = Number(options.rotation || 0.018);
  const helloPhase = Math.sin(t * 3.4);
  const scale = 1 + Math.sin(t * 2.2) * scalePulse;

  ctx.save();
  ctx.translate(x + size / 2, y + size / 2);
  ctx.rotate(Math.sin(t * 2.6) * rotationAmount);
  ctx.scale(scale, scale);
  ctx.translate(-size / 2, -size / 2);

  ctx.shadowColor = 'rgba(28, 59, 38, 0.22)';
  ctx.shadowBlur = 38;
  ctx.shadowOffsetY = 20;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size / 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.save();
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.455, 0, Math.PI * 2);
  ctx.clip();
  ctx.drawImage(dinocho, 0, 0, size, size);
  ctx.restore();

  ctx.lineWidth = Math.max(16, size * 0.035);
  ctx.strokeStyle = '#58c94d';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.47, 0, Math.PI * 2);
  ctx.stroke();
  ctx.lineWidth = Math.max(10, size * 0.02);
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, size * 0.44, 0, Math.PI * 2);
  ctx.stroke();

  if (wave) {
    drawFarewellMotionLines(ctx, size * 0.78, size * 0.22, size, helloPhase);
  }
  ctx.restore();
}

function drawFarewellMotionLines(ctx, x, y, size, phase) {
  ctx.save();
  ctx.globalAlpha = 0.62 + phase * 0.08;
  ctx.strokeStyle = '#f2b63d';
  ctx.lineWidth = Math.max(7, size * 0.018);
  ctx.lineCap = 'round';
  for (let index = 0; index < 3; index += 1) {
    const offset = index * size * 0.04;
    const wave = phase * size * 0.018;
    ctx.beginPath();
    ctx.arc(
      x + offset + wave,
      y + offset,
      size * (0.075 + index * 0.035),
      -0.95,
      0.18,
    );
    ctx.stroke();
  }
  ctx.restore();
}

function drawSpeechBubble(ctx, x, y, width, height, text, t) {
  const pop = 1 + Math.max(0, Math.sin(t * 3.6)) * 0.018;
  ctx.save();
  ctx.translate(x + width / 2, y + height / 2);
  ctx.scale(pop, pop);
  ctx.translate(-width / 2, -height / 2);

  ctx.shadowColor = 'rgba(33, 55, 82, 0.13)';
  ctx.shadowBlur = 20;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#ffffff';
  roundedRect(ctx, 0, 0, width, height, 34);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.beginPath();
  ctx.moveTo(width * 0.24, height - 4);
  ctx.lineTo(width * 0.15, height + 34);
  ctx.lineTo(width * 0.42, height - 5);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#17304d';
  ctx.font = `900 ${Math.round(height * 0.43)}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(text, width / 2, height * 0.64);
  ctx.textAlign = 'left';
  ctx.restore();
}

function drawMarketingText(ctx, x, y, maxWidth) {
  ctx.fillStyle = '#17304d';
  ctx.font = '900 76px "Segoe UI", Arial, sans-serif';
  wrapText(ctx, 'Más canciones y cuentos', x, y, maxWidth, 84);

  ctx.fillStyle = '#31506b';
  ctx.font = '800 47px "Segoe UI", Arial, sans-serif';
  ctx.fillText('para crecer jugando', x + 4, y + 164);

  ctx.fillStyle = '#27684b';
  ctx.font = '900 42px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Padres en Acción', x + 4, y + 275);

  ctx.fillStyle = '#4d667a';
  ctx.font = '700 28px "Segoe UI", Arial, sans-serif';
  ctx.fillText('Canciones, cuentos y aventuras para niños', x + 4, y + 317);
}

function drawCenteredText(ctx, text, y, size, color, weight = '800') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px "Segoe UI", Arial, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(text, ctx.canvas.width / 2, y);
  ctx.textAlign = 'left';
}

function drawSubscribeButton(ctx, x, y, width, height, t) {
  const pulse = 1 + Math.sin(t * 3.2) * 0.025;
  ctx.save();
  ctx.translate(x + width / 2, y + height / 2);
  ctx.scale(pulse, pulse);
  ctx.translate(-width / 2, -height / 2);

  ctx.shadowColor = 'rgba(207, 43, 48, 0.28)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 12;
  const grad = ctx.createLinearGradient(0, 0, width, height);
  grad.addColorStop(0, '#ff725d');
  grad.addColorStop(1, '#e12d3d');
  ctx.fillStyle = grad;
  roundedRect(ctx, 0, 0, width, height, height / 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(width * 0.12, height * 0.31);
  ctx.lineTo(width * 0.12, height * 0.69);
  ctx.lineTo(width * 0.22, height * 0.5);
  ctx.closePath();
  ctx.fill();

  ctx.font = `900 ${Math.round(height * 0.38)}px "Segoe UI", Arial, sans-serif`;
  ctx.fillText('Suscríbete', width * 0.3, height * 0.63);
  ctx.restore();
}

function drawEndLine(ctx, x, y, maxWidth, text = 'para más canciones y cuentos') {
  ctx.fillStyle = '#ffffff';
  ctx.globalAlpha *= 0.93;
  roundedRect(ctx, x, y, maxWidth, 72, 36);
  ctx.fill();
  ctx.globalAlpha /= 0.93;
  ctx.fillStyle = '#31506b';
  ctx.font = '800 31px "Segoe UI", Arial, sans-serif';
  ctx.fillText(text, x + 40, y + 47);
}

function drawBlocks(ctx, x, y, scale, t) {
  ctx.save();
  ctx.translate(x, y + Math.sin(t * 2.8) * 5);
  ctx.scale(scale, scale);
  const blocks = [
    [-70, 20, 92, 92, '#ffcf52'],
    [20, -26, 92, 138, '#58c94d'],
    [112, 28, 98, 84, '#5fa2ff'],
    [42, -116, 96, 90, '#ff846f'],
  ];

  for (const [bx, by, bw, bh, color] of blocks) {
    ctx.fillStyle = color;
    ctx.shadowColor = 'rgba(32, 57, 78, 0.15)';
    ctx.shadowBlur = 14;
    ctx.shadowOffsetY = 8;
    roundedRect(ctx, bx, by, bw, bh, 16);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255,255,255,0.55)';
    ctx.lineWidth = 5;
    roundedRect(ctx, bx + 8, by + 8, bw - 16, bh - 16, 10);
    ctx.stroke();
  }
  ctx.restore();
}

function drawStars(ctx, width, height, t) {
  ctx.save();
  const colors = ['#ffce4b', '#ffffff', '#8ed1ff', '#ff9f8a'];
  for (let i = 0; i < 28; i += 1) {
    const x = (90 + i * 171 + Math.sin(t * 0.8 + i) * 20) % width;
    const y = 130 + ((i * 113) % Math.max(260, height - 260));
    const radius = 8 + (i % 4) * 4 + Math.sin(t * 3 + i) * 2;
    ctx.globalAlpha = 0.28 + (i % 5) * 0.055;
    ctx.fillStyle = colors[i % colors.length];
    star(ctx, x, y, radius, radius * 0.45, 5);
    ctx.fill();
  }
  ctx.restore();
}

function drawFade(ctx, width, height, progress) {
  const alpha = progress < 0.08
    ? 1 - progress / 0.08
    : progress > 0.92
      ? (progress - 0.92) / 0.08
      : 0;

  if (alpha <= 0) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function fadeInOut(progress) {
  if (progress < 0.12) return progress / 0.12;
  if (progress > 0.88) return (1 - progress) / 0.12;
  return 1;
}

function roundedRect(ctx, x, y, width, height, radius) {
  const r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function star(ctx, x, y, outer, inner, points) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const angle = -Math.PI / 2 + (i * Math.PI) / points;
    const radius = i % 2 === 0 ? outer : inner;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;

  for (const word of words) {
    const testLine = line ? `${line} ${word}` : word;
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = word;
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  ctx.fillText(line, x, currentY);
}

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit' });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg terminó con código ${code}`));
    });
  });
}

async function writeReadme() {
  const content = `# Outro Padres en Acción

Asset reutilizable para cierre de videos del canal.

## Archivos

- \`outro_dinocho_suscribete_16x9.mp4\`: cierre 1920x1080 para videos largos.
- \`outro_dinocho_suscribete_9x16.mp4\`: cierre 1080x1920 para Shorts o piezas verticales.
- \`*_preview.jpg\`: vista previa de cada versión.

## Texto incluido

- “Más canciones y cuentos”
- “para crecer jugando”
- “Suscríbete”
- “Padres en Acción”
- “Canciones, cuentos y aventuras para niños”

## Uso recomendado

Agregar al final del render largo como últimos 6 segundos. Para contenido marcado como creado para niños, evitar pedir campanita o comentarios; el cierre debe invitar a seguir el canal sin presión. Como YouTube limita funciones interactivas en videos creados para niños, este cierre queda integrado visualmente en el MP4.

Comando para regenerar:

\`\`\`powershell
npm.cmd run branding:outro
\`\`\`
`;

  await writeFile(path.join(outputDir, 'README.md'), content, 'utf8');
}
