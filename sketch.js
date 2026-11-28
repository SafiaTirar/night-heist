let thief;
let obstacles = [];
let mouseTarget;
let adminPanel;
let patrolPaths = [];
let guards = [];
let lootItems = [];
let exitZone;
let coins = [];
let noisePings = [];
let coinsRemaining = 0;
let gameState;
let hud;

function setup() {
  createCanvas(windowWidth, windowHeight);
  mouseTarget = createVector(mouseX, mouseY);
  gameState = new GameState(GAME_EVENTS);
  hud = new Hud();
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
  if (gameState.status === "playing") updateGame();
  drawGame();
  hud.draw(gameState, collectedLootCount(), lootItems.length, coinsRemaining);
}

function updateGame() {
  thief.applyBehaviors(mouseTarget, obstacles);
  thief.update();
  updateGuards();
  updateCoins();
  updateNoisePings();
  collectNearbyLoot();
  updateExit();
  checkGuardContact();
  gameState.update(guards);
}

function updateGuards() {
  for (let i = 0; i < guards.length; i++) {
    const guard = guards[i];
    const path = patrolPaths[guard.pathIndex];
    const vision = VisionSystem.evaluate(guard, thief, obstacles);
    guard.updateDetection(vision);
    guard.updateState({ thief, vision, path });
    guard.applyBehaviors({ path, obstacles, guards, thief });
    guard.update();
  }
}

function updateCoins() {
  const activeCoins = [];
  for (let i = 0; i < coins.length; i++) {
    const coin = coins[i];
    coin.applyBehaviors();
    coin.update(obstacles);
    if (coin.finished) {
      noisePings.push(new NoisePing(coin.pos.x, coin.pos.y, GAME_EVENTS));
    } else {
      activeCoins.push(coin);
    }
  }
  coins = activeCoins;
}

function updateNoisePings() {
  const activePings = [];
  for (let i = 0; i < noisePings.length; i++) {
    noisePings[i].update(guards);
    if (!noisePings[i].finished) activePings.push(noisePings[i]);
  }
  noisePings = activePings;
}

function collectNearbyLoot() {
  for (let i = 0; i < lootItems.length; i++) {
    const loot = lootItems[i];
    const pickupDistance = CONFIG.loot.pickupRadius + thief.r_pourDessin;
    if (!loot.collected && p5.Vector.dist(loot.pos, thief.pos) < pickupDistance) {
      loot.collect();
    }
  }
}

function updateExit() {
  exitZone.active = collectedLootCount() === lootItems.length;
  if (exitZone.active && exitZone.contains(thief)) gameState.win();
}

function drawGame() {
  if (CONFIG.debug.enabled) {
    for (let i = 0; i < patrolPaths.length; i++) patrolPaths[i].debugDraw();
  }
  exitZone.show();
  if (CONFIG.debug.enabled) exitZone.debugDraw();
  for (let i = 0; i < obstacles.length; i++) {
    obstacles[i].show();
    if (CONFIG.debug.enabled) obstacles[i].debugDraw();
  }
  for (let i = 0; i < lootItems.length; i++) {
    lootItems[i].show();
    if (CONFIG.debug.enabled) lootItems[i].debugDraw();
  }
  for (let i = 0; i < coins.length; i++) {
    coins[i].show();
    if (CONFIG.debug.enabled) coins[i].debugDraw();
  }
  for (let i = 0; i < noisePings.length; i++) {
    noisePings[i].show();
    if (CONFIG.debug.enabled) noisePings[i].debugDraw();
  }
  thief.show();
  if (CONFIG.debug.enabled) thief.debugDraw();
  for (let i = 0; i < guards.length; i++) {
    guards[i].show();
    if (CONFIG.debug.enabled) guards[i].debugDraw();
  }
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
  GAME_EVENTS.on("thiefCaught", () => gameState.lose("capturé"));
}

function resetGame() {
  gameState.reset();
  createObstacles();
  createPatrolPaths();
  thief = new Thief(
    width * CONFIG.level.thiefStart.x,
    height * CONFIG.level.thiefStart.y
  );
  createGuards();
  createLootAndExit();
  coins = [];
  noisePings = [];
  coinsRemaining = Math.max(0, Math.floor(CONFIG.coin.count));
  validateLevelPlacements();
}

function createObstacles() {
  obstacles = CONFIG.level.obstacles.map((data) =>
    new Obstacle(data.x * width, data.y * height, data.radius, data.color)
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
        path.addPoint(lerp(startX, endX, ratio), lerp(startY, endY, ratio));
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
    return new Guard(
      start.x,
      start.y,
      p5.Vector.sub(next, start),
      guardData.pathIndex,
      GAME_EVENTS
    );
  });
}

function createLootAndExit() {
  lootItems = CONFIG.level.loot.map((data) =>
    new Loot(data.x * width, data.y * height, GAME_EVENTS)
  );
  exitZone = new ExitZone(
    CONFIG.level.exit.x * width,
    CONFIG.level.exit.y * height,
    CONFIG.level.exit.radius
  );
}

function validateLevelPlacements() {
  const placements = [
    { name: "départ du voleur", pos: thief.pos },
    ...lootItems.map((loot, index) => ({ name: `butin ${index + 1}`, pos: loot.pos })),
    { name: "sortie", pos: exitZone.pos },
  ];
  for (let i = 0; i < placements.length; i++) {
    const placement = placements[i];
    for (let j = 0; j < obstacles.length; j++) {
      const minimum = obstacles[j].r_pourDessin +
        CONFIG.level.placementSafetyMargin;
      if (p5.Vector.dist(placement.pos, obstacles[j].pos) <= minimum) {
        console.warn(`[Niveau] ${placement.name} trop proche de l'obstacle ${j}`);
      }
    }
    for (let j = 0; j < guards.length; j++) {
      if (p5.Vector.dist(placement.pos, guards[j].pos) <
          CONFIG.level.guardStartClearance) {
        console.warn(`[Niveau] ${placement.name} trop proche du garde ${j}`);
      }
    }
  }
}

function collectedLootCount() {
  return lootItems.reduce(
    (total, loot) => total + (loot.collected ? 1 : 0),
    0
  );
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

function throwCoin() {
  if (gameState.status !== "playing" || coinsRemaining <= 0) return;
  const offset = createVector(mouseX - thief.pos.x, mouseY - thief.pos.y);
  offset.limit(CONFIG.coin.maxRange);
  const target = p5.Vector.add(thief.pos, offset);
  coins.push(new Coin(thief.pos.x, thief.pos.y, target));
  coinsRemaining--;
}

function keyPressed(event) {
  if (document.activeElement?.matches("input, select, textarea")) return;
  if (keyCode === 32) {
    if (event) event.preventDefault();
    throwCoin();
    return false;
  }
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
    if (forcedStates[pressed]) guards[0].forceState(forcedStates[pressed], thief);
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
  resetGame();
}
