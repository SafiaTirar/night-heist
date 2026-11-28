class GameEvents {
  constructor() {
    this.listeners = {};
  }

  on(name, fn) {
    if (!this.listeners[name]) this.listeners[name] = [];
    this.listeners[name].push(fn);
  }

  emit(name, data) {
    const callbacks = this.listeners[name] || [];
    for (let i = 0; i < callbacks.length; i++) {
      callbacks[i](data);
    }
  }
}

const GAME_EVENTS = new GameEvents();
