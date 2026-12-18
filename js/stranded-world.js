/* Stranded: planet maps (Phase 5: one builder for all six planets)
   A planet is a floating island in a sunny sky: round clearings joined by grassy paths, soft cliff edges and
   clouds below. The ground is drawn once into 512 px tiles ("chunks") at the screen's scale and copied each
   frame, which keeps it fast on Chromebooks.
   Route on every planet: landing site → Zone 1 → bridge → Zone 2 → checkpoint beacon → Zone 3 → Zone 4 → boss.
   MML.strandedWorlds.get(id) builds a planet's map once (from js/stranded-planets.js) and keeps it.
   MML.strandedWorld is Landing Meadow (the Phase 1 map), kept for older code. */
window.MML = window.MML || {};
(function (MML) {
  const A = MML.strandedArt;
  const W = 3400, H = 2300, CH = 512, CORRIDOR = 118;
  const RADIUS = { treePink: 22, treeGreen: 22, rock: 26, rockBig: 40, bushBare: 22, bush: 22, puffTree: 22, puffTreeLav: 22, cloudRock: 28, chime: 10,
    snowPine: 20, candyCane: 10, iceRock: 28, palm: 16, coral: 18, shell: 28, bigBlossom: 26, lilacTree: 22, mushroom: 16, crystal: 20, crystalBig: 30, mesa: 36 };
  function segDist(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    let t = l2 ? ((px - ax) * dx + (py - ay) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t));
    return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
  }

  function make(def) {
    const pal = def.pal;
    const N = {};
    for (const [k, v] of Object.entries(def.nodes)) N[k] = { x: v[0], y: v[1], r: v[2] };
    const ROUTE = ["crash", "z1", "z2", "cp", "z3", "z4", "boss"];
    const circles = Object.values(N);
    const caps = [];
    for (let i = 0; i < ROUTE.length - 1; i++) { const a = N[ROUTE[i]], b = N[ROUTE[i + 1]]; caps.push({ ax: a.x, ay: a.y, bx: b.x, by: b.y, r: CORRIDOR }); }
    const X = {};
    for (const [k, v] of Object.entries(def.extras || {})) {
      X[k] = { x: v[0], y: v[1], r: v[2] };
      circles.push(X[k]); const f = N[v[3]]; caps.push({ ax: f.x, ay: f.y, bx: v[0], by: v[1], r: v[4] });
    }
    const CREEK = def.creek, BRIDGE = def.bridge;
    function groundDepth(x, y) {
      let best = -1e9;
      for (const c of circles) best = Math.max(best, c.r - Math.hypot(x - c.x, y - c.y));
      for (const k of caps) best = Math.max(best, k.r - segDist(x, y, k.ax, k.ay, k.bx, k.by));
      return best;
    }
    const inCreek = (x, y, pad = 0) => !!CREEK && segDist(x, y, CREEK.x1, CREEK.y1, CREEK.x2, CREEK.y2) < CREEK.r + pad;
    const onBridge = (x, y) => !!BRIDGE && x > BRIDGE.x && x < BRIDGE.x + BRIDGE.w && y > BRIDGE.y && y < BRIDGE.y + BRIDGE.h;

    /* ---------- things standing on the ground ---------- */
    const R = A.rng(def.seed);
    const solids = [], decor = [];
    function place(kind, x, y, r, extra) { const o = Object.assign({ kind, x, y, r }, extra || {}); if (r) solids.push(o); decor.push(o); return o; }
    place("ship", def.ship[0], def.ship[1], 95);
    const routeLine = ROUTE.map((k) => N[k]);
    function nearRoute(x, y, d) {
      for (let i = 0; i < routeLine.length - 1; i++) if (segDist(x, y, routeLine[i].x, routeLine[i].y, routeLine[i + 1].x, routeLine[i + 1].y) < d) return true;
      return false;
    }
    function ring(n, kinds, count, minR, maxR) {
      let tries = 0, made = 0;
      while (made < count && tries++ < count * 40) {
        const a = R() * A.TAU, d = n.r * (minR + R() * (maxR - minR));
        const x = n.x + Math.cos(a) * d, y = n.y + Math.sin(a) * d;
        if (groundDepth(x, y) < 50 || nearRoute(x, y, 150) || inCreek(x, y, 60)) continue;
        if (solids.some((s) => Math.hypot(s.x - x, s.y - y) < s.r + 60)) continue;
        const kind = kinds[Math.floor(R() * kinds.length)];
        place(kind, x, y, RADIUS[kind] || 22);
        made++;
      }
    }
    const node = (k) => N[k] || X[k];
    const at = (k, deg, f) => { const n = node(k); return { x: n.x + Math.cos(deg * Math.PI / 180) * n.r * f, y: n.y + Math.sin(deg * Math.PI / 180) * n.r * f }; };
    const bushes = def.bushes.map((b, i) => { const p = at(b[0], b[1], b[2]); return place("bush", p.x, p.y, 22, { id: "b" + i, berries: 1 }); });
    const crates = def.crates.map((c, i) => { const p = at(c[0], c[1], c[2]); return place("crate", p.x, p.y, 18, { id: "c" + i, open: false }); });
    for (const r of def.rings) ring(N[r[0]], r[1], r[2], r[3], r[4]);
    for (const [kind, k, dx, dy, r] of def.rocks) place(kind, N[k].x + dx, N[k].y + dy, r);
    const beacon = place("beacon", N.cp.x + 40, N.cp.y - 30, 16, { id: "cp1", lit: false });
    // the companion waits in a quiet corner (not a solid: you walk up to it)
    const cpos = def.companion ? at(def.companion.at[0], def.companion.at[1], def.companion.at[2]) : null;
    const friend = cpos ? { id: def.companion.id, x: cpos.x, y: cpos.y } : null;

    function gateAt(fromKey, toKey, t, id) {
      const a = N[fromKey], b = N[toKey], x = a.x + (b.x - a.x) * t, y = a.y + (b.y - a.y) * t;
      const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, half = CORRIDOR + 30;
      return { id, x, y, ax: x + nx * half, ay: y + ny * half, bx: x - nx * half, by: y - ny * half, open: false, fade: 0 };
    }
    const gates = [gateAt("z1", "z2", 0.33, "g1"), gateAt("z2", "cp", 0.6, "g2"), gateAt("z3", "z4", 0.53, "g3"), gateAt("z4", "boss", 0.41, "g4")];
    const zones = def.zones.map((z, i) => Object.assign({ id: "z" + (i + 1), n: N["z" + (i + 1)], gate: "g" + (i + 1) }, z));

    function free(x, y, r, opts = {}) {
      if (groundDepth(x, y) < r) return false;
      if (!opts.fly && inCreek(x, y, r * 0.6) && !onBridge(x, y)) return false;
      for (const g of gates) if (!g.open && segDist(x, y, g.ax, g.ay, g.bx, g.by) < r + 6) return false;
      if (!opts.ghost) for (const s of solids) { const d = Math.hypot(x - s.x, y - s.y); if (d < s.r + r) return false; }
      return true;
    }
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
    function hitsSolid(x, y, r) { for (const s of solids) if (Math.hypot(x - s.x, y - s.y) < s.r + r) return s; return null; }

    /* ---------- drawing the ground ---------- */
    const FALL = (() => {
      if (!CREEK) return null;
      let y = Math.max(CREEK.y1, CREEK.y2) - 400;
      const xAt = (yy) => CREEK.x1 + (CREEK.x2 - CREEK.x1) * (yy - CREEK.y1) / (CREEK.y2 - CREEK.y1);
      while (y < H && groundDepth(xAt(y), y) <= 0) y += 2;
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
    const sprinkles = [];
    (function () {
      const r = A.rng(77 + (def.id === "meadow" ? 0 : def.seed));
      for (let i = 0; i < 2600; i++) {
        const x = r() * W, y = r() * H, d = groundDepth(x, y);
        if (d < 14 || (inCreek(x, y, 22) && !onBridge(x, y))) continue;
        const t = r();
        sprinkles.push({ x, y, k: t < 0.5 ? "tuft" : t < 0.86 ? "flower" : "pebble", c: Math.floor(r() * 5), s: 0.7 + r() * 0.6 });
      }
    })();
    const clouds = [];
    (function () { const r = A.rng(5 + (def.id === "meadow" ? 0 : def.seed)); for (let i = 0; i < 70; i++) clouds.push({ x: r() * W, y: r() * H, s: 0.8 + r() * 1.6, a: 0.55 + r() * 0.4 }); })();

    function drawChunk(g, cx, cy, scale) {
      const x0 = cx * CH, y0 = cy * CH;
      g.setTransform(scale, 0, 0, scale, -x0 * scale, -y0 * scale);
      const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, pal.sky[0]); sky.addColorStop(1, pal.sky[1]);
      g.fillStyle = sky; g.fillRect(x0, y0, CH, CH);
      for (const c of clouds) if (c.x > x0 - 120 && c.x < x0 + CH + 120 && c.y > y0 - 120 && c.y < y0 + CH + 120) A.cloudPuff(g, c.x, c.y, c.s, c.a);
      shapePath(g, 4, 46); g.fillStyle = pal.cliffDark; g.fill("nonzero");
      shapePath(g, 0, 30); g.fillStyle = pal.cliffShade; g.fill("nonzero");
      shapePath(g, 0, 16); g.fillStyle = pal.cliff; g.fill("nonzero");
      shapePath(g, 2, 0); g.fillStyle = pal.grassShade; g.fill("nonzero");
      shapePath(g, -4, 0); g.fillStyle = pal.grass; g.fill("nonzero");
      if (FALL && pal.fall) {
        const x = FALL.x, top = FALL.y, wf = g.createLinearGradient(0, top, 0, top + 280);
        wf.addColorStop(0, pal.water); wf.addColorStop(1, "rgba(200,240,255,0)");
        g.fillStyle = wf; g.fillRect(x - 28, top, 56, 280);
        g.fillStyle = "rgba(255,255,255,0.6)"; for (let i = 0; i < 4; i++) g.fillRect(x - 21 + i * 13, top + 8, 3, 220);
      }
      if (CREEK) {
        g.save(); shapePath(g, -2, 0); g.clip("nonzero");
        g.lineCap = "round";
        g.strokeStyle = pal.waterDeep; g.lineWidth = CREEK.r * 2 + 10; g.beginPath(); g.moveTo(CREEK.x1, CREEK.y1 - 60); g.lineTo(CREEK.x2, CREEK.y2 + 40); g.stroke();
        g.strokeStyle = pal.water; g.lineWidth = CREEK.r * 2 - 6; g.stroke();
        if (pal.amb === "sky") { // a gap in the clouds: little puffs drift in it
          for (let i = 0; i < 9; i++) { const k = i / 9, x = CREEK.x1 + (CREEK.x2 - CREEK.x1) * k, y = CREEK.y1 + (CREEK.y2 - CREEK.y1) * k; A.cloudPuff(g, x + (i % 2 ? 8 : -8), y, 0.45, 0.9); }
        } else {
          g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 3; g.setLineDash([18, 26]);
          for (const off of [-12, 6]) { g.beginPath(); g.moveTo(CREEK.x1 + off, CREEK.y1 - 40); g.lineTo(CREEK.x2 + off, CREEK.y2 + 30); g.stroke(); }
          g.setLineDash([]);
        }
        g.restore();
      }
      g.lineJoin = "round"; g.lineCap = "round";
      g.strokeStyle = pal.pathShade; g.lineWidth = 66; g.beginPath(); routeLine.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y))); g.stroke();
      g.strokeStyle = pal.path; g.lineWidth = 56; g.stroke();
      for (const s of sprinkles) {
        if (s.x < x0 - 20 || s.x > x0 + CH + 20 || s.y < y0 - 20 || s.y > y0 + CH + 20) continue;
        if (s.k === "tuft") {
          g.strokeStyle = pal.tuft[s.c % 2]; g.lineWidth = 2; g.beginPath();
          g.moveTo(s.x - 4 * s.s, s.y); g.lineTo(s.x - 6 * s.s, s.y - 7 * s.s); g.moveTo(s.x, s.y); g.lineTo(s.x, s.y - 9 * s.s); g.moveTo(s.x + 4 * s.s, s.y); g.lineTo(s.x + 6 * s.s, s.y - 7 * s.s); g.stroke();
        } else if (s.k === "flower") {
          g.fillStyle = pal.flowers[s.c];
          for (let i = 0; i < 5; i++) { const a = i * A.TAU / 5; A.ell(g, s.x + Math.cos(a) * 3.2 * s.s, s.y + Math.sin(a) * 3.2 * s.s, 2.6 * s.s, 2.6 * s.s); g.fill(); }
          g.fillStyle = "#ffcf4d"; A.ell(g, s.x, s.y, 1.8 * s.s, 1.8 * s.s); g.fill();
        } else { g.fillStyle = pal.pebble; A.ell(g, s.x, s.y, 4 * s.s, 2.8 * s.s); g.fill(); }
      }
      if (BRIDGE) {
        const b = BRIDGE, [c0, c1, c2] = pal.bridge;
        g.fillStyle = "rgba(80,90,60,0.25)"; A.rr(g, b.x + 4, b.y + 8, b.w, b.h, 10); g.fill();
        A.rr(g, b.x, b.y, b.w, b.h, 10); A.fillStroke(g, c0, 2);
        g.strokeStyle = c1; g.lineWidth = 2; for (let x = b.x + 18; x < b.x + b.w; x += 20) { g.beginPath(); g.moveTo(x, b.y + 4); g.lineTo(x, b.y + b.h - 4); g.stroke(); }
        g.fillStyle = c2; g.fillRect(b.x, b.y - 4, b.w, 8); g.fillRect(b.x, b.y + b.h - 4, b.w, 8);
      }
    }
    const cache = new Map(); let cacheScale = 0;
    function chunk(cx, cy, scale) {
      if (scale !== cacheScale) { cache.clear(); cacheScale = scale; }
      const key = cx + "," + cy;
      let c = cache.get(key);
      if (c) { cache.delete(key); cache.set(key, c); return c; }
      c = A.canvas(CH * scale, CH * scale);
      drawChunk(c.getContext("2d"), cx, cy, scale);
      cache.set(key, c);
      while (cache.size > 18) cache.delete(cache.keys().next().value);
      return c;
    }
    function drawGround(ctx, camX, camY, vw, vh, scale) {
      const c0 = Math.max(0, Math.floor(camX / CH)), c1 = Math.min(Math.ceil(W / CH) - 1, Math.floor((camX + vw) / CH));
      const r0 = Math.max(0, Math.floor(camY / CH)), r1 = Math.min(Math.ceil(H / CH) - 1, Math.floor((camY + vh) / CH));
      // outside the map: plain sky
      ctx.fillStyle = pal.sky[1]; ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) {
        const img = chunk(cx, cy, scale);
        ctx.drawImage(img, Math.round((cx * CH - camX) * scale), Math.round((cy * CH - camY) * scale));
      }
    }
    function warm(camX, camY, vw, vh, scale) {
      if (scale !== cacheScale) return;
      const c0 = Math.max(0, Math.floor((camX - CH * 0.35) / CH)), c1 = Math.min(Math.ceil(W / CH) - 1, Math.floor((camX + vw + CH * 0.35) / CH));
      const r0 = Math.max(0, Math.floor((camY - CH * 0.35) / CH)), r1 = Math.min(Math.ceil(H / CH) - 1, Math.floor((camY + vh + CH * 0.35) / CH));
      for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) if (!cache.has(cx + "," + cy)) { chunk(cx, cy, scale); return; }
    }
    // reset everything that changes during a mission
    function reset() {
      for (const g of gates) { g.open = false; g.fade = 0; }
      for (const c of crates) c.open = false;
      for (const b of bushes) { b.berries = 1; b.kind = "bush"; }
      beacon.lit = false;
    }

    return {
      id: def.id, def, W, H, N, X, ROUTE, zones, gates, crates, bushes, beacon, decor, solids, CREEK, BRIDGE, friend, pal,
      groundDepth, free, move, hitsSolid, segDist, inCreek, onBridge, drawGround, warm, reset,
      start: { x: def.start[0], y: def.start[1] },
      resetCache() { cache.clear(); },
    };
  }

  const built = {};
  function get(id) {
    const P = MML.strandedPlanets;
    const def = (P && P.BY[id]) || (P && P.BY.meadow);
    if (!built[def.id]) built[def.id] = make(def);
    for (const k of Object.keys(built)) if (k !== def.id) built[k].resetCache(); // keep memory low on Chromebooks
    return built[def.id];
  }
  MML.strandedWorlds = { get, make, segDist };
  Object.defineProperty(MML, "strandedWorld", { configurable: true, get: () => get("meadow") });
})(window.MML);
