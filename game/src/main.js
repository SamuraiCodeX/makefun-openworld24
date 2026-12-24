// Lantern Archipelago — The Keeper's Route: boot + game loop.
// renderFrame is exported so tools/render-shots.mjs can render the
// store screenshots with the game's own code, headlessly.

import { VIEW } from "./config.js";
import { createState, interact, update, cameraFor } from "./world.js";
import { renderFrame } from "./render.js";
import { createInput } from "./input.js";
import { playCue } from "./audio.js";

export { renderFrame };
export { SHOTS } from "./shots.js";

function boot() {
  const canvas = document.getElementById("game");
  const status = document.getElementById("status");
  const ctx = canvas.getContext("2d");
  canvas.width = VIEW.w;
  canvas.height = VIEW.h;

  let state = createState();

  const input = createInput(canvas, (x, y) => {
    if (state.phase === "title" || state.phase === "win") {
      startRun();
      return;
    }
    if (state.showMap || state.paused) return;
    // Clicking the world drops (or clears) a personal waypoint pin.
    const cam = cameraFor(state, VIEW.w, VIEW.h);
    const wx = cam.x + (x / VIEW.w) * cam.w;
    const wy = cam.y + (y / VIEW.h) * cam.h;
    if (state.pin && Math.hypot(state.pin.x - wx, state.pin.y - wy) < 60) {
      state.pin = null;
    } else {
      state.pin = { x: wx, y: wy };
    }
  });

  function startRun() {
    const muted = state.muted;
    state = createState();
    state.muted = muted;
    state.phase = "play";
    status.textContent = "The route begins. Meet Mina at Ember Harbor.";
  }

  function handlePressed() {
    for (const action of input.pressed.splice(0)) {
      if (state.phase === "title") {
        if (action === "confirm" || action === "interact") startRun();
        continue;
      }
      if (state.phase === "win") {
        if (action === "confirm" || action === "restart") startRun();
        continue;
      }
      if (action === "interact" && !state.paused && !state.showMap) {
        interact(state);
        if (state.toast) status.textContent = state.toast.text;
      } else if (action === "map") {
        state.showMap = !state.showMap;
      } else if (action === "escape") {
        if (state.showMap) state.showMap = false;
        else state.paused = !state.paused;
      } else if (action === "pause") {
        state.paused = !state.paused;
      } else if (action === "restart") {
        startRun();
      }
    }
  }

  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    handlePressed();
    update(state, input, dt);
    for (const cue of state.events.splice(0)) playCue(cue, state.muted);
    renderFrame(ctx, state);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (typeof document !== "undefined") {
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
}
