class Loot extends Vehicle {
  constructor(x, y, events, lootIndex = 0) {
    super(x, y);
    this.maxSpeed = 0;
    this.baseMaxSpeed = 0;
    this.vel.set(0, 0);
    this.r = CONFIG.loot.visualRadius;
    this.r_pourDessin = CONFIG.loot.visualRadius;
    this.events = events;
    this.lootIndex = lootIndex;
    this.collected = false;
  }

  collect() {
    if (this.collected) return;
    this.collected = true;
    this.events.emit("lootCollected", { loot: this });
  }

  show() {
    if (this.collected || this.inDisplay) return;
    if (isIllustratedView()) {
      propRenderer.drawLoot(this);
      return;
    }
    const pulse = 1 + Math.sin(frameCount * CONFIG.loot.pulseSpeed) *
      CONFIG.loot.pulseAmount;
    push();
    translate(this.pos.x, this.pos.y);
    rotate(QUARTER_PI);
    fill(CONFIG.loot.color);
    stroke(CONFIG.loot.outlineColor);
    strokeWeight(2);
    rectMode(CENTER);
    square(0, 0, this.r_pourDessin * 2 * pulse, 3);
    pop();
  }

  debugDraw() {
    if (this.collected) return;
    push();
    noFill();
    stroke(CONFIG.debug.lootRadiusColor);
    strokeWeight(CONFIG.debug.strokeWeight);
    circle(this.pos.x, this.pos.y, CONFIG.loot.pickupRadius * 2);
    pop();
  }
}
