import { existsSync, readFileSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { google } from 'googleapis';
import { findClientSecretPath, parseArgs, readJson, tokenPath } from './config.mjs';

process.on('uncaughtException', handleFatalError);
process.on('unhandledRejection', handleFatalError);

const args = parseArgs();
const keyfilePath = findClientSecretPath(args.credentials);
const tokenFile = tokenPath(args.token);
const outDir = path.resolve(args['out-dir'] || 'Canal/02_bitacora/youtube_api');

if (!keyfilePath) {
  throw new Error('No encontre client_secret JSON. Usa --credentials <ruta> o GOOGLE_CLIENT_SECRET_PATH.');
}

if (!existsSync(tokenFile)) {
  throw new Error(`No encontre token OAuth en ${tokenFile}. Primero ejecuta npm run youtube:auth.`);
}

const auth = await buildAuthClient(keyfilePath, tokenFile);
const youtube = google.youtube({ version: 'v3', auth });

const snapshot = await fetchDataApiSnapshot(youtube);
await mkdir(outDir, { recursive: true });
await writeFile(path.join(outDir, 'youtube_data_snapshot.json'), `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
await writeFile(path.join(outDir, 'youtube_data_resumen.md'), buildMarkdown(snapshot), 'utf8');
await writeFile(path.join(outDir, 'youtube_data_videos.csv'), buildCsv(snapshot.videos), 'utf8');

console.log(`Canal: ${snapshot.channel.title}`);
console.log(`Videos leidos: ${snapshot.videos.length}`);
console.log(`Vistas totales canal: ${snapshot.channel.statistics.viewCount ?? 'Dato faltante'}`);
console.log(`Suscriptores: ${snapshot.channel.statistics.subscriberCount ?? 'Dato faltante'}`);
console.log(`Salida: ${outDir}`);

if (args.analytics) {
  await tryAnalytics(auth, outDir);
}

async function fetchDataApiSnapshot(youtube) {
  const channelRes = await youtube.channels.list({
    part: ['snippet', 'statistics', 'contentDetails', 'status'],
    mine: true
  });
  const channel = channelRes.data.items?.[0];

  if (!channel) {
    throw new Error('No encontre canal para este token.');
  }

  const uploadsPlaylistId = channel.contentDetails?.relatedPlaylists?.uploads;
  const playlistItems = await listAllPlaylistItems(youtube, uploadsPlaylistId);
  const videoIds = playlistItems.map((item) => item.contentDetails?.videoId).filter(Boolean);
  const videos = [];

  for (let index = 0; index < videoIds.length; index += 50) {
    const chunk = videoIds.slice(index, index + 50);
    const response = await youtube.videos.list({
      part: ['snippet', 'statistics', 'contentDetails', 'status'],
      id: chunk
    });
    videos.push(...(response.data.items || []));
  }

  return {
    fetchedAt: new Date().toISOString(),
    channel: simplifyChannel(channel),
    videos: videos.map(simplifyVideo)
  };
}

async function tryAnalytics(auth, outputDir) {
  const analytics = google.youtubeAnalytics({ version: 'v2', auth });
  const endDate = new Date().toISOString().slice(0, 10);
  const startDate = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  try {
    const summary = await analytics.reports.query({
      ids: 'channel==MINE',
      startDate,
      endDate,
      metrics: 'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,likes,comments,shares',
      dimensions: 'day',
      sort: 'day'
    });

    const topVideos = await analytics.reports.query({
      ids: 'channel==MINE',
      startDate,
      endDate,
      metrics: 'views,estimatedMinutesWatched,averageViewDuration,averageViewPercentage,subscribersGained,likes,comments,shares',
      dimensions: 'video',
      sort: '-views',
      maxResults: 50
    });

    const analyticsPayload = { fetchedAt: new Date().toISOString(), startDate, endDate, summary: summary.data, topVideos: topVideos.data };
    await writeFile(
      path.join(outputDir, 'youtube_analytics_snapshot.json'),
      `${JSON.stringify(analyticsPayload, null, 2)}\n`,
      'utf8'
    );
    await writeFile(
      path.join(outputDir, 'youtube_analytics_resumen.md'),
      buildAnalyticsMarkdown(analyticsPayload, snapshotVideoTitleMap(outputDir)),
      'utf8'
    );
    await writeFile(
      path.join(outputDir, 'youtube_analytics_top_videos.csv'),
      buildAnalyticsCsv(analyticsPayload, snapshotVideoTitleMap(outputDir)),
      'utf8'
    );
    console.log('Analytics: OK');
  } catch (error) {
    const payload = {
      fetchedAt: new Date().toISOString(),
      ok: false,
      message: error.message,
      code: error.code,
      hint: 'Relanzar OAuth con https://www.googleapis.com/auth/yt-analytics.readonly para CTR, retencion, impresiones y watch time.'
    };
    await writeFile(path.join(outputDir, 'youtube_analytics_error.json'), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
    console.warn(`Analytics no disponible: ${error.message}`);
  }
}

function snapshotVideoTitleMap(outputDir) {
  try {
    const snapshot = JSON.parse(readFileSync(path.join(outputDir, 'youtube_data_snapshot.json'), 'utf8'));
    return new Map((snapshot.videos || []).map((video) => [video.id, video.title]));
  } catch {
    return new Map();
  }
}

function buildAnalyticsMarkdown(payload, titleById) {
  const headers = (payload.topVideos.columnHeaders || []).map((header) => header.name);
  const rows = payload.topVideos.rows || [];
  const index = Object.fromEntries(headers.map((header, headerIndex) => [header, headerIndex]));
  const lines = [
    '# Snapshot YouTube Analytics API',
    '',
    `Fecha: ${payload.fetchedAt}`,
    `Periodo: ${payload.startDate} a ${payload.endDate}`,
    '',
    '## Top videos por vistas',
    '',
    '| # | Video | Vistas | Watch time min | Duracion media | Retencion % | Subs | Likes | Shares | URL |',
    '|---:|---|---:|---:|---:|---:|---:|---:|---:|---|'
  ];

  rows.forEach((row, rowIndex) => {
    const videoId = row[index.video];
    lines.push([
      `| ${rowIndex + 1}`,
      escapeMd(titleById.get(videoId) || videoId),
      row[index.views] ?? '',
      row[index.estimatedMinutesWatched] ?? '',
      formatDuration(row[index.averageViewDuration]),
      formatPercent(row[index.averageViewPercentage]),
      row[index.subscribersGained] ?? '',
      row[index.likes] ?? '',
      row[index.shares] ?? '',
      `https://www.youtube.com/watch?v=${videoId} |`
    ].join(' | '));
  });

  lines.push('');
  return lines.join('\n');
}

