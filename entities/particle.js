class Particle extends Vehicle {
  constructor(x, y, velocity, particleColor) {
    super(x, y);
    this.vel.set(velocity);
    this.maxSpeed = CONFIG.particles.maxSpeed;
    this.maxForce = CONFIG.particles.maxForce;
    this.r = CONFIG.particles.size * 0.5;
    this.r_pourDessin = CONFIG.particles.size * 0.5;
    this.color = particleColor;
    this.dureeDeVie = CONFIG.particles.life;
    this.dureeInitiale = CONFIG.particles.life;
  }

  update() {
    const brakingForce = this.vel.copy().mult(-CONFIG.particles.drag);
    brakingForce.limit(this.maxForce);
    this.applyForce(brakingForce);
    super.update();
    this.dureeDeVie -= deltaTime / 1000;
  }

  get finished() {
    return this.dureeDeVie <= 0;
  }

  show() {
    const opacity = constrain(this.dureeDeVie / this.dureeInitiale, 0, 1) * 255;
    push();
    noStroke();
    fill(this.color[0], this.color[1], this.color[2], opacity);
    circle(this.pos.x, this.pos.y, this.r_pourDessin * 2);
    pop();
  }

  debugDraw() {}
}
