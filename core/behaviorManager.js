class BehaviorManager {
  constructor(vehicle) {
    this.vehicle = vehicle;
    this.behaviors = [];
    this.weightedForces = {};
    this.steeringForce = createVector(0, 0);
  }

  add(name, fn, weight = 1) {
    const existing = this.getBehavior(name);
    if (existing) {
      existing.fn = fn;
      existing.weight = weight;
      return existing;
    }
    const behavior = { name, fn, weight, active: true };
    this.behaviors.push(behavior);
    this.weightedForces[name] = createVector(0, 0);
    return behavior;
  }

  remove(name) {
    this.behaviors = this.behaviors.filter((behavior) => behavior.name !== name);
    delete this.weightedForces[name];
  }

  activate(name) {
    const behavior = this.getBehavior(name);
    if (behavior) behavior.active = true;
  }

  deactivate(name) {
    const behavior = this.getBehavior(name);
    if (behavior) behavior.active = false;
  }

  changeWeight(name, weight) {
    const behavior = this.getBehavior(name);
    if (behavior) behavior.weight = weight;
  }

  getBehavior(name) {
    return this.behaviors.find((behavior) => behavior.name === name);
  }

  setProfile(profile) {
    for (let i = 0; i < this.behaviors.length; i++) {
      const behavior = this.behaviors[i];
      if (Object.prototype.hasOwnProperty.call(profile, behavior.name)) {
        behavior.active = true;
        behavior.weight = profile[behavior.name];
      } else {
        behavior.active = false;
        this.weightedForces[behavior.name].set(0, 0);
      }
    }
  }

  getSteeringForce(ctx) {
    this.steeringForce.set(0, 0);
    for (let i = 0; i < this.behaviors.length; i++) {
      const behavior = this.behaviors[i];
      const debugForce = this.weightedForces[behavior.name];
      if (!behavior.active || behavior.weight === 0) {
        debugForce.set(0, 0);
        continue;
      }
      const force = behavior.fn(ctx);
      debugForce.set(force).mult(behavior.weight);
      this.steeringForce.add(debugForce);
    }
    this.steeringForce.limit(this.vehicle.maxForce);
    return this.steeringForce;
  }
}
