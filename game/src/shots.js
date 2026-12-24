// Deterministic screenshot poses. Each returns a real game state
// mid-route; tools/render-shots.mjs renders them with the game's own
// renderFrame, so the store screenshots are genuine gameplay frames.

import { createState } from "./world.js";

function pose({ questIndex = 0, questStage = 0, mode = "foot", x, y, dir = 0,
  lit = {}, shards = 0, showMap = false, phase = "play", time = 240 }) {
  const state = createState();
  state.phase = phase;
  state.anim = 14.35;
  state.time = time;
  state.questIndex = questIndex;
  state.questStage = questStage;
  state.lit = lit;
  state.shardsTotal = shards;
  state.shardsHeld = Math.min(shards, 3);
  state.showMap = showMap;
  state.player.x = x;
  state.player.y = y;
  state.player.dir = dir;
  state.player.mode = mode;
  state.player.moving = true;
  state.player.walkCycle = 2.4;
  state.visited = new Set(["Ember Isle", "Windmill Isle", "Coral Cay"]);
  if (mode === "boat") state.boats[0].taken = true;
  if (mode === "bike") state.bikes[0].taken = true;
  state.toast = null;
  state.prompt = null;
  return state;
}

export const SHOTS = [
  {
    file: "1-sailing-the-archipelago.jpg",
    make: () => pose({
      questIndex: 2, mode: "boat", x: 1280, y: 1180, dir: -0.5,
      lit: {}, shards: 4, time: 386,
    }),
  },
  {
    file: "2-ember-harbor.jpg",
    make: () => pose({
      questIndex: 0, mode: "foot", x: 610, y: 1810, dir: -2.2,
      shards: 0, time: 42,
    }),
  },
  {
    file: "3-windmill-hill-by-bike.jpg",
    make: () => pose({
      questIndex: 3, questStage: 0, mode: "bike", x: 1920, y: 735, dir: -1.15,
      lit: { windmill: true }, shards: 5, time: 512,
    }),
  },
  {
    file: "4-the-keepers-map.jpg",
    make: () => pose({
      questIndex: 4, mode: "boat", x: 2620, y: 900, dir: -0.7,
      lit: { windmill: true, observatory: true }, shards: 7,
      showMap: true, time: 804,
    }),
  },
];
