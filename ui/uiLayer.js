class UiLayer {
  constructor(gameState, levelManager, audioManager, events) {
    this.gameState = gameState;
    this.levelManager = levelManager;
    this.audioManager = audioManager;
    this.helpStartedAt = millis();
    this.endScreen = new EndScreen(gameState, levelManager, events);
    this.pauseButton = new UiButton("Ⅱ", () => this.togglePause(), "secondary");
    this.soundButton = new UiButton("♪", () => this.toggleSound(), "secondary");
    events.on("levelLoaded", () => {
      this.helpStartedAt = millis();
      hud?.rebuild();
    });
  }

  layoutControls() {
    const size = Math.max(32, CONFIG.ui.hudHeight - 16);
    this.soundButton.setBounds(width - CONFIG.ui.barPadding - size, 8, size, size);
    this.pauseButton.setBounds(width - CONFIG.ui.barPadding - size * 2 - 8, 8,
      size, size);
  }

  draw() {
    hud.draw(gameState, levelManager, thief, collectedLootCount(),
      lootItems.length, coinsRemaining);
    this.layoutControls();
    this.pauseButton.draw();
    this.soundButton.label = audioManager.muted ? "×" : "♪";
    this.soundButton.draw();
    this.endScreen.draw();
    this.drawHelp();
  }

  drawHelp() {
    const elapsed = (millis() - this.helpStartedAt) / 1000;
    const remaining = CONFIG.ui.helpDuration - elapsed;
    const paused = this.gameState.status === "paused";
    if ((!paused && remaining <= 0) ||
        !["playing", "paused"].includes(this.gameState.status)) return;
    const alpha = (paused ? 1 : constrain(remaining / 2, 0, 1)) * 220;
    const textValue = width < CONFIG.ui.compactWidth
      ? "Souris déplacer · X sprint · Espace pièce · P pause"
      : "Souris : se déplacer  ·  Shift : furtif  ·  X / clic : sprint  ·  Espace : lancer une pièce";
    push();
    textAlign(CENTER, CENTER);
    textSize(width < CONFIG.ui.compactWidth ? 11 : 13);
    const bannerWidth = Math.min(width - 24, textWidth(textValue) + 42);
    fill(7, 22, 43, alpha * 0.88);
    stroke(214, 173, 88, alpha);
    const bannerY = height - 54;
    rect((width - bannerWidth) * 0.5, bannerY,
      bannerWidth, 34, 3);
    noStroke();
    fill(246, 240, 223, alpha);
    text(textValue, width * 0.5, bannerY + 17);
    pop();
  }

  isOver(x, y) {
    this.layoutControls();
    return y <= CONFIG.ui.hudHeight || this.pauseButton.contains(x, y) ||
      this.soundButton.contains(x, y) || this.endScreen.contains(x, y);
  }

  pointerPressed(x, y) {
    this.layoutControls();
    if (this.endScreen.pointerPressed(x, y)) return true;
    return this.pauseButton.pointerPressed(x, y) ||
      this.soundButton.pointerPressed(x, y);
  }

  pointerReleased(x, y) {
    let handled = this.endScreen.pointerReleased(x, y);
    handled = this.pauseButton.pointerReleased(x, y) || handled;
    handled = this.soundButton.pointerReleased(x, y) || handled;
    return handled;
  }

  togglePause() {
    GAME_EVENTS.emit("uiClick");
    this.gameState.togglePause();
    if (thief) thief.sprintHeld = false;
  }

  toggleSound() {
    GAME_EVENTS.emit("uiClick");
    this.audioManager.toggleMute();
    adminPanel?.refreshMuteButton();
  }
}
