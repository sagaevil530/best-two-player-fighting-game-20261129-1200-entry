// Ember Clash — input. One clear job: turn raw keyboard events into clean
// per-player held / just-pressed signals the game loop consumes each frame.

import { PLAYER_KEYS, GLOBAL_KEYS } from './config.js';

export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set(); // edge-triggered: consumed once per frame
    this.anyKey = false;
    this.onFirstGesture = null;
    this._gestured = false;

    window.addEventListener('keydown', (event) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(event.code)) {
        event.preventDefault();
      }
      if (!event.repeat) this.pressed.add(event.code);
      this.held.add(event.code);
      this.anyKey = true;
      if (!this._gestured) {
        this._gestured = true;
        if (typeof this.onFirstGesture === 'function') this.onFirstGesture();
      }
    });
    window.addEventListener('keyup', (event) => {
      this.held.delete(event.code);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
    });
  }

  // Per-player view: held directions and edge-triggered attacks.
  player(index) {
    const keys = PLAYER_KEYS[index];
    return {
      left: this.held.has(keys.left),
      right: this.held.has(keys.right),
      up: this.held.has(keys.up),
      down: this.held.has(keys.down),
      punch: this.pressed.has(keys.punch),
      kick: this.pressed.has(keys.kick),
      special: this.pressed.has(keys.special),
      confirm: this.pressed.has(keys.confirm),
    };
  }

  global(name) {
    return this.pressed.has(GLOBAL_KEYS[name]);
  }

  // Called at the end of every frame so a press is never read twice.
  endFrame() {
    this.pressed.clear();
    this.anyKey = false;
  }
}
