class SpriteLibrary {
  constructor() {
    this.manifest = null;
    this.images = {};
    this.warned = new Set();
  }

  preload() {
    this.manifest = loadJSON("assets/sprites/manifest.json", (data) => {
      this.manifest = data;
      for (const name of Object.keys(data.sprites || {})) {
        this.images[name] = loadImage(`assets/sprites/${name}.png`, undefined,
          () => { this.images[name] = null; });
      }
      this.images.wall_strip = loadImage("assets/sprites/wall_strip.png");
      this.images.floorTiles = (data.floorTiles || []).map((path) =>
        loadImage(`assets/sprites/${path}`));
    }, () => { this.manifest = null; });
  }

  get(name) {
    const image = this.images[name];
    if (image) return image;
    if (!this.warned.has(name)) {
      this.warned.add(name);
      console.warn(`[Sprites] ${name} indisponible : fallback procédural.`);
    }
    return null;
  }

  ok(name) {
    return !!this.images[name];
  }

  info(name) {
    return this.manifest?.sprites?.[name] ?? null;
  }
}
