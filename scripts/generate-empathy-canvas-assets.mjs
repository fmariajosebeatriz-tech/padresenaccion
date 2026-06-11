import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { createCanvas } from 'canvas';
import { ensureDir, parseArgs, ROOT_DIR } from './config.mjs';

const WIDTH = 1920;
const HEIGHT = 1080;

const args = parseArgs();

const projects = {
  compartir: {
    dir: 'Videos/Dinocho_Aprende_a_Compartir',
    thumbnail: ['miniatura_compartir.png', 'APRENDER A', 'COMPARTIR'],
    palette: {
      bg1: '#fff4c7',
      bg2: '#8fd3ff',
      accent: '#ff5a4f',
      accent2: '#42b883',
      ink: '#203048'
    },
    cards: [
      ['20_canvas_brum_brum.png', 'Brum, brum', 'vamos a jugar', 'truck'],
      ['21_canvas_es_mio.png', 'Es mio...', 'me cuesta soltar', 'heart'],
      ['22_canvas_tu_turno_mi_turno.png', 'Tu turno', 'mi turno', 'turns'],
      ['23_canvas_respira_123.png', '1  2  3', 'respiro y espero', 'breathe'],
      ['24_canvas_esperar_tambien_es_jugar.png', 'Esperar', 'tambien es jugar', 'timer'],
      ['25_canvas_compartir_da_alegria.png', 'Compartir', 'da alegria', 'stars']
    ]
  },
  jardin: {
    dir: 'Videos/Dinocho_Va_al_Jardin',
    thumbnail: ['miniatura_jardin.png', 'VOY AL', 'JARDIN'],
    palette: {
      bg1: '#dff7ff',
      bg2: '#ffe6b0',
      accent: '#5b8def',
      accent2: '#ffb84d',
      ink: '#263047'
    },
    cards: [
      ['20_canvas_hoy_voy_al_jardin.png', 'Hoy voy', 'al jardin', 'backpack'],
      ['21_canvas_te_voy_a_extranar.png', 'Te voy', 'a extranar', 'heart'],
      ['22_canvas_abrazo_beso_corazon.png', 'Abrazo', 'beso y corazon', 'routine'],
      ['23_canvas_vuelves_vuelves.png', 'Vuelves', 'vuelves', 'door'],
      ['24_canvas_puedo_pedir_ayuda.png', 'Puedo', 'pedir ayuda', 'hand'],
      ['25_canvas_el_amor_vuelve.png', 'El amor', 'vuelve', 'sun']
    ]
  },
  perder: {
    dir: 'Videos/Dinocho_Aprende_a_Perder',
    thumbnail: ['miniatura_perder.png', 'PUEDO', 'INTENTAR'],
    palette: {
      bg1: '#f7ffd9',
      bg2: '#ffd7e5',
      accent: '#ff6b35',
      accent2: '#2fb8ac',
      ink: '#243042'
    },
    cards: [
      ['20_canvas_perdi.png', 'Perdí...', 'y me enojé', 'tower'],
      ['21_canvas_siento_calor.png', 'Siento calor', 'en mi panza', 'feeling'],
      ['22_canvas_respiro_123.png', '1  2  3', 'respiro despacio', 'breathe'],
      ['23_canvas_felicito.png', 'Felicito', 'a mi amigo', 'medal'],
      ['24_canvas_vuelvo_a_intentar.png', 'Vuelvo', 'a intentar', 'turns'],
      ['25_canvas_jugar_es_aprender.png', 'Jugar', 'es aprender', 'stars'],
      ['26_canvas_pido_ayuda.png', 'Pido ayuda', 'con calma', 'hand'],
      ['27_canvas_amigo_brilla.png', 'Mi amigo brilla', 'y yo también', 'stars'],
      ['28_canvas_vuelvo_a_armar.png', 'La vuelvo', 'a armar', 'turns'],
      ['29_canvas_calma_pecho.png', 'Calma', 'en mi pecho', 'breathe'],
      ['30_canvas_paciencia.png', 'Con paciencia', 'sale bien', 'stars']
    ]
  }
};

const selected = args.projectKey ? [args.projectKey] : Object.keys(projects);

