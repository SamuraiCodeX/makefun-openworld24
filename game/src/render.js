// All drawing: the archipelago, landmarks, keeper, neighbours,
// vehicles, HUD with quest card + minimap, full map, title and win.

import { DOCKS, ISLANDS, LANDMARKS, PATHS, QUESTS, VIEW, WORLD, landmarkById } from "./config.js";
import { cameraFor, currentTarget } from "./world.js";

const FONT = "system-ui, 'Segoe UI', Roboto, sans-serif";

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = "left", weight = 600) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxW, size, color, lineH) {
  ctx.font = `500 ${size}px ${FONT}`;
  const words = str.split(" ");
  let line = "", yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      text(ctx, line, x, yy, size, color, "left", 500);
      line = word; yy += lineH;
    } else line = test;
  }
  if (line) text(ctx, line, x, yy, size, color, "left", 500);
  return yy;
}

// ---------------------------------------------------------------- world

function drawWater(ctx, cam, anim) {
  const g = ctx.createLinearGradient(0, cam.y, 0, cam.y + cam.h);
  g.addColorStop(0, "#2b6ea8");
  g.addColorStop(0.55, "#1f5c96");
  g.addColorStop(1, "#17497c");
  ctx.fillStyle = g;
  ctx.fillRect(cam.x - 40, cam.y - 40, cam.w + 80, cam.h + 80);
  // Deterministic wavelets on a jittered grid.
  ctx.strokeStyle = "rgba(190,225,250,0.35)";
  ctx.lineWidth = 2.4;
  const step = 150;
  const x0 = Math.floor(cam.x / step) * step;
  const y0 = Math.floor(cam.y / step) * step;
  for (let gx = x0; gx < cam.x + cam.w + step; gx += step) {
    for (let gy = y0; gy < cam.y + cam.h + step; gy += step) {
      const jx = ((gx * 73856093) ^ (gy * 19349663)) % 70;
      const jy = ((gx * 83492791) ^ (gy * 2971215073)) % 60;
      const wx = gx + Math.abs(jx) + Math.sin(anim * 0.9 + gx * 0.01 + gy * 0.013) * 7;
      const wy = gy + Math.abs(jy);
      ctx.beginPath();
      ctx.arc(wx, wy, 17, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  }
}

function ellipse(ctx, isl, inset, fill) {
  ctx.beginPath();
  ctx.ellipse(isl.x, isl.y, isl.rx - inset, isl.ry - inset, 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function drawIslands(ctx) {
  for (const isl of ISLANDS) {
    ellipse(ctx, isl, -16, "rgba(140,210,235,0.45)"); // shallows
    ellipse(ctx, isl, 0, isl.sand);
    ellipse(ctx, isl, 30, isl.grass);
    ellipse(ctx, isl, 130, "rgba(255,255,255,0.07)");
    // A soft hill shading toward the middle of each island.
    const g = ctx.createRadialGradient(isl.x, isl.y, 40, isl.x, isl.y, isl.rx * 0.8);
    g.addColorStop(0, "rgba(255,246,200,0.16)");
    g.addColorStop(1, "rgba(0,60,20,0.10)");
    ctx.beginPath();
    ctx.ellipse(isl.x, isl.y, isl.rx - 30, isl.ry - 30, 0, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
  }
  // Dirt paths between landmarks, gently curved.
  ctx.lineCap = "round";
  for (const [a, b] of PATHS) {
    if (a === b) continue;
    const A = landmarkById(a), B = landmarkById(b);
    const mx = (A.x + B.x) / 2 + 60, my = (A.y + B.y) / 2 - 50;
    for (const [w, style] of [[34, "#cbb27e"], [24, "#dec491"]]) {
      ctx.beginPath();
      ctx.moveTo(A.x, A.y);
      ctx.quadraticCurveTo(mx, my, B.x, B.y);
      ctx.strokeStyle = style;
      ctx.lineWidth = w;
      ctx.stroke();
    }
  }
  // Wooden docks reaching into the water.
  for (const dock of DOCKS) {
    ctx.strokeStyle = "#8a6844";
    ctx.lineWidth = 20;
    ctx.beginPath();
    ctx.moveTo(dock.shore.x, dock.shore.y);
    ctx.lineTo(dock.boat.x, dock.boat.y);
    ctx.stroke();
    ctx.strokeStyle = "rgba(60,40,20,0.5)";
    ctx.lineWidth = 2;
    for (let i = 1; i < 6; i++) {
      const t = i / 6;
      const x = dock.shore.x + (dock.boat.x - dock.shore.x) * t;
      const y = dock.shore.y + (dock.boat.y - dock.shore.y) * t;
      ctx.beginPath(); ctx.moveTo(x - 11, y); ctx.lineTo(x + 11, y); ctx.stroke();
    }
  }
}

function drawSceneryItem(ctx, it, anim) {
  const { x, y, s } = it;
  if (it.kind === "pine") {
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath(); ctx.ellipse(x + 6, y + 8, 22 * s, 9 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#6b4a2f";
    ctx.fillRect(x - 3 * s, y - 8 * s, 6 * s, 14 * s);
    for (let i = 0; i < 3; i++) {
      const w = (34 - i * 8) * s, top = y - (26 + i * 20) * s;
      ctx.fillStyle = ["#2e6b3e", "#35784a", "#3f8a54"][i];
      ctx.beginPath();
      ctx.moveTo(x - w / 2, top + 26 * s);
      ctx.lineTo(x, top);
      ctx.lineTo(x + w / 2, top + 26 * s);
      ctx.closePath(); ctx.fill();
    }
  } else if (it.kind === "tree") {
    ctx.fillStyle = "rgba(0,0,0,0.16)";
    ctx.beginPath(); ctx.ellipse(x + 7, y + 9, 26 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#7a5636";
    ctx.fillRect(x - 4 * s, y - 14 * s, 8 * s, 20 * s);
    const greens = ["#3d8a4c", "#4a9c57", "#57ad63"];
    [[0, -34, 30], [-20, -20, 21], [20, -20, 21]].forEach(([dx, dy, r], i) => {
      ctx.fillStyle = greens[i];
      ctx.beginPath(); ctx.arc(x + dx * s, y + dy * s, r * s, 0, Math.PI * 2); ctx.fill();
    });
    if (it.hue > 0.6) { // fruit dots
      ctx.fillStyle = "#f2a541";
      for (let i = 0; i < 5; i++) {
        const a = it.hue * 20 + i * 1.7;
        ctx.beginPath();
        ctx.arc(x + Math.cos(a) * 22 * s, y - 28 * s + Math.sin(a) * 16 * s, 3.4 * s, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else if (it.kind === "rock") {
    ctx.fillStyle = "#8d9299";
    ctx.beginPath();
    ctx.moveTo(x - 18 * s, y + 8 * s);
    ctx.lineTo(x - 8 * s, y - 12 * s);
    ctx.lineTo(x + 10 * s, y - 16 * s);
    ctx.lineTo(x + 19 * s, y + 8 * s);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.35)";
    ctx.beginPath();
    ctx.moveTo(x - 8 * s, y - 12 * s);
    ctx.lineTo(x + 10 * s, y - 16 * s);
    ctx.lineTo(x + 4 * s, y - 2 * s);
    ctx.closePath(); ctx.fill();
  } else if (it.kind === "flowers") {
    const cols = ["#f6c453", "#ef7aa0", "#ffffff", "#b388eb"];
    for (let i = 0; i < 7; i++) {
      const a = it.hue * 30 + i * 2.4;
      const fx = x + Math.cos(a) * 20 * s, fy = y + Math.sin(a) * 11 * s;
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath(); ctx.arc(fx, fy, 3.6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath(); ctx.arc(fx, fy, 1.5, 0, Math.PI * 2); ctx.fill();
    }
  } else if (it.kind === "house") {
    const roofs = ["#c65d3b", "#a84e6e", "#4f7fa8", "#c98a3b"];
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.fillRect(x - 40, y + 26, 88, 12);
    ctx.fillStyle = "#f3e7cf";
    ctx.fillRect(x - 42, y - 22, 84, 52);
    ctx.fillStyle = roofs[Math.floor(it.hue * roofs.length) % roofs.length];
    ctx.beginPath();
    ctx.moveTo(x - 52, y - 20); ctx.lineTo(x, y - 58); ctx.lineTo(x + 52, y - 20);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#6b4a2f";
    ctx.fillRect(x - 9, y + 2, 18, 28);
    ctx.fillStyle = "#ffe9a8";
    ctx.fillRect(x - 32, y - 8, 15, 15);
    ctx.fillRect(x + 18, y - 8, 15, 15);
  }
  void anim;
}

function lanternGlow(ctx, x, y, r, anim, lit) {
  const flicker = 1 + Math.sin(anim * 5 + x * 0.01) * 0.06;
  const g = ctx.createRadialGradient(x, y, 2, x, y, r * flicker);
  g.addColorStop(0, lit ? "rgba(255,214,120,0.85)" : "rgba(255,190,90,0.35)");
  g.addColorStop(1, "rgba(255,180,80,0)");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r * flicker, 0, Math.PI * 2); ctx.fill();
}

function drawLandmark(ctx, lm, state) {
  const { x, y } = lm;
  const anim = state.anim;
  const lit = !!state.lit[lm.id];
  ctx.fillStyle = "rgba(0,0,0,0.16)";
  ctx.beginPath(); ctx.ellipse(x + 8, y + 34, 58, 16, 0, 0, Math.PI * 2); ctx.fill();

  if (lm.kind === "tower") {
    ctx.fillStyle = "#e8dcc2";
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 40); ctx.lineTo(x - 22, y - 110);
    ctx.lineTo(x + 22, y - 110); ctx.lineTo(x + 34, y + 40);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c65d3b";
    ctx.fillRect(x - 28, y - 60, 56, 16);
    ctx.fillRect(x - 25, y - 12, 50, 16);
    lanternGlow(ctx, x, y - 132, lit ? 190 : 90, anim, lit);
    ctx.fillStyle = "#5a4632";
    ctx.fillRect(x - 20, y - 152, 40, 42);
    ctx.fillStyle = lit ? "#ffd76e" : "#f7c873";
    ctx.fillRect(x - 14, y - 146, 28, 30);
    ctx.fillStyle = "#8a4a2f";
    ctx.beginPath();
    ctx.moveTo(x - 28, y - 152); ctx.lineTo(x, y - 182); ctx.lineTo(x + 28, y - 152);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#6b4a2f";
    ctx.fillRect(x - 10, y + 8, 20, 32);
  } else if (lm.kind === "windmill") {
    ctx.fillStyle = "#f0e3c8";
    ctx.beginPath();
    ctx.moveTo(x - 40, y + 42); ctx.lineTo(x - 24, y - 84);
    ctx.lineTo(x + 24, y - 84); ctx.lineTo(x + 40, y + 42);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#a84e6e";
    ctx.beginPath();
    ctx.moveTo(x - 32, y - 82); ctx.lineTo(x, y - 118); ctx.lineTo(x + 32, y - 82);
    ctx.closePath(); ctx.fill();
    const spin = anim * (lit ? 0.9 : 0.45);
    ctx.save();
    ctx.translate(x, y - 78);
    ctx.rotate(spin);
    for (let i = 0; i < 4; i++) {
      ctx.rotate(Math.PI / 2);
      ctx.fillStyle = "#fdf6e0";
      ctx.strokeStyle = "#8a6844"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.rect(6, -13, 86, 26);
      ctx.fill(); ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = "#6b4a2f";
    ctx.beginPath(); ctx.arc(x, y - 78, 9, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(x - 10, y + 10, 20, 32);
    lanternGlow(ctx, x + 52, y + 6, lit ? 150 : 70, anim, lit);
    ctx.fillStyle = "#5a4632"; ctx.fillRect(x + 48, y - 26, 5, 44);
    ctx.fillStyle = lit ? "#ffd76e" : "#e8b45e";
    ctx.fillRect(x + 42, y - 42, 17, 18);
  } else if (lm.kind === "market") {
    const cols = ["#e2603f", "#2e8b7a", "#e8a13a"];
    [-86, 0, 86].forEach((dx, i) => {
      ctx.fillStyle = "#a97c50";
      ctx.fillRect(x + dx - 42, y - 6, 84, 40);
      for (let sIdx = 0; sIdx < 6; sIdx++) {
        ctx.fillStyle = sIdx % 2 ? "#fdf6e0" : cols[i];
        ctx.beginPath();
        ctx.moveTo(x + dx - 52 + sIdx * 17.4, y - 8);
        ctx.lineTo(x + dx - 30 + sIdx * 8, y - 52);
        ctx.lineTo(x + dx - 13 + sIdx * 8, y - 52);
        ctx.lineTo(x + dx - 35 + sIdx * 17.4, y - 8);
        ctx.closePath(); ctx.fill();
      }
      const goods = ["#f2a541", "#7bc96f", "#ef7aa0"][i];
      ctx.fillStyle = goods;
      for (let gi = 0; gi < 6; gi++) {
        ctx.beginPath();
        ctx.arc(x + dx - 28 + gi * 11, y + 8 + (gi % 2) * 9, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  } else if (lm.kind === "harbor" || lm.kind === "dock") {
    // Crates, barrels, a crane-ish mast and bunting.
    ctx.fillStyle = "#a97c50";
    [[-70, 6, 44], [-24, 16, 36], [44, 10, 40], [6, -14, 34]].forEach(([dx, dy, s]) => {
      ctx.fillRect(x + dx, y + dy, s, s);
      ctx.strokeStyle = "rgba(70,45,20,0.6)"; ctx.lineWidth = 3;
      ctx.strokeRect(x + dx, y + dy, s, s);
      ctx.beginPath();
      ctx.moveTo(x + dx, y + dy); ctx.lineTo(x + dx + s, y + dy + s);
      ctx.stroke();
    });
    ctx.fillStyle = "#8a5a3b";
    [-96, 96].forEach((dx) => {
      ctx.beginPath(); ctx.ellipse(x + dx, y + 24, 17, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#5a3d24"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(x + dx, y + 14, 17, 7, 0, 0, Math.PI); ctx.stroke();
    });
    ctx.strokeStyle = "#6b4a2f"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(x, y + 30); ctx.lineTo(x, y - 96); ctx.stroke();
    const cols = ["#e2603f", "#f6c453", "#2e8b7a", "#4f7fa8", "#ef7aa0"];
    for (let i = 0; i < 9; i++) {
      const t = i / 8;
      const bx = x + (t - 0.5) * 210;
      const by = y - 92 + Math.sin(t * Math.PI) * 26;
      ctx.fillStyle = cols[i % cols.length];
      ctx.beginPath();
      ctx.moveTo(bx - 8, by); ctx.lineTo(bx + 8, by); ctx.lineTo(bx, by + 16);
      ctx.closePath(); ctx.fill();
    }
    lanternGlow(ctx, x, y - 104, 80, anim, true);
    ctx.fillStyle = "#ffd76e";
    ctx.beginPath(); ctx.arc(x, y - 104, 8, 0, Math.PI * 2); ctx.fill();
  } else if (lm.kind === "observatory") {
    ctx.fillStyle = "#dfe6ee";
    ctx.fillRect(x - 56, y - 30, 112, 72);
    ctx.fillStyle = "#8fa8bf";
    ctx.beginPath(); ctx.arc(x, y - 30, 58, Math.PI, 0); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#5f7c96"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x + 6, y - 84); ctx.lineTo(x + 74, y - 128); ctx.stroke();
    ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(x + 40, y - 106); ctx.lineTo(x + 80, y - 132); ctx.stroke();
    ctx.fillStyle = "#ffe9a8";
    ctx.fillRect(x - 40, y - 12, 18, 18);
    ctx.fillRect(x + 24, y - 12, 18, 18);
    ctx.fillStyle = "#4a5a6a";
    ctx.fillRect(x - 11, y + 6, 22, 36);
    lanternGlow(ctx, x - 72, y + 4, 70, anim, lit);
  } else if (lm.kind === "shrine") {
    ctx.fillStyle = "#b0483e";
    ctx.fillRect(x - 58, y - 74, 13, 116);
    ctx.fillRect(x + 45, y - 74, 13, 116);
    ctx.fillRect(x - 76, y - 96, 152, 15);
    ctx.fillRect(x - 64, y - 62, 128, 11);
    ctx.fillStyle = "#8d9299";
    ctx.fillRect(x - 30, y + 8, 60, 34);
    lanternGlow(ctx, x, y - 16, lit ? 170 : 80, anim, lit);
    ctx.fillStyle = lit ? "#ffd76e" : "#e8b45e";
    ctx.fillRect(x - 13, y - 30, 26, 28);
    ctx.fillStyle = "#5a4632";
    ctx.fillRect(x - 17, y - 36, 34, 7);
  } else if (lm.kind === "village") {
    // A well and a signpost at the village green.
    ctx.fillStyle = "#9aa3ab";
    ctx.beginPath(); ctx.ellipse(x, y + 18, 40, 20, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2b6ea8";
    ctx.beginPath(); ctx.ellipse(x, y + 14, 30, 14, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#6b4a2f"; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(x - 34, y + 16); ctx.lineTo(x - 34, y - 52);
    ctx.moveTo(x + 34, y + 16); ctx.lineTo(x + 34, y - 52);
    ctx.stroke();
    ctx.fillStyle = "#c65d3b";
    ctx.beginPath();
    ctx.moveTo(x - 48, y - 50); ctx.lineTo(x, y - 80); ctx.lineTo(x + 48, y - 50);
    ctx.closePath(); ctx.fill();
    lanternGlow(ctx, x + 66, y - 6, 75, anim, true);
    ctx.strokeStyle = "#5a4632"; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(x + 66, y + 30); ctx.lineTo(x + 66, y - 22); ctx.stroke();
    ctx.fillStyle = "#ffd76e"; ctx.fillRect(x + 57, y - 40, 18, 20);
  }

  // Name plate.
  ctx.font = `700 21px ${FONT}`;
  const w = ctx.measureText(lm.name).width + 26;
  ctx.fillStyle = "rgba(20,32,44,0.72)";
  rr(ctx, x - w / 2, y + 52, w, 32, 16); ctx.fill();
  text(ctx, lm.name, x, y + 69, 21, "#fff7e0", "center", 700);
}

function drawPerson(ctx, x, y, dir, color, walk, isPlayer, anim) {
  const bob = Math.abs(Math.sin(walk)) * 3;
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath(); ctx.ellipse(x, y + 20, 17, 6, 0, 0, Math.PI * 2); ctx.fill();
  const swing = Math.sin(walk) * 9;
  ctx.strokeStyle = "#33404f"; ctx.lineWidth = 7; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x, y + 4); ctx.lineTo(x + swing * 0.7, y + 20);
  ctx.moveTo(x, y + 4); ctx.lineTo(x - swing * 0.7, y + 20);
  ctx.stroke();
  // Coat
  ctx.fillStyle = color;
  rr(ctx, x - 13, y - 20 - bob, 26, 30, 9); ctx.fill();
  // Arms swing opposite the legs.
  ctx.strokeStyle = color; ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(x - 12, y - 14 - bob); ctx.lineTo(x - 17, y + 2 - bob + swing * 0.5);
  ctx.moveTo(x + 12, y - 14 - bob); ctx.lineTo(x + 17, y + 2 - bob - swing * 0.5);
  ctx.stroke();
  // Head + hat
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath(); ctx.arc(x, y - 30 - bob, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = isPlayer ? "#c65d3b" : "#5a6b7a";
  ctx.beginPath(); ctx.arc(x, y - 34 - bob, 12, Math.PI, 0); ctx.closePath(); ctx.fill();
  ctx.fillRect(x - 15, y - 36 - bob, 30, 4);
  // Face toward movement direction (simple two eyes offset).
  const ex = Math.cos(dir) * 4, ey = Math.sin(dir) * 2;
  ctx.fillStyle = "#26313d";
  ctx.beginPath();
  ctx.arc(x - 4 + ex, y - 29 - bob + ey, 1.7, 0, Math.PI * 2);
  ctx.arc(x + 4 + ex, y - 29 - bob + ey, 1.7, 0, Math.PI * 2);
  ctx.fill();
  if (isPlayer) {
    // The keeper's lantern in hand, always glowing.
    const lx = x + 22, ly = y - 2 - bob + Math.sin(anim * 3) * 2;
    lanternGlow(ctx, lx, ly, 74, anim, true);
    ctx.fillStyle = "#5a4632";
    ctx.fillRect(lx - 6, ly - 9, 12, 16);
    ctx.fillStyle = "#ffd76e";
    ctx.fillRect(lx - 4, ly - 6, 8, 10);
  }
}

function drawBike(ctx, x, y, dir, withRider, walk, anim) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(dir);
  ctx.strokeStyle = "#26313d"; ctx.lineWidth = 4;
  for (const dx of [-24, 24]) {
    ctx.beginPath(); ctx.arc(dx, 0, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(dx - 13, 0); ctx.lineTo(dx + 13, 0);
    ctx.moveTo(dx, -13); ctx.lineTo(dx, 13);
    ctx.strokeStyle = "rgba(38,49,61,0.45)"; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = "#26313d"; ctx.lineWidth = 4;
  }
  ctx.strokeStyle = "#c65d3b"; ctx.lineWidth = 5; ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-24, 0); ctx.lineTo(-4, -14); ctx.lineTo(20, -12); ctx.lineTo(24, 0);
  ctx.moveTo(-4, -14); ctx.lineTo(2, 0); ctx.lineTo(-24, 0);
  ctx.stroke();
  ctx.strokeStyle = "#26313d"; ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-10, -18); ctx.lineTo(2, -18); // saddle
  ctx.moveTo(20, -12); ctx.lineTo(24, -20); ctx.lineTo(16, -23); // bars
  ctx.stroke();
  ctx.restore();
  if (withRider) drawPerson(ctx, x, y - 16, dir, "#2e8b7a", walk * 2, true, anim);
}

function drawBoat(ctx, x, y, dir, withRider, anim) {
  const bob = Math.sin(anim * 1.8 + x * 0.01) * 3;
  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(dir);
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath(); ctx.ellipse(-38, 0, 34, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#a8643c";
  ctx.beginPath();
  ctx.moveTo(-46, -17); ctx.lineTo(30, -17); ctx.lineTo(52, 0);
  ctx.lineTo(30, 17); ctx.lineTo(-46, 17); ctx.lineTo(-56, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#c98a54";
  ctx.beginPath();
  ctx.moveTo(-40, -12); ctx.lineTo(28, -12); ctx.lineTo(44, 0);
  ctx.lineTo(28, 12); ctx.lineTo(-40, 12); ctx.lineTo(-48, 0);
  ctx.closePath(); ctx.fill();
  // Mast + triangular sail with a lantern stripe.
  ctx.strokeStyle = "#6b4a2f"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(2, 0); ctx.lineTo(2, -80); ctx.stroke();
  ctx.fillStyle = "#fdf6e0";
  ctx.beginPath();
  ctx.moveTo(4, -78); ctx.lineTo(4, -4); ctx.lineTo(-46, -4);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(138,104,68,0.7)"; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#e2603f";
  ctx.beginPath();
  ctx.moveTo(4, -52); ctx.lineTo(4, -30); ctx.lineTo(-30, -30);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  if (withRider) drawPerson(ctx, x - Math.cos(dir) * 30, y - Math.sin(dir) * 30 - 6 + bob, dir, "#2e8b7a", 0, true, anim);
}

function drawShard(ctx, shard, anim) {
  const bob = Math.sin(anim * 2.6 + shard.x * 0.05) * 5;
  lanternGlow(ctx, shard.x, shard.y + bob, 58, anim, true);
  ctx.save();
  ctx.translate(shard.x, shard.y + bob);
  ctx.rotate(Math.sin(anim * 1.4 + shard.y) * 0.35);
  ctx.fillStyle = "#ffe08a";
  ctx.beginPath();
  ctx.moveTo(0, -17); ctx.lineTo(11, 0); ctx.lineTo(0, 17); ctx.lineTo(-11, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath();
  ctx.moveTo(0, -17); ctx.lineTo(11, 0); ctx.lineTo(0, 0);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}

// ------------------------------------------------------------------ HUD

function drawMinimap(ctx, state, x, y, w, h, big) {
  const sx = w / WORLD.w, sy = h / WORLD.h;
  ctx.fillStyle = "rgba(16,42,66,0.88)";
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 14); ctx.fill();
  ctx.strokeStyle = "rgba(255,240,200,0.5)"; ctx.lineWidth = 2;
  rr(ctx, x - 6, y - 6, w + 12, h + 12, 14); ctx.stroke();
  ctx.save();
  rr(ctx, x, y, w, h, 9); ctx.clip();
  ctx.fillStyle = "#1f5c96";
  ctx.fillRect(x, y, w, h);
  for (const isl of ISLANDS) {
    ctx.beginPath();
    ctx.ellipse(x + isl.x * sx, y + isl.y * sy, isl.rx * sx, isl.ry * sy, 0, 0, Math.PI * 2);
    ctx.fillStyle = isl.grass; ctx.fill();
    ctx.strokeStyle = isl.sand; ctx.lineWidth = big ? 5 : 3; ctx.stroke();
    if (big) text(ctx, isl.name, x + isl.x * sx, y + (isl.y + isl.ry * 0.62) * sy, 17, "rgba(255,250,230,0.9)", "center", 700);
  }
  for (const lm of LANDMARKS) {
    ctx.fillStyle = state.lit[lm.id] ? "#ffd76e" : "#fff7e0";
    ctx.beginPath(); ctx.arc(x + lm.x * sx, y + lm.y * sy, big ? 6 : 3.6, 0, Math.PI * 2); ctx.fill();
    if (big) text(ctx, lm.name, x + lm.x * sx, y + lm.y * sy - 16, 15, "#ffffff", "center", 600);
  }
  const target = currentTarget(state);
  if (target && state.phase === "play") {
    const pulse = 8 + Math.sin(state.anim * 4) * 3;
    ctx.strokeStyle = "#ffb02e"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(x + target.x * sx, y + target.y * sy, (big ? 14 : 9) + pulse * 0.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (state.pin) {
    ctx.fillStyle = "#ef7aa0";
    ctx.beginPath(); ctx.arc(x + state.pin.x * sx, y + state.pin.y * sy, big ? 7 : 4.5, 0, Math.PI * 2); ctx.fill();
  }
  const p = state.player;
  ctx.save();
  ctx.translate(x + p.x * sx, y + p.y * sy);
  ctx.rotate(p.dir);
  ctx.fillStyle = "#ffffff";
  ctx.strokeStyle = "#c65d3b"; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(big ? 13 : 9, 0); ctx.lineTo(-8, -6); ctx.lineTo(-8, 6);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
  ctx.restore();
  if (!big) text(ctx, "M — map", x + w / 2, y + h + 24, 14, "rgba(255,247,224,0.85)", "center", 600);
}

function formatTime(sec) {
  const m = Math.floor(sec / 60), s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function drawHud(ctx, state) {
  const target = currentTarget(state);
  const q = QUESTS[state.questIndex];
  // Quest card, top-left.
  ctx.fillStyle = "rgba(18,30,42,0.82)";
  rr(ctx, 18, 18, 392, q ? 118 : 70, 16); ctx.fill();
  ctx.strokeStyle = "rgba(255,214,120,0.55)"; ctx.lineWidth = 2;
  rr(ctx, 18, 18, 392, q ? 118 : 70, 16); ctx.stroke();
  text(ctx, "✦ THE KEEPER'S ROUTE", 38, 44, 15, "#ffd76e", "left", 800);
  if (q && target) {
    text(ctx, `${state.questIndex + 1}/${QUESTS.length} · ${q.title}`, 38, 72, 22, "#ffffff", "left", 800);
    const desc = q.action === "collect"
      ? `${target.desc} (${Math.min(state.shardsHeld, q.need)}/${q.need})`
      : target.desc;
    wrap(ctx, desc, 38, 98, 352, 16, "rgba(255,255,255,0.85)", 20);
    const dist = Math.round(Math.hypot(state.player.x - target.x, state.player.y - target.y) / 24);
    text(ctx, `◆ ${dist} m`, 392 - 24, 44, 16, "#ffb02e", "right", 800);
  }
  // Status chips, bottom-left: mode, stamina, shards, clock.
  const p = state.player;
  const modeLabel = { foot: "On foot", bike: "Bicycle", boat: "Sailboat" }[p.mode];
  ctx.fillStyle = "rgba(18,30,42,0.82)";
  rr(ctx, 18, VIEW.h - 62, 430, 46, 14); ctx.fill();
  text(ctx, modeLabel, 36, VIEW.h - 39, 18, "#ffffff", "left", 700);
  text(ctx, `✦ ${state.shardsTotal}`, 190, VIEW.h - 39, 18, "#ffe08a", "left", 700);
  if (state.hasParcel) text(ctx, "▣ parcel", 250, VIEW.h - 39, 17, "#ffffff", "left", 700);
  text(ctx, formatTime(state.time), 430 - 18, VIEW.h - 39, 17, "rgba(255,255,255,0.85)", "right", 600);
  if (p.mode === "foot") {
    ctx.fillStyle = "rgba(255,255,255,0.25)";
    rr(ctx, 18, VIEW.h - 76, 170, 8, 4); ctx.fill();
    ctx.fillStyle = "#7bc96f";
    rr(ctx, 18, VIEW.h - 76, 170 * p.stamina, 8, 4); ctx.fill();
  }
  drawMinimap(ctx, state, VIEW.w - 276, 24, 252, 182, false);
  // Controls hint, bottom-right.
  text(ctx, "WASD move · Shift sprint · E interact · Click set pin · P pause",
    VIEW.w - 24, VIEW.h - 26, 15, "rgba(255,255,255,0.75)", "right", 500);
  // Interaction prompt.
  if (state.prompt && state.phase === "play") {
    const label = `E — ${state.prompt.label}`;
    ctx.font = `700 19px ${FONT}`;
    const w = ctx.measureText(label).width + 44;
    ctx.fillStyle = "rgba(18,30,42,0.9)";
    rr(ctx, VIEW.w / 2 - w / 2, VIEW.h - 118, w, 44, 22); ctx.fill();
    ctx.strokeStyle = "#ffd76e"; ctx.lineWidth = 2;
    rr(ctx, VIEW.w / 2 - w / 2, VIEW.h - 118, w, 44, 22); ctx.stroke();
    text(ctx, label, VIEW.w / 2, VIEW.h - 95, 19, "#fff7e0", "center", 700);
  }
  // Toast.
  if (state.toast && state.anim < state.toast.until) {
    ctx.font = `600 19px ${FONT}`;
    const w = Math.min(860, ctx.measureText(state.toast.text).width + 52);
    ctx.fillStyle = "rgba(64,42,18,0.92)";
    rr(ctx, VIEW.w / 2 - w / 2, 152, w, 46, 16); ctx.fill();
    text(ctx, state.toast.text, VIEW.w / 2, 176, 19, "#ffe9b8", "center", 600);
  }
  // Off-screen waypoint arrow toward the quest target.
  if (target && state.phase === "play") {
    const cam = cameraFor(state, VIEW.w, VIEW.h);
    const tx = target.x - cam.x, ty = target.y - cam.y;
    if (tx < 0 || tx > VIEW.w || ty < 0 || ty > VIEW.h) {
      const cx = VIEW.w / 2, cy = VIEW.h / 2;
      const ang = Math.atan2(ty - cy, tx - cx);
      const ax = cx + Math.cos(ang) * (VIEW.w / 2 - 90);
      const ay = cy + Math.sin(ang) * (VIEW.h / 2 - 90);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.fillStyle = "#ffb02e";
      ctx.strokeStyle = "rgba(90,50,0,0.7)"; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(26, 0); ctx.lineTo(-14, -15); ctx.lineTo(-6, 0); ctx.lineTo(-14, 15);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();
      lanternGlow(ctx, ax, ay, 44, state.anim, true);
    }
  }
}

// ---------------------------------------------------------------- scenes

export function renderFrame(ctx, state) {
  const cam = cameraFor(state, VIEW.w, VIEW.h);
  ctx.save();
  ctx.scale(VIEW.w / cam.w, VIEW.h / cam.h);
  ctx.translate(-cam.x, -cam.y);

  drawWater(ctx, cam, state.anim);
  drawIslands(ctx);

  // Quest beacon column of light.
  const target = currentTarget(state);
  if (target && state.phase === "play") {
    const pulse = 0.55 + Math.sin(state.anim * 3.2) * 0.2;
    const g = ctx.createLinearGradient(0, target.y - 340, 0, target.y);
    g.addColorStop(0, "rgba(255,190,80,0)");
    g.addColorStop(1, `rgba(255,190,80,${pulse * 0.5})`);
    ctx.fillStyle = g;
    ctx.fillRect(target.x - 26, target.y - 340, 52, 340);
    ctx.strokeStyle = "rgba(255,176,46,0.9)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(target.x, target.y + 14, 54 + Math.sin(state.anim * 3.2) * 7, 20, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (state.pin && state.phase === "play") {
    ctx.fillStyle = "#ef7aa0";
    ctx.beginPath();
    ctx.moveTo(state.pin.x, state.pin.y);
    ctx.lineTo(state.pin.x - 11, state.pin.y - 30);
    ctx.lineTo(state.pin.x + 11, state.pin.y - 30);
    ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.arc(state.pin.x, state.pin.y - 34, 10, 0, Math.PI * 2); ctx.fill();
  }

  for (const shard of state.shards) if (!shard.taken) drawShard(ctx, shard, state.anim);

  // Depth-sorted actors and scenery.
  const drawables = [];
  for (const it of state.scenery) {
    if (it.x > cam.x - 90 && it.x < cam.x + cam.w + 90 &&
        it.y > cam.y - 130 && it.y < cam.y + cam.h + 90) {
      drawables.push({ y: it.y, draw: () => drawSceneryItem(ctx, it, state.anim) });
    }
  }
  for (const lm of LANDMARKS) {
    drawables.push({ y: lm.y + 30, draw: () => drawLandmark(ctx, lm, state) });
  }
  for (const bike of state.bikes) {
    if (!bike.taken) drawables.push({ y: bike.y, draw: () => drawBike(ctx, bike.x, bike.y, -0.4, false, 0, state.anim) });
  }
  for (const boat of state.boats) {
    if (!boat.taken) drawables.push({ y: boat.y, draw: () => drawBoat(ctx, boat.x, boat.y, 2.6, false, state.anim) });
  }
  for (const npc of state.npcs) {
    drawables.push({
      y: npc.y,
      draw: () => {
        drawPerson(ctx, npc.x, npc.y, npc.dir, npc.color, state.anim * 6 + npc.phase, false, state.anim);
        const near = Math.hypot(state.player.x - npc.x, state.player.y - npc.y) < 170;
        if (near && state.phase === "play") {
          ctx.font = `600 16px ${FONT}`;
          const w = Math.max(ctx.measureText(npc.line).width, ctx.measureText(npc.name).width) + 30;
          ctx.fillStyle = "rgba(255,252,240,0.96)";
          rr(ctx, npc.x - w / 2, npc.y - 118, w, 56, 13); ctx.fill();
          text(ctx, npc.name, npc.x, npc.y - 102, 15, "#8a5a2b", "center", 800);
          text(ctx, npc.line, npc.x, npc.y - 80, 16, "#26313d", "center", 600);
        } else {
          text(ctx, npc.name, npc.x, npc.y - 56, 15, "rgba(255,255,255,0.92)", "center", 700);
        }
      },
    });
  }
  const p = state.player;
  drawables.push({
    y: p.y + 4,
    draw: () => {
      if (p.mode === "bike") drawBike(ctx, p.x, p.y, p.dir, true, p.walkCycle, state.anim);
      else if (p.mode === "boat") drawBoat(ctx, p.x, p.y, p.dir, true, state.anim);
      else drawPerson(ctx, p.x, p.y, p.dir, "#2e8b7a", p.moving ? p.walkCycle * 3.2 : 0, true, state.anim);
    },
  });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.draw();

  // Dusk tint that deepens as the route goes on.
  const dusk = state.phase === "title" ? 0.16 : 0.10 + state.questIndex * 0.035;
  ctx.fillStyle = `rgba(38,32,86,${dusk})`;
  ctx.fillRect(cam.x - 40, cam.y - 40, cam.w + 80, cam.h + 80);
  ctx.restore();

  if (state.phase === "play") drawHud(ctx, state);
  if (state.showMap && state.phase === "play") {
    ctx.fillStyle = "rgba(10,22,36,0.72)";
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    text(ctx, "Lantern Archipelago", VIEW.w / 2, 56, 34, "#fff7e0", "center", 800);
    drawMinimap(ctx, state, 190, 96, 900, 520, true);
    text(ctx, "M or Esc — close map", VIEW.w / 2, VIEW.h - 34, 17, "rgba(255,255,255,0.85)", "center", 600);
  }
  if (state.paused && state.phase === "play") {
    ctx.fillStyle = "rgba(10,22,36,0.62)";
    ctx.fillRect(0, 0, VIEW.w, VIEW.h);
    text(ctx, "Paused", VIEW.w / 2, VIEW.h / 2 - 30, 52, "#fff7e0", "center", 800);
    text(ctx, "P — resume · R — restart the route", VIEW.w / 2, VIEW.h / 2 + 26, 20, "#ffffff", "center", 600);
  }
  if (state.phase === "title") drawTitle(ctx, state);
  if (state.phase === "win") drawWin(ctx, state);
}

function drawLanternIcon(ctx, x, y, scale) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = "#5a4632"; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(0, -34); ctx.lineTo(0, -22); ctx.stroke();
  ctx.fillStyle = "#8a4a2f";
  ctx.beginPath();
  ctx.moveTo(-20, -22); ctx.lineTo(20, -22); ctx.lineTo(13, -12); ctx.lineTo(-13, -12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = "#ffd76e";
  rr(ctx, -15, -12, 30, 34, 6); ctx.fill();
  ctx.strokeStyle = "#8a5a2b"; ctx.lineWidth = 2.4;
  rr(ctx, -15, -12, 30, 34, 6); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-5, -12); ctx.lineTo(-5, 22);
  ctx.moveTo(5, -12); ctx.lineTo(5, 22);
  ctx.stroke();
  ctx.fillStyle = "#fff3c4";
  ctx.beginPath(); ctx.arc(0, 5, 6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#8a4a2f";
  ctx.fillRect(-12, 22, 24, 6);
  ctx.restore();
}

function drawTitle(ctx, state) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW.h);
  g.addColorStop(0, "rgba(16,30,54,0.30)");
  g.addColorStop(0.72, "rgba(16,30,54,0.62)");
  g.addColorStop(1, "rgba(12,22,40,0.88)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  lanternGlow(ctx, VIEW.w / 2, 168, 220, state.anim, true);
  drawLanternIcon(ctx, VIEW.w / 2, 168, 1.6);
  text(ctx, "LANTERN ARCHIPELAGO", VIEW.w / 2, 262, 64, "#fff7e0", "center", 800);
  text(ctx, "The Keeper's Route", VIEW.w / 2, 316, 32, "#ffd76e", "center", 700);
  text(ctx, "Five islands, one brass lantern, and every light to wake before full dark.",
    VIEW.w / 2, 362, 20, "rgba(255,255,255,0.92)", "center", 500);
  text(ctx, "Walk the paths, borrow a bicycle, sail between the docks — follow the beacon.",
    VIEW.w / 2, 392, 20, "rgba(255,255,255,0.92)", "center", 500);
  // Start button.
  const pulse = 1 + Math.sin(state.anim * 3) * 0.02;
  ctx.save();
  ctx.translate(VIEW.w / 2, 478);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = "#e2603f";
  rr(ctx, -170, -34, 340, 68, 34); ctx.fill();
  ctx.strokeStyle = "#ffd76e"; ctx.lineWidth = 3;
  rr(ctx, -170, -34, 340, 68, 34); ctx.stroke();
  text(ctx, "START THE ROUTE", 0, 2, 26, "#ffffff", "center", 800);
  ctx.restore();
  text(ctx, "WASD / arrows — move · Shift — sprint · E — talk, ride, sail, light",
    VIEW.w / 2, 566, 18, "rgba(255,255,255,0.88)", "center", 600);
  text(ctx, "M — map · Click — drop a pin · P — pause · R — restart",
    VIEW.w / 2, 596, 18, "rgba(255,255,255,0.88)", "center", 600);
  text(ctx, "Enter or click to begin", VIEW.w / 2, 648, 16, "rgba(255,214,120,0.9)", "center", 600);
}

function drawWin(ctx, state) {
  ctx.fillStyle = "rgba(12,22,40,0.68)";
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Deterministic confetti lanterns rising.
  const cols = ["#ffd76e", "#ef7aa0", "#7bc96f", "#6ec3e8", "#f2a541"];
  for (let i = 0; i < 70; i++) {
    const x = (i * 173) % VIEW.w;
    const y = VIEW.h - ((state.anim * (26 + (i % 5) * 9) + i * 97) % (VIEW.h + 60));
    lanternGlow(ctx, x, y, 30, state.anim + i, true);
    ctx.fillStyle = cols[i % cols.length];
    rr(ctx, x - 7, y - 9, 14, 18, 5); ctx.fill();
  }
  lanternGlow(ctx, VIEW.w / 2, 196, 260, state.anim, true);
  drawLanternIcon(ctx, VIEW.w / 2, 196, 1.8);
  text(ctx, "EVERY LIGHT IS LIT", VIEW.w / 2, 300, 56, "#fff7e0", "center", 800);
  text(ctx, "The Grand Lantern answers across the water, island by island.",
    VIEW.w / 2, 350, 21, "rgba(255,255,255,0.92)", "center", 500);
  const stats = [
    ["Route time", formatTime(state.time)],
    ["Distance travelled", `${state.distance.toFixed(1)} km`],
    ["Glow shards found", `${state.shardsTotal} / 12`],
    ["Islands discovered", `${state.visited.size} / ${ISLANDS.length}`],
  ];
  ctx.fillStyle = "rgba(18,30,42,0.88)";
  rr(ctx, VIEW.w / 2 - 250, 392, 500, 168, 18); ctx.fill();
  ctx.strokeStyle = "rgba(255,214,120,0.6)"; ctx.lineWidth = 2;
  rr(ctx, VIEW.w / 2 - 250, 392, 500, 168, 18); ctx.stroke();
  stats.forEach(([label, value], i) => {
    const y = 428 + i * 38;
    text(ctx, label, VIEW.w / 2 - 210, y, 19, "rgba(255,255,255,0.8)", "left", 500);
    text(ctx, value, VIEW.w / 2 + 210, y, 19, "#ffd76e", "right", 800);
  });
  text(ctx, "Press R or Enter to walk the route again", VIEW.w / 2, 622, 19, "#ffffff", "center", 700);
}
