class Coin extends Vehicle {
  constructor(x, y, target) {
    super(x, y);
    this.r = CONFIG.coin.size;
    this.r_pourDessin = CONFIG.coin.size;
    this.target = target.copy();
    this.finished = false;
    this.hasMoved = this.pos.x === this.target.x && this.pos.y === this.target.y;
    this.behaviorManager = new BehaviorManager(this);
    this.behaviorManager.add("arrive", (ctx) => this.arrive(ctx.target));
  }

  applyBehaviors() {
    this.maxSpeed = CONFIG.coin.maxSpeed;
    this.maxForce = CONFIG.coin.maxForce;
    this.rayonZoneDeFreinage = CONFIG.coin.slowingRadius;
    this.behaviorManager.setProfile({ arrive: 1 });
    const force = this.behaviorManager.getSteeringForce({ target: this.target });
    this.lastSteeringForce.set(force);
    this.applyForce(force);
  }

  update(obstacles) {
    super.update();
    const speedSq = this.vel.magSq();
    if (speedSq >= CONFIG.coin.stopSpeed * CONFIG.coin.stopSpeed) {
      this.hasMoved = true;
    }
    let hitObstacle = false;
    for (let i = 0; i < obstacles.length; i++) {
      const collisionRadius = obstacles[i].r_pourDessin + this.r_pourDessin;
      const dx = this.pos.x - obstacles[i].pos.x;
      const dy = this.pos.y - obstacles[i].pos.y;
      if (dx * dx + dy * dy <
          collisionRadius * collisionRadius) {
        hitObstacle = true;
        break;
      }
    }
    if (hitObstacle || (this.hasMoved &&
        speedSq < CONFIG.coin.stopSpeed * CONFIG.coin.stopSpeed)) {
      this.finished = true;
      this.vel.set(0, 0);
    }
  }

  show() {
    if (isIllustratedView()) {
      propRenderer.drawCoin(this);
      return;
    }
    push();
    fill(CONFIG.coin.color);
    noStroke();
    circle(this.pos.x, this.pos.y, this.r_pourDessin * 2);
    pop();
  }

  debugDraw() {
    push();
    stroke(CONFIG.debug.coinTargetColor);
    strokeWeight(CONFIG.debug.strokeWeight);
    line(this.pos.x, this.pos.y, this.target.x, this.target.y);
    noFill();
    circle(this.target.x, this.target.y, CONFIG.debug.markerSize);
    pop();
  }
}
