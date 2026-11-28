let thief;
let obstacles = [];
let mouseTarget;
let adminPanel;
let patrolPath;
let guards = [];

function setup() {
  createCanvas(windowWidth, windowHeight);
  mouseTarget = createVector(mouseX, mouseY);
  createObstacles();
  createPatrolPath();
  thief = new Thief(
    width * CONFIG.thief.startX,
    height * CONFIG.thief.startY
  );
  createGuards();
  adminPanel = new AdminPanel();
  Vehicle.debug = CONFIG.debug.enabled;
  VisionSystem.runSelfTests();
}

function draw() {
  background(CONFIG.window.backgroundColor);
  // Évite toute désynchronisation : les tracés internes de Vehicle suivent D.
  Vehicle.debug = CONFIG.debug.enabled;
  mouseTarget.set(mouseX, mouseY);

  if (CONFIG.debug.enabled) {
    patrolPath.debugDraw();
  }

  for (let i = 0; i < obstacles.length; i++) {
    obstacles[i].show();
    if (CONFIG.debug.enabled) {
      obstacles[i].debugDraw();
    }
  }

  thief.applyBehaviors(mouseTarget, obstacles);
  thief.update();
  thief.show();
  if (CONFIG.debug.enabled) {
    thief.debugDraw();
  }

  for (let i = 0; i < guards.length; i++) {
    const guard = guards[i];
    guard.applyBehaviors(patrolPath, obstacles, guards);
    guard.update();
    guard.updateDetection(VisionSystem.evaluate(guard, thief, obstacles));
    guard.show();
    if (CONFIG.debug.enabled) {
      guard.debugDraw();
    }
  }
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

function createPatrolPath() {
  patrolPath = new Path(CONFIG.guard.pathRadius);
  const pathData = CONFIG.level.patrolPaths[0];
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
      patrolPath.addPoint(
        lerp(startX, endX, ratio),
        lerp(startY, endY, ratio)
      );
    }
  }
  patrolPath.validateObstacleClearance(obstacles);
}

function createGuards() {
  guards = [];
  const startIndices = [0, Math.floor(patrolPath.points.length * 0.5)];
  for (let i = 0; i < startIndices.length; i++) {
    const startIndex = startIndices[i];
    const start = patrolPath.points[startIndex];
    const next = patrolPath.points[(startIndex + 1) % patrolPath.points.length];
    const direction = p5.Vector.sub(next, start);
    guards.push(new Guard(start.x, start.y, direction));
  }
}

function keyPressed() {
  const pressed = key.toLowerCase();
  if (pressed === "d") {
    CONFIG.debug.enabled = !CONFIG.debug.enabled;
    Vehicle.debug = CONFIG.debug.enabled;
  } else if (pressed === "a") {
    adminPanel.toggleVisibility();
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  createObstacles();
  createPatrolPath();
  createGuards();
}
