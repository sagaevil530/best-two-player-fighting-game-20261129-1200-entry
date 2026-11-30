// Ember Clash — bootstrap. One clear job: wire the canvas to the game, honour
// the demo URL modes the screenshots are taken in, and start the loop.

import { Game } from './game.js';

const canvas = document.getElementById('game');
if (!canvas || !canvas.getContext) {
  const fallback = document.getElementById('fallback');
  if (fallback) fallback.hidden = false;
  throw new Error('Ember Clash needs a canvas-capable browser.');
}

const game = new Game(canvas);
game.applyDemoMode(new URLSearchParams(window.location.search));

// Expose the game for play-testing and for the screenshot harness.
window.__emberClash = game;

game.run();
