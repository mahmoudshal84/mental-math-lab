/* Stranded: sound
   Everything is made with the Web Audio API, so there are no sound files to download.
   Teacher's rule: warm nature ambience (wind, birdsong, water, leaves) plus game sound effects. No music.
   Use: A.unlock() after the first key press or click (browsers block sound before that),
        A.ambience(true/false), A.water(0..1) for the creek, A.sfx("hit"), A.setMuted(bool). */
window.MML = window.MML || {};
(function (MML) {
  const KEY = "mml-stranded-sound";
  let ctx = null, master = null, sfxBus = null, ambBus = null, waterGain = null, windGain = null;
  let muted = false, ambOn = false, birdTimer = null, rustleTimer = null, windTimer = null;
  try { muted = localStorage.getItem(KEY) === "off"; } catch (e) { }

  function noiseBuffer(seconds, pink) {
    const n = Math.floor(ctx.sampleRate * seconds), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < n; i++) {
      const w = Math.random() * 2 - 1;
      if (!pink) { d[i] = w; continue; }
      b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
      d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.18;
    }
    // fade the loop point so it doesn't click
    const f = Math.min(2000, n >> 3);
    for (let i = 0; i < f; i++) { const k = i / f; d[i] *= k; d[n - 1 - i] *= k; }
    return buf;
  }
  let whiteBuf = null, pinkBuf = null;

  function unlock() {
    if (ctx) { if (ctx.state === "suspended") ctx.resume().catch(() => { }); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try { ctx = new AC(); } catch (e) { ctx = null; return; }
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.8; master.connect(ctx.destination);
    // A gentle limiter so lots of hits at once never get harsh
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(comp);
    ambBus = ctx.createGain(); ambBus.gain.value = 0; ambBus.connect(master);
    whiteBuf = noiseBuffer(2, false); pinkBuf = noiseBuffer(4, true);
    startWind(); startWater();
    if (ambOn) ambience(true);
  }

  /* ---------- Ambience ---------- */
  function loopNoise(buf) { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(); return s; }
  function startWind() {
    const src = loopNoise(pinkBuf);
    const lp = ctx.createBiquadFilter(); lp.type = "lowpass"; lp.frequency.value = 420; lp.Q.value = 0.4;
    windGain = ctx.createGain(); windGain.gain.value = 0.22;
    src.connect(lp); lp.connect(windGain); windGain.connect(ambBus);
    // The breeze rises and falls slowly
    const drift = () => {
      if (!ctx) return;
      const t = ctx.currentTime;
      windGain.gain.setTargetAtTime(0.12 + Math.random() * 0.22, t, 1.6);
      lp.frequency.setTargetAtTime(300 + Math.random() * 380, t, 2);
      windTimer = setTimeout(drift, 2500 + Math.random() * 3000);
    };
    drift();
  }
  function startWater() {
    const src = loopNoise(whiteBuf);
    const bp = ctx.createBiquadFilter(); bp.type = "bandpass"; bp.frequency.value = 1700; bp.Q.value = 0.9;
    const wob = ctx.createGain(); wob.gain.value = 0.5;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 3.1; const lfoG = ctx.createGain(); lfoG.gain.value = 0.25;
    lfo.connect(lfoG); lfoG.connect(wob.gain); lfo.start();
    waterGain = ctx.createGain(); waterGain.gain.value = 0;
    src.connect(bp); bp.connect(wob); wob.connect(waterGain); waterGain.connect(ambBus);
  }
  // One little bird: a short phrase of quick sweeping whistles, placed left or right
  function bird() {
    if (!ctx || !ambOn) return;
    const t0 = ctx.currentTime + 0.05, pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
    const g = ctx.createGain(); g.gain.value = 0.05 + Math.random() * 0.05;
    if (pan) { pan.pan.value = Math.random() * 1.6 - 0.8; g.connect(pan); pan.connect(ambBus); } else g.connect(ambBus);
    const kind = Math.floor(Math.random() * 3), notes = 2 + Math.floor(Math.random() * 4), base = 2300 + Math.random() * 1500;
    let t = t0;
    for (let i = 0; i < notes; i++) {
      const o = ctx.createOscillator(), e = ctx.createGain();
      o.type = "sine";
      const len = kind === 0 ? 0.07 : kind === 1 ? 0.13 : 0.05 + Math.random() * 0.08;
      const f1 = base * (kind === 2 ? 0.9 + Math.random() * 0.3 : 1), f2 = f1 * (kind === 1 ? 0.62 : 1.35);
      o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + len);
      e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(1, t + 0.012); e.gain.exponentialRampToValueAtTime(0.001, t + len);
      o.connect(e); e.connect(g); o.start(t); o.stop(t + len + 0.02);
      t += len + 0.04 + Math.random() * 0.07;
    }
  }
  function rustle() {
    if (!ctx || !ambOn) return;
    const s = ctx.createBufferSource(); s.buffer = whiteBuf;
    const hp = ctx.createBiquadFilter(); hp.type = "highpass"; hp.frequency.value = 2500;
    const e = ctx.createGain(), t = ctx.currentTime, d = 0.6 + Math.random() * 0.9;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(0.035, t + d * 0.4); e.gain.linearRampToValueAtTime(0, t + d);
    s.connect(hp); hp.connect(e); e.connect(ambBus); s.start(t, Math.random()); s.stop(t + d + 0.05);
  }
  function ambience(on) {
    ambOn = on;
    if (!ctx) return;
    ambBus.gain.setTargetAtTime(on ? 1 : 0, ctx.currentTime, 0.8);
    clearTimeout(birdTimer); clearTimeout(rustleTimer);
    if (on) {
      const b = () => { bird(); birdTimer = setTimeout(b, 2200 + Math.random() * 6500); };
      const r = () => { rustle(); rustleTimer = setTimeout(r, 4000 + Math.random() * 7000); };
      birdTimer = setTimeout(b, 900); rustleTimer = setTimeout(r, 3000);
    }
  }
  function water(level) { if (ctx && waterGain) waterGain.gain.setTargetAtTime(Math.max(0, Math.min(1, level)) * 0.16, ctx.currentTime, 0.4); }
  // Quieter world while a menu or math panel is open
  function duck(on) { if (ctx) ambBus.gain.setTargetAtTime(ambOn ? (on ? 0.35 : 1) : 0, ctx.currentTime, 0.3); }

  /* ---------- Sound effects ---------- */
  function tone(type, f1, f2, dur, vol, at = 0, attack = 0.005) {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), e = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f1, t);
    if (f2 && f2 !== f1) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(vol, t + attack); e.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(e); e.connect(sfxBus); o.start(t); o.stop(t + dur + 0.03);
  }
  function burst(freq, q, dur, vol, at = 0, type = "bandpass", sweepTo) {
    const t = ctx.currentTime + at, s = ctx.createBufferSource(); s.buffer = whiteBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, t + dur);
    const e = ctx.createGain(); e.gain.setValueAtTime(vol, t); e.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    s.connect(f); f.connect(e); e.connect(sfxBus); s.start(t, Math.random() * 1.5); s.stop(t + dur + 0.03);
  }
  // Notes for chimes (a bright major scale)
  const NOTE = (n) => 523.25 * Math.pow(2, n / 12);
  const chime = (steps, gap, vol, type = "triangle") => steps.forEach((n, i) => { tone(type, NOTE(n), NOTE(n), 0.55, vol, i * gap, 0.004); tone("sine", NOTE(n) * 2, NOTE(n) * 2, 0.3, vol * 0.3, i * gap); });

  const LIB = {
    swing: () => burst(900, 1.2, 0.16, 0.35, 0, "bandpass", 2600),
    swing3: () => { burst(700, 1.1, 0.22, 0.45, 0, "bandpass", 2400); tone("sine", 300, 180, 0.18, 0.12); },
    hit: () => { tone("triangle", 240, 120, 0.12, 0.35); burst(1800, 1.5, 0.07, 0.3); },
    squish: () => { tone("sine", 420, 160, 0.16, 0.35); burst(500, 2, 0.1, 0.2); },
    clank: () => { tone("square", 900, 700, 0.08, 0.08); tone("triangle", 1500, 1300, 0.12, 0.12); },
    pop: () => { tone("sine", 300, 900, 0.12, 0.35); burst(2500, 1, 0.08, 0.2, 0.03); tone("triangle", 1046, 1046, 0.2, 0.08, 0.06); },
    shoot: () => { tone("sine", 1400, 500, 0.12, 0.22); tone("triangle", 2100, 900, 0.08, 0.06); },
    zap: () => { tone("sine", 700, 1500, 0.1, 0.12); },
    dodge: () => burst(400, 0.8, 0.22, 0.35, 0, "bandpass", 1400),
    hurt: () => { tone("triangle", 330, 200, 0.2, 0.3); tone("sine", 220, 150, 0.25, 0.25, 0.03); },
    down: () => { [0, -3, -7].forEach((n, i) => tone("triangle", NOTE(n), NOTE(n) * 0.97, 0.35, 0.2, i * 0.16)); },
    gadget: () => { tone("sine", 160, 60, 0.6, 0.35); tone("sine", 900, 300, 0.5, 0.1); burst(300, 1, 0.5, 0.15, 0, "lowpass", 120); },
    pickup: () => chime([7, 12], 0.06, 0.12),
    heal: () => chime([4, 7, 11], 0.07, 0.1, "sine"),
    // Loot by rarity: more notes and sparkle the rarer it is
    loot0: () => chime([0, 4], 0.07, 0.12),
    loot1: () => chime([0, 4, 7], 0.07, 0.13),
    loot2: () => { chime([0, 4, 7, 12], 0.07, 0.14); burst(6000, 1, 0.5, 0.04, 0.2, "highpass"); },
    loot3: () => { chime([0, 4, 7, 12, 16, 19], 0.06, 0.15); tone("sine", NOTE(24), NOTE(24), 1.1, 0.05, 0.38); burst(7000, 1, 0.9, 0.05, 0.25, "highpass"); },
    crate: () => { tone("triangle", 200, 140, 0.18, 0.3); burst(800, 1, 0.15, 0.2); },
    spawn: () => { tone("sine", 600, 1600, 0.35, 0.08); burst(4000, 2, 0.3, 0.04, 0.05); },
    gate: () => { chime([0, 7, 12], 0.1, 0.1, "sine"); tone("sine", 200, 400, 0.6, 0.06); },
    beacon: () => { chime([0, 4, 7, 11, 14], 0.09, 0.12, "sine"); },
    telegraph: () => tone("sine", 500, 500, 0.25, 0.06),
    slam: () => { tone("sine", 120, 40, 0.5, 0.5); burst(200, 0.7, 0.4, 0.35, 0, "lowpass", 80); },
    orb: () => tone("sine", 800, 600, 0.15, 0.06),
    shieldUp: () => { tone("sine", 300, 900, 0.6, 0.15); tone("triangle", 450, 1350, 0.6, 0.06); },
    shieldHit: () => tone("triangle", 1200, 1100, 0.1, 0.06),
    shieldBreak: () => { burst(3000, 0.8, 0.6, 0.3, 0, "highpass"); chime([12, 7, 4, 0, -5], 0.05, 0.1); },
    correct: () => chime([0, 4, 7, 12], 0.08, 0.14, "sine"),
    wrong: () => { tone("triangle", 330, 330, 0.18, 0.12); tone("triangle", 262, 262, 0.25, 0.12, 0.16); },
    click: () => tone("sine", 900, 900, 0.05, 0.06),
    bossDown: () => { tone("sine", 200, 50, 1.2, 0.4); for (let i = 0; i < 6; i++) burst(1500 + i * 500, 1, 0.3, 0.15, i * 0.12); chime([0, 4, 7, 12, 16, 19, 24], 0.09, 0.12); },
    part: () => { chime([0, 7, 12, 16, 19, 24], 0.1, 0.15, "sine"); tone("sine", NOTE(-12), NOTE(-12), 1.6, 0.08, 0.1, 0.2); },
    engine: () => { tone("sawtooth", 70, 140, 2.4, 0.05, 0, 0.6); burst(300, 0.5, 2.4, 0.12, 0, "lowpass", 900); },
    gust: () => { burst(500, 0.6, 0.35, 0.4, 0, "bandpass", 1800); tone("sine", 300, 600, 0.25, 0.08); },
    frost: () => { chime([12, 16, 19, 24], 0.04, 0.09, "sine"); burst(7000, 1, 0.4, 0.08, 0, "highpass"); },
    combo: () => { chime([0, 7, 12, 19], 0.05, 0.15); tone("square", 520, 1040, 0.18, 0.05); },
    friend: () => { chime([0, 4, 7, 12, 16], 0.08, 0.12, "sine"); },
    revive: () => { chime([0, 5, 9, 12], 0.07, 0.12, "sine"); },
    blink: () => { tone("sine", 1800, 600, 0.18, 0.1); burst(5000, 1.5, 0.15, 0.06); },
    bump: () => { tone("sine", 140, 60, 0.4, 0.45); burst(400, 0.8, 0.5, 0.3, 0, "lowpass", 150); tone("triangle", 1200, 1300, 0.12, 0.05, 0.2); tone("triangle", 1500, 1600, 0.12, 0.04, 0.35); },
  };
  let lastAt = {};
  function sfx(name) {
    if (!ctx || muted || !LIB[name]) return;
    const now = performance.now();
    if (now - (lastAt[name] || 0) < 35) return; // many of the same sound in one frame would just be loud
    lastAt[name] = now;
    try { LIB[name](); } catch (e) { }
  }

  function setMuted(m) {
    muted = !!m;
    try { localStorage.setItem(KEY, muted ? "off" : "on"); } catch (e) { }
    if (ctx) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.05);
  }

  MML.strandedAudio = { unlock, ambience, water, duck, sfx, setMuted, muted: () => muted, ready: () => !!ctx };
})(window.MML);
