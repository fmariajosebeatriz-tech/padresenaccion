import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { mkdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const basePort = Number(process.env.PORT || 4333);

const mime = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".mjs", "text/javascript; charset=utf-8"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".mp4", "video/mp4"],
  [".webm", "video/webm"],
  [".json", "application/json; charset=utf-8"],
]);

function safePath(url) {
  const pathname = decodeURIComponent(new URL(url, "http://localhost").pathname);
  const requested = pathname === "/" ? "/index.html" : pathname;
  const resolved = path.resolve(root, `.${requested}`);
  const rootWithSep = root.endsWith(path.sep) ? root : `${root}${path.sep}`;

  if (resolved !== root && !resolved.startsWith(rootWithSep)) {
    return null;
  }

  return resolved;
}

async function handler(request, response) {
  const url = new URL(request.url || "/", "http://localhost");

  if (request.method === "GET" && url.pathname === "/api/render-hd-demo") {
    await handleRenderHdDemo(url, response);
    return;
  }

  if (request.method === "POST") {
    try {
      await handlePost(request, response);
    } catch (error) {
      response.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
      response.end(JSON.stringify({ ok: false, error: error.message }));
    }
    return;
  }

  const filePath = safePath(request.url || "/");
  if (!filePath) {
    response.writeHead(403);
    response.end("Forbidden");
    return;
  }

  try {
    const info = await stat(filePath);
    const finalPath = info.isDirectory() ? path.join(filePath, "index.html") : filePath;
    const body = await readFile(finalPath);
    response.writeHead(200, {
      "Content-Type": mime.get(path.extname(finalPath)) || "application/octet-stream",
      "Cache-Control": "no-store",
    });
    response.end(body);
  } catch {
    response.writeHead(404);
    response.end("Not found");
  }
}

async function handleRenderHdDemo(url, response) {
  const duration = clampNumber(Number(url.searchParams.get("duration") || 10), 4, 30);
  const fps = clampNumber(Number(url.searchParams.get("fps") || 30), 24, 60);
  const format = url.searchParams.get("format") === "shorts" ? "shorts" : "normal";
  const scriptPath = path.join(root, "scripts", "record-hd-demo.mjs");

  try {
    const outputPath = await runNodeScript(scriptPath, ["--duration", String(duration), "--fps", String(fps), "--format", format]);
    const outputInfo = await stat(outputPath);
    if (!outputInfo.isFile() || outputInfo.size < 1024) {
      throw new Error("El render HD no genero un MP4 valido.");
    }
    const visual = await analyzeVideoVisual(outputPath);
    if (visual.isBlack) {
      throw new Error("El render HD genero un MP4 negro.");
    }
    const fileName = path.basename(outputPath);
    response.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({
      ok: true,
      fileName,
      path: outputPath,
      url: `/recordings/${fileName}`,
    }));
  } catch (error) {
    response.writeHead(500, { "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({ ok: false, error: error.message }));
  }
}

function runNodeScript(scriptPath, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [scriptPath, ...args], {
      cwd: root,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let settled = false;
    let stdout = "";
    let stderr = "";
    const timeout = setTimeout(() => {
      if (settled) return;
      settled = true;
      child.kill();
      reject(new Error("El render HD tardo demasiado y se cancelo."));
    }, 180000);
    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", (error) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      reject(error);
    });
    child.on("exit", (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeout);
      if (code !== 0) {
        reject(new Error(stderr || `record-hd-demo failed with ${code}`));
        return;
      }
      const outputPath = stdout.trim().split(/\r?\n/).filter(Boolean).pop();
      if (!outputPath) {
        reject(new Error("record-hd-demo did not print an output path"));
        return;
      }
      resolve(outputPath);
    });
  });
}