for (const key of selected) {
  const project = projects[key];

  if (!project) {
    throw new Error(`Proyecto desconocido: ${key}`);
  }

  const projectDir = path.join(ROOT_DIR, project.dir);
  const canvasDir = path.join(projectDir, '03_assets', 'canvas');
  const thumbnailDir = path.join(projectDir, '03_assets', 'miniaturas');

  await ensureDir(canvasDir);
  await ensureDir(thumbnailDir);

  for (const card of project.cards) {
    const canvas = drawCard(card, project.palette);
    await writeFile(path.join(canvasDir, card[0]), canvas.toBuffer('image/png'));
  }

  const thumbnail = drawThumbnail(project.thumbnail, project.palette);
  await writeFile(path.join(thumbnailDir, project.thumbnail[0]), thumbnail.toBuffer('image/png'));

  console.log(`Assets canvas generados para ${project.dir}`);
}

function drawCard([, line1, line2, icon], palette) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  drawBackground(ctx, palette);
  drawSoftShapes(ctx, palette);
  drawIcon(ctx, icon, palette, WIDTH * 0.22, HEIGHT * 0.5, 150);
  drawTextBlock(ctx, line1, line2, palette);
  drawSparkles(ctx, palette);

  return canvas;
}

function drawThumbnail([, line1, line2], palette) {
  const canvas = createCanvas(WIDTH, HEIGHT);
  const ctx = canvas.getContext('2d');

  drawBackground(ctx, palette);
  drawSoftShapes(ctx, palette);
  drawSimpleDino(ctx, WIDTH * 0.27, HEIGHT * 0.56, 1.15, palette);

  ctx.save();
  ctx.translate(WIDTH * 0.61, HEIGHT * 0.47);
  ctx.rotate(-0.02);
  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  roundRect(ctx, -390, -210, 720, 420, 46);
  ctx.fill();
  ctx.lineWidth = 10;
  ctx.strokeStyle = palette.ink;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.ink;
  ctx.font = 'bold 96px Arial';
  ctx.fillText(line1, -30, -55);
  ctx.font = 'bold 120px Arial';
  ctx.fillStyle = palette.accent;
  ctx.fillText(line2, -30, 80);
  ctx.restore();

  drawSparkles(ctx, palette);
  return canvas;
}

function drawBackground(ctx, palette) {
  const gradient = ctx.createLinearGradient(0, 0, WIDTH, HEIGHT);
  gradient.addColorStop(0, palette.bg1);
  gradient.addColorStop(1, palette.bg2);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  ctx.fillStyle = 'rgba(255,255,255,0.36)';
  for (let index = 0; index < 12; index += 1) {
    const x = 80 + index * 170;
    const y = 120 + Math.sin(index) * 70;
    circle(ctx, x, y, 35 + (index % 3) * 10);
    ctx.fill();
  }
}

function drawSoftShapes(ctx, palette) {
  ctx.fillStyle = colorAlpha(palette.accent, 0.18);
  circle(ctx, WIDTH * 0.13, HEIGHT * 0.82, 230);
  ctx.fill();
  ctx.fillStyle = colorAlpha(palette.accent2, 0.17);
  circle(ctx, WIDTH * 0.86, HEIGHT * 0.18, 270);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.34)';
  roundRect(ctx, WIDTH * 0.08, HEIGHT * 0.17, WIDTH * 0.84, HEIGHT * 0.66, 70);
  ctx.fill();
}

function drawTextBlock(ctx, line1, line2, palette) {
  ctx.save();
  ctx.translate(WIDTH * 0.61, HEIGHT * 0.5);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = palette.ink;
  ctx.font = fitFont(ctx, line1, 118, 820, 'Arial', 'bold');
  ctx.fillText(line1, 0, -58);
  ctx.fillStyle = palette.accent;
  ctx.font = fitFont(ctx, line2, 86, 760, 'Arial', 'bold');
  ctx.fillText(line2, 0, 72);
  ctx.restore();
}

