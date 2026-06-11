import { mkdir, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { createCanvas } from 'canvas';
import ffmpegPath from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';

const rootDir = process.cwd();
const outroDir = path.join(rootDir, 'Canal', '01_branding', 'outro');
const inputPath = path.join(outroDir, 'outro_dinocho_heygen_aprobado_16x9.mp4');
const outputPath = path.join(outroDir, 'outro_dinocho_heygen_aprobado_16x9_suscribete_estrellas_megusta.mp4');
const previewPath = path.join(outroDir, 'outro_dinocho_heygen_aprobado_16x9_suscribete_estrellas_megusta_preview.jpg');
const metadataPath = path.join(outroDir, 'outro_dinocho_heygen_aprobado_16x9_suscribete_estrellas_megusta.metadata.json');
const tempDir = path.join(outroDir, 'tmp_subscribe_overlay');
const fps = 30;

if (!existsSync(inputPath)) {
  throw new Error(`No encontré el cierre aprobado: ${inputPath}`);
}

const ffprobePath = ffprobeStatic.path ?? ffprobeStatic;
const videoInfo = await probeVideo(inputPath);
const width = videoInfo.width || 1280;
const height = videoInfo.height || 720;
const duration = videoInfo.duration || 5.496;
const totalFrames = Math.ceil(duration * fps);

await mkdir(outroDir, { recursive: true });
await rm(tempDir, { recursive: true, force: true });
await mkdir(tempDir, { recursive: true });

for (let frame = 0; frame < totalFrames; frame += 1) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  drawSubscribeOverlay(ctx, {
    frame,
    t: frame / fps,
    duration,
    width,
    height,
  });

  const framePath = path.join(tempDir, `${String(frame).padStart(4, '0')}.png`);
  await writeFile(framePath, canvas.toBuffer('image/png'));
}

await run(ffmpegPath, [
  '-y',
  '-hide_banner',
  '-loglevel',
  'error',
  '-i',
  inputPath,
  '-framerate',
  String(fps),
  '-i',
  path.join(tempDir, '%04d.png'),
  '-filter_complex',
  '[1:v]format=rgba[overlay];[0:v][overlay]overlay=0:0:format=auto:shortest=1[v]',
  '-map',
  '[v]',
  '-map',
  '0:a:0?',
  '-c:v',
  'libx264',
  '-preset',
  'veryfast',
  '-crf',
  '18',
  '-pix_fmt',
  'yuv420p',
  '-c:a',
  'aac',
  '-b:a',
  '128k',
  '-movflags',
  '+faststart',
  outputPath,
]);

await run(ffmpegPath, [
  '-y',
  '-hide_banner',
  '-loglevel',
  'error',
  '-ss',
  '2.7',
  '-i',
  outputPath,
  '-frames:v',
  '1',
  '-q:v',
  '2',
  previewPath,
]);

await writeFile(
  metadataPath,
  `${JSON.stringify(
    {
      status: 'aprobado_para_revision',
      created_at: '2026-05-31',
      brand: 'Padres en Acción',
      source_video: path.basename(inputPath),
      file: path.basename(outputPath),
      preview: path.basename(previewPath),
      format: {
        width,
        height,
        fps,
        duration_seconds: Number(duration.toFixed(3)),
      },
      subscribe_animation: {
        text: 'Suscríbete + Me gusta',
        style: 'botón rojo grande, estrella de aparición, aro de destellos, burbuja de Me gusta y salida con polvo de estrellas',
        placement: 'esquina inferior derecha',
        timing: 'aparece desde 0.55s, refuerza con Me gusta desde 1.95s y desaparece con estrellas al final',
        notes: [
          'No usa campanita ni pide comentarios, para respetar contenido creado para niños.',
          'La llamada a suscripción queda integrada al video final y no depende de funciones interactivas de YouTube.',
        ],
      },
    },
    null,
    2,
  )}\n`,
);

await rm(tempDir, { recursive: true, force: true });

console.log(`Outro con Suscríbete listo: ${outputPath}`);
console.log(`Preview: ${previewPath}`);

