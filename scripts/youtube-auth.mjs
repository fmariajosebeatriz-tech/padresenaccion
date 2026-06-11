import { readFile, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { randomBytes } from 'node:crypto';
import { spawn } from 'node:child_process';
import { google } from 'googleapis';
import { ensureDir, findClientSecretPath, parseArgs, tokenPath } from './config.mjs';

process.on('uncaughtException', handleFatalError);
process.on('unhandledRejection', handleFatalError);

const args = parseArgs();
const keyfilePath = findClientSecretPath(args.credentials);

if (!keyfilePath) {
  throw new Error('No encontre el client_secret JSON. Usa --credentials <ruta> o GOOGLE_CLIENT_SECRET_PATH.');
}

const tokenFile = tokenPath(args.token);
const credentials = JSON.parse(await readFile(keyfilePath, 'utf8'));
const clientConfig = credentials.installed || credentials.web;

if (!clientConfig) {
  throw new Error('El client_secret JSON no tiene bloque installed ni web.');
}

const { server, redirectUri, codePromise } = await createCodeServer();
const oauth2Client = new google.auth.OAuth2(
  clientConfig.client_id,
  clientConfig.client_secret,
  redirectUri
);
const state = randomBytes(16).toString('hex');
const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  prompt: 'consent',
  scope: [
    'https://www.googleapis.com/auth/youtube.readonly',
    'https://www.googleapis.com/auth/youtube.upload',
    'https://www.googleapis.com/auth/youtube.force-ssl',
    'https://www.googleapis.com/auth/yt-analytics.readonly'
  ],
  state
});

console.log(`Abriendo autorizacion con Google usando ${path.basename(keyfilePath)}`);
console.log('Si el navegador no se abre solo, pega esta URL en Edge o Chrome:');
console.log(authUrl);

openBrowser(authUrl);

const { code, state: returnedState } = await codePromise;

if (returnedState !== state) {
  server.close();
  throw new Error('El estado OAuth no coincide. Vuelve a ejecutar npm run youtube:auth.');
}

const { tokens } = await oauth2Client.getToken(code);

await ensureDir(path.dirname(tokenFile));
await writeFile(tokenFile, JSON.stringify(tokens, null, 2), 'utf8');

server.close();
console.log(`Token guardado en ${tokenFile}`);

async function createCodeServer() {
  let resolveCode;
  let rejectCode;

  const codePromise = new Promise((resolve, reject) => {
    resolveCode = resolve;
    rejectCode = reject;
  });

  const server = createServer((request, response) => {
    const host = request.headers.host || '127.0.0.1';
    const requestUrl = new URL(request.url || '/', `http://${host}`);

    if (requestUrl.pathname !== '/oauth2callback') {
      response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('Ruta OAuth no encontrada.');
      return;
    }

    const error = requestUrl.searchParams.get('error');

    if (error) {
      response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
      response.end(`Google rechazo la autorizacion: ${error}`);
      rejectCode(new Error(`Google rechazo la autorizacion: ${error}`));
      return;
    }

    const code = requestUrl.searchParams.get('code');

    if (!code) {
      response.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
      response.end('No llego codigo OAuth.');
      rejectCode(new Error('No llego codigo OAuth.'));
      return;
    }

    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
    response.end('<h1>Autorizacion completa</h1><p>Ya podes volver a Codex.</p>');
    resolveCode({ code, state: requestUrl.searchParams.get('state') });
  });

  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));

  const address = server.address();
  return {
    server,
    redirectUri: `http://127.0.0.1:${address.port}/oauth2callback`,
    codePromise
  };
}

function openBrowser(url) {
  const command = process.platform === 'win32'
    ? ['powershell.exe', ['-NoProfile', '-Command', 'Start-Process', '-FilePath', url]]
    : process.platform === 'darwin'
      ? ['open', [url]]
      : ['xdg-open', [url]];

  const child = spawn(command[0], command[1], {
    detached: true,
    stdio: 'ignore'
  });

  child.unref();
}

function handleFatalError(error) {
  console.error(`Error: ${error.message || error}`);
  process.exit(1);
}
