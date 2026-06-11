import { existsSync } from 'node:fs';
import { mkdir, rm, writeFile, stat } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { createCanvas, loadImage } from 'canvas';
import ffmpegPath from 'ffmpeg-static';
import ffprobeStatic from 'ffprobe-static';
import { ROOT_DIR } from './config.mjs';

const projectDir = path.join(ROOT_DIR, 'Videos', 'Dinocho_Show_TV_Dia_a_Dia');
const tmpDir = path.join(projectDir, 'tmp', 'show_tv_animatic');
const framesDir = path.join(tmpDir, 'frames');
const renderDir = path.join(projectDir, '05_shorts', 'render');
const previewDir = path.join(projectDir, '05_shorts', 'previews');
const thumbnailDir = path.join(projectDir, '03_assets', 'miniaturas');
const audioPath = path.join(projectDir, '03_assets', 'heygen', 'show_de_dinocho_voz_guia.wav');
const mainVideoPath = path.join(tmpDir, 'el_show_de_dinocho_main.mp4');
const finalVideoPath = path.join(renderDir, 'el_show_de_dinocho_animatic_con_endcard.mp4');
const previewPath = path.join(previewDir, 'el_show_de_dinocho_animatic_preview.jpg');
const thumbnailPath = path.join(thumbnailDir, 'el_show_de_dinocho.jpg');
const manifestPath = path.join(projectDir, '05_shorts', 'render_manifest.json');
const endcardVideo = path.join(ROOT_DIR, 'Canal', '01_branding', 'shorts', 'shorts_endcard_logo_suscribete_4s.mp4');

const format = {
  width: 1080,
  height: 1920,
  fps: 24
};

const assets = {
  dinocho: path.join(ROOT_DIR, 'Canal', '01_branding', 'heygen', 'dinocho_face_heygen_upper_body.png'),
  escuela: path.join(ROOT_DIR, 'Videos', 'Dinocho_Va_a_la_Escuela', '03_assets', 'imagenes', '03_escuela_esperando.png'),
  oscuridad: path.join(ROOT_DIR, 'Videos', 'Dinocho_Tiene_Miedo_a_la_Oscuridad', '03_assets', 'imagenes', '05_la_sombra_es_juguete.png'),
  perder: path.join(ROOT_DIR, 'Videos', 'Dinocho_Aprende_a_Perder', '03_assets', 'imagenes', '03_torre_caida_enojo.png'),
  compartir: path.join(ROOT_DIR, 'Videos', 'Dinocho_Aprende_a_Compartir', '03_assets', 'imagenes', '05_juegan_por_turnos.png')
};

for (const required of [audioPath, endcardVideo, ...Object.values(assets)]) {
  if (!existsSync(required)) {
    throw new Error(`No encontre el recurso requerido: ${required}`);
  }
}

await mkdir(renderDir, { recursive: true });
await mkdir(previewDir, { recursive: true });
await mkdir(thumbnailDir, { recursive: true });
await rm(tmpDir, { recursive: true, force: true });
await mkdir(framesDir, { recursive: true });

const [dinocho, escuela, oscuridad, perder, compartir] = await Promise.all([
  loadImage(assets.dinocho),
  loadImage(assets.escuela),
  loadImage(assets.oscuridad),
  loadImage(assets.perder),
  loadImage(assets.compartir)
]);

const images = { escuela, oscuridad, perder, compartir };
const audioDuration = await probeDuration(audioPath);
const frameCount = Math.ceil(audioDuration * format.fps);

console.log(`Renderizando animatic show TV: ${frameCount} frames | ${audioDuration.toFixed(2)}s`);

for (let frame = 0; frame < frameCount; frame += 1) {
  const t = frame / format.fps;
  const canvas = createCanvas(format.width, format.height);
  const ctx = canvas.getContext('2d');

  drawBackground(ctx, t);
  drawTopSign(ctx, t);
  drawMemoryScreen(ctx, images, t);
  drawDinochoHost(ctx, dinocho, t);
  drawMic(ctx, t);
  drawCaption(ctx, getCaption(t), t);
  drawSafeAreaSparkles(ctx, t);

  const framePath = path.join(framesDir, `${String(frame + 1).padStart(5, '0')}.png`);
  await writeFile(framePath, canvas.toBuffer('image/png'));
}

