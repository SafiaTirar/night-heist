#!/usr/bin/env node
import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";

const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9228;
const chrome = spawn(chromePath, [
  "--headless=new", `--remote-debugging-port=${port}`,
  "--user-data-dir=/private/tmp/night-heist-guard-stuck", "--no-first-run",
  "--disable-background-timer-throttling", "--disable-renderer-backgrounding",
  "--window-size=1288,941", "about:blank",
], { stdio: "ignore" });
const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
async function pageTarget() {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const targets = await fetch(`http://127.0.0.1:${port}/json`).then((r) => r.json());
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
const browserErrors = [];
socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (message.id && pending.has(message.id)) {
    const request = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result);
  }
  if (message.method === "Runtime.exceptionThrown") {
    browserErrors.push(message.params.exceptionDetails.text);
  }
  if (message.method === "Log.entryAdded" && message.params.entry.level === "error") {
    browserErrors.push(message.params.entry.text);
  }
});
function send(method, params = {}) {
  const id = nextId++;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}
async function evaluate(expression) {
  const result = await send("Runtime.evaluate", {
    expression, awaitPromise: true, returnByValue: true,
  });
  if (result.exceptionDetails) {
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text);
  }
  return result.result.value;
}
async function screenshot(path, clip) {
  const result = await send("Page.captureScreenshot", {
    format: "png", fromSurface: true, clip,
  });
  await writeFile(path, Buffer.from(result.data, "base64"));
}

await send("Runtime.enable");
await send("Log.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width: 1288, height: 941, deviceScaleFactor: 2, mobile: false,
});
await send("Page.navigate", { url: "http://127.0.0.1:8000/?level=1" });
await wait(2500);

const simulation = await evaluate(`(() => {
  noLoop();
  deltaTime = 1000 / 60;
  randomSeed(101);
  const invisible = { visible: false, closeVisible: false, occluded: false,
    distance: Infinity, effectiveRadius: CONFIG.detection.visionRadius,
    effectiveCloseRadius: CONFIG.detection.closeRadius };
  let guardUnstuck = 0;
  GAME_EVENTS.on("guardUnstuck", () => { guardUnstuck++; });
  const stepGuards = (useVision = false) => {
    for (let i = 0; i < guards.length; i++) {
      const guard = guards[i];
      const path = patrolPaths[guard.pathIndex];
      const vision = useVision
        ? VisionSystem.evaluate(guard, thief, obstacles)
        : invisible;
      guard.updateDetection(vision);
      guard.updateState({ thief, vision, path });
      guard.applyBehaviors({ path, obstacles, guards, thief });
      guard.update();
    }
  };
  const patrol = [];
  for (let levelIndex = 0; levelIndex < CONFIG.levels.length; levelIndex++) {
    levelManager.loadLevel(levelIndex, true);
    gameState.start();
    thief.pos.set(-10000, -10000);
    thief.vel.set(0, 0);
    thief.noiseRadius = 0;
    const low = guards.map(() => 0);
    const longest = guards.map(() => 0);
    const countBefore = guardUnstuck;
    for (let frame = 0; frame < 180 * 60; frame++) {
      stepGuards();
      for (let i = 0; i < guards.length; i++) {
        if (guards[i].state !== "CHASE" &&
            guards[i].vel.mag() < guards[i].maxSpeed * CONFIG.guard.stuckSpeedRatio) {
          low[i] += 1 / 60;
          longest[i] = Math.max(longest[i], low[i]);
        } else low[i] = 0;
      }
    }
    patrol.push({ level: levelIndex + 1,
      longestLowSeconds: longest.map((value) => +value.toFixed(3)),
      guardUnstuck: guardUnstuck - countBefore });
  }

  const displays = [];
  for (let levelIndex = 0; levelIndex < CONFIG.levels.length; levelIndex++) {
    for (let lootIndex = 0; lootIndex < CONFIG.levels[levelIndex].loot.length; lootIndex++) {
      levelManager.loadLevel(levelIndex, true);
      gameState.start();
      const display = obstacles.find((obstacle) => obstacle.loot === lootItems[lootIndex]);
      thief.pos.set(display.pos.x + display.r_pourDessin +
        CONFIG.guard.avoidanceWidth + CONFIG.guard.targetObstacleClearance,
        display.pos.y);
      thief.vel.set(0, 0);
      thief.noiseRadius = CONFIG.noise.maxRadius * 2;
      const low = guards.map(() => 0);
      const longest = guards.map(() => 0);
      const longestDetail = guards.map(() => null);
      const countBefore = guardUnstuck;
      for (let frame = 0; frame < 20 * 60; frame++) {
        stepGuards(true);
        for (let i = 0; i < guards.length; i++) {
          const near = p5.Vector.dist(guards[i].pos, display.pos) < 120;
          if (near && guards[i].state !== "CHASE" &&
              guards[i].vel.mag() < guards[i].maxSpeed * CONFIG.guard.stuckImmobileRatio) {
            low[i] += 1 / 60;
            if (low[i] > longest[i]) {
              longest[i] = low[i];
              longestDetail[i] = {
                guard: i + 1,
                state: guards[i].state,
                speed: guards[i].vel.mag(),
                targetDistance: p5.Vector.dist(guards[i].pos, guards[i].currentTarget),
                forces: Object.fromEntries(Object.entries(guards[i].debugForces)
                  .map(([name, force]) => [name, force.mag()])),
              };
            }
          } else low[i] = 0;
        }
      }
      displays.push({ level: levelIndex + 1, display: lootIndex + 1,
        longestLowSeconds: +Math.max(...longest).toFixed(3),
        detail: longestDetail[longest.indexOf(Math.max(...longest))],
        guardUnstuck: guardUnstuck - countBefore });
    }
  }

  levelManager.loadLevel(0, true);
  gameState.start();
  thief.noiseRadius = 0;
  for (let lootIndex = 0; lootIndex < lootItems.length; lootIndex++) {
    const display = obstacles.find((obstacle) => obstacle.loot === lootItems[lootIndex]);
    thief.pos.set(display.pos.x + display.r_pourDessin + CONFIG.loot.displayReach - 2,
      display.pos.y);
    for (let frame = 0; frame < 30; frame++) stepGuards();
    collectNearbyLoot();
  }
  const collectedLevel1 = collectedLootCount();
  const validation = levelManager.validateAllLevels().map((result) => ({
    level: result.level, valid: result.valid, warnings: result.warnings,
  }));
  return { patrol, displays, collectedLevel1, guardUnstuck, validation };
})()`);

