class Hud {
  constructor() {
    this.cache = null;
    this.cacheSignature = "";
    this.layoutData = null;
    this.metrics = {};
    this.debugScroll = 0;
    this.debugContentHeight = 0;
    this.cameraBannerUntil = 0;
    GAME_EVENTS.on("cameraAlert", () => {
      this.cameraBannerUntil = millis() + CONFIG.camera.hudDuration * 1000;
    });
  }

  layout() {
    const scale = getUiScale();
    const horizontalScale = Math.min(scale, 1.25);
    const fontScale = Math.min(scale, 1.15);
    const showTitle = width >= 1400;
    const compact = width < CONFIG.ui.compactWidth;
    const narrow = width < 800;
    const gap = (narrow ? 3 : 7) * horizontalScale;
    const padding = CONFIG.ui.barPadding * horizontalScale;
    const controlSize = 36 * scale;
    const controlsWidth = controlSize * 4 + 3 * CONFIG.ui.controlGap * scale +
      CONFIG.ui.volumeLabelWidth * scale + CONFIG.ui.barPadding;
    const baseWidths = showTitle
      ? [220, 250, 78, 78, 122, 220, 220]
      : compact
        ? [55, 65, 65, 100, 220, 220]
        : [250, 78, 78, 122, 220, 220];
    const names = showTitle
      ? ["title", "level", "loot", "coins", "time", "alert", "stamina"]
      : ["level", "loot", "coins", "time", "alert", "stamina"];
    const availableSlotsWidth = Math.max(0,
      width - controlsWidth - padding * 2 - gap * (names.length - 1));
    const baseWidthTotal = baseWidths.reduce((total, value) => total + value, 0) *
      horizontalScale;
    const slotScale = Math.min(1, availableSlotsWidth / baseWidthTotal);
    const slots = {};
    let x = padding;
    for (let i = 0; i < names.length; i++) {
      const remainingSlots = names.length - i - 1;
      const idealWidth = baseWidths[i] * horizontalScale * slotScale;
      const maximumRight = width - controlsWidth - padding -
        remainingSlots * gap;
      const slotWidth = Math.max(42, Math.min(idealWidth, maximumRight - x));
      slots[names[i]] = { x, width: slotWidth };
      x += slotWidth + gap;
    }
    return {
      scale,
      fontScale,
      horizontalScale,
      showTitle,
      compact,
      narrow,
      gap,
      padding,
      slots,
      titleSize: (compact ? 13 : 16) * fontScale,
      valueSize: (compact ? 12 : 14) * fontScale,
      labelSize: 8 * fontScale,
      iconSize: (compact ? 12 : 15) * fontScale,
      meterHeight: 8 * fontScale,
      meterWidth: (compact ? 56 : 92) * horizontalScale,
    };
  }

  rebuild() {
    if (this.cache) this.cache.remove();
    this.layoutData = this.layout();
    const data = this.layoutData;
    this.metrics = {
      valueCssPx: data.valueSize,
      labelCssPx: data.labelSize,
      iconCssPx: data.iconSize,
      meterCssPx: data.meterHeight,
      meterWidthCssPx: Math.min(data.meterWidth,
        data.slots.alert.width - data.iconSize - 5 - 35 * data.fontScale),
      scale: data.scale,
    };
    this.cache = createGraphics(width, CONFIG.ui.hudHeight);
    this.cache.pixelDensity(1);
    const g = this.cache;
    g.noStroke();
    g.fill(7, 22, 43, 255 * CONFIG.ui.hudOpacity);
    g.rect(0, 0, width, CONFIG.ui.hudHeight);
    g.stroke(CONFIG.ui.gold);
    g.strokeWeight(1);
    g.line(0, CONFIG.ui.hudHeight - 2, width, CONFIG.ui.hudHeight - 2);
    g.stroke(214, 173, 88, 80);
    g.line(0, CONFIG.ui.hudHeight - 5, width, CONFIG.ui.hudHeight - 5);
    const ornamentEnd = Math.min(130, width * 0.1);
    g.stroke(CONFIG.ui.gold);
    g.line(0, 6, ornamentEnd, 6);
    g.line(width - ornamentEnd, 6, width, 6);
    this.drawStaticContent(g, data);
    this.cacheSignature = this.signature();
  }

  signature() {
    return [width, CONFIG.ui.hudHeight, CONFIG.ui.hudOpacity,
      getUiScale(), levelManager?.currentLevel ?? 0].join(":");
  }

