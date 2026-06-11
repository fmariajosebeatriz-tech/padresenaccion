import { existsSync, createReadStream } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import http from 'node:http';
import path from 'node:path';
import {
  describeExpectedFormat,
  listVideoProjects,
  pickProjectVideoPath,
  projectSummary,
  relativeToRoot
} from './video-toolkit.mjs';
import { ensureDir, loadProject, parseArgs, projectPath, ROOT_DIR } from './config.mjs';

const args = parseArgs();
const port = Number(args.port || process.env.PADRES_STUDIO_PORT || 4177);
const host = String(args.host || '127.0.0.1');

if (args.help || args.h) {
  printUsage();
  process.exit(0);
}

const server = http.createServer(async (request, response) => {
  try {
    await route(request, response);
  } catch (error) {
    sendJson(response, 500, { error: error.message || String(error) });
  }
});

server.listen(port, host, () => {
  const url = `http://${host}:${port}`;
  console.log(`Padres Studio listo: ${url}`);
  if (args.open) {
    openBrowser(url);
  }
});

async function route(request, response) {
  const url = new URL(request.url, `http://${host}:${port}`);

  if (request.method === 'GET' && url.pathname === '/') {
    sendHtml(response, renderAppHtml());
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/projects') {
    sendJson(response, 200, await apiProjects());
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/project') {
    sendJson(response, 200, await apiProject(url.searchParams.get('project')));
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/project/save') {
    const payload = await readJsonBody(request);
    sendJson(response, 200, await apiSaveProject(payload));
    return;
  }

  if (request.method === 'GET' && url.pathname.startsWith('/file/')) {
    await serveProjectFile(response, decodeURIComponent(url.pathname.slice('/file/'.length)));
    return;
  }

  sendJson(response, 404, { error: 'Ruta no encontrada.' });
}

async function apiProjects() {
  const projects = await listVideoProjects();
  const summaries = [];
  for (const project of projects) {
    summaries.push(await projectSummary(project.project));
  }
  return { generatedAt: new Date().toISOString(), projects: summaries };
}

async function apiProject(projectArg) {
  const safeProject = assertProjectPath(projectArg);
  const { config, configPath, projectDir } = await loadProject(safeProject);
  const summary = await projectSummary(safeProject);
  const expected = describeExpectedFormat(config);
  const outputPath = pickProjectVideoPath(projectDir, config);
  const validations = validateConfig(config, projectDir);

  return {
    project: relativeToRoot(projectDir),
    configPath: relativeToRoot(configPath),
    config,
    summary,
    expected,
    outputPath: relativeToRoot(outputPath),
    outputExists: existsSync(outputPath),
    validations,
    commands: buildCommands(relativeToRoot(projectDir))
  };
}

async function apiSaveProject(payload) {
  const safeProject = assertProjectPath(payload.project);
  const { configPath, projectDir } = await loadProject(safeProject);
  const config = payload.config;

  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    throw new Error('Payload invalido: falta config object.');
  }

  const backupDir = path.join(projectDir, 'tmp', 'studio_backups');
  await mkdir(backupDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = path.join(backupDir, `video.config.${stamp}.json`);
  await writeFile(backupPath, await readFile(configPath, 'utf8'), 'utf8');
  await writeFile(configPath, `${JSON.stringify(config, null, 2)}\n`, 'utf8');

  return {
    ok: true,
    configPath: relativeToRoot(configPath),
    backupPath: relativeToRoot(backupPath),
    validations: validateConfig(config, projectDir)
  };
}

function assertProjectPath(projectArg) {
  if (!projectArg) {
    throw new Error('Falta project.');
  }

  const normalized = String(projectArg).replaceAll('\\', '/');
  if (!normalized.startsWith('Videos/')) {
    throw new Error('El proyecto debe estar debajo de Videos/.');
  }

  const resolved = path.resolve(ROOT_DIR, normalized);
  const videosRoot = path.resolve(ROOT_DIR, 'Videos');
  if (!resolved.startsWith(videosRoot)) {
    throw new Error('Ruta de proyecto invalida.');
  }

  return normalized;
}

