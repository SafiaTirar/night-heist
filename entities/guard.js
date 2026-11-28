class Guard extends Vehicle {
  constructor(x, y, initialDirection, pathIndex, events) {
    super(x, y);
    this.r = CONFIG.guard.size;
    this.r_pourDessin = CONFIG.guard.size;
    this.color = CONFIG.guard.color;
    this.pathMaxLength = CONFIG.guard.pathMaxLength;
    this.pathIndex = pathIndex;
    this.events = events;
    this.lastDirection = initialDirection.copy().normalize();
    this.vel.set(initialDirection).setMag(CONFIG.guard.maxSpeed);
    this.debugArrow = createVector(0, 0);
    this.detectionLevel = 0;
    this.state = "PATROL";
    this.stateTime = 0;
    this.timeSinceSeen = 0;
    this.noisePoint = createVector(x, y);
    this.lastSeenPos = createVector(x, y);
    this.hasNoisePoint = false;
    this.hasLastSeenPos = false;
    this.debugForcedState = false;
    this.visionResult = {
      visible: false,
      occluded: false,
      distance: Infinity,
      effectiveRadius: CONFIG.detection.visionRadius,
    };

    this.behaviorManager = new BehaviorManager(this);
    this.behaviorManager.add("follow", (ctx) => this.follow(ctx.path));
    this.behaviorManager.add("separate", (ctx) => this.separate(ctx.guards));
    this.behaviorManager.add("avoid", (ctx) => this.avoid(ctx.obstacles));
    this.behaviorManager.add("arrive", (ctx) => this.arrive(ctx.target));
    this.behaviorManager.add("wander", () => this.wander());
    this.behaviorManager.add(
      "pursuePerfect",
      (ctx) => this.pursuePerfect(ctx.thief)
    );
    this.debugForces = this.behaviorManager.weightedForces;
  }

  changeState(newState) {
    if (newState === this.state) return;
    const previousState = this.state;
    this.state = newState;
    this.stateTime = 0;
    if (newState === "CHASE") this.timeSinceSeen = 0;
    this.events.emit("guardStateChanged", {
      guard: this,
      from: previousState,
      to: newState,
    });
  }

  setInvestigationPoint(point) {
    this.noisePoint.set(point);
    this.hasNoisePoint = true;
  }

  forceState(newState, thief) {
    this.debugForcedState = true;
    if (newState === "INVESTIGATE") {
      this.setInvestigationPoint(thief.pos);
    }
    if (newState === "CHASE" || newState === "SEARCH") {
      this.lastSeenPos.set(thief.pos);
      this.hasLastSeenPos = true;
    }
    this.changeState(newState);
  }

  updateState(ctx) {
    const elapsedSeconds = deltaTime / 1000;
    this.stateTime += elapsedSeconds;

    if (ctx.vision.visible) {
      this.lastSeenPos.set(ctx.thief.pos);
      this.hasLastSeenPos = true;
      this.timeSinceSeen = 0;
    } else {
      this.timeSinceSeen += elapsedSeconds;
    }

    if (this.debugForcedState && CONFIG.debug.enabled) return;
    this.debugForcedState = false;

    if (this.state !== "CHASE" &&
        this.detectionLevel >= CONFIG.detection.alertThreshold) {
      this.lastSeenPos.set(ctx.thief.pos);
      this.hasLastSeenPos = true;
      this.changeState("CHASE");
      return;
    }

    const noiseDistanceSq = p5.Vector.sub(ctx.thief.pos, this.pos).magSq();
    const hearsNoise = ctx.thief.noiseRadius > 0 &&
      noiseDistanceSq <= ctx.thief.noiseRadius * ctx.thief.noiseRadius;
    const canInvestigate =
      this.state === "PATROL" ||
      this.state === "RETURN" ||
      this.state === "SEARCH";

    if (canInvestigate && hearsNoise) {
      this.setInvestigationPoint(ctx.thief.pos);
      this.events.emit("noiseHeard", { guard: this });
      this.changeState("INVESTIGATE");
      return;
    }

    if (canInvestigate &&
        this.detectionLevel >= CONFIG.detection.questionThreshold) {
      this.setInvestigationPoint(
        this.hasLastSeenPos ? this.lastSeenPos : ctx.thief.pos
      );
      this.changeState("INVESTIGATE");
      return;
    }

    if (this.state === "INVESTIGATE") {
      if (ctx.vision.visible) this.stateTime = 0;
      if (this.stateTime >= CONFIG.guard.investigateTime) {
        this.changeState("RETURN");
      }
    } else if (this.state === "CHASE") {
      if (!ctx.vision.visible && this.timeSinceSeen >= CONFIG.guard.lostTime) {
        this.changeState("SEARCH");
      }
    } else if (this.state === "SEARCH") {
      if (this.stateTime >= CONFIG.guard.searchTime) {
        this.changeState("RETURN");
      }
    } else if (this.state === "RETURN") {
      if (ctx.path.distanceToPath(this.pos) <= ctx.path.radius) {
        this.changeState("PATROL");
      }
    }
  }

  applyBehaviors(ctx) {
    this.maxSpeed = CONFIG.guard.maxSpeed *
      (this.state === "CHASE" ? CONFIG.guard.chaseSpeedMult : 1);
    this.maxForce = CONFIG.guard.maxForce;
    this.separationDistance = CONFIG.guard.separationDistance;
    this.largeurZoneEvitementDevantVaisseau = CONFIG.guard.avoidanceWidth;
    ctx.path.radius = CONFIG.guard.pathRadius;

    if (this.vel.magSq() > 0) {
      this.lastDirection.set(this.vel).normalize();
    }

    const profile = { ...CONFIG.guard.profiles[this.state] };
    let target = this.pos;
    if (this.state === "INVESTIGATE") {
      target = this.hasNoisePoint ? this.noisePoint : this.lastSeenPos;
      if (p5.Vector.dist(this.pos, target) > CONFIG.guard.targetArrivalDistance) {
        profile.wander = 0;
      }
    } else if (this.state === "SEARCH") {
      target = this.lastSeenPos;
    } else if (this.state === "RETURN") {
      target = ctx.path.getNearestPoint(this.pos);
    }

    this.behaviorManager.setProfile(profile);
    const steeringForce = this.behaviorManager.getSteeringForce({
      path: ctx.path,
      obstacles: ctx.obstacles,
      guards: ctx.guards,
      thief: ctx.thief,
      target,
    });
    this.lastSteeringForce.set(steeringForce);
    this.applyForce(steeringForce);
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
    rect(gaugeX, gaugeY, CONFIG.detection.gaugeWidth, CONFIG.detection.gaugeHeight);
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
    const colorByBehavior = {
      follow: CONFIG.debug.followColor,
      separate: CONFIG.debug.separateColor,
      avoid: CONFIG.debug.avoidColor,
      arrive: CONFIG.debug.arriveColor,
      wander: CONFIG.debug.wanderColor,
      pursuePerfect: CONFIG.debug.pursueColor,
    };
    for (const name in this.debugForces) {
      this.drawDebugForce(this.debugForces[name], colorByBehavior[name]);
    }

    push();
    noStroke();
    fill(CONFIG.debug.stateColors[this.state]);
    textAlign(CENTER, BOTTOM);
    textSize(CONFIG.debug.fpsTextSize);
    text(
      this.state,
      this.pos.x,
      this.pos.y - CONFIG.detection.gaugeOffsetY - CONFIG.debug.stateTextOffset
    );
    fill(CONFIG.detection.gaugeTextColor);
    textAlign(CENTER, TOP);
    textSize(CONFIG.debug.smallTextSize);
    const weights = Object.entries(CONFIG.guard.profiles[this.state])
      .map(([name, weight]) => `${name}:${weight}`)
      .join(" ");
    text(weights, this.pos.x, this.pos.y + this.r_pourDessin);
    pop();

    if (this.hasNoisePoint) {
      this.drawMarker(this.noisePoint, CONFIG.debug.noisePointColor);
    }
    if (this.hasLastSeenPos) {
      this.drawMarker(this.lastSeenPos, CONFIG.debug.lastSeenColor);
    }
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

  drawMarker(point, markerColor) {
    push();
    noFill();
    stroke(markerColor);
    strokeWeight(CONFIG.debug.strokeWeight);
    circle(point.x, point.y, CONFIG.debug.markerSize);
    const markerHalfSize = CONFIG.debug.markerSize * 0.5;
    line(point.x - markerHalfSize, point.y, point.x + markerHalfSize, point.y);
    line(point.x, point.y - markerHalfSize, point.x, point.y + markerHalfSize);
    pop();
  }

  drawDebugForce(force, forceColor) {
    this.debugArrow.set(force).mult(CONFIG.debug.forceScale);
    this.drawArrow(this.pos, this.debugArrow, forceColor);
  }
}
