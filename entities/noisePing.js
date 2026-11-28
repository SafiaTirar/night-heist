class NoisePing extends Vehicle {
  constructor(x, y, events) {
    super(x, y);
    this.maxSpeed = 0;
    this.baseMaxSpeed = 0;
    this.vel.set(0, 0);
    this.r = 0;
    this.r_pourDessin = 0;
    this.age = 0;
    this.radius = 0;
    this.finished = false;
    this.alertedGuards = new Set();
    events.emit("noisePing", { ping: this });
  }

  update(guards) {
    this.age += deltaTime / 1000;
    const progress = Math.min(1, this.age / CONFIG.coin.pingDuration);
    this.radius = levelManager.effective("noise", CONFIG.coin.noiseRadius) *
      progress;
    for (let i = 0; i < guards.length; i++) {
      const guard = guards[i];
      if (guard.state !== "CHASE" && !this.alertedGuards.has(guard) &&
          p5.Vector.dist(this.pos, guard.pos) <= this.radius) {
        guard.setInvestigationPoint(this.pos);
        guard.changeState("INVESTIGATE");
        this.alertedGuards.add(guard);
      }
    }
    this.finished = progress >= 1;
  }

  show() {
    push();
    noFill();
    stroke(CONFIG.debug.pingColor);
    strokeWeight(3);
    circle(this.pos.x, this.pos.y, this.radius * 2);
    pop();
  }

  debugDraw() {
    push();
    noFill();
    stroke(CONFIG.debug.pingColor);
    strokeWeight(CONFIG.debug.strokeWeight);
    circle(
      this.pos.x,
      this.pos.y,
      levelManager.effective("noise", CONFIG.coin.noiseRadius) * 2
    );
    pop();
  }
}
