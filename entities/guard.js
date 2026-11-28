class Guard extends Vehicle {
  constructor(x, y, initialDirection) {
    super(x, y);
    this.r = CONFIG.guard.size;
    this.r_pourDessin = CONFIG.guard.size;
    this.color = CONFIG.guard.color;
    this.pathMaxLength = CONFIG.guard.pathMaxLength;
    this.lastDirection = initialDirection.copy().normalize();
    this.vel.set(this.lastDirection).mult(CONFIG.guard.maxSpeed);
    this.steeringSum = createVector(0, 0);
    this.debugArrow = createVector(0, 0);
    this.debugForces = {
      follow: createVector(0, 0),
      separate: createVector(0, 0),
      avoid: createVector(0, 0),
    };
    this.detectionLevel = 0;
    this.visionResult = {
      visible: false,
      occluded: false,
      distance: Infinity,
      effectiveRadius: CONFIG.detection.visionRadius,
    };
  }

  applyBehaviors(path, obstacles, guards) {
    this.maxSpeed = CONFIG.guard.maxSpeed;
    this.maxForce = CONFIG.guard.maxForce;
    this.separationDistance = CONFIG.guard.separationDistance;
    this.largeurZoneEvitementDevantVaisseau = CONFIG.guard.avoidanceWidth;
    path.radius = CONFIG.guard.pathRadius;

    if (this.vel.magSq() > 0) {
      this.lastDirection.set(this.vel).normalize();
    }

    const followForce = this.follow(path);
    const separateForce = this.separate(guards);
    const avoidForce = this.avoid(obstacles);

    this.debugForces.follow
      .set(followForce)
      .mult(CONFIG.guard.followWeight);
    this.debugForces.separate
      .set(separateForce)
      .mult(CONFIG.guard.separateWeight);
    this.debugForces.avoid
      .set(avoidForce)
      .mult(CONFIG.guard.avoidWeight);

    // Les poids définissent les priorités ; la force totale est bornée une fois.
    this.steeringSum
      .set(0, 0)
      .add(this.debugForces.follow)
      .add(this.debugForces.separate)
      .add(this.debugForces.avoid)
      .limit(this.maxForce);
    this.lastSteeringForce.set(this.steeringSum);
    this.applyForce(this.steeringSum);
  }

  updateDetection(visionResult) {
    this.visionResult = visionResult;
    const elapsedSeconds = deltaTime / 1000;
    if (visionResult.visible) {
      const distanceRatio = Math.min(
        1,
        visionResult.distance / visionResult.effectiveRadius
      );
      const proximityFactor = 1 - distanceRatio * 0.5;
      this.detectionLevel +=
        CONFIG.detection.fillRate * proximityFactor * elapsedSeconds;
    } else {
      this.detectionLevel -= CONFIG.detection.decayRate * elapsedSeconds;
    }
    this.detectionLevel = constrain(this.detectionLevel, 0, 1);
  }

  show() {
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.vel.heading());
    fill(this.color);
    stroke(CONFIG.guard.outlineColor);
    strokeWeight(CONFIG.guard.outlineWeight);
    triangle(
      this.r_pourDessin,
      0,
      -this.r_pourDessin,
      -this.r_pourDessin * CONFIG.guard.rearScale,
      -this.r_pourDessin,
      this.r_pourDessin * CONFIG.guard.rearScale
    );
    pop();
    this.drawDetectionGauge();
  }

  drawDetectionGauge() {
    const gaugeX = this.pos.x - CONFIG.detection.gaugeWidth * 0.5;
    const gaugeY = this.pos.y - CONFIG.detection.gaugeOffsetY;
    push();
    noStroke();
    fill(CONFIG.detection.gaugeBackgroundColor);
    rect(
      gaugeX,
      gaugeY,
      CONFIG.detection.gaugeWidth,
      CONFIG.detection.gaugeHeight
    );
    fill(
      this.detectionLevel >= CONFIG.detection.alertThreshold
        ? CONFIG.detection.gaugeAlertColor
        : CONFIG.detection.gaugeFillColor
    );
    rect(
      gaugeX,
      gaugeY,
      CONFIG.detection.gaugeWidth * this.detectionLevel,
      CONFIG.detection.gaugeHeight
    );
    fill(CONFIG.detection.gaugeTextColor);
    textAlign(CENTER, BOTTOM);
    textSize(CONFIG.detection.gaugeTextSize);
    if (this.detectionLevel >= CONFIG.detection.alertThreshold) {
      text("!", this.pos.x, gaugeY);
    } else if (this.detectionLevel >= CONFIG.detection.questionThreshold) {
      text("?", this.pos.x, gaugeY);
    }
    pop();
  }

  debugDraw() {
    this.drawVisionCone();
    this.drawDebugForce(this.debugForces.follow, CONFIG.debug.followColor);
    this.drawDebugForce(this.debugForces.separate, CONFIG.debug.separateColor);
    this.drawDebugForce(this.debugForces.avoid, CONFIG.debug.avoidColor);

    push();
    noStroke();
    fill(CONFIG.detection.gaugeTextColor);
    textAlign(CENTER, TOP);
    textSize(CONFIG.debug.fpsTextSize);
    text(this.detectionLevel.toFixed(2), this.pos.x, this.pos.y + this.r_pourDessin);
    pop();
  }

  drawVisionCone() {
    let coneColor = CONFIG.debug.visionClearColor;
    if (this.visionResult.visible) {
      coneColor = CONFIG.debug.visionSeenColor;
    } else if (this.visionResult.occluded) {
      coneColor = CONFIG.debug.visionOccludedColor;
    }
    const halfAngle = radians(CONFIG.detection.visionAngle * 0.5);
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.lastDirection.heading());
    noStroke();
    fill(...coneColor);
    arc(
      0,
      0,
      this.visionResult.effectiveRadius * 2,
      this.visionResult.effectiveRadius * 2,
      -halfAngle,
      halfAngle,
      PIE
    );
    pop();
  }

  drawDebugForce(force, forceColor) {
    this.debugArrow.set(force).mult(CONFIG.debug.forceScale);
    this.drawArrow(this.pos, this.debugArrow, forceColor);
  }
}
