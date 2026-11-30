#!/usr/bin/env node
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const width = 1678;
const height = 941;
const source = await readFile(new URL("../config.js", import.meta.url), "utf8");
const context = {};
vm.createContext(context);
vm.runInContext(`${source}; globalThis.__config = CONFIG;`, context);
const CONFIG = context.__config;

function effective(level, name, baseValue) {
  const keys = {
    visionRadius: "visionRadiusMult",
    visionAngle: "visionAngleMult",
  };
  return baseValue * (level.difficulty[keys[name]] ?? 1);
}

function sampledPath(path) {
  const points = [];
  for (let index = 0; index < path.length; index++) {
    const start = path[index];
    const end = path[(index + 1) % path.length];
    const dx = (end.x - start.x) * width;
    const dy = (end.y - start.y) * height;
    const count = Math.max(1, Math.ceil(Math.hypot(dx, dy) /
      CONFIG.guard.pathPointSpacing));
    for (let sample = 0; sample < count; sample++) {
      const ratio = sample / count;
      points.push({
        x: (start.x + (end.x - start.x) * ratio) * width,
        y: (start.y + (end.y - start.y) * ratio) * height,
      });
    }
  }
  return points;
}

function guardStarts(level) {
  const paths = level.patrolPaths.map(sampledPath);
  return level.guards.map((guard, index) => {
    const path = paths[guard.pathIndex];
    const point = path[Math.floor(path.length * (guard.startFraction ?? 0))];
    return { id: index + 1, ...point };
  });
}

function lootReachability(level) {
  const size = 10;
  const columns = Math.floor(width / size);
  const rows = Math.floor(height / size);
  const obstacles = [
    ...level.obstacles.map((item) => ({
      x: item.x * width, y: item.y * height, r: item.r,
    })),
    ...level.loot.map((item) => ({
      x: item.x * width, y: item.y * height, r: 32,
    })),
  ];
  const clearance = CONFIG.thief.size;
  const free = (column, row) => {
    const x = column * size + size * 0.5;
    const y = row * size + size * 0.5;
    return y >= CONFIG.art.wallHeight && obstacles.every((obstacle) =>
      Math.hypot(x - obstacle.x, y - obstacle.y) > obstacle.r + clearance
    );
  };
  const start = [
    Math.floor(level.thiefStart.x * width / size),
    Math.floor(level.thiefStart.y * height / size),
  ];
  const queue = [start];
  const visited = new Set([start.join(",")]);
  for (let cursor = 0; cursor < queue.length; cursor++) {
    const [column, row] = queue[cursor];
    for (const [nextColumn, nextRow] of [
      [column + 1, row], [column - 1, row],
      [column, row + 1], [column, row - 1],
    ]) {
      const key = `${nextColumn},${nextRow}`;
      if (nextColumn >= 0 && nextColumn < columns && nextRow >= 0 &&
          nextRow < rows && !visited.has(key) && free(nextColumn, nextRow)) {
        visited.add(key);
        queue.push([nextColumn, nextRow]);
      }
    }
  }
  return level.loot.map((loot, index) => {
    const target = { x: loot.x * width, y: loot.y * height };
    const pickupDistance = 32 + CONFIG.loot.displayReach;
    const reachable = queue.some(([column, row]) => {
      const x = column * size + size * 0.5;
      const y = row * size + size * 0.5;
      return Math.hypot(x - target.x, y - target.y) <= pickupDistance;
    });
    return { loot: index + 1, x: target.x, y: target.y, reachable };
  });
}

for (let levelIndex = 0; levelIndex < CONFIG.levels.length; levelIndex++) {
  const level = CONFIG.levels[levelIndex];
  const decorative = level.obstacles
    .map((obstacle, index) => ({ ...obstacle, index }))
    .filter((obstacle) => obstacle.kind === "display" || obstacle.kind === "displayCase");
  console.log(JSON.stringify({
    level: levelIndex + 1,
    loot: level.loot.map((item, index) => ({
      id: index + 1, x: item.x * width, y: item.y * height,
    })),
    linkedDisplays: level.loot.length,
    decorativeDisplays: decorative.map((item) => ({
      obstacle: item.index + 1,
      x: item.x * width,
      y: item.y * height,
      r: item.r,
      kind: item.kind,
    })),
    reachability: lootReachability(level),
  }));

  if (level.cameras.length === 0) continue;
  const guards = guardStarts(level);
  const radius = effective(level, "visionRadius", CONFIG.detection.visionRadius);
  const visionAngle = effective(level, "visionAngle", CONFIG.detection.visionAngle);
  const mediumDistance = radius * 0.5;
  const crossingWidth = 2 * mediumDistance * Math.tan(visionAngle * Math.PI / 360);
  const blend = (0.5 - 0.3) / 0.7;
  const mediumMultiplier = (1 - 0.5 * 0.5) *
    (CONFIG.camera.nearFillMult +
      (CONFIG.camera.farFillMult - CONFIG.camera.nearFillMult) * blend);
  for (let cameraIndex = 0; cameraIndex < level.cameras.length; cameraIndex++) {
    const camera = level.cameras[cameraIndex];
    const position = { x: camera.x * width, y: camera.y * height };
    const guardDistances = guards.map((guard) => ({
      id: guard.id,
      distance: Math.hypot(guard.x - position.x, guard.y - position.y),
    })).sort((a, b) => a.distance - b.distance);
    console.log(JSON.stringify({
      level: levelIndex + 1,
      camera: cameraIndex + 1,
      position,
      baseAngle: camera.baseAngle,
      arc: camera.arc,
      sweepPeriod: camera.sweepPeriod,
      radius,
      visionAngle,
      fillRate: CONFIG.camera.fillRate,
      continuousSecondsToAlert: 1 / CONFIG.camera.fillRate,
      mediumSecondsToAlert: 1 / (CONFIG.camera.fillRate * mediumMultiplier),
      typicalCrossingSeconds: {
        walk: crossingWidth / (CONFIG.thief.maxSpeed * 60),
        sprint: crossingWidth /
          (CONFIG.thief.maxSpeed * CONFIG.thief.sprintMultiplier * 60),
      },
      nearestGuards: guardDistances,
      alertRadius: CONFIG.camera.alertRadius,
      guardsAlertedInitially: guardDistances.filter((item) =>
        item.distance <= CONFIG.camera.alertRadius).length,
    }));
  }
}