function drawIcon(ctx, icon, palette, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = palette.ink;
  ctx.fillStyle = palette.accent;
  ctx.lineWidth = 14;

  if (icon === 'truck') {
    roundRect(ctx, -150, -55, 210, 110, 26);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, 55, -15, 110, 70, 20);
    ctx.fillStyle = palette.accent2;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    circle(ctx, -80, 72, 32);
    ctx.fill();
    ctx.stroke();
    circle(ctx, 96, 72, 32);
    ctx.fill();
    ctx.stroke();
  } else if (icon === 'heart') {
    ctx.fillStyle = palette.accent;
    ctx.beginPath();
    ctx.moveTo(0, 95);
    ctx.bezierCurveTo(-160, -35, -85, -155, 0, -82);
    ctx.bezierCurveTo(85, -155, 160, -35, 0, 95);
    ctx.fill();
    ctx.stroke();
  } else if (icon === 'turns') {
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 22;
    arc(ctx, 0, 0, 105, 0.2, Math.PI * 1.4);
    ctx.stroke();
    drawArrow(ctx, 0, 0, 105, Math.PI * 1.4, palette);
    ctx.strokeStyle = palette.accent2;
    arc(ctx, 0, 0, 60, Math.PI * 1.2, Math.PI * 2.4);
    ctx.stroke();
    drawArrow(ctx, 0, 0, 60, Math.PI * 2.4, palette);
  } else if (icon === 'breathe') {
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 16;
    for (let index = 0; index < 3; index += 1) {
      circle(ctx, -90 + index * 90, 0, 48 + index * 16);
      ctx.stroke();
    }
  } else if (icon === 'timer') {
    roundRect(ctx, -80, -120, 160, 240, 36);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-45, -75);
    ctx.lineTo(45, -75);
    ctx.lineTo(0, -10);
    ctx.closePath();
    ctx.fillStyle = palette.accent;
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-45, 75);
    ctx.lineTo(45, 75);
    ctx.lineTo(0, 10);
    ctx.closePath();
    ctx.fill();
  } else if (icon === 'backpack') {
    roundRect(ctx, -95, -120, 190, 240, 42);
    ctx.fill();
    ctx.stroke();
    roundRect(ctx, -55, -40, 110, 90, 22);
    ctx.fillStyle = palette.accent2;
    ctx.fill();
    ctx.stroke();
  } else if (icon === 'routine') {
    drawIcon(ctx, 'heart', palette, 0, -15, size);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    circle(ctx, -115, 95, 42);
    ctx.fill();
    ctx.stroke();
    circle(ctx, 115, 95, 42);
    ctx.fill();
    ctx.stroke();
  } else if (icon === 'door') {
    roundRect(ctx, -95, -145, 190, 290, 12);
    ctx.fillStyle = palette.accent2;
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = palette.ink;
    circle(ctx, 45, 0, 12);
    ctx.fill();
  } else if (icon === 'hand') {
    ctx.fillStyle = palette.accent2;
    roundRect(ctx, -35, -30, 70, 165, 34);
    ctx.fill();
    ctx.stroke();
    for (let index = 0; index < 4; index += 1) {
      roundRect(ctx, -100 + index * 48, -120 - Math.abs(index - 1.5) * 10, 40, 125, 20);
      ctx.fill();
      ctx.stroke();
    }
  } else if (icon === 'sun') {
    ctx.fillStyle = palette.accent2;
    for (let index = 0; index < 12; index += 1) {
      ctx.save();
      ctx.rotate((Math.PI * 2 * index) / 12);
      roundRect(ctx, 85, -14, 62, 28, 14);
      ctx.fill();
      ctx.restore();
    }
    circle(ctx, 0, 0, 82);
    ctx.fill();
    ctx.stroke();
  } else if (icon === 'tower') {
    const blocks = [
      [-105, 35, 95, 95, palette.accent],
      [5, 35, 95, 95, palette.accent2],
      [-50, -75, 95, 95, '#ffffff'],
      [56, -150, 95, 95, palette.accent]
    ];
    for (const [bx, by, bw, bh, color] of blocks) {
      ctx.fillStyle = color;
      roundRect(ctx, bx, by, bw, bh, 18);
      ctx.fill();
      ctx.stroke();
    }
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.moveTo(125, -165);
    ctx.lineTo(165, -205);
    ctx.moveTo(138, -115);
    ctx.lineTo(198, -126);
    ctx.stroke();
  } else if (icon === 'feeling') {
    ctx.fillStyle = palette.accent2;
    circle(ctx, 0, 0, 118);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    circle(ctx, -42, -24, 22);
    ctx.fill();
    ctx.stroke();
    circle(ctx, 42, -24, 22);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(0, 48, 46, Math.PI + 0.18, Math.PI * 2 - 0.18);
    ctx.stroke();
    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 12;
    for (let index = 0; index < 3; index += 1) {
      ctx.beginPath();
      ctx.moveTo(-90 + index * 90, -155);
      ctx.bezierCurveTo(-125 + index * 90, -205, -55 + index * 90, -230, -88 + index * 90, -275);
      ctx.stroke();
    }
  } else if (icon === 'medal') {
    ctx.fillStyle = palette.accent2;
    ctx.beginPath();
    ctx.moveTo(-70, -140);
    ctx.lineTo(-16, -15);
    ctx.lineTo(-86, 28);
    ctx.lineTo(-132, -103);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(70, -140);
    ctx.lineTo(16, -15);
    ctx.lineTo(86, 28);
    ctx.lineTo(132, -103);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = palette.accent;
    circle(ctx, 0, 35, 98);
    ctx.fill();
    ctx.stroke();
    star(ctx, 0, 35, 42, '#ffffff', 1);
  } else {
    for (let index = 0; index < 5; index += 1) {
      star(ctx, Math.cos(index) * 95, Math.sin(index) * 70, 42, palette.accent2);
    }
  }

  ctx.restore();
}

