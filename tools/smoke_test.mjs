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
  "--disable-features=CalculateNativeWinOcclusion,IntensiveWakeUpThrottling",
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
await send("Network.enable");
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Page.bringToFront");
await send("Emulation.setDeviceMetricsOverride", {
  width: 1678,
  height: 941,
  deviceScaleFactor: 1,
  mobile: false,
});
await send("Page.navigate", { url: "http://127.0.0.1:8000/?level=2" });
await wait(2500);

await screenshot("docs/traces/i1-menu-1672.png");
const uiChecks = await evaluate(`(() => ({
  menuBackground: spriteLibrary.ok("menu_bg"),
  uiClasses: [UiLayer, EndScreen, UiButton].every((value) => typeof value === "function"),
  hudHeight: CONFIG.ui.hudHeight,
  playableTop: levelManager.playableTop(),
  menuStatus: gameState.status,
  recordKey: CONFIG.ui.recordKey,
}))()`);

const playStarts = await evaluate(`(async () => {
  audioManager.init = async () => {};
  menuScreen.layout();
  const x = menuScreen.playButton.x + menuScreen.playButton.width * 0.5;
  const y = menuScreen.playButton.y + menuScreen.playButton.height * 0.5;
  menuScreen.handlePointerPressed(x, y);
  menuScreen.handlePointerReleased(x, y);
  await new Promise((resolve) => setTimeout(resolve,
    (CONFIG.audio.ambience.menuIntroDuration + 0.5) * 1000));
  return gameState.status === "playing";
})()`);
await wait(400);
await screenshot("docs/traces/i1-hud-1672.png");

async function captureHudWidths(label) {
  const metrics = [];
  for (const widthValue of [900, 1288, 1920]) {
    await send("Emulation.setDeviceMetricsOverride", {
      width: widthValue,
      height: 720,
      deviceScaleFactor: 2,
      mobile: false,
    });
    await evaluate(`resizeCanvas(${widthValue}, 720);
      floorRenderer.rebuild(levelManager.level, levelManager.currentLevel);
      lightingSystem.rebuild(); hud.rebuild(); true`);
    await wait(140);
    await screenshot(`docs/traces/i2-${label}-${widthValue}.png`);
    metrics.push(await evaluate(`({ width: ${widthValue}, ...hud.metrics,
      pauseLeft: uiLayer.pauseButton.x,
      contentRight: Math.max(...Object.values(hud.layoutData.slots)
        .map((slot) => slot.x + slot.width)) })`));
  }
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1678, height: 941, deviceScaleFactor: 1, mobile: false,
  });
  await evaluate(`resizeCanvas(1678, 941);
    floorRenderer.rebuild(levelManager.level, levelManager.currentLevel);
    lightingSystem.rebuild(); hud.rebuild(); true`);
  return metrics;
}
const hudSizing = await captureHudWidths("after");
const interactionChecks = await evaluate(`(() => {
  const pauseX = uiLayer.pauseButton.x + uiLayer.pauseButton.width * 0.5;
  const pauseY = uiLayer.pauseButton.y + uiLayer.pauseButton.height * 0.5;
  const hudBlocksWorld = uiLayer.isOver(pauseX, pauseY) &&
    uiLayer.isOver(width * 0.5, CONFIG.ui.hudHeight * 0.5);
  uiLayer.togglePause();
  const paused = gameState.status === "paused";
  uiLayer.togglePause();
  return { hudBlocksWorld, paused, resumed: gameState.status === "playing" };
})()`);
const scaleControls = await evaluate(`(() => {
  setUiScale("auto");
  const automatic = getUiScale();
  adjustUiScale(0.1);
  const increased = getUiScale();
  const stored = Number(localStorage.getItem(CONFIG.ui.scaleStorageKey));
  adjustUiScale(-0.1);
  setUiScale("auto");
  return { automatic, increased, stored,
    works: increased > automatic && stored === increased };
})()`);
await evaluate(`gameState.togglePause()`);
await wait(120);
await screenshot("docs/traces/i1-pause-1672.png");
await evaluate(`gameState.togglePause()`);

await evaluate(`
  levelManager.loadLevel(4, true);
  checkGuardContact = () => {};
  gameState.lose = () => {};
  CONFIG.alert.fillRate = 0;
  mouseX = thief.pos.x;
  mouseY = thief.pos.y;
  true
`);
await wait(1200);
const fps = await evaluate(`(() => {
  noLoop();
  const sampleFrames = 90;
  const startedAt = performance.now();
  redraw(sampleFrames);
  const measured = sampleFrames / ((performance.now() - startedAt) / 1000);
  loop();
  return measured;
})()`);

await evaluate(`levelManager.loadLevel(0, true); gameState.win()`);
await wait(250);
await screenshot("docs/traces/i1-victory-1672.png");
const recordsCheck = await evaluate(`(() => {
  const records = JSON.parse(localStorage.getItem(CONFIG.ui.recordKey) || "{}");
  return Number.isFinite(records.level1);
})()`);
await evaluate(`levelManager.loadLevel(0, true); gameState.start(); gameState.lose("capturé")`);
await wait(250);
await screenshot("docs/traces/i1-failure-1672.png");

async function captureResponsive(widthValue, path) {
  await send("Emulation.setDeviceMetricsOverride", {
    width: widthValue,
    height: 941,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await evaluate(`resizeCanvas(${widthValue}, 941);
    floorRenderer.rebuild(levelManager.level, levelManager.currentLevel);
    hud.rebuild(); gameState.showMenu(); true`);
  await wait(180);
  await screenshot(path);
}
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

await captureResponsive(900, "docs/traces/i1-menu-900.png");
await captureResponsive(2576, "docs/traces/i1-menu-2576.png");

console.log(JSON.stringify({
  validation,
  lootChecks,
  traversalResults,
  uiChecks,
  interactionChecks,
  scaleControls,
  playStarts,
  recordsCheck,
  hudSizing,
  fps,
  errors,
}, null, 2));
socket.close();
chrome.kill("SIGTERM");

if (errors.length || fps < 55 || validation.some((item) => !item.valid) ||
    !uiChecks.menuBackground || !uiChecks.uiClasses ||
    uiChecks.menuStatus !== "menu" || !interactionChecks.hudBlocksWorld ||
    !interactionChecks.paused || !interactionChecks.resumed ||
    !scaleControls.works || !playStarts ||
    !recordsCheck || hudSizing.some((item) => item.contentRight > item.pauseLeft ||
      (item.width === 1288 && (item.valueCssPx < 24 || item.labelCssPx < 12))) ||
    hudSizing.some((item) => item.meterWidthCssPx < 150) ||
    lootChecks.some((item) => !item.linkedBefore || !item.emptied) ||
    !traversalResults[0].alarm || traversalResults[1].alarm ||
    !traversalResults[2].alarm || !traversalResults[0].guardMovedCloser) {
  process.exitCode = 1;
}
