function setup() {
  createCanvas(windowWidth, windowHeight);
}

function draw() {
  background(CONFIG.window.backgroundColor);

  // Le compteur reste caché en jeu afin de ne pas encombrer l'interface joueur.
  if (CONFIG.debug.enabled) {
    push();
    noStroke();
    fill(CONFIG.debug.fpsColor);
    textSize(CONFIG.debug.fpsTextSize);
    text(`${CONFIG.debug.fpsLabel} : ${frameRate().toFixed(1)}`, CONFIG.debug.fpsX, CONFIG.debug.fpsY);
    pop();
  }
}

function keyPressed() {
  if (key === "d" || key === "D") {
    CONFIG.debug.enabled = !CONFIG.debug.enabled;
  }
}

function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
