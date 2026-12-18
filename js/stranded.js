/* Stranded: the page (title, camp, missions, menus, saving)
   Flow (Phase 3): title → camp (walk around; stations) → ship console → mission → fly home → results → camp.
   Saved in the student's progress doc as progress.stranded (v: 2):
     { v, look, difficulty, style: { head, outfit, glow } (dye ids), dyes: [owned dye ids],
       gear: { melee, ranged, armor }, bag: [items], bits (tinker bits for the workshop),
       parts: [ship part ids], clears: { meadow }, best: { meadow: seconds }, math: { right, wrong },
       decor: { id: count not placed }, camp: { layout: [{ id, cx, cy }] }, seeds: { id: count }, seedsFound,
       garden: { plots: [{ seed, at } | null] x3 }, trophies: [ids], run: checkpoint or null, at }
   v1 saves (Phase 1) load fine: missing fields get their starting values.
   Saving reloads the progress doc first and only changes "stranded", so Stranded never overwrites coins,
   stars or MAP data with an older copy. Nothing in Stranded touches coins, XP or leaderboards. */
(async function () {
  // An older cached stranded.html with this newer script: reload once to get the matching page
  if (!document.getElementById("campMenu")) {
    let tried = false; try { tried = sessionStorage.getItem("mml-stranded-fresh") === "1"; sessionStorage.setItem("mml-stranded-fresh", "1"); } catch (e) { }
    if (!tried) { location.replace(location.pathname + "?fresh=" + Date.now()); return; }
    const l = document.getElementById("loading"); if (l) l.textContent = "Please press Ctrl+Shift+R to load the newest Stranded."; return;
  }
  try { sessionStorage.removeItem("mml-stranded-fresh"); } catch (e) { }
  const B = MML.backend, PR = MML.progress, A = MML.strandedArt, L = MML.strandedLoot, S = MML.strandedAudio, G = MML.strandedGame, I = MML.strandedItems, CAMP = MML.strandedCamp;
  const $ = (id) => document.getElementById(id);
  const PARTS_TOTAL = I.SHIP_PARTS.length;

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
    const dyes = Array.from(new Set([...(Array.isArray(d.dyes) ? d.dyes : []).filter((x) => I.DYE[x]), ...I.freeDyes()]));
    const style = {};
    for (const k of ["head", "outfit", "glow"]) { const v = d.style && d.style[k]; style[k] = I.DYE[v] && I.DYE[v].slot === k && dyes.includes(v) ? v : I.DEFAULT_STYLE[k]; }
    const count = (o, valid) => { const out = {}; for (const [k, v] of Object.entries(o && typeof o === "object" ? o : {})) if (valid[k] && v > 0) out[k] = Math.min(99, Math.floor(v)); return out; };
    const layout = (d.camp && Array.isArray(d.camp.layout) ? d.camp.layout : []).filter((x) => x && I.DEC[x.id] && Number.isFinite(x.cx) && Number.isFinite(x.cy)).slice(0, 80).map((x) => ({ id: x.id, cx: Math.floor(x.cx), cy: Math.floor(x.cy) }));
    const plots = [0, 1, 2].map((i) => { const p = d.garden && Array.isArray(d.garden.plots) ? d.garden.plots[i] : null; return p && I.SEED[p.seed] && p.at ? { seed: p.seed, at: +p.at } : null; });
    const seeds = count(d.seeds, I.SEED);
    return {
      v: 2, look: d.look === "boy" || d.look === "girl" ? d.look : null,
      difficulty: d.difficulty === "explorer" ? "explorer" : "adventurer",
      style, dyes, gear, bag: (Array.isArray(d.bag) ? d.bag : []).map(L.clean).filter(Boolean).slice(-L.BAG_MAX),
      bits: Math.max(0, Math.floor(d.bits) || 0),
      parts: Array.isArray(d.parts) ? d.parts.filter((p) => I.PART[p]).slice(0, PARTS_TOTAL) : [],
      clears: Object.assign({}, d.clears), best: Object.assign({}, d.best),
      math: { right: (d.math && d.math.right) || 0, wrong: (d.math && d.math.wrong) || 0 },
      decor: count(d.decor, I.DEC), camp: { layout }, seeds, seedsFound: !!d.seedsFound || Object.keys(seeds).length > 0 || plots.some(Boolean),
      garden: { plots }, trophies: (() => {
        const t = Array.isArray(d.trophies) ? d.trophies.filter((x) => I.TROPHIES.some((y) => y.id === x)) : [];
        if ((d.clears && d.clears.meadow > 0) && !t.includes("tinkerbolt")) t.push("tinkerbolt"); // beat Tinkerbolt before trophies existed (Phase 1)
        return t;
      })(),
      run: d.run && typeof d.run === "object" && d.run.mission === "meadow" ? d.run : null,
      at: d.at || null,
    };
  }
  const colors = () => ({ head: I.DYE[data.style.head].color, outfit: I.DYE[data.style.outfit].color, glow: I.DYE[data.style.glow].color });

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

  /* ---------- Screens ---------- */
  const canvas = $("world");
  let game = null, camp = null, screen = "title", lastLoot = null, transition = null, back = null; // back = screen to return to
  const PANELS = ["title", "pause", "gear", "controls", "results", "confirm", "campMenu", "wardrobe", "workshop", "ship", "garden", "trophies"];
  function setScreen(name) {
    screen = name;
    for (const id of PANELS) $(id).hidden = id !== name;
    const active = game || camp;
    if (active) { if (name) { active.pause(); S.duck(true); } else { active.resume(); S.duck(false); } }
    if (name === "title") refreshTitle();
    if (name) focusFirst($(name));
  }
  function focusFirst(root) { const b = [...root.querySelectorAll("button:not([hidden]):not([disabled])")].find((x) => x.offsetParent !== null); if (b) b.focus(); }
  function refreshTitle() {
    $("soundBtn").textContent = S.muted() ? "🔇 Sound: off (M)" : "🔊 Sound: on (M)";
    $("progressLine").textContent = `Ship parts: ${data.parts.length} of ${PARTS_TOTAL}` + (data.clears.meadow ? ` · Landing Meadow cleared ${data.clears.meadow} time${data.clears.meadow === 1 ? "" : "s"}` : "") + ` · Math: MAP Tier ${tier}`;
    $("playBtn").textContent = data.look ? "Play" : "Play: choose your explorer";
  }
  const soundText = () => (S.muted() ? "Sound: off (M)" : "Sound: on (M)");

  $("playBtn").onclick = () => { S.unlock(); if (MML.siteLock.blocked()) return; if (!data.look) openWardrobe(true); else goCamp(); };
  $("soundBtn").onclick = () => { S.unlock(); S.setMuted(!S.muted()); refreshTitle(); };
  $("controlsBtn").onclick = () => { back = "title"; setScreen("controls"); };
  $("ctlBack").onclick = () => setScreen(back || "title");
  $("pauseControlsBtn").onclick = () => { back = "pause"; setScreen("controls"); };
  $("campControlsBtn").onclick = () => { back = "campMenu"; setScreen("controls"); };
  $("pauseSoundBtn").onclick = () => { S.setMuted(!S.muted()); $("pauseSoundBtn").textContent = soundText(); };
  $("campSoundBtn").onclick = () => { S.setMuted(!S.muted()); $("campSoundBtn").textContent = soundText(); };
  $("campResumeBtn").onclick = () => setScreen(null);
  $("campTitleBtn").onclick = () => { leaveCamp(); S.ambience(false); setScreen("title"); save(); };
  $("pauseGearBtn").onclick = () => openGear("pause");
  $("resumeBtn").onclick = () => setScreen(null);
  $("quitBtn").onclick = () => quit();
  $("campBtn").onclick = () => goCamp();
  $("confirmYes").onclick = () => { setScreen(null); launch(false); };
  $("confirmNo").onclick = () => openShip();

  /* ---------- Camp ---------- */
  function goCamp(msg) {
    if (game) { game.stop(); game = null; }
    clearLootCards();
    if (!camp) {
      camp = CAMP.create(canvas, { data, colors, hooks: { onStation, onLayout: () => saveSoon() } });
      camp.start();
      if (testMode) window.MML.strandedCampRun = camp;
    }
    S.ambience(true);
    setScreen(null);
    if (msg) camp.say(msg, 4.5);
    else if (!data.clears.meadow) camp.say("Welcome to your crash site! Walk to your ship and press E to explore.", 5);
  }
  function leaveCamp() { if (camp) { camp.stop(); camp = null; } }
  function onStation(id) {
    S.sfx("click");
    if (id === "ship") openShip();
    else if (id === "rack") openGear("camp");
    else if (id === "wardrobe") openWardrobe(false);
    else if (id === "workshop") openWorkshop();
    else if (id === "garden") openGarden();
    else if (id === "trophies") openTrophies();
  }

  /* ---------- Wardrobe (character creator) ---------- */
  let wardFirst = false, wardT = null;
  const SLOT_NAME = { head: () => (data.look === "boy" ? "Mask" : "Hijab and niqab"), outfit: () => (data.look === "boy" ? "Hood and outfit" : "Outfit"), glow: () => "Gadget glow" };
  function openWardrobe(first) {
    wardFirst = first;
    if (!data.look) data.look = "girl";
    renderWardrobe();
    setScreen("wardrobe");
    clearInterval(wardT);
    let i = 0; const faces = ["down", "dr", "right", "ur", "up", "ul", "left", "dl"];
    const tick = () => {
      if (screen !== "wardrobe") { clearInterval(wardT); return; }
      const g = $("wardCanvas").getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 220, 300);
      g.fillStyle = "rgba(70,95,50,0.2)"; A.ell(g, 110, 272, 40, 11); g.fill();
      g.save(); g.translate(110, 270); g.scale(3, 3);
      A.drawExplorerAt(g, 0, 0, { look: data.look, colors: colors(), face: faces[Math.floor(i / 12) % 8], t: i / 30 }); g.restore();
      i++;
    };
    tick(); wardT = setInterval(tick, 1000 / 30);
  }
  function renderWardrobe() {
    document.querySelectorAll("#wardrobe [data-look]").forEach((b) => { const on = b.dataset.look === data.look; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
    const box = $("dyeRows"); box.innerHTML = "";
    for (const slot of ["head", "outfit", "glow"]) {
      const row = document.createElement("div"); row.className = "st-dyerow";
      row.innerHTML = `<span class="st-label"></span><div class="st-swatches" role="radiogroup"></div>`;
      row.querySelector(".st-label").textContent = SLOT_NAME[slot]();
      row.querySelector(".st-swatches").setAttribute("aria-label", SLOT_NAME[slot]());
      for (const d of I.DYES.filter((x) => x.slot === slot)) {
        const owned = data.dyes.includes(d.id), on = data.style[slot] === d.id;
        const b = document.createElement("button");
        b.type = "button"; b.className = "st-swatch" + (on ? " on" : "") + (owned ? "" : " locked"); b.setAttribute("role", "radio"); b.setAttribute("aria-checked", on);
        b.style.setProperty("--sw", d.color); b.title = owned ? d.name : d.name + ": find this dye on missions";
        b.dataset.dye = d.id;
        b.setAttribute("aria-label", d.name + (owned ? "" : " (locked)"));
        b.disabled = !owned; if (!owned) b.textContent = "🔒";
        b.onclick = () => { data.style[slot] = d.id; S.sfx("click"); renderWardrobe(); saveSoon(); const nb = $("dyeRows").querySelector(`[data-dye="${d.id}"]`); if (nb) nb.focus(); };
        row.querySelector(".st-swatches").appendChild(b);
      }
      box.appendChild(row);
    }
  }
  document.querySelectorAll("#wardrobe [data-look]").forEach((b) => (b.onclick = () => { data.look = b.dataset.look; S.unlock(); S.sfx("click"); renderWardrobe(); saveSoon(); b.focus(); }));
  $("wardDone").onclick = () => closeWardrobe();
  function closeWardrobe() {
    clearInterval(wardT); save();
    if (wardFirst) { wardFirst = false; goCamp(); } else setScreen(camp ? null : "title");
  }

  /* ---------- Loot and treasure cards ---------- */
  function powerDiff(item) { const cur = data.gear[item.slot]; return item.power - (cur ? cur.power : 0); }
  function card(cls, rar, title, line1, line2, hint) {
    const el = document.createElement("div");
    el.className = "st-loot-card " + cls;
    el.innerHTML = `<span class="st-loot-rar"></span><strong></strong><span class="st-loot-pow"></span><span class="st-loot-perk"></span><span class="st-loot-hint"></span>`;
    el.querySelector(".st-loot-rar").textContent = rar; el.querySelector("strong").textContent = title;
    el.querySelector(".st-loot-pow").textContent = line1; el.querySelector(".st-loot-perk").textContent = line2 || ""; el.querySelector(".st-loot-hint").textContent = hint || "";
    const box = $("lootCards"); box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 400); }, 5200);
  }
  function addLoot(item) {
    if (data.bag.length >= L.BAG_MAX) { toast("Your bag is full! Break down gear at the workshop to make room."); return; }
    data.bag.push(item);
    lastLoot = item;
    const R = A.RARITY[item.rarity], d = powerDiff(item);
    card("r" + item.rarity, R.name + " " + ({ melee: "sword", ranged: "blaster", armor: "armor" })[item.slot], item.name,
      `Power ${item.power} ` + (d > 0 ? `(▲ ${d} better)` : d < 0 ? `(▼ ${-d})` : "(same)"),
      item.perks.map((p) => "✦ " + L.PERKS[p].text).join("  "), d > 0 ? "Press G to equip it" : "Saved in your bag (I)");
    saveSoon();
  }
  function addTreasure(t) {
    const R = A.RARITY[t.rarity];
    if (t.type === "dye") { if (!data.dyes.includes(t.id)) data.dyes.push(t.id); card("r" + t.rarity, R.name + " dye", I.DYE[t.id].name, "A new color for your explorer", "", "Try it at the wardrobe in camp"); }
    else if (t.type === "decor") { data.decor[t.id] = Math.min(99, (data.decor[t.id] || 0) + 1); card("r" + t.rarity, R.name + " decoration", I.DEC[t.id].name, I.DEC[t.id].kind + " for your camp", "", "Place it with the camp sign"); }
    else if (t.type === "seed") { data.seeds[t.id] = Math.min(99, (data.seeds[t.id] || 0) + 1); data.seedsFound = true; card("r" + t.rarity, R.name + " seeds", I.SEED[t.id].name, "Plant them in your camp garden", "", ""); }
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
  const SLOT_LABEL = { melee: "Sword", ranged: "Blaster", armor: "Armor" };
  function itemHtml(it, eq) {
    const R = A.RARITY[it.rarity], d = eq ? 0 : powerDiff(it);
    return `<span class="st-g-rar">${R.name} ${SLOT_LABEL[it.slot].toLowerCase()}</span><strong></strong><span class="st-g-pow">Power ${it.power}${eq ? "" : d > 0 ? ` <b class="up">▲${d}</b>` : d < 0 ? ` <b class="down">▼${-d}</b>` : ""}</span><span class="st-g-perks"></span>`;
  }
  function fillItem(el, it) {
    el.querySelector("strong").textContent = L.label(it);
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
      el.onclick = () => { gearSel = i; equip(it); renderGear(); const b = $("bag").children[gearSel]; if (b) b.focus(); };
      el.onfocus = () => { gearSel = i; markSel("bag", gearSel); };
      bag.appendChild(el);
    });
  }
  function markSel(listId, sel) { [...$(listId).children].forEach((el, i) => { el.classList.toggle("sel", i === sel); el.setAttribute("aria-selected", i === sel); }); }
  function openGear(from) {
    gearFrom = from; gearSel = 0;
    renderGear(); setScreen("gear");
    const first = $("bag").querySelector("button"); (first || $("gearBack")).focus();
  }
  $("gearBack").onclick = () => setScreen(gearFrom === "camp" ? null : gearFrom);

  /* ---------- Workshop ---------- */
  let wsTab = "up", wsSel = 0, wsConfirm = null;
  function openWorkshop() { wsTab = "up"; wsSel = 0; wsConfirm = null; $("wsNote").textContent = ""; renderWorkshop(); setScreen("workshop"); const f = $("wsList").querySelector("button"); if (f) f.focus(); }
  function wsItems() {
    if (wsTab === "up") return [...L.SLOTS.map((s) => ({ it: data.gear[s], eq: true })), ...data.bag.slice().sort((a, b) => b.rarity - a.rarity || b.power - a.power).map((it) => ({ it, eq: false }))];
    return data.bag.slice().sort((a, b) => a.rarity - b.rarity || a.power - b.power).map((it) => ({ it, eq: false }));
  }
  function renderWorkshop(focusIndex) {
    $("wsBits").textContent = `⚙ ${data.bits} tinker bits`;
    document.querySelectorAll("[data-ws]").forEach((b) => { const on = b.dataset.ws === wsTab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    const list = $("wsList"); list.innerHTML = "";
    const items = wsItems();
    if (!items.length) { list.innerHTML = `<p class="st-note">${wsTab === "break" ? "Your bag is empty. Gear you're wearing can't be broken down." : "No gear yet."}</p>`; return; }
    wsSel = Math.max(0, Math.min(items.length - 1, wsSel));
    items.forEach(({ it, eq }, i) => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "st-gitem r" + it.rarity + (i === wsSel ? " sel" : ""); el.setAttribute("role", "option");
      let act;
      if (wsTab === "up") {
        const cost = I.upgradeCost(it);
        act = (it.up || 0) >= I.UPGRADE_MAX ? "Fully upgraded" : data.bits >= cost ? `Enter: upgrade (+1 power) for ⚙ ${cost}` : `Needs ⚙ ${cost}`;
      } else act = wsConfirm === it.id ? `Press Enter again to break it down (⚙ +${I.SALVAGE[it.rarity]})` : `Enter: break down for ⚙ ${I.SALVAGE[it.rarity]}`;
      el.innerHTML = `${eq ? `<span class="st-g-slot">Wearing</span>` : ""}` + itemHtml(it, true) + `<span class="st-g-act"></span>`; fillItem(el, it);
      el.querySelector(".st-g-act").textContent = act;
      el.onclick = () => { wsSel = i; wsAct(it); };
      el.onfocus = () => { wsSel = i; markSel("wsList", wsSel); };
      list.appendChild(el);
    });
    if (focusIndex != null) { const b = list.children[Math.min(focusIndex, list.children.length - 1)]; if (b) b.focus(); }
  }
  function wsAct(it) {
    if (wsTab === "up") {
      const cost = I.upgradeCost(it);
      if ((it.up || 0) >= I.UPGRADE_MAX) { $("wsNote").textContent = "That one is fully upgraded."; return; }
      if (data.bits < cost) { $("wsNote").textContent = `You need ⚙ ${cost - data.bits} more tinker bits. Break down gear or harvest the garden.`; S.sfx("wrong"); return; }
      data.bits -= cost; it.up = (it.up || 0) + 1; it.power += 1;
      if (game) game.setGear(data.gear);
      $("wsNote").textContent = `${L.label(it)} is now power ${it.power}!`; S.sfx("loot1");
    } else {
      if (wsConfirm !== it.id) { wsConfirm = it.id; renderWorkshop(wsSel); return; }
      wsConfirm = null;
      data.bag.splice(data.bag.findIndex((b) => b.id === it.id), 1);
      data.bits += I.SALVAGE[it.rarity];
      $("wsNote").textContent = `Broke down ${L.label(it)} for ⚙ ${I.SALVAGE[it.rarity]}.`; S.sfx("crate");
    }
    saveSoon(); renderWorkshop(wsSel);
  }
  document.querySelectorAll("[data-ws]").forEach((b) => (b.onclick = () => { wsTab = b.dataset.ws; wsSel = 0; wsConfirm = null; $("wsNote").textContent = ""; renderWorkshop(0); }));
  $("wsBack").onclick = () => { save(); setScreen(null); };

  /* ---------- Ship console ---------- */
  function openShip() {
    const pbox = $("shipParts"); pbox.innerHTML = "";
    for (const p of I.SHIP_PARTS) {
      const has = data.parts.includes(p.id), el = document.createElement("div");
      el.className = "st-partslot" + (has ? " has" : "");
      el.innerHTML = `<span class="st-part-ico" aria-hidden="true">${has ? "★" : "?"}</span><span></span>`;
      el.querySelector("span:last-child").textContent = has ? p.name : `${p.planet}'s part`;
      pbox.appendChild(el);
    }
    const box = $("planets"); box.innerHTML = "";
    for (const pl of I.PLANETS) {
      const open = pl.ready, unlocked = !pl.needs || data.parts.includes(pl.needs);
      const el = document.createElement("div"); el.className = "st-planet" + (open ? "" : " locked");
      el.innerHTML = `<div><strong></strong><p class="st-note"></p></div><div class="st-planet-acts"></div>`;
      el.querySelector("strong").textContent = pl.name;
      el.querySelector(".st-note").textContent = open ? pl.blurb + (data.best.meadow ? ` Your best time: ${Math.floor(data.best.meadow / 60)}:${String(data.best.meadow % 60).padStart(2, "0")}.` : "")
        : unlocked ? `${pl.blurb} Your repairs reach it! It opens in a later update.` : `${pl.blurb} Repair the ${I.PART[pl.needs].name} to reach it.`;
      const acts = el.querySelector(".st-planet-acts");
      if (open) {
        if (data.run) { const c = document.createElement("button"); c.type = "button"; c.className = "st-btn st-primary"; c.textContent = "Continue from checkpoint"; c.onclick = () => { setScreen(null); launch(true); }; acts.appendChild(c); }
        const b = document.createElement("button"); b.type = "button"; b.className = "st-btn" + (data.run ? "" : " st-primary"); b.textContent = data.run ? "Start over" : "Launch";
        b.onclick = () => { if (data.run) setScreen("confirm"); else { setScreen(null); launch(false); } };
        acts.appendChild(b);
      } else { const s = document.createElement("span"); s.className = "st-lock"; s.textContent = "🔒"; acts.appendChild(s); }
      box.appendChild(el);
    }
    renderDiff();
    setScreen("ship");
  }
  function renderDiff() {
    document.querySelectorAll("[data-diff]").forEach((b) => { const on = b.dataset.diff === data.difficulty; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); });
    $("diffNote").textContent = data.difficulty === "explorer"
      ? "Explorer: enemies hit softer and slower and berries heal more. Great if you don't play many games."
      : "Adventurer: the full challenge.";
  }
  document.querySelectorAll("[data-diff]").forEach((b) => (b.onclick = () => { data.difficulty = b.dataset.diff; S.sfx("click"); renderDiff(); saveSoon(); }));
  $("shipBack").onclick = () => setScreen(null);

  /* ---------- Garden ---------- */
  let gardenT = null;
  function openGarden() { renderGarden(); setScreen("garden"); clearInterval(gardenT); gardenT = setInterval(() => { if (screen === "garden") renderGarden(true); else clearInterval(gardenT); }, 1000); }
  function renderGarden(keepFocus) {
    const focusedIdx = keepFocus ? [...$("plots").querySelectorAll("button")].indexOf(document.activeElement) : -1;
    const box = $("plots"); box.innerHTML = "";
    data.garden.plots.forEach((p, i) => {
      const el = document.createElement("div"); el.className = "st-plot";
      const h = document.createElement("strong"); h.textContent = `Plot ${i + 1}`; el.appendChild(h);
      const line = document.createElement("p"); line.className = "st-note"; el.appendChild(line);
      const acts = document.createElement("div"); acts.className = "st-planet-acts"; el.appendChild(acts);
      if (!p) {
        const owned = I.SEEDS.filter((s) => data.seeds[s.id] > 0);
        line.textContent = owned.length ? "Empty. Pick seeds to plant:" : "Empty. Find seeds on missions.";
        for (const s of owned) {
          const b = document.createElement("button"); b.type = "button"; b.className = "st-btn"; b.textContent = `${s.name} (${data.seeds[s.id]}) · ${s.grow} min`;
          b.onclick = () => { data.garden.plots[i] = { seed: s.id, at: Date.now() }; data.seeds[s.id]--; if (!data.seeds[s.id]) delete data.seeds[s.id]; S.sfx("pickup"); saveSoon(); renderGarden(); };
          acts.appendChild(b);
        }
      } else {
        const sd = I.SEED[p.seed], left = sd.grow * 60000 - (Date.now() - p.at);
        if (left > 0) {
          const k = 1 - left / (sd.grow * 60000);
          line.textContent = `${sd.name.replace(" seeds", "")} growing: ${Math.round(k * 100)}% · ready in ${Math.ceil(left / 60000)} min`;
          const bar = document.createElement("div"); bar.className = "st-bar"; bar.innerHTML = `<span style="width:${Math.round(k * 100)}%"></span>`; el.insertBefore(bar, acts);
        } else {
          line.textContent = `${sd.name.replace(" seeds", "")} is ready!`;
          const b = document.createElement("button"); b.type = "button"; b.className = "st-btn st-primary"; b.textContent = "Harvest";
          b.onclick = () => harvest(i); acts.appendChild(b);
        }
      }
      box.appendChild(el);
    });
    if (focusedIdx >= 0) { const b = $("plots").querySelectorAll("button")[focusedIdx]; if (b) b.focus(); }
  }
  function harvest(i) {
    const p = data.garden.plots[i]; if (!p) return;
    const sd = I.SEED[p.seed], bits = { sunpetal: 3, berry: 4, puffbloom: 7, starfruit: 14 }[p.seed] || 3;
    data.bits += bits; data.garden.plots[i] = null;
    let extra = "";
    if (Math.random() < 0.3) { const plant = ["pot", "sapling", "sunflowers"][Math.floor(Math.random() * 3)]; data.decor[plant] = (data.decor[plant] || 0) + 1; extra = ` and a ${I.DEC[plant].name} for your camp`; }
    if (Math.random() < 0.35) { data.seeds[p.seed] = (data.seeds[p.seed] || 0) + 1; extra += `, plus more ${sd.name.toLowerCase()}`; }
    S.sfx("loot1"); toast(`Harvested: ⚙ ${bits} tinker bits${extra}!`);
    saveSoon(); renderGarden();
  }
  $("gardenBack").onclick = () => setScreen(null);

  /* ---------- Trophy shelf ---------- */
  function openTrophies() {
    const box = $("trophyList"); box.innerHTML = "";
    for (const t of I.TROPHIES) {
      const has = data.trophies.includes(t.id), el = document.createElement("div"); el.className = "st-part" + (has ? "" : " locked");
      el.innerHTML = `<span class="st-part-star" aria-hidden="true">${has ? "🏆" : "?"}</span><div><strong></strong><p></p></div>`;
      el.querySelector("strong").textContent = has ? t.name : "Not won yet";
      el.querySelector("p").textContent = has ? `Beat the boss of ${t.from}.` : `Beat the boss of ${t.from} to win it.`;
      box.appendChild(el);
    }
    const more = document.createElement("p"); more.className = "st-note"; more.textContent = "More trophies come with new planets."; box.appendChild(more);
    setScreen("trophies");
  }
  $("trophyBack").onclick = () => setScreen(null);

  /* ---------- Missions ---------- */
  function launch(fromCheckpoint) {
    S.unlock();
    if (MML.siteLock.blocked()) return;
    if (!fromCheckpoint) data.run = null;
    const resume = fromCheckpoint ? data.run : null;
    leaveCamp();
    setScreen(null);
    playScene(resume ? "resume" : "crash", () => startGame(resume));
  }
  function startGame(resume) {
    if (game) game.stop();
    game = G.create(canvas, {
      look: data.look, colors: colors(), difficulty: data.difficulty, tier, gear: data.gear, resume, test: testMode, parts: data.parts.slice(),
      rollTreasure: (o) => I.rollTreasure(data, o),
      hooks: {
        onCheckpoint(snap) { data.run = snap; save(snap.cp === "boss" ? "Progress saved." : "Checkpoint saved."); },
        onLoot(item) { addLoot(item); },
        onTreasure(t) { addTreasure(t); },
        onComplete(sum) { complete(sum); },
        onMath(open) { if (open) clearLootCards(); },
        onStatus() { },
      },
    });
    S.ambience(true);
    game.start();
    if (testMode) window.MML.strandedRun = game;
  }
  function pause() {
    if (!game || game.paused() || game.mathOpen() || transition) return;
    $("pauseSoundBtn").textContent = soundText();
    $("pauseNote").textContent = data.run ? "Save and quit keeps your gear and loot. You'll start again at your last checkpoint." : "Save and quit keeps your gear and loot. Light the beacon to save your place in the mission.";
    setScreen("pause");
  }
  async function quit() {
    if (game) {
      const snap = game.snapshot();
      data.run = Object.assign({}, snap, { cp: data.run && data.run.cp === "boss" ? "boss" : snap.cp });
      game.stop(); game = null;
    }
    clearLootCards();
    goCamp("Welcome back! Your mission is saved at your last checkpoint.");
    await save("Saved.");
  }
  function complete(sum) {
    const firstCore = !data.parts.includes("core");
    if (firstCore) data.parts.push("core");
    const firstClear = !data.clears.meadow;
    const firstTrophy = !data.trophies.includes("tinkerbolt");
    if (firstTrophy) data.trophies.push("tinkerbolt");
    data.clears.meadow = (data.clears.meadow || 0) + 1;
    if (!data.best.meadow || sum.time < data.best.meadow) data.best.meadow = sum.time;
    data.math.right += sum.mathRight; data.math.wrong += sum.mathWrong;
    const bits = 12 + (firstClear ? 20 : 0);
    data.bits += bits;
    data.run = null;
    save();
    setTimeout(() => {
      if (game) { game.stop(); game = null; }
      clearLootCards();
      playScene("outro", () => {
        $("partLine").textContent = firstCore
          ? `Ship parts: ${data.parts.length} of ${PARTS_TOTAL}. The Star Core is back in your ship, and it glows again! Puffcloud Isles opens in a later update.`
          : `You already have the Star Core (ship parts: ${data.parts.length} of ${PARTS_TOTAL}). Everything you found is waiting in camp.`;
        $("rewardLine").textContent = `⚙ +${bits} tinker bits` + (firstTrophy ? " · 🏆 Tinkerbolt trophy for your shelf" : "") + (firstClear ? " · You can build a workshop in camp now!" : "");
        const m = Math.floor(sum.time / 60), s = sum.time % 60;
        const rows = [["Time", `${m}:${String(s).padStart(2, "0")}` + (data.best.meadow === sum.time ? " (your best!)" : "")], ["Critters and robots calmed", sum.kills],
          ["Crates opened", sum.crates], ["Knocked down", sum.downs], ["Difficulty", G.DIFF[sum.difficulty].name]];
        const dl = $("resStats"); dl.innerHTML = "";
        for (const [k, v] of rows) { const dt = document.createElement("dt"), dd = document.createElement("dd"); dt.textContent = k; dd.textContent = v; dl.append(dt, dd); }
        const box = $("resLoot"); box.innerHTML = "";
        const all = sum.loot.map((it) => ({ r: it.rarity, t: `${it.name} · ${it.power}` })).concat((sum.treasures || []).map((t) => ({ r: t.rarity, t: t.type === "dye" ? `${I.DYE[t.id].name} dye` : t.type === "decor" ? I.DEC[t.id].name : I.SEED[t.id].name })));
        if (!all.length) box.innerHTML = `<p class="st-note">No loot this time. Open crates and explore!</p>`;
        for (const x of all.sort((a, b) => b.r - a.r)) { const el = document.createElement("span"); el.className = "st-chip r" + x.r; el.textContent = x.t; box.appendChild(el); }
        setScreen("results");
      });
    }, 900);
  }

  /* ---------- Ship transitions (the ship only appears in these, and in camp) ---------- */
  function playScene(kind, done) {
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr);
    const W = canvas.width, H = canvas.height, u = H / 600;
    const rnd = A.rng(kind.length * 31);
    const clouds = Array.from({ length: 26 }, () => ({ x: rnd() * W, y: rnd() * H, s: (0.6 + rnd() * 1.4) * u, sp: 0.4 + rnd() * 1.2 }));
    const len = kind === "outro" ? 3.4 : kind === "resume" ? 1.6 : 3.8;
    let t0 = performance.now(), raf = 0, ended = false;
    S.ambience(true);
    if (kind !== "resume") S.sfx("engine");
    const skip = (e) => { if (e.key === "Enter" || e.key === " " || e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(); } };
    addEventListener("keydown", skip, true);
    function end() { if (ended) return; ended = true; cancelAnimationFrame(raf); removeEventListener("keydown", skip, true); transition = null; done(); }
    transition = { end };
    let bumped = false;
    function frame(now) {
      const t = (now - t0) / 1000;
      const sky = ctx.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#9fd6f6"); sky.addColorStop(1, "#d9f1fc");
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
      const dir = kind === "outro" ? 1 : -1;
      for (const c of clouds) { const y = ((c.y + dir * t * 260 * c.sp * u) % (H + 200) + H + 200) % (H + 200) - 100; A.cloudPuff(ctx, c.x, y, c.s, 0.85); }
      let x = W / 2, y = H / 2, rot = 0;
      if (kind === "crash" || kind === "resume") {
        const k = Math.min(1, t / (len - 0.6));
        y = H * (-0.2 + k * 0.75); x = W * (0.3 + k * 0.2) + Math.sin(t * 7) * 6 * u; rot = Math.sin(t * 5) * 0.12;
        if (kind === "crash" && k >= 1 && !bumped) { bumped = true; S.sfx("bump"); }
      } else {
        const k = Math.min(1, t / len);
        y = H * (0.6 - k * 0.95); x = W / 2 + Math.sin(t * 3) * 10 * u; rot = -0.08;
        ctx.fillStyle = "rgba(255,225,120,0.35)"; A.ell(ctx, x, y - 50 * u, 140 * u, 90 * u); ctx.fill();
      }
      // the ship shows every part repaired so far (the Star Core glows once it's back)
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(u * 1.4, u * 1.4); A.drawShip(ctx, data.parts, t); ctx.restore();
      ctx.font = `600 ${Math.round(20 * u)}px Fredoka, Lexend, sans-serif`; ctx.textAlign = "center"; ctx.fillStyle = "rgba(60,70,90,0.75)";
      const line = kind === "outro" ? "Flying home to camp with the Star Core…" : kind === "resume" ? "Back to the meadow…" : "Landing Meadow";
      ctx.fillText(line, W / 2, H - 70 * u);
      ctx.font = `500 ${Math.round(13 * u)}px Fredoka, Lexend, sans-serif`; ctx.fillStyle = "rgba(60,70,90,0.5)"; ctx.fillText("Enter to skip", W / 2, H - 42 * u);
      if (t >= len) { end(); return; }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }

  /* ---------- Keyboard ---------- */
  addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (transition) return;
    if (k === "m" && !(game && game.mathOpen())) { S.unlock(); S.setMuted(!S.muted()); if (screen === "title") refreshTitle(); else toast(S.muted() ? "Sound off" : "Sound on"); return; }
    if (screen === null && game && !game.paused() && !game.mathOpen()) {
      if (k === "escape" || k === "p") { e.preventDefault(); pause(); }
      else if (k === "i") { e.preventDefault(); openGear("pause"); }
      else if (k === "g" && lastLoot && data.bag.some((b) => b.id === lastLoot.id)) { equip(lastLoot); toast(`Equipped ${lastLoot.name}`); lastLoot = null; clearLootCards(); }
      return;
    }
    if (screen === null && camp && !camp.paused()) {
      if ((k === "escape" || k === "p") && !camp.decorating()) { e.preventDefault(); $("campSoundBtn").textContent = soundText(); setScreen("campMenu"); }
      else if (k === "i" && !camp.decorating()) { e.preventDefault(); openGear("camp"); }
      return;
    }
    if (k === "escape") {
      e.preventDefault();
      if (screen === "pause" || screen === "campMenu") setScreen(null);
      else if (screen === "gear") setScreen(gearFrom === "camp" ? null : gearFrom);
      else if (screen === "controls") setScreen(back || "title");
      else if (screen === "confirm") openShip();
      else if (screen === "wardrobe") closeWardrobe();
      else if (screen === "workshop") { save(); setScreen(null); }
      else if (["ship", "garden", "trophies"].includes(screen)) setScreen(null);
      return;
    }
    // arrow keys move between buttons in menus
    if (["arrowdown", "arrowup", "arrowleft", "arrowright"].includes(k) && screen) {
      const root = $(screen);
      if (!root) return;
      const btns = [...root.querySelectorAll("button:not([disabled]), a.st-link")].filter((b) => b.offsetParent !== null && !b.hidden);
      if (!btns.length) return;
      e.preventDefault();
      const i = btns.indexOf(document.activeElement);
      const step = k === "arrowdown" || k === "arrowright" ? 1 : -1;
      const next = btns[(i + step + btns.length) % btns.length];
      next.focus();
    }
  });
  addEventListener("pointerdown", () => S.unlock(), { once: true });
  addEventListener("keydown", () => S.unlock(), { once: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden && game && screen === null) pause(); });

  /* ---------- Locks: the site, the student's grade, "MAP only", or Stranded itself ---------- */
  MML.siteLock.start(user, {
    story: true, // the teacher's "Lock Stranded" button on the admin page
    onLock() {
      if (game && !game.paused()) game.pause();
      if (camp && !camp.paused()) camp.pause();
      S.duck(true);
      return data.run ? "Your adventure is saved at your last checkpoint." : "Your camp and gear are saved.";
    },
    // when the teacher opens things again, carry on (unless a menu is open)
    onSettings() {
      setTimeout(() => {
        if (MML.siteLock.blocked() || screen !== null || transition) return;
        const active = game || camp;
        if (active && active.paused() && !(game && game.mathOpen())) { active.resume(); S.duck(false); }
      }, 0);
    },
  });

  // Fonts and explorer pictures first, so everything draws right away
  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch (e) { }
  try { await Promise.race([A.loadExplorers(), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { }
  $("loading").hidden = true;
  setScreen("title");
  if (testMode) {
    window.MML.strandedPage = { data: () => data, launch, quit, pause, equip, save, openGear, openShip, openWardrobe, openWorkshop, openGarden, goCamp, screen: () => screen, skip: () => transition && transition.end(), addTreasure, addLoot };
  }
})();