function drawSubscribeOverlay(ctx, state) {
  const { width, height, t, duration } = state;
  const start = 0.55;
  const exitStart = duration - 1.05;
  const introProgress = clamp((t - start) / 0.72, 0, 1);
  const exitProgress = smoothstep(exitStart, duration - 0.12, t);
  const fadeIn = smoothstep(start, start + 0.28, t);
  const fadeOut = 1 - smoothstep(duration - 0.48, duration - 0.05, t);
  const alpha = clamp(fadeIn * fadeOut, 0, 1);

  if (alpha <= 0.01) {
    return;
  }

  const buttonW = Math.round(Math.min(430, width * 0.35));
  const buttonH = Math.round(Math.min(96, height * 0.14));
  const x = width - buttonW - Math.round(width * 0.045);
  const y = height - buttonH - Math.round(height * 0.07);
  const centerX = x + buttonW / 2;
  const centerY = y + buttonH / 2;
  const pop = easeOutBack(introProgress);
  const pulse = 1 + Math.sin((t - start) * Math.PI * 2.3) * 0.035;
  const exitScale = 1 - exitProgress * 0.42;
  const scale = Math.max(0.01, pop * pulse * exitScale);
  const buttonAlpha = alpha * (1 - exitProgress * 0.55);

  ctx.save();
  ctx.globalAlpha = alpha;

  drawMagicReveal(ctx, centerX, centerY, buttonW, buttonH, t, introProgress, exitProgress, alpha);
  drawSparkles(ctx, x, y, buttonW, buttonH, t, alpha);
  drawLikeBubble(ctx, x - Math.round(buttonW * 0.1), y - Math.round(buttonH * 0.92), buttonW, buttonH, t, duration, alpha);

  ctx.globalAlpha = buttonAlpha;
  ctx.translate(centerX + exitProgress * 22, centerY - exitProgress * 16);
  ctx.rotate(Math.sin((t - start) * 7.2) * 0.018 * (1 - exitProgress));
  ctx.scale(scale, scale);
  ctx.translate(-buttonW / 2, -buttonH / 2);

  ctx.save();
  ctx.globalAlpha = 0.3 * buttonAlpha;
  ctx.fillStyle = '#17304d';
  roundedRect(ctx, 10, 15, buttonW, buttonH, buttonH / 2);
  ctx.fill();
  ctx.restore();

  const gradient = ctx.createLinearGradient(0, 0, buttonW, buttonH);
  gradient.addColorStop(0, '#ff6458');
  gradient.addColorStop(0.48, '#ff242d');
  gradient.addColorStop(1, '#c9152b');
  ctx.fillStyle = gradient;
  roundedRect(ctx, 0, 0, buttonW, buttonH, buttonH / 2);
  ctx.fill();

  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = '#ffffff';
  roundedRect(ctx, 12, 10, buttonW - 24, buttonH * 0.38, buttonH * 0.2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,255,255,0.95)';
  ctx.lineWidth = 4;
  roundedRect(ctx, 2, 2, buttonW - 4, buttonH - 4, buttonH / 2);
  ctx.stroke();

  drawStarBadge(ctx, 45, buttonH / 2, buttonH * 0.78, t);

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.round(buttonH * 0.43)}px "Segoe UI", Arial, sans-serif`;
  ctx.shadowColor = 'rgba(60, 0, 0, 0.28)';
  ctx.shadowBlur = 4;
  ctx.shadowOffsetY = 2;
  ctx.fillText('Suscríbete', 92, buttonH / 2 + 1);

  ctx.restore();
}

function drawMagicReveal(ctx, centerX, centerY, buttonW, buttonH, t, introProgress, exitProgress, alpha) {
  ctx.save();

  const introBurstAlpha = alpha * (1 - smoothstep(0.58, 1, introProgress)) * 0.92;
  if (introBurstAlpha > 0.02) {
    ctx.save();
    ctx.globalAlpha = introBurstAlpha;
    ctx.translate(centerX, centerY);
    ctx.rotate(-0.15 + introProgress * 0.7);
    ctx.scale(0.45 + introProgress * 0.95, 0.45 + introProgress * 0.6);

    const burstGradient = ctx.createRadialGradient(0, 0, 4, 0, 0, buttonW * 0.52);
    burstGradient.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
    burstGradient.addColorStop(0.45, 'rgba(255, 222, 76, 0.78)');
    burstGradient.addColorStop(1, 'rgba(255, 154, 75, 0)');
    ctx.fillStyle = burstGradient;
    star(ctx, 0, 0, buttonW * 0.48, buttonW * 0.18, 10, t * 0.25);
    ctx.fill();
    ctx.restore();
  }

  const ringAlpha = alpha * (1 - exitProgress) * 0.82;
  const ringRadiusX = buttonW * (0.52 + Math.sin(t * 2.1) * 0.018);
  const ringRadiusY = buttonH * (0.86 + Math.cos(t * 1.8) * 0.035);
  for (let i = 0; i < 11; i += 1) {
    const angle = t * 1.25 + i * ((Math.PI * 2) / 11);
    const twinkle = 0.55 + 0.45 * Math.sin(t * 5.2 + i);
    const sx = centerX + Math.cos(angle) * ringRadiusX;
    const sy = centerY + Math.sin(angle) * ringRadiusY;
    const size = 7 + (i % 3) * 3 + twinkle * 3;

    ctx.save();
    ctx.globalAlpha = ringAlpha * (0.28 + twinkle * 0.45);
    ctx.fillStyle = i % 2 === 0 ? '#ffd84d' : '#ffffff';
    star(ctx, sx, sy, size, size * 0.42, 5, -t * 0.65 + i);
    ctx.fill();
    ctx.restore();
  }

  if (exitProgress > 0.02) {
    const dustAlpha = alpha * smoothstep(0.03, 0.45, exitProgress) * (1 - smoothstep(0.72, 1, exitProgress));
    for (let i = 0; i < 18; i += 1) {
      const angle = i * ((Math.PI * 2) / 18) + Math.sin(i) * 0.2;
      const distance = 24 + exitProgress * (72 + (i % 5) * 16);
      const sx = centerX + Math.cos(angle) * distance;
      const sy = centerY + Math.sin(angle) * distance * 0.54 - exitProgress * 20;
      const size = 5 + (i % 4) * 2;

      ctx.save();
      ctx.globalAlpha = dustAlpha * (0.42 + 0.38 * Math.sin(t * 7 + i));
      ctx.fillStyle = i % 3 === 0 ? '#ff9f8a' : '#ffd84d';
      star(ctx, sx, sy, size, size * 0.45, 5, t + i);
      ctx.fill();
      ctx.restore();
    }
  }

  ctx.restore();
}

function drawLikeBubble(ctx, x, y, buttonW, buttonH, t, duration, parentAlpha) {
  const start = 1.95;
  const appear = smoothstep(start, start + 0.38, t);
  const fadeOut = 1 - smoothstep(duration - 0.55, duration - 0.12, t);
  const alpha = clamp(parentAlpha * appear * fadeOut, 0, 1);

  if (alpha <= 0.01) {
    return;
  }

  const w = Math.round(buttonW * 0.58);
  const h = Math.round(buttonH * 0.64);
  const pop = easeOutBack(clamp((t - start) / 0.42, 0, 1));
  const floatY = Math.sin((t - start) * 2.4) * 4;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x + w / 2, y + h / 2 + floatY);
  ctx.scale(pop, pop);
  ctx.translate(-w / 2, -h / 2);

  ctx.save();
  ctx.globalAlpha = 0.18 * alpha;
  ctx.fillStyle = '#17304d';
  roundedRect(ctx, 5, 8, w, h, h / 2);
  ctx.fill();
  ctx.restore();

  ctx.fillStyle = '#ffffff';
  roundedRect(ctx, 0, 0, w, h, h / 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(49, 80, 107, 0.2)';
  ctx.lineWidth = 2;
  roundedRect(ctx, 1, 1, w - 2, h - 2, h / 2);
  ctx.stroke();

  drawThumbIcon(ctx, 28, h / 2, h * 0.42);

  ctx.fillStyle = '#31506b';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `800 ${Math.round(h * 0.38)}px "Segoe UI", Arial, sans-serif`;
  ctx.fillText('Me gusta', 58, h / 2 + 1);
  ctx.restore();
}

function drawStarBadge(ctx, centerX, centerY, size, t) {
  ctx.save();
  ctx.translate(centerX, centerY);
  ctx.rotate(Math.sin(t * 2.8) * 0.08);

  ctx.save();
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = '#7c2f00';
  star(ctx, 3, 5, size * 0.52, size * 0.25, 5, 0);
  ctx.fill();
  ctx.restore();

  const gradient = ctx.createRadialGradient(-size * 0.12, -size * 0.16, size * 0.08, 0, 0, size * 0.56);
  gradient.addColorStop(0, '#fff9b8');
  gradient.addColorStop(0.52, '#ffd84d');
  gradient.addColorStop(1, '#ffae35');
  ctx.fillStyle = gradient;
  star(ctx, 0, 0, size * 0.5, size * 0.24, 5, 0);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = Math.max(2, size * 0.055);
  star(ctx, 0, 0, size * 0.5, size * 0.24, 5, 0);
  ctx.stroke();

  ctx.restore();
}

function drawThumbIcon(ctx, centerX, centerY, size) {
  ctx.save();
  ctx.fillStyle = '#3e8df7';
  ctx.strokeStyle = '#2e6ec2';
  ctx.lineWidth = Math.max(1.5, size * 0.08);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(centerX - size * 0.38, centerY - size * 0.02);
  ctx.lineTo(centerX - size * 0.17, centerY - size * 0.02);
  ctx.lineTo(centerX - size * 0.06, centerY - size * 0.43);
  ctx.quadraticCurveTo(centerX + size * 0.03, centerY - size * 0.58, centerX + size * 0.14, centerY - size * 0.44);
  ctx.lineTo(centerX + size * 0.11, centerY - size * 0.1);
  ctx.lineTo(centerX + size * 0.38, centerY - size * 0.1);
  ctx.quadraticCurveTo(centerX + size * 0.52, centerY - size * 0.08, centerX + size * 0.46, centerY + size * 0.08);
  ctx.lineTo(centerX + size * 0.34, centerY + size * 0.38);
  ctx.quadraticCurveTo(centerX + size * 0.3, centerY + size * 0.48, centerX + size * 0.16, centerY + size * 0.48);
  ctx.lineTo(centerX - size * 0.17, centerY + size * 0.42);
  ctx.lineTo(centerX - size * 0.38, centerY + size * 0.42);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawSparkles(ctx, x, y, w, h, t, alpha) {
  const points = [
    [x - 24, y + 4, 13, 0.2],
    [x + w - 8, y - 24, 17, 0.65],
    [x + w + 22, y + h * 0.62, 12, 1.0],
    [x + w * 0.2, y + h + 20, 10, 1.35],
  ];

  ctx.save();
  for (const [sx, sy, size, offset] of points) {
    const localAlpha = alpha * (0.45 + 0.38 * Math.sin(t * 4.6 + offset));
    ctx.globalAlpha = clamp(localAlpha, 0.18, 0.85);
    ctx.fillStyle = '#ffd84d';
    star(ctx, sx, sy, size, size * 0.45, 5, t * 0.28 + offset);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayIcon(ctx, centerX, centerY, size) {
  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(centerX - size * 0.28, centerY - size * 0.36);
  ctx.lineTo(centerX - size * 0.28, centerY + size * 0.36);
  ctx.lineTo(centerX + size * 0.42, centerY);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function star(ctx, x, y, outerRadius, innerRadius, points, rotation = 0) {
  ctx.beginPath();
  for (let i = 0; i < points * 2; i += 1) {
    const radius = i % 2 === 0 ? outerRadius : innerRadius;
    const angle = rotation + (i * Math.PI) / points - Math.PI / 2;
    const px = x + Math.cos(angle) * radius;
    const py = y + Math.sin(angle) * radius;
    if (i === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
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

function smoothstep(edge0, edge1, x) {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function easeOutBack(x) {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function clamp(value, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value));
}

async function probeVideo(filePath) {
  const output = await run(
    ffprobePath,
    [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=width,height:format=duration',
      '-of',
      'json',
      filePath,
    ],
    { capture: true },
  );
  const parsed = JSON.parse(output);
  const stream = parsed.streams?.[0] ?? {};
  return {
    width: Number(stream.width),
    height: Number(stream.height),
    duration: Number(parsed.format?.duration),
  };
}

async function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      windowsHide: true,
      stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit',
    });

    let stdout = '';
    let stderr = '';

    if (options.capture) {
      child.stdout.on('data', (chunk) => {
        stdout += chunk;
      });
      child.stderr.on('data', (chunk) => {
        stderr += chunk;
      });
    }

    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve(stdout);
      } else {
        reject(new Error(`${path.basename(command)} salió con código ${code}\n${stderr}`));
      }
    });
  });
}
