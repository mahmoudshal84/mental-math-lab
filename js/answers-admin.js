/* Mental Math Lab: Answer Check panel on the admin page
   Builds itself inside #acAdmin once the teacher is logged in (admin.js doesn't need to call it).
   Two tabs, one editor each: Written Practice (30 boxes, 1–30) and Practice Set (26 boxes, a–z).
   Each editor: a lesson label + answer boxes, a math symbol toolbar, live previews, "paste all", and Save. */
(function () {
  const B = MML.backend, F = MML.mathfmt;
  const $ = (id) => document.getElementById(id);
  let started = false;
  const TAB_KEY = "mml-ac-admin-tab";

  // Wait until the teacher is logged in and the admin page is showing
  const t = setInterval(() => {
    const u = B.user && B.user(), view = $("adminView");
    if (u && u.isAdmin && view && !view.hidden && $("acAdmin")) { clearInterval(t); start(); }
  }, 300);

  const LISTS = [
    { set: "written", tab: "Written Practice (1–30)", what: "Written Practice", href: "answers.html", letters: false },
    { set: "practice", tab: "Practice Set (a–z)", what: "Practice Set", href: "answers.html?set=practice", letters: true },
  ];

  function start() {
    if (started) return;
    started = true;
    const box = $("acAdmin");
    if (!B.answers) { box.innerHTML = "<p class='error'>Refresh this page (Ctrl+Shift+R) to load Answer Check.</p>"; return; }
    const lists = B.answers.countOf ? LISTS : LISTS.slice(0, 1); // an old backend.js only knows Written Practice
    box.innerHTML = `<div class="ac-tabs" role="tablist" aria-label="Answer list"></div>`;
    const tabs = box.querySelector(".ac-tabs"), eds = [];
    for (const L of lists) {
      const b = document.createElement("button");
      b.type = "button"; b.className = "ac-tab"; b.setAttribute("role", "tab");
      b.innerHTML = `${L.tab}<span class="ac-tab-dot" title="Unsaved changes" hidden>●</span>`;
      b.onclick = () => show(L.set);
      tabs.appendChild(b);
      const root = document.createElement("div");
      root.className = "ac-editor";
      root.setAttribute("role", "tabpanel");
      box.appendChild(root);
      const ed = editor(root, L, (d) => (b.querySelector(".ac-tab-dot").hidden = !d));
      eds.push({ L, b, root, ed });
    }
    function show(set) {
      for (const e of eds) {
        const on = e.L.set === set;
        e.root.hidden = !on; e.b.classList.toggle("on", on); e.b.setAttribute("aria-selected", on ? "true" : "false");
      }
      try { localStorage.setItem(TAB_KEY, set); } catch (e) { }
    }
    let first = "written"; try { first = localStorage.getItem(TAB_KEY) || first; } catch (e) { }
    show(eds.some((e) => e.L.set === first) ? first : "written");
    if (eds.length < 2) tabs.hidden = true;
    window.addEventListener("beforeunload", (e) => { if (eds.some((x) => x.ed.dirty())) { e.preventDefault(); e.returnValue = ""; } });
  }

  // One editor (one answer list) inside root. onDirty(true/false) is called when unsaved changes appear or go away.
  function editor(root, L, onDirty) {
    const set = L.set, N = B.answers.countOf ? B.answers.countOf(set) : B.answers.count, MAX = B.answers.max;
    const label = (k) => (L.letters ? String.fromCharCode(97 + k) : String(k + 1));
    const q = (r) => root.querySelector(`[data-r="${r}"]`);
    const ex = L.letters ? "a. 3/4&#10;b. 2 1/2&#10;c. x^2&#10;d. 45deg&#10;…" : "1. 3/4&#10;2. 2 1/2&#10;3. x^2&#10;4. 45deg&#10;…";

    root.innerHTML = `
      <div class="ac-top">
        <label class="field" style="max-width:260px">Lesson <input data-r="lesson" maxlength="60" placeholder="Like 47" autocomplete="off"></label>
        <a class="btn btn-ghost" href="${L.href}" target="_blank" rel="noopener" style="margin-bottom:8px">Open the student page ↗</a>
        <p class="note" data-r="saved" style="margin:0 0 14px"></p>
      </div>
      ${L.letters ? `<p class="note" style="margin:0">Students see cards <b>a</b> through the last letter you fill in, so leave the extra boxes empty.</p>` : ""}
      <div class="ac-tools" data-r="tools" aria-label="Math symbols"></div>
      <div class="ac-fields" data-r="fields"></div>
      <details class="ac-paste">
        <summary>Paste all ${L.letters ? "" : N + " "}at once</summary>
        <p class="note">One answer per line, in order. ${L.letters
          ? `Letters at the start are fine (<code>a. 3/4</code>, <code>b) 12</code>); if your list has letters, each answer goes into the box with its letter, and a line without a letter is added to the answer above it.`
          : `Numbers at the start are fine (<code>1. 3/4</code>, <code>2) 12</code>); if your list is numbered, each answer goes into the box with its number, and a line without a number is added to the answer above it (for answers with parts a and b).`}</p>
        <textarea data-r="pasteIn" placeholder="${ex}"></textarea>
        <div class="actions" style="margin-top:8px"><button class="btn btn-ghost" data-r="pasteBtn" type="button">Fill the boxes</button></div>
        <p class="note" data-r="pasteNote" role="status"></p>
      </details>
      <details>
        <summary>Typing shortcuts</summary>
        <p class="note">You can click the buttons above, or type these. The preview under each box shows what students will see.</p>
        <table class="ac-cheat">
          <tr><th>Type</th><th>Students see</th><th>Type</th><th>Students see</th></tr>
          ${[["3/4", "2 3/4"], ["(x+1)/3", "x^2"], ["10^-3", "2^(n+1)"], ["sqrt(49)", "cbrt(8)"], ["0.1[6]", "1.5 x 10^6"], ["x != 5", "x <= 3"], ["y >= 2", "~= 3.14"],
             ["+-4", "3 * 4"], ["12 div 4", "2pi"], ["45deg", "angle ABC"], ["triangle ABC", "seg AB"], ["ray AB", "line AB"], ["AB perp CD", "AB para CD"], ["cong", "a. 5 (Enter) b. 7"]]
            .map((r) => "<tr>" + r.map((c) => `<td><code>${F.esc(c)}</code></td><td>${F.html(c.replace(" (Enter) ", "\n"))}</td>`).join("") + "</tr>").join("")}
        </table>
        <p class="note">A slash between two numbers always makes a fraction. For a plain slash (like mi∕hr), use the <b>∕</b> button.
          Press Enter inside a box to put part of an answer on a new line.</p>
      </details>
      <div class="ac-save-row">
        <button class="btn btn-primary" data-r="save" type="button">Save and show students</button>
        <button class="btn btn-ghost" data-r="clear" type="button">Clear all</button>
        <span class="note" data-r="dirty" role="status"></span>
      </div>
      <p class="error" data-r="err" role="alert"></p>`;

    // ---------- Answer boxes ----------
    const inputs = [], previews = [], fields = [];
    const tgt = document.createElement("span");
    for (let k = 0; k < N; k++) {
      const f = document.createElement("div");
      f.className = "ac-field";
      f.innerHTML = `<b>${label(k)}</b><textarea rows="1" maxlength="${MAX}" aria-label="${L.what} answer ${label(k)}" spellcheck="false" autocomplete="off"></textarea><div class="ac-prev" aria-hidden="true"></div>`;
      q("fields").appendChild(f);
      const ta = f.querySelector("textarea");
      ta.addEventListener("input", () => { preview(k); grow(ta); markDirty(); });
      ta.addEventListener("focus", () => { last = k; tgt.textContent = `Adds to box ${label(k)}`; });
      inputs.push(ta); previews.push(f.querySelector(".ac-prev")); fields.push(f);
    }
    const lessonIn = q("lesson");
    lessonIn.addEventListener("input", markDirty);

    function grow(ta) { ta.style.height = "auto"; ta.style.height = Math.max(40, ta.scrollHeight + 4) + "px"; }
    function preview(k) { previews[k].innerHTML = inputs[k].value.trim() ? F.html(inputs[k].value) : ""; }

    // ---------- Toolbar ----------
    let last = 0;
    const tools = q("tools");
    for (const g of F.TOOLS) {
      const grp = document.createElement("div");
      grp.className = "ac-tg";
      grp.innerHTML = `<span>${g.group}</span>`;
      for (const it of g.items) {
        const b = document.createElement("button");
        b.type = "button";
        b.title = it.title || "";
        b.innerHTML = it.label === "seg AB" || it.label === "ray AB" || it.label === "line AB" ? F.html(it.label).replace(/<\/?span class="mf-line">/g, "") : F.esc(it.label);
        b.addEventListener("mousedown", (e) => e.preventDefault()); // keep the cursor in the answer box
        b.onclick = () => insert(it);
        grp.appendChild(b);
      }
      tools.appendChild(grp);
    }
    tgt.className = "ac-target"; tgt.textContent = "Click a box, then a button";
    tools.appendChild(tgt);

    function insert(it) {
      const ta = document.activeElement === lessonIn ? null : inputs[last];
      if (!ta) return;
      const a = ta.selectionStart, b = ta.selectionEnd, sel = ta.value.slice(a, b);
      let text, caret;
      if (sel && it.wrap) {
        text = it.wrap.replace("$", sel);
        caret = it.wrapAt === -1 ? text.length - 1 : text.length;
      } else {
        text = it.ins;
        caret = it.at != null ? it.at : text.length;
      }
      if ((ta.value.length - (b - a) + text.length) > MAX) return;
      ta.focus();
      ta.setRangeText(text, a, b, "end");
      ta.selectionStart = ta.selectionEnd = a + caret;
      ta.dispatchEvent(new Event("input"));
    }

    // ---------- Saved copy, unsaved changes ----------
    let saved = null, dirty = false, savedMsgUntil = 0;
    const current = () => ({ lesson: lessonIn.value.trim(), items: inputs.map((ta) => ta.value.replace(/\s+$/g, "").replace(/^\s+/g, "")) });
    function markDirty() {
      if (!saved) return;
      const c = current();
      dirty = c.lesson !== saved.lesson || c.items.some((v, k) => v !== saved.items[k]);
      fields.forEach((f, k) => f.classList.toggle("changed", c.items[k] !== saved.items[k]));
      onDirty(dirty);
      if (dirty || Date.now() > savedMsgUntil) q("dirty").textContent = dirty ? "You have changes students can't see yet. Click Save." : "";
    }
    function fill(d) {
      lessonIn.value = d.lesson;
      inputs.forEach((ta, k) => { ta.value = d.items[k]; preview(k); grow(ta); });
    }
    function savedNote(d) {
      const n = d.items.filter(Boolean).length;
      const when = d.changedAt ? new Date(d.changedAt).toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }) : "";
      q("saved").textContent = `Students see ${n} of ${N} ${L.what} answers` + (d.lesson ? ` for ${/^\d+$/.test(d.lesson) ? "Lesson " + d.lesson : d.lesson}` : "") + (when ? `. Last saved ${when}.` : ".");
    }

    B.answers.watch((d, err) => {
      if (err) { q("err").textContent = err.message; return; }
      q("err").textContent = "";
      const first = !saved;
      saved = { lesson: d.lesson, items: d.items };
      if (first || !dirty) fill(d); // don't wipe out what the teacher is typing
      savedNote(d);
      markDirty();
    }, set).catch((e) => (q("err").textContent = e.message));

    async function save() {
      const btn = q("save");
      btn.disabled = true; q("err").textContent = "";
      const c = current();
      try {
        await B.answers.save(c, set);
        saved = c; dirty = false;
        savedNote(Object.assign({ changedAt: Date.now() }, c));
        markDirty();
        q("dirty").textContent = "Saved! Students see the new answers now.";
        savedMsgUntil = Date.now() + 4000;
        setTimeout(() => { if (!dirty) q("dirty").textContent = ""; }, 4000);
      } catch (e) { q("err").textContent = e.message; }
      btn.disabled = false;
    }
    q("save").onclick = save;
    root.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) { e.preventDefault(); save(); }
    });
    q("clear").onclick = () => {
      if (!confirm(`Empty all ${N} ${L.what} boxes and the lesson? Students won't see the change until you click Save.`)) return;
      lessonIn.value = "";
      inputs.forEach((ta, k) => { ta.value = ""; preview(k); grow(ta); });
      markDirty();
    };

    // ---------- Paste all ----------
    q("pasteBtn").onclick = () => {
      const r = parsePaste(q("pasteIn").value, N, L.letters);
      if (!r.count) { q("pasteNote").textContent = "There's nothing to fill in. Paste your answers into the box first."; return; }
      r.values.forEach((v, k) => { if (v != null) { inputs[k].value = v.slice(0, MAX); preview(k); grow(inputs[k]); } });
      markDirty();
      const untouched = r.values.map((v, k) => (v == null ? k + 1 : 0)).filter(Boolean);
      const leftover = untouched.filter((n) => inputs[n - 1].value.trim());
      q("pasteNote").textContent = `Filled ${r.count} box${r.count === 1 ? "" : "es"}.`
        + (L.letters
          ? (leftover.length ? ` ${rangeText(leftover, true)} weren't in your list but still ${leftover.length === 1 ? "has an answer" : "have answers"}. Empty ${leftover.length === 1 ? "it" : "them"} if ${leftover.length === 1 ? "it's" : "they're"} from another lesson.` : "")
          : (untouched.length && untouched.length < N ? ` ${rangeText(untouched)} weren't in your list, so they still have their old answers.` : ""))
        + (r.extra ? ` ${r.extra} extra line${r.extra === 1 ? " was" : "s were"} left out (there are only ${N} boxes).` : "")
        + " Check the previews, then click Save.";
    };
    return { dirty: () => dirty };
  }

  // "1. 3/4" / "2) 12" / "#3: x^2" → numbered; otherwise one answer per line, in order.
  // letters = true (Practice Set): "a. 3/4" / "b) 12" / "(c) x^2" → box a, b, c
  function parsePaste(text, N, letters) {
    const lines = String(text).replace(/\r/g, "").split("\n").map((l) => l.replace(/\t/g, " ").trim());
    const LABEL = letters ? /^\(?\s*([a-zA-Z])\s*[.):]\s+(.*)$/ : /^#?\s*(\d{1,2})\s*[.):]\s+(.*)$/;
    const num = (m) => (letters ? m[1].toLowerCase().charCodeAt(0) - 96 : +m[1]);
    const labeled = lines.filter((l) => LABEL.test(l)).length, nonEmpty = lines.filter(Boolean).length;
    const values = new Array(N).fill(null);
    let count = 0, extra = 0;
    if (labeled && labeled >= nonEmpty / 2) {
      let cur = -1;
      for (const l of lines) {
        if (!l) continue;
        const m = LABEL.exec(l);
        if (m && num(m) >= 1) {
          cur = num(m) - 1;
          if (cur >= N) { extra++; cur = -2; continue; }
          if (values[cur] == null) count++;
          values[cur] = m[2].trim();
        } else if (cur >= 0) values[cur] += "\n" + l;
      }
    } else {
      const list = lines.filter(Boolean);
      list.forEach((l, k) => { if (k < N) { values[k] = l; count++; } else extra++; });
    }
    return { values, count, extra };
  }
  function rangeText(nums, letters) {
    const lab = (n) => (letters ? String.fromCharCode(96 + n) : String(n));
    const parts = [];
    for (let k = 0; k < nums.length; k++) {
      let j = k; while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
      parts.push(j > k ? `${lab(nums[k])}–${lab(nums[j])}` : `${lab(nums[k])}`); k = j;
    }
    return (nums.length === 1 ? "Box " : "Boxes ") + parts.join(", ");
  }
  MML.answersAdmin = { parsePaste };
})();
