class UiButton {
  constructor(label, action, variant = "primary") {
    this.label = label;
    this.action = action;
    this.variant = variant;
    this.x = 0;
    this.y = 0;
    this.width = CONFIG.ui.buttonWidth;
    this.height = CONFIG.ui.buttonHeight;
    this.pressed = false;
    this.enabled = true;
  }

  setBounds(x, y, width = this.width, height = this.height) {
    this.x = x;
    this.y = y;
    this.width = width;
    this.height = height;
    return this;
  }

  contains(x, y) {
    return this.enabled && x >= this.x && x <= this.x + this.width &&
      y >= this.y && y <= this.y + this.height;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) this.pressed = false;
    return this;
  }

  pointerPressed(x, y) {
    this.pressed = this.contains(x, y);
    return this.pressed;
  }

  pointerReleased(x, y) {
    const activate = this.pressed && this.contains(x, y);
    this.pressed = false;
    if (activate) this.action?.();
    return activate;
  }

  draw() {
    const hovered = this.contains(mouseX, mouseY);
    const primary = this.variant === "primary";
    push();
    stroke(primary ? CONFIG.ui.goldLight : CONFIG.ui.gold);
    strokeWeight(1.5);
    fill(!this.enabled ? "rgba(71,85,105,0.72)" : primary
      ? hovered ? CONFIG.ui.goldLight : CONFIG.ui.gold
      : hovered ? "rgba(214,173,88,0.18)" : "rgba(7,22,43,0.72)");
    rect(this.x, this.y, this.width, this.height, 4);
    if (primary) {
      stroke(90, 61, 17, 95);
      line(this.x + 6, this.y + this.height - 5,
        this.x + this.width - 6, this.y + this.height - 5);
    }
    noStroke();
    fill(primary ? CONFIG.ui.navy : CONFIG.ui.ivory);
    textAlign(CENTER, CENTER);
    textStyle(BOLD);
    textSize(Math.min(24, this.height * 0.34));
    text(this.label, this.x + this.width * 0.5,
      this.y + this.height * 0.5 + (this.pressed ? 1 : 0));
    pop();
  }
}
