function getUiScale() {
  const configured = Number(CONFIG.ui.scale);
  if (Number.isFinite(configured) && configured > 0) {
    return constrain(configured, 0.8, 1.8);
  }
  return constrain(width / 1280, 1, 1.5);
}

function setUiScale(value, persist = true) {
  CONFIG.ui.scale = value === "auto" || Number(value) === 0
    ? "auto"
    : constrain(Number(value), 0.8, 1.8);
  if (persist) {
    try {
      if (CONFIG.ui.scale === "auto") {
        localStorage.removeItem(CONFIG.ui.scaleStorageKey);
      } else {
        localStorage.setItem(CONFIG.ui.scaleStorageKey, String(CONFIG.ui.scale));
      }
    } catch {}
  }
  hud?.rebuild();
  adminPanel?.refresh();
}

function adjustUiScale(delta) {
  const next = constrain(getUiScale() + delta, 0.8, 1.8);
  setUiScale(Math.round(next * 10) / 10);
}

class UiLayer {
  constructor(gameState, levelManager, audioManager, events) {
    this.gameState = gameState;
    this.levelManager = levelManager;
    this.audioManager = audioManager;
    this.helpStartedAt = millis();
    this.endScreen = new EndScreen(gameState, levelManager, events);
    this.pauseButton = new UiButton("Ⅱ", () => this.togglePause(), "secondary");
    this.soundButton = new UiButton("♪", () => this.toggleSound(), "secondary");
    try {
      const stored = Number(localStorage.getItem(CONFIG.ui.scaleStorageKey));
      if (Number.isFinite(stored) && stored >= 0.8 && stored <= 1.8) {
        CONFIG.ui.scale = stored;
      }
    } catch {}
    events.on("levelLoaded", () => {
      this.helpStartedAt = millis();
      hud?.rebuild();
    });
  }

  layoutControls() {
    const scale = getUiScale();
    const size = Math.min(60, 36 * scale);
    const y = (CONFIG.ui.hudHeight - size) * 0.5;
    this.soundButton.setBounds(width - CONFIG.ui.barPadding - size, y, size, size);
    this.pauseButton.setBounds(width - CONFIG.ui.barPadding - size * 2 - 8, y,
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
    const scale = getUiScale();
    const commands = width < 1000
      ? [["SHIFT", "furtif"], ["X", "sprint"], ["ESPACE", "pièce"]]
      : [["SHIFT", "furtif"], ["CLIC / X", "sprint"], ["ESPACE", "pièce"]];
    push();
    textAlign(CENTER, CENTER);
    textFont(CONFIG.art.fontFamily);
    textSize(18 * scale);
    const gap = 16 * scale;
    const widths = commands.map(([keyValue, description]) =>
      textWidth(keyValue) + 18 * scale + textWidth(description) + gap);
    const contentWidth = widths.reduce((total, value) => total + value, 0);
    const bannerWidth = Math.min(width - 24, contentWidth + 34 * scale);
    fill(7, 22, 43, alpha * 0.88);
    stroke(214, 173, 88, alpha);
    const bannerHeight = 44 * scale;
    const bannerY = height - bannerHeight - 12;
    rect((width - bannerWidth) * 0.5, bannerY,
      bannerWidth, bannerHeight, 8 * scale);
    let cursor = width * 0.5 - contentWidth * 0.5;
    for (let i = 0; i < commands.length; i++) {
      const [keyValue, description] = commands[i];
      const keyWidth = textWidth(keyValue) + 18 * scale;
      fill(214, 173, 88, alpha * 0.22);
      stroke(232, 195, 106, alpha);
      rect(cursor, bannerY + 8 * scale, keyWidth, 28 * scale, 7 * scale);
      noStroke();
      fill(246, 240, 223, alpha);
      text(keyValue, cursor + keyWidth * 0.5, bannerY + bannerHeight * 0.5);
      textAlign(LEFT, CENTER);
      text(description, cursor + keyWidth + 7 * scale,
        bannerY + bannerHeight * 0.5);
      cursor += widths[i];
      textAlign(CENTER, CENTER);
    }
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
