class Hud {
  constructor() {
    this.debugScroll = 0;
    this.debugContentHeight = 0;
    this.cameraBannerUntil = 0;
    GAME_EVENTS.on("cameraAlert", () => {
      this.cameraBannerUntil = millis() + CONFIG.camera.hudDuration * 1000;
    });
  }

  draw(gameState, levelManager, thief, collectedLoot, totalLoot, coinsRemaining) {
    const hud = CONFIG.hud;
    const panelHeight = hud.lineHeight * 7 + 18;
    push();
    textFont(CONFIG.art.fontFamily);
    noStroke();
    fill(...hud.panelColor);
    rect(hud.x - 8, hud.y - 10, hud.width, panelHeight, 12);
    fill(255, 255, 255, 20);
    rect(hud.x - 7, hud.y - 9, hud.width - 2, 1, 12);
    fill(hud.textColor);
    textAlign(LEFT, TOP);
    textSize(CONFIG.art.hudTitleSize);
    text(
      `NIGHT HEIST · Niveau ${levelManager.currentLevel + 1}/${CONFIG.levels.length} · ` +
      levelManager.level.name,
      hud.x,
      hud.y
    );
    this.drawGemIcon(hud.x + 7, hud.y + hud.lineHeight + 8);
    textSize(CONFIG.art.hudTextSize);
    text(`${collectedLoot}/${totalLoot}`, hud.x + 24, hud.y + hud.lineHeight);
    this.drawCoinIcon(hud.x + 7, hud.y + hud.lineHeight * 2 + 8);
    text(`${coinsRemaining}`, hud.x + 24, hud.y + hud.lineHeight * 2);
    this.drawClockIcon(hud.x + 7, hud.y + hud.lineHeight * 3 + 8);
    const timerY = hud.y + hud.lineHeight * 3;
    const critical = gameState.timeRemaining <= CONFIG.time.criticalSeconds;
    const warning = gameState.timeRemaining <= CONFIG.time.warningSeconds;
    const blinkVisible = !critical ||
      Math.floor(frameCount / CONFIG.time.criticalBlinkRate) % 2 === 0;
    fill(critical
      ? blinkVisible ? CONFIG.time.criticalColor : hud.textColor
      : warning ? CONFIG.time.warningColor : CONFIG.time.normalColor);
    text(this.formatTime(gameState.timeRemaining), hud.x + 24, timerY);
    const timerRatio = gameState.totalTimeLimit > 0
      ? constrain(gameState.timeRemaining / gameState.totalTimeLimit, 0, 1)
      : 0;
    fill("#334155");
    rect(hud.x + 24, timerY + 16, hud.width - 48, 3, 2);
    fill(warning ? CONFIG.time.warningColor : CONFIG.time.normalColor);
    rect(hud.x + 24, timerY + 16, (hud.width - 48) * timerRatio, 3, 2);

    const barX = hud.x + 24;
    const barWidth = hud.width - 48;
    const alertY = hud.y + hud.lineHeight * 4;
    this.drawEyeIcon(hud.x + 7, alertY + hud.alertHeight * 0.5);
    fill("#334155");
    rect(barX, alertY, barWidth, hud.alertHeight, 4);
    const alertColor = gameState.alertLevel < 0.4
      ? hud.alertLowColor
      : gameState.alertLevel < 0.75 ? hud.alertMidColor : hud.alertHighColor;
    fill(alertColor);
    rect(barX, alertY, barWidth * gameState.alertLevel, hud.alertHeight, 4);

    const staminaY = alertY + hud.lineHeight;
    fill("#334155");
    rect(barX, staminaY, barWidth, hud.alertHeight, 4);
    fill("#38bdf8");
    const staminaRatio = CONFIG.thief.staminaMax > 0
      ? constrain(thief.stamina / CONFIG.thief.staminaMax, 0, 1)
      : 0;
    rect(barX, staminaY, barWidth * staminaRatio, hud.alertHeight, 4);
    fill("#94a3b8");
    textSize(CONFIG.art.hudSmallSize);
    text("Sprint : clic maintenu ou X", barX, staminaY + hud.alertHeight + 5);
    pop();

    this.drawCameraBanner();

    if (gameState.status === "won" || gameState.status === "lost") {
      this.drawEndScreen(gameState, levelManager);
    }
  }

  drawCameraBanner() {
    if (millis() >= this.cameraBannerUntil) return;
    const x = width * 0.5 - CONFIG.camera.bannerWidth * 0.5;
    push();
    noStroke();
    fill(...CONFIG.camera.bannerColor);
    rect(
      x,
      CONFIG.camera.bannerY,
      CONFIG.camera.bannerWidth,
      CONFIG.camera.bannerHeight,
      8
    );
    fill(CONFIG.camera.bannerTextColor);
    textFont(CONFIG.art.fontFamily);
    textStyle(BOLD);
    textAlign(CENTER, CENTER);
    textSize(CONFIG.art.hudTextSize);
    text(
      CONFIG.camera.bannerText,
      width * 0.5,
      CONFIG.camera.bannerY + CONFIG.camera.bannerHeight * 0.5
    );
    textStyle(NORMAL);
    pop();
  }

  drawGemIcon(x, y) {
    const diamond = spriteLibrary?.get("diamond");
    if (diamond) {
      push(); imageMode(CENTER); image(diamond, x, y, 16, 16); imageMode(CORNER); pop();
      return;
    }
    fill("#c084fc");
    stroke("#f5d0fe");
    strokeWeight(1);
    quad(x, y - 7, x + 7, y, x, y + 7, x - 7, y);
  }

