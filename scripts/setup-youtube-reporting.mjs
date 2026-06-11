import { existsSync } from 'node:fs';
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

const wantedJobs = [
  { reportTypeId: 'channel_basic_a3', name: 'Padres en Accion - channel basic' },
  { reportTypeId: 'channel_combined_a3', name: 'Padres en Accion - channel combined' },
  { reportTypeId: 'channel_reach_basic_a1', name: 'Padres en Accion - reach basic' },
  { reportTypeId: 'channel_traffic_source_a3', name: 'Padres en Accion - traffic sources' }
];

if (!keyfilePath) {
  throw new Error('No encontre client_secret JSON. Usa --credentials <ruta> o GOOGLE_CLIENT_SECRET_PATH.');
}

if (!existsSync(tokenFile)) {
  throw new Error(`No encontre token OAuth en ${tokenFile}. Primero ejecuta npm run youtube:auth.`);
}

const auth = await buildAuthClient(keyfilePath, tokenFile);
const reporting = google.youtubereporting({ version: 'v1', auth });
const reportTypesResponse = await reporting.reportTypes.list();
const available = new Set((reportTypesResponse.data.reportTypes || []).map((type) => type.id));
const existingJobsResponse = await reporting.jobs.list();
const existingJobs = existingJobsResponse.data.jobs || [];
const existingByReportType = new Map(existingJobs.map((job) => [job.reportTypeId, job]));
const results = [];

for (const jobSpec of wantedJobs) {
  if (!available.has(jobSpec.reportTypeId)) {
    results.push({ ...jobSpec, status: 'missing-report-type' });
    continue;
  }

  const existing = existingByReportType.get(jobSpec.reportTypeId);
  if (existing) {
    results.push({ ...jobSpec, status: 'exists', job: existing });
    continue;
  }

  const response = await reporting.jobs.create({
    requestBody: {
      reportTypeId: jobSpec.reportTypeId,
      name: jobSpec.name
    }
  });

  results.push({ ...jobSpec, status: 'created', job: response.data });
}

const finalJobs = (await reporting.jobs.list()).data.jobs || [];
await mkdir(outDir, { recursive: true });
await writeFile(
  path.join(outDir, 'youtube_reporting_jobs.json'),
  `${JSON.stringify({ fetchedAt: new Date().toISOString(), results, jobs: finalJobs }, null, 2)}\n`,
  'utf8'
);

console.log(JSON.stringify({ results, jobCount: finalJobs.length, output: path.join(outDir, 'youtube_reporting_jobs.json') }, null, 2));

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
