/* Mental Math Lab: admin page (teacher only) */
(async function () {
  const B = MML.backend, P = MML.problems;
  const $ = (id) => document.getElementById(id);
  const views = ["loadingView", "loginView", "studentView", "adminView"];
  const show = (id) => views.forEach((v) => ($(v).hidden = v !== id));
  const WORDS = ["tiger", "rocket", "maple", "comet", "otter", "pixel", "mango", "falcon", "cactus", "nova", "panda", "river", "lemon", "storm", "zebra", "koala", "orbit", "pepper", "violet", "summit"];
  const makePass = () => WORDS[Math.floor(Math.random() * WORDS.length)] + (10 + Math.floor(Math.random() * 90));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  let user = null;
  try { user = await B.init(); } catch (e) { }
  if (!user) showLogin();
  else if (!user.isAdmin) show("studentView");
  else setTimeout(start, 0); // wait until the rest of this file has loaded

  function showLogin() {
    show("loginView");
    $("aDemo").hidden = !B.demo;
    $("loginForm").onsubmit = async (e) => {
      e.preventDefault();
      $("aErr").textContent = ""; $("aBtn").disabled = true;
      try { user = await B.adminLogin($("aEmail").value, $("aPass").value); start(); }
      catch (err) { $("aErr").textContent = err.message; }
      $("aBtn").disabled = false;
    };
  }

  function toast(msg) {
    const t = $("toast"); t.textContent = msg; t.hidden = false;
    clearTimeout(toast.timer); toast.timer = setTimeout(() => (t.hidden = true), 2500);
  }

  let students = [], studentsLoaded = false, lockSettings = null, lockChain = Promise.resolve();
  /* Keep the Realtime Database's copy of the locks up to date (Versus checks it).
     Runs when the settings change and whenever the student list loads. */
  function syncLock() {
    if (!lockSettings || !studentsLoaded || !B.admin.syncLock) return;
    const lg = lockSettings.lockedGrades || [], out = {};
    for (const st of students) if (lg.includes(+st.grade)) out[st.uid] = true;
    const want = { open: !!lockSettings.open, mapOnly: !!lockSettings.mapOnly, versusOpen: lockSettings.versusOpen !== false, storyOpen: lockSettings.storyOpen !== false, out };
    lockChain = lockChain.then(() => B.admin.syncLock(want)).catch((e) => console.warn("Lock copy for Versus failed:", e));
  }
  function start() {
    show("adminView");
    $("logout").onclick = async () => { await B.logout(); location.href = "admin.html"; };
    $("fPass").value = makePass();
    $("genPass").onclick = () => { $("fPass").value = makePass(); };
    $("addForm").onsubmit = addOne;
    $("bulkBtn").onclick = addMany;
    $("search").oninput = renderRows;
    $("gradeFilter").onchange = renderRows;
    $("printBtn").onclick = printCards;
    setupLinks();
    setupAccess();
    // Boss battles and boss drawings were removed (Dec 2026). An old cached admin.html still has their panels.
    for (const id of ["bossPanel", "drawnPanel"]) { const el = $(id); if (el) el.remove(); }
    setupVersus();
    load().then(setupFriends);
  }

  async function load() {
    try {
      students = await B.admin.listStudents();
      studentsLoaded = true; syncLock();
    }
    catch (e) { $("rows").innerHTML = ""; const tr = document.createElement("tr"); tr.innerHTML = "<td colspan='9'></td>"; tr.firstChild.textContent = e.message; $("rows").appendChild(tr); return; }
    renderRows();
    if (friendsReady) loadFriends(); // a deleted student's friendships disappear too
  }

  function visible() {
    const q = $("search").value.trim().toLowerCase(), g = $("gradeFilter").value;
    return students
      .filter((s) => (!g || String(s.grade) === g) && (!q || s.displayName.toLowerCase().includes(q) || s.username.toLowerCase().includes(q)))
      .sort((a, b) => a.grade - b.grade || a.displayName.localeCompare(b.displayName));
  }
  function ago(ts) {
    if (!ts) return "Never";
    const days = Math.floor((Date.now() - ts) / 86400000);
    return days <= 0 ? "Today" : days === 1 ? "Yesterday" : `${days} days ago`;
  }
  function renderRows() {
    const list = visible(), body = $("rows");
    body.innerHTML = "";
    guessSummary();
    $("count").textContent = `${list.length} student${list.length === 1 ? "" : "s"}`;
    if (!list.length) { body.innerHTML = "<tr><td colspan='9'>No students yet. Add some above.</td></tr>"; return; }
    for (const s of list) {
      const tr = document.createElement("tr");
            [s.displayName, s.username, s.grade, s.password, mapSummary(s), s.stars, s.xp, s.coins, ago(s.lastActive)].forEach((v, k) => {
        const td = document.createElement("td"); td.textContent = v; tr.appendChild(td);
        if (k === 4) { guessBadge(td, s); mapHistoryCell(td, s, tr); }
      });
      const cell = document.createElement("td"), acts = document.createElement("div");
      acts.className = "acts"; cell.appendChild(acts);
      const btn = (label, fn, danger) => {
        const b = document.createElement("button"); b.type = "button"; b.className = "mini" + (danger ? " danger" : "");
        b.textContent = label; b.onclick = () => fn(s, b); acts.appendChild(b);
      };
      btn("Password", changePassword);
      btn("Grade", changeGrade);
      btn("Clear scores", clearScores);
      btn("Reset", resetProgress, true);
      btn("Delete", deleteStudent, true);
      tr.appendChild(cell);
      body.appendChild(tr);
    }
  }

  /* MAP Practice (tiers since Dec 2026). The column shows the student's tier; "History" opens a row with
     every finished run in every tier. Students who haven't opened MAP Practice since the tiers came out
     still have old data, which reads as a fresh start at Tier 1 (PR.mapData). */
  const TIER_N = 3, passN = () => (MML.progress.MAP_PASS || 6);
  function mapSummary(s) {
    const d = s.mapData;
    if (!d) return typeof s.mapBest === "number" ? s.mapBest : "No finished run"; // old cached backend.js
    const tb = d.tiers["t" + d.unlocked];
    return (d.legend ? "🏆 Beat Tier 3" : `Tier ${d.unlocked}`) + (d.legend ? "" : tb.best === null ? ", no finished run" : `, best ${tb.best}`)
      + (d.run ? ` · on question ${d.run.i + 1} of Tier ${d.run.tier}` : "");
  }
  const mapOpen = new Set(); // students whose history is open, kept open when the table redraws
  function mapHistoryCell(td, s, tr) {
    const d = s.mapData, flags = s.mapFlags || [];
    if (!d) return;
    const runs = [];
    for (let n = 1; n <= TIER_N; n++) d.tiers["t" + n].history.forEach((x) => runs.push(Object.assign({ tier: n }, x)));
    runs.sort((a, b) => a.at - b.at);
    if (!runs.length && !flags.length) return;
    td.classList.add("map-cell");
    const trend = document.createElement("div"); trend.className = "map-trend";
    const bests = [];
    for (let n = 1; n <= TIER_N; n++) { const tb = d.tiers["t" + n]; if (tb.best !== null) bests.push(`T${n}: ${tb.best}${tb.passedAt ? " ✓" : ""}`); }
    trend.textContent = bests.length ? `Best: ${bests.join(" · ")}` : "";
    trend.title = `Fewest wrong attempts in each tier. ✓ = passed (fewer than ${passN()}).`;
    const b = document.createElement("button"); b.type = "button"; b.className = "mini"; b.textContent = "History";
    b.setAttribute("aria-expanded", "false");
    if (trend.textContent) td.append(trend);
    td.append(b);
    let row = null;
    const toggle = () => {
      if (row) { row.remove(); row = null; mapOpen.delete(s.uid); b.setAttribute("aria-expanded", "false"); b.textContent = "History"; return; }
      mapOpen.add(s.uid); b.setAttribute("aria-expanded", "true"); b.textContent = "Hide history";
      row = document.createElement("tr"); row.className = "map-history-row";
      const cell = document.createElement("td"); cell.colSpan = 10; row.appendChild(cell);
      const head = document.createElement("p");
      head.innerHTML = "<b></b> MAP Practice: ";
      head.firstChild.textContent = s.displayName + "'s";
      const passed = [1, 2, 3].filter((n) => d.tiers["t" + n].passedAt);
      head.append(runs.length ? `${runs.length} finished run${runs.length === 1 ? "" : "s"}. ` : "no finished run yet. ",
        d.legend ? `Beat Tier 3 on ${new Date(d.legendAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}, so the Hangar rewards are unlocked.`
          : passed.length ? `Passed ${passed.map((n) => "Tier " + n).join(" and ")}. Now on Tier ${d.unlocked}.` : `Working on Tier ${d.unlocked}.`);
      const tbl = document.createElement("table"); tbl.className = "map-history-table";
      tbl.innerHTML = "<thead><tr><th>Run</th><th>Tier</th><th>Finished</th><th>Wrong attempts</th><th>Right on the first try</th><th title='Wrong answers given faster than the question could be read'>Fast guesses</th></tr></thead>";
      const tb = document.createElement("tbody");
      runs.slice().reverse().forEach((x, i) => {
        const r = document.createElement("tr");
        const when = x.at ? new Date(x.at).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "Earlier";
        [runs.length - i, `Tier ${x.tier}`, when, x.wrong + (x.wrong < passN() ? " ✓ passed" : ""), typeof x.first === "number" ? `${x.first} of 42` : "Not saved",
          typeof x.fast === "number" ? x.fast : "Not saved"].forEach((v) => {
          const c = document.createElement("td"); c.textContent = v; r.appendChild(c);
        });
        tb.appendChild(r);
      });
      tbl.appendChild(tb);
      cell.append(head);
      if (runs.length) cell.append(tbl);
      if (flags.length) {
        const fh = document.createElement("p"); fh.className = "guess-head";
        fh.textContent = `⚠ Possible guessing flags (${flags.length}): 3 or more wrong answers within 5 questions, each faster than the question could be read.`;
        const fl = document.createElement("ul"); fl.className = "guess-list";
        flags.slice().reverse().forEach((f) => {
          const li = document.createElement("li");
          li.textContent = `${whenAt(f.at)}: on question ${f.q} of ${f.tier ? `Tier ${f.tier}` : "42"} (${f.n} fast guesses in the last 5 questions)`;
          fl.appendChild(li);
        });
        cell.append(fh, fl);
      }
      tr.after(row);
    };
    b.onclick = toggle;
    if (mapOpen.has(s.uid)) setTimeout(toggle); // reopen after the table redraws
  }

  /* Possible guessing on MAP Practice: a badge in the MAP column and a summary above the table.
     A flag means 3+ wrong answers within 5 questions, each faster than the question could be read. */
  const GUESS_DAYS = 7;
  const whenAt = (at) => new Date(at).toLocaleString(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
  const isToday = (at) => new Date(at).toDateString() === new Date().toDateString();
  const recentFlags = (s) => (s.mapFlags || []).filter((f) => Date.now() - f.at < GUESS_DAYS * 86400000);
  function guessBadge(td, s) {
    const fl = recentFlags(s);
    if (!fl.length) return;
    const today = fl.filter((f) => isToday(f.at)).length, last = fl[fl.length - 1];
    const b = document.createElement("div"); b.className = "guess-badge" + (today ? " today" : "");
    b.textContent = today ? `⚠ Possible guessing today${today > 1 ? ` (${today}×)` : ""}` : `⚠ Possible guessing ${new Date(last.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}`;
    b.title = "Fast wrong answers on MAP Practice:\n" + fl.slice().reverse().map((f) => `${whenAt(f.at)}, question ${f.q}`).join("\n") + "\nOpen History for details.";
    td.appendChild(b);
  }
  function guessSummary() {
    let box = $("guessNote");
    if (!box) { // an older saved admin.html
      box = document.createElement("div"); box.id = "guessNote"; box.className = "guess-note";
      $("rows").closest(".tablewrap").before(box);
    }
    const today = students.map((s) => ({ s, fl: (s.mapFlags || []).filter((f) => isToday(f.at)) })).filter((x) => x.fl.length)
      .sort((a, b) => b.fl[b.fl.length - 1].at - a.fl[a.fl.length - 1].at);
    box.innerHTML = "";
    const p = document.createElement("p");
    p.textContent = today.length ? `⚠ Possible guessing on MAP Practice today: ` : "No possible guessing on MAP Practice today.";
    today.forEach((x, i) => {
      const nb = document.createElement("button"); nb.type = "button"; nb.className = "linkish";
      const t = new Date(x.fl[x.fl.length - 1].at).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
      nb.textContent = `${x.s.displayName}`;
      nb.title = "Show only this student in the table";
      nb.onclick = () => { $("search").value = x.s.displayName; $("gradeFilter").value = ""; renderRows(); };
      p.append(nb, ` (${x.fl.length > 1 ? `${x.fl.length} times, last ` : ""}${t})${i < today.length - 1 ? ", " : "."}`);
    });
    const r = document.createElement("button"); r.type = "button"; r.className = "mini"; r.textContent = "Refresh";
    r.title = "Load the newest scores and flags";
    r.onclick = async () => { r.disabled = true; r.textContent = "Refreshing…"; await load(); };
    box.className = "guess-note" + (today.length ? " on" : "");
    box.append(p, r);
  }

  async function run(button, fn, done) {
    button.disabled = true;
    try { await fn(); toast(done); await load(); }
    catch (e) { alert(e.message); }
    button.disabled = false;
  }
  function changePassword(s, b) {
    const pw = prompt(`New password for ${s.displayName} (6+ characters):`, makePass());
    if (!pw) return;
    run(b, () => B.admin.changePassword(s.uid, pw.trim()), `Password changed for ${s.displayName}`);
  }
  function changeGrade(s, b) {
    const g = prompt(`New grade for ${s.displayName} (6, 7, or 8). Their scores this week will be cleared from the boards.`, s.grade);
    if (!g || !["6", "7", "8"].includes(g.trim())) return;
    run(b, () => B.admin.setGrade(s.uid, +g), `${s.displayName} moved to grade ${g}`);
  }
  function clearScores(s, b) {
    if (!confirm(`Remove ${s.displayName} from all leaderboards and reset their Arcade scores? Stars, XP, and coins stay.`)) return;
    run(b, () => B.admin.clearScores(s.uid), `Scores cleared for ${s.displayName}`);
  }
  function resetProgress(s, b) {
    if (!confirm(`Reset ALL progress for ${s.displayName}? Stars, XP, coins, and ship items go back to zero. This can't be undone.`)) return;
    run(b, () => B.admin.resetProgress(s.uid), `Progress reset for ${s.displayName}`);
  }
  function deleteStudent(s, b) {
    if (!confirm(`Delete ${s.displayName}'s account? They won't be able to log in, and all their progress is removed. This can't be undone.`)) return;
    b.disabled = true;
    B.admin.deleteStudent(s.uid)
      .then((r) => { toast(`${s.displayName} deleted`); if (r && r.warning) alert(r.warning); return load(); })
      .catch((e) => { alert(e.message); b.disabled = false; });
  }

  async function addOne(e) {
    e.preventDefault();
    const msg = $("addMsg"); msg.style.color = ""; msg.textContent = "Adding…"; $("addBtn").disabled = true;
    try {
      const r = await B.admin.createStudent({ first: $("fFirst").value, initial: $("fInit").value, grade: $("fGrade").value, password: $("fPass").value.trim() });
      msg.style.color = "#0a7a55";
      msg.textContent = `Added ${r.displayName} (username ${r.username}, password ${$("fPass").value.trim()})`;
      $("fFirst").value = ""; $("fInit").value = ""; $("fPass").value = makePass(); $("fFirst").focus();
      await load();
    } catch (err) { msg.textContent = err.message; }
    $("addBtn").disabled = false;
  }

  async function addMany() {
    const lines = $("bulk").value.split("\n").map((l) => l.trim()).filter(Boolean);
    const log = $("bulkLog"); log.innerHTML = "";
    const say = (text, bad) => { const d = document.createElement("div"); d.textContent = text; if (bad) d.className = "bad"; log.appendChild(d); log.scrollTop = log.scrollHeight; };
    if (!lines.length) return say("Type at least one line first.", true);
    $("bulkBtn").disabled = true;
    const failed = [];
    for (const line of lines) {
      const parts = line.split(/[\s,]+/).filter(Boolean);
      const [first, initial, grade] = parts, password = parts[3] || makePass();
      if (!first || !initial || !["6", "7", "8"].includes(grade)) { say(`Skipped "${line}": needs first name, last initial, and grade 6, 7, or 8.`, true); failed.push(line); continue; }
      try {
        const r = await B.admin.createStudent({ first, initial, grade, password });
        say(`Added ${r.username} (password ${password})`);
      } catch (err) { say(`${first} ${initial}: ${err.message}`, true); failed.push(line); }
      await sleep(B.demo ? 50 : 700); // Firebase limits how fast accounts can be created
    }
    $("bulk").value = failed.join("\n");
    say(failed.length ? `Done. ${failed.length} line${failed.length > 1 ? "s" : ""} left in the box to fix.` : "Done.");
    $("bulkBtn").disabled = false;
    await load();
  }

  function printCards() {
    const list = visible(), area = $("printArea"), site = new URL("index.html", location.href).href.replace(/index\.html$/, "");
    area.innerHTML = "";
    for (const s of list) {
      const c = document.createElement("div"); c.className = "login-card";
      c.innerHTML = `<div><b></b> (grade <span></span>)</div><div>Website: <span></span></div><div>Username: <b></b></div><div>Password: <b></b></div>`;
      const [name, grade, url, user, pass] = c.querySelectorAll("b, span");
      name.textContent = s.displayName; grade.textContent = s.grade; url.textContent = site; user.textContent = s.username; pass.textContent = s.password;
      area.appendChild(c);
    }
    window.print();
  }

  /* Versus matches: live rooms, with an End button. Old finished rooms are tidied up. */
  function setupVersus() {
    const L = B.live, OLD_MS = 3 * 3600000;
    let first = true;
    async function loadRooms() {
      const body = $("vsRows");
      try {
        const all = (await L.get("rooms")) || {};
        const now = L.now();
        if (first) {
          first = false;
          for (const [c, r] of Object.entries(all))
            if (!r.players || now - (r.created || 0) > OLD_MS) { await L.remove("rooms/" + c); delete all[c]; } // no match lasts 3 hours
          // Stranded co-op teams left behind (a team ends when its host closes the page; this tidies up any that didn't)
          try { const teams = (await L.get("coop")) || {}; for (const [c, t] of Object.entries(teams)) if (!t || !t.p || now - ((t.info && t.info.at) || 0) > OLD_MS) await L.remove("coop/" + c); } catch (e) { }
        }
        body.innerHTML = "";
        const list = Object.entries(all).sort((a, b) => (b[1].created || 0) - (a[1].created || 0));
        if (!list.length) { body.innerHTML = "<tr><td colspan='7'>No matches right now.</td></tr>"; $("vsErr").textContent = ""; return; }
        for (const [c, r] of list) {
          const ps = Object.values(r.players || {});
          const blast = r.mode === "blast";
          const nm = (p) => p.name + (p.on === false ? " (left)" : "");
          const names = (t) => ps.filter((p) => p.team === t).map(nm).join(", ") || "nobody yet";
          const who = blast ? ps.map(nm).join(", ") : `Mint: ${names("a")}. Pink: ${names("b")}.`;
          const g = r.game;
          let status = "In the lobby";
          if (r.state === "playing" && blast) {
            const n = {}; Object.values(r.blasts || {}).forEach((u) => (n[u] = (n[u] || 0) + 1));
            const best = Object.entries(n).sort((a, b) => b[1] - a[1])[0];
            status = (g && g.over ? "Finished" : "Playing") + (best && r.players[best[0]] ? `: ${r.players[best[0]].name} leads with ${best[1]}` : "");
            if (g && g.over && best && r.players[best[0]]) status = `Finished: ${r.players[best[0]].name} won with ${best[1]}`;
          } else if (r.state === "playing") {
            status = g && g.winner ? `Finished: ${g.winner === "a" ? "Mint" : "Pink"} won ${(g.wins || {})[g.winner] || 0}–${(g.wins || {})[g.winner === "a" ? "b" : "a"] || 0}`
              : `Playing round ${g ? g.round : 1}`;
          }
          const tr = document.createElement("tr");
          const topic = P.strands[r.topic] ? `${P.strands[r.topic].name}, level ${r.level}` : "Mix, levels 1–2";
          const mins = Math.max(0, Math.round((now - (r.created || now)) / 60000));
          const when = mins < 1 ? "Just now" : mins < 60 ? `${mins} min ago` : ago(r.created);
          [c, blast ? "Blast Battle" : "Race to 5", who, status, topic, when].forEach((v) => {
            const td = document.createElement("td"); td.textContent = v; tr.appendChild(td);
          });
          const td = document.createElement("td"), b = document.createElement("button");
          b.type = "button"; b.className = "mini danger"; b.textContent = "End";
          b.onclick = async () => {
            if (!confirm(`End match ${c}? Its players go back to the Versus menu.`)) return;
            b.disabled = true;
            try { await L.remove("rooms/" + c); toast(`Ended match ${c}`); loadRooms(); } catch (e) { alert(e.message); b.disabled = false; }
          };
          td.appendChild(b); tr.appendChild(td); body.appendChild(tr);
        }
        $("vsErr").textContent = "";
      } catch (e) { body.innerHTML = ""; $("vsErr").textContent = e.message; }
    }
    $("vsRefresh").onclick = loadRooms;
    loadRooms();
    setInterval(() => { if (!document.hidden) loadRooms(); }, 20000);
  }

  /* Friends: every friendship and request, with a Remove button */
  let friendships = [], friendsReady = false;
  async function setupFriends() {
    friendsReady = true;
    $("fSearch").oninput = renderFriends;
    // Put every student in the name list once, so classmates can find them right away
    try {
      if (!localStorage.getItem("mml-people-filled")) {
        const n = await B.admin.fillPeople();
        localStorage.setItem("mml-people-filled", "1");
        if (n) toast(`Added ${n} student${n > 1 ? "s" : ""} to the friends name list`);
      }
    } catch (e) { $("fErr").textContent = e.message; }
    loadFriends();
  }
  async function loadFriends() {
    try { friendships = await B.admin.friendships(); $("fErr").textContent = ""; }
    catch (e) { $("fErr").textContent = e.message; friendships = []; }
    renderFriends();
  }
  function renderFriends() {
    const names = Object.assign({}, B.admin.demoNames ? B.admin.demoNames() : {});
    for (const s of students) names[s.uid] = s.displayName;
    const nm = (uid) => names[uid] || "(deleted student)";
    const q = $("fSearch").value.trim().toLowerCase();
    const order = { pending: 0, accepted: 1, declined: 2 };
    const list = friendships
      .filter((f) => !q || nm(f.users[0]).toLowerCase().includes(q) || nm(f.users[1]).toLowerCase().includes(q))
      .sort((a, b) => order[a.status] - order[b.status] || b.at - a.at);
    const acc = friendships.filter((f) => f.status === "accepted").length;
    $("fCount").textContent = `${acc} friendship${acc === 1 ? "" : "s"}, ${friendships.length - acc} request${friendships.length - acc === 1 ? "" : "s"}`;
    const body = $("fRows"); body.innerHTML = "";
    if (!list.length) { body.innerHTML = `<tr><td colspan="5">${friendships.length ? "No matches." : "No friendships yet."}</td></tr>`; return; }
    for (const f of list) {
      const tr = document.createElement("tr");
      // Show the student who sent the request first
      const status = f.status === "accepted" ? "Friends" : f.status === "pending" ? "Request waiting" : "Declined";
      [nm(f.from), nm(f.to), status, ago(f.at)].forEach((v, i) => {
        const td = document.createElement("td"); td.textContent = v;
        if (i === 2) td.className = f.status;
        tr.appendChild(td);
      });
      const td = document.createElement("td"), b = document.createElement("button");
      b.type = "button"; b.className = "mini danger"; b.textContent = "Remove";
      b.onclick = async () => {
        if (!confirm(`Remove the ${f.status === "accepted" ? "friendship" : "request"} between ${nm(f.from)} and ${nm(f.to)}?`)) return;
        b.disabled = true;
        try { await B.admin.removeFriendship(f.id); toast("Removed"); await loadFriends(); }
        catch (e) { alert(e.message); b.disabled = false; }
      };
      td.appendChild(b); tr.appendChild(td); body.appendChild(tr);
    }
  }

  /* Site access: lock/unlock the whole site (or just some grades), Arcade, Versus, and everything but MAP Practice */
  function setupAccess() {
    let s = null;
    const gradeList = (gs) => gs.length === 1 ? `grade ${gs[0]}` : gs.length === 2 ? `grades ${gs[0]} and ${gs[1]}` : `grades ${gs.slice(0, -1).join(", ")}, and ${gs[gs.length - 1]}`;
    const draw = () => {
      if (!s) return;
      const lg = s.lockedGrades || [];
      $("siteState").innerHTML = !s.open ? "Site: <b class='shut'>🔒 Locked</b>"
        : lg.length ? `Site: <b class='shut'>🔒 Locked for ${gradeList(lg)}</b>` : "Site: <b class='open'>Open</b>";
      document.querySelectorAll(".grade-lock").forEach((b) => {
        const g = +b.dataset.grade, on = lg.includes(g);
        b.textContent = (on ? "🔒 " : "") + "Grade " + g;
        b.setAttribute("aria-pressed", String(on));
        b.title = !s.open ? "The whole site is locked" : on ? `Open the site for grade ${g}` : `Lock the site for grade ${g} only`;
        b.className = "btn grade-lock" + (on ? " btn-danger" : " btn-ghost");
        b.disabled = !s.open; // while the whole site is locked, every grade is locked anyway
      });
      $("arcState").innerHTML = s.arcadeOpen ? "Arcade: <b class='open'>Open</b>" : "Arcade: <b class='shut'>🔒 Locked</b>";
      $("vsState").innerHTML = s.versusOpen ? "Versus: <b class='open'>Open</b>" : "Versus: <b class='shut'>🔒 Locked</b>";
      $("vsBtn").textContent = s.versusOpen ? "Lock Versus" : "Open Versus";
      $("vsBtn").className = "btn " + (s.versusOpen ? "btn-danger" : "btn-primary");
      $("vsBtn").disabled = false;
      $("mapState").innerHTML = s.mapOnly ? "MAP only: <b class='shut'>🔒 On</b>" : "MAP only: <b class='open'>Off</b>";
      $("mapBtn").textContent = s.mapOnly ? "Turn off MAP only" : "Lock all but MAP Practice";
      $("mapBtn").className = "btn " + (s.mapOnly ? "btn-primary" : "btn-danger");
      $("mapBtn").disabled = false;
      if ($("mapLockBtn")) {
        $("mapLockState").innerHTML = s.mapOpen !== false ? "MAP Practice: <b class='open'>Open</b>" : "MAP Practice: <b class='shut'>🔒 Locked</b>";
        $("mapLockBtn").textContent = s.mapOpen !== false ? "Lock MAP Practice" : "Open MAP Practice";
        $("mapLockBtn").className = "btn " + (s.mapOpen !== false ? "btn-danger" : "btn-primary");
        $("mapLockBtn").disabled = false;
      }
      if (!$("storyBtn") && $("mapLockItem")) { // old cached admin.html: add the Stranded card
        const d = document.createElement("div"); d.className = "access-item"; d.id = "storyItem";
        d.innerHTML = `<p class="access-state" id="storyState">Checking…</p><p class="note">Closes Stranded, the adventure game (stranded.html). Students' adventures are saved at their last checkpoint.</p><button class="btn" id="storyBtn" type="button">…</button>`;
        $("mapLockItem").after(d);
        $("storyBtn").onclick = (e) => s && set({ storyOpen: s.storyOpen === false }, e.currentTarget);
      }
      if ($("storyBtn")) {
        $("storyState").innerHTML = s.storyOpen !== false ? "Stranded: <b class='open'>Open</b>" : "Stranded: <b class='shut'>🔒 Locked</b>";
        $("storyBtn").textContent = s.storyOpen !== false ? "Lock Stranded" : "Open Stranded";
        $("storyBtn").className = "btn " + (s.storyOpen !== false ? "btn-danger" : "btn-primary");
        $("storyBtn").disabled = false;
      }
      $("siteBtn").textContent = s.open ? "Lock the whole site" : "Open the site";
      $("arcBtn").textContent = s.arcadeOpen ? "Lock Arcade" : "Open Arcade";
      $("siteBtn").className = "btn " + (s.open ? "btn-danger" : "btn-primary");
      $("arcBtn").className = "btn " + (s.arcadeOpen ? "btn-danger" : "btn-primary");
      $("siteBtn").disabled = $("arcBtn").disabled = false;
      if (document.activeElement !== $("lockMsgIn")) $("lockMsgIn").value = s.message;
    };
    B.settings.watch((v, err) => { s = v; $("accessErr").textContent = err ? err.message : ""; draw(); if (!err) { lockSettings = v; syncLock(); } })
      .catch((e) => ($("accessErr").textContent = e.message));
    const set = async (patch, btn) => {
      btn.disabled = true; $("accessErr").textContent = "";
      try { await B.settings.set(patch); } catch (e) { $("accessErr").textContent = e.message; }
      btn.disabled = false;
    };
    // "Open the site" opens it for every grade; "Lock the whole site" locks every grade
    $("siteBtn").onclick = (e) => s && set(s.open ? { open: false } : { open: true, lockedGrades: [] }, e.currentTarget);
    document.querySelectorAll(".grade-lock").forEach((b) => (b.onclick = (e) => {
      if (!s) return;
      const g = +b.dataset.grade, lg = s.lockedGrades || [];
      const next = lg.includes(g) ? lg.filter((x) => x !== g) : [...lg, g].sort();
      s = Object.assign({}, s, { lockedGrades: next }); draw(); // show it right away, so quick clicks on two grades both count
      set({ lockedGrades: next }, e.currentTarget);
    }));
    $("arcBtn").onclick = (e) => s && set({ arcadeOpen: !s.arcadeOpen }, e.currentTarget);
    $("vsBtn").onclick = (e) => s && set({ versusOpen: !s.versusOpen }, e.currentTarget);
    if ($("storyBtn")) $("storyBtn").onclick = (e) => s && set({ storyOpen: s.storyOpen === false }, e.currentTarget);
    // "MAP only" and "Lock MAP Practice" can't both be on (students would have nowhere to go), so each turns the other off
    $("mapBtn").onclick = (e) => s && set(s.mapOnly ? { mapOnly: false } : { mapOnly: true, mapOpen: true }, e.currentTarget);
    if ($("mapLockBtn")) $("mapLockBtn").onclick = (e) => s && set(s.mapOpen !== false ? { mapOpen: false, mapOnly: false } : { mapOpen: true }, e.currentTarget);
    $("lockMsgSave").onclick = async (e) => {
      await set({ message: $("lockMsgIn").value.trim().slice(0, 200) }, e.currentTarget);
      $("lockMsgNote").textContent = " Saved.";
      setTimeout(() => ($("lockMsgNote").textContent = ""), 2000);
    };
  }

  function setupLinks() {
    const tTopic = $("tTopic"), tLevel = $("tLevel");
    for (const id of P.order) tTopic.add(new Option(P.strands[id].name, id));
    for (const g of MML.gameInfo.order) $("tDest").add(new Option(MML.gameInfo[g].name, g));
    const fillLevels = () => { tLevel.innerHTML = ""; P.strands[tTopic.value].levels.forEach((lv, i) => tLevel.add(new Option(`${i + 1}: ${lv.name}`, i + 1))); };
    const build = () => {
      const q = new URLSearchParams({ topic: tTopic.value, level: tLevel.value, set: "1" });
      if (!$("tFree").checked) q.set("lock", "1");
      const dest = $("tDest").value;
      if (dest !== "hub") q.set("game", dest);
      $("tUrl").value = new URL((dest === "hub" ? "index.html" : "play.html") + "?" + q, location.href).href;
    };
    tTopic.onchange = () => { fillLevels(); build(); };
    [tLevel, $("tDest"), $("tFree")].forEach((el) => (el.onchange = build));
    $("tCopy").onclick = async () => {
      try { await navigator.clipboard.writeText($("tUrl").value); } catch (e) { $("tUrl").select(); document.execCommand("copy"); }
      toast("Link copied");
    };
    fillLevels(); build();
  }
})();