function validateConfig(config, projectDir) {
  const errors = [];
  const warnings = [];

  if (!config.title) errors.push('Falta titulo.');
  if (!config.description && config.format !== 'short') warnings.push('Falta descripcion.');
  if (!config.thumbnail && config.format !== 'short') warnings.push('Falta miniatura.');
  if (config.thumbnail && !existsSync(projectPath(projectDir, config.thumbnail))) {
    errors.push(`No existe miniatura: ${config.thumbnail}`);
  }
  if (config.output && !existsSync(projectPath(projectDir, config.output))) {
    warnings.push(`No existe output todavia: ${config.output}`);
  }

  if (Array.isArray(config.scenes)) {
    for (let index = 0; index < config.scenes.length; index += 1) {
      const scene = config.scenes[index];
      if (!scene.image) errors.push(`Escena ${index + 1}: falta imagen.`);
      if (scene.image && !existsSync(projectPath(projectDir, scene.image))) {
        errors.push(`Escena ${index + 1}: imagen no existe.`);
      }
      if (!Number.isFinite(Number(scene.duration)) || Number(scene.duration) <= 0) {
        errors.push(`Escena ${index + 1}: duracion invalida.`);
      }
    }
  }

  return {
    status: errors.length ? 'error' : warnings.length ? 'warning' : 'ok',
    errors,
    warnings
  };
}

function buildCommands(project) {
  return {
    validar: `node scripts/validate-project.mjs --project ${project}`,
    qa: `node scripts/qa-render.mjs --project ${project}`,
    frames: `node scripts/review-frames.mjs --project ${project}`,
    preview: `node scripts/render-video.mjs --project ${project} --allow-silence`,
    render: `node scripts/render-video.mjs --project ${project}`,
    proxy: `node scripts/create-proxy.mjs --project ${project}`,
    loudness: `node scripts/loudness-normalize.mjs --project ${project}`,
    shorts: `node scripts/create-shorts.mjs --project ${project} --dry-run`,
    uploadDry: `node scripts/upload-youtube.mjs --project ${project} --dry-run`
  };
}

async function serveProjectFile(response, relativePath) {
  const resolved = path.resolve(ROOT_DIR, relativePath);
  if (!resolved.startsWith(ROOT_DIR) || !existsSync(resolved)) {
    sendJson(response, 404, { error: 'Archivo no encontrado.' });
    return;
  }

  response.writeHead(200, { 'Content-Type': contentType(resolved) });
  createReadStream(resolved).pipe(response);
}

function contentType(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.png') return 'image/png';
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  if (ext === '.mp4') return 'video/mp4';
  if (ext === '.json') return 'application/json';
  if (ext === '.css') return 'text/css';
  if (ext === '.js') return 'text/javascript';
  return 'application/octet-stream';
}

function sendHtml(response, html) {
  response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
  response.end(html);
}

function sendJson(response, status, payload) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(payload, null, 2));
}

function readJsonBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.on('data', (chunk) => {
      body += chunk.toString();
      if (body.length > 5_000_000) {
        reject(new Error('Payload demasiado grande.'));
      }
    });
    request.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch (error) {
        reject(error);
      }
    });
    request.on('error', reject);
  });
}

function openBrowser(url) {
  spawn('cmd.exe', ['/c', 'start', '""', url], {
    detached: true,
    stdio: 'ignore',
    windowsHide: true
  }).unref();
}

