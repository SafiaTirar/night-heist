class Thief extends Vehicle {
  constructor(x, y) {
    super(x, y);
    this.r = CONFIG.thief.size;
    this.r_pourDessin = CONFIG.thief.size;
    this.color = CONFIG.thief.color;
    this.pathMaxLength = CONFIG.thief.pathMaxLength;
    this.isSneaking = false;
    this.sprintHeld = false;
    this.isSprinting = false;
    this.sprintLocked = false;
    this.stamina = CONFIG.thief.staminaMax;
    this.timeSinceSprint = 0;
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
    this.updateSprint();
    const speedMultiplier = this.isSneaking
      ? CONFIG.thief.sneakMultiplier
      : this.isSprinting
        ? CONFIG.thief.sprintMultiplier
        : 1;

    // Les valeurs sont relues à chaque frame pour que l'admin agisse sans délai.
    this.maxSpeed = CONFIG.thief.maxSpeed * speedMultiplier;
    this.maxForce = CONFIG.thief.maxForce * (
      this.isSprinting ? CONFIG.thief.sprintForceMult : 1
    );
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

  updateSprint() {
    const elapsedSeconds = deltaTime / 1000;
    const staminaMax = Math.max(0.01, CONFIG.thief.staminaMax);
    this.stamina = constrain(this.stamina, 0, staminaMax);
    const wantsSprint = this.sprintHeld && !this.isSneaking;
    const wasSprinting = this.isSprinting;
    this.isSprinting = wantsSprint && !this.sprintLocked && this.stamina > 0;

    if (this.isSprinting) {
      this.timeSinceSprint = 0;
      this.stamina = Math.max(0, this.stamina - elapsedSeconds);
      if (!wasSprinting) GAME_EVENTS.emit("sprintStart", { thief: this });
      if (this.stamina === 0) {
        this.isSprinting = false;
        this.sprintLocked = true;
        GAME_EVENTS.emit("staminaEmpty", { thief: this });
      }
    } else {
      this.timeSinceSprint += elapsedSeconds;
      if (this.timeSinceSprint >= CONFIG.thief.staminaDelay) {
        this.stamina = Math.min(
          staminaMax,
          this.stamina + CONFIG.thief.staminaRegen * elapsedSeconds
        );
      }
      if (this.sprintLocked &&
          this.stamina >= staminaMax * CONFIG.thief.staminaResumeRatio) {
        this.sprintLocked = false;
      }
    }
    if (wasSprinting && !this.isSprinting) {
      GAME_EVENTS.emit("sprintEnd", { thief: this });
    }
  }

  update() {
    super.update();
    const speedRatio = CONFIG.thief.maxSpeed > 0
      ? Math.min(1, this.vel.mag() / CONFIG.thief.maxSpeed)
      : 0;
    this.noiseRadius =
      levelManager.effective("noise", CONFIG.noise.maxRadius) *
      CONFIG.noise.radiusFactor * speedRatio *
      (this.isSprinting ? CONFIG.noise.sprintMult : 1);
  }

  show() {
    const speedRatio = this.maxSpeed > 0
      ? constrain(this.vel.mag() / this.maxSpeed, 0, 1)
      : 0;
    const stepRate = CONFIG.anim.stepRate * speedRatio;
    const bobScale = speedRatio > 0
      ? 1 + CONFIG.anim.bob * Math.sin(frameCount * stepRate)
      : 1;
    const sprintStretch = this.isSprinting ? CONFIG.anim.sprintStretch : 1;
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    scale(bobScale * sprintStretch, bobScale);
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
    text(
      `vitesse ×${this.isSprinting ? CONFIG.thief.sprintMultiplier :
        this.isSneaking ? CONFIG.thief.sneakMultiplier : 1} · ` +
        `endurance ${this.stamina.toFixed(2)}/${CONFIG.thief.staminaMax.toFixed(2)}`,
      CONFIG.debug.fpsX,
      CONFIG.debug.fpsY + 16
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
