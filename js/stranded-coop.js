/* Stranded: co-op teams for up to 4 (Phase 4, Dec 2026)
   Uses the Realtime Database through MML.backend.live (works the same in demo mode).
   A team lives at coop/{CODE} (4 letters, no vowels so codes never spell words):
     host: uid of the explorer whose camp is the lobby and whose game runs the critters
     info: { state: "lobby" | "play", planet, go (launch id), squad, emblem, diff, camp: { the host's camp, shown to visitors }, at }
     p/{uid}: { name, look, colors, x, y, f, m, ... } each explorer writes only their own
     s: the host's world snapshot during a mission (critters, boss, gates, events)
   No chat of any kind (site rule): squads pick a name from word lists and a pixel emblem.
   Bandwidth: the host sends the world about 6 times a second, players send themselves about 8 times a second,
   and only while something changed. Nothing connects until a student opens the Team radio. */
window.MML = window.MML || {};
(function (MML) {
  const LETTERS = "BCDFGHJKLMNPQRSTVWXZ";
  const ADJ = ["Sunny", "Cozy", "Brave", "Starry", "Breezy", "Minty", "Peachy", "Lucky", "Swift", "Bouncy", "Glowy", "Snowy"];
  const NOUN = ["Comets", "Clouds", "Sprouts", "Pebbles", "Rockets", "Petals", "Puffs", "Lanterns", "Waves", "Crystals", "Gears", "Stars"];
  const EMBLEMS = ["⭐", "🌙", "🌼", "🍀", "🔥", "💧", "⚡", "🌈", "🍄", "🐚", "💎", "🪁"];
  const MAX = 4;

  function create(opts) {
    const B = MML.backend.live, user = opts.user;
    const testId = B && MML.backend.demo && (location.search.match(/[?&]coopid=([a-z0-9]+)/i) || [])[1];
    const me = testId ? "t_" + testId : user.uid;
    const myName = testId ? "Tester " + testId.toUpperCase() : (user.profile && user.profile.displayName) || "Explorer";
    let code = null, room = null, isHost = false, unwatch = null, sWatch = null, lastWrite = "", lastSnap = "", writeT = 0, snapT = 0, lastLobby = 0;
    const hooks = opts.hooks || {};

    function makeCode() { let s = ""; for (let i = 0; i < 4; i++) s += LETTERS[Math.floor(Math.random() * LETTERS.length)]; return s; }
    const players = () => Object.entries((room && room.p) || {}).map(([id, v]) => Object.assign({ id }, v)).sort((a, b) => (a.joined || 0) - (b.joined || 0));
    function base() { return { name: myName, look: opts.look(), colors: opts.colors(), joined: Date.now() }; }

    async function watch() {
      if (unwatch) return;
      unwatch = await B.watch("coop/" + code, (v, err) => {
        if (err) { if (hooks.onError) hooks.onError(err); return; }
        const was = room; room = v;
        if (!v || !v.p || !v.p[me]) { // the team ended, or you were removed
          if (code) { const c = code; cleanup(); if (hooks.onEnd) hooks.onEnd(c, was && was.host === me); }
          return;
        }
        if (hooks.onRoom) hooks.onRoom(v);
      });
    }
    function cleanup() {
      if (unwatch) { try { unwatch(); } catch (e) { } unwatch = null; }
      if (sWatch) { try { sWatch(); } catch (e) { } sWatch = null; }
      code = null; room = null; isHost = false; lastWrite = ""; lastSnap = "";
    }

    return {
      ADJ, NOUN, EMBLEMS, MAX, me, myName,
      code: () => code, room: () => room, isHost: () => isHost, players, inTeam: () => !!code,
      // Start a team: your camp becomes the lobby
      async host(info) {
        await B.ready();
        for (let tries = 0; tries < 6; tries++) {
          const c = makeCode();
          const r = await B.txn("coop/" + c, (cur) => (cur ? undefined : { host: me, info: Object.assign({ state: "lobby", at: Date.now() }, info), p: { [me]: base() } }));
          if (r.committed) {
            code = c; isHost = true;
            await B.onLeave("coop/" + c, null); // closing the tab ends the team
            await watch();
            return c;
          }
        }
        throw new Error("Couldn't start a team. Try again.");
      },
      async join(c) {
        c = String(c || "").toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4);
        if (c.length !== 4) throw new Error("Codes have 4 letters.");
        await B.ready();
        const r = await B.get("coop/" + c);
        if (!r || !r.host) throw new Error("No team with that code.");
        const n = Object.keys(r.p || {}).length;
        if (!(r.p && r.p[me]) && n >= MAX) throw new Error("That team is full (4 explorers).");
        if (r.info && r.info.state !== "lobby") throw new Error("That team is on a mission. Try again soon.");
        await B.set("coop/" + c + "/p/" + me, base());
        code = c; isHost = r.host === me;
        await B.onLeave("coop/" + c + "/p/" + me, null);
        await watch();
        return c;
      },
      async leave() {
        if (!code) return;
        const c = code, host = isHost;
        cleanup();
        try {
          if (host) { await B.cancelLeave("coop/" + c); await B.remove("coop/" + c); }
          else { await B.cancelLeave("coop/" + c + "/p/" + me); await B.remove("coop/" + c + "/p/" + me); }
        } catch (e) { }
      },
      async setInfo(obj) { if (code && isHost) await B.update("coop/" + code + "/info", obj); },
      async kick(id) { if (code && isHost && id !== me) await B.remove("coop/" + code + "/p/" + id); },
      // lobby: where you are in the camp (only when it changed, at most 5 times a second)
      lobbyTick(pos) {
        if (!code) return;
        const now = Date.now(); if (now - lastLobby < 200) return;
        const s = JSON.stringify(pos); if (s === lastWrite) return;
        lastLobby = now; lastWrite = s;
        B.update("coop/" + code + "/p/" + me, Object.assign({ look: opts.look(), colors: opts.colors() }, pos)).catch(() => { });
      },
      // mission: your explorer (8 a second) and, for the host, the world (6 a second)
      gameTick(game) {
        if (!code || !game) return;
        const now = Date.now();
        if (now - writeT >= 120) {
          const t = game.netTick(); const s = JSON.stringify(t);
          if (s !== lastWrite) { lastWrite = s; writeT = now; B.update("coop/" + code + "/p/" + me, t).catch(() => { }); }
        }
        if (isHost && now - snapT >= 160) {
          const snap = game.netSnapshot(); const s = JSON.stringify(snap.e) + JSON.stringify(snap.b) + snap.z + snap.g + snap.bl + JSON.stringify(snap.pd) + (snap.ev.length ? snap.ev[snap.ev.length - 1][0] : 0);
          if (s !== lastSnap) { lastSnap = s; snapT = now; B.set("coop/" + code + "/s", snap).catch(() => { }); }
        }
        game.netPlayers(players());
      },
      async watchWorld(cb) {
        if (!code || isHost) return;
        if (sWatch) { try { sWatch(); } catch (e) { } }
        sWatch = await B.watch("coop/" + code + "/s", (v) => cb(v));
      },
      async stopWorld() { if (sWatch) { try { sWatch(); } catch (e) { } sWatch = null; } if (isHost && code) { try { await B.remove("coop/" + code + "/s"); } catch (e) { } } },
      async resetMe() { if (code) { lastWrite = ""; try { await B.set("coop/" + code + "/p/" + me, base()); } catch (e) { } } },
    };
  }
  MML.strandedCoop = { create, ADJ, NOUN, EMBLEMS, MAX };
})(window.MML);