function renderAppHtml() {
  return `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Padres Studio</title>
  <style>
    :root {
      color-scheme: light;
      --bg: #f6f8f4;
      --panel: #ffffff;
      --panel-2: #fdfaf1;
      --ink: #243129;
      --muted: #6f7b72;
      --line: #dce5dc;
      --accent: #2f8a67;
      --accent-2: #f0a33a;
      --danger: #c84b4b;
      --warn: #a36909;
      --ok: #2f8a67;
      --shadow: 0 12px 28px rgba(41, 64, 47, 0.10);
    }

    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      color: var(--ink);
      background: var(--bg);
    }

    button, input, textarea, select {
      font: inherit;
    }

    .app {
      display: grid;
      grid-template-columns: 292px minmax(0, 1fr) 336px;
      min-height: 100vh;
    }

    .sidebar {
      border-right: 1px solid var(--line);
      background: #ffffff;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
    }

    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      padding-bottom: 8px;
    }

    .mark {
      width: 34px;
      height: 34px;
      border-radius: 8px;
      background: linear-gradient(135deg, #2f8a67, #f0a33a);
      box-shadow: inset 0 0 0 2px rgba(255,255,255,0.55);
    }

    h1 {
      font-size: 18px;
      line-height: 1.1;
      margin: 0;
    }

    .sub {
      margin: 2px 0 0;
      font-size: 12px;
      color: var(--muted);
    }

    .search {
      width: 100%;
      height: 38px;
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 0 11px;
      background: #fbfcfb;
      color: var(--ink);
    }

    .project-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
      overflow: auto;
      padding-right: 2px;
    }

    .project-btn {
      text-align: left;
      border: 1px solid var(--line);
      border-radius: 8px;
      background: #fff;
      padding: 10px;
      cursor: pointer;
      color: var(--ink);
      min-width: 0;
    }

    .project-btn.active {
      border-color: rgba(47,138,103,0.55);
      background: #eff8f2;
    }

    .project-title {
      font-size: 13px;
      font-weight: 700;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    }

    .project-meta {
      margin-top: 6px;
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      font-size: 11px;
      color: var(--muted);
    }

    .main {
      min-width: 0;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .topbar {
      min-height: 66px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 18px;
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 14px 16px;
      box-shadow: var(--shadow);
      min-width: 0;
    }

    .title-stack {
      min-width: 0;
    }

    .title-stack h2 {
      margin: 0;
      font-size: 22px;
      line-height: 1.15;
      max-width: 760px;
      overflow-wrap: anywhere;
    }

    .title-stack p {
      margin: 6px 0 0;
      color: var(--muted);
      font-size: 13px;
    }

    .toolbar {
      display: flex;
      flex-wrap: wrap;
      justify-content: flex-end;
      gap: 8px;
      min-width: 0;
    }

    .btn {
      height: 36px;
      border: 1px solid var(--line);
      background: #fff;
      border-radius: 8px;
      padding: 0 11px;
      cursor: pointer;
      color: var(--ink);
      font-size: 13px;
      font-weight: 650;
      min-width: 0;
    }

    .btn.primary {
      color: #fff;
      background: var(--accent);
      border-color: var(--accent);
    }

    .btn.warn {
      background: #fff6df;
      border-color: #f2d28c;
      color: #694606;
    }

    .workspace {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 14px;
    }

    .panel {
      background: var(--panel);
      border: 1px solid var(--line);
      border-radius: 8px;
      box-shadow: var(--shadow);
      overflow: hidden;
    }

    .panel-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 13px 14px;
      border-bottom: 1px solid var(--line);
      background: #fbfcfb;
    }

    .panel-head h3 {
      margin: 0;
      font-size: 14px;
      letter-spacing: 0;
    }

    .compact-input {
      height: 34px;
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 0 10px;
      min-width: 220px;
      max-width: 100%;
      background: #fff;
    }

    .meta-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      padding: 14px;
    }

    label {
      display: flex;
      flex-direction: column;
      gap: 6px;
      color: var(--muted);
      font-size: 12px;
      font-weight: 650;
    }

    label input, label textarea, label select {
      border: 1px solid var(--line);
      border-radius: 8px;
      background: #fff;
      color: var(--ink);
      padding: 9px 10px;
      font-weight: 500;
      min-width: 0;
    }

    label textarea {
      min-height: 88px;
      resize: vertical;
      line-height: 1.35;
    }

    .wide { grid-column: 1 / -1; }

    .scene-table {
      width: 100%;
      border-collapse: collapse;
      table-layout: fixed;
    }

    .scene-table th {
      text-align: left;
      font-size: 11px;
      text-transform: uppercase;
      color: var(--muted);
      background: #fbfcfb;
      border-bottom: 1px solid var(--line);
      padding: 8px;
    }

    .scene-table td {
      border-bottom: 1px solid var(--line);
      padding: 8px;
      vertical-align: middle;
      font-size: 13px;
    }

    .scene-thumb {
      width: 82px;
      aspect-ratio: 16 / 9;
      object-fit: cover;
      border-radius: 6px;
      border: 1px solid var(--line);
      background: #f1f4f1;
      display: block;
    }

    .duration-input {
      width: 74px;
      height: 32px;
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 0 8px;
    }

    .note-input {
      width: 100%;
      min-height: 38px;
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 8px;
      resize: vertical;
    }

    .inspector {
      border-left: 1px solid var(--line);
      background: #fff;
      padding: 18px;
      display: flex;
      flex-direction: column;
      gap: 14px;
      min-width: 0;
    }

    .metric-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px;
    }

    .metric {
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 10px;
      background: #fbfcfb;
    }

    .metric strong {
      display: block;
      font-size: 18px;
    }

    .metric span {
      color: var(--muted);
      font-size: 11px;
    }

    .status {
      border-radius: 8px;
      padding: 10px;
      font-size: 13px;
      line-height: 1.35;
      border: 1px solid var(--line);
      background: #fbfcfb;
    }

    .status.ok { border-color: rgba(47,138,103,.35); background: #f0f9f3; }
    .status.warning { border-color: rgba(240,163,58,.45); background: #fff8e8; }
    .status.error { border-color: rgba(200,75,75,.45); background: #fff0f0; }

    .command-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .command {
      border: 1px solid var(--line);
      border-radius: 8px;
      padding: 8px;
      background: #fbfcfb;
    }

    .command code {
      display: block;
      font-size: 11px;
      line-height: 1.35;
      color: #314438;
      word-break: break-word;
    }

    .empty {
      padding: 36px;
      color: var(--muted);
      text-align: center;
      border: 1px dashed var(--line);
      border-radius: 8px;
      background: #fff;
    }

    .toast {
      position: fixed;
      left: 50%;
      bottom: 18px;
      transform: translateX(-50%);
      background: #1f2f26;
      color: #fff;
      padding: 10px 14px;
      border-radius: 8px;
      box-shadow: var(--shadow);
      opacity: 0;
      pointer-events: none;
      transition: opacity .18s ease;
      font-size: 13px;
    }

    .toast.show { opacity: 1; }

    @media (max-width: 1180px) {
      .app { grid-template-columns: 252px minmax(0, 1fr); }
      .inspector { grid-column: 1 / -1; border-left: 0; border-top: 1px solid var(--line); }
      .meta-grid { grid-template-columns: 1fr; }
    }

    @media (max-width: 760px) {
      .app { grid-template-columns: minmax(0, 1fr); overflow-x: hidden; }
      .sidebar { min-height: auto; border-right: 0; border-bottom: 1px solid var(--line); }
      .main { padding: 14px; }
      .topbar { align-items: flex-start; flex-direction: column; }
      .toolbar {
        width: 100%;
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .btn {
        width: 100%;
        min-width: 0;
        padding: 0 8px;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .scene-table { min-width: 820px; }
      .panel { overflow-x: auto; }
      .inspector { padding: 14px; }
    }
  </style>
</head>
<body>
  <div class="app">
    <aside class="sidebar">
      <div class="brand">
        <div class="mark"></div>
        <div>
          <h1>Padres Studio</h1>
          <p class="sub">Editor local de videos</p>
        </div>
      </div>
      <input id="projectSearch" class="search" placeholder="Buscar proyecto">
      <div id="projectList" class="project-list"></div>
    </aside>

    <main class="main">
      <section class="topbar">
        <div class="title-stack">
          <h2 id="projectTitle">Cargando proyectos...</h2>
          <p id="projectSubtitle">Padres en Accion / Dinocho</p>
        </div>
        <div class="toolbar">
          <button class="btn" id="reloadBtn">Recargar</button>
          <button class="btn" id="copyQaBtn">Copiar QA</button>
          <button class="btn warn" id="copyRenderBtn">Copiar render</button>
          <button class="btn primary" id="saveBtn">Guardar config</button>
        </div>
      </section>

      <section class="workspace">
        <article class="panel">
          <div class="panel-head">
            <h3>Metadata</h3>
            <span id="dirtyFlag" class="sub">Sin cambios</span>
          </div>
          <div class="meta-grid">
            <label>Titulo
              <input id="titleInput">
            </label>
            <label>Privacidad
              <select id="privacyInput">
                <option value="private">private</option>
                <option value="unlisted">unlisted</option>
                <option value="public">public</option>
              </select>
            </label>
            <label class="wide">Descripcion
              <textarea id="descriptionInput"></textarea>
            </label>
            <label>Miniatura
              <input id="thumbnailInput">
            </label>
            <label>Output
              <input id="outputInput">
            </label>
            <label class="wide">Tags (separados por coma)
              <textarea id="tagsInput"></textarea>
            </label>
          </div>
        </article>

        <article class="panel">
          <div class="panel-head">
            <h3>Escenas</h3>
            <input id="sceneFilter" class="compact-input" placeholder="Filtrar escenas">
          </div>
          <div id="scenesWrap"></div>
        </article>
      </section>
    </main>

    <aside class="inspector">
      <section>
        <h3>Estado</h3>
        <div id="statusBox" class="status">Sin proyecto.</div>
      </section>
      <section class="metric-grid">
        <div class="metric"><strong id="metricScenes">0</strong><span>escenas</span></div>
        <div class="metric"><strong id="metricDuration">0:00</strong><span>duracion</span></div>
        <div class="metric"><strong id="metricImages">0</strong><span>imagenes</span></div>
        <div class="metric"><strong id="metricRenders">0</strong><span>renders</span></div>
      </section>
      <section>
        <h3>Comandos</h3>
        <div id="commandList" class="command-list"></div>
      </section>
    </aside>
  </div>
  <div id="toast" class="toast"></div>

  <script>
    const state = {
      projects: [],
      activeProject: null,
      payload: null,
      config: null,
      dirty: false
    };

    const els = {
      projectList: document.querySelector('#projectList'),
      projectSearch: document.querySelector('#projectSearch'),
      projectTitle: document.querySelector('#projectTitle'),
      projectSubtitle: document.querySelector('#projectSubtitle'),
      dirtyFlag: document.querySelector('#dirtyFlag'),
      titleInput: document.querySelector('#titleInput'),
      privacyInput: document.querySelector('#privacyInput'),
      descriptionInput: document.querySelector('#descriptionInput'),
      thumbnailInput: document.querySelector('#thumbnailInput'),
      outputInput: document.querySelector('#outputInput'),
      tagsInput: document.querySelector('#tagsInput'),
      sceneFilter: document.querySelector('#sceneFilter'),
      scenesWrap: document.querySelector('#scenesWrap'),
      statusBox: document.querySelector('#statusBox'),
      metricScenes: document.querySelector('#metricScenes'),
      metricDuration: document.querySelector('#metricDuration'),
      metricImages: document.querySelector('#metricImages'),
      metricRenders: document.querySelector('#metricRenders'),
      commandList: document.querySelector('#commandList'),
      toast: document.querySelector('#toast')
    };

    init();

    async function init() {
      bindEvents();
      await loadProjects();
    }

    function bindEvents() {
      els.projectSearch.addEventListener('input', renderProjectList);
      els.sceneFilter.addEventListener('input', renderScenes);
      document.querySelector('#reloadBtn').addEventListener('click', () => loadProject(state.activeProject));
      document.querySelector('#saveBtn').addEventListener('click', saveProject);
      document.querySelector('#copyQaBtn').addEventListener('click', () => copyCommand('qa'));
      document.querySelector('#copyRenderBtn').addEventListener('click', () => copyCommand('render'));

      for (const input of [els.titleInput, els.privacyInput, els.descriptionInput, els.thumbnailInput, els.outputInput, els.tagsInput]) {
        input.addEventListener('input', () => {
          updateConfigFromInputs();
          setDirty(true);
        });
      }
    }

    async function loadProjects({ autoload = true } = {}) {
      const response = await fetch('/api/projects');
      const data = await response.json();
      state.projects = data.projects || [];
      renderProjectList();
      if (autoload && state.projects.length) {
        await loadProject(state.projects[0].project);
      }
    }

    async function loadProject(project) {
      if (!project) return;
      const response = await fetch('/api/project?project=' + encodeURIComponent(project));
      const payload = await response.json();
      if (payload.error) throw new Error(payload.error);
      state.activeProject = project;
      state.payload = payload;
      state.config = structuredClone(payload.config);
      setDirty(false);
      renderProjectList();
      renderEditor();
    }

    function renderProjectList() {
      const term = els.projectSearch.value.trim().toLowerCase();
      els.projectList.innerHTML = '';
      for (const project of state.projects.filter((item) => !term || item.project.toLowerCase().includes(term) || (item.title || '').toLowerCase().includes(term))) {
        const button = document.createElement('button');
        button.className = 'project-btn' + (project.project === state.activeProject ? ' active' : '');
        button.innerHTML = '<div class="project-title">' + escapeHtml(project.title || project.project) + '</div>' +
          '<div class="project-meta"><span>' + project.scenes + ' escenas</span><span>' + (project.outputExists ? 'render ok' : 'sin render') + '</span></div>';
        button.addEventListener('click', () => loadProject(project.project));
        els.projectList.appendChild(button);
      }
    }

    function renderEditor() {
      const config = state.config || {};
      const payload = state.payload || {};
      els.projectTitle.textContent = config.title || payload.project || 'Sin titulo';
      els.projectSubtitle.textContent = payload.project + ' | ' + (payload.expected?.width || '?') + 'x' + (payload.expected?.height || '?');
      els.titleInput.value = config.title || '';
      els.privacyInput.value = config.privacyStatus || 'private';
      els.descriptionInput.value = config.description || '';
      els.thumbnailInput.value = config.thumbnail || '';
      els.outputInput.value = config.output || '';
      els.tagsInput.value = Array.isArray(config.tags) ? config.tags.join(', ') : '';
      renderScenes();
      renderInspector();
    }

    function renderScenes() {
      const scenes = Array.isArray(state.config?.scenes) ? state.config.scenes : [];
      const term = els.sceneFilter.value.trim().toLowerCase();
      const visible = scenes
        .map((scene, index) => ({ scene, index }))
        .filter((item) => !term || JSON.stringify(item.scene).toLowerCase().includes(term));

      if (!visible.length) {
        els.scenesWrap.innerHTML = '<div class="empty">Este proyecto no tiene escenas editables o el filtro no encontro resultados.</div>';
        return;
      }

      const rows = visible.map(({ scene, index }) => {
        const imageUrl = scene.image ? '/file/' + encodeURIComponent(state.payload.project + '/' + scene.image) : '';
        return '<tr>' +
          '<td style="width:56px">' + (index + 1) + '</td>' +
          '<td style="width:100px">' + (imageUrl ? '<img class="scene-thumb" src="' + imageUrl + '">' : '') + '</td>' +
          '<td><div><strong>' + escapeHtml(scene.image || 'sin imagen') + '</strong><div class="sub">' + escapeHtml(scene.motion || '') + '</div></div></td>' +
          '<td style="width:96px"><input class="duration-input" type="number" min="0.1" step="0.1" value="' + Number(scene.duration || 0) + '" data-duration-index="' + index + '"></td>' +
          '<td><textarea class="note-input" data-note-index="' + index + '">' + escapeHtml(scene.note || '') + '</textarea></td>' +
        '</tr>';
      }).join('');

      els.scenesWrap.innerHTML = '<table class="scene-table"><thead><tr><th>#</th><th>Vista</th><th>Asset</th><th>Seg.</th><th>Nota</th></tr></thead><tbody>' + rows + '</tbody></table>';

      for (const input of els.scenesWrap.querySelectorAll('[data-duration-index]')) {
        input.addEventListener('input', () => {
          state.config.scenes[Number(input.dataset.durationIndex)].duration = Number(input.value);
          setDirty(true);
          renderInspector();
        });
      }

      for (const input of els.scenesWrap.querySelectorAll('[data-note-index]')) {
        input.addEventListener('input', () => {
          state.config.scenes[Number(input.dataset.noteIndex)].note = input.value;
          setDirty(true);
        });
      }
    }

    function renderInspector() {
      const payload = state.payload || {};
      const config = state.config || {};
      const scenes = Array.isArray(config.scenes) ? config.scenes : [];
      const duration = scenes.reduce((sum, scene) => sum + Number(scene.duration || 0), 0);
      els.metricScenes.textContent = scenes.length;
      els.metricDuration.textContent = formatDuration(duration);
      els.metricImages.textContent = payload.summary?.images ?? 0;
      els.metricRenders.textContent = payload.summary?.renderFiles ?? 0;

      const validation = validateLocalConfig();
      els.statusBox.className = 'status ' + validation.status;
      els.statusBox.innerHTML = validation.messages.length
        ? validation.messages.map((item) => '<div>' + escapeHtml(item) + '</div>').join('')
        : 'OK para revisar/renderizar.';

      els.commandList.innerHTML = '';
      for (const [key, command] of Object.entries(payload.commands || {})) {
        const item = document.createElement('button');
        item.className = 'command';
        item.innerHTML = '<code>' + escapeHtml(key + ': ' + command) + '</code>';
        item.addEventListener('click', () => copyText(command));
        els.commandList.appendChild(item);
      }
    }

    function validateLocalConfig() {
      const messages = [];
      if (!state.config?.title) messages.push('ERROR: falta titulo.');
      if (!state.config?.thumbnail && state.config?.format !== 'short') messages.push('WARNING: falta miniatura.');
      const badScenes = (state.config?.scenes || []).filter((scene) => !scene.image || !Number(scene.duration || 0));
      if (badScenes.length) messages.push('ERROR: hay escenas sin imagen o duracion.');
      return {
        status: messages.some((msg) => msg.startsWith('ERROR')) ? 'error' : messages.length ? 'warning' : 'ok',
        messages
      };
    }

    function updateConfigFromInputs() {
      if (!state.config) return;
      state.config.title = els.titleInput.value;
      state.config.privacyStatus = els.privacyInput.value;
      state.config.description = els.descriptionInput.value;
      state.config.thumbnail = els.thumbnailInput.value;
      state.config.output = els.outputInput.value;
      state.config.tags = els.tagsInput.value.split(',').map((tag) => tag.trim()).filter(Boolean);
      renderInspector();
    }

    async function saveProject() {
      updateConfigFromInputs();
      const response = await fetch('/api/project/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ project: state.activeProject, config: state.config })
      });
      const payload = await response.json();
      if (payload.error) {
        showToast(payload.error);
        return;
      }
      setDirty(false);
      showToast('Config guardado. Backup: ' + payload.backupPath);
      const currentProject = state.activeProject;
      await loadProjects({ autoload: false });
      state.activeProject = currentProject;
      await loadProject(state.activeProject);
    }

    function copyCommand(key) {
      const command = state.payload?.commands?.[key];
      if (command) copyText(command);
    }

    async function copyText(value) {
      await navigator.clipboard.writeText(value);
      showToast('Comando copiado');
    }

    function setDirty(value) {
      state.dirty = value;
      els.dirtyFlag.textContent = value ? 'Cambios sin guardar' : 'Sin cambios';
      els.dirtyFlag.style.color = value ? 'var(--warn)' : 'var(--muted)';
    }

    function showToast(message) {
      els.toast.textContent = message;
      els.toast.classList.add('show');
      setTimeout(() => els.toast.classList.remove('show'), 2200);
    }

    function formatDuration(totalSeconds) {
      const value = Math.max(0, Number(totalSeconds || 0));
      const minutes = Math.floor(value / 60);
      const seconds = Math.round(value % 60).toString().padStart(2, '0');
      return minutes + ':' + seconds;
    }

    function escapeHtml(value) {
      return String(value ?? '').replace(/[&<>"']/g, (char) => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
      }[char]));
    }
  </script>
</body>
</html>`;
}

function printUsage() {
  console.log(`
Uso:
  node scripts/studio-server.mjs
  node scripts/studio-server.mjs --open --port 4177

El Studio edita video.config.json y guarda backups en tmp/studio_backups/.
`);
}
