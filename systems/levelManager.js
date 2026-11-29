class LevelManager {
  constructor() {
    this.currentLevel = 0;
    this.validationResults = [];
  }

  get level() {
    return CONFIG.levels[this.currentLevel];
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
    lootItems = level.loot.map((data, lootIndex) =>
      new Loot(data.x * width, data.y * height, GAME_EVENTS, lootIndex)
    );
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
    const scaledObstacles = level.obstacles.map((obstacle) => ({
      x: obstacle.x * width,
      y: obstacle.y * height,
      r: obstacle.r,
    }));
    const sampledPaths = level.patrolPaths.map((path) => this.samplePath(path));

    for (let pathIndex = 0; pathIndex < sampledPaths.length; pathIndex++) {
      const path = sampledPaths[pathIndex];
      for (let pointIndex = 0; pointIndex < path.length; pointIndex++) {
        const start = path[pointIndex];
        const end = path[(pointIndex + 1) % path.length];
        for (let obstacleIndex = 0; obstacleIndex < scaledObstacles.length; obstacleIndex++) {
          const obstacle = scaledObstacles[obstacleIndex];
          const minimum = obstacle.r + CONFIG.avoid.detectionWidth +
            CONFIG.level.pathSafetyMargin;
          const distance = this.distancePointToSegment(obstacle, start, end);
          if (distance < minimum) {
            warn(`chemin ${pathIndex}, segment ${pointIndex}, obstacle ${obstacleIndex}: ` +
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

    this.validateReachability(level, scaledObstacles, placements, warn);
    for (let i = 0; i < warnings.length; i++) console.warn(warnings[i]);
    if (warnings.length === 0) {
      console.info(`[Niveau ${index + 1}] validation OK`);
    }
    return { level: index + 1, valid: warnings.length === 0, warnings };
  }

  validateReachability(level, obstaclesData, placements, warn) {
    const size = CONFIG.level.pathGridSize;
    const columns = Math.floor(width / size);
    const rows = Math.floor(height / size);
    const isFree = (column, row) => {
      const x = column * size + size * 0.5;
      const y = row * size + size * 0.5;
      for (let i = 0; i < obstaclesData.length; i++) {
        const obstacle = obstaclesData[i];
        if (Math.hypot(x - obstacle.x, y - obstacle.y) <=
            obstacle.r + CONFIG.avoid.detectionWidth) return false;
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
    for (let i = 1; i < placements.length; i++) {
      const column = constrain(Math.floor(placements[i].point.x / size), 0, columns - 1);
      const row = constrain(Math.floor(placements[i].point.y / size), 0, rows - 1);
      if (!visited.has(`${column},${row}`)) {
        warn(`${placements[i].name} inaccessible par flood fill`);
      }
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
