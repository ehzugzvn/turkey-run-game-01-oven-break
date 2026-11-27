// main.js — bootstrap for Oven Break. Reads ?shot=title|play|caught|
// escaped&seed=N from the URL for deterministic screenshots, otherwise
// starts a fresh run. No network, no libraries: just the canvas.
import { createGame } from './game.js';
import { SHOT_NAMES } from './shots.js';

const canvas = document.getElementById('game');
const game = createGame(canvas);

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seed = Number.parseInt(params.get('seed') || '1', 10) || 1;

if (shot && SHOT_NAMES.includes(shot)) {
  game.applyShot(shot, seed);
  document.title = `Oven Break — shot: ${shot}`;
} else {
  // A normal visit starts on the title screen; the player starts the run.
  game.world.screen = 'title';
}

// Expose a small handle for automated playtests (and curious players).
window.__ovenBreak = game;

game.start();
