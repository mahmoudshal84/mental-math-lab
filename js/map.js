/* Mental Math Lab: MAP Practice
   Three tiers (Dec 2026): Tier 1 about RIT 200-220, Tier 2 about 215-235, Tier 3 about 235-270.
   Each tier is 42 untimed multiple-choice questions from all 8 topics, getting harder in 7 stages.
   Finishing a tier with fewer than 6 wrong attempts (PR.MAP_PASS) unlocks the next tier; passing
   Tier 3 unlocks 4 Hangar items that can't be bought (MML.avatar.LEGEND). Unlocked tiers can be replayed.
   A miss shows a worked explanation, then a similar ("twin") question. The student moves on
   only after getting one right (no skipping after 3 misses, Nov 2026). From the 3rd miss on,
   the last worked example stays on screen next to the new question.
   "I don't know" shows the same explanation and counts as 1 wrong attempt, like a miss.
   Guessing: a wrong answer (or "I don't know") given faster than a reasonable reading time is a
   "fast guess". The explanation's button waits a few seconds; 2 fast guesses in a row show a
   "slow down" note and make Check wait; 3 fast guesses within 5 questions add a flag the
   teacher sees on the admin page.
   Saved in progress/{uid}.map (see PR.mapData in progress.js):
     v: 2, unlocked (1-3), tier (the tier picked last), legend, legendAt
     tiers     { t1, t2, t3 }, each { best, bestAt, finished, passedAt, history: [{ wrong, first, at, fast }] }
     last      the most recent finished run: { tier, wrong, first, coins, topics, isBest, prevBest, passed, at },
               so "View last analysis" can show its results screen again
     flags     possible-guessing flags for the teacher: [{ at, q, n, tier }] (question number, fast guesses
               in the last 5 questions), at most 30, at most one every 10 minutes
     run       the run in progress (null when there isn't one), with its tier, saved after every answer
   Saves from before tiers start over at Tier 1 with a clean history (only the flags are kept). */
