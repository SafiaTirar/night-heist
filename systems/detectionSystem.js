class DetectionSystem {
  static update(subject, visionResult, settings) {
    const elapsedSeconds = deltaTime / 1000;
    const previous = subject.detectionLevel;
    const distanceRatio = Math.min(
      1,
      visionResult.distance / Math.max(1, visionResult.effectiveRadius)
    );

    if (settings.useInstant && visionResult.visible &&
        distanceRatio <= settings.instantRadiusRatio) {
      subject.detectionLevel = 1;
    } else if (settings.useClose && visionResult.closeVisible) {
      subject.detectionLevel += settings.closeFillRate * elapsedSeconds;
    } else if (visionResult.visible) {
      let multiplier = 1;
      if (settings.useDistanceCurve) {
        const blend = constrain((distanceRatio - 0.3) / 0.7, 0, 1);
        const proximityFactor = 1 - distanceRatio * 0.5;
        multiplier = proximityFactor * lerp(
          settings.nearFillMult,
          settings.farFillMult,
          blend
        );
      }
      subject.detectionLevel += settings.fillRate * multiplier * elapsedSeconds;
    } else {
      subject.detectionLevel -= settings.decayRate * elapsedSeconds;
    }

    subject.detectionLevel = constrain(subject.detectionLevel, 0, 1);
    return {
      previous,
      current: subject.detectionLevel,
      crossedQuestion: previous < settings.questionThreshold &&
        subject.detectionLevel >= settings.questionThreshold,
      reachedAlert: previous < settings.alertThreshold &&
        subject.detectionLevel >= settings.alertThreshold,
    };
  }
}
