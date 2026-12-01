class MenuScreen {
  constructor(gameState, audioManager, events) {
    this.gameState = gameState;
    this.audioManager = audioManager;
    this.events = events;
    this.commandsOpen = false;
    this.starting = false;
    this.audioError = "";
    this.playButton = new UiButton(CONFIG.menu.startLabel, () => this.startGame());
    this.commandsButton = new UiButton("COMMANDES", () => {
      this.commandsOpen = !this.commandsOpen;
      this.events.emit("uiClick");
    }, "secondary");
    this.volumeDownButton = new UiButton("-", () => {
      this.audioManager.adjustVolume(-CONFIG.audio.volumeStep);
      this.events.emit("uiClick");
    }, "secondary");
    this.volumeUpButton = new UiButton("+", () => {
      this.audioManager.adjustVolume(CONFIG.audio.volumeStep);
      this.events.emit("uiClick");
    }, "secondary");
    this.soundButton = new UiButton("SON", () => {
      this.audioManager.toggleMute();
      this.events.emit("uiClick");
    }, "secondary");
  }

  layout() {
    const scale = getUiScale();
    const buttonWidth = Math.min(270 * scale, width - 48);
    const y = height * 0.61;
    this.playButton.setBounds(width * 0.5 - buttonWidth * 0.5, y,
      buttonWidth, 52 * scale);
    this.commandsButton.setBounds(width * 0.5 - buttonWidth * 0.5,
      y + 66 * scale, buttonWidth, 42 * scale);
    const gap = CONFIG.menu.volumeControlGap * scale;
    const controlSize = CONFIG.menu.volumeControlSize * scale;
    const soundX = width - 18 * scale - 48 * scale;
    this.soundButton.setBounds(soundX, 18 * scale, 48 * scale, 38 * scale);
    this.volumeUpButton.setBounds(soundX - gap - controlSize, 18 * scale,
      controlSize, 38 * scale);
    this.volumeDownButton.setBounds(soundX - gap * 2 - controlSize * 2,
      18 * scale, controlSize, 38 * scale);
  }

  draw() {
    this.layout();
    const scale = getUiScale();
    background(CONFIG.ui.navy);
    const backdrop = spriteLibrary.get("menu_bg");
    if (backdrop) this.drawCover(backdrop);
    push();
    noStroke();
    fill(2, 8, 19, 142);
    rect(0, 0, width, height);
    const gradient = drawingContext.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "rgba(4,13,29,0.15)");
    gradient.addColorStop(0.65, "rgba(4,13,29,0.35)");
    gradient.addColorStop(1, "rgba(4,13,29,0.94)");
    drawingContext.fillStyle = gradient;
    drawingContext.fillRect(0, 0, width, height);
    textAlign(CENTER, CENTER);
    fill(CONFIG.ui.goldLight);
    textFont("Georgia, 'Times New Roman', serif");
    textStyle(BOLD);
    textSize(Math.min(74 * scale, width * 0.075));
    text(CONFIG.title, width * 0.5, height * 0.24);
    stroke(CONFIG.ui.gold);
    strokeWeight(1);
    line(width * 0.5 - 170, height * 0.31, width * 0.5 + 170, height * 0.31);
    noStroke();
    fill(CONFIG.ui.ivory);
    textStyle(NORMAL);
    textSize(Math.min(18 * scale, width * 0.025));
    text("LE MUSÉE FERME. VOTRE NUIT COMMENCE.", width * 0.5, height * 0.36);
    fill(CONFIG.ui.muted);
    textSize(14 * scale);
    text("Infiltrez les galeries, déjouez la sécurité et repartez avec le butin.",
      width * 0.5, height * 0.41);
    pop();
    this.playButton.draw();
    this.commandsButton.draw();
    this.volumeDownButton.draw();
    this.volumeUpButton.draw();
    this.soundButton.label = this.audioManager.muted ? "×" : "♪";
    this.soundButton.draw();
    push();
    noStroke();
    fill(CONFIG.ui.ivory);
    textAlign(RIGHT, CENTER);
    textSize(CONFIG.menu.volumeLabelSize * scale);
    text(`VOL ${Math.round(CONFIG.audio.volume * 100)}%`,
      this.volumeDownButton.x - CONFIG.menu.volumeLabelGap * scale,
      this.volumeDownButton.y + this.volumeDownButton.height * 0.5);
    pop();
    this.drawBottomBar();
    if (this.commandsOpen) this.drawCommands();
    if (this.audioError) {
      push();
      noStroke();
      fill(CONFIG.ui.danger);
      textAlign(CENTER, CENTER);
      textSize(13 * scale);
      text(this.audioError, width * 0.5, this.commandsButton.y +
        this.commandsButton.height + 24 * scale);
      pop();
    }
  }

  drawCover(imageValue) {
    const scale = Math.max(width / imageValue.width, height / imageValue.height);
    const imageWidth = imageValue.width * scale;
    const imageHeight = imageValue.height * scale;
    image(imageValue, (width - imageWidth) * 0.5,
      (height - imageHeight) * 0.5, imageWidth, imageHeight);
  }

  drawBottomBar() {
    const scale = getUiScale();
    push();
    const barHeight = 44 * scale;
    noStroke(); fill(4, 14, 29, 225); rect(0, height - barHeight, width, barHeight);
    stroke(CONFIG.ui.gold); line(0, height - barHeight, width, height - barHeight);
    noStroke(); fill(CONFIG.ui.muted); textAlign(CENTER, CENTER); textSize(11 * scale);
    text("SOURIS  DÉPLACER   ·   SHIFT  FURTIF   ·   X  SPRINT   ·   ESPACE  PIÈCE   ·   P  PAUSE",
      width * 0.5, height - barHeight * 0.5);
    pop();
  }

  drawCommands() {
    const scale = getUiScale();
    const panelWidth = Math.min(570 * scale, width - 32);
    const panelHeight = Math.min(480 * scale, height - 70);
    const x = (width - panelWidth) * 0.5;
    const y = (height - panelHeight) * 0.5;
    push();
    noStroke(); fill(2, 7, 17, 220); rect(0, 0, width, height);
    fill(CONFIG.ui.navy); stroke(CONFIG.ui.gold); strokeWeight(2);
    rect(x, y, panelWidth, panelHeight, 4);
    noStroke(); fill(CONFIG.ui.goldLight); textStyle(BOLD);
    textAlign(CENTER, TOP); textSize(27 * scale);
    text("COMMANDES", width * 0.5, y + 35 * scale);
    fill(CONFIG.ui.ivory); textStyle(NORMAL); textSize(16 * scale);
    textLeading(42 * scale);
    const instructions = [
      "Souris — se déplacer",
      "Shift — avancer furtivement",
      "X ou clic maintenu — sprinter",
      "Espace — distraire",
      "P — pause   ·   M — couper le son",
      "R — recommencer",
    ];
    if (CONFIG.ADMIN) {
      instructions.push("Outils : D debug · A admin · L lumière · V vue schématique");
    }
    text(instructions.join("\n"),
      width * 0.5, y + 105 * scale);
    fill(CONFIG.ui.muted); textSize(12 * scale);
    text("Cliquez COMMANDES ou appuyez sur Échap pour fermer",
      width * 0.5, y + panelHeight - 42 * scale);
    pop();
  }

  handlePointerPressed(x, y) {
    this.layout();
    if (this.commandsOpen && !this.commandsButton.contains(x, y)) {
      this.commandsOpen = false;
      return true;
    }
    return this.playButton.pointerPressed(x, y) ||
      this.commandsButton.pointerPressed(x, y) ||
      this.volumeDownButton.pointerPressed(x, y) ||
      this.volumeUpButton.pointerPressed(x, y) ||
      this.soundButton.pointerPressed(x, y);
  }

  handlePointerReleased(x, y) {
    let handled = this.playButton.pointerReleased(x, y);
    handled = this.commandsButton.pointerReleased(x, y) || handled;
    handled = this.volumeDownButton.pointerReleased(x, y) || handled;
    handled = this.volumeUpButton.pointerReleased(x, y) || handled;
    handled = this.soundButton.pointerReleased(x, y) || handled;
    return handled;
  }

  handlePointer(x, y) {
    this.handlePointerPressed(x, y);
    return this.handlePointerReleased(x, y);
  }

  async startGame() {
    if (this.starting) return;
    this.starting = true;
    this.audioError = "";
    this.playButton.setEnabled(false);
    this.playButton.label = CONFIG.menu.startingLabel;
    try {
      await this.audioManager.init();
    } catch (error) {
      this.audioError = CONFIG.menu.introErrorLabel;
      console.error("[Audio] Impossible d'initialiser Web Audio.", error);
      this.starting = false;
      this.playButton.setEnabled(true);
      this.playButton.label = CONFIG.menu.startLabel;
      return;
    }

    try {
      this.audioManager.startMenuIntro();
      await new Promise((resolve) => setTimeout(resolve,
        CONFIG.audio.ambience.menuIntroDuration * 1000));
      this.audioManager.endMenuIntro();
      this.events.emit("menuClick");
      this.gameState.start();
    } finally {
      this.starting = false;
      this.playButton.setEnabled(true);
      this.playButton.label = CONFIG.menu.startLabel;
    }
  }
}
