// render.js — everything the player sees: the sunset cliff stage, the two
// fighters drawn as procedural vector silhouettes (no image assets), the
// health bars, meter, timer, round pips and the big banners.

import { ARENA, FLOOR_Y, VIEW } from './config.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

/** Draw the whole scene for one frame. `ui` carries banner text and timers. */
export function drawScene(ctx, match, fx, ui) {
  ctx.save();
  if (fx.shake > 0) {
    ctx.translate((Math.random() - 0.5) * fx.shake, (Math.random() - 0.5) * fx.shake);
  }
  drawStage(ctx, match.frame);
  drawFighter(ctx, match.p1);
  drawFighter(ctx, match.p2);
  drawProjectiles(ctx, match.projectiles);
  match.particles.draw(ctx);
  ctx.restore();
  drawHud(ctx, match);
  drawBanner(ctx, ui);
}

/** Sunset sky, low sun, mountain ridges and the wooden fighting platform. */
export function drawStage(ctx, frame) {
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#2b1a4e');
  sky.addColorStop(0.45, '#7a2d5e');
  sky.addColorStop(0.75, '#e2603a');
  sky.addColorStop(1, '#f7a44a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Low sun with a slow breathing glow.
  const pulse = 1 + Math.sin(frame / 45) * 0.03;
  const sunX = VIEW.width / 2;
  const sunY = 190;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 150 * pulse);
  glow.addColorStop(0, 'rgba(255, 214, 130, 0.95)');
  glow.addColorStop(0.5, 'rgba(255, 150, 80, 0.45)');
  glow.addColorStop(1, 'rgba(255, 150, 80, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 160, sunY - 160, 320, 320);
  ctx.fillStyle = '#ffe6a3';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 52, 0, Math.PI * 2);
  ctx.fill();

  // Two mountain ridges, the far one hazy, the near one dark.
  ridge(ctx, '#5b2a63', 300, [0, 90, 180, 120, 260, 200, 340, 150, 420, 260, 520, 170, 640, 280, 760, 190, 900, 300, 960]);
  ridge(ctx, '#3a1c46', 350, [0, 140, 140, 220, 300, 160, 470, 260, 620, 170, 780, 250, 960, 180]);

  // Wooden platform with posts and rope.
  ctx.fillStyle = '#6b4423';
  ctx.fillRect(ARENA.left - 24, FLOOR_Y, ARENA.right - ARENA.left + 48, 14);
  ctx.fillStyle = '#8a5a2e';
  ctx.fillRect(ARENA.left - 24, FLOOR_Y, ARENA.right - ARENA.left + 48, 5);
  ctx.fillStyle = '#54331a';
  for (let x = ARENA.left - 8; x <= ARENA.right + 8; x += 88) {
    ctx.fillRect(x, FLOOR_Y + 14, 10, 26);
  }
  ctx.strokeStyle = 'rgba(255, 220, 160, 0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(ARENA.left - 24, FLOOR_Y - 26);
  ctx.lineTo(ARENA.right + 24, FLOOR_Y - 26);
  ctx.stroke();

  // Dark ground below the platform.
  ctx.fillStyle = '#1d1026';
  ctx.fillRect(0, FLOOR_Y + 40, VIEW.width, VIEW.height - FLOOR_Y - 40);
}

function ridge(ctx, color, baseY, points) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, baseY + 40);
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], baseY - points[i + 1] * 0.35);
  ctx.lineTo(VIEW.width, baseY + 40);
  ctx.closePath();
  ctx.fill();
}