await run(ffmpegPath, [
  '-y',
  '-framerate', String(format.fps),
  '-i', path.join(framesDir, '%05d.png'),
  '-i', audioPath,
  '-c:v', 'libx264',
  '-preset', 'medium',
  '-crf', '18',
  '-pix_fmt', 'yuv420p',
  '-r', String(format.fps),
  '-c:a', 'aac',
  '-b:a', '192k',
  '-ar', '48000',
  '-shortest',
  '-movflags', '+faststart',
  mainVideoPath
]);

await concatWithEndcard(mainVideoPath, endcardVideo, finalVideoPath);
await renderStill(finalVideoPath, previewPath, '2.0');
await renderStill(finalVideoPath, thumbnailPath, '1.2');

const finalInfo = await stat(finalVideoPath);
const manifest = {
  ok: true,
  type: 'animatic',
  note: 'Borrador local porque HeyGen bloqueo avatar y TTS por limites de plan/cupo.',
  mainAudio: path.relative(ROOT_DIR, audioPath),
  output: path.relative(ROOT_DIR, finalVideoPath),
  preview: path.relative(ROOT_DIR, previewPath),
  thumbnail: path.relative(ROOT_DIR, thumbnailPath),
  durationSeconds: await probeDuration(finalVideoPath),
  bytes: finalInfo.size,
  sourceImages: Object.fromEntries(
    Object.entries(assets).map(([key, value]) => [key, path.relative(ROOT_DIR, value)])
  )
};

await writeFile(manifestPath, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(manifest, null, 2));