  ensureCache() {
    if (!this.cache || this.signature() !== this.cacheSignature) this.rebuild();
  }

  drawStaticContent(g, data) {
    g.push();
    g.textAlign(LEFT, CENTER);
    g.drawingContext.letterSpacing = "0px";
    if (data.showTitle) {
      const slot = data.slots.title;
      g.noStroke();
      g.fill(CONFIG.ui.goldLight);
      g.textFont("Georgia, 'Times New Roman', serif");
      g.textStyle(BOLD);
      g.textSize(data.titleSize);
      g.text(CONFIG.title, slot.x, CONFIG.ui.hudHeight * 0.5);
    }
    const definitions = [
      ["level", "", "NIVEAU"],
      ["loot", "◆", "BUTIN"],
      ["coins", "●", "PIÈCES"],
      ["time", "◷", "TEMPS"],
      ["alert", "◉", "ALERTE"],
      ["stamina", "ϟ", "ENDURANCE"],
    ];
    g.textFont(CONFIG.art.fontFamily);
    for (let i = 0; i < definitions.length; i++) {
      const [name, icon, label] = definitions[i];
      const slot = data.slots[name];
      if (!slot) continue;
      if (name !== "level" || data.showTitle) this.drawSeparator(g, slot.x - data.gap * 0.5);
      const iconX = slot.x;
      if (icon) {
        g.noStroke();
        g.fill(CONFIG.ui.goldLight);
        g.textStyle(BOLD);
        g.textSize(data.iconSize);
        g.text(icon, iconX, 42);
      }
      g.noStroke();
      g.fill("#e8c36a");
      g.textStyle(BOLD);
      g.textSize(data.labelSize);
      const labelX = slot.x + (icon ? 18 : 0);
      const labelY = data.narrow ? 13 : 12;
      g.text(label, labelX, labelY);
    }
    g.drawingContext.letterSpacing = "0px";
    g.pop();
  }

  drawSeparator(g, x) {
    g.stroke(214, 173, 88, 95);
    g.strokeWeight(1);
    g.line(x, 11, x, CONFIG.ui.hudHeight - 11);
  }

  draw(gameState, levelManagerValue, thief, collectedLoot, totalLoot, coinsRemaining) {
    this.ensureCache();
    image(this.cache, 0, 0);
    const data = this.layoutData;
    const levelValue = data.compact
      ? `${levelManagerValue.currentLevel + 1}/${CONFIG.levels.length}`
      : `${levelManagerValue.currentLevel + 1}/${CONFIG.levels.length} · ${levelManagerValue.level.name}`;
    this.drawValue(data.slots.level, levelValue, data);
    this.drawValue(data.slots.loot, `${collectedLoot}/${totalLoot}`, data, true);
    this.drawValue(data.slots.coins, `${coinsRemaining}`, data, true);
    this.drawTimer(data.slots.time, gameState, data);
    this.drawMeter(data.slots.alert, gameState.alertLevel,
      gameState.alertLevel < 0.4 ? CONFIG.hud.alertLowColor
        : gameState.alertLevel < 0.75 ? CONFIG.hud.alertMidColor
          : CONFIG.hud.alertHighColor, data, gameState.alertLevel > 0.7);
    const staminaRatio = CONFIG.thief.staminaMax > 0
      ? constrain(thief.stamina / CONFIG.thief.staminaMax, 0, 1) : 0;
    this.drawMeter(data.slots.stamina, staminaRatio, "#4ec7ea", data, false);
    this.drawCameraBanner();
  }

  drawValue(slot, value, data, hasIcon = false, colorValue = "#ffffff", sizeMult = 1) {
    if (!slot) return;
    const x = slot.x + (hasIcon ? 18 : 0);
    push();
    textFont(CONFIG.art.fontFamily);
    textAlign(LEFT, CENTER);
    textStyle(BOLD);
    textSize(data.valueSize * sizeMult);
    stroke(0, 7, 18, 210);
    strokeWeight(3);
    fill(colorValue);
    text(value, x, 43);
    pop();
  }

