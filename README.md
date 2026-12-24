# Lantern Archipelago — The Keeper's Route

[![make.fun · best-open-world-game-20261224-0000](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/SamuraiCodeX/makefun-openworld24/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/SamuraiCodeX/makefun-openworld24/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000?utm_source=github&utm_medium=readme&utm_campaign=best-open-world-game-20261224-0000)

An open-world lantern-keeper adventure across five hand-placed islands
at dusk. You are the new keeper: take the brass lantern from Mina at
Ember Harbor, gather glow shards at Pine Market, sail to Windmill
Hill, carry a parcel from Coral Dock to the Star Observatory, wake
the Tide Shrine on Pinelet, and finally light the Grand Lantern at
home — while the sky deepens and every lit landmark answers.

## The world

- **Five islands** — Ember Isle, Windmill Isle, Observatory Isle,
  Coral Cay and Pinelet — with sandy shores, dirt paths, pine woods,
  flower meadows, houses and wooden docks.
- **Eight named landmarks**: Ember Harbor, Pine Market, Lantern
  Tower, Windmill Hill, Gull Village, Coral Dock, the Star
  Observatory and the Tide Shrine.
- **Three ways to travel**: on foot (with a sprint stamina bar),
  by borrowed **bicycle** along the paths, and by **sailboat**
  between the five docks. Land and water collision keep each honest.
- **A six-task route** with a beacon of light, quest card, distance
  readout, off-screen waypoint arrow, minimap and a full map (M).
- **Neighbours** who wander their home landmark and chat as you pass,
  12 optional glow shards, a click-to-drop waypoint pin, synthesized
  WebAudio chimes, a title screen and a win screen with your route
  time, distance, shards and islands discovered.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move |
| Shift | Sprint (on foot) |
| E / Space | Talk, pick up, deliver, light, ride, sail, step ashore |
| Mouse click | Drop / clear a waypoint pin |
| M | Full map |
| P / Esc | Pause |
| R | Restart the route |
| Enter / click | Start |

## How to run

Open `game/index.html` in a desktop browser, or serve the folder:

```sh
node serve.ts
# then visit http://localhost:8080
```

No build step, no dependencies, no network calls. All art is
procedural canvas drawing and all sound is synthesized WebAudio.

## Tech

- Vanilla JavaScript ES modules, one job per file under `game/src/`:
  `config.js` (islands, landmarks, docks, quests), `world.js`
  (simulation, collision, quest route), `render.js` (world, HUD,
  minimap, title/win), `input.js`, `audio.js`, `shots.js`
  (deterministic screenshot poses), `main.js` (loop + boot).
- `tools/render-shots.mjs` renders the store screenshots with the
  game's own `renderFrame` via `@napi-rs/canvas`, so screenshots are
  real gameplay frames.
- `main.ts` is the make.fun entrypoint: it copies `game/` and
  `screenshots/` to the output directory and builds the dossier.
