class Path {
  constructor(radius) {
    this.radius = radius;
    this.points = [];
  }

  addPoint(x, y) {
    this.points.push(createVector(x, y));
  }

  debugDraw() {
    if (this.points.length < 2) {
      return;
    }

    push();
    noFill();
    strokeJoin(ROUND);
    stroke(...CONFIG.debug.pathCorridorColor);
    strokeWeight(this.radius * 2);
    this.drawClosedShape();
    stroke(...CONFIG.debug.pathCenterColor);
    strokeWeight(CONFIG.debug.strokeWeight);
    this.drawClosedShape();
    pop();
  }

  drawClosedShape() {
    beginShape();
    for (let i = 0; i < this.points.length; i++) {
      vertex(this.points[i].x, this.points[i].y);
    }
    endShape(CLOSE);
  }

  validateObstacleClearance(obstacles) {
    let valid = true;
    for (let segmentIndex = 0; segmentIndex < this.points.length; segmentIndex++) {
      const start = this.points[segmentIndex];
      const end = this.points[(segmentIndex + 1) % this.points.length];
      for (let obstacleIndex = 0; obstacleIndex < obstacles.length; obstacleIndex++) {
        const obstacle = obstacles[obstacleIndex];
        const requiredClearance =
          obstacle.r_pourDessin +
          CONFIG.avoid.detectionWidth +
          CONFIG.level.pathSafetyMargin;
        const actualClearance = this.distancePointToSegment(
          obstacle.pos,
          start,
          end
        );
        if (actualClearance < requiredClearance) {
          valid = false;
          console.warn(
            `[Path] segment ${segmentIndex} trop proche de l'obstacle ${obstacleIndex}: ` +
            `${actualClearance.toFixed(1)}px < ${requiredClearance.toFixed(1)}px`
          );
        }
      }
    }
    return valid;
  }

  getNearestPoint(pos) {
    let nearestPoint = this.points[0].copy();
    let nearestDistanceSq = Infinity;
    for (let i = 0; i < this.points.length; i++) {
      const start = this.points[i];
      const end = this.points[(i + 1) % this.points.length];
      let projected = findProjection(start, pos, end);
      const segment = p5.Vector.sub(end, start);
      const segmentLengthSq = segment.magSq();
      if (segmentLengthSq > 0) {
        const fromStart = p5.Vector.sub(projected, start);
        const ratio = fromStart.dot(segment) / segmentLengthSq;
        if (ratio < 0) projected = start.copy();
        if (ratio > 1) projected = end.copy();
      }
      const dx = pos.x - projected.x;
      const dy = pos.y - projected.y;
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq < nearestDistanceSq) {
        nearestDistanceSq = distanceSq;
        nearestPoint = projected;
      }
    }
    return nearestPoint;
  }

  distanceToPath(pos) {
    return p5.Vector.dist(pos, this.getNearestPoint(pos));
  }

  getNearestPointIndex(pos) {
    let nearestIndex = 0;
    let nearestDistanceSq = Infinity;
    for (let i = 0; i < this.points.length; i++) {
      const dx = pos.x - this.points[i].x;
      const dy = pos.y - this.points[i].y;
      const distanceSq = dx * dx + dy * dy;
      if (distanceSq < nearestDistanceSq) {
        nearestDistanceSq = distanceSq;
        nearestIndex = i;
      }
    }
    return nearestIndex;
  }

  getPointAhead(pos, offset) {
    if (this.points.length === 0) return pos.copy();
    const index = (this.getNearestPointIndex(pos) + offset) % this.points.length;
    return this.points[index].copy();
  }

  distancePointToSegment(point, start, end) {
    const segmentX = end.x - start.x;
    const segmentY = end.y - start.y;
    const lengthSq = segmentX * segmentX + segmentY * segmentY;
    if (lengthSq === 0) {
      return Math.hypot(point.x - start.x, point.y - start.y);
    }
    const projection = Math.max(
      0,
      Math.min(
        1,
        ((point.x - start.x) * segmentX +
          (point.y - start.y) * segmentY) /
          lengthSq
      )
    );
    const closestX = start.x + projection * segmentX;
    const closestY = start.y + projection * segmentY;
    return Math.hypot(point.x - closestX, point.y - closestY);
  }
}