function drawSimpleDino(ctx, x, y, scale, palette) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#72c95b';
  ctx.strokeStyle = '#203048';
  ctx.lineWidth = 8;
  circle(ctx, 0, -35, 145);
  ctx.fill();
  ctx.stroke();
  roundRect(ctx, -100, 75, 210, 170, 75);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = palette.accent2;
  for (let index = 0; index < 5; index += 1) {
    star(ctx, -85 + index * 45, -178 - Math.abs(index - 2) * 6, 24, palette.accent2);
  }
  ctx.fillStyle = '#ffffff';
  circle(ctx, -52, -62, 32);
  ctx.fill();
  ctx.stroke();
  circle(ctx, 50, -62, 32);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#203048';
  circle(ctx, -44, -58, 12);
  ctx.fill();
  circle(ctx, 42, -58, 12);
  ctx.fill();
  ctx.strokeStyle = '#203048';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.arc(0, -20, 58, 0.15, Math.PI - 0.15);
  ctx.stroke();
  ctx.restore();
}

function drawSparkles(ctx, palette) {
  for (let index = 0; index < 24; index += 1) {
    const x = 80 + ((index * 257) % (WIDTH - 160));
    const y = 80 + ((index * 173) % (HEIGHT - 160));
    star(ctx, x, y, 12 + (index % 3) * 5, index % 2 ? palette.accent : palette.accent2, 0.45);
  }
}

function fitFont(ctx, text, maxSize, maxWidth, family, weight) {
  let size = maxSize;

  while (size > 36) {
    ctx.font = `${weight} ${size}px ${family}`;
    if (ctx.measureText(text).width <= maxWidth) {
      return ctx.font;
    }
    size -= 4;
  }

  return `${weight} ${size}px ${family}`;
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

function circle(ctx, x, y, radius) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
}

function arc(ctx, x, y, radius, start, end) {
  ctx.beginPath();
  ctx.arc(x, y, radius, start, end);
}

function drawArrow(ctx, x, y, radius, angle, palette) {
  const ax = x + Math.cos(angle) * radius;
  const ay = y + Math.sin(angle) * radius;
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(angle + Math.PI / 2);
  ctx.fillStyle = palette.ink;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.lineTo(26, 22);
  ctx.lineTo(-26, 22);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function star(ctx, x, y, radius, fill, alpha = 1) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-Math.PI / 2);
  ctx.globalAlpha = alpha;
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let index = 0; index < 10; index += 1) {
    const r = index % 2 === 0 ? radius : radius * 0.45;
    const angle = (Math.PI * 2 * index) / 10;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (index === 0) {
      ctx.moveTo(px, py);
    } else {
      ctx.lineTo(px, py);
    }
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function colorAlpha(hex, alpha) {
  const clean = hex.replace('#', '');
  const r = Number.parseInt(clean.slice(0, 2), 16);
  const g = Number.parseInt(clean.slice(2, 4), 16);
  const b = Number.parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