/** One fighter: a distinct silhouette (fox ears + tail, or golem horns + bulk). */
export function drawFighter(ctx, f) {
  const def = f.def;
  const h = f.crouching ? def.height * 0.62 : def.height;
  const top = FLOOR_Y - f.y - h;
  const cx = f.x;
  const dir = f.facing;
  const flash = f.state === 'hit' && f.stateFrame < 5; // white flash on a fresh hit

  ctx.save();
  ctx.translate(cx, top + h);
  ctx.scale(dir, 1); // face the opponent; all poses drawn facing right

  // Shadow on the floor (stays flat even when the fighter is down).
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  const shadowW = 34 - Math.min(20, f.y * 0.25);
  ctx.beginPath();
  ctx.ellipse(0, f.y, shadowW, 6, 0, 0, Math.PI * 2);
  ctx.fill();

  // A knocked-out fighter lies flat on the floor, head away from the foe.
  if (f.state === 'ko') ctx.rotate(-Math.PI / 2 * 0.92);

  // Attack reach: an outstretched limb drawn while the move is active.
  const attacking = f.state === 'attack';
  const move = attacking ? def.moves[f.attack] : null;
  const active = move && f.stateFrame >= move.startup && f.stateFrame < move.startup + move.active;
  const lowPose = f.attack === 'sweep' || f.crouching;

  ctx.translate(0, -h);
  const body = flash ? '#ffffff' : def.color;
  const dark = flash ? '#dddddd' : def.dark;

  // Tail (fox) or back spikes (golem), behind the body.
  if (def.silhouette === 'fox') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.moveTo(-14, -52);
    ctx.quadraticCurveTo(-44, -58, -46, -30);
    ctx.quadraticCurveTo(-30, -28, -18, -38);
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = dark;
    for (const [sx, sy] of [[-16, -78], [-8, -88], [2, -80]]) {
      ctx.beginPath();
      ctx.moveTo(sx - 6, sy + 12);
      ctx.lineTo(sx, sy - 6);
      ctx.lineTo(sx + 6, sy + 12);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Legs: a wide stance, or a low crouch.
  ctx.fillStyle = dark;
  const legSpread = lowPose ? 20 : 13;
  ctx.fillRect(-legSpread - 5, -h * 0.28, 10, h * 0.28);
  ctx.fillRect(legSpread - 5, -h * 0.28, 10, h * 0.28);

  // Torso.
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-def.width / 2 + 4, -h * 0.30);
  ctx.lineTo(-def.width / 2 - 2, -h * 0.72);
  ctx.lineTo(def.width / 2 - 2, -h * 0.72);
  ctx.lineTo(def.width / 2 + 4, -h * 0.30);
  ctx.closePath();
  ctx.fill();

  // Belt / chest band in the accent colour.
  ctx.fillStyle = def.accent;
  ctx.fillRect(-def.width / 2 - 1, -h * 0.40, def.width + 2, 5);

  // Head with silhouette features.
  const headY = -h * 0.86;
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(2, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  if (def.silhouette === 'fox') {
    ctx.fillStyle = body;
    ctx.beginPath(); ctx.moveTo(-8, headY - 8); ctx.lineTo(-12, headY - 26); ctx.lineTo(0, headY - 13); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(6, headY - 10); ctx.lineTo(12, headY - 27); ctx.lineTo(16, headY - 9); ctx.closePath(); ctx.fill();
    // Snout.
    ctx.fillStyle = def.accent;
    ctx.beginPath(); ctx.moveTo(12, headY + 2); ctx.lineTo(26, headY + 6); ctx.lineTo(12, headY + 10); ctx.closePath(); ctx.fill();
  } else {
    // Horns.
    ctx.fillStyle = def.accent;
    ctx.beginPath(); ctx.moveTo(-10, headY - 6); ctx.lineTo(-18, headY - 22); ctx.lineTo(-4, headY - 12); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(8, headY - 10); ctx.lineTo(16, headY - 24); ctx.lineTo(14, headY - 6); ctx.closePath(); ctx.fill();
    // Heavy brow.
    ctx.fillStyle = dark;
    ctx.fillRect(-10, headY - 6, 24, 5);
  }
  // Eye: white with a dark pupil, always looking at the foe.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(7, headY - 2, 4, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#14100c';
  ctx.beginPath(); ctx.arc(9, headY - 2, 2, 0, Math.PI * 2); ctx.fill();

  // Arms: guard pose, block pose, or the striking limb.
  ctx.strokeStyle = body;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  if (f.state === 'block') {
    ctx.beginPath(); ctx.moveTo(0, -h * 0.62); ctx.lineTo(26, -h * 0.55); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -h * 0.55); ctx.lineTo(24, -h * 0.38); ctx.stroke();
  } else if (active && move) {
    // The strike: a long limb in the move's colour, ending in a fist.
    const reach = def.width / 2 + move.range;
    ctx.strokeStyle = move.color ?? body;
    ctx.beginPath(); ctx.moveTo(0, -h * 0.6); ctx.lineTo(reach - 8, -h * (f.attack === 'sweep' ? 0.18 : 0.6)); ctx.stroke();
    ctx.fillStyle = move.color ?? def.accent;
    ctx.beginPath(); ctx.arc(reach - 4, -h * (f.attack === 'sweep' ? 0.18 : 0.6), 8, 0, Math.PI * 2); ctx.fill();
    // Rear arm stays in guard.
    ctx.strokeStyle = body;
    ctx.beginPath(); ctx.moveTo(-4, -h * 0.6); ctx.lineTo(-16, -h * 0.42); ctx.stroke();
  } else {
    ctx.beginPath(); ctx.moveTo(0, -h * 0.62); ctx.lineTo(18, -h * 0.48); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, -h * 0.58); ctx.lineTo(-14, -h * 0.44); ctx.stroke();
  }

  // KO: the fighter lies flat (drawn rotated by the game, not here).
  ctx.restore();
}

