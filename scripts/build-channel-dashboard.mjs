import fs from 'node:fs';
import path from 'node:path';

const rootDir = process.cwd();
const apiDir = path.join(rootDir, 'Canal', '02_bitacora', 'youtube_api');
const outputDir = path.join(rootDir, 'Canal', '04_dashboard');
const outputFile = path.join(outputDir, 'index.html');

const rel = (...parts) => path.join(rootDir, ...parts);

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];

    if (char === '"') {
      if (quoted && next === '"') {
        cell += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
      continue;
    }

    if (char === ',' && !quoted) {
      row.push(cell);
      cell = '';
      continue;
    }

    if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && next === '\n') index += 1;
      row.push(cell);
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      cell = '';
      continue;
    }

    cell += char;
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    if (row.some((value) => value.length > 0)) rows.push(row);
  }

  const [headers, ...body] = rows;
  return body.map((values) =>
    Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ''])),
  );
}

function toNumber(value) {
  const number = Number(value);
  return Number.isFinite(number) ? number : 0;
}

function parseIsoDuration(duration) {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(duration ?? '');
  if (!match) return 0;
  return toNumber(match[1]) * 3600 + toNumber(match[2]) * 60 + toNumber(match[3]);
}

function cleanTitle(title) {
  return String(title ?? '')
    .replace(/\s+/g, ' ')
    .replace(/\s+#/g, ' #')
    .trim();
}

function sum(rows, key) {
  return rows.reduce((total, row) => total + toNumber(row[key]), 0);
}

function round(value, digits = 2) {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function normalizeAnalyticsSummary(summary) {
  const headers = summary.columnHeaders.map((header) => header.name);
  return summary.rows.map((row) =>
    Object.fromEntries(headers.map((header, index) => [header, row[index]])),
  );
}

function groupMonthly(rows) {
  const months = new Map();
  for (const row of rows) {
    const month = String(row.day).slice(0, 7);
    const current = months.get(month) ?? {
      month,
      views: 0,
      estimatedMinutesWatched: 0,
      subscribersGained: 0,
      likes: 0,
      shares: 0,
    };
    current.views += toNumber(row.views);
    current.estimatedMinutesWatched += toNumber(row.estimatedMinutesWatched);
    current.subscribersGained += toNumber(row.subscribersGained);
    current.likes += toNumber(row.likes);
    current.shares += toNumber(row.shares);
    months.set(month, current);
  }
  return [...months.values()].sort((a, b) => a.month.localeCompare(b.month));
}

function daysBetween(start, end) {
  return Math.max(1, Math.round((end.getTime() - start.getTime()) / 86400000));
}

function progress(current, target) {
  if (!target) return 0;
  return Math.min(100, round((current / target) * 100, 1));
}

function safeJson(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

const channelSnapshot = readJson(path.join(apiDir, 'youtube_data_snapshot.json'));
const analyticsSnapshot = readJson(path.join(apiDir, 'youtube_analytics_snapshot.json'));
const reportingSummary = readJson(path.join(apiDir, 'youtube_reporting_resumen.json'));
const analyticsTopCsv = parseCsv(
  fs.readFileSync(path.join(apiDir, 'youtube_analytics_top_videos.csv'), 'utf8'),
);

const currentDate = new Date('2026-05-31T12:00:00-03:00');
const cutoff90 = new Date(currentDate.getTime() - 90 * 86400000);

const videos = channelSnapshot.videos.map((video) => {
  const publishedAt = new Date(video.publishedAt);
  const seconds = parseIsoDuration(video.duration);
  const viewCount = toNumber(video.statistics?.viewCount);
  const likeCount = toNumber(video.statistics?.likeCount);
  return {
    id: video.id,
    url: video.url,
    title: cleanTitle(video.title),
    publishedAt: video.publishedAt,
    privacyStatus: video.privacyStatus,
    madeForKids: Boolean(video.madeForKids),
    seconds,
    duration: video.duration,
    viewCount,
    likeCount,
    commentCount: toNumber(video.statistics?.commentCount),
    tags: video.tags ?? [],
    categoryId: video.categoryId,
    viewsPerDay: round(viewCount / daysBetween(publishedAt, currentDate), 2),
  };
});

const publicVideos = videos.filter((video) => video.privacyStatus === 'public');
const recentUploads = publicVideos.filter((video) => new Date(video.publishedAt) >= cutoff90);
const recentShorts = recentUploads.filter((video) => video.seconds > 0 && video.seconds <= 60);

const analyticsRows = normalizeAnalyticsSummary(analyticsSnapshot.summary);
const analyticsTotals = {
  views: sum(analyticsRows, 'views'),
  estimatedMinutesWatched: sum(analyticsRows, 'estimatedMinutesWatched'),
  watchHours: round(sum(analyticsRows, 'estimatedMinutesWatched') / 60, 2),
  subscribersGained: sum(analyticsRows, 'subscribersGained'),
  likes: sum(analyticsRows, 'likes'),
  comments: sum(analyticsRows, 'comments'),
  shares: sum(analyticsRows, 'shares'),
};

const recentTopVideos = analyticsTopCsv.map((row) => ({
  videoId: row.videoId,
  url: row.url,
  title: cleanTitle(row.title),
  views: toNumber(row.views),
  estimatedMinutesWatched: toNumber(row.estimatedMinutesWatched),
  watchHours: round(toNumber(row.estimatedMinutesWatched) / 60, 2),
  averageViewDurationSeconds: toNumber(row.averageViewDurationSeconds),
  averageViewPercentage: round(toNumber(row.averageViewPercentage), 1),
  subscribersGained: toNumber(row.subscribersGained),
  likes: toNumber(row.likes),
  shares: toNumber(row.shares),
}));

const allTimeTopVideos = [...videos]
  .sort((a, b) => b.viewCount - a.viewCount)
  .slice(0, 18);

const newestVideos = [...videos]
  .sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt))
  .slice(0, 12);

const ypp = {
  note:
    'Las horas válidas oficiales de monetización pueden excluir vistas que Analytics sí muestra. Usar estos números como brújula operativa, no como contador contractual.',
  earlyAccess: {
    subscribers: {
      label: 'Suscriptores para acceso inicial',
      current: toNumber(channelSnapshot.channel.statistics.subscriberCount),
      target: 500,
      progress: progress(toNumber(channelSnapshot.channel.statistics.subscriberCount), 500),
    },
    uploads90: {
      label: 'Cargas públicas en 90 días',
      current: recentUploads.length,
      target: 3,
      progress: progress(recentUploads.length, 3),
    },
    watchHours: {
      label: 'Horas públicas 12 meses',
      current: analyticsTotals.watchHours,
      target: 3000,
      progress: progress(analyticsTotals.watchHours, 3000),
    },
    shortsViews90: {
      label: 'Vistas de Shorts 90 días',
      current: sum(recentShorts, 'viewCount'),
      target: 3000000,
      progress: progress(sum(recentShorts, 'viewCount'), 3000000),
    },
  },
  fullAds: {
    subscribers: {
      label: 'Suscriptores para anuncios',
      current: toNumber(channelSnapshot.channel.statistics.subscriberCount),
      target: 1000,
      progress: progress(toNumber(channelSnapshot.channel.statistics.subscriberCount), 1000),
    },
    watchHours: {
      label: 'Horas públicas 12 meses',
      current: analyticsTotals.watchHours,
      target: 4000,
      progress: progress(analyticsTotals.watchHours, 4000),
    },
    shortsViews90: {
      label: 'Vistas de Shorts 90 días',
      current: sum(recentShorts, 'viewCount'),
      target: 10000000,
      progress: progress(sum(recentShorts, 'viewCount'), 10000000),
    },
  },
};

const dashboardData = {
  generatedAt: new Date().toISOString(),
  currentDate: '2026-05-31',
  channel: {
    id: channelSnapshot.channel.id,
    apiTitle: channelSnapshot.channel.title,
    recommendedTitle: 'Padres en Acción',
    handle: channelSnapshot.channel.customUrl,
    country: channelSnapshot.channel.country,
    madeForKids: channelSnapshot.channel.madeForKids,
    privacyStatus: channelSnapshot.channel.privacyStatus,
    publishedAt: channelSnapshot.channel.publishedAt,
    subscriberCount: toNumber(channelSnapshot.channel.statistics.subscriberCount),
    viewCount: toNumber(channelSnapshot.channel.statistics.viewCount),
    videoCount: toNumber(channelSnapshot.channel.statistics.videoCount),
  },
  analytics: {
    fetchedAt: analyticsSnapshot.fetchedAt,
    startDate: analyticsSnapshot.startDate,
    endDate: analyticsSnapshot.endDate,
    totals: analyticsTotals,
    monthly: groupMonthly(analyticsRows),
    topVideos: recentTopVideos.slice(0, 20),
  },
  reporting: {
    generatedAt: reportingSummary.generatedAt,
    reportFilesUsed: reportingSummary.reportFilesUsed,
    totals: reportingSummary.totals,
    topVideos: reportingSummary.topVideos.slice(0, 12),
    topCtr: reportingSummary.topCtr.slice(0, 12),
    traffic: reportingSummary.traffic,
  },
  ypp,
  videos,
  allTimeTopVideos,
  newestVideos,
  recentShortsViews90Estimate: sum(recentShorts, 'viewCount'),
  insights: {
    wins: [
      {
        title: 'Hay territorio evergreen probado',
        detail:
          'Dinosaurios, animales, granja, colores y rutinas ya aparecen entre los mayores históricos. El canal no debe cerrarse solo a emociones.',
        evidence: 'Top histórico: dinosaurios, Plesiosaurus, granja, colores y cuerpo.',
      },
      {
        title: 'Dinocho da identidad y suscriptores',
        detail:
          'Los videos recientes con Dinocho y una herramienta clara convierten mejor a suscriptores que piezas sueltas.',
        evidence: 'Dinocho y la Hora de Dormir sumó 18 suscriptores en 365 días.',
      },
      {
        title: 'Las frases simples son activos',
        detail:
          '“Tu turno, mi turno”, “vuelvo a intentar”, “respiro uno, dos, tres” y “vuelves, vuelves” sirven para shorts, títulos y repetición infantil.',
        evidence: 'Las piezas con herramienta verbal tienen mejor continuidad de marca.',
      },
      {
        title: 'El canal ya tiene volumen',
        detail:
          '296 videos y más de 219 mil vistas históricas dan base para aprender, reagrupar playlists y crear compilados.',
        evidence: 'Snapshot Data API del canal.',
      },
    ],
    issues: [
      {
        title: 'La barrera real es watch time',
        detail:
          'Con 260 horas estimadas en 365 días, falta mucho para las 3.000/4.000 horas. Shorts ayudan a descubrir, pero no alcanzan solos.',
        action: 'Priorizar largos de 3 a 6 minutos y compilados de 12 a 30 minutos.',
      },
      {
        title: 'CTR reciente bajo',
        detail:
          'El resumen de Reporting marca CTR ponderado cercano a 1,73%. Hay que probar miniaturas más legibles y con emoción visible.',
        action: 'Cambiar miniaturas de videos con impresiones y bajo CTR; medir 7 y 28 días.',
      },
      {
        title: 'Identidad histórica dispersa',
        detail:
          'Hay títulos con hashtags raros, mezcla de idiomas y temas sueltos. Eso complica que YouTube entienda la promesa del canal.',
        action: 'Ordenar series, playlists y títulos por clusters: dormir, dinosaurios, hábitos, emociones, escuela.',
      },
      {
        title: 'Made for kids limita interacción',
        detail:
          'Comentarios y notificaciones pueden quedar deshabilitados. La estrategia debe depender de búsqueda, recomendación, retención y CTR.',
        action: 'Optimizar miniatura/título/primeros 10 segundos, no esperar conversación en comentarios.',
      },
    ],
    focus: [
      '70% temas evergreen infantiles con marca Dinocho o familia: dormir, dinosaurios, animales, colores, rutinas, jardín, compartir y perder.',
      '20% Shorts derivados de frases fuertes y momentos de herramienta emocional.',
      '10% experimentos controlados: nuevos personajes, canciones de temporada o cuentos sin Dinocho.',
      'Dinocho debe ser eje reconocible, pero variar el foco con Numa, familia, animales y situaciones de niños para no saturar.',
    ],
  },
  characters: [
    {
      name: 'Dinocho',
      role: 'Protagonista niño',
      wants: 'Jugar, sentirse seguro, aprender sin vergüenza.',
      tool: 'Respirar, nombrar la emoción, volver a intentar.',
      visual: 'Dinosaurio verde, panza crema, espinas naranjas, ojos grandes.',
      use: 'Espejo emocional del niño. No hacerlo perfecto ni sermoneador.',
    },
    {
      name: 'Numa',
      role: 'Amiga y par de juego',
      wants: 'Compartir turnos, construir, competir sin burla.',
      tool: 'Esperar, felicitar, pedir turno con calma.',
      visual: 'Dinosauria amiga, tierna y expresiva; cerrar guía visual definitiva.',
      use: 'Conflictos sociales suaves: compartir, perder, jugar juntos.',
    },
    {
      name: 'Papá Dino',
      role: 'Adulto regulador',
      wants: 'Acompañar sin retar y explicar con ejemplos concretos.',
      tool: 'Validar, respirar, usar luz/timer/juego para enseñar.',
      visual: 'Adulto amable a la altura de los niños.',
      use: 'Contención. No quitarle protagonismo al aprendizaje de Dinocho.',
    },
    {
      name: 'Mamá Dino',
      role: 'Apego y regreso',
      wants: 'Ayudar en separaciones, jardín y rutinas familiares.',
      tool: 'Abrazo, recuerdo, promesa de volver.',
      visual: 'Cálida, cercana, mirada tranquila.',
      use: 'Historias de escuela, despedidas, espera y reencuentro.',
    },
    {
      name: 'Conejito / animales',
      role: 'Puerta evergreen',
      wants: 'Abrir variedad sin perder ternura del canal.',
      tool: 'Canciones, cuentos y hábitos simples.',
      visual: 'Diseño infantil suave, expresiones grandes, sin sustos.',
      use: 'Alternar con Dinocho para ampliar descubrimiento.',
    },
  ],
  assets: {
    banner: '../01_branding/assets_recomendados/banner_dinocho_padres_en_accion_safe_2560x1440.png',
    profile: '../01_branding/assets_recomendados/picture_dinocho_800x800.png',
    watermark: '../01_branding/assets_recomendados/watermark_dinocho_150x150_youtube_menor_1mb.png',
    longThumbnail:
      '../../Videos/Dinocho_Aprende_a_Compartir/03_assets/miniaturas/miniatura_video_largo_aprender_a_compartir.jpg',
    shortThumbnail:
      '../../Videos/Dinocho_Aprende_a_Compartir/03_assets/miniaturas/miniatura_short_02_tu_turno_mi_turno.jpg',
  },
  localLinks: [
    {
      label: 'Resumen Analytics',
      href: '../02_bitacora/youtube_api/youtube_analytics_resumen.md',
    },
    {
      label: 'Resumen Reporting',
      href: '../02_bitacora/youtube_api/youtube_reporting_resumen.md',
    },
    {
      label: 'Mapa de videos',
      href: '../02_bitacora/mapa_videos.md',
    },
    {
      label: 'Matriz de personajes',
      href: '../02_bitacora/matriz_personajes.md',
    },
    {
      label: 'Plan de monetización',
      href: '../02_bitacora/monetizacion_plan.md',
    },
    {
      label: 'Assets recomendados',
      href: '../01_branding/assets_recomendados/README.md',
    },
  ],
  officialLinks: [
    {
      label: 'Requisitos del YouTube Partner Program',
      href: 'https://support.google.com/youtube/answer/72851',
    },
    {
      label: 'Contenido marcado como creado para niños',
      href: 'https://support.google.com/youtube/answer/9528076',
    },
    {
      label: 'YouTube Reporting API',
      href: 'https://developers.google.com/youtube/reporting/v1/reference/rest/v1/jobs',
    },
  ],
};

const html = String.raw`<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Tablero Padres en Acción</title>
  <style>
    :root {
      color-scheme: light;
      --ink: #172033;
      --muted: #627084;
      --line: #dbe2ea;
      --paper: #ffffff;
      --bg: #f6f8fb;
      --nav: #101827;
      --green: #12a87a;
      --teal: #1f8fbf;
      --coral: #e75f4f;
      --sun: #f2b63d;
      --blue: #3657c9;
      --radius: 8px;
      --shadow: 0 18px 45px rgba(22, 32, 51, 0.08);
    }

    * {
      box-sizing: border-box;
    }

    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: "Segoe UI", Arial, sans-serif;
      letter-spacing: 0;
    }

    a {
      color: inherit;
    }

    button,
    input,
    select {
      font: inherit;
    }

    .shell {
      display: grid;
      grid-template-columns: 260px minmax(0, 1fr);
      min-height: 100vh;
    }

    .sidebar {
      background: var(--nav);
      color: #eef4ff;
      padding: 22px 18px;
      position: sticky;
      top: 0;
      height: 100vh;
      overflow: auto;
    }

    .brand {
      display: grid;
      grid-template-columns: 46px 1fr;
      gap: 12px;
      align-items: center;
      margin-bottom: 24px;
    }

    .brand img {
      width: 46px;
      height: 46px;
      border-radius: 50%;
      background: #fff;
      object-fit: cover;
    }

    .brand h1 {
      font-size: 18px;
      margin: 0;
      line-height: 1.12;
    }

    .brand p {
      margin: 4px 0 0;
      color: #b9c7da;
      font-size: 12px;
    }

    .nav {
      display: grid;
      gap: 7px;
    }

    .nav button {
      border: 0;
      color: #c8d3e2;
      background: transparent;
      text-align: left;
      border-radius: var(--radius);
      padding: 11px 12px;
      cursor: pointer;
    }

    .nav button.active,
    .nav button:hover {
      background: #202c40;
      color: #fff;
    }

    .sidebar-note {
      margin-top: 24px;
      padding: 12px;
      border: 1px solid rgba(255, 255, 255, 0.14);
      border-radius: var(--radius);
      color: #c8d3e2;
      font-size: 12px;
      line-height: 1.5;
    }

    main {
      min-width: 0;
      padding: 22px;
    }

    .topbar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      margin-bottom: 16px;
    }

    .title h2 {
      margin: 0;
      font-size: 26px;
    }

    .title p {
      margin: 5px 0 0;
      color: var(--muted);
      font-size: 14px;
    }

    .status-pill {
      border: 1px solid var(--line);
      background: #fff;
      border-radius: 999px;
      padding: 9px 13px;
      color: var(--muted);
      white-space: nowrap;
      box-shadow: 0 4px 14px rgba(22, 32, 51, 0.04);
    }

    .banner-strip {
      position: relative;
      min-height: 168px;
      border-radius: var(--radius);
      overflow: hidden;
      background: #dfe8ee;
      box-shadow: var(--shadow);
      margin-bottom: 18px;
    }

    .banner-strip img {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      object-fit: cover;
    }

    .banner-strip::after {
      content: "";
      position: absolute;
      inset: 0;
      background: linear-gradient(90deg, rgba(16, 24, 39, 0.72), rgba(16, 24, 39, 0.12));
    }

    .banner-copy {
      position: relative;
      z-index: 1;
      padding: 26px;
      color: white;
      max-width: 610px;
    }

    .banner-copy h3 {
      font-size: 28px;
      margin: 0 0 8px;
    }

    .banner-copy p {
      margin: 0;
      line-height: 1.55;
      color: #edf5ff;
    }

    .panel {
      display: none;
    }

    .panel.active {
      display: block;
    }

    .grid {
      display: grid;
      gap: 14px;
    }

    .kpis {
      grid-template-columns: repeat(4, minmax(0, 1fr));
      margin-bottom: 16px;
    }

    .card {
      background: var(--paper);
      border: 1px solid var(--line);
      border-radius: var(--radius);
      box-shadow: 0 8px 24px rgba(22, 32, 51, 0.05);
      padding: 16px;
    }

    .kpi {
      min-height: 118px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      border-top: 5px solid var(--green);
    }

    .kpi:nth-child(2) { border-color: var(--teal); }
    .kpi:nth-child(3) { border-color: var(--sun); }
    .kpi:nth-child(4) { border-color: var(--coral); }

    .kpi .label {
      color: var(--muted);
      font-size: 13px;
    }

    .kpi .value {
      font-size: 30px;
      font-weight: 800;
      margin-top: 8px;
    }

    .kpi .hint {
      color: var(--muted);
      font-size: 12px;
      margin-top: 8px;
      line-height: 1.35;
    }

    .two-col {
      grid-template-columns: minmax(0, 1.25fr) minmax(320px, 0.75fr);
      align-items: start;
    }

    .three-col {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .section-title {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      margin-bottom: 12px;
    }

    .section-title h3 {
      margin: 0;
      font-size: 18px;
    }

    .section-title p {
      margin: 4px 0 0;
      color: var(--muted);
      font-size: 13px;
    }

    .segmented {
      display: inline-flex;
      background: #eef3f7;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      padding: 3px;
      gap: 3px;
    }

    .segmented button {
      border: 0;
      background: transparent;
      padding: 7px 10px;
      border-radius: 6px;
      color: var(--muted);
      cursor: pointer;
      font-size: 13px;
    }

    .segmented button.active {
      background: #fff;
      color: var(--ink);
      box-shadow: 0 2px 8px rgba(22, 32, 51, 0.08);
    }

    .bar-list {
      display: grid;
      gap: 10px;
    }

    .bar-row {
      display: grid;
      grid-template-columns: minmax(140px, 1fr) minmax(200px, 1.4fr) 82px;
      gap: 10px;
      align-items: center;
      font-size: 13px;
    }

    .bar-label {
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    .bar-track {
      height: 11px;
      background: #edf1f5;
      border-radius: 999px;
      overflow: hidden;
    }

    .bar-fill {
      height: 100%;
      width: 0;
      background: linear-gradient(90deg, var(--teal), var(--green));
      border-radius: inherit;
    }

    .bar-value {
      color: var(--muted);
      text-align: right;
      font-variant-numeric: tabular-nums;
    }

    .callout {
      display: grid;
      gap: 9px;
    }

    .callout-item {
      border-left: 4px solid var(--green);
      background: #f8fbfa;
      padding: 12px;
      border-radius: 0 var(--radius) var(--radius) 0;
    }

    .callout-item.problem {
      border-color: var(--coral);
      background: #fff8f6;
    }

    .callout-item strong {
      display: block;
      margin-bottom: 4px;
    }

    .callout-item span {
      color: var(--muted);
      line-height: 1.45;
      font-size: 13px;
    }

    .progress-list {
      display: grid;
      gap: 12px;
    }

    .progress-row {
      display: grid;
      gap: 7px;
    }

    .progress-head {
      display: flex;
      justify-content: space-between;
      gap: 12px;
      color: var(--muted);
      font-size: 13px;
    }

    .progress-track {
      height: 12px;
      background: #edf1f5;
      border-radius: 999px;
      overflow: hidden;
    }

    .progress-fill {
      height: 100%;
      border-radius: inherit;
      background: linear-gradient(90deg, var(--sun), var(--green));
    }

    .tag-list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .tag {
      background: #edf6f2;
      color: #0b7554;
      border: 1px solid #caeadf;
      border-radius: 999px;
      padding: 6px 9px;
      font-size: 12px;
    }

    .table-tools {
      display: flex;
      gap: 10px;
      flex-wrap: wrap;
      margin-bottom: 12px;
    }

    .table-tools input,
    .table-tools select {
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: #fff;
      padding: 9px 10px;
      color: var(--ink);
    }

    .table-wrap {
      overflow: auto;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      background: #fff;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      min-width: 820px;
    }

    th,
    td {
      border-bottom: 1px solid var(--line);
      text-align: left;
      padding: 10px 12px;
      font-size: 13px;
      vertical-align: top;
    }

    th {
      background: #f1f5f9;
      color: #435166;
      position: sticky;
      top: 0;
      z-index: 1;
    }

    td.numeric {
      text-align: right;
      font-variant-numeric: tabular-nums;
    }

    tr:last-child td {
      border-bottom: 0;
    }

    .link {
      color: var(--blue);
      text-decoration: none;
      font-weight: 650;
    }

    .asset-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 14px;
    }

    .asset-card img {
      width: 100%;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      border-radius: var(--radius);
      border: 1px solid var(--line);
      background: #edf1f5;
    }

    .asset-card .square {
      aspect-ratio: 1 / 1;
      object-fit: contain;
      padding: 18px;
      background: #f7fafb;
    }

    .asset-card h4,
    .character h4,
    .plan-item h4 {
      margin: 10px 0 6px;
      font-size: 15px;
    }

    .asset-card p,
    .character p,
    .plan-item p {
      color: var(--muted);
      line-height: 1.45;
      margin: 0;
      font-size: 13px;
    }

    .character {
      border-top: 4px solid var(--teal);
    }

    .character:nth-child(2n) { border-color: var(--sun); }
    .character:nth-child(3n) { border-color: var(--coral); }

    .plan-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }

    .plan-item {
      position: relative;
    }

    .check-row {
      display: grid;
      grid-template-columns: 22px 1fr;
      gap: 9px;
      align-items: start;
      padding: 9px 0;
      border-bottom: 1px solid var(--line);
      color: var(--muted);
      font-size: 13px;
      line-height: 1.4;
    }

    .check-row:last-child {
      border-bottom: 0;
    }

    .check-row input {
      width: 16px;
      height: 16px;
      margin-top: 2px;
      accent-color: var(--green);
    }

    .source-grid {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 12px;
    }

    .source-grid a {
      display: block;
      padding: 12px;
      border: 1px solid var(--line);
      border-radius: var(--radius);
      text-decoration: none;
      background: #fff;
      color: var(--blue);
      font-weight: 650;
    }

    .note {
      color: var(--muted);
      line-height: 1.5;
      font-size: 13px;
    }

    .empty {
      color: var(--muted);
      padding: 14px;
    }

    @media (max-width: 1080px) {
      .shell {
        grid-template-columns: 1fr;
      }

      .sidebar {
        position: static;
        height: auto;
      }

      .nav {
        grid-template-columns: repeat(3, minmax(0, 1fr));
      }

      .kpis,
      .two-col,
      .three-col,
      .asset-grid,
      .plan-grid,
      .source-grid {
        grid-template-columns: 1fr 1fr;
      }
    }

    @media (max-width: 720px) {
      main {
        padding: 14px;
      }

      .topbar {
        align-items: flex-start;
        flex-direction: column;
      }

      .nav,
      .kpis,
      .two-col,
      .three-col,
      .asset-grid,
      .plan-grid,
      .source-grid {
        grid-template-columns: 1fr;
      }

      .bar-row {
        grid-template-columns: 1fr;
      }

      .bar-value {
        text-align: left;
      }

      .banner-copy {
        padding: 20px;
      }

      .banner-copy h3 {
        font-size: 22px;
      }
    }
  </style>
</head>
<body>
  <div class="shell">
    <aside class="sidebar">
      <div class="brand">
        <img id="brandProfile" alt="Perfil recomendado Padres en Acción">
        <div>
          <h1>Padres en Acción</h1>
          <p>Tablero operativo del canal</p>
        </div>
      </div>
      <nav class="nav" aria-label="Secciones del tablero">
        <button class="active" data-panel="diagnostico">Diagnóstico</button>
        <button data-panel="monetizacion">Monetización</button>
        <button data-panel="videos">Videos</button>
        <button data-panel="miniaturas">Miniaturas y CTR</button>
        <button data-panel="personajes">Personajes</button>
        <button data-panel="plan">Plan</button>
        <button data-panel="fuentes">Fuentes</button>
      </nav>
      <div class="sidebar-note">
        Datos locales generados desde YouTube Data API, YouTube Analytics API y YouTube Reporting API. Este tablero no modifica el canal.
      </div>
    </aside>

    <main>
      <div class="topbar">
        <div class="title">
          <h2>Análisis general del canal</h2>
          <p id="generatedLine"></p>
        </div>
        <div class="status-pill" id="madeForKidsLine"></div>
      </div>

      <section class="banner-strip" aria-label="Branding recomendado">
        <img id="bannerImage" alt="Banner recomendado Padres en Acción">
        <div class="banner-copy">
          <h3>Canciones, cuentos y aventuras para niños que aprenden jugando</h3>
          <p>Dinocho es el eje fuerte, pero la marca puede crecer con animales, rutinas, colores, jardín, familia y emociones simples.</p>
        </div>
      </section>

      <section class="grid kpis" id="kpis"></section>

      <section id="diagnostico" class="panel active">
        <div class="grid two-col">
          <article class="card">
            <div class="section-title">
              <div>
                <h3>Qué está funcionando</h3>
                <p>Fortalezas detectadas con datos y bitácora local.</p>
              </div>
            </div>
            <div class="callout" id="winsList"></div>
          </article>
          <article class="card">
            <div class="section-title">
              <div>
                <h3>Qué frena el crecimiento</h3>
                <p>Problemas que conviene atacar primero.</p>
              </div>
            </div>
            <div class="callout" id="issuesList"></div>
          </article>
        </div>

        <div class="grid two-col" style="margin-top: 14px;">
          <article class="card">
            <div class="section-title">
              <div>
                <h3>Top últimos 365 días</h3>
                <p>Cambiar métrica para ver vistas, horas, retención o suscriptores.</p>
              </div>
              <div class="segmented" id="recentMetricButtons">
                <button class="active" data-metric="views">Vistas</button>
                <button data-metric="watchHours">Horas</button>
                <button data-metric="averageViewPercentage">Retención</button>
                <button data-metric="subscribersGained">Subs</button>
              </div>
            </div>
            <div class="bar-list" id="recentBars"></div>
          </article>

          <article class="card">
            <div class="section-title">
              <div>
                <h3>Tendencia mensual</h3>
                <p>Vistas agrupadas desde Analytics 365 días.</p>
              </div>
            </div>
            <div class="bar-list" id="monthlyBars"></div>
          </article>
        </div>
      </section>

      <section id="monetizacion" class="panel">
        <div class="grid two-col">
          <article class="card">
            <div class="section-title">
              <div>
                <h3>Elegibilidad inicial YPP</h3>
                <p>Ruta de acceso inicial: fan funding y funciones base cuando YouTube lo habilite.</p>
              </div>
            </div>
            <div class="progress-list" id="earlyYpp"></div>
          </article>
          <article class="card">
            <div class="section-title">
              <div>
                <h3>YPP con anuncios</h3>
                <p>Objetivo más importante para monetizar un canal infantil.</p>
              </div>
            </div>
            <div class="progress-list" id="fullYpp"></div>
          </article>
        </div>
        <div class="grid three-col" style="margin-top: 14px;">
          <article class="card">
            <h3>Lectura corta</h3>
            <p class="note">Ya estamos bien de suscriptores para el acceso inicial y bien de actividad reciente. Lo que falta es tiempo de reproducción válido o una escala enorme de Shorts.</p>
          </article>
          <article class="card">
            <h3>Decisión operativa</h3>
            <p class="note">La ruta más realista es largo + compilados + shorts de descubrimiento. Los shorts solos piden millones de vistas y hoy están lejos.</p>
          </article>
          <article class="card">
            <h3>Made for kids</h3>
            <p class="note">Conviene diseñar para búsqueda, CTR y retención. Comentarios y notificaciones pueden estar deshabilitados por la clasificación infantil.</p>
          </article>
        </div>
      </section>

      <section id="videos" class="panel">
        <div class="grid two-col">
          <article class="card">
            <div class="section-title">
              <div>
                <h3>Top histórico por vistas</h3>
                <p>Base para elegir temas evergreen y compilados.</p>
              </div>
            </div>
            <div class="bar-list" id="allTimeBars"></div>
          </article>
          <article class="card">
            <div class="section-title">
              <div>
                <h3>Subidas recientes</h3>
                <p>Últimos videos detectados por API.</p>
              </div>
            </div>
            <div class="bar-list" id="newestBars"></div>
          </article>
        </div>

        <article class="card" style="margin-top: 14px;">
          <div class="section-title">
            <div>
              <h3>Inventario completo</h3>
              <p>Busca, ordena y abre videos del canal.</p>
            </div>
          </div>
          <div class="table-tools">
            <input id="videoSearch" type="search" placeholder="Buscar por título o ID">
            <select id="videoSort">
              <option value="viewCount">Más vistas</option>
              <option value="viewsPerDay">Más vistas por día</option>
              <option value="publishedAt">Más recientes</option>
              <option value="likeCount">Más likes</option>
              <option value="seconds">Duración</option>
            </select>
          </div>
          <div class="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Video</th>
                  <th>Publicado</th>
                  <th>Duración</th>
                  <th>Estado</th>
                  <th>Vistas</th>
                  <th>Likes</th>
                  <th>Views/día</th>
                </tr>
              </thead>
              <tbody id="videoTable"></tbody>
            </table>
          </div>
        </article>
      </section>

      <section id="miniaturas" class="panel">
        <div class="grid two-col">
          <article class="card">
            <div class="section-title">
              <div>
                <h3>CTR por Reporting</h3>
                <p>Videos con al menos 20 impresiones en el resumen local.</p>
              </div>
            </div>
            <div class="bar-list" id="ctrBars"></div>
          </article>
          <article class="card">
            <div class="section-title">
              <div>
                <h3>Fuentes de tráfico</h3>
                <p>Reporting entrega códigos. Queda pendiente mapearlos a nombres visibles de Studio.</p>
              </div>
            </div>
            <div class="bar-list" id="trafficBars"></div>
          </article>
        </div>

        <div class="asset-grid" style="margin-top: 14px;">
          <article class="card asset-card">
            <img id="longThumbnail" alt="Miniatura del video largo Aprende a Compartir">
            <h4>Miniatura largo actualizada</h4>
            <p>Más lectura infantil: emoción clara, juguete compartido y título grande.</p>
          </article>
          <article class="card asset-card">
            <img id="shortThumbnail" alt="Miniatura short Tu turno mi turno">
            <h4>Miniatura short actualizada</h4>
            <p>Sirve como prueba visual, aunque el foco de monetización debe ir al largo.</p>
          </article>
          <article class="card asset-card">
            <img id="watermarkImage" class="square" alt="Watermark recomendado Dinocho">
            <h4>Watermark menor a 1 MB</h4>
            <p>Listo para subir a Studio. Mantiene a Dinocho sin cargar todo el branding en cada rincón.</p>
          </article>
        </div>
      </section>

      <section id="personajes" class="panel">
        <div class="grid three-col" id="charactersGrid"></div>
        <article class="card" style="margin-top: 14px;">
          <div class="section-title">
            <div>
              <h3>Enfoque recomendado</h3>
              <p>Cómo crecer sin encerrar el canal en una sola fórmula.</p>
            </div>
          </div>
          <div class="tag-list" id="focusTags"></div>
        </article>
      </section>

      <section id="plan" class="panel">
        <div class="grid plan-grid">
          <article class="card plan-item">
            <h3>Próximos 30 días</h3>
            <label class="check-row"><input type="checkbox"><span>Publicar “Dinocho Aprende a Perder” con miniatura fuerte y 2 shorts.</span></label>
            <label class="check-row"><input type="checkbox"><span>Crear un compilado corto con dormir, calma, compartir y perder.</span></label>
            <label class="check-row"><input type="checkbox"><span>Revisar CTR de videos con impresiones y miniatura floja.</span></label>
            <label class="check-row"><input type="checkbox"><span>Medir cada publicación a 24h, 7d y 28d.</span></label>
          </article>
          <article class="card plan-item">
            <h3>60 a 90 días</h3>
            <label class="check-row"><input type="checkbox"><span>1 video largo semanal y 2 shorts derivados por largo.</span></label>
            <label class="check-row"><input type="checkbox"><span>Playlists por necesidad: dormir, dinosaurios, hábitos, jardín, emociones.</span></label>
            <label class="check-row"><input type="checkbox"><span>Duplicar los temas que generen suscriptores y watch time.</span></label>
            <label class="check-row"><input type="checkbox"><span>Normalizar títulos con español correcto, menos hashtags y promesa clara.</span></label>
          </article>
          <article class="card plan-item">
            <h3>6 meses</h3>
            <label class="check-row"><input type="checkbox"><span>Llegar a 1.000 suscriptores.</span></label>
            <label class="check-row"><input type="checkbox"><span>Subir watch time con compilados de 20 a 40 minutos.</span></label>
            <label class="check-row"><input type="checkbox"><span>Tener biblia visual final de Dinocho, Numa, familia y secundarios.</span></label>
            <label class="check-row"><input type="checkbox"><span>Convertir mejores canciones en series reconocibles.</span></label>
          </article>
        </div>
      </section>

      <section id="fuentes" class="panel">
        <div class="grid two-col">
          <article class="card">
            <div class="section-title">
              <div>
                <h3>Archivos locales</h3>
                <p>Datos y documentos desde donde se armó el análisis.</p>
              </div>
            </div>
            <div class="source-grid" id="localLinks"></div>
          </article>
          <article class="card">
            <div class="section-title">
              <div>
                <h3>Fuentes oficiales</h3>
                <p>Reglas externas usadas para monetización y canal infantil.</p>
              </div>
            </div>
            <div class="source-grid" id="officialLinks"></div>
          </article>
        </div>
      </section>
    </main>
  </div>

  <script>
    const DATA = ${safeJson(dashboardData)};

    const state = {
      recentMetric: 'views',
      videoSort: 'viewCount',
      videoSearch: '',
    };

    const formatters = {
      views: (value) => number(value),
      watchHours: (value) => number(value, 1) + ' h',
      estimatedMinutesWatched: (value) => number(value / 60, 1) + ' h',
      averageViewPercentage: (value) => number(value, 1) + '%',
      subscribersGained: (value) => '+' + number(value),
      viewCount: (value) => number(value),
      viewsPerDay: (value) => number(value, 2),
      ctr: (value) => number(value * 100, 2) + '%',
      seconds: (value) => seconds(value),
    };

    function $(selector, parent = document) {
      return parent.querySelector(selector);
    }

    function $all(selector, parent = document) {
      return [...parent.querySelectorAll(selector)];
    }

    function html(value) {
      const div = document.createElement('div');
      div.textContent = value ?? '';
      return div.innerHTML;
    }

    function number(value, digits = 0) {
      return Number(value ?? 0).toLocaleString('es-AR', {
        maximumFractionDigits: digits,
        minimumFractionDigits: digits,
      });
    }

    function date(value) {
      return new Date(value).toLocaleDateString('es-AR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    }

    function seconds(value) {
      const total = Number(value ?? 0);
      const minutes = Math.floor(total / 60);
      const rest = Math.round(total % 60).toString().padStart(2, '0');
      return minutes + ':' + rest;
    }

    function shortTitle(title) {
      return String(title ?? '').replace(/\s+#.*/, '').trim();
    }

    function setImages() {
      $('#brandProfile').src = DATA.assets.profile;
      $('#bannerImage').src = DATA.assets.banner;
      $('#longThumbnail').src = DATA.assets.longThumbnail;
      $('#shortThumbnail').src = DATA.assets.shortThumbnail;
      $('#watermarkImage').src = DATA.assets.watermark;
    }

    function renderHeader() {
      $('#generatedLine').textContent =
        'Datos actualizados al ' +
        date(DATA.analytics.fetchedAt) +
        ' | Reporting generado el ' +
        date(DATA.reporting.generatedAt);
      $('#madeForKidsLine').textContent = DATA.channel.madeForKids
        ? 'Canal marcado como creado para niños'
        : 'Canal no marcado como creado para niños';
    }

    function renderKpis() {
      const reportingCtr = DATA.reporting.totals.weightedThumbnailCtr * 100;
      const kpis = [
        {
          label: 'Suscriptores',
          value: number(DATA.channel.subscriberCount),
          hint: 'Faltan ' + number(Math.max(0, 1000 - DATA.channel.subscriberCount)) + ' para 1.000.',
        },
        {
          label: 'Vistas históricas',
          value: number(DATA.channel.viewCount),
          hint: number(DATA.channel.videoCount) + ' videos detectados por Data API.',
        },
        {
          label: 'Watch time 365 días',
          value: number(DATA.analytics.totals.watchHours, 1) + ' h',
          hint: number(DATA.analytics.totals.views) + ' vistas en el período.',
        },
        {
          label: 'CTR Reporting',
          value: number(reportingCtr, 2) + '%',
          hint: number(DATA.reporting.totals.thumbnailImpressions) + ' impresiones recientes.',
        },
      ];

      $('#kpis').innerHTML = kpis
        .map(
          (kpi) =>
            '<article class="card kpi"><div><div class="label">' +
            html(kpi.label) +
            '</div><div class="value">' +
            html(kpi.value) +
            '</div></div><div class="hint">' +
            html(kpi.hint) +
            '</div></article>',
        )
        .join('');
    }

    function renderCallouts() {
      $('#winsList').innerHTML = DATA.insights.wins
        .map(
          (item) =>
            '<div class="callout-item"><strong>' +
            html(item.title) +
            '</strong><span>' +
            html(item.detail) +
            '<br><b>Evidencia:</b> ' +
            html(item.evidence) +
            '</span></div>',
        )
        .join('');

      $('#issuesList').innerHTML = DATA.insights.issues
        .map(
          (item) =>
            '<div class="callout-item problem"><strong>' +
            html(item.title) +
            '</strong><span>' +
            html(item.detail) +
            '<br><b>Acción:</b> ' +
            html(item.action) +
            '</span></div>',
        )
        .join('');
    }

    function renderBars(containerId, rows, config) {
      const container = $('#' + containerId);
      const values = rows.map((row) => Number(config.value(row) ?? 0));
      const max = Math.max(...values, 1);

      container.innerHTML = rows
        .map((row) => {
          const value = Number(config.value(row) ?? 0);
          const width = Math.max(2, Math.round((value / max) * 100));
          const label = config.label(row);
          const href = config.href ? config.href(row) : '';
          const labelHtml = href
            ? '<a class="link" href="' + html(href) + '" target="_blank" rel="noreferrer">' + html(label) + '</a>'
            : html(label);
          return (
            '<div class="bar-row"><div class="bar-label" title="' +
            html(label) +
            '">' +
            labelHtml +
            '</div><div class="bar-track"><div class="bar-fill" style="width:' +
            width +
            '%"></div></div><div class="bar-value">' +
            html(config.format(value, row)) +
            '</div></div>'
          );
        })
        .join('');
    }

    function renderRecentBars() {
      const metric = state.recentMetric;
      const formatter = formatters[metric] ?? ((value) => number(value));
      renderBars('recentBars', DATA.analytics.topVideos.slice(0, 10), {
        label: (row) => shortTitle(row.title),
        value: (row) => row[metric],
        format: formatter,
        href: (row) => row.url,
      });
    }

    function renderMonthlyBars() {
      renderBars('monthlyBars', DATA.analytics.monthly, {
        label: (row) => row.month,
        value: (row) => row.views,
        format: (value, row) => number(value) + ' vistas | ' + number(row.estimatedMinutesWatched / 60, 1) + ' h',
      });
    }

    function renderVideoBars() {
      renderBars('allTimeBars', DATA.allTimeTopVideos.slice(0, 12), {
        label: (row) => shortTitle(row.title),
        value: (row) => row.viewCount,
        format: (value) => number(value),
        href: (row) => row.url,
      });

      renderBars('newestBars', DATA.newestVideos.slice(0, 10), {
        label: (row) => shortTitle(row.title),
        value: (row) => Math.max(1, row.viewCount),
        format: (value, row) => number(value) + ' | ' + date(row.publishedAt),
        href: (row) => row.url,
      });
    }

    function renderReportingBars() {
      renderBars('ctrBars', DATA.reporting.topCtr.slice(0, 10), {
        label: (row) => shortTitle(row.title),
        value: (row) => row.ctr,
        format: (value, row) => formatters.ctr(value) + ' | ' + number(row.impressions) + ' imp.',
        href: (row) => 'https://www.youtube.com/watch?v=' + row.videoId,
      });

      renderBars('trafficBars', DATA.reporting.traffic, {
        label: (row) => 'Fuente código ' + row.trafficSourceType,
        value: (row) => row.views,
        format: (value, row) => number(value) + ' | ' + number(row.watchTimeMinutes / 60, 1) + ' h',
      });
    }

    function renderProgress(containerId, entries) {
      $('#' + containerId).innerHTML = Object.values(entries)
        .map(
          (item) =>
            '<div class="progress-row"><div class="progress-head"><span>' +
            html(item.label) +
            '</span><strong>' +
            number(item.current, item.current % 1 ? 1 : 0) +
            ' / ' +
            number(item.target) +
            '</strong></div><div class="progress-track"><div class="progress-fill" style="width:' +
            Math.min(100, item.progress) +
            '%"></div></div><div class="note">' +
            number(item.progress, 1) +
            '% completado</div></div>',
        )
        .join('');
    }

    function renderCharacters() {
      $('#charactersGrid').innerHTML = DATA.characters
        .map(
          (character) =>
            '<article class="card character"><h4>' +
            html(character.name) +
            '</h4><p><b>Rol:</b> ' +
            html(character.role) +
            '</p><p><b>Quiere:</b> ' +
            html(character.wants) +
            '</p><p><b>Herramienta:</b> ' +
            html(character.tool) +
            '</p><p><b>Visual:</b> ' +
            html(character.visual) +
            '</p><p><b>Uso:</b> ' +
            html(character.use) +
            '</p></article>',
        )
        .join('');

      $('#focusTags').innerHTML = DATA.insights.focus
        .map((item) => '<span class="tag">' + html(item) + '</span>')
        .join('');
    }

    function renderSources() {
      $('#localLinks').innerHTML = DATA.localLinks
        .map((link) => '<a href="' + html(link.href) + '">' + html(link.label) + '</a>')
        .join('');
      $('#officialLinks').innerHTML = DATA.officialLinks
        .map((link) => '<a href="' + html(link.href) + '" target="_blank" rel="noreferrer">' + html(link.label) + '</a>')
        .join('');
    }

    function updateVideoTable() {
      const search = state.videoSearch.trim().toLowerCase();
      const sorted = DATA.videos
        .filter((video) => {
          if (!search) return true;
          return (
            video.title.toLowerCase().includes(search) ||
            video.id.toLowerCase().includes(search) ||
            video.tags.join(' ').toLowerCase().includes(search)
          );
        })
        .sort((a, b) => {
          const key = state.videoSort;
          if (key === 'publishedAt') return new Date(b.publishedAt) - new Date(a.publishedAt);
          return Number(b[key] ?? 0) - Number(a[key] ?? 0);
        })
        .slice(0, 80);

      $('#videoTable').innerHTML =
        sorted
          .map(
            (video) =>
              '<tr><td><a class="link" href="' +
              html(video.url) +
              '" target="_blank" rel="noreferrer">' +
              html(shortTitle(video.title)) +
              '</a><div class="note">' +
              html(video.id) +
              '</div></td><td>' +
              date(video.publishedAt) +
              '</td><td>' +
              seconds(video.seconds) +
              '</td><td>' +
              html(video.privacyStatus) +
              (video.madeForKids ? '<div class="note">made for kids</div>' : '') +
              '</td><td class="numeric">' +
              number(video.viewCount) +
              '</td><td class="numeric">' +
              number(video.likeCount) +
              '</td><td class="numeric">' +
              number(video.viewsPerDay, 2) +
              '</td></tr>',
          )
          .join('') || '<tr><td class="empty" colspan="7">No hay resultados para esa búsqueda.</td></tr>';
    }

    function wireInteractions() {
      $all('.nav button').forEach((button) => {
        button.addEventListener('click', () => {
          $all('.nav button').forEach((item) => item.classList.remove('active'));
          $all('.panel').forEach((panel) => panel.classList.remove('active'));
          button.classList.add('active');
          $('#' + button.dataset.panel).classList.add('active');
        });
      });

      $all('#recentMetricButtons button').forEach((button) => {
        button.addEventListener('click', () => {
          $all('#recentMetricButtons button').forEach((item) => item.classList.remove('active'));
          button.classList.add('active');
          state.recentMetric = button.dataset.metric;
          renderRecentBars();
        });
      });

      $('#videoSearch').addEventListener('input', (event) => {
        state.videoSearch = event.target.value;
        updateVideoTable();
      });

      $('#videoSort').addEventListener('change', (event) => {
        state.videoSort = event.target.value;
        updateVideoTable();
      });
    }

    function init() {
      setImages();
      renderHeader();
      renderKpis();
      renderCallouts();
      renderRecentBars();
      renderMonthlyBars();
      renderVideoBars();
      renderReportingBars();
      renderProgress('earlyYpp', DATA.ypp.earlyAccess);
      renderProgress('fullYpp', DATA.ypp.fullAds);
      renderCharacters();
      renderSources();
      updateVideoTable();
      wireInteractions();
    }

    init();
  </script>
</body>
</html>`;

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(outputFile, html, 'utf8');

console.log(`Dashboard generado: ${outputFile}`);
