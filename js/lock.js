/* Mental Math Lab: site lock
   Watches the teacher's settings and covers the page with a message when the
   site (or Arcade, on Arcade pages) is closed, or when the teacher locked the student's grade.
   When the teacher turns on "MAP Practice only", every page except MAP Practice (map: true) is covered.
   When the teacher locks just MAP Practice (mapOpen: false, Dec 2026), only the MAP Practice page is covered.
   The teacher is never locked out.
   Use: MML.siteLock.start(user, { arcade: true/false, versus: true/false, map: true/false, story: true/false, onLock(kind), onSettings(s) })
   story: true = the Stranded page, covered when the teacher locks Stranded (storyOpen: false, Dec 2026).
   MML.siteLock.blocked() returns the kind of lock covering this page (or null), so pages can refuse to start things.
   Dec 2026: the lock screen defends itself. While it's up, the rest of the page can't be clicked (inert), and if
   someone deletes or hides it with browser tools it comes right back; if that keeps failing, the page reloads.
   The database rules are what really stop locked-out work from counting (firestore.rules, database.rules.json). */
window.MML = window.MML || {};
MML.siteLock = {
  current: { open: true, arcadeOpen: true, mapOnly: false, mapOpen: true, message: "" },
  blocked: () => null,
  start(user, hooks = {}) {
    if (!user || user.isAdmin) return;
    const B = MML.backend;
    if (B.people) B.people.heartbeat(user); // keeps the "Online now" dot on the Friends page up to date
    if (MML.invites) MML.invites.start(user); // Versus invites pop up on pages that load js/invites.js
    const closedText = { site: "", arcade: "Your teacher has closed Arcade for now. You can still play levels.", versus: "Your teacher has closed Versus for now. You can still play levels.",
      map: "Your teacher has opened just MAP Practice for now. Everything else will be back later.",
      mapClosed: "Your teacher has closed MAP Practice for now. You can still play the games.",
      story: "Your teacher has closed Stranded for now. Your adventure is saved. You can still play the other games." };
    const titles = { site: "Mental Math Lab is closed right now", arcade: "Arcade is closed right now", versus: "Versus is closed right now", map: "Only MAP Practice is open right now",
      mapClosed: "MAP Practice is closed right now", story: "Stranded is closed right now" };
    let box = null, shownKind = null, watcher = null, timer = null, tries = 0;
    MML.siteLock.blocked = () => shownKind;
    // Keep the lock screen up while the page is locked
    function guard() {
      if (!shownKind || !box) return;
      if (!box.isConnected) document.body.appendChild(box);
      if (box.hidden) box.hidden = false;
      if (box.className !== "overlay lock-screen") box.className = "overlay lock-screen";
      for (const el of document.body.children) if (el !== box && !el.inert) { el.inert = true; el.dataset.lockInert = "1"; }
      const card = box.querySelector(".card"), title = box.querySelector("#lockTitle");
      if (!card || !title || !title.textContent) { location.reload(); return; } // the message was emptied out
      const cs = getComputedStyle(box), cc = getComputedStyle(card);
      if (cs.display === "none" || cs.visibility !== "visible" || +cs.opacity < 0.9 || cs.position !== "fixed" || box.getBoundingClientRect().width < innerWidth * 0.9
        || cc.display === "none" || cc.visibility !== "visible" || +cc.opacity < 0.9) {
        for (const [k, v] of [["display", "flex"], ["visibility", "visible"], ["opacity", "1"], ["position", "fixed"], ["inset", "0"], ["z-index", "2147483647"], ["width", "auto"], ["height", "auto"], ["transform", "none"]]) box.style.setProperty(k, v, "important");
        for (const [k, v] of [["display", "block"], ["visibility", "visible"], ["opacity", "1"]]) card.style.setProperty(k, v, "important");
        if (++tries > 3) location.reload();
      }
    }
    function watchOn() {
      if (watcher) return;
      watcher = new MutationObserver(guard);
      watcher.observe(document.body, { childList: true });
      watcher.observe(document.head, { childList: true, subtree: true, characterData: true });
      watcher.observe(box, { attributes: true, childList: true, subtree: true });
      timer = setInterval(guard, 1000);
    }
    function watchOff() {
      if (watcher) { watcher.disconnect(); watcher = null; }
      clearInterval(timer); timer = null; tries = 0;
      for (const el of document.querySelectorAll("[data-lock-inert]")) { el.inert = false; delete el.dataset.lockInert; }
    }

    function show(kind, s) {
      const note = hooks.onLock ? hooks.onLock(kind) : "";
      if (!box) {
        box = document.createElement("div");
        box.className = "overlay lock-screen";
        box.setAttribute("role", "alertdialog");
        box.setAttribute("aria-labelledby", "lockTitle");
        box.innerHTML = `<div class="card"><div class="lock-icon" id="lockIcon" aria-hidden="true">🔒</div>
          <h1 id="lockTitle"></h1><p id="lockMsg"></p><p class="note" id="lockNote" hidden></p>
          <div class="actions" id="lockActions"></div></div>`;
        document.body.appendChild(box);
      }
      box.querySelector("#lockIcon").textContent = kind === "map" ? "🎯" : "🔒";
      box.querySelector("#lockTitle").textContent = titles[kind];
      box.querySelector("#lockMsg").textContent = kind === "site"
        ? s.message || "Your teacher will open it during class. Check back then!"
        : closedText[kind];
      const n = box.querySelector("#lockNote");
      n.textContent = note || ""; n.hidden = !note;
      const acts = box.querySelector("#lockActions");
      acts.innerHTML = "";
      if (kind === "map") {
        const a = document.createElement("a");
        a.className = "btn btn-primary"; a.href = "map.html"; a.textContent = "Go to MAP Practice";
        acts.appendChild(a);
      }
      if (kind === "site" || kind === "map") {
        const b = document.createElement("button");
        b.type = "button"; b.className = "btn btn-ghost"; b.textContent = "Log out";
        b.onclick = async () => { await B.logout(); location.href = "index.html"; };
        acts.appendChild(b);
      } else {
        const a = document.createElement("a");
        a.className = "btn btn-primary"; a.href = "index.html"; a.textContent = "Back to games";
        acts.appendChild(a);
      }
      box.hidden = false;
      shownKind = kind;
      watchOn(); guard();
    }
    function hide() { shownKind = null; watchOff(); if (box) { box.hidden = true; box.removeAttribute("style"); } }

    B.settings.watch((s) => {
      MML.siteLock.current = s;
      if (hooks.onSettings) hooks.onSettings(s);
      const gradeLocked = (s.lockedGrades || []).includes(+user.profile.grade); // the teacher locked just this student's grade
      const kind = !s.open || gradeLocked ? "site" : s.mapOnly && !hooks.map ? "map" : hooks.map && s.mapOpen === false ? "mapClosed"
        : hooks.arcade && !s.arcadeOpen ? "arcade" : hooks.versus && !s.versusOpen ? "versus" : hooks.story && s.storyOpen === false ? "story" : null;
      if (kind) { if (kind !== shownKind) show(kind, s); else box.querySelector("#lockMsg").textContent = kind === "site" ? s.message || "Your teacher will open it during class. Check back then!" : box.querySelector("#lockMsg").textContent; }
      else hide();
    }).catch(() => { });
  },
};
