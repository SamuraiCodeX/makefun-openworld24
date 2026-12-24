// Keyboard + mouse input. Movement keys are polled; action keys and
// clicks are queued as one-shot events for main.js to drain.

export function createInput(canvas, onPin) {
  const input = {
    up: false, down: false, left: false, right: false, sprint: false,
    pressed: [], // "interact" | "map" | "pause" | "restart" | "confirm" | "mute"
  };
  const moveKeys = {
    KeyW: "up", ArrowUp: "up",
    KeyS: "down", ArrowDown: "down",
    KeyA: "left", ArrowLeft: "left",
    KeyD: "right", ArrowRight: "right",
  };
  const actionKeys = {
    KeyE: "interact", Space: "interact",
    KeyM: "map", KeyP: "pause", KeyR: "restart",
    Enter: "confirm", NumpadEnter: "confirm",
    Escape: "escape",
  };
  window.addEventListener("keydown", (e) => {
    if (moveKeys[e.code]) {
      input[moveKeys[e.code]] = true;
      e.preventDefault();
    } else if (e.code === "ShiftLeft" || e.code === "ShiftRight") {
      input.sprint = true;
    } else if (actionKeys[e.code] && !e.repeat) {
      input.pressed.push(actionKeys[e.code]);
      if (e.code === "Space") e.preventDefault();
    }
  });
  window.addEventListener("keyup", (e) => {
    if (moveKeys[e.code]) input[moveKeys[e.code]] = false;
    if (e.code === "ShiftLeft" || e.code === "ShiftRight") input.sprint = false;
  });
  window.addEventListener("blur", () => {
    input.up = input.down = input.left = input.right = input.sprint = false;
  });
  canvas.addEventListener("pointerdown", (e) => {
    const rect = canvas.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * canvas.width;
    const y = ((e.clientY - rect.top) / rect.height) * canvas.height;
    onPin(x, y);
  });
  return input;
}

export const idleInput = () => ({
  up: false, down: false, left: false, right: false, sprint: false, pressed: [],
});
