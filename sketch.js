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
let levelManager;

function setup() {
  createCanvas(windowWidth, windowHeight);
  mouseTarget = createVector(mouseX, mouseY);
  levelManager = new LevelManager();
  gameState = new GameState(GAME_EVENTS);
  hud = new Hud();
  configureGameEvents();
  levelManager.validateAllLevels();
  const requestedLevel = Number(
    new URLSearchParams(window.location.search).get("level")
  );
  const startLevel = Number.isInteger(requestedLevel) && requestedLevel >= 1
    ? requestedLevel - 1
    : 0;
  levelManager.loadLevel(startLevel, true);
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
  if (CONFIG.debug.enabled) drawLevelDebug();
  hud.draw(
    gameState,
    levelManager,
    thief,
    collectedLootCount(),
    lootItems.length,
    coinsRemaining
  );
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
      const alarmRadius = levelManager.effective(
        "alarmRadius",
        CONFIG.guard.alarmRadius,
        guard.guardData
      );
      if (canReceiveAlert &&
          p5.Vector.dist(guard.pos, other.pos) <= alarmRadius) {
        other.setInvestigationPoint(alertPoint);
        other.changeState("INVESTIGATE");
      }
    }
  });
  GAME_EVENTS.on("thiefCaught", () => gameState.lose("capturé"));
}

function drawLevelDebug() {
  const difficulty = levelManager.level.difficulty;
  const lines = [
    `N${levelManager.currentLevel + 1} ${levelManager.level.name}`,
    Object.entries(difficulty).map(([name, value]) => `${name}:${value}`).join(" "),
    guards.map((guard, index) =>
      `G${index + 1} poursuite:${levelManager.guardSpeed(guard.guardData, "CHASE").toFixed(2)}`
    ).join(" · "),
  ];
  push();
  noStroke();
  fill(CONFIG.debug.fpsColor);
  textSize(CONFIG.debug.smallTextSize);
  textAlign(LEFT, BOTTOM);
  for (let i = 0; i < lines.length; i++) {
    text(lines[i], 16, height - 16 - (lines.length - 1 - i) * 16);
  }
  pop();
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
    const contactRadius = (guard.r_pourDessin + thief.r_pourDessin) *
      CONFIG.guard.captureRatio;
    if (p5.Vector.dist(guard.pos, thief.pos) < contactRadius) {
      thief.caught = true;
      GAME_EVENTS.emit("thiefCaught", { guard, thief });
      return;
    }
  }
}

function mousePressed(event) {
  const startedOnCanvas = event?.button === 0 &&
    event.target instanceof HTMLCanvasElement;
  if (thief) thief.sprintHeld = startedOnCanvas;
}

function mouseReleased() {
  if (thief) thief.sprintHeld = false;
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
  if (keyCode === ENTER && gameState.status === "won" &&
      levelManager.currentLevel < CONFIG.levels.length - 1) {
    levelManager.loadLevel(levelManager.currentLevel + 1);
    return false;
  }
  const pressed = key.toLowerCase();
  if (pressed === "d") {
    CONFIG.debug.enabled = !CONFIG.debug.enabled;
    Vehicle.debug = CONFIG.debug.enabled;
  } else if (pressed === "a") {
    adminPanel.toggleVisibility();
  } else if (pressed === "r") {
    const restartCampaign = gameState.status === "won" &&
      levelManager.currentLevel === CONFIG.levels.length - 1;
    levelManager.loadLevel(restartCampaign ? 0 : levelManager.currentLevel,
      restartCampaign);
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
  if (thief) thief.sprintHeld = false;
  resizeCanvas(windowWidth, windowHeight);
  levelManager.validateLevel(levelManager.level, levelManager.currentLevel);
  levelManager.loadLevel(levelManager.currentLevel);
}
