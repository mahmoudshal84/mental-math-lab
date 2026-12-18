/* Stranded: the game itself (Phases 1, 4 and 5)
   Keyboard only (teacher's rule, so mouse users get no advantage):
     WASD / arrows move · J sword · K blaster (aims itself) · Space dodge roll · 1 2 3 gadgets · E use · F team finisher (co-op)
   The page (js/stranded.js) owns menus, saving and the loot cards; this file runs one mission on one planet.
   create(canvas, opts) → game. opts = { planet (id), look, colors, difficulty: "explorer" | "adventurer", tier (MAP tier 1-3),
     gear, gadgets: [ids], companion (id or null), friends: [companion ids already found], resume (checkpoint or null),
     parts (ship parts the student has), partName, rollTreasure, test, net (co-op, see js/stranded-coop.js),
     hooks: { onCheckpoint(snap), onLoot(item), onTreasure(t), onComplete(summary), onMath(open), onFriend(id) } }
   Co-op (Phase 4): one player's game is the host and runs the critters and the boss; the others are clients that
   show what the host sends and send their own attacks. Each player keeps their own health, loot and crates.
   Combos: a gadget that lands on an enemy already hit by a different gadget makes "COMBO! x2" (double damage). */
window.MML = window.MML || {};
(function (MML) {
  const A = MML.strandedArt, L = MML.strandedLoot, S = MML.strandedAudio, C = A.C, TAU = A.TAU;
  const VIEW_H = 560, VIEW_W_MAX = 1150;
  const PR = 14; // player's body radius (at the feet)
  const reduceMotion = !!(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  const DIFF = {
    explorer: { dmg: 0.5, hp: 0.8, tele: 1.35, boss: 0.7, homing: 6, berry: 35, name: "Explorer" },
    adventurer: { dmg: 1, hp: 1, tele: 1, boss: 1, homing: 3.5, berry: 25, name: "Adventurer" },
  };
  const ENEMY = {
    bloblet: { hp: 22, r: 15, speed: 75, contact: 8, loot: 0.16, berry: 0.14, mass: 1 },
    buzzbot: { hp: 26, r: 14, speed: 110, contact: 6, loot: 0.26, berry: 0.12, fly: true, mass: 0.8 },
    rollbot: { hp: 42, r: 17, speed: 60, contact: 10, loot: 0.34, berry: 0.14, mass: 1.6 },
    puffcap: { hp: 34, r: 16, speed: 48, contact: 6, loot: 0.3, berry: 0.17, mass: 1.3 },
    puffling: { hp: 26, r: 15, speed: 80, contact: 8, loot: 0.18, berry: 0.14, mass: 1 },
    minipuff: { hp: 10, r: 10, speed: 95, contact: 5, loot: 0.05, berry: 0.05, mass: 0.6 },
    flurry: { hp: 28, r: 14, speed: 90, contact: 6, loot: 0.26, berry: 0.12, fly: true, mass: 0.8 },
    snapper: { hp: 46, r: 17, speed: 70, contact: 9, loot: 0.34, berry: 0.14, mass: 1.6 },
    thornsprout: { hp: 34, r: 16, speed: 0, contact: 6, loot: 0.3, berry: 0.16, mass: 99 },
    prismite: { hp: 36, r: 15, speed: 70, contact: 8, loot: 0.32, berry: 0.14, fly: true, mass: 1 },
  };
  const TYPES = Object.keys(ENEMY);
  const FACES = ["down", "dr", "right", "ur", "up", "ul", "left", "dl"];

  function create(canvas, opts) {
    const ctx = canvas.getContext("2d");
    const hooks = opts.hooks || {};
    const D = DIFF[opts.difficulty] || DIFF.adventurer;
    const Wd = MML.strandedWorlds.get(opts.planet || "meadow");
    const PL = Wd.def, LV = PL.level || 1, BDEF = PL.boss;
    const HPM = 1 + 0.18 * (LV - 1), DMG = 1 + 0.1 * (LV - 1);
    const net = opts.net || null, role = net ? net.role : "solo", isClient = role === "client", coop = !!net;
    const GADGETS = MML.strandedPlanets.GADGETS.filter((g) => (opts.gadgets || ["well"]).includes(g.id));
    const partName = opts.partName || "ship part";
    let gear = opts.gear || L.starter();
    let st = L.stats(gear);
    const keys = new Set();
    let raf = 0, last = 0, acc = 0, time = 0, paused = false, stopped = false, hitStop = 0, warmT = 0;
    let scale = 1, vw = 960, vh = VIEW_H, dpr = 1;
    const cam = { x: 0, y: 0, shake: 0 };
    let nextId = 1;

    // ---------- world state ----------
    Wd.reset();
    const zoneState = {}; for (const z of Wd.zones) zoneState[z.id] = { status: "idle", wave: -1, waitT: 0 };
    const P = {
      id: net ? net.me : "me", x: Wd.start.x, y: Wd.start.y, dir: "right", face: "right", fx: 1, fy: 0, mx: 0, my: 0, moving: false, walk: 0,
      hp: st.maxHp, hurtT: 0, flashT: 0, downT: 0, waitDown: 0, slowT: 0, bubbleCd: 0, bubble: false,
      dodgeT: 0, dodgeCd: 0, dvx: 0, dvy: 0,
      swingCd: 0, combo: 0, comboT: 0, swingT: 0, swingAng: 0, swingArc: 0,
      charges: 6, maxCharges: 6, regenT: 0, shotT: 0,
      cds: {}, speedT: 0, reviving: "", reviveK: 0,
    };
    for (const g of GADGETS) P.cds[g.id] = 0;
    let enemies = [], bolts = [], orbs = [], wells = [], rings = [], pickups = [], parts = [], texts = [], portals = [], teles = [], waves = [];
    let boss = null, pedestals = [], shipLand = null, coreTaken = false, missionDone = false;
    let respawn = { x: Wd.start.x, y: Wd.start.y };
    const stats = { kills: 0, downs: 0, loot: [], treasures: [], mathRight: 0, mathWrong: 0, crates: 0, combos: 0, friend: null };
    let banner = null, objective = "", prompt = null, tutorial = 0, tutorialT = 0;
    let mathOpen = false;
    // the companion: found on this planet (friend) and the one following you (comp)
    const friendSpot = Wd.friend && !(opts.friends || []).includes(Wd.friend.id) ? { id: Wd.friend.id, x: Wd.friend.x, y: Wd.friend.y, t: 0, joined: false } : null;
    const comp = opts.companion ? { id: opts.companion, x: P.x - 30, y: P.y + 10, t: 0, moving: false, cd: 2, heal: 5 } : null;
    // co-op: the other explorers, and what this game has to send
    const others = new Map();
    let actSeq = 0, evSeq = 0; const myActs = [], evlog = [], seenActs = {}; let seenEv = 0;
    let finisher = null; // { t, presses: { id: time } } while "[F] together!" is up

    // ---------- resume from a checkpoint ----------
    const R0 = opts.resume;
    if (R0 && !coop) {
      for (const id of R0.cleared || []) if (zoneState[id]) {
        zoneState[id].status = "cleared";
        const g = Wd.gates.find((gg) => gg.id === Wd.zones.find((z) => z.id === id).gate);
        if (g) { g.open = true; g.fade = 1; }
      }
      for (const c of Wd.crates) if ((R0.crates || []).includes(c.id)) c.open = true;
      for (const b of Wd.bushes) if ((R0.bushes || []).includes(b.id)) { b.berries = 0; b.kind = "bushBare"; }
      time = R0.time || 0;
      Object.assign(stats, { kills: R0.kills || 0, downs: R0.downs || 0, mathRight: R0.mathRight || 0, mathWrong: R0.mathWrong || 0, crates: R0.crateCount || 0, combos: R0.combos || 0 });
      tutorial = 99;
      if (R0.cp === "cp1" || R0.cp === "boss") { Wd.beacon.lit = true; respawn = { x: Wd.beacon.x - 70, y: Wd.beacon.y + 60 }; }
      if (R0.cp === "boss") {
        coreTaken = true;
        for (const g of Wd.gates) { g.open = true; g.fade = 1; }
        for (const id of Object.keys(zoneState)) zoneState[id].status = "cleared";
        respawn = { x: Wd.N.boss.x + 40, y: Wd.N.boss.y + 150 };
        shipLand = { x: Wd.N.boss.x, y: Wd.N.boss.y - 20, t: 99, landed: true };
      }
      P.x = respawn.x; P.y = respawn.y;
      if (comp) { comp.x = P.x - 30; comp.y = P.y + 10; }
    }
    if (coop) tutorial = 99;
    setObjective();

    // ---------- helpers ----------
    const rnd = (a, b) => a + Math.random() * (b - a);
    function say(text, secs = 3.2, kind = "", share) { banner = { text, t: 0, life: secs, kind }; if (share && role === "host") emit("say", text, secs, kind); }
    function setObjective() {
      const z = (id) => zoneState[id].status;
      objective = shipLand && shipLand.landed ? "[E] {ship} Fly home"
        : coreTaken ? "{ship} Your ship is coming…"
        : boss ? "{boss} Beat " + BDEF.name
        : z("z4") === "cleared" ? "{boss} " + BDEF.name + " is ahead!"
        : z("z2") === "cleared" && !Wd.beacon.lit ? "[E] {beacon} Light the beacon"
        : "{star} Find the " + partName;
    }
    function addText(x, y, text, color, size = 15) { if (texts.length < 40) texts.push({ x, y, text, color, size, t: 0 }); }
    function burst(x, y, n, colors, speed = 140, life = 0.6, size = 3, grav = 0) {
      for (let i = 0; i < n && parts.length < 260; i++) {
        const a = Math.random() * TAU, v = speed * (0.35 + Math.random() * 0.65);
        parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (grav ? 60 : 0), t: 0, life: life * (0.6 + Math.random() * 0.6), size: size * (0.6 + Math.random() * 0.8), c: colors[i % colors.length], grav });
      }
    }
    function shake(n) { if (!reduceMotion) cam.shake = Math.min(14, cam.shake + n); }
    function faceToward(dx, dy) {
      const l = Math.hypot(dx, dy) || 1; P.fx = dx / l; P.fy = dy / l;
      P.dir = Math.abs(P.fx) > Math.abs(P.fy) ? (P.fx > 0 ? "right" : "left") : (P.fy > 0 ? "down" : "up");
      P.face = A.faceOf(P.fx, P.fy);
    }
    const targetable = (e) => e.alive && e.spawnT <= 0 && !e.hidden;
    function foes() { return boss && boss.alive ? enemies.concat([boss]) : enemies; }
    function nearestEnemy(maxD, cone, fx = P.fx, fy = P.fy, from = P) {
      let best = null, bd = maxD;
      for (const e of foes()) {
        if (!targetable(e)) continue;
        const dx = e.x - from.x, dy = e.y - from.y - (e.boss ? -30 : 0), d = Math.hypot(dx, dy);
        if (d > bd) continue;
        if (cone != null && d > 1) { const dot = (dx * fx + dy * fy) / d; if (dot < Math.cos(cone)) continue; }
        best = e; bd = d;
      }
      return best;
    }
    // Everyone the critters can chase: you, plus friends in co-op (on the host)
    function chasers() {
      const out = [];
      if (P.downT <= 0 && !missionDone) out.push(P);
      for (const o of others.values()) if (!o.down && !o.done) out.push(o);
      return out;
    }
    function nearestChaser(e) { let best = null, bd = 1e9; for (const p of chasers()) { const d = Math.hypot(p.x - e.x, p.y - e.y); if (d < bd) { bd = d; best = p; } } return best; }

    // The blaster's target: the closest enemy in range, preferring ones in front of you.
    const AIM_RANGE = 560;
    const aimY = (e) => (e.boss ? e.y - 55 : e.fly ? e.y - 24 : e.y - 16);
    function aimTarget() {
      let best = null, bs = 1e9;
      for (const e of foes()) {
        if (!targetable(e)) continue;
        const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy);
        if (d > AIM_RANGE + (e.boss ? 60 : 0)) continue;
        const dot = d > 1 ? (dx * P.fx + dy * P.fy) / d : 1;
        let sc = d * (1.5 - 0.5 * dot);
        if (e.boss && boss.shield) sc += 2000;
        if (sc < bs) { bs = sc; best = e; }
      }
      return best;
    }

    // ---------- co-op messages ----------
    function emit(kind, ...args) { evlog.push({ s: ++evSeq, d: [kind, ...args], at: time }); while (evlog.length && time - evlog[0].at > 2) evlog.shift(); }
    function act(kind, ...args) { if (!isClient) return; myActs.push([++actSeq, kind, ...args]); }

    // ---------- enemies ----------
    function spawnEnemy(type, x, y, zone, extra) {
      const def = ENEMY[type];
      const e = Object.assign({
        id: nextId++, type, x, y, zone, r: def.r, hp: def.hp * D.hp * HPM, maxHp: def.hp * D.hp * HPM, alive: true, t: Math.random() * 10, state: "idle", st: 0,
        vx: 0, vy: 0, kbx: 0, kby: 0, flash: 0, squash: 0, spawnT: 0.65, hue: Math.floor(Math.random() * 3), cool: rnd(0.5, 1.5), roll: 0, dirx: 1,
        fly: !!def.fly, fa: 0, frozenT: 0, wellT: 0, gustT: 0, comboT: 0, stunT: 0, hidden: false, alpha: 1,
      }, extra || {});
      portals.push({ x, y, t: 0, life: 0.65 });
      enemies.push(e);
      return e;
    }
    function spawnWave(z, wave) {
      const list = z.waves[wave];
      const extra = coop ? Math.min(3, others.size) : 0; // more friends, a few more critters
      for (const [type, count0] of list) {
        const count = count0 + (extra && count0 >= 2 ? Math.ceil(extra * 0.6) : 0);
        for (let i = 0; i < count; i++) {
          let x = 0, y = 0, ok = false;
          for (let k = 0; k < 40 && !ok; k++) {
            const a = Math.random() * TAU, d = z.n.r * rnd(0.35, 0.82);
            x = z.n.x + Math.cos(a) * d; y = z.n.y + Math.sin(a) * d;
            ok = Wd.free(x, y, ENEMY[type].r + 4, { fly: ENEMY[type].fly }) && Math.hypot(x - P.x, y - P.y) > 190;
          }
          if (ok) spawnEnemy(type, x, y, z.id);
        }
      }
      S.sfx("spawn");
    }
    // src: "melee" | "ranged" | a gadget id | "fin" (team finisher) | "pet"
    function damageEnemy(e, dmg, fromX, fromY, kb = 140, kind = "hit", src = "melee") {
      if (!e.alive || e.spawnT > 0 || e.hidden) return false;
      if (e.boss && boss.shield) { S.sfx("shieldHit"); burst(e.x + rnd(-30, 30), e.y - 60 + rnd(-30, 30), 4, ["#bff7f0", "#ffffff"], 90, 0.35, 3); addText(e.x, e.y - 120, "🛡", "#2fc4b4", 15); return false; }
      // gadget combos: a different gadget's effect is already on this enemy
      const gad = ["well", "gust", "frost"].includes(src);
      if (gad) {
        const marks = { well: e.wellT > 0, gust: e.gustT > 0, frost: e.frozenT > 0 };
        if (Object.entries(marks).some(([k, v]) => v && k !== src) && e.comboT <= 0) {
          e.comboT = 3; stats.combos++; S.sfx("combo"); shake(3);
          addText(e.x, e.y - (e.boss ? 140 : 56), "COMBO! x2", "#ffd36b", 20);
          burst(e.x, e.y - 20, 18, ["#ffd36b", "#ffffff", "#ff9fc6"], 200, 0.6, 4);
          if (role === "host") emit("combo", Math.round(e.x), Math.round(e.y), e.boss ? 1 : 0);
        }
      }
      // Snappers block hits from the front with their shell (not while frozen, dizzy or pinching)
      if (e.type === "snapper" && e.frozenT <= 0 && e.stunT <= 0 && e.state !== "pinch" && e.state !== "lunge" && src !== "fin") {
        const ax = fromX - e.x, ay = fromY - e.y, l = Math.hypot(ax, ay) || 1;
        if ((ax * Math.cos(e.fa) + ay * Math.sin(e.fa)) / l > 0.45) {
          dmg *= 0.25; S.sfx("shieldHit");
          if (Math.random() < 0.5) addText(e.x, e.y - 50, "🛡", "#9fc3e6", 14);
        }
      }
      if (e.stunT > 0 || e.frozenT > 0 || (e.boss && boss.stunT > 0)) dmg *= 1.5;
      if (e.comboT > 0) dmg *= 2;
      if (comp && comp.id === "glint" && (src === "melee" || src === "ranged")) dmg *= 1.12;
      dmg = Math.max(1, Math.round(dmg * rnd(0.92, 1.08)));
      e.hp -= dmg; e.flash = 0.12; e.squash = 0.6;
      if (!e.boss && kb) { const l = Math.hypot(e.x - fromX, e.y - fromY) || 1; e.kbx = (e.x - fromX) / l * kb / ENEMY[e.type].mass; e.kby = (e.y - fromY) / l * kb / ENEMY[e.type].mass; }
      addText(e.x + rnd(-8, 8), e.y - (e.boss ? 120 : 40), String(dmg), kind === "big" || e.comboT > 0 ? "#ff7aa2" : "#ffffff", kind === "big" ? 19 : 15);
      const soft = ["bloblet", "puffcap", "puffling", "minipuff", "thornsprout"].includes(e.type);
      S.sfx(soft ? "squish" : "clank");
      burst(e.x, e.y - 14, 5, soft ? ["#ffffff", "#c9f2d9", "#ffd1e0"] : ["#ffffff", "#ffe8b0", "#bff7f0"], 120, 0.4, 3);
      if (role === "host") emit("hit", e.id, dmg, kind === "big" ? 1 : 0);
      if (e.hp <= 0) { if (e.boss) bossDefeated(); else killEnemy(e); }
      return true;
    }
    function killEnemy(e) {
      e.alive = false; stats.kills++;
      S.sfx("pop");
      burst(e.x, e.y - 12, 16, ["#ffffff", "#ffe08a", "#c9f2d9", "#ffd1e0", "#cdb6ec"], 200, 0.7, 4);
      if (e.type === "puffling") for (const s of [-1, 1]) { const x = e.x + s * 22, y = e.y; if (Wd.free(x, y, 12)) { const m = spawnEnemy("minipuff", x, y, e.zone); m.spawnT = 0.15; } }
      dropFor(e.x, e.y, e.type);
      if (role === "host") emit("kill", e.id, Math.round(e.x), Math.round(e.y), TYPES.indexOf(e.type));
    }
    // Loot is personal: every explorer rolls their own drops
    function dropFor(x, y, type) {
      const def = ENEMY[type];
      if (Math.random() < def.loot) dropItem(x, y, L.make({ level: LV }));
      else if (Math.random() < 0.05 && opts.rollTreasure) dropTreasure(x, y, opts.rollTreasure({ kinds: ["seed"] }));
      else if (P.hp < st.maxHp && Math.random() < def.berry * (opts.difficulty === "explorer" ? 1.6 : 1)) dropBerry(x, y);
    }
    function updateEnemy(e, dt) {
      e.t += dt; e.flash = Math.max(0, e.flash - dt); e.squash *= Math.pow(0.02, dt);
      for (const k of ["frozenT", "wellT", "gustT", "comboT"]) e[k] = Math.max(0, e[k] - dt);
      if (e.spawnT > 0) { e.spawnT -= dt; return; }
      const def = ENEMY[e.type];
      const tg = nearestChaser(e) || P;
      const dx = tg.x - e.x, dy = tg.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      const z = Wd.zones.find((zz) => zz.id === e.zone);
      const home = z ? z.n : null, far = home && Math.hypot(e.x - home.x, e.y - home.y) > home.r + 120;
      const nobody = !chasers().length;
      const slowed = comp && comp.id === "snowpuff" && Math.hypot(P.x - e.x, P.y - e.y) < 130 ? 0.65 : 1;
      let mvx = 0, mvy = 0;
      if (e.frozenT > 0) { /* frozen solid */ }
      else if (e.stunT > 0) { e.stunT -= dt; }
      else if ((far || nobody) && e.type !== "thornsprout") {
        if (home) { const hx = home.x - e.x, hy = home.y - e.y, hl = Math.hypot(hx, hy) || 1; mvx = hx / hl * def.speed; mvy = hy / hl * def.speed; }
      } else if (e.type === "bloblet" || e.type === "puffling" || e.type === "minipuff") {
        e.cool -= dt;
        if (e.state === "hop") { e.st -= dt; mvx = e.vx; mvy = e.vy; if (e.st <= 0) { e.state = "idle"; e.cool = rnd(0.5, 0.9) * D.tele; e.squash = -0.5; } }
        else if (e.cool <= 0) { e.state = "hop"; e.st = 0.36; const sp = (e.type === "minipuff" ? 250 : 210) * (opts.difficulty === "explorer" ? 0.8 : 1); e.vx = ux * sp + rnd(-30, 30); e.vy = uy * sp + rnd(-30, 30); e.squash = 0.7; }
      } else if (e.type === "buzzbot" || e.type === "flurry") {
        const want = e.type === "flurry" ? 260 : 290;
        const side = Math.sin(e.t * 0.9 + e.hue) > 0 ? 1 : -1;
        mvx = (d > want + 40 ? ux : d < want - 40 ? -ux : 0) * def.speed + -uy * side * 55;
        mvy = (d > want + 40 ? uy : d < want - 40 ? -uy : 0) * def.speed + ux * side * 55;
        e.cool -= dt;
        if (e.state === "charge") {
          e.st -= dt; mvx *= 0.2; mvy *= 0.2;
          if (e.st <= 0) {
            e.state = "idle"; e.cool = rnd(2.2, 3.0) * D.tele;
            if (e.type === "flurry") { const b = Math.atan2(uy, ux); for (const da of [-0.3, 0, 0.3]) fireOrb(e.x, e.y - 28, Math.cos(b + da), Math.sin(b + da), 190, 8, "snow"); }
            else fireOrb(e.x, e.y - 24, ux, uy, 210, 10);
            S.sfx("zap");
          }
        } else if (e.cool <= 0 && d < 520) { e.state = "charge"; e.st = 0.7 * D.tele; }
      } else if (e.type === "rollbot") {
        e.cool -= dt;
        if (e.state === "windup") { e.st -= dt; e.dirx = e.cvx >= 0 ? 1 : -1; if (e.st <= 0) { e.state = "charge"; e.st = 0.85; S.sfx("dodge"); } }
        else if (e.state === "charge") {
          e.st -= dt; mvx = e.cvx * 520; mvy = e.cvy * 520; e.roll += dt * 12;
          if (e.st <= 0) { e.state = "idle"; e.cool = rnd(1.4, 2.2) * D.tele; }
        } else {
          mvx = ux * def.speed; mvy = uy * def.speed; e.roll += dt * 2; e.dirx = ux >= 0 ? 1 : -1;
          if (e.cool <= 0 && d < 330) { e.state = "windup"; e.st = 0.85 * D.tele; e.cvx = ux; e.cvy = uy; addTele({ kind: "line", x: e.x, y: e.y, dx: ux, dy: uy, len: 440, life: e.st }); S.sfx("telegraph"); }
        }
      } else if (e.type === "puffcap") {
        e.cool -= dt;
        if (e.state === "swell") {
          e.st -= dt;
          if (e.st <= 0) {
            e.state = "idle"; e.cool = rnd(2.6, 3.4) * D.tele;
            addRing({ kind: "pollen", x: e.x, y: e.y, r: 20, max: 125, life: 0.45, dmg: 12 });
            burst(e.x, e.y - 10, 22, ["#ffe08a", "#fff6c9", "#ffd1e0"], 220, 0.8, 4);
            S.sfx("pop");
          }
        } else {
          mvx = ux * def.speed; mvy = uy * def.speed;
          if (e.cool <= 0 && d < 165) { e.state = "swell"; e.st = 1.0 * D.tele; addTele({ kind: "circle", x: e.x, y: e.y, r: 125, life: e.st }); S.sfx("telegraph"); }
        }
      } else if (e.type === "snapper") {
        // turns slowly toward you, so you can get around its shell
        const want = Math.atan2(uy, ux); let da = Math.atan2(Math.sin(want - e.fa), Math.cos(want - e.fa));
        e.fa += Math.max(-2.4 * dt, Math.min(2.4 * dt, da)); e.dirx = Math.cos(e.fa) >= 0 ? 1 : -1;
        e.cool -= dt;
        if (e.state === "pinch") { e.st -= dt; if (e.st <= 0) { e.state = "lunge"; e.st = 0.25; e.cvx = Math.cos(e.fa); e.cvy = Math.sin(e.fa); } }
        else if (e.state === "lunge") { e.st -= dt; mvx = e.cvx * 380; mvy = e.cvy * 380; if (e.st <= 0) { e.state = "idle"; e.cool = rnd(1.4, 2) * D.tele; } }
        else {
          mvx = Math.cos(e.fa) * def.speed; mvy = Math.sin(e.fa) * def.speed;
          if (e.cool <= 0 && d < 90) { e.state = "pinch"; e.st = 0.55 * D.tele; addTele({ kind: "circle", x: e.x + Math.cos(e.fa) * 40, y: e.y + Math.sin(e.fa) * 40, r: 50, life: e.st }); S.sfx("telegraph"); }
        }
      } else if (e.type === "thornsprout") {
        // hides, pops up near you, throws a ring of petals, hides again
        e.st -= dt;
        if (e.state === "idle") { e.state = "under"; e.st = 0.3; }
        if (e.state === "under") {
          e.hidden = true;
          if (e.st <= 0) {
            for (let k = 0; k < 20; k++) { const a = Math.random() * TAU, r = rnd(170, 280), x = tg.x + Math.cos(a) * r, y = tg.y + Math.sin(a) * r; if (Wd.free(x, y, 20) && (!home || Math.hypot(x - home.x, y - home.y) < home.r + 60)) { e.x = x; e.y = y; break; } }
            e.state = "rise"; e.st = 0.6 * D.tele; addTele({ kind: "circle", x: e.x, y: e.y, r: 34, life: e.st });
          }
        } else if (e.state === "rise") { if (e.st <= 0) { e.state = "up"; e.st = 2.4; e.hidden = false; e.fired = false; } }
        else if (e.state === "up") {
          if (!e.fired && e.st < 1.6) { e.fired = true; for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + e.t; fireOrb(e.x, e.y - 30, Math.cos(a), Math.sin(a), 150, 9, "petal"); } S.sfx("orb"); }
          if (e.st <= 0) { e.state = "under"; e.st = 1.4 * D.tele; e.hidden = true; burst(e.x, e.y, 8, ["#c9a27c", "#ffb3d1"], 90, 0.4, 3); }
        }
      } else if (e.type === "prismite") {
        e.cool -= dt;
        if (e.state === "shimmer") { e.st -= dt; e.alpha = 0.4 + Math.sin(e.t * 30) * 0.3; if (e.st <= 0) { e.x = e.bx; e.y = e.by; e.state = "swipe"; e.st = 0.35; e.alpha = 1; S.sfx("blink"); burst(e.x, e.y - 26, 10, ["#d7c8ff", "#fff2b8", "#ffffff"], 140, 0.4, 3); } }
        else if (e.state === "swipe") { e.st -= dt; if (e.st <= 0) { e.state = "idle"; e.cool = rnd(3, 3.8) * D.tele; addRing({ kind: "pollen", x: e.x, y: e.y, r: 20, max: 72, life: 0.25, dmg: 12, col: "lav" }); } }
        else {
          const want = 200, side = Math.sin(e.t * 0.7 + e.hue) > 0 ? 1 : -1;
          mvx = (d > want + 40 ? ux : d < want - 40 ? -ux : 0) * def.speed + -uy * side * 40; mvy = (d > want + 40 ? uy : d < want - 40 ? -uy : 0) * def.speed + ux * side * 40;
          if (e.cool <= 0 && d < 420) {
            let bx = tg.x - ux * 64, by = tg.y - uy * 64;
            if (!Wd.free(bx, by, 16, { fly: true })) { bx = e.x; by = e.y; }
            e.bx = bx; e.by = by; e.state = "shimmer"; e.st = 0.75 * D.tele;
            addTele({ kind: "circle", x: bx, y: by, r: 72, life: e.st + 0.35 }); S.sfx("telegraph");
          }
        }
      }
      // keep apart from each other
      for (const o of enemies) {
        if (o === e || !o.alive || o.hidden) continue;
        const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy);
        if (od > 0 && od < e.r + o.r + 6) { mvx += ox / od * 70; mvy += oy / od * 70; }
      }
      if (!e.hidden) for (const w of wells) {
        const wx = w.x - e.x, wy = w.y - e.y, wd = Math.hypot(wx, wy);
        if (wd < w.r) { e.wellT = Math.max(e.wellT, 0.4); if (wd > 6 && e.type !== "thornsprout") { mvx += wx / wd * 260; mvy += wy / wd * 260; } }
      }
      mvx *= slowed; mvy *= slowed;
      e.kbx *= Math.pow(0.0015, dt); e.kby *= Math.pow(0.0015, dt);
      const hit = e.type === "thornsprout" ? false : Wd.move(e, (mvx + e.kbx) * dt, (mvy + e.kby) * dt, e.r, { fly: e.fly });
      if (hit && e.type === "rollbot" && e.state === "charge") { e.state = "idle"; e.stunT = 1.3; e.cool = 2; shake(3); S.sfx("clank"); burst(e.x, e.y - 10, 10, ["#ffffff", "#ffe8b0"], 150, 0.5, 3); }
    }
    // Touching critters hurts (checked for your own explorer only; friends check their own in co-op)
    function contactDamage(e) {
      if (P.downT > 0 || e.hidden || e.spawnT > 0 || e.frozenT > 0) return;
      const def = ENEMY[e.type], charging = (e.type === "rollbot" && e.state === "charge") || (e.type === "snapper" && e.state === "lunge");
      const reach = e.r + PR + (charging ? 6 : 0);
      if (Math.hypot(P.x - e.x, P.y - e.y) < reach) {
        const dmg = e.type === "rollbot" && charging ? 16 : e.type === "snapper" && charging ? 13 : def.contact;
        if (hurtPlayer(dmg, e.x, e.y) && !isClient && (e.type === "bloblet" || e.type === "puffling" || e.type === "minipuff") && e.state === "hop") { e.state = "idle"; e.cool = 0.8; e.kbx = -(P.x - e.x) * 4; e.kby = -(P.y - e.y) * 4; }
      }
    }

    // ---------- the boss ----------
    function startBoss() {
      const n = Wd.N.boss;
      const hp = BDEF.hp * D.boss * (coop ? 1 + 0.6 * others.size : 1);
      boss = { boss: true, id: 0, type: "boss", x: n.x, y: n.y - 60, r: 52, hp, maxHp: hp, alive: true, t: 0, flash: 0, squash: 0, spawnT: 0,
        state: "intro", st: 2.2, cycle: 0, arm: 0, shield: false, shieldDone: false, stunT: 0, phase: 1, dashX: 0, dashY: 0, frozenT: 0, wellT: 0, gustT: 0, comboT: 0, slowT: 0 };
      const g4 = Wd.gates.find((g) => g.id === "g4"); g4.open = false;
      respawn = { x: (g4.x + n.x) / 2 + 60, y: (g4.y + n.y) / 2 + 20 };
      say("{boss} " + BDEF.name.toUpperCase(), 3, "boss", true);
      S.sfx("shieldUp");
      setObjective();
    }
    function bossAttack() {
      const b = boss;
      b.cycle++;
      const list = b.phase === 2 ? BDEF.attacks2 : BDEF.attacks;
      let pickA = list[Math.floor(Math.random() * list.length)];
      if (pickA === "summon" && b.cycle % 2) pickA = list[0];
      const tg = nearestChaser(b) || P;
      const dx = tg.x - b.x, dy = tg.y - b.y, l = Math.hypot(dx, dy) || 1;
      if (pickA === "slam") { b.state = "slamWind"; b.st = 0.95 * D.tele; addTele({ kind: "circle", x: b.x, y: b.y, r: 150, life: b.st, strong: true }); S.sfx("telegraph"); }
      else if (pickA === "orbs") { b.state = "orbWind"; b.st = 0.6 * D.tele; }
      else if (pickA === "summon") { b.state = "summon"; b.st = 0.8; }
      else if (pickA === "dash" && !BDEF.still) {
        b.dashX = dx / l; b.dashY = dy / l; b.state = "dashWind"; b.st = 0.9 * D.tele;
        addTele({ kind: "line", x: b.x, y: b.y, dx: b.dashX, dy: b.dashY, len: 620, wide: true, life: b.st }); S.sfx("telegraph");
      } else if (pickA === "rain") {
        b.state = "recover"; b.st = 1.6; b.arm = 0.6;
        const targets = chasers().length ? chasers() : [P];
        for (let i = 0; i < 4 + Math.min(4, targets.length * 2); i++) {
          const t = targets[i % targets.length], a = Math.random() * TAU, r = i < targets.length ? 0 : rnd(60, 200);
          addTele({ kind: "circle", x: t.x + Math.cos(a) * r, y: t.y + Math.sin(a) * r, r: 70, life: (1.0 + i * 0.12) * D.tele, dmg: 14 });
        }
        S.sfx("telegraph");
      } else if (pickA === "lanes") {
        b.state = "recover"; b.st = 1.5; b.arm = 1;
        const base = Math.atan2(dy, dx);
        for (const da of b.phase === 2 ? [-0.5, -0.17, 0.17, 0.5] : [-0.35, 0, 0.35]) addTele({ kind: "line", x: b.x, y: b.y - 10, dx: Math.cos(base + da), dy: Math.sin(base + da), len: 720, wide: true, life: 1.0 * D.tele, dmg: 16 });
        S.sfx("telegraph");
      } else if (pickA === "spiral") { b.state = "spiral"; b.st = 2.2; b.spT = 0; }
      else if (pickA === "bubbles") {
        const base = Math.atan2(dy, dx);
        for (let i = -2; i <= 2; i++) fireOrb(b.x, b.y - 40, Math.cos(base + i * 0.28), Math.sin(base + i * 0.28), 95, 12, "bubble");
        S.sfx("orb"); b.state = "recover"; b.st = 1.2;
      } else if (pickA === "blink") {
        let bx = tg.x - dx / l * 90, by = tg.y - dy / l * 90;
        if (!Wd.free(bx, by, 40, { ghost: true })) { bx = b.x; by = b.y; }
        b.bx = bx; b.by = by; b.state = "blinkWind"; b.st = 0.8 * D.tele;
        addTele({ kind: "circle", x: bx, y: by, r: 150, life: b.st + 0.6 * D.tele, strong: true }); S.sfx("telegraph");
      } else { b.state = "orbWind"; b.st = 0.6 * D.tele; }
    }
    function updateBoss(dt) {
      const b = boss; if (!b || !b.alive) return;
      b.t += dt; b.flash = Math.max(0, b.flash - dt); b.squash *= Math.pow(0.02, dt);
      for (const k of ["frozenT", "wellT", "gustT", "comboT", "slowT"]) b[k] = Math.max(0, b[k] - dt);
      const n = Wd.N.boss, tg = nearestChaser(b) || P, dx = tg.x - b.x, dy = tg.y - b.y, d = Math.hypot(dx, dy) || 1;
      if (b.stunT > 0) { b.stunT -= dt; if (b.stunT <= 0) { b.state = "walk"; b.st = 0.8; } return; }
      // the shield at 55% health: a lock (one per explorer in co-op) with a math question breaks it
      if (!b.shieldDone && !b.shield && b.hp <= b.maxHp * 0.55) {
        b.shield = true; b.state = "shielded"; b.st = 2; b.arm = 0;
        const count = coop ? 1 + others.size : 1;
        const a0 = Math.atan2(P.y - n.y, P.x - n.x) + Math.PI;
        pedestals = [];
        for (let i = 0; i < count; i++) {
          const a = a0 + (i - (count - 1) / 2) * 1.1;
          let p = { x: n.x + Math.cos(a) * 250, y: n.y + Math.sin(a) * 210, t: 0, done: false, who: "" };
          if (!Wd.free(p.x, p.y, 30)) p = { x: n.x - 220 + i * 120, y: n.y + 160, t: 0, done: false, who: "" };
          pedestals.push(p);
        }
        S.sfx("shieldUp"); shake(4);
        say(count > 1 ? "{lock} Shield! Each explorer: [E] a lock" : "{lock} Shield up! Find the lock: [E]", 4.5, "boss", true);
        for (const e of enemies) if (e.alive) { e.alive = false; burst(e.x, e.y, 8, ["#ffffff", "#bff7f0"], 120, 0.5, 3); }
        return;
      }
      if (b.state === "shielded") {
        const hx = n.x - b.x, hy = n.y - 40 - b.y, hl = Math.hypot(hx, hy);
        if (hl > 6 && !BDEF.still) { b.x += hx / hl * 80 * dt; b.y += hy / hl * 80 * dt; }
        b.st -= dt;
        if (b.st <= 0) { b.st = 3.6 * D.tele; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + b.t; fireOrb(b.x, b.y - 50, Math.cos(a), Math.sin(a), 110, 8); } S.sfx("orb"); }
        return;
      }
      const slow = b.slowT > 0 || b.frozenT > 0 ? 0.5 : 1;
      b.st -= dt * slow;
      if (b.state === "intro") { if (b.st <= 0) { b.state = "walk"; b.st = 1.2; } return; }
      if (b.state === "walk") {
        if (d > 120 && !BDEF.still) { const sp = (b.phase === 2 ? 75 : 55) * slow; Wd.move(b, dx / d * sp * dt, dy / d * sp * dt, 40, { ghost: true }); }
        if (b.st <= 0) bossAttack();
      } else if (b.state === "slamWind") {
        b.arm = Math.min(1, b.arm + dt * 1.6);
        if (b.st <= 0) bossSlam();
      } else if (b.state === "orbWind") {
        b.arm = Math.min(0.5, b.arm + dt);
        if (b.st <= 0) {
          const count = b.phase === 2 ? 12 : 10, base = Math.atan2(dy, dx), kind = BDEF.id === "prismatica" ? "rainbow" : "";
          for (let i = 0; i < count; i++) { const a = base + i * TAU / count; fireOrb(b.x, b.y - 50, Math.cos(a), Math.sin(a), 175, 10, kind); }
          if (b.phase === 2) b.second = { t: 0.45, base, count, kind };
          S.sfx("orb"); b.state = "recover"; b.st = 0.8; b.arm = 0;
        }
      } else if (b.state === "spiral") {
        b.spT -= dt; b.arm = 0.5;
        if (b.spT <= 0) { b.spT = 0.13; const a = b.t * 3.2; for (const k of [0, Math.PI]) fireOrb(b.x, b.y - 60, Math.cos(a + k), Math.sin(a + k), 160, 9, BDEF.id === "grandbloom" ? "petal" : BDEF.id === "snowdrift" ? "snow" : ""); S.sfx("orb"); }
        if (b.st <= 0) { b.state = "recover"; b.st = 0.9; b.arm = 0; }
      } else if (b.state === "summon") {
        if (b.st <= 0) {
          const alive = enemies.filter((e) => e.alive).length;
          for (let i = 0; i < Math.min(3, 5 - alive); i++) {
            const a = Math.random() * TAU, x = b.x + Math.cos(a) * 140, y = b.y + Math.sin(a) * 110;
            if (Wd.free(x, y, 18)) spawnEnemy(BDEF.minion || "bloblet", x, y, null);
          }
          S.sfx("spawn"); b.state = "recover"; b.st = 0.6;
        }
      } else if (b.state === "dashWind") {
        if (b.st <= 0) { b.state = "dash"; b.st = 1.0; S.sfx("dodge"); }
      } else if (b.state === "dash") {
        const hit = Wd.move(b, b.dashX * 600 * dt * slow, b.dashY * 600 * dt * slow, 44, { ghost: true });
        if (hit || b.st <= 0) { b.state = "recover"; b.st = 1.1; if (hit) { shake(8); S.sfx("slam"); b.stunT = 0.9; } }
      } else if (b.state === "blinkWind") {
        b.arm = Math.min(1, b.arm + dt);
        if (b.st <= 0) { burst(b.x, b.y - 50, 20, ["#d7c8ff", "#fff2b8", "#ffffff"], 200, 0.5, 4); b.x = b.bx; b.y = b.by; S.sfx("blink"); b.state = "slamWind"; b.st = 0.6 * D.tele; }
      } else if (b.state === "recover") {
        if (b.st <= 0) { b.state = "walk"; b.st = b.phase === 2 ? 0.8 : 1.2; b.arm = 0; }
      }
      if (b.second) { b.second.t -= dt; if (b.second.t <= 0) { const s2 = b.second; b.second = null; if (!b.shield) for (let i = 0; i < s2.count; i++) { const a = s2.base + (i + 0.5) * TAU / s2.count; fireOrb(b.x, b.y - 50, Math.cos(a), Math.sin(a), 175, 10, s2.kind); } } }
      // team finisher (co-op): when the boss is low and not shielded, everyone presses F together
      if (coop && role === "host" && b.shieldDone && b.hp < b.maxHp * 0.18 && !finisher && (!b.finCd || time > b.finCd)) {
        finisher = { t: 6, presses: {} }; b.finCd = time + 14;
        say("{team} TEAM FINISHER: [F] together!", 5, "boss", true); emit("finready", 6);
      }
    }
    function bossSlam() {
      const b = boss;
      b.state = "recover"; b.st = 0.9; b.arm = 0; S.sfx("slam"); shake(10);
      addRing({ kind: "slam", x: b.x, y: b.y, r: 10, max: 150, life: 0.12, dmg: 18 });
      addRing({ kind: "shock", x: b.x, y: b.y, r: 150, max: 430, life: 1.25, dmg: 12 });
      burst(b.x, b.y, 24, ["#f2e2c0", "#e4cfa6", "#ffffff"], 260, 0.7, 5);
    }
    function bossContact() {
      const b = boss; if (!b || !b.alive || P.downT > 0) return;
      const dashing = b.state === "dash";
      if (Math.hypot(P.x - b.x, P.y - (b.y - 10)) < (dashing ? 70 : 62)) hurtPlayer(dashing ? 20 : 10, b.x, b.y);
    }
    function breakShield(fromNet) {
      const b = boss;
      b.shield = false; b.shieldDone = true; b.phase = 2; b.stunT = 5; b.state = "walk"; pedestals = []; prompt = null;
      S.sfx("shieldBreak"); shake(8);
      burst(b.x, b.y - 60, 40, ["#bff7f0", "#ffffff", "#5ff0e0", "#ffe08a"], 320, 0.9, 5);
      say("{star} Shield broken! " + BDEF.name + " is dizzy: hit now!", 3.5, "good", true);
      if (role === "host") emit("shieldbreak");
      void fromNet;
    }
    function bossDefeated() {
      const b = boss;
      b.alive = false; S.sfx("bossDown"); shake(12);
      burst(b.x, b.y - 60, 70, ["#ffffff", "#ffe08a", "#ffd1e0", "#bff7f0", "#cdb6ec", "#c9f2d9"], 380, 1.4, 6, 1);
      for (const e of enemies) if (e.alive) { e.alive = false; burst(e.x, e.y, 8, ["#ffffff", "#ffe08a"], 120, 0.5, 3); }
      orbs = []; teles = []; rings = rings.filter((r) => r.kind !== "shock"); finisher = null;
      bossLoot(b.x, b.y);
      Wd.gates.find((g) => g.id === "g4").open = true;
      say("{star} " + BDEF.name + " is calm! It drops the " + partName + ".", 3.5, "good", true);
      if (role === "host") emit("bossdown", Math.round(b.x), Math.round(b.y));
    }
    function bossLoot(x, y) {
      pickups.push({ kind: "core", x, y: y - 10, t: 0, vy: -160, z: 0 });
      dropItem(x - 60, y + 10, L.make({ level: LV, minRarity: 2 }));
      dropItem(x + 60, y + 10, L.make({ level: LV, minRarity: 1 }));
      dropBerry(x, y + 50);
      if (opts.rollTreasure) { dropTreasure(x - 110, y + 40, opts.rollTreasure({ kinds: ["dye"], minRarity: 1 })); dropTreasure(x + 110, y + 40, opts.rollTreasure({ kinds: ["decor"], minRarity: 1 })); }
    }

    // ---------- projectiles and hazards ----------
    function fireOrb(x, y, ux, uy, speed, dmg, kind = "") {
      if (orbs.length >= 90) return;
      const o = { x, y, vx: ux * speed, vy: uy * speed, r: kind === "bubble" ? 16 : 9, dmg: dmg * DMG, t: 0, life: kind === "bubble" ? 6 : 4, kind };
      orbs.push(o);
      if (role === "host") emit("orb", Math.round(x), Math.round(y), Math.round(o.vx), Math.round(o.vy), Math.round(o.dmg), kind);
    }
    function addTele(t) { t.t = 0; if (t.dmg) t.dmg *= DMG; teles.push(t); if (role === "host") emit("tele", t.kind, Math.round(t.x), Math.round(t.y), t.r || 0, t.dx || 0, t.dy || 0, t.len || 0, t.wide ? 1 : 0, t.life, t.dmg || 0, t.strong ? 1 : 0); }
    function addRing(r) { r.t = 0; r.hit = false; r.dmg *= DMG; rings.push(r); if (role === "host") emit("ring", r.kind, Math.round(r.x), Math.round(r.y), r.r, r.max, r.life, r.dmg, r.col || ""); }
    function updateShots(dt) {
      for (const b of bolts) {
        if (b.tgt && b.tgt.alive) {
          const want = Math.atan2(aimY(b.tgt) - b.y, b.tgt.x - b.x), cur = Math.atan2(b.vy, b.vx);
          let da = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
          const turn = D.homing * dt; da = Math.max(-turn, Math.min(turn, da));
          b.vx = Math.cos(cur + da) * 640; b.vy = Math.sin(cur + da) * 640;
        }
        b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.t > b.life || Wd.hitsSolid(b.x, b.y + 24, 2)) { b.dead = true; burst(b.x, b.y, 4, ["#bff7f0", "#ffffff"], 80, 0.3, 2); continue; }
        for (const e of foes()) {
          if (!targetable(e) || b.hit.includes(e)) continue;
          const ey = e.boss ? e.y - 55 : e.y - 16, er = e.boss ? 50 : e.r + 6;
          if (Math.hypot(b.x - e.x, b.y - ey) < er + b.r) {
            if (!b.ghost) damageEnemy(e, b.dmg, b.x - b.vx * 0.05, b.y - b.vy * 0.05, 60, "hit", "ranged");
            b.hit.push(e);
            if (b.ghost || b.hit.length > b.pierce) { b.dead = true; break; }
          }
        }
        if (!b.remote) for (const bu of Wd.bushes) if (!b.dead && bu.berries > 0 && Math.hypot(b.x - bu.x, b.y + 16 - bu.y) < 26) { shakeBush(bu); b.dead = true; }
      }
      bolts = bolts.filter((b) => !b.dead);
      for (const o of orbs) {
        o.t += dt; o.x += o.vx * dt; o.y += o.vy * dt;
        if (o.t > o.life || (o.kind !== "bubble" && Wd.hitsSolid(o.x, o.y + 22, 2))) { o.dead = true; continue; }
        if (P.downT <= 0 && Math.hypot(o.x - P.x, o.y - (P.y - 24)) < o.r + 14) {
          if (hurtPlayer(o.dmg, o.x, o.y)) { o.dead = true; if (o.kind === "snow" || o.kind === "bubble") P.slowT = 1.6; }
          else if (P.dodgeT <= 0) o.dead = true;
        }
      }
      orbs = orbs.filter((o) => !o.dead);
      for (const r of rings) {
        r.t += dt;
        const k = Math.min(1, r.t / r.life), rad = r.r + (r.max - r.r) * k;
        r.cur = rad;
        if (!r.hit && P.downT <= 0) {
          const d = Math.hypot(P.x - r.x, P.y - r.y);
          if (r.kind === "pollen" || r.kind === "slam" ? d < rad : Math.abs(d - rad) < 22) { if (hurtPlayer(r.dmg, r.x, r.y)) r.hit = true; }
        }
      }
      rings = rings.filter((r) => r.t < r.life);
      for (const w of wells) {
        w.t += dt; w.tick -= dt;
        if (w.tick <= 0) { w.tick = 0.5; if (!isClient && !w.ghost) for (const e of foes()) if (targetable(e) && Math.hypot(e.x - w.x, e.y - w.y) < w.r) damageEnemy(e, w.dmg, w.x, w.y, 0, "hit", "well"); }
        if (Math.random() < 0.5) parts.push({ x: w.x + Math.cos(w.t * 5) * w.r * 0.8, y: w.y + Math.sin(w.t * 5) * w.r * 0.5, vx: 0, vy: 0, t: 0, life: 0.5, size: 3, c: "#cdb6ec", swirl: w });
      }
      wells = wells.filter((w) => w.t < w.life);
      for (const w of waves) w.t += dt;
      waves = waves.filter((w) => w.t < w.life);
      // telegraphs that hit when they run out (boss rain and lanes)
      for (const t of teles) {
        t.t += dt;
        if (t.dmg && !t.done && t.t >= t.life) {
          t.done = true;
          if (t.kind === "circle") { burst(t.x, t.y, 14, ["#ffd1dc", "#ffffff"], 160, 0.5, 4); if (P.downT <= 0 && Math.hypot((P.x - t.x), (P.y - t.y) / 0.62) < t.r) hurtPlayer(t.dmg, t.x, t.y); }
          else {
            const w = t.wide ? 35 : 17, px = P.x - t.x, py = P.y - t.y, along = px * t.dx + py * t.dy, across = Math.abs(-px * t.dy + py * t.dx);
            for (let i = 0; i < 6; i++) { const k = i / 5; burst(t.x + t.dx * t.len * k, t.y + t.dy * t.len * k, 3, ["#ffd1dc", "#ffffff"], 100, 0.4, 3); }
            if (P.downT <= 0 && along > 0 && along < t.len && across < w + 6) hurtPlayer(t.dmg, P.x - t.dy * 20, P.y + t.dx * 20);
          }
        }
      }
      teles = teles.filter((t) => t.t < t.life + (t.dmg ? 0.05 : 0));
      for (const p of portals) p.t += dt;
      portals = portals.filter((p) => p.t < p.life);
    }

    // ---------- the explorer ----------
    function hurtPlayer(dmg, fromX, fromY) {
      if (P.hurtT > 0 || P.dodgeT > 0 || P.downT > 0 || missionDone) return false;
      if (P.bubble) { P.bubble = false; P.bubbleCd = 18; P.hurtT = 0.6; S.sfx("shieldHit"); burst(P.x, P.y - 30, 16, ["#e6dcff", "#ffffff"], 160, 0.5, 4); addText(P.x, P.y - 70, "🫧", "#c7a6ff", 18); return true; }
      const real = Math.max(1, Math.round(dmg * D.dmg * (1 - st.reduce)));
      P.hp -= real; P.hurtT = 0.75; P.flashT = 0.15;
      const l = Math.hypot(P.x - fromX, P.y - fromY) || 1;
      Wd.move(P, (P.x - fromX) / l * 22, (P.y - fromY) / l * 22, PR);
      S.sfx("hurt"); shake(5);
      addText(P.x, P.y - 70, "-" + real, "#ff7aa2", 16);
      if (P.hp <= 0) {
        P.hp = 0; stats.downs++; S.sfx("down");
        if (coop && [...others.values()].some((o) => !o.down && !o.done)) { P.downT = 12; P.waitDown = 1; P.reviveK = 0; say("{heart} Down! A friend can [E] revive you", 3); }
        else { P.downT = 2.2; P.waitDown = 0; say("{heart} Oof! Back to the last safe spot", 2.2); }
      }
      return true;
    }
    function swing() {
      if (P.swingCd > 0 || P.dodgeT > 0) return;
      const tgt = nearestEnemy(130, null);
      if (tgt) faceToward(tgt.x - P.x, (tgt.y - (tgt.boss ? 30 : 0)) - P.y);
      P.combo = P.comboT > 0 ? (P.combo % 3) + 1 : 1;
      P.comboT = 0.7;
      const third = P.combo === 3;
      P.swingCd = (third ? 0.5 : 0.3) * st.meleeSpeed;
      P.swSeq = (P.swSeq || 0) + 1;
      P.swingT = 0.2; P.swingAng = Math.atan2(P.fy, P.fx); P.swingArc = st.meleeArc * (third ? 1.15 : 1); P.swingBig = third;
      S.sfx(third ? "swing3" : "swing");
      const range = third ? 80 : 70, dmg = st.melee * (third ? 1.6 : 1);
      for (const bu of Wd.bushes) if (bu.berries > 0 && Math.hypot(bu.x - P.x, bu.y - P.y) < range + 22) shakeBush(bu);
      if (isClient) { act("sw", Math.round(P.x), Math.round(P.y), +P.swingAng.toFixed(2), +P.swingArc.toFixed(2), Math.round(dmg), range, third ? 1 : 0); return; }
      const hits = swingHits(P.x, P.y, P.swingAng, P.swingArc, dmg, range, third);
      if (hits) { hitStop = third ? 0.07 : 0.04; shake(third ? 4 : 2); }
    }
    function swingHits(x, y, ang, arc, dmg, range, third) {
      let hits = 0;
      for (const e of foes()) {
        if (!targetable(e)) continue;
        const ex = e.x - x, ey = (e.boss ? e.y - 20 : e.y) - y, d = Math.hypot(ex, ey) - (e.boss ? 46 : e.r);
        if (d > range) continue;
        let da = Math.atan2(ey, ex) - ang; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) > arc / 2 && d > 12) continue;
        if (damageEnemy(e, dmg, x, y, third ? 300 : 150, third ? "big" : "hit", "melee")) hits++;
      }
      return hits;
    }
    function shoot() {
      if (P.charges <= 0 || P.dodgeT > 0 || P.shotT > 0) return;
      P.charges--; P.regenT = 0.45; P.shotT = 0.16;
      let ux = P.fx, uy = P.fy;
      const tgt = aimTarget();
      if (tgt) {
        const tx = tgt.x - P.x, ty = aimY(tgt) - (P.y - 34), l = Math.hypot(tx, ty) || 1; ux = tx / l; uy = ty / l;
        if (!P.moving) faceToward(tx, ty);
      }
      fireBolts(P.x, P.y, ux, uy, tgt, st.ranged, st.pierce, st.twin, isClient);
      if (isClient) act("sh", Math.round(P.x), Math.round(P.y), +ux.toFixed(3), +uy.toFixed(3), tgt ? tgt.id : -1, Math.round(st.ranged), st.pierce, st.twin ? 1 : 0);
      S.sfx("shoot");
    }
    function fireBolts(x, y, ux, uy, tgt, dmg, pierce, twin, ghost, remote) {
      const mk = (ax) => { const c = Math.cos(ax), s = Math.sin(ax); const vx = ux * c - uy * s, vy = ux * s + uy * c; bolts.push({ x: x + vx * 20, y: y - 34 + vy * 20, vx: vx * 640, vy: vy * 640, r: 6, t: 0, life: 0.95, hit: [], tgt, dmg, pierce, ghost, remote }); };
      if (twin) { mk(-0.08); mk(0.08); } else mk(0);
    }
    function dodge() {
      if (P.dodgeCd > 0 || P.dodgeT > 0) return;
      let dx = P.mx, dy = P.my;
      if (!dx && !dy) { dx = P.fx; dy = P.fy; }
      const l = Math.hypot(dx, dy) || 1;
      P.dvx = dx / l * 540; P.dvy = dy / l * 540; P.dodgeT = 0.28; P.dodgeCd = st.rollCd; P.hurtT = Math.max(P.hurtT, 0.05);
      S.sfx("dodge");
      burst(P.x, P.y - 4, 8, ["#ffffff", "#f2e2c0"], 90, 0.4, 3);
    }
    // Gadgets: 1 Gravity Well (pulls together) · 2 Gust Burst (pushes away, blocks shots) · 3 Frost Bloom (freezes)
    function gadget(id) {
      const g = GADGETS.find((x) => x.id === id);
      if (!g || P.cds[id] > 0 || P.downT > 0 || P.dodgeT > 0) return;
      P.cds[id] = g.cd;
      let x = P.x + P.fx * 150, y = P.y + P.fy * 150;
      if (id !== "gust") { const tgt = nearestEnemy(300, 1.2); if (tgt && !tgt.boss) { x = tgt.x; y = tgt.y; } }
      const ang = Math.atan2(P.fy, P.fx);
      gadgetFx(id, id === "gust" ? P.x : x, id === "gust" ? P.y : y, ang, false);
      if (isClient) act("gd", id, Math.round(id === "gust" ? P.x : x), Math.round(id === "gust" ? P.y : y), +ang.toFixed(2), Math.round(st.ranged));
      else gadgetHit(id, id === "gust" ? P.x : x, id === "gust" ? P.y : y, ang, st.ranged);
    }
    // what everyone sees
    function gadgetFx(id, x, y, ang, ghost) {
      if (id === "well") { wells.push({ x, y, r: 170, t: 0, life: 3.2, tick: 0.2, dmg: 4 + st.ranged * 0.2, ghost }); S.sfx("gadget"); burst(x, y, 18, ["#cdb6ec", "#bff7f0", "#ffffff"], 180, 0.6, 4); }
      else if (id === "gust") { waves.push({ kind: "gust", x, y, ang, t: 0, life: 0.45 }); S.sfx("gust"); for (let i = 0; i < 14; i++) { const a = ang + rnd(-0.8, 0.8), v = rnd(200, 420); parts.push({ x: x + Math.cos(a) * 20, y: y - 20 + Math.sin(a) * 20, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: 0.45, size: 3, c: "#e6f6ff" }); } }
      else if (id === "frost") { waves.push({ kind: "frost", x, y, t: 0, life: 0.7 }); S.sfx("frost"); burst(x, y - 10, 24, ["#d6f1ff", "#ffffff", "#a9dcf6"], 200, 0.7, 4); }
      shake(2);
    }
    // what actually happens (only on the host, or in solo)
    function gadgetHit(id, x, y, ang, power) {
      if (id === "well") {
        if (wells.length) { const w = wells[wells.length - 1]; if (w.x === x && w.y === y) w.dmg = 4 + power * 0.2; }
        for (const e of foes()) if (targetable(e) && Math.hypot(e.x - x, e.y - y) < 170) { damageEnemy(e, 3, x, y, 0, "hit", "well"); e.wellT = 0.6; }
      } else if (id === "gust") {
        for (const e of foes()) {
          if (!targetable(e)) continue;
          const dx = e.x - x, dy = e.y - y, d = Math.hypot(dx, dy);
          if (d > 240) continue;
          let da = Math.atan2(dy, dx) - ang; da = Math.atan2(Math.sin(da), Math.cos(da));
          if (Math.abs(da) > 0.95 && d > 30) continue;
          damageEnemy(e, 6 + power * 0.3, x, y, e.boss ? 0 : 340, "hit", "gust"); e.gustT = 1.2;
        }
        // blows away shots coming at you
        for (const o of orbs) { const dx = o.x - x, dy = o.y + 24 - y, d = Math.hypot(dx, dy); let da = Math.atan2(dy, dx) - ang; da = Math.atan2(Math.sin(da), Math.cos(da)); if (d < 260 && Math.abs(da) < 1.1) { o.dead = true; burst(o.x, o.y, 4, ["#ffffff"], 80, 0.3, 2); } }
        if (role === "host") emit("clearorbs", Math.round(x), Math.round(y), +ang.toFixed(2));
      } else if (id === "frost") {
        for (const e of foes()) if (targetable(e) && Math.hypot(e.x - x, e.y - y) < 150) {
          damageEnemy(e, 5 + power * 0.15, x, y, 0, "hit", "frost");
          if (e.boss) e.slowT = 2.2; else { e.frozenT = 2.4; e.state = e.state === "charge" || e.state === "lunge" ? "idle" : e.state; }
        }
      }
    }
    function shakeBush(bu) {
      if (bu.berries <= 0) return;
      bu.berries = 0; bu.kind = "bushBare"; bu.shakeT = 0.4;
      dropBerry(bu.x + rnd(-20, 20), bu.y + 30);
      burst(bu.x, bu.y - 20, 8, ["#a6d67f", "#ff8fa8"], 100, 0.5, 3);
    }
    function dropBerry(x, y) { pickups.push({ kind: "berry", x, y, t: 0, vy: -120, z: 0 }); }
    function dropItem(x, y, item) { pickups.push({ kind: "item", item, x, y, t: 0, vy: -220, z: 0 }); S.sfx("loot" + item.rarity); }
    function dropTreasure(x, y, tr) { if (!tr) return; pickups.push({ kind: "treasure", tr, x, y, t: 0, vy: -220, z: 0 }); S.sfx("loot" + tr.rarity); }
    function downedFriend() { for (const o of others.values()) if (o.down && Math.hypot(o.x - P.x, o.y - P.y) < 80) return o; return null; }
    function interactTarget() {
      if (shipLand && shipLand.landed && Math.hypot(P.x - shipLand.x, P.y - (shipLand.y + 40)) < 170) return { kind: "ship", label: "{ship} Fly home" };
      const df = coop && downedFriend(); if (df) return { kind: "revive", o: df, label: "{heart} Revive" };
      if (boss && boss.shield) for (let i = 0; i < pedestals.length; i++) { const p = pedestals[i]; if (!p.done && Math.hypot(P.x - p.x, P.y - p.y) < 80) return { kind: "lock", i, label: "{lock} Unlock" }; }
      if (friendSpot && !friendSpot.joined && Math.hypot(P.x - friendSpot.x, P.y - friendSpot.y) < 80) return { kind: "friend", label: "{friend} Make friends" };
      if (!Wd.beacon.lit && Math.hypot(P.x - Wd.beacon.x, P.y - Wd.beacon.y) < 90) return { kind: "beacon", label: "{beacon} Light" };
      for (const c of Wd.crates) if (!c.open && Math.hypot(P.x - c.x, P.y - c.y) < 70) return { kind: "crate", c, label: "{crate} Open" };
      return null;
    }
    function interact() {
      const it = interactTarget();
      if (!it) return;
      if (it.kind === "crate") {
        it.c.open = true; stats.crates++; S.sfx("crate");
        burst(it.c.x, it.c.y - 20, 12, ["#f1dcbc", "#ffffff", "#5ff0e0"], 160, 0.5, 4);
        const tr = Math.random() < 0.45 && opts.rollTreasure ? opts.rollTreasure({}) : null;
        if (tr) dropTreasure(it.c.x, it.c.y + 20, tr); else dropItem(it.c.x, it.c.y + 20, L.make({ level: LV, minRarity: Math.random() < 0.5 ? 1 : 0 }));
      } else if (it.kind === "beacon") {
        if (isClient) act("bc");
        lightBeacon();
      } else if (it.kind === "lock") openMath("lock", it.i);
      else if (it.kind === "friend") openMath("friend");
      else if (it.kind === "ship") finishMission();
    }
    function lightBeacon() {
      if (Wd.beacon.lit) return;
      Wd.beacon.lit = true; respawn = { x: Wd.beacon.x - 70, y: Wd.beacon.y + 60 };
      S.sfx("beacon"); burst(Wd.beacon.x, Wd.beacon.y - 88, 30, ["#ffe08a", "#ffffff", "#5ff0e0"], 220, 0.9, 4);
      P.hp = st.maxHp;
      say(coop ? "{beacon} Beacon lit! New safe spot" : "{beacon} Beacon lit! Saved", 3, "good");
      setObjective();
      if (hooks.onCheckpoint && !coop) hooks.onCheckpoint(snapshot("cp1"));
      if (role === "host") emit("beacon");
    }
    function openMath(why, idx) {
      if (mathOpen) return;
      mathOpen = true; keys.clear();
      S.duck(true);
      if (hooks.onMath) hooks.onMath(true);
      const friend = why === "friend";
      MML.strandedMath.open({
        tier: opts.tier || 1,
        title: friend ? "Make friends" : "Shield lock",
        sub: friend ? "Answer to earn its trust. No rush." : coop ? "Your lock. The fight waits for you." : "Solve it to break the shield. The fight waits.",
        pic: friend ? { kind: "companion", id: friendSpot.id } : { kind: "mini", id: "lock" },
        onDone(res) {
          mathOpen = false; S.duck(false); keys.clear();
          stats.mathWrong += res.wrong || 0;
          if (hooks.onMath) hooks.onMath(false, res);
          if (res.solved) {
            stats.mathRight++;
            if (friend) befriend();
            else if (boss && boss.shield) lockSolved(idx, P.id);
          }
          last = performance.now();
        },
      });
    }
    function lockSolved(idx, who) {
      const p = pedestals[idx];
      if (!p || p.done) { const free = pedestals.find((q) => !q.done); if (!free) return; return lockSolved(pedestals.indexOf(free), who); }
      if (isClient) { act("lk", idx); p.done = true; burst(p.x, p.y - 60, 16, ["#bff7f0", "#ffffff"], 160, 0.6, 4); S.sfx("correct"); return; }
      p.done = true; p.who = who; S.sfx("correct"); burst(p.x, p.y - 60, 16, ["#bff7f0", "#ffffff"], 160, 0.6, 4);
      if (pedestals.every((q) => q.done)) breakShield();
      else say("{lock} " + pedestals.filter((q) => q.done).length + " / " + pedestals.length + " locks open", 2.5, "", true);
    }
    function befriend() {
      friendSpot.joined = true; stats.friend = friendSpot.id;
      S.sfx("friend"); burst(friendSpot.x, friendSpot.y - 20, 30, ["#ffe08a", "#ffffff", "#ffd1e0", "#c9f2d9"], 200, 0.9, 4);
      const c = MML.strandedPlanets.COMPANION[friendSpot.id];
      say("{friend} " + c.name + " joined you!", 3.5, "good");
      if (hooks.onFriend) hooks.onFriend(friendSpot.id);
    }
    function finishMission() {
      if (missionDone) return;
      missionDone = true;
      S.sfx("engine");
      if (hooks.onComplete) hooks.onComplete(summary());
    }
    function summary() {
      return { planet: PL.id, time: Math.round(time), kills: stats.kills, downs: stats.downs, loot: stats.loot.slice(), treasures: stats.treasures.slice(), mathRight: stats.mathRight, mathWrong: stats.mathWrong, crates: stats.crates, combos: stats.combos, friend: stats.friend, difficulty: opts.difficulty, coop };
    }
    function snapshot(cp) {
      return {
        mission: PL.id, cp: cp || (Wd.beacon.lit ? "cp1" : "start"),
        cleared: Object.keys(zoneState).filter((id) => zoneState[id].status === "cleared"),
        crates: Wd.crates.filter((c) => c.open).map((c) => c.id),
        bushes: Wd.bushes.filter((b) => b.berries <= 0).map((b) => b.id),
        time: Math.round(time), kills: stats.kills, downs: stats.downs, mathRight: stats.mathRight, mathWrong: stats.mathWrong, crateCount: stats.crates, combos: stats.combos,
        at: Date.now(),
      };
    }

    // ---------- pickups ----------
    function updatePickups(dt) {
      const pull = comp && comp.id === "bumble" ? 230 : 70;
      for (const p of pickups) {
        p.t += dt;
        if (p.vy < 400 || p.z > 0) { p.z = Math.max(0, p.z - p.vy * dt); p.vy += 900 * dt; if (p.z <= 0 && p.vy > 0) { p.z = 0; p.vy = p.vy > 200 ? -p.vy * 0.35 : 400; } }
        if (P.downT > 0 || p.t < 0.45) continue;
        const d = Math.hypot(P.x - p.x, P.y - p.y);
        if (d < pull && p.kind !== "core") { p.x += (P.x - p.x) * Math.min(1, dt * 8); p.y += (P.y - p.y) * Math.min(1, dt * 8); }
        if (d < 28 || (p.kind === "core" && d < 50)) {
          p.dead = true;
          if (p.kind === "berry") {
            const heal = Math.round(D.berry * st.berry);
            P.hp = Math.min(st.maxHp, P.hp + heal); S.sfx("heal"); addText(P.x, P.y - 70, "+" + heal, "#5fcf8f", 16);
            burst(P.x, P.y - 30, 10, ["#ff8fa8", "#ffffff", "#c9f2d9"], 100, 0.5, 3);
          } else if (p.kind === "item") {
            stats.loot.push(p.item);
            burst(P.x, P.y - 30, 12 + p.item.rarity * 8, [A.RARITY[p.item.rarity].color, "#ffffff"], 140, 0.6, 3);
            if (hooks.onLoot) hooks.onLoot(p.item);
          } else if (p.kind === "treasure") {
            stats.treasures.push(p.tr);
            burst(P.x, P.y - 30, 12 + p.tr.rarity * 8, [A.RARITY[p.tr.rarity].color, "#ffffff"], 140, 0.6, 3);
            if (hooks.onTreasure) hooks.onTreasure(p.tr);
          } else if (p.kind === "core") {
            coreTaken = true; S.sfx("part");
            burst(P.x, P.y - 40, 50, ["#ffe08a", "#ffffff", "#ffd1e0"], 260, 1.2, 5, 1);
            say("{star} " + partName + " found! Your ship is coming…", 4, "good");
            setObjective();
            setTimeout(() => { if (!stopped) shipLand = { x: Wd.N.boss.x, y: Wd.N.boss.y - 20, t: 0, landed: false }; }, 1800);
            if (hooks.onCheckpoint && !coop) hooks.onCheckpoint(snapshot("boss"));
          }
        }
      }
      pickups = pickups.filter((p) => !p.dead);
    }

    // ---------- zones, gates and the intro ----------
    function updateZones(dt) {
      const intro = PL.intro || [];
      if (tutorial < intro.length) {
        tutorialT -= dt;
        if (tutorialT <= 0) { say(intro[tutorial], 3.6); tutorialT = 3.7; tutorial++; }
      }
      const near = (z) => chasers().some((p) => Math.hypot(p.x - z.n.x, p.y - z.n.y) < z.n.r * 0.78);
      for (const z of Wd.zones) {
        const s = zoneState[z.id];
        if (s.status === "idle" && near(z)) {
          s.status = "active"; s.wave = -1; s.waitT = 0.5;
          say(z.hint, 4.2, "", true);
          tutorial = 99;
        }
        if (s.status !== "active") continue;
        if (enemies.some((e) => e.alive && e.zone === z.id)) continue;
        s.waitT -= dt;
        if (s.waitT > 0) continue;
        if (s.wave + 1 < z.waves.length) { s.wave++; spawnWave(z, s.wave); s.waitT = 1.2; if (z.waveHints && z.waveHints[s.wave]) say(z.waveHints[s.wave], 4.2, "", true); }
        else {
          s.status = "cleared";
          openGate(z.gate);
          say(z.id === "z4" ? "{gate} The way to " + BDEF.name + " is open!" : "{gate} Cleared! The gate is open", 3, "good", true);
          setObjective();
        }
      }
      const bn = Wd.N.boss;
      if (!boss && zoneState.z4.status === "cleared" && !coreTaken && chasers().some((p) => Math.hypot(p.x - bn.x, p.y - bn.y) < bn.r * 0.72)) startBoss();
    }
    function openGate(id) {
      const g = Wd.gates.find((gg) => gg.id === id);
      if (g && !g.open) { g.open = true; S.sfx("gate"); burst((g.ax + g.bx) / 2, (g.ay + g.by) / 2 - 20, 24, ["#5ff0e0", "#ffffff"], 200, 0.8, 4); }
    }

    // ---------- co-op: what the host does with friends' attacks, and what clients do with the host's world ----------
    function netPlayers(list) {
      const seen = new Set();
      for (const s of list || []) {
        if (!s || s.id === P.id) continue;
        seen.add(s.id);
        let o = others.get(s.id);
        if (!o) { o = { id: s.id, x: s.x, y: s.y, walk: 0, t: 0, swingT: 0 }; others.set(s.id, o); }
        Object.assign(o, { tx: s.x, ty: s.y, face: FACES[s.f] || "down", moving: !!s.m, hp: s.hp, maxHp: s.mh, down: !!s.d, done: !!s.dn, name: s.name, look: s.look, colors: s.colors, rv: s.rv || "", comp: s.cp || null });
        if (s.sw && s.sw !== o.sw) { o.sw = s.sw; o.swingT = 0.2; o.swingAng = (s.sa || 0); o.swingArc = 1.6; }
        if (role === "host") {
          const last = seenActs[s.id] || 0;
          for (const a of s.a || []) if (a[0] > last) { seenActs[s.id] = Math.max(seenActs[s.id] || 0, a[0]); hostAction(o, a); }
        }
      }
      for (const id of [...others.keys()]) if (!seen.has(id)) others.delete(id);
    }
    function hostAction(o, a) {
      const k = a[1];
      if (k === "sw") { swingHits(a[2], a[3], a[4], a[5], a[6], a[7], !!a[8]); }
      else if (k === "sh") { const tgt = a[6] === 0 ? boss : enemies.find((e) => e.id === a[6]) || null; fireBolts(a[2], a[3], a[4], a[5], tgt, a[7], a[8], !!a[9], false, true); }
      else if (k === "gd") { gadgetFx(a[2], a[3], a[4], a[5], false); gadgetHit(a[2], a[3], a[4], a[5], a[6]); emit("gd", a[2], a[3], a[4], a[5], o.id); }
      else if (k === "bc") lightBeacon();
      else if (k === "lk") lockSolved(a[2], o.id);
      else if (k === "fin" && finisher) finisher.presses[o.id] = time;
      else if (k === "pz") { const e = a[2] === 0 ? boss : enemies.find((q) => q.id === a[2]); if (e && e.alive) damageEnemy(e, a[3], a[4], a[5], 40, "hit", "pet"); }
    }
    function netTick() {
      const out = {
        x: Math.round(P.x), y: Math.round(P.y), f: Math.max(0, FACES.indexOf(P.face)), m: P.moving ? 1 : 0, hp: Math.ceil(P.hp), mh: Math.round(st.maxHp),
        d: P.downT > 0 && P.waitDown ? 1 : 0, dn: missionDone ? 1 : 0, sw: P.swSeq || 0, sa: +P.swingAng.toFixed(2), rv: P.reviving || "", cp: comp ? comp.id : null,
        a: myActs.slice(-24),
      };
      while (myActs.length > 40) myActs.shift();
      return out;
    }
    function netSnapshot() {
      const e = enemies.filter((x) => x.alive).slice(0, 40).map((x) => [x.id, TYPES.indexOf(x.type), Math.round(x.x), Math.round(x.y), Math.ceil(x.hp), Math.round(x.maxHp),
        (x.state === "charge" || x.state === "windup" || x.state === "swell" || x.state === "pinch" ? 1 : 0) | (x.state === "hop" ? 2 : 0) | (x.stunT > 0 ? 4 : 0) | (x.frozenT > 0 ? 8 : 0) | (x.hidden ? 16 : 0) | (x.spawnT > 0 ? 32 : 0) | (x.state === "shimmer" ? 64 : 0) | (x.dirx < 0 ? 128 : 0) | (x.state === "lunge" ? 256 : 0) | (x.comboT > 0 ? 512 : 0),
        Math.round(x.fa * 100) / 100, x.hue]);
      const b = boss ? [Math.round(boss.x), Math.round(boss.y), Math.ceil(boss.hp), Math.round(boss.maxHp), (boss.shield ? 1 : 0) | (boss.stunT > 0 ? 2 : 0) | (boss.state === "intro" ? 4 : 0) | (boss.state === "dash" ? 8 : 0) | (boss.alive ? 16 : 0) | (boss.shieldDone ? 32 : 0), Math.round(boss.arm * 100)] : 0;
      return {
        t: +time.toFixed(2), e, b,
        z: Wd.zones.map((z) => zoneState[z.id].status[0]).join(""),
        g: Wd.gates.map((g) => (g.open ? 1 : 0)).join(""),
        bl: Wd.beacon.lit ? 1 : 0,
        pd: pedestals.map((p) => [Math.round(p.x), Math.round(p.y), p.done ? 1 : 0]),
        ev: evlog.map((x) => [x.s, ...x.d]),
      };
    }
    function netApplySnapshot(s) {
      if (!s || !isClient) return;
      const ids = new Set();
      for (const r of s.e || []) {
        const [id, ti, x, y, hp, mh, fl, fa, hue] = r; ids.add(id);
        let e = enemies.find((q) => q.id === id);
        const type = TYPES[ti] || "bloblet";
        if (!e) { e = spawnEnemy(type, x, y, null, { id, hue: hue || 0 }); e.spawnT = fl & 32 ? 0.5 : 0; if (!(fl & 32)) portals.pop(); }
        e.tx = x; e.ty = y; if (hp < e.hp) { e.flash = 0.12; } e.hp = hp; e.maxHp = mh;
        e.state = fl & 256 ? "lunge" : fl & 64 ? "shimmer" : fl & 2 ? "hop" : fl & 1 ? (type === "rollbot" ? "windup" : type === "puffcap" ? "swell" : type === "snapper" ? "pinch" : "charge") : "idle";
        if (type === "rollbot" && fl & 1 && Math.hypot(x - e.x, y - e.y) > 30) e.state = "charge";
        e.stunT = fl & 4 ? 0.2 : 0; e.frozenT = fl & 8 ? 0.2 : 0; e.hidden = !!(fl & 16); e.dirx = fl & 128 ? -1 : 1; e.fa = fa || 0; e.comboT = fl & 512 ? 0.3 : 0;
        e.alpha = e.state === "shimmer" ? 0.5 : 1;
      }
      for (const e of enemies) if (!ids.has(e.id) && e.alive) e.alive = false;
      if (s.b) {
        const [x, y, hp, mh, fl, arm] = s.b;
        if (!boss) { boss = { boss: true, id: 0, type: "boss", x, y, r: 52, hp, maxHp: mh, alive: true, t: 0, flash: 0, squash: 0, spawnT: 0, state: "walk", arm: 0, shield: false, stunT: 0, frozenT: 0, wellT: 0, gustT: 0, comboT: 0, phase: 1 }; respawn = { x: Wd.N.boss.x + 40, y: Wd.N.boss.y + 190 }; setObjective(); }
        boss.tx = x; boss.ty = y; if (hp < boss.hp) boss.flash = 0.12; boss.hp = hp; boss.maxHp = mh; boss.shield = !!(fl & 1); boss.stunT = fl & 2 ? 0.2 : 0;
        boss.state = fl & 4 ? "intro" : fl & 8 ? "dash" : "walk"; boss.arm = (arm || 0) / 100; boss.shieldDone = !!(fl & 32);
        if (!(fl & 16) && boss.alive) boss.alive = false;
      }
      const z = s.z || ""; Wd.zones.forEach((zz, i) => { const c = z[i]; zoneState[zz.id].status = c === "c" ? "cleared" : c === "a" ? "active" : "idle"; });
      (s.g || "").split("").forEach((c, i) => { if (c === "1") openGate(Wd.gates[i].id); });
      if (s.bl && !Wd.beacon.lit) lightBeacon();
      const pd = s.pd || [];
      if (boss && boss.shield) pedestals = pd.map((p, i) => Object.assign(pedestals[i] || { t: 0 }, { x: p[0], y: p[1], done: !!(p[2] || (pedestals[i] && pedestals[i].done)) }));
      else pedestals = [];
      for (const ev of s.ev || []) if (ev[0] > seenEv) { seenEv = ev[0]; clientEvent(ev.slice(1)); }
      setObjective();
    }
    function clientEvent(d) {
      const k = d[0];
      if (k === "orb") orbs.push({ x: d[1], y: d[2], vx: d[3], vy: d[4], r: d[6] === "bubble" ? 16 : 9, dmg: d[5], t: 0, life: d[6] === "bubble" ? 6 : 4, kind: d[6] || "" });
      else if (k === "tele") teles.push({ kind: d[1], x: d[2], y: d[3], r: d[4], dx: d[5], dy: d[6], len: d[7], wide: !!d[8], life: d[9], dmg: d[10], strong: !!d[11], t: 0 });
      else if (k === "ring") rings.push({ kind: d[1], x: d[2], y: d[3], r: d[4], max: d[5], life: d[6], dmg: d[7], col: d[8], t: 0, hit: false });
      else if (k === "say") say(d[1], d[2], d[3]);
      else if (k === "kill") { const e = enemies.find((q) => q.id === d[1]); if (e) e.alive = false; stats.kills++; S.sfx("pop"); burst(d[2], d[3] - 12, 16, ["#ffffff", "#ffe08a", "#c9f2d9", "#ffd1e0", "#cdb6ec"], 200, 0.7, 4); dropFor(d[2], d[3], TYPES[d[4]] || "bloblet"); }
      else if (k === "hit") { const e = d[1] === 0 ? boss : enemies.find((q) => q.id === d[1]); if (e) { e.flash = 0.12; addText(e.x + rnd(-8, 8), e.y - (e.boss ? 120 : 40), String(d[2]), d[3] ? "#ff7aa2" : "#ffffff", d[3] ? 19 : 15); } }
      else if (k === "combo") { stats.combos++; S.sfx("combo"); addText(d[1], d[2] - (d[3] ? 140 : 56), "COMBO! x2", "#ffd36b", 20); burst(d[1], d[2] - 20, 18, ["#ffd36b", "#ffffff", "#ff9fc6"], 200, 0.6, 4); }
      else if (k === "gd") { if (d[5] !== P.id) gadgetFx(d[1], d[2], d[3], d[4], true); }
      else if (k === "clearorbs") { for (const o of orbs) { const dx = o.x - d[1], dy = o.y + 24 - d[2], dd = Math.hypot(dx, dy); let da = Math.atan2(dy, dx) - d[3]; da = Math.atan2(Math.sin(da), Math.cos(da)); if (dd < 260 && Math.abs(da) < 1.1) o.dead = true; } }
      else if (k === "shieldbreak") { if (boss) { boss.shield = false; boss.stunT = 5; } pedestals = []; S.sfx("shieldBreak"); shake(8); if (boss) burst(boss.x, boss.y - 60, 40, ["#bff7f0", "#ffffff", "#5ff0e0", "#ffe08a"], 320, 0.9, 5); }
      else if (k === "bossdown") { if (boss) boss.alive = false; S.sfx("bossDown"); shake(12); orbs = []; teles = []; finisher = null; burst(d[1], d[2] - 60, 70, ["#ffffff", "#ffe08a", "#ffd1e0", "#bff7f0"], 380, 1.4, 6, 1); bossLoot(d[1], d[2]); }
      else if (k === "beacon") lightBeacon();
      else if (k === "finready") finisher = { t: d[1], presses: {} };
      else if (k === "finisher") { finisher = null; S.sfx("shieldBreak"); shake(12); if (boss) burst(boss.x, boss.y - 60, 60, ["#ffd36b", "#ffffff", "#ff9fc6", "#bff7f0"], 360, 1, 6); addText(boss ? boss.x : P.x, (boss ? boss.y : P.y) - 150, "TEAM FINISHER!", "#ffd36b", 24); }
    }
    function updateNetEnemies(dt) {
      const k = Math.min(1, dt * 10);
      for (const e of enemies) {
        e.t += dt; e.flash = Math.max(0, e.flash - dt); e.squash *= Math.pow(0.02, dt);
        if (e.spawnT > 0) e.spawnT -= dt;
        if (e.tx != null) { e.x += (e.tx - e.x) * k; e.y += (e.ty - e.y) * k; }
        if (e.type === "rollbot") e.roll += dt * (e.state === "charge" ? 12 : 2);
        contactDamage(e);
      }
      enemies = enemies.filter((e) => e.alive);
      if (boss && boss.alive) { boss.t += dt; boss.flash = Math.max(0, boss.flash - dt); if (boss.tx != null) { boss.x += (boss.tx - boss.x) * k; boss.y += (boss.ty - boss.y) * k; } bossContact(); }
    }
    function updateOthers(dt) {
      for (const o of others.values()) {
        o.t += dt; o.swingT = Math.max(0, o.swingT - dt);
        if (o.tx != null) { const k = Math.min(1, dt * 9); const dx = o.tx - o.x, dy = o.ty - o.y; o.x += dx * k; o.y += dy * k; if (o.moving) o.walk += dt * 4.5; }
      }
      // revives: a friend standing next to you and pressing E brings you back
      if (P.downT > 0 && P.waitDown) {
        const helpers = [...others.values()].filter((o) => o.rv === P.id && Math.hypot(o.x - P.x, o.y - P.y) < 100);
        if (helpers.length) { P.reviveK += dt * (0.8 + 0.4 * helpers.length); if (P.reviveK >= 1.2) revived(); }
        const everyone = [...others.values()].every((o) => o.down || o.done);
        if (everyone && P.downT > 2.2) P.downT = 2.2;
      }
      // you are reviving someone while you hold E next to them
      const df = P.downT <= 0 ? downedFriend() : null;
      P.reviving = df && keys.has("e") ? df.id : "";
    }
    function revived() {
      P.downT = 0; P.waitDown = 0; P.hp = Math.round(st.maxHp * 0.5); P.hurtT = 1.5; P.speedT = 3; P.reviveK = 0;
      S.sfx("revive"); burst(P.x, P.y - 30, 24, ["#ffffff", "#c9f2d9", "#ffe08a"], 180, 0.7, 4);
      say("{heart} Revive rush! Speed up!", 2.5, "good");
    }
    function updateFinisher(dt) {
      if (!finisher) return;
      finisher.t -= dt;
      if (role === "host") {
        const need = [...(P.downT > 0 ? [] : [P.id]), ...[...others.values()].filter((o) => !o.down && !o.done).map((o) => o.id)];
        const times = need.map((id) => finisher.presses[id]).filter((x) => x != null);
        if (times.length === need.length && Math.max(...times) - Math.min(...times) <= 1.2 && boss && boss.alive) {
          finisher = null;
          damageEnemy(boss, boss.maxHp * 0.3, boss.x, boss.y + 40, 0, "big", "fin");
          emit("finisher"); clientEvent(["finisher"]);
          return;
        }
      }
      if (finisher && finisher.t <= 0) finisher = null;
    }
    function pressFinisher() {
      if (!finisher || P.downT > 0) return;
      if (finisher.mine && time - finisher.mine < 1) return;
      finisher.mine = time; S.sfx("click"); burst(P.x, P.y - 50, 10, ["#ffd36b", "#ffffff"], 120, 0.4, 3);
      if (isClient) act("fin"); else finisher.presses[P.id] = time;
    }

    // ---------- companion ----------
    function updateCompanion(dt) {
      if (friendSpot) friendSpot.t += dt;
      if (!comp) return;
      comp.t += dt;
      const tx = P.x - P.fx * 34 - 16, ty = P.y - P.fy * 20 + 8, d = Math.hypot(tx - comp.x, ty - comp.y);
      comp.moving = d > 8;
      if (d > 500) { comp.x = tx; comp.y = ty; }
      else if (d > 6) { const k = Math.min(1, dt * 5); comp.x += (tx - comp.x) * k; comp.y += (ty - comp.y) * k; }
      if (P.downT > 0) return;
      comp.cd -= dt;
      if (comp.id === "wisp" && comp.cd <= 0) {
        const e = nearestEnemy(260, null, 1, 0, comp);
        if (e) {
          comp.cd = 2.4;
          parts.push({ x: comp.x, y: comp.y - 26, vx: 0, vy: 0, t: 0, life: 0.25, size: 6, c: "#bfe4f7" });
          zaps.push({ ax: comp.x, ay: comp.y - 26, bx: e.x, by: aimY(e), t: 0 });
          S.sfx("zap");
          if (isClient) act("pz", e.id, Math.round(5 + st.ranged * 0.3), Math.round(comp.x), Math.round(comp.y));
          else damageEnemy(e, 5 + st.ranged * 0.3, comp.x, comp.y, 40, "hit", "pet");
        } else comp.cd = 0.4;
      } else if (comp.id === "seedling" && comp.cd <= 0) {
        comp.cd = 5;
        if (P.hp < st.maxHp) { const h = Math.max(2, Math.round(st.maxHp * 0.04)); P.hp = Math.min(st.maxHp, P.hp + h); addText(P.x, P.y - 70, "+" + h, "#5fcf8f", 14); burst(comp.x, comp.y - 20, 6, ["#a6d67f", "#ffffff"], 80, 0.4, 3); }
      } else if (comp.id === "jelly") {
        P.bubbleCd = Math.max(0, P.bubbleCd - dt);
        if (!P.bubble && P.bubbleCd <= 0) { P.bubble = true; S.sfx("pickup"); }
      }
    }
    let zaps = [];

    // ---------- one step of the game ----------
    function update(dt) {
      time += dt;
      for (const k of ["hurtT", "flashT", "dodgeCd", "swingCd", "comboT", "swingT", "shotT", "slowT", "speedT"]) P[k] = Math.max(0, P[k] - dt);
      for (const g of GADGETS) P.cds[g.id] = Math.max(0, P.cds[g.id] - dt);
      if (P.charges < P.maxCharges) { P.regenT -= dt; if (P.regenT <= 0) { P.charges++; P.regenT = st.recharge; } }
      if (P.downT > 0) {
        P.downT -= dt;
        if (P.downT <= 0) { P.waitDown = 0; P.x = respawn.x; P.y = respawn.y; P.hp = st.maxHp; P.hurtT = 1.5; S.sfx("heal"); burst(P.x, P.y - 30, 20, ["#ffffff", "#c9f2d9", "#ffe08a"], 160, 0.7, 4); if (comp) { comp.x = P.x - 30; comp.y = P.y; } }
      } else if (!missionDone) {
        let mx = 0, my = 0;
        if (keys.has("a") || keys.has("arrowleft")) mx -= 1;
        if (keys.has("d") || keys.has("arrowright")) mx += 1;
        if (keys.has("w") || keys.has("arrowup")) my -= 1;
        if (keys.has("s") || keys.has("arrowdown")) my += 1;
        P.mx = mx; P.my = my;
        if (P.dodgeT > 0) {
          P.dodgeT -= dt;
          Wd.move(P, P.dvx * dt, P.dvy * dt, PR);
          if (Math.random() < 0.6) parts.push({ x: P.x + rnd(-6, 6), y: P.y - rnd(0, 6), vx: 0, vy: -20, t: 0, life: 0.35, size: 4, c: "#ffffff" });
        } else if (mx || my) {
          const l = Math.hypot(mx, my), sp = (P.speedT > 0 ? 255 : 205) * (P.swingT > 0 ? 0.55 : 1) * (P.slowT > 0 ? 0.6 : 1);
          if (P.swingT <= 0) faceToward(mx, my);
          Wd.move(P, mx / l * sp * dt, my / l * sp * dt, PR);
          P.moving = true; P.walk += dt * sp / 46;
        } else P.moving = false;
        if (keys.has("j")) swing();
        if (keys.has("k")) shoot();
      }
      if (isClient) updateNetEnemies(dt);
      else {
        for (const e of enemies) if (e.alive) { updateEnemy(e, dt); contactDamage(e); }
        enemies = enemies.filter((e) => e.alive);
        updateBoss(dt); bossContact();
        updateZones(dt);
      }
      if (isClient) { const intro = PL.intro || []; void intro; }
      updateShots(dt);
      updatePickups(dt);
      updateCompanion(dt);
      if (coop) { updateOthers(dt); updateFinisher(dt); }
      for (const g of Wd.gates) g.fade += ((g.open ? 1 : 0) - g.fade) * Math.min(1, dt * 4);
      if (shipLand && !shipLand.landed) {
        shipLand.t += dt;
        if (shipLand.t > 2.6) { shipLand.landed = true; S.sfx("bump"); shake(4); setObjective(); say("[E] {ship} Your ship landed! Fly home", 4, "good"); }
      }
      if (Wd.CREEK && PL.pal.amb !== "sky") { const cd = Wd.segDist(P.x, P.y, Wd.CREEK.x1, Wd.CREEK.y1, Wd.CREEK.x2, Wd.CREEK.y2); S.water(Math.max(PL.pal.amb === "sea" ? 0.45 : 0, 1 - cd / 600)); }
      for (const p of parts) {
        p.t += dt;
        if (p.swirl) { const a = Math.atan2(p.y - p.swirl.y, p.x - p.swirl.x) + dt * 4, r = Math.hypot(p.x - p.swirl.x, p.y - p.swirl.y) * (1 - dt * 1.5); p.x = p.swirl.x + Math.cos(a) * r; p.y = p.swirl.y + Math.sin(a) * r; }
        else { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(0.05, dt); p.vy = p.vy * Math.pow(0.05, dt) + (p.grav ? 500 * dt : 0); }
      }
      parts = parts.filter((p) => p.t < p.life);
      for (const z of zaps) z.t += dt; zaps = zaps.filter((z) => z.t < 0.18);
      for (const t of texts) t.t += dt;
      texts = texts.filter((t) => t.t < 0.9);
      if (banner) { banner.t += dt; if (banner.t > banner.life) banner = null; }
      prompt = P.downT > 0 || mathOpen ? null : interactTarget();
      for (const p of pedestals) p.t += dt;
      const tx = P.x - vw / 2, ty = P.y - 30 - vh / 2;
      cam.x += (tx - cam.x) * Math.min(1, dt * 6); cam.y += (ty - cam.y) * Math.min(1, dt * 6);
      cam.x = Math.max(-60, Math.min(Wd.W - vw + 60, cam.x)); cam.y = Math.max(-60, Math.min(Wd.H - vh + 60, cam.y));
      cam.shake *= Math.pow(0.004, dt);
    }

    /* =====================================================================
       Drawing
       ===================================================================== */
    function resize() {
      dpr = Math.min(window.devicePixelRatio || 1, 1.25);
      const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      scale = Math.max(canvas.height / VIEW_H, canvas.width / VIEW_W_MAX);
      vw = canvas.width / scale; vh = canvas.height / scale;
    }
    const groundScale = () => Math.min(2, scale);
    function drawShadow(x, y, rx, ry, a = 0.22) { ctx.fillStyle = `rgba(70,95,50,${a})`; A.ell(ctx, x, y, rx, ry); ctx.fill(); }
    function drawItemIcon(g, slot, rarity) {
      const col = A.RARITY[rarity].color;
      g.lineWidth = 1.4; g.strokeStyle = C.line;
      if (slot === "melee") { g.save(); g.rotate(-0.8); A.rr(g, -2.5, -15, 5, 20, 2); A.fillStroke(g, "#eafffb"); g.fillStyle = col; g.fillRect(-6, 4, 12, 3); A.rr(g, -1.8, 6, 3.6, 7, 1.5); A.fillStroke(g, C.pack, 1); g.restore(); }
      else if (slot === "ranged") { A.rr(g, -10, -6, 18, 9, 4); A.fillStroke(g, "#f3e6d2"); A.rr(g, -6, 1, 5, 8, 2); A.fillStroke(g, "#f3e6d2"); g.fillStyle = col; g.fillRect(-4, -4, 9, 3); A.ell(g, 9, -1.5, 2.5, 2.5); g.fillStyle = C.teal; g.fill(); }
      else { g.beginPath(); g.moveTo(-10, -10); g.lineTo(10, -10); g.lineTo(9, 6); g.quadraticCurveTo(0, 13, -9, 6); g.closePath(); A.fillStroke(g, "#fbead6"); g.fillStyle = col; g.fillRect(-9, -3, 18, 4); }
    }
    function drawTreasureIcon(g, tr) {
      g.lineWidth = 1.4; g.strokeStyle = C.line;
      if (tr.type === "dye") { g.beginPath(); g.moveTo(0, -12); g.quadraticCurveTo(10, 0, 8, 5); g.arc(0, 5, 8, 0, Math.PI); g.quadraticCurveTo(-10, 0, 0, -12); g.closePath(); A.fillStroke(g, tr.color || "#cdb6ec"); g.fillStyle = "rgba(255,255,255,0.6)"; A.ell(g, -3, 2, 2, 3); g.fill(); }
      else if (tr.type === "decor") { A.rr(g, -9, -6, 18, 14, 3); A.fillStroke(g, "#ffd6e0"); g.fillStyle = C.mint; g.fillRect(-2, -6, 4, 14); A.rr(g, -11, -10, 22, 6, 2); A.fillStroke(g, "#ffe8ef", 1.2); }
      else { g.beginPath(); g.moveTo(-8, -6); g.quadraticCurveTo(-10, 8, 0, 9); g.quadraticCurveTo(10, 8, 8, -6); g.closePath(); A.fillStroke(g, "#e8c99f"); g.strokeStyle = C.line; g.beginPath(); g.moveTo(-6, -7); g.lineTo(6, -7); g.stroke(); g.fillStyle = tr.color || "#ffd36b"; A.ell(g, 0, 1, 3, 3); g.fill(); }
    }
    function drawPickup(p) {
      const bob = Math.sin(p.t * 4) * 2, y = p.y - p.z - 12 + bob;
      drawShadow(p.x, p.y, 10, 4, 0.18);
      if (p.kind === "berry") { ctx.fillStyle = "#ff8fa8"; A.ell(ctx, p.x, y, 7, 7); ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 1.2; ctx.stroke(); ctx.fillStyle = "#8cc264"; A.ell(ctx, p.x + 2, y - 7, 4, 2, -0.5); ctx.fill(); ctx.fillStyle = "#fff"; A.ell(ctx, p.x - 2, y - 2, 1.8, 1.8); ctx.fill(); return; }
      if (p.kind === "core") {
        ctx.drawImage(glowSprite("core", "rgba(255,220,120,0.9)", true), p.x - 46, y - 52, 92, 92);
        ctx.save(); ctx.translate(p.x, y - 8); A.partIcon(ctx, PL.part, 18); ctx.restore();
        ctx.fillStyle = "rgba(255,240,200,0.5)"; ctx.fillRect(p.x - 3, y - 200, 6, 190);
        return;
      }
      const rarity = p.kind === "treasure" ? p.tr.rarity : p.item.rarity;
      const R = A.RARITY[rarity];
      const beamH = [36, 70, 110, 170][rarity];
      ctx.drawImage(glowSprite("beam" + rarity, R.glow), p.x - 7, y - beamH, 14, beamH);
      ctx.drawImage(glowSprite("dot" + rarity, R.glow, true), p.x - 24, y - 24, 48, 48);
      ctx.save(); ctx.translate(p.x, y);
      if (p.kind === "treasure") drawTreasureIcon(ctx, p.tr); else drawItemIcon(ctx, p.item.slot, p.item.rarity);
      ctx.restore();
      if (rarity >= 2 && Math.random() < 0.25 + rarity * 0.1 && parts.length < 240) parts.push({ x: p.x + rnd(-14, 14), y: y + rnd(-14, 8), vx: 0, vy: -30, t: 0, life: 0.6, size: 2.5, c: rarity === 3 ? "#ffe08a" : "#ffffff", star: true });
    }
    const dots = {}, words = new Map();
    function dotSprite(c, starry) {
      const key = c + (starry ? "*" : "");
      if (dots[key]) return dots[key];
      const cv = A.canvas(32, 32), g = cv.getContext("2d"); g.fillStyle = c;
      if (starry) A.star(g, 16, 16, 16, 6, 4); else A.ell(g, 16, 16, 15, 15);
      g.fill();
      return (dots[key] = cv);
    }
    function textSprite(text, color, size) {
      const key = text + "|" + color + "|" + size + "|" + scale;
      let c = words.get(key);
      if (c) return c;
      const px = Math.round(size * scale), m = A.canvas(4, 4).getContext("2d");
      m.font = `700 ${px}px Fredoka, Lexend, system-ui, sans-serif`;
      c = A.canvas(Math.ceil(m.measureText(text).width) + px * 0.6 + 6, Math.ceil(px * 1.5) + 4);
      const g = c.getContext("2d"); g.font = m.font; g.textAlign = "center"; g.textBaseline = "middle";
      g.lineWidth = 3.5 * scale; g.strokeStyle = "rgba(70,60,80,0.75)"; g.lineJoin = "round"; g.strokeText(text, c.width / 2, c.height / 2);
      g.fillStyle = color; g.fillText(text, c.width / 2, c.height / 2);
      words.set(key, c); if (words.size > 120) words.delete(words.keys().next().value);
      return c;
    }
    const orbImgs = {};
    function orbSprite(kind) {
      if (orbImgs[kind]) return orbImgs[kind];
      const big = kind === "bubble", R = big ? 24 : 16, c = A.canvas(R * 4, R * 4), g = c.getContext("2d");
      g.scale(2, 2); g.translate(R, R);
      if (kind === "snow") { g.strokeStyle = "#8fd0f0"; g.lineWidth = 3; g.lineCap = "round"; for (let i = 0; i < 3; i++) { g.rotate(Math.PI / 3); g.beginPath(); g.moveTo(-9, 0); g.lineTo(9, 0); g.stroke(); } }
      else if (kind === "petal") { A.ell(g, 0, 0, 10, 6); A.fillStroke(g, "#ffb3d1", 1.4); }
      else if (kind === "bubble") { g.fillStyle = "rgba(200,240,255,0.45)"; A.ell(g, 0, 0, 16, 16); g.fill(); g.strokeStyle = "rgba(120,200,230,0.9)"; g.lineWidth = 2; g.stroke(); g.fillStyle = "#fff"; A.ell(g, -5, -5, 3.5, 3.5); g.fill(); }
      else {
        const hue = kind.startsWith("rb") ? +kind.slice(2) * 60 : null;
        g.fillStyle = hue != null ? `hsla(${hue},90%,80%,0.35)` : "rgba(255,150,170,0.3)"; A.ell(g, 0, 0, 15, 15); g.fill();
        g.fillStyle = hue != null ? `hsl(${hue},90%,88%)` : "#ffd1dc"; A.ell(g, 0, 0, 9, 9); g.fill(); g.strokeStyle = hue != null ? "#c7a6ff" : "#f07c9a"; g.lineWidth = 2; g.stroke();
        g.fillStyle = "#fff"; A.ell(g, -3, -3, 2.5, 2.5); g.fill();
      }
      return (orbImgs[kind] = c);
    }
    const glows = {};
    function glowSprite(key, color, round) {
      if (glows[key]) return glows[key];
      const c = A.canvas(round ? 64 : 16, 64), g = c.getContext("2d");
      const gr = round ? g.createRadialGradient(32, 32, 2, 32, 32, 32) : g.createLinearGradient(0, 0, 0, 64);
      if (round) { gr.addColorStop(0, color); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); }
      else { gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(1, color); g.fillStyle = gr; A.rr(g, 0, 0, 16, 64, 8); g.fill(); }
      return (glows[key] = c);
    }
    function drawEnemy(e) {
      const sq = e.squash;
      if (e.spawnT > 0) return;
      if (e.type === "thornsprout") { ctx.save(); ctx.translate(e.x, e.y); const u = e.hidden ? 1 : e.state === "rise" ? 0.7 : 0; A.drawThornsprout(ctx, e.t, u); ctx.restore(); if (e.hidden) return; }
      else {
        drawShadow(e.x, e.y, e.r * 1.05, e.r * 0.38, e.fly ? 0.14 : 0.22);
        ctx.save(); ctx.translate(e.x, e.y);
        if (e.stunT > 0) ctx.rotate(Math.sin(time * 18) * 0.06);
        if (e.type === "bloblet") A.drawBloblet(ctx, e.t, e.hue, e.state === "hop" ? -0.3 : sq);
        else if (e.type === "puffling" || e.type === "minipuff") A.drawPuffling(ctx, e.t, e.state === "hop" ? -0.3 : sq, e.type === "minipuff");
        else if (e.type === "buzzbot") A.drawBuzzbot(ctx, e.t, e.state === "charge" ? 1 : 0);
        else if (e.type === "flurry") A.drawFlurry(ctx, e.t, e.state === "charge" ? 1 : 0);
        else if (e.type === "rollbot") A.drawRollbot(ctx, e.t, e.roll, e.state === "windup" ? 1 : 0, e.dirx);
        else if (e.type === "puffcap") A.drawPuffcap(ctx, e.t, e.state === "swell" ? Math.min(1, 1 - (e.st || 0) / (1.0 * D.tele)) : sq * 0.3);
        else if (e.type === "snapper") A.drawSnapper(ctx, e.t, e.dirx, e.state === "pinch" || e.state === "lunge");
        else if (e.type === "prismite") A.drawPrismite(ctx, e.t, e.state === "shimmer", e.alpha);
        if (e.flash > 0) { ctx.globalAlpha = e.flash / 0.12 * 0.55; ctx.fillStyle = "#ffffff"; A.ell(ctx, 0, e.fly ? -24 : -e.r * 0.9, e.r * 1.1, e.r * 1.05); ctx.fill(); ctx.globalAlpha = 1; }
        if (e.frozenT > 0) { ctx.globalAlpha = 0.5; ctx.fillStyle = "#cdeeff"; A.ell(ctx, 0, e.fly ? -24 : -e.r * 0.9, e.r * 1.25, e.r * 1.2); ctx.fill(); ctx.globalAlpha = 1; ctx.strokeStyle = "#8fd0f0"; ctx.lineWidth = 2; ctx.stroke(); }
        if (e.stunT > 0) { ctx.fillStyle = "#ffd36b"; for (let i = 0; i < 3; i++) { const a = time * 5 + i * TAU / 3; A.star(ctx, Math.cos(a) * 14, -e.r * 2.4 + Math.sin(a) * 4, 4, 1.8, 5); ctx.fill(); } }
        if (e.comboT > 0) { ctx.fillStyle = "#ffd36b"; A.star(ctx, 0, -e.r * 2.6 - 6, 6, 2.6, 5); ctx.fill(); }
        ctx.restore();
      }
      if (e.hp < e.maxHp) {
        const w = 34, y = e.y - (e.fly ? 58 : e.r * 2.6) - 6;
        ctx.fillStyle = "rgba(60,60,80,0.25)"; A.rr(ctx, e.x - w / 2, y, w, 5, 2.5); ctx.fill();
        ctx.fillStyle = "#ff8fa8"; A.rr(ctx, e.x - w / 2, y, w * Math.max(0, e.hp / e.maxHp), 5, 2.5); ctx.fill();
      }
    }
    function drawBoss() {
      const b = boss;
      drawShadow(b.x, b.y, 70, 20, 0.25);
      ctx.save(); ctx.translate(b.x, b.y);
      A.drawBossArt(ctx, BDEF.id, b.t, { arm: b.arm, shield: b.shield, stunned: b.stunT > 0 });
      if (b.flash > 0) { ctx.globalAlpha = b.flash / 0.12 * 0.35; ctx.fillStyle = "#fff"; A.ell(ctx, 0, -52, 47, 41); ctx.fill(); ctx.globalAlpha = 1; }
      if (b.slowT > 0) { ctx.globalAlpha = 0.3; ctx.fillStyle = "#cdeeff"; A.ell(ctx, 0, -56, 70, 62); ctx.fill(); ctx.globalAlpha = 1; }
      if (b.shield) {
        const pulse = 0.5 + Math.sin(time * 3) * 0.12;
        ctx.fillStyle = `rgba(150,240,230,${pulse * 0.35})`; A.ell(ctx, 0, -56, 82, 78); ctx.fill();
        ctx.strokeStyle = `rgba(80,220,205,${pulse + 0.2})`; ctx.lineWidth = 3; ctx.stroke();
        ctx.strokeStyle = "rgba(255,255,255,0.5)"; ctx.lineWidth = 1.2;
        for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + time * 0.3; ctx.beginPath(); ctx.ellipse(0, -56, 82, 78, 0, a, a + 0.5); ctx.stroke(); }
      }
      ctx.restore();
    }
    function drawGate(g) {
      const a = 1 - g.fade;
      if (a > 0.02) {
        ctx.globalAlpha = a;
        ctx.lineCap = "round";
        ctx.strokeStyle = "rgba(95,240,224,0.28)"; ctx.lineWidth = 26; ctx.beginPath(); ctx.moveTo(g.ax, g.ay); ctx.lineTo(g.bx, g.by); ctx.stroke();
        ctx.strokeStyle = "rgba(60,205,190,0.9)"; ctx.lineWidth = 4; ctx.stroke();
        const n = 14, h = 46, pil = glowSprite("pillar", "rgba(120,240,228,0.75)");
        for (let i = 0; i <= n; i++) {
          const t = i / n, x = g.ax + (g.bx - g.ax) * t, y = g.ay + (g.by - g.ay) * t;
          const hh = h * (0.75 + 0.25 * Math.sin(time * 5 + i * 1.3));
          ctx.drawImage(pil, x - 4, y - hh, 8, hh);
        }
        if (Math.random() < 0.3 && parts.length < 240) { const t = Math.random(); parts.push({ x: g.ax + (g.bx - g.ax) * t, y: g.ay + (g.by - g.ay) * t - 10, vx: 0, vy: -40, t: 0, life: 0.7, size: 2.5, c: "#e9fffb", star: true }); }
        ctx.globalAlpha = 1;
      }
      for (const [x, y] of [[g.ax, g.ay], [g.bx, g.by]]) {
        drawShadow(x, y, 12, 4);
        A.rr(ctx, x - 7, y - 54, 14, 54, 5); A.fillStroke(ctx, "#f3e6d2", 1.5);
        A.ell(ctx, x, y - 58, 8, 8); A.fillStroke(ctx, g.open ? "#d8f7d0" : C.teal, 1.3);
      }
    }
    function drawSwing(x, y, ang, arc, k, big) {
      const r = big ? 74 : 64, half = arc / 2, a0 = ang - half, a1 = a0 + arc * Math.min(1, k * 1.6);
      ctx.save(); ctx.translate(x, y - 22); ctx.scale(1, 0.78);
      ctx.strokeStyle = `rgba(150,250,240,${0.85 - k * 0.6})`; ctx.lineWidth = big ? 14 : 10; ctx.lineCap = "round";
      ctx.beginPath(); ctx.arc(0, 0, r - 12, a0, a1); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${0.9 - k * 0.7})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r - 10, a0, a1); ctx.stroke();
      ctx.restore();
    }
    function drawPlayer() {
      if (P.downT > 0) {
        drawShadow(P.x, P.y, 18, 6);
        ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(P.fx >= 0 ? 1.2 : -1.2);
        A.drawExplorerAt(ctx, 0, 0, { look: opts.look, colors: opts.colors, face: "down", alpha: P.waitDown ? 0.85 : Math.min(1, P.downT) }); ctx.restore();
        ctx.fillStyle = "#ffd36b"; for (let i = 0; i < 3; i++) { const a = time * 5 + i * TAU / 3; A.star(ctx, P.x + Math.cos(a) * 16, P.y - 46 + Math.sin(a) * 5, 5, 2.2, 5); ctx.fill(); }
        if (P.waitDown && P.reviveK > 0) { ctx.strokeStyle = "#5fcf8f"; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(P.x, P.y - 70, 16, -Math.PI / 2, -Math.PI / 2 + TAU * P.reviveK / 1.2); ctx.stroke(); }
        return;
      }
      drawShadow(P.x, P.y, 16, 5.5);
      const blink = P.hurtT > 0 && P.flashT <= 0 && Math.floor(time * 20) % 2 === 0;
      A.drawExplorerAt(ctx, P.x, P.y, {
        look: opts.look, colors: opts.colors, face: P.face, t: time, walk: P.walk, moving: P.moving && P.dodgeT <= 0,
        flash: P.flashT > 0, alpha: blink ? 0.45 : 1, squash: P.dodgeT > 0 ? 0.18 * P.dodgeT / 0.28 : 0,
        lean: P.swingT > 0 ? 0.12 : P.shotT > 0.08 ? 0.05 : 0,
      });
      if (P.bubble) { ctx.strokeStyle = "rgba(199,166,255,0.7)"; ctx.lineWidth = 2; A.ell(ctx, P.x, P.y - 40, 34, 46); ctx.stroke(); ctx.fillStyle = "rgba(230,215,255,0.15)"; ctx.fill(); }
      if (P.slowT > 0) { ctx.fillStyle = "rgba(205,238,255,0.7)"; for (let i = 0; i < 3; i++) { const a = time * 3 + i * 2; A.star(ctx, P.x + Math.cos(a) * 18, P.y - 10 + Math.sin(a) * 4, 4, 1.6, 6); ctx.fill(); } }
      if (P.shotT > 0.08) { ctx.fillStyle = "rgba(190,255,248,0.9)"; A.ell(ctx, P.x + P.fx * 22, P.y - 34 + P.fy * 12, 6, 6); ctx.fill(); }
      if (P.swingT > 0) drawSwing(P.x, P.y, P.swingAng, P.swingArc, 1 - P.swingT / 0.2, P.swingBig);
    }
    function drawOther(o) {
      drawShadow(o.x, o.y, 16, 5.5);
      if (o.down) {
        ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(1.2); A.drawExplorerAt(ctx, 0, 0, { look: o.look || "girl", colors: o.colors, face: "down", alpha: 0.85 }); ctx.restore();
        ctx.fillStyle = "#ffd36b"; for (let i = 0; i < 3; i++) { const a = time * 5 + i * TAU / 3; A.star(ctx, o.x + Math.cos(a) * 16, o.y - 46 + Math.sin(a) * 5, 5, 2.2, 5); ctx.fill(); }
      } else {
        A.drawExplorerAt(ctx, o.x, o.y, { look: o.look || "girl", colors: o.colors, face: o.face, t: time + o.t, walk: o.walk, moving: o.moving });
        if (o.swingT > 0) drawSwing(o.x, o.y, o.swingAng, o.swingArc, 1 - o.swingT / 0.2, false);
      }
      if (o.name) {
        ctx.font = "600 13px Fredoka, Lexend, sans-serif"; const w = ctx.measureText(o.name).width + 16;
        ctx.fillStyle = "rgba(255,255,255,0.85)"; A.rr(ctx, o.x - w / 2, o.y - 112, w, 20, 10); ctx.fill();
        ctx.fillStyle = "#4a3f3d"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(o.name, o.x, o.y - 101);
      }
    }
    const landParts = () => Array.from(new Set([...(opts.parts || []), PL.part]));
    function drawShipFlying() {
      const s = shipLand, k = Math.min(1, s.t / 2.6), ease = 1 - Math.pow(1 - k, 3);
      const x = s.x + (1 - ease) * 700, h = (1 - ease) * 520 + Math.sin(s.t * 6) * (1 - ease) * 10;
      drawShadow(x, s.y, 110 * (0.4 + ease * 0.6), 24 * (0.4 + ease * 0.6), 0.25 * ease);
      ctx.save(); ctx.translate(x, s.y - h); A.drawShip(ctx, landParts(), time); ctx.restore();
      if (!s.landed) for (let i = 0; i < 2; i++) parts.push({ x: x + rnd(-40, 40), y: s.y - h - 10, vx: rnd(-20, 20), vy: 60, t: 0, life: 0.5, size: 5, c: "#ffffff" });
    }
    function draw() {
      const sx = cam.shake > 0.3 ? (Math.random() - 0.5) * cam.shake : 0, sy = cam.shake > 0.3 ? (Math.random() - 0.5) * cam.shake : 0;
      const camX = Math.round((cam.x + sx) * scale) / scale, camY = Math.round((cam.y + sy) * scale) / scale;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const gs = groundScale();
      if (gs === scale) Wd.drawGround(ctx, camX, camY, vw, vh, gs);
      else { ctx.save(); ctx.scale(scale / gs, scale / gs); Wd.drawGround(ctx, camX, camY, vw, vh, gs); ctx.restore(); }
      ctx.setTransform(scale, 0, 0, scale, -camX * scale, -camY * scale);
      const inView = (x, y, m = 200) => x > camX - m && x < camX + vw + m && y > camY - m && y < camY + vh + m * 1.5;
      for (const w of wells) {
        const k = Math.min(1, w.t * 3) * (w.t > w.life - 0.4 ? (w.life - w.t) / 0.4 : 1);
        ctx.globalAlpha = k; ctx.drawImage(glowSprite("well", "rgba(150,110,220,0.55)", true), w.x - w.r, w.y - w.r * 0.62, w.r * 2, w.r * 1.24); ctx.globalAlpha = 1;
        ctx.strokeStyle = `rgba(255,255,255,${0.7 * k})`; ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) { const a = w.t * 4 + i * TAU / 3; ctx.beginPath(); ctx.ellipse(w.x, w.y, w.r * 0.55, w.r * 0.34, 0, a, a + 1.4); ctx.stroke(); }
      }
      for (const w of waves) {
        const k = w.t / w.life;
        if (w.kind === "gust") { ctx.strokeStyle = `rgba(200,235,255,${0.9 - k})`; ctx.lineWidth = 10; ctx.save(); ctx.translate(w.x, w.y - 20); ctx.scale(1, 0.7); ctx.beginPath(); ctx.arc(0, 0, 40 + k * 200, w.ang - 0.95, w.ang + 0.95); ctx.stroke(); ctx.restore(); }
        else { ctx.fillStyle = `rgba(205,238,255,${0.5 * (1 - k)})`; A.ell(ctx, w.x, w.y, 150 * Math.min(1, k * 2.5), 93 * Math.min(1, k * 2.5)); ctx.fill(); ctx.strokeStyle = `rgba(143,208,240,${1 - k})`; ctx.lineWidth = 3; ctx.stroke(); }
      }
      for (const t of teles) {
        const k = Math.min(1, t.t / t.life);
        if (t.kind === "circle") {
          ctx.fillStyle = `rgba(255,140,150,${0.12 + k * 0.18})`; A.ell(ctx, t.x, t.y, t.r, t.r * 0.62); ctx.fill();
          ctx.strokeStyle = `rgba(255,110,130,${0.5 + k * 0.4})`; ctx.lineWidth = t.strong ? 3 : 2; ctx.stroke();
          ctx.fillStyle = "rgba(255,140,150,0.25)"; A.ell(ctx, t.x, t.y, t.r * k, t.r * 0.62 * k); ctx.fill();
        } else {
          const w = t.wide ? 70 : 34;
          ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(Math.atan2(t.dy, t.dx));
          ctx.fillStyle = `rgba(255,140,150,${0.14 + k * 0.2})`; A.rr(ctx, 0, -w / 2, t.len, w, w / 2); ctx.fill();
          ctx.fillStyle = "rgba(255,120,140,0.3)"; A.rr(ctx, 0, -w / 2, t.len * k, w, w / 2); ctx.fill();
          ctx.restore();
        }
      }
      for (const r of rings) {
        const k = r.t / r.life;
        if (r.kind === "shock") { ctx.strokeStyle = `rgba(240,210,170,${0.9 - k * 0.7})`; ctx.lineWidth = 18; A.ell(ctx, r.x, r.y, r.cur, r.cur * 0.62); ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${0.8 - k * 0.7})`; ctx.lineWidth = 4; ctx.stroke(); }
        else if (r.kind === "slam") { ctx.fillStyle = `rgba(240,210,170,${0.5 * (1 - k)})`; A.ell(ctx, r.x, r.y, r.cur, r.cur * 0.62); ctx.fill(); }
        else { ctx.fillStyle = r.col === "lav" ? `rgba(215,200,255,${0.45 * (1 - k)})` : `rgba(255,230,140,${0.35 * (1 - k)})`; A.ell(ctx, r.x, r.y, r.cur, r.cur * 0.62); ctx.fill(); }
      }
      for (const p of portals) {
        const k = p.t / p.life;
        ctx.strokeStyle = `rgba(205,182,236,${1 - k})`; ctx.lineWidth = 3; A.ell(ctx, p.x, p.y, 24 * (0.4 + k), 10 * (0.4 + k)); ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - k)})`; A.star(ctx, p.x, p.y - 20 - k * 20, 8 * (1 - k) + 2, 3, 4); ctx.fill();
      }
      for (const p of pedestals) { const g = 0.5 + Math.sin(p.t * 4) * 0.3; ctx.fillStyle = p.done ? "rgba(150,230,170,0.35)" : `rgba(95,240,224,${g * 0.35})`; A.ell(ctx, p.x, p.y, 52, 20); ctx.fill(); }
      if (!mathOpen && P.downT <= 0) {
        const tg = aimTarget();
        if (tg) {
          const rx = tg.boss ? 66 : tg.r + 12, ry = rx * 0.42, pulse = 1 + Math.sin(time * 6) * 0.06;
          ctx.save(); ctx.translate(tg.x, tg.y); ctx.scale(pulse, pulse);
          ctx.strokeStyle = P.charges > 0 ? "rgba(47,196,180,0.9)" : "rgba(140,150,150,0.6)"; ctx.lineWidth = 2.5;
          ctx.setLineDash([8, 6]); ctx.lineDashOffset = -time * 20; A.ell(ctx, 0, 0, rx, ry); ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle = ctx.strokeStyle;
          for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + time * 1.5; ctx.save(); ctx.translate(Math.cos(a) * (rx + 6), Math.sin(a) * (ry + 3)); ctx.rotate(a + Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 4); ctx.lineTo(-4, -3); ctx.lineTo(4, -3); ctx.closePath(); ctx.fill(); ctx.restore(); }
          ctx.restore();
        }
      }
      const list = [];
      for (const o of Wd.decor) if (inView(o.x, o.y)) list.push({ y: o.y, o, k: "decor" });
      for (const g of Wd.gates) if (inView(g.x, g.y, 260)) list.push({ y: g.y, o: g, k: "gate" });
      for (const e of enemies) if (inView(e.x, e.y)) list.push({ y: e.y, o: e, k: "enemy" });
      if (boss && boss.alive) list.push({ y: boss.y, o: boss, k: "boss" });
      for (const p of pickups) list.push({ y: p.y, o: p, k: "pickup" });
      for (const p of pedestals) list.push({ y: p.y, o: p, k: "pedestal" });
      if (shipLand) list.push({ y: shipLand.y, o: shipLand, k: "ship" });
      if (friendSpot && !friendSpot.joined && inView(friendSpot.x, friendSpot.y)) list.push({ y: friendSpot.y, o: friendSpot, k: "friend" });
      if (comp) list.push({ y: comp.y, o: comp, k: "comp" });
      for (const o of others.values()) if (inView(o.x, o.y)) list.push({ y: o.y, o, k: "other" });
      list.push({ y: P.y, o: P, k: "player" });
      list.sort((a, b) => a.y - b.y);
      for (const it of list) {
        const o = it.o;
        if (it.k === "decor") {
          const kind = o.kind === "crate" ? (o.open ? "crateOpen" : "crate") : o.kind;
          if (!A.props[kind]) continue;
          let dx = 0;
          if (o.shakeT > 0) { o.shakeT -= 1 / 60; dx = Math.sin(time * 50) * 2; }
          if (kind === "ship") { ctx.save(); ctx.translate(o.x, o.y); A.drawShip(ctx, opts.parts || [], time); ctx.restore(); }
          else drawProp(kind, o.x + dx, o.y, camX, camY);
          if (o.kind === "beacon") {
            const lit = o.lit, gl = lit ? 0.75 + Math.sin(time * 3) * 0.2 : 0.4;
            ctx.globalAlpha = gl; const s = lit ? 60 : 22; ctx.drawImage(glowSprite(lit ? "beaconOn" : "beaconOff", lit ? "rgba(255,225,120,1)" : "rgba(180,240,250,0.9)", true), o.x - s, o.y - 88 - s, s * 2, s * 2); ctx.globalAlpha = 1;
          }
        } else if (it.k === "gate") drawGate(o);
        else if (it.k === "enemy") drawEnemy(o);
        else if (it.k === "boss") drawBoss();
        else if (it.k === "pickup") drawPickup(o);
        else if (it.k === "pedestal") { drawProp("pedestal", o.x, o.y, camX, camY); ctx.fillStyle = o.done ? "rgba(120,210,140,0.9)" : `rgba(95,240,224,${0.5 + Math.sin(o.t * 6) * 0.3})`; A.star(ctx, o.x, o.y - 62 - Math.sin(o.t * 3) * 4, 8, 3.5, 4); ctx.fill(); }
        else if (it.k === "ship") { if (o.landed) { ctx.save(); ctx.translate(o.x, o.y); A.drawShip(ctx, landParts(), time); ctx.restore(); } else drawShipFlying(); }
        else if (it.k === "friend") {
          drawShadow(o.x, o.y, 12, 4);
          ctx.save(); ctx.translate(o.x, o.y); A.drawCompanion(ctx, o.id, o.t, false); ctx.restore();
          if (Math.random() < 0.2 && parts.length < 240) parts.push({ x: o.x + rnd(-16, 16), y: o.y - 20 + rnd(-14, 6), vx: 0, vy: -30, t: 0, life: 0.7, size: 2.5, c: "#ffe08a", star: true });
          ctx.fillStyle = "rgba(255,255,255,0.9)"; A.ell(ctx, o.x + 16, o.y - 58, 10, 10); ctx.fill(); ctx.font = "700 14px Fredoka, sans-serif"; ctx.fillStyle = "#4a3f3d"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("?", o.x + 16, o.y - 57);
        }
        else if (it.k === "comp") { drawShadow(o.x, o.y, 9, 3, 0.16); ctx.save(); ctx.translate(o.x, o.y); A.drawCompanion(ctx, o.id, o.t, o.moving); ctx.restore(); }
        else if (it.k === "other") drawOther(o);
        else drawPlayer();
      }
      for (const b of bolts) {
        ctx.fillStyle = "rgba(95,240,224,0.35)"; A.ell(ctx, b.x - b.vx * 0.012, b.y - b.vy * 0.012, 10, 10); ctx.fill();
        ctx.fillStyle = "#e9fffb"; A.ell(ctx, b.x, b.y, 5.5, 5.5); ctx.fill(); ctx.strokeStyle = C.tealDeep; ctx.lineWidth = 1.5; ctx.stroke();
      }
      for (const z of zaps) { ctx.strokeStyle = `rgba(191,228,247,${1 - z.t / 0.18})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(z.ax, z.ay); ctx.lineTo((z.ax + z.bx) / 2 + rnd(-10, 10), (z.ay + z.by) / 2 + rnd(-10, 10)); ctx.lineTo(z.bx, z.by); ctx.stroke(); }
      for (const o of orbs) {
        const img = orbSprite(o.kind), h = img.width / 4; // sprites are drawn at 2x, 2x the orb's reach
        if (o.kind === "snow" || o.kind === "petal") { ctx.save(); ctx.translate(o.x, o.y); ctx.rotate(o.t * (o.kind === "snow" ? 6 : 5)); ctx.drawImage(img, -h, -h, h * 2, h * 2); ctx.restore(); }
        else if (o.kind === "rainbow") { ctx.drawImage(orbSprite("rb" + (Math.floor((o.t * 300 + o.x) / 60) % 6)), o.x - h, o.y - h, h * 2, h * 2); }
        else ctx.drawImage(img, o.x - h, o.y - h, h * 2, h * 2);
      }
      // sparkles and dust: small pictures made once per color (much faster than drawing shapes)
      for (const p of parts) {
        const k = 1 - p.t / p.life;
        ctx.globalAlpha = Math.max(0, k);
        const r = p.star ? p.size * 1.6 : p.size * (0.5 + k * 0.5);
        ctx.drawImage(dotSprite(p.c, p.star), p.x - r, p.y - r, r * 2, r * 2);
      }
      ctx.globalAlpha = 1;
      // floating numbers (each one drawn once into a picture)
      for (const t of texts) {
        const k = t.t / 0.9;
        ctx.globalAlpha = 1 - k * k;
        const img = textSprite(t.text, t.color, t.size);
        ctx.drawImage(img, t.x - img.width / (2 * scale), t.y - k * 30 - img.height / (2 * scale), img.width / scale, img.height / scale);
      }
      ctx.globalAlpha = 1;
      if (prompt) {
        const tgt = prompt.kind === "crate" ? prompt.c : prompt.kind === "beacon" ? Wd.beacon : prompt.kind === "lock" ? pedestals[prompt.i] : prompt.kind === "friend" ? friendSpot : prompt.kind === "revive" ? prompt.o : shipLand ? { x: shipLand.x, y: shipLand.y - 80 } : null;
        if (tgt) pill(tgt.x, tgt.y - (prompt.kind === "beacon" ? 130 : prompt.kind === "ship" ? 140 : prompt.kind === "revive" ? 100 : 82), prompt.label);
      }
      drawHud();
    }
    function drawProp(kind, x, y, camX, camY) {
      const p = A.props[kind], img = A.propAt(kind, scale);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(img, Math.round((x - p.ox - camX) * scale), Math.round((y - p.oy - camY) * scale));
      ctx.setTransform(scale, 0, 0, scale, -camX * scale, -camY * scale);
    }
    function pill(x, y, label) {
      const text = "[E] " + label, size = 15;
      ctx.font = `600 ${size}px Fredoka, Lexend, system-ui, sans-serif`;
      const w = A.richWidth(ctx, text, size) + 24, bob = Math.sin(time * 4) * 2;
      ctx.fillStyle = "rgba(255,255,255,0.95)"; A.rr(ctx, x - w / 2, y - 18 + bob, w, 36, 18); ctx.fill(); ctx.strokeStyle = "rgba(90,75,73,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
      A.richImg(ctx, text, x, y + bob, size);
    }

    // ---------- HUD (drawn in screen pixels) ----------
    function drawHud() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const u = Math.max(0.75, Math.min(1.4, canvas.height / 720));
      const F = (w, s) => `${w} ${Math.round(s * u)}px Fredoka, Lexend, system-ui, sans-serif`;
      const pad = 16 * u;
      const hw = 230 * u, hh = 22 * u, hx = pad + 30 * u, hy = pad + 6 * u;
      card(pad - 6 * u, pad - 6 * u, hw + 54 * u, 84 * u);
      ctx.fillStyle = "#ff8fa8"; heart(pad + 13 * u, hy + hh / 2, 11 * u);
      ctx.fillStyle = "rgba(90,75,73,0.15)"; A.rr(ctx, hx, hy, hw, hh, hh / 2); ctx.fill();
      const k = Math.max(0, P.hp / st.maxHp);
      ctx.fillStyle = k > 0.5 ? "#7fd6a0" : k > 0.25 ? "#ffd36b" : "#ff8fa8"; A.rr(ctx, hx, hy, Math.max(hh, hw * k), hh, hh / 2); if (k > 0) ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.45)"; A.rr(ctx, hx + 4, hy + 3, Math.max(0, hw * k - 8), hh * 0.3, hh * 0.15); if (k > 0.05) ctx.fill();
      ctx.font = F(700, 13); ctx.fillStyle = "#4a3f3d"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(`${Math.ceil(P.hp)} / ${Math.round(st.maxHp)}`, hx + hw / 2, hy + hh / 2 + 1);
      const ry = hy + hh + 14 * u;
      ctx.save(); ctx.translate(hx + 6 * u, ry + 8 * u); A.miniIcon(ctx, "blaster", 7 * u); ctx.restore();
      for (let i = 0; i < P.maxCharges; i++) { ctx.fillStyle = i < P.charges ? C.teal : "rgba(90,75,73,0.18)"; A.ell(ctx, hx + 24 * u + i * 11 * u, ry + 8 * u, 4 * u, 4 * u); ctx.fill(); }
      let gx = hx + 100 * u;
      icon(gx, ry - 4 * u, 24 * u, "Space", P.dodgeCd / st.rollCd, "#f2e2c0", u, "roll");
      for (const g of GADGETS) { gx += 44 * u; icon(gx, ry - 4 * u, 24 * u, g.key, P.cds[g.id] / g.cd, g.id === "well" ? "#cdb6ec" : g.id === "gust" ? "#cfeeff" : "#d6f1ff", u, g.id); }
      if (comp) { const cx = pad + hw + 70 * u, cy = pad + 40 * u; card(cx - 26 * u, cy - 34 * u, 52 * u, 52 * u); ctx.save(); ctx.translate(cx, cy + 10 * u); ctx.scale(u, u); A.drawCompanion(ctx, comp.id, time, false); ctx.restore(); if (P.bubble) { ctx.strokeStyle = "#c7a6ff"; ctx.lineWidth = 2; A.ell(ctx, cx, cy - 8 * u, 22 * u, 22 * u); ctx.stroke(); } }
      // objective (top middle)
      ctx.font = F(600, 16);
      const os = 16 * u, ow = Math.min(canvas.width * 0.56, A.richWidth(ctx, objective, os) + 40 * u);
      card(canvas.width / 2 - ow / 2, pad - 6 * u, ow, 38 * u);
      A.richImg(ctx, objective, canvas.width / 2, pad + 13 * u, os);
      // timer and menu (top right)
      const m = Math.floor(time / 60), s = Math.floor(time % 60);
      card(canvas.width - pad - 140 * u, pad - 6 * u, 146 * u, 38 * u);
      ctx.font = F(600, 14);
      A.richImg(ctx, `⏱ ${m}:${String(s).padStart(2, "0")}  [Esc]`, canvas.width - pad - 67 * u, pad + 13 * u, 14 * u, "#6b5d5a");
      // friends' health (co-op)
      if (coop && others.size) {
        let oy = pad + 88 * u;
        for (const o of others.values()) {
          card(pad - 6 * u, oy, 170 * u, 28 * u);
          ctx.font = F(600, 12); ctx.fillStyle = "#4a3f3d"; ctx.textAlign = "left"; ctx.fillText((o.down ? "💤 " : "") + (o.name || "Friend"), pad + 4 * u, oy + 14 * u, 70 * u);
          const bw = 80 * u, bx = pad + 80 * u; ctx.fillStyle = "rgba(90,75,73,0.15)"; A.rr(ctx, bx, oy + 9 * u, bw, 10 * u, 5 * u); ctx.fill();
          ctx.fillStyle = o.down ? "#ccc" : "#7fd6a0"; A.rr(ctx, bx, oy + 9 * u, Math.max(6 * u, bw * Math.max(0, (o.hp || 0) / (o.maxHp || 1))), 10 * u, 5 * u); ctx.fill();
          oy += 32 * u;
        }
      }
      if (boss && boss.alive && boss.state !== "intro") {
        const bw = Math.min(520 * u, canvas.width * 0.6), bx = canvas.width / 2 - bw / 2, by = pad + 44 * u;
        card(bx - 10 * u, by - 6 * u, bw + 20 * u, 46 * u);
        ctx.font = F(700, 14); ctx.fillStyle = "#4a3f3d"; ctx.textAlign = "left"; ctx.fillText(BDEF.name, bx, by + 8 * u);
        ctx.font = F(600, 13);
        if (boss.shield) { ctx.textAlign = "right"; A.rich(ctx, `{lock} ${pedestals.filter((p) => p.done).length}/${pedestals.length || 1}`, bx + bw - 30 * u, by + 8 * u, 13 * u, C.tealDeep); }
        else if (boss.stunT > 0) { ctx.fillStyle = "#e0a000"; ctx.textAlign = "right"; ctx.fillText("💫 x1.5", bx + bw, by + 8 * u); }
        ctx.fillStyle = "rgba(90,75,73,0.15)"; A.rr(ctx, bx, by + 18 * u, bw, 12 * u, 6 * u); ctx.fill();
        ctx.fillStyle = boss.shield ? "#7fe8dc" : "#ff9fb8"; A.rr(ctx, bx, by + 18 * u, Math.max(12 * u, bw * Math.max(0, boss.hp / boss.maxHp)), 12 * u, 6 * u); ctx.fill();
        ctx.strokeStyle = "rgba(90,75,73,0.35)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx + bw * 0.55, by + 16 * u); ctx.lineTo(bx + bw * 0.55, by + 32 * u); ctx.stroke();
      }
      if (finisher) {
        const fy = canvas.height * 0.6, pulse = 1 + Math.sin(time * 10) * 0.05;
        ctx.save(); ctx.translate(canvas.width / 2, fy); ctx.scale(pulse, pulse);
        ctx.font = F(700, 26); const tw = A.richWidth(ctx, "[F] TOGETHER!", 26 * u) + 50 * u;
        ctx.fillStyle = "rgba(255,240,200,0.95)"; A.rr(ctx, -tw / 2, -30 * u, tw, 60 * u, 30 * u); ctx.fill(); ctx.strokeStyle = "#f0b84a"; ctx.lineWidth = 3; ctx.stroke();
        A.rich(ctx, "[F] TOGETHER!", 0, 0, 26 * u);
        ctx.restore();
      }
      if (banner) {
        const fade = Math.min(1, banner.t * 4, (banner.life - banner.t) * 3);
        ctx.globalAlpha = Math.max(0, fade);
        const size = (banner.kind === "boss" ? 22 : 19) * u;
        ctx.font = F(600, banner.kind === "boss" ? 22 : 19);
        const tw = Math.min(canvas.width * 0.9, A.richWidth(ctx, banner.text, size) + 60 * u), by = canvas.height * 0.74;
        ctx.fillStyle = banner.kind === "good" ? "rgba(225,250,235,0.96)" : banner.kind === "boss" ? "rgba(255,236,242,0.96)" : "rgba(255,255,255,0.95)";
        A.rr(ctx, canvas.width / 2 - tw / 2, by - 28 * u, tw, 56 * u, 28 * u); ctx.fill();
        ctx.strokeStyle = "rgba(90,75,73,0.2)"; ctx.lineWidth = 2; ctx.stroke();
        A.richImg(ctx, banner.text, canvas.width / 2, by + 1, size);
        ctx.globalAlpha = 1;
      }
    }
    function card(x, y, w, h) { ctx.fillStyle = "rgba(255,255,255,0.86)"; A.rr(ctx, x, y, w, h, Math.min(18, h / 2)); ctx.fill(); ctx.strokeStyle = "rgba(90,75,73,0.15)"; ctx.lineWidth = 1.5; ctx.stroke(); }
    function heart(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y + r * 0.8); ctx.bezierCurveTo(x - r * 1.4, y - r * 0.2, x - r * 0.6, y - r * 1.2, x, y - r * 0.4); ctx.bezierCurveTo(x + r * 0.6, y - r * 1.2, x + r * 1.4, y - r * 0.2, x, y + r * 0.8); ctx.fill(); }
    function icon(x, y, r, key, cd, col, u, kind) {
      ctx.fillStyle = cd > 0 ? "rgba(90,75,73,0.12)" : col; A.ell(ctx, x + r / 2, y + r / 2, r / 2 + 2, r / 2 + 2); ctx.fill();
      if (cd > 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + r / 2, y + r / 2); ctx.arc(x + r / 2, y + r / 2, r / 2 + 2, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - cd)); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = "rgba(90,75,73,0.35)"; ctx.lineWidth = 1.2; A.ell(ctx, x + r / 2, y + r / 2, r / 2 + 2, r / 2 + 2); ctx.stroke();
      ctx.save(); ctx.translate(x + r / 2, y + r / 2); A.miniIcon(ctx, kind, r * 0.36); ctx.restore();
      ctx.font = `600 ${Math.round(11 * u)}px Fredoka, Lexend, system-ui, sans-serif`; ctx.fillStyle = "#6b5d5a"; ctx.textAlign = "center";
      ctx.fillText(key, x + r / 2, y + r + 12 * u);
    }

    // ---------- loop and input ----------
    function frame(now) {
      if (stopped) return;
      raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (!paused && !mathOpen && !coop) {
        acc += dt;
        while (acc >= 1 / 60) {
          if (hitStop > 0) { hitStop -= 1 / 60; acc -= 1 / 60; continue; }
          update(1 / 60); acc -= 1 / 60;
        }
      } else if (coop) {
        // in co-op the world never stops (friends are still playing); you can't be hurt while a menu or a question is open
        acc += dt;
        while (acc >= 1 / 60) { const busy = paused || mathOpen, h = P.hurtT; if (busy) P.hurtT = 9; update(1 / 60); if (busy) P.hurtT = Math.min(h, 1); acc -= 1 / 60; }
      }
      draw();
      if ((warmT = (warmT + 1) % 8) === 0) Wd.warm(cam.x, cam.y, vw, vh, groundScale());
    }
    function onKeyDown(e) {
      const k = e.key.toLowerCase();
      if (mathOpen || paused) return;
      if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
      if (!keys.has(k)) {
        if (k === " ") dodge();
        else if (k === "j") swing();
        else if (k === "k") shoot();
        else if (k === "1" || k === "2" || k === "3") { const g = GADGETS.find((x) => x.key === k); if (g) gadget(g.id); }
        else if (k === "e") interact();
        else if (k === "f") pressFinisher();
      }
      keys.add(k);
    }
    function onKeyUp(e) { keys.delete(e.key.toLowerCase()); }
    function onBlur() { keys.clear(); }
    function onResize() { resize(); }

    const game = {
      start() {
        resize();
        cam.x = P.x - vw / 2; cam.y = P.y - 30 - vh / 2;
        addEventListener("keydown", onKeyDown); addEventListener("keyup", onKeyUp); addEventListener("blur", onBlur); addEventListener("resize", onResize);
        last = performance.now(); raf = requestAnimationFrame(frame);
      },
      stop() { stopped = true; cancelAnimationFrame(raf); removeEventListener("keydown", onKeyDown); removeEventListener("keyup", onKeyUp); removeEventListener("blur", onBlur); removeEventListener("resize", onResize); },
      pause() { paused = true; keys.clear(); },
      resume() { paused = false; keys.clear(); last = performance.now(); },
      paused: () => paused, mathOpen: () => mathOpen,
      setGear(g) { gear = g; const hpK = P.hp / st.maxHp; st = L.stats(gear); P.hp = Math.max(1, Math.round(st.maxHp * hpK)); },
      snapshot: () => snapshot(), summary,
      // co-op
      netTick, netPlayers, netSnapshot, netApplySnapshot, role: () => role,
      debug() {
        return { planet: PL.id, x: Math.round(P.x), y: Math.round(P.y), hp: Math.round(P.hp), enemies: enemies.filter((e) => e.alive).map((e) => ({ id: e.id, type: e.type, x: Math.round(e.x), y: Math.round(e.y), hp: Math.round(e.hp), hidden: e.hidden, frozen: e.frozenT > 0 })),
          zones: JSON.parse(JSON.stringify(zoneState)), time: Math.round(time), maxHp: st.maxHp,
          gates: Wd.gates.map((g) => g.id + (g.open ? ":open" : ":closed")), boss: boss ? { hp: Math.round(boss.hp), max: Math.round(boss.maxHp), shield: boss.shield, shieldDone: boss.shieldDone, alive: boss.alive, state: boss.state } : null,
          pickups: pickups.map((p) => p.kind), core: coreTaken, ship: shipLand ? shipLand.landed : null, done: missionDone, objective, prompt: prompt && prompt.kind, beacon: Wd.beacon.lit, stats: summary(), parts: parts.length, mathOpen,
          pedestals: pedestals.map((p) => p.done), friend: friendSpot ? { x: Math.round(friendSpot.x), y: Math.round(friendSpot.y), joined: friendSpot.joined } : null, comp: comp ? comp.id : null, others: [...others.values()].map((o) => ({ id: o.id, x: Math.round(o.x), y: Math.round(o.y), down: o.down })), down: P.downT > 0, finisher: !!finisher, gadgets: GADGETS.map((g) => g.id), cds: Object.assign({}, P.cds) };
      },
    };
    if (opts.test) {
      game._test = game;
      Object.assign(game, {
        teleport(x, y) { P.x = x; P.y = y; cam.x = P.x - vw / 2; cam.y = P.y - 30 - vh / 2; },
        killAll() { for (const e of enemies) if (e.alive && !isClient) killEnemy(e); enemies = enemies.filter((e) => e.alive); },
        hurtBoss(n) { if (boss && boss.alive) { boss.shield = false; damageEnemy(boss, n, boss.x, boss.y); } },
        setBossHp(f) { if (boss) boss.hp = boss.maxHp * f; },
        hp(n) { P.hp = n; }, hurt(n) { P.hurtT = 0; return hurtPlayer(n, P.x + 10, P.y); },
        pickupAll() { for (const p of pickups) { p.t = 1; p.x = P.x; p.y = P.y; } },
        key(k, down) { if (down) onKeyDown({ key: k, preventDefault() { } }); else onKeyUp({ key: k }); },
        state: () => ({ P, enemies, boss, pedestals, pedestal: pedestals[0] || null, shipLand, others, friendSpot, comp }),
        step(n = 60) { for (let i = 0; i < n; i++) update(1 / 60); draw(); },
        gadget, interact, spawn: (type, x, y) => spawnEnemy(type, x, y, null),
      });
    }
    return game;
  }

  MML.strandedGame = { create, DIFF, ENEMY };
})(window.MML);
