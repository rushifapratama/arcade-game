# NOVA DRIFT

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/rushifapratama/arcade-game/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/rushifapratama/arcade-game/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

A neon arcade shooter: fly the dart, blast the swarm, chain the combo, graze the
fire. Built for [make.fun's best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

## How to play

- **Fly** with Arrow keys / WASD, or steer with the mouse — the ship chases your pointer.
- **Autofire is always on.** Your job is flying, not holding a button.
- **SPACE or CLICK** drops a nova bomb: it clears the whole sky. You start with 2.
- **P** pauses, **M** mutes.
- Blast drifters, weavers, gunners and rushers. Kills inside a short window chain
  into a combo multiplier (up to x3). A bullet that misses you by a hair is a
  **graze** — bonus points and combo, so danger pays.
- Catch falling star shards for points and power-ups: **S** spread shot,
  **H** shield, **B** an extra bomb.
- Clear a wave's spawn budget and the next wave comes faster, meaner and richer.
  You have 3 ships. Game over shows your final score, wave, kills, best combo
  and grazes — press Space or click to fly again.

## Run it

Static files, no build step, no network:

```sh
node serve.ts
# open http://localhost:8080
```

Or serve `game/` with any static HTTP server and open `index.html`.

## Files

- `game/index.html` — the page
- `game/src/main.js` — boot and the game loop
- `game/src/world.js` — the simulation: ship, enemies, bullets, waves, scoring
- `game/src/render.js` — all canvas drawing: ships, HUD, title and game-over screens
- `game/src/config.js` — every tuning number and colour
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — synthesized WebAudio sound effects, no audio files
- `game/src/random.js` — seeded random source
- `game/src/shots.js` — the staged screenshot scenes (real games played forward)
- `main.ts` — the entry program: copies `game/` and `screenshots/` and writes `dossier.json`
- `screenshots/` — real renders of the game: title, gameplay, late-wave fury, game over
