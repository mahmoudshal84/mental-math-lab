/* Mental Math Lab: MAP Practice questions
   A run is 42 questions from all 8 topics, in 7 stages that get harder (about RIT 225 to 255).
   Since Dec 2026 the mix follows MAP's 4 instructional areas: see COUNTS near the end.
   A question looks like:
   { topic, stage, v, label, prompt, figure, answer, choices: [4], steps: [...] }
   "steps" is the worked explanation shown after a miss. A twin question comes from the
   same generator (same topic, stage, and variant "v") with new numbers. */
window.MML = window.MML || {};
(function (MML) {
  const MINUS = "−";
  const TOTAL = 42, STAGES = 7, PER_STAGE = 6;
  const ORDER = ["facts", "integers", "fdp", "ratios", "exponents", "equations", "geometry", "data"];
  const LABELS = {
    facts: "Quick facts", integers: "Integers", fdp: "Fractions & percents", ratios: "Ratios",
    exponents: "Exponents & roots", equations: "Equations", geometry: "Geometry", data: "Data & probability",
  };

  /* ---------- Small helpers ---------- */
  const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const shuffle = (arr) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const r2 = (n) => Math.round(n * 100) / 100;
  const r4 = (n) => Math.round(n * 10000) / 10000;
  const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  function num(n) {
    n = r4(n);
    if (Object.is(n, -0)) n = 0;
    const a = Math.abs(n), parts = String(a).split(".");
    return (n < 0 ? MINUS : "") + Number(parts[0]).toLocaleString("en-US") + (parts[1] ? "." + parts[1] : "");
  }
  // Money: whole dollars as "$40", or always two decimals with cents = true
  function money(n, cents) {
    n = r2(n);
    const a = Math.abs(n);
    const s = !cents && Number.isInteger(a) ? a.toLocaleString("en-US")
      : a.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    return (n < 0 ? MINUS : "") + "$" + s;
  }
  function frac(n, d) {
    if (d < 0) { n = -n; d = -d; }
    const g = gcd(n, d); n /= g; d /= g;
    return d === 1 ? num(n) : (n < 0 ? MINUS : "") + Math.abs(n) + "/" + d;
  }
  const SUP = { "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹", "-": "⁻" };
  const sup = (n) => String(n).split("").map((c) => SUP[c] || c).join("");
  const par = (n) => (n < 0 ? `(${num(n)})` : num(n));
  const coef = (k, v = "x") => (k === 1 ? v : k === -1 ? MINUS + v : num(k) + v);
  const signed = (k) => (k < 0 ? ` ${MINUS} ${num(-k)}` : ` + ${num(k)}`);
  const units = (n) => `${num(n)} unit${n === 1 ? "" : "s"}`;
  const NAMES = ["Maya", "Leo", "Ava", "Eli", "Zoe", "Noah", "Mia", "Sam", "Jordan", "Kai", "Ruby", "Omar", "Lena", "Diego", "Priya", "Tess"];
  const name = () => pick(NAMES);
  const factors = (n) => { const f = []; for (let i = 1; i <= n; i++) if (n % i === 0) f.push(i); return f.join(", "); };
  const multiples = (a, upTo) => { const m = []; for (let k = a; k <= upTo; k += a) m.push(k); return m.join(", "); };

  // Builds a question. "wrong" is a list of tempting wrong answers, most common mistakes first.
  const Q = (prompt, answer, wrong, steps, extra) => Object.assign({ prompt, answer: String(answer), wrong: wrong.map((w) => (w == null ? null : String(w))), steps, figure: "" }, extra || {});

  /* Reads a choice as a number when it is one: "−$21", "3/4", "25%", "12 square feet" */
  function numeric(s) {
    const t = String(s).replace(/−/g, "-").replace(/,/g, "").trim();
    const m = t.match(/^(-?)\$?(\d+(?:\.\d+)?)(?:\/(\d+))?\s*(?:%|°F|°|[a-z][a-z ]*)?$/i);
    if (!m) return null;
    let v = parseFloat(m[2]);
    if (m[3]) v /= +m[3];
    if (m[1]) v = -v;
    return Math.round(v * 1e6) / 1e6;
  }
  // Nearby numbers in the same format as the answer, used if a question is short on wrong answers
  function neighbors(answer) {
    const m = String(answer).match(/^(−?)(\$?)([\d,]+(?:\.\d+)?)(\s.*|%|°F|°)?$/);
    if (!m) return [];
    const v = (m[1] ? -1 : 1) * parseFloat(m[3].replace(/,/g, "")), dp = (m[3].split(".")[1] || "").length;
    const out = [];
    for (const d of [1, -1, 2, -2, 10, -10]) {
      const x = v + d;
      const body = m[2] ? money(x, dp === 2) : dp ? (x < 0 ? MINUS : "") + Math.abs(x).toLocaleString("en-US", { minimumFractionDigits: dp, maximumFractionDigits: dp }) : num(x);
      out.push(body + (m[4] || ""));
    }
    return out;
  }
  // Picks 3 wrong answers (no repeats, nothing equal to the answer) and puts the 4 choices in order
  function finalize(q) {
    const bad = (s) => !s || /NaN|Infinity|undefined|null/.test(s);
    if (bad(q.answer) || q.steps.some((s) => bad(s)) || /NaN|Infinity|undefined/.test(q.prompt + q.figure)) return null;
    let choices;
    if (q.fixed) {
      choices = q.fixed.slice();
      if (new Set(choices).size !== choices.length || !choices.includes(q.answer) || choices.some(bad)) return null; // try new numbers
    } else {
      const ansV = numeric(q.answer), seenV = new Set(ansV === null ? [] : [ansV]), picked = [];
      const long = (x) => /\d\.\d{4}/.test(x), ansLong = long(q.answer);
      const take = (w) => {
        if (picked.length === 3 || bad(w) || w === q.answer || picked.includes(w) || (long(w) && !ansLong)) return;
        const v = numeric(w);
        if (v !== null) { if (seenV.has(v)) return; seenV.add(v); }
        picked.push(w);
      };
      q.wrong.forEach(take);
      if (picked.length < 3 && q.fill !== false) neighbors(q.answer).forEach(take);
      if (picked.length < 3) return null;
      choices = [q.answer, ...picked];
      const vals = choices.map(numeric);
      if (vals.every((v) => v !== null)) choices.sort((a, b) => numeric(a) - numeric(b));
      else choices = shuffle(choices);
    }
    delete q.wrong; delete q.fixed; delete q.fill;
    q.choices = choices;
    return q;
  }

  /* ---------- Figures (SVG) ---------- */
  const INK = "#151a45", FILL = "#dfe4ff", BLUE = "#2438d0", PINK = "#ff4f8b", GRID = "#c9cef0";
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
  const txt = (x, y, s, o = {}) => `<text x="${r2(x)}" y="${r2(y)}" font-size="${o.size || 17}" font-weight="${o.w || 600}" text-anchor="${o.a || "middle"}" dominant-baseline="middle" fill="${o.fill || INK}">${esc(s)}</text>`;
  const line = (x1, y1, x2, y2, o = {}) => `<line x1="${r2(x1)}" y1="${r2(y1)}" x2="${r2(x2)}" y2="${r2(y2)}" stroke="${o.c || INK}" stroke-width="${o.w || 3}"${o.dash ? ` stroke-dasharray="${o.dash}"` : ""} stroke-linecap="round"/>`;
  const poly = (pts, o = {}) => `<polygon points="${pts.map((p) => r2(p[0]) + "," + r2(p[1])).join(" ")}" fill="${o.fill || FILL}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  const svg = (w, h, body, label) => `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}" xmlns="http://www.w3.org/2000/svg" font-family="Lexend, system-ui, sans-serif">${body}</svg>`;
  const rightMark = (x, y, dx, dy, s = 14) => `<polyline points="${x + dx * s},${y} ${x + dx * s},${y + dy * s} ${x},${y + dy * s}" fill="none" stroke="${INK}" stroke-width="2"/>`;

  function figRect(L, W, u) {
    const s = Math.min(240 / L, 140 / W), w = L * s, h = W * s, x = (360 - w) / 2, y = (210 - h) / 2;
    return svg(360, 240, `<rect x="${r2(x)}" y="${r2(y)}" width="${r2(w)}" height="${r2(h)}" fill="${FILL}" stroke="${INK}" stroke-width="3"/>` +
      txt(180, y + h + 22, `${L} ${u}`) + txt(x - 10, y + h / 2, `${W} ${u}`, { a: "end" }),
      `A rectangle ${L} ${u} long and ${W} ${u} wide`);
  }
  function figTriangle(b, h, u) {
    const ax = 50 + 260 * (0.3 + Math.random() * 0.4), hp = Math.max(70, Math.min(150, (260 * h) / b)), ay = 190 - hp;
    return svg(360, 230, poly([[50, 190], [310, 190], [ax, ay]]) + line(ax, ay, ax, 190, { w: 2, dash: "6 5", c: BLUE }) +
      rightMark(ax, 190, 1, -1, 12) + txt(180, 214, `${b} ${u}`) + txt(ax + 10, (ay + 190) / 2, `${h} ${u}`, { a: "start", fill: BLUE }),
      `A triangle with a base of ${b} ${u} and a height of ${h} ${u}`);
  }
  function figL(W, H, w, h, u) {
    const s = Math.min(250 / W, 160 / H), x0 = (380 - W * s) / 2, y0 = 44, X = (v) => x0 + v * s, Y = (v) => y0 + v * s;
    const pts = [[X(0), Y(0)], [X(W - w), Y(0)], [X(W - w), Y(h)], [X(W), Y(h)], [X(W), Y(H)], [X(0), Y(H)]];
    return svg(380, 250, poly(pts) + txt(X((W - w) / 2), Y(0) - 16, `${W - w} ${u}`) + txt(X(0) - 10, Y(H / 2), `${H} ${u}`, { a: "end" }) +
      txt(X(W / 2), Y(H) + 20, `${W} ${u}`) + txt(X(W) + 10, Y((h + H) / 2), `${H - h} ${u}`, { a: "start" }),
      `An L-shaped figure. Bottom ${W} ${u}, left side ${H} ${u}, top ${W - w} ${u}, right side ${H - h} ${u}`);
  }
  function figPrism(l, w, h, u, lab) {
    const [ls, ws, hs] = lab || [l, w, h];
    const fw = Math.min(190, 70 + l * 11), fh = Math.min(120, 40 + h * 8), d = Math.min(64, 22 + w * 6);
    const x = 50, yb = 220, yt = yb - fh, dx = d, dy = -d * 0.62;
    const front = [[x, yt], [x + fw, yt], [x + fw, yb], [x, yb]];
    const top = [[x, yt], [x + dx, yt + dy], [x + fw + dx, yt + dy], [x + fw, yt]];
    const side = [[x + fw, yt], [x + fw + dx, yt + dy], [x + fw + dx, yb + dy], [x + fw, yb]];
    return svg(380, 250, poly(top, { fill: "#eef0ff" }) + poly(side, { fill: "#c7cefa" }) + poly(front) +
      txt(x + fw / 2, yb + 18, `${ls} ${u}`) + txt(x - 10, (yt + yb) / 2, `${hs} ${u}`, { a: "end" }) +
      txt(x + fw + dx / 2 + 12, yb + dy / 2 + 6, `${ws} ${u}`, { a: "start" }),
      `A rectangular prism ${ls} ${u} long, ${ws} ${u} wide, and ${hs} ${u} tall`);
  }
  function figCircle(kind, val, u) {
    const seg = kind === "r" ? line(150, 120, 240, 120) : line(60, 120, 240, 120);
    return svg(300, 240, `<circle cx="150" cy="120" r="90" fill="${FILL}" stroke="${INK}" stroke-width="3"/>` + seg +
      `<circle cx="150" cy="120" r="4" fill="${INK}"/>` + txt(kind === "r" ? 195 : 150, 104, `${val} ${u}`),
      `A circle with a ${kind === "r" ? "radius" : "diameter"} of ${val} ${u}`);
  }
  function figRight(a, b, la, lb, lc) {
    const s = Math.min(230 / a, 150 / b), w = a * s, h = b * s, x = 80, y = 200;
    return svg(360, 240, poly([[x, y], [x + w, y], [x, y - h]]) + rightMark(x, y, 1, -1) +
      txt(x + w / 2, y + 22, la) + txt(x - 12, y - h / 2, lb, { a: "end" }) + txt(x + w / 2 + 14, y - h / 2 - 12, lc, { a: "start" }),
      `A right triangle. Bottom leg ${la}, side leg ${lb}, hypotenuse ${lc}`);
  }
  function figTriAngles(A, B, la, lb, lc) {
    const rad = (d) => (d * Math.PI) / 180, C = 180 - A - B, L = Math.sin(rad(B)) / Math.sin(rad(C));
    const P = [[0, 0], [1, 0], [L * Math.cos(rad(A)), L * Math.sin(rad(A))]];
    const xs = P.map((p) => p[0]), ys = P.map((p) => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), maxY = Math.max(...ys);
    const s = Math.min(280 / (maxX - minX), 160 / maxY);
    const pts = P.map((p) => [40 + (p[0] - minX) * s, 200 - p[1] * s]);
    const cx = (pts[0][0] + pts[1][0] + pts[2][0]) / 3, cy = (pts[0][1] + pts[1][1] + pts[2][1]) / 3;
    // Narrow angles push their label further inside, so it doesn't sit on an edge
    const lab = (p, t, ang) => { const dx = cx - p[0], dy = cy - p[1], d = Math.hypot(dx, dy) || 1, k = Math.min(d * 0.62, Math.max(30, 21 / Math.sin(rad(ang) / 2))); return txt(p[0] + (dx / d) * k, p[1] + (dy / d) * k, t, { size: 16 }); };
    return svg(360, 230, poly(pts) + lab(pts[0], la, A) + lab(pts[1], lb, B) + lab(pts[2], lc, C), `A triangle with angles ${la}, ${lb}, and ${lc}`);
  }
  function figLine(a) {
    const O = [180, 170], rad = (d) => (d * Math.PI) / 180, pt = (deg, r) => [O[0] + r * Math.cos(rad(deg)), O[1] - r * Math.sin(rad(deg))];
    const end = pt(a, 140), arc = (from, to, r, c) => { const p1 = pt(from, r), p2 = pt(to, r); return `<path d="M${r2(p1[0])},${r2(p1[1])} A${r},${r} 0 0 0 ${r2(p2[0])},${r2(p2[1])}" fill="none" stroke="${c}" stroke-width="2.5"/>`; };
    const la = pt(a / 2, 62), lx = pt((a + 180) / 2, 62);
    return svg(360, 200, line(30, 170, 330, 170) + line(O[0], O[1], end[0], end[1]) + arc(0, a, 32, BLUE) + arc(a, 180, 40, PINK) +
      `<circle cx="180" cy="170" r="4" fill="${INK}"/>` + txt(la[0], la[1], `${a}°`, { fill: BLUE }) + txt(lx[0], lx[1], "x", { fill: PINK }),
      `A straight line with a ray from it. One angle is ${a} degrees and the other angle is x`);
  }
  function figGrid(points) {
    const c = 24, o = 170, X = (v) => o + v * c, Y = (v) => o - v * c;
    let g = "";
    for (let i = -6; i <= 6; i++) g += line(X(i), Y(-6), X(i), Y(6), { c: GRID, w: 1 }) + line(X(-6), Y(i), X(6), Y(i), { c: GRID, w: 1 });
    g += line(X(-6.6), o, X(6.6), o, { w: 2 }) + line(o, Y(-6.6), o, Y(6.6), { w: 2 });
    for (const v of [-6, -4, -2, 2, 4, 6]) g += txt(X(v), o + 14, num(v), { size: 11, w: 400 }) + txt(o - 8, Y(v), num(v), { size: 11, w: 400, a: "end" });
    g += txt(X(6.6) + 4, o - 10, "x", { size: 14, a: "start" }) + txt(o + 10, Y(6.6), "y", { size: 14, a: "start" });
    for (const p of points) {
      g += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="6" fill="${PINK}" stroke="${INK}" stroke-width="2"/>`;
      g += txt(X(p.x) + (p.x >= 0 ? 10 : -10), Y(p.y) - 12, p.label, { size: 15, a: p.x >= 0 ? "start" : "end", w: 700 });
    }
    return svg(340, 340, g, "A coordinate grid with " + points.map((p) => `point ${p.label} at (${num(p.x)}, ${num(p.y)})`).join(" and "));
  }
  function figBar(title, cats, vals, step) {
    const top = Math.ceil(Math.max(...vals) / (step * 2)) * step * 2, x0 = 64, x1 = 384, y0 = 214, y1 = 44, Y = (v) => y0 - ((y0 - y1) * v) / top;
    let g = txt(224, 18, title, { size: 16, w: 700 });
    for (let v = 0; v <= top; v += step) g += line(x0, Y(v), x1, Y(v), { c: GRID, w: 1 }) + txt(x0 - 8, Y(v), String(v), { size: 12, w: 400, a: "end" });
    const bw = (x1 - x0) / cats.length;
    cats.forEach((c, i) => {
      const bx = x0 + i * bw + bw * 0.18, w = bw * 0.64;
      g += `<rect x="${r2(bx)}" y="${r2(Y(vals[i]))}" width="${r2(w)}" height="${r2(y0 - Y(vals[i]))}" fill="${i % 2 ? BLUE : PINK}" stroke="${INK}" stroke-width="2"/>`;
      g += txt(bx + w / 2, y0 + 16, c, { size: 13 });
    });
    g += line(x0, y0, x1, y0, { w: 2 }) + line(x0, y0, x0, y1 - 6, { w: 2 });
    g += `<text x="16" y="${(y0 + y1) / 2}" font-size="13" font-weight="600" fill="${INK}" text-anchor="middle" transform="rotate(-90 16 ${(y0 + y1) / 2})">Number of students</text>`;
    return svg(400, 250, g, `Bar graph: ${title}. ` + cats.map((c, i) => `${c} ${vals[i]}`).join(", "));
  }
  function figDot(counts, title) {
    const X = (v) => 50 + v * 50;
    let g = line(30, 170, 370, 170, { w: 2 });
    counts.forEach((n, v) => {
      g += line(X(v), 164, X(v), 176, { w: 2 }) + txt(X(v), 190, String(v), { size: 14 });
      for (let k = 0; k < n; k++) g += `<circle cx="${X(v)}" cy="${150 - k * 21}" r="8" fill="${BLUE}" stroke="${INK}" stroke-width="1.5"/>`;
    });
    g += txt(200, 214, title, { size: 14, w: 400 });
    return svg(400, 226, g, `Dot plot of ${title.toLowerCase()}: ` + counts.map((n, v) => `${n} at ${v}`).join(", "));
  }
  function figBox(f, lo, hi, step, title) {
    const X = (v) => 34 + ((v - lo) * 352) / (hi - lo);
    let g = line(X(lo) - 6, 130, X(hi) + 6, 130, { w: 2 });
    for (let v = lo; v <= hi; v += step) g += line(X(v), 124, X(v), 136, { w: 2 }) + txt(X(v), 150, String(v), { size: 12, w: 400 });
    g += line(X(f[0]), 78, X(f[1]), 78) + line(X(f[3]), 78, X(f[4]), 78);
    g += line(X(f[0]), 64, X(f[0]), 92) + line(X(f[4]), 64, X(f[4]), 92);
    g += `<rect x="${r2(X(f[1]))}" y="52" width="${r2(X(f[3]) - X(f[1]))}" height="52" fill="${FILL}" stroke="${INK}" stroke-width="3"/>`;
    g += line(X(f[2]), 52, X(f[2]), 104, { c: PINK, w: 4 });
    g += txt(210, 20, title, { size: 15, w: 700 });
    return svg(420, 170, g, `Box plot of ${title.toLowerCase()}: minimum ${f[0]}, first quartile ${f[1]}, median ${f[2]}, third quartile ${f[3]}, maximum ${f[4]}`);
  }
  const SPIN = { red: "#ff5a5f", blue: "#3f7bff", green: "#2ecc71", yellow: "#ffd23f" };
  function figSpinner(sections) {
    const c = 130, R = 100, n = sections.length;
    let g = "";
    sections.forEach((col, i) => {
      const a0 = (i / n) * 2 * Math.PI - Math.PI / 2, a1 = ((i + 1) / n) * 2 * Math.PI - Math.PI / 2, am = (a0 + a1) / 2;
      g += `<path d="M${c},${c} L${r2(c + R * Math.cos(a0))},${r2(c + R * Math.sin(a0))} A${R},${R} 0 0 1 ${r2(c + R * Math.cos(a1))},${r2(c + R * Math.sin(a1))} Z" fill="${SPIN[col]}" stroke="${INK}" stroke-width="2.5"/>`;
      g += txt(c + 66 * Math.cos(am), c + 66 * Math.sin(am), col[0].toUpperCase(), { size: 16, w: 700 });
    });
    g += line(c, c, c + 48, c - 48, { w: 4 }) + `<circle cx="${c}" cy="${c}" r="7" fill="${INK}"/>`;
    return svg(260, 260, g, "A spinner with 8 equal sections: " + sections.join(", "));
  }
  function table(rows) {
    return `<table class="map-table">${rows.map((r) => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map((c) => `<td${c === "?" ? ' class="q"' : ""}>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`;
  }
  /* ---------- Figures added Dec 2026 ---------- */
  const pt2 = (O, deg, r) => [O[0] + r * Math.cos((deg * Math.PI) / 180), O[1] - r * Math.sin((deg * Math.PI) / 180)];
  // Where an angle's label goes: narrow angles push it further out so it doesn't sit on a line
  const angLab = (O, from, size, s, o = {}) => { const p = pt2(O, from + size / 2, Math.min(64, Math.max(28, 17 / Math.sin(((size / 2) * Math.PI) / 180)))); return txt(p[0], p[1], s, o); };

  function figTrap(b1, b2, h, u) {
    const s = Math.min(270 / b1, 130 / h), W = b1 * s, w = b2 * s, H = h * s, x0 = (380 - W) / 2, yb = 190, yt = yb - H;
    const off = (W - w) * (0.25 + Math.random() * 0.5), xt = x0 + off;
    return svg(380, 240, poly([[x0, yb], [x0 + W, yb], [xt + w, yt], [xt, yt]]) + line(xt, yt, xt, yb, { w: 2, dash: "6 5", c: BLUE }) + rightMark(xt, yb, 1, -1, 12) +
      txt(xt + w / 2, yt - 16, `${b2} ${u}`) + txt(x0 + W / 2, yb + 22, `${b1} ${u}`) + txt(xt + 10, (yt + yb) / 2, `${h} ${u}`, { a: "start", fill: BLUE }),
      `A trapezoid with bases ${b2} ${u} and ${b1} ${u} and a height of ${h} ${u}`);
  }
  // Two lines that cross. One angle is a°, x is the vertical angle (vert = true) or the one next to it.
  function figX(a, vert) {
    const O = [190, 120], R = 150, ends = (d) => [pt2(O, d, R), pt2(O, d + 180, R)];
    const [p, q] = ends(0), [r, s] = ends(a);
    return svg(380, 240, line(p[0], p[1], q[0], q[1]) + line(r[0], r[1], s[0], s[1]) + `<circle cx="${O[0]}" cy="${O[1]}" r="4" fill="${INK}"/>` +
      angLab(O, 0, a, `${a}°`, { fill: BLUE }) + (vert ? angLab(O, 180, a, "x", { fill: PINK }) : angLab(O, a, 180 - a, "x", { fill: PINK })),
      `Two lines cross. One angle is ${a} degrees. Angle x is ${vert ? "across from it" : "next to it"}.`);
  }
  // Parallel lines m and n cut by a transversal that makes angle phi with them.
  // Positions at each crossing: 0 = upper right, 1 = upper left, 2 = lower left, 3 = lower right.
  const PAR_FROM = (phi) => [[0, phi], [phi, 180 - phi], [180, phi], [180 + phi, 180 - phi]];
  function figParallel(phi, pos1, pos2, la) {
    const dx = 100 / Math.tan((phi * Math.PI) / 180), P1 = [190 + dx / 2, 70], P2 = [190 - dx / 2, 170];
    const ext = (P, d) => pt2(P, d, 70), t1 = ext(P1, phi), t2 = ext(P2, phi + 180);
    const chev = (y) => `<polyline points="64,${y - 7} 74,${y} 64,${y + 7}" fill="none" stroke="${INK}" stroke-width="2.5"/>`;
    const lab = (P, pos, s, c) => { const [f, sz] = PAR_FROM(phi)[pos]; return angLab(P, f, sz, s, { fill: c }); };
    return svg(380, 240, line(20, 70, 360, 70) + line(20, 170, 360, 170) + chev(70) + chev(170) + line(t1[0], t1[1], t2[0], t2[1]) +
      txt(350, 56, "m", { size: 15, a: "end" }) + txt(350, 156, "n", { size: 15, a: "end" }) + lab(P1, pos1, la, BLUE) + lab(P2, pos2, "x", PINK),
      `Parallel lines m and n are crossed by another line. One angle is ${la}. Angle x is at the other crossing.`);
  }
  // Triangle with its base extended to the right. Interior angles A (left) and B (top) are labeled; x is the outside angle.
  function figExt(A, B) {
    const rad = (d) => (d * Math.PI) / 180, C = 180 - A - B, L = Math.sin(rad(C)) / Math.sin(rad(B));
    const P = [[0, 0], [1, 0], [L * Math.cos(rad(A)), L * Math.sin(rad(A))]];
    const maxX = Math.max(1, P[2][0]), minX = Math.min(0, P[2][0]), s = Math.min(220 / (maxX - minX), 150 / P[2][1]);
    const pts = P.map((p) => [40 + (p[0] - minX) * s, 196 - p[1] * s]);
    return svg(380, 230, poly(pts) + line(pts[1][0], pts[1][1], pts[1][0] + 90, pts[1][1]) +
      angLab(pts[0], 0, A, `${A}°`, { fill: BLUE, size: 16 }) + angLab(pts[2], 180 + A, B, `${B}°`, { fill: BLUE, size: 16 }) + angLab(pts[1], 0, 180 - C, "x", { fill: PINK }),
      `A triangle with angles of ${A} and ${B} degrees. One side is extended to make an outside angle x at the third corner.`);
  }
  function figCyl(lab, hl, kind) {
    const cx = 160, top = 56, bot = 196, rx = 88, ry = 22;
    const seg = kind === "d" ? line(cx - rx, top, cx + rx, top, { w: 2.5 }) : line(cx, top, cx + rx, top, { w: 2.5 });
    return svg(340, 240, `<path d="M${cx - rx},${top} L${cx - rx},${bot} A${rx},${ry} 0 0 0 ${cx + rx},${bot} L${cx + rx},${top}" fill="${FILL}" stroke="${INK}" stroke-width="3"/>` +
      `<path d="M${cx - rx},${bot} A${rx},${ry} 0 0 1 ${cx + rx},${bot}" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="6 5"/>` +
      `<ellipse cx="${cx}" cy="${top}" rx="${rx}" ry="${ry}" fill="#eef0ff" stroke="${INK}" stroke-width="3"/>` + seg + `<circle cx="${cx}" cy="${top}" r="3.5" fill="${INK}"/>` +
      txt(kind === "d" ? cx : cx + rx / 2, top - 12, lab, { size: 16 }) + txt(cx + rx + 10, (top + bot) / 2, hl, { a: "start" }),
      `A cylinder with a ${kind === "d" ? "diameter" : "radius"} of ${lab} and a height of ${hl}`);
  }
  function figCone(rl, hl) {
    const cx = 160, ap = 30, bot = 196, rx = 90, ry = 22;
    return svg(340, 240, `<path d="M${cx - rx},${bot} L${cx},${ap} L${cx + rx},${bot} A${rx},${ry} 0 0 1 ${cx - rx},${bot}" fill="${FILL}" stroke="${INK}" stroke-width="3"/>` +
      `<path d="M${cx - rx},${bot} A${rx},${ry} 0 0 1 ${cx + rx},${bot}" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="6 5"/>` +
      line(cx, ap, cx, bot, { w: 2, dash: "6 5", c: BLUE }) + line(cx, bot, cx + rx, bot, { w: 2.5 }) + rightMark(cx, bot, 1, -1, 11) +
      txt(cx + rx / 2, bot - 13, rl, { size: 16 }) + txt(cx - 10, (ap + bot) / 2 + 10, hl, { a: "end", fill: BLUE }),
      `A cone with a radius of ${rl} and a height of ${hl}`);
  }
  function figSphere(rl) {
    return svg(320, 230, `<circle cx="150" cy="115" r="95" fill="${FILL}" stroke="${INK}" stroke-width="3"/>` +
      `<path d="M55,115 A95,24 0 0 0 245,115" fill="none" stroke="${INK}" stroke-width="2"/><path d="M55,115 A95,24 0 0 1 245,115" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="6 5"/>` +
      line(150, 115, 245, 115, { w: 2.5 }) + `<circle cx="150" cy="115" r="4" fill="${INK}"/>` + txt(253, 115, rl, { size: 16, a: "start" }), `A sphere with a radius of ${rl}`);
  }
  // First-quadrant graph of a line through the origin, with one labeled point
  function figQ1(xmax, xstep, ymax, ystep, k, p, xl, yl) {
    const x0 = 70, x1 = 380, y0 = 230, y1 = 30, X = (v) => x0 + ((x1 - x0) * v) / xmax, Y = (v) => y0 - ((y0 - y1) * v) / ymax;
    let g = "";
    for (let v = 0; v <= xmax + 1e-9; v += xstep) g += line(X(v), y0, X(v), y1, { c: GRID, w: 1 }) + txt(X(v), y0 + 14, num(v), { size: 11, w: 400 });
    for (let v = 0; v <= ymax + 1e-9; v += ystep) g += line(x0, Y(v), x1, Y(v), { c: GRID, w: 1 }) + txt(x0 - 7, Y(v), num(v), { size: 11, w: 400, a: "end" });
    g += line(x0, y0, x1 + 6, y0, { w: 2 }) + line(x0, y0, x0, y1 - 6, { w: 2 });
    const xe = Math.min(xmax, ymax / k);
    g += line(X(0), Y(0), X(xe), Y(k * xe), { c: BLUE, w: 3.5 }) + `<circle cx="${r2(X(p[0]))}" cy="${r2(Y(p[1]))}" r="6" fill="${PINK}" stroke="${INK}" stroke-width="2"/>`;
    g += txt(X(p[0]) + 10, Y(p[1]) + 14, `(${num(p[0])}, ${num(p[1])})`, { size: 14, a: "start", w: 700 });
    g += txt((x0 + x1) / 2, y0 + 32, xl, { size: 13 }) + `<text x="18" y="${(y0 + y1) / 2}" font-size="13" font-weight="600" fill="${INK}" text-anchor="middle" transform="rotate(-90 18 ${(y0 + y1) / 2})">${esc(yl)}</text>`;
    return svg(400, 270, g, `A graph of a straight line through the origin and the point (${num(p[0])}, ${num(p[1])}). x-axis: ${xl}. y-axis: ${yl}.`);
  }
  // Coordinate grid (−6 to 6) with a line drawn through two points
  function figGridLine(p1, p2) {
    const c = 24, o = 170, X = (v) => o + v * c, Y = (v) => o - v * c;
    let g = "";
    for (let i = -6; i <= 6; i++) g += line(X(i), Y(-6), X(i), Y(6), { c: GRID, w: 1 }) + line(X(-6), Y(i), X(6), Y(i), { c: GRID, w: 1 });
    g += line(X(-6.6), o, X(6.6), o, { w: 2 }) + line(o, Y(-6.6), o, Y(6.6), { w: 2 });
    for (const v of [-6, -4, -2, 2, 4, 6]) g += txt(X(v), o + 14, num(v), { size: 11, w: 400 }) + txt(o - 8, Y(v), num(v), { size: 11, w: 400, a: "end" });
    g += txt(X(6.6) + 4, o - 10, "x", { size: 14, a: "start" }) + txt(o + 10, Y(6.6), "y", { size: 14, a: "start" });
    // Clip the line to the grid
    const dx = p2.x - p1.x, dy = p2.y - p1.y;
    let lo = -Infinity, hi = Infinity;
    for (const [p, d] of [[p1.x, dx], [p1.y, dy]]) {
      if (!d) continue;
      const a = (-6.3 - p) / d, b = (6.3 - p) / d;
      lo = Math.max(lo, Math.min(a, b)); hi = Math.min(hi, Math.max(a, b));
    }
    g += line(X(p1.x + lo * dx), Y(p1.y + lo * dy), X(p1.x + hi * dx), Y(p1.y + hi * dy), { c: BLUE, w: 3 });
    for (const p of [p1, p2]) g += `<circle cx="${X(p.x)}" cy="${Y(p.y)}" r="6" fill="${PINK}" stroke="${INK}" stroke-width="2"/>`;
    return svg(340, 340, g, `A coordinate grid with a line through (${num(p1.x)}, ${num(p1.y)}) and (${num(p2.x)}, ${num(p2.y)})`);
  }
  // Two box plots on one number line
  function figBox2(fa, fb, names, lo, hi, step, title) {
    const X = (v) => 70 + ((v - lo) * 320) / (hi - lo);
    const box = (f, y, nm) => line(X(f[0]), y, X(f[1]), y) + line(X(f[3]), y, X(f[4]), y) + line(X(f[0]), y - 13, X(f[0]), y + 13) + line(X(f[4]), y - 13, X(f[4]), y + 13) +
      `<rect x="${r2(X(f[1]))}" y="${y - 22}" width="${r2(X(f[3]) - X(f[1]))}" height="44" fill="${FILL}" stroke="${INK}" stroke-width="3"/>` + line(X(f[2]), y - 22, X(f[2]), y + 22, { c: PINK, w: 4 }) +
      txt(10, y, nm, { size: 14, a: "start", w: 700 });
    let g = txt(220, 16, title, { size: 15, w: 700 }) + box(fa, 64, names[0]) + box(fb, 144, names[1]) + line(X(lo) - 6, 196, X(hi) + 6, 196, { w: 2 });
    for (let v = lo; v <= hi; v += step) g += line(X(v), 190, X(v), 202, { w: 2 }) + txt(X(v), 216, String(v), { size: 12, w: 400 });
    const d = (f) => `minimum ${f[0]}, first quartile ${f[1]}, median ${f[2]}, third quartile ${f[3]}, maximum ${f[4]}`;
    return svg(420, 228, g, `Two box plots of ${title.toLowerCase()}. ${names[0]}: ${d(fa)}. ${names[1]}: ${d(fb)}.`);
  }
  function figHist(bins, counts, title, xl) {
    const top = Math.ceil(Math.max(...counts) / 2) * 2 + 2, x0 = 64, x1 = 384, y0 = 206, y1 = 40, Y = (v) => y0 - ((y0 - y1) * v) / top, bw = (x1 - x0) / bins.length;
    let g = txt(224, 16, title, { size: 15, w: 700 });
    for (let v = 0; v <= top; v += 2) g += line(x0, Y(v), x1, Y(v), { c: GRID, w: 1 }) + txt(x0 - 8, Y(v), String(v), { size: 12, w: 400, a: "end" });
    bins.forEach((b, i) => {
      g += `<rect x="${r2(x0 + i * bw)}" y="${r2(Y(counts[i]))}" width="${r2(bw)}" height="${r2(y0 - Y(counts[i]))}" fill="${i % 2 ? BLUE : PINK}" stroke="${INK}" stroke-width="2"/>`;
      g += txt(x0 + i * bw + bw / 2, y0 + 15, b, { size: 12 });
    });
    g += line(x0, y0, x1, y0, { w: 2 }) + line(x0, y0, x0, y1 - 6, { w: 2 }) + txt(224, y0 + 34, xl, { size: 13 });
    g += `<text x="16" y="${(y0 + y1) / 2}" font-size="13" font-weight="600" fill="${INK}" text-anchor="middle" transform="rotate(-90 16 ${(y0 + y1) / 2})">Number of students</text>`;
    return svg(400, 252, g, `Histogram: ${title}. ` + bins.map((b, i) => `${b}: ${counts[i]}`).join(", "));
  }
  // Scatter plot. "fit" is [m, b] for a line of best fit, or null.
  function figScatter(pts, fit, xmax, xstep, ymax, ystep, xl, yl, ymin = 0) {
    const x0 = 70, x1 = 380, y0 = 226, y1 = 30, X = (v) => x0 + ((x1 - x0) * v) / xmax, Y = (v) => y0 - ((y0 - y1) * (v - ymin)) / (ymax - ymin);
    let g = "";
    for (let v = 0; v <= xmax + 1e-9; v += xstep) g += line(X(v), y0, X(v), y1, { c: GRID, w: 1 }) + txt(X(v), y0 + 14, num(v), { size: 11, w: 400 });
    for (let v = ymin; v <= ymax + 1e-9; v += ystep) g += line(x0, Y(v), x1, Y(v), { c: GRID, w: 1 }) + txt(x0 - 7, Y(v), num(v), { size: 11, w: 400, a: "end" });
    g += line(x0, y0, x1 + 6, y0, { w: 2 }) + line(x0, y0, x0, y1 - 6, { w: 2 });
    if (fit) {
      const [m, b] = fit, ys = [b, m * xmax + b], xa = ys[0] < ymin ? (ymin - b) / m : 0, xb = ys[1] > ymax ? (ymax - b) / m : ys[1] < ymin ? (ymin - b) / m : xmax;
      g += line(X(xa), Y(m * xa + b), X(xb), Y(m * xb + b), { c: PINK, w: 3 });
    }
    for (const p of pts) g += `<circle cx="${r2(X(p[0]))}" cy="${r2(Y(p[1]))}" r="5.5" fill="${BLUE}" stroke="${INK}" stroke-width="1.5"/>`;
    g += txt((x0 + x1) / 2, y0 + 32, xl, { size: 13 }) + `<text x="18" y="${(y0 + y1) / 2}" font-size="13" font-weight="600" fill="${INK}" text-anchor="middle" transform="rotate(-90 18 ${(y0 + y1) / 2})">${esc(yl)}</text>`;
    return svg(400, 268, g, `Scatter plot. x-axis: ${xl}. y-axis: ${yl}. ${pts.length} points${fit ? ", with a line of best fit" : ""}.`);
  }

  /* =====================================================================
     Generators: G[topic][stage] is a list of variants. Rewritten Dec 2026, after
     the winter MAP test, for classes about 10 RIT points above the national
     average: stage 1 is about RIT 225, stage 7 about 255 (Algebra 1 readiness).
     ===================================================================== */
  const G = {};

  // Fractions as [numerator, denominator], always simplified with a positive denominator
  const R = (n, d = 1) => { if (d < 0) { n = -n; d = -d; } const g = gcd(n, d); return [n / g, d / g]; };
  const Radd = (a, b) => R(a[0] * b[1] + b[0] * a[1], a[1] * b[1]);
  const Rsub = (a, b) => Radd(a, [-b[0], b[1]]);
  const Rmul = (a, b) => R(a[0] * b[0], a[1] * b[1]);
  const Rdiv = (a, b) => R(a[0] * b[1], a[1] * b[0]);
  const Rs = (a) => frac(a[0], a[1]);
  const Rp = (a) => (a[0] < 0 ? `(${Rs(a)})` : Rs(a)); // in parentheses when negative
  // Mixed number: 11/4 -> "2 3/4"
  function mixed(n, d) {
    [n, d] = R(n, d);
    const sg = n < 0 ? MINUS : "", a = Math.abs(n), w = Math.floor(a / d), r = a % d;
    return !r ? num(n) : sg + (w ? w + " " : "") + r + "/" + d;
  }
  const Rm = (a) => mixed(a[0], a[1]);
  const cups = (a) => `${Rm(a)} cup${a[0] > a[1] ? "s" : ""}`;
  const sci = (a, e) => `${num(a)} × 10${sup(e)}`;
  const deg = (v) => `${num(v)}°`;
  const sqU = (U) => (v) => `${num(v)} square ${U}`;
  const cuU = (U) => (v) => `${num(v)} cubic ${U}`;
  const lnU = (U) => (v) => `${num(v)} ${U}`;
  const pt = (x, y) => `(${num(x)}, ${num(y)})`;
  // y = mx + b as text
  const lineEq = (m, b, y = "y") => `${y} = ${m === 0 ? num(b) : coef(m) + (b ? signed(b) : "")}`;
  const DEN = [2, 3, 4, 5, 6, 8];

  /* ---------- Quick facts: number sense and rational number computation ---------- */
  G.facts = [null,
    [() => {
      const piece = pick([0.4, 0.6, 0.75, 1.2, 1.5, 0.25, 0.8, 0.35, 2.5]), n = rand(6, 24), L = r4(piece * n);
      const places = String(piece).split(".")[1].length, k = 10 ** places;
      return Q(`A ribbon is ${num(L)} meters long. It is cut into pieces that are each ${num(piece)} meter long. How many pieces are there?`, num(n),
        [num(r4(n / 10)), num(n * 10), num(r4(L * piece)), num(n + 1)],
        [`Divide the whole length by the length of one piece: ${num(L)} ÷ ${num(piece)}.`, `Move the decimal point ${places} place${places > 1 ? "s" : ""} to the right in both numbers: ${num(r4(L * k))} ÷ ${num(piece * k)}.`,
          `${num(r4(L * k))} ÷ ${num(piece * k)} = ${n}, so there are ${n} pieces.`]);
    }, () => {
      const [a, b] = shuffle(pick([[6, 8], [4, 10], [6, 9], [8, 12], [10, 15], [12, 18], [9, 12], [6, 15], [8, 20], [12, 16]])), L = lcm(a, b);
      return Q(`Two lights flash at the same moment. One flashes every ${a} seconds and the other flashes every ${b} seconds. How many seconds will pass before they flash together again?`, num(L),
        [num(a * b), num(gcd(a, b)), num(a + b), num(L * 2)],
        [`They flash together at times that are multiples of both ${a} and ${b}.`, `Multiples of ${a}: ${multiples(a, L)}. Multiples of ${b}: ${multiples(b, L)}.`,
          `The first number on both lists is ${L}, the least common multiple. They flash together again after ${L} seconds.`]);
    }],
    [() => {
      let d1, d2, n1, n2, w1, w2, A, B; do {
        d1 = pick(DEN); d2 = pick(DEN); n1 = rand(1, d1 - 1); n2 = rand(1, d2 - 1); w1 = rand(6, 12); w2 = rand(2, w1 - 2);
        A = R(w1 * d1 + n1, d1); B = R(w2 * d2 + n2, d2);
      } while (gcd(n1, d1) > 1 || gcd(n2, d2) > 1 || d1 === d2 || n1 / d1 >= n2 / d2);
      const D = lcm(d1, d2), ans = Rsub(A, B), noBorrow = Radd([w1 - w2, 1], Rsub([n2, d2], [n1, d1]));
      return Q(`A board is ${mixed(A[0], A[1])} feet long. ${name()} cuts off ${mixed(B[0], B[1])} feet. How long is the board that is left?`, `${Rm(ans)} feet`,
        [`${Rm(noBorrow)} feet`, `${Rm(Radd(A, B))} feet`, `${Rm(Radd(ans, [1, 1]))} feet`, `${Rm(Rsub(ans, [1, D]))} feet`],
        [`Subtract: ${mixed(A[0], A[1])} − ${mixed(B[0], B[1])}.`, `Use a common denominator of ${D}: ${w1} ${n1 * (D / d1)}/${D} − ${w2} ${n2 * (D / d2)}/${D}.`,
          `${n1 * (D / d1)}/${D} is less than ${n2 * (D / d2)}/${D}, so regroup: ${w1} ${n1 * (D / d1)}/${D} = ${w1 - 1} ${n1 * (D / d1) + D}/${D}.`,
          `${w1 - 1} ${n1 * (D / d1) + D}/${D} − ${w2} ${n2 * (D / d2)}/${D} = ${Rm(ans)}. The board left is ${Rm(ans)} feet.`]);
    }, () => {
      let a, b, s, T; do { [a, b] = pick([[1, 3], [2, 3], [3, 4], [1, 4], [3, 8], [5, 8], [2, 5], [3, 5]]); s = rand(5, 14); T = R(s * a, b); } while (T[1] === 1);
      return Q(`How many ${a}/${b}-cup servings are in ${Rm(T)} cups of yogurt?`, num(s),
        [Rm(Rmul(T, [a, b])), num(s + 1), num(s - 1), num(Math.round(T[0] / T[1]))],
        [`Divide the total by the size of one serving: ${Rm(T)} ÷ ${a}/${b}.`, `Write ${Rm(T)} as an improper fraction: ${T[0]}/${T[1]}.`,
          `Multiply by the reciprocal: ${T[0]}/${T[1]} × ${b}/${a} = ${T[0] * b}/${T[1] * a} = ${s}.`]);
    }],
    [() => {
      const [yr, ys] = pick([[0.5, [0.48, 0.49, 0.51, 0.52]], [0.25, [0.24, 0.26]], [1, [0.98, 1.02, 0.97, 1.03]]]), y = pick(ys);
      const B = yr === 0.25 ? pick([40, 60, 80, 120]) : rand(3, 9) * 10, x = r4(B + pick([-1, 1]) * rand(2, 19) / 10), est = B * yr;
      return Q(`Which is the best estimate of ${num(x)} × ${num(y)}?`, num(est), [num(est * 10), num(r4(est / 10)), num(B), num(est * 4)],
        [`Round ${num(x)} to ${B}.`, `${num(y)} is close to ${yr === 1 ? "1" : yr === 0.5 ? "0.5, which is one half" : "0.25, which is one fourth"}.`,
          yr === 1 ? `${B} × 1 = ${B}.` : `${yr === 0.5 ? "Half" : "One fourth"} of ${B} is ${num(est)}. The best estimate is ${num(est)}.`]);
    }, () => {
      let items, f; do {
        const d = pick([4, 5, 8, 20, 25]), n = rand(Math.ceil(d * 0.3), Math.floor(d * 0.85)); f = n / d;
        items = [{ s: `${frac(n, d)}`, v: f }, { s: num(r2(f + pick([-0.03, -0.02, 0.02, 0.03]))), v: 0 }, { s: "", v: 0 }, { s: "", v: 0 }];
        items[1].v = numeric(items[1].s);
        const p = Math.round((f + pick([-0.04, -0.01, 0.01, 0.04])) * 100); items[2] = { s: `${p}%`, v: p / 100 };
        const t = r4(f + pick([-0.006, 0.006, -0.004, 0.004])); items[3] = { s: num(t), v: t };
        if (gcd(n, d) > 1) items = null;
      } while (!items || new Set(items.map((i) => i.v)).size < 4 || items.some((i, k) => items.some((j, l) => k !== l && Math.abs(i.v - j.v) < 0.003)));
      const asc = items.slice().sort((a, b) => a.v - b.v), list = (a) => a.map((i) => i.s).join(", ");
      const face = items.slice().sort((a, b) => parseFloat(a.s) - parseFloat(b.s) || a.v - b.v), swap = asc.slice(); [swap[1], swap[2]] = [swap[2], swap[1]];
      const swap2 = asc.slice(); [swap2[0], swap2[1]] = [swap2[1], swap2[0]];
      return Q(`Which list shows these numbers from least to greatest?\n${shuffle(items).map((i) => i.s).join(",   ")}`, list(asc),
        [list(face), list(swap), list(swap2), list(asc.slice().reverse())],
        [`Write every number as a decimal so you can compare them: ${items.map((i) => `${i.s} = ${num(i.v)}`).join(", ")}.`, `Order the decimals: ${asc.map((i) => num(i.v)).join(" < ")}.`, `So the order is ${list(asc)}.`], { fill: false });
    }],
    [() => {
      const c = pick([1, 2, 3, 4]), d = rand(1, 7), cups = c * 24 * d, gal = cups / 16;
      return Q(`A leaky faucet drips ${c} cup${c > 1 ? "s" : ""} of water every hour. How many gallons drip in ${d} day${d > 1 ? "s" : ""}? (16 cups = 1 gallon)`, `${num(gal)} gallons`,
        [`${num(cups)} gallons`, `${num(r4((c * d) / 16))} gallons`, `${num(cups / 4)} gallons`, `${num(gal * 2)} gallons`],
        [`There are 24 hours in a day, so in ${d} day${d > 1 ? "s" : ""} it drips ${c} × 24 × ${d} = ${num(cups)} cups.`, `Change cups to gallons by dividing by 16: ${num(cups)} ÷ 16 = ${num(gal)} gallons.`]);
    }, () => {
      const [n, f] = pick([[72, [[2, 3], [3, 2]]], [108, [[2, 2], [3, 3]]], [120, [[2, 3], [3, 1], [5, 1]]], [144, [[2, 4], [3, 2]]], [180, [[2, 2], [3, 2], [5, 1]]],
        [360, [[2, 3], [3, 2], [5, 1]]], [96, [[2, 5], [3, 1]]], [84, [[2, 2], [3, 1], [7, 1]]], [126, [[2, 1], [3, 2], [7, 1]]], [200, [[2, 3], [5, 2]]], [252, [[2, 2], [3, 2], [7, 1]]], [150, [[2, 1], [3, 1], [5, 2]]]]);
      const show = (fs) => fs.map(([p, e]) => (e === 1 ? `${p}` : `${p}${sup(e)}`)).join(" × ");
      const bump = f.map(([p, e], i) => [p, i === f.length - 1 ? e + 1 : e]);
      const swapE = f.length > 1 && f[0][1] !== f[1][1] ? f.map(([p], i) => [p, f[i === 0 ? 1 : i === 1 ? 0 : i][1]]) : f.map(([p, e], i) => [p, i === 0 ? e + 1 : e]);
      const comp = f[0][1] >= 2 ? [`4 × ${show([[2, f[0][1] - 2]].filter((x) => x[1] > 0).concat(f.slice(1)))}`.replace(/ × $/, "")] : [`${n / f[f.length - 1][0]} × ${f[f.length - 1][0]}`];
      return Q(`What is the prime factorization of ${n}?`, show(f), [show(bump), show(swapE), comp[0]].filter((w) => w !== show(f)),
        [`Break ${n} into prime factors with a factor tree. ${f.map(([p, e]) => `${p} goes in ${e} time${e > 1 ? "s" : ""}`).join(", ")}.`,
          `Check: ${f.map(([p, e]) => Array(e).fill(p).join(" × ")).join(" × ")} = ${n}.`, `Use exponents for repeated factors: ${n} = ${show(f)}. Every factor has to be prime, so 4, 6, or 9 can't appear.`], { fill: false });
    }],
    [() => {
      let a, b, c; do { a = R(rand(1, 5), pick([2, 3, 4, 6])); b = R(rand(1, 5), pick([2, 3, 4, 6])); c = R(rand(1, 7), pick([2, 3, 4, 5, 6, 8])); } while (a[1] === 1 || b[1] === 1 || c[1] === 1 || a[1] === b[1] || Radd(a, b)[1] > 24);
      const s = Radd(a, b), ans = Rdiv(s, c), oops = Radd(a, Rdiv(b, c)), mul = Rmul(s, c);
      return Q(`What is the value of this expression?\n(${Rs(a)} + ${Rs(b)}) ÷ ${Rs(c)}`, Rm(ans), [Rm(oops), Rm(mul), Rm(Rdiv(c, s)), Rm(Radd(ans, [1, 1]))],
        [`Work inside the parentheses first. Use a common denominator: ${Rs(a)} + ${Rs(b)} = ${Rs(s)}.`, `Dividing by ${Rs(c)} means multiplying by its reciprocal, ${c[1]}/${c[0]}.`,
          `${Rs(s)} × ${c[1]}/${c[0]} = ${Rs(ans)}${ans[1] !== 1 && Math.abs(ans[0]) > ans[1] ? ` = ${Rm(ans)}` : ""}.`], { fill: false });
    }, () => {
      const non = pick([2, 3, 5, 6, 7, 8, 10, 11, 12, 15, 18, 20, 24, 30, 40, 50]), sq = pick([4, 9, 16, 25, 36, 49, 64, 81, 100, 121, 144]);
      const [n, d] = pick([[2, 7], [5, 9], [3, 11], [7, 12], [4, 13]]);
      if (Math.random() < 0.5) return Q(`Which number is irrational?`, `√${non}`, [], [`An irrational number can't be written as a fraction of two integers. Its decimal never ends and never repeats.`,
        `√${sq} = ${Math.sqrt(sq)}, which is a whole number, so it's rational. ${n}/${d} is a fraction, so it's rational. 0.777… repeats, so it equals the fraction 7/9.`,
        `${non} is not a perfect square, so √${non} is irrational.`], { fixed: shuffle([`√${non}`, `√${sq}`, `${n}/${d}`, "0.777…"]) });
      let non2; do { non2 = pick([2, 3, 5, 6, 7, 8, 10, 11, 12, 15, 18, 20]); } while (non2 === non);
      return Q(`Which number is rational?`, `√${sq}`, [], [`A rational number can be written as a fraction of two integers.`, `${sq} is a perfect square: √${sq} = ${Math.sqrt(sq)}, which is ${Math.sqrt(sq)}/1. So it's rational.`,
        `√${non} and √${non2} are square roots of numbers that aren't perfect squares, and π never ends or repeats, so those three are irrational.`], { fixed: shuffle([`√${sq}`, `√${non}`, `√${non2}`, "π"]) });
    }],
    [() => {
      let a, b; do { a = rand(0, 9); b = rand(0, 9); } while (a === b || (a === 0 && b === 0) || gcd(10 * a + b, 99) === 1 && Math.random() < 0.5);
      const ab = 10 * a + b, ans = R(ab, 99), dec = `0.${a}${b}${a}${b}${a}${b}…`;
      return Q(`Which fraction is equal to the repeating decimal ${dec}?`, Rs(ans), [Rs(R(ab, 100)), Rs(R(ab, 90)), Rs(R(ab, 999)), Rs(R(b, 9))],
        [`Let x = ${dec}. Two digits repeat, so multiply by 100: 100x = ${ab}.${a}${b}${a}${b}…`, `Subtract: 100x − x = ${ab}.${a}${b}… − 0.${a}${b}…, so 99x = ${ab}.`,
          `x = ${ab}/99${Rs(ans) !== `${ab}/99` ? ` = ${Rs(ans)}` : ""}.`], { fill: false });
    }, () => {
      let d1, r; do { d1 = rand(0, 9); r = rand(1, 9); } while (r === d1 || r === 0);
      const top = 9 * d1 + r, ans = R(top, 90), dec = `0.${d1}${r}${r}${r}${r}…`;
      return Q(`Which fraction is equal to the repeating decimal ${dec}?`, Rs(ans), [Rs(R(10 * d1 + r, 100)), Rs(R(10 * d1 + r, 99)), Rs(R(top, 99)), Rs(R(r, 9))],
        [`Let x = ${dec}. Only the ${r} repeats.`, `10x = ${d1}.${r}${r}${r}… and 100x = ${10 * d1 + r}.${r}${r}${r}…`,
          `Subtract: 100x − 10x = ${10 * d1 + r} − ${d1}, so 90x = ${top}.`, `x = ${top}/90${Rs(ans) !== `${top}/90` ? ` = ${Rs(ans)}` : ""}.`], { fill: false });
    }],
    [() => {
      let q, p, r, C, g; do { q = pick([4, 5, 6, 8]); p = rand(1, q - 2); r = rand(p + 1, q - 1); C = q * rand(4, 15) * 2; g = (C * (r - p)) / q; } while (gcd(p, q) > 1 || gcd(r, q) > 1);
      return Q(`A water tank is ${p}/${q} full. After ${num(g)} gallons are added, it is ${r}/${q} full. How many gallons does the full tank hold?`, `${num(C)} gallons`,
        [`${num(r4((g * q) / r))} gallons`, `${num(g * q)} gallons`, `${num(g + C / q)} gallons`, `${num(C / 2)} gallons`],
        [`The ${num(g)} gallons filled ${r}/${q} − ${p}/${q} = ${frac(r - p, q)} of the tank.`, `So ${frac(r - p, q)} of the tank is ${num(g)} gallons, and 1/${q} of the tank is ${num(g)} ÷ ${r - p} = ${num(g / (r - p))} gallons.`,
          `The full tank is ${q} × ${num(g / (r - p))} = ${num(C)} gallons.`]);
    }, () => {
      const [a, b] = pick([[2, 5], [1, 4], [3, 8], [1, 3], [3, 5], [1, 5], [2, 3]]), [c, d] = pick([[1, 4], [1, 3], [2, 3], [1, 2], [3, 4]]);
      let M; do { M = rand(2, 20) * 10; } while ((M * a) % b || ((M - (M * a) / b) * c) % d);
      const s1 = (M * a) / b, rest = M - s1, s2 = (rest * c) / d, left = rest - s2;
      const nm = name();
      return Q(`${nm} has ${money(M)}. ${nm} spends ${a}/${b} of it on a jacket, and then ${c}/${d} of the money that is left on lunch. How much money does ${nm} have now?`, money(left),
        [money(r2(M * (1 - a / b - c / d)), !Number.isInteger(r2(M * (1 - a / b - c / d)))), money(rest), money(s2), money(r2(M - s1 - (M * c) / d), !Number.isInteger(r2(M - s1 - (M * c) / d)))],
        [`Jacket: ${a}/${b} × ${money(M)} = ${money(s1)}. Money left: ${money(M)} − ${money(s1)} = ${money(rest)}.`, `Lunch is ${c}/${d} of what's left, not of ${money(M)}: ${c}/${d} × ${money(rest)} = ${money(s2)}.`,
          `${money(rest)} − ${money(s2)} = ${money(left)}.`]);
    }],
  ];

  /* ---------- Integers and rational numbers ---------- */
  G.integers = [null,
    [() => {
      const b = -r2(rand(10, 60) + pick([0, 0.25, 0.5, 0.75])), d = rand(30, 90), f = r2(rand(5, 15) + pick([0.25, 0.5, 0.75])), ans = r2(b + d - f), M = (v) => money(v, true);
      return Q(`${name()}'s bank account balance is ${M(b)}. A deposit of ${M(d)} is made, and then a ${M(f)} fee is charged. What is the balance now?`, M(ans),
        [M(r2(b - d - f)), M(r2(-b + d - f)), M(r2(b + d + f)), M(-ans)],
        [`A deposit adds money and a fee takes money away: ${M(b)} + ${M(d)} − ${M(f)}.`, `${M(b)} + ${M(d)} = ${M(r2(b + d))}.`, `${M(r2(b + d))} − ${M(f)} = ${M(ans)}.`]);
    }, () => {
      const lo = -r2(rand(2, 15) + pick([0.5, 0.25, 0.75])), hi = r2(rand(1, 20) + pick([0, 0.5, 0.25])), F = (v) => `${num(v)}°F`, ans = r2(hi - lo);
      return Q(`The low temperature on Monday was ${F(lo)}. The high temperature was ${F(hi)}. How many degrees warmer was the high than the low?`, F(ans),
        [F(r2(hi + lo)), F(r2(Math.abs(hi + lo) + 1)), F(-ans), F(r2(ans - 1))],
        [`Find the difference: high − low = ${num(hi)} − (${num(lo)}).`, `Subtracting a negative is the same as adding its opposite: ${num(hi)} + ${num(-lo)}.`, `${num(hi)} + ${num(-lo)} = ${num(ans)}, so it was ${F(ans)} warmer.`]);
    }],
    [() => {
      let p, q, z; do { p = rand(2, 9); q = rand(3, 15); z = rand(1, 12); } while (p >= q || z === p || z === q);
      const n = (v) => num(-v);
      const T = [[`${n(p)} > ${n(q)}`, `${n(p)} is to the right of ${n(q)} on a number line, so ${n(p)} > ${n(q)}.`], [`|${n(q)}| > |${n(p)}|`, `|${n(q)}| = ${q} and |${n(p)}| = ${p}, and ${q} > ${p}.`],
        [`|${n(p)}| = ${p}`, `Absolute value is the distance from 0, which is never negative: |${n(p)}| = ${p}.`], [`${n(q)} < ${z}`, `Every negative number is less than every positive number, so ${n(q)} < ${z}.`]];
      const F = [`${n(p)} < ${n(q)}`, `|${n(q)}| < |${n(p)}|`, `|${n(p)}| = ${n(p)}`, `${n(q)} > ${n(p)}`, `|${n(q)}| < ${p}`, `${n(q)} > ${z}`];
      const [t, why] = pick(T);
      return Q(`Which statement is true?`, t, [], [`Remember: on a number line, numbers to the right are greater, and absolute value is a number's distance from 0.`, why, `So "${t}" is the true statement.`],
        { fixed: shuffle([t, ...shuffle(F).slice(0, 3)]) });
    }, () => {
      const a = -r2(rand(1, 9) + pick([0.5, 0.25, 0.75])), b = r2(rand(1, 9) + pick([0, 0.5, 0.25, 0.75])), ans = r2(b - a);
      return Q(`What is the distance between ${num(a)} and ${num(b)} on a number line?`, num(ans), [num(r2(Math.abs(b + a))), num(b), num(-a), num(r2(ans + 1))],
        [`The distance between two numbers is the absolute value of their difference: |${num(b)} − (${num(a)})|.`, `${num(b)} − (${num(a)}) = ${num(b)} + ${num(-a)} = ${num(ans)}.`,
          `The numbers are on opposite sides of 0, so you add their distances from 0: ${num(-a)} + ${num(b)} = ${num(ans)}.`]);
    }],
    [() => {
      let a, b; do { a = R(-rand(1, 8), rand(2, 9)); b = R(rand(1, 9), rand(2, 9)); } while (a[1] === 1 || b[1] === 1 || a[1] === b[1]);
      const div = Math.random() < 0.5, negB = Math.random() < 0.5, B = negB ? [-b[0], b[1]] : b, ans = div ? Rdiv(a, B) : Rmul(a, B);
      const wrong = div ? Rmul(a, B) : Rdiv(a, B);
      return Q(`What is the value of this expression?\n${Rp(a)} ${div ? "÷" : "×"} ${Rp(B)}`, Rs(ans), [Rs([-ans[0], ans[1]]), Rs(wrong), Rs([-wrong[0], wrong[1]]), Rs(R(a[0] + B[0], a[1] + B[1]) )],
        [div ? `Dividing by a fraction means multiplying by its reciprocal: ${Rp(a)} × ${Rp(R(B[1], B[0]))}.` : `Multiply the numerators and multiply the denominators.`,
          `${negB ? "A negative times a negative is positive" : "A negative times a positive is negative"}.`, `${Rp(a)} ${div ? `× ${Rp(R(B[1], B[0]))}` : `× ${Rp(B)}`} = ${Rs(ans)}.`], { fill: false });
    }, () => {
      const a = -(rand(1, 6) + 0.5), b = -2 * rand(1, 4), d = pick([1.5, 2.5, 0.5]), c = d * rand(2, 6), ans = r2(a * b - c / -d);
      return Q(`What is the value of this expression?\n(${num(a)})(${num(b)}) − ${num(c)} ÷ (${num(-d)})`, num(ans),
        [num(r2(a * b + c / -d)), num(r2(-a * b - c / -d)), num(r2((a * b - c) / -d)), num(r2(-ans))],
        [`Multiply and divide before you subtract.`, `(${num(a)})(${num(b)}) = ${num(a * b)}, because a negative times a negative is positive.`, `${num(c)} ÷ (${num(-d)}) = ${num(c / -d)}.`,
          `${num(a * b)} − (${num(c / -d)}) = ${num(a * b)} + ${num(c / d)} = ${num(ans)}.`]);
    }],
    [() => {
      const a = rand(2, 5), b = rand(2, 3), k = rand(2, 3), plus = Math.random() < 0.5, A = a * a, B = -(b ** 3), ans = plus ? A + B * k : A - B * k;
      const op = plus ? "+" : "−";
      return Q(`What is the value of this expression?\n(${num(-a)})² ${op} (${num(-b)})³ × ${k}`, num(ans),
        [num(plus ? -A + B * k : -A - B * k), num(plus ? A - B * k : A + B * k), num(plus ? (A + B) * k : (A - B) * k), num(-ans)],
        [`Exponents first. (${num(-a)})² = (${num(-a)})(${num(-a)}) = ${A}. An even power of a negative is positive.`, `(${num(-b)})³ = ${num(B)}. An odd power of a negative is negative.`,
          `Multiply next: ${num(B)} × ${k} = ${num(B * k)}.`, `${A} ${op} (${num(B * k)}) = ${num(ans)}.`]);
    }, () => {
      const a = rand(2, 9), b = rand(2, 9), c = rand(2, 9), e = rand(2, 9);
      let p, q; do { p = rand(2, 9); q = rand(p + 1, 15); } while (q === p);
      const ans = `(${num(-a)})(${num(-b)})(${num(-c)})`;
      return Q(`Which expression has a negative value?`, ans, [], [`Count the negative factors. An odd number of negative factors makes a negative product.`,
        `(${num(-a)})(${num(-b)})(${num(-c)}) has 3 negative factors, so it's negative: ${num(-a * b * c)}.`,
        `(${num(-e)})⁴ is positive (even power), (${num(-a)})(${num(-b)}) ÷ ${c} is positive (2 negatives), and ${num(-p)} − (${num(-q)}) = ${num(q - p)} is positive.`],
        { fixed: shuffle([ans, `(${num(-e)})⁴`, `(${num(-a)})(${num(-b)}) ÷ ${c}`, `${num(-p)} − (${num(-q)})`]) });
    }],
    [() => {
      let v; do { v = Array.from({ length: 4 }, () => pick([-1, 1]) * (rand(1, 8) + pick([0, 0.5]))); } while (v.reduce((a, b) => a + b, 0) % 2 || v.every((x) => x > 0) || v.every((x) => x < 0));
      const sum = v.reduce((a, b) => a + b, 0), mean = sum / 4, F = (x) => `${x > 0 ? "+" : ""}${num(x)}°F`;
      return Q(`Over 4 days, the temperature changed by ${v.map(F).join(", ")}. What was the mean (average) daily change?`, `${num(mean)}°F`,
        [`${num(sum)}°F`, `${num(r4(v.reduce((a, b) => a + Math.abs(b), 0) / 4))}°F`, `${num(-mean)}°F`, `${num(r4(sum / 3))}°F`],
        [`Mean = sum of the changes ÷ number of days.`, `Add: ${v.map(num).join(" + ").replace(/\+ −/g, "− ")} = ${num(sum)}.`, `Divide by 4: ${num(sum)} ÷ 4 = ${num(mean)}. The mean change is ${num(mean)}°F.`]);
    }, () => {
      const d = pick([0.25, 0.5, 0.75, 1.25, 1.5]), n = rand(4, 8), up = r2(rand(1, 6) + pick([0, 0.25, 0.5, 0.75])), ans = r2(-d * n + up), M = (x) => money(x, true);
      return Q(`A stock's price changed by ${M(-d)} each day for ${n} days. On the next day, its price rose ${M(up)}. What was the total change in price?`, M(ans),
        [M(r2(-d * n - up)), M(r2(d * n + up)), M(r2(-d * (n + 1) + up)), M(-ans)],
        [`The ${n} days of changes: ${n} × (${M(-d)}) = ${M(-d * n)}.`, `Then it rose ${M(up)}: ${M(-d * n)} + ${M(up)} = ${M(ans)}.`]);
    }],
    [() => {
      let a, b, c; do { a = R(-rand(1, 5), pick([2, 3, 4, 6])); b = R(-rand(1, 5), pick([2, 4, 3, 8])); c = R(rand(1, 5), pick([2, 3, 4, 8])); } while (a[1] === 1 || b[1] === 1 || c[1] === 1 || Rdiv(b, c)[1] > 12);
      const q = Rdiv(b, c), ans = Radd(a, q), ltr = Rdiv(Radd(a, b), c);
      return Q(`What is the value of this expression?\n${Rs(a)} + ${Rp(b)} ÷ ${Rs(c)}`, Rm(ans), [Rm(ltr), Rm(Rsub(a, q)), Rm(Radd(a, Rmul(b, c))), Rm([-ans[0], ans[1]])],
        [`Divide before you add.`, `${Rp(b)} ÷ ${Rs(c)} = ${Rp(b)} × ${c[1]}/${c[0]} = ${Rs(q)}.`, `${Rs(a)} + ${Rp(q)} = ${Rs(ans)}${Math.abs(ans[0]) > ans[1] && ans[1] > 1 ? ` = ${Rm(ans)}` : ""}.`], { fill: false });
    }, () => {
      let a, b; do { a = R(rand(1, 9), rand(2, 10)); b = R(-rand(1, 9), rand(2, 9)); } while (a[1] === 1 || b[1] === 1);
      const p = Rmul(a, b);
      return Q(`The product of two numbers is ${Rs(p)}. One of the numbers is ${Rs(a)}. What is the other number?`, Rs(b), [Rs([-b[0], b[1]]), Rs(Rmul(p, a)), Rs(Rdiv(a, p)), Rs(Radd(p, [-a[0], a[1]]))],
        [`Other number = product ÷ ${Rs(a)}.`, `${Rs(p)} ÷ ${Rs(a)} = ${Rs(p)} × ${a[1]}/${a[0]}.`, `A negative divided by a positive is negative: ${Rs(b)}.`], { fill: false });
    }],
    [() => {
      const x1 = -rand(1, 5), x2 = rand(1, 5), y1 = rand(1, 5), y2 = -rand(1, 5), w = x2 - x1, h = y1 - y2, sq = sqU("units");
      return Q(`Three corners of a rectangle are A ${pt(x1, y1)}, B ${pt(x2, y1)}, and C ${pt(x2, y2)}. What is the area of the rectangle?`, sq(w * h),
        [sq(2 * (w + h)), sq(Math.abs(x2 + x1) * Math.abs(y1 + y2) || w * h + w), sq(w * h + h), sq(x2 * y1)],
        [`The fourth corner is D ${pt(x1, y2)}.`, `Width: A and B have the same y, so the width is ${num(x2)} − (${num(x1)}) = ${w}.`, `Height: B and C have the same x, so the height is ${num(y1)} − (${num(y2)}) = ${h}.`,
          `Area = ${w} × ${h} = ${w * h} square units.`], { figure: figGrid([{ x: x1, y: y1, label: "A" }, { x: x2, y: y1, label: "B" }, { x: x2, y: y2, label: "C" }]) });
    }, () => {
      const rate = pick([1.2, 1.5, 2.4, 0.8, 1.8]), t = pick([4.5, 5, 6.5, 7.5, 3.5]), up = r2(rand(2, 6) + pick([0.2, 0.4, 0.6, 0.8])), dn = r4(rate * t), ans = r4(-dn + up), m = (v) => `${num(v)} meters`;
      return Q(`A diver starts at the surface (0 meters) and descends at ${num(rate)} meters per minute for ${num(t)} minutes. Then she rises ${num(up)} meters. What is her position now?`, m(ans),
        [m(r4(-dn - up)), m(r4(dn - up)), m(r4(-ans)), m(r4(-rate * t * 2 + up))],
        [`Descending is a negative change: ${num(t)} × (${num(-rate)}) = ${num(-dn)} meters.`, `Rising is a positive change: ${num(-dn)} + ${num(up)} = ${num(ans)}.`, `She is at ${m(ans)}, below the surface.`]);
    }],
  ];

  /* ---------- Fractions & percents (percent problems) ---------- */
  G.fdp = [null,
    [() => {
      const M = rand(2, 9) * 10 + pick([0, 5]), t = pick([6, 7, 8]), tp = pick([15, 18, 20]), tax = r2((M * t) / 100), tip = r2((M * tp) / 100), tot = r2(M + tax + tip), C = (v) => money(v, true);
      const onTotal = r2(M + tax + ((M + tax) * tp) / 100);
      return Q(`A meal costs ${money(M)}. The sales tax is ${t}%, and the family leaves a${tp === 18 ? "n" : ""} ${tp}% tip on the price before tax. What is the total cost?`, C(tot),
        [C(r2(M + tax)), C(r2(M + tip)), onTotal !== tot ? C(onTotal) : null, C(r2(M + t + tp))],
        [`Tax: ${t}% of ${money(M)} = ${num(t / 100)} × ${M} = ${C(tax)}.`, `Tip: ${tp}% of ${money(M)} = ${num(tp / 100)} × ${M} = ${C(tip)}.`, `Total: ${C(M)} + ${C(tax)} + ${C(tip)} = ${C(tot)}.`]);
    }, () => {
      let P, n; do { P = pick([12, 15, 35, 45, 65, 85, 8, 6, 24, 32]); n = rand(4, 30) * 10; } while ((P * n) % 100);
      const ans = (P * n) / 100, [what, who] = pick([["own a bike", "people"], ["have a pet", "families"], ["chose blue", "students"], ["were delayed", "flights"]]);
      return Q(`In a survey of ${num(n)} ${who}, ${P}% ${what}. How many ${who} ${what}?`, num(ans), [num(n - ans), num(ans * 10), num(r4(ans / 10)), num(P)],
        [`${P}% = ${num(P / 100)}.`, `Multiply: ${num(P / 100)} × ${num(n)} = ${num(ans)}.`, `Check with 10%: 10% of ${num(n)} is ${num(n / 10)}, so ${P}% should be about ${num(P / 10)} times that.`]);
    }],
    [() => {
      let part, whole, pct; do { whole = pick([20, 25, 40, 50, 80, 16, 24, 32, 60, 120]); part = rand(1, whole - 1); pct = (part / whole) * 100; } while (!Number.isInteger(pct * 2) || pct < 10);
      const nm = name();
      return Q(`${nm} made ${part} out of ${whole} free throws. What percent of the free throws did ${nm} make?`, `${num(pct)}%`,
        [`${whole - part}%`, `${part}%`, `${num(100 - pct)}%`, `${num(r4(pct / 10))}%`],
        [`Percent = part ÷ whole × 100.`, `${part} ÷ ${whole} = ${num(part / whole)}.`, `${num(part / whole)} × 100 = ${num(pct)}%.`]);
    }, () => {
      let whole, p, part; do { whole = rand(4, 30) * 10; p = pick([20, 30, 40, 45, 60, 15, 35, 75, 80]); part = (whole * p) / 100; } while (!Number.isInteger(part));
      return Q(`A store sold ${part} jackets. That was ${p}% of all the jackets it had. How many jackets did the store have?`, num(whole),
        [num(r2((part * p) / 100)), num(part + p), num(r2(part * (1 + p / 100))), num(r2(part * 2))],
        [`${p}% of the total is ${part}, so ${num(p / 100)} × total = ${part}.`, `Divide: ${part} ÷ ${num(p / 100)} = ${num(whole)}.`, `Check: ${p}% of ${num(whole)} is ${part}.`]);
    }],
    [() => {
      let b, p, up, ch; do { b = pick([40, 60, 80, 120, 160, 250, 48, 75, 200]); p = pick([15, 35, 12, 8, 45, 5, 65, 4]); up = Math.random() < 0.55; ch = (b * p) / 100; } while (!Number.isInteger(ch * 2));
      const nw = up ? b + ch : b - ch, ct = !Number.isInteger(b) || !Number.isInteger(nw) || !Number.isInteger(ch), M = (v) => money(v, ct);
      return Q(`The price of a concert ticket went from ${M(b)} to ${M(nw)}. What is the percent ${up ? "increase" : "decrease"}?`, `${p}%`,
        [`${num(ch)}%`, `${num(Math.round((ch / nw) * 1000) / 10)}%`, `${100 - p}%`, `${p * 2}%`],
        [`Amount of change: ${up ? `${M(nw)} − ${M(b)}` : `${M(b)} − ${M(nw)}`} = ${M(ch)}.`, `Divide by the original price: ${M(ch)} ÷ ${M(b)} = ${num(ch / b)}.`, `${num(ch / b)} = ${p}%.`]);
    }, () => {
      let C, m, S; do { C = rand(8, 60); m = pick([20, 25, 40, 50, 60, 75, 30, 80]); S = (C * (100 + m)) / 100; } while (!Number.isInteger(S * 4));
      const item = pick(["hoodie", "phone case", "basketball", "lamp"]), M = (v) => money(v, !Number.isInteger(S) || !Number.isInteger(S - C));
      return Q(`A store pays ${money(C)} for a ${item}. It marks up the price by ${m}%. What is the selling price?`, M(S),
        [M(r2(S - C)), M(r2(C * (1 + m / 1000))), M(r2(C + m)), M(r2(C * (1 - m / 100)))],
        [`Markup: ${m}% of ${money(C)} = ${num(m / 100)} × ${C} = ${M(r2(S - C))}.`, `Add it to the cost: ${money(C)} + ${M(r2(S - C))} = ${M(S)}.`, `Or in one step: ${num(1 + m / 100)} × ${C} = ${M(S)}.`]);
    }],
    [() => {
      let P, d1, d2, F; do { P = pick([40, 50, 60, 80, 100, 120, 150, 200, 250]); d1 = pick([10, 20, 25, 30, 40, 50]); d2 = pick([10, 20, 25, 50]); F = (P * (100 - d1) * (100 - d2)) / 10000; } while (!Number.isInteger(F * 4) || d1 === d2 && d1 === 50);
      const mid = (P * (100 - d1)) / 100, add = (P * (100 - d1 - d2)) / 100, ct = [F, mid, add].some((v) => !Number.isInteger(v)), M = (v) => money(v, ct);
      if (Math.random() < 0.55) return Q(`A bike costs ${money(P)}. It is marked ${d1}% off, and then a coupon takes another ${d2}% off the sale price. What is the final price?`, M(F),
        [M(add), M(mid), M(r2(P - F)), M(r2(P * (d1 / 100) * (d2 / 100)))],
        [`First discount: ${100 - d1}% of ${money(P)} = ${M(mid)}.`, `The coupon takes ${d2}% off the new price, not the original: ${100 - d2}% of ${M(mid)} = ${M(F)}.`, `So the final price is ${M(F)}. (Adding ${d1}% + ${d2}% would give the wrong answer.)`]);
      const single = 100 - (100 - d1) * (100 - d2) / 100;
      return Q(`A store takes ${d1}% off a price, and then takes ${d2}% off the new price. This is the same as one discount of what percent?`, `${num(single)}%`,
        [`${d1 + d2}%`, `${num((d1 * d2) / 100)}%`, `${num(100 - single)}%`, `${num(Math.max(d1, d2))}%`],
        [`Try a price of $100. After ${d1}% off: $${100 - d1}.`, `${d2}% off $${100 - d1}: $${100 - d1} − $${num(((100 - d1) * d2) / 100)} = $${num(100 - single)}.`, `$100 went down to $${num(100 - single)}, which is a ${num(single)}% discount.`]);
    }],
    [() => {
      let P, r, t, I; do { P = pick([400, 500, 600, 800, 1000, 1200, 1500, 2000, 2500]); r = pick([2, 3, 4, 5, 6, 2.5, 3.5]); t = rand(2, 6); I = (P * r * t) / 100; } while (!Number.isInteger(I));
      return Q(`An account with ${money(P)} earned ${money(I)} in simple interest in ${t} years. What is the yearly interest rate?`, `${num(r)}%`,
        [`${num(r4((I / P) * 100))}%`, `${num(r * t + t)}%`, `${num(r4(I / t))}%`, `${num(r + 1)}%`],
        [`Simple interest: I = P × r × t.`, `${num(I)} = ${num(P)} × r × ${t}, so ${num(I)} = ${num(P * t)} × r.`, `r = ${num(I)} ÷ ${num(P * t)} = ${num(r / 100)} = ${num(r)}% per year.`]);
    }, () => {
      const base = rand(2, 8) * 50, c = pick([4, 5, 6, 8, 10, 3]), sales = rand(20, 120) * 100, com = (sales * c) / 100, tot = base + com;
      const ct = !Number.isInteger(com), M = (v) => money(v, ct);
      return Q(`A salesperson earns ${money(base)} a week plus ${c}% commission on sales. This week the sales were ${money(sales)}. How much did the salesperson earn?`, M(tot),
        [M(com), M(r2(base * (1 + c / 100))), M(base + c * 10), M(r2(sales * (c / 1000) + base))],
        [`Commission: ${c}% of ${money(sales)} = ${num(c / 100)} × ${num(sales)} = ${money(com)}.`, `Add the weekly pay: ${money(base)} + ${money(com)} = ${money(tot)}.`]);
    }],
    [() => {
      let E, A, p; do { A = pick([20, 25, 40, 50, 80, 60, 75, 200]); E = A + pick([-1, 1]) * rand(1, 15); p = (Math.abs(E - A) / A) * 100; } while (!Number.isInteger(p * 2) || E <= 0);
      return Q(`${name()} estimated that a jar held ${E} marbles. It actually held ${A}. What is the percent error of the estimate?`, `${num(p)}%`,
        [`${num(Math.round((Math.abs(E - A) / E) * 1000) / 10)}%`, `${Math.abs(E - A)}%`, `${num(100 - p)}%`, `${num(r4((A / E) * 100))}%`],
        [`Percent error = |estimate − actual| ÷ actual × 100.`, `|${E} − ${A}| = ${Math.abs(E - A)}.`, `${Math.abs(E - A)} ÷ ${A} = ${num(Math.abs(E - A) / A)}, which is ${num(p)}%.`]);
    }, () => {
      const P = pick([1000, 2000, 4000, 5000, 8000, 10000, 20000]), r = pick([10, 20, 5]), y1 = (P * (100 + r)) / 100, y2 = (y1 * (100 + r)) / 100;
      return Q(`A town's population is ${num(P)}. It grows by ${r}% each year. What will the population be after 2 years?`, num(y2),
        [num((P * (100 + 2 * r)) / 100), num(y1), num(P * (1 + r / 100) * 2), num(y2 + (P * r) / 100)],
        [`Each year the population is multiplied by ${num(1 + r / 100)}, because it keeps 100% and adds ${r}%.`, `After 1 year: ${num(P)} × ${num(1 + r / 100)} = ${num(y1)}.`,
          `After 2 years: ${num(y1)} × ${num(1 + r / 100)} = ${num(y2)}. The second year's ${r}% is of the bigger number.`]);
    }],
    [() => {
      let p, t, T; do { p = rand(20, 120); t = pick([5, 6, 8, 4, 7]); T = r2((p * (100 + t)) / 100); } while (false);
      const C = (v) => money(v, true);
      return Q(`With ${t}% sales tax, a pair of shoes costs ${C(T)} in all. What was the price before tax?`, C(p),
        [C(r2(T * (1 - t / 100))), C(r2(T - t)), C(r2(T * (t / 100))), C(r2(p - 1))],
        [`The total is 100% of the price plus ${t}% tax, so it's ${100 + t}% of the price.`, `${num(1 + t / 100)} × price = ${C(T)}.`, `Price = ${C(T)} ÷ ${num(1 + t / 100)} = ${C(p)}.`,
          `Taking ${t}% off the total doesn't work, because the tax was ${t}% of the smaller number.`]);
    }, () => {
      let a, b, f; do { a = pick([10, 20, 25, 50, 40]); b = pick([10, 20, 25, 40, 50]); f = ((100 + a) * (100 - b)) / 100; } while (!Number.isInteger(f * 2));
      return Q(`The price of a game goes up by ${a}%. Later, the new price goes down by ${b}%. The final price is what percent of the original price?`, `${num(f)}%`,
        [`${100 + a - b}%`, `${num(100 + a)}%`, `${num(100 - b)}%`, `${num(200 - f)}%`],
        [`Try an original price of $100.`, `Up ${a}%: $100 → $${100 + a}.`, `Down ${b}% of $${100 + a}: $${100 + a} − $${num(((100 + a) * b) / 100)} = $${num(f)}.`, `$${num(f)} out of $100 is ${num(f)}% of the original price.`]);
    }],
  ];

  /* ---------- Ratios and proportional relationships ---------- */
  G.ratios = [null,
    [() => {
      let d, t, sp; do { d = R(rand(1, 5), pick([2, 3, 4, 5, 8])); t = R(1, pick([2, 3, 4, 5, 6, 8, 10])); sp = Rdiv(d, t); } while (d[1] === 1 || d[0] >= d[1] || sp[1] > 4 || Rdiv(d, t)[0] > 30);
      const nm = name();
      return Q(`${nm} walks ${Rs(d)} mile in ${Rs(t)} hour. At this rate, how many miles does ${nm} walk in 1 hour?`, `${Rm(sp)} miles`,
        [`${Rm(Rmul(d, t))} miles`, `${Rm(Rdiv(t, d))} miles`, `${Rm(Radd(d, t))} miles`, `${Rm(Radd(sp, [1, 1]))} miles`],
        [`Miles per hour = miles ÷ hours: ${Rs(d)} ÷ ${Rs(t)}.`, `Multiply by the reciprocal: ${Rs(d)} × ${t[1]}/${t[0]} = ${Rs(sp)}.`, `${nm} walks ${Rm(sp)} miles per hour.`], { fill: false });
    }, () => {
      let s, f, u; do { s = R(rand(1, 3), pick([2, 3, 4])); f = R(rand(1, 3), pick([2, 3, 4, 8])); u = Rdiv(s, f); } while (s[1] === 1 || f[1] === 1 || s[1] === f[1] || u[1] === 1);
      return Q(`A recipe uses ${cups(s)} of sugar for every ${cups(f)} of flour. How many cups of sugar are used for each 1 cup of flour?`, cups(u),
        [cups(Rmul(s, f)), cups(Rdiv(f, s)), cups(Radd(s, f)), cups(R(s[0] * f[0], s[1] + f[1]))],
        [`Find the unit rate: sugar ÷ flour = ${Rs(s)} ÷ ${Rs(f)}.`, `${Rs(s)} × ${f[1]}/${f[0]} = ${Rs(u)}.`, `So it's ${cups(u)} of sugar for each cup of flour.`], { fill: false });
    }],
    [() => {
      const k = pick([1.5, 2.5, 0.75, 1.25, 3.5, 4.5, 2.25]), xs = pick([4, 2, 6, 8]), p = [xs, r4(k * xs)];
      const xmax = 10, ymax = Math.ceil((k * 10) / 5) * 5, ystep = ymax <= 20 ? 2 : 5;
      const fruit = pick(["apples", "grapes", "cherries", "pears"]), C = (v) => money(v, true);
      return Q(`The graph shows the cost of buying ${fruit}. What is the cost per pound?`, C(k), [C(r4(xs / p[1])), C(p[1]), C(r4(p[1] - xs)), C(r4(k * 2))],
        [`The line goes through (0, 0), so the cost is proportional to the weight.`, `The point ${pt(p[0], p[1])} means ${xs} pounds cost ${C(p[1])}.`, `Cost per pound = ${C(p[1])} ÷ ${xs} = ${C(k)}.`],
        { figure: figQ1(xmax, 1, ymax, ystep, k, p, "Pounds", "Cost (dollars)") });
    }, () => {
      const k = pick([2, 3, 4, 5, 1.5, 2.5, 6]), xs = pick([[1, 3, 5], [2, 4, 6], [2, 5, 8], [3, 6, 9], [1, 4, 6]]), L = (pairs) => pairs.map(([a, b]) => pt(a, b)).join(", ");
      const good = xs.map((x) => [x, r4(k * x)]), add = xs.map((x, i) => [x, r4(k * xs[0] + (i ? (xs[i] - xs[0]) * (k + 1) : 0))]);
      const plus = xs.map((x) => [x, r4(x + k)]), off = good.map(([a, b], i) => [a, i === 2 ? b + 1 : b]);
      return Q(`Which set of points shows a proportional relationship between x and y?`, L(good), [L(plus), L(off), L(add)],
        [`In a proportional relationship, y ÷ x is the same for every point.`, `For ${L(good)}: ${good.map(([a, b]) => `${num(b)} ÷ ${a} = ${num(k)}`).join(", ")}. Always ${num(k)}.`,
          `In the other sets, y ÷ x changes from point to point, so they aren't proportional.`], { fill: false });
    }],
    [() => {
      const s = pick([2, 3, 4, 5, 6, 8]), w = rand(2, 6) + pick([0, 0.5]), h = rand(2, 5) + pick([0, 0.5]), W = w * s, H = h * s, sq = sqU("feet");
      return Q(`A scale drawing of a room uses the scale 1 inch : ${s} feet. On the drawing, the room is ${num(w)} inches by ${num(h)} inches. What is the actual area of the room?`, sq(W * H),
        [sq(r4(w * h * s)), sq(r4(w * h)), sq(2 * (W + H)), sq(r4((w + h) * s))],
        [`Change each length to feet: ${num(w)} × ${s} = ${num(W)} feet and ${num(h)} × ${s} = ${num(H)} feet.`, `Area = ${num(W)} × ${num(H)} = ${num(W * H)} square feet.`,
          `Multiplying the drawing's area by ${s} doesn't work, because both lengths get multiplied by ${s}.`]);
    }, () => {
      const m = pick([15, 30, 45, 60, 75]), fps = (m * 22) / 15;
      return Q(`A car is going ${m} miles per hour. How many feet per second is that? (1 mile = 5,280 feet)`, `${num(fps)} feet per second`,
        [`${num((m * 5280) / 60)} feet per second`, `${num(r2((m * 3600) / 5280))} feet per second`, `${num(m * 2)} feet per second`, `${num(fps + 22)} feet per second`],
        [`Change miles to feet: ${m} × 5,280 = ${num(m * 5280)} feet per hour.`, `There are 60 × 60 = 3,600 seconds in an hour.`, `${num(m * 5280)} ÷ 3,600 = ${num(fps)} feet per second.`]);
    }],
    [() => {
      let s0, s1, a, ans; do { s0 = pick([4, 6, 8, 12]); s1 = pick([2, 3, 9, 10, 14, 15, 16, 18]); a = R(rand(2, 4) * pick([2, 3, 4]) + rand(1, 3), pick([2, 3, 4])); ans = Rdiv(Rmul(a, [s1, 1]), [s0, 1]); } while (s1 === s0 || a[1] === 1 || ans[1] > 8 || ans[1] === 1);
      return Q(`A recipe for ${s0} servings uses ${cups(a)} of flour. How much flour is needed for ${s1} servings?`, cups(ans),
        [cups(Radd(a, [s1 - s0, 1])), cups(Rdiv(Rmul(a, [s0, 1]), [s1, 1])), cups(Rmul(a, [s1, 1])), cups(Radd(ans, [1, 2]))],
        [`Find the flour for 1 serving: ${Rm(a)} ÷ ${s0} = ${Rs(a)} × 1/${s0} = ${Rs(Rdiv(a, [s0, 1]))} cup.`, `Multiply by ${s1} servings: ${Rs(Rdiv(a, [s0, 1]))} × ${s1} = ${Rs(ans)}${ans[1] > 1 && ans[0] > ans[1] ? ` = ${Rm(ans)}` : ""}. You need ${cups(ans)}.`], { fill: false });
    }, () => {
      const [a, b] = pick([[3, 5], [2, 3], [3, 4], [4, 5], [2, 5], [5, 8]]), [c, d] = pick([[1, 4], [1, 3], [2, 3], [1, 2], [3, 4], [2, 5]]), ans = Rmul([a, b], [c, d]);
      const [grp, sub, who] = pick([["girls", "play soccer", "students in the club"], ["seventh graders", "ride the bus", "students in the club"], ["dogs", "are puppies", "animals at the shelter"]]);
      return Q(`${a}/${b} of the ${who} are ${grp}. ${c}/${d} of the ${grp} ${sub}. What fraction of all the ${who} are ${grp} who ${sub}?`, Rs(ans),
        [Rs(Radd([a, b], [c, d])), `${c}/${d}`, Rs(Rdiv([a, b], [c, d])), Rs(R(a + c, b + d))].filter((w) => w !== Rs(ans)),
        [`You want ${c}/${d} of ${a}/${b} of the group.`, `"Of" means multiply: ${c}/${d} × ${a}/${b} = ${c * a}/${d * b}${Rs(ans) !== `${c * a}/${d * b}` ? ` = ${Rs(ans)}` : ""}.`], { fill: false });
    }],
    [() => {
      const k = pick([0.5, 1.5, 2.5, 0.75, 3, 4, 1.25, 2]), x0 = pick([2, 4, 6, 8]), p = [x0, r4(k * x0)];
      if (!Number.isInteger(p[1] * 2)) return null;
      const ymax = Math.ceil((k * 10) / 5) * 5, ystep = ymax <= 10 ? 1 : ymax <= 20 ? 2 : 5;
      return Q(`The graph shows a proportional relationship. Which equation represents it?`, `y = ${num(k)}x`,
        [Number.isInteger(r4(x0 / p[1]) * 100) ? `y = ${coef(r4(x0 / p[1]))}` : `y = ${coef(k + 1)}`, lineEq(1, r4(p[1] - x0)), `y = ${coef(p[1])}`, `y = x + ${num(k)}`],
        [`A proportional relationship has the form y = kx, where k = y ÷ x.`, `The point ${pt(p[0], p[1])} is on the line: k = ${num(p[1])} ÷ ${x0} = ${num(k)}.`, `So the equation is y = ${num(k)}x.`],
        { figure: figQ1(10, 1, ymax, ystep, k, p, "x", "y"), fill: false });
    }, () => {
      const [item, unit, v] = pick([["cheese", "pound", "c"], ["gas", "gallon", "g"], ["fabric", "yard", "f"], ["rice", "kilogram", "r"]]), k = r2(rand(2, 9) + pick([0.25, 0.5, 0.75, 0.49, 0.99]));
      return Q(`The equation C = ${num(k)}${v} gives the total cost C, in dollars, of ${v} ${unit}s of ${item}. What does ${num(k)} represent?`, `The cost of 1 ${unit} of ${item}`, [],
        [`In C = ${num(k)}${v}, the cost goes up by ${money(k, true)} every time ${v} goes up by 1.`, `When ${v} = 1, C = ${num(k)}. So ${num(k)} is the cost of 1 ${unit}: the unit rate.`],
        { fixed: shuffle([`The cost of 1 ${unit} of ${item}`, `The number of ${unit}s you can buy for $1`, `The total cost of the ${item}`, `The cost of ${num(k)} ${unit}s of ${item}`]) });
    }],
    [() => {
      let a, b, c, d, k, n; do { [a, b] = pick([[2, 3], [3, 5], [1, 2], [2, 5], [3, 4], [1, 3]]); [c, d] = pick([[1, 1], [3, 4], [4, 5], [2, 3], [5, 6]]); k = rand(2, 8); n = (c * b * k - d * a * k) / d; } while (c / d <= a / b || !Number.isInteger(n) || n <= 0);
      const [x, y] = pick([["cats", "dogs"], ["red tiles", "blue tiles"], ["boys", "girls"]]);
      return Q(`At first, the ratio of ${x} to ${y} is ${a} : ${b}. After ${n} more ${x} are added, the ratio is ${c} : ${d}. How many ${y} are there?`, num(b * k),
        [num(a * k), num(a * k + n), num(b * k + n), num(d * k)],
        [`The number of ${y} doesn't change. Call the starting amounts ${a}k ${x} and ${b}k ${y}.`, `After adding: (${a}k + ${n}) : ${b}k = ${c} : ${d}, so ${d}(${a}k + ${n}) = ${c} × ${b}k.`,
          `${d * a}k + ${d * n} = ${c * b}k, so ${c * b - d * a}k = ${d * n} and k = ${k}.`, `${y[0].toUpperCase() + y.slice(1)}: ${b} × ${k} = ${b * k}.`]);
    }, () => {
      let a, b, D, t; do { a = rand(4, 13) * 5; b = rand(4, 13) * 5; t = pick([1.5, 2, 2.5, 3, 4, 0.5]); D = (a + b) * t; } while (a === b || !Number.isInteger(D));
      const [what, u] = pick([["trains", "miles"], ["cyclists", "kilometers"]]), H = (v) => `${num(v)} hours`;
      return Q(`Two ${what} leave the same place at the same time and go in opposite directions. One goes ${a} ${u} per hour and the other goes ${b} ${u} per hour. After how many hours will they be ${num(D)} ${u} apart?`, H(t),
        [H(r4(D / Math.abs(a - b))), H(r4(D / a)), H(r4(D / b)), H(t * 2)],
        [`Going opposite ways, the distance between them grows by ${a} + ${b} = ${a + b} ${u} every hour.`, `Time = ${num(D)} ÷ ${a + b} = ${num(t)} hours.`]);
    }],
    [() => {
      let mpg, D, p, cost; do { mpg = pick([24, 25, 28, 30, 32, 35, 40]); D = rand(3, 20) * mpg / pick([1, 2]); p = pick([3.2, 3.5, 3.6, 3.8, 4, 3.25]); cost = r2((D / mpg) * p); } while (!Number.isInteger(D) || (D / mpg) * 100 % 1);
      const C = (v) => money(v, true);
      return Q(`A car goes ${mpg} miles on 1 gallon of gas. Gas costs ${C(p)} per gallon. How much does the gas cost for a ${num(D)}-mile trip?`, C(cost),
        [C(r2(D / mpg)), C(r2((D * p) / 10)), C(r2(mpg * p)), C(r2(cost + p))],
        [`Gallons needed: ${num(D)} ÷ ${mpg} = ${num(D / mpg)} gallons.`, `Cost: ${num(D / mpg)} × ${C(p)} = ${C(cost)}.`]);
    }, () => {
      const [t1, t2] = shuffle(pick([[6, 3], [4, 12], [10, 15], [12, 6], [20, 30], [6, 12], [3, 6], [12, 4], [15, 30], [9, 18]])), T = (t1 * t2) / (t1 + t2), H = (v) => `${num(v)} hours`;
      return Q(`Pump A can fill a pool in ${t1} hours. Pump B can fill the same pool in ${t2} hours. How long will it take both pumps working together to fill the pool?`, H(T),
        [H((t1 + t2) / 2), H(t1 + t2), H(Math.abs(t1 - t2)), H(Math.min(t1, t2))].filter((w) => w !== H(T)),
        [`In 1 hour, pump A fills 1/${t1} of the pool and pump B fills 1/${t2}.`, `Together they fill 1/${t1} + 1/${t2} = ${Rs(Radd([1, t1], [1, t2]))} of the pool each hour.`,
          `Time = 1 ÷ ${Rs(Radd([1, t1], [1, t2]))} = ${num(T)} hours. Together it has to be faster than either pump alone.`]);
    }],
  ];

  /* ---------- Exponents, roots, and scientific notation ---------- */
  G.exponents = [null,
    [() => {
      const s = rand(4, 12), c = rand(2, 5), plus = Math.random() < 0.6, ans = plus ? s + c : s - c;
      return Q(`What is the value of this expression?\n√${s * s} ${plus ? "+" : "−"} ∛${c ** 3}`, num(ans),
        [num(plus ? s + c * c : s - c * c), num(plus ? r4((s * s) / 2 + c) : r4((s * s) / 2 - c)), num(plus ? s + (c ** 3) / 3 : s - (c ** 3) / 3), num(plus ? ans + 1 : ans - 1)],
        [`√${s * s} asks "what number times itself is ${s * s}?" ${s} × ${s} = ${s * s}, so √${s * s} = ${s}.`, `∛${c ** 3} asks "what number times itself 3 times is ${c ** 3}?" ${c} × ${c} × ${c} = ${c ** 3}, so ∛${c ** 3} = ${c}.`,
          `${s} ${plus ? "+" : "−"} ${c} = ${ans}.`]);
    }, () => {
      const b = pick([2, 3, 4, 5, 10]), k = b === 10 ? rand(1, 3) : b >= 4 ? rand(1, 2) : rand(1, 3), m = rand(2, 6), n = -(m + k), P = b ** k;
      return Q(`What is the value of ${b}${sup(m)} × ${b}${sup(n)}?`, `1/${num(P)}`, [num(-P), num(P), `${b}${sup(m * n)}`, `1/${num(b * k)}`].filter((w) => w !== `1/${num(P)}`),
        [`Same base, so add the exponents: ${m} + (${num(n)}) = ${num(-k)}.`, `${b}${sup(m)} × ${b}${sup(n)} = ${b}${sup(-k)}.`, `A negative exponent means "1 over": ${b}${sup(-k)} = 1/${b}${sup(k)} = 1/${num(P)}.`], { fill: false });
    }],
    [() => {
      const d1 = rand(1, 9), d2 = rand(1, 9), k = rand(3, 7), a = d1 + d2 / 10, N = "0." + "0".repeat(k - 1) + d1 + d2;
      return Q(`How is ${N} written in scientific notation?`, sci(a, -k), [sci(a, k), sci(a, -(k - 1)), sci(a, -(k + 1))],
        [`Scientific notation is a number from 1 to 10 times a power of 10.`, `Move the decimal point to just after the first nonzero digit: ${num(a)}.`,
          `The decimal point moved ${k} places to the right, so the exponent is −${k}: ${sci(a, -k)}. Small numbers have negative exponents.`], { fill: false });
    }, () => {
      const L = pick(["x", "y", "a", "n"]), m = rand(2, 6), n = rand(2, 4), c = pick([1, 2, 3, 5]);
      const C = (k) => (k === 1 ? "" : num(k));
      const inner = c === 1 ? `${L}${sup(m)}` : `${c}${L}${sup(m)}`, ans = `${C(c ** n)}${L}${sup(m * n)}`;
      return Q(`Which expression is equal to (${inner})${sup(n)}?`, ans,
        [`${C(c ** n)}${L}${sup(m + n)}`, c === 1 ? `${n}${L}${sup(m)}` : `${C(c)}${L}${sup(m * n)}`, c === 1 ? `${L}${sup(m * n + 1)}` : `${C(c * n)}${L}${sup(m * n)}`],
        [`A power of a power: multiply the exponents. (${L}${sup(m)})${sup(n)} = ${L}${sup(m * n)}, because ${m} × ${n} = ${m * n}.`,
          ...(c === 1 ? [] : [`The ${c} is raised to the ${n} power too: ${c}${sup(n)} = ${c ** n}.`]), `So (${inner})${sup(n)} = ${ans}.`], { fill: false });
    }],
    [() => {
      const a = rand(3, 12), n = rand(a * a + 2, (a + 1) ** 2 - 2), r = Math.round(Math.sqrt(n) * 10) / 10;
      return Q(`Which number is closest to √${n}?`, num(r), [num(r4(r + 0.5)), num(r4(r - 0.5)), num(r4(n / 2))],
        [`Find the perfect squares on each side: ${a}² = ${a * a} and ${a + 1}² = ${(a + 1) ** 2}. So √${n} is between ${a} and ${a + 1}.`,
          `${n} is ${n - a * a} more than ${a * a}, out of the ${2 * a + 1} numbers between ${a * a} and ${(a + 1) ** 2}, so √${n} is ${n - a * a < a + 0.5 ? `closer to ${a}` : `closer to ${a + 1}`}.`,
          `Check: ${num(r)}² = ${num(r4(r * r))}, which is very close to ${n}.`]);
    }, () => {
      const b = rand(2, 9), c = pick([2, 3, 4, 5]), k = c === 2 ? rand(1, 4) : rand(1, 2), P = c ** k, ans = R(P + 1, P);
      return Q(`What is the value of ${b}⁰ + ${c}${sup(-k)}?`, Rm(ans), [`1/${P}`, `${b} 1/${P}`, num(1 - P), num(1 + P)],
        [`Any nonzero number to the 0 power is 1, so ${b}⁰ = 1.`, `A negative exponent means "1 over": ${c}${sup(-k)} = 1/${c}${sup(k)} = 1/${P}.`, `1 + 1/${P} = ${Rm(ans)}.`], { fill: false });
    }],
    [() => {
      let a, b, m, n; do { a = pick([1.5, 2, 2.5, 3, 4, 1.2, 6, 5]); b = pick([2, 3, 4, 1.5, 2.5, 5, 8]); m = rand(2, 7); n = rand(2, 6); } while (!Number.isInteger(r4(a * b * 100)) || a * b === 10);
      const p = r4(a * b), big = p >= 10, c = big ? r4(p / 10) : p, e = big ? m + n + 1 : m + n;
      return Q(`What is (${sci(a, m)}) × (${sci(b, n)})? Write the answer in scientific notation.`, sci(c, e),
        [sci(c, big ? m + n : m + n + 1), sci(r4(a + b), m + n), sci(c, m * n)].filter((w) => w !== sci(c, e)),
        [`Multiply the numbers: ${num(a)} × ${num(b)} = ${num(p)}.`, `Multiply the powers of 10 by adding the exponents: 10${sup(m)} × 10${sup(n)} = 10${sup(m + n)}.`,
          big ? `${num(p)} × 10${sup(m + n)} isn't scientific notation, because ${num(p)} is more than 10. ${num(p)} = ${num(c)} × 10, so the answer is ${sci(c, e)}.` : `The answer is ${sci(c, e)}.`], { fill: false });
    }, () => {
      let a, b, m, n; do { a = pick([1.2, 2.4, 3, 4.5, 6, 8, 9, 1.5, 2]); b = pick([2, 3, 4, 1.5, 5, 6, 8]); m = rand(6, 11); n = rand(2, 5); } while (!Number.isInteger(r4((a / b) * 100)) || a === b);
      const q = r4(a / b), small = q < 1, c = small ? r4(q * 10) : q, e = small ? m - n - 1 : m - n;
      return Q(`What is (${sci(a, m)}) ÷ (${sci(b, n)})? Write the answer in scientific notation.`, sci(c, e),
        [sci(c, small ? m - n : m - n - 1), sci(c, m + n), sci(c, small ? m - n - 2 : m - n + 1)].filter((w) => w !== sci(c, e)),
        [`Divide the numbers: ${num(a)} ÷ ${num(b)} = ${num(q)}.`, `Divide the powers of 10 by subtracting the exponents: 10${sup(m)} ÷ 10${sup(n)} = 10${sup(m - n)}.`,
          small ? `${num(q)} is less than 1, so rewrite it: ${num(q)} = ${num(c)} × 10${sup(-1)}. The answer is ${sci(c, e)}.` : `The answer is ${sci(c, e)}.`], { fill: false });
    }],
    [() => {
      const L = pick(["x", "y", "a", "n"]), mul = Math.random() < 0.5;
      if (mul) {
        const a = rand(2, 7), b = rand(2, 6), m = rand(2, 6), n = rand(2, 6);
        return Q(`Which expression is equal to (${a}${L}${sup(m)})(${b}${L}${sup(n)})?`, `${a * b}${L}${sup(m + n)}`,
          [`${a + b}${L}${sup(m + n)}`, `${a * b}${L}${sup(m * n)}`, `${a + b}${L}${sup(m * n)}`],
          [`Multiply the numbers: ${a} × ${b} = ${a * b}.`, `Multiply the powers of ${L} by adding exponents: ${L}${sup(m)} × ${L}${sup(n)} = ${L}${sup(m + n)}.`, `So the product is ${a * b}${L}${sup(m + n)}.`], { fill: false });
      }
      const b = rand(2, 6), q = rand(2, 7), n = rand(2, 4), m = n + rand(2, 6), a = b * q;
      return Q(`Which expression is equal to ${a}${L}${sup(m)} ÷ ${b}${L}${sup(n)}?`, `${q}${L}${sup(m - n)}`,
        [`${q}${L}${sup(m + n)}`, `${a - b}${L}${sup(m - n)}`, m % n === 0 && m / n !== m - n ? `${q}${L}${sup(m / n)}` : `${q}${L}${sup(m - n + 1)}`],
        [`Divide the numbers: ${a} ÷ ${b} = ${q}.`, `Divide the powers of ${L} by subtracting exponents: ${L}${sup(m)} ÷ ${L}${sup(n)} = ${L}${sup(m - n)}.`, `So the quotient is ${q}${L}${sup(m - n)}.`], { fill: false });
    }, () => {
      if (Math.random() < 0.5) {
        const c = rand(2, 6), v = -(c ** 3);
        return Q(`What value of x makes this equation true?\nx³ = ${num(v)}`, num(-c), [num(c), num(r4(v / 3)), num(-(c * c)), num(-c - 1)],
          [`x³ means x × x × x.`, `${c} × ${c} × ${c} = ${c ** 3}, and a negative times itself 3 times is negative: (${num(-c)})(${num(-c)})(${num(-c)}) = ${num(v)}.`, `So x = ∛(${num(v)}) = ${num(-c)}.`]);
      }
      let p, q; do { p = rand(1, 5); q = rand(2, 6); } while (gcd(p, q) > 1);
      return Q(`What value of x makes this equation true?\nx³ = ${p ** 3}/${q ** 3}`, `${p}/${q}`, [`${p ** 3}/${q * 3}`, `${p}/${q * 3}`, `${p * p}/${q * q}`, `${q}/${p}`].filter((w) => w !== `${p}/${q}`),
        [`Take the cube root of the top and the bottom.`, `∛${p ** 3} = ${p} and ∛${q ** 3} = ${q}.`, `So x = ${p}/${q}. Check: (${p}/${q})³ = ${p ** 3}/${q ** 3}.`], { fill: false });
    }],
    [() => {
      let a, b, m; do { a = r4(rand(10, 85) / 10); b = r4(rand(11, 95) / 10); m = rand(3, 8); } while (a + b / 10 >= 10 || Number.isInteger(a) && Number.isInteger(b));
      const s = r4(a + b / 10);
      return Q(`What is (${sci(a, m)}) + (${sci(b, m - 1)})? Write the answer in scientific notation.`, sci(s, m),
        [sci(r4(a + b), m), sci(r4(a + b), m - 1), sci(s, m - 1)].filter((w) => w !== sci(s, m)),
        [`You can only add the numbers in front when the powers of 10 match.`, `Rewrite ${sci(b, m - 1)} as ${sci(r4(b / 10), m)}.`, `Add: ${num(a)} + ${num(r4(b / 10))} = ${num(s)}, so the sum is ${sci(s, m)}.`], { fill: false });
    }, () => {
      const d = pick([1.5, 4.5, 6, 9, 2.4, 1.2, 7.5, 3.6]), k = rand(9, 12), t = r4((d / 3) * 10 ** (k - 8));
      return Q(`Light travels about 3 × 10⁸ meters per second. About how many seconds does it take light to travel ${sci(d, k)} meters?`, `${num(t)} seconds`,
        [`${num(t * 10)} seconds`, `${num(r4(t / 10))} seconds`, `${num(r4(d * 3 * 10 ** (k - 8)))} seconds`],
        [`Time = distance ÷ speed = (${sci(d, k)}) ÷ (3 × 10⁸).`, `${num(d)} ÷ 3 = ${num(r4(d / 3))} and 10${sup(k)} ÷ 10⁸ = 10${sup(k - 8)}.`, `${num(r4(d / 3))} × 10${sup(k - 8)} = ${num(t)} seconds.`]);
    }],
    [() => {
      const b = pick([2, 3, 5, 7]), a = rand(2, 6), x = rand(2, 7), c = a + x;
      if (Math.random() < 0.5) return Q(`What value of x makes this equation true?\n${b}ˣ × ${b}${sup(a)} = ${b}${sup(c)}`, num(x), [num(c + a), Number.isInteger(c / a) ? num(c / a) : num(x + 1), num(c), num(c * a)],
        [`Same base, so the exponents add: ${b}ˣ × ${b}${sup(a)} is ${b} to the power x + ${a}.`, `That has to equal ${b}${sup(c)}, so x + ${a} = ${c}.`, `x = ${c} − ${a} = ${x}.`]);
      const p = rand(2, 4), y = rand(2, 5);
      return Q(`What value of x makes this equation true?\n(${b}${sup(p)})ˣ = ${b}${sup(p * y)}`, num(y), [num(p * y - p), num(p * y + p), num(p * y), num(y + 1)],
        [`A power of a power: multiply the exponents. (${b}${sup(p)})ˣ = ${b} to the power ${p}x.`, `So ${p}x = ${p * y}.`, `x = ${p * y} ÷ ${p} = ${y}.`]);
    }, () => {
      const b = pick([2, 3]), p = rand(1, 3), n = rand(3, 6), k = 2, E0 = k * (n - p), r = rand(Math.max(1, E0 - 3), E0 + 1), E = E0 - r;
      const val = (e) => (e >= 0 ? num(b ** e) : `1/${num(b ** -e)}`);
      const w1 = n - p - r, w2 = k * n - p - r, w3 = k * (n + p) - r;
      return Q(`What is the value of this expression?\n(${b}${sup(-p)} × ${b}${sup(n)})² ÷ ${b}${sup(r)}`, val(E),
        [val(w1), val(w2), val(w3), val(E + 1)],
        [`Inside the parentheses, add exponents: −${p} + ${n} = ${n - p}, so it's (${b}${sup(n - p)})².`, `Power of a power: ${b}${sup(n - p)} squared = ${b}${sup(E0)}.`,
          `Divide by subtracting exponents: ${b}${sup(E0)} ÷ ${b}${sup(r)} = ${b}${sup(E)}.`, `${b}${sup(E)} = ${val(E)}.`]);
    }],
  ];

  /* ---------- Equations, inequalities, and functions ---------- */
  const FLIP = { ">": "<", "<": ">", "≥": "≤", "≤": "≥" };
  G.equations = [null,
    [() => {
      const a = rand(2, 9), k = pick([-1, 1]) * rand(1, 9), b = rand(2, 12), minus = Math.random() < 0.5, c = minus ? k - b : k + b, x = a * k;
      return Q(`Solve for x:\nx/${a} ${minus ? "−" : "+"} ${b} = ${num(c)}`, num(x),
        [Number.isInteger(c / a) ? num(c / a - (minus ? -b : b)) : num(-x), num(a * (minus ? c - b : c + b)), num(-x), num(x + a)],
        [minus ? `Undo subtracting ${b}: add ${b} to both sides. x/${a} = ${num(c)} + ${b} = ${num(k)}.` : `Undo adding ${b}: subtract ${b} from both sides. x/${a} = ${num(c)} − ${b} = ${num(k)}.`,
          `Undo dividing by ${a}: multiply both sides by ${a}. x = ${num(k)} × ${a} = ${num(x)}.`, `Check: ${num(x)} ÷ ${a} ${minus ? "−" : "+"} ${b} = ${num(c)}.`]);
    }, () => {
      const a = rand(2, 9), x = pick([-1, 1]) * rand(1, 10), b = rand(-15, 15) || 7, c = -a * x + b;
      return Q(`Solve for x:\n${num(-a)}x ${b < 0 ? "−" : "+"} ${Math.abs(b)} = ${num(c)}`, num(x),
        [num(-x), Number.isInteger((c + b) / -a) && (c + b) / -a !== x ? num((c + b) / -a) : num(x + 1), Number.isInteger((c - b) / a) && (c - b) / a !== x ? num((c - b) / a) : num(x - 1), num(c - b)],
        [`${b < 0 ? `Add ${-b} to` : `Subtract ${b} from`} both sides: ${num(-a)}x = ${num(c - b)}.`, `Divide both sides by ${num(-a)}: x = ${num(c - b)} ÷ (${num(-a)}) = ${num(x)}.`,
          `Watch the sign: dividing by a negative number changes the sign.`]);
    }],
    [() => {
      const p = rand(6, 25), f = rand(3, 15), t = rand(3, 12), T = p * t + f, [thing, fee] = pick([["ticket", "parking fee"], ["pizza", "delivery fee"], ["T-shirt", "shipping fee"]]);
      return Q(`Each ${thing} costs $${p}, and there is a one-time $${f} ${fee}. The total cost is $${T}. Which equation can be used to find t, the number of ${thing}s?`, `${p}t + ${f} = ${T}`,
        [`${f}t + ${p} = ${T}`, `${p}(t + ${f}) = ${T}`, `${p}t − ${f} = ${T}`],
        [`Each ${thing} costs $${p}, so t of them cost ${p}t.`, `The $${f} fee is paid once, so add it: ${p}t + ${f}.`, `The total is $${T}: ${p}t + ${f} = ${T}. (Then t = ${t}.)`], { fill: false });
    }, () => {
      let a, b, c, d; do { a = rand(2, 5); b = rand(2, 6); c = rand(1, 8); d = rand(1, 9); } while (a * b - d === 0 || a * b - d === b - d || d === a * b);
      const X = a * b - d, show = (k, cst) => `${k === 0 ? "" : coef(k)}${cst < 0 ? ` − ${num(-cst)}` : ` + ${num(cst)}`}`;
      return Q(`Which expression is equivalent to ${a}(${b}x − ${c}) − ${coef(d)}?`, show(X, -a * c),
        [show(X, -c), show(a * b + d, -a * c), show(b - d, -a * c), show(X, a * c)].filter((w) => w !== show(X, -a * c)),
        [`Distribute the ${a}: ${a} × ${b}x = ${a * b}x and ${a} × ${c} = ${a * c}. That gives ${a * b}x − ${a * c} − ${coef(d)}.`, `Combine like terms: ${a * b}x − ${coef(d)} = ${coef(X)}.`, `So it's ${show(X, -a * c)}.`], { fill: false });
    }],
    [() => {
      let a, b, c, x, d; do { a = rand(2, 6); b = rand(1, 8); c = pick([-1, 1]) * rand(1, 5); x = rand(-4, 9); d = a * (x - b) + c * x; } while (a + c === 0 || x === 0);
      const w1 = (d + b) % (a + c) === 0 ? num((d + b) / (a + c)) : null, w2 = (d - a * b) % (a + c) === 0 ? num((d - a * b) / (a + c)) : null;
      return Q(`Solve for x:\n${a}(x − ${b}) ${c < 0 ? "−" : "+"} ${coef(Math.abs(c))} = ${num(d)}`, num(x), [w1, w2, num(-x), num(x + 2)],
        [`Distribute: ${a}x − ${a * b} ${c < 0 ? "−" : "+"} ${coef(Math.abs(c))} = ${num(d)}.`, `Combine like terms: ${coef(a + c)} − ${a * b} = ${num(d)}.`,
          `Add ${a * b} to both sides: ${coef(a + c)} = ${num(d + a * b)}.`, a + c === 1 ? `So x = ${num(x)}.` : `Divide by ${num(a + c)}: x = ${num(x)}.`]);
    }, () => {
      const a = rand(2, 6), k = rand(-6, 6), b = pick([-1, 1]) * rand(1, 12), op = pick([">", "<", "≥", "≤"]), c = -a * k + b;
      return Q(`Which inequality is the solution to ${num(-a)}x ${b < 0 ? "−" : "+"} ${Math.abs(b)} ${op} ${num(c)}?`, `x ${FLIP[op]} ${num(k)}`,
        [`x ${op} ${num(k)}`, `x ${FLIP[op]} ${num(-k)}`, `x ${op} ${num(-k)}`].filter((w, i, arr) => w !== `x ${FLIP[op]} ${num(k)}` && arr.indexOf(w) === i).concat(k === 0 ? [`x ${FLIP[op]} ${num(c - b)}`, `x ${op} ${num(c - b)}`] : []),
        [`${b < 0 ? `Add ${-b} to` : `Subtract ${b} from`} both sides: ${num(-a)}x ${op} ${num(c - b)}.`, `Divide both sides by ${num(-a)}: x = ${num(c - b)} ÷ (${num(-a)}) = ${num(k)} at the boundary.`,
          `Dividing both sides of an inequality by a negative number flips the sign: ${op} becomes ${FLIP[op]}. So x ${FLIP[op]} ${num(k)}.`], { fill: false });
    }],
    [() => {
      let a, c, x, b, d; do { a = pick([0.5, 1.5, 2.5, 0.2, 0.4, 1.2, 0.75]); c = pick([2, 3, 4, 1.5, 0.5, 2.5, 3.5]); x = rand(2, 12); b = rand(1, 15); d = r4(a * x + b - c * x); } while (a === c || !Number.isInteger(d * 2) || d === 0);
      const sgn = (v) => (v < 0 ? ` − ${num(-v)}` : ` + ${num(v)}`), lo = Math.min(a, c), hi = Math.max(a, c);
      return Q(`Solve for x:\n${num(a)}x + ${b} = ${num(c)}x${sgn(d)}`, num(x),
        [Number.isInteger(r4((b + d) / (a + c)) * 10) && r4((b + d) / (a + c)) !== x ? num(r4((b + d) / (a + c))) : num(x + 2), num(-x), num(x * 10), num(x + 1)],
        [`Get the x terms on one side: subtract ${num(lo)}x from both sides.`, a < c ? `${b} = ${num(r4(c - a))}x${sgn(d)}.` : `${num(r4(a - c))}x + ${b} = ${num(d)}.`,
          a < c ? `${d < 0 ? "Add" : "Subtract"} ${num(Math.abs(d))}: ${num(r4(b - d))} = ${num(r4(c - a))}x.` : `Subtract ${b}: ${num(r4(a - c))}x = ${num(r4(d - b))}.`,
          `Divide: x = ${num(x)}. Check: ${num(a)}(${x}) + ${b} = ${num(r4(a * x + b))} and ${num(c)}(${x})${sgn(d)} = ${num(r4(c * x + d))}.`]);
    }, () => {
      let F, r, s, m; do { F = rand(2, 8) * 5; r = pick([0.05, 0.1, 0.15, 0.2, 0.25]); s = pick([0.2, 0.25, 0.3, 0.35, 0.4, 0.5]); m = F / (s - r); } while (s <= r || !Number.isInteger(r4(m)));
      m = r4(m);
      const C = (v) => money(v, true);
      return Q(`Plan A costs ${money(F)} a month plus ${C(r)} per minute. Plan B costs ${C(s)} per minute with no monthly fee. For how many minutes do the two plans cost the same?`, `${num(m)} minutes`,
        [`${num(r4(F / s))} minutes`, `${num(r4(F / r))} minutes`, `${num(r4(F / (s + r)))} minutes`, `${num(m + 20)} minutes`],
        [`Write an equation: ${F} + ${num(r)}m = ${num(s)}m.`, `Subtract ${num(r)}m from both sides: ${F} = ${num(r4(s - r))}m.`, `m = ${F} ÷ ${num(r4(s - r))} = ${num(m)} minutes.`]);
    }],
    [() => {
      let m, b; do { m = pick([2, 3, 4, 5, -2, -3, 1.5, 2.5, -1.5, 0.5]); b = rand(-8, 12); } while (b === 0);
      const s = pick([1, 2]), x0 = rand(0, 3), xs = [0, 1, 2, 3].map((i) => x0 + i * s), ys = xs.map((x) => r4(m * x + b));
      if (ys.some((y) => !Number.isInteger(y))) return null;
      return Q(`The table shows a linear relationship. What is the rate of change (slope)?`, num(m), [num(r4(1 / m)), num(r4(m * s)) === num(m) ? num(-m) : num(r4(m * s)), num(b), num(-m)],
        [`Rate of change = change in y ÷ change in x.`, `Each time x goes up by ${s}, y changes by ${num(ys[1])} − ${par(ys[0])} = ${num(r4(ys[1] - ys[0]))}.`, `${num(r4(ys[1] - ys[0]))} ÷ ${s} = ${num(m)}.`],
        { figure: table([["x", ...xs.map(num)], ["y", ...ys.map(num)]]) });
    }, () => {
      let p1, p2, m; do { p1 = { x: rand(-5, 2), y: rand(-5, 5) }; const dx = rand(1, 4), dy = pick([-1, 1]) * rand(1, 5); p2 = { x: p1.x + dx, y: p1.y + dy }; m = R(dy, dx); } while (Math.abs(p2.y) > 6 || p2.x > 6 || Math.abs(p1.y) > 6);
      return Q(`What is the slope of the line on the graph?`, Rs(m), [Rs([-m[0], m[1]]), Rs(R(m[1], m[0])), Rs(R(-m[1], m[0])), Rs(R(m[0] + (m[0] > 0 ? 1 : -1), m[1]))].filter((w) => w !== Rs(m)),
        [`Pick two points on the line: ${pt(p1.x, p1.y)} and ${pt(p2.x, p2.y)}.`, `Rise: ${num(p2.y)} − ${par(p1.y)} = ${num(p2.y - p1.y)}. Run: ${num(p2.x)} − ${par(p1.x)} = ${num(p2.x - p1.x)}.`,
          `Slope = rise ÷ run = ${num(p2.y - p1.y)}/${num(p2.x - p1.x)} = ${Rs(m)}. The line goes ${m[0] > 0 ? "up" : "down"} from left to right, so the slope is ${m[0] > 0 ? "positive" : "negative"}.`],
        { figure: figGridLine(p1, p2), fill: false });
    }, () => {
      const [what, per, once] = pick([["renting a kayak", "per hour", "fee"], ["a plumber's visit", "per hour", "trip charge"], ["a phone plan", "per month", "activation fee"], ["a party room", "per hour", "cleaning fee"]]);
      const m = rand(3, 12) * 5, b = rand(2, 12) * 5, u = per === "per month" ? "months" : "hours", askB = Math.random() < 0.5;
      const ans = askB ? `A one-time ${once} of $${b}` : `The cost ${per}, $${m}`;
      return Q(`The equation y = ${m}x + ${b} gives the total cost y, in dollars, of ${what} for x ${u}. What does the ${askB ? b : m} represent?`, ans, [],
        [`In y = mx + b, m is the rate of change and b is the starting value (the y-intercept).`, askB ? `When x = 0, y = ${b}. You pay $${b} before any time is used, so it's a one-time ${once}.` : `Every time x goes up by 1, y goes up by ${m}. So $${m} is the cost ${per}.`],
        { fixed: shuffle([`A one-time ${once} of $${b}`, `The cost ${per}, $${m}`, `The total cost for ${askB ? b : m} ${u}`, `The number of ${u}`].filter((w, i, a) => a.indexOf(w) === i)) });
    }],
    [() => {
      let m, b, x1, x2; do { m = pick([-4, -3, -2, -1, 1, 2, 3, 4]); b = rand(-6, 8); x1 = rand(-3, 3); x2 = x1 + rand(1, 4); } while (b === m || b === -m || x1 === 0 || b === m * x1 + b - m);
      const y1 = m * x1 + b, y2 = m * x2 + b;
      return Q(`Which equation describes the line that passes through ${pt(x1, y1)} and ${pt(x2, y2)}?`, lineEq(m, b),
        [lineEq(-m, b), lineEq(m, y1), b ? lineEq(b, m) : lineEq(m, m), lineEq(m, -b)].filter((w, i, a) => w !== lineEq(m, b) && a.indexOf(w) === i),
        [`Slope: m = (${num(y2)} − ${par(y1)}) ÷ (${num(x2)} − ${par(x1)}) = ${num(y2 - y1)} ÷ ${x2 - x1} = ${num(m)}.`, `Use y = mx + b with the point ${pt(x1, y1)}: ${num(y1)} = ${num(m)}(${num(x1)}) + b, so ${num(y1)} = ${num(m * x1)} + b.`,
          `b = ${num(y1)} − ${par(m * x1)} = ${num(b)}. The equation is ${lineEq(m, b)}.`], { fill: false });
    }, () => {
      const xs = shuffle([-3, -2, -1, 0, 1, 2, 3, 4, 5]).slice(0, 4), ys = () => rand(-5, 9), L = (ps) => ps.map(([x, y]) => pt(x, y)).join(", ");
      const good = xs.map((x) => [x, ys()]);
      const bad = () => { const p = xs.map((x) => [x, ys()]); const i = rand(1, 3); let y; do { y = ys(); } while (y === p[0][1]); p[i] = [p[0][0], y]; return shuffle(p); };
      return Q(`Which set of ordered pairs represents a function?`, L(good), [L(bad()), L(bad()), L(bad())],
        [`In a function, each input (x) has exactly one output (y).`, `So no x-value can appear twice with different y-values.`, `In ${L(good)}, every x-value is different, so it's a function. Each other set repeats an x-value with a different y-value.`], { fill: false });
    }, () => {
      let p, f, B, t; do { p = pick([4.5, 3.5, 2.75, 6.5, 5.25, 7.5]); f = rand(2, 9); B = rand(4, 12) * 5; t = Math.floor((B - f) / p); } while (t < 4 || (B - f) / p === t);
      const nm = name();
      return Q(`Tickets cost ${money(p, true)} each, plus a ${money(f)} service fee for the whole order. ${nm} can spend at most ${money(B)}. What is the greatest number of tickets ${nm} can buy?`, num(t),
        [num(t + 1), num(Math.floor(B / p)) === num(t) ? num(t - 1) : num(Math.floor(B / p)), num(Math.floor((B + f) / p)) === num(t + 1) ? num(t + 2) : num(Math.floor((B + f) / p))],
        [`Write an inequality: ${num(p)}t + ${f} ≤ ${B}.`, `Subtract ${f}: ${num(p)}t ≤ ${B - f}.`, `Divide by ${num(p)}: t ≤ ${num(r2((B - f) / p))}.`,
          `t has to be a whole number, so round down: ${nm} can buy at most ${t} tickets. Rounding up would cost too much.`]);
    }],
    [() => {
      let m1, m2, x0, y0, b1, b2; do { m1 = rand(-4, 4); m2 = rand(-4, 4); x0 = rand(-4, 5); y0 = rand(-6, 8); b1 = y0 - m1 * x0; b2 = y0 - m2 * x0; } while (m1 === m2 || !m1 || !m2 || x0 === y0 || Math.abs(b1) > 15 || Math.abs(b2) > 15);
      return Q(`What is the solution to this system of equations?\n${lineEq(m1, b1)}\n${lineEq(m2, b2)}`, pt(x0, y0),
        [pt(y0, x0), pt(-x0, y0), pt(x0, m1 * x0 - b1) === pt(x0, y0) ? pt(x0, y0 + 2) : pt(x0, m1 * x0 - b1), pt(0, b1)].filter((w, i, a) => w !== pt(x0, y0) && a.indexOf(w) === i),
        [`At the solution, both equations give the same y, so set them equal: ${lineEq(m1, b1).slice(4)} = ${lineEq(m2, b2).slice(4)}.`,
          `Solve: ${coef(m1 - m2)} = ${num(b2 - b1)}, so x = ${num(x0)}.`, `Put x = ${num(x0)} in the first equation: y = ${num(m1)}(${num(x0)})${signed(b1)} = ${num(y0)}.`, `The solution is ${pt(x0, y0)}. It's the point where the two lines cross.`], { fill: false });
    }, () => {
      const a = rand(2, 6), b = rand(1, 9), kind = rand(0, 2), lhs = `${a}(x + ${b})`;
      let rhs, ans, why;
      if (kind === 0) { rhs = `${coef(a)} + ${a * b}`; ans = "Infinitely many solutions"; why = `Both sides are the same: ${coef(a)} + ${a * b} = ${coef(a)} + ${a * b}. Every value of x works.`; }
      else if (kind === 1) { const c = a * b + pick([-1, 1]) * rand(1, Math.min(5, a * b - 1)); rhs = `${coef(a)} + ${c}`; ans = "No solution"; why = `That would mean ${a * b} = ${c}, which is never true. No value of x works.`; }
      else { const c = a + pick([1, 2, -1]), d = rand(1, 12); rhs = `${coef(c)} + ${d}`; ans = "Exactly one solution"; why = `The x terms have different coefficients (${a} and ${c}), so you can solve for one value of x.`; }
      return Q(`How many solutions does this equation have?\n${lhs} = ${rhs}`, ans, [],
        [`Distribute the left side: ${a}(x + ${b}) = ${coef(a)} + ${a * b}.`, `Now compare it with ${rhs}.`, why], { fixed: ["No solution", "Exactly one solution", "Exactly two solutions", "Infinitely many solutions"] });
    }, () => {
      let A, C, N, ad; do { A = rand(6, 15); C = rand(3, A - 2); N = rand(12, 40); ad = rand(2, N - 2); } while (false);
      const T = A * ad + C * (N - ad);
      return Q(`A school play sold ${N} tickets for $${num(T)} in all. Adult tickets cost $${A} and student tickets cost $${C}. How many adult tickets were sold?`, num(ad),
        [num(N - ad), num(Math.floor(T / A)) === num(ad) ? num(ad + 1) : num(Math.floor(T / A)), num(Math.round(N / 2)) === num(ad) ? num(ad + 2) : num(Math.round(N / 2))],
        [`Let a = adult tickets and s = student tickets: a + s = ${N} and ${A}a + ${C}s = ${T}.`, `Replace s with ${N} − a: ${A}a + ${C}(${N} − a) = ${T}, so ${A - C}a + ${C * N} = ${T}.`,
          `${A - C}a = ${T - C * N}, so a = ${ad}.`, `Check: ${ad} × $${A} + ${N - ad} × $${C} = $${T}.`]);
    }],
  ];

  /* ---------- Geometry ---------- */
  const UNITS = [["cm", "centimeters"], ["in", "inches"], ["ft", "feet"], ["m", "meters"]];
  const PI = 3.14;
  G.geometry = [null,
    [() => {
      let b1, b2, h; do { b1 = rand(8, 18); b2 = rand(3, b1 - 3); h = rand(3, 10); } while (((b1 + b2) * h) % 2);
      const [u, U] = pick(UNITS), sq = sqU(U), A = ((b1 + b2) * h) / 2;
      return Q(`What is the area of the trapezoid?`, sq(A), [sq((b1 + b2) * h), sq(b1 * h), sq((b1 * b2 * h) / 2), sq(b1 + b2 + h)],
        [`Area of a trapezoid = ½ × (base 1 + base 2) × height.`, `Add the bases: ${b1} + ${b2} = ${b1 + b2}.`, `½ × ${b1 + b2} × ${h} = ${A}. The area is ${sq(A)}.`], { figure: figTrap(b1, b2, h, u) });
    }, () => {
      let b, h; do { b = rand(4, 16); h = rand(3, 14); } while ((b * h) % 2 || b === h);
      const [, U] = pick(UNITS), A = (b * h) / 2, ln = lnU(U);
      return Q(`A triangle has an area of ${A} square ${U} and a base of ${b} ${U}. What is its height?`, ln(h), [ln(r4(A / b)), ln(A * 2), ln(A - b), ln(h * 2)],
        [`Area = ½ × base × height, so ${A} = ½ × ${b} × h.`, `½ × ${b} = ${b / 2}, so ${A} = ${b / 2}h.`, `h = ${A} ÷ ${b / 2} = ${h}. The height is ${ln(h)}.`]);
    }],
    [() => {
      let a; do { a = rand(30, 150); } while (Math.abs(a - 90) < 12);
      const vert = Math.random() < 0.45, ans = vert ? a : 180 - a;
      return Q(`Two lines cross as shown. What is the value of x?`, deg(ans), [deg(vert ? 180 - a : a), deg(Math.abs(90 - a)), deg(360 - a), deg(ans + 10)],
        vert ? [`x and the ${a}° angle are across from each other. They're vertical angles.`, `Vertical angles are equal, so x = ${a}°.`]
          : [`x and the ${a}° angle are next to each other on a straight line.`, `They add up to 180°: x + ${a}° = 180°.`, `x = 180° − ${a}° = ${180 - a}°.`], { figure: figX(a, vert) });
    }, () => {
      const sup180 = Math.random() < 0.6, T = sup180 ? 180 : 90;
      let p, q, r, s, x; do { p = rand(2, 6); q = rand(1, 5); r = rand(-10, 25); s = rand(-10, 25); x = (T - r - s) / (p + q); } while (!Number.isInteger(x) || p * x + r <= 5 || q * x + s <= 5 || p * x + r === q * x + s);
      const E = (k, c) => `(${coef(k)}${c < 0 ? ` − ${-c}` : c ? ` + ${c}` : ""})°`, other = sup180 ? 90 : 180, wx = (other - r - s) / (p + q);
      return Q(`Two angles are ${sup180 ? "supplementary" : "complementary"}. One measures ${E(p, r)} and the other measures ${E(q, s)}. What is the value of x?`, num(x),
        [Number.isInteger(wx) && wx > 0 ? num(wx) : num(x + 5), num(p * x + r), num(x - 2), num(r4((T - r - s) / p))],
        [`${sup180 ? "Supplementary" : "Complementary"} angles add up to ${T}°.`, `${E(p, r).slice(1, -2)} + ${E(q, s).slice(1, -2)} = ${T}, so ${coef(p + q)}${r + s < 0 ? ` − ${-(r + s)}` : r + s ? ` + ${r + s}` : ""} = ${T}.`,
          `${p + q}x = ${T - r - s}, so x = ${x}.`, `Check: ${p * x + r}° + ${q * x + s}° = ${T}°.`]);
    }],
    [() => {
      const [u, U] = pick(UNITS.slice(0, 3)), cu = cuU(U);
      let L, W, H; do { L = R(2 * rand(2, 8) + 1, 2); W = R(rand(2, 6), 1); H = Math.random() < 0.5 ? R(2 * rand(1, 5) + 1, 2) : R(rand(2, 7), 1); } while (false);
      const V = Rmul(Rmul(L, W), H), Ln = (r) => r[0] / r[1];
      return Q(`What is the volume of the rectangular prism?`, cu(0).replace("0", Rm(V)),
        [Rm(Radd(Radd(L, W), H)), Rm(Rmul(L, W)), Rm(R(Math.floor(Ln(L)) * W[0] * Math.floor(Ln(H)), 1)), Rm(Radd(V, [1, 2]))].filter((w) => w !== Rm(V)).map((w) => cu(0).replace("0", w)),
        [`Volume = length × width × height.`, `${Rm(L)} × ${Rm(W)} = ${Rs(L)} × ${Rs(W)} = ${Rs(Rmul(L, W))}.`, `${Rs(Rmul(L, W))} × ${Rm(H)} = ${Rs(V)}${V[1] > 1 ? ` = ${Rm(V)}` : ""}. The volume is ${Rm(V)} cubic ${U}.`],
        { figure: figPrism(Ln(L), Ln(W), Ln(H), u, [Rm(L), Rm(W), Rm(H)]), fill: false });
    }, () => {
      const s = rand(2, 10), [, U] = pick(UNITS), V = s ** 3;
      return Q(`A cube has a volume of ${num(V)} cubic ${U}. What is its surface area?`, `${num(6 * s * s)} square ${U}`,
        [`${num(s * s)} square ${U}`, `${num(4 * s * s)} square ${U}`, `${num(6 * V)} square ${U}`, `${num(6 * s)} square ${U}`],
        [`Find the edge length: s × s × s = ${num(V)}, so s = ∛${num(V)} = ${s}.`, `Each face is a ${s} by ${s} square with area ${s * s}.`, `A cube has 6 faces: 6 × ${s * s} = ${6 * s * s} square ${U}.`]);
    }, () => {
      let b, h, L; do { b = rand(3, 12); h = rand(2, 10); L = rand(4, 15); } while ((b * h) % 2);
      const [, U] = pick(UNITS), cu = cuU(U), V = (b * h * L) / 2;
      return Q(`A triangular prism is ${L} ${U} long. Its triangle bases each have a base of ${b} ${U} and a height of ${h} ${U}. What is the volume of the prism?`, cu(V),
        [cu(b * h * L), cu((b * h) / 2 + L), cu(b * h + L), cu((b + h) * L)],
        [`Volume of a prism = area of the base × length.`, `The base is a triangle: ½ × ${b} × ${h} = ${(b * h) / 2} square ${U}.`, `${(b * h) / 2} × ${L} = ${V}. The volume is ${cu(V)}.`]);
    }],
    [() => {
      const r = rand(2, 10), [u, U] = pick(UNITS), C = r4(PI * 2 * r), A = r4(PI * r * r);
      return Q(`A circle has a circumference of ${num(C)} ${U}. Use 3.14 for π. What is the area of the circle?`, `${num(A)} square ${U}`,
        [`${num(r4(PI * 4 * r * r))} square ${U}`, `${num(r4(C * 2))} square ${U}`, `${num(r4(PI * r))} square ${U}`, `${num(r4(C * C))} square ${U}`],
        [`Find the diameter: C = π × d, so d = ${num(C)} ÷ 3.14 = ${2 * r}.`, `The radius is half of that: r = ${r}.`, `Area = π × r × r = 3.14 × ${r} × ${r} = ${num(A)} square ${U}.`]);
    }, () => {
      const d = 2 * rand(2, 10), r = d / 2, [, U] = pick(UNITS), A = r4((PI * r * r) / 2);
      return Q(`A garden is shaped like a semicircle (half a circle) with a diameter of ${d} ${U}. Use 3.14 for π. What is the area of the garden?`, `${num(A)} square ${U}`,
        [`${num(r4(PI * r * r))} square ${U}`, `${num(r4((PI * d * d) / 2))} square ${U}`, `${num(r4((PI * d) / 2))} square ${U}`, `${num(r4(PI * r))} square ${U}`],
        [`The radius is half the diameter: ${d} ÷ 2 = ${r}.`, `A whole circle would have area 3.14 × ${r} × ${r} = ${num(r4(PI * r * r))}.`, `Half of that: ${num(r4(PI * r * r))} ÷ 2 = ${num(A)} square ${U}.`]);
    }, () => {
      const r = rand(2, 12), [, U] = pick(UNITS), A = r4(PI * r * r);
      return Q(`A circle has an area of ${num(A)} square ${U}. Use 3.14 for π. What is the diameter of the circle?`, `${2 * r} ${U}`,
        [`${r} ${U}`, `${r * r} ${U}`, `${num(r4(A / PI / 2))} ${U}`, `${2 * r + 2} ${U}`],
        [`Area = π × r × r, so ${num(A)} = 3.14 × r × r.`, `r × r = ${num(A)} ÷ 3.14 = ${r * r}, so r = √${r * r} = ${r}.`, `The diameter is twice the radius: 2 × ${r} = ${2 * r} ${U}.`]);
    }],
    [() => {
      let phi; do { phi = rand(35, 145); } while (Math.abs(phi - 90) < 15);
      const p1 = rand(0, 3), p2 = rand(0, 3), val = (p) => (p % 2 === 0 ? phi : 180 - phi), a = val(p1), ans = val(p2), same = p1 % 2 === p2 % 2;
      const NAMES2 = { "0,0": "corresponding", "1,1": "corresponding", "2,2": "corresponding", "3,3": "corresponding", "2,0": "alternate interior", "0,2": "alternate exterior", "1,3": "alternate exterior", "3,1": "alternate interior" };
      const rel = NAMES2[`${p1},${p2}`];
      return Q(`Lines m and n are parallel. What is the value of x?`, deg(ans), [deg(same ? 180 - a : a), deg(Math.abs(90 - a)), deg(360 - a), deg(ans + 10)],
        [`When a line crosses two parallel lines, the angles at the two crossings match up.`, same ? `x is in the same kind of spot as the ${a}° angle${rel ? ` (they're ${rel} angles)` : ""}, so they are equal.` : `x and the ${a}° angle are not equal: one is acute and one is obtuse, so they add up to 180°.`,
          same ? `x = ${a}°.` : `x = 180° − ${a}° = ${ans}°.`], { figure: figParallel(phi, p1, p2, `${a}°`) });
    }, () => {
      let A, B; do { A = rand(30, 80); B = rand(30, 85); } while (180 - A - B < 30);
      return Q(`One side of the triangle is extended, as shown. What is the value of x?`, deg(A + B), [deg(180 - A - B), deg(180 - A), deg(360 - A - B), deg(180 - B)],
        [`An exterior angle of a triangle equals the sum of the two inside angles that are not next to it.`, `x = ${A}° + ${B}° = ${A + B}°.`,
          `Check: the third inside angle is 180° − ${A + B}° = ${180 - A - B}°, and x + ${180 - A - B}° = 180° because they form a straight line.`], { figure: figExt(A, B) });
    }, () => {
      const [n, nm] = pick([[5, "pentagon"], [6, "hexagon"], [8, "octagon"], [9, "nonagon"], [10, "decagon"], [12, "dodecagon (12 sides)"]]), each = ((n - 2) * 180) / n;
      return Q(`What is the measure of each interior angle of a regular ${nm}?`, deg(each), [deg(360 / n), deg((n - 2) * 180), deg(180 - 360 / n === each ? each + 10 : 180 / n), deg(each - 10)],
        [`The interior angles of a polygon with n sides add up to (n − 2) × 180°.`, `For ${n} sides: (${n} − 2) × 180° = ${(n - 2) * 180}°.`, `A regular polygon has ${n} equal angles: ${(n - 2) * 180}° ÷ ${n} = ${num(each)}°.`]);
    }],
    [() => {
      const r = rand(2, 8), h = rand(3, 12), [u, U] = pick(UNITS), giveD = Math.random() < 0.45, V = r4(PI * r * r * h), cu = cuU(U);
      return Q(`Use 3.14 for π. What is the volume of the cylinder?`, cu(V), [cu(r4(PI * 4 * r * r * h)), cu(r4(2 * PI * r * h)), cu(r4(PI * r * h)), cu(r4(V / 3))],
        [`Volume of a cylinder = π × r × r × h.`, ...(giveD ? [`The radius is half the diameter: ${2 * r} ÷ 2 = ${r}.`] : []), `3.14 × ${r} × ${r} × ${h} = 3.14 × ${r * r * h} = ${num(V)}.`, `The volume is ${cu(V)}.`],
        { figure: figCyl(`${giveD ? 2 * r : r} ${u}`, `${h} ${u}`, giveD ? "d" : "r") });
    }, () => {
      const [dx, dy] = pick([[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]]).map((v) => v * pick([1, -1])), sx = Math.sign(dx), sy = Math.sign(dy);
      const x1 = sx > 0 ? rand(-6, 6 - dx) : rand(-6 - dx, 6), y1 = sy > 0 ? rand(-6, 6 - dy) : rand(-6 - dy, 6), x2 = x1 + dx, y2 = y1 + dy, c = Math.hypot(dx, dy);
      if ([x1, x2, y1, y2].some((v) => Math.abs(v) > 6)) return null;
      return Q(`What is the distance between point A ${pt(x1, y1)} and point B ${pt(x2, y2)}?`, units(c), [units(Math.abs(dx) + Math.abs(dy)), units(dx * dx + dy * dy), units(c + 2), units(Math.abs(dx - dy) || c - 1)],
        [`Draw a right triangle with AB as the hypotenuse.`, `The legs are ${Math.abs(dx)} across and ${Math.abs(dy)} up or down.`, `${Math.abs(dx)}² + ${Math.abs(dy)}² = ${dx * dx} + ${dy * dy} = ${c * c}, so AB = √${c * c} = ${c} units.`],
        { figure: figGrid([{ x: x1, y: y1, label: "A" }, { x: x2, y: y2, label: "B" }]) });
    }, () => {
      const r = rand(2, 9), h = 3 * rand(1, 5), [u, U] = pick(UNITS), V = r4((PI * r * r * h) / 3), cu = cuU(U);
      return Q(`Use 3.14 for π. What is the volume of the cone?`, cu(V), [cu(r4(PI * r * r * h)), cu(r4((PI * r * r * h) / 2)), cu(r4((PI * r * h) / 3)), cu(r4((PI * 4 * r * r * h) / 3))],
        [`Volume of a cone = ⅓ × π × r × r × h. It's ⅓ of a cylinder with the same base and height.`, `3.14 × ${r} × ${r} × ${h} = ${num(r4(PI * r * r * h))}.`, `⅓ of ${num(r4(PI * r * r * h))} is ${num(V)}. The volume is ${cu(V)}.`],
        { figure: figCone(`${r} ${u}`, `${h} ${u}`) });
    }],
    [() => {
      let a, b; do { a = rand(-6, 6); b = rand(-6, 6); } while (!a || !b || Math.abs(a) === Math.abs(b));
      const kind = rand(0, 2), name2 = ["90° clockwise", "90° counterclockwise", "180°"][kind];
      const res = [[b, -a], [-b, a], [-a, -b]], ans = pt(...res[kind]);
      const others = res.filter((_, i) => i !== kind).map((p) => pt(...p)).concat([pt(b, a), pt(a, -b), pt(-a, b)]);
      return Q(`Point P ${pt(a, b)} is rotated ${name2} around the origin. What are the coordinates of the new point?`, ans, others.filter((w, i, arr) => w !== ans && arr.indexOf(w) === i).slice(0, 3),
        [kind === 0 ? `A 90° clockwise rotation sends (x, y) to (y, −x).` : kind === 1 ? `A 90° counterclockwise rotation sends (x, y) to (−y, x).` : `A 180° rotation sends (x, y) to (−x, −y).`,
          `For P ${pt(a, b)}: x = ${num(a)} and y = ${num(b)}.`, `The new point is ${ans}.`], { figure: figGrid([{ x: a, y: b, label: "P" }]), fill: false });
    }, () => {
      let h, s, S; do { h = pick([5, 6, 4, 5.5, 6.5]); s = pick([2, 3, 4, 5, 8, 2.5]); S = rand(3, 15) * s; } while ((h * S / s) % 1 || h === s);
      const T = (h * S) / s, ft = (v) => `${num(v)} feet`;
      return Q(`A ${num(h)}-foot-tall person casts a shadow that is ${num(s)} feet long. At the same time, a tree casts a shadow that is ${num(S)} feet long. How tall is the tree?`, ft(T),
        [ft(r4((S * s) / h)), ft(r4(S + h - s)), ft(r4(h * S)), ft(r4(T + h))],
        [`The person and the tree with their shadows make similar triangles, so the ratios match.`, `height ÷ shadow: ${num(h)}/${num(s)} = tree/${num(S)}.`, `tree = ${num(h)} × ${num(S)} ÷ ${num(s)} = ${num(T)} feet.`]);
    }, () => {
      const k = pick([2, 3, 4, 0.5, 1.5, 2.5]), A = pick([12, 16, 20, 24, 36, 40, 48, 60]), nA = r4(A * k * k), [, U] = pick(UNITS), sq = sqU(U);
      return Q(`A rectangle with an area of ${A} square ${U} is dilated by a scale factor of ${num(k)}. What is the area of the new rectangle?`, sq(nA), [sq(r4(A * k)), sq(r4(A * 2 * k)), sq(r4(A + k)), sq(r4(A * k * k * k))],
        [`A dilation multiplies every length by ${num(k)}.`, `Area uses two lengths, length × width, so the area is multiplied by ${num(k)} × ${num(k)} = ${num(k * k)}.`, `${A} × ${num(k * k)} = ${num(nA)} square ${U}.`]);
    }, () => {
      const r = pick([3, 6, 1.5, 3, 9]), [u, U] = pick(UNITS), V = r4((4 / 3) * PI * r ** 3), cu = cuU(U);
      return Q(`Use 3.14 for π. What is the volume of the sphere?`, cu(V), [cu(r4(PI * r ** 3)), cu(r4(4 * PI * r * r)), cu(r4((4 / 3) * PI * r * r)), cu(r4((4 / 3) * PI * (2 * r) ** 3))],
        [`Volume of a sphere = 4/3 × π × r × r × r.`, `r × r × r = ${num(r)} × ${num(r)} × ${num(r)} = ${num(r4(r ** 3))}.`, `4/3 × 3.14 × ${num(r4(r ** 3))} = ${num(V)}. The volume is ${cu(V)}.`],
        { figure: figSphere(`${num(r)} ${u}`) });
    }],
  ];

  /* ---------- Statistics & probability ---------- */
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  G.data = [null,
    [() => {
      let v, m, x; do { v = Array.from({ length: 4 }, () => rand(65, 98)); m = rand(78, 90); x = 5 * m - sum(v); } while (x < 55 || x > 100 || v.includes(x));
      const nm = name();
      return Q(`${nm}'s first four test scores are ${v.join(", ")}. What score does ${nm} need on the fifth test to have a mean of ${m}?`, num(x),
        [num(m), num(Math.round(4 * m - sum(v)) > 0 ? 4 * m - sum(v) : x + 4), num(Math.round(sum(v) / 4)), num(x + 5)],
        [`A mean of ${m} on 5 tests means the total must be 5 × ${m} = ${5 * m}.`, `The first four add up to ${v.join(" + ")} = ${sum(v)}.`, `The fifth score must be ${5 * m} − ${sum(v)} = ${x}.`]);
    }, () => {
      const stems = rand(2, 3) + 1, s0 = rand(2, 6);
      let leaves, data; do { leaves = Array.from({ length: stems }, () => Array.from({ length: rand(2, 5) }, () => rand(0, 9)).sort((a, b) => a - b)); data = leaves.flatMap((l, i) => l.map((d) => (s0 + i) * 10 + d)); } while (data.length < 8 || data.length > 13);
      const sorted = data.slice().sort((a, b) => a - b), n = sorted.length, med = n % 2 ? sorted[(n - 1) / 2] : (sorted[n / 2 - 1] + sorted[n / 2]) / 2, rng = sorted[n - 1] - sorted[0];
      const fig = table([["Stem", "Leaf"], ...leaves.map((l, i) => [String(s0 + i), l.join(" ")])]), key = `Key: ${s0} | ${leaves[0][0]} means ${s0 * 10 + leaves[0][0]}.`;
      if (Math.random() < 0.5) return Q(`The stem-and-leaf plot shows the ages of people at a party. ${key} What is the range of the ages?`, num(rng),
        [num(sorted[n - 1]), num(Math.max(...leaves.flat()) - Math.min(...leaves.flat())), num(med), num(rng + 10)],
        [`Each stem is the tens digit and each leaf is the ones digit.`, `The least value is ${sorted[0]} and the greatest is ${sorted[n - 1]}.`, `Range = ${sorted[n - 1]} − ${sorted[0]} = ${rng}.`], { figure: fig });
      return Q(`The stem-and-leaf plot shows the ages of people at a party. ${key} What is the median age?`, num(med),
        [num(Math.round((sorted[0] + sorted[n - 1]) / 2)), num(r4(sum(data) / n)), num(rng), num(med + 1)],
        [`Read the values in order: ${sorted.join(", ")}. There are ${n} values.`, n % 2 ? `The middle one is value number ${(n + 1) / 2}: ${med}.` : `The two middle values are ${sorted[n / 2 - 1]} and ${sorted[n / 2]}. Halfway between them is ${num(med)}.`], { figure: fig });
    }],
    [() => {
      let M, d; do { M = rand(8, 30); d = Array.from({ length: 4 }, () => rand(-8, 8)); d.push(-sum(d)); } while (Math.abs(d[4]) > 9 || sum(d.map(Math.abs)) % 5 || new Set(d).size < 4 || M + Math.min(...d) < 1);
      const v = d.map((x) => M + x), mad = sum(d.map(Math.abs)) / 5;
      return Q(`What is the mean absolute deviation (MAD) of this data?\n${v.join(", ")}`, num(mad),
        [num(Math.max(...v) - Math.min(...v)), num(M), num(r4(sum(d.map(Math.abs)) / 4)), num(sum(d.map(Math.abs)))],
        [`Find the mean: (${v.join(" + ")}) ÷ 5 = ${sum(v)} ÷ 5 = ${M}.`, `Find each distance from ${M}: ${d.map((x) => Math.abs(x)).join(", ")}.`, `MAD = the mean of those distances: ${sum(d.map(Math.abs))} ÷ 5 = ${num(mad)}.`]);
    }, () => {
      const bins = ["60–69", "70–79", "80–89", "90–99"];
      let c; do { c = bins.map(() => rand(1, 10)); } while (new Set(c).size < 3);
      const k = rand(1, 3), atLeast = sum(c.slice(k)), lo = [60, 70, 80, 90][k], T = sum(c);
      return Q(`The histogram shows students' test scores. How many students scored at least ${lo}?`, num(atLeast),
        [num(c[k]), num(T - atLeast), num(T), num(sum(c.slice(k + 1))) === num(atLeast) ? null : num(sum(c.slice(k + 1)))],
        [`"At least ${lo}" means ${lo} or higher, so count every bar from ${bins[k]} up.`, `${bins.slice(k).map((b, i) => `${b}: ${c[k + i]}`).join(", ")}.`, `${c.slice(k).join(" + ")} = ${atLeast} students.`],
        { figure: figHist(bins, c, "Test scores", "Score") });
    }],
    [() => {
      const mk = () => { const mn = rand(2, 10) * 2, q1 = mn + 2 * rand(1, 4), med = q1 + 2 * rand(1, 4), q3 = med + 2 * rand(1, 4), mx = q3 + 2 * rand(1, 4); return [mn, q1, med, q3, mx]; };
      let a, b; do { a = mk(); b = mk(); } while (a[2] === b[2] || a[3] - a[1] === b[3] - b[1]);
      const lo = Math.floor(Math.min(a[0], b[0]) / 10) * 10, hi = Math.ceil(Math.max(a[4], b[4]) / 10) * 10, fig = figBox2(a, b, ["Class A", "Class B"], lo, hi, hi - lo > 60 ? 10 : 5, "Minutes of reading each day");
      if (Math.random() < 0.5) {
        const [big, small] = a[2] > b[2] ? [["A", a], ["B", b]] : [["B", b], ["A", a]];
        return Q(`The box plots show how many minutes students in two classes read each day. How much greater is the median for Class ${big[0]} than for Class ${small[0]}?`, `${big[1][2] - small[1][2]} minutes`,
          [`${Math.abs(big[1][4] - small[1][4]) || big[1][2] - small[1][2] + 4} minutes`, `${big[1][2]} minutes`, `${Math.abs(big[1][3] - small[1][3]) === big[1][2] - small[1][2] ? big[1][2] - small[1][2] + 2 : Math.abs(big[1][3] - small[1][3])} minutes`],
          [`The median is the line inside each box.`, `Class ${big[0]}: ${big[1][2]}. Class ${small[0]}: ${small[1][2]}.`, `${big[1][2]} − ${small[1][2]} = ${big[1][2] - small[1][2]} minutes.`], { figure: fig });
      }
      const ia = a[3] - a[1], ib = b[3] - b[1], more = ia > ib ? "A" : "B";
      return Q(`The box plots show how many minutes students in two classes read each day. Which statement is true?`, `Class ${more} has the greater interquartile range.`, [],
        [`The interquartile range (IQR) is the length of the box: Q3 − Q1.`, `Class A: ${a[3]} − ${a[1]} = ${ia}. Class B: ${b[3]} − ${b[1]} = ${ib}.`, `${Math.max(ia, ib)} > ${Math.min(ia, ib)}, so Class ${more} has the greater IQR.`],
        { figure: fig, fixed: shuffle([`Class ${more} has the greater interquartile range.`, `Class ${more === "A" ? "B" : "A"} has the greater interquartile range.`, `Both classes have the same interquartile range.`, `Class ${a[4] - a[0] > b[4] - b[0] ? "B" : "A"} has the greater range.`]) });
    }, () => {
      let v, out; do { v = Array.from({ length: 5 }, () => rand(10, 30)); out = rand(70, 120); } while (sum(v) % 5 || (sum(v) + out) % 6 === 0 && false);
      const all = shuffle([...v, out]), m1 = r2((sum(v) + out) / 6), m2 = sum(v) / 5, s = v.slice().sort((a, b) => a - b);
      return Q(`Here are the numbers of push-ups 6 students did:\n${all.join(", ")}\nThe value ${out} is an outlier. What is the mean of the data after the outlier is removed?`, num(m2),
        [num(m1), num(s[2]), num(r2(sum(v) / 6)), num(m2 + 5)],
        [`Remove ${out}. The other 5 values add up to ${v.join(" + ")} = ${sum(v)}.`, `Mean = ${sum(v)} ÷ 5 = ${num(m2)}.`, `With the outlier the mean was about ${num(m1)}, so one very large value pulls the mean up a lot.`]);
    }],
    [() => {
      const k = rand(3, 11), ways = 6 - Math.abs(7 - k), P = R(ways, 36);
      const list = []; for (let a = 1; a <= 6; a++) { const b = k - a; if (b >= 1 && b <= 6) list.push(`(${a}, ${b})`); }
      return Q(`Two number cubes, each with sides 1 to 6, are rolled. What is the probability that the sum is ${k}?`, Rs(P), [Rs(R(ways, 12)), "1/6", Rs(R(1, 11)), Rs(R(ways + 1, 36))].filter((w) => w !== Rs(P)),
        [`There are 6 × 6 = 36 equally likely outcomes.`, `Pairs that add to ${k}: ${list.join(", ")}. That's ${ways}.`, `P(sum = ${k}) = ${ways}/36${Rs(P) !== `${ways}/36` ? ` = ${Rs(P)}` : ""}.`], { fill: false });
    }, () => {
      let r, b; do { r = rand(2, 7); b = rand(2, 7); } while (r + b > 12);
      const T = r + b, col = pick(["red", "blue"]), c = col === "red" ? r : b, P = R(c * (c - 1), T * (T - 1));
      return Q(`A bag has ${r} red marbles and ${b} blue marbles. Two marbles are picked one at a time, without putting the first one back. What is the probability that both are ${col}?`, Rs(P),
        [Rs(R(c * c, T * T)), Rs(R(c, T)), Rs(R(c - 1, T - 1)), Rs(R(2 * c - 1, 2 * T - 1))].filter((w, i, a) => w !== Rs(P) && a.indexOf(w) === i),
        [`First pick: ${c} of the ${T} marbles are ${col}, so P = ${c}/${T}.`, `Second pick: one ${col} marble is gone, so ${c - 1} of the ${T - 1} left are ${col}: P = ${c - 1}/${T - 1}.`,
          `Multiply: ${c}/${T} × ${c - 1}/${T - 1} = ${c * (c - 1)}/${T * (T - 1)}${Rs(P) !== `${c * (c - 1)}/${T * (T - 1)}` ? ` = ${Rs(P)}` : ""}.`], { fill: false });
    }],
    [() => {
      const a = rand(2, 6), b = rand(2, 5), c = rand(2, 4), [x, y, z] = pick([["shirts", "pairs of pants", "pairs of shoes"], ["kinds of bread", "kinds of meat", "kinds of cheese"], ["colors", "sizes", "styles"]]);
      const what = x === "shirts" ? "outfits of 1 shirt, 1 pair of pants, and 1 pair of shoes" : x === "colors" ? "different T-shirts (1 color, 1 size, 1 style)" : "sandwiches with 1 bread, 1 meat, and 1 cheese";
      return Q(`There are ${a} ${x}, ${b} ${y}, and ${c} ${z} to choose from. How many ${what} are possible?`, num(a * b * c), [num(a + b + c), num(a * b), num(a * b + c), num(a * b * c * 2)],
        [`Use the counting principle: multiply the number of choices for each part.`, `${a} × ${b} × ${c} = ${a * b * c}.`]);
    }, () => {
      const [act, no] = pick([["play an instrument", "Don't play"], ["have a pet", "No pet"], ["play a sport", "No sport"]]);
      let g7, g8, y7, y8; do { g7 = pick([20, 25, 40, 50]); g8 = pick([20, 25, 40, 50]); y7 = rand(3, g7 - 3); y8 = rand(3, g8 - 3); } while (g7 === g8 || ((y8 * 100) % g8 && (y7 * 100) % g7));
      const fig = table([["", "Yes", no, "Total"], ["7th grade", String(y7), String(g7 - y7), String(g7)], ["8th grade", String(y8), String(g8 - y8), String(g8)], ["Total", String(y7 + y8), String(g7 + g8 - y7 - y8), String(g7 + g8)]]);
      const g = (y8 * 100) % g8 === 0 ? ["8th", y8, g8] : ["7th", y7, g7], pc = (g[1] * 100) / g[2], T = g7 + g8, colT = y7 + y8;
      return Q(`The table shows whether students ${act}. What percent of ${g[0]} graders ${act}?`, `${num(pc)}%`,
        [`${num(Math.round((g[1] * 1000) / T) / 10)}%`, `${num(Math.round((g[1] * 1000) / colT) / 10)}%`, `${num(100 - pc)}%`, `${g[1]}%`],
        [`Only look at the ${g[0]} grade row. There are ${g[2]} ${g[0]} graders, and ${g[1]} of them ${act}.`, `${g[1]} ÷ ${g[2]} = ${num(g[1] / g[2])}.`, `${num(g[1] / g[2])} = ${num(pc)}%.`],
        { figure: fig });
    }],
    [() => {
      const m = pick([4, 5, 6, 8, 3]), b = rand(3, 6) * 10, xs = [1, 2, 3, 4, 5, 6, 7], pts = xs.map((x) => [x, Math.max(0, Math.min(100, m * x + b + rand(-6, 6)))]);
      const x0 = pick([8, 9, 10]), pred = m * x0 + b;
      if (pred > 100) return null;
      return Q(`The scatter plot shows hours spent studying and test scores. The line of best fit is y = ${m}x + ${b}. Use it to predict the score of a student who studies ${x0} hours.`, num(pred),
        [num(m * x0), num(b + x0), num(pred + m), num(Math.max(...pts.map((p) => p[1])))].filter((w) => w !== num(pred)),
        [`Put x = ${x0} into the equation of the line.`, `y = ${m}(${x0}) + ${b} = ${m * x0} + ${b} = ${pred}.`, `The predicted score is about ${pred}.`],
        { figure: figScatter(pts, [m, b], 10, 1, 100, 10, "Hours studying", "Test score") });
    }, () => {
      const kind = rand(0, 2), ans = ["Positive association", "Negative association", "No association"][kind];
      // Correlation of the points, so a "no association" plot doesn't trend by chance and the others clearly do
      const corr = (ps) => { const n = ps.length, mx = sum(ps.map((p) => p[0])) / n, my = sum(ps.map((p) => p[1])) / n, sxy = sum(ps.map((p) => (p[0] - mx) * (p[1] - my))), sxx = sum(ps.map((p) => (p[0] - mx) ** 2)), syy = sum(ps.map((p) => (p[1] - my) ** 2)); return sxy / Math.sqrt(sxx * syy || 1); };
      let pts, r; do {
        pts = Array.from({ length: 10 }, (_, i) => { const x = 1 + i * 0.95 + Math.random() * 0.5; const y = kind === 0 ? 15 + x * 7 + rand(-8, 8) : kind === 1 ? 90 - x * 7 + rand(-8, 8) : rand(15, 90); return [r2(x), Math.max(5, Math.min(98, y))]; });
        r = corr(pts);
      } while (kind === 0 ? r < 0.8 : kind === 1 ? r > -0.8 : Math.abs(r) > 0.15);
      const [xl, yl] = pick([[["Hours of sleep", "Energy rating"], ["Temperature (tens of °F)", "Drinks sold"], ["Hours of practice", "Points scored"]],
        [["Age of car (years)", "Price (hundreds of $)"], ["Hours of TV per day", "Minutes of exercise"], ["Miles from school", "Students who walk"]],
        [["Shoe size", "Test score"], ["Birth month", "Points scored"], ["House number", "Height (inches)"]]][kind]);
      return Q(`What kind of association does the scatter plot show?`, ans, [],
        [`Look at the overall pattern from left to right.`, kind === 0 ? `As x increases, y tends to increase too. That's a positive association.` : kind === 1 ? `As x increases, y tends to decrease. That's a negative association.` : `The points are scattered with no upward or downward trend. That's no association.`],
        { figure: figScatter(pts, null, 11, 1, 100, 10, xl, yl), fixed: ["Positive association", "Negative association", "No association", "Not enough points to tell"] });
    }, () => {
      let n, k, N; do { n = pick([20, 25, 40, 50, 60, 80]); k = rand(3, n / 2); N = pick([100, 200, 300, 400, 500, 1000]); } while ((k * N) % n);
      const col = pick(["blue", "red", "green"]), ans = (k * N) / n;
      return Q(`A spinner was spun ${n} times and landed on ${col} ${k} times. Based on these results, about how many times would you expect it to land on ${col} in ${num(N)} spins?`, num(ans),
        [num(k), num(N / 4), num(N - ans), num(k * (N / 100))].filter((w) => w !== num(ans)),
        [`The experimental probability of ${col} is ${k}/${n}${Rs(R(k, n)) !== `${k}/${n}` ? ` = ${Rs(R(k, n))}` : ""}.`, `Multiply by the number of spins: ${Rs(R(k, n))} × ${num(N)} = ${num(ans)}.`]);
    }],
    [() => {
      const [q, good, bad] = pick([
        ["The principal wants to know which lunch students at the school like best.", "50 students picked at random from a list of all students",
          ["the 30 students in the pizza line", "the members of the basketball team", "the students in one 8th grade class"]],
        ["A town wants to know if residents want a new skate park.", "200 residents picked at random from the town's list of addresses",
          ["the people at the skate shop on Saturday", "the town's senior center members", "the people who live on one street"]],
        ["A librarian wants to know how many books students at the school read each month.", "40 students picked at random from each grade",
          ["the students in the library after school", "the members of the book club", "the 6th graders in one class"]]]);
      const f = shuffle([good, ...bad].map((s) => `Survey ${s}`));
      return Q(`${q} Which sample is most likely to be representative?`, `Survey ${good}`, [],
        [`A representative sample is like the whole group. Choosing at random from the whole group is the best way to get one.`, `The other samples only include people who are more likely to answer a certain way, so they're biased.`],
        { fixed: f });
    }, () => {
      const mad = pick([2, 3, 4, 5, 2.5]), k = pick([2, 3, 4, 1.5]), mA = rand(140, 170), mB = r4(mA + mad * k);
      return Q(`Team A's heights have a mean of ${mA} cm. Team B's heights have a mean of ${num(mB)} cm. Both teams have a mean absolute deviation (MAD) of ${num(mad)} cm. The difference in the means is how many times the MAD?`, num(k),
        [num(r4(mad * k)), num(r4(k * 2)), num(r4((mB - mA) / 10)) === num(k) ? num(k + 1) : num(r4((mB - mA) / 10)), num(r4(k + 0.5))],
        [`Difference in means: ${num(mB)} − ${mA} = ${num(r4(mB - mA))} cm.`, `Divide by the MAD: ${num(r4(mB - mA))} ÷ ${num(mad)} = ${num(k)}.`, `The means are ${num(k)} MADs apart. The bigger this number, the more the two groups really differ.`]);
    }, () => {
      if (Math.random() < 0.5) {
        const n = rand(2, 4), P = R(2 ** n - 1, 2 ** n);
        return Q(`A coin is flipped ${n} times. What is the probability of getting at least one heads?`, Rs(P), [Rs(R(1, 2 ** n)), Rs(R(n, 2 ** n)), "1/2", Rs(R(n, n + 1))].filter((w) => w !== Rs(P)),
          [`"At least one heads" is the opposite of "no heads at all."`, `P(no heads) = P(all tails) = ${Array(n).fill("1/2").join(" × ")} = 1/${2 ** n}.`, `P(at least one heads) = 1 − 1/${2 ** n} = ${Rs(P)}.`], { fill: false });
      }
      return Q(`A number cube with sides 1 to 6 is rolled two times. What is the probability of rolling at least one 6?`, "11/36", ["1/3", "1/36", "25/36", "1/6"],
        [`"At least one 6" is the opposite of "no 6 at all."`, `P(no 6 on one roll) = 5/6, so P(no 6 on two rolls) = 5/6 × 5/6 = 25/36.`, `P(at least one 6) = 1 − 25/36 = 11/36.`], { fill: false });
    }],
  ];

  /* ---------- Tier 3, stages 5-7 (about RIT 255-270): Algebra 1 and early high-school geometry ----------
     G3[topic] = [stage 5, stage 6, stage 7], each a list of question makers. */
  const G3 = {};
  const fact = (n) => (n <= 1 ? 1 : n * fact(n - 1));
  const nPr = (n, r) => fact(n) / fact(n - r), nCr = (n, r) => nPr(n, r) / fact(r);
  const rad = (k, n) => (n === 1 ? num(k) : `${k === 1 ? "" : k}√${n}`); // k√n
  // a√b with b square-free
  function simpRoot(N) { let k = 1, n = N; for (let f = 2; f * f <= n; f++) while (n % (f * f) === 0) { n /= f * f; k *= f; } return [k, n]; }
  const quad = (b, c, v = "x") => `${v}²${b ? (b < 0 ? ` − ${b === -1 ? "" : -b}${v}` : ` + ${b === 1 ? "" : b}${v}`) : ""}${c ? (c < 0 ? ` − ${-c}` : ` + ${c}`) : ""}`;
  const fac = (r) => (r < 0 ? `(x + ${-r})` : `(x − ${r})`); // factor for root r
  G3.facts = [
    [() => {
      let k, n; do { k = rand(2, 9); n = pick([2, 3, 5, 6, 7, 10, 11]); } while (k * k * n > 300);
      const N = k * k * n;
      return Q(`Which expression is equal to √${N} in simplest form?`, rad(k, n), [rad(n, k * k) === rad(k, n) ? rad(k + 1, n) : `${n}√${k}`, rad(k * k, n), rad(k, n * 2), `${Math.round(N / 2)}`].filter((w) => w !== rad(k, n)),
        [`Look for the largest perfect square that divides ${N}: ${k * k}.`, `√${N} = √(${k * k} × ${n}) = √${k * k} × √${n}.`, `√${k * k} = ${k}, so √${N} = ${rad(k, n)}.`], { fill: false });
    }, () => {
      const a = pick([2, 3, 5, 6, 8, 12]), b = pick([2, 3, 6, 8, 12, 18, 27, 50]), P = a * b, [k, n] = simpRoot(P);
      if (n !== 1 && k === 1) return null;
      return Q(`What is √${a} × √${b} in simplest form?`, rad(k, n), [`√${a + b}`, rad(k + 1, n), `${a * b}`, rad(k, n + 1)].filter((w) => w !== rad(k, n)),
        [`Multiply under one root: √${a} × √${b} = √${P}.`, n === 1 ? `${P} is a perfect square: √${P} = ${k}.` : `√${P} = √(${k * k} × ${n}) = ${rad(k, n)}.`], { fill: false });
    }],
    [() => {
      const [b, r, p] = pick([[8, 3, 2], [27, 3, 2], [16, 4, 3], [4, 2, 3], [9, 2, 3], [25, 2, 3], [64, 3, 2], [32, 5, 2], [81, 4, 3], [125, 3, 2]]), root = Math.round(b ** (1 / r)), v = root ** p;
      return Q(`What is the value of ${b}^(${p}/${r})? (That's ${b} raised to the ${p}/${r} power.)`, num(v), [num(r4((b * p) / r)), num(b ** p > 99999 ? v + root : root), num(root * p), num(v * root)].filter((w) => w !== num(v)),
        [`A fraction exponent ${p}/${r} means: take the ${r === 2 ? "square" : r === 3 ? "cube" : r + "th"} root, then raise to the ${p === 2 ? "2nd" : p === 3 ? "3rd" : p + "th"} power.`, `The ${r === 2 ? "square" : r === 3 ? "cube" : r + "th"} root of ${b} is ${root}.`, `${root}${sup(p)} = ${v}.`]);
    }, () => {
      const lo = rand(3, 9), ins = rand(lo * lo + 1, (lo + 1) ** 2 - 1), outs = [rand(2, lo * lo - 1), rand((lo + 1) ** 2 + 1, (lo + 2) ** 2)];
      const ans = `√${ins}`;
      return Q(`Which number is between ${lo} and ${lo + 1}?`, ans, [], [`Square the endpoints: ${lo}² = ${lo * lo} and ${lo + 1}² = ${(lo + 1) ** 2}.`, `A square root is between ${lo} and ${lo + 1} when the number under it is between ${lo * lo} and ${(lo + 1) ** 2}.`, `${ins} is, so √${ins} is between ${lo} and ${lo + 1}.`],
        { fixed: shuffle([ans, `√${outs[0]}`, `√${outs[1]}`, `${lo + 1}.${rand(1, 9)}`]) });
    }],
    [() => {
      let a, b, n; do { n = pick([2, 3, 5, 6, 7]); a = rand(1, 6); b = rand(1, 6); } while (a === b);
      const plus = Math.random() < 0.5, k = plus ? a + b : a - b;
      return Q(`What is ${rad(a, n)} ${plus ? "+" : "−"} ${rad(b, n)}?`, k === 0 ? "0" : k < 0 ? MINUS + rad(-k, n) : rad(k, n), [plus ? `${rad(a + b, n * 2).replace(/√\d+$/, "√" + n * 2)}` : rad(a + b, n), plus ? rad(a * b, n) : MINUS + rad(Math.abs(k) + 1, n), plus ? `√${a * a * n + b * b * n}` : `√${Math.abs(a * a * n - b * b * n)}`, rad(Math.abs(k) + 2, n)].filter((w) => w !== (k < 0 ? MINUS + rad(-k, n) : rad(k, n))),
        [`${rad(a, n)} and ${rad(b, n)} are like terms: they both have √${n}.`, `Combine the numbers in front: ${a} ${plus ? "+" : "−"} ${b} = ${num(k)}.`, `So the answer is ${k < 0 ? MINUS + rad(-k, n) : rad(k, n)}. (You can't add the numbers under the roots.)`], { fill: false });
    }, () => {
      const P = pick([1000, 2000, 5000, 500, 4000]), r = pick([10, 20, 5]), t = pick([2, 3]), A = r2(P * (1 + r / 100) ** t);
      return Q(`${money(P)} is invested at ${r}% interest compounded once a year. How much is in the account after ${t} years?`, money(A, !Number.isInteger(A)),
        [money(P * (1 + (r * t) / 100), !Number.isInteger(A)), money(r2(P * (r / 100) ** t + P), !Number.isInteger(A)), money(r2(P * (1 + r / 100) ** (t - 1)), !Number.isInteger(A)), money(r2(A + (P * r) / 100), !Number.isInteger(A))],
        [`Compound interest: A = P(1 + r)ᵗ, so each year the amount is multiplied by ${num(1 + r / 100)}.`, `${money(P)} × ${num(1 + r / 100)}${sup(t)} = ${money(P)} × ${num(r4((1 + r / 100) ** t))}.`, `That's ${money(A)}. Simple interest would only be ${money(P * (1 + (r * t) / 100))}.`]);
    }],
  ];
  G3.integers = [
    [() => {
      const a = rand(-8, 9), b = rand(2, 12);
      return Q(`What are the solutions of |x ${a < 0 ? "+" : "−"} ${Math.abs(a) || 0}| = ${b}?`.replace(" − 0|", "|"), `x = ${num(a + b)} or x = ${num(a - b)}`, [],
        [`|x − ${par(a)}| = ${b} means x is ${b} units from ${num(a)} on a number line.`, `So x = ${num(a)} + ${b} = ${num(a + b)} or x = ${num(a)} − ${b} = ${num(a - b)}.`],
        { fixed: shuffle([`x = ${num(a + b)} or x = ${num(a - b)}`, `x = ${num(a + b)} only`, `x = ${num(b - a)} or x = ${num(-a - b)}`, `x = ${num(-(a + b))} or x = ${num(b - a === -(a + b) ? b + a + 1 : -(a - b))}`]) });
    }],
    [() => {
      let p, q; do { p = rand(1, 4); q = rand(2, 5); } while (gcd(p, q) > 1);
      const c = rand(2, 3), e = pick([2, 3]), A = R((-p) ** 2, q * q), B = (-c) ** e, ans = Rmul(A, [B, 1]);
      return Q(`What is the value of (${MINUS}${p}/${q})² × (${num(-c)})${sup(e)}?`, Rm(ans), [Rm([-ans[0], ans[1]]), Rm(Rmul(R(-p * p, q * q), [B, 1])) === Rm(ans) ? Rm(Radd(ans, [1, 1])) : Rm(Rmul(R(-p * p, q * q), [B, 1])), Rm(Rmul(R(2 * p, 2 * q), [B, 1])), Rm(Rmul(A, [c * e, 1]))].filter((w, i, a) => w !== Rm(ans) && a.indexOf(w) === i),
        [`An even power makes a negative positive: (${MINUS}${p}/${q})² = ${p * p}/${q * q}.`, `(${num(-c)})${sup(e)} = ${num(B)}${e % 2 ? " (odd power, so it stays negative)" : ""}.`, `${p * p}/${q * q} × ${par(B)} = ${Rm(ans)}.`], { fill: false });
    }],
    [() => {
      const [n, d] = pick([[3, 4], [2, 3], [2, 5], [3, 5], [4, 3], [5, 2]]), k = rand(1, 4) * n, op = pick(["≥", "≤", ">", "<"]), c = -(k / n) * d;
      const x = -k / n * d;
      return Q(`Which inequality is the solution to (${MINUS}${n}/${d})x ${op} ${num(k)}?`, `x ${FLIP[op]} ${num((-k * d) / n)}`, [`x ${op} ${num((-k * d) / n)}`, `x ${FLIP[op]} ${num((k * d) / n)}`, `x ${op} ${num(r2((-k * n) / d))}`].filter((w, i, a) => w !== `x ${FLIP[op]} ${num((-k * d) / n)}` && a.indexOf(w) === i),
        [`Multiply both sides by ${MINUS}${d}/${n}, the reciprocal of ${MINUS}${n}/${d}.`, `${num(k)} × (${MINUS}${d}/${n}) = ${num((-k * d) / n)}.`, `Multiplying by a negative number flips the inequality: ${op} becomes ${FLIP[op]}. So x ${FLIP[op]} ${num((-k * d) / n)}.`], { fill: false });
    }],
  ];
  G3.fdp = [
    [() => {
      let p, O, N; do { p = pick([20, 25, 50, 40, 10, 15]); O = rand(4, 40) * 4; N = (O * (100 + p)) / 100; } while (!Number.isInteger(N));
      return Q(`After a ${p}% increase, a concert ticket costs ${money(N)}. What was the price before the increase?`, money(O), [money(r2(N * (1 - p / 100)), true), money(N - p), money(r2(N / (1 + p / 10))), money(O + 2)],
        [`The new price is ${100 + p}% of the old price: ${num(1 + p / 100)} × old = ${N}.`, `Old price = ${N} ÷ ${num(1 + p / 100)} = ${money(O)}.`, `Taking ${p}% off ${money(N)} doesn't work, because the ${p}% was of the smaller price.`]);
    }],
    [() => {
      const p = pick([10, 20, 30, 50, 25]), down = Math.random() < 0.5, f = (100 + (down ? -p : p)) * (100 + (down ? p : -p)) / 100, ch = r2(f - 100);
      return Q(`A town's population ${down ? "decreased" : "increased"} by ${p}% one year and then ${down ? "increased" : "decreased"} by ${p}% the next year. What was the overall percent change?`, `${num(-ch)}% decrease`,
        [`No change`, `${p}% decrease`, `${num(-ch)}% increase`, `${num((p * p) / 50)}% decrease`].filter((w) => w !== `${num(-ch)}% decrease`),
        [`Try a population of 100.`, down ? `Down ${p}%: 100 → ${100 - p}. Up ${p}% of ${100 - p}: ${100 - p} + ${num(((100 - p) * p) / 100)} = ${num(f)}.` : `Up ${p}%: 100 → ${100 + p}. Down ${p}% of ${100 + p}: ${100 + p} − ${num(((100 + p) * p) / 100)} = ${num(f)}.`,
          `${num(f)} is ${num(-ch)} less than 100, so it's a ${num(-ch)}% decrease. The second change is a percent of a different number, so they don't cancel out.`], { fill: false });
    }],
    [() => {
      const P = pick([800, 1000, 1200, 1500, 2000, 2400]), r = pick([25, 20, 10, 50]), t = pick([2, 3]), V = r2(P * (1 - r / 100) ** t);
      if (!Number.isInteger(V * 100)) return null;
      return Q(`A laptop bought for ${money(P)} loses ${r}% of its value every year. What is it worth after ${t} years?`, money(V, !Number.isInteger(V)),
        [money(P * (1 - (r * t) / 100), !Number.isInteger(V)), money(r2(P * (r / 100) ** t), !Number.isInteger(V)), money(r2(P * (1 - r / 100) ** (t - 1)), !Number.isInteger(V)), money(r2(P - P * (1 - r / 100) ** t), !Number.isInteger(V))],
        [`Each year it keeps ${100 - r}% of its value, so multiply by ${num(1 - r / 100)} each year.`, `${money(P)} × ${num(1 - r / 100)}${sup(t)} = ${money(V)}.`, `Taking ${r * t}% off once would give ${money(P * (1 - (r * t) / 100))}, which is too low.`]);
    }],
  ];
  G3.ratios = [
    [() => {
      const s = pick([30, 45, 40, 50, 36, 60]), p = pick([12, 15, 18, 20, 24, 10]), T = pick([200, 240, 300, 360, 120, 480]), mins = (T / p) * s / 60;
      if (!Number.isInteger(mins * 4)) return null;
      return Q(`A printer prints ${p} pages in ${s} seconds. At this rate, how many minutes does it take to print ${T} pages?`, `${num(mins)} minutes`,
        [`${num((T / p) * s)} minutes`, `${num(r2((T * s) / p / 100))} minutes`, `${num(r2(T / p))} minutes`, `${num(mins * 2)} minutes`],
        [`Seconds per page: ${s} ÷ ${p} = ${num(r4(s / p))}.`, `${T} pages: ${T} × ${num(r4(s / p))} = ${num((T / p) * s)} seconds.`, `${num((T / p) * s)} ÷ 60 = ${num(mins)} minutes.`]);
    }],
    [() => {
      let x1, y1, x2; do { x1 = rand(2, 12); const k = pick([1.5, 2.5, 0.75, 3, 1.25, 4]); y1 = r4(k * x1); x2 = rand(2, 20); } while (!Number.isInteger(y1) || x1 === x2 || !Number.isInteger(r4((y1 / x1) * x2 * 2)));
      const y2 = r4((y1 / x1) * x2);
      return Q(`y varies directly with x. When x = ${x1}, y = ${y1}. What is y when x = ${x2}?`, num(y2), [num(r4((x1 * y1) / x2)), num(y1 + x2 - x1), num(r4(x2 / (y1 / x1))), num(y2 + 1)],
        [`Direct variation: y = kx.`, `k = ${y1} ÷ ${x1} = ${num(r4(y1 / x1))}.`, `y = ${num(r4(y1 / x1))} × ${x2} = ${num(y2)}.`]);
    }],
    [() => {
      let x1, y1, x2; do { x1 = rand(2, 12); y1 = rand(2, 12); x2 = rand(2, 16); } while (x1 === x2 || (x1 * y1) % x2);
      const y2 = (x1 * y1) / x2;
      return Q(`y varies inversely with x. When x = ${x1}, y = ${y1}. What is y when x = ${x2}?`, num(y2), [num(r4((y1 / x1) * x2)), num(y1 - (x2 - x1)), num(x1 * y1), num(y2 + 1)].filter((w) => w !== num(y2)),
        [`Inverse variation: x × y stays the same.`, `${x1} × ${y1} = ${x1 * y1}.`, `So ${x2} × y = ${x1 * y1}, and y = ${x1 * y1} ÷ ${x2} = ${num(y2)}.`]);
    }],
  ];
  G3.exponents = [
    [() => {
      const a = rand(1, 4), b = rand(1, 4), c = rand(1, 4), d = rand(1, 4), ex = -a - c, ey = b + d;
      const show = (e, v) => (e === 1 ? v : `${v}${sup(e)}`), ans = `${show(ey, "y")}/${show(-ex, "x")}`;
      return Q(`Which expression is equal to (x${sup(-a)}y${sup(b)}) ÷ (x${sup(c)}y${sup(-d)})?`, ans, [`${show(Math.abs(b - d) || 1, "y")}/${show(Math.abs(c - a) || 1, "x")}`, `${show(ey, "x")}/${show(-ex, "y")}`, `x${sup(c - a || 1)}y${sup(ey)}`].filter((w) => w !== ans),
        [`Dividing: subtract exponents. x: ${num(-a)} − ${c} = ${num(ex)}. y: ${b} − (${num(-d)}) = ${ey}.`, `So it's x${sup(ex)}y${sup(ey)}.`, `A negative exponent moves x to the bottom: ${ans}.`], { fill: false });
    }],
    [() => {
      const a = rand(2, 5), b = pick([2, 3]), x = rand(2, 4), v = a * b ** x;
      return Q(`What is f(${x}) if f(x) = ${a} · ${b}ˣ?`, num(v), [num((a * b) ** x), num(a * b * x), num(a + b ** x), num(a * b ** (x - 1))].filter((w) => w !== num(v)),
        [`Put ${x} in for x: f(${x}) = ${a} · ${b}${sup(x)}.`, `Exponent first: ${b}${sup(x)} = ${b ** x}.`, `Then multiply: ${a} × ${b ** x} = ${v}. (Don't multiply ${a} × ${b} first.)`]);
    }],
    [() => {
      const P = pick([500, 1200, 800, 2000]), grow = Math.random() < 0.5, r = pick([5, 8, 12, 15, 20, 3]), b = num(1 + (grow ? r : -r) / 100);
      const ans = `${grow ? "Grows" : "Decays"} by ${r}% each year`;
      return Q(`The function y = ${num(P)}(${b})ᵗ models a population after t years. What does it show?`, ans, [],
        [`In y = a(b)ᵗ, b is the growth factor.`, grow ? `${b} = 1 + ${num(r / 100)}, so each year the population keeps 100% and adds ${r}%.` : `${b} = 1 − ${num(r / 100)}, so each year the population keeps ${100 - r}% and loses ${r}%.`],
        { fixed: shuffle([ans, `${grow ? "Decays" : "Grows"} by ${r}% each year`, `${grow ? "Grows" : "Decays"} by ${grow ? 100 + r : 100 - r}% each year`, `${grow ? "Grows" : "Decays"} by ${b} each year`]) });
    }],
  ];
  G3.equations = [
    [() => {
      let a, b; do { a = rand(-9, 9); b = rand(-9, 9); } while (!a || !b || a === -b);
      const B = a + b, Cc = a * b, f = (k) => (k < 0 ? `(x − ${-k})` : `(x + ${k})`);
      return Q(`Which expression is equal to ${f(a)}${f(b)}?`, quad(B, Cc), [quad(0, Cc), quad(B, a + b === Cc ? Cc + 1 : a + b), quad(a * b, B), quad(-B, Cc)].filter((w, i, arr) => w !== quad(B, Cc) && arr.indexOf(w) === i),
        [`Multiply each term in the first by each term in the second (FOIL).`, `x · x = x², x · ${par(b)} + ${par(a)} · x = ${coef(B)}, and ${par(a)} · ${par(b)} = ${num(Cc)}.`, `So it's ${quad(B, Cc)}.`], { fill: false });
    }, () => {
      const [f, solve, ans, w] = pick([["A = ½bh", "h", "h = 2A/b", ["h = A/(2b)", "h = 2Ab", "h = A − ½b"]], ["P = 2l + 2w", "w", "w = (P − 2l)/2", ["w = P − 2l", "w = (P − l)/2", "w = P/2 − 2l"]], ["d = rt", "t", "t = d/r", ["t = dr", "t = r/d", "t = d − r"]], ["V = lwh", "w", "w = V/(lh)", ["w = Vlh", "w = V − lh", "w = lh/V"]], ["y = mx + b", "x", "x = (y − b)/m", ["x = y/m − b", "x = (y + b)/m", "x = m(y − b)"]]]);
      return Q(`Solve the formula ${f} for ${solve}.`, ans, [], [`Get ${solve} by itself by undoing each operation on it, in reverse order.`, `The result is ${ans}.`], { fixed: shuffle([ans, ...w]) });
    }],
    [() => {
      let m, n; do { m = rand(-8, 8); n = rand(-8, 8); } while (!m || !n || m === n || m === -n);
      const B = -(m + n), Cc = m * n;
      return Q(`Which shows ${quad(B, Cc)} factored?`, `${fac(m)}${fac(n)}`, [`${fac(-m)}${fac(-n)}`, `${fac(m)}${fac(-n)}`, `${fac(-m)}${fac(n)}`].filter((w) => w !== `${fac(m)}${fac(n)}` && w !== `${fac(n)}${fac(m)}`),
        [`Find two numbers that multiply to ${num(Cc)} and add to ${num(B)}.`, `${num(-m)} × ${num(-n)} = ${num(Cc)} and ${num(-m)} + ${num(-n)} = ${num(B)}.`, `So it's ${fac(m)}${fac(n)}.`], { fill: false });
    }, () => {
      let m, n; do { m = rand(-9, 9); n = rand(-9, 9); } while (m === n || !m && !n);
      const B = -(m + n), Cc = m * n, ans = `x = ${num(Math.min(m, n))} or x = ${num(Math.max(m, n))}`;
      return Q(`What are the solutions of ${quad(B, Cc)} = 0?`, ans, [],
        [`Factor: ${quad(B, Cc)} = ${fac(m)}${fac(n)}.`, `A product is 0 only when one factor is 0: ${fac(m)} = 0 or ${fac(n)} = 0.`, `So ${ans}.`],
        { fixed: shuffle([ans, `x = ${num(-Math.max(m, n))} or x = ${num(-Math.min(m, n))}`, `x = ${num(Cc)} or x = ${num(B)}`, `x = ${num(Math.max(m, n))} only`]) });
    }],
    [() => {
      const a = rand(1, 4), b = rand(-6, 6), c = rand(-8, 8), x = pick([-4, -3, -2, -1, 2, 3, 4]), v = a * x * x + b * x + c;
      const show = `${a === 1 ? "" : a}x²${b ? (b < 0 ? ` − ${-b === 1 ? "" : -b}x` : ` + ${b === 1 ? "" : b}x`) : ""}${c ? (c < 0 ? ` − ${-c}` : ` + ${c}`) : ""}`;
      return Q(`If f(x) = ${show}, what is f(${num(x)})?`, num(v), [num(a * -x * x + b * x + c), num((a * x) ** 2 + b * x + c) === num(v) ? num(v + 2) : num((a * x) ** 2 + b * x + c), num(a * x * x - b * x + c), num(v - 2 * c || v + 4)].filter((w, i, arr) => w !== num(v) && arr.indexOf(w) === i),
        [`Put ${num(x)} in for every x: f(${num(x)}) = ${a === 1 ? "" : a}(${num(x)})² ${b < 0 ? "−" : "+"} ${Math.abs(b)}(${num(x)}) ${c < 0 ? "−" : "+"} ${Math.abs(c)}.`, `(${num(x)})² = ${x * x}${x < 0 ? " (squaring makes it positive)" : ""}.`, `${a * x * x} ${b * x < 0 ? "−" : "+"} ${Math.abs(b * x)} ${c < 0 ? "−" : "+"} ${Math.abs(c)} = ${num(v)}.`]);
    }, () => {
      let n, d; do { n = rand(-5, 5); d = rand(1, 5); } while (!n || gcd(Math.abs(n), d) > 1);
      const m = R(n, d), perp = R(-d, n), b = rand(-6, 6), ms = d === 1 ? num(n) : `${n < 0 ? MINUS : ""}${Math.abs(n)}/${d}`;
      return Q(`What is the slope of a line perpendicular to y = ${d === 1 ? coef(n) : `(${ms})x`}${b ? signed(b) : ""}?`, Rs(perp), [Rs(m), Rs([-m[0], m[1]]), Rs(R(d, n))].filter((w, i, a) => w !== Rs(perp) && a.indexOf(w) === i),
        [`Perpendicular lines have slopes that are opposite reciprocals: multiply to −1.`, `The slope here is ${Rs(m)}. Flip it and change the sign: ${Rs(perp)}.`, `Check: ${Rs(m)} × ${Rs(perp)} = −1.`], { fill: false });
    }, () => {
      const h = rand(-5, 5), k = rand(-8, 6), B = -2 * h, Cc = h * h + k;
      return Q(`What is the vertex of the parabola y = ${quad(B, Cc)}?`, pt(h, k), [pt(-h, k), pt(h, Cc), pt(h, -k), pt(B, Cc)].filter((w, i, a) => w !== pt(h, k) && a.indexOf(w) === i),
        [`The x-value of the vertex is x = −b ÷ (2a) = ${num(-B)} ÷ 2 = ${num(h)}.`, `Put it back in: y = (${num(h)})² ${B < 0 ? "−" : "+"} ${Math.abs(B)}(${num(h)}) ${Cc < 0 ? "−" : "+"} ${Math.abs(Cc)} = ${num(k)}.`, `The vertex is ${pt(h, k)}.`], { fill: false });
    }],
  ];
  G3.geometry = [
    [() => {
      const s = rand(2, 12), [, U] = pick(UNITS), kind = Math.random() < 0.5;
      if (kind) return Q(`A 45°-45°-90° triangle has legs that are each ${s} ${U} long. How long is the hypotenuse?`, `${rad(s, 2)} ${U}`, [`${2 * s} ${U}`, `${rad(s, 3)} ${U}`, `${s * s} ${U}`, `${rad(2 * s, 2)} ${U}`],
        [`In a 45°-45°-90° triangle, the hypotenuse is √2 times a leg.`, `Check with the Pythagorean theorem: ${s}² + ${s}² = ${2 * s * s}, and √${2 * s * s} = ${rad(s, 2)}.`, `The hypotenuse is ${rad(s, 2)} ${U}.`], { fill: false });
      return Q(`In a 30°-60°-90° triangle, the shortest side is ${s} ${U}. How long is the hypotenuse?`, `${2 * s} ${U}`, [`${rad(s, 3)} ${U}`, `${rad(s, 2)} ${U}`, `${3 * s} ${U}`, `${rad(2 * s, 3)} ${U}`],
        [`In a 30°-60°-90° triangle, the sides are in the ratio 1 : √3 : 2.`, `The hypotenuse is twice the shortest side: 2 × ${s} = ${2 * s} ${U}.`], { fill: false });
    }, () => {
      const r = rand(2, 7), h = rand(3, 12), [u, U] = pick(UNITS), SA = r4(2 * PI * r * r + 2 * PI * r * h), sq = sqU(U);
      return Q(`Use 3.14 for π. What is the surface area of the cylinder?`, sq(SA), [sq(r4(2 * PI * r * h)), sq(r4(PI * r * r * h)), sq(r4(PI * r * r + 2 * PI * r * h)), sq(r4(2 * PI * r * r + PI * r * h))],
        [`Surface area = 2 circles + the curved side. The curved side unrolls into a rectangle.`, `Circles: 2 × 3.14 × ${r} × ${r} = ${num(r4(2 * PI * r * r))}. Side: 2 × 3.14 × ${r} × ${h} = ${num(r4(2 * PI * r * h))}.`, `Total: ${num(SA)} square ${U}.`],
        { figure: figCyl(`${r} ${u}`, `${h} ${u}`, "r") });
    }],
    [() => {
      let x1, y1, x2, y2, D; do { x1 = rand(-5, 4); y1 = rand(-5, 4); x2 = rand(-5, 6); y2 = rand(-5, 6); D = (x2 - x1) ** 2 + (y2 - y1) ** 2; } while (x1 === x2 || y1 === y2 || Number.isInteger(Math.sqrt(D)));
      const [k, n] = simpRoot(D), ans = rad(k, n);
      return Q(`What is the distance between ${pt(x1, y1)} and ${pt(x2, y2)}?`, ans, [`${Math.abs(x2 - x1) + Math.abs(y2 - y1)}`, `${D}`, `√${(x2 + x1) ** 2 + (y2 + y1) ** 2 === D ? D + 2 : (x2 + x1) ** 2 + (y2 + y1) ** 2}`, k > 1 ? `√${n * k}` : `√${D + 1}`].filter((w) => w !== ans),
        [`Distance formula: d = √((x₂ − x₁)² + (y₂ − y₁)²).`, `(${num(x2)} − ${par(x1)})² + (${num(y2)} − ${par(y1)})² = ${(x2 - x1) ** 2} + ${(y2 - y1) ** 2} = ${D}.`, `d = √${D}${k > 1 ? ` = ${ans}` : ""}.`], { fill: false });
    }, () => {
      let x1, y1, x2, y2; do { x1 = rand(-8, 8); y1 = rand(-8, 8); x2 = rand(-8, 8); y2 = rand(-8, 8); } while ((x1 + x2) % 2 || (y1 + y2) % 2 || x1 === x2 || y1 === y2);
      const M = pt((x1 + x2) / 2, (y1 + y2) / 2);
      return Q(`What is the midpoint of the segment from ${pt(x1, y1)} to ${pt(x2, y2)}?`, M, [pt((x2 - x1) / 2, (y2 - y1) / 2), pt(x1 + x2, y1 + y2), pt((y1 + y2) / 2, (x1 + x2) / 2)].filter((w, i, a) => w !== M && a.indexOf(w) === i),
        [`The midpoint averages the x's and the y's.`, `x: (${num(x1)} + ${par(x2)}) ÷ 2 = ${num((x1 + x2) / 2)}. y: (${num(y1)} + ${par(y2)}) ÷ 2 = ${num((y1 + y2) / 2)}.`, `The midpoint is ${M}.`], { fill: false });
    }],
    [() => {
      const k = pick([2, 3, 0.5, 4, 1.5]), V = pick([8, 10, 12, 16, 20, 24, 40]), nV = r4(V * k ** 3), [, U] = pick(UNITS), cu = cuU(U);
      return Q(`A box has a volume of ${V} cubic ${U}. Every edge is multiplied by ${num(k)} to make a bigger box. What is the new volume?`.replace("bigger", k < 1 ? "smaller" : "bigger"), cu(nV),
        [cu(r4(V * k)), cu(r4(V * k * k)), cu(r4(V * 3 * k)), cu(r4(V + k ** 3))],
        [`Volume uses three lengths, so it's multiplied by the scale factor three times.`, `${num(k)}³ = ${num(r4(k ** 3))}.`, `${V} × ${num(r4(k ** 3))} = ${num(nV)} cubic ${U}.`]);
    }, () => {
      const [a, b, c, d] = pick([[3, 4, 12, 13], [2, 3, 6, 7], [1, 4, 8, 9], [2, 6, 9, 11], [4, 4, 7, 9], [6, 6, 7, 11], [2, 10, 11, 15]]), [, U] = pick(UNITS);
      return Q(`A box is ${a} ${U} by ${b} ${U} by ${c} ${U}. How long is the diagonal from one bottom corner to the opposite top corner?`, `${d} ${U}`,
        [`${a + b + c} ${U}`, `${num(r2(Math.sqrt(a * a + b * b)))} ${U}`, `${d * d} ${U}`, `${d + 1} ${U}`],
        [`Use the Pythagorean theorem in 3D: d² = ${a}² + ${b}² + ${c}².`, `${a * a} + ${b * b} + ${c * c} = ${d * d}.`, `d = √${d * d} = ${d} ${U}.`]);
    }, () => {
      let r, ang, A; do { r = rand(2, 10); ang = pick([90, 60, 120, 45, 180, 30, 72, 36]); A = r4((ang / 360) * PI * r * r); } while (!Number.isInteger(r4(A * 100)));
      const [, U] = pick(UNITS), sq = sqU(U);
      return Q(`A pizza slice is a sector of a circle with radius ${r} ${U} and a central angle of ${ang}°. Use 3.14 for π. What is the area of the slice?`, sq(A),
        [sq(r4(PI * r * r)), sq(r4((ang / 360) * 2 * PI * r)), sq(r4((ang / 180) * PI * r * r)), sq(r4((ang / 360) * PI * r))].filter((w) => w !== sq(A)),
        [`The slice is ${ang}/360 = ${Rs(R(ang, 360))} of the whole circle.`, `Whole circle: 3.14 × ${r} × ${r} = ${num(r4(PI * r * r))}.`, `${Rs(R(ang, 360))} × ${num(r4(PI * r * r))} = ${num(A)} square ${U}.`]);
    }],
  ];
  G3.data = [
    [() => {
      const n = rand(4, 7);
      return Q(`In how many different orders can ${n} students line up?`, num(fact(n)), [num(n * n), num(n * (n + 1) / 2), num(fact(n - 1)), num(2 ** n)].filter((w) => w !== num(fact(n))),
        [`There are ${n} choices for first, ${n - 1} for second, and so on.`, `${Array.from({ length: n }, (_, i) => n - i).join(" × ")} = ${num(fact(n))}.`]);
    }, () => {
      const n = rand(6, 10), r = 3;
      return Q(`${n} runners are in a race. In how many ways can 1st, 2nd, and 3rd place be awarded?`, num(nPr(n, r)), [num(nCr(n, r)), num(n * 3), num(n ** 3), num(fact(n))].filter((w) => w !== num(nPr(n, r))),
        [`Order matters: 1st, 2nd, and 3rd are different prizes.`, `${n} choices for 1st, then ${n - 1} for 2nd, then ${n - 2} for 3rd.`, `${n} × ${n - 1} × ${n - 2} = ${nPr(n, r)}.`]);
    }],
    [() => {
      const n = rand(5, 9), r = pick([2, 3]);
      const [thing, set] = pick([["toppings", "pizza"], ["books", "reading list"], ["students", "committee"]]);
      return Q(`You choose ${r} of ${n} different ${thing} for a ${set}. Order doesn't matter. How many different choices are there?`, num(nCr(n, r)), [num(nPr(n, r)), num(n * r), num(nCr(n, r) * 2) === num(nPr(n, r)) ? num(nCr(n, r) + n) : num(nCr(n, r) * 2), num(fact(n))].filter((w) => w !== num(nCr(n, r))),
        [`If order mattered, there would be ${Array.from({ length: r }, (_, i) => n - i).join(" × ")} = ${nPr(n, r)} ways.`, `Each group of ${r} gets counted ${fact(r)} times that way (${r === 2 ? "2 × 1" : "3 × 2 × 1"} orders), so divide.`, `${nPr(n, r)} ÷ ${fact(r)} = ${nCr(n, r)}.`]);
    }, () => {
      let a, b, c, d; do { a = rand(5, 25); b = rand(5, 25); c = rand(5, 25); d = rand(5, 25); } while (gcd(a, a + c) === 1 && Math.random() < 0.6);
      const [r1, r2n, c1, c2] = pick([["Plays a sport", "No sport", "Has a pet", "No pet"], ["7th grade", "8th grade", "Likes math", "Doesn't"], ["Walks", "Rides", "Before 8 a.m.", "After 8 a.m."]]);
      const P = R(a, a + c);
      return Q(`Use the two-way table. A student who is "${c1}" is picked at random. What is the probability the student is also "${r1}"?`, Rs(P),
        [Rs(R(a, a + b + c + d)), Rs(R(a, a + b)), Rs(R(c, a + c)), Rs(R(a + c, a + b + c + d))].filter((w, i, arr) => w !== Rs(P) && arr.indexOf(w) === i),
        [`Only look at the "${c1}" column: ${a} + ${c} = ${a + c} students.`, `${a} of them are "${r1}".`, `P = ${a}/${a + c}${Rs(P) !== `${a}/${a + c}` ? ` = ${Rs(P)}` : ""}.`],
        { figure: table([["", c1, c2, "Total"], [r1, String(a), String(b), String(a + b)], [r2n, String(c), String(d), String(c + d)], ["Total", String(a + c), String(b + d), String(a + b + c + d)]]), fill: false });
    }],
    [() => {
      const m = pick([2.5, 4, 1.5, 3, 12, 0.8]), b = rand(5, 40);
      const [xl, yl, one, up] = pick([["hours of practice", "points scored", "hour of practice", `about ${num(m)} more points are scored`],
        ["years since 2010", "price in dollars", "year", `the price goes up by about $${num(m)}`], ["temperature in °F", "ice creams sold", "degree warmer", `about ${num(m)} more ice creams are sold`]]);
      const ans = `For each 1 more ${one}, ${up}`;
      return Q(`The line of best fit for a scatter plot of ${xl} (x) and ${yl} (y) is y = ${num(m)}x + ${b}. What does the slope mean?`, ans, [],
        [`The slope of a line of best fit is the predicted change in y for each 1-unit increase in x.`, `Here the slope is ${num(m)}, so ${up} for each 1 more ${one}.`, `The ${b} is the predicted y when x is 0.`],
        { fixed: shuffle([ans, `When x is 0, y is ${num(m)}`, `For each 1 more in y, x goes up by ${num(m)}`, `Every point is exactly ${num(m)} units from the line`]) });
    }, () => {
      let win, P, cost, EV; do { win = pick([10, 20, 5, 12, 25]); P = pick([[1, 4], [1, 5], [1, 10], [3, 10], [2, 5]]); cost = pick([2, 3, 1, 4]); EV = r2((P[0] / P[1]) * win - cost); } while (!EV);
      return Q(`A game costs $${cost} to play. You win $${win} with probability ${P[0]}/${P[1]}, and nothing otherwise. What is the expected value of playing once (winnings minus cost)?`, money(EV, true),
        [money(r2((P[0] / P[1]) * win), true), money(win - cost, true), money(r2(-EV), true), money(r2((P[0] / P[1]) * (win - cost)), true)].filter((w) => w !== money(EV, true)),
        [`Expected winnings = probability × prize: ${P[0]}/${P[1]} × $${win} = ${money(r2((P[0] / P[1]) * win), true)}.`, `Subtract the cost: ${money(r2((P[0] / P[1]) * win), true)} − $${cost} = ${money(EV, true)}.`, EV < 0 ? `On average you lose money each time you play.` : `On average you come out ahead.`]);
    }, () => {
      let d; do { d = Array.from({ length: 5 }, () => rand(10, 40)); } while (sum(d) % 5);
      const add = rand(3, 10), mean = sum(d) / 5, s = d.slice().sort((x, y) => x - y), med = s[2], rng = s[4] - s[0], which = pick(["mean", "median", "range"]);
      const [old, nw] = which === "mean" ? [mean, mean + add] : which === "median" ? [med, med + add] : [rng, rng];
      return Q(`A data set is ${d.join(", ")}. Its ${which} is ${old}. If ${add} is added to every value, what is the new ${which}?`, num(nw), [num(old), num(old + add) === num(nw) ? num(old + 5 * add) : num(old + add), num(old * add), num(old + 2 * add)].filter((w, i, a) => w !== num(nw) && a.indexOf(w) === i),
        [`Adding the same number to every value shifts the whole data set.`, which === "range" ? `The greatest and least values both go up by ${add}, so the distance between them stays the same: the range is still ${rng}.` : `The ${which} moves by the same amount: ${old} + ${add} = ${nw}.`]);
    }],
  ];
  const CALC3_NEW = ["fdp:5", "fdp:6", "fdp:7", "facts:7:1", "ratios:5", "ratios:6", "ratios:7", "geometry:5:1", "geometry:7", "data:6:1", "data:7:1"];

  /* ---------- Building a run ---------- */
  // Dec 2026: the 42 questions follow MAP's 4 instructional areas. Operations & Algebraic Thinking 11
  // (Equations 7, Exponents 4), Geometry 11, Statistics & Probability 11, and Real & Complex Number
  // Systems 9 (Ratios 3, Quick facts 2, Integers 2, Fractions & percents 2).
  const COUNTS = { facts: 2, integers: 2, fdp: 2, ratios: 3, exponents: 4, equations: 7, geometry: 11, data: 11 };
  const EXTRA = ["geometry", "data"]; // these two show up twice in some stages
  // c different stages, one from each of c equal parts of stages 1 to 7, so a topic is spread out
  function spread(c) {
    const out = [];
    for (let k = 0; k < c; k++) out.push(rand(Math.floor((k * STAGES) / c) + 1, Math.floor(((k + 1) * STAGES) / c)));
    return out;
  }
  // A list of 42 [topic, stage, variant]. Same topic never twice in a row; a topic that appears twice
  // in a stage gets two different kinds of question.
  function plan(tier = 3) {
    const G = bank(tier);
    for (let attempt = 0; attempt < 500; attempt++) {
      const st = Array.from({ length: STAGES + 1 }, () => []);
      for (const t of ORDER) {
        if (COUNTS[t] >= STAGES) for (let s = 1; s <= STAGES; s++) st[s].push(t);
        else spread(COUNTS[t]).forEach((s) => st[s].push(t));
      }
      const cap = st.map((a) => PER_STAGE - a.length);
      if (cap.slice(1).some((c) => c < 0 || c > EXTRA.length)) continue;
      const two = [], one = [];
      for (let s = 1; s <= STAGES; s++) (cap[s] === 2 ? two : cap[s] === 1 ? one : []).push(s);
      const need = COUNTS.geometry - STAGES;
      if (two.length > need || two.length + one.length / 2 !== need) continue;
      const sh = shuffle(one), geoX = [...two, ...sh.slice(0, need - two.length)], dataX = [...two, ...sh.slice(need - two.length)];
      geoX.forEach((s) => st[s].push("geometry"));
      dataX.forEach((s) => st[s].push("data"));
      const list = [];
      let ok = true;
      for (let s = 1; s <= STAGES && ok; s++) {
        let order, tries = 0;
        const bad = (o) => o.some((t, i) => i && t === o[i - 1]) || (list.length && o[0] === list[list.length - 1][0]);
        do { order = shuffle(st[s]); } while (bad(order) && ++tries < 200);
        if (bad(order)) { ok = false; break; }
        const used = {};
        for (const t of order) {
          const all = [...Array(G[t][s].length).keys()], taken = used[t] || (used[t] = []), free = all.filter((i) => !taken.includes(i));
          const v = pick(free.length ? free : all);
          taken.push(v);
          list.push([t, s, v]);
        }
      }
      if (ok && list.length === TOTAL) return list;
    }
    throw new Error(`Couldn't build a Tier ${tier} MAP Practice run.`);
  }

  // tier defaults to 3, so an old cached map.js (from before tiers) still gets questions
  function generate(topic, stage, v, tier = 3) {
    const list = bank(tier)[topic][stage];
    if (v == null || !list[v]) v = Math.floor(Math.random() * list.length);
    for (let i = 0; i < 80; i++) {
      const raw = list[v](), q = raw && finalize(raw);
      if (q) return Object.assign(q, { topic, stage, v, tier, label: LABELS[topic] });
    }
    throw new Error(`Couldn't make a ${topic} question.`);
  }
  // A similar question: same kind, new numbers
  function twin(q) {
    let t;
    for (let i = 0; i < 40; i++) {
      t = generate(q.topic, q.stage, q.v, q.tier || 3);
      if (t.prompt + t.figure !== q.prompt + q.figure && t.answer !== q.answer) break;
    }
    t.twin = true;
    return t;
  }

  // Questions that show the calculator: word problems and applied questions, where the skill isn't the
  // arithmetic itself. No calculator when the question tests a computation or number skill: rational number
  // operations, fraction arithmetic, estimation, exponents and scientific notation, and solving equations.
  // Keys are "topic:stage" (every variant) or "topic:stage:variant", one list per tier. Tiers 1 and 2 add
  // their lists in their own files (map-tier1.js, map-tier2.js).
  const CALC = {
    3: new Set([
      // Stages 1-4 are the Dec 16, 2026 test's stages 4-7
      "facts:1:0", "facts:4",
      "fdp:1", "fdp:2", "fdp:3", "fdp:4",
      "ratios:2:1", "ratios:3", "ratios:4",
      "equations:1:1", "equations:2:2", "equations:3:2", "equations:4:2",
      "geometry:1", "geometry:2", "geometry:3", "geometry:4:1", "geometry:4:2", "geometry:4:3",
      "data:1", "data:2", "data:3", "data:4",
      ...CALC3_NEW,
    ]),
  };
  const calcAllowed = (q) => { const c = q && CALC[q.tier || 3]; return !!c && (c.has(`${q.topic}:${q.stage}`) || c.has(`${q.topic}:${q.stage}:${q.v}`)); };

  /* ---------- Tiers (Dec 2026) ----------
     Tier 1 is about RIT 200-220, Tier 2 about 215-235, Tier 3 about 235-270. Each tier has 7 stages for every
     topic. Tier 3's stages 1-4 are the Dec 16, 2026 test's stages 4-7; its stages 5-7 are G3 above. */
  const BANKS = { 3: Object.fromEntries(ORDER.map((t) => [t, [null, G[t][4], G[t][5], G[t][6], G[t][7], ...G3[t]]])) };
  function bank(tier) {
    const b = BANKS[tier];
    if (!b) throw new Error(`MAP Practice Tier ${tier} isn't loaded.`);
    return b;
  }
  // map-tier1.js and map-tier2.js call this with a function that gets the helpers and returns { topic: [null, stage 1, ..., stage 7] }
  function addTier(n, make, calc) {
    BANKS[n] = make(KIT);
    CALC[n] = new Set(calc || []);
  }
  const hasTier = (n) => !!BANKS[n];
  const KIT = {
    MINUS, rand, pick, shuffle, r2, r4, gcd, lcm, num, money, frac, sup, par, coef, signed, units, name, factors, multiples, Q, numeric,
    INK, esc, txt, line, poly, svg, rightMark, figRect, figTriangle, figL, figPrism, figCircle, figRight, figTriAngles, figLine, figGrid, figBar, figDot, figBox,
    figSpinner, table, pt2, angLab, figTrap, figX, figParallel, figExt, figCyl, figCone, figSphere, figQ1, figGridLine, figBox2, figHist, figScatter,
    R, Radd, Rsub, Rmul, Rdiv, Rs, Rp, mixed, Rm, cups, sci, deg, sqU, cuU, lnU, pt, lineEq, DEN, UNITS, PI, FLIP,
  };

  MML.mapQuestions = { TOTAL, STAGES, PER_STAGE, ORDER, LABELS, TIERS: 3, plan, generate, twin, calcAllowed, addTier, hasTier, bank, _G: G };
})(window.MML);
