class ScreenShake {
  constructor() {
    this.amplitude = 0;
    this.duration = 0;
    this.remaining = 0;
  }

  shake(amplitude, duration) {
    if (amplitude < this.amplitude && this.remaining > 0) return;
    this.amplitude = amplitude;
    this.duration = duration;
    this.remaining = Math.max(this.remaining, duration);
  }

  update() {
    this.remaining = Math.max(0, this.remaining - deltaTime / 1000);
    if (this.remaining === 0) this.amplitude = 0;
  }

  getOffset() {
    if (this.remaining <= 0 || this.duration <= 0) return { x: 0, y: 0 };
    const decay = this.remaining / this.duration;
    const amplitude = this.amplitude * decay * CONFIG.feedback.shakeIntensity;
    return {
      x: random(-amplitude, amplitude),
      y: random(-amplitude, amplitude),
    };
  }
}
