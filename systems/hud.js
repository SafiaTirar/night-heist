class Hud {
  constructor() {
    this.cache = null;
    this.cacheSignature = "";
    this.debugScroll = 0;
    this.debugContentHeight = 0;
    this.cameraBannerUntil = 0;
    GAME_EVENTS.on("cameraAlert", () => {
      this.cameraBannerUntil = millis() + CONFIG.camera.hudDuration * 1000;
    });
  }

  rebuild() {
    if (this.cache) this.cache.remove();
    this.cache = createGraphics(width, CONFIG.ui.hudHeight);
    this.cache.pixelDensity(1);
    const g = this.cache;
    g.noStroke();
    g.fill(7, 22, 43, 255 * CONFIG.ui.hudOpacity);
    g.rect(0, 0, width, CONFIG.ui.hudHeight);
    g.stroke(CONFIG.ui.gold);
    g.strokeWeight(1);
    g.line(0, CONFIG.ui.hudHeight - 2, width, CONFIG.ui.hudHeight - 2);
    g.stroke(214, 173, 88, 65);
    g.line(0, CONFIG.ui.hudHeight - 5, width, CONFIG.ui.hudHeight - 5);
    const ornamentEnd = Math.min(130, width * 0.1);
    g.stroke(CONFIG.ui.gold);
    g.line(0, 6, ornamentEnd, 6);
    g.line(width - ornamentEnd, 6, width, 6);
    this.cacheSignature = `${width}:${CONFIG.ui.hudHeight}:${CONFIG.ui.hudOpacity}`;
  }

  ensureCache() {
    const signature = `${width}:${CONFIG.ui.hudHeight}:${CONFIG.ui.hudOpacity}`;
    if (!this.cache || signature !== this.cacheSignature) this.rebuild();
  }

  draw(gameState, levelManager, thief, collectedLoot, totalLoot, coinsRemaining) {
    this.ensureCache();
    image(this.cache, 0, 0);
    const compact = width < CONFIG.ui.compactWidth;
    const h = CONFIG.ui.hudHeight;
    push();
    textFont(CONFIG.art.fontFamily);
    textAlign(LEFT, CENTER);
    noStroke();
    const titleX = CONFIG.ui.barPadding;
    fill(CONFIG.ui.goldLight);
    textFont("Georgia, 'Times New Roman', serif");
    textStyle(BOLD);
    textSize(compact ? 13 : 16);
    text(compact ? `N${levelManager.currentLevel + 1}` : CONFIG.title,
      titleX, h * 0.5 - 5);
    if (!compact) {
      fill(CONFIG.ui.muted);
      textStyle(NORMAL);
      textSize(9);
      text(`NIVEAU ${levelManager.currentLevel + 1} · ${levelManager.level.name.toUpperCase()}`,
        titleX, h * 0.5 + 12);
    }
    const controlsReserve = compact ? 94 : 122;
    const available = width - controlsReserve;
    const start = compact ? 74 : Math.max(235, width * 0.2);
    const step = Math.max(74, (available - start) / (compact ? 4 : 5));
    this.stat(start, "◆", "BUTIN", `${collectedLoot}/${totalLoot}`, compact);
    this.stat(start + step, "●", "PIÈCES", `${coinsRemaining}`, compact);
    const critical = gameState.timeRemaining <= CONFIG.time.criticalSeconds;
    this.stat(start + step * 2, "◷", "TEMPS",
      this.formatTime(gameState.timeRemaining), compact,
      critical ? CONFIG.time.criticalColor : CONFIG.ui.ivory);
    this.drawMeter(start + step * 3, "ALERTE", gameState.alertLevel,
      gameState.alertLevel < 0.4 ? CONFIG.hud.alertLowColor
        : gameState.alertLevel < 0.75 ? CONFIG.hud.alertMidColor
          : CONFIG.hud.alertHighColor, compact);
    if (!compact) {
      const staminaRatio = CONFIG.thief.staminaMax > 0
        ? constrain(thief.stamina / CONFIG.thief.staminaMax, 0, 1) : 0;
      this.drawMeter(start + step * 4, "ENDURANCE", staminaRatio,
        "#4aa3c7", false);
    }
    pop();
    this.drawCameraBanner();
  }

  stat(x, icon, label, value, compact, valueColor = CONFIG.ui.ivory) {
    fill(CONFIG.ui.gold);
    textSize(compact ? 12 : 15);
    text(icon, x, CONFIG.ui.hudHeight * 0.5);
    fill(valueColor);
    textStyle(BOLD);
    textSize(compact ? 12 : 14);
    text(value, x + 18, CONFIG.ui.hudHeight * 0.5 - 5);
    fill(CONFIG.ui.gold);
    textStyle(NORMAL);
    textSize(8);
    text(label, x + 18, CONFIG.ui.hudHeight * 0.5 + 10);
  }

  drawMeter(x, label, ratio, colorValue, compact) {
    const meterWidth = compact ? 56 : 92;
    fill(CONFIG.ui.gold);
    textSize(8);
    text(label, x, 14);
    fill("#24364b");
    rect(x, 26, meterWidth, 8, 4);
    fill(colorValue);
    rect(x, 26, meterWidth * constrain(ratio, 0, 1), 8, 4);
  }

  drawCameraBanner() {
    if (millis() >= this.cameraBannerUntil) return;
    push();
    noStroke();
    fill(...CONFIG.camera.bannerColor);
    rect(width * 0.5 - CONFIG.camera.bannerWidth * 0.5,
      CONFIG.ui.hudHeight + 12, CONFIG.camera.bannerWidth,
      CONFIG.camera.bannerHeight, 4);
    fill(CONFIG.camera.bannerTextColor);
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    textSize(14);
    text(CONFIG.camera.bannerText, width * 0.5,
      CONFIG.ui.hudHeight + 12 + CONFIG.camera.bannerHeight * 0.5);
    pop();
  }

  formatTime(seconds) {
    const wholeSeconds = Math.max(0, Math.ceil(seconds));
    const minutes = Math.floor(wholeSeconds / 60);
    return `${String(minutes).padStart(2, "0")}:${String(wholeSeconds % 60).padStart(2, "0")}`;
  }

  drawDebug(levelManager, thief, guards) {
    const panelWidth = Math.min(CONFIG.art.debugPanelWidth, width - 32);
    const panelHeight = Math.min(CONFIG.art.debugPanelHeight, height * 0.4);
    const panelX = 16;
    const panelY = height - panelHeight - 16;
    const lines = this.debugLines(levelManager, thief, guards);
    const lineHeight = CONFIG.art.debugLineHeight;
    this.debugContentHeight = lines.length * lineHeight + 20;
    this.debugScroll = constrain(this.debugScroll, 0,
      Math.max(0, this.debugContentHeight - panelHeight + 20));
    push();
    noStroke(); fill(4, 10, 22, 225); rect(panelX, panelY, panelWidth, panelHeight, 10);
    drawingContext.save(); drawingContext.beginPath();
    drawingContext.rect(panelX, panelY, panelWidth, panelHeight); drawingContext.clip();
    translate(0, -this.debugScroll);
    textFont(CONFIG.art.fontFamily); textSize(CONFIG.art.hudSmallSize); textAlign(LEFT, TOP);
    for (let i = 0; i < lines.length; i++) {
      fill(i === 0 ? "#93c5fd" : "#dbeafe");
      text(lines[i], panelX + 12, panelY + 10 + i * lineHeight,
        panelWidth - 24, lineHeight);
    }
    drawingContext.restore(); pop();
  }

  debugLines(levelManager, thief, guards) {
    const lines = [
      `DEBUG · FPS ${frameRate().toFixed(1)} · N${levelManager.currentLevel + 1} ${levelManager.level.name}`,
      `Voleur vitesse ${thief.vel.mag().toFixed(2)}/${thief.maxSpeed.toFixed(2)} · endurance ${thief.stamina.toFixed(2)}/${CONFIG.thief.staminaMax.toFixed(2)}`,
      `Temps restant ${this.formatTime(gameState.timeRemaining)}`,
    ];
    for (const [name, value] of Object.entries(levelManager.level.difficulty)) {
      lines.push(`${name}: ${value}`);
    }
    for (let i = 0; i < guards.length; i++) {
      lines.push(`G${i + 1} ${guards[i].state} · v ${guards[i].vel.mag().toFixed(2)}`);
    }
    return lines;
  }

  scrollDebug(delta) {
    this.debugScroll += Math.sign(delta) * CONFIG.art.debugLineHeight * 2;
  }
}
