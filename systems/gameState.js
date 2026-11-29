class GameState {
  constructor(events) {
    this.events = events;
    this.cumulativeTime = 0;
    this.resetValues();
    this.status = "menu";
  }

  resetCampaign() {
    this.cumulativeTime = 0;
    this.resetLevel();
  }

  resetLevel() {
    this.resetValues();
    this.status = "playing";
  }

  resetValues() {
    this.reason = "";
    this.alertLevel = 0;
    this.elapsedTime = 0;
    this.chasingGuards = 0;
  }

  showMenu() {
    this.status = "menu";
  }

  start() {
    if (this.status !== "menu") return;
    this.resetValues();
    this.status = "playing";
  }

  togglePause() {
    if (this.status === "playing") {
      this.status = "paused";
    } else if (this.status === "paused") {
      this.status = "playing";
    }
  }

  update(guards) {
    if (this.status !== "playing") return;
    const elapsedSeconds = deltaTime / 1000;
    this.elapsedTime += elapsedSeconds;
    this.chasingGuards = guards.filter((guard) => guard.state === "CHASE").length;
    if (this.chasingGuards > 0) {
      this.alertLevel += levelManager.effective(
        "alertFill",
        CONFIG.alert.fillRate
      ) * elapsedSeconds;
    } else {
      this.alertLevel -= CONFIG.alert.decayRate * elapsedSeconds;
    }
    this.alertLevel = constrain(this.alertLevel, 0, 1);
    if (this.alertLevel >= 1) this.lose("alarme");
  }

  win() {
    if (this.status !== "playing") return;
    this.status = "won";
    this.reason = "butin sécurisé";
    this.cumulativeTime += this.elapsedTime;
    this.events.emit("gameWon", { time: this.elapsedTime });
  }

  lose(reason) {
    if (this.status !== "playing") return;
    this.status = "lost";
    this.reason = reason;
    this.events.emit("gameLost", { reason, time: this.elapsedTime });
  }
}
