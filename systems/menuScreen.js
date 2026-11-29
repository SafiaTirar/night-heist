class MenuScreen {
  constructor(gameState, audioManager, events) {
    this.gameState = gameState;
    this.audioManager = audioManager;
    this.events = events;
  }

  draw() {
    const menu = CONFIG.menu;
    background(CONFIG.window.backgroundColor);
    this.drawDemo();
    push();
    noStroke();
    fill(...menu.overlayColor);
    rect(0, 0, width, height);
    textAlign(CENTER, CENTER);
    fill(menu.titleColor);
    textSize(menu.titleSize);
    textStyle(BOLD);
    text(CONFIG.title, width * 0.5, height * 0.26);
    textStyle(NORMAL);
    textSize(menu.subtitleSize);
    fill(menu.helpColor);
    text(menu.subtitle, width * 0.5, height * 0.35);
    this.drawButton();
    textSize(menu.helpSize);
    textLeading(menu.helpSize * 1.55);
    text(
      "Souris : se déplacer   ·   Shift : furtif   ·   Clic maintenu ou X : sprint\n" +
      "Espace : pièce   ·   P : pause   ·   M : muet   ·   R : rejouer\n" +
      "D : debug   ·   A : admin",
      width * 0.5,
      height * 0.7
    );
    pop();
  }

  drawDemo() {
    const menu = CONFIG.menu;
    const time = millis() * menu.demoSpeed;
    const centerX = width * 0.5;
    const centerY = height * 0.5;
    push();
    noFill();
    stroke(menu.accentColor);
    strokeWeight(2);
    ellipse(centerX, centerY, menu.demoRadius * 2, menu.demoRadius);
    noStroke();
    fill(menu.titleColor);
    circle(
      centerX + Math.cos(time) * menu.demoRadius,
      centerY + Math.sin(time) * menu.demoRadius * 0.5,
      CONFIG.thief.size * 2
    );
    fill(menu.guardColor);
    for (let i = 0; i < 3; i++) {
      const angle = time + TWO_PI * i / 3 + PI;
      circle(
        centerX + Math.cos(angle) * menu.demoRadius,
        centerY + Math.sin(angle) * menu.demoRadius * 0.5,
        CONFIG.guard.size * 2
      );
    }
    pop();
  }

  drawButton() {
    const bounds = this.buttonBounds();
    const hovered = mouseX >= bounds.x && mouseX <= bounds.x + bounds.width &&
      mouseY >= bounds.y && mouseY <= bounds.y + bounds.height;
    fill(hovered ? CONFIG.menu.titleColor : CONFIG.menu.accentColor);
    rect(bounds.x, bounds.y, bounds.width, bounds.height, 8);
    fill(CONFIG.window.backgroundColor);
    textSize(CONFIG.menu.subtitleSize);
    textStyle(BOLD);
    text("JOUER", width * 0.5, bounds.y + bounds.height * 0.5);
    textStyle(NORMAL);
  }

  buttonBounds() {
    return {
      x: width * 0.5 - CONFIG.menu.buttonWidth * 0.5,
      y: height * 0.5 + CONFIG.menu.buttonOffsetY,
      width: CONFIG.menu.buttonWidth,
      height: CONFIG.menu.buttonHeight,
    };
  }

  handlePointer(x, y) {
    const bounds = this.buttonBounds();
    if (x < bounds.x || x > bounds.x + bounds.width ||
        y < bounds.y || y > bounds.y + bounds.height) return false;
    this.startGame();
    return true;
  }

  async startGame() {
    await this.audioManager.init();
    this.events.emit("menuClick");
    this.gameState.start();
  }

  drawPause() {
    push();
    noStroke();
    fill(...CONFIG.menu.overlayColor);
    rect(0, 0, width, height);
    fill(CONFIG.menu.titleColor);
    textAlign(CENTER, CENTER);
    textSize(CONFIG.menu.titleSize * 0.7);
    text("PAUSE", width * 0.5, height * 0.46);
    fill(CONFIG.menu.helpColor);
    textSize(CONFIG.menu.subtitleSize);
    text("P pour reprendre", width * 0.5, height * 0.56);
    pop();
  }
}