function buildAnalyticsCsv(payload, titleById) {
  const headers = (payload.topVideos.columnHeaders || []).map((header) => header.name);
  const index = Object.fromEntries(headers.map((header, headerIndex) => [header, headerIndex]));
  const rows = [['videoId', 'url', 'title', 'views', 'estimatedMinutesWatched', 'averageViewDurationSeconds', 'averageViewPercentage', 'subscribersGained', 'likes', 'comments', 'shares']];

  for (const row of payload.topVideos.rows || []) {
    const videoId = row[index.video];
    rows.push([
      videoId,
      `https://www.youtube.com/watch?v=${videoId}`,
      titleById.get(videoId) || '',
      row[index.views] ?? '',
      row[index.estimatedMinutesWatched] ?? '',
      row[index.averageViewDuration] ?? '',
      row[index.averageViewPercentage] ?? '',
      row[index.subscribersGained] ?? '',
      row[index.likes] ?? '',
      row[index.comments] ?? '',
      row[index.shares] ?? ''
    ]);
  }

  return `${rows.map((row) => row.map(csvCell).join(',')).join('\n')}\n`;
}

function formatDuration(seconds) {
  const value = Number(seconds || 0);
  const minutes = Math.floor(value / 60);
  const rest = Math.round(value % 60);
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}

function formatPercent(value) {
  return Number.isFinite(Number(value)) ? Number(value).toFixed(1) : '';
}

async function listAllPlaylistItems(youtube, playlistId) {
  const items = [];
  let pageToken;

  do {
    const response = await youtube.playlistItems.list({
      part: ['snippet', 'contentDetails'],
      playlistId,
      maxResults: 50,
      pageToken
    });
    items.push(...(response.data.items || []));
    pageToken = response.data.nextPageToken;
  } while (pageToken);

  return items;
}

async function buildAuthClient(credentialsPath, storedTokenPath) {
  const credentials = await readJson(credentialsPath);
  const clientConfig = credentials.installed || credentials.web;

  if (!clientConfig) {
    throw new Error('El client_secret JSON no tiene bloque installed ni web.');
  }

  const redirectUri = clientConfig.redirect_uris?.[0] || 'http://localhost';
  const oauth2Client = new google.auth.OAuth2(clientConfig.client_id, clientConfig.client_secret, redirectUri);
  oauth2Client.setCredentials(await readJson(storedTokenPath));
  return oauth2Client;
}

