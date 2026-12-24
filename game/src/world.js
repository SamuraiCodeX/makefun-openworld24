// World state and simulation: movement on foot / bicycle / sailboat,
// land-water collision, neighbours, shards, the quest route, camera.

import {
  BIKES, DOCKS, ISLANDS, LANDMARKS, NPCS, PLAYER_START, QUESTS,
  SHARDS, SPEEDS, WORLD, landmarkById,
} from "./config.js";

// Deterministic RNG so scenery is identical every visit.
export function mulberry(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function islandAt(x, y, shrink = 0) {
  for (const isl of ISLANDS) {
    const dx = (x - isl.x) / (isl.rx - shrink);
    const dy = (y - isl.y) / (isl.ry - shrink);
    if (dx * dx + dy * dy <= 1) return isl;
  }
  return null;
}
export const isLand = (x, y) => islandAt(x, y, 26) !== null;

// Scenery: pines, round trees, rocks, flowers, houses — seeded once,
// kept off the landmark clearings and out of the water.
function scatter() {
  const rnd = mulberry(20261224);
  const items = [];
  let guard = 0;
  while (items.length < 520 && guard++ < 20000) {
    const x = 80 + rnd() * (WORLD.w - 160);
    const y = 80 + rnd() * (WORLD.h - 160);
    if (!isLand(x, y)) continue;
    if (LANDMARKS.some((l) => Math.hypot(l.x - x, l.y - y) < 150)) continue;
    if (DOCKS.some((d) => Math.hypot(d.shore.x - x, d.shore.y - y) < 90)) continue;
    const r = rnd();
    const kind = r < 0.42 ? "pine" : r < 0.72 ? "tree" : r < 0.84 ? "rock" : "flowers";
    items.push({ kind, x, y, s: 0.75 + rnd() * 0.7, hue: rnd() });
  }
  // Houses cluster near the village, market and harbor.
  const houseSpots = [
    [1760, 900], [1940, 880], [1900, 1060], [1720, 1040],
    [900, 1150], [1080, 1180], [430, 1640], [620, 1620],
    [2850, 1480], [3060, 1700], [1420, 2320],
  ];
  for (const [x, y] of houseSpots) {
    items.push({ kind: "house", x, y, s: 1, hue: rnd() });
  }
  items.sort((a, b) => a.y - b.y);
  return items;
}

export function createState() {
  const rnd = mulberry(777);
  return {
    phase: "title", // title | play | win
    paused: false,
    showMap: false,
    time: 0, // seconds of play
    anim: 0, // always-running animation clock
    player: {
      x: PLAYER_START.x, y: PLAYER_START.y, dir: -Math.PI / 2,
      mode: "foot", // foot | bike | boat
      stamina: 1, moving: false, walkCycle: 0, speedNow: 0,
    },
    bikes: BIKES.map((b) => ({ ...b, taken: false })),
    boats: DOCKS.map((d) => ({ x: d.boat.x, y: d.boat.y, dock: d, taken: false })),
    shards: SHARDS.map((s) => ({ ...s, taken: false })),
    npcs: NPCS.map((n, i) => {
      const home = landmarkById(n.home);
      return {
        ...n, hx: home.x, hy: home.y,
        x: home.x + (rnd() - 0.5) * 160, y: home.y + (rnd() - 0.5) * 160,
        tx: home.x, ty: home.y, wait: rnd() * 3, dir: rnd() * Math.PI * 2,
        phase: i * 1.7,
      };
    }),
    scenery: scatter(),
    questIndex: 0,
    questStage: 0, // for the two-leg parcel quest
    shardsHeld: 0,
    shardsTotal: 0,
    lit: {}, // landmark id -> true once its lantern is lit
    hasParcel: false,
    toast: null, // {text, until}
    prompt: null, // current E prompt label
    pin: null, // player-set waypoint from a mouse click
    distance: 0, // metres travelled, for the win screen
    visited: new Set(["Ember Isle"]),
    muted: false,
    events: [], // sound cues drained by main.js
  };
}

export function currentTarget(state) {
  const q = QUESTS[state.questIndex];
  if (!q) return null;
  if (q.then && state.questStage === 1) {
    return { ...q.then, title: q.title, desc: "Deliver Vale's parcel to the Star Observatory." };
  }
  return q;
}

function toast(state, text) {
  state.toast = { text, until: state.anim + 4.2 };
}

function completeQuest(state) {
  const q = QUESTS[state.questIndex];
  toast(state, q.done);
  state.events.push("quest");
  if (q.action === "light") {
    const near = LANDMARKS.reduce((best, l) =>
      Math.hypot(l.x - q.x, l.y - q.y) < Math.hypot(best.x - q.x, best.y - q.y) ? l : best);
    state.lit[near.id] = true;
  }
  state.questIndex += 1;
  state.questStage = 0;
  if (state.questIndex >= QUESTS.length) {
    state.phase = "win";
    state.events.push("win");
  }
}

// What pressing E would do right now, or null.
export function interactPrompt(state) {
  const p = state.player;
  const q = currentTarget(state);
  if (q && q.action !== "collect" &&
      Math.hypot(p.x - q.x, p.y - q.y) <= q.radius) {
    return { label: q.verb, kind: "quest" };
  }
  if (p.mode === "boat") {
    const dock = DOCKS.find((d) => Math.hypot(p.x - d.boat.x, p.y - d.boat.y) < 150);
    if (dock) return { label: `Step ashore at ${dock.name}`, kind: "ashore", dock };
    return null;
  }
  if (p.mode === "bike") return { label: "Leave the bicycle", kind: "dismount" };
  const bike = state.bikes.find((b) => !b.taken && Math.hypot(p.x - b.x, p.y - b.y) < 70);
  if (bike) return { label: "Ride the bicycle", kind: "bike", bike };
  const boat = state.boats.find((b) => !b.taken && Math.hypot(p.x - b.x, p.y - b.y) < 190);
  if (boat) return { label: `Sail from ${boat.dock.name}`, kind: "boat", boat };
  return null;
}

export function interact(state) {
  const prompt = interactPrompt(state);
  if (!prompt) return;
  const p = state.player;
  if (prompt.kind === "quest") {
    const q = QUESTS[state.questIndex];
    if (q.then && state.questStage === 0) {
      state.hasParcel = true;
      state.questStage = 1;
      toast(state, "Parcel secured. Vale is waiting at the Star Observatory.");
      state.events.push("pickup");
    } else {
      if (q.then) state.hasParcel = false;
      completeQuest(state);
    }
  } else if (prompt.kind === "bike") {
    prompt.bike.taken = true;
    p.mode = "bike";
    state.events.push("bell");
    toast(state, "On the bicycle — paths are fast, water is not.");
  } else if (prompt.kind === "dismount") {
    const spot = state.bikes.find((b) => b.taken) ?? state.bikes[0];
    spot.x = p.x + 26; spot.y = p.y + 10; spot.taken = false;
    p.mode = "foot";
  } else if (prompt.kind === "boat") {
    prompt.boat.taken = true;
    p.mode = "boat";
    p.x = prompt.boat.x; p.y = prompt.boat.y;
    state.events.push("splash");
    toast(state, "Sailing. Press E near a dock to step ashore.");
  } else if (prompt.kind === "ashore") {
    const boat = state.boats.find((b) => b.taken) ?? state.boats[0];
    boat.x = prompt.dock.boat.x; boat.y = prompt.dock.boat.y;
    boat.dock = prompt.dock; boat.taken = false;
    p.mode = "foot";
    p.x = prompt.dock.shore.x; p.y = prompt.dock.shore.y;
    state.events.push("splash");
  }
}

export function update(state, input, dt) {
  state.anim += dt;
  if (state.phase !== "play" || state.paused) return;
  state.time += dt;
  const p = state.player;

  // --- movement -----------------------------------------------------
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const len = Math.hypot(mx, my);
  p.moving = len > 0;
  let speed = SPEEDS[p.mode];
  if (p.mode === "foot" && input.sprint && p.stamina > 0.02) {
    speed = SPEEDS.sprint;
    p.stamina = Math.max(0, p.stamina - dt * 0.32);
  } else {
    p.stamina = Math.min(1, p.stamina + dt * 0.22);
  }
  p.speedNow = p.moving ? speed : 0;
  if (p.moving) {
    mx /= len; my /= len;
    p.dir = Math.atan2(my, mx);
    const nx = p.x + mx * speed * dt;
    const ny = p.y + my * speed * dt;
    // Foot and bicycle stay on land; the boat stays on water.
    const ok = (x, y) => (p.mode === "boat" ? !isLand(x, y) : isLand(x, y));
    const before = { x: p.x, y: p.y };
    if (ok(nx, ny)) { p.x = nx; p.y = ny; }
    else if (ok(nx, p.y)) p.x = nx;
    else if (ok(p.x, ny)) p.y = ny;
    state.distance += Math.hypot(p.x - before.x, p.y - before.y) / 24;
    p.walkCycle += dt * (p.mode === "foot" ? speed / 26 : speed / 60);
    const isl = islandAt(p.x, p.y, 0);
    if (isl && !state.visited.has(isl.name)) {
      state.visited.add(isl.name);
      toast(state, `Discovered ${isl.name}`);
      state.events.push("discover");
    }
  }

  // --- neighbours wander around home --------------------------------
  for (const npc of state.npcs) {
    npc.wait -= dt;
    const dx = npc.tx - npc.x, dy = npc.ty - npc.y;
    const d = Math.hypot(dx, dy);
    if (d < 8) {
      if (npc.wait <= 0) {
        const a = Math.sin(state.anim * 0.37 + npc.phase * 9.1) * Math.PI;
        const r = 60 + 90 * Math.abs(Math.sin(state.anim * 0.11 + npc.phase));
        npc.tx = npc.hx + Math.cos(a) * r;
        npc.ty = npc.hy + Math.sin(a) * r * 0.7;
        if (!isLand(npc.tx, npc.ty)) { npc.tx = npc.hx; npc.ty = npc.hy; }
        npc.wait = 2.5;
      }
    } else {
      npc.dir = Math.atan2(dy, dx);
      npc.x += (dx / d) * 46 * dt;
      npc.y += (dy / d) * 46 * dt;
    }
  }

  // --- glow shards ----------------------------------------------------
  for (const shard of state.shards) {
    if (shard.taken || p.mode === "boat") continue;
    if (Math.hypot(p.x - shard.x, p.y - shard.y) < 44) {
      shard.taken = true;
      state.shardsHeld += 1;
      state.shardsTotal += 1;
      state.events.push("shard");
      const q = QUESTS[state.questIndex];
      if (q && q.action === "collect") {
        if (state.shardsHeld >= q.need) completeQuest(state);
        else toast(state, `Glow shard ${state.shardsHeld} of ${q.need}.`);
      } else {
        toast(state, `Glow shard collected (${state.shardsTotal} in all).`);
      }
    }
  }

  state.prompt = interactPrompt(state);
}

export function cameraFor(state, viewW, viewH) {
  const p = state.player;
  const zoom = state.phase === "title" ? 0.42 : 1;
  const w = viewW / zoom, h = viewH / zoom;
  const cx = state.phase === "title" ? WORLD.w / 2 : p.x;
  const cy = state.phase === "title" ? WORLD.h / 2 : p.y;
  return {
    x: Math.max(0, Math.min(WORLD.w - w, cx - w / 2)),
    y: Math.max(0, Math.min(WORLD.h - h, cy - h / 2)),
    w, h, zoom,
  };
}