  drawTimer(slot, gameStateValue, data) {
    const critical = gameStateValue.timeRemaining <= CONFIG.time.criticalSeconds;
    const warning = gameStateValue.timeRemaining <= CONFIG.time.warningSeconds;
    const blinkVisible = !critical ||
      Math.floor(frameCount / CONFIG.time.criticalBlinkRate) % 2 === 0;
    const timerColor = critical
      ? blinkVisible ? CONFIG.time.criticalColor : "#ffffff"
      : warning ? CONFIG.time.warningColor : "#ffffff";
    const sizeMult = critical
      ? CONFIG.time.criticalSizeMult +
        Math.sin(frameCount / CONFIG.time.criticalPulseRate) *
          CONFIG.time.criticalPulseAmount
      : warning ? CONFIG.time.warningSizeMult : 1;
    this.drawValue(slot, this.formatTime(gameStateValue.timeRemaining), data,
      true, timerColor, sizeMult);
  }

  drawMeter(slot, ratio, colorValue, data, pulse) {
    if (!slot) return;
    const iconOffset = data.iconSize + 5;
    const meterWidth = Math.min(data.meterWidth,
      Math.max(0, slot.width - iconOffset - 35 * data.fontScale));
    const x = slot.x + iconOffset;
    const y = 34;
    const pulseAmount = pulse ? 0.88 + 0.12 * Math.sin(frameCount * 0.16) : 1;
    push();
    noStroke();
    fill("#24364b");
    rect(x, y, meterWidth, data.meterHeight, data.meterHeight * 0.5);
    fill(colorValue);
    rect(x, y, meterWidth * constrain(ratio, 0, 1) * pulseAmount,
      data.meterHeight, data.meterHeight * 0.5);
    fill("#ffffff");
    textFont(CONFIG.art.fontFamily);
    textStyle(BOLD);
    textAlign(LEFT, CENTER);
    textSize(data.labelSize);
    text(`${Math.round(ratio * 100)}%`, x + meterWidth + 6, y + data.meterHeight * 0.5);
    pop();
  }

  drawCameraBanner() {
    if (millis() >= this.cameraBannerUntil) return;
    const scale = getUiScale();
    const bannerWidth = CONFIG.camera.bannerWidth * scale;
    const bannerHeight = CONFIG.camera.bannerHeight * scale;
    push();
    noStroke();
    fill(...CONFIG.camera.bannerColor);
    rect(width * 0.5 - bannerWidth * 0.5,
      CONFIG.ui.hudHeight + 12, bannerWidth, bannerHeight, 4 * scale);
    fill(CONFIG.camera.bannerTextColor);
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    textSize(14 * scale);
    text(CONFIG.camera.bannerText, width * 0.5,
      CONFIG.ui.hudHeight + 12 + bannerHeight * 0.5);
    pop();
  }

  formatTime(seconds) {
    const wholeSeconds = Math.max(0, Math.ceil(seconds));
    const minutes = Math.floor(wholeSeconds / 60);
    return `${String(minutes).padStart(2, "0")}:${String(wholeSeconds % 60).padStart(2, "0")}`;
  }

  drawDebug(levelManagerValue, thief, guards) {
    const panelWidth = Math.min(CONFIG.art.debugPanelWidth, width - 32);
    const panelHeight = Math.min(CONFIG.art.debugPanelHeight, height * 0.4);
    const panelX = 16;
    const panelY = Math.max(CONFIG.ui.hudHeight + 12, height - panelHeight - 16);
    const lines = this.debugLines(levelManagerValue, thief, guards);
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

  debugLines(levelManagerValue, thief, guards) {
    const lines = [
      `DEBUG · FPS ${frameRate().toFixed(1)} · N${levelManagerValue.currentLevel + 1} ${levelManagerValue.level.name}`,
      `Voleur vitesse ${thief.vel.mag().toFixed(2)}/${thief.maxSpeed.toFixed(2)} · endurance ${thief.stamina.toFixed(2)}/${CONFIG.thief.staminaMax.toFixed(2)}`,
      `Temps restant ${this.formatTime(gameState.timeRemaining)}`,
    ];
    for (const [name, value] of Object.entries(levelManagerValue.level.difficulty)) {
      lines.push(`${name}: ${value}`);
    }
    for (let i = 0; i < guards.length; i++) {
      lines.push(`G${i + 1} ${guards[i].state} · v ${guards[i].vel.mag().toFixed(2)} · déblocages ${guards[i].unstuckCount}`);
    }
    return lines;
  }

  scrollDebug(delta) {
    this.debugScroll += Math.sign(delta) * CONFIG.art.debugLineHeight * 2;
  }
}
