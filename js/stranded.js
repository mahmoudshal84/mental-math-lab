/* Stranded: the page (title, camp, missions, menus, saving, co-op teams, the trip home)
   Flow: title → camp (walk around; stations) → ship → planet mission → fly back → results → camp.
   After all six ship parts: the ship flies home (a short flight, then the ending).
   Menus use pictures and key caps with very few words (teacher, Dec 2026: "less words and more images").
   Saved in the student's progress doc as progress.stranded (v: 3):
     { v, look, difficulty, style: { head, outfit, glow }, dyes, gear: { melee, ranged, armor }, bag, bits,
       parts: [ship part ids], clears: { planet: count }, best: { planet: seconds }, math: { right, wrong },
       decor, camp: { layout }, seeds, seedsFound, garden: { plots }, trophies, companions: [ids], companion (id or null),
       squad: { adj, noun, emblem }, home (made it home), run: checkpoint or null, at }
   v1 and v2 saves load fine: missing fields get their starting values.
   Saving reloads the progress doc first and only changes "stranded", so Stranded never overwrites coins, stars or
   MAP data with an older copy. Nothing in Stranded touches coins, XP or leaderboards. */
(async function () {
  // An older cached stranded.html with this newer script: reload once to get the matching page
  if (!document.getElementById("team") || !window.MML || !MML.strandedPlanets || !MML.strandedCoop) {
    let tried = false; try { tried = sessionStorage.getItem("mml-stranded-fresh") === "1"; sessionStorage.setItem("mml-stranded-fresh", "1"); } catch (e) { }
    if (!tried) { location.replace(location.pathname + "?fresh=" + Date.now()); return; }
    const l = document.getElementById("loading"); if (l) l.textContent = "Press Ctrl+Shift+R"; return;
  }
  try { sessionStorage.removeItem("mml-stranded-fresh"); } catch (e) { }
  const B = MML.backend, PR = MML.progress, A = MML.strandedArt, L = MML.strandedLoot, S = MML.strandedAudio, G = MML.strandedGame, I = MML.strandedItems, CAMP = MML.strandedCamp, PL = MML.strandedPlanets;
  const $ = (id) => document.getElementById(id);
  const PARTS_TOTAL = I.SHIP_PARTS.length;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const pic = (kind, id, px = 40, cls = "") => `<img class="st-ico ${cls}" src="${A.iconUrl(kind, id, px * 2)}" width="${px}" height="${px}" alt="">`;
  const kbd = (k) => `<kbd>${esc(k)}</kbd>`;

  const user = await B.requireStudent();
  let prog;
  try { prog = await B.loadProgress(user.uid); }
  catch (e) { $("loading").textContent = "📶 ✖  Refresh the page."; return; }
  A.init(); A.makePlanetProps();
  const tier = PR.mapData(prog.map).unlocked;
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
    const clears = {}, best = {};
    for (const p of PL.PLANETS) { if (d.clears && d.clears[p.id] > 0) clears[p.id] = Math.floor(d.clears[p.id]); if (d.best && d.best[p.id] > 0) best[p.id] = Math.floor(d.best[p.id]); }
    const companions = (Array.isArray(d.companions) ? d.companions : []).filter((c) => PL.COMPANION[c]);
    const trophies = (Array.isArray(d.trophies) ? d.trophies : []).filter((x) => I.TROPHIES.some((y) => y.id === x));
    if (clears.meadow && !trophies.includes("tinkerbolt")) trophies.push("tinkerbolt"); // beat Tinkerbolt before trophies existed (Phase 1)
    const sq = d.squad && typeof d.squad === "object" ? d.squad : {};
    return {
      v: 3, look: d.look === "boy" || d.look === "girl" ? d.look : null,
      difficulty: d.difficulty === "explorer" ? "explorer" : "adventurer",
      style, dyes, gear, bag: (Array.isArray(d.bag) ? d.bag : []).map(L.clean).filter(Boolean).slice(-L.BAG_MAX),
      bits: Math.max(0, Math.floor(d.bits) || 0),
      parts: Array.isArray(d.parts) ? d.parts.filter((p) => I.PART[p]).slice(0, PARTS_TOTAL) : [],
      clears, best,
      math: { right: (d.math && d.math.right) || 0, wrong: (d.math && d.math.wrong) || 0 },
      decor: count(d.decor, I.DEC), camp: { layout }, seeds, seedsFound: !!d.seedsFound || Object.keys(seeds).length > 0 || plots.some(Boolean),
      garden: { plots }, trophies, companions, companion: companions.includes(d.companion) ? d.companion : null,
      squad: { adj: sq.adj >= 0 && sq.adj < PL_ADJ() ? sq.adj : Math.floor(Math.random() * 12), noun: sq.noun >= 0 && sq.noun < 12 ? sq.noun : Math.floor(Math.random() * 12), emblem: sq.emblem >= 0 && sq.emblem < 12 ? sq.emblem : 0 },
      home: !!d.home,
      run: d.run && typeof d.run === "object" && PL.BY[d.run.mission] ? d.run : null,
      at: d.at || null,
    };
  }
  function PL_ADJ() { return MML.strandedCoop.ADJ.length; }
  const colors = () => ({ head: I.DYE[data.style.head].color, outfit: I.DYE[data.style.outfit].color, glow: I.DYE[data.style.glow].color });
  const gadgetsFor = (d) => PL.GADGETS.filter((g) => !g.needs || d.parts.includes(g.needs)).map((g) => g.id);
  const planetOpen = (p) => !p.needs || data.parts.includes(p.needs);
  const squadName = () => `${MML.strandedCoop.EMBLEMS[data.squad.emblem]} ${MML.strandedCoop.ADJ[data.squad.adj]} ${MML.strandedCoop.NOUN[data.squad.noun]}`;

  /* ---------- Saving ---------- */
  let saving = Promise.resolve(), dirtyT = null;
  function save(why) {
    clearTimeout(dirtyT); dirtyT = null;
    data.at = Date.now();
    const copy = JSON.parse(JSON.stringify(data));
    try { localStorage.setItem("mml-stranded-" + user.uid, JSON.stringify(copy)); } catch (e) { }
    saving = saving.then(async () => {
      try {
        const fresh = await B.loadProgress(user.uid);
        fresh.stranded = copy;
        await B.saveProgress(user, fresh);
        prog = fresh;
        if (why) toast(why);
        $("saveLine").textContent = "";
        return true;
      } catch (e) {
        $("saveLine").textContent = "📶 ✖ Saved on this computer for now.";
        toast("📶 ✖ Couldn't save");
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
  let game = null, camp = null, screen = "title", lastLoot = null, transition = null, back = null;
  let mission = null; // { planet, coop: "host" | "client" | null }
  const PANELS = ["title", "pause", "gear", "controls", "results", "confirm", "campMenu", "wardrobe", "workshop", "ship", "garden", "trophies", "friends", "team"];
  function setScreen(name) {
    screen = name;
    for (const id of PANELS) $(id).hidden = id !== name;
    const active = game || camp;
    if (active) { if (name) { active.pause(); S.duck(true); } else { active.resume(); S.duck(false); } }
    if (name === "title") refreshTitle();
    if (name) focusFirst($(name));
  }
  function focusFirst(root) { const b = [...root.querySelectorAll("button:not([hidden]):not([disabled])")].find((x) => x.offsetParent !== null); if (b) b.focus(); }
  function partRow(el, size = 34) {
    el.innerHTML = I.SHIP_PARTS.map((p) => `<span class="st-partslot${data.parts.includes(p.id) ? " has" : ""}" title="${esc(p.name)}">${pic("part", p.id, size)}</span>`).join("") + (data.home ? `<span class="st-partslot has" title="Home">🏠</span>` : "");
  }
  function refreshTitle() {
    $("soundBtn").textContent = S.muted() ? "🔇" : "🔊";
    $("soundBtn").setAttribute("aria-label", S.muted() ? "Sound off" : "Sound on");
    partRow($("titleParts"));
    $("playBtn").textContent = "▶ Play";
  }
  const soundText = () => (S.muted() ? "🔇 Sound" : "🔊 Sound");

  $("playBtn").onclick = () => { S.unlock(); if (MML.siteLock.blocked()) return; if (!data.look) openWardrobe(true); else goCamp(); };
  $("soundBtn").onclick = () => { S.unlock(); S.setMuted(!S.muted()); refreshTitle(); };
  $("controlsBtn").onclick = () => { back = "title"; openControls(); };
  $("ctlBack").onclick = () => setScreen(back || "title");
  $("pauseControlsBtn").onclick = () => { back = "pause"; openControls(); };
  $("campControlsBtn").onclick = () => { back = "campMenu"; openControls(); };
  $("pauseSoundBtn").onclick = () => { S.setMuted(!S.muted()); $("pauseSoundBtn").textContent = soundText(); };
  $("campSoundBtn").onclick = () => { S.setMuted(!S.muted()); $("campSoundBtn").textContent = soundText(); };
  $("campResumeBtn").onclick = () => setScreen(null);
  $("campTitleBtn").onclick = async () => { if (coop && coop.inTeam()) await leaveTeam(); leaveCamp(); S.ambience(false); setScreen("title"); save(); };
  $("pauseGearBtn").onclick = () => openGear("pause");
  $("resumeBtn").onclick = () => setScreen(null);
  $("quitBtn").onclick = () => quit();
  $("campBtn").onclick = () => backToCamp();
  $("confirmYes").onclick = () => { const p = pendingPlanet; setScreen(null); launch(p, false); };
  $("confirmNo").onclick = () => openShip();

  /* ---------- Keys (a picture, not a list of sentences) ---------- */
  function openControls() {
    const row = (keys, icon, label) => `<div class="st-krow"><span class="st-kkeys">${keys.map(kbd).join("")}</span><span class="st-kico">${icon}</span><span class="st-klabel">${esc(label)}</span></div>`;
    const g = gadgetsFor(data);
    $("keymap").innerHTML = [
      row(["W", "A", "S", "D"], "🚶", "Move"),
      row(["J"], pic("mini", "sword", 26), "Sword"),
      row(["K"], pic("mini", "blaster", 26), "Blaster"),
      row(["Space"], pic("mini", "roll", 26), "Roll"),
      row(["1"], pic("gadget", "well", 26), "Pull"),
      g.includes("gust") ? row(["2"], pic("gadget", "gust", 26), "Push") : "",
      g.includes("frost") ? row(["3"], pic("gadget", "frost", 26), "Freeze") : "",
      row(["E"], "✋", "Use"),
      row(["F"], pic("mini", "team", 26), "Team finisher"),
      row(["I"], "🎒", "Gear"),
      row(["Esc"], "☰", "Menu"),
      row(["M"], "🔊", "Sound"),
    ].join("");
    setScreen("controls");
  }

  /* ---------- Camp ---------- */
  let visiting = null; // the host's camp data while visiting in a team
  function goCamp(msg) {
    if (game) { game.stop(); game = null; }
    stopGameTimers();
    clearLootCards();
    const want = coop && coop.inTeam() && !coop.isHost() ? "visit" : "own";
    if (camp && camp.kind !== want) leaveCamp();
    if (!camp) {
      const d = want === "visit" ? visitData() : data;
      camp = CAMP.create(canvas, { data: d, colors, hooks: { onStation, onLayout: () => saveSoon() } });
      camp.kind = want;
      camp.start();
      if (testMode) window.MML.strandedCampRun = camp;
    }
    camp.setSquad(coop && coop.inTeam() ? `📡 ${coop.code()}  ${teamSquad()}` : "");
    S.ambience(true);
    setScreen(null);
    if (msg) camp.say(msg, 4.5);
    else if (!Object.keys(data.clears).length && want === "own") camp.say("[E] {ship} at your ship to explore!", 5);
    startLobbyTimer();
  }
  function leaveCamp() { if (camp) { camp.stop(); camp = null; } stopLobbyTimer(); }
  function onStation(id) {
    S.sfx("click");
    if (camp && camp.kind === "visit" && !["radio", "rack", "wardrobe"].includes(id)) { if (id === "ship") { toast("⏳ " + hostName() + " 🚀"); } else toast("🏕 " + hostName()); return; }
    if (id === "ship") openShip();
    else if (id === "rack") openGear("camp");
    else if (id === "wardrobe") openWardrobe(false);
    else if (id === "workshop") openWorkshop();
    else if (id === "garden") openGarden();
    else if (id === "trophies") openTrophies();
    else if (id === "nest") openFriends();
    else if (id === "radio") openTeam();
  }

  /* ---------- Wardrobe (character creator) ---------- */
  let wardFirst = false, wardT = null;
  const SLOT_ICON = { head: () => (data.look === "boy" ? "🥷" : "🧣"), outfit: () => "👕", glow: () => "✨" };
  const SLOT_NAME = { head: () => (data.look === "boy" ? "Mask" : "Hijab and niqab"), outfit: () => "Outfit", glow: () => "Glow" };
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
    document.querySelectorAll("#wardrobe [data-look]").forEach((b) => {
      const on = b.dataset.look === data.look; b.classList.toggle("on", on); b.setAttribute("aria-checked", on);
      const c = b.querySelector("canvas"), g = c.getContext("2d"); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 60, 80);
      g.save(); g.translate(30, 76); g.scale(0.8, 0.8); A.drawExplorerAt(g, 0, 0, { look: b.dataset.look, colors: colors(), face: "down", t: 0 }); g.restore();
    });
    const box = $("dyeRows"); box.innerHTML = "";
    for (const slot of ["head", "outfit", "glow"]) {
      const row = document.createElement("div"); row.className = "st-dyerow";
      row.innerHTML = `<span class="st-label st-slotico" title="${esc(SLOT_NAME[slot]())}">${SLOT_ICON[slot]()}</span><div class="st-swatches" role="radiogroup"></div>`;
      row.querySelector(".st-swatches").setAttribute("aria-label", SLOT_NAME[slot]());
      for (const d of I.DYES.filter((x) => x.slot === slot)) {
        const owned = data.dyes.includes(d.id), on = data.style[slot] === d.id;
        const b = document.createElement("button");
        b.type = "button"; b.className = "st-swatch" + (on ? " on" : "") + (owned ? "" : " locked"); b.setAttribute("role", "radio"); b.setAttribute("aria-checked", on);
        b.style.setProperty("--sw", d.color); b.title = d.name; b.dataset.dye = d.id;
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
  const SLOT_MINI = { melee: "sword", ranged: "blaster", armor: "armor" };
  function powerDiff(item) { const cur = data.gear[item.slot]; return item.power - (cur ? cur.power : 0); }
  function card(cls, icon, title, line, hint) {
    const el = document.createElement("div");
    el.className = "st-loot-card " + cls;
    el.innerHTML = `<span class="st-loot-ico">${icon}</span><span class="st-loot-body"><strong></strong><span class="st-loot-pow">${line}</span></span><span class="st-loot-hint">${hint || ""}</span>`;
    el.querySelector("strong").textContent = title;
    const box = $("lootCards"); box.appendChild(el);
    while (box.children.length > 3) box.firstChild.remove();
    setTimeout(() => { el.classList.add("out"); setTimeout(() => el.remove(), 400); }, 5200);
  }
  function addLoot(item) {
    if (data.bag.length >= L.BAG_MAX) { toast("🎒 Full! 🔨 at the workshop"); return; }
    data.bag.push(item);
    lastLoot = item;
    const d = powerDiff(item);
    card("r" + item.rarity, pic("mini", SLOT_MINI[item.slot], 34), item.name,
      `⚡ ${item.power} ` + (d > 0 ? `<b class="up">▲${d}</b>` : d < 0 ? `<b class="down">▼${-d}</b>` : "=") + (item.perks.length ? " " + item.perks.map((p) => "✦").join("") : ""),
      d > 0 ? kbd("G") + " equip" : "🎒");
    saveSoon();
  }
  function addTreasure(t) {
    if (t.type === "dye") { if (!data.dyes.includes(t.id)) data.dyes.push(t.id); card("r" + t.rarity, `<span class="st-dot" style="--sw:${I.DYE[t.id].color}"></span>`, I.DYE[t.id].name, "🎨 new color", "→ 🎨"); }
    else if (t.type === "decor") { data.decor[t.id] = Math.min(99, (data.decor[t.id] || 0) + 1); card("r" + t.rarity, pic("mini", "decor", 34), I.DEC[t.id].name, "🏕 for your camp", "→ 🪑"); }
    else if (t.type === "seed") { data.seeds[t.id] = Math.min(99, (data.seeds[t.id] || 0) + 1); data.seedsFound = true; card("r" + t.rarity, pic("mini", "seed", 34), I.SEED[t.id].name, "🌱 plant in camp", "→ 🌱"); }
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
    const d = eq ? 0 : powerDiff(it);
    const perks = it.perks.map((p) => `<span title="${esc(L.PERKS[p].name + ": " + L.PERKS[p].text)}">✦ ${esc(L.PERKS[p].name)}</span>`).join(" ");
    return `<span class="st-g-pic">${pic("mini", SLOT_MINI[it.slot], 30)}</span><strong>${esc(L.label(it))}</strong><span class="st-g-pow">⚡ ${it.power}${eq ? "" : d > 0 ? ` <b class="up">▲${d}</b>` : d < 0 ? ` <b class="down">▼${-d}</b>` : ""}</span><span class="st-g-perks">${perks}</span>`;
  }
  function renderGear() {
    const eqBox = $("equipped"); eqBox.innerHTML = "";
    for (const s of L.SLOTS) {
      const it = data.gear[s], el = document.createElement("div");
      el.className = "st-gitem eq r" + it.rarity; el.innerHTML = `<span class="st-g-slot">${kbd({ melee: "J", ranged: "K", armor: "🛡" }[s])}</span>` + itemHtml(it, true);
      eqBox.appendChild(el);
    }
    const bag = $("bag"); bag.innerHTML = "";
    const items = data.bag.slice().sort((a, b) => b.rarity - a.rarity || b.power - a.power);
    $("bagCount").textContent = `${items.length} / ${L.BAG_MAX}`;
    if (!items.length) { bag.innerHTML = `<p class="st-note">📦 💥 → 🎒</p>`; return; }
    gearSel = Math.max(0, Math.min(items.length - 1, gearSel));
    items.forEach((it, i) => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "st-gitem r" + it.rarity + (i === gearSel ? " sel" : ""); el.setAttribute("role", "option"); el.setAttribute("aria-selected", i === gearSel);
      el.innerHTML = itemHtml(it, false) + `<span class="st-g-act">${kbd("Enter")} ✔</span>`;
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
    $("wsBits").textContent = `⚙ ${data.bits}`;
    document.querySelectorAll("[data-ws]").forEach((b) => { const on = b.dataset.ws === wsTab; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
    const list = $("wsList"); list.innerHTML = "";
    const items = wsItems();
    if (!items.length) { list.innerHTML = `<p class="st-note">🎒 ∅</p>`; return; }
    wsSel = Math.max(0, Math.min(items.length - 1, wsSel));
    items.forEach(({ it, eq }, i) => {
      const el = document.createElement("button");
      el.type = "button"; el.className = "st-gitem r" + it.rarity + (i === wsSel ? " sel" : ""); el.setAttribute("role", "option");
      let act;
      if (wsTab === "up") {
        const cost = I.upgradeCost(it);
        act = (it.up || 0) >= I.UPGRADE_MAX ? "⭐ MAX" : data.bits >= cost ? `⬆ +1 · ⚙ ${cost}` : `<span class="down">⚙ ${cost}</span>`;
      } else act = wsConfirm === it.id ? `${kbd("Enter")} again ✔ ⚙ +${I.SALVAGE[it.rarity]}` : `🔨 → ⚙ ${I.SALVAGE[it.rarity]}`;
      el.innerHTML = `${eq ? `<span class="st-g-slot">✔</span>` : ""}` + itemHtml(it, true) + `<span class="st-g-act">${act}</span>`;
      el.onclick = () => { wsSel = i; wsAct(it); };
      el.onfocus = () => { wsSel = i; markSel("wsList", wsSel); };
      list.appendChild(el);
    });
    if (focusIndex != null) { const b = list.children[Math.min(focusIndex, list.children.length - 1)]; if (b) b.focus(); }
  }
  function wsAct(it) {
    if (wsTab === "up") {
      const cost = I.upgradeCost(it);
      if ((it.up || 0) >= I.UPGRADE_MAX) { $("wsNote").textContent = "⭐ MAX"; return; }
      if (data.bits < cost) { $("wsNote").textContent = `⚙ ${cost - data.bits} more`; S.sfx("wrong"); return; }
      data.bits -= cost; it.up = (it.up || 0) + 1; it.power += 1;
      if (game) game.setGear(data.gear);
      $("wsNote").textContent = `⬆ ${L.label(it)} ⚡ ${it.power}`; S.sfx("loot1");
    } else {
      if (wsConfirm !== it.id) { wsConfirm = it.id; renderWorkshop(wsSel); return; }
      wsConfirm = null;
      data.bag.splice(data.bag.findIndex((b) => b.id === it.id), 1);
      data.bits += I.SALVAGE[it.rarity];
      $("wsNote").textContent = `🔨 ⚙ +${I.SALVAGE[it.rarity]}`; S.sfx("crate");
    }
    saveSoon(); renderWorkshop(wsSel);
  }
  document.querySelectorAll("[data-ws]").forEach((b) => (b.onclick = () => { wsTab = b.dataset.ws; wsSel = 0; wsConfirm = null; $("wsNote").textContent = ""; renderWorkshop(0); }));
  $("wsBack").onclick = () => { save(); setScreen(null); };

  /* ---------- Ship console ---------- */
  let pendingPlanet = "meadow";
  const fmtTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
  function openShip() {
    partRow($("shipParts"));
    const box = $("planets"); box.innerHTML = "";
    const host = coop && coop.inTeam() && coop.isHost();
    for (const p of PL.PLANETS) {
      const open = planetOpen(p), el = document.createElement("div");
      el.className = "st-planet" + (open ? "" : " locked");
      const hasPart = data.parts.includes(p.part), friend = data.companions.includes(p.companion.id);
      el.innerHTML = `<div class="st-planet-pic">${pic("planet", p.id, 54)}</div>
        <div class="st-planet-info"><strong>${esc(p.name)}</strong>
          <span class="st-planet-icons"><span class="${hasPart ? "" : "dim"}" title="${esc(I.PART[p.part].name)}">${pic("part", p.part, 22)}</span><span class="${friend ? "" : "dim"}" title="${esc(p.companion.name)}">${friend ? pic("companion", p.companion.id, 22) : "❔"}</span>${data.best[p.id] ? `<span>⏱ ${fmtTime(data.best[p.id])}</span>` : ""}</span></div>
        <div class="st-planet-acts"></div>`;
      const acts = el.querySelector(".st-planet-acts");
      if (open) {
        const runHere = !host && data.run && data.run.mission === p.id;
        if (runHere) { const c = document.createElement("button"); c.type = "button"; c.className = "st-btn st-primary"; c.innerHTML = "⏩ 🚩"; c.title = "Continue"; c.onclick = () => { setScreen(null); launch(p.id, true); }; acts.appendChild(c); }
        const b = document.createElement("button"); b.type = "button"; b.className = "st-btn" + (runHere ? "" : " st-primary"); b.innerHTML = runHere ? "↻" : host ? "▶ 👥" : "▶"; b.title = runHere ? "Start over" : "Launch";
        b.onclick = () => { pendingPlanet = p.id; if (host) launchTeam(p.id); else if (data.run) setScreen("confirm"); else { setScreen(null); launch(p.id, false); } };
        acts.appendChild(b);
      } else acts.innerHTML = `<span class="st-lock">🔒 ${pic("part", p.needs, 22)}</span>`;
      box.appendChild(el);
    }
    if (data.parts.length >= PARTS_TOTAL && !host) {
      const el = document.createElement("div"); el.className = "st-planet st-home";
      el.innerHTML = `<div class="st-planet-pic">${pic("planet", "home", 54)}</div><div class="st-planet-info"><strong>🏠 Home</strong><span class="st-planet-icons">${data.home ? "🏆 ✔" : "✨"}</span></div><div class="st-planet-acts"></div>`;
      const b = document.createElement("button"); b.type = "button"; b.className = "st-btn st-primary"; b.innerHTML = "🚀 🏠"; b.title = "Fly home"; b.onclick = () => flyHome();
      el.querySelector(".st-planet-acts").appendChild(b); box.appendChild(el);
    }
    $("shipNote").innerHTML = host ? `👥 ${coop.players().length} / 4` : coop && coop.inTeam() ? "" : "";
    renderDiff();
    setScreen("ship");
  }
  function renderDiff() { document.querySelectorAll("[data-diff]").forEach((b) => { const on = b.dataset.diff === data.difficulty; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); }); }
  document.querySelectorAll("[data-diff]").forEach((b) => (b.onclick = () => { data.difficulty = b.dataset.diff; S.sfx("click"); renderDiff(); saveSoon(); }));
  $("shipBack").onclick = () => setScreen(null);

  /* ---------- Garden ---------- */
  let gardenT = null;
  const plantPic = (sd, k) => {
    const c = A.canvas(80, 64), g = c.getContext("2d");
    g.fillStyle = "#b08f6b"; A.rr(g, 6, 44, 68, 16, 8); g.fill();
    const h = 6 + k * 30;
    for (const dx of [24, 40, 56]) { g.strokeStyle = "#7fb05a"; g.lineWidth = 3; g.beginPath(); g.moveTo(dx, 48); g.lineTo(dx, 48 - h); g.stroke(); g.fillStyle = "#9fd27a"; A.ell(g, dx - 5, 48 - h * 0.6, 5, 3, -0.5); g.fill(); if (k >= 1) { g.fillStyle = sd.color; A.ell(g, dx, 46 - h, 7, 7); g.fill(); g.strokeStyle = A.C.line; g.lineWidth = 1; g.stroke(); } }
    return c.toDataURL();
  };
  function openGarden() { renderGarden(); setScreen("garden"); clearInterval(gardenT); gardenT = setInterval(() => { if (screen === "garden") renderGarden(true); else clearInterval(gardenT); }, 1000); }
  function renderGarden(keepFocus) {
    const focusedIdx = keepFocus ? [...$("plots").querySelectorAll("button")].indexOf(document.activeElement) : -1;
    const box = $("plots"); box.innerHTML = "";
    data.garden.plots.forEach((p, i) => {
      const el = document.createElement("div"); el.className = "st-plot";
      const acts = document.createElement("div"); acts.className = "st-planet-acts";
      if (!p) {
        const owned = I.SEEDS.filter((s) => data.seeds[s.id] > 0);
        el.innerHTML = `<div class="st-plotpic">🟫</div><p class="st-note">${owned.length ? "🌱 ?" : "🌱 ∅"}</p>`;
        for (const s of owned) {
          const b = document.createElement("button"); b.type = "button"; b.className = "st-btn st-seedbtn"; b.title = s.name;
          b.innerHTML = `<span class="st-dot" style="--sw:${s.color}"></span> ×${data.seeds[s.id]} · ⏱${s.grow}m`;
          b.onclick = () => { data.garden.plots[i] = { seed: s.id, at: Date.now() }; data.seeds[s.id]--; if (!data.seeds[s.id]) delete data.seeds[s.id]; S.sfx("pickup"); saveSoon(); renderGarden(); };
          acts.appendChild(b);
        }
      } else {
        const sd = I.SEED[p.seed], left = sd.grow * 60000 - (Date.now() - p.at), k = Math.min(1, 1 - left / (sd.grow * 60000));
        el.innerHTML = `<img class="st-plotpic" src="${plantPic(sd, k)}" width="80" height="64" alt="${esc(sd.name)}">`;
        if (left > 0) { const bar = document.createElement("div"); bar.className = "st-bar"; bar.innerHTML = `<span style="width:${Math.round(k * 100)}%"></span>`; el.appendChild(bar); const n = document.createElement("p"); n.className = "st-note"; n.textContent = `⏱ ${Math.ceil(left / 60000)}m`; el.appendChild(n); }
        else { const b = document.createElement("button"); b.type = "button"; b.className = "st-btn st-primary"; b.textContent = "🧺 Harvest"; b.onclick = () => harvest(i); acts.appendChild(b); }
      }
      el.appendChild(acts);
      box.appendChild(el);
    });
    if (focusedIdx >= 0) { const b = $("plots").querySelectorAll("button")[focusedIdx]; if (b) b.focus(); }
  }
  function harvest(i) {
    const p = data.garden.plots[i]; if (!p) return;
    const sd = I.SEED[p.seed], bits = { sunpetal: 3, berry: 4, puffbloom: 7, starfruit: 14 }[p.seed] || 3;
    data.bits += bits; data.garden.plots[i] = null;
    let extra = "";
    if (Math.random() < 0.3) { const plant = ["pot", "sapling", "sunflowers"][Math.floor(Math.random() * 3)]; data.decor[plant] = (data.decor[plant] || 0) + 1; extra += " + 🪴"; }
    if (Math.random() < 0.35) { data.seeds[p.seed] = (data.seeds[p.seed] || 0) + 1; extra += " + 🌱"; }
    S.sfx("loot1"); toast(`🧺 ⚙ +${bits}${extra}`);
    void sd; saveSoon(); renderGarden();
  }
  $("gardenBack").onclick = () => setScreen(null);

  /* ---------- Trophy shelf ---------- */
  function openTrophies() {
    const box = $("trophyList"); box.innerHTML = "";
    for (const t of I.TROPHIES) {
      const has = data.trophies.includes(t.id), el = document.createElement("div"); el.className = "st-tile" + (has ? "" : " locked");
      el.innerHTML = `<div class="st-tile-pic">${t.id === "home" ? `<span class="st-emoji">🏠</span>` : pic("boss", t.id, 64)}</div><strong>${has ? esc(t.name) : "?"}</strong><span>${has ? "🏆" : pic("planet", t.planet, 20)}</span>`;
      el.title = has ? t.name : t.from;
      box.appendChild(el);
    }
    setScreen("trophies");
  }
  $("trophyBack").onclick = () => setScreen(null);

  /* ---------- Friends' nest (companions) ---------- */
  function openFriends() {
    const box = $("friendList"); box.innerHTML = "";
    for (const c of PL.COMPANIONS) {
      const has = data.companions.includes(c.id), on = data.companion === c.id;
      const el = document.createElement(has ? "button" : "div"); el.className = "st-tile" + (has ? "" : " locked") + (on ? " on" : "");
      if (has) el.type = "button";
      el.innerHTML = `<div class="st-tile-pic">${pic("companion", c.id, 64, has ? "" : "silhouette")}</div><strong>${has ? esc(c.name) : "?"}</strong><span class="st-tile-sub">${has ? esc(c.power) : pic("planet", c.planet, 20)}</span>${on ? `<span class="st-tile-tag">✔</span>` : ""}`;
      el.title = has ? c.power : c.planetName;
      if (has) el.onclick = () => { data.companion = on ? null : c.id; S.sfx(on ? "click" : "friend"); saveSoon(); openFriends(); };
      box.appendChild(el);
    }
    setScreen("friends");
  }
  $("friendsBack").onclick = () => setScreen(null);

  /* ---------- Missions ---------- */
  function launch(planet, fromCheckpoint, net) {
    S.unlock();
    if (MML.siteLock.blocked()) return;
    if (!fromCheckpoint && !net) data.run = null;
    const resume = fromCheckpoint ? data.run : null;
    leaveCamp();
    setScreen(null);
    mission = { planet, coop: net ? net.role : null };
    const P = PL.BY[planet];
    playScene(resume ? "resume" : "crash", planet, () => startGame(planet, resume, net), P.name);
  }
  function startGame(planet, resume, net) {
    if (game) game.stop();
    const P = PL.BY[planet];
    game = G.create(canvas, {
      planet, look: data.look, colors: colors(), difficulty: net && net.diff ? net.diff : data.difficulty, tier, gear: data.gear, resume, test: testMode, parts: data.parts.slice(),
      partName: I.PART[P.part].name, gadgets: gadgetsFor(data), companion: data.companion, friends: data.companions.slice(), net,
      rollTreasure: (o) => I.rollTreasure(data, o),
      hooks: {
        onCheckpoint(snap) { data.run = snap; save(snap.cp === "boss" ? "💾 ✔" : "🚩 💾 ✔"); },
        onLoot(item) { addLoot(item); },
        onTreasure(t) { addTreasure(t); },
        onComplete(sum) { complete(sum); },
        onMath(open) { if (open) clearLootCards(); },
        onFriend(id) { if (!data.companions.includes(id)) data.companions.push(id); if (!data.companion) data.companion = id; save("🐾 ✔"); },
      },
    });
    S.ambience(true);
    game.start();
    if (net) startGameTimers(net.role);
    if (testMode) window.MML.strandedRun = game;
  }
  function pause() {
    if (!game || game.paused() || game.mathOpen() || transition) return;
    $("pauseSoundBtn").textContent = soundText();
    $("pauseNote").innerHTML = mission && mission.coop ? "👥 ▶" : data.run ? "🚩 ✔" : `🚩 ${pic("mini", "beacon", 18)} ?`;
    setScreen("pause");
  }
  async function quit() {
    if (game) {
      if (!mission || !mission.coop) { const snap = game.snapshot(); data.run = Object.assign({}, snap, { cp: data.run && data.run.cp === "boss" && data.run.mission === snap.mission ? "boss" : snap.cp }); }
      game.stop(); game = null;
    }
    const wasHost = mission && mission.coop === "host";
    stopGameTimers(); mission = null;
    clearLootCards();
    if (wasHost && coop && coop.inTeam()) { await coop.stopWorld(); coop.setInfo({ state: "lobby", at: Date.now() }); }
    if (coop && coop.inTeam() && !coop.isHost()) await coop.resetMe();
    goCamp("💾 ✔");
    await save();
  }
  function complete(sum) {
    const P = PL.BY[sum.planet || "meadow"], part = P.part;
    const canPart = !mission || !mission.coop || !P.needs || data.parts.includes(P.needs);
    const firstPart = canPart && !data.parts.includes(part);
    if (firstPart) data.parts.push(part);
    const firstClear = !data.clears[P.id];
    const trophy = P.boss.id, firstTrophy = !data.trophies.includes(trophy);
    if (firstTrophy) data.trophies.push(trophy);
    data.clears[P.id] = (data.clears[P.id] || 0) + 1;
    if (!data.best[P.id] || sum.time < data.best[P.id]) data.best[P.id] = sum.time;
    data.math.right += sum.mathRight; data.math.wrong += sum.mathWrong;
    const bits = 8 + 4 * (P.level || 1) + (firstClear ? 20 : 0);
    data.bits += bits;
    if (!mission || !mission.coop || data.run && data.run.mission === P.id) data.run = null;
    save();
    const wasHost = mission && mission.coop === "host";
    setTimeout(() => {
      if (game) { game.stop(); game = null; }
      stopGameTimers();
      clearLootCards();
      if (wasHost && coop && coop.inTeam()) { coop.stopWorld(); coop.setInfo({ state: "lobby", at: Date.now() }); }
      mission = null;
      playScene("outro", P.id, () => {
        $("resTitle").textContent = "✔ " + P.name;
        $("partPic").src = A.iconUrl("part", part, 96);
        $("partName").textContent = I.PART[part].name;
        $("partLine").innerHTML = (firstPart ? "✨ NEW!  " : canPart ? "" : `🔒 ${pic("part", P.needs, 18)}  `) + `${data.parts.length} / ${PARTS_TOTAL}` + (data.parts.length >= PARTS_TOTAL ? "  🚀 🏠!" : "");
        const chips = [`<span class="st-chip">⚙ +${bits}</span>`];
        if (firstTrophy) chips.push(`<span class="st-chip">🏆 ${pic("boss", trophy, 22)}</span>`);
        if (sum.friend) chips.push(`<span class="st-chip">🐾 ${pic("companion", sum.friend, 22)} ${esc(PL.COMPANION[sum.friend].name)}</span>`);
        if (firstPart && PL.GADGETS.some((g) => g.needs === part)) { const g = PL.GADGETS.find((x) => x.needs === part); chips.push(`<span class="st-chip">✨ ${pic("gadget", g.id, 22)} ${kbd(g.key)}</span>`); }
        if (firstClear && P.id === "meadow") chips.push(`<span class="st-chip">🔨 ✔</span>`);
        $("rewardLine").innerHTML = chips.join("");
        const tile = (ico, v, label) => `<div class="st-stat" title="${esc(label)}"><span>${ico}</span><b>${esc(v)}</b></div>`;
        $("resStats").innerHTML = [
          tile("⏱", fmtTime(sum.time) + (data.best[P.id] === sum.time ? " ⭐" : ""), "Time"),
          tile("💥", sum.kills, "Critters calmed"), tile("📦", sum.crates, "Crates"), tile("✨", sum.combos || 0, "Combos"), tile("💤", sum.downs, "Knocked down"),
          sum.coop ? tile("👥", "✔", "Team") : "",
        ].join("");
        const box = $("resLoot"); box.innerHTML = "";
        const all = sum.loot.map((it) => ({ r: it.rarity, ico: pic("mini", SLOT_MINI[it.slot], 20), t: `⚡${it.power}` }))
          .concat((sum.treasures || []).map((t) => ({ r: t.rarity, ico: t.type === "dye" ? `<span class="st-dot sm" style="--sw:${I.DYE[t.id].color}"></span>` : pic("mini", t.type, 20), t: t.type === "dye" ? I.DYE[t.id].name : t.type === "decor" ? I.DEC[t.id].name : I.SEED[t.id].name })));
        if (!all.length) box.innerHTML = `<p class="st-note">📦 ?</p>`;
        for (const x of all.sort((a, b) => b.r - a.r)) { const el = document.createElement("span"); el.className = "st-chip r" + x.r; el.innerHTML = x.ico + " " + esc(x.t); box.appendChild(el); }
        setScreen("results");
      });
    }, 900);
  }
  function backToCamp() {
    if (coop && coop.inTeam() && !coop.isHost()) coop.resetMe();
    goCamp();
  }

  /* ---------- Ship transitions (the ship only appears in these, and in camp) ---------- */
  function drawEmblem(ctx, x, y, s) {
    ctx.fillStyle = "rgba(255,255,255,0.92)"; A.ell(ctx, x, y, 13 * s, 13 * s); ctx.fill(); ctx.strokeStyle = A.C.line; ctx.lineWidth = 1.5 * s; ctx.stroke();
    ctx.font = `${Math.round(15 * s)}px sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText(MML.strandedCoop.EMBLEMS[data.squad.emblem], x, y + 1);
  }
  function playScene(kind, planet, done, label) {
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr);
    const W = canvas.width, H = canvas.height, u = H / 600;
    const rnd = A.rng(kind.length * 31);
    const clouds = Array.from({ length: 26 }, () => ({ x: rnd() * W, y: rnd() * H, s: (0.6 + rnd() * 1.4) * u, sp: 0.4 + rnd() * 1.2 }));
    const len = kind === "outro" ? 3.4 : kind === "resume" ? 1.6 : 3.8;
    const sky = (PL.BY[planet] || PL.BY.meadow).pal.sky;
    let t0 = performance.now(), raf = 0, ended = false;
    S.ambience(true);
    if (kind !== "resume") S.sfx("engine");
    const skip = (e) => { if (e.key === "Enter" || e.key === " " || e.key === "Escape") { e.preventDefault(); e.stopPropagation(); end(); } };
    addEventListener("keydown", skip, true);
    function end() { if (ended) return; ended = true; cancelAnimationFrame(raf); removeEventListener("keydown", skip, true); transition = null; done(); }
    transition = { end };
    let bumped = false;
    const shipParts = kind === "outro" ? Array.from(new Set([...data.parts, (PL.BY[planet] || PL.BY.meadow).part])) : data.parts;
    function frame(now) {
      const t = (now - t0) / 1000;
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, kind === "outro" ? "#9fd6f6" : sky[0]); g.addColorStop(1, kind === "outro" ? "#d9f1fc" : sky[1]);
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      const dir = kind === "outro" ? 1 : -1;
      for (const c of clouds) { const y = ((c.y + dir * t * 260 * c.sp * u) % (H + 200) + H + 200) % (H + 200) - 100; A.cloudPuff(ctx, c.x, y, c.s, 0.85); }
      if (kind !== "outro") { ctx.save(); ctx.translate(W * 0.82, H * 0.22); A.planetIcon(ctx, planet, 56 * u); ctx.restore(); }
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
      ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(u * 1.4, u * 1.4); A.drawShip(ctx, shipParts, t); drawEmblem(ctx, 40, -36, 1); ctx.restore();
      ctx.font = `600 ${Math.round(22 * u)}px Fredoka, Lexend, sans-serif`; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "rgba(60,70,90,0.75)";
      const line = kind === "outro" ? "🏕 ✔" : "📍 " + (label || "");
      ctx.fillText(line, W / 2, H - 70 * u);
      ctx.font = `500 ${Math.round(13 * u)}px Fredoka, Lexend, sans-serif`;
      A.rich(ctx, "[Enter] ⏩", W / 2, H - 38 * u, 13 * u, "rgba(60,70,90,0.6)");
      if (t >= len) { end(); return; }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
  }

  /* ---------- The trip home (after all six ship parts) ---------- */
  function flyHome() {
    if (MML.siteLock.blocked()) return;
    leaveCamp(); setScreen(null); S.unlock(); S.sfx("engine");
    const ctx = canvas.getContext("2d");
    const dpr = Math.min(window.devicePixelRatio || 1, 1.25);
    canvas.width = Math.round(canvas.clientWidth * dpr); canvas.height = Math.round(canvas.clientHeight * dpr);
    const W = canvas.width, H = canvas.height, u = H / 600, LEN = 32;
    const keys = new Set(), r = A.rng(7);
    const ship = { x: W * 0.25, y: H * 0.5 };
    const stars = Array.from({ length: 40 }, (_, i) => ({ x: W + i * W * 0.11 + r() * 80, y: H * (0.15 + r() * 0.7), got: false }));
    const clouds = Array.from({ length: 22 }, () => ({ x: r() * W * 1.5, y: r() * H, s: (0.5 + r() * 1.4) * u, sp: 0.5 + r() }));
    const planets = PL.PLANETS.map((p, i) => ({ id: p.id, x: W * (1.1 + i * 0.9), y: H * (i % 2 ? 0.25 : 0.75) }));
    let got = 0, t0 = performance.now(), last = t0, raf = 0, ended = false, t = 0;
    const kd = (e) => { const k = e.key.toLowerCase(); keys.add(k); if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault(); if (k === "enter" && t > 1) t = Math.max(t, LEN); e.stopPropagation(); };
    const ku = (e) => keys.delete(e.key.toLowerCase());
    addEventListener("keydown", kd, true); addEventListener("keyup", ku, true);
    transition = { end: () => { t = LEN + 4; } };
    function frame(now) {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
      const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, "#c9e8ff"); g.addColorStop(1, "#ffe9f2");
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      for (const c of clouds) { c.x -= 220 * c.sp * u * dt; if (c.x < -150 * u) { c.x = W + 150 * u; c.y = r() * H; } A.cloudPuff(ctx, c.x, c.y, c.s, 0.8); }
      for (const p of planets) { p.x -= 90 * u * dt; if (p.x > -100 * u && p.x < W + 100 * u) { ctx.save(); ctx.translate(p.x, p.y); A.planetIcon(ctx, p.id, 48 * u); ctx.restore(); } }
      const fly = t < LEN;
      if (fly) {
        let mx = 0, my = 0;
        if (keys.has("a") || keys.has("arrowleft")) mx -= 1; if (keys.has("d") || keys.has("arrowright")) mx += 1;
        if (keys.has("w") || keys.has("arrowup")) my -= 1; if (keys.has("s") || keys.has("arrowdown")) my += 1;
        ship.x = Math.max(60 * u, Math.min(W * 0.7, ship.x + mx * 320 * u * dt)); ship.y = Math.max(60 * u, Math.min(H - 60 * u, ship.y + my * 320 * u * dt));
        for (const s of stars) { s.x -= 260 * u * dt; if (!s.got && Math.hypot(s.x - ship.x, s.y - ship.y) < 50 * u) { s.got = true; got++; S.sfx("pickup"); } }
      } else {
        // home appears and the ship lands
        const k = Math.min(1, (t - LEN) / 3);
        ctx.save(); ctx.translate(W * 0.75, H * 0.55); A.planetIcon(ctx, "home", (60 + k * 160) * u); ctx.restore();
        ship.x += (W * 0.72 - ship.x) * dt * 2; ship.y += (H * 0.5 - ship.y) * dt * 2;
      }
      for (const s of stars) if (!s.got && s.x > -20) { ctx.fillStyle = "#ffd36b"; A.star(ctx, s.x, s.y, 12 * u, 5 * u, 5); ctx.fill(); ctx.strokeStyle = A.C.line; ctx.lineWidth = 1.2; ctx.stroke(); }
      ctx.save(); ctx.translate(ship.x, ship.y); ctx.rotate(Math.sin(t * 3) * 0.05); ctx.scale(u * 0.8, u * 0.8); A.drawShip(ctx, data.parts, t); drawEmblem(ctx, 40, -36, 1); ctx.restore();
      ctx.font = `700 ${Math.round(22 * u)}px Fredoka, sans-serif`; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillStyle = "#4a3f3d";
      A.rich(ctx, `{star} ${got}`, 24 * u, 34 * u, 22 * u, "#4a3f3d", "left");
      ctx.font = `600 ${Math.round(15 * u)}px Fredoka, sans-serif`;
      A.rich(ctx, fly ? "[W][A][S][D] 🚀  {star}" : "🏠 ✨", W / 2, H - 34 * u, 15 * u);
      if (t >= LEN + 3.4 && !ended) { ended = true; finish(); return; }
      raf = requestAnimationFrame(frame);
    }
    function finish() {
      cancelAnimationFrame(raf); removeEventListener("keydown", kd, true); removeEventListener("keyup", ku, true); transition = null;
      const first = !data.home;
      data.home = true; if (!data.trophies.includes("home")) data.trophies.push("home");
      const bonus = 30 + got * 2; data.bits += bonus;
      if (first) { data.decor.flag = (data.decor.flag || 0) + 1; data.decor.telescope = (data.decor.telescope || 0) + 1; }
      save();
      S.sfx("part");
      $("resTitle").textContent = "🏠 You made it home!";
      $("partPic").src = A.iconUrl("planet", "home", 96); $("partName").textContent = "Home"; $("partLine").innerHTML = I.SHIP_PARTS.map((p) => pic("part", p.id, 22)).join(" ");
      $("rewardLine").innerHTML = `<span class="st-chip">🏆 🏠</span><span class="st-chip">⚙ +${bonus}</span>` + (first ? `<span class="st-chip">${pic("mini", "decor", 20)} ×2</span>` : "");
      $("resStats").innerHTML = `<div class="st-stat"><span>⭐</span><b>${got}</b></div><div class="st-stat"><span>🐾</span><b>${data.companions.length}/6</b></div><div class="st-stat"><span>🏆</span><b>${data.trophies.length}/7</b></div>`;
      $("resLoot").innerHTML = `<p class="st-note">🌍 ✔ ▶ 🔁</p>`;
      setScreen("results");
    }
    raf = requestAnimationFrame(frame);
  }

  /* ---------- Co-op teams (Phase 4) ---------- */
  let coop = null, lastGo = 0, lobbyTimer = null, gameTimer = null;
  function ensureCoop() {
    if (coop) return coop;
    coop = MML.strandedCoop.create({
      user, look: () => data.look || "girl", colors,
      hooks: {
        onRoom(v) {
          if (screen === "team") renderTeam();
          if (camp) camp.setSquad(`📡 ${coop.code()}  ${teamSquad()}`);
          const info = v.info || {};
          if (!coop.isHost()) {
            if (info.state === "play" && info.go && info.go !== lastGo && !game && !transition) {
              lastGo = info.go;
              if (screen) setScreen(null);
              launch(info.planet, false, { role: "client", me: coop.me, diff: data.difficulty });
            } else if (info.state === "lobby" && game && mission && mission.coop === "client") { toast("👥 ⏹"); quit(); }
            if (camp && camp.kind === "visit") camp.setData(visitData());
          }
        },
        onEnd(code, wasHost) {
          if (!wasHost) toast("📡 ✖ " + code);
          if (game && mission && mission.coop) { game.stop(); game = null; stopGameTimers(); mission = null; clearLootCards(); goCamp(); }
          else if (camp && camp.kind === "visit") { leaveCamp(); goCamp(); }
          if (screen === "team") renderTeam();
        },
        onError(e) { $("teamErr").textContent = "📡 ✖ " + (e && e.message ? e.message : ""); },
      },
    });
    return coop;
  }
  const hostName = () => { const r = coop && coop.room(); const h = r && r.p && r.p[r.host]; return h ? h.name : "?"; };
  const teamSquad = () => { const r = coop && coop.room(); return r && r.info && r.info.squad ? r.info.squad : ""; };
  function visitData() {
    const r = coop && coop.room(), c = (r && r.info && r.info.camp) || {};
    return Object.assign(cleanData(null), {
      look: data.look, gear: data.gear, parts: c.parts || [], clears: c.clears || {}, trophies: c.trophies || [], seedsFound: !!c.seedsFound,
      camp: { layout: c.layout || [] }, decor: {}, garden: { plots: c.plots || [null, null, null] }, companions: c.companions || [], companion: null,
    });
  }
  function campInfo() {
    return { layout: data.camp.layout, parts: data.parts, clears: data.clears, trophies: data.trophies, seedsFound: data.seedsFound, plots: data.garden.plots, companions: data.companions };
  }
  function openTeam() {
    if (MML.siteLock.blocked()) return;
    ensureCoop(); $("teamErr").textContent = ""; renderTeam(); setScreen("team");
    if (!coop.inTeam()) setTimeout(() => $("teamHost").focus(), 0);
  }
  function renderTeam() {
    const inT = coop && coop.inTeam();
    $("teamOut").hidden = inT; $("teamIn").hidden = !inT;
    $("teamCode").textContent = inT ? coop.code() : "";
    if (!inT) return;
    const r = coop.room() || {}, info = r.info || {}, host = coop.isHost();
    const sq = $("teamSquad");
    if (host) {
      const C = MML.strandedCoop;
      sq.innerHTML = `<button type="button" class="st-btn st-mini" data-sq="emblem">${C.EMBLEMS[data.squad.emblem]}</button><button type="button" class="st-btn st-mini" data-sq="adj">${C.ADJ[data.squad.adj]}</button><button type="button" class="st-btn st-mini" data-sq="noun">${C.NOUN[data.squad.noun]}</button><span class="st-note">↻</span>`;
      sq.querySelectorAll("[data-sq]").forEach((b) => (b.onclick = () => { const k = b.dataset.sq; data.squad[k] = (data.squad[k] + 1) % 12; saveSoon(); coop.setInfo({ squad: squadName(), emblem: data.squad.emblem }); renderTeam(); const nb = $("teamSquad").querySelector(`[data-sq="${k}"]`); if (nb) nb.focus(); }));
    } else sq.innerHTML = `<span class="st-squadname">${esc(info.squad || "")}</span>`;
    const list = $("teamList"); list.innerHTML = "";
    for (const p of coop.players()) {
      const el = document.createElement("div"); el.className = "st-tile st-member";
      const c = A.canvas(64, 84), g = c.getContext("2d"); g.translate(32, 80); g.scale(0.85, 0.85); A.drawExplorerAt(g, 0, 0, { look: p.look || "girl", colors: p.colors, face: "down", t: 0 });
      el.innerHTML = `<div class="st-tile-pic"><img src="${c.toDataURL()}" width="48" height="63" alt=""></div><strong>${esc(p.name || "?")}</strong><span>${p.id === r.host ? "👑" : ""}${p.id === coop.me ? " ✔" : ""}</span>`;
      list.appendChild(el);
    }
    for (let i = coop.players().length; i < 4; i++) { const el = document.createElement("div"); el.className = "st-tile st-member empty"; el.innerHTML = `<div class="st-tile-pic">➕</div><strong>${esc(coop.code())}</strong>`; list.appendChild(el); }
    $("teamHint").innerHTML = host ? `${kbd("E")} ${pic("mini", "ship", 20)} ▶ 👥` : `⏳ ${esc(hostName())} ${pic("mini", "ship", 20)}`;
  }
  $("teamHost").onclick = async () => {
    $("teamErr").textContent = "";
    try { await coop.host({ squad: squadName(), emblem: data.squad.emblem, camp: campInfo(), diff: data.difficulty }); S.sfx("gate"); renderTeam(); if (camp) camp.setSquad(`📡 ${coop.code()}  ${squadName()}`); startLobbyTimer(); focusFirst($("team")); }
    catch (e) { $("teamErr").textContent = "📡 ✖ " + e.message; }
  };
  $("teamJoin").onclick = async () => {
    $("teamErr").textContent = "";
    try { await coop.join($("teamJoinCode").value); S.sfx("gate"); renderTeam(); goCamp("🏕 " + hostName()); }
    catch (e) { $("teamErr").textContent = "📡 ✖ " + e.message; S.sfx("wrong"); }
  };
  $("teamJoinCode").addEventListener("keydown", (e) => { e.stopPropagation(); if (e.key === "Enter") { e.preventDefault(); $("teamJoin").click(); } else if (e.key === "Escape") { e.preventDefault(); setScreen(null); } });
  $("teamJoinCode").addEventListener("input", (e) => { e.target.value = e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4); });
  $("teamLeave").onclick = async () => { await leaveTeam(); renderTeam(); };
  $("teamBack").onclick = () => setScreen(null);
  async function leaveTeam() {
    if (!coop || !coop.inTeam()) return;
    const wasVisit = camp && camp.kind === "visit";
    await coop.leave();
    toast("🚪 ✔");
    if (wasVisit) { leaveCamp(); goCamp(); setScreen("team"); }
    else if (camp) camp.setSquad("");
  }
  async function launchTeam(planet) {
    if (MML.siteLock.blocked()) return;
    lastGo = Date.now();
    await coop.setInfo({ state: "play", planet, go: lastGo, at: Date.now(), squad: squadName(), emblem: data.squad.emblem, camp: campInfo() });
    setScreen(null);
    launch(planet, false, { role: "host", me: coop.me });
  }
  function startLobbyTimer() {
    stopLobbyTimer();
    lobbyTimer = setInterval(() => {
      if (!camp || !coop || !coop.inTeam()) return;
      coop.lobbyTick(camp.me());
      camp.setOthers(coop.players().filter((p) => p.id !== coop.me && p.x != null && !(p.dn)));
    }, 100);
  }
  function stopLobbyTimer() { clearInterval(lobbyTimer); lobbyTimer = null; }
  function startGameTimers(role) {
    stopGameTimers();
    gameTimer = setInterval(() => { if (game && coop && coop.inTeam()) coop.gameTick(game); }, 50);
    if (role === "client") coop.watchWorld((s) => { if (game) game.netApplySnapshot(s); });
  }
  function stopGameTimers() { clearInterval(gameTimer); gameTimer = null; if (coop && !coop.isHost()) coop.stopWorld(); }

  /* ---------- Keyboard ---------- */
  addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (transition) return;
    if (document.activeElement && document.activeElement.tagName === "INPUT") return;
    if (k === "m" && !(game && game.mathOpen())) { S.unlock(); S.setMuted(!S.muted()); if (screen === "title") refreshTitle(); else toast(S.muted() ? "🔇" : "🔊"); return; }
    if (screen === null && game && !game.paused() && !game.mathOpen()) {
      if (k === "escape" || k === "p") { e.preventDefault(); pause(); }
      else if (k === "i") { e.preventDefault(); openGear("pause"); }
      else if (k === "g" && lastLoot && data.bag.some((b) => b.id === lastLoot.id)) { equip(lastLoot); toast(`✔ ${lastLoot.name}`); lastLoot = null; clearLootCards(); }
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
      else if (["ship", "garden", "trophies", "friends", "team"].includes(screen)) setScreen(null);
      return;
    }
    if (["arrowdown", "arrowup", "arrowleft", "arrowright"].includes(k) && screen) {
      const root = $(screen);
      if (!root) return;
      const btns = [...root.querySelectorAll("button:not([disabled]), a.st-link, input")].filter((b) => b.offsetParent !== null && !b.hidden);
      if (!btns.length) return;
      e.preventDefault();
      const i = btns.indexOf(document.activeElement);
      const step = k === "arrowdown" || k === "arrowright" ? 1 : -1;
      btns[(i + step + btns.length) % btns.length].focus();
    }
  });
  addEventListener("pointerdown", () => S.unlock(), { once: true });
  addEventListener("keydown", () => S.unlock(), { once: true });
  document.addEventListener("visibilitychange", () => { if (document.hidden && game && screen === null && !(mission && mission.coop)) pause(); });
  addEventListener("pagehide", () => { if (coop && coop.inTeam()) coop.leave(); });

  /* ---------- Locks: the site, the student's grade, "MAP only", or Stranded itself ---------- */
  MML.siteLock.start(user, {
    story: true,
    onLock() {
      if (game && !game.paused()) game.pause();
      if (camp && !camp.paused()) camp.pause();
      S.duck(true);
      if (coop && coop.inTeam()) coop.leave();
      return data.run ? "🚩 💾 ✔" : "🏕 💾 ✔";
    },
    onSettings() {
      setTimeout(() => {
        if (MML.siteLock.blocked() || screen !== null || transition) return;
        const active = game || camp;
        if (active && active.paused() && !(game && game.mathOpen())) { active.resume(); S.duck(false); }
      }, 0);
    },
  });

  try { await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 1500))]); } catch (e) { }
  try { await Promise.race([A.loadExplorers(), new Promise((r) => setTimeout(r, 2500))]); } catch (e) { }
  $("loading").hidden = true;
  setScreen("title");
  if (testMode) {
    window.MML.strandedPage = { data: () => data, launch, quit, pause, equip, save, openGear, openShip, openWardrobe, openWorkshop, openGarden, openFriends, openTeam, openTrophies, goCamp, flyHome, screen: () => screen, skip: () => transition && transition.end(), addTreasure, addLoot, coop: () => ensureCoop(), mission: () => mission };
  }
})();
