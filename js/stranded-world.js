/* Stranded: the Landing Meadow map (Phase 1's only mission)
   The meadow is a floating island in a sunny sky: round clearings joined by grassy paths,
   with soft cliff edges and clouds below. The ground is drawn once into 512 px tiles ("chunks")
   and copied each frame, which keeps it fast on Chromebooks.
   Route: crash site → Zone 1 (tutorial) → bridge over the creek → Zone 2 → checkpoint beacon
          → Zone 3 (flower grove) → Zone 4 (rocky rise) → boss arena (Tinkerbolt). */
window.MML = window.MML || {};
(function (MML) {
  const A = MML.strandedArt, C = A.C;
  const W = 3400, H = 2300;

  // Clearings (circles) and the paths between them (capsules). Together they are the walkable ground.
  const N = {
    crash: { x: 560, y: 1720, r: 300 },
    z1: { x: 1220, y: 1660, r: 270 },
    z2: { x: 2130, y: 1520, r: 300 },
    cp: { x: 2560, y: 1130, r: 190 },
    z3: { x: 2700, y: 660, r: 310 },
    z4: { x: 1980, y: 520, r: 260 },
    boss: { x: 1090, y: 640, r: 420 },
  };
  const ROUTE = ["crash", "z1", "z2", "cp", "z3", "z4", "boss"];
  const CORRIDOR = 118; // half width of the grassy paths
  const circles = Object.values(N);
  const caps = [];
  for (let i = 0; i < ROUTE.length - 1; i++) { const a = N[ROUTE[i]], b = N[ROUTE[i + 1]]; caps.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, r: CORRIDOR }); }
  // A small viewpoint ledge off the crash site, just for looks and a supply crate
  circles.push({ x: 380, y: 2000, r: 150 }); caps.push({ ax: 560, ay: 1720, bx: 380, by: 2000, r: 100 });
  // A side nook in Zone 3 with a crate and berry bushes
  circles.push({ x: 3060, y: 880, r: 150 }); caps.push({ ax: 2700, ay: 660, bx: 3060, by: 880, r: 96 });

  // The creek crosses the path between Zone 1 and Zone 2, under a little bridge, and spills off the cliffs as waterfalls
  const CREEK = { x1: 1610, y1: 1290, x2: 1650, y2: 1900, r: 34 };
  const BRIDGE = { x: 1545, y: 1538, w: 180, h: 118 }; // walkable rectangle over the water

  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }
  // How far inside the ground a point is (positive = inside). Used for walking and for drawing the edges.
  function groundDepth(x, y) {
    let best = -1e9;
    for (const c of circles) best = Math.max(best, c.r - Math.hypot(x - c.x, y - c.y));
    for (const k of caps) best = Math.max(best, k.r - segDist(x, y, k.ax, k.ay, k.bx, k.by));
    return best;
  }
  const inCreek = (x, y, pad = 0) => segDist(x, y, CREEK.x1, CREEK.y1, CREEK.x2, CREEK.y2) < CREEK.r + pad;
  const onBridge = (x, y) => x > BRIDGE.x && x < BRIDGE.x + BRIDGE.w && y > BRIDGE.y && y < BRIDGE.y + BRIDGE.h;

  /* ---------- Things standing on the ground ---------- */
  const R = A.rng(20261218);
  const solids = [];   // round obstacles: { x, y, r, kind }
  const decor = [];    // things drawn standing up (trees, rocks, bushes, ship...), sorted by y when drawn
  function place(kind, x, y, r, extra) { const o = Object.assign({ kind, x, y, r }, extra || {}); if (r) solids.push(o); decor.push(o); return o; }
  // The crashed ship (the base) and a few loose bolts
  place("ship", 520, 1650, 95);
  // Trees and rocks along the edges of each clearing (never on the path through it)
  function ring(n, kinds, count, minR, maxR) {
    let tries = 0, made = 0;
    while (made < count && tries++ < count * 40) {
      const a = R() * A.TAU, d = n.r * (minR + R() * (maxR - minR));
      const x = n.x + Math.cos(a) * d, y = n.y + Math.sin(a) * d;
      if (groundDepth(x, y) < 50 || nearRoute(x, y, 150) || inCreek(x, y, 60)) continue;
      if (solids.some((s) => Math.hypot(s.x - x, s.y - y) < s.r + 60)) continue;
      const kind = kinds[Math.floor(R() * kinds.length)];
      place(kind, x, y, kind.startsWith("tree") ? 22 : kind === "rockBig" ? 40 : kind === "rock" ? 26 : 22);
      made++;
    }
  }
  // The middle line of the walking route, so scenery stays off it
  const routeLine = ROUTE.map((k) => N[k]);
  function nearRoute(x, y, d) {
    for (let i = 0; i < routeLine.length - 1; i++) if (segDist(x, y, routeLine[i].x, routeLine[i].y, routeLine[i + 1].x, routeLine[i + 1].y) < d) return true;
    return false;
  }
  // Spots given as (clearing, angle in degrees where 90 = down, fraction of the radius)
  const NOOK = { x: 3060, y: 880, r: 150 }, LEDGE = { x: 380, y: 2000, r: 150 };
  const at = (n, deg, f) => ({ x: n.x + Math.cos(deg * Math.PI / 180) * n.r * f, y: n.y + Math.sin(deg * Math.PI / 180) * n.r * f });
  // Berry bushes: hit one to knock a heal berry loose (once each)
  const bushes = [at(N.crash, 150, 0.62), at(N.z1, 75, 0.62), at(N.z2, 115, 0.62), at(N.cp, 200, 0.55), at(NOOK, 300, 0.5), at(NOOK, 130, 0.55),
    at(N.z4, 215, 0.6), at(N.boss, 125, 0.72), at(N.boss, 320, 0.72)]
    .map((p, i) => place("bush", p.x, p.y, 22, { id: "b" + i, berries: 1 }));
  // Supply crates: open with E for loot (once each, saved with the checkpoint)
  const crates = [at(LEDGE, 0, 0), at(N.z1, 250, 0.58), at(N.z2, 55, 0.6), at(NOOK, 20, 0.2), at(N.z4, 275, 0.55), at(N.crash, 300, 0.6)]
    .map((p, i) => place("crate", p.x, p.y, 18, { id: "c" + i, open: false }));
  ring(N.crash, ["treePink", "treeGreen", "rock", "bushBare"], 7, 0.55, 0.92);
  ring(N.z1, ["treePink", "treeGreen", "rock"], 6, 0.6, 0.92);
  ring(N.z2, ["treeGreen", "treePink", "rockBig", "rock"], 7, 0.55, 0.92);
  ring(N.cp, ["treePink", "bushBare"], 3, 0.6, 0.9);
  ring(N.z3, ["treePink", "treePink", "treeGreen", "rock"], 8, 0.5, 0.92);
  ring(N.z4, ["rockBig", "rock", "rock", "treeGreen"], 7, 0.45, 0.9);
  ring(N.boss, ["treePink", "treeGreen", "rockBig"], 9, 0.8, 0.96);
  // A few rocks inside the bigger fights give cover and make the space more interesting
  place("rock", N.z2.x - 130, N.z2.y - 110, 26); place("rock", N.z3.x - 150, N.z3.y + 40, 26);
  place("rockBig", N.z4.x + 40, N.z4.y + 120, 40); place("rock", N.boss.x - 230, N.boss.y + 200, 26); place("rock", N.boss.x + 260, N.boss.y + 40, 26);

  // Checkpoint beacon: saves the mission partway through
  const beacon = place("beacon", N.cp.x + 40, N.cp.y - 30, 16, { id: "cp1", lit: false });

  // Light gates: closed until the fight before them is cleared. Each is a line across a path.
  function gateAt(fromKey, toKey, t, id) {
    const a = N[fromKey], b = N[toKey], x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
    const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, half = CORRIDOR + 30;
    return { id, x, y, ax: x + nx * half, ay: y + ny * half, bx: x - nx * half, by: y - ny * half, open: false, fade: 0 };
  }
  const gates = [gateAt("z1", "z2", 0.33, "g1"), gateAt("z2", "cp", 0.6, "g2"), gateAt("z3", "z4", 0.53, "g3"), gateAt("z4", "boss", 0.41, "g4")];

  // Fights: entering the zone starts its waves; clearing them opens the gate.
  // Dec 2026 (teacher: "faster to the boss"): fewer plain waves; each fight brings in something new.
  // A wave can show its own hint (waveHints) the first time it starts.
  const zones = [
    { id: "z1", n: N.z1, gate: "g1", hint: "Meadow critters! Press J to swing your sword.",
      waves: [[["bloblet", 3]]] },
    { id: "z2", n: N.z2, gate: "g2", hint: "Buzzbots shoot from far away. Press K: your blaster aims for you.",
      waves: [[["buzzbot", 2], ["bloblet", 2]], [["rollbot", 1], ["buzzbot", 1], ["bloblet", 2]]],
      waveHints: [null, "A Rollbot! It shakes before it charges. Press Space to roll out of the way."] },
    { id: "z3", n: N.z3, gate: "g3", hint: "Puffcaps puff pollen when you get close. Back away or roll!",
      waves: [[["puffcap", 2], ["rollbot", 1], ["bloblet", 2]]] },
    { id: "z4", n: N.z4, gate: "g4", hint: "A big crowd! Press 1 for your Gravity Well, then swing.",
      waves: [[["bloblet", 4], ["puffcap", 1], ["buzzbot", 1], ["rollbot", 1]]] },
  ];

  /* ---------- Walking and bumping into things ---------- */
  // Can a round body of radius r stand at (x, y)? Flying things ignore water.
  function free(x, y, r, opts = {}) {
    if (groundDepth(x, y) < r) return false;
    if (!opts.fly && inCreek(x, y, r * 0.6) && !onBridge(x, y)) return false;
    for (const g of gates) if (!g.open && segDist(x, y, g.ax, g.ay, g.bx, g.by) < r + 6) return false;
    if (!opts.ghost) for (const s of solids) { const d = Math.hypot(x - s.x, y - s.y); if (d < s.r + r) return false; }
    return true;
  }
  // Move as far as possible toward (x + dx, y + dy), sliding along walls
  function move(o, dx, dy, r, opts) {
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 8));
    const sx = dx / steps, sy = dy / steps;
    let hit = false;
    for (let i = 0; i < steps; i++) {
      if (free(o.x + sx, o.y, r, opts)) o.x += sx; else hit = true;
      if (free(o.x, o.y + sy, r, opts)) o.y += sy; else hit = true;
    }
    return hit;
  }
  // Does a straight line hit a tree or rock? (bolts and orbs)
  function hitsSolid(x, y, r) { for (const s of solids) if (Math.hypot(x - s.x, y - s.y) < s.r + r) return s; return null; }

  /* ---------- Drawing the ground ---------- */
  const CH = 512;
  // Where the creek reaches the bottom edge of the island (the waterfall starts there)
  const FALL = (() => {
    let y = 1600;
    const xAt = (yy) => CREEK.x1 + (CREEK.x2 - CREEK.x1) * (yy - CREEK.y1) / (CREEK.y2 - CREEK.y1);
    while (y < H && groundDepth(xAt(y), y) > 0) y += 2;
    return { x: xAt(y), y: y + 10 };
  })();
  function shapePath(g, grow, dy) {
    g.beginPath();
    for (const c of circles) { g.moveTo(c.x + c.r + grow, c.y + dy); g.arc(c.x, c.y + dy, c.r + grow, 0, A.TAU); }
    for (const k of caps) {
      const ang = Math.atan2(k.by - k.ay, k.bx - k.ax), r = k.r + grow;
      g.moveTo(k.ax + Math.cos(ang + Math.PI / 2) * r, k.ay + dy + Math.sin(ang + Math.PI / 2) * r);
      g.arc(k.ax, k.ay + dy, r, ang + Math.PI / 2, ang + Math.PI * 1.5);
      g.arc(k.bx, k.by + dy, r, ang - Math.PI / 2, ang + Math.PI / 2);
      g.closePath();
    }
  }
  // Grass tufts, flowers and pebbles, placed the same way every time
  const sprinkles = [];
  (function () {
    const r = A.rng(77);
    for (let i = 0; i < 2600; i++) {
      const x = r() * W, y = r() * H, d = groundDepth(x, y);
      if (d < 14 || (inCreek(x, y, 22) && !onBridge(x, y))) continue;
      const t = r();
      sprinkles.push({ x, y, k: t < 0.5 ? "tuft" : t < 0.86 ? "flower" : "pebble", c: Math.floor(r() * 5), s: 0.7 + r() * 0.6 });
    }
  })();
  const FLOWER = ["#ffffff", "#fbd3df", "#ffe08a", "#cdb6ec", "#ffc6a8"];
  const clouds = [];
  (function () { const r = A.rng(5); for (let i = 0; i < 70; i++) clouds.push({ x: r() * W, y: r() * H, s: 0.8 + r() * 1.6, a: 0.55 + r() * 0.4 }); })();

  function drawChunk(g, cx, cy, scale) {
    const x0 = cx * CH, y0 = cy * CH;
    g.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
    // sky far below the island
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#a6daf6"); sky.addColorStop(1, "#cbeafb");
    g.fillStyle = sky; g.fillRect(x0, y0, CH, CH);
    for (const c of clouds) if (c.x > x0 - 120 && c.x < x0 + CH + 120 && c.y > y0 - 120 && c.y < y0 + CH + 120) A.cloudPuff(g, c.x, c.y, c.s, c.a);
    // cliff sides of the island
    shapePath(g, 4, 46); g.fillStyle = C.cliffDark; g.fill("nonzero");
    shapePath(g, 0, 30); g.fillStyle = C.cliffShade; g.fill("nonzero");
    shapePath(g, 0, 16); g.fillStyle = C.cliff; g.fill("nonzero");
    // grass top with a soft lighter rim
    shapePath(g, 2, 0); g.fillStyle = C.grassShade; g.fill("nonzero");
    shapePath(g, -4, 0); g.fillStyle = C.grass; g.fill("nonzero");
    // a waterfall where the creek spills over the bottom edge of the island
    {
      const x = FALL.x, top = FALL.y, wf = g.createLinearGradient(0, top, 0, top + 280);
      wf.addColorStop(0, "rgba(150,215,242,0.95)"); wf.addColorStop(1, "rgba(200,240,255,0)");
      g.fillStyle = wf; g.fillRect(x - 28, top, 56, 280);
      g.fillStyle = "rgba(255,255,255,0.6)"; for (let i = 0; i < 4; i++) g.fillRect(x - 21 + i * 13, top + 8, 3, 220);
    }
    // the creek (only on the ground)
    g.save(); shapePath(g, -2, 0); g.clip("nonzero");
    g.lineCap = "round";
    g.strokeStyle = C.waterDeep; g.lineWidth = CREEK.r * 2 + 10; g.beginPath(); g.moveTo(CREEK.x1, CREEK.y1 - 60); g.lineTo(CREEK.x2, CREEK.y2 + 40); g.stroke();
    g.strokeStyle = C.water; g.lineWidth = CREEK.r * 2 - 6; g.stroke();
    g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 3; g.setLineDash([18, 26]);
    for (const off of [-12, 6]) { g.beginPath(); g.moveTo(CREEK.x1 + off, CREEK.y1 - 40); g.lineTo(CREEK.x2 + off, CREEK.y2 + 30); g.stroke(); }
    g.setLineDash([]); g.restore();
    // sandy walking path through every clearing
    g.lineJoin = "round"; g.lineCap = "round";
    g.strokeStyle = C.pathShade; g.lineWidth = 66; g.beginPath(); routeLine.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke();
    g.strokeStyle = C.path; g.lineWidth = 56; g.stroke();
    // little sprinkles
    for (const s of sprinkles) {
      if (s.x < x0 - 20 || s.x > x0 + CH + 20 || s.y < y0 - 20 || s.y > y0 + CH + 20) continue;
      if (s.k === "tuft") {
        g.strokeStyle = s.c % 2 ? C.grassShade : "#93c163"; g.lineWidth = 2; g.beginPath();
        g.moveTo(s.x - 4 * s.s, s.y); g.lineTo(s.x - 6 * s.s, s.y - 7 * s.s); g.moveTo(s.x, s.y); g.lineTo(s.x, s.y - 9 * s.s); g.moveTo(s.x + 4 * s.s, s.y); g.lineTo(s.x + 6 * s.s, s.y - 7 * s.s); g.stroke();
      } else if (s.k === "flower") {
        g.fillStyle = FLOWER[s.c];
        for (let i = 0; i < 5; i++) { const a = i * A.TAU / 5; A.ell(g, s.x + Math.cos(a) * 3.2 * s.s, s.y + Math.sin(a) * 3.2 * s.s, 2.6 * s.s, 2.6 * s.s); g.fill(); }
        g.fillStyle = "#ffcf4d"; A.ell(g, s.x, s.y, 1.8 * s.s, 1.8 * s.s); g.fill();
      } else { g.fillStyle = "#cfc5dc"; A.ell(g, s.x, s.y, 4 * s.s, 2.8 * s.s); g.fill(); }
    }
    // the bridge
    const b = BRIDGE;
    g.fillStyle = "rgba(80,90,60,0.25)"; A.rr(g, b.x + 4, b.y + 8, b.w, b.h, 10); g.fill();
    A.rr(g, b.x, b.y, b.w, b.h, 10); A.fillStroke(g, "#e8c99f", 2);
    g.strokeStyle = "#d2ae80"; g.lineWidth = 2; for (let x = b.x + 18; x < b.x + b.w; x += 20) { g.beginPath(); g.moveTo(x, b.y + 4); g.lineTo(x, b.y + b.h - 4); g.stroke(); }
    g.fillStyle = "#f4dcb6"; g.fillRect(b.x, b.y - 4, b.w, 8); g.fillRect(b.x, b.y + b.h - 4, b.w, 8);
  }
  const cache = new Map(); let cacheScale = 0;
  function chunk(cx, cy, scale) {
    if (scale !== cacheScale) { cache.clear(); cacheScale = scale; }
    const key = cx + "," + cy;
    let c = cache.get(key);
    if (c) { cache.delete(key); cache.set(key, c); return c; } // most recently used goes last
    c = A.canvas(CH * scale, CH * scale);
    drawChunk(c.getContext("2d"), cx, cy, scale);
    cache.set(key, c);
    while (cache.size > 18) cache.delete(cache.keys().next().value);
    return c;
  }
  // Draw the ground visible in the camera (camera = top-left corner in world units, view size, scale)
  function drawGround(ctx, camX, camY, vw, vh, scale) {
    const c0 = Math.max(0, Math.floor(camX / CH)), c1 = Math.min(Math.ceil(W / CH) - 1, Math.floor((camX + vw) / CH));
    const r0 = Math.max(0, Math.floor(camY / CH)), r1 = Math.min(Math.ceil(H / CH) - 1, Math.floor((camY + vh) / CH));
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
      const img = chunk(cx, cy, scale);
      ctx.drawImage(img, Math.round((cx * CH - camX) * scale), Math.round((cy * CH - camY) * scale)); // same size: a plain copy
    }
  }

  // Draw one not-yet-made ground tile just outside the view, so walking into a new area doesn't stutter
  function warm(camX, camY, vw, vh, scale) {
    if (scale !== cacheScale) return;
    const c0 = Math.max(0, Math.floor((camX - CH * 0.35) / CH)), c1 = Math.min(Math.ceil(W / CH) - 1, Math.floor((camX + vw + CH * 0.35) / CH));
    const r0 = Math.max(0, Math.floor((camY - CH * 0.35) / CH)), r1 = Math.min(Math.ceil(H / CH) - 1, Math.floor((camY + vh + CH * 0.35) / CH));
    for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) if (!cache.has(cx + "," + cy)) { chunk(cx, cy, scale); return; }
  }

  MML.strandedWorld = {
    W, H, N, ROUTE, zones, gates, crates, bushes, beacon, decor, solids, CREEK, BRIDGE,
    groundDepth, free, move, hitsSolid, segDist, inCreek, onBridge, drawGround, warm,
    start: { x: 640, y: 1780 },
    resetCache() { cache.clear(); },
  };
})(window.MML);
