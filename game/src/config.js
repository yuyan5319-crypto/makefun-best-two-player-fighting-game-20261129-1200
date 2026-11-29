// config.js — every tunable number for Ember Clash lives here, so balance
// tweaks never touch the fighting logic itself.

export const VIEW = { width: 960, height: 540 };
export const FLOOR_Y = 452; // y of the arena floor the fighters stand on
export const ARENA = { left: 56, right: VIEW.width - 56 };
export const GRAVITY = 0.55;
export const WALK_SPEED = 3.1;
export const JUMP_SPEED = 11.5;
export const ROUND_TIME = 60; // seconds on the round clock
export const ROUNDS_TO_WIN = 2;
export const HIT_STOP = { jab: 4, heavy: 7, sweep: 6, special: 5, projectile: 6 };
export const CHIP_DAMAGE = 2; // damage a blocked hit still deals

// How long each phase of a round intro / outro lasts, in frames (60fps).
export const TIMING = {
  intro: 150, // "ROUND 1" banner + "FIGHT!" before control unlocks
  roundEnd: 110, // slow-mo KO banner before the next round starts
  matchEnd: 260, // winner screen hold before "press ENTER to play again"
};

// Particle and shake budgets, kept small so the frame stays cheap.
export const FX = { maxParticles: 220, shakeOnHeavy: 7, shakeOnKO: 12 };
