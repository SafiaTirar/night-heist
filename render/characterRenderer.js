class CharacterRenderer {
  drawThief(thief, lootCount) {
    const r = thief.r_pourDessin;
    const speedRatio = thief.maxSpeed > 0
      ? constrain(thief.vel.mag() / thief.maxSpeed, 0, 1)
      : 0;
    const stride = Math.sin(frameCount * CONFIG.anim.stepRate * speedRatio) *
      CONFIG.anim.bob * r * 3;
    const crouch = thief.isSneaking ? 0.82 : 1;
    const lean = thief.isSprinting ? CONFIG.anim.sprintStretch : 1;
    push();
    translate(thief.pos.x, thief.pos.y);
    rotate(thief.vel.magSq() > 0 ? thief.vel.heading() : 0);
    scale(CONFIG.art.characterScale);
    noFill();
    stroke("#7dd3fc");
    strokeWeight(1.5);
    circle(0, 0, r * 1.72);
    noStroke();
    fill(0, 0, 0, 70);
    ellipse(CONFIG.art.shadowOffset, CONFIG.art.shadowOffset, r * 1.65, r * 1.05);
    scale(lean, crouch);
    stroke("#111827");
    strokeWeight(Math.max(2, r * 0.18));
    line(-r * 0.24, -r * 0.12, -r * 0.5, r * 0.55 + stride);
    line(-r * 0.24, r * 0.12, -r * 0.5, -r * 0.55 - stride);
    const capturedArms = thief.caught ? -r * 0.72 : stride;
    line(0, -r * 0.42, r * 0.42, -r * 0.58 + capturedArms);
    line(0, r * 0.42, r * 0.42, r * 0.58 - capturedArms);
    noStroke();
    fill("#172033");
    ellipse(0, 0, r * 1.25, r * 1.4);
    fill("#202b42");
    circle(r * 0.38, 0, r * 0.95);
    fill("#0b1020");
    arc(r * 0.46, 0, r * 0.75, r * 0.9, -HALF_PI, HALF_PI);
    fill("#a7b4c7");
    rect(r * 0.48, -r * 0.24, r * 0.12, r * 0.48, 2);
    fill("#4b362d");
    ellipse(-r * 0.5, 0, r * (0.45 + lootCount * 0.08), r * 0.75);
    if (thief.caught && frameCount % 20 < 10) {
      noFill();
      stroke("#ef4444");
      strokeWeight(2);
      circle(0, 0, r * 1.9);
    }
    pop();
  }

  drawGuard(guard) {
    const r = guard.r_pourDessin;
    const speedRatio = guard.maxSpeed > 0
      ? constrain(guard.vel.mag() / guard.maxSpeed, 0, 1)
      : 0;
    const chaseRate = guard.state === "CHASE" ? 1.45 : 1;
    const stride = Math.sin(
      frameCount * CONFIG.anim.stepRate * speedRatio * chaseRate
    ) * CONFIG.anim.bob * r * 3;
    const lookState = guard.state === "INVESTIGATE" || guard.state === "SEARCH";
    const headTurn = lookState
      ? Math.sin(frameCount * CONFIG.anim.searchConeSpeed) * radians(25)
      : 0;
    const surprise = guard.chaseReactionFactor < 1
      ? 1 + CONFIG.anim.surprisedScale * (1 - guard.chaseReactionFactor)
      : 1;
    const palette = CONFIG.art.palettes[levelManager.level.theme.name];
    push();
    translate(guard.pos.x, guard.pos.y);
    rotate(guard.facing.heading());
    scale(CONFIG.art.characterScale * surprise);
    noFill();
    stroke(guard.state === "CHASE" ? "#ef4444" : "#fb923c");
    strokeWeight(1.5);
    circle(0, 0, r * 1.76);
    noStroke();
    fill(0, 0, 0, 70);
    ellipse(CONFIG.art.shadowOffset, CONFIG.art.shadowOffset, r * 1.7, r * 1.05);
    stroke("#2b211d");
    strokeWeight(Math.max(2, r * 0.2));
    line(-r * 0.2, -r * 0.16, -r * 0.52, r * 0.52 + stride);
    line(-r * 0.2, r * 0.16, -r * 0.52, -r * 0.52 - stride);
    line(0, -r * 0.45, r * 0.45, -r * 0.55 + stride);
    line(0, r * 0.45, r * 0.58, r * 0.45 - stride);
    noStroke();
    fill(guard.guardData.color || palette.guard);
    ellipse(0, 0, r * 1.3, r * 1.45);
    push();
    translate(r * 0.36, 0);
    rotate(headTurn);
    fill("#d8a47f");
    circle(0, 0, r * 0.82);
    fill("#293747");
    arc(0, 0, r * 0.92, r * 0.92, PI, TWO_PI);
    rect(0, -r * 0.5, r * 0.48, r * 0.18, 2);
    pop();
    fill("#4b5563");
    rect(r * 0.43, r * 0.3, r * 0.65, r * 0.16, 2);
    fill("#fff7cc");
    circle(r * 1.03, r * 0.38, r * 0.2);
    if (guard.state === "CHASE") {
      fill("#ef4444");
      stroke("#fee2e2");
      strokeWeight(1.5);
      circle(0, -r * 1.45, r * 0.72);
      noStroke();
      fill("#ffffff");
      textAlign(CENTER, CENTER);
      textStyle(BOLD);
      textSize(r * 0.7);
      text("!", 0, -r * 1.45);
      textStyle(NORMAL);
    }
    pop();
  }
}
