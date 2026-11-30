class ParticleSystem {
  constructor(events, getThief) {
    this.particles = [];
    this.getThief = getThief;
    events.on("lootCollected", ({ loot }) => {
      this.burst(loot.pos, CONFIG.particles.lootCount, CONFIG.particles.lootColor);
    });
    events.on("noisePing", ({ ping }) => {
      this.burst(ping.pos, CONFIG.particles.pingCount, CONFIG.particles.pingColor);
    });
    events.on("thiefCaught", ({ thief }) => {
      this.burst(thief.pos, CONFIG.particles.caughtCount, CONFIG.particles.caughtColor);
    });
    events.on("gameWon", () => {
      const thief = this.getThief();
      if (thief) {
        this.burst(
          thief.pos,
          CONFIG.particles.victoryCount,
          CONFIG.particles.victoryColor
        );
      }
    });
    events.on("levelLoaded", () => this.clear());
  }

  burst(position, count, particleColor) {
    for (let i = 0; i < count; i++) {
      const velocity = p5.Vector.random2D().setMag(random(
        CONFIG.particles.minSpeed,
        CONFIG.particles.maxSpeed
      ));
      this.particles.push(new Particle(
        position.x,
        position.y,
        velocity,
        particleColor
      ));
    }
    const overflow = this.particles.length - CONFIG.particles.maxCount;
    if (overflow > 0) this.particles.splice(0, overflow);
  }

  sprintDust(position) {
    if (!CONFIG.art.sprintDust) return;
    this.burst(position, 1, [148, 163, 184]);
  }

  update() {
    const active = [];
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].update();
      if (!this.particles[i].finished) active.push(this.particles[i]);
    }
    this.particles = active;
  }

  draw() {
    for (let i = 0; i < this.particles.length; i++) this.particles[i].show();
  }

  clear() {
    this.particles.length = 0;
  }
}
