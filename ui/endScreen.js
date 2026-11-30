class EndScreen {
  constructor(gameState, levelManager, events) {
    this.gameState = gameState;
    this.levelManager = levelManager;
    this.enteredAt = millis();
    this.records = this.readRecords();
    this.newRecord = false;
    this.primary = new UiButton("CONTINUER", () => this.primaryAction());
    this.secondary = new UiButton("REJOUER", () => this.secondaryAction(), "secondary");
    this.menu = new UiButton("MENU PRINCIPAL", () => this.showMenu(), "secondary");
    events.on("gameWon", ({ time }) => this.onVictory(time));
    events.on("gameLost", () => { this.enteredAt = millis(); });
  }

  readRecords() {
    try { return JSON.parse(localStorage.getItem(CONFIG.ui.recordKey)) || {}; }
    catch { return {}; }
  }

  onVictory(time) {
    this.enteredAt = millis();
    const key = `level${this.levelManager.currentLevel + 1}`;
    this.newRecord = !this.records[key] || time < this.records[key];
    if (this.newRecord) {
      this.records[key] = time;
      try { localStorage.setItem(CONFIG.ui.recordKey, JSON.stringify(this.records)); }
      catch {}
    }
  }

  isVisible() {
    return ["paused", "won", "lost"].includes(this.gameState.status);
  }

  layout() {
    const scale = Math.min(getUiScale(), (width - 32) / CONFIG.ui.panelWidth,
      (height - 76) / 570);
    this.panelScale = scale;
    const panelWidth = CONFIG.ui.panelWidth * scale;
    const panelHeight = 570 * scale;
    const x = (width - panelWidth) * 0.5;
    const y = (height - panelHeight) * 0.5;
    const buttonWidth = Math.min(CONFIG.ui.buttonWidth * scale, panelWidth * 0.39);
    const buttonHeight = CONFIG.ui.buttonHeight * scale;
    const buttonY = y + panelHeight - 120 * scale;
    this.primary.setBounds(width * 0.5 - buttonWidth - 8, buttonY,
      buttonWidth, buttonHeight);
    this.secondary.setBounds(width * 0.5 + 8, buttonY,
      buttonWidth, buttonHeight);
    this.menu.setBounds(width * 0.5 - buttonWidth * 0.5,
      buttonY + buttonHeight + 12 * scale, buttonWidth, 36 * scale);
    return { x, y, width: panelWidth, height: panelHeight };
  }

  draw() {
    if (!this.isVisible()) return;
    const panel = this.layout();
    const uiScale = this.panelScale;
    const status = this.gameState.status;
    const paused = status === "paused";
    const won = status === "won";
    const finalVictory = won &&
      this.levelManager.currentLevel === CONFIG.levels.length - 1;
    const title = paused ? "PAUSE" : won
      ? finalVictory ? "NUIT TERMINÉE" : `NIVEAU ${this.levelManager.currentLevel + 1} RÉUSSI`
      : "MISSION ÉCHOUÉE";
    push();
    noStroke();
    fill(2, 7, 17, 205);
    rect(0, 0, width, height);
    fill(7, 22, 43, 244);
    stroke(CONFIG.ui.gold);
    strokeWeight(2);
    drawingContext.shadowColor = "rgba(0,0,0,0.75)";
    drawingContext.shadowBlur = CONFIG.ui.panelBlur * uiScale;
    rect(panel.x, panel.y, panel.width, panel.height, 3 * uiScale);
    strokeWeight(1);
    rect(panel.x + 9 * uiScale, panel.y + 9 * uiScale,
      panel.width - 18 * uiScale, panel.height - 18 * uiScale, 2 * uiScale);
    noStroke();
    fill(paused ? CONFIG.ui.goldLight : won ? "#67c99d" : "#ef6b6b");
    textAlign(CENTER, CENTER);
    textFont("Georgia, 'Times New Roman', serif");
    textStyle(BOLD);
    textSize(Math.min(40 * uiScale, panel.width * 0.07));
    text(title, width * 0.5, panel.y + 84 * uiScale);
    fill(CONFIG.ui.gold);
    textSize(34 * uiScale);
    text(paused ? "Ⅱ" : won ? "❧  ◆  ❧" : "◉",
      width * 0.5, panel.y + 145 * uiScale);
    fill(CONFIG.ui.ivory);
    textStyle(NORMAL);
    textSize(17 * uiScale);
    if (paused) {
      text("Le musée retient son souffle.", width * 0.5,
        panel.y + 220 * uiScale);
    } else if (won) {
      text(`BUTIN ${collectedLootCount()}/${lootItems.length}   ·   ` +
        `DURÉE ${this.gameState.elapsedTime.toFixed(1)} s   ·   ` +
        `RESTANT ${hud.formatTime(this.gameState.timeRemaining)}`,
      width * 0.5, panel.y + 220 * uiScale);
      fill(CONFIG.ui.goldLight);
      textSize(13 * uiScale);
      const record = this.records[`level${this.levelManager.currentLevel + 1}`];
      text(`${this.newRecord ? "NOUVEAU RECORD !  ·  " : "RECORD  ·  "}` +
        `${Number(record || this.gameState.elapsedTime).toFixed(1)} s`,
      width * 0.5, panel.y + 255 * uiScale);
    } else {
      text(this.failureLabel(), width * 0.5, panel.y + 205 * uiScale);
      fill(CONFIG.ui.muted);
      textSize(15 * uiScale);
      text(this.failureAdvice(), width * 0.5, panel.y + 238 * uiScale);
      fill(119, 29, 35, 220);
      stroke("#ef6b6b");
      rect(panel.x + 72 * uiScale, panel.y + 274 * uiScale,
        panel.width - 144 * uiScale, 38 * uiScale, 3 * uiScale);
      noStroke();
      fill("#fff1f2");
      textStyle(BOLD);
      textSize(13 * uiScale);
      text(this.failureReasonTitle(), width * 0.5, panel.y + 293 * uiScale);
      textStyle(NORMAL);
      fill(CONFIG.ui.ivory);
      textSize(13 * uiScale);
      text(`BUTIN ${collectedLootCount()}/${lootItems.length}   ·   ` +
        `DURÉE ${this.gameState.elapsedTime.toFixed(1)} s   ·   ` +
        `RESTANT ${hud.formatTime(this.gameState.timeRemaining)}`,
      width * 0.5, panel.y + 340 * uiScale);
    }
    if (won) this.drawProgression(panel, finalVictory);
    drawingContext.shadowBlur = 0;
    drawingContext.shadowColor = "rgba(0,0,0,0)";
    pop();
    this.primary.label = paused ? "REPRENDRE" : won
      ? finalVictory ? "RECOMMENCER" : "NIVEAU SUIVANT" : "RÉESSAYER";
    this.secondary.label = won ? "REJOUER" : paused ? "RECOMMENCER" : "MENU PRINCIPAL";
    this.primary.draw();
    this.secondary.draw();
    this.menu.draw();
  }

  drawProgression(panel, finalVictory) {
    const scale = this.panelScale;
    const y = panel.y + 315 * scale;
    textSize(12 * scale);
    fill(CONFIG.ui.gold);
    text("PROGRESSION", width * 0.5, y - 28 * scale);
    for (let i = 0; i < CONFIG.levels.length; i++) {
      const x = width * 0.5 + (i - 2) * 62 * scale;
      const complete = i <= this.levelManager.currentLevel;
      fill(complete ? CONFIG.ui.gold : CONFIG.ui.navyLight);
      stroke(CONFIG.ui.gold);
      circle(x, y, 30 * scale);
      noStroke();
      fill(complete ? CONFIG.ui.navy : CONFIG.ui.muted);
      text(complete ? "✓" : `${i + 1}`, x, y);
    }
    if (finalVictory) {
      fill(CONFIG.ui.ivory);
      textSize(15 * scale);
      text(`Temps cumulé : ${hud.formatTime(this.gameState.cumulativeTime)}`,
        width * 0.5, y + 55 * scale);
      textSize(11 * scale);
      const times = CONFIG.levels.map((_, index) => {
        const value = this.records[`level${index + 1}`];
        return `N${index + 1} ${value ? `${value.toFixed(1)} s` : "—"}`;
      });
      text(times.join("  ·  "), width * 0.5, y + 78 * scale);
    } else {
      fill(CONFIG.ui.muted);
      textSize(12 * scale);
      text(`Prochaine étape : ${CONFIG.levels[this.levelManager.currentLevel + 1].name}`,
        width * 0.5, y + 55 * scale);
    }
  }

  failureLabel() {
    return "La sécurité du musée a mis fin à votre tentative.";
  }

  failureReasonTitle() {
    if (this.gameState.reason.includes("captur")) return "CAPTURÉ PAR UN GARDE";
    if (this.gameState.reason.includes("temps")) return "TEMPS ÉCOULÉ";
    return "ALARME DÉCLENCHÉE";
  }

  failureAdvice() {
    if (this.gameState.reason.includes("temps")) {
      return "Prenez d'abord le butin le plus sûr et gardez du temps pour la sortie.";
    }
    if (this.gameState.reason.includes("captur")) {
      return "Utilisez les obstacles pour couper la ligne de vue.";
    }
    return "Cachez-vous derrière un meuble pour semer les gardes avant que l'alerte ne monte.";
  }

  contains(x, y) {
    if (!this.isVisible()) return false;
    const panel = this.layout();
    return x >= panel.x && x <= panel.x + panel.width &&
      y >= panel.y && y <= panel.y + panel.height;
  }

  pointerPressed(x, y) {
    if (!this.isVisible()) return false;
    this.layout();
    return [this.primary, this.secondary, this.menu]
      .some((button) => button.pointerPressed(x, y));
  }

  pointerReleased(x, y) {
    if (!this.isVisible()) return false;
    const buttons = [this.primary, this.secondary, this.menu];
    let handled = false;
    for (const button of buttons) handled = button.pointerReleased(x, y) || handled;
    return handled;
  }

  primaryAction() {
    GAME_EVENTS.emit("uiClick");
    if (this.gameState.status === "paused") this.gameState.togglePause();
    else if (this.gameState.status === "lost") this.replay();
    else if (this.levelManager.currentLevel < CONFIG.levels.length - 1) {
      this.levelManager.loadLevel(this.levelManager.currentLevel + 1);
    } else this.levelManager.loadLevel(0, true);
  }

  replay() {
    GAME_EVENTS.emit("uiClick");
    this.levelManager.loadLevel(this.levelManager.currentLevel,
      this.levelManager.currentLevel === 0);
  }

  secondaryAction() {
    if (["won", "paused"].includes(this.gameState.status)) this.replay();
    else this.showMenu();
  }

  showMenu() {
    GAME_EVENTS.emit("uiClick");
    this.gameState.showMenu();
  }
}
