[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![make.fun · rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/sagaevil530/best-two-player-fighting-game-20261129-1200-entry/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![make.fun · $100 reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/sagaevil530/best-two-player-fighting-game-20261129-1200-entry/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

# Ember Clash — Two-Player Fighting Game

A complete, original two-player fighting game that runs offline in a desktop
browser from static files. Two fighters share one keyboard on one screen in a
dusk arena: health bars, a 60-second round timer, round pips, a special meter,
hitstop, screen shake, hit sparks, and synthesised WebAudio sounds. First to
two rounds takes the night.

## Fighters

- **KIRA, the Ember Fox** — fast jabs, quick feet. Win the neutral, never let go.
- **BRAM, the Stone Badger** — slow, heavy, unstoppable. One clean hit turns a round.
- **VEX, the Storm Hare** — longest legs in the arena. Poke from range, bolt to finish.

Each fighter has a jab, a longer kick, a jump, a block, and a special that
costs 50 meter: Kira's Ember Dash, Bram's Boulder Rush, and Vex's Storm Bolt
projectile. Meter builds when you land hits and when you take them, so comebacks
are real.

## Controls

| | Player 1 | Player 2 |
| --- | --- | --- |
| Move | A / D | ← / → |
| Jump | W | ↑ |
| Block | S (hold) | ↓ (hold) |
| Punch | F | K |
| Kick | G | L |
| Special (50 meter) | H | ; |

Enter starts and rematches. M mutes. P pauses.

## How to run

No build step, no network. Serve the `game/` folder with any static server and
open `index.html`, for example:

```sh
cd game
python3 -m http.server 8080
# open http://localhost:8080
```

Or with Node: `npx serve game` (or the kit's `node serve.ts` from the repo root
if present). The game is pure HTML/CSS/JS on canvas, with all sound synthesised
live through WebAudio.

## Layout

- `game/index.html` + `game/css/style.css` — page shell and styling
- `game/src/main.js` — bootstrap
- `game/src/game.js` — state machine and main loop (title, select, rounds, KO)
- `game/src/config.js` — roster, moves, controls and tuning
- `game/src/fighters.js` — fighter state machine and moves
- `game/src/combat.js` — hit detection, damage, hitstop, shake, projectiles
- `game/src/render.js` — arena, fighters, HUD and screens
- `game/src/particles.js` — sparks, dust, embers, damage numbers
- `game/src/audio.js` — synthesised sound effects and music
- `game/src/ai.js` — attract-mode AI (both fighters, for demos)
- `main.ts` — the make.fun hand-in program (writes game/, screenshots/ and dossier.json)
- `screenshots/` — real renders of the game running in a browser

## License

MIT — see `LICENSE`.
