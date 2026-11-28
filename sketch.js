let thief;
let obstacles = [];
let mouseTarget;
let adminPanel;
let patrolPaths = [];
let guards = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  mouseTarget = createVector(mouseX, mouseY);
  configureGameEvents();
  resetGame();
  adminPanel = new AdminPanel();
  Vehicle.debug = CONFIG.debug.enabled;
  VisionSystem.runSelfTests();
}

function draw() {
  background(CONFIG.window.backgroundColor);
  Vehicle.debug = CONFIG.debug.enabled;
  mouseTarget.set(mouseX, mouseY);

  if (CONFIG.debug.enabled) {
    for (let i = 0; i < patrolPaths.length; i++) {
      patrolPaths[i].debugDraw();
    }
  }

  for (let i = 0; i < obstacles.length; i++) {
    obstacles[i].show();
    if (CONFIG.debug.enabled) obstacles[i].debugDraw();
  }

  thief.applyBehaviors(mouseTarget, obstacles);
  thief.update();
  thief.show();
  if (CONFIG.debug.enabled) thief.debugDraw();

  for (let i = 0; i < guards.length; i++) {
    const guard = guards[i];
    const path = patrolPaths[guard.pathIndex];
    const vision = VisionSystem.evaluate(guard, thief, obstacles);
    guard.updateDetection(vision);
    guard.updateState({ thief, vision, path });
    guard.applyBehaviors({
      path,
      obstacles,
      guards,
      thief,
    });
    guard.update();
    guard.show();
    if (CONFIG.debug.enabled) guard.debugDraw();
  }

  checkGuardContact();
}

function configureGameEvents() {
  GAME_EVENTS.on("guardStateChanged", ({ guard, to }) => {
    if (to !== "CHASE") return;
    const alertPoint = guard.hasLastSeenPos ? guard.lastSeenPos : guard.pos;
    for (let i = 0; i < guards.length; i++) {
      const other = guards[i];
      const canReceiveAlert = other !== guard &&
        (other.state === "PATROL" || other.state === "RETURN");
      if (canReceiveAlert &&
          p5.Vector.dist(guard.pos, other.pos) <= CONFIG.guard.alarmRadius) {
        other.setInvestigationPoint(alertPoint);
        other.changeState("INVESTIGATE");
      }
    }
  });
}

function resetGame() {
  createObstacles();
  createPatrolPaths();
  thief = new Thief(
    width * CONFIG.thief.startX,
    height * CONFIG.thief.startY
  );
  createGuards();
}

function createObstacles() {
  obstacles = CONFIG.level.obstacles.map((data) =>
    new Obstacle(
      data.x * width,
      data.y * height,
      data.radius,
      data.color
    )
  );
}

function createPatrolPaths() {
  patrolPaths = CONFIG.level.patrolPaths.map((pathData) => {
    const path = new Path(CONFIG.guard.pathRadius);
    for (let i = 0; i < pathData.length; i++) {
      const start = pathData[i];
      const end = pathData[(i + 1) % pathData.length];
      const startX = start.x * width;
      const startY = start.y * height;
      const endX = end.x * width;
      const endY = end.y * height;
      const segmentLength = Math.hypot(endX - startX, endY - startY);
      const sampleCount = Math.max(
        1,
        Math.ceil(segmentLength / CONFIG.guard.pathPointSpacing)
      );
      for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex++) {
        const ratio = sampleIndex / sampleCount;
        path.addPoint(
          lerp(startX, endX, ratio),
          lerp(startY, endY, ratio)
        );
      }
    }
    path.validateObstacleClearance(obstacles);
    return path;
  });
}

function createGuards() {
  guards = CONFIG.guard.instances.map((guardData) => {
    const path = patrolPaths[guardData.pathIndex];
    const startIndex = Math.floor(path.points.length * guardData.startFraction);
    const start = path.points[startIndex];
    const next = path.points[(startIndex + 1) % path.points.length];
    const direction = p5.Vector.sub(next, start);
    return new Guard(
      start.x,
      start.y,
      direction,
      guardData.pathIndex,
      GAME_EVENTS
    );
  });
}

function checkGuardContact() {
  if (thief.caught) return;
  for (let i = 0; i < guards.length; i++) {
    const guard = guards[i];
    const contactRadius = guard.r_pourDessin + thief.r_pourDessin;
    if (p5.Vector.dist(guard.pos, thief.pos) < contactRadius) {
      thief.caught = true;
      GAME_EVENTS.emit("thiefCaught", { guard, thief });
      return;
    }
  }
}

function keyPressed() {
  if (document.activeElement?.matches("input, select, textarea")) return;
  const pressed = key.toLowerCase();
  if (pressed === "d") {
    CONFIG.debug.enabled = !CONFIG.debug.enabled;
    Vehicle.debug = CONFIG.debug.enabled;
  } else if (pressed === "a") {
    adminPanel.toggleVisibility();
  } else if (pressed === "r") {
    resetGame();
  } else if (CONFIG.debug.enabled && guards.length > 0) {
    const forcedStates = {
      "1": "PATROL",
      "2": "INVESTIGATE",
      "3": "CHASE",
      "4": "SEARCH",
      "5": "RETURN",
    };
    if (forcedStates[pressed]) {
      guards[0].forceState(forcedStates[pressed], thief);
    }
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  resetGame();
}
