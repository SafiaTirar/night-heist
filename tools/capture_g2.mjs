#!/usr/bin/env node
import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";

const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9223;
const chrome = spawn(chromePath, [
  "--headless=new",
  `--remote-debugging-port=${port}`,
  "--user-data-dir=/private/tmp/night-heist-g2-chrome",
  "--no-first-run",
  "--disable-background-timer-throttling",
  "--disable-renderer-backgrounding",
  "--window-size=1678,941",
  "about:blank",
], { stdio: "ignore" });

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function pageTarget() {
  for (let attempt = 0; attempt < 40; attempt++) {
    try {
      const targets = await fetch(`http://127.0.0.1:${port}/json`).then((response) => response.json());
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
const errors = [];
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const { resolve, reject } = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) reject(new Error(message.error.message));
    else resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown") {
    errors.push(message.params.exceptionDetails.text);
  }
  if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
    errors.push(message.params.entry.text);
  }
});

function send(method, params = {}) {
  const id = nextId++;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

async function evaluate(expression) {
  const result = await send("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text);
  return result.result.value;
}

await send("Runtime.enable");
await send("Log.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width: 1678,
  height: 941,
  deviceScaleFactor: 1,
  mobile: false,
});
await send("Page.navigate", { url: "http://127.0.0.1:8000/?level=1" });
await wait(2500);
await evaluate(`
  checkGuardContact = () => {};
  gameState.lose = () => {};
  CONFIG.alert.fillRate = 0;
  true
`);

const captures = [
  { level: 0, path: "docs/traces/compare-n1.png" },
  { level: 2, path: "docs/traces/g2-n3.png" },
  { level: 4, path: "docs/traces/g2-n5.png" },
];
let levelFiveFps = 0;
for (const capture of captures) {
  await evaluate(`levelManager.loadLevel(${capture.level}, true); gameState.start(); true`);
  await wait(1800);
  const before = await evaluate(`({ frame: frameCount, time: performance.now() })`);
  await wait(capture.level === 4 ? 5000 : 400);
  const after = await evaluate(`({ frame: frameCount, time: performance.now() })`);
  if (capture.level === 4) {
    levelFiveFps = (after.frame - before.frame) / ((after.time - before.time) / 1000);
  }
  const result = await send("Page.captureScreenshot", { format: "png", fromSurface: true });
  await writeFile(capture.path, Buffer.from(result.data, "base64"));
}

const beamOffsets = await evaluate(`guards.map((guard) => {
  const origin = characterRenderer.guardTorchOrigin(guard);
  return Math.hypot(origin.x - guard.pos.x, origin.y - guard.pos.y);
})`);
const modeChecks = await evaluate(`(() => {
  const result = {};
  const checks = [
    ["v", () => CONFIG.art.schematic],
    ["d", () => CONFIG.debug.enabled],
    ["l", () => CONFIG.lighting.enabled],
    ["a", () => adminPanel.visible],
  ];
  for (const [pressed, read] of checks) {
    const before = read();
    key = pressed;
    keyPressed({ preventDefault() {} });
    const after = read();
    keyPressed({ preventDefault() {} });
    result[pressed.toUpperCase()] = before !== after && read() === before;
  }
  return result;
})()`);
const fallback = await evaluate(`(() => {
  const originalImage = spriteLibrary.images.thief_down;
  const originalVelocity = thief.vel.copy();
  spriteLibrary.images.thief_down = null;
  thief.vel.set(0, 1);
  let passed = true;
  try { characterRenderer.drawThief(thief, 0); } catch (error) { passed = false; }
  spriteLibrary.images.thief_down = originalImage;
  thief.vel.set(originalVelocity);
  return passed;
})()`);
console.log(JSON.stringify({
  fps: levelFiveFps,
  beamOffsets,
  modeChecks,
  fallback,
  errors,
}, null, 2));
socket.close();
chrome.kill("SIGTERM");
