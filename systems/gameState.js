class GameState {
  constructor(events) {
    this.events = events;
    this.cumulativeTime = 0;
    this.resetValues();
    this.totalTimeLimit = 0;
    this.timeRemaining = 0;
    this.timeWarningEmitted = false;
    this.lastCriticalSecond = null;
    this.status = "menu";
  }

  resetCampaign() {
    this.cumulativeTime = 0;
    this.resetLevel();
  }

  resetLevel() {
    this.resetValues();
    this.resetTimer();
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
    this.resetTimer();
    this.status = "playing";
  }

  resetTimer() {
    this.totalTimeLimit = levelManager.effective(
      "timeLimit",
      levelManager.level.timeLimit
    );
    this.timeRemaining = this.totalTimeLimit;
    this.timeWarningEmitted = false;
    this.lastCriticalSecond = null;
  }

  syncTimeLimit() {
    const nextLimit = levelManager.effective(
      "timeLimit",
      levelManager.level.timeLimit
    );
    if (nextLimit === this.totalTimeLimit) return;
    const progress = this.totalTimeLimit > 0
      ? this.timeRemaining / this.totalTimeLimit
      : 1;
    this.totalTimeLimit = nextLimit;
    this.timeRemaining = Math.max(0, nextLimit * progress);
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
    this.syncTimeLimit();
    this.updateTimer(elapsedSeconds);
    if (this.status !== "playing") return;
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

  updateTimer(elapsedSeconds) {
    const previousTime = this.timeRemaining;
    this.timeRemaining = Math.max(0, this.timeRemaining - elapsedSeconds);
    if (!this.timeWarningEmitted &&
        previousTime > CONFIG.time.warningSeconds &&
        this.timeRemaining <= CONFIG.time.warningSeconds) {
      this.timeWarningEmitted = true;
      this.events.emit("timeWarning", { remaining: this.timeRemaining });
    }
    const criticalSecond = Math.ceil(this.timeRemaining);
    if (this.timeRemaining > 0 &&
        criticalSecond <= CONFIG.time.criticalSeconds &&
        criticalSecond !== this.lastCriticalSecond) {
      this.lastCriticalSecond = criticalSecond;
      this.events.emit("timeCritical", { remaining: criticalSecond });
    }
    if (this.timeRemaining === 0) {
      this.events.emit("timeUp");
      this.lose("temps écoulé");
    }
  }

  addTime(seconds) {
    this.timeRemaining += seconds;
    if (this.timeRemaining > CONFIG.time.warningSeconds) {
      this.timeWarningEmitted = false;
    }
    if (this.timeRemaining > CONFIG.time.criticalSeconds) {
      this.lastCriticalSecond = null;
    }
  }

  addAlert(amount) {
    if (this.status !== "playing") return;
    this.alertLevel = constrain(this.alertLevel + amount, 0, 1);
    if (this.alertLevel >= 1) this.lose("alarme caméra");
  }

  win() {
    if (this.status !== "playing") return;
    this.status = "won";
    this.reason = "butin sécurisé";
    this.cumulativeTime += this.elapsedTime;
    this.events.emit("gameWon", {
      time: this.elapsedTime,
      remaining: this.timeRemaining,
    });
  }

  lose(reason) {
    if (this.status !== "playing") return;
    this.status = "lost";
    this.reason = reason;
    this.events.emit("gameLost", { reason, time: this.elapsedTime });
  }
}
