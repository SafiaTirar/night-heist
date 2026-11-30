class AudioManager {
  constructor(events) {
    this.events = events;
    this.context = null;
    this.masterGain = null;
    this.droneGain = null;
    this.droneOscillators = [];
    this.muted = false;
    this.nextStepTime = 0;
    this.lastChaseTime = -Infinity;
    this.lastCameraSuspiciousTime = -Infinity;
    this.lastCameraAlertTime = -Infinity;
    this.bind();
  }

  bind() {
    this.events.on("audioFrame", (data) => this.update(data));
    this.events.on("guardStateChanged", ({ to }) => {
      if (to === "INVESTIGATE") this.playNotes(CONFIG.audio.investigate);
      if (to === "CHASE") this.playChase();
    });
    this.events.on("coinThrown", () => this.noiseBurst(CONFIG.audio.coinThrow));
    this.events.on("noisePing", () => this.playTone(CONFIG.audio.noisePing));
    this.events.on("lootCollected", () => this.playNotes(CONFIG.audio.loot));
    this.events.on("exitUnlocked", () => this.playNotes(CONFIG.audio.exit));
    this.events.on("sprintStart", () => this.noiseBurst(CONFIG.audio.sprint));
    this.events.on("staminaEmpty", () => this.playTone(CONFIG.audio.staminaEmpty));
    this.events.on("thiefCaught", () => this.playTone(CONFIG.audio.caught));
    this.events.on("gameWon", () => this.playNotes(CONFIG.audio.victory));
    this.events.on("gameLost", ({ reason }) => {
      if (reason !== "temps écoulé") this.playNotes(CONFIG.audio.defeat);
    });
    this.events.on("menuClick", () => this.playTone(CONFIG.audio.menuClick));
    this.events.on("uiClick", () => this.playTone(CONFIG.audio.menuClick));
    this.events.on("timeWarning", () => this.playTone(CONFIG.audio.timeWarning));
    this.events.on("timeCritical", () => this.playTone(CONFIG.audio.timeCritical));
    this.events.on("timeUp", () => this.playTone(CONFIG.audio.timeUp));
    this.events.on("cameraSuspicious", () => this.playCameraSuspicious());
    this.events.on("cameraAlert", () => this.playCameraAlert());
  }

  async init() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    if (!this.context) {
      this.context = new AudioContextClass();
      this.masterGain = this.context.createGain();
      this.masterGain.connect(this.context.destination);
      this.createAmbience();
    }
    if (this.context.state === "suspended") await this.context.resume();
    this.applyMasterVolume();
  }

  toggleMute() {
    this.muted = !this.muted;
    this.applyMasterVolume();
    return this.muted;
  }

  applyMasterVolume() {
    if (!this.context || !this.masterGain) return;
    const target = this.muted ? 0 : CONFIG.audio.volume;
    this.masterGain.gain.setTargetAtTime(
      target,
      this.context.currentTime,
      CONFIG.audio.masterSmoothing
    );
  }

  update({ thief, alertLevel, status }) {
    if (!this.context) return;
    this.applyMasterVolume();
    const active = status === "playing";
    const tension = active ? constrain(alertLevel, 0, 1) : 0;
    const ambience = CONFIG.audio.ambience;
    this.droneGain.gain.setTargetAtTime(
      active ? ambience.baseGain + ambience.tensionGain * tension : 0,
      this.context.currentTime,
      CONFIG.audio.masterSmoothing
    );
    for (let i = 0; i < this.droneOscillators.length; i++) {
      const base = i === 0 ? ambience.baseFrequency : ambience.detuneFrequency;
      this.droneOscillators[i].frequency.setTargetAtTime(
        base + ambience.tensionFrequency * tension,
        this.context.currentTime,
        CONFIG.audio.masterSmoothing
      );
    }
    if (active) this.updateFootsteps(thief);
  }

  updateFootsteps(thief) {
    const step = CONFIG.audio.step;
    const speed = thief.vel.mag();
    if (speed < step.minSpeed || this.context.currentTime < this.nextStepTime) return;
    const referenceSpeed = Math.max(CONFIG.thief.maxSpeed, step.minSpeed);
    const speedRatio = constrain(speed / referenceSpeed, 0, 1);
    const interval = lerp(step.slowInterval, step.fastInterval, speedRatio);
    let gainMultiplier = 1;
    if (thief.isSneaking) gainMultiplier = step.sneakGainMult;
    if (thief.isSprinting) gainMultiplier = step.sprintGainMult;
    this.noiseBurst({
      duration: step.duration,
      filterFrequency: step.filterFrequency,
      filterQ: step.filterQ,
      gain: step.gain * gainMultiplier,
    });
    this.nextStepTime = this.context.currentTime + interval;
  }

  createAmbience() {
    const ambience = CONFIG.audio.ambience;
    this.droneGain = this.context.createGain();
    this.droneGain.gain.value = 0;
    this.droneGain.connect(this.masterGain);
    const frequencies = [ambience.baseFrequency, ambience.detuneFrequency];
    for (let i = 0; i < frequencies.length; i++) {
      const oscillator = this.context.createOscillator();
      oscillator.type = ambience.type;
      oscillator.frequency.value = frequencies[i];
      oscillator.connect(this.droneGain);
      oscillator.start();
      this.droneOscillators.push(oscillator);
    }
    const lfo = this.context.createOscillator();
    const lfoGain = this.context.createGain();
    lfo.frequency.value = ambience.lfoFrequency;
    lfoGain.gain.value = ambience.lfoDepth;
    lfo.connect(lfoGain);
    lfoGain.connect(this.droneGain.gain);
    lfo.start();
  }

  playChase() {
    if (!this.context) return;
    const elapsed = this.context.currentTime - this.lastChaseTime;
    if (elapsed < CONFIG.audio.chaseCooldown) return;
    this.lastChaseTime = this.context.currentTime;
    this.playTone(CONFIG.audio.chase);
  }

  playCameraSuspicious() {
    if (!this.context) return;
    if (this.context.currentTime - this.lastCameraSuspiciousTime <
        CONFIG.audio.cameraAlertCooldown) return;
    this.lastCameraSuspiciousTime = this.context.currentTime;
    this.playTone(CONFIG.audio.cameraSuspicious);
  }

  playCameraAlert() {
    if (!this.context) return;
    if (this.context.currentTime - this.lastCameraAlertTime <
        CONFIG.audio.cameraAlertCooldown) return;
    this.lastCameraAlertTime = this.context.currentTime;
    this.playNotes(CONFIG.audio.cameraAlert);
  }

  playNotes(sound) {
    if (!this.context) return;
    for (let i = 0; i < sound.frequencies.length; i++) {
      this.playTone({
        frequency: sound.frequencies[i],
        duration: sound.duration,
        gain: sound.gain,
        type: sound.type,
        delay: i * sound.gap,
      });
    }
  }

  playTone(sound) {
    if (!this.context || !this.masterGain) return;
    const start = this.context.currentTime + (sound.delay || 0);
    const end = start + sound.duration;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = sound.type;
    oscillator.frequency.setValueAtTime(sound.frequency, start);
    if (sound.endFrequency) {
      oscillator.frequency.exponentialRampToValueAtTime(sound.endFrequency, end);
    }
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(
      sound.gain,
      start + CONFIG.audio.envelopeAttack
    );
    gain.gain.exponentialRampToValueAtTime(
      CONFIG.audio.envelopeFloor,
      end
    );
    oscillator.connect(gain);
    gain.connect(this.masterGain);
    oscillator.start(start);
    oscillator.stop(end);
  }

  noiseBurst(sound) {
    if (!this.context || !this.masterGain) return;
    const sampleCount = Math.max(1, Math.floor(
      this.context.sampleRate * sound.duration
    ));
    const buffer = this.context.createBuffer(1, sampleCount, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) data[i] = Math.random() * 2 - 1;
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    const start = this.context.currentTime;
    const end = start + sound.duration;
    source.buffer = buffer;
    filter.type = "lowpass";
    filter.frequency.value = sound.filterFrequency;
    filter.Q.value = sound.filterQ;
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(
      sound.gain,
      start + CONFIG.audio.envelopeAttack
    );
    gain.gain.exponentialRampToValueAtTime(
      CONFIG.audio.envelopeFloor,
      end
    );
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    source.start(start);
    source.stop(end);
  }
}
