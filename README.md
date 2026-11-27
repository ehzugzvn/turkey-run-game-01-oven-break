# Oven Break — A Turkey Escape Game

[![make.fun](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/ehzugzvn/turkey-run-game-01-oven-break/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/ehzugzvn/turkey-run-game-01-oven-break/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

Thanksgiving is coming, the farmer wants dinner, and one brave turkey is
not having it. **Oven Break** is a 3-lane dodger: run from the farmyard,
through the barn and into the kitchen, and slip out the back door to the
forest gate — 1400 m to freedom.

Play it on [make.fun](https://make.fun/bounty/turkey-run-game-01), or serve
`game/` locally with `node serve.ts` and open http://localhost:8080.

## How to play

- **← → or A / D** — switch lanes (or click a lane)
- **Space / ↑** — jump (or click the turkey to hop)
- **↓** — duck under the carving knife
- **P** — pause, **M** — mute, **Enter** — start / restart

## What's in the way

- **Fences and crates** — jump the fences, switch lanes for the tall crates.
- **The oven** — a wide flaming doorway across all three lanes. Jump through
  the gap while its door is up; never touch the frame.
- **The carving knife** — swings down across a lane on a rhythm. Time it,
  or duck.
- **The farmer** — chases you from behind, throwing pots in telegraphed
  arcs. Dodge at the last instant and the pot sails past and bonks him on
  his own head (+100, and he deserves it).
- **Corn** — grab it for score; near-misses and corn build a combo
  multiplier. 3 lives, and the speed and hazard density rise across three
  stages: farmyard → barn → kitchen.

## Tech

Vanilla JavaScript + Canvas 2D, no libraries, no network requests. All art
is drawn in canvas code, all sound is synthesized with the Web Audio API.
The obstacle field is a pure function of distance (seeded RNG), so every
run is fair and every screenshot is reproducible:

- `?shot=title|play|caught|escaped&seed=1` renders a deterministic state.

Source is split into one-job files under `game/src/`: `config.js` (tuning),
`random.js` (seeded RNG), `input.js` (keyboard + mouse), `turkey.js`
(player), `farmer.js` (chase + pot throws), `hazards.js` (fences, crates,
oven, knife, corn, combos), `audio.js` (synth sounds), `render.js` (all
drawing), `shots.js` (screenshot states), `game.js` (state machine), and
`main.js` (bootstrap).

Screenshots in `screenshots/` are real renders of the game's own code at
the `?shot=` states (cover `1-play.jpg` is mid-dodge gameplay).

## License

MIT — see [LICENSE](LICENSE).
