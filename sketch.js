let thief;
let obstacles = [];
let mouseTarget;
let adminPanel;
let patrolPaths = [];
let guards = [];
let cameras = [];
let lootItems = [];
let exitZone;
let coins = [];
let noisePings = [];
let coinsRemaining = 0;
let gameState;
let hud;
let uiLayer;
let levelManager;
let audioManager;
let menuScreen;
let screenShake;
let lightingSystem;
let particleSystem;
let floorRenderer;
let propRenderer;
let characterRenderer;
let spriteLibrary;
let artPerformanceFrames = 0;
let artPerformanceMilliseconds = 0;
let artPerformanceEvaluated = false;

function preload() {
  spriteLibrary = new SpriteLibrary();
  spriteLibrary.preload();
}

function setup() {
  createCanvas(windowWidth, windowHeight);
  CONFIG.debug.enabled = CONFIG.ADMIN && CONFIG.debug.enabled;
  mouseTarget = createVector(mouseX, mouseY);
  levelManager = new LevelManager();
  gameState = new GameState(GAME_EVENTS);
  audioManager = new AudioManager(GAME_EVENTS);
  screenShake = new ScreenShake();
  menuScreen = new MenuScreen(gameState, audioManager, GAME_EVENTS);
  lightingSystem = new LightingSystem();
  particleSystem = new ParticleSystem(GAME_EVENTS, () => thief);
  floorRenderer = new FloorRenderer();
  propRenderer = new PropRenderer();
  characterRenderer = new CharacterRenderer();
  hud = new Hud();
  uiLayer = new UiLayer(gameState, levelManager, audioManager, GAME_EVENTS);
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
  Vehicle.debug = CONFIG.debug.enabled;
  mouseTarget.set(mouseX, mouseY);
  if (gameState.status === "menu") {
    GAME_EVENTS.emit("audioFrame", {
      thief,
      alertLevel: gameState.alertLevel,
      status: gameState.status,
    });
    menuScreen.draw();
    return;
  }

  if (gameState.status === "playing") updateGame();
  checkArtPerformance();
  if (gameState.status !== "paused") particleSystem.update();
  if (gameState.alertLevel > CONFIG.feedback.alertShakeThreshold) {
    screenShake.shake(
      CONFIG.feedback.alertShakeAmplitude,
      CONFIG.feedback.alertShakeDuration
    );
  }
  screenShake.update();
  GAME_EVENTS.emit("audioFrame", {
    thief,
    alertLevel: gameState.alertLevel,
    status: gameState.status,
  });

  background(CONFIG.window.backgroundColor);
  const shakeOffset = screenShake.getOffset();
  push();
  translate(shakeOffset.x, shakeOffset.y);
  if (isIllustratedView()) floorRenderer.draw();
  drawWorldBelowLighting();
  lightingSystem.render({
    thief,
    guards,
    cameras,
    obstacles,
    lootItems,
    exitZone,
    noisePings,
  });
  lightingSystem.draw(cameras);
  lightingSystem.drawDust({ thief, guards, cameras },
    gameState.status === "playing");
  drawActors();
  particleSystem.draw();
  pop();
  drawAlertVignette();
  if (CONFIG.debug.enabled) hud.drawDebug(levelManager, thief, guards);
  uiLayer.draw();
}

function isIllustratedView() {
  return CONFIG.art.enabled && !CONFIG.art.schematic && !CONFIG.debug.enabled;
}

function checkArtPerformance() {
  if (levelManager.currentLevel !== CONFIG.levels.length - 1 ||
      CONFIG.debug.enabled || !CONFIG.art.enabled || artPerformanceEvaluated) return;
  artPerformanceFrames++;
  artPerformanceMilliseconds += deltaTime;
  if (artPerformanceFrames < CONFIG.art.performanceSampleFrames) return;
  const measuredFps = artPerformanceFrames /
    (artPerformanceMilliseconds / 1000);
  artPerformanceEvaluated = true;
  if (measuredFps < CONFIG.art.minimumFps && CONFIG.art.dustAmount > 0) {
    CONFIG.art.dustAmount = 0;
    console.warn(
      `[Rendu] ${measuredFps.toFixed(1)} FPS : poussière désactivée.`
    );
  } else if (measuredFps < CONFIG.art.minimumFps) {
    console.warn(
      `[Rendu] ${measuredFps.toFixed(1)} FPS malgré la poussière désactivée.`
    );
  }
}

function resetArtPerformance() {
  artPerformanceFrames = 0;
  artPerformanceMilliseconds = 0;
  artPerformanceEvaluated = false;
}

