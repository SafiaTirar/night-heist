class MenuScreen {
  constructor(gameState, audioManager, events) {
    this.gameState = gameState;
    this.audioManager = audioManager;
    this.events = events;
    this.commandsOpen = false;
    this.playButton = new UiButton("COMMENCER LE CASSE", () => this.startGame());
    this.commandsButton = new UiButton("COMMANDES", () => {
      this.commandsOpen = !this.commandsOpen;
      this.events.emit("uiClick");
    }, "secondary");
    this.soundButton = new UiButton("SON", () => {
      this.audioManager.toggleMute();
      this.events.emit("uiClick");
    }, "secondary");
  }

  layout() {
    const buttonWidth = Math.min(270, width - 48);
    const y = height * 0.61;
    this.playButton.setBounds(width * 0.5 - buttonWidth * 0.5, y,
      buttonWidth, 52);
    this.commandsButton.setBounds(width * 0.5 - buttonWidth * 0.5,
      y + 66, buttonWidth, 42);
    this.soundButton.setBounds(width - 74, 18, 48, 38);
  }

  draw() {
    this.layout();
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
    textSize(Math.min(74, width * 0.075));
    text(CONFIG.title, width * 0.5, height * 0.24);
    stroke(CONFIG.ui.gold);
    strokeWeight(1);
    line(width * 0.5 - 170, height * 0.31, width * 0.5 + 170, height * 0.31);
    noStroke();
    fill(CONFIG.ui.ivory);
    textStyle(NORMAL);
    textSize(Math.min(18, width * 0.025));
    text("LE MUSÉE FERME. VOTRE NUIT COMMENCE.", width * 0.5, height * 0.36);
    fill(CONFIG.ui.muted);
    textSize(14);
    text("Infiltrez les galeries, déjouez la sécurité et repartez avec le butin.",
      width * 0.5, height * 0.41);
    pop();
    this.playButton.draw();
    this.commandsButton.draw();
    this.soundButton.label = this.audioManager.muted ? "×" : "♪";
    this.soundButton.draw();
    this.drawBottomBar();
    if (this.commandsOpen) this.drawCommands();
  }

  drawCover(imageValue) {
    const scale = Math.max(width / imageValue.width, height / imageValue.height);
    const imageWidth = imageValue.width * scale;
    const imageHeight = imageValue.height * scale;
    image(imageValue, (width - imageWidth) * 0.5,
      (height - imageHeight) * 0.5, imageWidth, imageHeight);
  }

  drawBottomBar() {
    push();
    noStroke(); fill(4, 14, 29, 225); rect(0, height - 44, width, 44);
    stroke(CONFIG.ui.gold); line(0, height - 44, width, height - 44);
    noStroke(); fill(CONFIG.ui.muted); textAlign(CENTER, CENTER); textSize(11);
    text("SOURIS  DÉPLACER   ·   SHIFT  FURTIF   ·   X  SPRINT   ·   ESPACE  PIÈCE   ·   P  PAUSE",
      width * 0.5, height - 22);
    pop();
  }

  drawCommands() {
    const panelWidth = Math.min(570, width - 32);
    const panelHeight = Math.min(480, height - 70);
    const x = (width - panelWidth) * 0.5;
    const y = (height - panelHeight) * 0.5;
    push();
    noStroke(); fill(2, 7, 17, 220); rect(0, 0, width, height);
    fill(CONFIG.ui.navy); stroke(CONFIG.ui.gold); strokeWeight(2);
    rect(x, y, panelWidth, panelHeight, 4);
    noStroke(); fill(CONFIG.ui.goldLight); textStyle(BOLD);
    textAlign(CENTER, TOP); textSize(27); text("COMMANDES", width * 0.5, y + 35);
    fill(CONFIG.ui.ivory); textStyle(NORMAL); textSize(16); textLeading(42);
    text("Souris — se déplacer\nShift — avancer furtivement\nX ou clic maintenu — sprinter\nEspace — distraire\nP — pause   ·   M — couper le son\nR — recommencer\nOutils : D debug · A admin · L lumière · V vue schématique",
      width * 0.5, y + 105);
    fill(CONFIG.ui.muted); textSize(12);
    text("Cliquez COMMANDES ou appuyez sur Échap pour fermer",
      width * 0.5, y + panelHeight - 42);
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
      this.soundButton.pointerPressed(x, y);
  }

  handlePointerReleased(x, y) {
    let handled = this.playButton.pointerReleased(x, y);
    handled = this.commandsButton.pointerReleased(x, y) || handled;
    handled = this.soundButton.pointerReleased(x, y) || handled;
    return handled;
  }

  handlePointer(x, y) {
    this.handlePointerPressed(x, y);
    return this.handlePointerReleased(x, y);
  }

  async startGame() {
    await this.audioManager.init();
    this.events.emit("menuClick");
    this.events.emit("uiClick");
    this.gameState.start();
  }
}
