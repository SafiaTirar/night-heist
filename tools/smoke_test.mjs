#!/usr/bin/env node
import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";

const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9224;
const chrome = spawn(chromePath, [
  "--headless=new",
  `--remote-debugging-port=${port}`,
  "--user-data-dir=/private/tmp/night-heist-h1-chrome",
  "--no-first-run",
  "--disable-background-timer-throttling",
  "--disable-renderer-backgrounding",
  "--window-size=1678,941",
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
const errors = [];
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

async function screenshot(path) {
  const result = await send("Page.captureScreenshot", {
    format: "png",
    fromSurface: true,
  });
  await writeFile(path, Buffer.from(result.data, "base64"));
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

const validation = await evaluate(`levelManager.validationResults.map((result) => ({
  level: result.level,
  valid: result.valid,
  warnings: result.warnings,
  displays: result.displayAudit,
}))`);

const lootChecks = await evaluate(`(() => {
  const results = [];
  for (let levelIndex = 0; levelIndex < CONFIG.levels.length; levelIndex++) {
    levelManager.loadLevel(levelIndex, true);
    const displays = obstacles.filter((obstacle) => obstacle.kind === "display");
    const linkedBefore = displays.length === lootItems.length &&
      displays.every((display) => display.loot && !display.loot.collected);
    for (const loot of lootItems) loot.collect();
    const emptied = displays.every((display) => display.loot.collected);
    results.push({ level: levelIndex + 1, displays: displays.length,
      loot: lootItems.length, linkedBefore, emptied });
  }
  return results;
})()`);

await evaluate(`
  levelManager.loadLevel(0, true);
  gameState.start();
  checkGuardContact = () => {};
  gameState.lose = () => {};
  mouseX = thief.pos.x;
  mouseY = thief.pos.y;
  true
`);
await wait(900);
await screenshot("docs/traces/h1-n1-loot.png");

const traversalResults = await evaluate(`(() => {
  noLoop();
  const originalSweep = CONFIG.camera.sweepSpeedMult;
  CONFIG.camera.sweepSpeedMult = 0;
  const run = (mode) => {
    levelManager.loadLevel(2, true);
    gameState.start();
    gameState.alertLevel = 0;
    const camera = cameras[0];
    camera.sweepTime = 0;
    camera.currentAngle = camera.baseAngle;
    camera.facing.set(Math.cos(camera.baseAngle), Math.sin(camera.baseAngle));
    const radius = levelManager.effective(
      "visionRadius", CONFIG.detection.visionRadius
    );
    const angle = levelManager.effective(
      "visionAngle", CONFIG.detection.visionAngle
    );
    const longitudinal = radius * (mode === "sprint" ? 0.2 : 0.55);
    const halfWidth = longitudinal * Math.tan(radians(angle * 0.5));
    const speed = CONFIG.thief.maxSpeed *
      (mode === "sprint" ? CONFIG.thief.sprintMultiplier : 1);
    thief.isSneaking = mode === "sneak";
    thief.isSprinting = mode === "sprint";
    const forward = p5.Vector.fromAngle(camera.baseAngle);
    const lateral = createVector(-forward.y, forward.x);
    let offset = -halfWidth - speed;
    let visibleFrames = 0;
    let alarmExposure = null;
    const frozen = createVector(0, 0);
    deltaTime = 1000 / 60;
    while (offset <= halfWidth + speed) {
      thief.pos.set(camera.pos)
        .add(forward.copy().mult(longitudinal))
        .add(lateral.copy().mult(offset));
      camera.updateCamera(thief, []);
      if (camera.visionResult.visible) visibleFrames++;
      if (camera.cooldownRemaining > 0 && alarmExposure === null) {
        alarmExposure = visibleFrames / 60;
        frozen.set(camera.alertPosition);
      }
      offset += speed;
    }
    const dispatched = camera.dispatchedGuardId;
    const guard = dispatched ? guards[dispatched - 1] : null;
    const frozenBeforeMove = guard
      ? p5.Vector.dist(guard.noisePoint, frozen) < 0.001
      : false;
    thief.pos.set(width - 20, height - 20);
    const frozenAfterMove = guard
      ? p5.Vector.dist(guard.noisePoint, frozen) < 0.001
      : false;
    let distanceBefore = null;
    let distanceAfter = null;
    if (guard) {
      distanceBefore = p5.Vector.dist(guard.pos, guard.noisePoint);
      const path = patrolPaths[guard.pathIndex];
      for (let frame = 0; frame < 120; frame++) {
        guard.applyBehaviors({ path, obstacles, guards, thief });
        guard.update();
      }
      distanceAfter = p5.Vector.dist(guard.pos, guard.noisePoint);
    }
    return {
      mode,
      alarm: camera.cooldownRemaining > 0,
      exposureSeconds: alarmExposure,
      visibleSeconds: visibleFrames / 60,
      dispatchedGuard: dispatched,
      alertedGuards: camera.alertedGuards.length,
      guardState: guard?.state ?? null,
      frozenBeforeMove,
      frozenAfterMove,
      guardMovedCloser: guard ? distanceAfter < distanceBefore : false,
      distanceBefore,
      distanceAfter,
      alertJump: gameState.alertLevel,
    };
  };
  const results = [run("walk"), run("sneak"), run("sprint")];
  CONFIG.camera.sweepSpeedMult = originalSweep;
  return results;
})()`);

await evaluate(`
  levelManager.loadLevel(2, true);
  gameState.start();
  CONFIG.camera.sweepSpeedMult = 0;
  cameras[0].raiseAlert(thief);
  loop();
  true
`);
await wait(250);
await screenshot("docs/traces/h1-n3-camera-alert.png");

await evaluate(`
  CONFIG.camera.sweepSpeedMult = 1;
  levelManager.loadLevel(4, true);
  gameState.start();
  checkGuardContact = () => {};
  gameState.lose = () => {};
  CONFIG.alert.fillRate = 0;
  mouseX = thief.pos.x;
  mouseY = thief.pos.y;
  true
`);
await wait(1200);
const before = await evaluate(`({ frame: frameCount, time: performance.now() })`);
await wait(5000);
const after = await evaluate(`({ frame: frameCount, time: performance.now() })`);
const fps = (after.frame - before.frame) / ((after.time - before.time) / 1000);

console.log(JSON.stringify({
  validation,
  lootChecks,
  traversalResults,
  fps,
  errors,
}, null, 2));
socket.close();
chrome.kill("SIGTERM");

if (errors.length || fps < 55 || validation.some((item) => !item.valid) ||
    lootChecks.some((item) => !item.linkedBefore || !item.emptied) ||
    !traversalResults[0].alarm || traversalResults[1].alarm ||
    !traversalResults[2].alarm || !traversalResults[0].guardMovedCloser) {
  process.exitCode = 1;
}
