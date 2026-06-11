import { createReadStream, existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { google } from 'googleapis';
import { findClientSecretPath, parseArgs, readJson, tokenPath } from './config.mjs';

process.on('uncaughtException', handleFatalError);
process.on('unhandledRejection', handleFatalError);

const args = parseArgs();
const configPath = path.resolve(args.config || 'Canal/01_branding/youtube_profile_config.json');
const apply = Boolean(args.apply);
const outDir = path.resolve(args['out-dir'] || 'Canal/02_bitacora/youtube_api');
const keyfilePath = findClientSecretPath(args.credentials);
const tokenFile = tokenPath(args.token);

if (!existsSync(configPath)) {
  throw new Error(`No encontre config: ${configPath}`);
}

if (!keyfilePath) {
  throw new Error('No encontre client_secret JSON. Usa --credentials <ruta> o GOOGLE_CLIENT_SECRET_PATH.');
}

if (!existsSync(tokenFile)) {
  throw new Error(`No encontre token OAuth en ${tokenFile}. Primero ejecuta npm run youtube:auth.`);
}

const profileConfig = await readJson(configPath);
const auth = await buildAuthClient(keyfilePath, tokenFile);
const youtube = google.youtube({ version: 'v3', auth });
const current = await getCurrentChannel(youtube);
const requestBody = await buildRequestBody(youtube, current, profileConfig, apply);
const snapshot = {
  fetchedAt: new Date().toISOString(),
  mode: apply ? 'apply' : 'dry-run',
  channelId: current.id,
  before: current.brandingSettings,
  requestBody
};

await mkdir(outDir, { recursive: true });
await writeFile(path.join(outDir, 'youtube_profile_update_preview.json'), `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');

if (!apply) {
  console.log('Dry-run listo. No se modifico el canal.');
  console.log(`Preview: ${path.join(outDir, 'youtube_profile_update_preview.json')}`);
  process.exit(0);
}

const response = await youtube.channels.update({
  part: ['brandingSettings'],
  requestBody
});

await writeFile(
  path.join(outDir, 'youtube_profile_update_applied.json'),
  `${JSON.stringify({ appliedAt: new Date().toISOString(), response: response.data }, null, 2)}\n`,
  'utf8'
);

console.log('Perfil del canal actualizado por API.');
console.log(`Backup/preview: ${path.join(outDir, 'youtube_profile_update_preview.json')}`);
console.log(`Resultado: ${path.join(outDir, 'youtube_profile_update_applied.json')}`);

async function getCurrentChannel(youtube) {
  const response = await youtube.channels.list({
    part: ['brandingSettings'],
    mine: true
  });
  const channel = response.data.items?.[0];
  if (!channel) {
    throw new Error('No encontre canal autenticado.');
  }
  return channel;
}

async function buildRequestBody(youtube, current, config, shouldUploadBanner) {
  const channelBranding = current.brandingSettings?.channel || {};
  const imageBranding = current.brandingSettings?.image || {};
  const requestBody = {
    id: current.id,
    brandingSettings: {
      channel: {
        ...channelBranding,
        title: config.title || channelBranding.title,
        description: config.description || channelBranding.description,
        keywords: Array.isArray(config.keywords) ? config.keywords.map((keyword) => `"${keyword}"`).join(' ') : channelBranding.keywords,
        country: config.country || channelBranding.country
      },
      image: {
        ...imageBranding
      }
    }
  };

  if (config.bannerImagePath) {
    const bannerPath = path.resolve(config.bannerImagePath);
    if (!existsSync(bannerPath)) {
      throw new Error(`No encontre bannerImagePath: ${bannerPath}`);
    }

    if (shouldUploadBanner) {
      const bannerResponse = await youtube.channelBanners.insert({
        media: {
          body: createReadStream(bannerPath)
        }
      });
      requestBody.brandingSettings.image.bannerExternalUrl = bannerResponse.data.url;
    } else {
      requestBody.brandingSettings.image.pendingBannerImagePath = bannerPath;
      requestBody.brandingSettings.image.note = 'En --apply se subira con channelBanners.insert y se usara la URL resultante.';
    }
  }

  return requestBody;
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

function handleFatalError(error) {
  console.error(`Error: ${error.message || error}`);
  process.exit(1);
}
