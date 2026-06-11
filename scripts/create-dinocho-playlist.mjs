import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { google } from 'googleapis';
import {
  findClientSecretPath,
  parseArgs,
  readJson,
  resolveFromRoot,
  tokenPath
} from './config.mjs';

const args = parseArgs();
const title = args.title || 'Solo Dinocho';
const description = args.description ||
  'Todas las canciones, cuentos y aventuras de Dinocho en Padres en Acción.';
const privacyStatus = args.privacy || 'public';
const outputPath = resolveFromRoot(args.output || 'Canal/02_bitacora/youtube_api/dinocho_playlist.json');
const keyfilePath = findClientSecretPath(args.credentials);
const tokenFile = tokenPath(args.token);
const EXCLUDED_VIDEO_IDS = new Set([
  // Generic dinosaur video, not a Dinocho-branded episode.
  'sSetneZmegg'
]);

if (!keyfilePath) {
  throw new Error('No encontre el client_secret JSON. Usa --credentials <ruta> o GOOGLE_CLIENT_SECRET_PATH.');
}

if (!existsSync(tokenFile)) {
  throw new Error(`No encontre token OAuth en ${tokenFile}. Primero ejecuta npm run youtube:auth.`);
}

const auth = await buildAuthClient(keyfilePath, tokenFile);
const youtube = google.youtube({ version: 'v3', auth });

const channel = await getMineChannel();
const uploadsPlaylistId = channel.contentDetails?.relatedPlaylists?.uploads;

if (!uploadsPlaylistId) {
  throw new Error('No pude resolver la playlist de subidas del canal.');
}

const existing = await findExistingPlaylist(title);
const playlist = existing || await createPlaylist();
const channelVideos = await listUploadVideos(uploadsPlaylistId);
const localRecentVideos = await readLocalRecentVideos();
const videos = uniqueVideos([...channelVideos, ...localRecentVideos])
  .filter(isDinochoVideo)
  .sort(sortDinochoVideos);
const alreadyInPlaylist = await listPlaylistVideoIds(playlist.id);
const added = [];
const skipped = [];

for (const video of videos) {
  if (alreadyInPlaylist.has(video.id)) {
    skipped.push({ ...video, reason: 'already_in_playlist' });
    continue;
  }

  await youtube.playlistItems.insert({
    part: ['snippet'],
    requestBody: {
      snippet: {
        playlistId: playlist.id,
        resourceId: {
          kind: 'youtube#video',
          videoId: video.id
        }
      }
    }
  });

  alreadyInPlaylist.add(video.id);
  added.push(video);
  console.log(`Agregado: ${video.title} (${video.id})`);
}

const report = {
  generatedAt: new Date().toISOString(),
  channel: {
    id: channel.id,
    title: channel.snippet?.title
  },
  playlist: {
    id: playlist.id,
    title,
    url: `https://www.youtube.com/playlist?list=${playlist.id}`,
    privacyStatus,
    existedBefore: Boolean(existing)
  },
  selectedCount: videos.length,
  addedCount: added.length,
  skippedCount: skipped.length,
  videos,
  added,
  skipped
};

await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, JSON.stringify(report, null, 2), 'utf8');

console.log(`Playlist: ${report.playlist.url}`);
console.log(`Videos seleccionados: ${videos.length}`);
console.log(`Agregados ahora: ${added.length}`);
console.log(`Ya estaban: ${skipped.length}`);
console.log(`Reporte: ${outputPath}`);

async function buildAuthClient(credentialsPath, storedTokenPath) {
  const credentials = await readJson(credentialsPath);
  const clientConfig = credentials.installed || credentials.web;

  if (!clientConfig) {
    throw new Error('El client_secret JSON no tiene bloque installed ni web.');
  }

  const redirectUri = clientConfig.redirect_uris?.[0] || 'http://localhost';
  const oauth2Client = new google.auth.OAuth2(
    clientConfig.client_id,
    clientConfig.client_secret,
    redirectUri
  );

  oauth2Client.setCredentials(await readJson(storedTokenPath));
  return oauth2Client;
}

async function getMineChannel() {
  const response = await youtube.channels.list({
    part: ['snippet', 'contentDetails'],
    mine: true,
    maxResults: 1
  });

  const channel = response.data.items?.[0];
  if (!channel) {
    throw new Error('No pude leer el canal autenticado.');
  }

  return channel;
}

async function findExistingPlaylist(playlistTitle) {
  let pageToken;
  do {
    const response = await youtube.playlists.list({
      part: ['snippet', 'status'],
      mine: true,
      maxResults: 50,
      pageToken
    });

    const match = response.data.items?.find((item) =>
      normalize(item.snippet?.title) === normalize(playlistTitle)
    );

    if (match) {
      return match;
    }

    pageToken = response.data.nextPageToken;
  } while (pageToken);

  return null;
}

async function createPlaylist() {
  const response = await youtube.playlists.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: {
        title,
        description
      },
      status: {
        privacyStatus
      }
    }
  });

  console.log(`Playlist creada: ${title}`);
  return response.data;
}

