import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { existsSync } from "node:fs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const projectRoot = path.resolve(import.meta.dirname, "..");
const recordingsDir = path.join(projectRoot, "recordings");
const tmpDir = path.join(projectRoot, "tmp", `hd-frames-${Date.now()}`);
const ffmpegPath = path.resolve(projectRoot, "..", "..", "node_modules", "ffmpeg-static", "ffmpeg.exe");
const durationSeconds = Number(readArg("--duration", "10"));
const fps = Number(readArg("--fps", "30"));
const format = readArg("--format", "normal") === "shorts" ? "shorts" : "normal";
const eventsOnly = process.argv.includes("--events-only");
const eventsOutput = readArg("--events-output", "");
const outputSize = format === "shorts"
  ? { width: 1080, height: 1920 }
  : { width: 1920, height: 1080 };
const port = (await readFile(path.join(projectRoot, ".server-port"), "utf8")).trim();
const gameUrl = `http://127.0.0.1:${port}?hd-render=${Date.now()}`;
const chromePath = findBrowser();

await mkdir(recordingsDir, { recursive: true });
await mkdir(tmpDir, { recursive: true });

const debugPort = await getFreePort();
const profileDir = path.join(projectRoot, "tmp", `chrome-profile-${Date.now()}`);
const chrome = spawn(chromePath, [
  "--headless=new",
  "--disable-background-networking",
  "--disable-default-apps",
  "--disable-extensions",
  "--disable-popup-blocking",
  "--disable-sync",
  "--hide-scrollbars",
  "--mute-audio",
  "--no-first-run",
  "--remote-debugging-address=127.0.0.1",
  `--remote-debugging-port=${debugPort}`,
  `--user-data-dir=${profileDir}`,
  "--window-size=1920,1080",
  "about:blank",
], {
  stdio: "ignore",
  windowsHide: true,
});

let cdp;

