class Thief extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = CONFIG.thief.size;
    this.r_pourDessin = CONFIG.thief.size;
    this.color = CONFIG.thief.color;
    this.pathMaxLength = CONFIG.thief.pathMaxLength;
    this.isSneaking = false;
    this.debugTarget = createVector(x, y);
    this.steeringSum = createVector(0, 0);
    this.debugArrow = createVector(0, 0);
    this.debugForces = {
      arrive: createVector(0, 0),
      avoid: createVector(0, 0),
      boundaries: createVector(0, 0),
    };
  }

  applyBehaviors(target, obstacles) {
    this.isSneaking = keyIsDown(SHIFT);
    const speedMultiplier = this.isSneaking
      ? CONFIG.thief.sneakMultiplier
      : 1;

    // Les valeurs sont relues à chaque frame pour que l'admin agisse sans délai.
    this.maxSpeed = CONFIG.thief.maxSpeed * speedMultiplier;
    this.maxForce = CONFIG.thief.maxForce;
    this.rayonZoneDeFreinage = CONFIG.thief.slowingRadius;
    this.largeurZoneEvitementDevantVaisseau = CONFIG.avoid.detectionWidth;
    this.debugTarget.set(target.x, target.y);

    const arriveForce = this.arrive(target);
    const avoidForce = this.avoid(obstacles);
    const boundariesForce = this.boundaries(
      0,
      0,
      width,
      height,
      CONFIG.thief.boundaryMargin
    );

    this.debugForces.arrive
      .set(arriveForce)
      .mult(CONFIG.thief.arriveWeight);
    this.debugForces.avoid
      .set(avoidForce)
      .mult(CONFIG.avoid.weight);
    this.debugForces.boundaries
      .set(boundariesForce)
      .mult(CONFIG.thief.boundariesWeight);

    // Une seule limitation conserve les proportions entre forces pondérées.
    this.steeringSum
      .set(0, 0)
      .add(this.debugForces.arrive)
      .add(this.debugForces.avoid)
      .add(this.debugForces.boundaries)
      .limit(this.maxForce);
    this.lastSteeringForce.set(this.steeringSum);
    this.applyForce(this.steeringSum);
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    fill(this.color);
    stroke(CONFIG.thief.outlineColor);
    strokeWeight(CONFIG.thief.outlineWeight);
    triangle(
      this.r_pourDessin,
      0,
      -this.r_pourDessin,
      -this.r_pourDessin * CONFIG.thief.rearScale,
      -this.r_pourDessin,
      this.r_pourDessin * CONFIG.thief.rearScale
    );
    pop();
  }

  debugDraw() {
    this.debugArrow
      .set(this.vel)
      .mult(CONFIG.debug.velocityScale);
    this.drawArrow(this.pos, this.debugArrow, CONFIG.debug.velocityColor);

    this.drawDebugForce(this.debugForces.arrive, CONFIG.debug.arriveColor);
    this.drawDebugForce(this.debugForces.avoid, CONFIG.debug.avoidColor);
    this.drawDebugForce(
      this.debugForces.boundaries,
      CONFIG.debug.boundariesColor
    );

    push();
    noFill();
    stroke(CONFIG.debug.slowingRadiusColor);
    circle(
      this.debugTarget.x,
      this.debugTarget.y,
      CONFIG.thief.slowingRadius * 2
    );
    noStroke();
    fill(CONFIG.debug.fpsColor);
    textSize(CONFIG.debug.fpsTextSize);
    text(
      `${CONFIG.debug.fpsLabel} : ${frameRate().toFixed(1)}`,
      CONFIG.debug.fpsX,
      CONFIG.debug.fpsY
    );
    pop();
  }

  drawDebugForce(force, forceColor) {
    this.debugArrow
      .set(force)
      .mult(CONFIG.debug.forceScale);
    this.drawArrow(this.pos, this.debugArrow, forceColor);
  }
}
