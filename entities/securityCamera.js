class SecurityCamera extends Vehicle {
  // Le balayage est une oscillation d'angle : ce n'est pas un steering behavior.
  constructor(x, y, cameraData, events) {
    super(x, y);
    this.cameraData = cameraData;
    this.events = events;
    this.r = CONFIG.camera.size;
    this.r_pourDessin = CONFIG.camera.size;
    this.maxSpeed = 0;
    this.maxForce = 0;
    this.vel.set(0, 0);
    this.baseAngle = radians(cameraData.baseAngle);
    this.arc = radians(cameraData.arc);
    this.sweepPeriod = cameraData.sweepPeriod;
    this.sweepTime = 0;
    this.currentAngle = this.baseAngle;
    this.facing = p5.Vector.fromAngle(this.currentAngle);
    this.detectionLevel = 0;
    this.cooldownRemaining = 0;
    this.alertedThisFrame = false;
    this.visionResult = {
      visible: false,
      occluded: false,
      distance: Infinity,
      effectiveRadius: CONFIG.detection.visionRadius,
    };
  }

  updateCamera(thief, obstacles) {
    const elapsedSeconds = deltaTime / 1000;
    this.alertedThisFrame = false;
    this.sweepTime += elapsedSeconds * CONFIG.camera.sweepSpeedMult;
    const phase = TWO_PI * this.sweepTime / Math.max(0.1, this.sweepPeriod);
    this.currentAngle = this.baseAngle + this.arc * 0.5 * Math.sin(phase);
    this.facing.set(Math.cos(this.currentAngle), Math.sin(this.currentAngle));
    this.visionResult = VisionSystem.evaluate(this, thief, obstacles);

    if (this.cooldownRemaining > 0) {
      this.cooldownRemaining = Math.max(0, this.cooldownRemaining - elapsedSeconds);
      this.detectionLevel = 0;
      return;
    }

    const result = DetectionSystem.update(this, this.visionResult, {
      fillRate: CONFIG.camera.fillRate,
      decayRate: CONFIG.detection.decayRate,
      useInstant: false,
      useClose: false,
      useDistanceCurve: false,
      questionThreshold: CONFIG.detection.questionThreshold,
      alertThreshold: CONFIG.detection.alertThreshold,
    });
    if (result.crossedQuestion) {
      this.events.emit("cameraSuspicious", { camera: this });
    }
    if (result.reachedAlert) this.raiseAlert(thief);
  }

  raiseAlert(thief) {
    const frozenPosition = thief.pos.copy();
    this.alertedThisFrame = true;
    this.cooldownRemaining = CONFIG.camera.cooldown;
    this.detectionLevel = 0;
    this.events.emit("cameraAlert", {
      camera: this,
      position: frozenPosition,
    });
  }

  get stateLabel() {
    if (this.alertedThisFrame) return "alerte";
    if (this.cooldownRemaining > 0) return "cooldown";
    return "veille";
  }

  visualFacingHeading() {
    return this.currentAngle;
  }

  show() {
    propRenderer.drawSecurityCamera(this);
  }

  debugDraw() {
    const radius = this.visionResult.effectiveRadius;
    const halfAngle = radians(levelManager.effective(
      "visionAngle",
      CONFIG.detection.visionAngle
    ) * 0.5);
    push();
    translate(this.pos.x, this.pos.y);
    noStroke();
    fill(...(this.visionResult.visible
      ? CONFIG.debug.visionSeenColor
      : CONFIG.camera.debugConeColor));
    arc(0, 0, radius * 2, radius * 2,
      this.currentAngle - halfAngle, this.currentAngle + halfAngle, PIE);
    noFill();
    stroke(CONFIG.camera.debugArcColor);
    strokeWeight(CONFIG.debug.strokeWeight);
    drawingContext.setLineDash([5, 5]);
    arc(0, 0, CONFIG.camera.debugArcRadius * 2,
      CONFIG.camera.debugArcRadius * 2,
      this.baseAngle - this.arc * 0.5,
      this.baseAngle + this.arc * 0.5);
    circle(0, 0, CONFIG.camera.alertRadius * 2);
    drawingContext.setLineDash([]);
    pop();
    this.drawGauge();
    push();
    noStroke();
    fill(CONFIG.detection.gaugeTextColor);
    textAlign(CENTER, TOP);
    textSize(CONFIG.debug.smallTextSize);
    text(this.stateLabel, this.pos.x,
      this.pos.y + CONFIG.camera.debugTextOffset);
    pop();
  }

  drawGauge() {
    const width = CONFIG.detection.gaugeWidth;
    const x = this.pos.x - width * 0.5;
    const y = this.pos.y - CONFIG.camera.gaugeOffsetY;
    push();
    noStroke();
    fill(CONFIG.detection.gaugeBackgroundColor);
    rect(x, y, width, CONFIG.detection.gaugeHeight);
    fill(CONFIG.detection.gaugeFillColor);
    rect(x, y, width * this.detectionLevel, CONFIG.detection.gaugeHeight);
    pop();
  }
}
