// main.js — boot: find the canvas, build the game, apply any screenshot
// pose from the URL, and start the loop.

import { Game } from './game.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const game = new Game(canvas);
applyShot(game);
game.start();
