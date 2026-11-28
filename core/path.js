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
