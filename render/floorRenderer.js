class FloorRenderer {
  constructor() {
    this.cache = null;
    this.theme = "museum";
    this.levelIndex = 0;
  }

  rebuild(level, levelIndex) {
    if (this.cache) this.cache.remove();
    this.theme = level.theme;
    this.levelIndex = levelIndex;
    const palette = CONFIG.art.palettes[this.theme];
    this.cache = createGraphics(width, height);
    this.cache.pixelDensity(1);
    randomSeed(levelIndex + 1);
    this.drawFloor(palette);
    if (CONFIG.art.rugs) this.drawRugs(palette);
    if (CONFIG.art.windows) this.drawWallDecorations(palette);
    this.drawWalls(palette);
  }

  draw() {
    if (this.cache) image(this.cache, 0, 0);
  }

  drawFloor(palette) {
    const g = this.cache;
    g.background(palette.floorA);
    if (this.theme === "manor") {
      this.drawParquet(palette);
    } else {
      this.drawTiles(palette, this.theme === "vault");
    }
    g.noStroke();
    for (let y = 0; y < height; y += CONFIG.art.grainSpacing) {
      for (let x = 0; x < width; x += CONFIG.art.grainSpacing) {
        const shade = random(0, 255);
        g.fill(shade, shade, shade, CONFIG.art.grainAlpha);
        g.circle(x + random(-2, 2), y + random(-2, 2), 1.2);
      }
    }
  }

  drawTiles(palette, rivets) {
    const g = this.cache;
    const size = CONFIG.art.tileSize;
    g.stroke(palette.joint);
    g.strokeWeight(1);
    for (let y = 0; y < height; y += size) {
      for (let x = 0; x < width; x += size) {
        g.fill((x / size + y / size) % 2 === 0
          ? palette.floorA
          : palette.floorB);
        g.rect(x, y, size, size);
        if (rivets) {
          g.noStroke();
          g.fill(palette.joint);
          const inset = 7;
          g.circle(x + inset, y + inset, 3);
          g.circle(x + size - inset, y + inset, 3);
          g.circle(x + inset, y + size - inset, 3);
          g.circle(x + size - inset, y + size - inset, 3);
          g.stroke(palette.joint);
        }
      }
    }
  }

  drawParquet(palette) {
    const g = this.cache;
    const plankHeight = CONFIG.art.plankWidth;
    const plankLength = CONFIG.art.tileSize * 1.5;
    g.stroke(palette.joint);
    g.strokeWeight(1);
    for (let row = 0, y = 0; y < height; row++, y += plankHeight) {
      const offset = row % 2 === 0 ? 0 : -plankLength * 0.5;
      for (let x = offset; x < width; x += plankLength) {
        g.fill((row + Math.floor(x / plankLength)) % 2 === 0
          ? palette.floorA
          : palette.floorB);
        g.rect(x, y, plankLength, plankHeight);
        g.line(x + plankLength * 0.5, y + 4, x + plankLength * 0.5, y + plankHeight - 4);
      }
    }
  }

  drawRugs(palette) {
    const g = this.cache;
    const rugs = [
      { x: width * 0.5, y: height * 0.34, w: width * 0.28, h: height * 0.16 },
      { x: width * 0.5, y: height * 0.72, w: width * 0.22, h: height * 0.13 },
    ];
    g.rectMode(CENTER);
    for (let i = 0; i < rugs.length; i++) {
      const rug = rugs[i];
      g.fill(palette.rug);
      g.stroke(palette.rugBorder);
      g.strokeWeight(5);
      g.rect(rug.x, rug.y, rug.w, rug.h, 14);
      g.strokeWeight(1);
      g.rect(rug.x, rug.y, rug.w - 16, rug.h - 16, 10);
    }
    g.rectMode(CORNER);
  }

  drawWallDecorations(palette) {
    const g = this.cache;
    const wall = Math.min(CONFIG.art.wallThickness, CONFIG.thief.boundaryMargin);
    g.noStroke();
    g.fill(...palette.moon);
    for (let x = 120; x < width - 80; x += 240) {
      g.quad(x - 18, wall, x + 18, wall, x + 90, height * 0.42, x + 24, height * 0.42);
    }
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

    g.rectMode(CENTER);
    for (let x = 90; x < width - 70; x += 180) {
      g.fill("#171f2b");
      g.stroke(palette.baseboard);
      g.strokeWeight(2);
      g.rect(x, wall * 0.5, 46, Math.max(10, wall - 7), 2);
      g.rect(x + 70, height - wall * 0.5, 38, Math.max(10, wall - 8), 2);
    }
    g.rectMode(CORNER);
  }
}
