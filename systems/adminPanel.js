class AdminPanel {
  constructor() {
    this.visible = false;
    this.collapsed = false;
    this.container = createDiv();
    this.container.addClass("admin-panel");

    const header = createDiv();
    header.addClass("admin-panel__header");
    header.parent(this.container);

    const title = createDiv("Réglages admin");
    title.addClass("admin-panel__title");
    title.parent(header);

    this.collapseButton = createButton("Replier");
    this.collapseButton.parent(header);
    this.collapseButton.mousePressed(() => this.toggleCollapsed());

    this.content = createDiv();
    this.content.addClass("admin-panel__content");
    this.content.parent(this.container);

    const ranges = CONFIG.admin.ranges;
    this.addSlider("Vitesse max", ranges.maxSpeed, () => CONFIG.thief.maxSpeed, (value) => {
      CONFIG.thief.maxSpeed = value;
    });
    this.addSlider("Force max", ranges.maxForce, () => CONFIG.thief.maxForce, (value) => {
      CONFIG.thief.maxForce = value;
    });
    this.addSlider("Rayon ralentissement", ranges.slowingRadius, () => CONFIG.thief.slowingRadius, (value) => {
      CONFIG.thief.slowingRadius = value;
    });
    this.addSlider("Multiplicateur discret", ranges.sneakMultiplier, () => CONFIG.thief.sneakMultiplier, (value) => {
      CONFIG.thief.sneakMultiplier = value;
    });
    this.addSlider("Poids avoid", ranges.avoidWeight, () => CONFIG.avoid.weight, (value) => {
      CONFIG.avoid.weight = value;
    });
    this.addSlider("Poids boundaries", ranges.boundariesWeight, () => CONFIG.thief.boundariesWeight, (value) => {
      CONFIG.thief.boundariesWeight = value;
    });

    this.container.hide();
  }

  addSlider(labelText, range, getValue, setValue) {
    const row = createDiv();
    row.addClass("admin-panel__row");
    row.parent(this.content);

    const label = createDiv();
    label.addClass("admin-panel__label");
    label.parent(row);

    const slider = createSlider(
      range.min,
      range.max,
      getValue(),
      range.step
    );
    slider.parent(row);

    const update = () => {
      const value = Number(slider.value());
      setValue(value);
      label.html(`${labelText} : ${value.toFixed(range.decimals)}`);
    };
    slider.input(update);
    update();
  }

  toggleVisibility() {
    this.visible = !this.visible;
    if (this.visible) {
      this.container.show();
    } else {
      this.container.hide();
    }
  }

  toggleCollapsed() {
    this.collapsed = !this.collapsed;
    if (this.collapsed) {
      this.content.hide();
      this.collapseButton.html("Déplier");
    } else {
      this.content.show();
      this.collapseButton.html("Replier");
    }
  }
}
