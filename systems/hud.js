class Hud {
  draw(gameState, levelManager, thief, collectedLoot, totalLoot, coinsRemaining) {
    const hud = CONFIG.hud;
    push();
    noStroke();
    fill(...hud.panelColor);
    rect(hud.x - 8, hud.y - 10, hud.width, hud.lineHeight * 6 + 18, 8);
    fill(hud.textColor);
    textAlign(LEFT, TOP);
    textSize(hud.textSize);
    text(
      `Niveau ${levelManager.currentLevel + 1}/${CONFIG.levels.length} · ` +
      levelManager.level.name,
      hud.x,
      hud.y
    );
    text(`Butin : ${collectedLoot}/${totalLoot}`, hud.x, hud.y + hud.lineHeight);
    text(`Pièces : ${coinsRemaining}`, hud.x, hud.y + hud.lineHeight * 2);
    text(`Temps : ${gameState.elapsedTime.toFixed(1)} s`,
      hud.x, hud.y + hud.lineHeight * 3);

    const barY = hud.y + hud.lineHeight * 4;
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
    const staminaY = barY + hud.lineHeight;
    fill("#334155");
    rect(hud.x, staminaY, hud.width - 24, hud.alertHeight, 4);
    fill("#38bdf8");
    const staminaRatio = CONFIG.thief.staminaMax > 0
      ? constrain(thief.stamina / CONFIG.thief.staminaMax, 0, 1)
      : 0;
    rect(hud.x, staminaY, (hud.width - 24) * staminaRatio, hud.alertHeight, 4);
    pop();

    if (CONFIG.debug.enabled) {
      push();
      fill(hud.textColor);
      noStroke();
      textSize(CONFIG.debug.smallTextSize);
      text(
        `Alerte ${gameState.alertLevel.toFixed(2)} · CHASE ${gameState.chasingGuards}`,
        hud.x,
        staminaY + hud.alertHeight + 5
      );
      pop();
    }

    if (gameState.status === "won" || gameState.status === "lost") {
      this.drawEndScreen(gameState, levelManager);
    }
  }

  drawEndScreen(gameState, levelManager) {
    const hud = CONFIG.hud;
    const finalVictory = gameState.status === "won" &&
      levelManager.currentLevel === CONFIG.levels.length - 1;
    const title = gameState.status === "lost"
      ? "MISSION ÉCHOUÉE"
      : finalVictory
        ? "VOUS AVEZ TERMINÉ LA NUIT"
        : `NIVEAU ${levelManager.currentLevel + 1} RÉUSSI`;
    const detail = gameState.status === "lost"
      ? `${gameState.reason} · ${gameState.elapsedTime.toFixed(1)} s\n` +
        "R : réessayer ce niveau"
      : finalVictory
        ? `Temps cumulé : ${gameState.cumulativeTime.toFixed(1)} s\n` +
          "R : recommencer depuis le niveau 1"
        : `${gameState.elapsedTime.toFixed(1)} s\nEntrée : niveau suivant`;
    push();
    noStroke();
    fill(...hud.overlayColor);
    rect(0, 0, width, height);
    textAlign(CENTER, CENTER);
    fill(gameState.status === "won" ? hud.successColor : hud.failureColor);
    textSize(38);
    text(
      title,
      width * 0.5,
      height * 0.42
    );
    fill(hud.textColor);
    textSize(18);
    text(
      detail,
      width * 0.5,
      height * 0.54
    );
    pop();
  }
}