function drawAlertVignette() {
  const feedback = CONFIG.feedback;
  const alertRatio = constrain(
    (gameState.alertLevel - feedback.vignetteStart) / feedback.vignetteRange,
    0,
    1
  );
  const caughtOpacity = thief?.caught ? 0.72 : 0;
  const opacity = Math.max(
    alertRatio * feedback.vignetteIntensity,
    caughtOpacity * (0.78 + 0.22 * Math.sin(frameCount * 0.35))
  );
  if (opacity <= 0) return;
  const maximumRadius = Math.hypot(width, height) * 0.5;
  const gradient = drawingContext.createRadialGradient(
    width * 0.5,
    height * 0.5,
    maximumRadius * feedback.vignetteInnerRadius,
    width * 0.5,
    height * 0.5,
    maximumRadius * feedback.vignetteOuterRadius
  );
  const [red, green, blue] = feedback.vignetteColor;
  gradient.addColorStop(0, `rgba(${red}, ${green}, ${blue}, 0)`);
  gradient.addColorStop(1, `rgba(${red}, ${green}, ${blue}, ${opacity})`);
  push();
  noStroke();
  drawingContext.fillStyle = gradient;
  drawingContext.fillRect(0, 0, width, height);
  pop();
}

function updateGame() {
  thief.applyBehaviors(mouseTarget, obstacles);
  thief.update();
  updateGuards();
  updateCameras();
  updateCoins();
  updateNoisePings();
  collectNearbyLoot();
  updateExit();
  checkGuardContact();
  gameState.update(guards);
}

function updateCameras() {
  for (let i = 0; i < cameras.length; i++) {
    cameras[i].updateCamera(thief, obstacles);
  }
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
    const display = obstacles.find((obstacle) => obstacle.loot === loot);
    const pickupDistance = display
      ? display.r_pourDessin + CONFIG.loot.displayReach
      : CONFIG.loot.pickupRadius + thief.r_pourDessin;
    if (!loot.collected && p5.Vector.dist(loot.pos, thief.pos) < pickupDistance) {
      loot.collect();
    }
  }
}

function updateExit() {
  const wasActive = exitZone.active;
  exitZone.active = collectedLootCount() === lootItems.length;
  if (exitZone.active && !wasActive) GAME_EVENTS.emit("exitUnlocked");
  if (exitZone.active && exitZone.contains(thief)) gameState.win();
}

function drawWorldBelowLighting() {
  if (CONFIG.debug.enabled) {
    for (let i = 0; i < patrolPaths.length; i++) patrolPaths[i].debugDraw();
  }
  for (let i = 0; i < coins.length; i++) {
    coins[i].show();
    if (CONFIG.debug.enabled) coins[i].debugDraw();
  }
  for (let i = 0; i < noisePings.length; i++) {
    noisePings[i].show();
    if (CONFIG.debug.enabled) noisePings[i].debugDraw();
  }
}

function drawActors() {
  const renderables = [...obstacles, ...lootItems, exitZone, ...cameras, thief, ...guards];
  renderables.sort((a, b) =>
    (a.pos.y + (a.r_pourDessin || 0) * CONFIG.art.baseOffset) -
    (b.pos.y + (b.r_pourDessin || 0) * CONFIG.art.baseOffset));
  for (const item of renderables) item.show();
  if (CONFIG.debug.enabled) {
    for (const item of renderables) item.debugDraw?.();
  }
}

function configureGameEvents() {
  GAME_EVENTS.on("levelLoaded", () => resetArtPerformance());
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
  GAME_EVENTS.on("guardStateChanged", ({ to }) => {
    if (to === "CHASE") {
      screenShake.shake(
        CONFIG.feedback.chaseShakeAmplitude,
        CONFIG.feedback.chaseShakeDuration
      );
    }
  });
  GAME_EVENTS.on("thiefCaught", () => {
    screenShake.shake(
      CONFIG.feedback.caughtShakeAmplitude,
      CONFIG.feedback.caughtShakeDuration
    );
    gameState.lose("capturé");
  });
  GAME_EVENTS.on("cameraAlert", ({ camera, position }) => {
    const frozenPosition = position.copy();
    let dispatchedGuard = null;
    let closestDistanceSq = Infinity;
    for (let i = 0; i < guards.length; i++) {
      const guard = guards[i];
      if (guard.state === "CHASE") continue;
      const dx = guard.pos.x - frozenPosition.x;
      const dy = guard.pos.y - frozenPosition.y;
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq < closestDistanceSq) {
        closestDistanceSq = distanceSq;
        dispatchedGuard = guard;
      }
    }
    const alertedGuards = [];
    for (let i = 0; i < guards.length; i++) {
      const guard = guards[i];
      const inCameraRadius = guard.state !== "CHASE" &&
        p5.Vector.dist(camera.pos, guard.pos) <= CONFIG.camera.alertRadius;
      if (guard !== dispatchedGuard && !inCameraRadius) continue;
      guard.setInvestigationPoint(frozenPosition);
      guard.changeState("INVESTIGATE");
      alertedGuards.push(guard);
    }
    const dispatchedGuardId = dispatchedGuard
      ? guards.indexOf(dispatchedGuard) + 1
      : null;
    camera.setAlertFeedback(
      frozenPosition,
      alertedGuards,
      dispatchedGuardId
    );
    gameState.addAlert(CONFIG.camera.alertJump);
  });
}

