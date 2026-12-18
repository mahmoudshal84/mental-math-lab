/* Stranded: placeholder art drawn with code (Phase 1)
   Same colors as the style guide (claude/STRANDED-STYLE-GUIDE.md). The real AI art replaces these in Phase 2.
   Art rules (teacher, Dec 2026): every character is faceless (no eyes or facial features).
   Girls: hijab covering hair, ears and neck, plus a niqab over nose and mouth, loose long clothes, boots.
   Boys: hood always up, cloth mask over nose and mouth, loose full-length trousers, boots.
   Critters are faceless too. Characters show feelings with body language and little effects. */
window.MML = window.MML || {};
(function (MML) {
  const C = {
    skin: "#f3c9a1", skinShade: "#e2b089",
    green: "#778c78", greenShade: "#627463", greenLight: "#8ea38f",   // girl's hijab and niqab, boy's mask
    mint: "#a8c697", mintShade: "#8eb07e", mintLight: "#c2dbb3",
    cream: "#fbead6", creamShade: "#e8d2b6",
    boot: "#eadcc4", bootShade: "#d3c0a2", sole: "#826c63",
    pack: "#8a6a52", packLight: "#b08f6b", strap: "#6f5443",
    teal: "#5ff0e0", tealDeep: "#2fc4b4",
    line: "#5b4b49",
    sky: "#9fd3f5", skyDeep: "#78bdee", cloud: "#ffffff",
    grass: "#b6dc85", grassShade: "#a2cd72", grassLight: "#c8e79b",
    path: "#f2e2c0", pathShade: "#e4cfa6",
    cliff: "#d9b58f", cliffShade: "#c39d78", cliffDark: "#ad8766",
    water: "#9fdcf0", waterDeep: "#7ccbe6",
    pink: "#f6b3c8", pinkShade: "#ec98b2", pinkLight: "#fbd3df",
    lav: "#cdb6ec", peach: "#ffd0a8", sun: "#ffe08a", coral: "#ff8f8f",
  };
  const TAU = Math.PI * 2;
  // Loot rarity colors: readable on light grass and on white cards
  const RARITY = [
    { name: "Common", color: "#8fa6a0", glow: "rgba(170,190,185,0.55)", text: "#5e7570" },
    { name: "Rare", color: "#4fa9f0", glow: "rgba(90,175,245,0.6)", text: "#2b7cc4" },
    { name: "Epic", color: "#b47cf0", glow: "rgba(185,130,245,0.65)", text: "#8a4fd0" },
    { name: "Legendary", color: "#ffb52e", glow: "rgba(255,190,60,0.75)", text: "#c98400" },
  ];

  function canvas(w, h) { const c = document.createElement("canvas"); c.width = Math.ceil(w); c.height = Math.ceil(h); return c; }
  function ell(ctx, x, y, rx, ry, rot = 0) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); }
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function fillStroke(ctx, fill, lw = 1.4, stroke = C.line) { ctx.fillStyle = fill; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = stroke; ctx.stroke(); } }
  // Small seeded random numbers, so scenery looks the same every time
  function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }

  /* =====================================================================
     Explorers (girl and boy), 4 directions, 8 walk frames + 2 idle frames
     Drawn with the feet at (0, 0). About 62 px tall.
     ===================================================================== */
  function legs(ctx, phase, dir, look, moving) {
    const s = moving ? Math.sin(phase * TAU) : 0;
    const side = dir === "left" || dir === "right";
    const L = { x: side ? -2 + s * 5 : -5, lift: moving ? Math.max(0, s) * 3 : 0 };
    const R = { x: side ? 2 - s * 5 : 5, lift: moving ? Math.max(0, -s) * 3 : 0 };
    const top = look === "girl" ? -16 : -24;
    for (const [leg, back] of [[L, true], [R, false]]) {
      if (side && back) ctx.globalAlpha = 0.92;
      // loose trousers, gathered at the boot
      ctx.beginPath();
      ctx.moveTo(leg.x - 5, top); ctx.lineTo(leg.x + 5, top);
      ctx.quadraticCurveTo(leg.x + 6.5, -9 - leg.lift, leg.x + 4, -6 - leg.lift);
      ctx.lineTo(leg.x - 4, -6 - leg.lift); ctx.quadraticCurveTo(leg.x - 6.5, -9 - leg.lift, leg.x - 5, top);
      fillStroke(ctx, C.mint);
      // boot
      const fx = side ? (dir === "right" ? 2 : -2) : 0;
      rr(ctx, leg.x - 4.5 + (side ? fx - 0.5 : 0), -8 - leg.lift, 9 + (side ? 2 : 0), 7, 2.5); fillStroke(ctx, C.boot);
      ctx.fillStyle = C.sole; ctx.fillRect(leg.x - 4.5 + (side ? fx - 0.5 : 0), -2.2 - leg.lift, 9 + (side ? 2 : 0), 2.2);
      ctx.fillStyle = C.mintShade; ctx.fillRect(leg.x - 3, -6.5 - leg.lift, 6, 1.4);
      ctx.globalAlpha = 1;
    }
  }
  function arm(ctx, x, y, swing, front, dir) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(swing);
    rr(ctx, -3.2, 0, 6.4, 13, 3); fillStroke(ctx, C.cream);
    ctx.fillStyle = C.mint; ctx.fillRect(-3.2, 9.5, 6.4, 2.6);          // mint cuff
    if (front) { ctx.fillStyle = C.teal; ctx.fillRect(-3.4, 8, 6.8, 1.6); } // gadget bracelet glow
    ell(ctx, 0, 14.5, 2.8, 2.6); fillStroke(ctx, C.skin, 1.1);
    ctx.restore();
  }
  function bodyGirl(ctx, dir) {
    // loose knee-length tunic over the trousers
    ctx.beginPath();
    ctx.moveTo(-8, -37); ctx.lineTo(8, -37); ctx.quadraticCurveTo(12, -24, 13, -15);
    ctx.quadraticCurveTo(0, -12.5, -13, -15); ctx.quadraticCurveTo(-12, -24, -8, -37);
    fillStroke(ctx, C.cream);
    ctx.save(); ctx.clip();
    ctx.fillStyle = C.mint; ctx.fillRect(-14, -18.5, 28, 5);        // mint hem
    if (dir === "down") { ctx.fillStyle = C.mintLight; ctx.fillRect(-10, -28, 6, 5); ctx.fillRect(4, -28, 6, 5); } // pockets
    if (dir !== "up") { ctx.fillStyle = C.mint; ctx.fillRect(dir === "down" ? -2 : -1, -36, 3, 20); }
    ctx.restore();
  }
  function bodyBoy(ctx, dir) {
    // hip-length zip-up explorer jacket
    rr(ctx, -10, -38, 20, 17, 5); fillStroke(ctx, C.cream);
    ctx.save(); rr(ctx, -10, -38, 20, 17, 5); ctx.clip();
    ctx.fillStyle = C.mint; ctx.fillRect(-11, -25, 22, 4);
    if (dir === "down") {
      ctx.fillStyle = C.mint; ctx.fillRect(-10, -38, 5, 13); ctx.fillRect(5, -38, 5, 13);
      ctx.fillStyle = C.mintLight; ctx.fillRect(-8.5, -29, 5, 4); ctx.fillRect(3.5, -29, 5, 4);
      ctx.strokeStyle = C.creamShade; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, -37); ctx.lineTo(0, -21); ctx.stroke();
    }
    ctx.restore();
  }
  function packStraps(ctx) {
    ctx.strokeStyle = C.strap; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-6.5, -37); ctx.lineTo(-7, -24); ctx.moveTo(6.5, -37); ctx.lineTo(7, -24); ctx.stroke();
    ctx.fillStyle = C.packLight; ctx.fillRect(-8.5, -32, 3.5, 2.5); ctx.fillRect(5, -32, 3.5, 2.5);
  }
  function backpack(ctx, x, w) {
    rr(ctx, x - w / 2, -40, w, 18, 4); fillStroke(ctx, C.pack);
    rr(ctx, x - w / 2 + 2, -33, w - 4, 8, 2); fillStroke(ctx, C.packLight, 1);
    ctx.fillStyle = C.teal; ctx.fillRect(x - 2.5, -31, 5, 3);
  }
  // Head. The face area is smooth and blank: no eyes, no features.
  function headGirl(ctx, dir) {
    const hy = -47;
    if (dir === "up") {
      ctx.beginPath(); ctx.moveTo(-13, hy); ctx.quadraticCurveTo(-15, -30, -12, -27); ctx.quadraticCurveTo(0, -23, 12, -27);
      ctx.quadraticCurveTo(15, -30, 13, hy); ctx.closePath(); fillStroke(ctx, C.green);
      ell(ctx, 0, hy, 13.5, 13); fillStroke(ctx, C.green);
      ctx.strokeStyle = C.greenShade; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(-6, hy + 4); ctx.quadraticCurveTo(0, hy + 9, 6, hy + 4); ctx.stroke();
      return;
    }
    const side = dir === "left" || dir === "right", fx = side ? (dir === "right" ? 4.5 : -4.5) : 0;
    // drape over the shoulders and chest (covers the neck fully)
    ctx.beginPath(); ctx.moveTo(-13, hy + 2); ctx.quadraticCurveTo(-15.5, -31, -11, -28.5); ctx.quadraticCurveTo(0, -24, 11, -28.5);
    ctx.quadraticCurveTo(15.5, -31, 13, hy + 2); ctx.closePath(); fillStroke(ctx, C.green);
    ell(ctx, 0, hy, 13.5, 13); fillStroke(ctx, C.green);
    ctx.strokeStyle = C.greenShade; ctx.lineWidth = 1.1;
    ctx.beginPath(); ctx.moveTo(-9, -31); ctx.quadraticCurveTo(0, -27.5, 9, -31); ctx.stroke();
    // face opening: a strip of plain skin above the niqab
    const rx = side ? 5.5 : 8, ry = 8.2;
    ell(ctx, fx, hy + 0.5, rx, ry); fillStroke(ctx, C.skin, 1.1);
    // niqab over the lower face
    ctx.save(); ell(ctx, fx, hy + 0.5, rx + 0.6, ry + 0.6); ctx.clip();
    ctx.fillStyle = C.green; ctx.fillRect(fx - rx - 2, hy + 1.5, rx * 2 + 4, ry + 4);
    ctx.fillStyle = C.greenLight; ctx.fillRect(fx - rx - 2, hy + 1.5, rx * 2 + 4, 1.1);
    ctx.restore();
    ctx.strokeStyle = C.line; ctx.lineWidth = 1.1; ell(ctx, fx, hy + 0.5, rx, ry); ctx.stroke();
    // a soft rim of the hijab around the face
    ctx.strokeStyle = C.greenShade; ctx.lineWidth = 2; ell(ctx, fx, hy + 0.5, rx + 1.6, ry + 1.6); ctx.stroke();
  }
  function headBoy(ctx, dir) {
    const hy = -47;
    if (dir === "up") {
      ell(ctx, 0, hy, 13.5, 13.5); fillStroke(ctx, C.mint);
      ctx.strokeStyle = C.mintShade; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(0, hy - 13); ctx.lineTo(0, hy + 10); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-9, hy + 9); ctx.quadraticCurveTo(0, hy + 15, 9, hy + 9); ctx.stroke();
      return;
    }
    const side = dir === "left" || dir === "right", fx = side ? (dir === "right" ? 4.5 : -4.5) : 0;
    // hood (always up)
    ctx.beginPath(); ctx.moveTo(-13.5, hy + 3); ctx.quadraticCurveTo(-14, -33, -8, -35); ctx.lineTo(8, -35); ctx.quadraticCurveTo(14, -33, 13.5, hy + 3); ctx.closePath();
    fillStroke(ctx, C.mint);
    ell(ctx, 0, hy - 0.5, 13.8, 13.8); fillStroke(ctx, C.mint);
    const rx = side ? 5.5 : 8.2, ry = 8.6;
    ell(ctx, fx, hy + 1, rx + 2.4, ry + 2.2); fillStroke(ctx, C.mintShade, 0);   // shadowed inside of the hood
    ell(ctx, fx, hy + 1, rx, ry); fillStroke(ctx, C.skin, 1.1);
    // cloth mask over the nose and mouth
    ctx.save(); ell(ctx, fx, hy + 1, rx + 0.6, ry + 0.6); ctx.clip();
    ctx.fillStyle = C.green; ctx.fillRect(fx - rx - 2, hy + 2.5, rx * 2 + 4, ry + 4);
    ctx.fillStyle = C.greenLight; ctx.fillRect(fx - rx - 2, hy + 2.5, rx * 2 + 4, 1);
    ctx.restore();
    ctx.strokeStyle = C.line; ctx.lineWidth = 1.1; ell(ctx, fx, hy + 1, rx, ry); ctx.stroke();
    ctx.strokeStyle = C.mintShade; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0, hy - 14); ctx.lineTo(0, hy - 10); ctx.stroke();
  }
  function drawExplorer(ctx, look, dir, phase, moving) {
    const bob = moving ? Math.abs(Math.sin(phase * TAU)) * -1.6 : Math.sin(phase * TAU) * 0.6;
    const side = dir === "left" || dir === "right";
    ctx.save();
    if (dir === "left") ctx.scale(-1, 1), dir = "right";
    const swing = moving ? Math.sin(phase * TAU) * 0.55 : 0;
    legs(ctx, phase, dir, look, moving);
    ctx.translate(0, bob);
    if (side) {
      backpack(ctx, -9, 9);
      arm(ctx, -1, -35, swing * 0.9, false, dir);
      if (look === "girl") bodyGirl(ctx, dir); else bodyBoy(ctx, dir);
      ctx.strokeStyle = C.strap; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-3, -37); ctx.lineTo(-4, -25); ctx.stroke();
      if (look === "girl") headGirl(ctx, dir); else headBoy(ctx, dir);
      arm(ctx, 1, -35, -swing * 0.9, true, dir);
    } else if (dir === "up") {
      arm(ctx, -10, -35, -swing * 0.5, false, dir); arm(ctx, 10, -35, swing * 0.5, true, dir);
      if (look === "girl") bodyGirl(ctx, dir); else bodyBoy(ctx, dir);
      if (look === "girl") headGirl(ctx, dir); else headBoy(ctx, dir);
      backpack(ctx, 0, 17);
    } else {
      backpack(ctx, 0, 21);
      if (look === "girl") bodyGirl(ctx, dir); else bodyBoy(ctx, dir);
      packStraps(ctx);
      arm(ctx, -10.5, -35, swing * 0.45 + 0.12, false, dir); arm(ctx, 10.5, -35, -swing * 0.45 - 0.12, true, dir);
      if (look === "girl") headGirl(ctx, dir); else headBoy(ctx, dir);
    }
    ctx.restore();
  }
  const explorerCache = new Map();
  // frame 0-7 = walking, 8-9 = standing (breathing); flash = white hit flash.
  // The picture is 128 x 168 (double size): draw it at 64 x 84 with the feet at (32, 78).
  function explorerSprite(look, dir, frame, flash) {
    const key = look + dir + frame + (flash ? "f" : "");
    let c = explorerCache.get(key);
    if (c) return c;
    c = canvas(128, 168);       // drawn at double size so it stays sharp when the game is scaled up
    const g = c.getContext("2d");
    g.scale(2, 2); g.translate(32, 78);
    const moving = frame < 8;
    drawExplorer(g, look, dir, moving ? frame / 8 : (frame - 8) / 2, moving);
    if (flash) { g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(255,255,255,0.85)"; g.fillRect(0, 0, 128, 168); }
    explorerCache.set(key, c);
    return c;
  }

  /* =====================================================================
     Critters and robots (all faceless)
     ===================================================================== */
  // Bloblet: a hopping jelly blob
  function drawBloblet(ctx, t, hue, squash) {
    const sx = 1 + squash * 0.25, sy = 1 - squash * 0.25;
    ctx.save(); ctx.scale(sx, sy);
    const col = hue === 1 ? ["#ffc1d6", "#f59ab8"] : hue === 2 ? ["#cdb6ec", "#ad92dc"] : ["#b7e8c8", "#8fd3aa"];
    ctx.beginPath(); ctx.moveTo(-15, 0); ctx.quadraticCurveTo(-17, -22, 0, -23); ctx.quadraticCurveTo(17, -22, 15, 0); ctx.quadraticCurveTo(0, 3, -15, 0);
    fillStroke(ctx, col[0], 1.5);
    ctx.fillStyle = col[1]; ctx.beginPath(); ctx.moveTo(-14, -2); ctx.quadraticCurveTo(0, 2, 14, -2); ctx.quadraticCurveTo(0, -5, -14, -2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.75)"; ell(ctx, -6, -15, 4, 2.6, -0.5); ctx.fill(); ell(ctx, -0.5, -18.5, 1.4, 1.1); ctx.fill();
    ctx.restore();
  }
  // Buzzbot: a little flying robot with a propeller and a glowing core
  function drawBuzzbot(ctx, t, charge) {
    const hover = Math.sin(t * 6) * 2;
    ctx.save(); ctx.translate(0, -24 + hover);
    ctx.strokeStyle = C.line; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -17); ctx.stroke();
    const w = Math.abs(Math.cos(t * 40)) * 13 + 2;
    ell(ctx, 0, -18, w, 2.6); fillStroke(ctx, "#ffffff", 1.1);
    ell(ctx, 0, 0, 13, 12); fillStroke(ctx, C.cream);
    ctx.fillStyle = C.peach; ctx.fillRect(-13, -1, 26, 3.5);
    ell(ctx, 0, 0.5, 5.5, 5.5); fillStroke(ctx, charge > 0 ? (Math.floor(t * 12) % 2 ? "#ffd36b" : "#fff3c4") : C.teal, 1.2);
    ell(ctx, -13, 2, 3, 2); fillStroke(ctx, C.mint, 1); ell(ctx, 13, 2, 3, 2); fillStroke(ctx, C.mint, 1);
    ctx.restore();
  }
  // Rollbot: a round rolling robot that winds up and charges
  function drawRollbot(ctx, t, roll, windup, dirx) {
    ctx.save(); ctx.translate(windup > 0 ? Math.sin(t * 60) * 1.5 : 0, -17);
    ell(ctx, 0, 0, 17, 17); fillStroke(ctx, "#ffe2c4", 1.5);
    ctx.save(); ell(ctx, 0, 0, 17, 17); ctx.clip();
    ctx.fillStyle = "#c9b3ec";
    for (let i = -2; i <= 2; i++) { const x = ((i * 11 + roll * 14 * dirx) % 44 + 66) % 44 - 22; ctx.fillRect(x - 2.5, -18, 5, 36); }
    ctx.restore();
    ctx.strokeStyle = C.line; ctx.lineWidth = 1.5; ell(ctx, 0, 0, 17, 17); ctx.stroke();
    ell(ctx, 0, -16, 6, 3.4); fillStroke(ctx, windup > 0 ? (Math.floor(t * 14) % 2 ? C.coral : "#ffd3d3") : C.teal, 1.2);
    ctx.restore();
  }
  // Puffcap: a fluffy mushroom critter that puffs out a ring of pollen
  function drawPuffcap(ctx, t, swell) {
    const s = 1 + swell * 0.22;
    ctx.save();
    rr(ctx, -6.5, -14, 13, 14, 5); fillStroke(ctx, C.cream);
    ctx.translate(0, -14); ctx.scale(s, s);
    ctx.beginPath(); ctx.moveTo(-17, 2); ctx.quadraticCurveTo(-18, -16, 0, -17); ctx.quadraticCurveTo(18, -16, 17, 2); ctx.quadraticCurveTo(0, 6, -17, 2);
    fillStroke(ctx, swell > 0.3 ? "#ffd6a0" : C.pink, 1.5);
    ctx.fillStyle = "#ffffff"; for (const [x, y, r] of [[-8, -8, 3], [3, -11, 2.4], [9, -4, 2.2], [-2, -3, 1.8]]) { ell(ctx, x, y, r, r); ctx.fill(); }
    ctx.restore();
  }
  // Tinkerbolt: the Landing Meadow mini-boss, a big round tinker robot holding the ship's Star Core
  function drawTinkerbolt(ctx, t, s) {
    // s: { arm (0..1 slam wind-up), shield, stunned, hurt }
    const bob = s.stunned ? 0 : Math.sin(t * 2.2) * 2;
    ctx.save(); ctx.translate(0, bob);
    // treads
    for (const x of [-30, 30]) { rr(ctx, x - 15, -16, 30, 16, 7); fillStroke(ctx, "#bfaea0", 1.8); ctx.fillStyle = C.sole; for (let i = 0; i < 4; i++) ctx.fillRect(x - 12 + ((i * 7 + t * 20) % 26), -5, 3, 4); }
    // body
    ell(ctx, 0, -52, 46, 40); fillStroke(ctx, "#f7ead8", 2);
    ctx.save(); ell(ctx, 0, -52, 46, 40); ctx.clip(); ctx.fillStyle = C.mint; ctx.fillRect(-50, -40, 100, 10); ctx.fillStyle = "#efdcc4"; ctx.fillRect(-50, -24, 100, 20); ctx.restore();
    ctx.strokeStyle = C.line; ctx.lineWidth = 2; ell(ctx, 0, -52, 46, 40); ctx.stroke();
    // glass window with the Star Core inside
    ell(ctx, 0, -58, 17, 17); fillStroke(ctx, "rgba(200,240,255,0.85)", 1.8);
    const pulse = 0.75 + Math.sin(t * 5) * 0.25;
    ctx.fillStyle = `rgba(255,200,70,${pulse})`; star(ctx, 0, -58, 9, 4.2, 5); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.7)"; ell(ctx, -7, -66, 4, 2.4, -0.6); ctx.fill();
    // head lamp and antenna
    ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -92); ctx.lineTo(0, -102); ctx.stroke();
    ell(ctx, 0, -104, 4.5, 4.5); fillStroke(ctx, s.stunned ? (Math.floor(t * 8) % 2 ? "#ffd36b" : "#fff") : C.teal, 1.4);
    // arms with big soft fists
    const a = s.arm || 0;
    for (const side of [-1, 1]) {
      ctx.save(); ctx.translate(side * 44, -56); ctx.rotate(side * (0.5 - a * 1.6));
      rr(ctx, -6, 0, 12, 26, 6); fillStroke(ctx, "#e4d3bd", 1.6);
      ell(ctx, 0, 32, 12, 11); fillStroke(ctx, C.peach, 1.8);
      ctx.restore();
    }
    if (s.stunned) { for (let i = 0; i < 3; i++) { const ang = t * 4 + i * TAU / 3; ctx.fillStyle = "#ffd36b"; star(ctx, Math.cos(ang) * 26, -110 + Math.sin(ang) * 6, 5, 2.2, 5); ctx.fill(); } }
    ctx.restore();
  }
  function star(ctx, x, y, R, r, n) {
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) { const rad = i % 2 ? r : R, a = -Math.PI / 2 + i * Math.PI / n; ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
    ctx.closePath();
  }

  /* =====================================================================
     Scenery sprites (made once, then just copied each frame)
     ===================================================================== */
  const props = {};
  function prop(name, w, h, ox, oy, draw) { const c = canvas(w, h), g = c.getContext("2d"); g.translate(ox, oy); draw(g); props[name] = { c, ox, oy, w, h, draw, sc: null, s: 0 }; }
  // The same scenery picture redrawn at the screen's scale, so the game can copy it without resizing (much faster)
  function propAt(name, s) {
    const p = props[name];
    if (p.s !== s) { const c = canvas(p.w * s, p.h * s), g = c.getContext("2d"); g.scale(s, s); g.translate(p.ox, p.oy); p.draw(g); p.sc = c; p.s = s; }
    return p.sc;
  }
  function puff(g, x, y, r, col, shade) { ell(g, x, y + r * 0.18, r, r * 0.92); g.fillStyle = shade; g.fill(); ell(g, x, y, r, r * 0.9); g.fillStyle = col; g.fill(); }
  function makeProps() {
    // Blossom tree and round green tree
    for (const [name, col, shade, light] of [["treePink", C.pink, C.pinkShade, C.pinkLight], ["treeGreen", "#9fd27a", "#87c062", "#b9e297"]]) {
      prop(name, 150, 170, 75, 160, (g) => {
        ell(g, 0, 0, 30, 9); g.fillStyle = "rgba(90,120,60,0.22)"; g.fill();
        g.beginPath(); g.moveTo(-9, 0); g.quadraticCurveTo(-6, -30, -4, -56); g.lineTo(5, -56); g.quadraticCurveTo(7, -30, 10, 0); g.closePath(); fillStroke(g, "#b88a62", 1.6);
        g.strokeStyle = "#9a7050"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, -12); g.lineTo(2, -40); g.stroke();
        const R = rng(name.length * 77);
        const blobs = [[-34, -82, 30], [32, -84, 30], [0, -108, 36], [-22, -118, 26], [24, -118, 26], [0, -76, 30]];
        for (const [x, y, r] of blobs) puff(g, x, y, r, col, shade);
        g.lineWidth = 1.6; g.strokeStyle = C.line;
        for (const [x, y, r] of blobs) { g.beginPath(); g.arc(x, y, r, Math.PI * 0.85, Math.PI * 2.15); g.globalAlpha = 0.25; g.stroke(); g.globalAlpha = 1; }
        for (let i = 0; i < 16; i++) { g.fillStyle = light; ell(g, -40 + R() * 80, -130 + R() * 70, 4 + R() * 5, 3 + R() * 4); g.fill(); }
      });
    }
    prop("bush", 70, 50, 35, 44, (g) => {
      ell(g, 0, 0, 26, 7); g.fillStyle = "rgba(90,120,60,0.22)"; g.fill();
      for (const [x, y, r] of [[-14, -12, 14], [12, -12, 14], [0, -20, 16]]) puff(g, x, y, r, "#a6d67f", "#8cc264");
      g.fillStyle = "#ff8fa8"; for (const [x, y] of [[-10, -18], [6, -24], [14, -10], [-2, -10]]) { ell(g, x, y, 3, 3); g.fill(); g.fillStyle = "#fff"; ell(g, x - 1, y - 1, 1, 1); g.fill(); g.fillStyle = "#ff8fa8"; }
    });
    prop("bushBare", 70, 50, 35, 44, (g) => {
      ell(g, 0, 0, 26, 7); g.fillStyle = "rgba(90,120,60,0.22)"; g.fill();
      for (const [x, y, r] of [[-14, -12, 14], [12, -12, 14], [0, -20, 16]]) puff(g, x, y, r, "#a6d67f", "#8cc264");
    });
    for (const [name, sc] of [["rock", 1], ["rockBig", 1.6]]) {
      prop(name, 90 * sc, 70 * sc, 45 * sc, 62 * sc, (g) => {
        g.scale(sc, sc);
        ell(g, 0, 0, 30, 8); g.fillStyle = "rgba(90,100,80,0.2)"; g.fill();
        g.beginPath(); g.moveTo(-28, 0); g.quadraticCurveTo(-32, -26, -8, -32); g.quadraticCurveTo(18, -38, 28, -16); g.quadraticCurveTo(32, -2, 24, 0); g.closePath();
        fillStroke(g, "#d8cfe6", 1.6);
        g.fillStyle = "#c4b9d8"; g.beginPath(); g.moveTo(-26, -2); g.quadraticCurveTo(0, 2, 24, -2); g.lineTo(26, -10); g.quadraticCurveTo(0, -6, -27, -10); g.fill();
        g.fillStyle = "#a9d77d"; ell(g, -6, -30, 12, 4); g.fill(); ell(g, 8, -32, 7, 3); g.fill();
      });
    }
    // The crashed ship (the students' base; it grows into a camp in Phase 3)
    prop("ship", 260, 200, 130, 170, (g) => {
      ell(g, 0, 0, 110, 24); g.fillStyle = "rgba(90,110,70,0.25)"; g.fill();
      for (const x of [-60, 60]) { g.strokeStyle = C.line; g.lineWidth = 2; g.beginPath(); g.moveTo(x * 0.7, -30); g.lineTo(x, 0); g.stroke(); ell(g, x, 0, 9, 3.5); fillStroke(g, "#bdb3a8", 1.4); }
      ell(g, 0, -60, 100, 50); fillStroke(g, "#f3e6d2", 2.2);
      g.save(); ell(g, 0, -60, 100, 50); g.clip(); g.fillStyle = C.mint; g.fillRect(-110, -55, 220, 14); g.fillStyle = "#e6d4bb"; g.fillRect(-110, -30, 220, 30); g.restore();
      g.strokeStyle = C.line; g.lineWidth = 2.2; ell(g, 0, -60, 100, 50); g.stroke();
      ell(g, -10, -86, 46, 30); fillStroke(g, "rgba(190,235,250,0.92)", 2);
      g.fillStyle = "rgba(255,255,255,0.7)"; ell(g, -28, -98, 12, 6, -0.4); g.fill();
      for (const [x, c] of [[-62, "#ffe08a"], [44, C.teal], [78, "#ffe08a"]]) { ell(g, x, -48, 7, 7); fillStroke(g, c, 1.4); }
      g.fillStyle = "#c9b8a3"; g.save(); g.translate(70, -16); g.rotate(0.4); rr(g, -14, -5, 28, 10, 3); g.fill(); g.restore();
    });
    prop("crate", 50, 50, 25, 44, (g) => {
      ell(g, 0, 0, 20, 5); g.fillStyle = "rgba(90,110,70,0.25)"; g.fill();
      rr(g, -18, -32, 36, 30, 5); fillStroke(g, "#f1dcbc", 1.6);
      g.fillStyle = C.mint; g.fillRect(-18, -21, 36, 7);
      ell(g, 0, -17.5, 5, 5); fillStroke(g, C.teal, 1.2);
    });
    prop("crateOpen", 50, 50, 25, 44, (g) => {
      ell(g, 0, 0, 20, 5); g.fillStyle = "rgba(90,110,70,0.25)"; g.fill();
      rr(g, -18, -26, 36, 24, 5); fillStroke(g, "#f1dcbc", 1.6);
      g.fillStyle = "#e0c8a6"; rr(g, -15, -26, 30, 6, 2); g.fill();
      g.save(); g.translate(-6, -34); g.rotate(-0.5); rr(g, -18, -4, 36, 8, 3); fillStroke(g, "#f1dcbc", 1.4); g.restore();
    });
    prop("beacon", 60, 120, 30, 112, (g) => {
      ell(g, 0, 0, 20, 6); g.fillStyle = "rgba(90,110,70,0.25)"; g.fill();
      rr(g, -12, -14, 24, 14, 4); fillStroke(g, "#efdcc4", 1.6);
      rr(g, -4, -80, 8, 68, 3); fillStroke(g, "#f3e6d2", 1.6);
      ell(g, 0, -88, 13, 13); fillStroke(g, "rgba(200,240,255,0.9)", 1.8);
      g.fillStyle = C.mint; g.fillRect(-4, -60, 8, 6);
    });
    prop("pedestal", 70, 80, 35, 70, (g) => {
      ell(g, 0, 0, 26, 8); g.fillStyle = "rgba(90,110,70,0.25)"; g.fill();
      rr(g, -20, -20, 40, 20, 6); fillStroke(g, "#efe0f6", 1.6);
      rr(g, -12, -40, 24, 22, 5); fillStroke(g, "#f7eefc", 1.6);
      ell(g, 0, -29, 6, 6); fillStroke(g, C.teal, 1.2);
    });
  }

  /* =====================================================================
     Ground: grass, paths, flowers, cliff edges and the sky below them
     ===================================================================== */
  function cloudPuff(g, x, y, s, a = 1) {
    g.globalAlpha = a; g.fillStyle = C.cloud;
    for (const [dx, dy, r] of [[0, 0, 26], [-26, 8, 18], [26, 8, 20], [-10, 12, 20], [12, -10, 20]]) { ell(g, x + dx * s, y + dy * s, r * s, r * s * 0.85); g.fill(); }
    g.globalAlpha = 1;
  }

  /* =====================================================================
     The ship, showing which parts are repaired (Phase 3). Drawn with its feet at (0, 0), like the "ship" prop.
     parts: list of ship part ids ("core", "wings", "heater", "fins", "sail", "prism").
     ===================================================================== */
  function drawShip(g, parts, t = 0) {
    const has = (id) => parts.includes(id);
    if (has("sail")) { // petal sail on a little mast behind the dome
      g.strokeStyle = C.line; g.lineWidth = 2; g.beginPath(); g.moveTo(30, -100); g.lineTo(30, -170); g.stroke();
      g.beginPath(); g.moveTo(32, -168); g.quadraticCurveTo(80, -150, 34, -110); g.closePath(); fillStroke(g, C.pinkLight, 1.6);
    }
    if (has("wings")) for (const sd of [-1, 1]) { // fluffy cloud wings
      for (const [dx, dy, r] of [[95, -70, 22], [118, -58, 18], [110, -86, 16]]) { ell(g, sd * dx, dy, r, r * 0.8); fillStroke(g, "#ffffff", 1.4); }
    }
    props.ship.draw(g); // drawn as shapes (not a picture), so it stays sharp at any size
    if (has("fins")) for (const sd of [-1, 1]) { g.beginPath(); g.moveTo(sd * 70, -20); g.quadraticCurveTo(sd * 105, -10, sd * 98, 8); g.lineTo(sd * 72, -6); g.closePath(); fillStroke(g, "#9fdcf0", 1.5); }
    if (has("heater")) { A_rr(g, 44, -112, 14, 20, 4); fillStroke(g, "#f3c7a6", 1.4); g.fillStyle = "rgba(255,200,150,0.6)"; ell(g, 51, -116, 6, 3); g.fill(); }
    if (has("prism")) { g.beginPath(); g.moveTo(0, -150); g.lineTo(12, -128); g.lineTo(0, -116); g.lineTo(-12, -128); g.closePath(); fillStroke(g, "#cfe9ff", 1.4); g.fillStyle = "rgba(255,180,220,0.5)"; g.fill(); }
    if (has("core")) {
      // the Star Core glows inside the dome
      const pulse = 0.65 + Math.sin(t * 3) * 0.2;
      g.fillStyle = `rgba(255,214,110,${pulse * 0.55})`; ell(g, -10, -86, 30, 18); g.fill();
      g.fillStyle = `rgba(255,200,70,${pulse})`; star(g, -10, -86, 10, 4.5, 5); g.fill();
    } else {
      // still broken: a dim dome, a loose panel and a puff of smoke (nothing scary)
      g.fillStyle = "rgba(120,130,140,0.18)"; ell(g, -10, -86, 46, 30); g.fill();
      g.fillStyle = "#c9b8a3"; g.save(); g.translate(64, -30); g.rotate(0.6); rr(g, -12, -4, 24, 8, 3); g.fill(); g.restore();
      for (let i = 0; i < 4; i++) { const k = ((t * 0.5 + i / 4) % 1); g.fillStyle = `rgba(255,255,255,${0.55 * (1 - k)})`; ell(g, 60 + k * 20, -60 - k * 90, 10 + k * 14, 9 + k * 12); g.fill(); }
    }
  }
  const A_rr = (g, x, y, w, h, r) => rr(g, x, y, w, h, r);

  /* =====================================================================
     Explorers from the AI character sheets (Phase 2). Four views: 0 front, 1 three-quarter (facing right),
     2 side (facing right), 3 back. Left-facing views are mirrored. Animated by code (step bounce, sway, squash),
     because AI art can't make matching walk frames. Until the pictures load, the code-drawn explorers are used.
     Colors can change for the character creator: each pixel is sorted once into "head" (the girl's hijab and niqab,
     the boy's mask: the bluer green), "outfit" (the mint parts: the more yellow green) or "glow" (bracelet lights),
     using hue (mint peaks near 96°, the hijab/mask green near 120°). The outfit itself never changes, only colors.
     ===================================================================== */
  const SHEETS = { girl: { src: "img/stranded/girl.webp?v=1", cw: 70, ch: 184, footY: 178 }, boy: { src: "img/stranded/boy.webp?v=1", cw: 73, ch: 184, footY: 178 } };
  const BASE = { 1: "#778c78", 2: "#a8c697", 3: "#5ff0e0" };
  const sheetViews = {};   // look → [{ c (canvas), data (ImageData), cls (Uint8Array), hsl (Float32Array) }]
  let sheetsReady = false, sheetsPromise = null;
  function hexRgb(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function rgbHsl(r, g, b) {
    r /= 255; g /= 255; b /= 255;
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
    let h = 0, s = 0;
    if (d > 1e-6) {
      s = d / (1 - Math.abs(2 * l - 1));
      h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
      h *= 60; if (h < 0) h += 360;
    }
    return [h, s, l];
  }
  function hslRgb(h, s, l) {
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(((h / 60) % 2) - 1)), m = l - c / 2;
    const [r, g, b] = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return [Math.round((r + m) * 255), Math.round((g + m) * 255), Math.round((b + m) * 255)];
  }
  function loadExplorers() {
    if (sheetsPromise) return sheetsPromise;
    sheetsPromise = Promise.all(Object.entries(SHEETS).map(([look, m]) => new Promise((res) => {
      const img = new Image();
      img.onload = () => {
        const list = [];
        for (let v = 0; v < 4; v++) {
          const c = canvas(m.cw, m.ch), g = c.getContext("2d");
          g.drawImage(img, v * m.cw, 0, m.cw, m.ch, 0, 0, m.cw, m.ch);
          let data = null;
          try { data = g.getImageData(0, 0, m.cw, m.ch); } catch (e) { }
          const n = m.cw * m.ch, cls = new Uint8Array(n), hsl = new Float32Array(n * 3);
          // where the figure starts and ends (for the "where on the body" rules below)
          let top = m.ch, bot = 0;
          if (data) for (let i = 0; i < n; i++) if (data.data[i * 4 + 3] > 16) { const y = (i / m.cw) | 0; if (y < top) top = y; if (y > bot) bot = y; }
          const fh = Math.max(1, bot - top);
          if (data) for (let i = 0; i < n; i++) {
            const r = data.data[i * 4], gg = data.data[i * 4 + 1], b = data.data[i * 4 + 2], a = data.data[i * 4 + 3];
            if (a < 16) continue;
            const [h, sat, l] = rgbHsl(r, gg, b), mx = Math.max(r, gg, b) / 255, sv = mx ? (mx - Math.min(r, gg, b) / 255) / mx : 0;
            hsl[i * 3] = h; hsl[i * 3 + 1] = sat; hsl[i * 3 + 2] = l;
            if (sv > 0.33 && mx > 0.68 && h >= 150 && h <= 200) cls[i] = 3;
            else if (sv > 0.07 && h >= 60 && h < 175) {
              // Bluer green is the hijab/niqab or mask, but only where those are on the body: the girl's hijab stays above
              // about 60% of her height; the boy's mask is in the top 30% (and not his dark hood shadows; never on his back).
              // Bluish shadows anywhere else belong to the outfit.
              const yf = ((i / m.cw | 0) - top) / fh;
              const head = h >= 111 && (look === "girl" ? yf < 0.62 : v !== 3 && yf < 0.31 && l > 0.33);
              cls[i] = head ? 1 : 2;
            }
          }
          list.push({ c, data, cls, hsl, w: m.cw, h: m.ch });
        }
        sheetViews[look] = list; res(true);
      };
      img.onerror = () => res(false);
      img.src = m.src;
    }))).then((ok) => { sheetsReady = ok.every(Boolean); return sheetsReady; });
    return sheetsPromise;
  }
  const aiCache = new Map();
  // colors = { head, outfit, glow } as "#rrggbb" (missing = the default colors)
  function explorerAI(look, view, colors, flash) {
    const V = sheetViews[look] && sheetViews[look][view];
    if (!V) return null;
    const col = { 1: (colors && colors.head) || BASE[1], 2: (colors && colors.outfit) || BASE[2], 3: (colors && colors.glow) || BASE[3] };
    const key = look + view + col[1] + col[2] + col[3] + (flash ? "f" : "");
    let c = aiCache.get(key);
    if (c) return c;
    const same = col[1] === BASE[1] && col[2] === BASE[2] && col[3] === BASE[3];
    c = canvas(V.w, V.h);
    const g = c.getContext("2d");
    if (same || !V.data) g.drawImage(V.c, 0, 0);
    else {
      const out = g.createImageData(V.w, V.h), src = V.data.data, dst = out.data;
      const tg = {}, bs = {};
      for (const k of [1, 2, 3]) { tg[k] = rgbHsl(...hexRgb(col[k])); bs[k] = rgbHsl(...hexRgb(BASE[k])); }
      for (let i = 0; i < V.w * V.h; i++) {
        const k = V.cls[i], o = i * 4;
        if (!k || col[k] === BASE[k]) { dst[o] = src[o]; dst[o + 1] = src[o + 1]; dst[o + 2] = src[o + 2]; dst[o + 3] = src[o + 3]; continue; }
        const T = tg[k], Bs = bs[k];
        const s = Math.min(1, T[1] * (V.hsl[i * 3 + 1] / Math.max(0.05, Bs[1])));
        const l = Math.max(0, Math.min(1, V.hsl[i * 3 + 2] + (T[2] - Bs[2])));
        const [r, gg, b] = hslRgb(T[0], s, l);
        dst[o] = r; dst[o + 1] = gg; dst[o + 2] = b; dst[o + 3] = src[o + 3];
      }
      g.putImageData(out, 0, 0);
    }
    if (flash) { g.globalCompositeOperation = "source-atop"; g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(0, 0, V.w, V.h); }
    if (aiCache.size > 160) aiCache.delete(aiCache.keys().next().value);
    aiCache.set(key, c);
    return c;
  }
  // face: "down", "dr", "right", "ur", "up", "ul", "left", "dl"
  const FACE_VIEW = { down: [0, 1], dr: [1, 1], right: [2, 1], ur: [3, 1], up: [3, 1], ul: [3, -1], left: [2, -1], dl: [1, -1] };
  const AI_SCALE = 0.48; // world units per sprite pixel: about 85 units tall
  /* Draw an explorer standing at (x, y) (the feet). o = { look, colors, face, t (seconds), walk (steps), moving, lean, flash, alpha, squash, size } */
  function drawExplorerAt(ctx, x, y, o) {
    const face = o.face || "down";
    const fv = FACE_VIEW[face] || FACE_VIEW.down;
    if (!sheetsReady) {
      const dir = face === "dr" || face === "dl" ? "down" : face === "ur" || face === "ul" ? "up" : face;
      const frame = o.moving ? Math.floor((o.walk || 0) * 8) % 8 : 8 + (Math.floor((o.t || 0) * 1.5) % 2);
      ctx.save(); ctx.translate(x, y); if (o.alpha != null) ctx.globalAlpha = o.alpha;
      if (o.squash) ctx.scale(1 + o.squash * 0.8, 1 - o.squash);
      ctx.drawImage(explorerSprite(o.look, dir, frame, !!o.flash), -32, -78, 64, 84); ctx.restore();
      return;
    }
    const img = explorerAI(o.look, fv[0], o.colors, !!o.flash), m = SHEETS[o.look];
    const k = AI_SCALE * (o.size || 1), ph = (o.walk || 0) * TAU;
    let bob = 0, tilt = 0, sx = 1, sy = 1;
    if (o.moving) { bob = -Math.abs(Math.sin(ph)) * 3.4; tilt = Math.sin(ph) * 0.05; sy = 1 + Math.cos(ph * 2) * 0.025; sx = 1 - Math.cos(ph * 2) * 0.015; }
    else { sy = 1 + Math.sin((o.t || 0) * 2.4) * 0.012; }
    if (o.lean) tilt += o.lean * fv[1];
    if (o.squash) { sx *= 1 + o.squash * 0.8; sy *= 1 - o.squash; }
    ctx.save(); ctx.translate(x, y + bob); ctx.rotate(tilt); ctx.scale(sx * fv[1], sy);
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ctx.drawImage(img, -m.cw / 2 * k, -m.footY * k, m.cw * k, m.ch * k);
    ctx.restore();
  }
  // 8-way facing from a direction
  function faceOf(dx, dy) {
    const a = Math.atan2(dy, dx), i = (Math.round(a / (Math.PI / 4)) + 8) % 8;
    return ["right", "dr", "down", "dl", "left", "ul", "up", "ur"][i];
  }

  MML.strandedArt = {
    C, RARITY, TAU, canvas, ell, rr, star, rng, fillStroke, cloudPuff, puff,
    explorerSprite, drawExplorer, drawBloblet, drawBuzzbot, drawRollbot, drawPuffcap, drawTinkerbolt,
    props, propAt, init() { if (!props.ship) makeProps(); loadExplorers(); },
    loadExplorers, explorersReady: () => sheetsReady, explorerAI, drawExplorerAt, faceOf, hexRgb, drawShip,
  };
})(window.MML);
