// game.js — the match state machine and the 60fps loop: title, round
// intro, fight, KO, round end and the winner screen. One frame does input,
// physics, combat, particles and drawing, in that order.

import { FLOOR_Y, ROUND_TIME, ROUNDS_TO_WIN, TIMING, VIEW } from './config.js';
import { FIGHTERS, makeFighterState } from './fighters.js';
import { Input, P1_KEYS, P2_KEYS } from './input.js';
import { SoundBank } from './audio.js';
import { Particles } from './particles.js';
import { integrate, separateBodies, setState } from './physics.js';
import { maybeSpawnProjectile, resolveAttack, stepProjectiles, tryAttack } from './combat.js';
import { drawScene, drawTitle } from './render.js';

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input();
    this.input.attach(canvas);
    this.sfx = new SoundBank();
    this.frame = 0;
    this.mode = 'title'; // title | intro | fight | roundEnd | matchEnd
    this.modeFrame = 0;
    this.match = null;
    this.banner = null;
    this.bannerColor = '#ffffff';
    this.subBanner = null;
    this.bannerAlpha = 1;
    this.winner = null;
    this._raf = 0;
    this._last = 0;
    this.frozen = false; // demo poses for screenshots: render, never advance
  }

  start() {
    const loop = (t) => {
      this._raf = requestAnimationFrame(loop);
      // Fixed 60fps steps, decoupled from the display refresh rate.
      if (!this._last) this._last = t;
      let steps = 0;
      while (t - this._last >= 1000 / 60 && steps < 4) {
        this._last += 1000 / 60;
        this.step();
        steps++;
      }
      if (steps === 4) this._last = t;
    };
    this._raf = requestAnimationFrame(loop);
  }

  newMatch() {
    const p1 = makeFighterState(FIGHTERS.ash, 300, 1);
    const p2 = makeFighterState(FIGHTERS.brine, VIEW.width - 300, -1);
    this.match = {
      p1, p2,
      round: 1,
      timeLeft: ROUND_TIME,
      projectiles: [],
      particles: new Particles(),
      frame: 0,
    };
    this.winner = null;
    this.setMode('intro');
    this.showBanner(`ROUND ${this.match.round}`, '#ffffff', 'Get ready…');
  }

  setMode(mode) {
    this.mode = mode;
    this.modeFrame = 0;
  }

  showBanner(text, color, sub) {
    this.banner = text;
    this.bannerColor = color ?? '#ffffff';
    this.subBanner = sub ?? null;
    this.bannerAlpha = 1;
  }

  clearBanner() {
    this.banner = null;
    this.subBanner = null;
  }

  step() {
    this.frame++;
    const input = this.input;

    if (this.mode === 'title') {
      if (input.confirmPressed() || input.clickConsumed()) {
        this.sfx.ensure();
        this.sfx.click();
        this.newMatch();
      }
      input.endFrame();
      drawTitle(this.ctx, this.frame);
      return;
    }

    // A frozen demo pose (screenshots): render the scene exactly as set,
    // never advancing timers, attacks or particles.
    if (this.frozen) {
      input.endFrame();
      const ui = this.mode === 'matchEnd'
        ? { banner: `${this.winner.def.name} WINS!`, bannerColor: this.winner.def.accent, subBanner: 'Press ENTER to fight again', bannerAlpha: 1 }
        : this.bannerUi();
      drawScene(this.ctx, this.match, { shake: 0 }, ui);
      return;
    }

    if (this.mode === 'matchEnd') {
      this.modeFrame++;
      this.match.particles.update();
      if (input.confirmPressed() || input.clickConsumed()) {
        this.sfx.click();
        this.newMatch();
      }
      input.endFrame();
      const ui = { banner: `${this.winner.def.name} WINS!`, bannerColor: this.winner.def.accent, subBanner: 'Press ENTER to fight again', bannerAlpha: 1 };
      drawScene(this.ctx, this.match, { shake: 0 }, ui);
      return;
    }

    const m = this.match;
    m.frame++;
    this.modeFrame++;

    if (this.mode === 'intro') {
      if (this.modeFrame === 90) {
        this.showBanner('FIGHT!', '#ffd166', null);
        this.sfx.roundStart();
      }
      if (this.modeFrame >= TIMING.intro) {
        this.clearBanner();
        this.setMode('fight');
      }
      input.endFrame();
      drawScene(this.ctx, m, { shake: 0 }, this.bannerUi());
      return;
    }

    if (this.mode === 'roundEnd') {
      m.particles.update();
      if (this.modeFrame >= TIMING.roundEnd) this.nextRoundOrEnd();
      input.endFrame();
      drawScene(this.ctx, m, { shake: 0 }, this.bannerUi());
      return;
    }

    // ---- fight mode ----
    // Hit-stop freezes both fighters for a few frames after a clean hit.
    if (this._hitStop > 0) {
      this._hitStop--;
      m.particles.update();
      input.endFrame();
      drawScene(this.ctx, m, { shake: this._shake }, this.bannerUi());
      return;
    }

    m.timeLeft -= 1 / 60;
    const p1 = m.p1;
    const p2 = m.p2;
    const fx = { hitStop: 0, shake: 0, x: 0, y: 0, heavy: false, blocked: false };

    this.updateFighter(p1, input.readPlayer(P1_KEYS, p1.facing), p2, fx);
    this.updateFighter(p2, input.readPlayer(P2_KEYS, p2.facing), p1, fx);
    maybeSpawnProjectile(p1, m.projectiles);
    maybeSpawnProjectile(p2, m.projectiles);
    stepProjectiles(m.projectiles, p1, p2, fx, this.sfx);

    // Face each other, then keep bodies apart.
    p1.facing = p1.x < p2.x ? 1 : -1;
    p2.facing = -p1.facing;
    separateBodies(p1, p2);

    // Sparks + shake from whatever the combat step reported.
    if (fx.hitStop > 0) {
      this._hitStop = fx.hitStop;
      this._shake = fx.shake;
      const color = fx.blocked ? '#9fd8ff' : (fx.heavy ? '#ffb347' : '#ffe066');
      m.particles.spark(fx.x, fx.y, color, fx.heavy ? 22 : 14, fx.heavy ? 7 : 5);
      if (fx.heavy) m.particles.ring(fx.x, fx.y, color);
    } else {
      this._shake = Math.max(0, (this._shake ?? 0) - 1);
    }
    m.particles.update();

    const loser = p1.health <= 0 ? p1 : p2.health <= 0 ? p2 : null;
    const timedOut = m.timeLeft <= 0;
    if (loser || timedOut) {
      const roundWinner = loser ? (loser === p1 ? p2 : p1) : (p1.health >= p2.health ? p1 : p2);
      roundWinner.roundsWon++;
      this.sfx.ko();
      this._shake = 12;
      if (loser) {
        this.showBanner('K.O.!', '#ff5a4e', `${roundWinner.def.name} takes the round`);
      } else {
        this.showBanner('TIME!', '#ffd166', `${roundWinner.def.name} takes the round`);
      }
      this.setMode('roundEnd');
    }

    input.endFrame();
    drawScene(this.ctx, m, { shake: this._shake ?? 0 }, this.bannerUi());
  }

  bannerUi() {
    return { banner: this.banner, bannerColor: this.bannerColor, subBanner: this.subBanner, bannerAlpha: this.bannerAlpha };
  }

  nextRoundOrEnd() {
    const m = this.match;
    const p1 = m.p1;
    const p2 = m.p2;
    if (p1.roundsWon >= ROUNDS_TO_WIN || p2.roundsWon >= ROUNDS_TO_WIN) {
      this.winner = p1.roundsWon >= ROUNDS_TO_WIN ? p1 : p2;
      this.setMode('matchEnd');
      this.clearBanner();
      return;
    }
    m.round++;
    const won1 = p1.roundsWon;
    const won2 = p2.roundsWon;
    const fresh1 = makeFighterState(FIGHTERS.ash, 300, 1);
    const fresh2 = makeFighterState(FIGHTERS.brine, VIEW.width - 300, -1);
    fresh1.roundsWon = won1;
    fresh2.roundsWon = won2;
    m.p1 = fresh1;
    m.p2 = fresh2;
    m.timeLeft = ROUND_TIME;
    m.projectiles = [];
    m.particles = new Particles();
    this.setMode('intro');
    this.showBanner(`ROUND ${m.round}`, '#ffffff', 'Get ready…');
  }

  /** One fighter's input -> movement -> attack state for this frame. */
  updateFighter(f, ctl, foe, fx) {
    f.stateFrame++;
    if (f.attackCooldown > 0) f.attackCooldown--;
    if (f.state === 'ko') {
      f.vx = 0;
      integrate(f);
      return;
    }

    // Recover from a hit or a block after its stun frames.
    const stun = f.state === 'hit' ? 14 : f.state === 'block' ? 10 : 0;
    if (stun > 0 && f.stateFrame >= stun) setState(f, 'idle');

    // An attack runs its own timeline; nothing else can interrupt it.
    if (f.state === 'attack') {
      const move = f.def.moves[f.attack];
      const total = move.startup + move.active + move.recover;
      if (f.stateFrame >= total) {
        f.attack = null;
        setState(f, 'idle');
      } else {
        resolveAttack(f, foe, fx, this.sfx);
        f.vx = 0;
        integrate(f);
        return;
      }
    }

    if (f.state === 'hit' || f.state === 'block') {
      f.vx *= 0.8;
      integrate(f);
      return;
    }

    // Grounded controls.
    f.blocking = false;
    f.crouching = false;
    if (f.y === 0) {
      if (ctl.down) {
        f.crouching = true;
        setState(f, 'crouch');
        f.vx = 0;
      } else if (ctl.away && !ctl.toward) {
        f.blocking = true;
        setState(f, 'idle');
        f.vx = 0;
      } else if (ctl.left || ctl.right) {
        const dir = ctl.left ? -1 : 1;
        f.vx = dir * f.def.speed;
        setState(f, 'walk');
        if (this.frame % 24 === 0) this.match.particles.dust(f.x, FLOOR_Y, 1);
      } else {
        f.vx = 0;
        setState(f, 'idle');
      }
      if (ctl.up) {
        f.vy = f.def.jump;
        f.y += 1;
        setState(f, 'jump');
        this.sfx.jump();
        this.match.particles.dust(f.x, FLOOR_Y, 4);
      }
    } else {
      // Air control: gentle steering, no new attacks except the air move.
      if (ctl.left) f.vx = Math.max(f.vx - 0.3, -f.def.speed);
      if (ctl.right) f.vx = Math.min(f.vx + 0.3, f.def.speed);
    }

    // Attacks (grounded or air).
    if (ctl.jab) tryAttack(f, f.y > 0 ? 'air' : 'jab', this.sfx);
    else if (ctl.heavy) tryAttack(f, 'heavy', this.sfx);
    else if (ctl.sweep) tryAttack(f, 'sweep', this.sfx);
    else if (ctl.special) tryAttack(f, 'special', this.sfx);

    integrate(f);
  }
}
