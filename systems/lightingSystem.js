class LightingSystem {
  constructor() {
    this.layer = null;
    this.scale = 0;
    this.dust = [];
    this.rebuild();
  }

  rebuild() {
    if (this.layer) this.layer.remove();
    this.scale = CONFIG.lighting.resolutionScale;
    const layerWidth = Math.max(1, Math.floor(width * this.scale));
    const layerHeight = Math.max(1, Math.floor(height * this.scale));
    this.layer = createGraphics(layerWidth, layerHeight);
    this.layer.pixelDensity(1);
  }

  render(scene) {
    if (!CONFIG.lighting.enabled || !this.layer) return;
    if (this.scale !== CONFIG.lighting.resolutionScale) this.rebuild();
    const context = this.layer.drawingContext;
    const levelDarkness = levelManager.level.theme.darkness +
      CONFIG.lighting.darkness - CONFIG.lighting.baseDarkness;
    const opacity = constrain(levelDarkness, 0, 1) *
      (CONFIG.debug.enabled ? 0.3 : 1);
    const tint = CONFIG.lighting.ambientTint.map((channel) =>
      Math.round(channel * CONFIG.lighting.ambient)
    );
    context.clearRect(0, 0, this.layer.width, this.layer.height);
    context.globalCompositeOperation = "source-over";
    context.fillStyle = `rgba(${tint[0]}, ${tint[1]}, ${tint[2]}, ${opacity})`;
    context.fillRect(0, 0, this.layer.width, this.layer.height);
    context.globalCompositeOperation = "destination-out";

    this.cutRadialLight(
      scene.thief.pos.x,
      scene.thief.pos.y,
      CONFIG.lighting.thiefLightRadius
    );
    for (let i = 0; i < scene.guards.length; i++) {
      this.cutGuardLight(scene.guards[i]);
    }
    for (let i = 0; i < scene.cameras.length; i++) {
      this.cutCameraLight(scene.cameras[i]);
    }
    for (let i = 0; i < scene.lootItems.length; i++) {
      if (!scene.lootItems[i].collected) {
        this.cutRadialLight(
          scene.lootItems[i].pos.x,
          scene.lootItems[i].pos.y,
          CONFIG.lighting.lootHaloRadius
        );
      }
    }
    this.cutRadialLight(
      scene.exitZone.pos.x,
      scene.exitZone.pos.y,
      CONFIG.lighting.exitHaloRadius
    );
    for (let i = 0; i < scene.noisePings.length; i++) {
      this.cutRingLight(scene.noisePings[i]);
    }
    if (CONFIG.lighting.shadows) this.drawObstacleShadows(scene);
    context.globalCompositeOperation = "source-over";
  }

  draw(cameras = []) {
    if (!CONFIG.lighting.enabled || !this.layer) return;
    drawingContext.drawImage(this.layer.canvas, 0, 0, width, height);
    this.drawGuardBeams();
    this.drawCameraBeams(cameras);
  }

  drawGuardBeams() {
    const context = drawingContext;
    const color = CONFIG.art.guardBeamColor;
    const intensity = CONFIG.art.guardBeamIntensity;
    for (let i = 0; i < guards.length; i++) {
      const guard = guards[i];
      const radius = guard.visionResult.effectiveRadius;
      const halfAngle = guard.state === "CHASE" ? PI : radians(levelManager.effective(
        "visionAngle", CONFIG.detection.visionAngle, guard.guardData) * 0.5);
      const origin = characterRenderer.guardTorchOrigin(guard);
      const heading = guard.visualFacingHeading();
      context.save();
      context.globalCompositeOperation = "lighter";
      this.fillAmberCone(context, origin, radius, heading,
        Math.min(PI, halfAngle + radians(2.5)), color, intensity * 0.18);
      this.fillAmberCone(context, origin, radius, heading,
        halfAngle, color, intensity);
      context.restore();
    }
  }

  fillAmberCone(context, origin, radius, heading, halfAngle, color, intensity) {
    const gradient = context.createRadialGradient(
      origin.x, origin.y, 0, origin.x, origin.y, radius
    );
    gradient.addColorStop(0,
      `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${0.6 * intensity})`);
    gradient.addColorStop(0.72,
      `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${0.18 * intensity})`);
    gradient.addColorStop(1,
      `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${0.05 * intensity})`);
    context.beginPath();
    context.moveTo(origin.x, origin.y);
    context.arc(origin.x, origin.y, radius,
      heading - halfAngle, heading + halfAngle);
    context.closePath();
    context.clip();
    context.fillStyle = gradient;
    context.fillRect(origin.x - radius, origin.y - radius,
      radius * 2, radius * 2);
  }

  drawDust(scene, active) {
    if (!CONFIG.lighting.enabled || CONFIG.art.dustAmount <= 0) return;
    this.ensureDust();
    for (let i = 0; i < this.dust.length; i++) {
      const particle = this.dust[i];
      particle.updateDust(active);
      if (this.dustIsLit(particle.pos, scene)) {
        const flicker = 0.72 + 0.28 * Math.sin(frameCount * 0.025 + i * 1.7);
        particle.show(flicker);
      }
    }
  }

  ensureDust() {
    const target = constrain(Math.round(CONFIG.art.dustAmount), 0, 60);
    while (this.dust.length > target) this.dust.pop();
    while (this.dust.length < target) {
      const index = this.dust.length;
      const x = ((index * 83 + 29) % 997) / 997 * width;
      const y = ((index * 151 + 71) % 991) / 991 * height;
      this.dust.push(new DustParticle(x, y, index * 2.399));
    }
  }

  dustIsLit(point, scene) {
    if (p5.Vector.dist(point, scene.thief.pos) <=
        CONFIG.lighting.thiefLightRadius) return true;
    for (let i = 0; i < scene.guards.length; i++) {
      const guard = scene.guards[i];
      if (this.pointInActorLight(point, guard,
        guard.visionResult.effectiveRadius,
        guard.state === "CHASE" ? PI : radians(levelManager.effective(
          "visionAngle", CONFIG.detection.visionAngle, guard.guardData
        ) * 0.5),
        guard.visualFacingHeading(),
        CONFIG.lighting.guardHaloRadius)) return true;
    }
    for (let i = 0; i < scene.cameras.length; i++) {
      const camera = scene.cameras[i];
      if (this.pointInActorLight(point, camera,
        camera.visionResult.effectiveRadius,
        radians(levelManager.effective(
          "visionAngle", CONFIG.detection.visionAngle
        ) * 0.5),
        camera.currentAngle,
        CONFIG.camera.haloRadius)) return true;
    }
    return false;
  }

  pointInActorLight(point, actor, radius, halfAngle, heading, haloRadius) {
    const dx = point.x - actor.pos.x;
    const dy = point.y - actor.pos.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= haloRadius) return true;
    if (distance > radius) return false;
    if (halfAngle >= PI) return true;
    const targetHeading = Math.atan2(dy, dx);
    const delta = Math.atan2(
      Math.sin(targetHeading - heading),
      Math.cos(targetHeading - heading)
    );
    return Math.abs(delta) <= halfAngle;
  }

  cutRadialLight(x, y, radius) {
    const context = this.layer.drawingContext;
    const scaledX = x * this.scale;
    const scaledY = y * this.scale;
    const scaledRadius = radius * this.scale;
    const gradient = context.createRadialGradient(
      scaledX,
      scaledY,
      0,
      scaledX,
      scaledY,
      scaledRadius
    );
    gradient.addColorStop(0, "rgba(0, 0, 0, 1)");
    gradient.addColorStop(CONFIG.lighting.lightCore, "rgba(0, 0, 0, 0.95)");
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(scaledX, scaledY, scaledRadius, 0, Math.PI * 2);
    context.fill();
  }

  cutGuardLight(guard) {
    this.cutRadialLight(
      guard.pos.x,
      guard.pos.y,
      CONFIG.lighting.guardHaloRadius
    );
    const radius = guard.visionResult.effectiveRadius ||
      levelManager.effective(
        "visionRadius",
        CONFIG.detection.visionRadius,
        guard.guardData
      );
    if (guard.state === "CHASE") {
      this.cutRadialLight(guard.pos.x, guard.pos.y, radius);
      return;
    }
    const halfAngle = radians(levelManager.effective(
      "visionAngle",
      CONFIG.detection.visionAngle,
      guard.guardData
    ) * 0.5);
    const heading = guard.visualFacingHeading();
    const context = this.layer.drawingContext;
    const scaledX = guard.pos.x * this.scale;
    const scaledY = guard.pos.y * this.scale;
    const scaledRadius = radius * this.scale;
    const gradient = context.createRadialGradient(
      scaledX,
      scaledY,
      0,
      scaledX,
      scaledY,
      scaledRadius
    );
    gradient.addColorStop(0, "rgba(0, 0, 0, 1)");
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
    context.beginPath();
    context.moveTo(scaledX, scaledY);
    context.arc(
      scaledX,
      scaledY,
      scaledRadius,
      heading - halfAngle,
      heading + halfAngle
    );
    context.closePath();
    context.save();
    context.clip();
    context.fillStyle = gradient;
    context.fillRect(
      scaledX - scaledRadius,
      scaledY - scaledRadius,
      scaledRadius * 2,
      scaledRadius * 2
    );
    context.restore();
  }

  cutCameraLight(camera) {
    this.cutRadialLight(camera.pos.x, camera.pos.y, CONFIG.camera.haloRadius);
    const radius = camera.visionResult.effectiveRadius ||
      levelManager.effective("visionRadius", CONFIG.detection.visionRadius);
    const halfAngle = radians(levelManager.effective(
      "visionAngle",
      CONFIG.detection.visionAngle
    ) * 0.5);
    this.cutConeLight(
      camera.pos.x,
      camera.pos.y,
      radius,
      camera.currentAngle,
      halfAngle
    );
  }

  cutConeLight(x, y, radius, heading, halfAngle) {
    const context = this.layer.drawingContext;
    const scaledX = x * this.scale;
    const scaledY = y * this.scale;
    const scaledRadius = radius * this.scale;
    const gradient = context.createRadialGradient(
      scaledX, scaledY, 0, scaledX, scaledY, scaledRadius
    );
    gradient.addColorStop(0, "rgba(0, 0, 0, 1)");
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
    context.save();
    context.beginPath();
    context.moveTo(scaledX, scaledY);
    context.arc(scaledX, scaledY, scaledRadius,
      heading - halfAngle, heading + halfAngle);
    context.closePath();
    context.clip();
    context.fillStyle = gradient;
    context.fillRect(
      scaledX - scaledRadius,
      scaledY - scaledRadius,
      scaledRadius * 2,
      scaledRadius * 2
    );
    context.restore();
  }

  drawCameraBeams(cameras) {
    const context = drawingContext;
    for (let i = 0; i < cameras.length; i++) {
      const camera = cameras[i];
      const radius = camera.visionResult.effectiveRadius;
      const halfAngle = radians(levelManager.effective(
        "visionAngle",
        CONFIG.detection.visionAngle
      ) * 0.5);
      const alerting = camera.cooldownRemaining > 0 || camera.alertedThisFrame;
      const color = alerting
        ? CONFIG.camera.lightAlertColor
        : CONFIG.camera.lightIdleColor;
      const pulse = alerting
        ? lerp(
          CONFIG.camera.alertPulseMin,
          CONFIG.camera.alertPulseMax,
          (Math.sin(frameCount * CONFIG.camera.alertPulseSpeed) + 1) * 0.5
        )
        : 1;
      const gradient = context.createRadialGradient(
        camera.pos.x, camera.pos.y, 0,
        camera.pos.x, camera.pos.y, radius
      );
      gradient.addColorStop(0,
        `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${color[3] * pulse})`);
      gradient.addColorStop(CONFIG.camera.lightCore,
        `rgba(${color[0]}, ${color[1]}, ${color[2]}, ${color[3] * 0.75 * pulse})`);
      gradient.addColorStop(1,
        `rgba(${color[0]}, ${color[1]}, ${color[2]}, 0)`);
      context.save();
      context.beginPath();
      context.moveTo(camera.pos.x, camera.pos.y);
      context.arc(camera.pos.x, camera.pos.y, radius,
        camera.currentAngle - halfAngle, camera.currentAngle + halfAngle);
      context.closePath();
      context.clip();
      context.fillStyle = gradient;
      context.fillRect(
        camera.pos.x - radius,
        camera.pos.y - radius,
        radius * 2,
        radius * 2
      );
      context.restore();
    }
  }

  cutRingLight(ping) {
    if (ping.radius <= 0) return;
    const context = this.layer.drawingContext;
    const x = ping.pos.x * this.scale;
    const y = ping.pos.y * this.scale;
    const radius = ping.radius * this.scale;
    const width = CONFIG.lighting.pingHaloWidth * this.scale;
    const outerRadius = radius + width;
    const innerRatio = Math.max(0, (radius - width) / outerRadius);
    const centerRatio = radius / outerRadius;
    const gradient = context.createRadialGradient(x, y, 0, x, y, outerRadius);
    gradient.addColorStop(0, "rgba(0, 0, 0, 0)");
    gradient.addColorStop(innerRatio, "rgba(0, 0, 0, 0)");
    gradient.addColorStop(centerRatio, "rgba(0, 0, 0, 0.9)");
    gradient.addColorStop(1, "rgba(0, 0, 0, 0)");
    context.fillStyle = gradient;
    context.beginPath();
    context.arc(x, y, outerRadius, 0, Math.PI * 2);
    context.fill();
  }

  drawObstacleShadows(scene) {
    const context = this.layer.drawingContext;
    context.globalCompositeOperation = "source-over";
    context.fillStyle = `rgba(0, 0, 0, ${CONFIG.lighting.shadowOpacity})`;
    for (let guardIndex = 0; guardIndex < scene.guards.length; guardIndex++) {
      const guard = scene.guards[guardIndex];
      const radius = guard.visionResult.effectiveRadius;
      for (let obstacleIndex = 0; obstacleIndex < scene.obstacles.length; obstacleIndex++) {
        const obstacle = scene.obstacles[obstacleIndex];
        if (this.obstacleIsLit(guard, obstacle, radius)) {
          this.drawShadowPolygon(guard, obstacle, radius);
        }
      }
    }
    for (let cameraIndex = 0; cameraIndex < scene.cameras.length; cameraIndex++) {
      const camera = scene.cameras[cameraIndex];
      const radius = camera.visionResult.effectiveRadius;
      for (let obstacleIndex = 0; obstacleIndex < scene.obstacles.length; obstacleIndex++) {
        const obstacle = scene.obstacles[obstacleIndex];
        if (this.obstacleIsLit(camera, obstacle, radius)) {
          this.drawShadowPolygon(camera, obstacle, radius);
        }
      }
    }
    context.globalCompositeOperation = "destination-out";
  }

  obstacleIsLit(guard, obstacle, radius) {
    const dx = obstacle.pos.x - guard.pos.x;
    const dy = obstacle.pos.y - guard.pos.y;
    const distance = Math.hypot(dx, dy);
    if (distance > radius + obstacle.r_pourDessin) return false;
    if (guard.state === "CHASE" || distance === 0) return true;
    const direction = Math.atan2(dy, dx);
    const delta = Math.atan2(
      Math.sin(direction - guard.visualFacingHeading()),
      Math.cos(direction - guard.visualFacingHeading())
    );
    const halfAngle = radians(levelManager.effective(
      "visionAngle",
      CONFIG.detection.visionAngle,
      guard.guardData
    ) * 0.5);
    return Math.abs(delta) <= halfAngle;
  }

  drawShadowPolygon(guard, obstacle, lightRadius) {
    const dx = obstacle.pos.x - guard.pos.x;
    const dy = obstacle.pos.y - guard.pos.y;
    const distance = Math.hypot(dx, dy);
    if (distance <= obstacle.r_pourDessin) return;
    const baseAngle = Math.atan2(dy, dx);
    const tangentOffset = Math.asin(obstacle.r_pourDessin / distance);
    const angles = [baseAngle - tangentOffset, baseAngle + tangentOffset];
    const tangentDistance = Math.sqrt(
      distance * distance - obstacle.r_pourDessin * obstacle.r_pourDessin
    );
    const near = angles.map((angle) => ({
      x: guard.pos.x + Math.cos(angle) * tangentDistance,
      y: guard.pos.y + Math.sin(angle) * tangentDistance,
    }));
    const far = angles.map((angle) => ({
      x: guard.pos.x + Math.cos(angle) * lightRadius,
      y: guard.pos.y + Math.sin(angle) * lightRadius,
    }));
    const context = this.layer.drawingContext;
    context.beginPath();
    context.moveTo(near[0].x * this.scale, near[0].y * this.scale);
    context.lineTo(near[1].x * this.scale, near[1].y * this.scale);
    context.lineTo(far[1].x * this.scale, far[1].y * this.scale);
    context.lineTo(far[0].x * this.scale, far[0].y * this.scale);
    context.closePath();
    context.fill();
  }
}
