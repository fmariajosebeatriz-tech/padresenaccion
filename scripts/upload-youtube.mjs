import { existsSync, createReadStream } from 'node:fs';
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
const { config, projectDir } = await loadProject(args.project);
const metadataConfig = args.metadata ? await readJson(projectPath(projectDir, args.metadata)) : null;
const uploadConfig = metadataConfig
  ? {
      ...config,
      ...metadataConfig
    }
  : config;
const outputPath = metadataConfig?.output || uploadConfig.finalOutput || uploadConfig.output || 'render/video.mp4';
const videoPath = path.resolve(projectDir, args.file || outputPath);
const thumbnailPath = uploadConfig.thumbnail ? projectPath(projectDir, uploadConfig.thumbnail) : null;
const keyfilePath = findClientSecretPath(args.credentials);
const tokenFile = tokenPath(args.token);

if (!existsSync(videoPath) && !args['dry-run']) {
  throw new Error(`No encontre el video final: ${videoPath}. Primero ejecuta npm run render:dinocho.`);
}

if (!keyfilePath) {
  throw new Error('No encontre el client_secret JSON. Usa --credentials <ruta> o GOOGLE_CLIENT_SECRET_PATH.');
}

if (!existsSync(tokenFile) && !args['dry-run']) {
  throw new Error(`No encontre token OAuth en ${tokenFile}. Primero ejecuta npm run youtube:auth.`);
}

const requestBody = {
  snippet: {
    title: uploadConfig.title,
    description: uploadConfig.description,
    tags: uploadConfig.tags || [],
    categoryId: uploadConfig.categoryId || '1',
    defaultLanguage: uploadConfig.language || 'es',
    defaultAudioLanguage: uploadConfig.language || 'es'
  },
  status: {
    privacyStatus: uploadConfig.privacyStatus || 'private',
    selfDeclaredMadeForKids: Boolean(uploadConfig.madeForKids)
  }
};

if (args['dry-run']) {
  console.log(JSON.stringify({
    videoPath,
    videoExists: existsSync(videoPath),
    thumbnailPath,
    thumbnailExists: thumbnailPath ? existsSync(thumbnailPath) : false,
    requestBody
  }, null, 2));
  process.exit(0);
}

const auth = await buildAuthClient(keyfilePath, tokenFile);
const youtube = google.youtube({ version: 'v3', auth });

console.log(`Subiendo video: ${videoPath}`);
console.log(`Titulo: ${requestBody.snippet.title}`);
console.log(`Privacidad: ${requestBody.status.privacyStatus}`);

const uploadResponse = await youtube.videos.insert(
  {
    part: ['snippet', 'status'],
    requestBody,
    media: {
      body: createReadStream(videoPath)
    }
  },
  {
    onUploadProgress: (event) => {
      if (event.bytesRead) {
        process.stdout.write(`\rSubidos ${formatBytes(event.bytesRead)}`);
      }
    }
  }
);

process.stdout.write('\n');

const videoId = uploadResponse.data.id;

console.log(`Video creado: https://www.youtube.com/watch?v=${videoId}`);

if (thumbnailPath && existsSync(thumbnailPath)) {
  try {
    await youtube.thumbnails.set({
      videoId,
      media: {
        body: createReadStream(thumbnailPath)
      }
    });
    console.log(`Miniatura subida: ${thumbnailPath}`);
  } catch (error) {
    console.warn(`El video subio, pero YouTube rechazo la miniatura: ${error.message}`);
  }
}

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

function formatBytes(bytes) {
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function handleFatalError(error) {
  console.error(`Error: ${error.message || error}`);
  process.exit(1);
}