function drawLevelDebug() {
  if (!CONFIG.ADMIN) return;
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
  if (gameState.status === "menu") {
    if (thief) thief.sprintHeld = false;
    menuScreen.handlePointerPressed(mouseX, mouseY);
    return false;
  }
  if (uiLayer.isOver(mouseX, mouseY) || gameState.status !== "playing") {
    uiLayer.pointerPressed(mouseX, mouseY);
    if (thief) thief.sprintHeld = false;
    return false;
  }
  const startedOnCanvas = event?.button === 0 &&
    event.target instanceof HTMLCanvasElement;
  if (thief) thief.sprintHeld = startedOnCanvas;
}

function mouseReleased() {
  if (thief) thief.sprintHeld = false;
  if (gameState.status === "menu") menuScreen.handlePointerReleased(mouseX, mouseY);
  else uiLayer.pointerReleased(mouseX, mouseY);
  return false;
}

function mouseWheel(event) {
  if (!CONFIG.ADMIN || !CONFIG.debug.enabled) return;
  hud.scrollDebug(event.delta);
  return false;
}

function throwCoin() {
  if (gameState.status !== "playing" || coinsRemaining <= 0 ||
      uiLayer.isOver(mouseX, mouseY)) return;
  const offset = createVector(mouseX - thief.pos.x, mouseY - thief.pos.y);
  offset.limit(CONFIG.coin.maxRange);
  const target = p5.Vector.add(thief.pos, offset);
  coins.push(new Coin(thief.pos.x, thief.pos.y, target));
  coinsRemaining--;
  GAME_EVENTS.emit("coinThrown", { thief, target });
}

function keyPressed(event) {
  if (document.activeElement?.matches("input, select, textarea")) return;
  if (keyCode === ENTER && gameState.status === "menu") {
    menuScreen.startGame();
    return false;
  }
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
  if (keyCode === ESCAPE && gameState.status === "menu") {
    menuScreen.commandsOpen = false;
    return false;
  }
  if (key === "+" || key === "=") {
    adjustUiScale(0.1);
    return false;
  } else if (key === "-" || key === "_") {
    adjustUiScale(-0.1);
    return false;
  } else if (pressed === "p") {
    gameState.togglePause();
    if (thief) {
      thief.sprintHeld = false;
      thief.sprintKeyHeld = false;
    }
  } else if (pressed === "m") {
    audioManager.toggleMute();
    if (adminPanel) adminPanel.refreshMuteButton();
  } else if (CONFIG.ADMIN && pressed === "d") {
    CONFIG.debug.enabled = !CONFIG.debug.enabled;
    Vehicle.debug = CONFIG.debug.enabled;
  } else if (CONFIG.ADMIN && pressed === "a") {
    adminPanel.toggleVisibility();
  } else if (pressed === "v") {
    CONFIG.art.schematic = !CONFIG.art.schematic;
    if (adminPanel) adminPanel.refresh();
  } else if (pressed === "l") {
    CONFIG.lighting.enabled = !CONFIG.lighting.enabled;
    if (adminPanel) adminPanel.refresh();
  } else if (pressed === "x" && gameState.status === "playing") {
    thief.sprintKeyHeld = true;
  } else if (pressed === "k" && CONFIG.debug.enabled) {
    gameState.addTime(30);
  } else if (pressed === "r") {
    if (gameState.status === "menu") return;
    if (gameState.status === "paused") gameState.togglePause();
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

function keyReleased() {
  if (key.toLowerCase() === "x" && thief) thief.sprintKeyHeld = false;
}

function windowResized() {
  if (thief) {
    thief.sprintHeld = false;
    thief.sprintKeyHeld = false;
  }
  resizeCanvas(windowWidth, windowHeight);
  lightingSystem.rebuild();
  levelManager.validateLevel(levelManager.level, levelManager.currentLevel);
  levelManager.loadLevel(levelManager.currentLevel);
}
