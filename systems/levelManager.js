class LevelManager {
  constructor() {
    this.currentLevel = 0;
    this.validationResults = [];
  }

  get level() {
    return CONFIG.levels[this.currentLevel];
  }

  wallHeight() {
    return Math.min(CONFIG.art.wallHeight, height * CONFIG.art.wallMaxHeightRatio);
  }

  playableTop() {
    return CONFIG.ui.hudHeight + this.wallHeight();
  }

  topBoundaryForce(vehicle) {
    if (vehicle.pos.y >= this.playableTop()) return createVector(0, 0);
    const desired = createVector(vehicle.vel.x, vehicle.maxSpeed).setMag(vehicle.maxSpeed);
    return p5.Vector.sub(desired, vehicle.vel).limit(vehicle.maxForce);
  }

  projectGuardTarget(point, guardPosition, obstacleList = obstacles) {
    // Une cible hors obstacle évite qu'arrive et avoid demandent deux directions opposées.
    const projectedTarget = point.copy();
    for (let i = 0; i < obstacleList.length; i++) {
      const obstacle = obstacleList[i];
      const minimum = obstacle.r_pourDessin + CONFIG.guard.avoidanceWidth;
      const dx = projectedTarget.x - obstacle.pos.x;
      const dy = projectedTarget.y - obstacle.pos.y;
      if (dx * dx + dy * dy >= minimum * minimum) continue;

      let directionPoint = projectedTarget;
      if (dx * dx + dy * dy < 1e-6) directionPoint = guardPosition;
      let direction = findProjection(
        obstacle.pos,
        directionPoint,
        p5.Vector.add(obstacle.pos, p5.Vector.sub(directionPoint, obstacle.pos))
      );
      direction = p5.Vector.sub(direction, obstacle.pos);
      if (direction.magSq() < 1e-6) direction.set(1, 0);
      direction.setMag(minimum + CONFIG.guard.targetObstacleClearance);
      projectedTarget.set(obstacle.pos).add(direction);
    }
    return projectedTarget;
  }

  effective(name, baseValue, guardData = {}) {
    if (name === "timeLimit") return baseValue * CONFIG.time.scale;
    const difficultyKey = {
      guardSpeed: "guardSpeedMult",
      visionRadius: "visionRadiusMult",
      visionAngle: "visionAngleMult",
      chaseSpeed: "chaseSpeedMult",
      alertFill: "alertFillMult",
      lostTime: "lostTimeMult",
      searchTime: "searchTimeMult",
      alarmRadius: "alarmRadiusMult",
      noise: "noiseMult",
      reactionTime: "reactionMult",
      chaseCap: "chaseCapRatio",
    }[name];
    let multiplier = difficultyKey
      ? this.level.difficulty[difficultyKey] ?? 1
      : 1;
    if (name === "guardSpeed") multiplier *= guardData.speedMult ?? 1;
    if (name === "visionRadius") multiplier *= guardData.visionMult ?? 1;
    return baseValue * multiplier;
  }

  guardSpeed(guardData, state) {
    const patrolSpeed = this.effective("guardSpeed", CONFIG.guard.maxSpeed, guardData);
    if (state !== "CHASE") return patrolSpeed;
    const requested = patrolSpeed *
      this.effective("chaseSpeed", CONFIG.guard.chaseSpeedMult, guardData);
    const chaseCapRatio = Math.min(
      this.effective("chaseCap", 1, guardData),
      CONFIG.guard.maxChaseCapRatio
    );
    return Math.min(requested, CONFIG.thief.maxSpeed * chaseCapRatio);
  }

  loadLevel(index, resetCampaign = false) {
    const previousStatus = gameState.status;
    this.currentLevel = constrain(index, 0, CONFIG.levels.length - 1);
    if (resetCampaign) gameState.resetCampaign();
    else gameState.resetLevel();

    const level = this.level;
    obstacles = level.obstacles.map((data, obstacleIndex) =>
      new Obstacle(
        data.x * width,
        data.y * height,
        data.r,
        CONFIG.level.obstacleColors[obstacleIndex % CONFIG.level.obstacleColors.length],
        data.kind ?? CONFIG.art.defaultObstacleKinds[
          obstacleIndex % CONFIG.art.defaultObstacleKinds.length
        ]
      )
    );
    patrolPaths = this.buildPaths(level.patrolPaths);
    thief = new Thief(level.thiefStart.x * width, level.thiefStart.y * height);
    guards = level.guards.map((guardData) => this.createGuard(guardData));
    cameras = level.cameras.map((cameraData) => new SecurityCamera(
      cameraData.x * width,
      cameraData.y * height,
      cameraData,
      GAME_EVENTS
    ));
    lootItems = level.loot.map((data, lootIndex) =>
      new Loot(data.x * width, data.y * height, GAME_EVENTS, lootIndex)
    );
    for (let lootIndex = 0; lootIndex < lootItems.length; lootIndex++) {
      const loot = lootItems[lootIndex];
      loot.inDisplay = true;
      const display = new Obstacle(
        loot.pos.x,
        loot.pos.y,
        CONFIG.loot.displayRadius,
        CONFIG.level.obstacleColors[lootIndex % CONFIG.level.obstacleColors.length],
        "display"
      );
      display.loot = loot;
      obstacles.push(display);
    }
    exitZone = new ExitZone(
      level.exit.x * width,
      level.exit.y * height,
      level.exit.r
    );
    coins = [];
    noisePings = [];
    coinsRemaining = level.coins;
    propRenderer.setTheme(level.theme.name);
    floorRenderer.rebuild(level, this.currentLevel);
    if (previousStatus === "menu") gameState.showMenu();
    if (previousStatus === "paused") gameState.togglePause();
    GAME_EVENTS.emit("levelLoaded", { level: this.currentLevel });
    if (adminPanel) adminPanel.refresh();
  }

  buildPaths(pathDataList) {
    return pathDataList.map((pathData) => {
      const path = new Path(CONFIG.guard.pathRadius);
      const sampled = this.samplePath(pathData);
      for (let i = 0; i < sampled.length; i++) {
        path.addPoint(sampled[i].x, sampled[i].y);
      }
      return path;
    });
  }

  samplePath(pathData) {
    const points = [];
    const safeTop = this.playableTop() + CONFIG.level.pathSafetyMargin;
    for (let i = 0; i < pathData.length; i++) {
      const start = pathData[i];
      const end = pathData[(i + 1) % pathData.length];
      const startX = start.x * width;
      const startY = Math.max(start.y * height, safeTop);
      const endX = end.x * width;
      const endY = Math.max(end.y * height, safeTop);
      const segmentLength = Math.hypot(endX - startX, endY - startY);
      const sampleCount = Math.max(
        1,
        Math.ceil(segmentLength / CONFIG.guard.pathPointSpacing)
      );
      for (let sampleIndex = 0; sampleIndex < sampleCount; sampleIndex++) {
        const ratio = sampleIndex / sampleCount;
        points.push({
          x: lerp(startX, endX, ratio),
          y: lerp(startY, endY, ratio),
        });
      }
    }
    return points;
  }

  createGuard(guardData) {
    const path = patrolPaths[guardData.pathIndex];
    const fraction = guardData.startFraction ?? 0;
    const startIndex = Math.floor(path.points.length * fraction);
    const start = path.points[startIndex];
    const next = path.points[(startIndex + 1) % path.points.length];
    return new Guard(
      start.x,
      start.y,
      p5.Vector.sub(next, start),
      guardData,
      GAME_EVENTS
    );
  }

  validateAllLevels() {
    this.validationResults = CONFIG.levels.map((level, index) =>
      this.validateLevel(level, index)
    );
    return this.validationResults;
  }

  validateLevel(level, index) {
    const warnings = [];
    const warn = (message) => warnings.push(`[Niveau ${index + 1}] ${message}`);
    const scaledObstacles = level.obstacles.map((obstacle, obstacleIndex) => ({
      x: obstacle.x * width,
      y: obstacle.y * height,
      r: obstacle.r,
      index: obstacleIndex,
      display: false,
    }));
    const displayObstacles = level.loot.map((loot, lootIndex) => ({
      x: loot.x * width,
      y: loot.y * height,
      r: CONFIG.loot.displayRadius,
      index: lootIndex,
      display: true,
    }));
    const pathObstacles = scaledObstacles.concat(displayObstacles);
    const sampledPaths = level.patrolPaths.map((path) => this.samplePath(path));

    for (let pathIndex = 0; pathIndex < sampledPaths.length; pathIndex++) {
      const path = sampledPaths[pathIndex];
      for (let pointIndex = 0; pointIndex < path.length; pointIndex++) {
        const start = path[pointIndex];
        const end = path[(pointIndex + 1) % path.length];
        for (let obstacleIndex = 0; obstacleIndex < pathObstacles.length; obstacleIndex++) {
          const obstacle = pathObstacles[obstacleIndex];
          const minimum = obstacle.r + CONFIG.avoid.detectionWidth +
            (obstacle.display
              ? CONFIG.level.displayPathSafetyMargin
              : CONFIG.level.pathSafetyMargin);
          const distance = this.distancePointToSegment(obstacle, start, end);
          if (distance < minimum) {
            const label = obstacle.display
              ? `vitrine ${obstacle.index + 1}`
              : `obstacle ${obstacle.index}`;
            warn(`chemin ${pathIndex}, segment ${pointIndex}, ${label}: ` +
              `${distance.toFixed(1)}px < ${minimum}px`);
          }
        }
      }
    }

    const thiefStart = {
      x: level.thiefStart.x * width,
      y: level.thiefStart.y * height,
    };
    const placements = [
      { name: "départ", point: thiefStart },
      ...level.loot.map((data, lootIndex) => ({
        name: `butin ${lootIndex + 1}`,
        point: { x: data.x * width, y: data.y * height },
      })),
      {
        name: "sortie",
        point: { x: level.exit.x * width, y: level.exit.y * height },
      },
    ];
    for (let pathIndex = 0; pathIndex < sampledPaths.length; pathIndex++) {
      const topPoint = sampledPaths[pathIndex].reduce(
        (minimum, point) => Math.min(minimum, point.y), Infinity);
      if (topPoint < this.playableTop()) {
        warn(`chemin ${pathIndex} au-dessus de la marge jouable: ` +
          `${topPoint.toFixed(1)}px < ${this.playableTop().toFixed(1)}px`);
      }
    }
    for (let placementIndex = 0; placementIndex < placements.length; placementIndex++) {
      if (placements[placementIndex].point.y < this.playableTop()) {
        warn(`${placements[placementIndex].name} au-dessus de la marge jouable`);
      }
    }
    for (let placementIndex = 0; placementIndex < placements.length; placementIndex++) {
      const placement = placements[placementIndex];
      for (let obstacleIndex = 0; obstacleIndex < scaledObstacles.length; obstacleIndex++) {
        const obstacle = scaledObstacles[obstacleIndex];
        const minimum = obstacle.r + CONFIG.level.placementSafetyMargin;
        const distance = Math.hypot(
          placement.point.x - obstacle.x,
          placement.point.y - obstacle.y
        );
        if (distance <= minimum) {
          warn(`${placement.name}, obstacle ${obstacleIndex}: ` +
            `${distance.toFixed(1)}px <= ${minimum}px`);
        }
      }
    }

    for (let pathIndex = 0; pathIndex < sampledPaths.length; pathIndex++) {
      const path = sampledPaths[pathIndex];
      for (let pointIndex = 0; pointIndex < path.length; pointIndex++) {
        const distance = Math.hypot(
          thiefStart.x - path[pointIndex].x,
          thiefStart.y - path[pointIndex].y
        );
        if (distance < CONFIG.level.thiefPathClearance) {
          warn(`départ à ${distance.toFixed(1)}px du chemin ${pathIndex}, ` +
            `point ${pointIndex}`);
          break;
        }
      }
    }

    for (let guardIndex = 0; guardIndex < level.guards.length; guardIndex++) {
      const guard = level.guards[guardIndex];
      if (!Number.isInteger(guard.pathIndex) || !sampledPaths[guard.pathIndex]) {
        warn(`garde ${guardIndex}: pathIndex ${guard.pathIndex} invalide`);
        continue;
      }
      const path = sampledPaths[guard.pathIndex];
      const startIndex = Math.floor(path.length * (guard.startFraction ?? 0));
      const start = path[startIndex];
      const distance = Math.hypot(thiefStart.x - start.x, thiefStart.y - start.y);
      if (distance < CONFIG.level.thiefPathClearance) {
        warn(`départ du garde ${guardIndex} à ${distance.toFixed(1)}px du voleur`);
      }
    }

    const displayAudit = this.validateDisplays(level, warn);
    this.validateDisplayVisibility(level, warn);
    const cameraCases = this.validateCameras(
      level,
      scaledObstacles,
      placements,
      warn
    );
    this.validateReachability(level, scaledObstacles, placements, warn);
    for (let i = 0; i < warnings.length; i++) console.warn(warnings[i]);
    if (warnings.length === 0) {
      console.info(`[Niveau ${index + 1}] validation OK`);
    }
    return {
      level: index + 1,
      valid: warnings.length === 0,
      warnings,
      displayAudit,
      cameraCases,
    };
  }

  validateDisplays(level, warn) {
    const decorative = [];
    for (let index = 0; index < level.obstacles.length; index++) {
      const obstacle = level.obstacles[index];
      if (obstacle.kind === "display" || obstacle.kind === "displayCase") {
        decorative.push({
          index: index + 1,
          x: obstacle.x,
          y: obstacle.y,
          kind: obstacle.kind,
        });
      }
    }
    const displayCount = level.loot.length + decorative.length;
    if (displayCount !== level.loot.length) {
      warn(`vitrines ${displayCount} != butins ${level.loot.length}; ` +
        `décoratives=${JSON.stringify(decorative)}`);
    }
    return {
      displayCount,
      lootCount: level.loot.length,
      decorative,
    };
  }

  validateDisplayVisibility(level, warn) {
    const info = spriteLibrary.info("display_full");
    if (!info) {
      warn("dimensions du sprite display_full indisponibles");
      return;
    }
    const radius = CONFIG.loot.displayRadius;
    const scale = Math.min(
      (2 * radius) / info.baseW,
      (CONFIG.art.maxSpriteHeightRatio * 2 * radius) / info.h
    );
    const spriteHeight = info.h * scale;
    const minimumTop = CONFIG.ui.hudHeight + CONFIG.level.displayHudGap;
    for (let lootIndex = 0; lootIndex < level.loot.length; lootIndex++) {
      const centerY = level.loot[lootIndex].y * height;
      const baseY = centerY + CONFIG.art.baseOffset * radius;
      const spriteTop = baseY - spriteHeight;
      if (spriteTop < minimumTop) {
        warn(`vitrine ${lootIndex + 1} masquée par le HUD: ` +
          `${spriteTop.toFixed(1)}px < ${minimumTop}px`);
      }
    }
  }

  validateCameras(level, obstaclesData, placements, warn) {
    const camerasData = level.cameras ?? [];
    const cases = [];
    if (camerasData.length === 0) return cases;
    const thiefStart = placements[0].point;

    for (let cameraIndex = 0; cameraIndex < camerasData.length; cameraIndex++) {
      const data = camerasData[cameraIndex];
      const camera = { x: data.x * width, y: data.y * height };
      for (let obstacleIndex = 0; obstacleIndex < obstaclesData.length; obstacleIndex++) {
        const obstacle = obstaclesData[obstacleIndex];
        const distance = Math.hypot(camera.x - obstacle.x, camera.y - obstacle.y);
        const minimum = obstacle.r + CONFIG.camera.obstacleClearance;
        if (distance < minimum) {
          warn(`caméra ${cameraIndex + 1}, obstacle ${obstacleIndex}: ` +
            `${distance.toFixed(1)}px < ${minimum}px`);
        }
      }
      const startDistance = Math.hypot(
        camera.x - thiefStart.x,
        camera.y - thiefStart.y
      );
      if (startDistance < CONFIG.camera.startClearance) {
        warn(`caméra ${cameraIndex + 1} à ${startDistance.toFixed(1)}px du départ`);
      }
      if (this.cameraPointVisible(
        level,
        data,
        camera,
        thiefStart,
        obstaclesData,
        radians(data.baseAngle)
      )) {
        warn(`départ visible par la caméra ${cameraIndex + 1} à t=0`);
      }
    }

    this.validateCameraReachability(
      level,
      camerasData,
      obstaclesData,
      placements,
      cases,
      warn
    );
    for (let i = 0; i < cases.length; i++) console.info(cases[i]);
    return cases;
  }

  validateCameraReachability(
    level,
    camerasData,
    obstaclesData,
    placements,
    cases,
    warn
  ) {
    const size = CONFIG.camera.validationGridSize;
    const columns = Math.max(1, Math.floor(width / size));
    const rows = Math.max(1, Math.floor(height / size));
    const safeCache = new Map();
    const isSafe = (column, row) => {
      const key = `${column},${row}`;
      if (safeCache.has(key)) return safeCache.get(key);
      const point = {
        x: column * size + size * 0.5,
        y: row * size + size * 0.5,
      };
      let safe = true;
      for (let i = 0; i < obstaclesData.length; i++) {
        if (Math.hypot(point.x - obstaclesData[i].x,
          point.y - obstaclesData[i].y) <= obstaclesData[i].r) {
          safe = false;
          break;
        }
      }
      for (let i = 0; safe && i < camerasData.length; i++) {
        const camera = {
          x: camerasData[i].x * width,
          y: camerasData[i].y * height,
        };
        const ratio = this.cameraExposureRatio(
          level,
          camerasData[i],
          camera,
          point,
          obstaclesData
        );
        if (ratio > 0.5) safe = false;
      }
      safeCache.set(key, safe);
      return safe;
    };

    const startColumn = constrain(
      Math.floor(placements[0].point.x / size), 0, columns - 1
    );
    const startRow = constrain(
      Math.floor(placements[0].point.y / size), 0, rows - 1
    );
    if (!isSafe(startColumn, startRow)) {
      warn("départ sans route sûre vis-à-vis des caméras");
      return;
    }
    const visited = new Set([`${startColumn},${startRow}`]);
    const queue = [[startColumn, startRow]];
    const neighbors = [
      [1, 0], [-1, 0], [0, 1], [0, -1],
      [1, 1], [1, -1], [-1, 1], [-1, -1],
    ];
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const [column, row] = queue[cursor];
      for (let i = 0; i < neighbors.length; i++) {
        const nextColumn = column + neighbors[i][0];
        const nextRow = row + neighbors[i][1];
        const key = `${nextColumn},${nextRow}`;
        if (nextColumn >= 0 && nextColumn < columns && nextRow >= 0 &&
            nextRow < rows && !visited.has(key) && isSafe(nextColumn, nextRow)) {
          visited.add(key);
          queue.push([nextColumn, nextRow]);
        }
      }
    }

    for (let placementIndex = 1; placementIndex < placements.length; placementIndex++) {
      const placement = placements[placementIndex];
      const column = constrain(Math.floor(placement.point.x / size), 0, columns - 1);
      const row = constrain(Math.floor(placement.point.y / size), 0, rows - 1);
      if (!visited.has(`${column},${row}`)) {
        warn(`${placement.name} sans route dont l'exposition caméra reste <= 50 %`);
      }
      for (let cameraIndex = 0; cameraIndex < camerasData.length; cameraIndex++) {
        const data = camerasData[cameraIndex];
        const ratio = this.cameraExposureRatio(
          level,
          data,
          { x: data.x * width, y: data.y * height },
          placement.point,
          obstaclesData
        );
        if (ratio >= CONFIG.camera.borderlineRatio && ratio <= 0.5) {
          cases.push(
            `[Caméras] ${placement.name} / caméra ${cameraIndex + 1}: ` +
            `cas limite ${(ratio * 100).toFixed(0)} % de la période`
          );
        }
      }
    }
  }

  cameraExposureRatio(level, data, camera, point, obstaclesData) {
    let visibleSamples = 0;
    const samples = CONFIG.camera.validationSamples;
    for (let sample = 0; sample < samples; sample++) {
      const phase = TWO_PI * sample / samples;
      const heading = radians(data.baseAngle) +
        radians(data.arc) * 0.5 * Math.sin(phase);
      if (this.cameraPointVisible(
        level, data, camera, point, obstaclesData, heading
      )) visibleSamples++;
    }
    return visibleSamples / samples;
  }

  cameraPointVisible(level, data, camera, point, obstaclesData, heading) {
    const dx = point.x - camera.x;
    const dy = point.y - camera.y;
    const distance = Math.hypot(dx, dy);
    const radius = CONFIG.detection.visionRadius *
      (level.difficulty.visionRadiusMult ?? 1);
    if (distance > radius || distance === 0) return false;
    const targetHeading = Math.atan2(dy, dx);
    const angleDelta = Math.abs(Math.atan2(
      Math.sin(targetHeading - heading),
      Math.cos(targetHeading - heading)
    ));
    const halfAngle = radians(CONFIG.detection.visionAngle *
      (level.difficulty.visionAngleMult ?? 1) * 0.5);
    if (angleDelta > halfAngle) return false;
    for (let i = 0; i < obstaclesData.length; i++) {
      if (VisionSystem.segmentIntersectsCircle(
        camera,
        point,
        obstaclesData[i],
        obstaclesData[i].r
      )) return false;
    }
    return true;
  }

  validateReachability(level, obstaclesData, placements, warn) {
    const size = CONFIG.level.pathGridSize;
    const columns = Math.floor(width / size);
    const rows = Math.floor(height / size);
    const displayObstacles = level.loot.map((loot) => ({
      x: loot.x * width,
      y: loot.y * height,
      r: CONFIG.loot.displayRadius,
    }));
    const allObstacles = obstaclesData.concat(displayObstacles);
    const isFree = (column, row) => {
      const x = column * size + size * 0.5;
      const y = row * size + size * 0.5;
      if (y < this.playableTop() + CONFIG.thief.size) return false;
      for (let i = 0; i < allObstacles.length; i++) {
        const obstacle = allObstacles[i];
        if (Math.hypot(x - obstacle.x, y - obstacle.y) <=
            obstacle.r + CONFIG.thief.size) return false;
      }
      return true;
    };
    const startColumn = constrain(Math.floor(level.thiefStart.x * width / size), 0, columns - 1);
    const startRow = constrain(Math.floor(level.thiefStart.y * height / size), 0, rows - 1);
    if (!isFree(startColumn, startRow)) {
      warn("cellule de départ bloquée pour le flood fill");
      return;
    }
    const visited = new Set([`${startColumn},${startRow}`]);
    const queue = [[startColumn, startRow]];
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const [column, row] = queue[cursor];
      const neighbors = [
        [column + 1, row], [column - 1, row],
        [column, row + 1], [column, row - 1],
      ];
      for (let i = 0; i < neighbors.length; i++) {
        const [nextColumn, nextRow] = neighbors[i];
        const key = `${nextColumn},${nextRow}`;
        if (nextColumn >= 0 && nextColumn < columns && nextRow >= 0 &&
            nextRow < rows && !visited.has(key) && isFree(nextColumn, nextRow)) {
          visited.add(key);
          queue.push([nextColumn, nextRow]);
        }
      }
    }
    for (let i = 0; i < level.loot.length; i++) {
      const target = placements[i + 1].point;
      const pickupDistance = CONFIG.loot.displayRadius + CONFIG.loot.displayReach;
      let reachable = false;
      for (let cursor = 0; cursor < queue.length && !reachable; cursor++) {
        const [column, row] = queue[cursor];
        const x = column * size + size * 0.5;
        const y = row * size + size * 0.5;
        reachable = Math.hypot(x - target.x, y - target.y) <= pickupDistance;
      }
      if (!reachable) warn(`butin ${i + 1} inaccessible par flood fill à portée`);
    }
    const exitPlacement = placements[placements.length - 1];
    const exitColumn = constrain(
      Math.floor(exitPlacement.point.x / size), 0, columns - 1
    );
    const exitRow = constrain(
      Math.floor(exitPlacement.point.y / size), 0, rows - 1
    );
    if (!visited.has(`${exitColumn},${exitRow}`)) {
      warn(`${exitPlacement.name} inaccessible par flood fill`);
    }
  }

  distancePointToSegment(point, start, end) {
    const segmentX = end.x - start.x;
    const segmentY = end.y - start.y;
    const lengthSq = segmentX * segmentX + segmentY * segmentY;
    if (lengthSq === 0) return Math.hypot(point.x - start.x, point.y - start.y);
    const ratio = Math.max(0, Math.min(1,
      ((point.x - start.x) * segmentX + (point.y - start.y) * segmentY) /
      lengthSq
    ));
    return Math.hypot(
      point.x - (start.x + ratio * segmentX),
      point.y - (start.y + ratio * segmentY)
    );
  }
}
