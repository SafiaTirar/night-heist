let thief;
let obstacles = [];
let mouseTarget;
let adminPanel;

function setup() {
  createCanvas(windowWidth, windowHeight);
  mouseTarget = createVector(mouseX, mouseY);
  createObstacles();
  thief = new Thief(
    width * CONFIG.thief.startX,
    height * CONFIG.thief.startY
  );
  adminPanel = new AdminPanel();
  Vehicle.debug = CONFIG.debug.enabled;
}

function draw() {
  background(CONFIG.window.backgroundColor);
  mouseTarget.set(mouseX, mouseY);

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
}
