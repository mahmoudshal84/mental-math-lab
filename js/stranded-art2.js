/* Stranded: art for the other planets (Phase 5), companions, icons and picture-text (Dec 2026)
   Extends MML.strandedArt. Everything is drawn with code in the same soft pastel style:
   round shapes, a warm outline, no faces on anything (teacher's rule for characters; critters and robots match).
   - Scenery for Puffcloud Isles, Sugarfrost, Tidepool Cove, Petalwood and Prism Canyon (made once, copied each frame)
   - New critters: Puffling, Flurry, Snapper, Thornsprout, Prismite
   - Five bosses: Cumulus, Sir Snowdrift, Captain Clamp, Grandbloom, Prismatica
   - Companions (one per planet) that follow the explorer
   - Icons for ship parts, planets, gadgets, and "picture text": [K] draws a key cap, {sword} draws a small icon */
window.MML = window.MML || {};
(function (MML) {
  const A = MML.strandedArt, C = A.C, TAU = A.TAU, ell = A.ell, rr = A.rr, fs = A.fillStroke, star = A.star, puff = A.puff;

  function prop(name, w, h, ox, oy, draw) {
    const c = A.canvas(w, h), g = c.getContext("2d"); g.translate(ox, oy); draw(g);
    A.props[name] = { c, ox, oy, w, h, draw, sc: null, s: 0 };
  }
  const shadow = (g, rx, ry, col = "rgba(90,110,80,0.22)") => { ell(g, 0, 0, rx, ry); g.fillStyle = col; g.fill(); };
  function treeTrunk(g, col = "#b88a62", h = 56) {
    g.beginPath(); g.moveTo(-9, 0); g.quadraticCurveTo(-6, -h * 0.55, -4, -h); g.lineTo(5, -h); g.quadraticCurveTo(7, -h * 0.55, 10, 0); g.closePath(); fs(g, col, 1.6);
  }
  function puffCrown(g, blobs, col, shade, light, seed) {
    for (const [x, y, r] of blobs) puff(g, x, y, r, col, shade);
    g.lineWidth = 1.6; g.strokeStyle = C.line; g.globalAlpha = 0.25;
    for (const [x, y, r] of blobs) { g.beginPath(); g.arc(x, y, r, Math.PI * 0.85, Math.PI * 2.15); g.stroke(); }
    g.globalAlpha = 1;
    if (light) { const R = A.rng(seed); for (let i = 0; i < 14; i++) { g.fillStyle = light; ell(g, -40 + R() * 80, -130 + R() * 70, 4 + R() * 5, 3 + R() * 4); g.fill(); } }
  }
  const CROWN = [[-34, -82, 30], [32, -84, 30], [0, -108, 36], [-22, -118, 26], [24, -118, 26], [0, -76, 30]];

  function makePlanetProps() {
    if (A.props.puffTree) return;
    /* ---- Puffcloud Isles: cloud trees, cloud boulders, wind chimes ---- */
    prop("puffTree", 150, 170, 75, 160, (g) => { shadow(g, 30, 9); treeTrunk(g, "#e7d6c4"); puffCrown(g, CROWN, "#ffffff", "#e6e2f4", "#f3eefc", 11); });
    prop("puffTreeLav", 150, 170, 75, 160, (g) => { shadow(g, 30, 9); treeTrunk(g, "#e7d6c4"); puffCrown(g, CROWN, "#e5dbf7", "#cfc1ee", "#f4effd", 12); });
    prop("cloudRock", 110, 80, 55, 70, (g) => { shadow(g, 36, 9); for (const [x, y, r] of [[-18, -18, 20], [16, -20, 22], [0, -32, 22]]) puff(g, x, y, r, "#ffffff", "#e2e6f2"); g.strokeStyle = C.line; g.globalAlpha = 0.3; g.lineWidth = 1.4; ell(g, 0, -24, 38, 22); g.stroke(); g.globalAlpha = 1; });
    prop("chime", 50, 120, 25, 112, (g) => {
      shadow(g, 14, 4); rr(g, -3, -100, 6, 100, 3); fs(g, "#f3e6d2", 1.4);
      g.strokeStyle = C.line; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-16, -98); g.lineTo(16, -98); g.stroke();
      for (const [x, l, c] of [[-12, 26, "#bfe4f7"], [-4, 34, "#ffd6e0"], [4, 30, "#ffe8a8"], [12, 22, "#cdb6ec"]]) { g.beginPath(); g.moveTo(x, -98); g.lineTo(x, -98 + l); g.stroke(); rr(g, x - 2.5, -98 + l, 5, 12, 2); fs(g, c, 1.1); }
    });
    /* ---- Sugarfrost: snowy pines, candy canes, ice boulders ---- */
    prop("snowPine", 120, 180, 60, 170, (g) => {
      shadow(g, 26, 8, "rgba(120,140,170,0.22)"); rr(g, -6, -26, 12, 26, 3); fs(g, "#c89f7c", 1.4);
      for (const [y, w] of [[-30, 44], [-70, 36], [-106, 27], [-136, 17]]) {
        g.beginPath(); g.moveTo(-w, y); g.quadraticCurveTo(0, y - 52, w, y); g.quadraticCurveTo(0, y + 8, -w, y); fs(g, "#9fd3b7", 1.5);
        g.beginPath(); g.moveTo(-w * 0.75, y - 10); g.quadraticCurveTo(0, y - 48, w * 0.75, y - 10); g.quadraticCurveTo(0, y - 22, -w * 0.75, y - 10); g.fillStyle = "#ffffff"; g.fill();
      }
      g.fillStyle = "#ffe08a"; star(g, 0, -168, 7, 3, 5); g.fill();
    });
    prop("candyCane", 60, 120, 30, 112, (g) => {
      shadow(g, 14, 4, "rgba(120,140,170,0.22)");
      g.lineCap = "round"; g.lineWidth = 12; g.strokeStyle = C.line; g.beginPath(); g.moveTo(0, -2); g.lineTo(0, -80); g.arc(-12, -80, 12, 0, Math.PI, true); g.stroke();
      g.lineWidth = 9; g.strokeStyle = "#ffffff"; g.stroke();
      g.strokeStyle = "#ff9fb8"; g.setLineDash([7, 7]); g.stroke(); g.setLineDash([]);
    });
    prop("iceRock", 100, 80, 50, 70, (g) => {
      shadow(g, 32, 8, "rgba(120,140,170,0.22)");
      g.beginPath(); g.moveTo(-30, 0); g.lineTo(-24, -30); g.lineTo(-4, -44); g.lineTo(20, -36); g.lineTo(30, -8); g.lineTo(24, 0); g.closePath(); fs(g, "#dff3fb", 1.6);
      g.fillStyle = "#c2e6f5"; g.beginPath(); g.moveTo(-4, -44); g.lineTo(2, -4); g.lineTo(24, 0); g.lineTo(30, -8); g.lineTo(20, -36); g.closePath(); g.fill();
      g.fillStyle = "#ffffff"; ell(g, -10, -30, 6, 3, -0.6); g.fill();
    });
    /* ---- Tidepool Cove: palm trees, coral, big shells ---- */
    prop("palm", 160, 190, 80, 180, (g) => {
      shadow(g, 26, 8, "rgba(150,120,80,0.2)");
      g.strokeStyle = C.line; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-6, 0); g.quadraticCurveTo(10, -70, 4, -130); g.lineTo(14, -130); g.quadraticCurveTo(20, -70, 6, 0); g.closePath(); g.fillStyle = "#d9b48a"; g.fill(); g.stroke();
      for (let i = 0; i < 6; i++) { g.strokeStyle = "#c39d78"; g.beginPath(); g.moveTo(-2 + i, -20 - i * 18); g.lineTo(12 + i * 0.6, -24 - i * 18); g.stroke(); }
      for (const a of [-2.7, -2.1, -1.5, -0.9, -0.35, 0.2]) {
        g.save(); g.translate(9, -132); g.rotate(a);
        g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(34, -18, 66, 6); g.quadraticCurveTo(34, -2, 0, 0); fs(g, "#8fd0a0", 1.4); g.restore();
      }
      for (const [x, y] of [[2, -126], [14, -124], [8, -118]]) { ell(g, x, y, 6, 6); fs(g, "#c9a27c", 1.2); }
    });
    prop("coral", 80, 80, 40, 72, (g) => {
      shadow(g, 24, 6, "rgba(150,120,80,0.2)");
      g.lineCap = "round"; g.strokeStyle = C.line; g.lineWidth = 11;
      const br = [[0, 0, 0, -40], [0, -24, -18, -46], [0, -30, 16, -56], [-18, -46, -24, -60], [16, -56, 22, -66]];
      for (const [a, b, c, d] of br) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
      g.strokeStyle = "#ffb3b3"; g.lineWidth = 8; for (const [a, b, c, d] of br) { g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke(); }
      g.fillStyle = "#ffd6d6"; for (const [x, y] of [[-24, -60], [22, -66], [0, -40]]) { ell(g, x, y, 3, 3); g.fill(); }
    });
    prop("shell", 100, 80, 50, 70, (g) => {
      shadow(g, 30, 8, "rgba(150,120,80,0.2)");
      g.beginPath(); g.moveTo(-30, -4); g.quadraticCurveTo(-34, -50, 0, -52); g.quadraticCurveTo(34, -50, 30, -4); g.quadraticCurveTo(0, 6, -30, -4); fs(g, "#ffe1cf", 1.6);
      g.strokeStyle = "#e9b9a0"; g.lineWidth = 1.6; for (const x of [-18, -8, 2, 12, 22]) { g.beginPath(); g.moveTo(x * 0.3, 0); g.quadraticCurveTo(x, -26, x * 0.9, -46); g.stroke(); }
      rr(g, -10, -6, 20, 10, 4); fs(g, "#f7cdb8", 1.2);
    });
    /* ---- Petalwood: huge blossom trees, tall mushrooms, petal bushes ---- */
    prop("bigBlossom", 190, 210, 95, 200, (g) => { shadow(g, 38, 10); g.scale(1.25, 1.25); treeTrunk(g, "#a98066"); puffCrown(g, CROWN, "#f8c6dc", "#eeaacb", "#fde3ef", 21); });
    prop("lilacTree", 150, 170, 75, 160, (g) => { shadow(g, 30, 9); treeTrunk(g, "#a98066"); puffCrown(g, CROWN, "#d9c6f2", "#c3abe8", "#ede3fb", 22); });
    prop("mushroom", 70, 110, 35, 102, (g) => {
      shadow(g, 18, 5); rr(g, -7, -60, 14, 60, 6); fs(g, "#fbf2e6", 1.5);
      g.beginPath(); g.moveTo(-32, -54); g.quadraticCurveTo(-30, -92, 0, -94); g.quadraticCurveTo(30, -92, 32, -54); g.quadraticCurveTo(0, -44, -32, -54); fs(g, "#ffc9a8", 1.6);
      g.fillStyle = "#fff6ee"; for (const [x, y, r] of [[-14, -76, 5], [6, -84, 4], [18, -66, 4], [-2, -64, 3]]) { ell(g, x, y, r, r); g.fill(); }
    });
    /* ---- Prism Canyon: pastel crystals and soft sandstone mesas ---- */
    const crystal = (g, x, h, w, col, shade) => {
      g.beginPath(); g.moveTo(x - w, 0); g.lineTo(x - w, -h); g.lineTo(x, -h - w * 1.4); g.lineTo(x + w, -h); g.lineTo(x + w, 0); g.closePath(); fs(g, col, 1.5);
      g.fillStyle = shade; g.beginPath(); g.moveTo(x, -h - w * 1.4); g.lineTo(x + w, -h); g.lineTo(x + w, 0); g.lineTo(x, 0); g.closePath(); g.fill();
      g.fillStyle = "rgba(255,255,255,0.7)"; g.fillRect(x - w * 0.6, -h * 0.9, w * 0.25, h * 0.5);
    };
    prop("crystal", 80, 100, 40, 92, (g) => { shadow(g, 24, 6, "rgba(150,110,140,0.2)"); crystal(g, -12, 34, 9, "#d7c8ff", "#c1aef5"); crystal(g, 12, 28, 8, "#ffd0e6", "#f7b6d4"); crystal(g, 0, 52, 11, "#c8ecff", "#aedcf6"); });
    prop("crystalBig", 120, 150, 60, 140, (g) => { shadow(g, 36, 9, "rgba(150,110,140,0.2)"); crystal(g, -22, 56, 13, "#ffd0e6", "#f7b6d4"); crystal(g, 22, 64, 13, "#d7c8ff", "#c1aef5"); crystal(g, 0, 92, 16, "#c8ecff", "#aedcf6"); });
    prop("mesa", 130, 100, 65, 90, (g) => {
      shadow(g, 46, 10, "rgba(150,110,90,0.2)");
      g.beginPath(); g.moveTo(-44, 0); g.lineTo(-38, -52); g.quadraticCurveTo(0, -62, 38, -52); g.lineTo(44, 0); g.closePath(); fs(g, "#f6c9a8", 1.6);
      g.fillStyle = "#eeb894"; g.fillRect(-42, -26, 84, 8); g.fillStyle = "#ffdcc2"; g.fillRect(-40, -44, 80, 6);
      ell(g, 0, -54, 38, 7); fs(g, "#fbe0c8", 1.4);
    });
  }

  /* =====================================================================
     New critters (feet at 0,0; no faces)
     ===================================================================== */
  // Puffling: a little cloud that hops; big ones split into two minis
  function drawPuffling(ctx, t, squash, mini) {
    const s = mini ? 0.62 : 1, sx = 1 + squash * 0.25, sy = 1 - squash * 0.25;
    ctx.save(); ctx.scale(s * sx, s * sy);
    for (const [x, y, r] of [[-9, -10, 10], [9, -10, 10], [0, -18, 12]]) puff(ctx, x, y, r, "#ffffff", "#dfe3f3");
    ctx.strokeStyle = C.line; ctx.globalAlpha = 0.45; ctx.lineWidth = 1.4; ell(ctx, 0, -13, 19, 14); ctx.stroke(); ctx.globalAlpha = 1;
    ctx.fillStyle = "#cfe6ff"; ell(ctx, -6, -16, 3, 2); ctx.fill();
    ctx.restore();
  }
  // Flurry: a floating snowflake sprite that throws a fan of snowflakes
  function drawFlurry(ctx, t, charge) {
    const hover = Math.sin(t * 5) * 3;
    ctx.save(); ctx.translate(0, -28 + hover); ctx.rotate(t * (charge ? 6 : 1.2));
    ctx.strokeStyle = C.line; ctx.lineWidth = 6; ctx.lineCap = "round";
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); ctx.stroke(); }
    ctx.strokeStyle = charge ? "#ffe8a8" : "#d6f1ff"; ctx.lineWidth = 3.6;
    for (let i = 0; i < 6; i++) { const a = i * TAU / 6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.cos(a) * 15, Math.sin(a) * 15); ctx.stroke(); }
    ctx.rotate(-t * (charge ? 6 : 1.2));
    ell(ctx, 0, 0, 7, 7); fs(ctx, "#ffffff", 1.4);
    ctx.restore();
  }
  // Snapper: a crab robot with a big shell shield in front
  function drawSnapper(ctx, t, dirx, open) {
    ctx.save();
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.strokeStyle = C.line; ctx.lineWidth = 2; const ph = Math.sin(t * 10 + i + sd) * 2; ctx.beginPath(); ctx.moveTo(sd * 8, -8); ctx.lineTo(sd * (16 + i * 3), -2 + ph); ctx.stroke(); }
    ell(ctx, 0, -12, 17, 11); fs(ctx, "#ffb8a0", 1.5);
    ctx.fillStyle = "#ffd5c6"; ell(ctx, -4, -16, 7, 3); ctx.fill();
    // claws (open while attacking)
    for (const sd of [-1, 1]) {
      ctx.save(); ctx.translate(sd * 18, -18); ctx.rotate(sd * (0.3 + (open ? 0.5 : 0)));
      ell(ctx, 0, 0, 7, 6); fs(ctx, "#ff9f86", 1.3);
      ctx.restore();
    }
    // the shell shield faces the explorer
    ctx.save(); ctx.translate(dirx * 15, -14);
    ctx.beginPath(); ctx.ellipse(0, 0, 6, 15, 0, 0, TAU); fs(ctx, "#fff0d8", 1.5);
    ctx.strokeStyle = "#e7c9a0"; ctx.lineWidth = 1.2; for (const y of [-8, 0, 8]) { ctx.beginPath(); ctx.moveTo(-4, y); ctx.lineTo(4, y); ctx.stroke(); }
    ctx.restore();
    ctx.restore();
  }
  // Thornsprout: a flower turret that hides underground (under = 0 up, 1 hidden)
  function drawThornsprout(ctx, t, under) {
    ctx.save();
    ell(ctx, 0, 0, 18, 6); ctx.fillStyle = "#b99a7a"; ctx.fill(); ctx.strokeStyle = C.line; ctx.lineWidth = 1.2; ctx.stroke();
    if (under < 0.6) {
      ctx.translate(0, under * 40);
      rr(ctx, -3, -26, 6, 26, 3); fs(ctx, "#9fd27a", 1.2);
      for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + Math.sin(t * 2) * 0.1; ell(ctx, Math.cos(a) * 9, -32 + Math.sin(a) * 9, 7, 5, a); fs(ctx, "#ffb3d1", 1.1); }
      ell(ctx, 0, -32, 6, 6); fs(ctx, "#ffe08a", 1.2);
    }
    ctx.restore();
  }
  // Prismite: a floating crystal that shimmers, blinks next to you, then swipes
  function drawPrismite(ctx, t, shimmer, alpha = 1) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.translate(0, -26 + Math.sin(t * 3) * 3); ctx.rotate(Math.sin(t * 2) * 0.15);
    ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(12, -4); ctx.lineTo(0, 16); ctx.lineTo(-12, -4); ctx.closePath(); fs(ctx, shimmer ? "#fff2b8" : "#d7c8ff", 1.6);
    ctx.fillStyle = shimmer ? "#ffe08a" : "#c1aef5"; ctx.beginPath(); ctx.moveTo(0, -20); ctx.lineTo(12, -4); ctx.lineTo(0, 16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.8)"; ctx.fillRect(-6, -8, 3, 10);
    ctx.restore();
  }

  /* =====================================================================
     Bosses (feet at 0,0, about Tinkerbolt's size; s = { arm, shield, stunned })
     ===================================================================== */
  const stunStars = (ctx, t, y) => { for (let i = 0; i < 3; i++) { const a = t * 4 + i * TAU / 3; ctx.fillStyle = "#ffd36b"; star(ctx, Math.cos(a) * 26, y + Math.sin(a) * 6, 5, 2.2, 5); ctx.fill(); } };
  function drawCumulus(ctx, t, s) {
    const bob = s.stunned ? 0 : Math.sin(t * 1.8) * 5;
    ctx.save(); ctx.translate(0, -20 + bob);
    for (const [x, y, r] of [[-38, -30, 26], [38, -30, 26], [-18, -58, 32], [20, -60, 32], [0, -34, 34], [0, -82, 24]]) puff(ctx, x, y, r, "#ffffff", "#dde2f2");
    ctx.strokeStyle = C.line; ctx.globalAlpha = 0.35; ctx.lineWidth = 2; ell(ctx, 0, -48, 64, 48); ctx.stroke(); ctx.globalAlpha = 1;
    // a rainbow band and the glowing heart
    ctx.lineWidth = 5; ctx.lineCap = "round";
    ["#ffb3c7", "#ffe08a", "#bdebb0", "#bfe4f7"].forEach((c, i) => { ctx.strokeStyle = c; ctx.beginPath(); ctx.arc(0, -30, 44 - i * 5, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke(); });
    ell(ctx, 0, -52, 13, 13); fs(ctx, "rgba(220,240,255,0.9)", 1.6);
    ctx.fillStyle = `rgba(255,255,255,${0.7 + Math.sin(t * 5) * 0.3})`; star(ctx, 0, -52, 8, 3.6, 4); ctx.fill();
    const a = s.arm || 0;
    for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * 62, -40 - a * 20); for (const [x, y, r] of [[0, 0, 13], [sd * 8, 8, 10]]) puff(ctx, x, y, r, "#ffffff", "#dde2f2"); ctx.restore(); }
    if (s.stunned) stunStars(ctx, t, -110);
    ctx.restore();
  }
  function drawSnowdrift(ctx, t, s) {
    const bob = s.stunned ? 0 : Math.sin(t * 2) * 2;
    ctx.save(); ctx.translate(0, bob);
    // a big round snow knight: snowball body, ice crown, scarf; no face
    ell(ctx, 0, -28, 44, 30); fs(ctx, "#ffffff", 2);
    ell(ctx, 0, -78, 34, 30); fs(ctx, "#ffffff", 2);
    ctx.fillStyle = "#eef6fb"; ell(ctx, 10, -70, 20, 18); ctx.fill(); ell(ctx, 12, -22, 28, 18); ctx.fill();
    rr(ctx, -34, -58, 68, 12, 6); fs(ctx, "#ff9fb8", 1.6);
    rr(ctx, 14, -52, 12, 30, 5); fs(ctx, "#ff9fb8", 1.4);
    for (let i = 0; i < 5; i++) { const x = -24 + i * 12; ctx.beginPath(); ctx.moveTo(x - 6, -104); ctx.lineTo(x, -122 - (i % 2) * 8); ctx.lineTo(x + 6, -104); ctx.closePath(); fs(ctx, "#cdeeff", 1.3); }
    const a = s.arm || 0;
    for (const sd of [-1, 1]) {
      ctx.save(); ctx.translate(sd * 40, -66); ctx.rotate(sd * (0.6 - a * 1.4));
      ctx.strokeStyle = C.line; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(sd * 4, 30); ctx.stroke();
      ctx.strokeStyle = "#b88a62"; ctx.lineWidth = 2.4; ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = "#9fd3b7"; for (const y of [-34, -18]) { ell(ctx, 0, y, 4, 4); ctx.fill(); }
    if (s.stunned) stunStars(ctx, t, -136);
    ctx.restore();
  }
  function drawClamp(ctx, t, s) {
    const bob = s.stunned ? 0 : Math.abs(Math.sin(t * 3)) * 3;
    ctx.save(); ctx.translate(0, -bob);
    for (const sd of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.strokeStyle = C.line; ctx.lineWidth = 4; const ph = Math.sin(t * 8 + i + sd) * 4; ctx.beginPath(); ctx.moveTo(sd * 24, -18); ctx.lineTo(sd * (50 + i * 8), -4 + ph); ctx.stroke(); ctx.strokeStyle = "#ff9f86"; ctx.lineWidth = 2.4; ctx.stroke(); }
    ell(ctx, 0, -40, 54, 34); fs(ctx, "#ffb8a0", 2);
    ctx.fillStyle = "#ffd5c6"; ell(ctx, -10, -52, 26, 10); ctx.fill();
    // a captain's hat
    rr(ctx, -22, -86, 44, 16, 6); fs(ctx, "#f3f6ff", 1.6); rr(ctx, -30, -74, 60, 8, 4); fs(ctx, "#9fc3e6", 1.4); ctx.fillStyle = "#ffe08a"; star(ctx, 0, -79, 5, 2.2, 5); ctx.fill();
    const a = s.arm || 0;
    for (const sd of [-1, 1]) {
      ctx.save(); ctx.translate(sd * 58, -56 - a * 16); ctx.rotate(sd * (0.2 + a * 0.6));
      ctx.beginPath(); ctx.moveTo(0, 14); ctx.quadraticCurveTo(sd * 30, 10, sd * 26, -16); ctx.quadraticCurveTo(sd * 12, -2, sd * 4, -18); ctx.quadraticCurveTo(-sd * 10, 0, 0, 14); fs(ctx, "#ff9f86", 1.6);
      ctx.restore();
    }
    if (s.stunned) stunStars(ctx, t, -104);
    ctx.restore();
  }
  function drawGrandbloom(ctx, t, s) {
    ctx.save();
    // roots
    ctx.strokeStyle = "#9ec97a"; ctx.lineWidth = 6; ctx.lineCap = "round";
    for (const sd of [-1, 1]) { ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(sd * 30, -2, sd * 52, 4 + Math.sin(t * 2 + sd) * 2); ctx.stroke(); }
    // stem and big leaves
    rr(ctx, -8, -66, 16, 66, 8); fs(ctx, "#9fd27a", 1.8);
    const a = s.arm || 0;
    for (const sd of [-1, 1]) { ctx.save(); ctx.translate(sd * 8, -34); ctx.rotate(sd * (0.9 - a * 0.8)); ell(ctx, sd * 24, 0, 26, 11); fs(ctx, "#b6e08f", 1.5); ctx.restore(); }
    // flower head
    const sway = s.stunned ? 0 : Math.sin(t * 1.6) * 0.08;
    ctx.translate(0, -82); ctx.rotate(sway);
    for (let i = 0; i < 10; i++) { const ang = i * TAU / 10 + t * 0.2; ell(ctx, Math.cos(ang) * 30, Math.sin(ang) * 26, 18, 11, ang); fs(ctx, i % 2 ? "#ffc6dc" : "#ffb0cd", 1.4); }
    ell(ctx, 0, 0, 22, 20); fs(ctx, "#ffe08a", 1.6);
    ctx.fillStyle = "#ffd05a"; for (let i = 0; i < 7; i++) { const ang = i * TAU / 7; ell(ctx, Math.cos(ang) * 10, Math.sin(ang) * 9, 2.5, 2.5); ctx.fill(); }
    ctx.restore();
    if (s.stunned) { ctx.save(); stunStars(ctx, t, -128); ctx.restore(); }
  }
  function drawPrismatica(ctx, t, s) {
    const bob = s.stunned ? 0 : Math.sin(t * 2) * 4;
    ctx.save(); ctx.translate(0, -14 + bob);
    // a tall crystal guardian with floating shards
    const body = (h, w, col, shade, dx = 0) => {
      ctx.beginPath(); ctx.moveTo(dx - w, -16); ctx.lineTo(dx - w * 0.7, -h); ctx.lineTo(dx, -h - w); ctx.lineTo(dx + w * 0.7, -h); ctx.lineTo(dx + w, -16); ctx.lineTo(dx, 0); ctx.closePath(); fs(ctx, col, 1.8);
      ctx.fillStyle = shade; ctx.beginPath(); ctx.moveTo(dx, -h - w); ctx.lineTo(dx + w * 0.7, -h); ctx.lineTo(dx + w, -16); ctx.lineTo(dx, 0); ctx.closePath(); ctx.fill();
    };
    body(84, 34, "#e6dcff", "#d2c4fb");
    ctx.fillStyle = "rgba(255,255,255,0.75)"; ctx.fillRect(-18, -76, 5, 40);
    ell(ctx, 0, -58, 11, 11); fs(ctx, "#fff7d1", 1.5);
    const glow = `hsl(${(t * 60) % 360},90%,80%)`; ctx.fillStyle = glow; star(ctx, 0, -58, 7, 3, 4); ctx.fill();
    const a = s.arm || 0;
    for (let i = 0; i < 4; i++) {
      const ang = t * 1.4 + i * TAU / 4, rx = 62 + a * 20;
      ctx.save(); ctx.translate(Math.cos(ang) * rx, -60 + Math.sin(ang) * 18);
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(7, 0); ctx.lineTo(0, 12); ctx.lineTo(-7, 0); ctx.closePath(); fs(ctx, ["#ffd0e6", "#c8ecff", "#fff2b8", "#d7f5d0"][i], 1.3);
      ctx.restore();
    }
    if (s.stunned) stunStars(ctx, t, -124);
    ctx.restore();
  }
  const BOSS_ART = { tinkerbolt: (c, t, s) => A.drawTinkerbolt(c, t, s), cumulus: drawCumulus, snowdrift: drawSnowdrift, clamp: drawClamp, grandbloom: drawGrandbloom, prismatica: drawPrismatica };
  function drawBossArt(ctx, id, t, s) { (BOSS_ART[id] || BOSS_ART.tinkerbolt)(ctx, t, s); }

  /* =====================================================================
     Companions: small, faceless friends (feet at 0,0)
     ===================================================================== */
  function drawCompanion(ctx, id, t, moving) {
    const hop = moving ? Math.abs(Math.sin(t * 9)) * 4 : Math.sin(t * 2.5) * 1.5;
    ctx.save(); ctx.translate(0, -hop);
    if (id === "bumble") { // a fuzzy flower-bee puff (Landing Meadow)
      ctx.translate(0, -22);
      const w = Math.abs(Math.sin(t * 30)) * 6 + 3;
      ell(ctx, -6, -9, w, 4, -0.5); fs(ctx, "rgba(255,255,255,0.9)", 1); ell(ctx, 6, -9, w, 4, 0.5); fs(ctx, "rgba(255,255,255,0.9)", 1);
      ell(ctx, 0, 0, 10, 9); fs(ctx, "#ffe08a", 1.4); ctx.fillStyle = "#f3c95a"; ctx.fillRect(-9, -1, 18, 3);
    } else if (id === "wisp") { // a tiny cloud with a spark (Puffcloud Isles)
      ctx.translate(0, -26);
      for (const [x, y, r] of [[-6, 0, 7], [6, 0, 7], [0, -5, 8]]) puff(ctx, x, y, r, "#ffffff", "#dfe3f3");
      ctx.fillStyle = "#bfe4f7"; star(ctx, 0, 8, 4, 1.6, 4); ctx.fill();
    } else if (id === "snowpuff") { // a round snow bunny-puff (Sugarfrost)
      ell(ctx, 0, -9, 11, 9); fs(ctx, "#ffffff", 1.4);
      ell(ctx, -5, -20, 3, 7, -0.2); fs(ctx, "#ffffff", 1.2); ell(ctx, 5, -20, 3, 7, 0.2); fs(ctx, "#ffffff", 1.2);
      ctx.fillStyle = "#cdeeff"; ell(ctx, 4, -6, 4, 3); ctx.fill();
    } else if (id === "jelly") { // a floating sea jelly (Tidepool Cove)
      ctx.translate(0, -24);
      ctx.strokeStyle = "#c7a6ff"; ctx.lineWidth = 1.6; for (const x of [-5, 0, 5]) { ctx.beginPath(); ctx.moveTo(x, 2); ctx.quadraticCurveTo(x + Math.sin(t * 4 + x) * 3, 9, x, 15); ctx.stroke(); }
      ctx.beginPath(); ctx.moveTo(-11, 3); ctx.quadraticCurveTo(-11, -12, 0, -12); ctx.quadraticCurveTo(11, -12, 11, 3); ctx.closePath(); fs(ctx, "rgba(230,215,255,0.95)", 1.4);
    } else if (id === "seedling") { // a walking sprout (Petalwood)
      rr(ctx, -7, -14, 14, 14, 6); fs(ctx, "#c9a27c", 1.3);
      ctx.strokeStyle = "#7fbf5a"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -14); ctx.lineTo(0, -22); ctx.stroke();
      ell(ctx, -5, -24, 6, 3.5, -0.4); fs(ctx, "#a6d67f", 1.1); ell(ctx, 5, -26, 6, 3.5, 0.4); fs(ctx, "#a6d67f", 1.1);
      ell(ctx, 0, -28, 3, 3); fs(ctx, "#ffb3d1", 1);
    } else { // glint: a crystal moth (Prism Canyon)
      ctx.translate(0, -26);
      const w = 0.6 + Math.abs(Math.sin(t * 12)) * 0.4;
      for (const sd of [-1, 1]) { ctx.save(); ctx.scale(sd * w, 1); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(13, -9); ctx.lineTo(11, 6); ctx.closePath(); fs(ctx, sd < 0 ? "#ffd0e6" : "#c8ecff", 1.1); ctx.restore(); }
      ell(ctx, 0, 0, 3, 7); fs(ctx, "#fff2b8", 1.1);
    }
    ctx.restore();
  }

  /* =====================================================================
     Icons (drawn around 0,0 inside a box of about 2r)
     ===================================================================== */
  function partIcon(g, id, r) {
    const k = r / 20; g.save(); g.scale(k, k); g.lineWidth = 1.6; g.strokeStyle = C.line;
    if (id === "core") { g.fillStyle = "#ffd36b"; star(g, 0, 0, 16, 7, 5); g.fill(); g.stroke(); }
    else if (id === "wings") { for (const [x, y, rr2] of [[-8, 2, 9], [6, 4, 8], [0, -6, 10]]) { ell(g, x, y, rr2, rr2 * 0.8); fs(g, "#ffffff", 1.4); } }
    else if (id === "heater") { rr(g, -8, -12, 16, 24, 5); fs(g, "#f3c7a6", 1.5); g.fillStyle = "#ff9f86"; ell(g, 0, -2, 4, 6); g.fill(); }
    else if (id === "fins") { g.beginPath(); g.moveTo(-12, 10); g.quadraticCurveTo(-4, -16, 14, -12); g.quadraticCurveTo(2, -2, 8, 12); g.closePath(); fs(g, "#9fdcf0", 1.5); }
    else if (id === "sail") { g.beginPath(); g.moveTo(-6, -16); g.lineTo(-6, 14); g.stroke(); g.beginPath(); g.moveTo(-4, -14); g.quadraticCurveTo(18, -4, -4, 10); g.closePath(); fs(g, C.pinkLight, 1.5); }
    else if (id === "prism") { g.beginPath(); g.moveTo(0, -16); g.lineTo(12, 0); g.lineTo(0, 16); g.lineTo(-12, 0); g.closePath(); fs(g, "#cfe9ff", 1.5); g.fillStyle = "rgba(255,180,220,0.6)"; g.beginPath(); g.moveTo(0, -16); g.lineTo(12, 0); g.lineTo(0, 16); g.closePath(); g.fill(); }
    g.restore();
  }
  const PLANET_COL = {
    meadow: ["#b6dc85", "#9fd3f5", "#ffd6e0"], puffcloud: ["#f2f4ff", "#bfe4f7", "#e5dbf7"], sugarfrost: ["#eef7fb", "#9fd3b7", "#ff9fb8"],
    tidepool: ["#f6dfb8", "#9fdcf0", "#ffb3b3"], petalwood: ["#f8c6dc", "#b6dc85", "#d9c6f2"], prism: ["#f6c9a8", "#d7c8ff", "#c8ecff"], home: ["#a6d67f", "#ffe08a", "#9fd3f5"],
  };
  function planetIcon(g, id, r) {
    const c = PLANET_COL[id] || PLANET_COL.meadow;
    ell(g, 0, 0, r, r); fs(g, c[0], 2);
    g.save(); ell(g, 0, 0, r, r); g.clip();
    g.fillStyle = c[1]; ell(g, -r * 0.35, r * 0.45, r * 0.7, r * 0.35); g.fill(); ell(g, r * 0.5, -r * 0.2, r * 0.45, r * 0.3); g.fill();
    g.fillStyle = c[2]; ell(g, r * 0.1, -r * 0.6, r * 0.5, r * 0.2); g.fill();
    g.fillStyle = "rgba(255,255,255,0.55)"; ell(g, -r * 0.4, -r * 0.4, r * 0.28, r * 0.18, -0.6); g.fill();
    g.restore();
    g.strokeStyle = C.line; g.lineWidth = 2; ell(g, 0, 0, r, r); g.stroke();
    if (id === "home") { g.fillStyle = "#fff"; star(g, r * 0.62, -r * 0.62, r * 0.28, r * 0.12, 5); g.fill(); }
  }
  // Gadgets: well (Gravity Well), gust (Gust Burst), frost (Frost Bloom)
  function gadgetIcon(g, id, r) {
    const k = r / 14; g.save(); g.scale(k, k);
    if (id === "well") { g.strokeStyle = "#7a5fb0"; g.lineWidth = 2.4; g.beginPath(); g.arc(0, 0, 8, 0, 4.6); g.stroke(); g.beginPath(); g.arc(0, 0, 3.5, 2, 6.4); g.stroke(); }
    else if (id === "gust") { g.strokeStyle = "#3e9fc9"; g.lineWidth = 2.4; g.lineCap = "round"; for (const [y, l] of [[-5, 10], [0, 14], [5, 8]]) { g.beginPath(); g.moveTo(-8, y); g.lineTo(-8 + l, y); g.arc(-8 + l, y - 2.5, 2.5, Math.PI / 2, -Math.PI / 2, true); g.stroke(); } }
    else if (id === "frost") { g.strokeStyle = "#5fb7e6"; g.lineWidth = 2.2; g.lineCap = "round"; for (let i = 0; i < 6; i++) { const a = i * TAU / 6; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 9, Math.sin(a) * 9); g.stroke(); } }
    g.restore();
  }
  // Small icons used inside picture-text
  function miniIcon(g, id, r) {
    const k = r / 10; g.save(); g.scale(k, k); g.lineWidth = 1.3; g.strokeStyle = C.line;
    if (id === "sword") { g.rotate(-0.8); rr(g, -1.8, -10, 3.6, 13, 1.5); fs(g, "#eafffb", 1.2); g.fillStyle = C.mint; g.fillRect(-5, 3, 10, 2.5); rr(g, -1.4, 5, 2.8, 5, 1); fs(g, C.pack, 1); }
    else if (id === "blaster") { rr(g, -8, -4, 14, 7, 3); fs(g, "#f3e6d2", 1.2); rr(g, -5, 1, 4, 6, 1.5); fs(g, "#f3e6d2", 1.1); ell(g, 7, -0.5, 2, 2); g.fillStyle = C.teal; g.fill(); }
    else if (id === "roll") { g.strokeStyle = "#a07a50"; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 7, -2.4, 2.2); g.stroke(); g.fillStyle = "#a07a50"; g.beginPath(); g.moveTo(6, 4); g.lineTo(9, -1); g.lineTo(2, 1); g.fill(); }
    else if (id === "heart") { g.fillStyle = "#ff8fa8"; g.beginPath(); g.moveTo(0, 7); g.bezierCurveTo(-10, -1, -5, -9, 0, -4); g.bezierCurveTo(5, -9, 10, -1, 0, 7); g.fill(); }
    else if (id === "lock") { rr(g, -6, -2, 12, 10, 2); fs(g, C.teal, 1.2); g.strokeStyle = C.line; g.lineWidth = 1.8; g.beginPath(); g.arc(0, -2, 4.5, Math.PI, 0); g.stroke(); }
    else if (id === "beacon") { rr(g, -1.5, -6, 3, 12, 1); fs(g, "#f3e6d2", 1); ell(g, 0, -8, 4.5, 4.5); fs(g, "#ffe08a", 1.1); }
    else if (id === "crate") { rr(g, -7, -6, 14, 12, 2); fs(g, "#f1dcbc", 1.2); g.fillStyle = C.mint; g.fillRect(-7, -2, 14, 3); }
    else if (id === "ship") { ell(g, 0, 1, 10, 5); fs(g, "#f3e6d2", 1.2); ell(g, -1, -3, 5, 3.5); fs(g, "#bfeaf8", 1); }
    else if (id === "star") { g.fillStyle = "#ffd36b"; star(g, 0, 0, 9, 4, 5); g.fill(); g.stroke(); }
    else if (id === "gate") { g.strokeStyle = C.tealDeep; g.lineWidth = 2.4; g.beginPath(); g.moveTo(-8, 6); g.lineTo(8, 6); g.stroke(); for (const x of [-8, 8]) { rr(g, x - 1.8, -8, 3.6, 14, 1.5); fs(g, "#f3e6d2", 1); } }
    else if (id === "boss") { g.fillStyle = "#ff8fa8"; star(g, 0, 0, 9, 5, 6); g.fill(); g.stroke(); }
    else if (id === "friend") { ell(g, 0, 2, 7, 6); fs(g, "#ffe08a", 1.1); ell(g, -3, -6, 2.5, 4, -0.3); fs(g, "#ffe08a", 1); ell(g, 3, -6, 2.5, 4, 0.3); fs(g, "#ffe08a", 1); }
    else if (id === "up") { g.fillStyle = "#5fcf8f"; g.beginPath(); g.moveTo(0, -8); g.lineTo(8, 2); g.lineTo(-8, 2); g.closePath(); g.fill(); g.fillRect(-3, 2, 6, 6); }
    else if (id === "team") { for (const x of [-5, 5]) { ell(g, x, 2, 4.5, 6); fs(g, x < 0 ? "#a8c697" : "#a9cbe8", 1); ell(g, x, -6, 3.5, 3.5); fs(g, x < 0 ? "#778c78" : "#5b6b8f", 1); } }
    else if (id === "armor") { g.beginPath(); g.moveTo(-8, -8); g.lineTo(8, -8); g.lineTo(7, 4); g.quadraticCurveTo(0, 10, -7, 4); g.closePath(); fs(g, "#fbead6", 1.2); g.fillStyle = C.mint; g.fillRect(-7, -3, 14, 3); }
    else if (id === "dye") { g.beginPath(); g.moveTo(0, -9); g.quadraticCurveTo(8, 0, 6, 4); g.arc(0, 4, 6, 0, Math.PI); g.quadraticCurveTo(-8, 0, 0, -9); g.closePath(); fs(g, "#cdb6ec", 1.2); }
    else if (id === "decor") { rr(g, -7, -5, 14, 11, 2); fs(g, "#ffd6e0", 1.1); g.fillStyle = C.mint; g.fillRect(-1.5, -5, 3, 11); rr(g, -9, -8, 18, 4, 1.5); fs(g, "#ffe8ef", 1); }
    else if (id === "seed") { g.beginPath(); g.moveTo(-6, -4); g.quadraticCurveTo(-8, 7, 0, 8); g.quadraticCurveTo(8, 7, 6, -4); g.closePath(); fs(g, "#e8c99f", 1.1); g.fillStyle = "#ffd36b"; ell(g, 0, 1, 2.5, 2.5); g.fill(); }
    else if (id === "gear") { g.fillStyle = "#c9b8a3"; for (let i = 0; i < 8; i++) { const a = i * TAU / 8; g.fillRect(Math.cos(a) * 7 - 2, Math.sin(a) * 7 - 2, 4, 4); } ell(g, 0, 0, 7, 7); fs(g, "#e0d2c0", 1.1); ell(g, 0, 0, 2.5, 2.5); g.fillStyle = "#fff"; g.fill(); }
    else if (["well", "gust", "frost"].includes(id)) { g.restore(); gadgetIcon(g, id, r); return; }
    g.restore();
  }

  /* =====================================================================
     Picture-text for banners and prompts: "[J] {sword}  Swing!" draws a J key cap, a sword, then the word.
     ===================================================================== */
  const TOKEN = /(\[[^\]]{1,6}\]|\{[a-z]{2,8}\})/g;
  function richParts(text) { return String(text).split(TOKEN).filter((s) => s !== ""); }
  function richWidth(ctx, text, size) {
    let w = 0;
    for (const p of richParts(text)) {
      if (p[0] === "[" && p.endsWith("]")) { const k = p.slice(1, -1); ctx.save(); ctx.font = `700 ${Math.round(size * 0.78)}px Fredoka, Lexend, sans-serif`; w += Math.max(size * 1.35, ctx.measureText(k).width + size * 0.8) + size * 0.25; ctx.restore(); }
      else if (p[0] === "{" && p.endsWith("}")) w += size * 1.35;
      else w += ctx.measureText(p).width;
    }
    return w;
  }
  // Draws centered on (x, y) unless align is "left". ctx.font must already be set (its size = size).
  function rich(ctx, text, x, y, size, color = "#4a3f3d", align = "center") {
    let cx = align === "center" ? x - richWidth(ctx, text, size) / 2 : x;
    const font = ctx.font;
    ctx.textBaseline = "middle";
    for (const p of richParts(text)) {
      if (p[0] === "[" && p.endsWith("]")) {
        const k = p.slice(1, -1);
        ctx.font = `700 ${Math.round(size * 0.78)}px Fredoka, Lexend, sans-serif`;
        const w = Math.max(size * 1.35, ctx.measureText(k).width + size * 0.8), h = size * 1.35;
        ctx.fillStyle = "#d8cbbf"; rr(ctx, cx, y - h / 2 + 2, w, h, size * 0.3); ctx.fill();
        ctx.fillStyle = "#fffaf3"; rr(ctx, cx, y - h / 2, w, h - 2, size * 0.3); ctx.fill(); ctx.strokeStyle = "rgba(90,75,73,0.45)"; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = "#4a3f3d"; ctx.textAlign = "center"; ctx.fillText(k, cx + w / 2, y);
        cx += w + size * 0.25; ctx.font = font;
      } else if (p[0] === "{" && p.endsWith("}")) {
        ctx.save(); ctx.translate(cx + size * 0.65, y); miniIcon(ctx, p.slice(1, -1), size * 0.55); ctx.restore();
        cx += size * 1.35;
      } else {
        ctx.fillStyle = color; ctx.textAlign = "left"; ctx.fillText(p, cx, y); cx += ctx.measureText(p).width;
      }
    }
    ctx.textAlign = "center";
  }
  // The same picture-text drawn once into a small canvas and copied each frame (text is slow to draw on Chromebooks)
  const richCache = new Map();
  function richImg(ctx, text, x, y, size, color = "#4a3f3d", align = "center", weight = 600) {
    const key = text + "|" + Math.round(size * 10) + "|" + color + "|" + weight;
    let c = richCache.get(key);
    if (!c) {
      const m = A.canvas(4, 4).getContext("2d"); m.font = `${weight} ${Math.round(size)}px Fredoka, Lexend, system-ui, sans-serif`;
      const w = Math.ceil(richWidth(m, text, size)) + 8, h = Math.ceil(size * 1.6) + 6;
      c = A.canvas(w, h); const g = c.getContext("2d"); g.font = m.font;
      rich(g, text, 4, h / 2, size, color, "left");
      c.w0 = w; c.h0 = h;
      richCache.set(key, c);
      if (richCache.size > 60) richCache.delete(richCache.keys().next().value);
    }
    const dx = align === "center" ? x - (c.w0 - 8) / 2 - 4 : align === "right" ? x - c.w0 + 4 : x - 4;
    ctx.drawImage(c, Math.round(dx), Math.round(y - c.h0 / 2));
    return c.w0 - 8;
  }
  // An icon drawn into a small canvas, for HTML menus (cached as data URLs)
  const urlCache = {};
  function iconUrl(kind, id, px = 48) {
    const key = kind + ":" + id + ":" + px;
    if (urlCache[key]) return urlCache[key];
    const c = A.canvas(px, px), g = c.getContext("2d"); g.translate(px / 2, px / 2);
    if (kind === "part") partIcon(g, id, px * 0.4);
    else if (kind === "planet") planetIcon(g, id, px * 0.42);
    else if (kind === "gadget") gadgetIcon(g, id, px * 0.4);
    else if (kind === "mini") miniIcon(g, id, px * 0.38);
    else if (kind === "companion") { g.translate(0, px * 0.38); g.scale(px / 44, px / 44); drawCompanion(g, id, 0.3, false); }
    else if (kind === "boss") { g.translate(0, px * 0.46); g.scale(px / 150, px / 150); drawBossArt(g, id, 0.5, {}); }
    return (urlCache[key] = c.toDataURL());
  }

  Object.assign(A, {
    makePlanetProps, drawPuffling, drawFlurry, drawSnapper, drawThornsprout, drawPrismite,
    drawBossArt, drawCompanion, partIcon, planetIcon, gadgetIcon, miniIcon, rich, richWidth, richImg, iconUrl,
  });
})(window.MML);
