// fighters.js — the two original fighters and their move data.
// Ash is a quick ember fox: low health, fast jab, a fireball special.
// Brine is a slow tide golem: high health, long heavy reach, a rolling
// shockwave special. Every move lists its range, damage, startup frames,
// active frames and recovery frames, so the two play differently.

export const FIGHTERS = {
  ash: {
    id: 'ash',
    name: 'ASH',
    title: 'the Ember Fox',
    color: '#e8491d', // ember orange-red
    dark: '#8f1d0b',
    accent: '#ffb347',
    height: 112,
    width: 50,
    health: 100,
    speed: 3.6,
    jump: 12.2,
    // Silhouette: pointed ears + tail (drawn in render.js from these flags).
    silhouette: 'fox',
    moves: {
      jab: { range: 62, damage: 6, startup: 5, active: 3, recover: 9, knockback: 2.5, height: 'mid' },
      heavy: { range: 86, damage: 12, startup: 11, active: 4, recover: 17, knockback: 6, height: 'mid' },
      sweep: { range: 74, damage: 9, startup: 9, active: 4, recover: 19, knockback: 4, height: 'low' },
      special: { kind: 'projectile', damage: 10, startup: 14, active: 2, recover: 22, cooldown: 150, speed: 7, color: '#ff7a2f' },
      air: { range: 58, damage: 8, startup: 4, active: 6, recover: 8, knockback: 3, height: 'mid' },
    },
  },
  brine: {
    id: 'brine',
    name: 'BRINE',
    title: 'the Tide Golem',
    color: '#1d9e8f', // deep tide teal
    dark: '#0b4f46',
    accent: '#7fe7d4',
    height: 130,
    width: 66,
    health: 120,
    speed: 2.6,
    jump: 10.4,
    silhouette: 'golem',
    moves: {
      jab: { range: 58, damage: 7, startup: 6, active: 3, recover: 11, knockback: 2.5, height: 'mid' },
      heavy: { range: 102, damage: 15, startup: 14, active: 5, recover: 21, knockback: 8, height: 'mid' },
      sweep: { range: 88, damage: 11, startup: 11, active: 4, recover: 22, knockback: 5, height: 'low' },
      special: { kind: 'projectile', damage: 13, startup: 18, active: 2, recover: 26, cooldown: 180, speed: 5, color: '#2fd4ff' },
      air: { range: 66, damage: 10, startup: 5, active: 6, recover: 10, knockback: 4, height: 'mid' },
    },
  },
};

/** A fresh fighter state for a round: position, health, facing and timers. */
export function makeFighterState(def, x, facing) {
  return {
    def,
    x,
    y: 0, // height above the floor; 0 = standing on it
    vx: 0,
    vy: 0,
    facing, // 1 = faces right, -1 = faces left
    health: def.health,
    maxHealth: def.health,
    meter: 0, // 0..100, builds when landing hits; full meter powers the special
    state: 'idle', // idle | walk | jump | crouch | attack | hit | block | ko
    stateFrame: 0, // frames spent in the current state
    attack: null, // active move key, or null
    attackHasHit: false,
    attackCooldown: 0, // frames until the special may be used again
    blocking: false,
    crouching: false,
    roundsWon: 0,
  };
}

/** The hitbox of the fighter's currently active attack, in world space. */
export function attackHitbox(f) {
  const move = f.def.moves[f.attack];
  if (!move || move.kind === 'projectile') return null;
  const reach = f.facing * (f.def.width / 2 + move.range);
  const top = f.crouching ? 34 : 46;
  return {
    x: f.x + (f.facing > 0 ? f.def.width / 2 : -f.def.width / 2 - move.range),
    y: top,
    w: move.range,
    h: f.attack === 'sweep' ? 22 : 30,
    reach,
  };
}