function drawBackground(ctx, t) {
  const gradient = ctx.createLinearGradient(0, 0, 0, format.height);
  gradient.addColorStop(0, '#ffefbe');
  gradient.addColorStop(0.45, '#ffe1cf');
  gradient.addColorStop(1, '#cdeed7');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, format.width, format.height);

  ctx.fillStyle = '#8fd6c0';
  ctx.fillRect(0, 1480, format.width, 440);
  ctx.fillStyle = '#f9bd55';
  ctx.fillRect(0, 1454, format.width, 34);

  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  for (let i = 0; i < 9; i += 1) {
    const x = 70 + i * 126;
    const y = 1540 + Math.sin(t * 1.2 + i) * 16;
    ctx.beginPath();
    ctx.arc(x, y, 16 + (i % 3) * 7, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = '#f7a44b';
  ctx.fillRect(0, 1320, format.width, 36);
  ctx.fillStyle = '#f9c96d';
  for (let x = -120; x < format.width + 120; x += 180) {
    ctx.beginPath();
    ctx.moveTo(x, 1320);
    ctx.lineTo(x + 90, 1210);
    ctx.lineTo(x + 180, 1320);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTopSign(ctx, t) {
  const pulse = 1 + Math.sin(t * 3) * 0.01;
  ctx.save();
  ctx.translate(format.width / 2, 148);
  ctx.scale(pulse, pulse);
  roundedRect(ctx, -420, -72, 840, 144, 42);
  ctx.fillStyle = '#fff7e5';
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = '#f07f3c';
  ctx.stroke();

  ctx.font = '700 64px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2d6a4f';
  ctx.fillText('EL SHOW DE DINOCHO', 0, -8);
  ctx.font = '700 26px Arial';
  ctx.fillStyle = '#d45b2b';
  ctx.fillText('cosas que me pasaron de verdad', 0, 50);
  ctx.restore();
}

function drawMemoryScreen(ctx, imageMap, t) {
  const item = getMemory(t);
  const x = 504;
  const y = 356;
  const w = 510;
  const h = 430;
  const bob = Math.sin(t * 2.4) * 3;

  ctx.save();
  ctx.translate(0, bob);
  roundedRect(ctx, x - 22, y - 22, w + 44, h + 62, 36);
  ctx.fillStyle = '#3b2b52';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#ffcb55';
  ctx.stroke();

  roundedRect(ctx, x, y, w, h, 24);
  ctx.clip();
  if (item.image && imageMap[item.image]) {
    drawImageCover(ctx, imageMap[item.image], x, y, w, h);
  } else {
    const g = ctx.createLinearGradient(x, y, x + w, y + h);
    g.addColorStop(0, '#9be7c6');
    g.addColorStop(1, '#ffe27a');
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(x + w * 0.52, y + h * 0.45, 112, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '700 52px Arial';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#2d6a4f';
    ctx.fillText('Dinocho TV', x + w / 2, y + h / 2 + 18);
  }
  ctx.restore();

  ctx.save();
  ctx.font = '700 30px Arial';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff4da';
  roundedRect(ctx, x + 56, y + h + 14 + bob, w - 112, 48, 24);
  ctx.fillStyle = '#f07f3c';
  ctx.fill();
  ctx.fillStyle = '#fff7e5';
  ctx.fillText(item.label, x + w / 2, y + h + 39 + bob);
  ctx.restore();
}

function drawDinochoHost(ctx, dinocho, t) {
  const scale = 1 + Math.sin(t * 3.2) * 0.012;
  const y = 610 + Math.sin(t * 2.1) * 8;
  ctx.save();
  ctx.translate(224, y + 520);
  ctx.scale(scale, scale);
  ctx.translate(-224, -y - 520);
  drawImageCover(ctx, dinocho, -320, y, 900, 900);
  ctx.restore();

  ctx.save();
  ctx.globalAlpha = 0.35 + Math.sin(t * 12) * 0.08;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(282, y + 208, 28, 20, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawMic(ctx, t) {
  const x = 406 + Math.sin(t * 2.8) * 3;
  const y = 1256;
  ctx.save();
  ctx.lineWidth = 18;
  ctx.strokeStyle = '#2d6a4f';
  ctx.beginPath();
  ctx.moveTo(x, y + 96);
  ctx.lineTo(x, y + 280);
  ctx.stroke();
  ctx.fillStyle = '#2d6a4f';
  roundedRect(ctx, x - 58, y, 116, 124, 42);
  ctx.fill();
  ctx.fillStyle = '#ffcb55';
  for (let i = 0; i < 4; i += 1) {
    ctx.fillRect(x - 34, y + 26 + i * 21, 68, 7);
  }
  ctx.fillStyle = '#f07f3c';
  roundedRect(ctx, x - 116, y + 276, 232, 28, 14);
  ctx.fill();
  ctx.restore();
}

function drawCaption(ctx, caption, t) {
  const opacity = fadeInOut(t, caption.start, caption.end, 0.25);
  ctx.save();
  ctx.globalAlpha = opacity;
  const x = 62;
  const y = 1518;
  const w = 956;
  const h = 250;
  roundedRect(ctx, x, y, w, h, 42);
  ctx.fillStyle = 'rgba(255, 250, 235, 0.94)';
  ctx.fill();
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#2d6a4f';
  ctx.stroke();

  ctx.font = '700 48px Arial';
  ctx.fillStyle = '#214836';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  drawMultilineCentered(ctx, caption.text, x + w / 2, y + h / 2, 58);
  ctx.restore();
}

function drawSafeAreaSparkles(ctx, t) {
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  const points = [
    [84, 332], [954, 284], [894, 912], [142, 1168], [988, 1234]
  ];
  points.forEach(([x, y], index) => {
    const size = 9 + Math.sin(t * 4 + index) * 3;
    ctx.beginPath();
    ctx.moveTo(x, y - size);
    ctx.lineTo(x + size * 0.45, y - size * 0.45);
    ctx.lineTo(x + size, y);
    ctx.lineTo(x + size * 0.45, y + size * 0.45);
    ctx.lineTo(x, y + size);
    ctx.lineTo(x - size * 0.45, y + size * 0.45);
    ctx.lineTo(x - size, y);
    ctx.lineTo(x - size * 0.45, y - size * 0.45);
    ctx.closePath();
    ctx.fill();
  });
  ctx.restore();
}

function getMemory(t) {
  if (t < 6.1) return { label: 'EN VIVO', image: null };
  if (t < 11.8) return { label: 'ESCUELA', image: 'escuela' };
  if (t < 17.2) return { label: 'OSCURIDAD', image: 'oscuridad' };
  if (t < 24.2) return { label: 'BLOQUES', image: 'perder' };
  if (t < 30.0) return { label: 'TURNOS', image: 'compartir' };
  return { label: 'MANO AL CORAZON', image: null };
}

function getCaption(t) {
  const captions = [
    { start: 0, end: 3.3, text: '¡Hola, hola!\nBienvenidos al Show de Dinocho' },
    { start: 3.3, end: 6.1, text: 'Hoy les cuento cosas\nque me pasaron de verdad' },
    { start: 6.1, end: 11.8, text: 'Mi pancita hacía cosquillitas\ncuando fui a la escuela' },
    { start: 11.8, end: 17.2, text: 'La oscuridad daba miedo...\ny una sombra se volvió juego' },
    { start: 17.2, end: 24.2, text: 'Perdí con los bloques.\nRespiré: uno, dos, tres' },
    { start: 24.2, end: 30.0, text: 'Mi camión rojo era “solo mío”...\ny aprendí turnos' },
    { start: 30.0, end: 35.4, text: 'Pon tu manito en el corazón:\npuedo aprender de a poquito' },
    { start: 35.4, end: 99, text: '¡Nos vemos\nen el próximo show!' }
  ];

  return captions.find((caption) => t >= caption.start && t < caption.end) || captions.at(-1);
}

function fadeInOut(t, start, end, edge) {
  const fadeIn = Math.min(1, Math.max(0, (t - start) / edge));
  const fadeOut = Math.min(1, Math.max(0, (end - t) / edge));
  return Math.min(fadeIn, fadeOut);
}

function drawMultilineCentered(ctx, text, x, y, lineHeight) {
  const lines = text.split('\n');
  const total = (lines.length - 1) * lineHeight;
  lines.forEach((line, index) => {
    ctx.fillText(line, x, y - total / 2 + index * lineHeight);
  });
}

function drawImageCover(ctx, image, x, y, w, h) {
  const imageRatio = image.width / image.height;
  const boxRatio = w / h;
  let sx = 0;
  let sy = 0;
  let sw = image.width;
  let sh = image.height;

  if (imageRatio > boxRatio) {
    sw = image.height * boxRatio;
    sx = (image.width - sw) / 2;
  } else {
    sh = image.width / boxRatio;
    sy = (image.height - sh) / 2;
  }

  ctx.drawImage(image, sx, sy, sw, sh, x, y, w, h);
}

function roundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

async function concatWithEndcard(mainPath, outroPath, outputPath) {
  await run(ffmpegPath, [
    '-y',
    '-i', mainPath,
    '-i', outroPath,
    '-filter_complex',
    [
      '[0:v]scale=1080:1920,setsar=1,fps=24,format=yuv420p[v0]',
      '[1:v]scale=1080:1920,setsar=1,fps=24,format=yuv420p[v1]',
      '[0:a]aresample=48000[a0]',
      '[1:a]aresample=48000[a1]',
      '[v0][a0][v1][a1]concat=n=2:v=1:a=1[v][a]'
    ].join(';'),
    '-map', '[v]',
    '-map', '[a]',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-movflags', '+faststart',
    outputPath
  ]);
}

async function renderStill(videoPath, outputPath, at) {
  await run(ffmpegPath, [
    '-y',
    '-ss', at,
    '-i', videoPath,
    '-frames:v', '1',
    '-update', '1',
    '-q:v', '2',
    outputPath
  ]);
}

async function probeDuration(filePath) {
  const output = await run(ffprobeStatic.path, [
    '-v', 'error',
    '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1',
    filePath
  ], { capture: true });

  return Number.parseFloat(output.trim());
}

async function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: ROOT_DIR,
      stdio: options.capture ? ['ignore', 'pipe', 'pipe'] : 'inherit'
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
        return;
      }
      reject(new Error(`${path.basename(command)} salio con codigo ${code}\n${stderr}`));
    });
  });
}
