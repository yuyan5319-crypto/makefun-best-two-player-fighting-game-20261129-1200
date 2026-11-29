// combat.js — starting attacks, resolving hits, blocking, projectiles and
// the hit-stop / screen-shake feel. A move's life is startup -> active ->
// recover; only the active frames can land, and only once per swing.

import { CHIP_DAMAGE, FLOOR_Y, HIT_STOP } from './config.js';
import { attackHitbox } from './fighters.js';
import { bodyBox, rectsOverlap, setState } from './physics.js';

/** Try to start a move for `f`. Returns true when the move began. */
export function tryAttack(f, moveKey, sfx) {
  const move = f.def.moves[moveKey];
  if (!move) return false;
  if (f.state === 'attack' || f.state === 'hit' || f.state === 'ko') return false;
  if (moveKey === 'special') {
    if (f.attackCooldown > 0 || f.meter < 25) return false;
    f.meter -= 25;
  }
  if (f.y > 0 && moveKey !== 'air') return false; // grounded moves need the floor
  if (f.y === 0 && moveKey === 'air') return false;
  f.attack = moveKey;
  f.attackHasHit = false;
  setState(f, 'attack');
  if (moveKey === 'special') sfx.fireball();
  else sfx.swing();
  return true;
}

/** Spawn a projectile when a special reaches its active frames. */
export function maybeSpawnProjectile(f, projectiles) {
  const move = f.def.moves.special;
  if (f.attack !== 'special' || f.attackHasHit) return;
  const frame = f.stateFrame;
  if (frame < move.startup || frame >= move.startup + move.active) return;
  f.attackHasHit = true; // one projectile per special
  f.attackCooldown = move.cooldown;
  projectiles.push({
    x: f.x + f.facing * (f.def.width / 2 + 14),
    y: FLOOR_Y - f.y - f.def.height * 0.62,
    vx: f.facing * move.speed,
    r: 13,
    damage: move.damage,
    owner: f,
    color: move.color,
    life: 130,
  });
}

/**
 * Resolve one attacker's active frames against the defender.
 * Returns 'hit' | 'block' | null. `fx` receives { hitStop, shake, x, y, heavy }
 * for the game loop to play.
 */
export function resolveAttack(att, def, fx, sfx) {
  const move = att.def.moves[att.attack];
  if (!move || move.kind === 'projectile') return null;
  const frame = att.stateFrame;
  if (frame < move.startup || frame >= move.startup + move.active) return null;
  if (att.attackHasHit) return null;
  const box = attackHitbox(att);
  if (!box) return null;
  // Attack boxes are measured from the floor upward; convert to canvas coords.
  const atkBox = { x: box.x, y: FLOOR_Y - att.y - box.y - box.h, w: box.w, h: box.h };
  if (!rectsOverlap(atkBox, bodyBox(def))) return null;
  att.attackHasHit = true;

  const blocked = isBlocking(def, att, move);
  const dmg = blocked ? CHIP_DAMAGE : move.damage;
  def.health = Math.max(0, def.health - dmg);
  if (!blocked) att.meter = Math.min(100, att.meter + 12);
  def.meter = Math.min(100, def.meter + 6);

  const sparkX = def.x - def.facing * def.def.width / 2;
  const sparkY = FLOOR_Y - def.y - def.def.height * 0.55;
  fx.hitStop = HIT_STOP[att.attack] ?? 5;
  fx.shake = att.attack === 'heavy' ? 7 : 4;
  fx.x = sparkX;
  fx.y = sparkY;
  fx.heavy = att.attack === 'heavy' || att.attack === 'sweep';
  fx.blocked = blocked;

  if (blocked) {
    setState(def, 'block');
    def.vx = att.facing * 2;
    sfx.block();
  } else {
    setState(def, 'hit');
    def.vx = att.facing * (move.knockback ?? 3);
    if (att.attack === 'sweep') { def.vx = att.facing * 5; }
    if (att.attack === 'heavy') sfx.heavyHit(); else sfx.hit();
    if (def.health <= 0) setState(def, 'ko');
  }
  return blocked ? 'block' : 'hit';
}

/** A defender blocks when holding away (or down for low attacks) on the ground. */
export function isBlocking(def, att, move) {
  if (def.y > 0 || def.state === 'ko' || def.state === 'hit') return false;
  if (move.height === 'low') return def.crouching; // sweeps only lose to low block
  return def.blocking;
}

/** Move projectiles, hit the opponent, and cull spent ones. */
export function stepProjectiles(projectiles, a, b, fx, sfx) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const p = projectiles[i];
    p.x += p.vx;
    p.life -= 1;
    const target = p.owner === a ? b : a;
    const hitBox = { x: p.x - p.r, y: p.y - p.r, w: p.r * 2, h: p.r * 2 };
    let remove = p.life <= 0 || p.x < 20 || p.x > 940;
    if (!remove && target.state !== 'ko' && rectsOverlap(hitBox, bodyBox(target))) {
      remove = true;
      const blocked = isBlocking(target, p.owner, { height: 'mid' });
      const dmg = blocked ? CHIP_DAMAGE : p.damage;
      target.health = Math.max(0, target.health - dmg);
      fx.hitStop = HIT_STOP.projectile;
      fx.shake = 5;
      fx.x = p.x;
      fx.y = p.y;
      fx.heavy = false;
      fx.blocked = blocked;
      if (blocked) { setState(target, 'block'); sfx.block(); }
      else {
        setState(target, 'hit');
        target.vx = Math.sign(p.vx) * 4;
        sfx.hit();
        if (target.health <= 0) setState(target, 'ko');
      }
    }
    if (remove) projectiles.splice(i, 1);
  }
}
