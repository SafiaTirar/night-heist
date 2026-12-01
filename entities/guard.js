class Guard extends Vehicle {
  constructor(x, y, initialDirection, guardData, events) {
    super(x, y);
    this.r = CONFIG.guard.size;
    this.r_pourDessin = CONFIG.guard.size;
    this.color = guardData.color ?? CONFIG.guard.color;
    this.pathMaxLength = CONFIG.guard.pathMaxLength;
    this.guardData = guardData;
    this.pathIndex = guardData.pathIndex;
    this.patrolWaypointIndex = Math.floor(
      patrolPaths[this.pathIndex].points.length *
      (guardData.startFraction ?? 0)
    );
    this.events = events;
    this.facing = initialDirection.copy().normalize();
    this.vel.set(initialDirection).setMag(
      levelManager.guardSpeed(this.guardData, "PATROL")
    );
    this.debugArrow = createVector(0, 0);
    this.detectionLevel = 0;
    this.state = "PATROL";
    this.stateTime = 0;
    this.chaseReactionElapsed = 0;
    this.chaseReactionFactor = 1;
    this.timeSinceSeen = 0;
    this.noisePoint = createVector(x, y);
    this.lastSeenPos = createVector(x, y);
    this.lastSeenVel = createVector(0, 0);
    this.hasNoisePoint = false;
    this.hasLastSeenPos = false;
    this.hearsNoise = false;
    this.chaseUsesGhost = false;
    this.debugForcedState = false;
    this.currentTarget = createVector(x, y);
    this.stuckDuration = 0;
    this.stuckRecoveryRemaining = 0;
    this.stuckRecoveryUsed = false;
    this.stuckSkipTriggered = false;
    this.unstuckCount = 0;
    this.visionResult = {
      visible: false,
      closeVisible: false,
      occluded: false,
      distance: Infinity,
      effectiveRadius: CONFIG.detection.visionRadius,
      effectiveCloseRadius: CONFIG.detection.closeRadius,
    };

    this.behaviorManager = new BehaviorManager(this);
    this.behaviorManager.add("follow", (ctx) => this.follow(ctx.path));
    this.behaviorManager.add("separate", (ctx) => this.separate(ctx.guards));
    this.behaviorManager.add("avoid", (ctx) => this.avoid(ctx.obstacles));
    this.behaviorManager.add("arrive", (ctx) => this.arrive(ctx.target));
    this.behaviorManager.add("wander", () => this.wander());
    this.behaviorManager.add("topWall", () => levelManager.topBoundaryForce(this));
    this.behaviorManager.add(
      "pursuePerfect",
      (ctx) => this.pursuePerfect(ctx.pursuitTarget)
    );
    this.debugForces = this.behaviorManager.weightedForces;
  }

  changeState(newState) {
    if (newState === this.state) return;
    const previousState = this.state;
    this.state = newState;
    this.stateTime = 0;
    if (newState === "CHASE") {
      this.timeSinceSeen = 0;
      this.chaseReactionElapsed = 0;
    }
    this.events.emit("guardStateChanged", {
      guard: this,
      from: previousState,
      to: newState,
    });
  }

  setInvestigationPoint(point) {
    this.noisePoint.set(levelManager.projectGuardTarget(point, this.pos));
    this.hasNoisePoint = true;
  }

  setLastSeenPoint(point) {
    this.lastSeenPos.set(levelManager.projectGuardTarget(point, this.pos));
    this.hasLastSeenPos = true;
  }

  forceState(newState, thief) {
    this.debugForcedState = true;
    if (newState === "INVESTIGATE") {
      this.setInvestigationPoint(thief.pos);
    }
    if (newState === "CHASE" || newState === "SEARCH") {
      this.setLastSeenPoint(thief.pos);
      this.lastSeenVel.set(thief.vel);
    }
    this.changeState(newState);
  }

  updateState(ctx) {
    const elapsedSeconds = deltaTime / 1000;
    this.stateTime += elapsedSeconds;
    if (this.state === "CHASE") this.chaseReactionElapsed += elapsedSeconds;

    if (ctx.vision.visible) {
      this.setLastSeenPoint(ctx.thief.pos);
      this.lastSeenVel.set(ctx.thief.vel);
      this.timeSinceSeen = 0;
      this.chaseUsesGhost = false;
    } else {
      this.timeSinceSeen += elapsedSeconds;
      if (this.state === "CHASE") this.chaseUsesGhost = true;
    }

    const noiseDistanceSq = p5.Vector.sub(ctx.thief.pos, this.pos).magSq();
    this.hearsNoise = ctx.thief.noiseRadius > 0 &&
      noiseDistanceSq <= ctx.thief.noiseRadius * ctx.thief.noiseRadius;
    if (this.hearsNoise) this.setInvestigationPoint(ctx.thief.pos);

    if (this.debugForcedState && CONFIG.debug.enabled) return;
    this.debugForcedState = false;

    if (this.state === "INVESTIGATE" &&
        ctx.vision.distance <= 20 &&
        !ctx.vision.occluded) {
      this.setLastSeenPoint(ctx.thief.pos);
      this.lastSeenVel.set(ctx.thief.vel);
      this.changeState("CHASE");
      return;
    }

    if (this.state !== "CHASE" &&
        this.detectionLevel >= CONFIG.detection.alertThreshold) {
      this.setLastSeenPoint(ctx.thief.pos);
      this.lastSeenVel.set(ctx.thief.vel);
      this.changeState("CHASE");
      return;
    }

    const canInvestigate =
      this.state === "PATROL" ||
      this.state === "RETURN" ||
      this.state === "SEARCH";
    const investigationTargetReached = this.hasNoisePoint &&
      p5.Vector.dist(this.pos, this.noisePoint) <=
        CONFIG.guard.targetArrivalDistance;

    if (canInvestigate && this.hearsNoise && !investigationTargetReached) {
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
      const lostTime = levelManager.effective(
        "lostTime",
        CONFIG.guard.lostTime,
        this.guardData
      );
      const ghostReached = this.hasLastSeenPos &&
        p5.Vector.dist(this.pos, this.lastSeenPos) < 25;
      if (!ctx.vision.visible &&
          (ghostReached || this.timeSinceSeen >= lostTime)) {
        this.changeState("SEARCH");
      }
    } else if (this.state === "SEARCH") {
      const searchTime = levelManager.effective(
        "searchTime",
        CONFIG.guard.searchTime,
        this.guardData
      );
      if (this.stateTime >= searchTime) {
        this.changeState("RETURN");
      }
    } else if (this.state === "RETURN") {
      const waypoint = ctx.path.points[this.patrolWaypointIndex];
      if (p5.Vector.dist(this.pos, waypoint) <=
          CONFIG.guard.waypointArrivalDistance) {
        this.changeState("PATROL");
      }
    }
  }

  updateFacing(thief) {
    let targetDirection = null;
    if (this.state === "CHASE") {
      const target = this.visionResult.visible ? thief.pos : this.lastSeenPos;
      targetDirection = p5.Vector.sub(target, this.pos);
    } else if (this.state === "INVESTIGATE" && this.hasNoisePoint &&
        p5.Vector.dist(this.pos, this.noisePoint) <=
          CONFIG.guard.targetArrivalDistance) {
      targetDirection = p5.Vector.sub(this.noisePoint, this.pos);
    }
    if ((!targetDirection || targetDirection.magSq() === 0) &&
        this.vel.magSq() > 0.3 * 0.3) {
      targetDirection = this.vel.copy();
    }
    if (!targetDirection || targetDirection.magSq() === 0) return;

    const targetHeading = targetDirection.heading();
    const currentHeading = this.facing.heading();
    const angleDelta = Math.atan2(
      Math.sin(targetHeading - currentHeading),
      Math.cos(targetHeading - currentHeading)
    );
    const turnMultiplier = this.state === "CHASE"
      ? CONFIG.guard.chaseTurnMult
      : 1;
    const maxTurn = CONFIG.guard.turnRate * turnMultiplier * deltaTime / 1000;
    this.facing.rotate(constrain(angleDelta, -maxTurn, maxTurn)).normalize();
  }

  applyBehaviors(ctx) {
    this.maxSpeed = levelManager.guardSpeed(this.guardData, this.state);
    this.chaseReactionFactor = 1;
    if (this.state === "CHASE") {
      const reactionTime = levelManager.effective(
        "reactionTime",
        CONFIG.guard.chaseReactionTime,
        this.guardData
      );
      if (this.chaseReactionElapsed < reactionTime) {
        this.chaseReactionFactor = CONFIG.guard.reactionSpeedFactor;
      } else if (this.chaseReactionElapsed <
          reactionTime + CONFIG.guard.reactionAccelerationTime) {
        const progress = (this.chaseReactionElapsed - reactionTime) /
          CONFIG.guard.reactionAccelerationTime;
        this.chaseReactionFactor = lerp(
          CONFIG.guard.reactionSpeedFactor,
          1,
          progress
        );
      }
      this.maxSpeed *= this.chaseReactionFactor;
    }
    this.maxForce = CONFIG.guard.maxForce;
    this.separationDistance = CONFIG.guard.separationDistance;
    this.largeurZoneEvitementDevantVaisseau = CONFIG.guard.avoidanceWidth;
    ctx.path.radius = CONFIG.guard.pathRadius;

    if (this.state === "PATROL") this.advancePatrolWaypoint(ctx.path);
    this.updateFacing(ctx.thief);

    let profile = { ...CONFIG.guard.profiles[this.state] };
    profile.topWall = CONFIG.thief.boundariesWeight;
    let target = ctx.path.points[this.patrolWaypointIndex];
    if (this.state === "INVESTIGATE") {
      target = this.hasNoisePoint ? this.noisePoint : this.lastSeenPos;
      const hasRecentClue = this.hearsNoise || this.detectionLevel > 0;
      if (p5.Vector.dist(this.pos, target) > CONFIG.guard.targetArrivalDistance ||
          hasRecentClue) {
        profile.wander = 0;
      }
    } else if (this.state === "SEARCH") {
      target = this.lastSeenPos;
    } else if (this.state === "RETURN") {
      target = ctx.path.points[this.patrolWaypointIndex];
    }

    target = levelManager.projectGuardTarget(target, this.pos, ctx.obstacles);
    this.updateStuckState(ctx, target);
    if (this.state === "RETURN") {
      profile = { ...CONFIG.guard.profiles.RETURN };
      profile.topWall = CONFIG.thief.boundariesWeight;
      target = ctx.path.points[this.patrolWaypointIndex];
    }
    target = levelManager.projectGuardTarget(target, this.pos, ctx.obstacles);
    this.currentTarget.set(target);
    if (this.stuckRecoveryRemaining > 0) {
      profile.wander = CONFIG.guard.stuckWanderWeight;
    }

    let pursuitTarget = ctx.thief;
    if (this.state === "CHASE" && !this.visionResult.visible) {
      pursuitTarget = {
        pos: this.lastSeenPos.copy(),
        vel: this.lastSeenVel.copy(),
      };
      this.chaseUsesGhost = true;
    }

    this.behaviorManager.setProfile(profile);
    if (this.stuckRecoveryRemaining > 0) {
      // L'évitement est assoupli et wander brise la symétrie qui annulait follow/arrive.
      this.behaviorManager.changeWeight(
        "avoid",
        (profile.avoid ?? 0) * CONFIG.guard.stuckAvoidFactor
      );
      this.behaviorManager.changeWeight("wander", CONFIG.guard.stuckWanderWeight);
    }
    const steeringForce = this.behaviorManager.getSteeringForce({
      path: ctx.path,
      obstacles: ctx.obstacles,
      guards: ctx.guards,
      thief: ctx.thief,
      pursuitTarget,
      target,
    });
    this.lastSteeringForce.set(steeringForce);
    this.applyForce(steeringForce);
  }

  advancePatrolWaypoint(path) {
    const waypoint = path.points[this.patrolWaypointIndex];
    if (p5.Vector.dist(this.pos, waypoint) >
        CONFIG.guard.waypointArrivalDistance) return;
    this.patrolWaypointIndex =
      (this.patrolWaypointIndex + 1) % path.points.length;
  }

  updateStuckState(ctx, target) {
    const elapsedSeconds = deltaTime / 1000;
    this.stuckRecoveryRemaining = Math.max(
      0,
      this.stuckRecoveryRemaining - elapsedSeconds
    );

    const isSlow = this.vel.mag() < this.maxSpeed *
      CONFIG.guard.stuckImmobileRatio;
    const hasUnreachedTarget = p5.Vector.dist(this.pos, target) >
      CONFIG.guard.waypointArrivalDistance;
    if (this.state === "CHASE" || !isSlow || !hasUnreachedTarget) {
      this.stuckDuration = 0;
      this.stuckRecoveryUsed = false;
      this.stuckSkipTriggered = false;
      return;
    }

    this.stuckDuration += elapsedSeconds;
    if (this.stuckDuration >= CONFIG.guard.stuckTime &&
        !this.stuckRecoveryUsed) {
      this.stuckRecoveryRemaining = CONFIG.guard.stuckRecoveryTime;
      this.stuckRecoveryUsed = true;
      this.emitUnstuck("avoid+wander");
    }
    if (this.stuckDuration < CONFIG.guard.stuckSkipTime ||
        this.stuckSkipTriggered) return;

    this.stuckSkipTriggered = true;
    if (this.state !== "PATROL" && this.state !== "RETURN") {
      this.changeState("RETURN");
      this.emitUnstuck("return");
    }
    this.patrolWaypointIndex =
      (this.patrolWaypointIndex + CONFIG.guard.stuckPathSkipPoints) %
      ctx.path.points.length;
    this.stuckDuration = 0;
    this.stuckRecoveryUsed = false;
    this.stuckSkipTriggered = false;
    this.stuckRecoveryRemaining = CONFIG.guard.stuckRecoveryTime;
    this.emitUnstuck("path-skip");
  }

  emitUnstuck(reason) {
    this.unstuckCount++;
    this.events.emit("guardUnstuck", { guard: this, reason });
  }

  updateDetection(visionResult) {
    this.visionResult = visionResult;
    DetectionSystem.update(this, visionResult, {
      fillRate: CONFIG.detection.fillRate,
      decayRate: CONFIG.detection.decayRate,
      closeFillRate: CONFIG.detection.closeFillRate,
      instantRadiusRatio: CONFIG.detection.instantRadiusRatio,
      nearFillMult: CONFIG.detection.nearFillMult,
      farFillMult: CONFIG.detection.farFillMult,
      useInstant: true,
      useClose: true,
      useDistanceCurve: true,
      questionThreshold: CONFIG.detection.questionThreshold,
      alertThreshold: CONFIG.detection.alertThreshold,
    });
  }

  show() {
    if (isIllustratedView()) {
      characterRenderer.drawGuard(this);
      this.drawDetectionGauge();
      return;
    }
    const speedRatio = this.maxSpeed > 0
      ? constrain(this.vel.mag() / this.maxSpeed, 0, 1)
      : 0;
    const stepRate = CONFIG.anim.stepRate * speedRatio;
    const bobScale = speedRatio > 0
      ? 1 + CONFIG.anim.bob * Math.sin(frameCount * stepRate)
      : 1;
    const reactionDuration = levelManager.effective(
      "reactionTime",
      CONFIG.guard.chaseReactionTime,
      this.guardData
    ) + CONFIG.guard.reactionAccelerationTime;
    const reactionProgress = reactionDuration > 0
      ? constrain(this.chaseReactionElapsed / reactionDuration, 0, 1)
      : 1;
    const surpriseScale = this.state === "CHASE" && reactionProgress < 1
      ? 1 + CONFIG.anim.surprisedScale * (1 - reactionProgress)
      : 1;
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.facing.heading());
    scale(bobScale * surpriseScale);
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
    const illustratedOffset = CONFIG.art.characterHeightRatio *
      this.r_pourDessin * CONFIG.art.characterScale -
      this.r_pourDessin * CONFIG.art.characterFootOffset +
      this.r_pourDessin * CONFIG.art.characterGaugeGap;
    const gaugeY = this.pos.y - (isIllustratedView()
      ? illustratedOffset
      : CONFIG.detection.gaugeOffsetY);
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
    this.drawCloseRadius();
    if (this.state === "CHASE") this.drawChaseRadius();
    this.drawCaptureRadius();
    const colorByBehavior = {
      follow: CONFIG.debug.followColor,
      separate: CONFIG.debug.separateColor,
      avoid: CONFIG.debug.avoidColor,
      arrive: CONFIG.debug.arriveColor,
      wander: CONFIG.debug.wanderColor,
      pursuePerfect: CONFIG.debug.pursueColor,
      topWall: CONFIG.debug.boundariesColor,
    };
    for (const name in this.debugForces) {
      this.drawDebugForce(this.debugForces[name], colorByBehavior[name]);
    }

    push();
    noStroke();
    fill(CONFIG.debug.stateColors[this.state]);
    textAlign(CENTER, BOTTOM);
    textSize(CONFIG.debug.smallTextSize);
    text(`déblocages ${this.unstuckCount}`, this.pos.x,
      this.pos.y - CONFIG.debug.stateTextOffset);
    pop();

    if (this.hasNoisePoint) {
      this.drawMarker(this.noisePoint, CONFIG.debug.noisePointColor);
    }
    if (this.hasLastSeenPos) {
      this.drawMarker(this.lastSeenPos, CONFIG.debug.lastSeenColor);
      this.drawArrow(
        this.lastSeenPos,
        this.lastSeenVel.copy().mult(CONFIG.debug.velocityScale),
        CONFIG.debug.lastSeenColor
      );
    }
  }

  drawVisionCone() {
    let coneColor = CONFIG.debug.visionClearColor;
    if (this.visionResult.visible) {
      coneColor = CONFIG.debug.visionSeenColor;
    } else if (this.visionResult.occluded) {
      coneColor = CONFIG.debug.visionOccludedColor;
    }
    const halfAngle = this.state === "CHASE"
      ? PI
      : radians(
        levelManager.effective(
          "visionAngle",
          CONFIG.detection.visionAngle,
          this.guardData
        ) * 0.5
      );
    push();
    translate(this.pos.x, this.pos.y);
    rotate(this.visualFacingHeading());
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

  visualFacingHeading() {
    const searchSwing = this.state === "SEARCH"
      ? radians(CONFIG.anim.searchConeSwing) *
        Math.sin(frameCount * CONFIG.anim.searchConeSpeed)
      : 0;
    return this.facing.heading() + searchSwing;
  }

  drawCloseRadius() {
    push();
    noFill();
    stroke(CONFIG.debug.closeRadiusColor);
    strokeWeight(CONFIG.debug.strokeWeight);
    drawingContext.setLineDash([4, 4]);
    circle(
      this.pos.x,
      this.pos.y,
      this.visionResult.effectiveCloseRadius * 2
    );
    pop();
  }

  drawChaseRadius() {
    push();
    noFill();
    stroke(CONFIG.debug.pursueColor);
    strokeWeight(CONFIG.debug.strokeWeight);
    drawingContext.setLineDash([6, 6]);
    circle(
      this.pos.x,
      this.pos.y,
      this.visionResult.effectiveRadius * 2
    );
    pop();
  }

  drawCaptureRadius() {
    const captureRadius = (this.r_pourDessin + CONFIG.thief.size) *
      CONFIG.guard.captureRatio;
    push();
    noFill();
    stroke(CONFIG.debug.stateColors.CHASE);
    strokeWeight(1);
    circle(this.pos.x, this.pos.y, captureRadius * 2);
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
