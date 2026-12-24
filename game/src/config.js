// Lantern Archipelago — The Keeper's Route: world data.
// One hand-placed archipelago: five islands, eight named landmarks,
// a six-step keeper's route, wandering neighbours, glow shards,
// bicycles on the paths and little sailboats at the docks.

export const WORLD = { w: 3600, h: 2600 };
export const VIEW = { w: 1280, h: 720 };

// Islands are ellipses: {x, y, rx, ry, name, grass, sand}
export const ISLANDS = [
  { x: 820, y: 1500, rx: 700, ry: 560, name: "Ember Isle", grass: "#5da85c", sand: "#ecd9a0" },
  { x: 2050, y: 760, rx: 640, ry: 500, name: "Windmill Isle", grass: "#6cb464", sand: "#f0dfa8" },
  { x: 2900, y: 1750, rx: 600, ry: 520, name: "Observatory Isle", grass: "#549e63", sand: "#e8d49a" },
  { x: 1500, y: 2250, rx: 430, ry: 300, name: "Coral Cay", grass: "#71b96a", sand: "#f4e3ae" },
  { x: 3150, y: 480, rx: 360, ry: 280, name: "Pinelet", grass: "#4f9a5e", sand: "#ecd9a0" },
];

// Named landmarks the route visits. kind drives the drawing.
export const LANDMARKS = [
  { id: "harbor", name: "Ember Harbor", kind: "harbor", x: 520, y: 1750 },
  { id: "market", name: "Pine Market", kind: "market", x: 980, y: 1250 },
  { id: "tower", name: "Lantern Tower", kind: "tower", x: 760, y: 1020 },
  { id: "windmill", name: "Windmill Hill", kind: "windmill", x: 2050, y: 640 },
  { id: "village", name: "Gull Village", kind: "village", x: 1850, y: 980 },
  { id: "coral", name: "Coral Dock", kind: "dock", x: 1500, y: 2220 },
  { id: "observatory", name: "Star Observatory", kind: "observatory", x: 2950, y: 1580 },
  { id: "shrine", name: "Tide Shrine", kind: "shrine", x: 3150, y: 470 },
];

// Dirt paths drawn (and pleasant to ride) between landmarks.
export const PATHS = [
  ["harbor", "market"], ["market", "tower"], ["harbor", "tower"],
  ["windmill", "village"], ["coral", "coral"], ["observatory", "observatory"],
];

// Docks: where a boat waits, and where you can step ashore.
// shore = standing spot on land, boat = floating spot on water.
export const DOCKS = [
  { name: "Ember Harbor dock", shore: { x: 300, y: 1850 }, boat: { x: 190, y: 1900 } },
  { name: "Gull Village dock", shore: { x: 1620, y: 1150 }, boat: { x: 1480, y: 1230 } },
  { name: "Coral Dock", shore: { x: 1280, y: 2150 }, boat: { x: 1150, y: 2100 } },
  { name: "Observatory dock", shore: { x: 2480, y: 1900 }, boat: { x: 2340, y: 1960 } },
  { name: "Pinelet dock", shore: { x: 2920, y: 640 }, boat: { x: 2800, y: 720 } },
];

// Bicycle racks: a bike waits at each; ride it, leave it anywhere.
export const BIKES = [
  { x: 600, y: 1680 }, { x: 1040, y: 1320 }, { x: 1980, y: 760 },
  { x: 2900, y: 1680 }, { x: 1560, y: 2300 },
];

// Glow shards scattered for the market errand (and bragging rights).
export const SHARDS = [
  { x: 880, y: 1150 }, { x: 1120, y: 1380 }, { x: 700, y: 1400 },
  { x: 1250, y: 1080 }, { x: 450, y: 1350 }, { x: 2150, y: 900 },
  { x: 2750, y: 1450 }, { x: 1600, y: 2100 }, { x: 3200, y: 380 },
  { x: 2400, y: 600 }, { x: 900, y: 1850 }, { x: 3050, y: 1950 },
];

// Neighbours who wander near their landmark and chat when you pass.
export const NPCS = [
  { name: "Mina the Harbor Keeper", home: "harbor", color: "#e2603f", line: "Evening, Keeper. The route is yours tonight." },
  { name: "Old Bram", home: "market", color: "#4f7fa8", line: "Shards glow brighter if you hum. Probably." },
  { name: "Pippa", home: "village", color: "#d94f7a", line: "I raced a gull on my bike. The gull won." },
  { name: "Sailor Noor", home: "coral", color: "#2e8b7a", line: "Calm water, kind wind. Good night to sail." },
  { name: "Astronomer Vale", home: "observatory", color: "#6a5acd", line: "The stars approve of punctual lanterns." },
  { name: "Little Tern", home: "shrine", color: "#e8a13a", line: "I left a wish at the shrine. It was for cake." },
];

// The keeper's route: six tasks in order, crossing the whole map
// on foot, by bicycle and by sailboat.
export const QUESTS = [
  {
    title: "Take up the lantern",
    desc: "Meet Mina at Ember Harbor and take the keeper's lantern.",
    x: 520, y: 1750, radius: 90, action: "talk", verb: "Talk to Mina",
    done: "Mina hands you the brass lantern. It is already warm.",
  },
  {
    title: "Gather glow shards",
    desc: "Collect 3 glow shards around Pine Market to feed the flame.",
    x: 980, y: 1250, radius: 420, action: "collect", need: 3, verb: "Gather shards",
    done: "Three shards settle into the lantern with a soft chime.",
  },
  {
    title: "Light Windmill Hill",
    desc: "Sail north-east to Windmill Isle and light the hill lantern.",
    x: 2050, y: 640, radius: 100, action: "light", verb: "Light the lantern",
    done: "The windmill turns gold as its lantern catches.",
  },
  {
    title: "A parcel for the stars",
    desc: "Pick up Vale's parcel at Coral Dock, then deliver it to the Star Observatory.",
    x: 1500, y: 2220, radius: 100, action: "pickup", verb: "Pick up the parcel",
    then: { x: 2950, y: 1580, radius: 110, verb: "Deliver the parcel" },
    done: "Vale unwraps a brass telescope lens and beams.",
  },
  {
    title: "Wake the Tide Shrine",
    desc: "Sail to Pinelet and light the shrine lantern for the night tide.",
    x: 3150, y: 470, radius: 100, action: "light", verb: "Light the shrine lantern",
    done: "The shrine bells ring once, all by themselves.",
  },
  {
    title: "The Grand Lantern",
    desc: "Return home to Lantern Tower and light the Grand Lantern.",
    x: 760, y: 1020, radius: 110, action: "light", verb: "Light the Grand Lantern",
    done: "Every island answers with light. The route is complete.",
  },
];

export const PLAYER_START = { x: 640, y: 1820 };
export const SPEEDS = { foot: 235, sprint: 340, bike: 430, boat: 390 };

export function landmarkById(id) {
  return LANDMARKS.find((l) => l.id === id);
}
