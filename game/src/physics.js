// physics.js — movement, gravity and body-vs-body collision for the two
// fighters. The arena is a flat floor between two walls; fighters cannot
// pass through each other or leave the stage.

import { ARENA, FLOOR_Y, GRAVITY } from './config.js';

/** Apply velocity and gravity to one fighter, keeping them on the floor. */
export function integrate(f) {
  f.x += f.vx;
  f.y += f.vy;
  if (f.y > 0) {
    f.vy -= GRAVITY;
  } else {
    f.y = 0;
    f.vy = 0;
    if (f.state === 'jump') setState(f, 'idle');
  }
  const half = f.def.width / 2;
  if (f.x < ARENA.left + half) f.x = ARENA.left + half;
  if (f.x > ARENA.right - half) f.x = ARENA.right - half;
}

/** Push two overlapping fighters apart so their bodies never intersect. */
export function separateBodies(a, b) {
  const minGap = (a.def.width + b.def.width) / 2;
  const dx = b.x - a.x;
  const overlap = minGap - Math.abs(dx);
  if (overlap <= 0 || a.y > 0 || b.y > 0) return;
  const push = overlap / 2;
  if (dx >= 0) { a.x -= push; b.x += push; } else { a.x += push; b.x -= push; }
  const halfA = a.def.width / 2;
  const halfB = b.def.width / 2;
  a.x = Math.max(ARENA.left + halfA, Math.min(ARENA.right - halfA, a.x));
  b.x = Math.max(ARENA.left + halfB, Math.min(ARENA.right - halfB, b.x));
}

/** Switch a fighter to a new state, resetting its state clock. */
export function setState(f, state) {
  f.state = state;
  f.stateFrame = 0;
}

/** Rectangle overlap test used for attacks, projectiles and bodies. */
export function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

/** The body box of a fighter, in canvas coordinates (y grows downward). */
export function bodyBox(f) {
  const h = f.crouching ? f.def.height * 0.62 : f.def.height;
  return { x: f.x - f.def.width / 2, y: FLOOR_Y - f.y - h, w: f.def.width, h };
}
