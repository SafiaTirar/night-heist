class PropRenderer {
  constructor() {
    this.cache = new Map();
    this.theme = "museum";
  }

  setTheme(theme) {
    if (theme === this.theme) return;
    this.theme = theme;
    this.clearCache();
  }

  clearCache() {
    for (const graphic of this.cache.values()) graphic.remove();
    this.cache.clear();
  }

  drawObstacle(obstacle) {
    const radius = obstacle.r_pourDessin;
    const graphic = this.getObstacleGraphic(obstacle.kind, radius);
    push();
    imageMode(CENTER);
    image(graphic, obstacle.pos.x, obstacle.pos.y);
    imageMode(CORNER);
    if (obstacle.kind === "fountain") this.drawFountainWater(obstacle);
    pop();
  }

  getObstacleGraphic(kind, radius) {
    const key = `${this.theme}:${kind}:${radius}:${CONFIG.art.shadowOffset}`;
    if (this.cache.has(key)) return this.cache.get(key);
    const size = Math.ceil(radius * 2);
    const g = createGraphics(size, size);
    g.pixelDensity(1);
    const center = size * 0.5;
    const palette = CONFIG.art.palettes[this.theme];
    g.noStroke();
    for (let layer = 4; layer >= 1; layer--) {
      g.fill(0, 0, 0, 11 + layer * 7);
      g.ellipse(
        center + CONFIG.art.shadowOffset,
        center + CONFIG.art.shadowOffset,
        radius * (1.35 + layer * 0.08),
        radius * (1.05 + layer * 0.06)
      );
    }
    this.drawFurnitureGraphic(g, kind, center, radius, palette);
    this.cache.set(key, g);
    return g;
  }

  drawFurnitureGraphic(g, kind, c, r, palette) {
    if (kind === "plant") this.drawPlant(g, c, r, palette);
    else if (kind === "roundTable") this.drawTable(g, c, r, palette);
    else if (kind === "statue") this.drawStatue(g, c, r, palette);
    else if (kind === "pillar") this.drawPillar(g, c, r, palette);
    else if (kind === "fountain") this.drawFountain(g, c, r, palette);
    else this.drawVase(g, c, r, palette);
  }

  drawPlant(g, c, r, palette) {
    g.stroke(palette.outline);
    g.strokeWeight(2);
    g.fill(palette.terracotta);
    g.circle(c, c, r * 0.75);
    g.fill(palette.plant);
    for (let i = 0; i < 8; i++) {
      const angle = TWO_PI * i / 8;
      g.ellipse(c + Math.cos(angle) * r * 0.34, c + Math.sin(angle) * r * 0.34,
        r * 0.72, r * 0.22);
    }
    g.fill("#8bd17e");
    g.circle(c, c, r * 0.34);
    g.noStroke();
  }

  drawTable(g, c, r, palette) {
    g.stroke(palette.outline);
    g.strokeWeight(2);
    g.fill(palette.wood);
    g.circle(c, c, r * 1.65);
    g.fill(palette.cloth);
    g.circle(c, c, r * 1.42);
    g.stroke("rgba(255,255,255,0.28)");
    g.strokeWeight(2);
    g.line(c - r * 0.55, c, c + r * 0.55, c);
    g.noStroke();
    g.fill("#d6a65d");
    g.ellipse(c, c, r * 0.26, r * 0.38);
  }

  drawStatue(g, c, r, palette) {
    g.rectMode(CENTER);
    g.stroke(palette.outline);
    g.strokeWeight(2);
    g.fill(palette.stoneLight);
    g.rect(c, c + r * 0.25, r * 1.25, r * 0.85, 4);
    g.fill(palette.stoneDark);
    g.ellipse(c, c - r * 0.15, r * 0.65, r * 1.15);
    g.circle(c, c - r * 0.62, r * 0.38);
    g.noStroke();
    g.rectMode(CORNER);
  }

  drawPillar(g, c, r, palette) {
    g.stroke(palette.outline);
    g.strokeWeight(2);
    g.fill(palette.stoneDark);
    g.circle(c, c, r * 1.7);
    g.fill(palette.stoneLight);
    g.circle(c, c, r * 1.38);
    g.noFill();
    g.stroke("#d7dde3");
    g.strokeWeight(Math.max(2, r * 0.08));
    g.circle(c, c, r * 1.08);
    g.circle(c, c, r * 0.66);
    g.noStroke();
  }

  drawFountain(g, c, r, palette) {
    g.stroke(palette.outline);
    g.strokeWeight(2);
    g.fill(palette.stoneLight);
    g.circle(c, c, r * 1.75);
    g.fill(palette.water);
    g.circle(c, c, r * 1.42);
    g.fill("#94a3b8");
    g.circle(c, c, r * 0.34);
    g.noStroke();
  }

  drawVase(g, c, r, palette) {
    g.stroke(palette.outline);
    g.strokeWeight(2);
    g.fill(palette.ceramic);
    g.ellipse(c, c + r * 0.08, r * 1.05, r * 1.55);
    g.fill(palette.stoneDark);
    g.rect(c - r * 0.24, c - r * 0.76, r * 0.48, r * 0.35, 3);
    g.noFill();
    g.stroke("rgba(255,255,255,0.55)");
    g.strokeWeight(2);
    g.arc(c, c, r * 0.7, r * 0.8, 0, PI);
    g.noStroke();
  }

  drawFountainWater(obstacle) {
    const radius = obstacle.r_pourDessin;
    const pulse = (frameCount * 0.7) % Math.max(1, radius * 0.5);
    noFill();
    stroke(180, 225, 255, 130);
    strokeWeight(1.5);
    circle(obstacle.pos.x, obstacle.pos.y, radius * 0.45 + pulse);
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
