class GameState {
  constructor(events) {
    this.events = events;
    this.resetCampaign();
  }

  resetCampaign() {
    this.cumulativeTime = 0;
    this.resetLevel();
  }

  resetLevel() {
    this.status = "playing";
    this.reason = "";
    this.alertLevel = 0;
    this.elapsedTime = 0;
    this.chasingGuards = 0;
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