try {
  const target = await waitForPageTarget(debugPort);
  cdp = await connectCdp(target.webSocketDebuggerUrl);
  await cdp.command("Page.enable");
  await cdp.command("Runtime.enable");
  await cdp.command("Emulation.setDeviceMetricsOverride", {
    width: 1920,
    height: 1080,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await cdp.command("Page.navigate", { url: gameUrl });
  await waitForGameReady(cdp);
  await cdp.command("Runtime.evaluate", {
    expression: `
      document.querySelector(".shell")?.classList.add("is-recording");
      window.dinochoGame?.scene?.getScene("DinochoViajaScene")?.scene?.restart?.({ levelIndex: 0, autoMode: true });
      window.dinochoGame?.scale?.refresh();
      setTimeout(() => window.dinochoGame?.scale?.refresh(), 80);
    `,
    awaitPromise: true,
  });
  await waitForGameReady(cdp);
  await cdp.command("Runtime.evaluate", {
    expression: `
      (() => {
        const game = window.dinochoGame;
        if (!game?.loop || !game?.step) return false;
        game.loop.sleep();
        window.__dinochoRenderClock = game.loop.time || performance.now();
        window.__dinochoRenderStartClock = window.__dinochoRenderClock;
        return true;
      })()
    `,
    awaitPromise: true,
    returnByValue: true,
  });
  if (eventsOnly) {
    await installEventLogger(cdp);
  }

  const totalFrames = Math.max(1, Math.round(durationSeconds * fps));
  const frameDelay = 1000 / fps;

  for (let frame = 0; frame < totalFrames; frame += 1) {
    if (eventsOnly) {
      await advanceGameFrame(cdp, frameDelay);
    } else {
      const data = await captureFrame(cdp, format, frameDelay);
      const fileName = `frame_${String(frame).padStart(5, "0")}.png`;
      await writeFile(path.join(tmpDir, fileName), Buffer.from(data, "base64"));
    }
  }

  if (eventsOnly) {
    const events = await readLoggedEvents(cdp);
    const body = JSON.stringify({ durationSeconds, fps, format, events }, null, 2);
    if (eventsOutput) {
      await writeFile(path.resolve(projectRoot, eventsOutput), body);
      console.log(path.resolve(projectRoot, eventsOutput));
    } else {
      console.log(body);
    }
  } else {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const outputPath = path.join(recordingsDir, `dinocho-viaja-${format}-gameplay-hd-${stamp}.mp4`);
    await encodeVideo(outputPath);
    console.log(outputPath);
  }
} finally {
  cdp?.close();
  await stopProcess(chrome);
  await removeWithRetry(tmpDir);
  await removeWithRetry(profileDir);
}

async function captureFrame(connection, targetFormat, frameDelay) {
  await advanceGameFrame(connection, frameDelay);

  if (targetFormat !== "shorts") {
    const result = await connection.command("Page.captureScreenshot", {
      format: "png",
      fromSurface: true,
      captureBeyondViewport: false,
    });
    return result.data;
  }

  const result = await connection.command("Runtime.evaluate", {
    expression: `
      (() => {
        const source = document.querySelector("#game-root canvas");
        const scene = window.dinochoGame?.scene?.getScene("DinochoViajaScene");
        if (!source || !scene?.player || !scene?.cameras?.main) return "";
        const out = document.createElement("canvas");
        out.width = 1080;
        out.height = 1920;
        const ctx = out.getContext("2d", { alpha: false });
        ctx.fillStyle = "#9ee8ff";
        ctx.fillRect(0, 0, out.width, out.height);
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = "high";
        const sourceWidth = source.width;
        const sourceHeight = source.height;
        const coverScale = Math.max(out.width / sourceWidth, out.height / sourceHeight);
        const coverWidth = sourceWidth * coverScale;
        const coverHeight = sourceHeight * coverScale;
        const coverX = (out.width - coverWidth) / 2;
        const coverY = (out.height - coverHeight) / 2;
        ctx.save();
        ctx.filter = "blur(18px) saturate(1.18) brightness(0.88)";
        ctx.drawImage(source, coverX, coverY, coverWidth, coverHeight);
        ctx.restore();
        const gradient = ctx.createLinearGradient(0, 0, 0, out.height);
        gradient.addColorStop(0, "rgba(158, 232, 255, 0.35)");
        gradient.addColorStop(0.22, "rgba(255, 255, 255, 0.10)");
        gradient.addColorStop(0.72, "rgba(255, 255, 255, 0.03)");
        gradient.addColorStop(1, "rgba(64, 198, 101, 0.24)");
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, out.width, out.height);
        const mainWidth = out.width;
        const mainHeight = Math.round(out.width * sourceHeight / sourceWidth);
        const mainY = Math.round((out.height - mainHeight) * 0.46);
        ctx.fillStyle = "rgba(255, 255, 255, 0.16)";
        ctx.fillRect(0, mainY - 8, mainWidth, mainHeight + 16);
        ctx.drawImage(source, 0, 0, sourceWidth, sourceHeight, 0, mainY, mainWidth, mainHeight);
        return out.toDataURL("image/png").split(",")[1];
      })()
    `,
    returnByValue: true,
  });

  if (!result.result?.value) throw new Error("No se pudo capturar el frame Shorts.");
  return result.result.value;
}

async function advanceGameFrame(connection, frameDelay) {
  await connection.command("Runtime.evaluate", {
    expression: `
      (() => {
        const game = window.dinochoGame;
        if (!game?.step) return false;
        const delta = ${JSON.stringify(frameDelay)};
        const nextTime = (window.__dinochoRenderClock || performance.now()) + delta;
        window.__dinochoRenderClock = nextTime;
        game.step(nextTime, delta);
        return true;
      })()
    `,
    awaitPromise: true,
    returnByValue: true,
  });
}

async function installEventLogger(connection) {
  await connection.command("Runtime.evaluate", {
    expression: `
      (() => {
        const scene = window.dinochoGame?.scene?.getScene("DinochoViajaScene");
        if (!scene) return false;
        const events = [];
        window.__dinochoAudioEvents = events;
        const wrap = (method, type) => {
          const original = scene[method]?.bind(scene);
          if (!original) return;
          scene[method] = (...args) => {
            const now = window.__dinochoRenderClock || 0;
            const start = window.__dinochoRenderStartClock || now;
            events.push({
              type,
              time: Math.max(0, (now - start) / 1000),
              level: scene.level?.id || 0,
              score: scene.score,
              x: Math.round(scene.player?.x || 0),
              y: Math.round(scene.player?.y || 0)
            });
            return original(...args);
          };
        };
        wrap("soundCollect", "collect");
        wrap("soundJump", "jump");
        wrap("soundBreath", "breath");
        wrap("soundReady", "ready");
        wrap("soundLevelComplete", "levelComplete");
        return true;
      })()
    `,
    awaitPromise: true,
    returnByValue: true,
  });
}

async function readLoggedEvents(connection) {
  const result = await connection.command("Runtime.evaluate", {
    expression: "window.__dinochoAudioEvents || []",
    returnByValue: true,
  });
  return result.result?.value || [];
}

function readArg(name, fallback) {
  const index = process.argv.indexOf(name);
  if (index === -1) return fallback;
  return process.argv[index + 1] || fallback;
}

function findBrowser() {
  const candidates = [
    process.env.BROWSER_PATH,
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
    "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
  ].filter(Boolean);

  for (const candidate of candidates) {
    try {
      return requireFsAccess(candidate);
    } catch {
    }
  }

  throw new Error("No se encontro Chrome o Edge.");
}

function requireFsAccess(filePath) {
  if (!existsSync(filePath)) throw new Error("missing");
  return filePath;
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = createServer();
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      const port = typeof address === "object" && address ? address.port : null;
      server.close(() => {
        if (port) resolve(port);
        else reject(new Error("No free port"));
      });
    });
    server.on("error", reject);
  });
}

