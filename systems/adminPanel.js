class AdminPanel {
  constructor() {
    this.visible = false;
    this.collapsed = true;
    this.controls = [];
    this.toggleControls = [];
    if (!CONFIG.ADMIN) return;
    this.container = createDiv();
    this.container.addClass("admin-panel");

    const header = createDiv();
    header.addClass("admin-panel__header");
    header.parent(this.container);

    const title = createDiv("Réglages admin");
    title.addClass("admin-panel__title");
    title.parent(header);

    this.collapseButton = createButton("Déplier");
    this.collapseButton.parent(header);
    this.collapseButton.mousePressed(() => this.toggleCollapsed());

    this.content = createDiv();
    this.content.addClass("admin-panel__content");
    this.content.parent(this.container);

    const ranges = CONFIG.admin.ranges;
    this.addGroup("Niveau");
    const levelButtons = createDiv();
    levelButtons.addClass("admin-panel__levels");
    levelButtons.parent(this.content);
    for (let levelIndex = 0; levelIndex < CONFIG.levels.length; levelIndex++) {
      const button = createButton(`${levelIndex + 1}`);
      button.parent(levelButtons);
      button.mousePressed(() => levelManager.loadLevel(levelIndex, true));
    }

    this.addGroup("Voleur");
    this.addSlider(
      "Vitesse max",
      ranges.maxSpeed,
      () => CONFIG.thief.maxSpeed,
      (value) => { CONFIG.thief.maxSpeed = value; }
    );
    this.addSlider(
      "Force max",
      ranges.maxForce,
      () => CONFIG.thief.maxForce,
      (value) => { CONFIG.thief.maxForce = value; }
    );
    this.addSlider(
      "Rayon ralentissement",
      ranges.slowingRadius,
      () => CONFIG.thief.slowingRadius,
      (value) => { CONFIG.thief.slowingRadius = value; }
    );
    this.addSlider(
      "Multiplicateur discret",
      ranges.sneakMultiplier,
      () => CONFIG.thief.sneakMultiplier,
      (value) => { CONFIG.thief.sneakMultiplier = value; }
    );
    this.addSlider("Multiplicateur sprint", ranges.sprintMultiplier,
      () => CONFIG.thief.sprintMultiplier,
      (value) => { CONFIG.thief.sprintMultiplier = value; });
    this.addSlider("Force sprint", ranges.sprintForceMult,
      () => CONFIG.thief.sprintForceMult,
      (value) => { CONFIG.thief.sprintForceMult = value; });
    this.addSlider("Endurance max", ranges.staminaMax,
      () => CONFIG.thief.staminaMax,
      (value) => { CONFIG.thief.staminaMax = value; });
    this.addSlider("Régénération endurance", ranges.staminaRegen,
      () => CONFIG.thief.staminaRegen,
      (value) => { CONFIG.thief.staminaRegen = value; });
    this.addSlider(
      "Poids avoid",
      ranges.avoidWeight,
      () => CONFIG.avoid.weight,
      (value) => { CONFIG.avoid.weight = value; }
    );
    this.addSlider(
      "Poids boundaries",
      ranges.boundariesWeight,
      () => CONFIG.thief.boundariesWeight,
      (value) => { CONFIG.thief.boundariesWeight = value; }
    );

    this.addGroup("Gardes");
    this.addSlider(
      "Vitesse max",
      ranges.guardMaxSpeed,
      () => CONFIG.guard.maxSpeed,
      (value) => { CONFIG.guard.maxSpeed = value; }
    );
    this.addSlider(
      "Force max",
      ranges.guardMaxForce,
      () => CONFIG.guard.maxForce,
      (value) => { CONFIG.guard.maxForce = value; }
    );
    this.addSlider(
      "Rayon du chemin",
      ranges.pathRadius,
      () => CONFIG.guard.pathRadius,
      (value) => { CONFIG.guard.pathRadius = value; }
    );

    this.addGroup("Détection");
    this.addSlider(
      "Rayon de vision",
      ranges.visionRadius,
      () => CONFIG.detection.visionRadius,
      (value) => { CONFIG.detection.visionRadius = value; }
    );
    this.addSlider(
      "Angle de vision",
      ranges.visionAngle,
      () => CONFIG.detection.visionAngle,
      (value) => { CONFIG.detection.visionAngle = value; }
    );
    this.addSlider(
      "Vitesse remplissage",
      ranges.fillRate,
      () => CONFIG.detection.fillRate,
      (value) => { CONFIG.detection.fillRate = value; }
    );
    this.addSlider(
      "Bonus détection proche",
      ranges.nearFillMult,
      () => CONFIG.detection.nearFillMult,
      (value) => { CONFIG.detection.nearFillMult = value; }
    );
    this.addSlider(
      "Bonus détection lointaine",
      ranges.farFillMult,
      () => CONFIG.detection.farFillMult,
      (value) => { CONFIG.detection.farFillMult = value; }
    );
    this.addSlider(
      "Ratio détection instantanée",
      ranges.instantRadiusRatio,
      () => CONFIG.detection.instantRadiusRatio,
      (value) => { CONFIG.detection.instantRadiusRatio = value; }
    );
    this.addSlider(
      "Vitesse baisse",
      ranges.decayRate,
      () => CONFIG.detection.decayRate,
      (value) => { CONFIG.detection.decayRate = value; }
    );
    this.addSlider(
      "Vision en furtif",
      ranges.sneakVisionMultiplier,
      () => CONFIG.detection.sneakVisionMultiplier,
      (value) => { CONFIG.detection.sneakVisionMultiplier = value; }
    );
    this.addSlider(
      "Rayon de proximité",
      ranges.closeRadius,
      () => CONFIG.detection.closeRadius,
      (value) => { CONFIG.detection.closeRadius = value; }
    );
    this.addSlider(
      "Détection de proximité",
      ranges.closeFillRate,
      () => CONFIG.detection.closeFillRate,
      (value) => { CONFIG.detection.closeFillRate = value; }
    );

    this.addGroup("Bruit");
    this.addSlider(
      "Facteur rayon",
      ranges.noiseRadiusFactor,
      () => CONFIG.noise.radiusFactor,
      (value) => { CONFIG.noise.radiusFactor = value; }
    );
    this.addSlider(
      "Rayon maximum",
      ranges.noiseMaxRadius,
      () => CONFIG.noise.maxRadius,
      (value) => { CONFIG.noise.maxRadius = value; }
    );
    this.addSlider("Bruit du sprint", ranges.sprintNoiseMult,
      () => CONFIG.noise.sprintMult,
      (value) => { CONFIG.noise.sprintMult = value; });

    this.addGroup("États");
    this.addSlider(
      "Vitesse poursuite",
      ranges.chaseSpeedMult,
      () => CONFIG.guard.chaseSpeedMult,
      (value) => { CONFIG.guard.chaseSpeedMult = value; }
    );
    this.addSlider(
      "Vision en poursuite",
      ranges.chaseVisionMult,
      () => CONFIG.guard.chaseVisionMult,
      (value) => { CONFIG.guard.chaseVisionMult = value; }
    );
    this.addSlider(
      "Rotation en poursuite",
      ranges.chaseTurnMult,
      () => CONFIG.guard.chaseTurnMult,
      (value) => { CONFIG.guard.chaseTurnMult = value; }
    );
    this.addSlider("Réaction poursuite", ranges.chaseReactionTime,
      () => CONFIG.guard.chaseReactionTime,
      (value) => { CONFIG.guard.chaseReactionTime = value; });
    this.addSlider("Vitesse de réaction", ranges.reactionSpeedFactor,
      () => CONFIG.guard.reactionSpeedFactor,
      (value) => { CONFIG.guard.reactionSpeedFactor = value; });
    this.addSlider("Ratio de capture", ranges.captureRatio,
      () => CONFIG.guard.captureRatio,
      (value) => { CONFIG.guard.captureRatio = value; });
    this.addSlider(
      "Temps enquête",
      ranges.investigateTime,
      () => CONFIG.guard.investigateTime,
      (value) => { CONFIG.guard.investigateTime = value; }
    );
    this.addSlider(
      "Temps recherche",
      ranges.searchTime,
      () => CONFIG.guard.searchTime,
      (value) => { CONFIG.guard.searchTime = value; }
    );
    this.addSlider(
      "Temps perte de vue",
      ranges.lostTime,
      () => CONFIG.guard.lostTime,
      (value) => { CONFIG.guard.lostTime = value; }
    );
    this.addSlider(
      "Rayon alerte",
      ranges.alarmRadius,
      () => CONFIG.guard.alarmRadius,
      (value) => { CONFIG.guard.alarmRadius = value; }
    );

    this.addGroup("Pièce");
    this.addSlider(
      "Portée maximale",
      ranges.coinMaxRange,
      () => CONFIG.coin.maxRange,
      (value) => { CONFIG.coin.maxRange = value; }
    );
    this.addSlider(
      "Rayon du bruit",
      ranges.coinNoiseRadius,
      () => CONFIG.coin.noiseRadius,
      (value) => { CONFIG.coin.noiseRadius = value; }
    );
    this.addSlider(
      "Nombre au reset",
      ranges.coinCount,
      () => levelManager.level.coins,
      (value) => { levelManager.level.coins = value; }
    );
    this.addSlider(
      "Durée du ping",
      ranges.coinPingDuration,
      () => CONFIG.coin.pingDuration,
      (value) => { CONFIG.coin.pingDuration = value; }
    );

    this.addGroup("Alerte");
    this.addSlider(
      "Vitesse remplissage",
      ranges.alertFillRate,
      () => CONFIG.alert.fillRate,
      (value) => { CONFIG.alert.fillRate = value; }
    );
    this.addSlider(
      "Vitesse baisse",
      ranges.alertDecayRate,
      () => CONFIG.alert.decayRate,
      (value) => { CONFIG.alert.decayRate = value; }
    );

    this.addGroup("Butin");
    this.addSlider(
      "Rayon ramassage",
      ranges.lootPickupRadius,
      () => CONFIG.loot.pickupRadius,
      (value) => { CONFIG.loot.pickupRadius = value; }
    );

    this.addGroup("Son et effets");
    this.addSlider(
      "Volume",
      ranges.audioVolume,
      () => CONFIG.audio.volume,
      (value) => { CONFIG.audio.volume = value; }
    );
    this.addSlider(
      "Intensité tremblement",
      ranges.shakeIntensity,
      () => CONFIG.feedback.shakeIntensity,
      (value) => { CONFIG.feedback.shakeIntensity = value; }
    );
    this.addSlider(
      "Intensité vignette",
      ranges.vignetteIntensity,
      () => CONFIG.feedback.vignetteIntensity,
      (value) => { CONFIG.feedback.vignetteIntensity = value; }
    );
    const muteRow = createDiv();
    muteRow.addClass("admin-panel__row");
    muteRow.parent(this.content);
    this.muteButton = createButton();
    this.muteButton.parent(muteRow);
    this.muteButton.mousePressed(() => {
      audioManager.toggleMute();
      this.refreshMuteButton();
    });
    this.refreshMuteButton();

    this.addGroup("Lumière");
    this.addToggle(
      "Éclairage",
      () => CONFIG.lighting.enabled,
      (value) => { CONFIG.lighting.enabled = value; }
    );
    this.addSlider(
      "Obscurité",
      ranges.lightingDarkness,
      () => CONFIG.lighting.darkness,
      (value) => { CONFIG.lighting.darkness = value; }
    );
    this.addSlider(
      "Rayon lumière voleur",
      ranges.thiefLightRadius,
      () => CONFIG.lighting.thiefLightRadius,
      (value) => { CONFIG.lighting.thiefLightRadius = value; }
    );
    this.addSlider(
      "Lumière ambiante",
      ranges.lightingAmbient,
      () => CONFIG.lighting.ambient,
      (value) => { CONFIG.lighting.ambient = value; }
    );
    this.addToggle(
      "Ombres portées",
      () => CONFIG.lighting.shadows,
      (value) => { CONFIG.lighting.shadows = value; }
    );
    this.addSlider(
      "Résolution éclairage",
      ranges.lightingResolution,
      () => CONFIG.lighting.resolutionScale,
      (value) => {
        CONFIG.lighting.resolutionScale = value;
        lightingSystem.rebuild();
      }
    );

    this.addGroup("Rendu");
    this.addGroup("Interface");
    this.addSlider("Taille de l'interface", ranges.uiScale,
      () => CONFIG.ui.scale === "auto" ? 0 : Number(CONFIG.ui.scale),
      (value) => { setUiScale(value === 0 ? "auto" : Math.max(0.8, value)); });
    this.addSlider("Hauteur HUD", ranges.hudHeight,
      () => CONFIG.ui.hudHeight,
      (value) => {
        const playableTop = CONFIG.ui.hudHeight + CONFIG.art.wallHeight;
        CONFIG.ui.hudHeight = value;
        CONFIG.art.wallHeight = playableTop - value;
        hud.rebuild();
        floorRenderer.rebuild(levelManager.level, levelManager.currentLevel);
      });
    this.addSlider("Opacité HUD", ranges.hudOpacity,
      () => CONFIG.ui.hudOpacity,
      (value) => { CONFIG.ui.hudOpacity = value; hud.rebuild(); });
    this.addSlider("Durée aide", ranges.helpDuration,
      () => CONFIG.ui.helpDuration,
      (value) => { CONFIG.ui.helpDuration = value; });
    this.addSlider("Flou panneau", ranges.panelBlur,
      () => CONFIG.ui.panelBlur,
      (value) => { CONFIG.ui.panelBlur = value; });
    this.addToggle(
      "Vue illustrée",
      () => CONFIG.art.enabled,
      (value) => { CONFIG.art.enabled = value; }
    );
    this.addSlider(
      "Obscurité globale",
      ranges.lightingDarkness,
      () => CONFIG.lighting.darkness,
      (value) => { CONFIG.lighting.darkness = value; }
    );
    this.addSlider(
      "Lumière ambiante",
      ranges.lightingAmbient,
      () => CONFIG.lighting.ambient,
      (value) => { CONFIG.lighting.ambient = value; }
    );
    this.addSlider("Hauteur relief", ranges.reliefHeight,
      () => CONFIG.art.reliefHeight,
      (value) => {
        CONFIG.art.reliefHeight = value;
        propRenderer.clearCache();
      });
    this.addSlider("Opacité quadrillage", ranges.gridOpacity,
      () => CONFIG.art.gridOpacity,
      (value) => {
        CONFIG.art.gridOpacity = value;
        floorRenderer.rebuild(levelManager.level, levelManager.currentLevel);
      });
    this.addSlider("Poussière éclairée", ranges.dustAmount,
      () => CONFIG.art.dustAmount,
      (value) => { CONFIG.art.dustAmount = value; });
    this.addSlider("Inclinaison voleur", ranges.leanAmount,
      () => CONFIG.art.leanAmount,
      (value) => { CONFIG.art.leanAmount = value; });
    this.addSlider("Taille dalles", ranges.floorTileSize,
      () => CONFIG.art.floorTileSize,
      (value) => { CONFIG.art.floorTileSize = value; floorRenderer.rebuild(levelManager.level, levelManager.currentLevel); });
    this.addSlider("Luminosité sol", ranges.floorBrightness,
      () => CONFIG.art.floorBrightness,
      (value) => { CONFIG.art.floorBrightness = value; floorRenderer.rebuild(levelManager.level, levelManager.currentLevel); });
    this.addSlider("Opacité joints", ranges.jointOpacity,
      () => CONFIG.art.jointOpacity,
      (value) => { CONFIG.art.jointOpacity = value; floorRenderer.rebuild(levelManager.level, levelManager.currentLevel); });
    this.addSlider("Hauteur mur", ranges.wallHeight,
      () => CONFIG.art.wallHeight,
      (value) => { CONFIG.art.wallHeight = value; floorRenderer.rebuild(levelManager.level, levelManager.currentLevel); });
    this.addSlider("Décalage base", ranges.baseOffset,
      () => CONFIG.art.baseOffset,
      (value) => { CONFIG.art.baseOffset = value; });
    this.addSlider("Plafond sprites", ranges.maxSpriteHeightRatio,
      () => CONFIG.art.maxSpriteHeightRatio,
      (value) => { CONFIG.art.maxSpriteHeightRatio = value; });
    this.addSlider(
      "Épaisseur des murs",
      ranges.wallThickness,
      () => CONFIG.art.wallThickness,
      (value) => {
        CONFIG.art.wallThickness = value;
        floorRenderer.rebuild(levelManager.level, levelManager.currentLevel);
      }
    );
    this.addSlider(
      "Décalage des ombres",
      ranges.artShadowOffset,
      () => CONFIG.art.shadowOffset,
      (value) => {
        CONFIG.art.shadowOffset = value;
        propRenderer.clearCache();
      }
    );
    this.addSlider(
      "Balancement",
      ranges.animationBob,
      () => CONFIG.anim.bob,
      (value) => { CONFIG.anim.bob = value; }
    );
    this.addSlider(
      "Rotation de recherche",
      ranges.artSwing,
      () => CONFIG.anim.searchConeSwing,
      (value) => { CONFIG.anim.searchConeSwing = value; }
    );

    this.addGroup("Personnages");
    this.addSlider("Échelle", ranges.characterScale,
      () => CONFIG.art.characterScale,
      (value) => { CONFIG.art.characterScale = value; });
    this.addSlider("Ratio de hauteur", ranges.characterHeightRatio,
      () => CONFIG.art.characterHeightRatio,
      (value) => { CONFIG.art.characterHeightRatio = value; });
    this.addSlider("Cadence de marche", ranges.walkRate,
      () => CONFIG.art.walkRate,
      (value) => { CONFIG.art.walkRate = value; });
    for (const direction of ["down", "up", "right", "left"]) {
      this.addSlider(`Lampe ${direction} X`, ranges.torchOffset,
        () => CONFIG.art.torchOffset[direction].x,
        (value) => { CONFIG.art.torchOffset[direction].x = value; });
      this.addSlider(`Lampe ${direction} Y`, ranges.torchOffset,
        () => CONFIG.art.torchOffset[direction].y,
        (value) => { CONFIG.art.torchOffset[direction].y = value; });
    }
    this.addSlider("Intensité faisceaux", ranges.guardBeamIntensity,
      () => CONFIG.art.guardBeamIntensity,
      (value) => { CONFIG.art.guardBeamIntensity = value; });

    this.addGroup("Temps");
    this.addSlider(
      "Échelle des limites",
      ranges.timeScale,
      () => CONFIG.time.scale,
      (value) => { CONFIG.time.scale = value; }
    );

    this.addGroup("Caméras");
    this.addSlider("Vitesse remplissage", ranges.cameraFillRate,
      () => CONFIG.camera.fillRate,
      (value) => { CONFIG.camera.fillRate = value; });
    this.addSlider("Détection instantanée", ranges.cameraInstantRadiusRatio,
      () => CONFIG.camera.instantRadiusRatio,
      (value) => { CONFIG.camera.instantRadiusRatio = value; });
    this.addSlider("Cooldown", ranges.cameraCooldown,
      () => CONFIG.camera.cooldown,
      (value) => { CONFIG.camera.cooldown = value; });
    this.addSlider("Rayon d'alerte", ranges.cameraAlertRadius,
      () => CONFIG.camera.alertRadius,
      (value) => { CONFIG.camera.alertRadius = value; });
    this.addSlider("Saut d'alerte", ranges.cameraAlertJump,
      () => CONFIG.camera.alertJump,
      (value) => { CONFIG.camera.alertJump = value; });
    this.addSlider("Vitesse balayage", ranges.cameraSweepSpeed,
      () => CONFIG.camera.sweepSpeedMult,
      (value) => { CONFIG.camera.sweepSpeedMult = value; });

    this.addGroup("Poids par état");
    for (const [stateName, profile] of Object.entries(CONFIG.guard.profiles)) {
      for (const behaviorName of Object.keys(profile)) {
        this.addSlider(
          `${stateName} · ${behaviorName}`,
          ranges.behaviorWeight,
          () => profile[behaviorName],
          (value) => { profile[behaviorName] = value; }
        );
      }
    }

    this.content.hide();
    this.container.hide();
  }

  addGroup(titleText) {
    const title = createDiv(titleText);
    title.addClass("admin-panel__group");
    title.parent(this.content);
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

    const updateLabel = () => {
      const value = Number(slider.value());
      label.html(`${labelText} : ${value.toFixed(range.decimals)}`);
    };
    const update = () => {
      const value = Number(slider.value());
      setValue(value);
      updateLabel();
    };
    slider.input(update);
    updateLabel();
    this.controls.push({ slider, getValue, updateLabel });
  }

  addToggle(labelText, getValue, setValue) {
    const row = createDiv();
    row.addClass("admin-panel__row");
    row.parent(this.content);
    const button = createButton();
    button.parent(row);
    const updateLabel = () => {
      button.html(`${labelText} : ${getValue() ? "oui" : "non"}`);
    };
    button.mousePressed(() => {
      setValue(!getValue());
      updateLabel();
    });
    updateLabel();
    this.toggleControls.push({ updateLabel });
  }

  refresh() {
    for (let i = 0; i < this.controls.length; i++) {
      const control = this.controls[i];
      control.slider.value(control.getValue());
      control.updateLabel();
    }
    for (let i = 0; i < this.toggleControls.length; i++) {
      this.toggleControls[i].updateLabel();
    }
    this.refreshMuteButton();
  }

  refreshMuteButton() {
    if (!this.muteButton) return;
    this.muteButton.html(audioManager.muted ? "Réactiver le son" : "Muet");
  }

  toggleVisibility() {
    if (!CONFIG.ADMIN) return;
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
