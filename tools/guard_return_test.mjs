#!/usr/bin/env node
import { spawn } from "node:child_process";

const chromePath = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const port = 9230;
const chrome = spawn(chromePath, [
  "--headless=new",
  `--remote-debugging-port=${port}`,
  "--user-data-dir=/private/tmp/night-heist-guard-return",
  "--no-first-run",
  "--disable-background-timer-throttling",
  "--disable-renderer-backgrounding",
  "about:blank",
], { stdio: "ignore" });

const wait = (milliseconds) => new Promise((resolve) =>
  setTimeout(resolve, milliseconds));

async function findPage() {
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

let socket;
try {
  const target = await findPage();
  socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });

  let nextId = 1;
  const pending = new Map();
  socket.addEventListener("message", (event) => {
    const message = JSON.parse(event.data);
    if (!message.id || !pending.has(message.id)) return;
    const request = pending.get(message.id);
    pending.delete(message.id);
    if (message.error) request.reject(new Error(message.error.message));
    else request.resolve(message.result);
  });

  const send = (method, params = {}) => {
    const id = nextId++;
    socket.send(JSON.stringify({ id, method, params }));
    return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
  };
  const evaluate = async (expression) => {
    const result = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (result.exceptionDetails) {
      throw new Error(result.exceptionDetails.exception?.description ||
        result.exceptionDetails.text);
    }
    return result.result.value;
  };

  await send("Runtime.enable");
  await send("Network.enable");
  await send("Network.setCacheDisabled", { cacheDisabled: true });
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1288,
    height: 941,
    deviceScaleFactor: 1,
    mobile: false,
  });
  await send("Page.navigate", { url: "http://127.0.0.1:8000/?level=1" });
  await wait(2500);
  const result = await evaluate(`(() => {
    noLoop();
    levelManager.loadLevel(0, true);
    gameState.start();
    thief.pos.set(width * 0.5, height * 0.5);
    thief.vel.set(0, 0);
    thief.noiseRadius = 0;
    const routeIds = guards.map((guard) => guard.pathIndex);
    guards.forEach((guard) => {
      guard.setLastSeenPoint(thief.pos);
      guard.lastSeenVel.set(0, 0);
      guard.changeState("CHASE");
    });
    const vision = {
      visible: false,
      closeVisible: false,
      occluded: false,
      distance: Infinity,
      effectiveRadius: CONFIG.detection.visionRadius,
      effectiveCloseRadius: CONFIG.detection.closeRadius,
    };
    for (let frame = 0; frame < 60; frame++) {
      for (const guard of guards) {
        guard.applyBehaviors({
          path: patrolPaths[guard.pathIndex], obstacles, guards, thief,
        });
        guard.update();
      }
    }
    const savedWaypoints = guards.map((guard) => guard.patrolWaypointIndex);
    guards.forEach((guard) => guard.changeState("RETURN"));
    let returnTargetOwned = true;
    let indexStableOnReturn = true;
    const resumed = guards.map(() => false);
    for (let frame = 0; frame < 3600; frame++) {
      for (let i = 0; i < guards.length; i++) {
        const guard = guards[i];
        const path = patrolPaths[guard.pathIndex];
        guard.updateDetection(vision);
        guard.updateState({ thief, vision, path });
        guard.applyBehaviors({ path, obstacles, guards, thief });
        if (frame === 0 && guard.state === "RETURN") {
          returnTargetOwned = returnTargetOwned &&
            p5.Vector.dist(guard.currentTarget,
              path.points[guard.patrolWaypointIndex]) < 0.01;
          indexStableOnReturn = indexStableOnReturn &&
            guard.patrolWaypointIndex === savedWaypoints[i];
        }
        if (guard.state === "PATROL") resumed[i] = true;
        guard.update();
      }
      if (resumed.every(Boolean)) break;
    }
    const minimumSeparation = Math.min(...guards.flatMap((guard, index) =>
      guards.slice(index + 1).map((other) =>
        p5.Vector.dist(guard.pos, other.pos))));
    return {
      routeIds,
      initialWaypoints: savedWaypoints,
      finalWaypoints: guards.map((guard) => guard.patrolWaypointIndex),
      states: guards.map((guard) => guard.state),
      resumed,
      returnTargetOwned,
      indexStableOnReturn,
      minimumSeparation,
      passed: new Set(routeIds).size === guards.length &&
        resumed.every(Boolean) &&
        guards.every((guard, index) => guard.pathIndex === routeIds[index]) &&
        returnTargetOwned &&
        indexStableOnReturn &&
        minimumSeparation > CONFIG.guard.separationDistance * 0.5,
    };
  })()`);
  console.log(JSON.stringify(result, null, 2));
  if (!result.passed) process.exitCode = 1;
} finally {
  socket?.close();
  chrome.kill("SIGTERM");
}