function clampNumber(value, min, max) {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

async function handlePost(request, response) {
  const url = new URL(request.url || "/", "http://localhost");

  if (url.pathname !== "/api/save-recording") {
    response.writeHead(404);
    response.end("Not found");
    return;
  }

  const chunks = [];
  let total = 0;
  const maxBytes = 1024 * 1024 * 500;

  for await (const chunk of request) {
    total += chunk.length;
    if (total > maxBytes) {
      response.writeHead(413);
      response.end("Recording too large");
      return;
    }
    chunks.push(chunk);
  }

  const recordingsDir = path.join(root, "recordings");
  await mkdir(recordingsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const format = url.searchParams.get("format") === "shorts" ? "shorts" : "normal";
  const fps = clampNumber(Number(url.searchParams.get("fps") || 30), 24, 60);
  const webmFileName = `dinocho-viaja-${format}-gameplay-hd-${stamp}.webm`;
  const webmPath = path.join(recordingsDir, webmFileName);
  await writeFile(webmPath, Buffer.concat(chunks));

  const webmVisual = await analyzeVideoVisual(webmPath);
  if (webmVisual.isBlack) {
    console.warn(`Grabacion negra detectada (${webmVisual.average.toFixed(2)} avg). Generando render HD de respaldo.`);
    const duration = await getVideoDurationSeconds(webmPath).catch(() => 10);
    const fallbackPath = await renderFallbackRecording(format, fps, duration);
    await rm(webmPath, { force: true }).catch(() => {});
    const fileName = path.basename(fallbackPath);
    response.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
    response.end(JSON.stringify({
      ok: true,
      recovered: true,
      fileName,
      path: fallbackPath,
      url: `/recordings/${fileName}`,
    }));
    return;
  }

  let fileName = webmFileName;
  let fullPath = webmPath;

  try {
    const mp4FileName = `dinocho-viaja-${format}-gameplay-hd-${stamp}-${fps}fps.mp4`;
    const mp4Path = path.join(recordingsDir, mp4FileName);
    await transcodeRecordingToMp4(webmPath, mp4Path, fps);
    const mp4Visual = await analyzeVideoVisual(mp4Path);
    if (mp4Visual.isBlack) {
      await rm(mp4Path, { force: true }).catch(() => {});
      throw new Error("La conversion a MP4 quedo negra; se conserva el WebM original.");
    } else {
      fileName = mp4FileName;
      fullPath = mp4Path;
    }
  } catch (error) {
    console.warn(`No se pudo convertir la grabacion a MP4: ${error.message}`);
  }

  response.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify({
    ok: true,
    fileName,
    path: fullPath,
    url: `/recordings/${fileName}`,
  }));
}

async function renderFallbackRecording(format, fps, duration) {
  const scriptPath = path.join(root, "scripts", "record-hd-demo.mjs");
  const safeDuration = clampNumber(Number(duration) || 10, 4, 30);
  const outputPath = await runNodeScript(scriptPath, [
    "--duration", String(safeDuration),
    "--fps", String(fps),
    "--format", format,
  ]);
  const outputInfo = await stat(outputPath);
  if (!outputInfo.isFile() || outputInfo.size < 1024) {
    throw new Error("El render HD de respaldo no genero un MP4 valido.");
  }
  const visual = await analyzeVideoVisual(outputPath);
  if (visual.isBlack) {
    throw new Error("El render HD de respaldo quedo negro.");
  }
  return outputPath;
}

function getFfmpegPath() {
  return path.resolve(root, "..", "..", "node_modules", "ffmpeg-static", "ffmpeg.exe");
}

function analyzeVideoVisual(inputPath) {
  const ffmpegPath = getFfmpegPath();
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, [
      "-v", "error",
      "-i", inputPath,
      "-vf", "scale=16:16",
      "-frames:v", "1",
      "-f", "rawvideo",
      "-pix_fmt", "rgb24",
      "pipe:1",
    ], {
      cwd: root,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });

    const stdout = [];
    let stderr = "";
    child.stdout.on("data", (chunk) => stdout.push(chunk));
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code !== 0) {
        reject(new Error(stderr || `ffmpeg visual analysis exited with ${code}`));
        return;
      }
      const data = Buffer.concat(stdout);
      if (!data.length) {
        reject(new Error("No se pudo leer un frame de la grabacion."));
        return;
      }

      let total = 0;
      let max = 0;
      const pixels = Math.floor(data.length / 3);
      for (let index = 0; index < pixels; index += 1) {
        const offset = index * 3;
        const brightness = (data[offset] + data[offset + 1] + data[offset + 2]) / 3;
        total += brightness;
        if (brightness > max) max = brightness;
      }
      const average = total / Math.max(1, pixels);
      resolve({
        average,
        max,
        isBlack: average < 12 && max < 32,
      });
    });
  });
}

function getVideoDurationSeconds(inputPath) {
  const ffmpegPath = getFfmpegPath();
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, [
      "-i", inputPath,
      "-f", "null",
      "-",
    ], {
      cwd: root,
      windowsHide: true,
      stdio: ["ignore", "ignore", "pipe"],
    });

    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", reject);
    child.on("exit", () => {
      const match = stderr.match(/Duration:\s*(\d+):(\d+):(\d+(?:\.\d+)?)/);
      if (!match) {
        reject(new Error("No se pudo calcular la duracion."));
        return;
      }
      const seconds = Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
      resolve(seconds);
    });
  });
}

function transcodeRecordingToMp4(inputPath, outputPath, fps) {
  const ffmpegPath = getFfmpegPath();
  return new Promise((resolve, reject) => {
    const child = spawn(ffmpegPath, [
      "-y",
      "-i", inputPath,
      "-r", String(fps),
      "-fps_mode", "cfr",
      "-c:v", "libx264",
      "-preset", "fast",
      "-crf", "18",
      "-pix_fmt", "yuv420p",
      "-c:a", "aac",
      "-b:a", "160k",
      "-movflags", "+faststart",
      outputPath,
    ], {
      cwd: root,
      windowsHide: true,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("error", reject);
    child.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(stderr || `ffmpeg exited with ${code}`));
    });
  });
}

function listen(port, attemptsLeft = 20) {
  const server = createServer(handler);

  server.on("error", (error) => {
    if (error.code === "EADDRINUSE" && attemptsLeft > 0) {
      listen(port + 1, attemptsLeft - 1);
      return;
    }
    throw error;
  });

  server.listen(port, "127.0.0.1", async () => {
    await writeFile(path.join(root, ".server-port"), String(port), "utf8");
    console.log(`Dinocho Viaja: http://127.0.0.1:${port}`);
  });
}

listen(basePort);
