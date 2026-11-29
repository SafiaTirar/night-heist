class FloorRenderer {
  constructor() {
    this.cache = null;
    this.theme = "museum";
    this.levelIndex = 0;
  }

  rebuild(level, levelIndex) {
    if (this.cache) this.cache.remove();
    this.theme = level.theme.name;
    this.levelIndex = levelIndex;
    const palette = CONFIG.art.palettes[this.theme];
    this.cache = createGraphics(width, height);
    this.cache.pixelDensity(1);
    randomSeed(levelIndex + 137);
    this.drawFloor(palette);
    if (CONFIG.art.rugs) this.drawRugs(palette);
    this.drawWalls(palette);
    if (CONFIG.art.windows) this.drawMuseumIdentity(palette);
  }

  draw() {
    if (this.cache) image(this.cache, 0, 0);
  }

  drawFloor(palette) {
    const g = this.cache;
    g.background(palette.floorA);
    if (this.theme === "manor") this.drawParquet(palette);
    else this.drawTiles(palette, this.theme === "vault");
    if (this.theme !== "manor") this.drawMarbleVeins();
    this.drawLightReflections();
    g.noStroke();
    for (let y = 0; y < height; y += CONFIG.art.grainSpacing) {
      for (let x = 0; x < width; x += CONFIG.art.grainSpacing) {
        const shade = random(35, 210);
        g.fill(shade, shade, shade, CONFIG.art.grainAlpha * 0.55);
        g.circle(x + random(-2, 2), y + random(-2, 2), 1.1);
      }
    }
  }

  jointColor(palette) {
    const joint = color(palette.joint);
    joint.setAlpha(255 * CONFIG.art.gridOpacity);
    return joint;
  }

  drawTiles(palette, rivets) {
    const g = this.cache;
    const size = CONFIG.art.tileSize;
    g.stroke(this.jointColor(palette));
    g.strokeWeight(0.55);
    for (let y = 0; y < height; y += size) {
      for (let x = 0; x < width; x += size) {
        g.fill((x / size + y / size) % 2 === 0
          ? palette.floorA
          : palette.floorB);
        g.rect(x, y, size, size);
        if (rivets) {
          g.noStroke();
          const rivet = color(palette.joint);
          rivet.setAlpha(120 * CONFIG.art.gridOpacity);
          g.fill(rivet);
          const inset = 7;
          g.circle(x + inset, y + inset, 2);
          g.circle(x + size - inset, y + inset, 2);
          g.circle(x + inset, y + size - inset, 2);
          g.circle(x + size - inset, y + size - inset, 2);
          g.stroke(this.jointColor(palette));
        }
      }
    }
  }

  drawParquet(palette) {
    const g = this.cache;
    const plankHeight = CONFIG.art.plankWidth;
    const plankLength = CONFIG.art.tileSize * 1.5;
    g.stroke(this.jointColor(palette));
    g.strokeWeight(0.55);
    for (let row = 0, y = 0; y < height; row++, y += plankHeight) {
      const offset = row % 2 === 0 ? 0 : -plankLength * 0.5;
      for (let x = offset; x < width; x += plankLength) {
        g.fill((row + Math.floor(x / plankLength)) % 2 === 0
          ? palette.floorA
          : palette.floorB);
        g.rect(x, y, plankLength, plankHeight);
        g.line(x + plankLength * 0.5, y + 5,
          x + plankLength * 0.5, y + plankHeight - 5);
      }
    }
  }

  drawMarbleVeins() {
    const g = this.cache;
    g.noFill();
    for (let i = 0; i < CONFIG.art.marbleVeins; i++) {
      const startX = random(-width * 0.1, width);
      const startY = random(0, height);
      const length = random(width * 0.12, width * 0.32);
      g.stroke(210, 228, 240, random(12, 25));
      g.strokeWeight(random(0.35, 0.8));
      g.bezier(
        startX, startY,
        startX + length * 0.25, startY + random(-45, 45),
        startX + length * 0.7, startY + random(-45, 45),
        startX + length, startY + random(-22, 22)
      );
    }
  }

  drawLightReflections() {
    const g = this.cache;
    g.noStroke();
    for (let i = 0; i < CONFIG.art.reflectionBands; i++) {
      const x = width * (0.08 + i * 0.22) + this.levelIndex * 13;
      g.fill(170, 215, 255, 8 + (i % 2) * 3);
      g.quad(x, 0, x + 42, 0, x + height * 0.42 + 90, height,
        x + height * 0.42, height);
    }
  }

  drawRugs(palette) {
    const rugs = [
      {
        x: width * (0.38 + (this.levelIndex % 2) * 0.12),
        y: height * 0.34,
        w: width * 0.3,
        h: height * 0.15,
      },
      {
        x: width * (0.58 - (this.levelIndex % 3) * 0.04),
        y: height * 0.73,
        w: width * 0.22,
        h: height * 0.12,
      },
    ];
    const g = this.cache;
    g.rectMode(CENTER);
    for (let rugIndex = 0; rugIndex < rugs.length; rugIndex++) {
      const rug = rugs[rugIndex];
      g.fill(rugIndex === 0 ? palette.rug : "rgba(38, 77, 101, 0.72)");
      g.stroke(palette.rugBorder);
      g.strokeWeight(2);
      g.rect(rug.x, rug.y, rug.w, rug.h, 7);
      g.strokeWeight(0.8);
      g.rect(rug.x, rug.y, rug.w - 14, rug.h - 14, 5);
      g.stroke(215, 180, 108, 105);
      for (let x = rug.x - rug.w * 0.42; x <= rug.x + rug.w * 0.42;
        x += CONFIG.art.rugFringeSpacing) {
        g.line(x, rug.y - rug.h * 0.5, x, rug.y - rug.h * 0.5 + 5);
        g.line(x, rug.y + rug.h * 0.5 - 5, x, rug.y + rug.h * 0.5);
      }
      g.noFill();
      g.stroke(235, 205, 132, 65);
      g.ellipse(rug.x, rug.y, rug.w * 0.42, rug.h * 0.46);
    }
    g.rectMode(CORNER);
  }

  drawWalls(palette) {
    const g = this.cache;
    const wall = Math.min(CONFIG.art.wallThickness, CONFIG.thief.boundaryMargin);
    g.noStroke();
    g.fill(palette.wall);
    g.rect(0, 0, width, wall);
    g.rect(0, height - wall, width, wall);
    g.rect(0, wall, wall, height - wall * 2);
    g.rect(width - wall, wall, wall, height - wall * 2);
    g.fill(palette.baseboard);
    const base = CONFIG.art.wallBaseThickness;
    g.rect(wall, wall - base, width - wall * 2, base);
    g.rect(wall, height - wall, width - wall * 2, base);
    g.rect(wall - base, wall, base, height - wall * 2);
    g.rect(width - wall, wall, base, height - wall * 2);
  }

  drawMuseumIdentity(palette) {
    const g = this.cache;
    const wall = Math.min(CONFIG.art.wallThickness, CONFIG.thief.boundaryMargin);
    g.rectMode(CENTER);
    for (let x = 86; x < width - 60; x += CONFIG.art.paintingSpacing) {
      const frameWidth = 48 + (x % 3) * 4;
      g.noStroke();
      g.fill(255, 189, 92, 20);
      g.triangle(x - 30, 2, x + 30, 2, x, wall - 2);
      g.stroke("#d6a653");
      g.strokeWeight(2);
      g.fill(x % 2 ? "#563047" : "#294c68");
      g.rect(x, wall * 0.56, frameWidth, Math.max(10, wall - 9), 2);
      g.noStroke();
      g.fill("#f3c56b");
      g.circle(x, 3, 4);
      g.fill("#d7c6a0");
      g.rect(x + frameWidth * 0.7, wall * 0.7, 16, 4, 1);
    }

    const bottomY = height - wall * 0.55;
    g.stroke("#8f1f36");
    g.strokeWeight(3);
    for (let x = 60; x < width - 60; x += 110) {
      g.line(x, bottomY, x + 90, bottomY);
      g.noStroke();
      g.fill("#d5a54c");
      g.circle(x, bottomY, 6);
      g.circle(x + 90, bottomY, 6);
      g.stroke("#8f1f36");
    }
    for (let y = wall + 55; y < height - wall - 40; y += 100) {
      g.stroke("#8f1f36");
      g.line(wall * 0.5, y, wall * 0.5, Math.min(y + 75, height - wall));
      g.noStroke();
      g.fill("#d5a54c");
      g.circle(wall * 0.5, y, 6);
      g.circle(width - wall * 0.5, y, 6);
    }
    g.rectMode(CORNER);
  }
}
