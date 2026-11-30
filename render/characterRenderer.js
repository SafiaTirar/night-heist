class CharacterRenderer {
  constructor() {
    this.thiefMotion = new WeakMap();
    this.spriteMotion = new WeakMap();
  }

  spriteState(actor, kind) {
    let state = this.spriteMotion.get(actor);
    if (!state) {
      const heading = kind === "guard"
        ? actor.facing.heading()
        : (actor.vel.magSq() > 0.01 ? actor.vel.heading() : 0);
      state = { heading, direction: "right", phase: 0, dustElapsed: 0 };
      this.spriteMotion.set(actor, state);
    }
    const source = kind === "guard" ? actor.facing : actor.vel;
    if (source.magSq() > 0.01) state.heading = source.heading();
    state.direction = this.directionWithHysteresis(
      state.heading, state.direction
    );
    return state;
  }

  directionWithHysteresis(heading, current) {
    const x = Math.cos(heading);
    const y = Math.sin(heading);
    const switchThreshold = Math.sin(radians(
      45 + CONFIG.art.directionHysteresis
    ));
    const horizontal = current === "left" || current === "right";
    if (horizontal && Math.abs(y) <= switchThreshold) {
      return x < 0 ? "left" : "right";
    }
    if (!horizontal && Math.abs(x) <= switchThreshold) {
      return y < 0 ? "up" : "down";
    }
    if (Math.abs(x) >= Math.abs(y)) return x < 0 ? "left" : "right";
    return y < 0 ? "up" : "down";
  }

  updateSpritePhase(actor, kind, state, speedRatio) {
    if (kind === "thief" && actor.caught) return;
    const chaseRate = kind === "guard" && actor.state === "CHASE" ? 1.35 : 1;
    state.phase += Math.min(deltaTime / 1000, 0.05) *
      CONFIG.art.walkRate * speedRatio * chaseRate;
    if (kind === "thief" && actor.isSprinting && CONFIG.art.sprintDust) {
      state.dustElapsed += Math.min(deltaTime / 1000, 0.05);
      if (state.dustElapsed >= CONFIG.art.sprintDustInterval) {
        particleSystem.sprintDust(actor.pos);
        state.dustElapsed = 0;
      }
    } else {
      state.dustElapsed = 0;
    }
  }

  spriteName(kind, direction, moving, phase) {
    const profile = direction === "left" || direction === "right";
    if (profile && moving) {
      return `${kind}_walk_right_${Math.floor(phase) % 4}`;
    }
    return `${kind}_${profile ? "right" : direction}`;
  }

  spriteMetrics(actor, info) {
    const height = CONFIG.art.characterHeightRatio * actor.r_pourDessin *
      CONFIG.art.characterScale;
    return { height, scale: height / info.h };
  }

  drawGroundEffects(actor, kind, footY) {
    push();
    noStroke();
    if (kind === "guard") {
      const searching = actor.state === "INVESTIGATE" || actor.state === "SEARCH";
      if (actor.state === "CHASE") fill(239, 68, 68, 115);
      else if (searching) fill(251, 146, 60, 100);
      else fill(96, 165, 250, 45);
      ellipse(actor.pos.x, footY, actor.r_pourDessin * 2.2,
        actor.r_pourDessin * 0.78);
    }
    fill(0, 0, 0, 82);
    ellipse(actor.pos.x + CONFIG.art.shadowOffset,
      footY + CONFIG.art.shadowOffset * 0.45,
      actor.r_pourDessin * 2.15, actor.r_pourDessin * 0.82);
    pop();
  }

  drawSpriteLayer(imageAsset, info, metrics, direction, options) {
    push();
    translate(options.offsetX || 0, options.offsetY || 0);
    rotate(options.lean || 0);
    scale(direction === "left" ? -1 : 1, options.scaleY || 1);
    tint(options.tintR ?? 255, options.tintG ?? 255,
      options.tintB ?? 255, options.alpha ?? 255);
    imageMode(CORNER);
    image(
      imageAsset,
      -info.anchorX * metrics.scale,
      -info.anchorY * metrics.scale,
      info.w * metrics.scale,
      info.h * metrics.scale
    );
    noTint();
    pop();
  }

  drawStateBubble(guard, height, footY) {
    let symbol = null;
    let bubbleColor = null;
    if (guard.state === "CHASE") {
      symbol = "!";
      bubbleColor = "#ef4444";
    } else if (guard.state === "INVESTIGATE" || guard.state === "SEARCH") {
      symbol = "?";
      bubbleColor = "#f59e0b";
    }
    if (!symbol) return;
    const y = footY - height -
      guard.r_pourDessin * CONFIG.art.stateBubbleGap;
    push();
    fill(bubbleColor); stroke("#fff7ed"); strokeWeight(1.5);
    circle(guard.pos.x, y, guard.r_pourDessin * 0.9);
    noStroke(); fill("white"); textAlign(CENTER, CENTER); textStyle(BOLD);
    textSize(guard.r_pourDessin * 0.75); text(symbol, guard.pos.x, y);
    textStyle(NORMAL); pop();
  }

  drawSpriteCharacter(actor, kind) {
    const state = this.spriteState(actor, kind);
    const speedRatio = actor.maxSpeed > 0
      ? constrain(actor.vel.mag() / actor.maxSpeed, 0, 1)
      : 0;
    this.updateSpritePhase(actor, kind, state, speedRatio);
    const moving = speedRatio > 0.04;
    const name = this.spriteName(kind, state.direction, moving, state.phase);
    const imageAsset = spriteLibrary.get(name);
    const info = spriteLibrary.info(name);
    if (!imageAsset || !info) return false;
    const metrics = this.spriteMetrics(actor, info);
    const footY = actor.pos.y + actor.r_pourDessin * CONFIG.art.characterFootOffset;
    const profile = state.direction === "left" || state.direction === "right";
    const wave = Math.sin(state.phase * HALF_PI);
    const scaleY = kind === "thief" && actor.isSneaking
      ? 0.9
      : (!profile && moving ? 1 - Math.abs(wave) * 0.025 : 1);
    let lean = !profile && moving ? wave * radians(1.8) : 0;
    if (kind === "thief" && actor.isSprinting) {
      lean += radians(state.direction === "left" ? -8 : 8);
    }
    const bob = !profile && moving ? -Math.abs(wave) * actor.r_pourDessin * 0.12 : 0;
    const surprise = kind === "guard" && actor.chaseReactionFactor < 1
      ? 1 + CONFIG.anim.surprisedScale * (1 - actor.chaseReactionFactor)
      : 1;
    const tintValue = kind === "thief" && actor.isSneaking ? 178 : 255;
    const caughtBlink = kind === "thief" && actor.caught && frameCount % 20 < 10;
    this.drawGroundEffects(actor, kind, footY);
    push();
    translate(actor.pos.x, footY);
    scale(surprise);
    if (kind === "thief" && actor.isSprinting && CONFIG.art.sprintCopies) {
      const dx = -Math.cos(state.heading) * actor.r_pourDessin;
      const dy = -Math.sin(state.heading) * actor.r_pourDessin;
      this.drawSpriteLayer(imageAsset, info, metrics, state.direction,
        { offsetX: dx * 1.4, offsetY: dy * 1.4 + bob, lean,
          scaleY, alpha: 38, tintR: 125, tintG: 211, tintB: 252 });
      this.drawSpriteLayer(imageAsset, info, metrics, state.direction,
        { offsetX: dx * 0.7, offsetY: dy * 0.7 + bob, lean,
          scaleY, alpha: 68, tintR: 125, tintG: 211, tintB: 252 });
    }
    this.drawSpriteLayer(imageAsset, info, metrics, state.direction,
      { offsetY: bob, lean, scaleY,
        tintR: caughtBlink ? 255 : tintValue,
        tintG: caughtBlink ? 105 : tintValue,
        tintB: caughtBlink ? 105 : tintValue });
    pop();
    if (kind === "guard") this.drawStateBubble(actor, metrics.height, footY);
    return true;
  }

  guardTorchOrigin(guard) {
    const state = this.spriteState(guard, "guard");
    const sourceDirection = state.direction === "left" ? "right" : state.direction;
    const name = `guard_${sourceDirection}`;
    const info = spriteLibrary.info(name);
    if (info && Number.isFinite(info.torchX) && Number.isFinite(info.torchY)) {
      const metrics = this.spriteMetrics(guard, info);
      let x = (info.torchX - info.anchorX) * metrics.scale;
      if (state.direction === "left") x *= -1;
      const footY = guard.pos.y + guard.r_pourDessin * CONFIG.art.characterFootOffset;
      return createVector(
        guard.pos.x + x,
        footY + (info.torchY - info.anchorY) * metrics.scale
      );
    }
    const offset = CONFIG.art.torchOffset[state.direction];
    return createVector(
      guard.pos.x + offset.x * CONFIG.art.characterScale,
      guard.pos.y + offset.y * CONFIG.art.characterScale
    );
  }

  drawThief(thief, lootCount) {
    if (!this.drawSpriteCharacter(thief, "thief")) {
      this.drawProceduralThief(thief, lootCount);
    }
  }

  drawGuard(guard) {
    if (!this.drawSpriteCharacter(guard, "guard")) {
      this.drawProceduralGuard(guard);
    }
  }

  thiefVisualState(thief, speedRatio) {
    let state = this.thiefMotion.get(thief);
    if (!state) {
      state = {
        bob: CONFIG.anim.bob,
        stepRate: CONFIG.anim.stepRate,
        stretch: 1,
        lean: 0,
        bagAngle: 0,
        bagVelocity: 0,
        lastSpeed: thief.vel.mag(),
        heading: thief.vel.magSq() > 0 ? thief.vel.heading() : 0,
      };
      this.thiefMotion.set(thief, state);
    }
    const smoothing = 1 - Math.exp(
      -CONFIG.art.motionSmoothing * Math.min(deltaTime / 1000, 0.05)
    );
    const targetBob = CONFIG.anim.bob * (thief.isSneaking
      ? 0.42
      : thief.isSprinting ? 1.35 : 1);
    const targetRate = CONFIG.anim.stepRate * (thief.isSneaking
      ? 0.62
      : thief.isSprinting ? 1.4 : 1);
    const targetStretch = thief.isSprinting ? CONFIG.anim.sprintStretch : 1;
    state.bob = lerp(state.bob, targetBob, smoothing);
    state.stepRate = lerp(state.stepRate, targetRate, smoothing);
    state.stretch = lerp(state.stretch, targetStretch, smoothing);
    if (thief.vel.magSq() > 0.01) state.heading = thief.vel.heading();

    const lateralX = -Math.sin(state.heading);
    const lateralY = Math.cos(state.heading);
    const lateralAcceleration = thief.lastSteeringForce.x * lateralX +
      thief.lastSteeringForce.y * lateralY;
    const targetLean = constrain(
      lateralAcceleration * CONFIG.art.leanAmount,
      -CONFIG.art.maxLean,
      CONFIG.art.maxLean
    );
    state.lean = lerp(state.lean, targetLean, smoothing);

    const speed = thief.vel.mag();
    const speedChange = speed - state.lastSpeed;
    const bagAcceleration = -state.bagAngle * CONFIG.art.bagSpring -
      state.bagVelocity * CONFIG.art.bagDamping -
      speedChange * CONFIG.art.bagSpeedResponse;
    state.bagVelocity += bagAcceleration * Math.min(deltaTime / 1000, 0.05);
    state.bagAngle = constrain(
      state.bagAngle + state.bagVelocity * Math.min(deltaTime / 1000, 0.05),
      -CONFIG.art.bagMaxSwing,
      CONFIG.art.bagMaxSwing
    );
    state.lastSpeed = speed;
    state.speedRatio = speedRatio;
    return state;
  }

  drawProceduralThief(thief, lootCount) {
    const r = thief.r_pourDessin;
    const speedRatio = thief.maxSpeed > 0
      ? constrain(thief.vel.mag() / thief.maxSpeed, 0, 1)
      : 0;
    const motion = this.thiefVisualState(thief, speedRatio);
    const stride = Math.sin(frameCount * motion.stepRate * speedRatio) *
      motion.bob * r * 3;
    const crouch = thief.isSneaking ? 0.86 : 1;
    push();
    translate(thief.pos.x, thief.pos.y);
    rotate(motion.heading + motion.lean);
    scale(CONFIG.art.characterScale * motion.stretch, CONFIG.art.characterScale);
    noStroke();
    fill(0, 0, 0, 70);
    ellipse(CONFIG.art.shadowOffset, CONFIG.art.shadowOffset, r * 1.45, r * 0.82);
    scale(1, crouch);

    push();
    translate(-r * 0.42, 0);
    rotate(motion.bagAngle);
    fill("#4a322a");
    stroke("#8b6b54");
    strokeWeight(1);
    ellipse(0, 0, r * (0.48 + lootCount * 0.07), r * 0.72);
    line(r * 0.05, -r * 0.32, r * 0.32, -r * 0.22);
    line(r * 0.05, r * 0.32, r * 0.32, r * 0.22);
    pop();

    stroke("#101827");
    strokeWeight(Math.max(2, r * 0.15));
    line(-r * 0.18, -r * 0.12, -r * 0.52, r * 0.42 + stride);
    line(-r * 0.18, r * 0.12, -r * 0.52, -r * 0.42 - stride);
    const arms = thief.caught ? -r * 0.62 : stride * 0.7;
    line(0, -r * 0.34, r * 0.38, -r * 0.48 + arms);
    line(0, r * 0.34, r * 0.38, r * 0.48 - arms);

    fill("#111b2d");
    stroke("#7dd3fc");
    strokeWeight(1.25);
    ellipse(0, 0, r * 1.02, r * 1.18);
    fill("#18253b");
    arc(r * 0.3, 0, r * 0.88, r * 0.94, -HALF_PI, HALF_PI, CHORD);
    fill("#070b12");
    noStroke();
    arc(r * 0.4, 0, r * 0.62, r * 0.7, -HALF_PI, HALF_PI, CHORD);
    stroke("#9ee5ff");
    strokeWeight(1.1);
    line(r * 0.48, -r * 0.22, r * 0.56, -r * 0.12);
    if (thief.caught && frameCount % 20 < 10) {
      noFill();
      stroke("#ef4444");
      strokeWeight(2);
      circle(0, 0, r * 1.7);
    }
    pop();
  }

  drawProceduralGuard(guard) {
    const r = guard.r_pourDessin;
    const speedRatio = guard.maxSpeed > 0
      ? constrain(guard.vel.mag() / guard.maxSpeed, 0, 1)
      : 0;
    const chaseRate = guard.state === "CHASE" ? 1.45 : 1;
    const stride = Math.sin(
      frameCount * CONFIG.anim.stepRate * speedRatio * chaseRate
    ) * CONFIG.anim.bob * r * 3;
    const lookState = guard.state === "INVESTIGATE" || guard.state === "SEARCH";
    const headTurn = lookState
      ? Math.sin(frameCount * CONFIG.anim.searchConeSpeed) * radians(25)
      : 0;
    const surprise = guard.chaseReactionFactor < 1
      ? 1 + CONFIG.anim.surprisedScale * (1 - guard.chaseReactionFactor)
      : 1;
    const palette = CONFIG.art.palettes[levelManager.level.theme.name];
    const stateHalo = guard.state === "CHASE"
      ? [239, 68, 68, 115]
      : lookState ? [251, 146, 60, 100] : [96, 165, 250, 65];
    push();
    translate(guard.pos.x, guard.pos.y);
    rotate(guard.facing.heading());
    scale(CONFIG.art.characterScale * surprise);
    noStroke();
    fill(...stateHalo);
    circle(0, 0, r * 1.82);
    fill(0, 0, 0, 70);
    ellipse(CONFIG.art.shadowOffset, CONFIG.art.shadowOffset, r * 1.7, r * 0.95);

    stroke("#2b211d");
    strokeWeight(Math.max(2, r * 0.2));
    line(-r * 0.2, -r * 0.18, -r * 0.52, r * 0.52 + stride);
    line(-r * 0.2, r * 0.18, -r * 0.52, -r * 0.52 - stride);
    line(0, -r * 0.5, r * 0.44, -r * 0.62 + stride);
    line(0, r * 0.5, r * 0.56, r * 0.48 - stride);
    noStroke();
    fill(guard.guardData.color || palette.guard);
    ellipse(-r * 0.02, 0, r * 1.46, r * 1.5);
    fill("#3b2b25");
    rect(-r * 0.38, -r * 0.58, r * 0.32, r * 1.16, 2);

    push();
    translate(r * 0.4, 0);
    rotate(headTurn);
    fill("#d8a47f");
    circle(0, 0, r * 0.82);
    fill("#293747");
    arc(0, 0, r * 0.96, r * 0.96, PI, TWO_PI, CHORD);
    rect(-r * 0.04, -r * 0.54, r * 0.62, r * 0.17, 2);
    pop();

    fill("#4b5563");
    rect(r * 0.35, r * 0.31, r * 0.72, r * 0.18, 2);
    fill("#fff2ad");
    circle(r * 1.05, r * 0.4, r * 0.25);
    noFill();
    stroke(255, 235, 160, 150);
    strokeWeight(1.2);
    line(r * 1.05, r * 0.4, r * 1.45, r * 0.4);
    if (guard.state === "CHASE") {
      fill("#ef4444");
      stroke("#fee2e2");
      strokeWeight(1.5);
      circle(0, -r * 1.42, r * 0.7);
      noStroke();
      fill("#ffffff");
      textAlign(CENTER, CENTER);
      textStyle(BOLD);
      textSize(r * 0.68);
      text("!", 0, -r * 1.42);
      textStyle(NORMAL);
    }
    pop();
  }
}
