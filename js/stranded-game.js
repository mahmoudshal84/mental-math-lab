/* Stranded: the game itself (Phase 1 solo prototype, Landing Meadow)
   Keyboard only (teacher's rule, so mouse users get no advantage):
     WASD / arrows move · J sword · K blaster · Space dodge roll · 1 Gravity Well · E use
   The page (js/stranded.js) owns menus, saving and the loot cards; this file runs the world.
   create(canvas, opts) → game. opts = { look, difficulty: "explorer" | "adventurer", tier (MAP tier 1-3),
     gear, resume (a saved checkpoint or null), test, hooks: { onCheckpoint(snap), onLoot(item), onEquipHint(item),
     onComplete(summary), onMath(open), onPause(), onStatus(text) } } */
window.MML = window.MML || {};
(function (MML) {
  const A = MML.strandedArt, Wd = MML.strandedWorld, L = MML.strandedLoot, S = MML.strandedAudio, C = A.C, TAU = A.TAU;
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
  };
  const BOSS_HP = 900;

  function create(canvas, opts) {
    const ctx = canvas.getContext("2d");
    const hooks = opts.hooks || {};
    const D = DIFF[opts.difficulty] || DIFF.adventurer;
    let gear = opts.gear || L.starter();
    let st = L.stats(gear);
    const keys = new Set();
    let raf = 0, last = 0, acc = 0, time = 0, paused = false, stopped = false, hitStop = 0, warmT = 0;
    let scale = 1, vw = 960, vh = VIEW_H, dpr = 1;
    const cam = { x: 0, y: 0, shake: 0 };

    // ---------- world state ----------
    const zoneState = {}; for (const z of Wd.zones) zoneState[z.id] = { status: "idle", wave: -1, waitT: 0 };
    for (const g of Wd.gates) { g.open = false; g.fade = 0; }
    for (const c of Wd.crates) c.open = false;
    for (const b of Wd.bushes) b.berries = 1;
    Wd.beacon.lit = false;
    const P = {
      x: Wd.start.x, y: Wd.start.y, dir: "right", face: "right", fx: 1, fy: 0, mx: 0, my: 0, moving: false, walk: 0,
      hp: st.maxHp, hurtT: 0, flashT: 0, downT: 0,
      dodgeT: 0, dodgeCd: 0, dvx: 0, dvy: 0,
      swingCd: 0, combo: 0, comboT: 0, swingT: 0, swingAng: 0, swingArc: 0,
      charges: 6, maxCharges: 6, regenT: 0, shotT: 0,
      gadgetCd: 0, speedT: 0,
    };
    let enemies = [], bolts = [], orbs = [], wells = [], rings = [], pickups = [], parts = [], texts = [], portals = [], teles = [];
    let boss = null, pedestal = null, shipLand = null, coreTaken = false, missionDone = false;
    let respawn = { x: Wd.start.x, y: Wd.start.y };
    const stats = { kills: 0, downs: 0, loot: [], treasures: [], mathRight: 0, mathWrong: 0, crates: 0 };
    let banner = null, objective = "", prompt = null, tutorial = 0, tutorialT = 0;
    let mathOpen = false;

    // ---------- resume from a checkpoint ----------
    const R0 = opts.resume;
    if (R0) {
      // every area cleared before the save stays cleared, and its light gate stays open
      for (const id of R0.cleared || []) if (zoneState[id]) {
        zoneState[id].status = "cleared";
        const g = Wd.gates.find((gg) => gg.id === Wd.zones.find((z) => z.id === id).gate);
        if (g) { g.open = true; g.fade = 1; }
      }
      for (const c of Wd.crates) if ((R0.crates || []).includes(c.id)) c.open = true;
      for (const b of Wd.bushes) if ((R0.bushes || []).includes(b.id)) b.berries = 0;
      time = R0.time || 0;
      Object.assign(stats, { kills: R0.kills || 0, downs: R0.downs || 0, mathRight: R0.mathRight || 0, mathWrong: R0.mathWrong || 0, crates: R0.crateCount || 0 });
      tutorial = 99;
      if (R0.cp === "cp1" || R0.cp === "boss") { Wd.beacon.lit = true; respawn = { x: Wd.beacon.x - 70, y: Wd.beacon.y + 60 }; }
      if (R0.cp === "boss") {
        // Tinkerbolt was already beaten: start next to the landed ship
        coreTaken = true; missionDone = false;
        for (const g of Wd.gates) { g.open = true; g.fade = 1; }
        for (const id of Object.keys(zoneState)) zoneState[id].status = "cleared";
        respawn = { x: Wd.N.boss.x + 40, y: Wd.N.boss.y + 150 };
        shipLand = { x: Wd.N.boss.x, y: Wd.N.boss.y - 20, t: 99, landed: true };
      }
      P.x = respawn.x; P.y = respawn.y;
    }
    setObjective();

    // ---------- helpers ----------
    const rnd = (a, b) => a + Math.random() * (b - a);
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    function say(text, secs = 3.2, kind = "") { banner = { text, t: 0, life: secs, kind }; }
    function setObjective() {
      const z = (id) => zoneState[id].status;
      objective = shipLand && shipLand.landed ? "Go to your ship and press E to fly home"
        : coreTaken ? "Star Core recovered! Your ship is on its way"
        : boss ? "Get the Star Core back from Tinkerbolt"
        : z("z4") === "cleared" ? "Tinkerbolt is just ahead. Go get your Star Core!"
        : z("z2") === "cleared" && !Wd.beacon.lit ? "Light the beacon (E) to save your progress"
        : z("z2") === "cleared" ? "Head north through the flower grove"
        : "Follow the path and find your ship's Star Core";
      if (hooks.onStatus) hooks.onStatus(objective);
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
    function nearestEnemy(maxD, cone, fx = P.fx, fy = P.fy) {
      let best = null, bd = maxD;
      const list = boss && boss.alive ? enemies.concat([boss]) : enemies;
      for (const e of list) {
        if (!e.alive || e.spawnT > 0) continue;
        const dx = e.x - P.x, dy = e.y - P.y - (e.boss ? -30 : 0), d = Math.hypot(dx, dy);
        if (d > bd) continue;
        if (cone != null && d > 1) { const dot = (dx * fx + dy * fy) / d; if (dot < Math.cos(cone)) continue; }
        best = e; bd = d;
      }
      return best;
    }

    // The blaster's target: the closest enemy in range, preferring ones in front of you.
    // While Tinkerbolt is shielded, its helpers come first (shots bounce off the shield).
    const AIM_RANGE = 560;
    const aimY = (e) => (e.boss ? e.y - 55 : e.fly ? e.y - 24 : e.y - 16);
    function aimTarget() {
      let best = null, bs = 1e9;
      const list = boss && boss.alive ? enemies.concat([boss]) : enemies;
      for (const e of list) {
        if (!e.alive || e.spawnT > 0) continue;
        const dx = e.x - P.x, dy = e.y - P.y, d = Math.hypot(dx, dy);
        if (d > AIM_RANGE + (e.boss ? 60 : 0)) continue;
        const dot = d > 1 ? (dx * P.fx + dy * P.fy) / d : 1;
        let sc = d * (1.5 - 0.5 * dot);            // in front counts as closer
        if (e.boss && boss.shield) sc += 2000;
        if (sc < bs) { bs = sc; best = e; }
      }
      return best;
    }

    // ---------- enemies ----------
    function spawnEnemy(type, x, y, zone) {
      const def = ENEMY[type];
      const e = {
        type, x, y, zone, r: def.r, hp: def.hp * D.hp, maxHp: def.hp * D.hp, alive: true, t: Math.random() * 10, state: "idle", st: 0,
        vx: 0, vy: 0, kbx: 0, kby: 0, flash: 0, squash: 0, spawnT: 0.65, hue: Math.floor(Math.random() * 3), cool: rnd(0.5, 1.5), roll: 0, dirx: 1,
        fly: !!def.fly,
      };
      portals.push({ x, y, t: 0, life: 0.65 });
      enemies.push(e);
      return e;
    }
    function spawnWave(z, wave) {
      const list = z.waves[wave];
      for (const [type, count] of list) {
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
    function damageEnemy(e, dmg, fromX, fromY, kb = 140, kind = "hit") {
      if (!e.alive || e.spawnT > 0) return false;
      if (e.boss && boss.shield) { S.sfx("shieldHit"); burst(e.x + rnd(-30, 30), e.y - 60 + rnd(-30, 30), 4, ["#bff7f0", "#ffffff"], 90, 0.35, 3); addText(e.x, e.y - 120, "Shielded!", "#2fc4b4", 13); return false; }
      if (e.stunT > 0 || (e.boss && boss.stunT > 0)) dmg *= 1.5;
      dmg = Math.round(dmg * rnd(0.92, 1.08));
      e.hp -= dmg; e.flash = 0.12; e.squash = 0.6;
      if (!e.boss) { const l = Math.hypot(e.x - fromX, e.y - fromY) || 1; e.kbx = (e.x - fromX) / l * kb / ENEMY[e.type].mass; e.kby = (e.y - fromY) / l * kb / ENEMY[e.type].mass; }
      addText(e.x + rnd(-8, 8), e.y - (e.boss ? 120 : 40), String(dmg), kind === "big" ? "#ff7aa2" : "#ffffff", kind === "big" ? 19 : 15);
      S.sfx(e.type === "bloblet" || e.type === "puffcap" ? "squish" : e.boss ? "clank" : "clank");
      burst(e.x, e.y - 14, 5, e.type === "bloblet" ? ["#ffffff", "#c9f2d9", "#ffd1e0"] : ["#ffffff", "#ffe8b0", "#bff7f0"], 120, 0.4, 3);
      if (e.hp <= 0) { if (e.boss) bossDefeated(); else killEnemy(e); }
      return true;
    }
    function killEnemy(e) {
      e.alive = false; stats.kills++;
      S.sfx("pop");
      burst(e.x, e.y - 12, 16, ["#ffffff", "#ffe08a", "#c9f2d9", "#ffd1e0", "#cdb6ec"], 200, 0.7, 4);
      const def = ENEMY[e.type];
      if (Math.random() < def.loot) dropItem(e.x, e.y, L.make({ level: 1 }));
      else if (Math.random() < 0.05 && opts.rollTreasure) dropTreasure(e.x, e.y, opts.rollTreasure({ kinds: ["seed"] }));
      else if (P.hp < st.maxHp && Math.random() < def.berry * (opts.difficulty === "explorer" ? 1.6 : 1)) dropBerry(e.x, e.y);
    }
    function updateEnemy(e, dt) {
      e.t += dt; e.flash = Math.max(0, e.flash - dt); e.squash *= Math.pow(0.02, dt);
      if (e.spawnT > 0) { e.spawnT -= dt; return; }
      const def = ENEMY[e.type];
      const dx = P.x - e.x, dy = P.y - e.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
      const z = Wd.zones.find((zz) => zz.id === e.zone);
      const home = z ? z.n : null, far = home && Math.hypot(e.x - home.x, e.y - home.y) > home.r + 120;
      const playerDown = P.downT > 0;
      let mvx = 0, mvy = 0;
      if (e.stunT > 0) { e.stunT -= dt; }
      else if (far || playerDown) { // go back to its area (or wander while the explorer is down)
        if (home) { const hx = home.x - e.x, hy = home.y - e.y, hl = Math.hypot(hx, hy) || 1; mvx = hx / hl * def.speed; mvy = hy / hl * def.speed; }
      } else if (e.type === "bloblet") {
        e.cool -= dt;
        if (e.state === "hop") { e.st -= dt; mvx = e.vx; mvy = e.vy; if (e.st <= 0) { e.state = "idle"; e.cool = rnd(0.5, 0.9) * D.tele; e.squash = -0.5; } }
        else if (e.cool <= 0) { e.state = "hop"; e.st = 0.36; const sp = 210 * (opts.difficulty === "explorer" ? 0.8 : 1); e.vx = ux * sp + rnd(-30, 30); e.vy = uy * sp + rnd(-30, 30); e.squash = 0.7; }
      } else if (e.type === "buzzbot") {
        const want = 290;
        const side = Math.sin(e.t * 0.9 + e.hue) > 0 ? 1 : -1;
        mvx = (d > want + 40 ? ux : d < want - 40 ? -ux : 0) * def.speed + -uy * side * 55;
        mvy = (d > want + 40 ? uy : d < want - 40 ? -uy : 0) * def.speed + ux * side * 55;
        e.cool -= dt;
        if (e.state === "charge") { e.st -= dt; mvx *= 0.2; mvy *= 0.2; if (e.st <= 0) { e.state = "idle"; e.cool = rnd(2.2, 3.0) * D.tele; fireOrb(e.x, e.y - 24, ux, uy, 210, 10); S.sfx("zap"); } }
        else if (e.cool <= 0 && d < 520) { e.state = "charge"; e.st = 0.7 * D.tele; }
      } else if (e.type === "rollbot") {
        e.cool -= dt;
        if (e.state === "windup") { e.st -= dt; e.dirx = e.cvx >= 0 ? 1 : -1; if (e.st <= 0) { e.state = "charge"; e.st = 0.85; S.sfx("dodge"); } }
        else if (e.state === "charge") {
          e.st -= dt; mvx = e.cvx * 520; mvy = e.cvy * 520; e.roll += dt * 12;
          if (e.st <= 0) { e.state = "idle"; e.cool = rnd(1.4, 2.2) * D.tele; }
        } else {
          mvx = ux * def.speed; mvy = uy * def.speed; e.roll += dt * 2; e.dirx = ux >= 0 ? 1 : -1;
          if (e.cool <= 0 && d < 330) { e.state = "windup"; e.st = 0.85 * D.tele; e.cvx = ux; e.cvy = uy; teles.push({ kind: "line", x: e.x, y: e.y, dx: ux, dy: uy, len: 440, t: 0, life: e.st }); S.sfx("telegraph"); }
        }
      } else if (e.type === "puffcap") {
        e.cool -= dt;
        if (e.state === "swell") {
          e.st -= dt;
          if (e.st <= 0) {
            e.state = "idle"; e.cool = rnd(2.6, 3.4) * D.tele;
            rings.push({ kind: "pollen", x: e.x, y: e.y, r: 20, max: 125, t: 0, life: 0.45, hit: false, dmg: 12 });
            burst(e.x, e.y - 10, 22, ["#ffe08a", "#fff6c9", "#ffd1e0"], 220, 0.8, 4);
            S.sfx("pop");
          }
        } else {
          mvx = ux * def.speed; mvy = uy * def.speed;
          if (e.cool <= 0 && d < 165) { e.state = "swell"; e.st = 1.0 * D.tele; teles.push({ kind: "circle", x: e.x, y: e.y, r: 125, t: 0, life: e.st }); S.sfx("telegraph"); }
        }
      }
      // keep apart from each other
      for (const o of enemies) {
        if (o === e || !o.alive) continue;
        const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy);
        if (od > 0 && od < e.r + o.r + 6) { mvx += ox / od * 70; mvy += oy / od * 70; }
      }
      // pulled by a Gravity Well
      for (const w of wells) {
        const wx = w.x - e.x, wy = w.y - e.y, wd = Math.hypot(wx, wy);
        if (wd < w.r && wd > 6) { mvx += wx / wd * 260; mvy += wy / wd * 260; }
      }
      e.kbx *= Math.pow(0.0015, dt); e.kby *= Math.pow(0.0015, dt);
      const hit = Wd.move(e, (mvx + e.kbx) * dt, (mvy + e.kby) * dt, e.r, { fly: e.fly });
      if (hit && e.type === "rollbot" && e.state === "charge") { e.state = "idle"; e.stunT = 1.3; e.cool = 2; shake(3); S.sfx("clank"); burst(e.x, e.y - 10, 10, ["#ffffff", "#ffe8b0"], 150, 0.5, 3); }
      // touching the explorer
      const reach = e.r + PR + (e.type === "rollbot" && e.state === "charge" ? 6 : 0);
      if (!playerDown && Math.hypot(P.x - e.x, P.y - e.y) < reach) {
        const dmg = e.type === "rollbot" && e.state === "charge" ? 16 : def.contact;
        hurtPlayer(dmg, e.x, e.y);
        if (e.type === "bloblet" && e.state === "hop") { e.state = "idle"; e.cool = 0.8; e.kbx = -ux * 160; e.kby = -uy * 160; }
      }
    }

    // ---------- the boss: Tinkerbolt ----------
    function startBoss() {
      const n = Wd.N.boss;
      boss = { boss: true, type: "boss", x: n.x, y: n.y - 60, r: 52, hp: BOSS_HP * D.boss, maxHp: BOSS_HP * D.boss, alive: true, t: 0, flash: 0, squash: 0, spawnT: 0,
        state: "intro", st: 2.2, cycle: 0, arm: 0, shield: false, shieldDone: false, stunT: 0, phase: 1, dashX: 0, dashY: 0, intro: 0 };
      const g4 = Wd.gates.find((g) => g.id === "g4"); g4.open = false; // the arena closes during the fight
      respawn = { x: (g4.x + n.x) / 2 + 60, y: (g4.y + n.y) / 2 + 20 };
      say("TINKERBOLT, the meadow's busy tinker robot", 3, "boss");
      S.sfx("shieldUp");
      setObjective();
    }
    function bossAttack() {
      const b = boss, n = Wd.N.boss;
      b.cycle++;
      const phase2 = b.phase === 2;
      const options = phase2 ? ["slam", "orbs", "dash", b.cycle % 3 === 0 ? "summon" : "orbs"] : ["slam", "orbs", b.cycle % 3 === 0 ? "summon" : "slam"];
      const pickA = options[Math.floor(Math.random() * options.length)];
      if (pickA === "slam") { b.state = "slamWind"; b.st = 0.95 * D.tele; teles.push({ kind: "circle", x: b.x, y: b.y, r: 150, t: 0, life: b.st, strong: true }); S.sfx("telegraph"); }
      else if (pickA === "orbs") { b.state = "orbWind"; b.st = 0.6 * D.tele; }
      else if (pickA === "summon") { b.state = "summon"; b.st = 0.8; }
      else if (pickA === "dash") {
        const dx = P.x - b.x, dy = P.y - b.y, l = Math.hypot(dx, dy) || 1;
        b.dashX = dx / l; b.dashY = dy / l; b.state = "dashWind"; b.st = 0.9 * D.tele;
        teles.push({ kind: "line", x: b.x, y: b.y, dx: b.dashX, dy: b.dashY, len: 620, wide: true, t: 0, life: b.st }); S.sfx("telegraph");
      }
      void n;
    }
    function updateBoss(dt) {
      const b = boss; if (!b || !b.alive) return;
      b.t += dt; b.flash = Math.max(0, b.flash - dt); b.squash *= Math.pow(0.02, dt);
      const n = Wd.N.boss, dx = P.x - b.x, dy = P.y - b.y, d = Math.hypot(dx, dy) || 1;
      if (b.stunT > 0) { b.stunT -= dt; if (b.stunT <= 0) { b.state = "walk"; b.st = 0.8; } return; }
      // the shield at 55% health: a lock with one math question breaks it
      if (!b.shieldDone && !b.shield && b.hp <= b.maxHp * 0.55) {
        b.shield = true; b.state = "shielded"; b.st = 2; b.arm = 0;
        const a = Math.atan2(P.y - n.y, P.x - n.x) + Math.PI;      // on the far side from the explorer
        pedestal = { x: n.x + Math.cos(a) * 250, y: n.y + Math.sin(a) * 210, t: 0 };
        if (!Wd.free(pedestal.x, pedestal.y, 30)) pedestal = { x: n.x - 220, y: n.y + 160, t: 0 };
        S.sfx("shieldUp"); shake(4);
        say("Tinkerbolt raised a shield! Find the glowing lock and press E.", 4.5, "boss");
        for (const e of enemies) if (e.alive) { e.alive = false; burst(e.x, e.y, 8, ["#ffffff", "#bff7f0"], 120, 0.5, 3); }
        return;
      }
      if (b.state === "shielded") {
        // calm while shielded: a slow ring of orbs now and then
        const hx = n.x - b.x, hy = n.y - 40 - b.y, hl = Math.hypot(hx, hy);
        if (hl > 6) { b.x += hx / hl * 80 * dt; b.y += hy / hl * 80 * dt; }
        b.st -= dt;
        if (b.st <= 0) { b.st = 3.6 * D.tele; for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + b.t; fireOrb(b.x, b.y - 50, Math.cos(a), Math.sin(a), 110, 8); } S.sfx("orb"); }
        return;
      }
      b.st -= dt;
      if (b.state === "intro") { if (b.st <= 0) { b.state = "walk"; b.st = 1.2; } return; }
      if (b.state === "walk") {
        if (d > 120) { const sp = b.phase === 2 ? 75 : 55; Wd.move(b, dx / d * sp * dt, dy / d * sp * dt, 40, { ghost: true }); }
        if (b.st <= 0) bossAttack();
      } else if (b.state === "slamWind") {
        b.arm = Math.min(1, b.arm + dt * 1.6);
        if (b.st <= 0) {
          b.state = "recover"; b.st = 0.9; b.arm = 0; S.sfx("slam"); shake(10);
          if (P.downT <= 0 && Math.hypot(P.x - b.x, P.y - b.y) < 150) hurtPlayer(18, b.x, b.y);
          rings.push({ kind: "shock", x: b.x, y: b.y, r: 150, max: 430, t: 0, life: 1.25, hit: false, dmg: 12 });
          burst(b.x, b.y, 24, ["#f2e2c0", "#e4cfa6", "#ffffff"], 260, 0.7, 5);
        }
      } else if (b.state === "orbWind") {
        b.arm = Math.min(0.5, b.arm + dt);
        if (b.st <= 0) {
          const count = b.phase === 2 ? 12 : 10, base = Math.atan2(dy, dx);
          for (let i = 0; i < count; i++) { const a = base + i * TAU / count; fireOrb(b.x, b.y - 50, Math.cos(a), Math.sin(a), 175, 10); }
          if (b.phase === 2) setTimeout(() => { if (boss && boss.alive && !boss.shield) for (let i = 0; i < count; i++) { const a = base + (i + 0.5) * TAU / count; fireOrb(boss.x, boss.y - 50, Math.cos(a), Math.sin(a), 175, 10); } }, 450);
          S.sfx("orb"); b.state = "recover"; b.st = 0.8; b.arm = 0;
        }
      } else if (b.state === "summon") {
        if (b.st <= 0) {
          const alive = enemies.filter((e) => e.alive).length;
          for (let i = 0; i < Math.min(3, 5 - alive); i++) {
            const a = Math.random() * TAU, x = b.x + Math.cos(a) * 140, y = b.y + Math.sin(a) * 110;
            if (Wd.free(x, y, 18)) spawnEnemy("bloblet", x, y, null);
          }
          S.sfx("spawn"); b.state = "recover"; b.st = 0.6;
        }
      } else if (b.state === "dashWind") {
        if (b.st <= 0) { b.state = "dash"; b.st = 1.0; S.sfx("dodge"); }
      } else if (b.state === "dash") {
        const hit = Wd.move(b, b.dashX * 600 * dt, b.dashY * 600 * dt, 44, { ghost: true });
        if (P.downT <= 0 && Math.hypot(P.x - b.x, P.y - b.y) < 70) hurtPlayer(20, b.x, b.y);
        if (hit || b.st <= 0) { b.state = "recover"; b.st = 1.1; if (hit) { shake(8); S.sfx("slam"); b.stunT = 0.9; } }
      } else if (b.state === "recover") {
        if (b.st <= 0) { b.state = "walk"; b.st = b.phase === 2 ? 0.8 : 1.2; }
      }
      // bumping into Tinkerbolt
      if (P.downT <= 0 && Math.hypot(P.x - b.x, P.y - (b.y - 10)) < 62) hurtPlayer(10, b.x, b.y);
    }
    function breakShield() {
      const b = boss;
      b.shield = false; b.shieldDone = true; b.phase = 2; b.stunT = 5; b.state = "walk"; pedestal = null; prompt = null;
      S.sfx("shieldBreak"); shake(8);
      burst(b.x, b.y - 60, 40, ["#bff7f0", "#ffffff", "#5ff0e0", "#ffe08a"], 320, 0.9, 5);
      say("The shield broke! Tinkerbolt is dizzy: hit it now!", 3.5, "good");
      stats.mathRight++;
    }
    function bossDefeated() {
      const b = boss;
      b.alive = false; S.sfx("bossDown"); shake(12);
      burst(b.x, b.y - 60, 70, ["#ffffff", "#ffe08a", "#ffd1e0", "#bff7f0", "#cdb6ec", "#c9f2d9"], 380, 1.4, 6, 1);
      for (const e of enemies) if (e.alive) { e.alive = false; burst(e.x, e.y, 8, ["#ffffff", "#ffe08a"], 120, 0.5, 3); }
      orbs = []; teles = []; rings = rings.filter((r) => r.kind !== "shock");
      pickups.push({ kind: "core", x: b.x, y: b.y - 10, t: 0, vy: -160, z: 0 });
      dropItem(b.x - 60, b.y + 10, L.make({ level: 1, minRarity: 2 }));
      dropItem(b.x + 60, b.y + 10, L.make({ level: 1, minRarity: 1 }));
      dropBerry(b.x, b.y + 50);
      if (opts.rollTreasure) { dropTreasure(b.x - 110, b.y + 40, opts.rollTreasure({ kinds: ["dye"], minRarity: 1 })); dropTreasure(b.x + 110, b.y + 40, opts.rollTreasure({ kinds: ["decor"], minRarity: 1 })); }
      Wd.gates.find((g) => g.id === "g4").open = true;
      say("Tinkerbolt is beaten! It drops your Star Core.", 3.5, "good");
    }

    // ---------- projectiles and hazards ----------
    function fireOrb(x, y, ux, uy, speed, dmg) { if (orbs.length < 80) orbs.push({ x, y, vx: ux * speed, vy: uy * speed, r: 9, dmg, t: 0, life: 4 }); }
    function updateShots(dt) {
      for (const b of bolts) {
        // shots curve gently toward their target, so moving targets still get hit
        if (b.tgt && b.tgt.alive) {
          const want = Math.atan2(aimY(b.tgt) - b.y, b.tgt.x - b.x), cur = Math.atan2(b.vy, b.vx);
          let da = Math.atan2(Math.sin(want - cur), Math.cos(want - cur));
          const turn = D.homing * dt; da = Math.max(-turn, Math.min(turn, da));
          b.vx = Math.cos(cur + da) * 640; b.vy = Math.sin(cur + da) * 640;
        }
        b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.t > b.life || Wd.hitsSolid(b.x, b.y + 24, 2)) { b.dead = true; burst(b.x, b.y, 4, ["#bff7f0", "#ffffff"], 80, 0.3, 2); continue; }
        const list = boss && boss.alive ? enemies.concat([boss]) : enemies;
        for (const e of list) {
          if (!e.alive || e.spawnT > 0 || b.hit.includes(e)) continue;
          const ey = e.boss ? e.y - 55 : e.y - 16, er = e.boss ? 50 : e.r + 6;
          if (Math.hypot(b.x - e.x, b.y - ey) < er + b.r) {
            damageEnemy(e, st.ranged, b.x - b.vx * 0.05, b.y - b.vy * 0.05, 60);
            b.hit.push(e);
            if (b.hit.length > st.pierce) { b.dead = true; break; }
          }
        }
        // shots knock berries off bushes too
        for (const bu of Wd.bushes) if (!b.dead && bu.berries > 0 && Math.hypot(b.x - bu.x, b.y + 16 - bu.y) < 26) { shakeBush(bu); b.dead = true; }
      }
      bolts = bolts.filter((b) => !b.dead);
      for (const o of orbs) {
        o.t += dt; o.x += o.vx * dt; o.y += o.vy * dt;
        if (o.t > o.life || Wd.hitsSolid(o.x, o.y + 22, 2)) { o.dead = true; continue; }
        if (P.downT <= 0 && Math.hypot(o.x - P.x, o.y - (P.y - 24)) < o.r + 14) { if (hurtPlayer(o.dmg, o.x, o.y)) o.dead = true; else if (P.dodgeT <= 0) o.dead = true; }
      }
      orbs = orbs.filter((o) => !o.dead);
      for (const r of rings) {
        r.t += dt;
        const k = Math.min(1, r.t / r.life), rad = r.r + (r.max - r.r) * k;
        r.cur = rad;
        if (!r.hit && P.downT <= 0) {
          const d = Math.hypot(P.x - r.x, P.y - r.y);
          if (r.kind === "pollen" ? d < rad : Math.abs(d - rad) < 22) { if (hurtPlayer(r.dmg, r.x, r.y)) r.hit = true; }
        }
      }
      rings = rings.filter((r) => r.t < r.life);
      for (const w of wells) {
        w.t += dt; w.tick -= dt;
        if (w.tick <= 0) { w.tick = 0.5; for (const e of enemies) if (e.alive && e.spawnT <= 0 && Math.hypot(e.x - w.x, e.y - w.y) < w.r) damageEnemy(e, 4 + st.ranged * 0.2, w.x, w.y, 0); }
        if (Math.random() < 0.5) parts.push({ x: w.x + Math.cos(w.t * 5) * w.r * 0.8, y: w.y + Math.sin(w.t * 5) * w.r * 0.5, vx: 0, vy: 0, t: 0, life: 0.5, size: 3, c: "#cdb6ec", swirl: w });
      }
      wells = wells.filter((w) => w.t < w.life);
      for (const t of teles) t.t += dt;
      teles = teles.filter((t) => t.t < t.life);
      for (const p of portals) p.t += dt;
      portals = portals.filter((p) => p.t < p.life);
    }

    // ---------- the explorer ----------
    function hurtPlayer(dmg, fromX, fromY) {
      if (P.hurtT > 0 || P.dodgeT > 0 || P.downT > 0 || missionDone) return false;
      const real = Math.max(1, Math.round(dmg * D.dmg * (1 - st.reduce)));
      P.hp -= real; P.hurtT = 0.75; P.flashT = 0.15;
      const l = Math.hypot(P.x - fromX, P.y - fromY) || 1;
      Wd.move(P, (P.x - fromX) / l * 22, (P.y - fromY) / l * 22, PR);
      S.sfx("hurt"); shake(5);
      addText(P.x, P.y - 70, "-" + real, "#ff7aa2", 16);
      if (P.hp <= 0) { P.hp = 0; P.downT = 2.2; stats.downs++; S.sfx("down"); say("Oof! Back to the last safe spot…", 2.2); }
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
      P.swingT = 0.2; P.swingAng = Math.atan2(P.fy, P.fx); P.swingArc = st.meleeArc * (third ? 1.15 : 1); P.swingBig = third;
      S.sfx(third ? "swing3" : "swing");
      const range = third ? 80 : 70;
      let hits = 0;
      const list = boss && boss.alive ? enemies.concat([boss]) : enemies;
      for (const e of list) {
        if (!e.alive || e.spawnT > 0) continue;
        const ex = e.x - P.x, ey = (e.boss ? e.y - 20 : e.y) - P.y, d = Math.hypot(ex, ey) - (e.boss ? 46 : e.r);
        if (d > range) continue;
        let da = Math.atan2(ey, ex) - P.swingAng; da = Math.atan2(Math.sin(da), Math.cos(da));
        if (Math.abs(da) > P.swingArc / 2 && d > 12) continue;
        if (damageEnemy(e, st.melee * (third ? 1.6 : 1), P.x, P.y, third ? 300 : 150, third ? "big" : "hit")) hits++;
      }
      for (const bu of Wd.bushes) if (bu.berries > 0 && Math.hypot(bu.x - P.x, bu.y - P.y) < range + 22) shakeBush(bu);
      if (hits) { hitStop = third ? 0.07 : 0.04; shake(third ? 4 : 2); }
    }
    function shoot() {
      if (P.charges <= 0 || P.dodgeT > 0 || P.shotT > 0) return;
      P.charges--; P.regenT = 0.45; P.shotT = 0.16;
      // Smart auto-aim (teacher's choice, Dec 2026): the blaster shoots the target shown by the ring,
      // whichever way you're walking. With no enemy in range it fires straight ahead.
      let ux = P.fx, uy = P.fy;
      const tgt = aimTarget();
      if (tgt) {
        const tx = tgt.x - P.x, ty = aimY(tgt) - (P.y - 34), l = Math.hypot(tx, ty) || 1; ux = tx / l; uy = ty / l;
        if (!P.moving) faceToward(tx, ty);
      }
      const mk = (ax) => { const c = Math.cos(ax), s = Math.sin(ax); const vx = ux * c - uy * s, vy = ux * s + uy * c; bolts.push({ x: P.x + vx * 20, y: P.y - 34 + vy * 20, vx: vx * 640, vy: vy * 640, r: 6, t: 0, life: 0.95, hit: [], tgt }); };
      if (st.twin) { mk(-0.08); mk(0.08); } else mk(0);
      S.sfx("shoot");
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
    function gadget() {
      if (P.gadgetCd > 0 || P.downT > 0) return;
      // Gravity Well: lands ahead of you (or on the closest crowd) and pulls enemies together
      let x = P.x + P.fx * 150, y = P.y + P.fy * 150;
      const tgt = nearestEnemy(300, 1.2);
      if (tgt && !tgt.boss) { x = tgt.x; y = tgt.y; }
      wells.push({ x, y, r: 170, t: 0, life: 3.2, tick: 0.2 });
      P.gadgetCd = 12;
      S.sfx("gadget"); shake(2);
      burst(x, y, 18, ["#cdb6ec", "#bff7f0", "#ffffff"], 180, 0.6, 4);
    }
    function shakeBush(bu) {
      if (bu.berries <= 0) return;
      bu.berries = 0; bu.kind = "bushBare"; bu.shakeT = 0.4;
      dropBerry(bu.x + rnd(-20, 20), bu.y + 30);
      burst(bu.x, bu.y - 20, 8, ["#a6d67f", "#ff8fa8"], 100, 0.5, 3);
    }
    function dropBerry(x, y) { pickups.push({ kind: "berry", x, y, t: 0, vy: -120, z: 0 }); }
    function dropItem(x, y, item) { pickups.push({ kind: "item", item, x, y, t: 0, vy: -220, z: 0 }); S.sfx("loot" + item.rarity); }
    // dyes, decorations and seeds (picked by the page, which knows what the student already has)
    function dropTreasure(x, y, tr) { if (!tr) return; pickups.push({ kind: "treasure", tr, x, y, t: 0, vy: -220, z: 0 }); S.sfx("loot" + tr.rarity); }
    function interactTarget() {
      if (shipLand && shipLand.landed && Math.hypot(P.x - shipLand.x, P.y - (shipLand.y + 40)) < 170) return { kind: "ship", label: "Fly home" };
      if (pedestal && boss && boss.shield && Math.hypot(P.x - pedestal.x, P.y - pedestal.y) < 80) return { kind: "lock", label: "Open the shield lock" };
      if (!Wd.beacon.lit && Math.hypot(P.x - Wd.beacon.x, P.y - Wd.beacon.y) < 90) return { kind: "beacon", label: "Light the beacon (saves)" };
      for (const c of Wd.crates) if (!c.open && Math.hypot(P.x - c.x, P.y - c.y) < 70) return { kind: "crate", c, label: "Open the crate" };
      return null;
    }
    function interact() {
      const it = interactTarget();
      if (!it) return;
      if (it.kind === "crate") {
        it.c.open = true; stats.crates++; S.sfx("crate");
        burst(it.c.x, it.c.y - 20, 12, ["#f1dcbc", "#ffffff", "#5ff0e0"], 160, 0.5, 4);
        const tr = Math.random() < 0.45 && opts.rollTreasure ? opts.rollTreasure({}) : null;
        if (tr) dropTreasure(it.c.x, it.c.y + 20, tr); else dropItem(it.c.x, it.c.y + 20, L.make({ level: 1, minRarity: Math.random() < 0.5 ? 1 : 0 }));
      } else if (it.kind === "beacon") {
        Wd.beacon.lit = true; respawn = { x: Wd.beacon.x - 70, y: Wd.beacon.y + 60 };
        S.sfx("beacon"); burst(Wd.beacon.x, Wd.beacon.y - 88, 30, ["#ffe08a", "#ffffff", "#5ff0e0"], 220, 0.9, 4);
        P.hp = st.maxHp;
        say("Beacon lit! Your progress is saved here.", 3, "good");
        setObjective();
        if (hooks.onCheckpoint) hooks.onCheckpoint(snapshot("cp1"));
      } else if (it.kind === "lock") {
        openMath();
      } else if (it.kind === "ship") {
        finishMission();
      }
    }
    function openMath() {
      if (mathOpen) return;
      mathOpen = true; keys.clear();
      S.duck(true);
      if (hooks.onMath) hooks.onMath(true);
      MML.strandedMath.open({
        tier: opts.tier || 1, title: "Shield lock",
        sub: "Solve it to break Tinkerbolt's shield. The fight waits for you.",
        onDone(res) {
          mathOpen = false; S.duck(false); keys.clear();
          stats.mathWrong += res.wrong || 0;
          if (hooks.onMath) hooks.onMath(false, res);
          if (res.solved && boss && boss.shield) breakShield();
          last = performance.now();
        },
      });
    }
    function finishMission() {
      if (missionDone) return;
      missionDone = true;
      S.sfx("engine");
      if (hooks.onComplete) hooks.onComplete(summary());
    }
    function summary() {
      return { time: Math.round(time), kills: stats.kills, downs: stats.downs, loot: stats.loot.slice(), treasures: stats.treasures.slice(), mathRight: stats.mathRight, mathWrong: stats.mathWrong, crates: stats.crates, difficulty: opts.difficulty };
    }
    // What gets saved at a checkpoint (and on "Save and quit")
    function snapshot(cp) {
      return {
        mission: "meadow", cp: cp || (Wd.beacon.lit ? "cp1" : "start"),
        cleared: Object.keys(zoneState).filter((id) => zoneState[id].status === "cleared"),
        crates: Wd.crates.filter((c) => c.open).map((c) => c.id),
        bushes: Wd.bushes.filter((b) => b.berries <= 0).map((b) => b.id),
        time: Math.round(time), kills: stats.kills, downs: stats.downs, mathRight: stats.mathRight, mathWrong: stats.mathWrong, crateCount: stats.crates,
        at: Date.now(),
      };
    }

    // ---------- pickups ----------
    function updatePickups(dt) {
      for (const p of pickups) {
        p.t += dt;
        if (p.vy < 400 || p.z > 0) { p.z = Math.max(0, p.z - p.vy * dt); p.vy += 900 * dt; if (p.z <= 0 && p.vy > 0) { p.z = 0; p.vy = p.vy > 200 ? -p.vy * 0.35 : 400; } }
        if (P.downT > 0 || p.t < 0.45) continue;
        const d = Math.hypot(P.x - p.x, P.y - p.y);
        if (d < 70 && p.kind !== "core") { p.x += (P.x - p.x) * Math.min(1, dt * 8); p.y += (P.y - p.y) * Math.min(1, dt * 8); }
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
            say("Star Core recovered! Your ship is flying over to pick you up…", 4, "good");
            setObjective();
            setTimeout(() => { if (!stopped) shipLand = { x: Wd.N.boss.x, y: Wd.N.boss.y - 20, t: 0, landed: false }; }, 1800);
            if (hooks.onCheckpoint) hooks.onCheckpoint(snapshot("boss"));
          }
        }
      }
      pickups = pickups.filter((p) => !p.dead);
    }

    // ---------- zones, gates and the tutorial ----------
    const TUTORIAL = [
      "Your ship bumped down on a sunny floating meadow. The Star Core rolled away!",
      "Move with WASD or the arrow keys.",
      "J swings your sword. K shoots: the blaster aims at the enemy with the ring. Space rolls out of danger.",
    ];
    function updateZones(dt) {
      if (tutorial < TUTORIAL.length) {
        tutorialT -= dt;
        if (tutorialT <= 0) { say(TUTORIAL[tutorial], tutorial === 0 ? 4.5 : 4); tutorialT = tutorial === 0 ? 4.6 : 4.2; tutorial++; }
      }
      for (const z of Wd.zones) {
        const s = zoneState[z.id];
        if (s.status === "idle" && Math.hypot(P.x - z.n.x, P.y - z.n.y) < z.n.r * 0.78 && P.downT <= 0) {
          s.status = "active"; s.wave = -1; s.waitT = 0.5;
          say(z.hint, 4.2);
          tutorial = 99;
        }
        if (s.status !== "active") continue;
        const alive = enemies.some((e) => e.alive && e.zone === z.id);
        if (alive) continue;
        s.waitT -= dt;
        if (s.waitT > 0) continue;
        if (s.wave + 1 < z.waves.length) { s.wave++; spawnWave(z, s.wave); s.waitT = 1.2; if (z.waveHints && z.waveHints[s.wave]) say(z.waveHints[s.wave], 4.2); }
        else {
          s.status = "cleared";
          const g = Wd.gates.find((gg) => gg.id === z.gate);
          if (g) { g.open = true; S.sfx("gate"); burst((g.ax + g.bx) / 2, (g.ay + g.by) / 2 - 20, 24, ["#5ff0e0", "#ffffff"], 200, 0.8, 4); }
          say(z.id === "z4" ? "The way to Tinkerbolt is open!" : "Area cleared! The light gate is open.", 3, "good");
          setObjective();
        }
      }
      for (const g of Wd.gates) g.fade += ((g.open ? 1 : 0) - g.fade) * Math.min(1, dt * 4);
      if (!boss && zoneState.z4.status === "cleared" && Math.hypot(P.x - Wd.N.boss.x, P.y - Wd.N.boss.y) < Wd.N.boss.r * 0.72 && !coreTaken) startBoss();
      if (shipLand && !shipLand.landed) {
        shipLand.t += dt;
        if (shipLand.t > 2.6) { shipLand.landed = true; S.sfx("bump"); shake(4); setObjective(); say("Your ship landed! Press E next to it to fly home.", 4, "good"); }
      }
      // creek sound gets louder near the water
      const cd = Wd.segDist(P.x, P.y, Wd.CREEK.x1, Wd.CREEK.y1, Wd.CREEK.x2, Wd.CREEK.y2);
      S.water(Math.max(0, 1 - cd / 600));
    }

    // ---------- one step of the game ----------
    function update(dt) {
      time += dt;
      // timers
      for (const k of ["hurtT", "flashT", "dodgeCd", "swingCd", "comboT", "swingT", "gadgetCd", "shotT"]) P[k] = Math.max(0, P[k] - dt);
      if (P.charges < P.maxCharges) { P.regenT -= dt; if (P.regenT <= 0) { P.charges++; P.regenT = st.recharge; } }
      if (P.downT > 0) {
        P.downT -= dt;
        if (P.downT <= 0) { P.x = respawn.x; P.y = respawn.y; P.hp = st.maxHp; P.hurtT = 1.5; S.sfx("heal"); burst(P.x, P.y - 30, 20, ["#ffffff", "#c9f2d9", "#ffe08a"], 160, 0.7, 4); }
      } else if (!missionDone) {
        // movement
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
          const l = Math.hypot(mx, my), sp = (P.speedT > 0 ? 250 : 205) * (P.swingT > 0 ? 0.55 : 1);
          if (P.swingT <= 0) faceToward(mx, my);
          Wd.move(P, mx / l * sp * dt, my / l * sp * dt, PR);
          P.moving = true; P.walk += dt * sp / 46;
        } else P.moving = false;
        if (keys.has("j")) swing();
        if (keys.has("k")) shoot();
      }
      for (const e of enemies) if (e.alive) updateEnemy(e, dt);
      enemies = enemies.filter((e) => e.alive);
      updateBoss(dt);
      updateShots(dt);
      updatePickups(dt);
      updateZones(dt);
      for (const p of parts) {
        p.t += dt;
        if (p.swirl) { const a = Math.atan2(p.y - p.swirl.y, p.x - p.swirl.x) + dt * 4, r = Math.hypot(p.x - p.swirl.x, p.y - p.swirl.y) * (1 - dt * 1.5); p.x = p.swirl.x + Math.cos(a) * r; p.y = p.swirl.y + Math.sin(a) * r; }
        else { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= Math.pow(0.05, dt); p.vy = p.vy * Math.pow(0.05, dt) + (p.grav ? 500 * dt : 0); }
      }
      parts = parts.filter((p) => p.t < p.life);
      for (const t of texts) t.t += dt;
      texts = texts.filter((t) => t.t < 0.9);
      if (banner) { banner.t += dt; if (banner.t > banner.life) banner = null; }
      prompt = P.downT > 0 || mathOpen ? null : interactTarget();
      if (pedestal) pedestal.t += dt;
      // camera follows the explorer smoothly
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
    // The ground tiles are drawn at exactly the screen's scale, so each frame is a straight copy (no resizing).
    // Very large screens use at most double size tiles, stretched a little.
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
        const glow = ctx.createRadialGradient(p.x, y - 6, 2, p.x, y - 6, 46); glow.addColorStop(0, "rgba(255,220,120,0.9)"); glow.addColorStop(1, "rgba(255,220,120,0)");
        ctx.fillStyle = glow; A.ell(ctx, p.x, y - 6, 46, 46); ctx.fill();
        ctx.fillStyle = "#ffd36b"; A.star(ctx, p.x, y - 8, 16, 7, 5); ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = "rgba(255,240,200,0.5)"; ctx.fillRect(p.x - 3, y - 200, 6, 190);
        return;
      }
      const rarity = p.kind === "treasure" ? p.tr.rarity : p.item.rarity;
      const R = A.RARITY[rarity];
      // a beam of light so loot is easy to spot; taller for rarer loot
      const beamH = [36, 70, 110, 170][rarity];
      ctx.drawImage(glowSprite("beam" + rarity, R.glow), p.x - 7, y - beamH, 14, beamH);
      ctx.drawImage(glowSprite("dot" + rarity, R.glow, true), p.x - 24, y - 24, 48, 48);
      ctx.save(); ctx.translate(p.x, y);
      if (p.kind === "treasure") drawTreasureIcon(ctx, p.tr); else drawItemIcon(ctx, p.item.slot, p.item.rarity);
      ctx.restore();
      if (rarity >= 2 && Math.random() < 0.25 + rarity * 0.1 && parts.length < 240) parts.push({ x: p.x + rnd(-14, 14), y: y + rnd(-14, 8), vx: 0, vy: -30, t: 0, life: 0.6, size: 2.5, c: rarity === 3 ? "#ffe08a" : "#ffffff", star: true });
    }
    // Soft glows made once and reused (making gradients every frame is slow on Chromebooks)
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
      drawShadow(e.x, e.y, e.r * 1.05, e.r * 0.38, e.fly ? 0.14 : 0.22);
      ctx.save(); ctx.translate(e.x, e.y);
      if (e.stunT > 0) ctx.rotate(Math.sin(time * 18) * 0.06);
      if (e.type === "bloblet") A.drawBloblet(ctx, e.t, e.hue, e.state === "hop" ? -0.3 : sq);
      else if (e.type === "buzzbot") A.drawBuzzbot(ctx, e.t, e.state === "charge" ? 1 : 0);
      else if (e.type === "rollbot") A.drawRollbot(ctx, e.t, e.roll, e.state === "windup" ? 1 : 0, e.dirx);
      else if (e.type === "puffcap") A.drawPuffcap(ctx, e.t, e.state === "swell" ? Math.min(1, 1 - e.st / (1.0 * D.tele)) : sq * 0.3);
      if (e.flash > 0) { ctx.globalAlpha = e.flash / 0.12 * 0.55; ctx.fillStyle = "#ffffff"; A.ell(ctx, 0, e.fly ? -24 : -e.r * 0.9, e.r * 1.1, e.r * 1.05); ctx.fill(); ctx.globalAlpha = 1; }
      if (e.stunT > 0) { ctx.fillStyle = "#ffd36b"; for (let i = 0; i < 3; i++) { const a = time * 5 + i * TAU / 3; A.star(ctx, Math.cos(a) * 14, -e.r * 2.4 + Math.sin(a) * 4, 4, 1.8, 5); ctx.fill(); } }
      ctx.restore();
      // small health bar once hurt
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
      A.drawTinkerbolt(ctx, b.t, { arm: b.arm, shield: b.shield, stunned: b.stunT > 0 });
      if (b.flash > 0) { ctx.globalAlpha = b.flash / 0.12 * 0.35; ctx.fillStyle = "#fff"; A.ell(ctx, 0, -52, 47, 41); ctx.fill(); ctx.globalAlpha = 1; }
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
      // posts at both ends and a shimmering wall of light between them while closed
      const a = 1 - g.fade;
      if (a > 0.02) {
        ctx.globalAlpha = a;
        ctx.lineCap = "round";
        // soft glow on the ground, then a bright line, then little light pillars rising from it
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
    function drawPlayer() {
      if (P.downT > 0) {
        // knocked out: a little sit-down with stars, then a soft sparkle back at the last safe spot
        drawShadow(P.x, P.y, 18, 6);
        ctx.save(); ctx.translate(P.x, P.y); ctx.rotate(P.fx >= 0 ? 1.2 : -1.2);
        A.drawExplorerAt(ctx, 0, 0, { look: opts.look, colors: opts.colors, face: "down", alpha: Math.min(1, P.downT) }); ctx.restore();
        ctx.fillStyle = "#ffd36b"; for (let i = 0; i < 3; i++) { const a = time * 5 + i * TAU / 3; A.star(ctx, P.x + Math.cos(a) * 16, P.y - 46 + Math.sin(a) * 5, 5, 2.2, 5); ctx.fill(); }
        return;
      }
      drawShadow(P.x, P.y, 16, 5.5);
      const blink = P.hurtT > 0 && P.flashT <= 0 && Math.floor(time * 20) % 2 === 0;
      A.drawExplorerAt(ctx, P.x, P.y, {
        look: opts.look, colors: opts.colors, face: P.face, t: time, walk: P.walk, moving: P.moving && P.dodgeT <= 0,
        flash: P.flashT > 0, alpha: blink ? 0.45 : 1, squash: P.dodgeT > 0 ? 0.18 * P.dodgeT / 0.28 : 0,
        lean: P.swingT > 0 ? 0.12 : P.shotT > 0.08 ? 0.05 : 0,
      });
      ctx.save(); ctx.translate(P.x, P.y);
      // blaster flash in the hand
      if (P.shotT > 0.08) { ctx.fillStyle = "rgba(190,255,248,0.9)"; A.ell(ctx, P.fx * 22, -34 + P.fy * 12, 6, 6); ctx.fill(); }
      ctx.restore();
      // sword swing: a soft glowing arc
      if (P.swingT > 0) {
        const k = 1 - P.swingT / 0.2, r = P.swingBig ? 74 : 64, half = P.swingArc / 2, a0 = P.swingAng - half, a1 = a0 + P.swingArc * Math.min(1, k * 1.6);
        ctx.save(); ctx.translate(P.x, P.y - 22); ctx.scale(1, 0.78);
        ctx.strokeStyle = `rgba(150,250,240,${0.85 - k * 0.6})`; ctx.lineWidth = P.swingBig ? 14 : 10; ctx.lineCap = "round";
        ctx.beginPath(); ctx.arc(0, 0, r - 12, a0, a1); ctx.stroke();
        ctx.strokeStyle = `rgba(255,255,255,${0.9 - k * 0.7})`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r - 10, a0, a1); ctx.stroke();
        ctx.restore();
      }
    }
    // the ship that comes to pick you up has the Star Core back in it
    const landParts = () => Array.from(new Set([...(opts.parts || []), "core"]));
    function drawShipFlying() {
      // The ship flies in, wobbles and lands (it only appears in transitions and at the end)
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
      // ground chunks are drawn at their own scale, then stretched to the screen scale
      if (gs === scale) Wd.drawGround(ctx, camX, camY, vw, vh, gs);
      else { ctx.save(); ctx.scale(scale / gs, scale / gs); Wd.drawGround(ctx, camX, camY, vw, vh, gs); ctx.restore(); }
      ctx.setTransform(scale, 0, 0, scale, -camX * scale, -camY * scale);
      const inView = (x, y, m = 200) => x > camX - m && x < camX + vw + m && y > camY - m && y < camY + vh + m * 1.5;
      // things on the ground
      for (const w of wells) {
        const k = Math.min(1, w.t * 3) * (w.t > w.life - 0.4 ? (w.life - w.t) / 0.4 : 1);
        const gr = ctx.createRadialGradient(w.x, w.y, 4, w.x, w.y, w.r); gr.addColorStop(0, `rgba(150,110,220,${0.55 * k})`); gr.addColorStop(0.6, `rgba(190,170,240,${0.25 * k})`); gr.addColorStop(1, "rgba(200,190,250,0)");
        ctx.fillStyle = gr; A.ell(ctx, w.x, w.y, w.r, w.r * 0.62); ctx.fill();
        ctx.strokeStyle = `rgba(255,255,255,${0.7 * k})`; ctx.lineWidth = 2;
        for (let i = 0; i < 3; i++) { const a = w.t * 4 + i * TAU / 3; ctx.beginPath(); ctx.ellipse(w.x, w.y, w.r * 0.55, w.r * 0.34, 0, a, a + 1.4); ctx.stroke(); }
      }
      for (const t of teles) {
        const k = t.t / t.life;
        if (t.kind === "circle") {
          ctx.fillStyle = `rgba(255,140,150,${0.12 + k * 0.18})`; A.ell(ctx, t.x, t.y, t.r, t.r * 0.62); ctx.fill();
          ctx.strokeStyle = `rgba(255,110,130,${0.5 + k * 0.4})`; ctx.lineWidth = t.strong ? 3 : 2; ctx.stroke();
          ctx.fillStyle = `rgba(255,140,150,${0.25})`; A.ell(ctx, t.x, t.y, t.r * k, t.r * 0.62 * k); ctx.fill();
        } else {
          const w = t.wide ? 70 : 34;
          ctx.save(); ctx.translate(t.x, t.y); ctx.rotate(Math.atan2(t.dy, t.dx));
          ctx.fillStyle = `rgba(255,140,150,${0.14 + k * 0.2})`; A.rr(ctx, 0, -w / 2, t.len, w, w / 2); ctx.fill();
          ctx.fillStyle = `rgba(255,120,140,${0.3})`; A.rr(ctx, 0, -w / 2, t.len * k, w, w / 2); ctx.fill();
          ctx.restore();
        }
      }
      for (const r of rings) {
        const k = r.t / r.life;
        if (r.kind === "shock") { ctx.strokeStyle = `rgba(240,210,170,${0.9 - k * 0.7})`; ctx.lineWidth = 18; A.ell(ctx, r.x, r.y, r.cur, r.cur * 0.62); ctx.stroke(); ctx.strokeStyle = `rgba(255,255,255,${0.8 - k * 0.7})`; ctx.lineWidth = 4; ctx.stroke(); }
        else { ctx.fillStyle = `rgba(255,230,140,${0.35 * (1 - k)})`; A.ell(ctx, r.x, r.y, r.cur, r.cur * 0.62); ctx.fill(); }
      }
      for (const p of portals) {
        const k = p.t / p.life;
        ctx.strokeStyle = `rgba(205,182,236,${1 - k})`; ctx.lineWidth = 3; A.ell(ctx, p.x, p.y, 24 * (0.4 + k), 10 * (0.4 + k)); ctx.stroke();
        ctx.fillStyle = `rgba(255,255,255,${0.7 * (1 - k)})`; A.star(ctx, p.x, p.y - 20 - k * 20, 8 * (1 - k) + 2, 3, 4); ctx.fill();
      }
      if (pedestal) {
        const g = 0.5 + Math.sin(pedestal.t * 4) * 0.3;
        ctx.fillStyle = `rgba(95,240,224,${g * 0.35})`; A.ell(ctx, pedestal.x, pedestal.y, 52, 20); ctx.fill();
      }
      // the blaster's target ring (shows who K will hit)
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
      // standing things, sorted by how far down the screen they are
      const list = [];
      for (const o of Wd.decor) if (inView(o.x, o.y)) list.push({ y: o.y, o, k: "decor" });
      for (const g of Wd.gates) if (inView(g.x, g.y, 260)) list.push({ y: g.y, o: g, k: "gate" });
      for (const e of enemies) list.push({ y: e.y, o: e, k: "enemy" });
      if (boss && boss.alive) list.push({ y: boss.y, o: boss, k: "boss" });
      for (const p of pickups) list.push({ y: p.y, o: p, k: "pickup" });
      if (pedestal) list.push({ y: pedestal.y, o: pedestal, k: "pedestal" });
      if (shipLand) list.push({ y: shipLand.y, o: shipLand, k: "ship" });
      list.push({ y: P.y, o: P, k: "player" });
      list.sort((a, b) => a.y - b.y);
      for (const it of list) {
        const o = it.o;
        if (it.k === "decor") {
          const kind = o.kind === "crate" ? (o.open ? "crateOpen" : "crate") : o.kind === "beacon" ? "beacon" : o.kind;
          if (!A.props[kind]) continue;
          let dx = 0;
          if (o.shakeT > 0) { o.shakeT -= 1 / 60; dx = Math.sin(time * 50) * 2; }
          if (kind === "ship") { ctx.save(); ctx.translate(o.x, o.y); A.drawShip(ctx, opts.parts || [], time); ctx.restore(); } // shows the student's repairs
          else drawProp(kind, o.x + dx, o.y, camX, camY);
          if (o.kind === "beacon") {
            const lit = o.lit, gl = lit ? 0.75 + Math.sin(time * 3) * 0.2 : 0.25;
            const gr = ctx.createRadialGradient(o.x, o.y - 88, 2, o.x, o.y - 88, lit ? 60 : 22);
            gr.addColorStop(0, lit ? `rgba(255,225,120,${gl})` : "rgba(180,240,250,0.6)"); gr.addColorStop(1, "rgba(255,255,255,0)");
            ctx.fillStyle = gr; A.ell(ctx, o.x, o.y - 88, lit ? 60 : 22, lit ? 60 : 22); ctx.fill();
          }
        } else if (it.k === "gate") drawGate(o);
        else if (it.k === "enemy") drawEnemy(o);
        else if (it.k === "boss") drawBoss();
        else if (it.k === "pickup") drawPickup(o);
        else if (it.k === "pedestal") { drawProp("pedestal", o.x, o.y, camX, camY); ctx.fillStyle = `rgba(95,240,224,${0.5 + Math.sin(o.t * 6) * 0.3})`; A.star(ctx, o.x, o.y - 62 - Math.sin(o.t * 3) * 4, 8, 3.5, 4); ctx.fill(); }
        else if (it.k === "ship") { if (o.landed) { ctx.save(); ctx.translate(o.x, o.y); A.drawShip(ctx, landParts(), time); ctx.restore(); } else drawShipFlying(); }
        else drawPlayer();
      }
      // shots
      for (const b of bolts) {
        ctx.fillStyle = "rgba(95,240,224,0.35)"; A.ell(ctx, b.x - b.vx * 0.012, b.y - b.vy * 0.012, 10, 10); ctx.fill();
        ctx.fillStyle = "#e9fffb"; A.ell(ctx, b.x, b.y, 5.5, 5.5); ctx.fill(); ctx.strokeStyle = C.tealDeep; ctx.lineWidth = 1.5; ctx.stroke();
      }
      for (const o of orbs) {
        ctx.fillStyle = "rgba(255,150,170,0.3)"; A.ell(ctx, o.x, o.y, o.r + 6, o.r + 6); ctx.fill();
        ctx.fillStyle = "#ffd1dc"; A.ell(ctx, o.x, o.y, o.r, o.r); ctx.fill(); ctx.strokeStyle = "#f07c9a"; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = "#fff"; A.ell(ctx, o.x - 3, o.y - 3, 2.5, 2.5); ctx.fill();
      }
      // sparkles and dust
      for (const p of parts) {
        const k = 1 - p.t / p.life;
        ctx.globalAlpha = Math.max(0, k);
        ctx.fillStyle = p.c;
        if (p.star) { A.star(ctx, p.x, p.y, p.size * 1.6, p.size * 0.6, 4); ctx.fill(); }
        else { A.ell(ctx, p.x, p.y, p.size * (0.5 + k * 0.5), p.size * (0.5 + k * 0.5)); ctx.fill(); }
      }
      ctx.globalAlpha = 1;
      // floating numbers
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      for (const t of texts) {
        const k = t.t / 0.9;
        ctx.globalAlpha = 1 - k * k;
        ctx.font = `700 ${t.size}px Fredoka, Lexend, system-ui, sans-serif`;
        ctx.lineWidth = 3.5; ctx.strokeStyle = "rgba(70,60,80,0.75)"; ctx.strokeText(t.text, t.x, t.y - k * 30);
        ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y - k * 30);
      }
      ctx.globalAlpha = 1;
      // "E" prompt over the thing you can use
      if (prompt) {
        const tgt = prompt.kind === "crate" ? prompt.c : prompt.kind === "beacon" ? Wd.beacon : prompt.kind === "lock" ? pedestal : shipLand ? { x: shipLand.x, y: shipLand.y - 80 } : null;
        if (tgt) pill(tgt.x, tgt.y - (prompt.kind === "beacon" ? 130 : prompt.kind === "ship" ? 140 : 82), prompt.label); // the thing can vanish between steps
      }
      drawHud();
    }
    // Scenery: copy the picture made at the screen's scale onto whole pixels
    function drawProp(kind, x, y, camX, camY) {
      const p = A.props[kind], img = A.propAt(kind, scale);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(img, Math.round((x - p.ox - camX) * scale), Math.round((y - p.oy - camY) * scale));
      ctx.setTransform(scale, 0, 0, scale, -camX * scale, -camY * scale);
    }
    function pill(x, y, label) {
      ctx.font = "600 15px Fredoka, Lexend, system-ui, sans-serif";
      const w = ctx.measureText(label).width + 46, bob = Math.sin(time * 4) * 2;
      ctx.fillStyle = "rgba(255,255,255,0.95)"; A.rr(ctx, x - w / 2, y - 16 + bob, w, 32, 16); ctx.fill(); ctx.strokeStyle = "rgba(90,75,73,0.35)"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = C.tealDeep; A.rr(ctx, x - w / 2 + 6, y - 11 + bob, 22, 22, 6); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("E", x - w / 2 + 17, y + 1 + bob);
      ctx.fillStyle = "#4a3f3d"; ctx.textAlign = "left"; ctx.fillText(label, x - w / 2 + 36, y + 1 + bob);
    }

    // ---------- HUD (drawn in screen pixels) ----------
    function drawHud() {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      const u = Math.max(0.75, Math.min(1.4, canvas.height / 720));
      const F = (w, s) => `${w} ${Math.round(s * u)}px Fredoka, Lexend, system-ui, sans-serif`;
      const pad = 16 * u;
      // health
      const hw = 230 * u, hh = 22 * u, hx = pad + 30 * u, hy = pad + 6 * u;
      card(pad - 6 * u, pad - 6 * u, hw + 54 * u, 84 * u);
      ctx.fillStyle = "#ff8fa8"; heart(pad + 13 * u, hy + hh / 2, 11 * u);
      ctx.fillStyle = "rgba(90,75,73,0.15)"; A.rr(ctx, hx, hy, hw, hh, hh / 2); ctx.fill();
      const k = Math.max(0, P.hp / st.maxHp);
      ctx.fillStyle = k > 0.5 ? "#7fd6a0" : k > 0.25 ? "#ffd36b" : "#ff8fa8"; A.rr(ctx, hx, hy, Math.max(hh, hw * k), hh, hh / 2); if (k > 0) ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.45)"; A.rr(ctx, hx + 4, hy + 3, Math.max(0, hw * k - 8), hh * 0.3, hh * 0.15); if (k > 0.05) ctx.fill();
      ctx.font = F(700, 13); ctx.fillStyle = "#4a3f3d"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(`${Math.ceil(P.hp)} / ${Math.round(st.maxHp)}`, hx + hw / 2, hy + hh / 2 + 1);
      // blaster charges, dodge, gadget
      const ry = hy + hh + 14 * u;
      ctx.textAlign = "left"; ctx.font = F(600, 12); ctx.fillStyle = "#6b5d5a"; ctx.fillText("K", hx, ry + 8 * u);
      for (let i = 0; i < P.maxCharges; i++) { ctx.fillStyle = i < P.charges ? C.teal : "rgba(90,75,73,0.18)"; A.ell(ctx, hx + 20 * u + i * 13 * u, ry + 8 * u, 4.5 * u, 4.5 * u); ctx.fill(); }
      const gx = hx + 110 * u;
      icon(gx, ry - 4 * u, 26 * u, "Space", P.dodgeCd / st.rollCd, "#f2e2c0", u);
      icon(gx + 62 * u, ry - 4 * u, 26 * u, "1", P.gadgetCd / 12, "#cdb6ec", u, true);
      // objective (top middle)
      ctx.font = F(600, 16);
      const ow = Math.min(canvas.width * 0.5, ctx.measureText(objective).width + 50 * u);
      card(canvas.width / 2 - ow / 2, pad - 6 * u, ow, 36 * u);
      ctx.fillStyle = "#4a3f3d"; ctx.textAlign = "center"; ctx.fillText(objective, canvas.width / 2, pad + 12 * u, ow - 20 * u);
      // timer and menu hint (top right)
      const m = Math.floor(time / 60), s = Math.floor(time % 60);
      card(canvas.width - pad - 150 * u, pad - 6 * u, 150 * u + 6 * u, 36 * u);
      ctx.fillStyle = "#6b5d5a"; ctx.font = F(600, 14); ctx.textAlign = "center";
      ctx.fillText(`⏱ ${m}:${String(s).padStart(2, "0")}   ·   Esc menu`, canvas.width - pad - 72 * u, pad + 12 * u);
      // boss health
      if (boss && boss.alive && boss.state !== "intro") {
        const bw = Math.min(520 * u, canvas.width * 0.6), bx = canvas.width / 2 - bw / 2, by = pad + 42 * u;
        card(bx - 10 * u, by - 6 * u, bw + 20 * u, 46 * u);
        ctx.font = F(700, 14); ctx.fillStyle = "#4a3f3d"; ctx.textAlign = "left"; ctx.fillText("Tinkerbolt", bx, by + 8 * u);
        if (boss.shield) { ctx.fillStyle = C.tealDeep; ctx.textAlign = "right"; ctx.fillText("Shield up: find the lock!", bx + bw, by + 8 * u); }
        else if (boss.stunT > 0) { ctx.fillStyle = "#e0a000"; ctx.textAlign = "right"; ctx.fillText("Dizzy! Extra damage", bx + bw, by + 8 * u); }
        ctx.fillStyle = "rgba(90,75,73,0.15)"; A.rr(ctx, bx, by + 18 * u, bw, 12 * u, 6 * u); ctx.fill();
        ctx.fillStyle = boss.shield ? "#7fe8dc" : "#ff9fb8"; A.rr(ctx, bx, by + 18 * u, Math.max(12 * u, bw * Math.max(0, boss.hp / boss.maxHp)), 12 * u, 6 * u); ctx.fill();
        ctx.strokeStyle = "rgba(90,75,73,0.35)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(bx + bw * 0.55, by + 16 * u); ctx.lineTo(bx + bw * 0.55, by + 32 * u); ctx.stroke();
      }
      // banner messages
      if (banner) {
        const fade = Math.min(1, banner.t * 4, (banner.life - banner.t) * 3);
        ctx.globalAlpha = Math.max(0, fade);
        ctx.font = F(600, banner.kind === "boss" ? 22 : 19);
        const tw = Math.min(canvas.width * 0.8, ctx.measureText(banner.text).width + 60 * u), by = canvas.height * 0.74;
        ctx.fillStyle = banner.kind === "good" ? "rgba(225,250,235,0.96)" : banner.kind === "boss" ? "rgba(255,236,242,0.96)" : "rgba(255,255,255,0.95)";
        A.rr(ctx, canvas.width / 2 - tw / 2, by - 26 * u, tw, 52 * u, 26 * u); ctx.fill();
        ctx.strokeStyle = "rgba(90,75,73,0.2)"; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = "#4a3f3d"; ctx.textAlign = "center"; ctx.fillText(banner.text, canvas.width / 2, by + 1, tw - 30 * u);
        ctx.globalAlpha = 1;
      }
    }
    function card(x, y, w, h) { ctx.fillStyle = "rgba(255,255,255,0.86)"; A.rr(ctx, x, y, w, h, Math.min(18, h / 2)); ctx.fill(); ctx.strokeStyle = "rgba(90,75,73,0.15)"; ctx.lineWidth = 1.5; ctx.stroke(); }
    function heart(x, y, r) { ctx.beginPath(); ctx.moveTo(x, y + r * 0.8); ctx.bezierCurveTo(x - r * 1.4, y - r * 0.2, x - r * 0.6, y - r * 1.2, x, y - r * 0.4); ctx.bezierCurveTo(x + r * 0.6, y - r * 1.2, x + r * 1.4, y - r * 0.2, x, y + r * 0.8); ctx.fill(); }
    function icon(x, y, r, key, cd, col, u, well) {
      ctx.fillStyle = cd > 0 ? "rgba(90,75,73,0.12)" : col; A.ell(ctx, x + r / 2, y + r / 2, r / 2 + 2, r / 2 + 2); ctx.fill();
      if (cd > 0) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x + r / 2, y + r / 2); ctx.arc(x + r / 2, y + r / 2, r / 2 + 2, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - cd)); ctx.closePath(); ctx.fill(); }
      ctx.strokeStyle = "rgba(90,75,73,0.35)"; ctx.lineWidth = 1.2; A.ell(ctx, x + r / 2, y + r / 2, r / 2 + 2, r / 2 + 2); ctx.stroke();
      if (well) { ctx.strokeStyle = "#7a5fb0"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x + r / 2, y + r / 2, r * 0.25, 0, 4.5); ctx.stroke(); }
      else { ctx.fillStyle = "#6b5d5a"; ctx.beginPath(); ctx.moveTo(x + r * 0.3, y + r * 0.35); ctx.lineTo(x + r * 0.7, y + r * 0.5); ctx.lineTo(x + r * 0.3, y + r * 0.65); ctx.fill(); }
      ctx.font = `600 ${Math.round(11 * u)}px Fredoka, Lexend, system-ui, sans-serif`; ctx.fillStyle = "#6b5d5a"; ctx.textAlign = "center";
      ctx.fillText(key, x + r / 2, y + r + 12 * u);
    }

    // ---------- loop and input ----------
    function frame(now) {
      raf = requestAnimationFrame(frame);
      let dt = Math.min(0.1, (now - last) / 1000 || 0); last = now;
      if (paused || stopped || mathOpen) { draw(); return; }
      if (hitStop > 0) { hitStop -= dt; draw(); return; }
      acc += dt;
      let n = 0;
      while (acc >= 1 / 60 && n < 6) { update(1 / 60); acc -= 1 / 60; n++; }
      if (n === 6) acc = 0;
      draw();
      if ((warmT = (warmT + 1) % 8) === 0) Wd.warm(cam.x, cam.y, vw, vh, groundScale());
    }
    const GAME_KEYS = new Set(["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", "j", "k", " ", "1", "e"]);
    function onKeyDown(e) {
      if (paused || stopped || mathOpen) return;
      const k = e.key.toLowerCase();
      if (GAME_KEYS.has(k)) e.preventDefault();
      if (e.repeat) { if (["j", "k"].includes(k)) return; }
      keys.add(k);
      // a quick tap counts right away (holding keeps attacking in update)
      if (k === "j" && P.downT <= 0 && !missionDone) swing();
      else if (k === "k" && P.downT <= 0 && !missionDone) shoot();
      else if (k === " ") dodge();
      else if (k === "1") gadget();
      else if (k === "e") interact();
    }
    function onKeyUp(e) { keys.delete(e.key.toLowerCase()); }
    function onBlur() { keys.clear(); }
    addEventListener("keydown", onKeyDown);
    addEventListener("keyup", onKeyUp);
    addEventListener("blur", onBlur);
    addEventListener("resize", resize);
    resize();
    cam.x = P.x - vw / 2; cam.y = P.y - 30 - vh / 2;

    const game = {
      start() { last = performance.now(); raf = requestAnimationFrame(frame); },
      pause() { paused = true; keys.clear(); },
      resume() { paused = false; keys.clear(); last = performance.now(); },
      paused: () => paused,
      mathOpen: () => mathOpen,
      stop() {
        stopped = true; cancelAnimationFrame(raf);
        removeEventListener("keydown", onKeyDown); removeEventListener("keyup", onKeyUp); removeEventListener("blur", onBlur); removeEventListener("resize", resize);
      },
      resize,
      snapshot,
      summary,
      setGear(g) { gear = g; const oldMax = st.maxHp; st = L.stats(gear); P.hp = Math.min(st.maxHp, P.hp + Math.max(0, st.maxHp - oldMax)); },
      debug() {
        return { x: Math.round(P.x), y: Math.round(P.y), hp: P.hp, maxHp: st.maxHp, time: Math.round(time), enemies: enemies.length, zones: JSON.parse(JSON.stringify(zoneState)),
          gates: Wd.gates.map((g) => g.id + (g.open ? ":open" : ":closed")), boss: boss ? { hp: Math.round(boss.hp), max: boss.maxHp, shield: boss.shield, shieldDone: boss.shieldDone, alive: boss.alive, state: boss.state } : null,
          pickups: pickups.map((p) => p.kind), core: coreTaken, ship: shipLand ? shipLand.landed : null, done: missionDone, objective, prompt: prompt && prompt.kind, beacon: Wd.beacon.lit, stats: summary(), parts: parts.length, mathOpen };
      },
    };
    if (opts.test) {
      // Test helpers (demo mode only): jump around and speed things up
      game._test = {
        teleport(x, y) { P.x = x; P.y = y; cam.x = P.x - vw / 2; cam.y = P.y - 30 - vh / 2; },
        killAll() { for (const e of enemies) if (e.alive && e.spawnT <= 0) killEnemy(e); },
        hurtBoss(n) { if (boss && boss.alive) { boss.shield = false; damageEnemy(boss, n, boss.x, boss.y); } },
        setBossHp(f) { if (boss) boss.hp = boss.maxHp * f; },
        hp(v) { P.hp = v; },
        hurt(n) { P.hurtT = 0; P.dodgeT = 0; return hurtPlayer(n, P.x + 10, P.y); },
        pickupAll() { for (const p of pickups) { p.x = P.x; p.y = P.y; p.t = 1; } },
        key(k, down) { if (down) onKeyDown({ key: k, preventDefault() { }, repeat: false }); else onKeyUp({ key: k }); },
        state: () => ({ P, boss, enemies, pedestal, shipLand }),
        step(n = 60) { for (let i = 0; i < n; i++) update(1 / 60); draw(); },
      };
    }
    return game;
  }

  MML.strandedGame = { create, DIFF };
})(window.MML);
