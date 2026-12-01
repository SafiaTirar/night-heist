#!/usr/bin/env node
import { spawn } from "node:child_process";

const urls = process.argv.slice(2);
if (urls.length === 0) {
  console.error("Usage: node tools/pages_smoke_test.mjs <url> [url-prefixed]");
  process.exit(2);
}

const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9226;
const chrome = spawn(chromePath, [
  "--headless=new",
  `--remote-debugging-port=${port}`,
  "--user-data-dir=/private/tmp/night-heist-pages-chrome",
  "--no-first-run",
  "--disable-background-timer-throttling",
  "--disable-renderer-backgrounding",
  "--autoplay-policy=no-user-gesture-required",
  "--window-size=1280,800",
  "about:blank",
], { stdio: "ignore" });

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function pageTarget() {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const targets = await fetch(`http://127.0.0.1:${port}/json`)
        .then((response) => response.json());
      const page = targets.find((target) => target.type === "page");
      if (page) return page;
    } catch {}
    await wait(100);
  }
  throw new Error("Chrome DevTools indisponible");
}

const page = await pageTarget();
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

let nextId = 1;
const pending = new Map();
let errors = [];
let failedRequests = [];
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const request = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown") {
    errors.push(message.params.exceptionDetails.text);
  }
  if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
    errors.push(message.params.entry.text);
  }
  if (message.method === "Network.loadingFailed") {
    failedRequests.push(message.params.errorText);
  }
  if (message.method === "Network.responseReceived" && message.params.response.status >= 400) {
    failedRequests.push(`${message.params.response.status} ${message.params.response.url}`);
  }
});

function send(method, params = {}) {
  const id = nextId++;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

async function evaluate(expression, userGesture = false) {
  const result = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
    userGesture,
  });
  if (result.exceptionDetails) {
    const detail = result.exceptionDetails.exception?.description ||
      result.exceptionDetails.text;
    throw new Error(detail);
  }
  return result.result.value;
}

await send("Runtime.enable");
await send("Log.enable");
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });

const results = [];
for (const url of urls) {
  const expectedAdmin = new URL(url).searchParams.get("admin") === "1";
  errors = [];
  failedRequests = [];
  await send("Page.navigate", { url });
  await wait(2500);
  const menu = await evaluate(`(() => {
    menuScreen.layout();
    menuScreen.commandsButton.action();
    return {
      readyState: document.readyState,
      canvas: document.querySelectorAll("canvas.p5Canvas").length,
      status: gameState.status,
      admin: CONFIG.ADMIN,
      adminControls: adminPanel.controls.length,
      debugEnabled: CONFIG.debug.enabled,
      commandsOpen: menuScreen.commandsOpen,
      spritesLoaded: Object.values(spriteLibrary.images)
        .flat().filter((imageValue) => imageValue && imageValue.width > 0).length,
      spritesExpected: Object.keys(spriteLibrary.manifest.sprites).length +
        spriteLibrary.manifest.floorTiles.length + 1,
    };
  })()`);
  const access = await evaluate(`(() => {
    key = "d";
    keyCode = 68;
    keyPressed();
    const debugShortcutWorks = CONFIG.debug.enabled;
    key = "a";
    keyPressed();
    const adminShortcutWorks = adminPanel.visible;
    CONFIG.debug.enabled = false;
    Vehicle.debug = false;
    adminPanel.visible = false;
    adminPanel.container?.hide();
    return {
      debugShortcutWorks,
      adminShortcutWorks,
      rangeInputs: document.querySelectorAll('input[type="range"]').length,
    };
  })()`);
  const game = await evaluate(`(async () => {
    menuScreen.commandsOpen = false;
    await menuScreen.startGame();
    const initial = gameState.status;
    gameState.togglePause();
    const paused = gameState.status;
    gameState.togglePause();
    return {
      initial,
      paused,
      resumed: gameState.status,
      level: levelManager.currentLevel + 1,
      thiefReady: Boolean(thief && thief.pos),
      audioCreated: Boolean(audioManager.context),
      audioState: audioManager.context?.state ?? "unsupported",
    };
  })()`, true);
  results.push({
    url, expectedAdmin, menu, access, game,
    errors: [...errors], failedRequests: [...failedRequests],
  });
}

socket.close();
chrome.kill("SIGTERM");

const failures = results.filter((result) =>
  result.errors.length || result.failedRequests.length ||
  result.menu.admin !== result.expectedAdmin ||
  result.menu.debugEnabled ||
  (result.expectedAdmin
    ? result.menu.adminControls === 0 || !result.access.debugShortcutWorks ||
      !result.access.adminShortcutWorks || result.access.rangeInputs === 0
    : result.menu.adminControls !== 0 || result.access.debugShortcutWorks ||
      result.access.adminShortcutWorks || result.access.rangeInputs !== 0) ||
  result.menu.readyState !== "complete" || result.menu.canvas !== 1 ||
  result.menu.status !== "menu" || !result.menu.commandsOpen ||
  result.menu.spritesLoaded !== result.menu.spritesExpected ||
  result.game.initial !== "playing" || result.game.paused !== "paused" ||
  result.game.resumed !== "playing" || !result.game.thiefReady ||
  !result.game.audioCreated || result.game.audioState !== "running"
);

console.log(JSON.stringify({ ok: failures.length === 0, results }, null, 2));
process.exitCode = failures.length === 0 ? 0 : 1;
