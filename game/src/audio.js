// Tiny synthesized sound cues — no audio files, no network.
// Everything is guarded so headless renders and muted runs stay silent.

let ctx = null;

function ensure() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    return null;
  }
  return ctx;
}

function tone(freq, at, dur, type = "sine", gain = 0.12) {
  const ac = ensure();
  if (!ac) return;
  if (ac.state === "suspended") ac.resume();
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t0 = ac.currentTime + at;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function playCue(name, muted) {
  if (muted || typeof window === "undefined") return;
  if (name === "shard") {
    tone(1318, 0, 0.35);
    tone(1975, 0.07, 0.4);
  } else if (name === "quest" || name === "discover") {
    tone(659, 0, 0.4);
    tone(880, 0.12, 0.45);
    tone(1174, 0.24, 0.6);
  } else if (name === "pickup") {
    tone(523, 0, 0.25, "triangle");
    tone(784, 0.09, 0.35, "triangle");
  } else if (name === "bell") {
    tone(2093, 0, 0.5, "sine", 0.08);
    tone(2093, 0.16, 0.5, "sine", 0.06);
  } else if (name === "splash") {
    tone(220, 0, 0.3, "triangle", 0.07);
    tone(164, 0.1, 0.4, "triangle", 0.06);
  } else if (name === "win") {
    [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) =>
      tone(f, i * 0.16, 0.7, "triangle", 0.11));
  }
}
