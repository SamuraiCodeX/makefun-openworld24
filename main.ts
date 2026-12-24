// Lantern Archipelago — The Keeper's Route
// Entrypoint for the make.fun open world game bounty entry.
//
// What this does, in order:
//   1. Validates the screenshots before copying: 3-4 jpg/png files,
//      each at most 262144 bytes, first by name is the cover.
//   2. Copies game/ and screenshots/ (next to this file) into
//      MAKEFUN_OUTPUT_DIR (default /output) in sorted order, so two
//      runs produce byte-identical output trees.
//   3. Builds dossier.json via buildDossier from
//      ./vendor/makefun-game.ts and writes it into the output dir.
//
// Node standard library only. Deterministic: directory entries are
// processed in sorted order and nothing depends on time or
// randomness. No network.

import {
  copyFileSync, existsSync, mkdirSync, readdirSync, statSync,
  writeFileSync,
} from "node:fs";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { buildDossier } from "./vendor/makefun-game.ts";

const TITLE = "Lantern Archipelago — The Keeper's Route";
const here = fileURLToPath(new URL(".", import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Caps handed to buildDossier. These mirror the bounty limits.
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

const MAX_SCREENSHOT_BYTES = CAPS.screenshots.max_bytes;
const MIN_SCREENSHOTS = 3;
const MAX_SCREENSHOTS = CAPS.screenshots.max;
const SCREENSHOT_EXTENSIONS = new Set([".jpg", ".jpeg", ".png"]);

function fail(message: string): never {
  console.error(`[${TITLE}] ERROR: ${message}`);
  process.exit(1);
}

function validateScreenshots(dir: string): string[] {
  if (!existsSync(dir)) fail(`screenshots/ is missing (expected at ${dir})`);
  const names = readdirSync(dir)
    .filter((name) => !name.startsWith("."))
    .sort();
  if (names.length < MIN_SCREENSHOTS || names.length > MAX_SCREENSHOTS) {
    fail(
      `screenshots/ holds ${names.length} files, ` +
      `expected ${MIN_SCREENSHOTS}-${MAX_SCREENSHOTS}: ${names.join(", ")}`,
    );
  }
  for (const name of names) {
    if (!SCREENSHOT_EXTENSIONS.has(extname(name).toLowerCase())) {
      fail(`screenshots/${name} is not a .jpg or .png`);
    }
    const bytes = statSync(join(dir, name)).size;
    if (bytes > MAX_SCREENSHOT_BYTES) {
      fail(`screenshots/${name} is ${bytes} bytes (max ${MAX_SCREENSHOT_BYTES})`);
    }
    if (bytes === 0) fail(`screenshots/${name} is empty`);
  }
  return names;
}

// Copy a tree file by file in sorted order; returns the file count.
function copyTreeSorted(src: string, dest: string): number {
  mkdirSync(dest, { recursive: true });
  let count = 0;
  const entries = readdirSync(src, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) {
      count += copyTreeSorted(from, to);
    } else if (entry.isFile()) {
      copyFileSync(from, to);
      count += 1;
    } else {
      fail(`${from} is not a plain file or directory`);
    }
  }
  return count;
}

const gameDir = join(here, "game");
const shotsDir = join(here, "screenshots");
if (!existsSync(join(gameDir, "index.html"))) {
  fail("game/index.html is missing");
}
const shots = validateScreenshots(shotsDir);

mkdirSync(out, { recursive: true });
const gameFiles = copyTreeSorted(gameDir, join(out, "game"));
const shotFiles = copyTreeSorted(shotsDir, join(out, "screenshots"));
if (shotFiles !== shots.length) {
  fail(`copied ${shotFiles} screenshots, expected ${shots.length}`);
}

writeFileSync(join(out, "dossier.json"), buildDossier(out, CAPS));
console.log(
  `[${TITLE}] handed in to ${out}: ${gameFiles} game files, ` +
  `${shotFiles} screenshots (cover ${shots[0]}), dossier.json written`,
);