(async function () {
  const B = MML.backend, MQ = MML.mapQuestions, PR = MML.progress;
  const $ = (id) => document.getElementById(id);
  // Right after an update, a browser can mix an old saved map.html (or progress.js) with this file.
  // If so, load the page once more so everything is the new version.
  if (!$("tierPick") || !PR.mapData || !MQ.hasTier || !MQ.hasTier(1) || !MQ.hasTier(2)) {
    const u = new URL(location.href);
    if (!u.searchParams.has("fresh")) { u.searchParams.set("fresh", Date.now()); location.replace(u.href); }
    else $("loading").textContent = "MAP Practice was just updated. Please refresh this page (Ctrl+Shift+R).";
    return;
  }
  const COINS_FIRST_TRY = 2, FINISH_BONUS = 30, HELP_AT = 3; // from the 3rd miss on, the last worked example stays on screen
  // Guessing checks
  const READ_WAIT = 5000;   // after a miss, "Try a similar question" waits this long so the steps get read
  const CALM_WAIT = 10000;  // after 2 fast guesses in a row, Check waits this long
  const FAST_ROW = 2, FLAG_N = 3, FLAG_WITHIN = 5, FLAG_GAP = 10 * 60000, FLAGS_MAX = 30;
  // The shortest believable time to read a question before answering it wrong
  const minRead = (q) => Math.min(11000, Math.max(4000, 2500 + q.prompt.length * 35 + (q.figure ? 2000 : 0)));
  const TOTAL = MQ.TOTAL, STAGES = MQ.STAGES, PER_STAGE = MQ.PER_STAGE, TIERS = PR.MAP_TIERS, PASS = PR.MAP_PASS;
  const TIER_INFO = {
    1: { name: "Tier 1", sub: "Build the basics", rit: "about RIT 200–220", color: "#2ee6a6" },
    2: { name: "Tier 2", sub: "On grade level", rit: "about RIT 215–235", color: "#3fb6ff" },
    3: { name: "Tier 3", sub: "The top level", rit: "about RIT 235–270", color: "#c36bff" },
  };
  const STAGE_COLORS = ["#ff4f8b", "#ff8a3d", "#ffd23f", "#2ee6a6", "#3fb6ff", "#7b6bff", "#c36bff"];
  const LETTERS = ["A", "B", "C", "D"];
  const plural = (n, w) => `${n} ${w}${n === 1 ? "" : "s"}`;

  const user = await B.requireStudent();
  let prog;
  try { prog = await B.loadProgress(user.uid); }
  catch (e) { $("loading").textContent = "Couldn't load your progress: " + e.message; return; }
  MML.avatar.applySite(prog.avatar.site);
  if (MML.help) MML.help.mount(document.querySelector("#mapNav"));

  const M = (prog.map = cleanMap(prog.map));
  const T = (n) => M.tiers[PR.tierKey(n)];
  let sel = M.run ? M.run.tier : M.tier; // the tier picked on the start screen
  function cleanMap(m) {
    const d = PR.mapData(m), r = d.run;
    const runOk = r && r.tier >= 1 && r.tier <= d.unlocked && Array.isArray(r.plan) && r.plan.length === TOTAL && r.i >= 0 && r.i < TOTAL
      && r.cur && Array.isArray(r.cur.choices) && r.cur.tier === r.tier;
    d.run = runOk ? fixRun(r) : null;
    delete d.wasOld;
    return d;
  }
  // Runs saved before Nov 13, 2026 could be sitting on a "3 tries, move on" screen: show the explanation instead
  function fixRun(r) {
    if (r.phase === "maxed") r.phase = "explain";
    if (r.phase !== "ask" && r.phase !== "explain") r.phase = "ask";
    r.fast = r.fast || 0; r.fastRow = r.fastRow || 0;
    r.fastQs = Array.isArray(r.fastQs) ? r.fastQs : [];
    return r;
  }

  /* ---------- Saving: one save at a time; changes made during a save go out right after ---------- */
  let saving = null, again = false;
  function save() {
    if (saving) { again = true; return saving; }
    saving = (async () => {
      do {
        again = false;
        try { await B.saveProgress(user, prog); $("saveNote").textContent = ""; }
        catch (e) { $("saveNote").textContent = `Couldn't save just now (${e.message}). It will try again after your next answer.`; }
      } while (again);
      saving = null;
    })();
    return saving;
  }

  // If the teacher locks the site, the student's place is already saved
  MML.siteLock.start(user, {
    map: true, // stays open when the teacher locks everything except MAP Practice
    onLock() { save(); return M.run ? "Your place is saved, so you can pick up where you left off." : ""; },
  });

  /* ---------- Views ---------- */
  function view(name) {
    for (const v of ["startView", "runView", "endView"]) $(v).hidden = v !== name;
    $("loading").hidden = true;
    $("main").hidden = false;
    window.scrollTo(0, 0);
  }

  function showStart() {
    view("startView");
    if (M.run) sel = M.run.tier;
    sel = Math.min(Math.max(1, sel), M.unlocked);
    drawTiers();
    drawReward();
    const r = M.run, tb = T(sel);
    $("startBest").textContent = tb.best === null ? `You haven't finished ${TIER_INFO[sel].name} yet.`
      : `Your best on ${TIER_INFO[sel].name}: ${plural(tb.best, "wrong attempt")}. ${tb.passedAt ? "Passed ✓" : `Fewer than ${PASS} passes.`}`;
    $("startBtn").textContent = r && r.tier === sel ? `Continue ${TIER_INFO[sel].name}: question ${r.i + 1} of ${TOTAL}` : `Start ${TIER_INFO[sel].name}`;
    $("startOver").hidden = !r || r.tier !== sel;
    $("lastBtn").hidden = !M.last;
    askRestart(false);
    drawHistory();
    $("startBtn").focus();
  }
  // The 3 tier cards: locked, open, or passed. Clicking an open one picks it.
  function drawTiers() {
    const box = $("tierPick");
    box.innerHTML = "";
    for (let n = 1; n <= TIERS; n++) {
      const info = TIER_INFO[n], tb = T(n), open = n <= M.unlocked, b = document.createElement("button");
      b.type = "button"; b.className = "map-tier" + (open ? "" : " locked") + (n === sel ? " sel" : "") + (tb.passedAt ? " passed" : "");
      b.style.setProperty("--c", info.color);
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(n === sel));
      b.disabled = !open;
      const status = !open ? `🔒 Pass ${TIER_INFO[n - 1].name} to unlock`
        : tb.passedAt ? `✓ Passed · best ${tb.best}` : tb.best !== null ? `Best ${tb.best} · not passed yet` : M.run && M.run.tier === n ? "In progress" : "Ready";
      b.innerHTML = `<span class="map-tier-name"></span><span class="map-tier-sub"></span><span class="map-tier-rit"></span><span class="map-tier-status"></span>`;
      b.querySelector(".map-tier-name").textContent = info.name;
      b.querySelector(".map-tier-sub").textContent = info.sub;
      b.querySelector(".map-tier-rit").textContent = info.rit;
      b.querySelector(".map-tier-status").textContent = status;
      b.setAttribute("aria-label", `${info.name}, ${info.sub}. ${status}`);
      b.onclick = () => { if (!open || n === sel) return; sel = n; if (!M.run) { M.tier = n; save(); } showStart(); $("tierPick").children[n - 1].focus(); };
      box.appendChild(b);
    }
  }
  // The Tier 3 reward: 4 Hangar items, shown on a ship
  function drawReward() {
    const box = $("reward"), AV = MML.avatar, L = AV.LEGEND;
    box.innerHTML = "";
    if (!L) { box.hidden = true; return; }
    box.hidden = false;
    box.classList.toggle("won", M.legend);
    const look = Object.assign({}, prog.avatar, L.look), ship = AV.miniCanvas(look, 64, { animate: true });
    const txt = document.createElement("div");
    const names = L.items.map(([c, id]) => AV.item(c, id).name);
    txt.innerHTML = M.legend ? `<b>You beat Tier 3!</b> <span></span> <a href="hangar.html">Go to the Hangar</a>` : `<b>Beat Tier 3 with fewer than ${PASS} wrong attempts</b> to unlock 4 Hangar items you can't buy: <span></span>`;
    txt.querySelector("span").textContent = M.legend ? `You unlocked ${names.join(", ")}.` : names.join(", ") + ".";
    box.append(ship, txt);
  }
  $("startBtn").onclick = () => (M.run && M.run.tier === sel ? showQuestion() : M.run ? askRestart(true) : newRun(sel));
  $("againBtn").onclick = () => newRun(result ? result.tier : sel);
  $("nextTierBtn").onclick = () => { sel = Math.min(TIERS, (result ? result.tier : sel) + 1); newRun(sel); };
  $("lastBtn").onclick = () => M.last && showEnd(M.last, true);
  $("endBack").onclick = showStart;

  // "Start over" asks first: Yes starts a new run, No goes back
  function askRestart(on) {
    $("restartAsk").hidden = !on;
    $("startActions").hidden = on;
    if (on) {
      const other = M.run.tier !== sel;
      $("restartQ").textContent = other ? `Start ${TIER_INFO[sel].name} instead?` : "Are you sure you want to restart?";
      $("restartWhy").textContent = `You're on question ${M.run.i + 1} of ${TOTAL} of ${TIER_INFO[M.run.tier].name}. ` + (other
        ? `Starting ${TIER_INFO[sel].name} erases that run. Only finished runs count.`
        : "Starting over erases this run and starts again at question 1. Only finished runs count toward your best.");
      $("restartYes").textContent = other ? `Yes, start ${TIER_INFO[sel].name}` : "Yes, start over";
      $("restartNo").focus();
    }
  }
  $("startOver").onclick = () => M.run && askRestart(true);
  $("restartNo").onclick = () => { askRestart(false); $("startOver").focus(); };
  $("restartYes").onclick = () => { askRestart(false); newRun(sel); };
  $("restartAsk").addEventListener("keydown", (e) => { if (e.key === "Escape") $("restartNo").click(); });

  /* ---------- Past runs on the start screen ---------- */
  const day = (at) => {
    if (!at) return "Earlier";
    const d = new Date(at), opts = { month: "short", day: "numeric" };
    if (d.getFullYear() !== new Date().getFullYear()) opts.year = "numeric";
    return d.toLocaleDateString(undefined, opts);
  };
  function drawHistory() {
    const tb = T(sel), h = tb.history, list = $("historyList");
    $("historyHead").textContent = `Your past ${TIER_INFO[sel].name} runs`;
    $("history").hidden = !h.length;
    list.innerHTML = "";
    if (!h.length) return;
    const most = Math.max(...h.map((x) => x.wrong), 1);
    h.slice(-10).reverse().forEach((x) => {
      const li = document.createElement("li");
      const nm = document.createElement("span"); nm.textContent = day(x.at);
      const bar = document.createElement("span"); bar.className = "map-bar"; bar.setAttribute("aria-hidden", "true");
      const fill = document.createElement("i"); fill.style.width = Math.max(2, Math.round((x.wrong / most) * 100)) + "%"; bar.appendChild(fill);
      const ct = document.createElement("b"); ct.textContent = x.wrong;
      if (x.wrong === tb.best) { const st = document.createElement("span"); st.className = "star"; st.textContent = " ★"; st.title = "Your best"; ct.appendChild(st); }
      li.append(nm, bar, ct);
      if (x.wrong < PASS) li.classList.add("pass");
      li.setAttribute("aria-label", `${day(x.at)}: ${plural(x.wrong, "wrong attempt")}${x.wrong < PASS ? ", passed" : ""}${x.wrong === tb.best ? ", your best" : ""}`);
      list.appendChild(li);
    });
    const tip = $("historyTip");
    if (h.length >= 2) {
      const a = h[h.length - 2].wrong, b = h[h.length - 1].wrong, d = a - b;
      tip.textContent = d > 0 ? `Your last run had ${plural(d, "fewer wrong attempt")} than the one before. Nice work!`
        : d === 0 ? "Your last two runs had the same number of wrong attempts. Can you beat it next time?"
        : `Your last run had ${d === -1 ? "1 more wrong attempt" : `${-d} more wrong attempts`} than the one before. Read the explanations closely and try again!`;
      tip.hidden = false;
    } else tip.hidden = true;
  }

  function newRun(tier) {
    if (MML.siteLock.blocked && MML.siteLock.blocked()) return; // locked: no new runs
    tier = Math.min(Math.max(1, tier || 1), M.unlocked);
    sel = M.tier = tier;
    // Strings like "geometry:3:1" (topic, stage, kind of question), because Firestore can't store arrays inside arrays.
    // Runs saved before Dec 2026 have "topic:stage" only; those get a random kind.
    const plan = MQ.plan(tier).map(([t, s, v]) => (v == null ? `${t}:${s}` : `${t}:${s}:${v}`));
    M.run = { id: Date.now(), tier, plan, i: 0, wrong: 0, first: 0, coins: 0, tries: 0, phase: "ask", marks: [], topics: {}, cur: null,
      fast: 0, fastRow: 0, fastQs: [] };
    M.run.cur = makeQuestion(0);
    save();
    showQuestion();
  }
  function makeQuestion(i) {
    const [t, s, v] = M.run.plan[i].split(":");
    return MQ.generate(t, +s, v == null ? null : +v, M.run.tier);
  }

  /* ---------- The question screen ---------- */
  let selected = null, busy = false;
  // The "I don't know" button. If a browser still has the old map.html saved, add the button here.
  let idkBtn = $("idkBtn");
  if (!idkBtn) {
    idkBtn = document.createElement("button");
    idkBtn.type = "button"; idkBtn.className = "btn btn-ghost"; idkBtn.id = "idkBtn";
    idkBtn.title = "See how to solve it. Counts as 1 wrong attempt."; idkBtn.textContent = "I don't know";
    $("checkBtn").after(idkBtn);
  }
  // The worked example kept on screen from the 3rd miss on, and the "slow down" note (made here if map.html is old)
  let exBox = $("qExample");
  if (!exBox) {
    exBox = document.createElement("div"); exBox.className = "map-example"; exBox.id = "qExample"; exBox.hidden = true;
    exBox.innerHTML = `<h3>Stuck? Here's the last question, solved. Use the same steps.</h3><p class="map-example-q"></p><div class="map-example-fig"></div><ol></ol><p class="map-answer"></p>`;
    $("qChoices").before(exBox);
  }
  let calmNote = $("qCalm");
  if (!calmNote) {
    calmNote = document.createElement("p"); calmNote.className = "map-calm"; calmNote.id = "qCalm"; calmNote.hidden = true;
    calmNote.setAttribute("role", "status");
    $("qPrompt").before(calmNote);
  }
  let shownAt = 0, readUntil = 0, waitTimer = 0;

  /* ---------- Calculator (Nov 13, 2026): on the side for word problems and applied questions ----------
     MQ.calcAllowed(q) decides which questions get it. Click-only, so it doesn't fight the 1-4 / A-D keys.
     It uses the order of operations (× and ÷ before + and −), like the calculator on the real test. */
  const calc = (() => {
    const box = document.createElement("aside");
    box.className = "map-calc"; box.id = "calc"; box.hidden = true; box.setAttribute("aria-label", "Calculator");
    box.innerHTML = `<p class="map-calc-title">Calculator</p>
      <div class="map-calc-screen"><div class="map-calc-expr" aria-hidden="true"></div><div class="map-calc-out" aria-live="polite"></div></div>
      <div class="map-calc-keys"></div>`;
    const KEYS = ["C", "⌫", "√", "÷", "7", "8", "9", "×", "4", "5", "6", "−", "1", "2", "3", "+", "±", "0", ".", "="];
    const NAMES = { "C": "Clear", "⌫": "Delete", "√": "Square root", "÷": "Divide", "×": "Times", "−": "Minus", "+": "Plus", "±": "Positive or negative", "=": "Equals", ".": "Point" };
    const keys = box.querySelector(".map-calc-keys");
    for (const k of KEYS) {
      const b = document.createElement("button");
      b.type = "button"; b.textContent = k; b.className = "map-calc-key" + ("÷×−+".includes(k) ? " op" : k === "=" ? " eq" : k === "C" || k === "⌫" ? " fn" : "");
      if (NAMES[k]) b.setAttribute("aria-label", NAMES[k]);
      b.onclick = () => press(k);
      keys.appendChild(b);
    }
    let toks = [], done = false, err = false; // toks: numbers (as strings) and operators; done = just pressed =
    const isOp = (t) => "+−×÷".includes(t) && t.length === 1;
    const last = () => toks[toks.length - 1];
    const fmt = (x) => {
      if (!isFinite(x)) return "Error";
      const v = parseFloat(x.toPrecision(10));
      return (Math.abs(v) >= 1e12 || (v !== 0 && Math.abs(v) < 1e-9) ? String(v) : v.toLocaleString("en-US", { maximumFractionDigits: 9 })).replace(/^-/, "−");
    };
    function evaluate(list) {
      const t = list.slice();
      if (isOp(t[t.length - 1])) t.pop();
      if (!t.length) return 0;
      const vals = [parseFloat(t[0])], ops = [];
      for (let i = 1; i < t.length; i += 2) {
        const op = t[i], n = parseFloat(t[i + 1]);
        if (op === "×") vals[vals.length - 1] *= n;
        else if (op === "÷") vals[vals.length - 1] /= n;
        else { ops.push(op); vals.push(n); }
      }
      let r = vals[0];
      ops.forEach((op, i) => { r = op === "+" ? r + vals[i + 1] : r - vals[i + 1]; });
      return r;
    }
    const plain = (x) => String(parseFloat(x.toPrecision(10)));
    function press(k) {
      if (err && k !== "C") return;
      if (k === "C") { toks = []; done = false; err = false; return draw(); }
      if (/[0-9]/.test(k) || k === ".") {
        if (done) { toks = []; done = false; }
        let n = last();
        if (n === undefined || isOp(n)) { toks.push(k === "." ? "0." : k); return draw(); }
        if (k === "." && n.includes(".")) return;
        if (n.replace(/[-.]/g, "").length >= 12) return;
        toks[toks.length - 1] = n === "0" && k !== "." ? k : n === "-0" && k !== "." ? "-" + k : n + k;
        return draw();
      }
      if (k === "⌫") {
        if (done) { done = false; return draw(); }
        const n = last(); if (n === undefined) return;
        if (isOp(n) || n.length <= 1 || n === "-0") toks.pop(); else toks[toks.length - 1] = n.slice(0, -1) === "-" ? "-0" : n.slice(0, -1);
        return draw();
      }
      if (isOp(k)) {
        done = false;
        if (!toks.length) toks.push("0");
        if (isOp(last())) toks[toks.length - 1] = k; else toks.push(k);
        return draw();
      }
      if (k === "±" || k === "√") {
        if (done) { toks = [plain(evaluate(toks))]; done = false; }
        const n = last();
        if (n === undefined || isOp(n)) { if (k === "±") toks.push("-0"); return draw(); }
        const v = parseFloat(n);
        if (k === "±") toks[toks.length - 1] = n.startsWith("-") ? n.slice(1) : "-" + n;
        else if (v < 0) { err = true; return draw("Error"); }
        else toks[toks.length - 1] = plain(Math.sqrt(v));
        return draw();
      }
      if (k === "=") {
        if (!toks.length) return;
        const r = evaluate(toks);
        if (!isFinite(r)) { err = true; return draw("Error"); }
        exprShown = toks.filter((t, i) => !(i === toks.length - 1 && isOp(t))).map(show).join(" ") + " =";
        toks = [plain(r)]; done = true;
        return draw();
      }
    }
    let exprShown = "";
    // How a token looks: commas in whole parts, a real minus sign, and typed decimals kept as typed (like "2.50")
    const show = (t) => {
      if (isOp(t)) return t;
      if (t.startsWith("-")) return "−" + show(t.slice(1));
      if (/e/i.test(t)) return t;
      const [w, d] = t.split(".");
      return Number(w || 0).toLocaleString("en-US") + (d !== undefined ? "." + d : "");
    };
    function draw(msg) {
      const ex = box.querySelector(".map-calc-expr"), out = box.querySelector(".map-calc-out");
      if (msg) { ex.textContent = ""; out.textContent = msg; return; }
      if (done) { ex.textContent = exprShown; out.textContent = fmt(parseFloat(toks[0])); return; }
      ex.textContent = toks.length > 1 ? toks.map(show).join(" ") : "";
      const n = [...toks].reverse().find((t) => !isOp(t));
      out.textContent = n === undefined ? "0" : show(n);
    }
    draw();
    return {
      box,
      show(on) {
        box.hidden = !on;
        const row = box.parentElement;
        if (row) row.classList.toggle("with-calc", on);
      },
      clear() { press("C"); },
    };
  })();
  // Put the calculator next to the question card
  (() => {
    const card = $("qPrompt").closest(".map-q"), row = document.createElement("div");
    row.className = "map-q-row";
    card.before(row); row.append(card, calc.box);
  })();
  let calcFor = null; // the question the calculator was last cleared for
  function showCalc() {
    const q = M.run.cur, on = !!(MQ.calcAllowed && MQ.calcAllowed(q));
    if (calcFor !== q) { calcFor = q; calc.clear(); }
    calc.show(on);
    $("qCalcTag").hidden = !on;
  }
  let calcTag = $("qCalcTag");
  if (!calcTag) {
    calcTag = document.createElement("span"); calcTag.className = "map-calc-tag"; calcTag.id = "qCalcTag"; calcTag.hidden = true;
    calcTag.textContent = "Calculator allowed";
    $("qTopic").after(calcTag);
  }
  function showQuestion() {
    const r = M.run, q = r.cur;
    view("runView");
    selected = null; busy = false;
    drawTrack();
    $("qTier").textContent = TIER_INFO[r.tier].name;
    $("qTier").style.setProperty("--c", TIER_INFO[r.tier].color);
    $("qNum").textContent = `Question ${r.i + 1} of ${TOTAL}`;
    $("qStage").textContent = `Stage ${q.stage} of ${STAGES}`;
    wrongStat();
    const tb = T(r.tier);
    $("qBest").textContent = tb.best === null ? "No best yet" : `Your best: ${tb.best}`;
    $("qTopic").textContent = q.label;
    $("qSimilar").hidden = !q.twin;
    $("qPrompt").textContent = q.prompt;
    $("qFig").innerHTML = q.figure || "";
    $("qFig").hidden = !q.figure;
    const box = $("qChoices");
    box.innerHTML = "";
    q.choices.forEach((c, i) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "map-choice";
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false");
      const k = document.createElement("span"); k.className = "map-letter"; k.textContent = LETTERS[i]; k.setAttribute("aria-hidden", "true");
      const t = document.createElement("span"); t.className = "map-choice-text"; t.textContent = c;
      b.append(k, t);
      b.setAttribute("aria-label", `${LETTERS[i]}: ${c}`);
      b.onclick = () => choose(i);
      box.appendChild(b);
    });
    $("qFb").textContent = ""; $("qFb").className = "map-fb";
    $("checkBtn").disabled = true;
    $("checkBtn").hidden = false;
    idkBtn.hidden = false; idkBtn.disabled = false;
    $("explain").hidden = true;
    showExample();
    showCalc();
    // Coming back to a question they already missed: show the explanation again
    if (r.phase === "explain") { calmNote.hidden = true; lockChoices(null); showExplain(); return; }
    shownAt = performance.now();
    if (r.calm) { r.calm = false; r.calmUntil = Date.now() + CALM_WAIT; save(); }
    calmNote.textContent = "Slow down and work it out. Your teacher can see rushed answers.";
    calmNote.hidden = !(r.calmUntil > Date.now());
    tickWaits();
    $("qPrompt").focus();
  }
  // "Wrong attempts: 3 of 5 allowed" while the student can still pass; after that, just the count
  function wrongStat() {
    const r = M.run, el = $("qWrong"), left = PASS - 1 - r.wrong;
    el.textContent = left >= 0 ? `Wrong attempts: ${r.wrong} (pass: ${PASS - 1} or fewer)` : `Wrong attempts: ${r.wrong}`;
    el.classList.toggle("over", left < 0);
    el.title = left >= 0 ? `Finish with ${PASS - 1} or fewer wrong attempts to pass ${TIER_INFO[r.tier].name}.` : "Keep going! Finishing still earns coins and practice.";
  }
  // From the 3rd miss on, the last question's worked example stays above the choices
  function showExample() {
    const ex = M.run.ex;
    exBox.hidden = !ex || M.run.phase !== "ask";
    if (exBox.hidden) return;
    exBox.querySelector(".map-example-q").textContent = ex.prompt;
    const fig = exBox.querySelector(".map-example-fig");
    fig.innerHTML = ex.figure || ""; fig.hidden = !ex.figure;
    const ol = exBox.querySelector("ol"); ol.innerHTML = "";
    for (const s of ex.steps) { const li = document.createElement("li"); li.textContent = s; ol.appendChild(li); }
    const a = exBox.querySelector(".map-answer"); a.textContent = "So the answer was ";
    const b = document.createElement("b"); b.textContent = ex.answer; a.append(b, ".");
  }
  // Countdowns on the buttons: Check after fast guesses, "Try a similar question" after a miss
  const calmLeft = () => (M.run && M.run.phase === "ask" ? Math.max(0, (M.run.calmUntil || 0) - Date.now()) : 0);
  function tickWaits() {
    clearTimeout(waitTimer);
    const r = M.run;
    if (!r || $("runView").hidden) return;
    const calm = calmLeft(), read = r.phase === "explain" ? Math.max(0, readUntil - Date.now()) : 0;
    if (r.phase === "ask") {
      $("checkBtn").textContent = calm ? `Check answer (${Math.ceil(calm / 1000)})` : "Check answer";
      $("checkBtn").disabled = !!calm || selected === null;
      idkBtn.disabled = !!calm;
    } else {
      $("nextBtn").textContent = "Try a similar question" + (read ? ` (${Math.ceil(read / 1000)})` : "");
      const was = $("nextBtn").disabled;
      $("nextBtn").disabled = !!read;
      if (!read && (was || document.activeElement === document.body)) $("nextBtn").focus();
    }
    if (calm || read) waitTimer = setTimeout(tickWaits, 250);
  }
  function choose(i) {
    if (busy || M.run.phase !== "ask") return;
    selected = i;
    [...$("qChoices").children].forEach((b, k) => { b.classList.toggle("sel", k === i); b.setAttribute("aria-checked", String(k === i)); });
    $("checkBtn").disabled = !!calmLeft();
  }
  function lockChoices(picked) {
    const q = M.run.cur;
    [...$("qChoices").children].forEach((b, k) => {
      b.disabled = true;
      if (q.choices[k] === q.answer) b.classList.add("right");
      else if (k === picked) b.classList.add("wrong");
    });
    $("checkBtn").hidden = true;
    idkBtn.hidden = true;
  }

  $("checkBtn").onclick = check;
  function check() {
    if (MML.siteLock.blocked && MML.siteLock.blocked()) return;
    const r = M.run, q = r.cur;
    if (busy || selected === null || r.phase !== "ask" || calmLeft()) return;
    busy = true;
    const ok = q.choices[selected] === q.answer;
    if (ok) {
      const firstTry = r.tries === 0;
      r.fastRow = 0; calmNote.hidden = true;
      [...$("qChoices").children].forEach((b, k) => { b.disabled = true; if (k === selected) b.classList.add("right"); });
      $("checkBtn").hidden = true; idkBtn.hidden = true;
      if (firstTry) { r.first++; r.coins += COINS_FIRST_TRY; prog.coins += COINS_FIRST_TRY; }
      $("qFb").textContent = firstTry ? `Correct! +${COINS_FIRST_TRY} coins` : "You got it! On to the next question.";
      $("qFb").className = "map-fb good";
      finishQuestion(firstTry ? 1 : r.tries >= HELP_AT ? 3 : 2);
      setTimeout(next, firstTry ? 900 : 1400);
    } else {
      miss(selected, false);
      busy = false;
    }
  }
  // "I don't know": see the explanation without guessing. Counts as 1 wrong attempt, like a miss.
  idkBtn.onclick = idk;
  function idk() {
    if (busy || !M.run || M.run.phase !== "ask" || calmLeft()) return;
    miss(null, true);
  }
  function miss(picked, idk) {
    const r = M.run;
    const fast = performance.now() - shownAt < minRead(r.cur);
    r.wrong++; r.tries++; r.idk = idk;
    r.phase = "explain";
    if (fast) noteFast(); else r.fastRow = 0;
    calmNote.hidden = true;
    wrongStat();
    lockChoices(picked);
    save();
    showExplain();
  }
  // A wrong answer faster than the question could be read. 2 in a row: "slow down" and Check waits.
  // 3 within 5 questions: a flag for the teacher (at most one every 10 minutes).
  function noteFast() {
    const r = M.run, now = Date.now();
    r.fast++; r.fastRow++;
    r.fastQs = [...r.fastQs, r.i].slice(-10);
    if (r.fastRow >= FAST_ROW) { r.fastRow = 0; r.calm = true; }
    const n = r.fastQs.filter((i) => i > r.i - FLAG_WITHIN).length;
    const lastFlag = M.flags.length ? M.flags[M.flags.length - 1].at : 0;
    if (n >= FLAG_N && now - lastFlag > FLAG_GAP) M.flags = [...M.flags, { at: now, q: r.i + 1, n, tier: r.tier }].slice(-FLAGS_MAX);
  }
  function showExplain() {
    const r = M.run, q = r.cur, many = r.tries >= HELP_AT;
    $("exTitle").textContent = r.idk ? "No problem. Here's how to solve it" : "Not quite. Here's how to solve it";
    const ol = $("exSteps"); ol.innerHTML = "";
    for (const s of q.steps) { const li = document.createElement("li"); li.textContent = s; ol.appendChild(li); }
    const a = $("exAnswer"); a.textContent = "So the answer is ";
    const b = document.createElement("b"); b.textContent = q.answer; a.append(b, ".");
    $("exNote").textContent = many ? "Read each step, then try a similar question. These steps will stay on screen to help you."
      : "Read each step, then try a similar question with new numbers.";
    $("explain").hidden = false;
    readUntil = Date.now() + READ_WAIT;
    tickWaits();
    $("explain").scrollIntoView({ block: "nearest" });
  }
  $("nextBtn").onclick = afterExplain;
  function afterExplain() {
    const r = M.run;
    if (!r || busy || r.phase !== "explain" || Date.now() < readUntil) return;
    if (r.tries >= HELP_AT) r.ex = { prompt: r.cur.prompt, figure: r.cur.figure || "", steps: r.cur.steps, answer: r.cur.answer };
    r.cur = MQ.twin(r.cur);
    r.phase = "ask"; r.idk = false;
    save();
    showQuestion();
  }

  // mark: 1 = right on the first try, 2 = right after 1-2 misses, 3 = right after 3 or more misses
  // (before Nov 13, 2026, 3 meant "moved on after 3 misses")
  function finishQuestion(mark) {
    const r = M.run, t = r.cur.topic, tp = (r.topics[t] = r.topics[t] || { r: 0, n: 0 });
    tp.n++; if (mark === 1) tp.r++;
    r.marks.push(mark);
    r.i++; r.tries = 0; r.phase = "ask"; r.idk = false; r.ex = null;
    if (r.i >= TOTAL) return finishRun();
    r.cur = makeQuestion(r.i);
    save();
  }
  function next() { if (M.run) showQuestion(); else showEnd(); }

  /* ---------- Finishing a run ---------- */
  let result = null;
  function finishRun() {
    const r = M.run, tb = T(r.tier), prevBest = tb.best, isBest = prevBest === null || r.wrong < prevBest, at = Date.now();
    const passed = r.wrong < PASS, firstPass = passed && !tb.passedAt;
    r.coins += FINISH_BONUS; prog.coins += FINISH_BONUS;
    if (isBest) { tb.best = r.wrong; tb.bestAt = at; }
    tb.finished++;
    tb.history = [...tb.history, { wrong: r.wrong, first: r.first, at, fast: r.fast || 0 }].slice(-PR.MAP_HISTORY_MAX);
    let unlockedNow = null, legendNow = false;
    if (passed) {
      if (firstPass) tb.passedAt = at;
      if (r.tier < TIERS && M.unlocked < r.tier + 1) { M.unlocked = r.tier + 1; unlockedNow = r.tier + 1; }
      if (r.tier === TIERS && !M.legend) {
        M.legend = true; M.legendAt = at; legendNow = true;
        const L = MML.avatar.LEGEND;
        if (L) prog.owned = Array.from(new Set([...prog.owned, ...L.items.map(([c, id]) => c + ":" + id)]));
      }
    }
    M.last = { tier: r.tier, wrong: r.wrong, first: r.first, coins: r.coins, topics: r.topics, isBest, prevBest, passed, unlockedNow, legendNow, at };
    result = M.last;
    M.run = null;
    if (unlockedNow) M.tier = sel = unlockedNow;
    save();
  }
  // review = true when a student opens "View last analysis" from the start screen
  function showEnd(res = result, review = false) {
    view("endView");
    const tier = res.tier || 1, tb = T(tier), info = TIER_INFO[tier];
    $("h-end").textContent = review ? `Your last MAP Practice run (${info.name})` : `${info.name} complete!`;
    drawPass(res, review);
    $("endWhen").textContent = review && res.at ? `Finished ${day(res.at)}` : "";
    $("endWhen").hidden = !$("endWhen").textContent;
    $("againBtn").hidden = review; $("endBack").hidden = !review;
    const next = tier < TIERS && M.unlocked > tier && !review;
    $("nextTierBtn").hidden = !next;
    $("nextTierBtn").textContent = `Start ${TIER_INFO[Math.min(TIERS, tier + 1)].name}`;
    $("againBtn").textContent = res.passed ? `Play ${info.name} again` : `Try ${info.name} again`;
    $("againBtn").className = "btn " + (next ? "btn-ghost" : "btn-primary");
    $("endWrong").textContent = res.wrong;
    $("endWrongLabel").textContent = res.wrong === 1 ? "wrong attempt" : "wrong attempts";
    $("endBest").textContent = res.isBest
      ? (res.prevBest === null ? `That's your first finished ${info.name} run, so it's your best so far!` : `New best on ${info.name}! Your old best was ${res.prevBest}.`)
      : `Your best on ${info.name} is still ${tb.best}. Fewer wrong attempts is better.`;
    $("endBest").className = "map-end-best" + (res.isBest ? " new" : "");
    $("endFirst").textContent = `${res.first} of ${TOTAL}`;
    $("endCoins").textContent = `+${res.coins}`;
    const list = $("endTopics"); list.innerHTML = "";
    // Runs finished before Nov 2026 didn't save the topic breakdown
    $("endTopicsHead").hidden = list.hidden = !res.topics;
    if (!res.topics) {
      $("endTip").textContent = "The topic breakdown wasn't saved for this run. Finish a new run to see it here.";
      (review ? $("endBack") : $("againBtn")).focus();
      return;
    }
    let weakest = null;
    for (const t of MQ.ORDER) {
      const tp = res.topics[t] || { r: 0, n: 0 };
      if (!tp.n) continue;
      const share = tp.r / tp.n;
      if (!weakest || share < weakest.share) weakest = { t, share };
      const li = document.createElement("li");
      const nm = document.createElement("span"); nm.textContent = MQ.LABELS[t];
      const bar = document.createElement("span"); bar.className = "map-bar"; bar.setAttribute("aria-hidden", "true");
      const fill = document.createElement("i"); fill.style.width = Math.round(share * 100) + "%"; bar.appendChild(fill);
      const ct = document.createElement("b"); ct.textContent = `${tp.r} of ${tp.n}`;
      li.append(nm, bar, ct);
      li.setAttribute("aria-label", `${MQ.LABELS[t]}: ${tp.r} of ${tp.n} right on the first try`);
      list.appendChild(li);
    }
    $("endTip").textContent = weakest && weakest.share < 1
      ? `Your trickiest topic this run was ${MQ.LABELS[weakest.t]}. ` + (MML.problems && MML.problems.strands && MML.problems.strands[weakest.t]
        ? "Practicing it in the games will help." : "Read the worked explanations closely when you miss one.")
      : "Every topic right on the first try. Amazing!";
    (review ? $("endBack") : next ? $("nextTierBtn") : $("againBtn")).focus();
  }
  // Passed or not, and what got unlocked
  function drawPass(res, review) {
    const box = $("endPass"), info = TIER_INFO[res.tier || 1];
    box.innerHTML = "";
    box.className = "map-pass " + (res.passed ? "yes" : "no") + (res.legendNow ? " legend" : "");
    const h = document.createElement("p"), p = document.createElement("p");
    h.className = "map-pass-head";
    if (res.passed) {
      h.textContent = res.legendNow ? `🏆 You beat Tier 3!` : `✓ You passed ${info.name}!`;
      p.textContent = res.legendNow ? "You unlocked 4 Hangar items that can't be bought. Show them off in Versus and on the leaderboards!"
        : res.unlockedNow ? `${TIER_INFO[res.unlockedNow].name} is unlocked. ${TIER_INFO[res.unlockedNow].sub}: are you ready?`
        : `You finished with fewer than ${PASS} wrong attempts.`;
    } else {
      h.textContent = `So close! You need ${PASS - 1} or fewer wrong attempts to pass ${info.name}.`;
      p.textContent = review ? "Try again for new questions." : `Read the explanations for the ones you missed, then try ${info.name} again. You'll get new questions.`;
    }
    box.append(h, p);
    if (res.legendNow && MML.avatar.LEGEND) {
      const AV = MML.avatar, L = AV.LEGEND, row = document.createElement("div");
      row.className = "map-pass-items";
      row.append(AV.miniCanvas(Object.assign({}, prog.avatar, L.look), 72, { animate: true }));
      const a = document.createElement("a"); a.href = "hangar.html"; a.className = "btn btn-primary"; a.textContent = "Go to the Hangar";
      row.append(a);
      box.append(row);
    }
    box.hidden = false;
  }

  /* ---------- Progress track: 7 stages of 6 ---------- */
  function drawTrack() {
    const r = M.run, box = $("track");
    box.innerHTML = "";
    for (let s = 0; s < STAGES; s++) {
      const g = document.createElement("div");
      g.className = "map-stage"; g.style.setProperty("--c", STAGE_COLORS[s]);
      for (let k = 0; k < PER_STAGE; k++) {
        const i = s * PER_STAGE + k, pip = document.createElement("span");
        const m = r.marks[i];
        pip.className = "map-pip" + (i === r.i ? " now" : m === 1 ? " first" : m === 2 ? " help" : m === 3 ? " missed" : "");
        g.appendChild(pip);
      }
      box.appendChild(g);
    }
    $("trackText").textContent = `${r.i} of ${TOTAL} done, ${r.first} right on the first try.`;
  }

  /* ---------- Keyboard: 1-4 or A-D picks an answer, Enter checks or continues ---------- */
  addEventListener("keydown", (e) => {
    if ($("runView").hidden || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target && e.target.closest && e.target.closest("#calc")) return; // calculator buttons handle their own keys
    const r = M.run;
    if (!r) return;
    const k = e.key.toLowerCase(), idx = "1234".indexOf(k) >= 0 ? "1234".indexOf(k) : "abcd".indexOf(k);
    if (r.phase === "ask" && idx >= 0 && k.length === 1) { choose(idx); return; }
    if (r.phase === "ask" && e.key === "?") { e.preventDefault(); idk(); return; }
    if (e.key === "Enter" && !e.repeat) {
      const onChoice = e.target && e.target.classList && e.target.classList.contains("map-choice");
      if (e.target && e.target.tagName === "BUTTON" && !onChoice) return; // Check / Next buttons handle Enter themselves
      e.preventDefault();
      if (r.phase === "ask") check(); else afterExplain();
    }
  });

  window.mmlMap = { get map() { return M; } }; // read-only hook for testing
  showStart();
})();
