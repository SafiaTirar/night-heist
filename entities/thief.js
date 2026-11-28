class Thief extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = CONFIG.thief.size;
    this.r_pourDessin = CONFIG.thief.size;
    this.color = CONFIG.thief.color;
    this.pathMaxLength = CONFIG.thief.pathMaxLength;
    this.isSneaking = false;
    this.caught = false;
    this.noiseRadius = 0;
    this.debugTarget = createVector(x, y);
    this.debugArrow = createVector(0, 0);
    this.behaviorManager = new BehaviorManager(this);
    this.behaviorManager.add("arrive", (ctx) => this.arrive(ctx.target));
    this.behaviorManager.add("avoid", (ctx) => this.avoid(ctx.obstacles));
    this.behaviorManager.add("boundaries", (ctx) => this.boundaries(
      0,
      0,
      ctx.width,
      ctx.height,
      CONFIG.thief.boundaryMargin
    ));
    this.debugForces = this.behaviorManager.weightedForces;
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

    this.behaviorManager.setProfile({
      arrive: CONFIG.thief.arriveWeight,
      avoid: CONFIG.avoid.weight,
      boundaries: CONFIG.thief.boundariesWeight,
    });
    const steeringForce = this.behaviorManager.getSteeringForce({
      target,
      obstacles,
      width,
      height,
    });
    this.lastSteeringForce.set(steeringForce);
    this.applyForce(steeringForce);
  }

  update() {
    super.update();
    const speedRatio = CONFIG.thief.maxSpeed > 0
      ? Math.min(1, this.vel.mag() / CONFIG.thief.maxSpeed)
      : 0;
    this.noiseRadius =
      levelManager.effective("noise", CONFIG.noise.maxRadius) *
      CONFIG.noise.radiusFactor * speedRatio;
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    fill(this.caught ? CONFIG.thief.caughtColor : this.color);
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
    push();
    noFill();
    stroke(...CONFIG.debug.noiseColor);
    strokeWeight(CONFIG.debug.strokeWeight);
    circle(this.pos.x, this.pos.y, this.noiseRadius * 2);
    pop();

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
