class Hud {
  draw(gameState, collectedLoot, totalLoot, coinsRemaining) {
    const hud = CONFIG.hud;
    push();
    noStroke();
    fill(...hud.panelColor);
    rect(hud.x - 8, hud.y - 10, hud.width, hud.lineHeight * 4 + 18, 8);
    fill(hud.textColor);
    textAlign(LEFT, TOP);
    textSize(hud.textSize);
    text(`Butin : ${collectedLoot}/${totalLoot}`, hud.x, hud.y);
    text(`Pièces : ${coinsRemaining}`, hud.x, hud.y + hud.lineHeight);
    text(`Temps : ${gameState.elapsedTime.toFixed(1)} s`,
      hud.x, hud.y + hud.lineHeight * 2);

    const barY = hud.y + hud.lineHeight * 3;
    fill("#334155");
    rect(hud.x, barY, hud.width - 24, hud.alertHeight, 4);
    const alertColor = gameState.alertLevel < 0.4
      ? hud.alertLowColor
      : gameState.alertLevel < 0.75
        ? hud.alertMidColor
        : hud.alertHighColor;
    fill(alertColor);
    rect(
      hud.x,
      barY,
      (hud.width - 24) * gameState.alertLevel,
      hud.alertHeight,
      4
    );
    pop();

    if (CONFIG.debug.enabled) {
      push();
      fill(hud.textColor);
      noStroke();
      textSize(CONFIG.debug.smallTextSize);
      text(
        `Alerte ${gameState.alertLevel.toFixed(2)} · CHASE ${gameState.chasingGuards}`,
        hud.x,
        barY + hud.alertHeight + 5
      );
      pop();
    }

    if (gameState.status !== "playing") this.drawEndScreen(gameState);
  }

  drawEndScreen(gameState) {
    const hud = CONFIG.hud;
    push();
    noStroke();
    fill(...hud.overlayColor);
    rect(0, 0, width, height);
    textAlign(CENTER, CENTER);
    fill(gameState.status === "won" ? hud.successColor : hud.failureColor);
    textSize(38);
    text(
      gameState.status === "won" ? "MISSION RÉUSSIE" : "MISSION ÉCHOUÉE",
      width * 0.5,
      height * 0.42
    );
    fill(hud.textColor);
    textSize(18);
    text(
      `${gameState.reason} · ${gameState.elapsedTime.toFixed(1)} s\nR pour rejouer`,
      width * 0.5,
      height * 0.54
    );
    pop();
  }
}
