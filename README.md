[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/yuyan5319-crypto/makefun-best-two-player-fighting-game-20261129-1200/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/yuyan5319-crypto/makefun-best-two-player-fighting-game-20261129-1200/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# Ember Clash — a two-player fighting game

Ash, the Ember Fox, faces Brine, the Tide Golem, on a wooden platform at
sunset. Two players, one keyboard, first to two rounds. Every fighter has a
jab, a heavy strike, a low sweep, a jump attack and a special projectile —
each with its own reach, startup and recovery — plus blocking (hold away from
your foe; sweeps must be blocked low). Hits freeze the action for a few
frames, sparks fly, the loser of a round goes down, and the winner takes the
match.

## Controls

| | Player 1 (Ash) | Player 2 (Brine) |
|---|---|---|
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Crouch / low block | S | ↓ |
| Jab | F | , |
| Heavy | G | . |
| Sweep | V | M |
| Special (needs 25 meter) | H | / |
| Block | hold away from foe | hold away from foe |

Click or press Enter on the title screen to start; Enter after the match to
fight again. The meter builds when you land hits.

## Run it

Serve `game/` with any static server and open `index.html` in desktop
Chrome — the game is plain files, no build step, no network request, and all
sound is synthesized in the browser:

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080
```

## Layout

- `game/index.html` — the page and canvas
- `game/src/config.js` — all tunable numbers (arena, timings, damage)
- `game/src/fighters.js` — the two fighters and their move data
- `game/src/input.js` — keyboard + mouse for both players
- `game/src/audio.js` — synthesized WebAudio sound effects
- `game/src/physics.js` — movement, gravity, body collision
- `game/src/combat.js` — attacks, blocking, projectiles, hit-stop
- `game/src/particles.js` — sparks, dust and shockwave rings
- `game/src/render.js` — the stage, fighter silhouettes, HUD, banners
- `game/src/shots.js` — deterministic demo poses for the screenshots
- `game/src/game.js` — the match state machine and the 60fps loop
- `main.ts` — hands the game in (copies `game/` + `screenshots/`, writes the dossier)

MIT licensed. All characters, art and sounds are original.
