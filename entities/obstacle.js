class Obstacle extends Vehicle {
  constructor(x, y, radius, obstacleColor) {
    super(x, y);
    this.maxSpeed = 0;
    this.baseMaxSpeed = 0;
    this.maxForce = 0;
    this.baseMaxForce = 0;
    this.r_pourDessin = radius;

    // `avoid()` divise par deux le rayon des Vehicle : doubler ici aligne
    // exactement le cercle visible avec le rayon d'obstacle réellement lu.
    this.r = radius * 2;
    this.color = obstacleColor;
  }

  show() {
    push();
    fill(this.color);
    stroke(CONFIG.level.obstacleOutlineColor);
    strokeWeight(CONFIG.level.obstacleOutlineWeight);
    circle(this.pos.x, this.pos.y, this.r_pourDessin * 2);
    pop();
  }

  debugDraw() {
    const avoidedRadius = Math.max(
      this.r * 0.5,
      CONFIG.avoid.minimumObstacleRadius
    );

    push();
    noFill();
    stroke(CONFIG.debug.obstacleRadiusColor);
    strokeWeight(CONFIG.debug.strokeWeight);
    circle(this.pos.x, this.pos.y, avoidedRadius * 2);
    noStroke();
    fill(CONFIG.debug.obstacleTextColor);
    textSize(CONFIG.debug.obstacleTextSize);
    text(
      `r évité : ${avoidedRadius}px`,
      this.pos.x - avoidedRadius,
      this.pos.y - avoidedRadius - CONFIG.debug.obstacleTextOffset
    );
    pop();
  }
}
