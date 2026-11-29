class DustParticle extends Vehicle {
  constructor(x, y, angle) {
    super(x, y);
    this.r = CONFIG.art.dustSize;
    this.r_pourDessin = CONFIG.art.dustSize;
    this.maxSpeed = CONFIG.art.dustSpeed;
    this.maxForce = 0;
    this.vel = p5.Vector.fromAngle(angle).setMag(CONFIG.art.dustSpeed);
  }

  updateDust(active) {
    this.maxSpeed = CONFIG.art.dustSpeed;
    if (this.vel.magSq() > 0) this.vel.setMag(this.maxSpeed);
    if (active) super.update();
    if (this.pos.x < 0) this.pos.x = width;
    else if (this.pos.x > width) this.pos.x = 0;
    if (this.pos.y < 0) this.pos.y = height;
    else if (this.pos.y > height) this.pos.y = 0;
  }

  show(alphaMultiplier = 1) {
    push();
    noStroke();
    fill(230, 242, 255, CONFIG.art.dustAlpha * alphaMultiplier);
    circle(this.pos.x, this.pos.y, this.r_pourDessin);
    pop();
  }
}