async function listUploadVideos(playlistId) {
  const uploadItems = [];
  let pageToken;

  do {
    const response = await youtube.playlistItems.list({
      part: ['snippet', 'contentDetails'],
      playlistId,
      maxResults: 50,
      pageToken
    });

    for (const item of response.data.items || []) {
      const videoId = item.contentDetails?.videoId || item.snippet?.resourceId?.videoId;
      if (!videoId) continue;
      uploadItems.push({
        id: videoId,
        title: item.snippet?.title || '',
        description: item.snippet?.description || '',
        publishedAt: item.contentDetails?.videoPublishedAt || item.snippet?.publishedAt || '',
        source: 'uploads'
      });
    }

    pageToken = response.data.nextPageToken;
  } while (pageToken);

  const enriched = [];
  for (let index = 0; index < uploadItems.length; index += 50) {
    const ids = uploadItems.slice(index, index + 50).map((item) => item.id);
    const response = await youtube.videos.list({
      part: ['snippet', 'status', 'contentDetails'],
      id: ids.join(',')
    });
    const byId = new Map((response.data.items || []).map((item) => [item.id, item]));
    for (const item of uploadItems.slice(index, index + 50)) {
      const video = byId.get(item.id);
      enriched.push({
        ...item,
        title: video?.snippet?.title || item.title,
        description: video?.snippet?.description || item.description,
        tags: video?.snippet?.tags || [],
        privacyStatus: video?.status?.privacyStatus,
        duration: video?.contentDetails?.duration
      });
    }
  }

  return enriched;
}

async function listPlaylistVideoIds(playlistId) {
  const ids = new Set();
  let pageToken;

  do {
    const response = await youtube.playlistItems.list({
      part: ['contentDetails'],
      playlistId,
      maxResults: 50,
      pageToken
    });

    for (const item of response.data.items || []) {
      const videoId = item.contentDetails?.videoId;
      if (videoId) ids.add(videoId);
    }

    pageToken = response.data.nextPageToken;
  } while (pageToken);

  return ids;
}

async function readLocalRecentVideos() {
  const candidates = [
    ['2jDHc_et6TQ', 'Dinocho Apaga la Pantalla | Canción Infantil sobre Tiempo de Pantallas'],
    ['zG9oRkieENg', 'Dinocho Va a la Escuela | Canción Infantil para el Primer Día de Escuela'],
    ['YYj871e9e70', 'Dinocho Tiene Miedo a la Oscuridad | Cancion Infantil para Dormir'],
    ['jhNBbthpf9U', 'Respira con Dinocho: uno, dos, tres #Shorts'],
    ['EdHKT1_PqVo', 'La noche tambien puede ser amiga #Shorts'],
    ['WQ3hkF_LjiU', 'Aprender a Compartir con Dinocho | Cancion Infantil de Turnos para Ninos'],
    ['490gJ8nRMxs', 'Tu turno, mi turno | Cancion Infantil para Compartir #Shorts'],
    ['fITqVZc4xLs', 'Cuando compartir cuesta | Dinocho Aprende a Compartir #Shorts']
  ];

  const response = await youtube.videos.list({
    part: ['snippet', 'status', 'contentDetails'],
    id: candidates.map(([id]) => id).join(',')
  });
  const byId = new Map((response.data.items || []).map((item) => [item.id, item]));

  return candidates.map(([id, fallbackTitle]) => {
    const video = byId.get(id);
    return {
      id,
      title: video?.snippet?.title || fallbackTitle,
      description: video?.snippet?.description || '',
      tags: video?.snippet?.tags || ['dinocho'],
      publishedAt: video?.snippet?.publishedAt || '',
      privacyStatus: video?.status?.privacyStatus,
      duration: video?.contentDetails?.duration,
      source: video ? 'local_verified' : 'local_fallback'
    };
  });
}

function uniqueVideos(items) {
  const byId = new Map();
  for (const item of items) {
    if (!item.id || byId.has(item.id)) continue;
    byId.set(item.id, item);
  }
  return [...byId.values()];
}

function isDinochoVideo(video) {
  if (EXCLUDED_VIDEO_IDS.has(video.id)) {
    return false;
  }

  const durationSeconds = parseIsoDuration(video.duration);
  if (/#\s*shorts?\b/i.test(video.title || '') || (durationSeconds > 0 && durationSeconds < 120)) {
    return false;
  }

  const haystack = [
    video.title,
    video.description,
    ...(video.tags || [])
  ].join(' ');

  return /\bdinocho\b/i.test(haystack);
}

function parseIsoDuration(isoDuration = '') {
  const match = isoDuration.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  return Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0);
}

function sortDinochoVideos(a, b) {
  const aTitle = normalize(a.title);
  const bTitle = normalize(b.title);
  const priority = [
    'dinocho apaga la pantalla',
    'dinocho va a la escuela',
    'aprender a compartir con dinocho',
    'dinocho tiene miedo',
    'respira con dinocho'
  ];
  const aPriority = priority.findIndex((item) => aTitle.includes(item));
  const bPriority = priority.findIndex((item) => bTitle.includes(item));

  if (aPriority !== -1 || bPriority !== -1) {
    return (aPriority === -1 ? 999 : aPriority) - (bPriority === -1 ? 999 : bPriority);
  }

  return (b.publishedAt || '').localeCompare(a.publishedAt || '');
}

function normalize(value = '') {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .trim();
}
