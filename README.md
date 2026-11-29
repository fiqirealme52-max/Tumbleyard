# TUMBLEYARD — Make the best physics sandbox game

A 2D physics construction yard at dusk. Build towers, bridges and flying
machines from 12 parts, press PLAY, and watch physics test them: towers
buckle in the quake, bridges sag under the cart, rocket lifters climb for
the sky ring, bombs shatter joints. Then rebuild stronger.

[![TUMBLEYARD — Make the best physics sandbox game](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/fiqirealme52-max/Tumbleyard/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/fiqirealme52-max/Tumbleyard/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

- **3 challenges + free play**: TOWER (reach the flag, survive the 10 s
  quake), GAP RUNNER (drive the motor cart across the pit), SKY HOOK (lift
  the crate into the sky ring), FREE PLAY (no goal, no timer).
- **12 parts, 6 materials, 9 feats**, scrap economy, wind + gravity sliders.
- Own verlet physics engine (no library): beams snap under stress, wheels
  drive, balloons lift, rockets thrust, ropes pull only, glass shatters.
- Keyboard + mouse, desktop Chrome, static files, no network.

## Play

Open `game/index.html` in desktop Chrome directly (static files, no server needed).

Keys 1–9, 0, B, C pick tools · E eraser · G grab · Space PLAY/pause ·
U undo · R rebuild · H help.

## Screenshots

Real renders of the game's own code, staged by `?shot=…&seed=1`:

1. `1-cover.jpg` — tower mid-collapse in the quake
2. `2-build.jpg` — trestle bridge half-built, ghost plank preview
3. `3-flight.jpg` — balloon-and-rocket lifter mid-climb
4. `4-sandbox.jpg` — free-play chaos (wrecking ball, dominoes, balloons)

## Entry

`main.ts` (Node 22) copies `game/` + `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## License

MIT — see LICENSE.
