// shots.js — deterministic demo scenes for the entry's own screenshots.
// `?shot=title|fight|ko|winner` poses the game exactly as a real match
// would look at that moment, so a headless browser can capture it.
// Nothing here changes how the game plays; it only sets the opening state.

import { FIGHTERS } from './fighters.js';
import { setState } from './physics.js';

/** Apply a `shot` query param to a fresh game, or leave it untouched. */
export function applyShot(game) {
  const shot = new URLSearchParams(window.location.search).get('shot');
  if (!shot) return;
  if (shot === 'title') return; // the title screen is the default mode

  game.newMatch();
  const m = game.match;
  const p1 = m.p1;
  const p2 = m.p2;

  if (shot === 'fight') {
    // Mid-fight: Ash mid-jab with sparks on Brine, both bars part-drained.
    game.frozen = true;
    game.setMode('fight');
    game.clearBanner();
    p1.x = 400; p2.x = 500;
    p1.health = 68; p2.health = 82;
    p1.meter = 55; p2.meter = 30;
    m.timeLeft = 47;
    p1.attack = 'jab';
    setState(p1, 'attack');
    p1.stateFrame = FIGHTERS.ash.moves.jab.startup + 1;
    setState(p2, 'hit');
    p2.stateFrame = 6; // past the white hit-flash, still reeling
    m.particles.spark(468, 350, '#ffe066', 26, 7);
    m.particles.ring(468, 350, '#ffe066');
    m.particles.spark(468, 350, '#ffffff', 10, 4);
    m.particles.dust(400, 452, 4);
  } else if (shot === 'ko') {
    // The KO frame: Brine down, Ash standing over him, round pips split.
    game.frozen = true;
    game.setMode('roundEnd');
    game.modeFrame = 20;
    p1.x = 430; p2.x = 560;
    p1.health = 41; p2.health = 0;
    p1.roundsWon = 1;
    m.timeLeft = 23;
    setState(p2, 'ko');
    m.particles.spark(560, 330, '#ffb347', 26, 8);
    m.particles.ring(560, 330, '#ffb347');
    m.particles.dust(560, 452, 8);
    game.showBanner('K.O.!', '#ff5a4e', 'ASH takes the round');
  } else if (shot === 'winner') {
    // Match over: Ash has both rounds, Brine is down, winner banner up.
    game.newMatch();
    const mm = game.match;
    mm.p1.roundsWon = 2;
    mm.p1.health = 57;
    mm.p2.health = 0;
    setState(mm.p2, 'ko');
    mm.p1.x = 420; mm.p2.x = 580;
    mm.timeLeft = 12;
    game.winner = mm.p1;
    game.frozen = true;
    game.setMode('matchEnd');
    game.clearBanner();
    mm.particles.dust(580, 452, 6);
  }
}
