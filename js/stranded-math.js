/* Stranded: math moments
   Teacher's rules: math comes "here and there", never during regular fighting, and its difficulty
   follows the student's MAP Practice tier (T1 easier → T3 harder; no MAP data → Tier 1).
   Phase 1 has one: Tinkerbolt's shield lock. The game pauses while the panel is open.
   Questions come from the MAP Practice engine (js/map-questions.js) at the student's tier,
   picked to be quick: early stages, no figure, short, and not a calculator question.
   A miss shows the right answer and the worked steps, then a similar question after a short wait
   (the same idea as MAP Practice, so guessing doesn't pay). */
window.MML = window.MML || {};
(function (MML) {
  const READ_WAIT = 4; // seconds before "Try a similar one" works after a miss

  function pick(tier) {
    const MQ = MML.mapQuestions;
    if (!MQ) return null;
    tier = Math.min(3, Math.max(1, tier || 1));
    let fallback = null;
    for (let i = 0; i < 80; i++) {
      const topic = MQ.ORDER[Math.floor(Math.random() * MQ.ORDER.length)], stage = 1 + Math.floor(Math.random() * 2);
      let q;
      try { q = MQ.generate(topic, stage, undefined, tier); } catch (e) { continue; }
      if (!q || q.figure) continue;
      if (!fallback) fallback = q;
      if (q.prompt.length <= 110 && !MQ.calcAllowed(q)) return q;
    }
    return fallback;
  }
  function twinOf(q) { try { const t = MML.mapQuestions.twin(q); if (t && !t.figure) return t; } catch (e) { } return pick(q.tier); }

  /* The panel. open({ tier, title, sub, onDone(result) }); result = { solved, wrong, closed }.
     Keys: 1-4 or A-D pick, Enter checks or continues, Esc steps away (the lock stays). */
  function open(opts) {
    const S = MML.strandedAudio;
    const box = document.getElementById("mathPanel");
    let q = pick(opts.tier), chosen = -1, phase = "ask", wrong = 0, waitT = null, done = false;
    if (!q) { opts.onDone({ solved: true, wrong: 0, skipped: true }); return () => { }; }
    MML.strandedMath.current = () => q; // for the demo-mode tests (the answer shows on the page after checking anyway)
    const $ = (id) => box.querySelector(id);
    box.innerHTML = `<div class="m-card" role="dialog" aria-modal="true" aria-labelledby="mTitle">
      <div class="m-top"><span class="m-icon" aria-hidden="true"></span><div><h2 id="mTitle"></h2><p class="m-sub"></p></div>
        <span class="m-tier" title="Matches your MAP Practice tier"></span></div>
      <p class="m-topic"></p><p class="m-prompt"></p>
      <div class="m-choices" role="radiogroup"></div>
      <div class="m-explain" hidden><p class="m-verdict"></p><ol class="m-steps"></ol></div>
      <div class="m-actions"><button type="button" class="m-btn m-main"></button><button type="button" class="m-btn m-ghost">Later <kbd>Esc</kbd></button></div>
      <p class="m-keys"><kbd>1</kbd><kbd>2</kbd><kbd>3</kbd><kbd>4</kbd> pick · <kbd>Enter</kbd> check</p></div>`;
    $("#mTitle").textContent = opts.title || "Shield lock";
    $(".m-sub").textContent = opts.sub || "Solve it to open the lock.";
    $(".m-tier").textContent = "Tier " + (q.tier || opts.tier || 1);
    const pic = opts.pic && MML.strandedArt.iconUrl ? MML.strandedArt.iconUrl(opts.pic.kind, opts.pic.id, 56) : null;
    if (pic) $(".m-icon").innerHTML = `<img src="${pic}" alt="" width="44" height="44">`; else $(".m-icon").textContent = "🔒";
    box.hidden = false;
    function render() {
      $(".m-topic").textContent = q.label || "";
      $(".m-prompt").textContent = q.prompt;
      const list = $(".m-choices"); list.innerHTML = "";
      q.choices.forEach((c, i) => {
        const b = document.createElement("button");
        b.type = "button"; b.className = "m-choice"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false");
        b.innerHTML = `<span class="m-key">${i + 1}</span><span class="m-text"></span>`;
        b.querySelector(".m-text").textContent = c;
        b.onclick = () => choose(i);
        list.appendChild(b);
      });
      $(".m-explain").hidden = true; chosen = -1; phase = "ask";
      setMain("✔ Check", true);
    }
    function setMain(text, disabled) { const m = $(".m-main"); m.textContent = text; m.disabled = !!disabled; }
    function choose(i) {
      if (phase !== "ask") return;
      chosen = i; S.sfx("click");
      box.querySelectorAll(".m-choice").forEach((b, j) => { b.classList.toggle("on", j === i); b.setAttribute("aria-checked", j === i ? "true" : "false"); });
      setMain("✔ Check", false);
    }
    function check() {
      if (phase !== "ask" || chosen < 0) return;
      const btns = box.querySelectorAll(".m-choice"), right = q.choices.indexOf(q.answer);
      btns.forEach((b) => (b.disabled = true));
      btns[right].classList.add("right");
      if (chosen === right) {
        phase = "done"; S.sfx("correct");
        $(".m-explain").hidden = false; $(".m-verdict").textContent = opts.yes || "✔ Correct!"; $(".m-steps").innerHTML = "";
        box.querySelector(".m-card").classList.add("solved");
        setMain("▶ Go (Enter)", false);
        waitT = setTimeout(() => finish({ solved: true, wrong }), 1600);
        return;
      }
      wrong++; phase = "explain"; S.sfx("wrong");
      btns[chosen].classList.add("wrong");
      $(".m-explain").hidden = false;
      $(".m-verdict").textContent = "Answer: " + q.answer + ". Here's how:";
      const ol = $(".m-steps"); ol.innerHTML = "";
      for (const s of q.steps || []) { const li = document.createElement("li"); li.textContent = s; ol.appendChild(li); }
      let left = READ_WAIT;
      setMain(`↻ Try another (${left})`, true);
      const tick = () => {
        left--;
        if (left > 0) { setMain(`↻ Try another (${left})`, true); waitT = setTimeout(tick, 1000); }
        else { setMain("↻ Try another (Enter)", false); phase = "next"; }
      };
      waitT = setTimeout(tick, 1000);
    }
    function main() {
      if (phase === "ask") check();
      else if (phase === "next") { q = twinOf(q); render(); }
      else if (phase === "done") finish({ solved: true, wrong });
    }
    function finish(res) {
      if (done) return;
      done = true; clearTimeout(waitT);
      document.removeEventListener("keydown", onKey, true);
      box.hidden = true; box.innerHTML = "";
      opts.onDone(res);
    }
    function onKey(e) {
      e.stopPropagation();
      const k = e.key;
      if (/^[1-4]$/.test(k)) { e.preventDefault(); choose(+k - 1); }
      else if (/^[a-dA-D]$/.test(k)) { e.preventDefault(); choose(k.toLowerCase().charCodeAt(0) - 97); }
      else if (k === "Enter" || k === " ") { e.preventDefault(); if (document.activeElement && document.activeElement.classList.contains("m-ghost")) return; main(); }
      else if (k === "Escape") { e.preventDefault(); if (phase !== "done") finish({ solved: false, wrong, closed: true }); }
      else if (k === "ArrowDown" || k === "ArrowRight") { e.preventDefault(); if (phase === "ask") choose(Math.min(3, chosen + 1)); }
      else if (k === "ArrowUp" || k === "ArrowLeft") { e.preventDefault(); if (phase === "ask") choose(Math.max(0, chosen - 1)); }
    }
    $(".m-main").onclick = main;
    $(".m-ghost").onclick = () => { if (phase !== "done") finish({ solved: false, wrong, closed: true }); };
    document.addEventListener("keydown", onKey, true);
    render();
    return () => finish({ solved: false, wrong, closed: true });
  }

  MML.strandedMath = { pick, open, READ_WAIT, current: () => null };
})(window.MML);