function simplifyChannel(channel) {
  return {
    id: channel.id,
    title: channel.snippet?.title,
    description: channel.snippet?.description,
    customUrl: channel.snippet?.customUrl,
    publishedAt: channel.snippet?.publishedAt,
    country: channel.snippet?.country,
    privacyStatus: channel.status?.privacyStatus,
    madeForKids: channel.status?.madeForKids,
    selfDeclaredMadeForKids: channel.status?.selfDeclaredMadeForKids,
    statistics: toNumbers(channel.statistics || {})
  };
}

function simplifyVideo(video) {
  return {
    id: video.id,
    url: `https://www.youtube.com/watch?v=${video.id}`,
    title: video.snippet?.title,
    publishedAt: video.snippet?.publishedAt,
    tags: video.snippet?.tags || [],
    categoryId: video.snippet?.categoryId,
    duration: video.contentDetails?.duration,
    definition: video.contentDetails?.definition,
    caption: video.contentDetails?.caption,
    privacyStatus: video.status?.privacyStatus,
    uploadStatus: video.status?.uploadStatus,
    madeForKids: video.status?.madeForKids,
    selfDeclaredMadeForKids: video.status?.selfDeclaredMadeForKids,
    statistics: toNumbers(video.statistics || {})
  };
}

function toNumbers(stats) {
  return Object.fromEntries(Object.entries(stats).map(([key, value]) => [key, Number(value)]));
}

function buildMarkdown(snapshot) {
  const topVideos = [...snapshot.videos].sort((a, b) => (b.statistics.viewCount || 0) - (a.statistics.viewCount || 0));
  const lines = [
    '# Snapshot YouTube Data API',
    '',
    `Fecha: ${snapshot.fetchedAt}`,
    '',
    '## Canal',
    '',
    `- Titulo: ${snapshot.channel.title}`,
    `- ID: ${snapshot.channel.id}`,
    `- URL personalizada: ${snapshot.channel.customUrl || 'Dato faltante'}`,
    `- Publicado: ${snapshot.channel.publishedAt || 'Dato faltante'}`,
    `- Videos: ${snapshot.channel.statistics.videoCount ?? 'Dato faltante'}`,
    `- Vistas totales: ${snapshot.channel.statistics.viewCount ?? 'Dato faltante'}`,
    `- Suscriptores: ${snapshot.channel.statistics.subscriberCount ?? 'Dato faltante'}`,
    '',
    '## Top videos por vistas',
    '',
    '| # | Publicado | Estado | Titulo | Vistas | Likes | Comentarios | URL |',
    '|---:|---|---|---|---:|---:|---:|---|'
  ];

  topVideos.slice(0, 50).forEach((video, index) => {
    lines.push(`| ${index + 1} | ${video.publishedAt || 'Dato faltante'} | ${video.privacyStatus || 'Dato faltante'} | ${escapeMd(video.title || '')} | ${video.statistics.viewCount ?? 'Dato faltante'} | ${video.statistics.likeCount ?? 'Dato faltante'} | ${video.statistics.commentCount ?? 'Dato faltante'} | ${video.url} |`);
  });

  lines.push('', '## Todos los videos', '', '| Publicado | Estado | Titulo | Vistas | Likes | Comentarios | Duracion | URL |', '|---|---|---|---:|---:|---:|---|---|');
  for (const video of snapshot.videos) {
    lines.push(`| ${video.publishedAt || 'Dato faltante'} | ${video.privacyStatus || 'Dato faltante'} | ${escapeMd(video.title || '')} | ${video.statistics.viewCount ?? 'Dato faltante'} | ${video.statistics.likeCount ?? 'Dato faltante'} | ${video.statistics.commentCount ?? 'Dato faltante'} | ${video.duration || 'Dato faltante'} | ${video.url} |`);
  }

  lines.push('');
  return lines.join('\n');
}

function buildCsv(videos) {
  const rows = [['id', 'url', 'publishedAt', 'privacyStatus', 'title', 'duration', 'viewCount', 'likeCount', 'commentCount', 'madeForKids', 'categoryId']];
  for (const video of videos) {
    rows.push([
      video.id,
      video.url,
      video.publishedAt || '',
      video.privacyStatus || '',
      video.title || '',
      video.duration || '',
      video.statistics.viewCount ?? '',
      video.statistics.likeCount ?? '',
      video.statistics.commentCount ?? '',
      video.madeForKids ?? '',
      video.categoryId || ''
    ]);
  }
  return `${rows.map((row) => row.map(csvCell).join(',')).join('\n')}\n`;
}

function csvCell(value) {
  return `"${String(value ?? '').replace(/"/g, '""')}"`;
}

function escapeMd(value) {
  return String(value).replace(/\|/g, '\\|');
}

function handleFatalError(error) {
  console.error(`Error: ${error.message || error}`);
  process.exit(1);
}
