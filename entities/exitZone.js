class ExitZone extends Vehicle {
  constructor(x, y, radius) {
    super(x, y);
    this.maxSpeed = 0;
    this.baseMaxSpeed = 0;
    this.vel.set(0, 0);
    this.r = radius;
    this.r_pourDessin = radius;
    this.active = false;
  }

  contains(vehicle) {
    return p5.Vector.dist(this.pos, vehicle.pos) <
      this.r_pourDessin + vehicle.r_pourDessin;
  }

  show() {
    if (isIllustratedView()) {
      propRenderer.drawExit(this);
      return;
    }
    const pulse = this.active
      ? 1 + Math.sin(frameCount * CONFIG.exit.pulseSpeed) *
        CONFIG.exit.pulseAmount
      : 1;
    push();
    noFill();
    stroke(this.active ? CONFIG.exit.activeColor : CONFIG.exit.inactiveColor);
    strokeWeight(this.active ? 5 : 3);
    circle(this.pos.x, this.pos.y, this.r_pourDessin * 2 * pulse);
    noStroke();
    fill(this.active ? CONFIG.exit.activeColor : CONFIG.exit.inactiveColor);
    textAlign(CENTER, CENTER);
    textSize(13);
    const label = this.active
      ? "SORTIE"
      : CONFIG.debug.enabled ? "VERROUILLÉE" : "";
    text(label, this.pos.x, this.pos.y);
    pop();
  }

  debugDraw() {
    push();
    noFill();
    stroke(CONFIG.exit.outlineColor);
    strokeWeight(CONFIG.debug.strokeWeight);
    circle(this.pos.x, this.pos.y, this.r_pourDessin * 2);
    pop();
  }
}