  formatTime(seconds) {
    const wholeSeconds = Math.max(0, Math.ceil(seconds));
    const minutes = Math.floor(wholeSeconds / 60);
    const remainder = wholeSeconds % 60;
    return `${String(minutes).padStart(2, "0")}:${String(remainder).padStart(2, "0")}`;
  }

  drawCoinIcon(x, y) {
    fill("#facc15");
    stroke("#fff1a8");
    strokeWeight(1);
    circle(x, y, 13);
    line(x, y - 4, x, y + 4);
  }

  drawClockIcon(x, y) {
    noFill();
    stroke("#cbd5e1");
    strokeWeight(1.5);
    circle(x, y, 13);
    line(x, y, x, y - 4);
    line(x, y, x + 3, y + 2);
  }

  drawEyeIcon(x, y) {
    noFill();
    stroke("#cbd5e1");
    strokeWeight(1.5);
    ellipse(x, y, 15, 9);
    fill("#ef4444");
    noStroke();
    circle(x, y, 4);
  }

  drawDebug(levelManager, thief, guards) {
    const panelWidth = Math.min(CONFIG.art.debugPanelWidth, width - 32);
    const panelHeight = Math.min(CONFIG.art.debugPanelHeight, height * 0.4);
    const panelX = 16;
    const panelY = height - panelHeight - 16;
    const lines = this.debugLines(levelManager, thief, guards);
    const lineHeight = CONFIG.art.debugLineHeight;
    this.debugContentHeight = lines.length * lineHeight + 20;
    const maximumScroll = Math.max(0, this.debugContentHeight - panelHeight + 20);
    this.debugScroll = constrain(this.debugScroll, 0, maximumScroll);

    push();
    noStroke();
    fill(4, 10, 22, 225);
    rect(panelX, panelY, panelWidth, panelHeight, 10);
    drawingContext.save();
    drawingContext.beginPath();
    drawingContext.rect(panelX, panelY, panelWidth, panelHeight);
    drawingContext.clip();
    translate(0, -this.debugScroll);
    textFont(CONFIG.art.fontFamily);
    textSize(CONFIG.art.hudSmallSize);
    textAlign(LEFT, TOP);
    for (let i = 0; i < lines.length; i++) {
      fill(i === 0 ? "#93c5fd" : "#dbeafe");
      text(lines[i], panelX + 12, panelY + 10 + i * lineHeight,
        panelWidth - 24, lineHeight);
    }
    drawingContext.restore();
    pop();
  }

  debugLines(levelManager, thief, guards) {
    const difficulty = Object.entries(levelManager.level.difficulty);
    const lines = [
      `DEBUG · FPS ${frameRate().toFixed(1)} · N${levelManager.currentLevel + 1} ${levelManager.level.name}`,
      `Voleur vitesse ${thief.vel.mag().toFixed(2)}/${thief.maxSpeed.toFixed(2)} · endurance ${thief.stamina.toFixed(2)}/${CONFIG.thief.staminaMax.toFixed(2)}`,
      `Temps restant ${this.formatTime(gameState.timeRemaining)}`,
    ];
    for (let i = 0; i < difficulty.length; i += 3) {
      lines.push(difficulty.slice(i, i + 3)
        .map(([name, value]) => `${name}:${value}`).join(" · "));
    }
    for (let i = 0; i < guards.length; i++) {
      const guard = guards[i];
      const weights = Object.entries(CONFIG.guard.profiles[guard.state])
        .map(([name, value]) => `${name}:${value}`).join(" ");
      lines.push(
        `G${i + 1} ${guard.state} · v ${guard.vel.mag().toFixed(2)}/${guard.maxSpeed.toFixed(2)} · jauge ${guard.detectionLevel.toFixed(2)} · ${weights}`
      );
    }
    return lines;
  }

  scrollDebug(delta) {
    this.debugScroll += Math.sign(delta) * CONFIG.art.debugLineHeight * 2;
  }

  drawEndScreen(gameState, levelManager) {
    const hud = CONFIG.hud;
    const finalVictory = gameState.status === "won" &&
      levelManager.currentLevel === CONFIG.levels.length - 1;
    const title = gameState.status === "lost"
      ? "MISSION ÉCHOUÉE"
      : finalVictory ? "VOUS AVEZ TERMINÉ LA NUIT" :
        `NIVEAU ${levelManager.currentLevel + 1} RÉUSSI`;
    const detail = gameState.status === "lost"
      ? `${gameState.reason} · ${gameState.elapsedTime.toFixed(1)} s\nR : réessayer ce niveau`
      : finalVictory
        ? `Temps cumulé : ${gameState.cumulativeTime.toFixed(1)} s · ` +
          `temps restant : ${this.formatTime(gameState.timeRemaining)}\n` +
          "R : recommencer depuis le niveau 1"
        : `${gameState.elapsedTime.toFixed(1)} s · ` +
          `temps restant : ${this.formatTime(gameState.timeRemaining)}\n` +
          "Entrée : niveau suivant";
    push();
    textFont(CONFIG.art.fontFamily);
    noStroke();
    fill(...hud.overlayColor);
    rect(0, 0, width, height);
    textAlign(CENTER, CENTER);
    fill(gameState.status === "won" ? hud.successColor : hud.failureColor);
    textSize(38);
    text(title, width * 0.5, height * 0.42);
    fill(hud.textColor);
    textSize(18);
    text(detail, width * 0.5, height * 0.54);
    pop();
  }
}
