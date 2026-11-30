class PropRenderer {
  constructor() {
    this.cache = new Map();
    this.spriteCache = new Map();
    this.spriteWarnings = new Set();
    this.theme = "museum";
    this.validateReliefBounds();
  }

  setTheme(theme) {
    if (theme === this.theme) return;
    this.theme = theme;
    this.clearCache();
  }

  clearCache() {
    for (const graphic of this.cache.values()) graphic.remove();
    this.cache.clear();
    for (const graphic of this.spriteCache.values()) graphic.remove();
    this.spriteCache.clear();
  }

  drawObstacle(obstacle) {
    const spriteName = obstacle.kind === "pillar" || obstacle.kind === "column" ? "column"
      : obstacle.kind === "statue" ? "statue_bust"
      : obstacle.kind === "roundTable" ? "round_table"
      : obstacle.kind === "display" || obstacle.kind === "displayCase"
        ? (obstacle.loot?.collected ? "display_empty" : "display_full")
      : obstacle.kind === "plant" ? "plant"
      : obstacle.kind === "fountain" ? "fountain"
      : obstacle.kind === "vase" || obstacle.kind === "urn" ? "urn" : null;
    if (spriteName && this.drawObstacleSprite(obstacle, spriteName)) return;
    const radius = obstacle.r_pourDessin;
    const graphic = this.getObstacleGraphic(obstacle.kind, radius);
    const hasLoot = (obstacle.kind === "display" || obstacle.kind === "displayCase") &&
      obstacle.loot && !obstacle.loot.collected;
    push();
    if (hasLoot) this.drawLootDisplayAura(obstacle, obstacle.pos.y);
    imageMode(CENTER);
    image(graphic, obstacle.pos.x, obstacle.pos.y);
    imageMode(CORNER);
    if (hasLoot) {
      this.drawLootDisplaySparkle(
        obstacle.pos.x,
        obstacle.pos.y - radius * CONFIG.art.reliefHeight,
        obstacle.loot.lootIndex
      );
    }
    if (obstacle.kind === "fountain") this.drawFountainWater(obstacle);
    if (obstacle.kind === "displayCase") this.drawDisplayReflection(obstacle);
    pop();
  }

  drawObstacleSprite(obstacle, name) {
    const spriteImage = spriteLibrary.get(name);
    const info = spriteLibrary.info(name);
    if (!spriteImage || !info) return false;
    const r = obstacle.r_pourDessin;
    let scale = (2 * r) / info.baseW;
    const maximumHeight = CONFIG.art.maxSpriteHeightRatio * 2 * r;
    if (info.h * scale > maximumHeight) {
      scale = maximumHeight / info.h;
      if (!this.spriteWarnings.has(name)) {
        this.spriteWarnings.add(name);
        console.warn(`[Sprites] ${name} réduit par plafond de hauteur.`);
      }
    }
    const key = `${name}:${scale.toFixed(4)}`;
    let graphic = this.spriteCache.get(key);
    if (!graphic) {
      graphic = createGraphics(Math.max(1, Math.ceil(info.w * scale)),
        Math.max(1, Math.ceil(info.h * scale)));
      graphic.pixelDensity(1);
      graphic.image(spriteImage, 0, 0, graphic.width, graphic.height);
      this.spriteCache.set(key, graphic);
    }
    const baseY = obstacle.pos.y + CONFIG.art.baseOffset * r;
    const hasLoot = (obstacle.kind === "display" || obstacle.kind === "displayCase") &&
      obstacle.loot && !obstacle.loot.collected;
    push();
    if (hasLoot) this.drawLootDisplayAura(obstacle, baseY);
    noStroke(); fill(0, 0, 0, 65);
    ellipse(obstacle.pos.x, baseY, r * 1.75, r * 0.72);
    imageMode(CENTER);
    image(graphic, obstacle.pos.x, baseY - graphic.height * 0.5);
    imageMode(CORNER);
    if (hasLoot) {
      this.drawLootDisplaySparkle(
        obstacle.pos.x,
        baseY - graphic.height * CONFIG.art.lootSparkleHeightRatio,
        obstacle.loot.lootIndex
      );
    }
    if (CONFIG.art.spriteReflections &&
        (obstacle.kind === "display" || obstacle.kind === "displayCase") &&
        !obstacle.loot?.collected) {
      noFill(); stroke(216, 180, 254, 180 + 70 * Math.sin(frameCount * 0.08));
      circle(obstacle.pos.x, baseY - graphic.height * 0.55, 8);
    }
    if (obstacle.kind === "fountain" && CONFIG.art.spriteWaves) {
      this.drawFountainWater(obstacle);
    }
    pop();
    return true;
  }

  drawLootDisplayAura(obstacle, baseY) {
    const pulse = (Math.sin(
      frameCount * CONFIG.art.lootAuraPulseSpeed + obstacle.loot.lootIndex
    ) + 1) * 0.5;
    const opacity = lerp(
      CONFIG.art.lootAuraMinAlpha,
      CONFIG.art.lootAuraMaxAlpha,
      pulse
    );
    const diameter = obstacle.r_pourDessin *
      CONFIG.art.lootAuraRadiusRatio * 2;
    const color = CONFIG.art.lootAuraColor;
    drawingContext.save();
    drawingContext.globalCompositeOperation = "lighter";
    noStroke();
    fill(color[0], color[1], color[2], opacity * 255);
    ellipse(
      obstacle.pos.x,
      baseY,
      diameter,
      diameter * CONFIG.art.lootAuraVerticalRatio
    );
    drawingContext.restore();
  }

  drawLootDisplaySparkle(x, y, index) {
    const pulse = CONFIG.art.lootSparkleMinimum +
      (1 - CONFIG.art.lootSparkleMinimum) * Math.abs(Math.sin(
      frameCount * CONFIG.art.lootSparklePulseSpeed + index
      ));
    const size = CONFIG.art.lootSparkleSize * pulse;
    push();
    drawingContext.globalCompositeOperation = "lighter";
    stroke(250, 230, 255, 235 * pulse);
    strokeWeight(CONFIG.art.lootSparkleStrokeWeight);
    line(x - size, y, x + size, y);
    line(x, y - size, x, y + size);
    pop();
  }

  validateReliefBounds() {
    const maximumHeight = Math.min(
      CONFIG.art.reliefHeight,
      1 - CONFIG.art.reliefTopRatio
    );
    const extent = Math.max(
      CONFIG.art.reliefBaseRatio,
      CONFIG.art.reliefTopRatio + maximumHeight
    );
    console[extent <= 1 ? "info" : "error"](
      `[Relief] emprise + dessus dans r_pourDessin: ` +
      `${extent <= 1 ? "OK" : "ÉCHEC"} (${extent.toFixed(2)} r)`
    );
    return extent <= 1;
  }

  getObstacleGraphic(kind, radius) {
    const key = `${this.theme}:${kind}:${radius}:${CONFIG.art.reliefHeight}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const size = Math.ceil(radius * 2);
    const g = createGraphics(size, size);
    g.pixelDensity(1);
    const center = size * 0.5;
    const palette = CONFIG.art.palettes[this.theme];
    const baseRadius = radius * CONFIG.art.reliefBaseRatio;
    const topRadius = radius * CONFIG.art.reliefTopRatio;
    const height = radius * Math.min(
      CONFIG.art.reliefHeight,
      1 - CONFIG.art.reliefTopRatio
    );
    g.noStroke();
    g.fill(0, 0, 0, 58);
    g.ellipse(center, center + radius * 0.05,
      baseRadius * 1.9, baseRadius * 0.82);
    const layers = 7;
    for (let layer = layers; layer >= 0; layer--) {
      const ratio = layer / layers;
      const layerRadius = lerp(topRadius, baseRadius, ratio);
      const y = center - height + height * ratio;
      g.fill(28 + ratio * 18, 36 + ratio * 12, 48 + ratio * 9, 255);
      g.ellipse(center, y, layerRadius * 2, layerRadius * 1.15);
    }
    this.drawFurnitureTop(g, kind, center, radius, topRadius, height, palette);
    this.cache.set(key, g);
    return g;
  }

  drawFurnitureTop(g, kind, c, r, topRadius, height, palette) {
    const topY = c - height;
    g.fill(palette.stoneLight);
    g.stroke(palette.outline);
    g.strokeWeight(Math.max(1, r * 0.035));
    g.ellipse(c, topY, topRadius * 2, topRadius * 1.15);
    g.noStroke();
    if (kind === "plant") this.drawPlant(g, c, topY, r, palette);
    else if (kind === "roundTable") this.drawTable(g, c, topY, r, palette);
    else if (kind === "statue") this.drawStatue(g, c, topY, r, palette);
    else if (kind === "pillar") this.drawPillar(g, c, topY, r, palette);
    else if (kind === "displayCase") {
      this.drawDisplayCase(g, c, topY, r, palette);
    } else if (kind === "fountain") this.drawFountain(g, c, topY, r, palette);
    else this.drawVase(g, c, topY, r, palette);
    g.noFill();
    g.stroke(235, 245, 255, 175);
    g.strokeWeight(Math.max(1, r * 0.035));
    g.arc(c, topY, topRadius * 1.86, topRadius * 1.04, PI, TWO_PI);
    g.noStroke();
  }

  drawPlant(g, c, y, r, palette) {
    g.fill(palette.terracotta);
    g.ellipse(c, y, r * 0.68, r * 0.48);
    g.fill(palette.plant);
    for (let i = 0; i < 8; i++) {
      const angle = TWO_PI * i / 8;
      g.ellipse(c + Math.cos(angle) * r * 0.32,
        y + Math.sin(angle) * r * 0.25, r * 0.62, r * 0.18);
    }
    g.fill("#8bd17e");
    g.circle(c, y, r * 0.3);
  }

  drawTable(g, c, y, r, palette) {
    g.fill(palette.wood);
    g.ellipse(c, y, r * 1.34, r * 0.78);
    g.fill(palette.cloth);
    g.ellipse(c, y - r * 0.02, r * 1.18, r * 0.67);
    g.stroke("rgba(255,255,255,0.28)");
    g.strokeWeight(1.5);
    g.line(c - r * 0.5, y, c + r * 0.5, y);
    g.noStroke();
    g.fill("#d6a65d");
    g.ellipse(c, y, r * 0.24, r * 0.3);
  }

  drawStatue(g, c, y, r, palette) {
    g.rectMode(CENTER);
    g.stroke(palette.outline);
    g.strokeWeight(1.4);
    g.fill(palette.stoneLight);
    g.ellipse(c, y + r * 0.08, r * 1.1, r * 0.56);
    g.fill(palette.stoneDark);
    g.ellipse(c, y - r * 0.12, r * 0.52, r * 0.76);
    g.circle(c, y - r * 0.48, r * 0.32);
    g.line(c - r * 0.18, y - r * 0.12, c - r * 0.38, y + r * 0.08);
    g.line(c + r * 0.18, y - r * 0.12, c + r * 0.38, y + r * 0.08);
    g.noStroke();
    g.rectMode(CORNER);
  }

  drawPillar(g, c, y, r, palette) {
    g.stroke(palette.outline);
    g.strokeWeight(1.5);
    g.fill(palette.stoneDark);
    g.ellipse(c, y, r * 1.34, r * 0.78);
    g.fill(palette.stoneLight);
    g.ellipse(c, y - r * 0.04, r * 1.08, r * 0.62);
    g.stroke(palette.stoneDark);
    g.strokeWeight(Math.max(1, r * 0.035));
    for (let x = -0.38; x <= 0.38; x += 0.19) {
      g.line(c + r * x, y - r * 0.24, c + r * x, y + r * 0.18);
    }
    g.noStroke();
  }

  drawDisplayCase(g, c, y, r, palette) {
    g.fill(palette.metal);
    g.ellipse(c, y + r * 0.12, r * 1.12, r * 0.56);
    g.fill(120, 195, 225, 80);
    g.stroke(205, 240, 255, 150);
    g.strokeWeight(1.2);
    g.arc(c, y, r * 1.04, r * 0.92, PI, TWO_PI, CHORD);
    g.noStroke();
    g.fill("#f6c453");
    g.quad(c, y - r * 0.25, c + r * 0.16, y,
      c, y + r * 0.2, c - r * 0.16, y);
  }

  drawFountain(g, c, y, r, palette) {
    g.stroke(palette.outline);
    g.strokeWeight(1.4);
    g.fill(palette.stoneLight);
    g.ellipse(c, y, r * 1.4, r * 0.82);
    g.fill(palette.water);
    g.ellipse(c, y, r * 1.12, r * 0.58);
    g.fill("#94a3b8");
    g.ellipse(c, y - r * 0.02, r * 0.28, r * 0.2);
    g.noStroke();
  }

  drawVase(g, c, y, r, palette) {
    g.stroke(palette.outline);
    g.strokeWeight(1.4);
    g.fill(palette.ceramic);
    g.ellipse(c, y, r * 0.78, r * 1.02);
    g.fill(palette.stoneDark);
    g.rect(c - r * 0.18, y - r * 0.52, r * 0.36, r * 0.2, 3);
    g.noFill();
    g.stroke("rgba(255,255,255,0.55)");
    g.strokeWeight(1.2);
    g.arc(c, y, r * 0.52, r * 0.62, 0, PI);
    g.noStroke();
  }

  drawFountainWater(obstacle) {
    const radius = obstacle.r_pourDessin;
    const topY = obstacle.pos.y - radius * Math.min(
      CONFIG.art.reliefHeight,
      1 - CONFIG.art.reliefTopRatio
    );
    const pulse = (frameCount * 0.7) % Math.max(1, radius * 0.5);
    noFill();
    stroke(180, 225, 255, 130);
    strokeWeight(1.5);
    ellipse(obstacle.pos.x, topY, radius * 0.45 + pulse,
      (radius * 0.45 + pulse) * 0.52);
  }

  drawDisplayReflection(obstacle) {
    const radius = obstacle.r_pourDessin;
    const topY = obstacle.pos.y - radius * Math.min(
      CONFIG.art.reliefHeight,
      1 - CONFIG.art.reliefTopRatio
    );
    const travel = (Math.sin(frameCount * 0.035 + obstacle.pos.x) + 1) * 0.5;
    const x = obstacle.pos.x - radius * 0.34 + travel * radius * 0.68;
    push();
    noFill();
    stroke(225, 248, 255, 155);
    strokeWeight(1.4);
    line(x, topY - radius * 0.3, x + radius * 0.12, topY + radius * 0.2);
    pop();
  }

  drawLoot(loot) {
    const index = loot.lootIndex % 4;
    const radius = loot.r_pourDessin;
    const sparkle = 0.8 + Math.sin(frameCount * 0.08 + index) * 0.2;
    push();
    translate(loot.pos.x, loot.pos.y);
    if (index === 0) this.drawGem(radius);
    else if (index === 1) this.drawGoldPile(radius);
    else if (index === 2) this.drawNecklace(radius);
    else this.drawGoldenStatue(radius);
    rotate(frameCount * 0.025);
    stroke(255, 255, 220, 210 * sparkle);
    strokeWeight(1.5);
    line(-radius * 0.75, 0, radius * 0.75, 0);
    line(0, -radius * 0.75, 0, radius * 0.75);
    pop();
  }

  drawGem(r) {
    fill("#9d7bea");
    stroke("#efe6ff");
    strokeWeight(1.5);
    quad(0, -r, r * 0.75, -r * 0.2, 0, r, -r * 0.75, -r * 0.2);
    line(0, -r, 0, r);
  }

  drawGoldPile(r) {
    noStroke();
    fill("#eab308");
    for (let i = 0; i < 5; i++) {
      circle((i - 2) * r * 0.3, Math.abs(i - 2) * r * 0.12, r * 0.55);
    }
  }

  drawNecklace(r) {
    noFill();
    stroke("#facc15");
    strokeWeight(3);
    arc(0, 0, r * 1.6, r * 1.5, 0, PI);
    fill("#ec4899");
    noStroke();
    circle(0, r * 0.72, r * 0.48);
  }

  drawGoldenStatue(r) {
    rectMode(CENTER);
    fill("#d9a441");
    noStroke();
    rect(0, r * 0.55, r * 1.2, r * 0.35, 2);
    ellipse(0, 0, r * 0.65, r * 1.25);
    circle(0, -r * 0.7, r * 0.42);
    rectMode(CORNER);
  }

  drawCoin(coin) {
    const flip = Math.cos(frameCount * 0.24);
    push();
    translate(coin.pos.x, coin.pos.y);
    scale(Math.max(0.12, Math.abs(flip)), 1);
    fill("#facc15");
    stroke("#fff1a8");
    strokeWeight(1);
    circle(0, 0, coin.r_pourDessin * 2);
    line(0, -coin.r_pourDessin * 0.55, 0, coin.r_pourDessin * 0.55);
    pop();
  }

  drawExit(exitZone) {
    const closedSprite = spriteLibrary.get("exit_closed");
    const openSprite = spriteLibrary.get("exit_open");
    if (closedSprite && openSprite) {
      const r = exitZone.r_pourDessin;
      exitZone.openBlend = lerp(exitZone.openBlend ?? 0, exitZone.active ? 1 : 0,
        constrain(deltaTime / 400, 0, 1));
      const pulse = exitZone.active ? 1 + Math.sin(frameCount * 0.06) * 0.08 : 1;
      push(); imageMode(CENTER); tint(255, 255 * (1 - exitZone.openBlend));
      image(closedSprite, exitZone.pos.x, exitZone.pos.y - r * 0.45, r * 2.4, r * 2.0);
      tint(255, 255 * exitZone.openBlend);
      image(openSprite, exitZone.pos.x, exitZone.pos.y - r * 0.45, r * 2.4, r * 2.0);
      noFill(); stroke(74, 222, 128, exitZone.active ? 180 * pulse : 70);
      circle(exitZone.pos.x, exitZone.pos.y, r * 2.1 * pulse);
      noStroke(); fill("#86efac"); textAlign(CENTER, TOP); text("SORTIE", exitZone.pos.x, exitZone.pos.y + r);
      noTint(); imageMode(CORNER); pop(); return;
    }
    const r = exitZone.r_pourDessin;
    const palette = CONFIG.art.palettes[this.theme];
    push();
    translate(exitZone.pos.x, exitZone.pos.y);
    rectMode(CENTER);
    stroke(palette.outline);
    strokeWeight(2);
    fill(palette.stoneLight);
    rect(0, 0, r * 1.28, r * 1.5, 4);
    fill("#3f2b25");
    rect(0, 0, r * 1.08, r * 1.32, 2);
    const opening = exitZone.active ? 0.22 : 0;
    fill(exitZone.active ? "#526f55" : "#72452e");
    push();
    translate(-r * 0.27, 0);
    rotate(-opening);
    rect(0, 0, r * 0.49, r * 1.23, 2);
    fill("#e3b65b");
    noStroke();
    circle(r * 0.16, 0, 4);
    pop();
    push();
    translate(r * 0.27, 0);
    rotate(opening);
    stroke(palette.outline);
    strokeWeight(2);
    fill(exitZone.active ? "#526f55" : "#72452e");
    rect(0, 0, r * 0.49, r * 1.23, 2);
    fill("#e3b65b");
    noStroke();
    circle(-r * 0.16, 0, 4);
    pop();
    noStroke();
    fill(exitZone.active ? "#4ade80" : "#ef4444");
    circle(0, -r * 0.42, 7 + (exitZone.active ? Math.sin(frameCount * 0.08) * 2 : 0));
    if (!exitZone.active) {
      fill("#d8b45b");
      rect(0, r * 0.08, r * 0.32, r * 0.28, 3);
      noFill();
      stroke("#d8b45b");
      arc(0, -r * 0.05, r * 0.25, r * 0.28, PI, TWO_PI);
    } else {
      fill("#dcfce7");
      triangle(0, r * 0.05, -r * 0.18, r * 0.35, r * 0.18, r * 0.35);
    }
    rectMode(CORNER);
    noStroke();
    fill(exitZone.active ? "#86efac" : "#cbd5e1");
    textFont(CONFIG.art.fontFamily);
    textAlign(CENTER, TOP);
    textSize(CONFIG.art.hudSmallSize);
    text("SORTIE", 0, r + 2);
    pop();
  }

  drawSecurityCamera(camera) {
    const r = camera.r_pourDessin;
    const ledColor = camera.cooldownRemaining > 0 || camera.alertedThisFrame
      ? CONFIG.camera.ledAlertColor
      : camera.visionResult.visible && camera.detectionLevel > 0
        ? CONFIG.camera.ledTrackingColor
        : CONFIG.camera.ledIdleColor;
    push();
    translate(camera.pos.x, camera.pos.y);
    rotate(camera.currentAngle);
    if (CONFIG.art.schematic || !CONFIG.art.enabled) {
      noFill();
      stroke(CONFIG.camera.lensColor);
      strokeWeight(2);
      circle(0, 0, r * 1.5);
      line(0, 0, r * 1.8, 0);
      triangle(r * 1.8, 0, r * 1.15, -r * 0.5, r * 1.15, r * 0.5);
    } else {
      stroke(CONFIG.camera.bodyDarkColor);
      strokeWeight(2);
      fill(CONFIG.camera.bodyColor);
      rectMode(CENTER);
      rect(0, 0, r * 1.8, r * 1.15, 3);
      fill(CONFIG.camera.bodyDarkColor);
      rect(-r * 1.15, 0, r * 0.55, r * 0.35, 2);
      fill(CONFIG.camera.lensColor);
      circle(r * 0.8, 0, r * 0.58);
      noStroke();
      fill(ledColor);
      circle(0, -r * 0.34, r * 0.28);
      rectMode(CORNER);
    }
    pop();
  }
}
