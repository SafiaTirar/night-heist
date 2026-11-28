class VisionSystem {
  static canSee(guard, thief, obstacles) {
    return this.evaluate(guard, thief, obstacles).visible;
  }

  static evaluate(guard, thief, obstacles) {
    const guardData = guard.guardData ?? {};
    const chaseLocked = guard.state === "CHASE";
    const effectiveRadius = levelManager.effective(
      "visionRadius",
      CONFIG.detection.visionRadius,
      guardData
    ) * (chaseLocked ? CONFIG.guard.chaseVisionMult : 1) *
      (thief.isSneaking ? CONFIG.detection.sneakVisionMultiplier : 1);
    const toThiefX = thief.pos.x - guard.pos.x;
    const toThiefY = thief.pos.y - guard.pos.y;
    const distanceSq = toThiefX * toThiefX + toThiefY * toThiefY;
    const distance = Math.sqrt(distanceSq);
    const inRange = distance <= effectiveRadius;
    const effectiveCloseRadius = CONFIG.detection.closeRadius *
      (thief.isSneaking ? CONFIG.detection.sneakVisionMultiplier : 1);
    const inCloseRange = distance <= effectiveCloseRadius;

    const directionX = guard.facing.x;
    const directionY = guard.facing.y;

    let inAngle = true;
    if (!chaseLocked && distanceSq > 0) {
      const inverseDistance = 1 / distance;
      const directionDotTarget =
        directionX * toThiefX * inverseDistance +
        directionY * toThiefY * inverseDistance;
      const effectiveAngle = levelManager.effective(
        "visionAngle",
        CONFIG.detection.visionAngle,
        guardData
      );
      const halfAngleCosine = Math.cos(effectiveAngle * 0.5 * Math.PI / 180);
      inAngle = directionDotTarget >= halfAngleCosine;
    }

    let occluded = false;
    if (inRange || inCloseRange) {
      for (let i = 0; i < obstacles.length; i++) {
        if (this.segmentIntersectsCircle(
          guard.pos,
          thief.pos,
          obstacles[i].pos,
          obstacles[i].r_pourDessin
        )) {
          occluded = true;
          break;
        }
      }
    }

    return {
      visible: inRange && inAngle && !occluded,
      closeVisible: inCloseRange && !occluded,
      inRange,
      inCloseRange,
      inAngle,
      occluded,
      distance,
      effectiveRadius,
      effectiveCloseRadius,
      chaseLocked,
    };
  }

  static segmentIntersectsCircle(start, end, center, radius) {
    const segmentX = end.x - start.x;
    const segmentY = end.y - start.y;
    const lengthSq = segmentX * segmentX + segmentY * segmentY;
    if (lengthSq === 0) {
      return Math.hypot(start.x - center.x, start.y - center.y) <= radius;
    }
    const projection = Math.max(
      0,
      Math.min(
        1,
        ((center.x - start.x) * segmentX +
          (center.y - start.y) * segmentY) /
          lengthSq
      )
    );
    const closestX = start.x + projection * segmentX;
    const closestY = start.y + projection * segmentY;
    return Math.hypot(center.x - closestX, center.y - closestY) <= radius;
  }

  static runSelfTests() {
    const guard = {
      pos: createVector(0, 0),
      vel: createVector(1, 0),
      facing: createVector(1, 0),
    };
    const thief = { pos: createVector(50, 0), isSneaking: false };
    const visible = this.canSee(guard, thief, []);
    console[visible ? "info" : "error"](
      `[VisionSystem] visible: ${visible ? "OK" : "ÉCHEC"}`
    );

    thief.pos.set(-50, 0);
    const outsideAngle = !this.canSee(guard, thief, []);
    console[outsideAngle ? "info" : "error"](
      `[VisionSystem] hors angle: ${outsideAngle ? "OK" : "ÉCHEC"}`
    );

    thief.pos.set(50, 0);
    const obstacle = { pos: createVector(25, 0), r_pourDessin: 10 };
    const hidden = !this.canSee(guard, thief, [obstacle]);
    console[hidden ? "info" : "error"](
      `[VisionSystem] obstacle: ${hidden ? "OK" : "ÉCHEC"}`
    );
  }
}
