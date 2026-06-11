import { existsSync } from 'node:fs';
import path from 'node:path';
import { google } from 'googleapis';
import {
  findClientSecretPath,
  loadProject,
  parseArgs,
  projectPath,
  readJson,
  tokenPath
} from './config.mjs';

process.on('uncaughtException', handleFatalError);
process.on('unhandledRejection', handleFatalError);

const args = parseArgs();

if (args.help || !args['video-id']) {
  console.log('Uso: node scripts/update-youtube-video-metadata.mjs --project <carpeta> --metadata <json> --video-id <id> [--credentials <json>] [--dry-run]');
  process.exit(args.help ? 0 : 1);
}

const { projectDir } = await loadProject(args.project);
const metadata = await readJson(projectPath(projectDir, args.metadata || 'video.config.json'));
const videoId = String(args['video-id']);
const keyfilePath = findClientSecretPath(args.credentials);
const tokenFile = tokenPath(args.token);

if (!keyfilePath) {
  throw new Error('No encontre el client_secret JSON. Usa --credentials <ruta> o GOOGLE_CLIENT_SECRET_PATH.');
}

if (!existsSync(tokenFile) && !args['dry-run']) {
  throw new Error(`No encontre token OAuth en ${tokenFile}. Primero ejecuta npm run youtube:auth.`);
}

const snippetRequestBody = {
  id: videoId,
  snippet: {
    title: metadata.title,
    description: metadata.description,
    tags: metadata.tags || [],
    categoryId: metadata.categoryId || '27',
    defaultLanguage: metadata.language || 'es',
    defaultAudioLanguage: metadata.language || 'es'
  }
};

if (args['dry-run']) {
  console.log(JSON.stringify({
    videoId,
    tagCount: snippetRequestBody.snippet.tags.length,
    tagChars: snippetRequestBody.snippet.tags.join(',').length,
    requestBody: snippetRequestBody
  }, null, 2));
  process.exit(0);
}

const auth = await buildAuthClient(keyfilePath, tokenFile);
const youtube = google.youtube({ version: 'v3', auth });

console.log(`Actualizando metadata de YouTube: https://www.youtube.com/watch?v=${videoId}`);
console.log(`Titulo: ${snippetRequestBody.snippet.title}`);
console.log(`Etiquetas: ${snippetRequestBody.snippet.tags.length} (${snippetRequestBody.snippet.tags.join(',').length} caracteres)`);

await youtube.videos.update({
  part: ['snippet'],
  requestBody: snippetRequestBody
});

console.log('Metadata actualizada.');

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

function handleFatalError(error) {
  console.error(`Error: ${error.message || error}`);
  process.exit(1);
}
