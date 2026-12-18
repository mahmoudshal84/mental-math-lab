/* Stranded: the page (title screen, menus, saving, loot cards, transitions)
   Phase 1 prototype on a hidden page (stranded.html, not linked from the home page yet).
   Saved in the student's progress doc as progress.stranded:
     { v: 1, look: "girl" | "boy", difficulty: "explorer" | "adventurer", gear: { melee, ranged, armor }, bag: [items],
       parts: ["core"], clears: { meadow: n }, best: { meadow: seconds }, math: { right, wrong }, run: checkpoint or null, at }
   Saving reloads the progress doc first and only changes "stranded", so Stranded never overwrites coins,
   stars or MAP data with an older copy. Nothing in Stranded touches coins, XP or leaderboards. */
(async function () {
  const B = MML.backend, PR = MML.progress, A = MML.strandedArt, L = MML.strandedLoot, S = MML.strandedAudio, G = MML.strandedGame;
  const $ = (id) => document.getElementById(id);
  const PARTS_TOTAL = 6; // one ship part per planet

  const user = await B.requireStudent();
  let prog;
  try { prog = await B.loadProgress(user.uid); }
  catch (e) { $("loading").textContent = "Couldn't load your progress. Check your internet and refresh the page."; return; }
  A.init();
  const tier = PR.mapData(prog.map).unlocked;             // MAP Practice tier for math moments (no MAP data → 1)
  let data = cleanData(prog.stranded);
  const testMode = B.demo && /[?&]test=1/.test(location.search);

  function cleanData(d) {
    d = d && typeof d === "object" ? d : {};
    const st = L.starter();
    const gear = {};
    for (const s of L.SLOTS) { const it = L.clean(d.gear && d.gear[s]); gear[s] = it && it.slot === s ? it : st[s]; }
    return {
      v: 1, look: d.look === "boy" || d.look === "girl" ? d.look : null,
      difficulty: d.difficulty === "explorer" ? "explorer" : "adventurer",
      gear, bag: (Array.isArray(d.bag) ? d.bag : []).map(L.clean).filter(Boolean).slice(-L.BAG_MAX),
      parts: Array.isArray(d.parts) ? d.parts.filter((p) => typeof p === "string").slice(0, 10) : [],
      clears: Object.assign({}, d.clears), best: Object.assign({}, d.best),
      math: { right: (d.math && d.math.right) || 0, wrong: (d.math && d.math.wrong) || 0 },
      run: d.run && typeof d.run === "object" && d.run.mission === "meadow" ? d.run : null,
      at: d.at || null,
    };
  }

  /* ---------- Saving ---------- */
  let saving = Promise.resolve(), dirtyT = null;
  function save(why) {
    clearTimeout(dirtyT); dirtyT = null;
    data.at = Date.now();
    const copy = JSON.parse(JSON.stringify(data));
    try { localStorage.setItem("mml-stranded-" + user.uid, JSON.stringify(copy)); } catch (e) { }
    saving = saving.then(async () => {
      try {
        const fresh = await B.loadProgress(user.uid);   // newest copy, so nothing else gets overwritten
        fresh.stranded = copy;
        await B.saveProgress(user, fresh);
        prog = fresh;
        if (why) toast(why);
        $("saveLine").textContent = "";
        return true;
      } catch (e) {
        $("saveLine").textContent = "Couldn't save to the cloud. Your progress is kept on this computer for now.";
        toast("Couldn't save. Check your internet.");
        return false;
      }
    });
    return saving;
  }
  const saveSoon = () => { if (!dirtyT) dirtyT = setTimeout(() => save(), 10000); };
  document.addEventListener("visibilitychange", () => { if (document.hidden && dirtyT) save(); });

  let toastT = null;
  function toast(text) { const t = $("toast"); t.textContent = text; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => (t.hidden = true), 2600); }

  /* ---------- Title screen ---------- */
  let game = null, screen = "title", lastLoot = null, transition = null;
  const canvas = $("world");
  function show(id, on) { $(id).hidden = !on; }
  function setScreen(name) {
    screen = name;
    for (const id of ["title", "pause", "gear", "controls", "results", "confirm"]) show(id, id === name || (name === "gear-title" && id === "gear") || (name === "controls-title" && id === "controls"));
    if (name === "title") { refreshTitle(); focusFirst($("title")); }
    if (name === "pause") focusFirst($("pause"));
  }
  function focusFirst(root) { const b = [...root.querySelectorAll("button:not([hidden]):not([disabled])")].find((x) => x.offsetParent !== null); if (b) b.focus(); }
  function refreshTitle() {
    const look = data.look || "girl";
    document.querySelectorAll("[data-look]").forEach((b) => { const on = b.dataset.look === data.look; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
    document.querySelectorAll("[data-diff]").forEach((b) => { const on = b.dataset.diff === data.difficulty; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
    $("diffNote").textContent = data.difficulty === "explorer"
      ? "Explorer: enemies hit softer and slower, berries heal more, and aiming helps more. Great if you don't play many games."
      : "Adventurer: the full challenge.";
    $("continueBtn").hidden = !data.run;
    $("startBtn").textContent = data.run ? "Start over: Landing Meadow" : (data.clears.meadow ? "Play again: Landing Meadow" : "Start: Landing Meadow");
    $("startBtn").classList.toggle("st-primary", !data.run);
    $("soundBtn").textContent = S.muted() ? "🔇 Sound: off (M)" : "🔊 Sound: on (M)";
    const n = data.parts.length;
    $("progressLine").textContent = `Ship parts: ${n} of ${PARTS_TOTAL}` + (data.clears.meadow ? ` · Landing Meadow cleared ${data.clears.meadow} time${data.clears.meadow === 1 ? "" : "s"}` : "") + ` · Math: MAP Tier ${tier}`;
    const g = $("lookPreview").getContext("2d");
    g.clearRect(0, 0, 96, 120);
    g.fillStyle = "rgba(70,95,50,0.2)"; A.ell(g, 48, 108, 20, 6); g.fill();
    g.drawImage(A.explorerSprite(look, "down", 8 + (Math.floor(performance.now() / 700) % 2)), 10, 4, 76, 100);
    $("lookPreview").style.opacity = data.look ? 1 : 0.45;
  }
  setInterval(() => { if (screen === "title") { const g = $("lookPreview").getContext("2d"); g.clearRect(0, 0, 96, 120); g.fillStyle = "rgba(70,95,50,0.2)"; A.ell(g, 48, 108, 20, 6); g.fill(); g.drawImage(A.explorerSprite(data.look || "girl", "down", 8 + (Math.floor(performance.now() / 700) % 2)), 10, 4, 76, 100); } }, 700);
  document.querySelectorAll("[data-look]").forEach((b) => (b.onclick = () => { data.look = b.dataset.look; S.unlock(); S.sfx("click"); refreshTitle(); saveSoon(); }));
  document.querySelectorAll("[data-diff]").forEach((b) => (b.onclick = () => { data.difficulty = b.dataset.diff; S.unlock(); S.sfx("click"); refreshTitle(); saveSoon(); }));
  $("soundBtn").onclick = () => { S.unlock(); S.setMuted(!S.muted()); refreshTitle(); };
  $("pauseSoundBtn").onclick = () => { S.setMuted(!S.muted()); pauseText(); };
  $("controlsBtn").onclick = () => { setScreen("controls-title"); $("ctlBack").focus(); };
  $("pauseControlsBtn").onclick = () => { setScreen("controls"); $("ctlBack").focus(); };
  $("ctlBack").onclick = () => setScreen(game && !transition ? "pause" : "title");
  $("gearBtn").onclick = () => openGear("title");
  $("pauseGearBtn").onclick = () => openGear("pause");
  $("startBtn").onclick = () => begin(false);
  $("continueBtn").onclick = () => begin(true);
  $("resumeBtn").onclick = () => resume();
  $("quitBtn").onclick = () => quit();
  $("againBtn").onclick = () => begin(false);
  $("campBtn").onclick = () => { setScreen("title"); };

  function begin(fromCheckpoint) {
    S.unlock();
    if (!data.look) { toast("Pick your explorer first: Girl or Boy."); document.querySelector("[data-look]").focus(); return; }
    if (MML.siteLock.blocked()) return;
    if (!fromCheckpoint && data.run && screen !== "confirm") { setScreen("confirm"); $("confirmNo").focus(); return; }
    if (!fromCheckpoint) data.run = null;
    const resume = fromCheckpoint ? data.run : null;
    setScreen(null);
    playIntro(resume ? "resume" : "crash", () => startGame(resume));
  }
  $("confirmYes").onclick = () => begin(false);
  $("confirmNo").onclick = () => setScreen("title");

  function startGame(resume) {
    if (game) game.stop();
    game = G.create(canvas, {
      look: data.look, difficulty: data.difficulty, tier, gear: data.gear, resume, test: testMode,
      hooks: {
        onCheckpoint(snap) { data.run = snap; save(snap.cp === "boss" ? "Progress saved." : "Checkpoint saved."); },
        onLoot(item) { addLoot(item); },
        onComplete(sum) { complete(sum); },
        onMath(open) { if (open) clearLootCards(); },
        onStatus() { },
      },
    });
    S.ambience(true);
    game.start();
    if (testMode) window.MML.strandedRun = game;
  }

  /* ---------- Loot cards ---------- */
  function powerDiff(item) { const cur = data.gear[item.slot]; return item.power - (cur ? cur.power : 0); }
  function addLoot(item) {
    if (data.bag.length >= L.BAG_MAX) { toast("Your bag is full! Equip or keep your best gear (more room comes with the workshop)."); return; }
    data.bag.push(item);
    lastLoot = item;
    const R = A.RARITY[item.rarity], d = powerDiff(item);
    const card = document.createElement("div");
    card.className = "st-loot-card r" + item.rarity;
    card.innerHTML = `<span class="st-loot-rar"></span><strong></strong><span class="st-loot-pow"></span><span class="st-loot-perk"></span><span class="st-loot-hint"></span>`;
    card.querySelector(".st-loot-rar").textContent = R.name + " " + ({ melee: "sword", ranged: "blaster", armor: "armor" })[item.slot];
    card.querySelector("strong").textContent = item.name;
    card.querySelector(".st-loot-pow").textContent = `Power ${item.power} ` + (d > 0 ? `(▲ ${d} better)` : d < 0 ? `(▼ ${-d})` : "(same)");
    card.querySelector(".st-loot-perk").textContent = item.perks.map((p) => "✦ " + L.PERKS[p].text).join("  ");
    card.querySelector(".st-loot-hint").textContent = d > 0 ? "Press G to equip it" : "Saved in your bag (I)";
    const box = $("lootCards");
    box.appendChild(card);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { card.classList.add("out"); setTimeout(() => card.remove(), 400); }, 5200);
    saveSoon();
  }
  function clearLootCards() { $("lootCards").innerHTML = ""; }
  function equip(item) {
    const idx = data.bag.findIndex((b) => b.id === item.id);
    if (idx < 0) return;
    const old = data.gear[item.slot];
    data.bag.splice(idx, 1);
    if (old) data.bag.push(old);
    data.gear[item.slot] = item;
    if (game) game.setGear(data.gear);
    S.sfx("pickup");
    saveSoon();
  }

  /* ---------- Gear screen ---------- */
  let gearFrom = "title", gearSel = 0;
  function itemHtml(it, eq) {
    const R = A.RARITY[it.rarity], slot = ({ melee: "Sword", ranged: "Blaster", armor: "Armor" })[it.slot];
    const d = eq ? 0 : powerDiff(it);
    return `<span class="st-g-rar">${R.name} ${slot.toLowerCase()}</span><strong></strong><span class="st-g-pow">Power ${it.power}${eq ? "" : d > 0 ? ` <b class="up">▲${d}</b>` : d < 0 ? ` <b class="down">▼${-d}</b>` : ""}</span><span class="st-g-perks"></span>`;
  }
  function fillItem(el, it) {
    el.querySelector("strong").textContent = it.name;
    el.querySelector(".st-g-perks").textContent = it.perks.map((p) => L.PERKS[p].name + ": " + L.PERKS[p].text).join(" · ");
  }
  function renderGear() {
    const eqBox = $("equipped"); eqBox.innerHTML = "";
    for (const s of L.SLOTS) {
      const it = data.gear[s], el = document.createElement("div");
      el.className = "st-gitem eq r" + it.rarity; el.innerHTML = `<span class="st-g-slot">${({ melee: "Sword (J)", ranged: "Blaster (K)", armor: "Armor" })[s]}</span>` + itemHtml(it, true); fillItem(el, it);
      eqBox.appendChild(el);
    }
    const bag = $("bag"); bag.innerHTML = "";
    const items = data.bag.slice().sort((a, b) => b.rarity - a.rarity || b.power - a.power);
    $("bagCount").textContent = `(${items.length} of ${L.BAG_MAX})`;
    if (!items.length) { bag.innerHTML = `<p class="st-note">Nothing yet. Loot drops from critters, robots, crates and bosses.</p>`; return; }
    gearSel = Math.max(0, Math.min(items.length - 1, gearSel));
    items.forEach((it, i) => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "st-gitem r" + it.rarity + (i === gearSel ? " sel" : ""); el.setAttribute("role", "option"); el.setAttribute("aria-selected", i === gearSel);
      el.innerHTML = itemHtml(it, false) + `<span class="st-g-act">Enter: equip</span>`; fillItem(el, it);
      el.onclick = () => { gearSel = i; equip(it); renderGear(); };
      el.onfocus = () => { gearSel = i; markSel(); };
      bag.appendChild(el);
    });
  }
  function markSel() { [...$("bag").children].forEach((el, i) => { el.classList.toggle("sel", i === gearSel); el.setAttribute("aria-selected", i === gearSel); }); }
  function openGear(from) {
    gearFrom = from; gearSel = 0;
    setScreen(from === "title" ? "gear-title" : "gear");
    renderGear();
    const first = $("bag").querySelector("button"); (first || $("gearBack")).focus();
  }
  $("gearBack").onclick = () => setScreen(gearFrom);

  /* ---------- Pause ---------- */
  function pauseText() {
    $("pauseSoundBtn").textContent = S.muted() ? "Sound: off (M)" : "Sound: on (M)";
    $("pauseNote").textContent = data.run ? "Save and quit keeps your gear and loot. You'll start again at your last checkpoint." : "Save and quit keeps your gear and loot. Light the beacon to save your place in the mission.";
  }
  function pause() {
    if (!game || game.paused() || game.mathOpen() || transition) return;
    game.pause(); S.duck(true); pauseText(); setScreen("pause");
  }
  function resume() { setScreen(null); S.duck(false); if (game) game.resume(); }
  async function quit() {
    if (game) {
      const snap = game.snapshot();
      // keep the checkpoint place; areas cleared since then stay cleared
      data.run = Object.assign({}, snap, { cp: data.run && data.run.cp === "boss" ? "boss" : snap.cp });
      game.stop(); game = null;
    }
    S.ambience(false); S.duck(false);
    clearLootCards();
    setScreen("title");
    await save("Saved. See you next time!");
  }

  /* ---------- Mission complete ---------- */
  function complete(sum) {
    const first = !data.parts.includes("core");
    if (first) data.parts.push("core");
    data.clears.meadow = (data.clears.meadow || 0) + 1;
    if (!data.best.meadow || sum.time < data.best.meadow) data.best.meadow = sum.time;
    data.math.right += sum.mathRight; data.math.wrong += sum.mathWrong;
    data.run = null;
    save();
    setTimeout(() => {
      if (game) { game.stop(); game = null; }
      clearLootCards();
      playOutro(() => {
        S.ambience(false);
        $("partLine").textContent = first
          ? `Ship parts: ${data.parts.length} of ${PARTS_TOTAL}. The Star Core is back in your ship! The next planet opens in a later update.`
          : `You already have the Star Core (ship parts: ${data.parts.length} of ${PARTS_TOTAL}). The loot you found is in your bag.`;
        const m = Math.floor(sum.time / 60), s = sum.time % 60;
        const rows = [["Time", `${m}:${String(s).padStart(2, "0")}` + (data.best.meadow === sum.time ? " (your best!)" : "")], ["Critters and robots calmed", sum.kills],
          ["Crates opened", sum.crates], ["Knocked down", sum.downs], ["Difficulty", G.DIFF[sum.difficulty].name]];
        const dl = $("resStats"); dl.innerHTML = "";
        for (const [k, v] of rows) { const dt = document.createElement("dt"), dd = document.createElement("dd"); dt.textContent = k; dd.textContent = v; dl.append(dt, dd); }
        const box = $("resLoot"); box.innerHTML = "";
        if (!sum.loot.length) box.innerHTML = `<p class="st-note">No loot this time. Open crates and explore!</p>`;
        for (const it of sum.loot.sort((a, b) => b.rarity - a.rarity)) {
          const el = document.createElement("span"); el.className = "st-chip r" + it.rarity; el.textContent = `${it.name} · ${it.power}`; box.appendChild(el);
        }
        setScreen("results");
        $("againBtn").focus();
      });
    }, 900);
  }

  /* ---------- Ship transitions (the ship only appears in these) ---------- */
  function playScene(kind, done) {
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr);
    const W = canvas.width, H = canvas.height, u = H / 600;
    const ship = A.props.ship, rnd = A.rng(kind.length * 31);
    const clouds = Array.from({ length: 26 }, () => ({ x: rnd() * W, y: rnd() * H, s: (0.6 + rnd() * 1.4) * u, sp: 0.4 + rnd() * 1.2 }));
    const len = kind === "outro" ? 3.4 : kind === "resume" ? 1.6 : 3.8;
    let t0 = performance.now(), raf = 0, ended = false;
    S.ambience(true);
    if (kind !== "resume") S.sfx("engine");
    const skip = (e) => { if (e.key === "Enter" || e.key === " " || e.key === "Escape") { e.preventDefault(); end(); } };
    addEventListener("keydown", skip, true);
    function end() { if (ended) return; ended = true; cancelAnimationFrame(raf); removeEventListener("keydown", skip, true); transition = null; done(); }
    transition = { end };
    let bumped = false;
    function frame(now) {
      const t = (now - t0) / 1000;
      const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#9fd6f6"); sky.addColorStop(1, "#d9f1fc");
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      const dir = kind === "outro" ? 1 : -1;  // clouds rush down when flying up (outro), up when coming down
      for (const c of clouds) { const y = ((c.y + dir * t * 260 * c.sp * u) % (H + 200) + H + 200) % (H + 200) - 100; A.cloudPuff(ctx, c.x, y, c.s, 0.85); }
      let x = W / 2, y = H / 2, rot = 0;
      if (kind === "crash" || kind === "resume") {
        const k = Math.min(1, t / (len - 0.6));
        y = H * (-0.2 + k * 0.75); x = W * (0.3 + k * 0.2) + Math.sin(t * 7) * 6 * u; rot = Math.sin(t * 5) * 0.12;
        if (kind === "crash" && k >= 1 && !bumped) { bumped = true; S.sfx("bump"); }
        // a puff of smoke trailing behind (nothing scary)
        for (let i = 0; i < 6; i++) { ctx.fillStyle = `rgba(255,255,255,${0.5 - i * 0.07})`; A.ell(ctx, x + 70 * u, y - 60 * u - i * 26 * u, (14 + i * 6) * u, (12 + i * 5) * u); ctx.fill(); }
      } else {
        const k = Math.min(1, t / len);
        y = H * (0.6 - k * 0.95); x = W / 2 + Math.sin(t * 3) * 10 * u; rot = -0.08;
        ctx.fillStyle = "rgba(255,225,120,0.35)"; A.ell(ctx, x, y - 50 * u, 140 * u, 90 * u); ctx.fill();
      }
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(u * 1.4, u * 1.4); ctx.drawImage(ship.c, -ship.ox, -ship.oy); ctx.restore();
      ctx.font = `600 ${Math.round(20 * u)}px Fredoka, Lexend, sans-serif`; ctx.textAlign = "center"; ctx.fillStyle = "rgba(60,70,90,0.75)";
      const line = kind === "outro" ? "Flying home to camp with the Star Core…" : kind === "resume" ? "Back to the meadow…" : "Landing Meadow";
      ctx.fillText(line, W / 2, H - 70 * u);
      ctx.font = `500 ${Math.round(13 * u)}px Fredoka, Lexend, sans-serif`; ctx.fillStyle = "rgba(60,70,90,0.5)"; ctx.fillText("Enter to skip", W / 2, H - 42 * u);
      if (t >= len) { end(); return; }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }
  const playIntro = (kind, done) => playScene(kind, done);
  const playOutro = (done) => playScene("outro", done);

  /* ---------- Keyboard for menus and the game ---------- */
  addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (transition) return;
    if (k === "m" && !(game && game.mathOpen())) { S.unlock(); S.setMuted(!S.muted()); if (screen === "title") refreshTitle(); else if (screen === "pause") pauseText(); else toast(S.muted() ? "Sound off" : "Sound on"); return; }
    if (game && !game.paused() && !game.mathOpen() && screen === null) {
      if (k === "escape" || k === "p") { e.preventDefault(); pause(); }
      else if (k === "i") { e.preventDefault(); game.pause(); S.duck(true); openGear("pause"); }
      else if (k === "g" && lastLoot && data.bag.some((b) => b.id === lastLoot.id)) { equip(lastLoot); toast(`Equipped ${lastLoot.name}`); lastLoot = null; clearLootCards(); }
      return;
    }
    if (k === "escape") {
      if (screen === "pause") { e.preventDefault(); resume(); }
      else if (screen === "gear" || screen === "gear-title") { e.preventDefault(); setScreen(gearFrom); }
      else if (screen === "controls" || screen === "controls-title") { e.preventDefault(); setScreen(screen === "controls" ? "pause" : "title"); }
      else if (screen === "confirm") { e.preventDefault(); setScreen("title"); }
      return;
    }
    // arrow keys move between buttons in menus
    if (["arrowdown", "arrowup", "arrowleft", "arrowright"].includes(k) && screen) {
      const root = $(screen.replace("-title", ""));
      if (!root) return;
      const btns = [...root.querySelectorAll("button:not([disabled]), a.st-link")].filter((b) => b.offsetParent !== null && !b.hidden);
      if (!btns.length) return;
      e.preventDefault();
      const i = btns.indexOf(document.activeElement);
      const step = k === "arrowdown" || k === "arrowright" ? 1 : -1;
      const next = btns[(i + step + btns.length) % btns.length];
      next.focus();
      if (screen.startsWith("gear")) { const j = [...$("bag").children].indexOf(next); if (j >= 0) { gearSel = j; markSel(); } }
    }
  });
  addEventListener("pointerdown", () => S.unlock(), { once: true });
  addEventListener("keydown", () => S.unlock(), { once: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });

  /* ---------- Locks: the site, the student's grade, or "MAP only" ---------- */
  MML.siteLock.start(user, {
    story: true, // the teacher's "Lock Stranded" button on the admin page
    onLock() {
      if (game) { if (!game.paused()) game.pause(); S.duck(true); }
      return data.run ? "Your adventure is saved at your last checkpoint." : "";
    },
  });

  // Fonts first, so the game's text draws in the right font
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch (e) { }
  $("loading").hidden = true;
  setScreen("title");
  if (testMode) {
    window.MML.strandedPage = { data: () => data, begin, quit, pause, resume, equip, save, openGear, screen: () => screen, skip: () => transition && transition.end() };
  }
})();
