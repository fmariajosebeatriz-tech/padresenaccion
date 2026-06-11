import { createReadStream, existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { google } from 'googleapis';
import { findClientSecretPath, parseArgs, readJson, tokenPath } from './config.mjs';

process.on('uncaughtException', handleFatalError);
process.on('unhandledRejection', handleFatalError);

const args = parseArgs();
const videoId = args.videoId || args.video || args.id;
const thumbnailPath = path.resolve(args.thumbnail || args.file || '');
const keyfilePath = findClientSecretPath(args.credentials);
const tokenFile = tokenPath(args.token);
const logPath = path.resolve(args.log || 'Canal/02_bitacora/youtube_api/thumbnail_updates.json');

if (!videoId) {
  throw new Error('Falta --videoId <id>.');
}

if (!thumbnailPath || !existsSync(thumbnailPath)) {
  throw new Error(`No encontre la miniatura: ${thumbnailPath}`);
}

if (!keyfilePath) {
  throw new Error('No encontre el client_secret JSON. Usa --credentials <ruta> o GOOGLE_CLIENT_SECRET_PATH.');
}

if (!existsSync(tokenFile)) {
  throw new Error(`No encontre token OAuth en ${tokenFile}. Primero ejecuta npm run youtube:auth.`);
}

const auth = await buildAuthClient(keyfilePath, tokenFile);
const youtube = google.youtube({ version: 'v3', auth });

const response = await youtube.thumbnails.set({
  videoId,
  media: {
    body: createReadStream(thumbnailPath)
  }
});

const entry = {
  updatedAt: new Date().toISOString(),
  videoId,
  thumbnailPath,
  response: response.data
};

await appendLog(logPath, entry);

console.log(JSON.stringify({
  ok: true,
  videoId,
  url: `https://www.youtube.com/watch?v=${videoId}`,
  thumbnailPath,
  logPath
}, null, 2));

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

async function appendLog(filePath, entry) {
  await mkdir(path.dirname(filePath), { recursive: true });
  let entries = [];

  if (existsSync(filePath)) {
    try {
      entries = JSON.parse(await readFile(filePath, 'utf8'));
      if (!Array.isArray(entries)) entries = [];
    } catch {
      entries = [];
    }
  }

  entries.push(entry);
  await writeFile(filePath, `${JSON.stringify(entries, null, 2)}\n`, 'utf8');
}

function handleFatalError(error) {
  console.error(`Error: ${error.message || error}`);
  process.exit(1);
}