/** Projectiles: glowing orbs with a trailing halo. */
export function drawProjectiles(ctx, projectiles) {
  for (const p of projectiles) {
    const glow = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, p.r + 12);
    glow.addColorStop(0, p.color);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r + 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Health bars, names, meter, round pips and the clock. */
export function drawHud(ctx, match) {
  const { p1, p2 } = match;
  ctx.textBaseline = 'alphabetic';

  // Health bars drain toward the centre.
  healthBar(ctx, 40, 26, 360, 22, p1.health / p1.maxHealth, true, p1.def.color);
  healthBar(ctx, VIEW.width - 400, 26, 360, 22, p2.health / p2.maxHealth, false, p2.def.color);

  // Names and round pips.
  ctx.font = `bold 17px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'left';
  ctx.fillText(p1.def.name, 40, 72);
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.name, VIEW.width - 40, 72);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = p1.def.accent;
  ctx.textAlign = 'left';
  ctx.fillText(p1.def.title, 40, 90);
  ctx.fillStyle = p2.def.accent;
  ctx.textAlign = 'right';
  ctx.fillText(p2.def.title, VIEW.width - 40, 90);

  // Round pips under each name.
  for (let i = 0; i < 2; i++) {
    pip(ctx, 46 + i * 20, 100, i < p1.roundsWon, p1.def.accent);
    pip(ctx, VIEW.width - 46 - i * 20, 100, i < p2.roundsWon, p2.def.accent);
  }

  // Timer in the middle.
  const t = Math.max(0, Math.ceil(match.timeLeft));
  ctx.fillStyle = '#1d1026';
  ctx.beginPath();
  ctx.arc(VIEW.width / 2, 40, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.fillStyle = t <= 10 ? '#ff5a4e' : '#ffffff';
  ctx.font = `bold 26px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(t), VIEW.width / 2, 49);

  // Meter bars (special costs 25; full = 100).
  meterBar(ctx, 40, 108, 150, 8, p1.meter / 100, p1.def.accent, true);
  meterBar(ctx, VIEW.width - 190, 108, 150, 8, p2.meter / 100, p2.def.accent, false);
  ctx.font = `11px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.textAlign = 'left';
  ctx.fillText('EMBER (H = special, needs 25)', 40, 132);
  ctx.textAlign = 'right';
  ctx.fillText('TIDE (/ = special, needs 25)', VIEW.width - 40, 132);
}

function healthBar(ctx, x, y, w, h, frac, leftAligned, color) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
  ctx.fillStyle = '#3d1626';
  ctx.fillRect(x, y, w, h);
  const grad = ctx.createLinearGradient(x, y, x + w, y);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#ffd166');
  ctx.fillStyle = grad;
  const fw = Math.max(0, w * frac);
  if (leftAligned) ctx.fillRect(x, y, fw, h);
  else ctx.fillRect(x + w - fw, y, fw, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.65)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, w, h);
}

function meterBar(ctx, x, y, w, h, frac, color, leftAligned) {
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color;
  const fw = Math.max(0, w * frac);
  if (leftAligned) ctx.fillRect(x, y, fw, h);
  else ctx.fillRect(x + w - fw, y, fw, h);
}

function pip(ctx, x, y, won, color) {
  ctx.fillStyle = won ? color : 'rgba(255,255,255,0.25)';
  ctx.beginPath();
  ctx.arc(x, y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

/** Big centre banner text ("ROUND 1", "FIGHT!", "K.O.!", "ASH WINS"). */
export function drawBanner(ctx, ui) {
  if (!ui.banner) return;
  const alpha = ui.bannerAlpha ?? 1;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.textAlign = 'center';
  ctx.font = `bold 64px ${FONT}`;
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = ui.bannerColor ?? '#ffffff';
  ctx.fillText(ui.banner, VIEW.width / 2, 230);
  if (ui.subBanner) {
    ctx.font = `bold 26px ${FONT}`;
    ctx.fillStyle = '#ffe6a3';
    ctx.fillText(ui.subBanner, VIEW.width / 2, 272);
  }
  ctx.restore();
}

/** Title screen: game name, fighter cards, controls and the start prompt. */
export function drawTitle(ctx, frame) {
  drawStage(ctx, frame);
  ctx.textAlign = 'center';
  ctx.font = `bold 76px ${FONT}`;
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 22;
  ctx.fillStyle = '#ffe6a3';
  ctx.fillText('EMBER CLASH', VIEW.width / 2, 150);
  ctx.shadowBlur = 0;
  ctx.font = `bold 22px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('A two-player fighting game  ·  first to 2 rounds', VIEW.width / 2, 188);

  // Fighter cards.
  card(ctx, 190, 250, 200, 150, '#e8491d', 'ASH', 'the Ember Fox', 'Fast · Fireball (H)', 'Player 1 · left side');
  card(ctx, 570, 250, 200, 150, '#1d9e8f', 'BRINE', 'the Tide Golem', 'Heavy · Shockwave (/)', 'Player 2 · right side');

  // Controls on a dark panel so the stage never fights the text.
  ctx.fillStyle = 'rgba(10, 8, 24, 0.6)';
  ctx.fillRect(110, 424, 740, 78);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  ctx.fillText('P1 — A/D move · W jump · S crouch · F jab · G heavy · V sweep · H special', VIEW.width / 2, 440);
  ctx.fillText('P2 — ←/→ move · ↑ jump · ↓ crouch · , jab · . heavy · M sweep · / special', VIEW.width / 2, 464);
  ctx.fillText('Hold away from your foe to block · Sweeps are blocked low (hold down)', VIEW.width / 2, 488);

  if (Math.floor(frame / 30) % 2 === 0) {
    ctx.font = `bold 20px ${FONT}`;
    ctx.fillStyle = '#ffd166';
    ctx.fillText('Press ENTER or click to fight', VIEW.width / 2, 522);
  }
}

function card(ctx, x, y, w, h, color, name, title, note, side) {
  ctx.fillStyle = 'rgba(10, 8, 24, 0.72)';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
  ctx.textAlign = 'center';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillStyle = color;
  ctx.fillText(name, x + w / 2, y + 44);
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, x + w / 2, y + 72);
  ctx.font = `13px ${FONT}`;
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.fillText(note, x + w / 2, y + 100);
  ctx.fillText(side, x + w / 2, y + 124);
}
