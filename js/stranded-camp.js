/* Stranded: the camp (Phase 3)
   The crash site grows into a cozy camp as students bring back loot. It's the hub between missions.
   Stations (walk up and press E):
     Ship (always): missions and ship repairs · Gear rack (always) · Wardrobe (always): colors for your explorer
     Workshop (after the first mission): break down and upgrade gear · Garden (after the first seed): plant and harvest
     Trophy shelf (after the first boss trophy) · Camp sign (after the first decoration): decorate the camp
   Decorating is keyboard only: arrows/WASD move the spot, Q and E pick a decoration, Enter places it,
   X picks one up, Esc is done. Placed decorations are saved in data.camp.layout as { id, cx, cy } (grid cells).
   Phase 4-5 (Dec 2026): Friends' nest (companions you've found wander here; the one you pick follows you) and the
   Team radio (co-op: friends visit your camp as the lobby, then fly together).
   create(canvas, opts) → camp. opts = { data, colors, hooks: { onStation(id), onLayout(), onMenu() } } */
window.MML = window.MML || {};
(function (MML) {
  const A = MML.strandedArt, C = A.C, I = MML.strandedItems, S = MML.strandedAudio, TAU = A.TAU;
  const W = 1600, H = 1150, CELL = 32, VIEW_H = 560, VIEW_W_MAX = 1150, PR = 14;

  // The camp island: round lobes like the meadow
  const LOBES = [{ x: 800, y: 600, r: 440 }, { x: 470, y: 640, r: 260 }, { x: 1130, y: 640, r: 260 }, { x: 800, y: 330, r: 230 }, { x: 800, y: 900, r: 210 }];
  const depth = (x, y) => Math.max(...LOBES.map((c) => c.r - Math.hypot(x - c.x, y - c.y)));
  const STATIONS = [
    { id: "ship", name: "Your ship", x: 800, y: 330, r: 95, use: "{ship} Missions", always: true },
    { id: "fire", name: "Campfire", x: 800, y: 610, r: 26, always: true },
    { id: "rack", name: "Gear rack", x: 560, y: 470, r: 26, use: "{sword} Gear", always: true },
    { id: "wardrobe", name: "Wardrobe", x: 1040, y: 470, r: 26, use: "🎨 Wardrobe", always: true },
    { id: "workshop", name: "Workshop", x: 455, y: 660, r: 42, use: "🔨 Workshop", when: (d) => (d.clears.meadow || 0) > 0 },
    { id: "garden", name: "Garden", x: 1120, y: 700, r: 70, use: "🌱 Garden", when: (d) => d.seedsFound },
    { id: "trophies", name: "Trophy shelf", x: 610, y: 300, r: 30, use: "🏆 Trophies", when: (d) => d.trophies.length > 0 },
    { id: "sign", name: "Camp sign", x: 800, y: 860, r: 16, use: "🪑 Decorate", when: (d) => Object.values(d.decor).some((n) => n > 0) || d.camp.layout.length > 0 },
    { id: "nest", name: "Friends' nest", x: 360, y: 560, r: 30, use: "{friend} Friends", when: (d) => (d.companions || []).length > 0 },
    { id: "radio", name: "Team radio", x: 1250, y: 560, r: 24, use: "{team} Team up", always: true },
  ];
  const PLOTS = [{ x: 1075, y: 690 }, { x: 1165, y: 690 }, { x: 1120, y: 760 }];

  /* ---------- Decorations, drawn with code (feet at 0, 0) ---------- */
  function drawDecor(g, id, t) {
    const sh = (rx) => { g.fillStyle = "rgba(70,95,50,0.2)"; A.ell(g, 0, 0, rx, rx * 0.3); g.fill(); };
    const fs = A.fillStroke, ell = A.ell, rr = A.rr;
    switch (id) {
      case "bench": sh(30); rr(g, -30, -16, 60, 12, 5); fs(g, "#d9b48c"); rr(g, -26, -6, 8, 8, 2); fs(g, "#b88a62", 1.2); rr(g, 18, -6, 8, 8, 2); fs(g, "#b88a62", 1.2); break;
      case "stool": sh(14); rr(g, -4, -14, 8, 14, 2); fs(g, "#b88a62", 1.2); ell(g, 0, -16, 13, 6); fs(g, C.pink); break;
      case "table": sh(34); rr(g, -5, -24, 10, 24, 3); fs(g, "#b88a62", 1.2); ell(g, 0, -26, 32, 13); fs(g, "#e8c99f"); g.fillStyle = "#ff8fa8"; ell(g, -8, -29, 4, 3); g.fill(); g.fillStyle = "#ffe08a"; ell(g, 8, -28, 4, 3); g.fill(); break;
      case "hammock": sh(46); for (const x of [-44, 44]) { rr(g, x - 3, -46, 6, 46, 3); fs(g, "#b88a62", 1.2); } g.beginPath(); g.moveTo(-42, -38); g.quadraticCurveTo(0, -4, 42, -38); g.quadraticCurveTo(0, -18, -42, -38); fs(g, C.mint); break;
      case "telescope": sh(16); g.strokeStyle = C.line; g.lineWidth = 2; g.beginPath(); g.moveTo(0, -20); g.lineTo(-10, 0); g.moveTo(0, -20); g.lineTo(10, 0); g.moveTo(0, -20); g.lineTo(0, 0); g.stroke(); g.save(); g.translate(0, -24); g.rotate(-0.5); rr(g, -16, -5, 32, 10, 4); fs(g, "#cdb6ec"); g.restore(); break;
      case "blanket": g.fillStyle = "rgba(70,95,50,0.15)"; rr(g, -32, -26, 64, 34, 6); g.fill(); rr(g, -30, -28, 60, 32, 6); fs(g, "#ffd6e0", 1.2);
        g.fillStyle = "#ffffff"; for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) if ((i + j) % 2) g.fillRect(-30 + i * 15, -28 + j * 16, 15, 16); break;
      case "banner": sh(12); rr(g, -2, -60, 4, 60, 2); fs(g, "#d9b48c", 1.2); g.beginPath(); g.moveTo(2, -58); g.lineTo(26, -58 + Math.sin(t * 3) * 2); g.lineTo(26, -30); g.lineTo(14, -36); g.lineTo(2, -30); g.closePath(); fs(g, C.mint); break;
      case "pennants": for (const x of [-44, 44]) { rr(g, x - 2, -54, 4, 54, 2); fs(g, "#d9b48c", 1.2); } g.strokeStyle = C.line; g.lineWidth = 1; g.beginPath(); g.moveTo(-44, -50); g.quadraticCurveTo(0, -38, 44, -50); g.stroke();
        ["#ff9fb8", "#ffe08a", "#a8c697", "#a9cbe8", "#cdb6ec"].forEach((c, i) => { const x = -34 + i * 17, y = -47 + Math.sin((i + 1) / 6 * Math.PI) * 8; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 6, y); g.lineTo(x, y + 12); g.closePath(); g.fillStyle = c; g.fill(); }); break;
      case "flag": sh(12); rr(g, -2, -70, 4, 70, 2); fs(g, "#f3e6d2", 1.2); g.beginPath(); g.moveTo(2, -68); g.quadraticCurveTo(18, -72 + Math.sin(t * 3) * 3, 34, -66); g.lineTo(34, -46); g.quadraticCurveTo(18, -50, 2, -46); g.closePath(); fs(g, "#a9cbe8"); ell(g, 18, -57, 6, 6); fs(g, "#cdb6ec", 1); break;
      case "lantern": sh(12); rr(g, -2, -56, 4, 56, 2); fs(g, "#b88a62", 1.2); { const gl = g.createRadialGradient(0, -60, 2, 0, -60, 26); gl.addColorStop(0, `rgba(255,220,120,${0.6 + Math.sin(t * 4) * 0.1})`); gl.addColorStop(1, "rgba(255,220,120,0)"); g.fillStyle = gl; ell(g, 0, -60, 26, 26); g.fill(); } rr(g, -7, -68, 14, 16, 4); fs(g, "#fff3c4", 1.2); break;
      case "glowshroom": sh(14); rr(g, -4, -16, 8, 16, 3); fs(g, C.cream, 1.2); g.beginPath(); g.moveTo(-15, -14); g.quadraticCurveTo(0, -34, 15, -14); g.closePath(); fs(g, `rgba(150,240,230,${0.85 + Math.sin(t * 2) * 0.1})`, 1.2); break;
      case "stringlights": for (const x of [-44, 44]) { rr(g, x - 2, -54, 4, 54, 2); fs(g, "#b88a62", 1.2); } g.strokeStyle = C.line; g.lineWidth = 1; g.beginPath(); g.moveTo(-44, -50); g.quadraticCurveTo(0, -34, 44, -50); g.stroke();
        for (let i = 0; i < 7; i++) { const x = -36 + i * 12, y = -48 + Math.sin((i + 1) / 8 * Math.PI) * 13; g.fillStyle = ["#ffe08a", "#ff9fc6", "#9fe6ff"][i % 3]; g.globalAlpha = 0.75 + Math.sin(t * 3 + i) * 0.25; ell(g, x, y + 3, 3.5, 3.5); g.fill(); g.globalAlpha = 1; } break;
      case "pot": sh(12); g.beginPath(); g.moveTo(-10, -16); g.lineTo(10, -16); g.lineTo(7, 0); g.lineTo(-7, 0); g.closePath(); fs(g, "#f0b090"); for (const [x, y, c] of [[-5, -22, "#ff9fb8"], [5, -24, "#ffe08a"], [0, -28, "#cdb6ec"]]) { ell(g, x, y, 5, 5); g.fillStyle = c; g.fill(); } break;
      case "sapling": sh(12); g.beginPath(); g.moveTo(-10, -14); g.lineTo(10, -14); g.lineTo(7, 0); g.lineTo(-7, 0); g.closePath(); fs(g, "#e8c99f"); A.puff(g, 0, -30, 13, "#a6d67f", "#8cc264"); break;
      case "sunflowers": for (const x of [-18, 0, 18]) { g.strokeStyle = "#7fb05a"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, -32 + Math.abs(x) / 3); g.stroke(); g.fillStyle = "#ffd36b"; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; ell(g, x + Math.cos(a) * 6, -34 + Math.abs(x) / 3 + Math.sin(a) * 6, 4, 4); g.fill(); } g.fillStyle = "#b8865a"; ell(g, x, -34 + Math.abs(x) / 3, 4, 4); g.fill(); } break;
      case "blossom": sh(30); rr(g, -5, -40, 10, 40, 3); fs(g, "#b88a62", 1.2); for (const [x, y, r] of [[-16, -52, 18], [16, -54, 18], [0, -68, 22]]) A.puff(g, x, y, r, C.pink, C.pinkShade); break;
      default: ell(g, 0, -8, 10, 10); fs(g, "#ffffff");
    }
  }

  function create(canvas, opts) {
    const ctx = canvas.getContext("2d");
    const hooks = opts.hooks || {};
    let data = opts.data;
    const keys = new Set();
    let raf = 0, last = 0, time = 0, paused = false, stopped = false;
    let scale = 1, vw = 960, vh = VIEW_H, dpr = 1, ground = null, groundScale = 0;
    const cam = { x: 0, y: 0 };
    const START = { x: 862, y: 720 }; // beside the campfire, a straight walk up to the ship
    const P = { x: START.x, y: START.y, fx: 0, fy: -1, face: "up", moving: false, walk: 0 };
    let prompt = null, banner = null;
    // decorating
    let deco = null; // { cx, cy, sel } while decorating
    const rnd = (a, b) => a + Math.random() * (b - a);
    const parts = [];
    // companions you've found wander around camp; the one you picked follows you
    const pets = [];
    function syncPets() {
      const have = data.companions || [];
      for (const id of have) if (!pets.some((p) => p.id === id)) { const n = STATIONS.find((s) => s.id === "nest"); pets.push({ id, x: n.x + rnd(-40, 40), y: n.y + rnd(10, 40), tx: 0, ty: 0, wait: rnd(0, 2), ph: rnd(0, 9), moving: false }); }
    }
    function updatePets(dt) {
      syncPets();
      for (const c of pets) {
        let tx, ty;
        if (c.id === data.companion) { tx = P.x - P.fx * 34 - 16; ty = P.y - P.fy * 20 + 8; }
        else { c.wait -= dt; if (c.wait <= 0 || !c.tx) { c.wait = rnd(2, 5); const n = STATIONS.find((s) => s.id === "nest"); const a = rnd(0, TAU), r = rnd(20, 140); c.tx = n.x + 120 + Math.cos(a) * r; c.ty = n.y + Math.sin(a) * r * 0.6; if (depth(c.tx, c.ty) < 40) { c.tx = n.x; c.ty = n.y + 30; } } tx = c.tx; ty = c.ty; }
        const d = Math.hypot(tx - c.x, ty - c.y); c.moving = d > 8;
        if (d > 600) { c.x = tx; c.y = ty; } else if (d > 4) { const sp = Math.min(d, (c.id === data.companion ? 260 : 60) * dt); c.x += (tx - c.x) / d * sp; c.y += (ty - c.y) / d * sp; }
      }
    }
    // co-op: friends visiting this camp (the team lobby)
    const others = new Map(); let squad = "";

    const stationsNow = () => STATIONS.filter((s) => s.always || (s.when && s.when(data)));
    function layoutBlocks() { // what's taken on the grid
      const used = [];
      for (const it of data.camp.layout) { const d = I.DEC[it.id]; if (d) used.push({ cx: it.cx, cy: it.cy, w: d.size[0], h: d.size[1], it }); }
      return used;
    }
    function cellFree(cx, cy, w, h, ignore) {
      for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) {
        const x = (cx + i + 0.5) * CELL, y = (cy + j + 0.5) * CELL;
        if (depth(x, y) < 40) return false;
        for (const s of stationsNow()) if (Math.hypot(x - s.x, y - s.y) < s.r + 34) return false;
        if (Math.hypot(x - P.x, y - P.y) < 34) return false; // never on top of the explorer
        if (Math.hypot(x - START.x, y - START.y) < 40) return false; // keep the arrival spot clear
      }
      for (const b of layoutBlocks()) if (b.it !== ignore && cx < b.cx + b.w && cx + w > b.cx && cy < b.cy + b.h && cy + h > b.cy) return false;
      return true;
    }
    function solidAt(x, y, r) {
      if (depth(x, y) < r) return true;
      for (const s of stationsNow()) if (s.id !== "garden" && s.id !== "sign" && Math.hypot(x - s.x, y - s.y) < s.r * 0.8 + r) return true;
      for (const b of layoutBlocks()) {
        const d = I.DEC[b.it.id]; if (["blanket"].includes(d.id)) continue; // you can walk on the picnic blanket
        const x0 = b.cx * CELL + 4, y0 = (b.cy + b.h) * CELL - 18, x1 = (b.cx + b.w) * CELL - 4, y1 = (b.cy + b.h) * CELL;
        if (x > x0 - r && x < x1 + r && y > y0 - r && y < y1 + r) return true;
      }
      return false;
    }
    // If the explorer is ever inside something (e.g. a decoration placed on the arrival spot in an older version),
    // step out to the nearest open spot instead of being stuck.
    function unstick() {
      if (!solidAt(P.x, P.y, PR)) return false;
      for (let r = 16; r <= 480; r += 16) {
        const n = Math.max(8, Math.round(r / 6));
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU, x = P.x + Math.cos(a) * r, y = P.y + Math.sin(a) * r;
          if (!solidAt(x, y, PR + 2)) { P.x = x; P.y = y; return true; }
        }
      }
      P.x = START.x; P.y = START.y + 60; return true;
    }
    function move(dx, dy) {
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 6));
      for (let i = 0; i < steps; i++) {
        if (!solidAt(P.x + dx / steps, P.y, PR)) P.x += dx / steps;
        if (!solidAt(P.x, P.y + dy / steps, PR)) P.y += dy / steps;
      }
    }
    function say(text, secs = 3.5) { banner = { text, t: 0, life: secs }; }

    /* ---------- ground (drawn once at the screen's scale) ---------- */
    function lobePath(g, grow, dy) { g.beginPath(); for (const c of LOBES) { g.moveTo(c.x + c.r + grow, c.y + dy); g.arc(c.x, c.y + dy, c.r + grow, 0, TAU); } }
    function buildGround() {
      const sc = Math.min(2, scale);
      ground = A.canvas(W * sc, H * sc); groundScale = sc;
      const g = ground.getContext("2d");
      g.setTransform(sc, 0, 0, sc, 0, 0);
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#a6daf6"); sky.addColorStop(1, "#cbeafb");
      g.fillStyle = sky; g.fillRect(0, 0, W, H);
      const r = A.rng(42); for (let i = 0; i < 26; i++) A.cloudPuff(g, r() * W, r() * H, 0.8 + r() * 1.4, 0.6 + r() * 0.35);
      lobePath(g, 4, 46); g.fillStyle = C.cliffDark; g.fill("nonzero");
      lobePath(g, 0, 30); g.fillStyle = C.cliffShade; g.fill("nonzero");
      lobePath(g, 0, 16); g.fillStyle = C.cliff; g.fill("nonzero");
      lobePath(g, 2, 0); g.fillStyle = C.grassShade; g.fill("nonzero");
      lobePath(g, -4, 0); g.fillStyle = C.grass; g.fill("nonzero");
      // paths from the campfire to each station
      g.lineCap = "round"; g.strokeStyle = C.pathShade; g.lineWidth = 46;
      const spokes = [[800, 610, 800, 420], [800, 610, 560, 480], [800, 610, 1040, 480], [800, 610, 470, 660], [800, 610, 1120, 700], [800, 610, 800, 860], [800, 610, 360, 560], [800, 610, 1250, 560]];
      for (const [a, b, c, d] of spokes) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
      g.strokeStyle = C.path; g.lineWidth = 38; for (const [a, b, c, d] of spokes) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
      g.fillStyle = C.pathShade; A.ell(g, 800, 610, 96, 70); g.fill(); g.fillStyle = C.path; A.ell(g, 800, 610, 88, 63); g.fill();
      // little flowers and tufts
      const fr = A.rng(9), FL = ["#ffffff", "#fbd3df", "#ffe08a", "#cdb6ec", "#ffc6a8"];
      for (let i = 0; i < 900; i++) {
        const x = fr() * W, y = fr() * H; if (depth(x, y) < 16) continue;
        if (fr() < 0.55) { g.strokeStyle = fr() < 0.5 ? C.grassShade : "#93c163"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, y); g.lineTo(x - 6, y - 7); g.moveTo(x, y); g.lineTo(x, y - 9); g.moveTo(x + 4, y); g.lineTo(x + 6, y - 7); g.stroke(); }
        else { g.fillStyle = FL[Math.floor(fr() * 5)]; for (let k = 0; k < 5; k++) { const a = k * TAU / 5; A.ell(g, x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.4, 2.4); g.fill(); } g.fillStyle = "#ffcf4d"; A.ell(g, x, y, 1.7, 1.7); g.fill(); }
      }
    }

    /* ---------- drawing stations ---------- */
    function drawStation(s) {
      const g = ctx, t = time;
      const sh = (rx) => { g.fillStyle = "rgba(70,95,50,0.22)"; A.ell(g, s.x, s.y, rx, rx * 0.3); g.fill(); };
      g.save(); g.translate(s.x, s.y);
      if (s.id === "ship") { g.restore(); sh(110); g.save(); g.translate(s.x, s.y); A.drawShip(g, data.parts, t); }
      else if (s.id === "fire") {
        g.restore(); sh(30); g.save(); g.translate(s.x, s.y);
        for (const a of [-0.5, 0.5, 0]) { g.save(); g.rotate(a); A.rr(g, -18, -6, 36, 9, 4); A.fillStroke(g, "#b88a62", 1.2); g.restore(); }
        const fl = 1 + Math.sin(t * 9) * 0.08;
        g.fillStyle = "#ffb36b"; g.beginPath(); g.moveTo(-12, -4); g.quadraticCurveTo(-14 * fl, -26, 0, -38 * fl); g.quadraticCurveTo(14 * fl, -26, 12, -4); g.closePath(); g.fill();
        g.fillStyle = "#ffe08a"; g.beginPath(); g.moveTo(-6, -4); g.quadraticCurveTo(-7, -18, 0, -26 * fl); g.quadraticCurveTo(7, -18, 6, -4); g.closePath(); g.fill();
        if (Math.random() < 0.15 && parts.length < 60) parts.push({ x: s.x + rnd(-6, 6), y: s.y - 34, vx: rnd(-6, 6), vy: -30, t: 0, life: 1.2, c: "#ffd36b", size: 2 });
      } else if (s.id === "rack") {
        g.restore(); sh(28); g.save(); g.translate(s.x, s.y);
        for (const x of [-22, 22]) { A.rr(g, x - 3, -50, 6, 50, 2); A.fillStroke(g, "#b88a62", 1.2); }
        A.rr(g, -26, -50, 52, 6, 2); A.fillStroke(g, "#d9b48c", 1.2);
        // the student's gear hangs on it
        const cols = ["melee", "ranged", "armor"].map((k) => A.RARITY[data.gear[k].rarity].color);
        g.fillStyle = cols[0]; A.rr(g, -16, -44, 5, 26, 2); g.fill(); g.fillStyle = cols[1]; A.rr(g, -5, -42, 12, 8, 3); g.fill(); g.fillStyle = cols[2]; A.rr(g, 9, -44, 12, 18, 4); g.fill();
      } else if (s.id === "wardrobe") {
        g.restore(); sh(26); g.save(); g.translate(s.x, s.y);
        A.rr(g, -18, -64, 36, 64, 8); A.fillStroke(g, "#e8c99f", 1.5);
        A.ell(g, 0, -38, 12, 20); A.fillStroke(g, "rgba(200,240,255,0.95)", 1.3);
        g.fillStyle = "rgba(255,255,255,0.8)"; A.ell(g, -4, -44, 3, 7, -0.3); g.fill();
      } else if (s.id === "workshop") {
        g.restore(); sh(48); g.save(); g.translate(s.x, s.y);
        for (const x of [-38, 34]) { A.rr(g, x - 3, -26, 6, 26, 2); A.fillStroke(g, "#b88a62", 1.2); }
        A.rr(g, -44, -34, 88, 12, 4); A.fillStroke(g, "#d9b48c", 1.5);
        g.fillStyle = "#a9a9b8"; A.rr(g, -30, -44, 18, 10, 3); g.fill(); g.fillStyle = C.teal; A.ell(g, 10, -40, 6, 5); g.fill();
        g.strokeStyle = C.line; g.lineWidth = 2; g.beginPath(); g.moveTo(22, -36); g.lineTo(34, -46); g.stroke();
        A.rr(g, -40, -86, 80, 10, 4); A.fillStroke(g, C.mint, 1.2); // little awning
        for (const x of [-38, 36]) { g.strokeStyle = "#b88a62"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, -78); g.lineTo(x, -34); g.stroke(); }
      } else if (s.id === "garden") {
        g.restore();
        for (const [i, p] of PLOTS.entries()) {
          g.fillStyle = "#b08f6b"; A.rr(g, p.x - 34, p.y - 16, 68, 32, 10); g.fill(); g.fillStyle = "#9a7a5a"; for (let k = 0; k < 3; k++) { g.fillRect(p.x - 28, p.y - 10 + k * 9, 56, 2); }
          const plot = data.garden.plots[i];
          if (plot && plot.seed) {
            const sd = I.SEED[plot.seed], k = Math.min(1, (Date.now() - plot.at) / (sd.grow * 60000));
            const hgt = 6 + k * 26;
            for (const dx of [-16, 0, 16]) {
              g.strokeStyle = "#7fb05a"; g.lineWidth = 2.5; g.beginPath(); g.moveTo(p.x + dx, p.y); g.lineTo(p.x + dx, p.y - hgt); g.stroke();
              g.fillStyle = "#9fd27a"; A.ell(g, p.x + dx - 4, p.y - hgt * 0.6, 4, 2.5, -0.5); g.fill();
              if (k >= 1) { g.fillStyle = sd.color; A.ell(g, p.x + dx, p.y - hgt - 3, 6, 6); g.fill(); g.strokeStyle = C.line; g.lineWidth = 1; g.stroke(); }
            }
            if (k >= 1 && Math.random() < 0.08) parts.push({ x: p.x + rnd(-20, 20), y: p.y - 40, vx: 0, vy: -20, t: 0, life: 0.7, c: "#ffffff", size: 2.5, star: true });
          }
        }
        g.save(); g.translate(s.x, s.y);
      } else if (s.id === "trophies") {
        g.restore(); sh(34); g.save(); g.translate(s.x, s.y);
        A.rr(g, -32, -70, 64, 70, 6); A.fillStroke(g, "#e8c99f", 1.5);
        for (const y of [-46, -20]) { g.fillStyle = "#d2ae80"; g.fillRect(-28, y, 56, 4); }
        data.trophies.forEach((id, i) => { const x = -18 + (i % 3) * 18, y = i < 3 ? -48 : -22; g.fillStyle = "#ffd36b"; A.rr(g, x - 6, y - 14, 12, 12, 4); g.fill(); g.fillRect(x - 2, y - 3, 4, 3); });
      } else if (s.id === "sign") {
        g.restore(); sh(16); g.save(); g.translate(s.x, s.y);
        A.rr(g, -3, -40, 6, 40, 2); A.fillStroke(g, "#b88a62", 1.2);
        A.rr(g, -26, -56, 52, 22, 5); A.fillStroke(g, "#f1dcbc", 1.4);
        g.fillStyle = "#6b5d5a"; g.font = "600 11px Fredoka, Lexend, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("CAMP", 0, -45);
      } else if (s.id === "nest") {
        g.restore(); sh(32); g.save(); g.translate(s.x, s.y);
        A.ell(g, 0, -8, 32, 14); A.fillStroke(g, "#d9b48c", 1.5); A.ell(g, 0, -11, 24, 9); A.fillStroke(g, "#fff3e0", 1.2);
        g.strokeStyle = "#b88a62"; g.lineWidth = 2; for (let i = 0; i < 7; i++) { const a = i / 7 * Math.PI; g.beginPath(); g.moveTo(-30 * Math.cos(a), -6); g.lineTo(-26 * Math.cos(a), -16); g.stroke(); }
      } else if (s.id === "radio") {
        g.restore(); sh(20); g.save(); g.translate(s.x, s.y);
        A.rr(g, -16, -30, 32, 30, 6); A.fillStroke(g, "#a9cbe8", 1.5); A.ell(g, -6, -15, 6, 6); A.fillStroke(g, "#ffffff", 1.1); g.fillStyle = C.line; g.fillRect(4, -22, 8, 3); g.fillRect(4, -14, 8, 3);
        g.strokeStyle = C.line; g.lineWidth = 2; g.beginPath(); g.moveTo(10, -30); g.lineTo(18, -54); g.stroke();
        const pulse = (t * 1.2) % 1; g.strokeStyle = `rgba(95,240,224,${1 - pulse})`; g.lineWidth = 2; g.beginPath(); g.arc(18, -56, 6 + pulse * 18, -2.4, -0.7); g.stroke();
        A.ell(g, 18, -56, 3.5, 3.5); A.fillStroke(g, C.teal, 1);
      }
      g.restore();
    }

    /* ---------- update ---------- */
    function nearStation() {
      if (deco) return null;
      let best = null, bd = 1e9;
      for (const s of stationsNow()) {
        if (!s.use) continue;
        let d = Math.hypot(P.x - s.x, P.y - s.y) - s.r;
        if (s.id === "ship") d = Math.hypot(P.x - s.x, P.y - (s.y + 40)) - 80;
        if (d < 46 && d < bd) { bd = d; best = s; }
      }
      return best;
    }
    function update(dt) {
      time += dt;
      if (!deco) {
        let mx = 0, my = 0;
        if (keys.has("a") || keys.has("arrowleft")) mx -= 1;
        if (keys.has("d") || keys.has("arrowright")) mx += 1;
        if (keys.has("w") || keys.has("arrowup")) my -= 1;
        if (keys.has("s") || keys.has("arrowdown")) my += 1;
        if (mx || my) {
          const l = Math.hypot(mx, my); P.fx = mx / l; P.fy = my / l; P.face = A.faceOf(P.fx, P.fy);
          move(mx / l * 195 * dt, my / l * 195 * dt); P.moving = true; P.walk += dt * 195 / 46;
        } else P.moving = false;
      }
      if (!deco && solidAt(P.x, P.y, PR)) unstick();
      prompt = nearStation();
      updatePets(dt);
      for (const o of others.values()) { if (o.tx != null) { const k = Math.min(1, dt * 9); o.x += (o.tx - o.x) * k; o.y += (o.ty - o.y) * k; if (o.moving) o.walk = (o.walk || 0) + dt * 4.5; } }
      for (const p of parts) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].t > parts[i].life) parts.splice(i, 1);
      if (banner) { banner.t += dt; if (banner.t > banner.life) banner = null; }
      const fx = deco ? (deco.cx + 0.5) * CELL : P.x, fy = deco ? (deco.cy + 0.5) * CELL : P.y;
      const tx = fx - vw / 2, ty = fy - 30 - vh / 2;
      cam.x += (tx - cam.x) * Math.min(1, dt * 6); cam.y += (ty - cam.y) * Math.min(1, dt * 6);
      cam.x = Math.max(-80, Math.min(W - vw + 80, cam.x)); cam.y = Math.max(-80, Math.min(H - vh + 80, cam.y));
    }

    /* ---------- draw ---------- */
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      scale = Math.max(canvas.height / VIEW_H, canvas.width / VIEW_W_MAX);
      vw = canvas.width / scale; vh = canvas.height / scale;
      buildGround();
    }
    function pill(x, y, label) {
      const text = "[E] " + label, size = 15;
      ctx.font = `600 ${size}px Fredoka, Lexend, system-ui, sans-serif`;
      const w = A.richWidth(ctx, text, size) + 24, bob = Math.sin(time * 4) * 2;
      ctx.fillStyle = "rgba(255,255,255,0.95)"; A.rr(ctx, x - w / 2, y - 18 + bob, w, 36, 18); ctx.fill(); ctx.strokeStyle = "rgba(90,75,73,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
      A.richImg(ctx, text, x, y + bob, size);
    }
    function draw() {
      const camX = Math.round(cam.x * scale) / scale, camY = Math.round(cam.y * scale) / scale;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      if (groundScale === scale) ctx.drawImage(ground, Math.round(-camX * scale), Math.round(-camY * scale));
      else { ctx.save(); ctx.scale(scale / groundScale, scale / groundScale); ctx.drawImage(ground, Math.round(-camX * groundScale), Math.round(-camY * groundScale)); ctx.restore(); }
      ctx.setTransform(scale, 0, 0, scale, -camX * scale, -camY * scale);
      // decorating grid
      if (deco) {
        ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1;
        const c0 = Math.floor(camX / CELL), c1 = Math.ceil((camX + vw) / CELL), r0 = Math.floor(camY / CELL), r1 = Math.ceil((camY + vh) / CELL);
        for (let cx = c0; cx <= c1; cx++) for (let cy = r0; cy <= r1; cy++) if (depth((cx + 0.5) * CELL, (cy + 0.5) * CELL) > 40) ctx.strokeRect(cx * CELL, cy * CELL, CELL, CELL);
        const it = decoItem();
        const sz = it ? I.DEC[it].size : [1, 1];
        const ok = it && cellFree(deco.cx, deco.cy, sz[0], sz[1]);
        const under = pickAt(deco.cx, deco.cy);
        ctx.fillStyle = under ? "rgba(255,220,120,0.35)" : ok ? "rgba(120,240,190,0.4)" : "rgba(255,130,150,0.35)";
        ctx.fillRect(deco.cx * CELL, deco.cy * CELL, CELL * (under ? I.DEC[under.id].size[0] : sz[0]), CELL * (under ? I.DEC[under.id].size[1] : sz[1]));
        ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.strokeRect(deco.cx * CELL, deco.cy * CELL, CELL * sz[0], CELL * sz[1]);
      }
      const list = [];
      for (const s of stationsNow()) list.push({ y: s.id === "garden" ? s.y - 40 : s.y, k: "st", o: s });
      for (const it of data.camp.layout) { const d = I.DEC[it.id]; if (d) list.push({ y: (it.cy + d.size[1]) * CELL - 4, k: "dec", o: it, d }); }
      if (deco && decoItem() && !pickAt(deco.cx, deco.cy)) { const d = I.DEC[decoItem()]; list.push({ y: (deco.cy + d.size[1]) * CELL - 4, k: "ghost", o: { id: d.id, cx: deco.cx, cy: deco.cy }, d }); }
      list.push({ y: P.y, k: "player" });
      for (const c of pets) list.push({ y: c.y, k: "pet", o: c });
      for (const o of others.values()) list.push({ y: o.y, k: "other", o });
      list.sort((a, b) => a.y - b.y);
      for (const it of list) {
        if (it.k === "st") drawStation(it.o);
        else if (it.k === "dec" || it.k === "ghost") {
          ctx.save(); ctx.translate((it.o.cx + it.d.size[0] / 2) * CELL, (it.o.cy + it.d.size[1]) * CELL - 4);
          if (it.k === "ghost") ctx.globalAlpha = 0.6;
          drawDecor(ctx, it.o.id, time); ctx.restore();
        } else if (it.k === "pet") {
          ctx.fillStyle = "rgba(70,95,50,0.16)"; A.ell(ctx, it.o.x, it.o.y, 9, 3); ctx.fill();
          ctx.save(); ctx.translate(it.o.x, it.o.y); A.drawCompanion(ctx, it.o.id, time + it.o.ph, it.o.moving); ctx.restore();
        } else if (it.k === "other") {
          const o = it.o;
          ctx.fillStyle = "rgba(70,95,50,0.22)"; A.ell(ctx, o.x, o.y, 16, 5.5); ctx.fill();
          A.drawExplorerAt(ctx, o.x, o.y, { look: o.look || "girl", colors: o.colors, face: o.face || "down", t: time, walk: o.walk, moving: o.moving });
          if (o.name) { ctx.font = "600 13px Fredoka, Lexend, sans-serif"; const w = ctx.measureText(o.name).width + 16; ctx.fillStyle = "rgba(255,255,255,0.88)"; A.rr(ctx, o.x - w / 2, o.y - 112, w, 20, 10); ctx.fill(); ctx.fillStyle = "#4a3f3d"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(o.name, o.x, o.y - 101); }
        } else {
          ctx.fillStyle = "rgba(70,95,50,0.22)"; A.ell(ctx, P.x, P.y, 16, 5.5); ctx.fill();
          A.drawExplorerAt(ctx, P.x, P.y, { look: data.look, colors: opts.colors(), face: P.face, t: time, walk: P.walk, moving: P.moving });
        }
      }
      for (const p of parts) {
        ctx.globalAlpha = Math.max(0, 1 - p.t / p.life); ctx.fillStyle = p.c;
        if (p.star) { A.star(ctx, p.x, p.y, p.size * 1.6, p.size * 0.6, 4); ctx.fill(); } else { A.ell(ctx, p.x, p.y, p.size, p.size); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      if (prompt) pill(prompt.x, prompt.y - (prompt.id === "ship" ? 190 : prompt.id === "garden" ? 70 : 92), prompt.use);
      // HUD
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const u = Math.max(0.75, Math.min(1.4, canvas.height / 720)), F = (w, sz) => `${w} ${Math.round(sz * u)}px Fredoka, Lexend, system-ui, sans-serif`;
      const title = deco ? "[←][→][↑][↓] move   [Q][E] pick   [Enter] place   [X] pick up   [Esc] done" : "[W][A][S][D] walk   [E] use   [Esc] menu";
      const ts = 15 * u; ctx.font = F(600, 15); const tw = Math.min(canvas.width * 0.9, A.richWidth(ctx, title, ts) + 40 * u);
      ctx.fillStyle = "rgba(255,255,255,0.88)"; A.rr(ctx, canvas.width / 2 - tw / 2, 10 * u, tw, 38 * u, 19 * u); ctx.fill();
      A.richImg(ctx, title, canvas.width / 2, 29 * u, ts);
      const info = `⚙ ${data.bits}    {star} ${data.parts.length}/6`;
      ctx.font = F(600, 15); const iw = A.richWidth(ctx, info, 15 * u) + 34 * u;
      ctx.fillStyle = "rgba(255,255,255,0.88)"; A.rr(ctx, 14 * u, 10 * u, iw, 38 * u, 19 * u); ctx.fill();
      A.richImg(ctx, info, 30 * u, 29 * u, 15 * u, "#4a3f3d", "left");
      if (squad) { ctx.font = F(600, 14); const sw = A.richWidth(ctx, squad, 14 * u) + 30 * u; ctx.fillStyle = "rgba(225,250,235,0.92)"; A.rr(ctx, 14 * u, 54 * u, sw, 32 * u, 16 * u); ctx.fill(); A.rich(ctx, squad, 28 * u, 70 * u, 14 * u, "#4a3f3d", "left"); }
      if (deco) drawTray(u, F);
      if (banner) {
        const fade = Math.min(1, banner.t * 4, (banner.life - banner.t) * 3);
        ctx.globalAlpha = Math.max(0, fade); ctx.font = F(600, 18);
        const bw = Math.min(canvas.width * 0.9, A.richWidth(ctx, banner.text, 18 * u) + 60 * u), by = canvas.height * (deco ? 0.62 : 0.78);
        ctx.fillStyle = "rgba(225,250,235,0.96)"; A.rr(ctx, canvas.width / 2 - bw / 2, by - 26 * u, bw, 52 * u, 26 * u); ctx.fill();
        A.richImg(ctx, banner.text, canvas.width / 2, by + 1, 18 * u); ctx.globalAlpha = 1;
      }
    }
    // the decorations tray at the bottom while decorating
    function ownedList() { return I.DECOR.filter((d) => (data.decor[d.id] || 0) > 0); }
    function decoItem() { const l = ownedList(); if (!l.length) return null; deco.sel = (deco.sel + l.length) % l.length; return l[deco.sel].id; }
    function drawTray(u, F) {
      const l = ownedList(), w = 104 * u, h = 96 * u, gap = 8 * u, total = Math.max(1, l.length) * (w + gap) - gap;
      const x0 = Math.max(10 * u, canvas.width / 2 - total / 2), y0 = canvas.height - h - 16 * u;
      ctx.fillStyle = "rgba(255,252,246,0.92)"; A.rr(ctx, x0 - 10 * u, y0 - 10 * u, Math.min(canvas.width - 20 * u, total + 20 * u), h + 20 * u, 20 * u); ctx.fill();
      if (!l.length) { ctx.fillStyle = "#6b5d5a"; ctx.font = F(600, 14); ctx.textAlign = "center"; A.rich(ctx, "✔ All placed.  [X] pick one up", canvas.width / 2, y0 + h / 2, 14 * u); return; }
      l.forEach((d, i) => {
        const x = x0 + i * (w + gap); if (x > canvas.width) return;
        const on = i === deco.sel;
        ctx.fillStyle = on ? "#e6f8f5" : "#ffffff"; A.rr(ctx, x, y0, w, h, 14 * u); ctx.fill();
        ctx.strokeStyle = on ? C.tealDeep : A.RARITY[d.rarity].color; ctx.lineWidth = on ? 3 : 1.5; ctx.stroke();
        ctx.save(); ctx.translate(x + w / 2, y0 + h * 0.66); const sc = u * 0.8 / Math.max(1, d.size[0] * 0.6); ctx.scale(sc, sc); drawDecor(ctx, d.id, time); ctx.restore();
        ctx.fillStyle = "#4a3f3d"; ctx.font = F(600, 11); ctx.textAlign = "center"; ctx.fillText(d.name, x + w / 2, y0 + h - 14 * u, w - 8);
        ctx.fillStyle = "#6b5d5a"; ctx.fillText("×" + data.decor[d.id], x + w - 14 * u, y0 + 12 * u);
      });
    }
    function pickAt(cx, cy) { for (const b of layoutBlocks()) if (cx >= b.cx && cx < b.cx + b.w && cy >= b.cy && cy < b.cy + b.h) return b.it; return null; }

    /* ---------- input ---------- */
    function frame(now) {
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
      if (!paused && !stopped) update(dt);
      draw();
    }
    function startDecorating() {
      deco = { cx: Math.floor(P.x / CELL), cy: Math.floor((P.y - 70) / CELL), sel: 0 };
      keys.clear();
      say(ownedList().length ? "[Q][E] pick   [Enter] place" : "[X] pick up", 4);
    }
    function onKeyDown(e) {
      if (paused || stopped) return;
      const k = e.key.toLowerCase();
      if (deco) {
        const mv = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] }[k];
        if (mv) { e.preventDefault(); deco.cx = Math.max(0, Math.min(W / CELL - 1, deco.cx + mv[0])); deco.cy = Math.max(0, Math.min(H / CELL - 1, deco.cy + mv[1])); return; }
        if (k === "q") { deco.sel--; S.sfx("click"); return; }
        if (k === "e") { deco.sel++; S.sfx("click"); return; }
        if (k === "enter") {
          e.preventDefault();
          const under = pickAt(deco.cx, deco.cy);
          if (under) { say("Taken!  [X] pick up", 2.5); S.sfx("wrong"); return; }
          const id = decoItem(); if (!id) return;
          const d = I.DEC[id];
          if (!cellFree(deco.cx, deco.cy, d.size[0], d.size[1])) { say("✖ Doesn't fit", 2); S.sfx("wrong"); return; }
          data.camp.layout.push({ id, cx: deco.cx, cy: deco.cy }); data.decor[id]--;
          S.sfx("pickup"); for (let i = 0; i < 10; i++) parts.push({ x: (deco.cx + d.size[0] / 2) * CELL + rnd(-20, 20), y: (deco.cy + d.size[1]) * CELL - rnd(0, 30), vx: rnd(-30, 30), vy: -rnd(20, 60), t: 0, life: 0.7, c: "#ffffff", size: 2.5, star: true });
          if (hooks.onLayout) hooks.onLayout();
          return;
        }
        if (k === "x" || k === "delete" || k === "backspace") {
          e.preventDefault();
          const under = pickAt(deco.cx, deco.cy); if (!under) return;
          data.camp.layout.splice(data.camp.layout.indexOf(under), 1); data.decor[under.id] = (data.decor[under.id] || 0) + 1;
          S.sfx("click"); if (hooks.onLayout) hooks.onLayout();
          return;
        }
        if (k === "escape") { e.preventDefault(); e.stopPropagation(); deco = null; say("🌼 Lovely!", 2.5); return; }
        return;
      }
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      keys.add(k);
      if (k === "e" && prompt) {
        keys.clear();
        if (prompt.id === "sign") startDecorating();
        else if (hooks.onStation) hooks.onStation(prompt.id);
      }
    }
    function onKeyUp(e) { keys.delete(e.key.toLowerCase()); }
    function onBlur() { keys.clear(); }
    addEventListener("keydown", onKeyDown, true);
    addEventListener("keyup", onKeyUp);
    addEventListener("blur", onBlur);
    addEventListener("resize", resize);
    resize();
    cam.x = P.x - vw / 2; cam.y = P.y - 30 - vh / 2;

    return {
      start() { unstick(); last = performance.now(); raf = requestAnimationFrame(frame); },
      pause() { paused = true; keys.clear(); },
      resume() { paused = false; keys.clear(); last = performance.now(); },
      paused: () => paused,
      decorating: () => !!deco,
      stopDecorating() { deco = null; },
      say,
      setData(d) { data = d; },
      me: () => ({ x: Math.round(P.x), y: Math.round(P.y), f: ["down", "dr", "right", "ur", "up", "ul", "left", "dl"].indexOf(P.face), m: P.moving ? 1 : 0 }),
      setOthers(list) {
        const seen = new Set();
        for (const s of list || []) { seen.add(s.id); let o = others.get(s.id); if (!o) { o = { id: s.id, x: s.x, y: s.y }; others.set(s.id, o); } Object.assign(o, { tx: s.x, ty: s.y, face: ["down", "dr", "right", "ur", "up", "ul", "left", "dl"][s.f] || "down", moving: !!s.m, name: s.name, look: s.look, colors: s.colors }); }
        for (const id of [...others.keys()]) if (!seen.has(id)) others.delete(id);
      },
      setSquad(text) { squad = text || ""; },
      stop() { stopped = true; cancelAnimationFrame(raf); removeEventListener("keydown", onKeyDown, true); removeEventListener("keyup", onKeyUp); removeEventListener("blur", onBlur); removeEventListener("resize", resize); },
      debug: () => ({ x: Math.round(P.x), y: Math.round(P.y), prompt: prompt && prompt.id, stations: stationsNow().map((s) => s.id), deco: deco && { cx: deco.cx, cy: deco.cy, item: decoItem() }, layout: data.camp.layout.length, pets: pets.map((p) => p.id), others: others.size }),
      _test: { teleport(x, y) { P.x = x; P.y = y; cam.x = P.x - vw / 2; cam.y = P.y - 30 - vh / 2; }, station: (id) => STATIONS.find((s) => s.id === id) },
    };
  }

  MML.strandedCamp = { create, STATIONS, PLOTS, drawDecor, CELL };
})(window.MML);