async function waitForPageTarget(debugPort) {
  const deadline = Date.now() + 10000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`http://127.0.0.1:${debugPort}/json/list`);
      const targets = await response.json();
      const page = targets.find((target) => target.type === "page");
      if (page?.webSocketDebuggerUrl) return page;
    } catch {
    }
    await sleep(150);
  }
  throw new Error("Chrome DevTools no respondio.");
}

function connectCdp(webSocketUrl) {
  const ws = new WebSocket(webSocketUrl);
  let id = 0;
  const pending = new Map();

  ws.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id) return;
    const request = pending.get(message.id);
    if (!request) return;
    pending.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result || {});
  });

  return new Promise((resolve, reject) => {
    ws.addEventListener("open", () => {
      resolve({
        command(method, params = {}) {
          id += 1;
          const messageId = id;
          ws.send(JSON.stringify({ id: messageId, method, params }));
          return new Promise((commandResolve, commandReject) => {
            pending.set(messageId, { resolve: commandResolve, reject: commandReject });
          });
        },
        close() {
          ws.close();
        },
      });
    });
    ws.addEventListener("error", reject);
  });
}

async function waitForGameReady(connection) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    const result = await connection.command("Runtime.evaluate", {
      expression: `Boolean(document.querySelector("#game-root canvas") && document.querySelector("#game-root")?.dataset.playerX)`,
      returnByValue: true,
    });
    if (result.result?.value) return;
    await sleep(200);
  }
  throw new Error("El juego no termino de cargar.");
}

function encodeVideo(outputPath) {
  return new Promise((resolve, reject) => {
    const ffmpeg = spawn(ffmpegPath, [
      "-y",
      "-framerate", String(fps),
      "-i", path.join(tmpDir, "frame_%05d.png"),
      "-vf", `scale=${outputSize.width}:${outputSize.height}:flags=lanczos`,
      "-r", String(fps),
      "-c:v", "libx264",
      "-preset", "fast",
      "-crf", "18",
      "-pix_fmt", "yuv420p",
      "-movflags", "+faststart",
      outputPath,
    ], {
      stdio: "ignore",
      windowsHide: true,
    });

    ffmpeg.on("error", reject);
    ffmpeg.on("exit", (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg salio con codigo ${code}`));
    });
  });
}

async function stopProcess(child) {
  if (child.exitCode !== null) return;
  child.kill();
  await Promise.race([
    new Promise((resolve) => child.once("exit", resolve)),
    sleep(1800),
  ]);
}

async function removeWithRetry(targetPath) {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    try {
      await rm(targetPath, { recursive: true, force: true });
      return;
    } catch (error) {
      if (!["EBUSY", "EPERM", "ENOTEMPTY"].includes(error?.code) || attempt === 7) {
        throw error;
      }
      await sleep(250 + attempt * 180);
    }
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