const visibility = [];
for (const widthValue of [900, 1288, 1920]) {
  await send("Emulation.setDeviceMetricsOverride", {
    width: widthValue, height: 941, deviceScaleFactor: 2, mobile: false,
  });
  const metrics = await evaluate(`(() => {
    resizeCanvas(${widthValue}, 941);
    levelManager.loadLevel(0, true);
    gameState.start();
    redraw();
    const info = spriteLibrary.info("display_full");
    const radius = CONFIG.loot.displayRadius;
    const scale = Math.min((2 * radius) / info.baseW,
      (CONFIG.art.maxSpriteHeightRatio * 2 * radius) / info.h);
    const spriteHeight = info.h * scale;
    const tops = lootItems.map((loot) => loot.pos.y +
      CONFIG.art.baseOffset * radius - spriteHeight);
    return { width: ${widthValue}, displayX: lootItems[0].pos.x,
      minimumTop: CONFIG.ui.hudHeight +
      CONFIG.level.displayHudGap, tops, visible: tops.every((top) =>
        top >= CONFIG.ui.hudHeight + CONFIG.level.displayHudGap) };
  })()`);
  visibility.push(metrics);
  const displayX = metrics.displayX;
  await screenshot(`docs/traces/j1-after-top-display-${widthValue}.png`, {
    x: Math.max(0, displayX - 190), y: 0,
    width: Math.min(380, widthValue), height: 360, scale: 1,
  });
}

const fps = await evaluate(`(() => {
  resizeCanvas(1678, 941);
  levelManager.loadLevel(4, true);
  gameState.start();
  checkGuardContact = () => {};
  gameState.lose = () => {};
  CONFIG.alert.fillRate = 0;
  const frames = 90;
  const started = performance.now();
  redraw(frames);
  return frames / ((performance.now() - started) / 1000);
})()`);

const patrolFailure = simulation.patrol.some((level) =>
  level.longestLowSeconds.some((seconds) => seconds > 2));
const displayFailure = simulation.displays.some((display) =>
  display.longestLowSeconds > 3);
const validationFailure = simulation.validation.some((level) => !level.valid);
const ok = !patrolFailure && !displayFailure && !validationFailure &&
  simulation.collectedLevel1 === 4 && visibility.every((item) => item.visible) &&
  fps >= 55 && browserErrors.length === 0;
console.log(JSON.stringify({ ok, simulation, visibility,
  fps: +fps.toFixed(2), browserErrors }, null, 2));
socket.close();
chrome.kill("SIGTERM");
process.exitCode = ok ? 0 : 1;
