/* Mental Math Lab: MAP Practice, Tier 1 (Dec 2026)
   About RIT 200-220: stage 1 is about 200, stage 7 about 220. For students who are still building the basics:
   whole-number and decimal work, factors, a first look at negative numbers, fraction basics, simple ratios
   and rates, one- and two-step equations, area, perimeter, angles, and reading graphs.
   Same format as the other tiers: G[topic][stage] is a list of question makers (see map-questions.js). */
(function (MML) {
  const MQ = MML.mapQuestions;
  if (!MQ || !MQ.addTier) return;
  MQ.addTier(1, (K) => {
    const { MINUS, rand, pick, shuffle, r2, r4, gcd, lcm, num, money, frac, sup, coef, name, factors, multiples, Q,
      figRect, figTriangle, figL, figPrism, figCircle, figTriAngles, figLine, figGrid, figBar, figDot, figBox, figSpinner, table,
      R, Radd, Rsub, Rmul, Rs, mixed, Rm, cups, deg, sqU, cuU, lnU, pt, UNITS, PI } = K;
    const G = {};
    const n0 = (v) => num(-v); // a negative number from its size
    const cnt = (n, w, ws = w + "s") => `${num(n)} ${n === 1 ? w : ws}`;

    /* ---------- Quick facts: whole numbers, decimals, factors ---------- */
    G.facts = [null,
      [() => {
        const per = rand(12, 48), n = rand(3, 9), [thing, box] = pick([["crayons", "box"], ["stickers", "sheet"], ["cookies", "tray"], ["pencils", "pack"]]);
        return Q(`Each ${box} has ${per} ${thing}. How many ${thing} are in ${n} ${box === "box" ? "boxes" : box + "s"}?`, num(per * n),
          [num(per + n), num(per * n + per), num(per * (n - 1)), num(per * n + 10)],
          [`Multiply the number in each ${box} by the number of ${box === "box" ? "boxes" : box + "s"}: ${per} × ${n}.`, `${per} × ${n} = ${num(per * n)}.`]);
      }, () => {
        const a = r2(rand(3, 30) + rand(1, 19) * 0.05), b = r2(rand(2, 20) + rand(1, 19) * 0.05), s = r2(a + b);
        return Q(`${name()} buys a book for ${money(a, true)} and a game for ${money(b, true)}. How much is that in all?`, money(s, true),
          [money(r2(s + 1), true), money(r2(s - 0.1), true), money(r2(Math.abs(a - b)), true), money(r2(s + 0.1), true)],
          [`Add: ${money(a, true)} + ${money(b, true)}.`, `Line up the decimal points, then add the cents and the dollars.`, `The total is ${money(s, true)}.`]);
      }],
      [() => {
        let n, per; do { per = pick([6, 7, 8, 9, 12, 15]); n = rand(40, 130); } while (n % per === 0);
        const q = Math.floor(n / per), [who, car] = pick([["students", "van", "vans"], ["players", "car", "cars"], ["campers", "tent", "tents"]].map(([a, b]) => [a, b]));
        return Q(`${n} ${who} are going on a trip. Each ${car} holds ${per} ${who}. How many ${car}s are needed so everyone can go?`, num(q + 1),
          [num(q), num(n % per), num(q + 2), num(per)],
          [`Divide: ${n} ÷ ${per} = ${q} with a remainder of ${n % per}.`, `${q} ${car}s hold ${q * per} ${who}, so ${n % per} ${who} would be left behind.`, `They need one more ${car} for those ${n % per}: ${q} + 1 = ${q + 1} ${car}s.`]);
      }, () => {
        const r = rand(12, 35), c = rand(11, 28), [a, b] = pick([["rows", "seats in each row", "seats"], ["shelves", "books on each shelf", "books"], ["boxes", "apples in each box", "apples"]]);
        const what = b.split(" ")[0];
        return Q(`There are ${r} ${a} with ${c} ${b}. How many ${what} are there in all?`, num(r * c),
          [num(r * c + r), num(r + c), num(r * c - c), num(r * (c % 10) + r * 10)],
          [`Multiply: ${r} × ${c}.`, `Break it apart: ${r} × ${Math.floor(c / 10) * 10} = ${r * Math.floor(c / 10) * 10} and ${r} × ${c % 10} = ${r * (c % 10)}.`, `${r * Math.floor(c / 10) * 10} + ${r * (c % 10)} = ${num(r * c)}.`]);
      }],
      [() => {
        const x = r4(rand(10, 99) + rand(101, 999) / 1000), place = pick([["tenth", 1], ["hundredth", 2], ["whole number", 0]]), k = 10 ** place[1];
        const ans = Math.round(x * k) / k, down = Math.floor(x * k) / k, up = Math.ceil(x * k) / k;
        if (down === up) return null;
        const show = (v) => (place[1] ? v.toFixed(place[1]) : String(v));
        return Q(`What is ${num(x)} rounded to the nearest ${place[0]}?`, show(ans), [show(ans === down ? up : down), show(Math.round(x * k * 10) / (k * 10)), show(Math.trunc(x))].filter((w) => w !== show(ans)).concat([show(r4(ans + 1 / k))]),
          [`Find the ${place[0]} place: ${num(x)}.`, `Look at the digit just to its right. If it's 5 or more, round up. If it's less than 5, round down.`, `${num(x)} rounds to ${show(ans)}.`], { fill: false });
      }, () => {
        let vals; do { const a = rand(2, 8); vals = shuffle([a / 10, r2(a / 10 + rand(1, 9) / 100), r2(a / 100 + rand(1, 9) / 1000), r4(a / 10 - rand(1, 9) / 1000 > 0 ? a / 10 - rand(1, 9) / 1000 : a / 10 + 0.005)]); } while (new Set(vals).size < 4);
        const big = Math.max(...vals);
        return Q(`Which number is the greatest?`, num(big), [], [`Compare place by place, starting with the tenths.`, `Write them with the same number of decimal places: ${vals.map((v) => v.toFixed(3)).join(", ")}.`, `${num(big)} is the greatest.`],
          { fixed: vals.map(num) });
      }],
      [() => {
        const n = pick([24, 36, 40, 48, 60, 72, 30, 42, 54]), f = factors(n).split(", ").map(Number), yes = pick(f.filter((x) => x > 2 && x < n));
        const no = shuffle(Array.from({ length: n }, (_, i) => i + 2).filter((x) => n % x && x < n)).slice(0, 3);
        return Q(`Which number is a factor of ${n}?`, num(yes), no.map(num), [`A factor of ${n} divides into ${n} with no remainder.`, `${n} ÷ ${yes} = ${n / yes}, with nothing left over.`, `The factors of ${n} are ${factors(n)}.`], { fill: false });
      }, () => {
        const p = pick([13, 17, 19, 23, 29, 31, 37, 41, 43, 47]), comp = shuffle([21, 27, 33, 39, 49, 51, 57, 15, 25, 35, 45, 91]).slice(0, 3);
        return Q(`Which number is prime?`, num(p), comp.map(num), [`A prime number has exactly two factors: 1 and itself.`, comp.map((c) => { const d = [3, 5, 7, 13].find((k) => c % k === 0); return `${c} = ${d} × ${c / d}`; }).join(", ") + ", so those aren't prime.", `${p} can only be divided evenly by 1 and ${p}, so it's prime.`], { fill: false });
      }],
      [() => {
        const a = pick([1.25, 2.5, 0.75, 3.4, 1.6, 4.25, 2.8, 0.45]), n = rand(3, 9), p = r4(a * n);
        return Q(`What is ${num(a)} × ${n}?`, num(p), [num(r4(p * 10)), num(r4(p / 10)), num(r4(a + n)), num(r4(p + 1))],
          [`Multiply as if there were no decimal: ${num(a * 100)} × ${n} = ${num(a * 100 * n)}.`, `${num(a)} has ${String(a).split(".")[1].length} decimal place${String(a).split(".")[1].length > 1 ? "s" : ""}, so the answer does too.`, `${num(a)} × ${n} = ${num(p)}.`]);
      }, () => {
        const n = pick([3, 4, 5, 6, 8]), each = r2(rand(2, 9) + rand(1, 19) * 0.05), T = r2(each * n);
        return Q(`${n} friends share ${money(T, true)} equally. How much does each friend get?`, money(each, true),
          [money(r2(each * 10), true), money(r2(each + 1), true), money(r2(T - n), true), money(r2(each - 0.1), true)],
          [`Divide: ${money(T, true)} ÷ ${n}.`, `${num(T)} ÷ ${n} = ${num(each)}.`, `Each friend gets ${money(each, true)}.`]);
      }],
      [() => {
        const [a, b] = pick([[18, 24], [12, 30], [16, 40], [24, 36], [20, 45], [27, 36], [14, 35], [30, 42]]), g = gcd(a, b);
        const [x, y] = pick([["apples", "oranges"], ["red pens", "blue pens"], ["granola bars", "juice boxes"]]);
        return Q(`${name()} has ${a} ${x} and ${b} ${y}. They go into identical bags with no leftovers. What is the greatest number of bags that can be made?`, num(g),
          [num(lcm(a, b)), num(a + b), num(Math.min(a, b)), num(g / 2 === Math.floor(g / 2) ? g / 2 : g + 1)],
          [`Each bag has the same number of each item, so the number of bags must divide both ${a} and ${b}.`, `Factors of ${a}: ${factors(a)}. Factors of ${b}: ${factors(b)}.`, `The greatest factor in both lists is ${g}, so ${g} bags.`]);
      }, () => {
        const a = rand(2, 9) / 10, b = rand(2, 9) / 10, p = r4(a * b);
        return Q(`What is ${num(a)} × ${num(b)}?`, num(p), [num(r4(p * 10)), num(r4(p * 100)), num(r4(a + b)), num(r4(p / 10))],
          [`Multiply the digits: ${num(a * 10)} × ${num(b * 10)} = ${num(a * b * 100)}.`, `Each number has 1 decimal place, so the answer has 2 decimal places.`, `${num(a)} × ${num(b)} = ${num(p)}.`]);
      }],
      [() => {
        const n = rand(2, 5), p = r2(rand(1, 4) + rand(1, 19) * 0.05), pen = r2(rand(1, 3) + rand(1, 19) * 0.05), pay = pick([10, 20]), cost = r2(n * p + pen);
        if (cost >= pay) return null;
        const nm = name();
        return Q(`${nm} buys ${n} notebooks for ${money(p, true)} each and a pen for ${money(pen, true)}. ${nm} pays with a $${pay} bill. How much change should ${nm} get?`, money(r2(pay - cost), true),
          [money(r2(pay - p - pen), true), money(cost, true), money(r2(pay - n * p), true), money(r2(pay - cost + 1), true)],
          [`Notebooks: ${n} × ${money(p, true)} = ${money(r2(n * p), true)}.`, `Add the pen: ${money(r2(n * p), true)} + ${money(pen, true)} = ${money(cost, true)}.`, `Change: $${pay}.00 − ${money(cost, true)} = ${money(r2(pay - cost), true)}.`]);
      }, () => {
        const d = pick([1.5, 2.4, 3.2, 2.5, 1.8]), n = rand(3, 6), extra = pick([3.6, 4.5, 5.2, 2.75, 6]), tot = r4(d * n + extra), km = (v) => `${num(v)} km`;
        return Q(`${name()} runs ${num(d)} km every day for ${n} days, and then runs ${num(extra)} km on Saturday. How far is that in all?`, km(tot),
          [km(r4(d + extra)), km(r4(d * (n + 1))), km(r4(d * n)), km(r4(tot + 1))],
          [`The ${n} days: ${n} × ${num(d)} = ${num(r4(d * n))} km.`, `Add Saturday: ${num(r4(d * n))} + ${num(extra)} = ${num(tot)} km.`]);
      }],
    ];

    /* ---------- Integers: a first look at negative numbers ---------- */
    G.integers = [null,
      [() => {
        const a = rand(2, 25), neg = Math.random() < 0.6, v = neg ? -a : a;
        return Q(`What is the opposite of ${num(v)}?`, num(-v), [num(v), num(1 / v === Infinity ? 0 : 0), num(-v + 1), num(-v - 1)].filter((w) => w !== num(-v)),
          [`Opposite numbers are the same distance from 0 on opposite sides of the number line.`, `${num(v)} is ${a} ${neg ? "to the left of" : "to the right of"} 0, so its opposite is ${a} ${neg ? "to the right" : "to the left"}: ${num(-v)}.`]);
      }, () => {
        const a = rand(2, 9), less = n0(a + rand(1, 6)), others = shuffle([n0(a - 1 > 0 ? a - 1 : 0), num(0), num(a), n0(Math.max(1, a - 2))].filter((x, i, arr) => arr.indexOf(x) === i)).slice(0, 3);
        return Q(`Which number is less than ${n0(a)}?`, less, [], [`On a number line, numbers to the left are less.`, `Numbers less than ${n0(a)} are farther left, so they're "more negative".`, `${less} is to the left of ${n0(a)}, so ${less} < ${n0(a)}.`], { fixed: shuffle([less, ...others]) });
      }],
      [() => {
        const t = -rand(2, 12), up = rand(5, 20), F = (v) => `${num(v)}°F`;
        return Q(`At 6 a.m. the temperature was ${F(t)}. By noon it had risen ${up}°F. What was the temperature at noon?`, F(t + up),
          [F(-t + up), F(t - up), F(-(t + up)), F(up)], [`Rising means adding: ${num(t)} + ${up}.`, `Start at ${num(t)} on a number line and move ${up} to the right.`, `You land on ${num(t + up)}, so it was ${F(t + up)}.`]);
      }, () => {
        const d = rand(10, 60), up = rand(5, 80), ft = (v) => `${num(v)} feet`;
        return Q(`A diver is ${d} feet below sea level (${num(-d)} feet). She swims up ${up} feet. What is her new position?`, ft(up - d),
          [ft(d + up), ft(-d - up), ft(d - up), ft(up)], [`Going up means adding: ${num(-d)} + ${up}.`, `${num(-d)} + ${up} = ${num(up - d)}.`, up > d ? `She's now above sea level.` : `She's still below sea level.`]);
      }],
      [() => {
        const a = rand(3, 40), neg = Math.random() < 0.7;
        return Q(`What is the value of |${num(neg ? -a : a)}|?`, num(a), [num(-a), num(0), num(a + 1)],
          [`Absolute value is a number's distance from 0.`, `${num(neg ? -a : a)} is ${a} units from 0, so |${num(neg ? -a : a)}| = ${a}. Absolute value is never negative.`]);
      }, () => {
        let v; do { v = shuffle([-rand(1, 9), -rand(10, 15), rand(0, 9), rand(10, 14)]); } while (new Set(v).size < 4);
        const asc = v.slice().sort((a, b) => a - b), L = (a) => a.map(num).join(", ");
        const bySize = v.slice().sort((a, b) => Math.abs(a) - Math.abs(b)), sw = asc.slice(); [sw[0], sw[1]] = [sw[1], sw[0]];
        return Q(`Which list shows these numbers from least to greatest?\n${L(v)}`, L(asc), [L(bySize), L(sw), L(asc.slice().reverse())],
          [`Negative numbers are less than 0 and positive numbers. The "more negative" a number is, the less it is.`, `${num(asc[0])} is farthest left on the number line, so it's the least.`, `Least to greatest: ${L(asc)}.`], { fill: false });
      }],
      [() => {
        const a = rand(3, 15), b = rand(2, 15), kind = rand(0, 2);
        const [ex, v] = kind === 0 ? [`(${n0(a)}) + ${b}`, -a + b] : kind === 1 ? [`(${n0(a)}) + (${n0(b)})`, -a - b] : [`${b} + (${n0(a)})`, b - a];
        return Q(`What is the value of ${ex}?`, num(v), [num(-v), num(a + b), num(-(a + b)) === num(v) ? num(a - b) : num(-(a + b)), num(v + 1)],
          [kind === 1 ? `Both numbers are negative, so add their sizes and keep the negative sign: ${a} + ${b} = ${a + b}.` : `The signs are different, so subtract the sizes: ${Math.max(a, b)} − ${Math.min(a, b)} = ${Math.abs(a - b)}.`,
            kind === 1 ? `The answer is ${num(v)}.` : `Keep the sign of the number with the bigger size (${a > b ? n0(a) : num(b)}): ${num(v)}.`]);
      }, () => {
        let a, b; do { a = rand(2, 12); b = rand(3, 18); } while (a >= b);
        return Q(`What is the value of ${a} − ${b}?`, num(a - b), [num(b - a), num(a + b), num(-(a + b)), num(a - b + 1)],
          [`Start at ${a} on a number line and move ${b} to the left.`, `Moving ${a} left gets you to 0, then ${b - a} more gets you to ${num(a - b)}.`, `${a} − ${b} = ${num(a - b)}.`]);
      }],
      [() => {
        let x, y; do { x = rand(-6, 6); y = rand(-6, 6); } while (!x || !y);
        const q = x > 0 ? (y > 0 ? "Quadrant I" : "Quadrant IV") : y > 0 ? "Quadrant II" : "Quadrant III";
        return Q(`In which quadrant is the point ${pt(x, y)}?`, q, [], [`Quadrant I: x and y both positive. II: x negative, y positive. III: both negative. IV: x positive, y negative.`, `For ${pt(x, y)}, x is ${x > 0 ? "positive" : "negative"} and y is ${y > 0 ? "positive" : "negative"}, so it's in ${q}.`],
          { fixed: ["Quadrant I", "Quadrant II", "Quadrant III", "Quadrant IV"] });
      }, () => {
        let x, y; do { x = rand(-6, 6); y = rand(-6, 6); } while (!x || !y || Math.abs(x) === Math.abs(y));
        return Q(`What are the coordinates of point P?`, pt(x, y), [pt(y, x), pt(-x, y), pt(x, -y)],
          [`Coordinates are (x, y): first how far left or right, then how far up or down.`, `P is ${Math.abs(x)} ${x > 0 ? "right" : "left"} and ${Math.abs(y)} ${y > 0 ? "up" : "down"}, so P is ${pt(x, y)}.`],
          { figure: figGrid([{ x, y, label: "P" }]), fill: false });
      }],
      [() => {
        const a = rand(2, 9), b = rand(2, 9), kind = rand(0, 3);
        const [ex, v, why] = [[`(${n0(a)}) × ${b}`, -a * b, "A negative times a positive is negative."], [`(${n0(a)}) × (${n0(b)})`, a * b, "A negative times a negative is positive."],
          [`${num(-a * b)} ÷ ${b}`, -a, "A negative divided by a positive is negative."], [`${num(-a * b)} ÷ (${n0(b)})`, a, "A negative divided by a negative is positive."]][kind];
        return Q(`What is the value of ${ex}?`, num(v), [num(-v), num(kind < 2 ? a + b : a * b), num(kind < 2 ? -(a + b) : -(a * b))],
          [kind < 2 ? `Multiply the sizes: ${a} × ${b} = ${a * b}.` : `Divide the sizes: ${a * b} ÷ ${b} = ${a}.`, why, `So ${ex} = ${num(v)}.`]);
      }, () => {
        let a, b; do { a = rand(2, 15); b = rand(2, 15); } while (a === b);
        const far = a > b ? n0(a) : num(b);
        return Q(`Which number is farther from 0 on a number line: ${n0(a)} or ${b}?`, `${far}`, [], [`Distance from 0 is the absolute value.`, `|${n0(a)}| = ${a} and |${b}| = ${b}.`, `${Math.max(a, b)} > ${Math.min(a, b)}, so ${far} is farther from 0.`],
          { fixed: [n0(a), num(b), "They are the same distance", "Neither, they're both 0"] });
      }],
      [() => {
        const x = rand(-5, 5), y1 = -rand(1, 6), y2 = rand(1, 6), d = y2 - y1;
        return Q(`What is the distance between point A ${pt(x, y1)} and point B ${pt(x, y2)}?`, cnt(d, "unit"),
          [cnt(Math.abs(y2 + y1) || d + 2, "unit"), cnt(y2, "unit"), cnt(d + 1, "unit"), cnt(-y1, "unit")],
          [`The points have the same x, so the distance is how far apart the y-values are.`, `From ${num(y1)} up to 0 is ${-y1}, and from 0 up to ${y2} is ${y2}.`, `${-y1} + ${y2} = ${d} units.`],
          { figure: figGrid([{ x, y: y1, label: "A" }, { x, y: y2, label: "B" }]) });
      }, () => {
        const s = -rand(5, 20), a = rand(3, 12), b = rand(3, 12), v = s + a - b, nm = name();
        return Q(`${nm}'s score in a game was ${num(s)}. ${nm} gained ${a} points and then lost ${b} points. What is the score now?`, num(v),
          [num(s - a + b), num(-s + a - b), num(s + a + b), num(v - 1)],
          [`Gaining adds and losing subtracts: ${num(s)} + ${a} − ${b}.`, `${num(s)} + ${a} = ${num(s + a)}.`, `${num(s + a)} − ${b} = ${num(v)}.`]);
      }],
    ];

    /* ---------- Fractions & percents: the basics ---------- */
    G.fdp = [null,
      [() => {
        let n, d; do { d = pick([3, 4, 5, 6, 8]); n = rand(1, d - 1); } while (gcd(n, d) > 1);
        const k = rand(2, 4);
        return Q(`Which fraction is equal to ${n}/${d}?`, `${n * k}/${d * k}`, [`${n + k}/${d + k}`, `${n * k}/${d + k}`, `${n + 1}/${d * k}`].filter((w) => w !== `${n * k}/${d * k}`),
          [`Equal fractions come from multiplying the top and bottom by the same number.`, `${n} × ${k} = ${n * k} and ${d} × ${k} = ${d * k}, so ${n}/${d} = ${n * k}/${d * k}.`, `Adding the same number to the top and bottom does not make an equal fraction.`], { fill: false });
      }, () => {
        let n, d, k; do { d = pick([3, 4, 5, 6]); n = rand(1, d - 1); k = rand(2, 6); } while (gcd(n, d) > 1);
        return Q(`What is ${n * k}/${d * k} in simplest form?`, `${n}/${d}`, [`${d}/${n}`, `${n + 1}/${d + 1}`, `${n * k - 1}/${d * k - 1}`, `${n * k}/${d}`].filter((w) => w !== `${n}/${d}`),
          [`Find the greatest number that divides both ${n * k} and ${d * k}: it's ${k * gcd(n, d)}.`, `${n * k} ÷ ${k} = ${n} and ${d * k} ÷ ${k} = ${d}.`, `So ${n * k}/${d * k} = ${n}/${d}.`], { fill: false });
      }],
      [() => {
        let a, b, x, y; do { [a, b] = pick([[2, 4], [2, 8], [4, 8], [3, 6], [3, 9], [5, 10], [2, 6], [4, 12]]); x = rand(1, a - 1); y = rand(1, b - 1); } while (gcd(x, a) > 1 || gcd(y, b) > 1);
        const s = Radd([x, a], [y, b]);
        return Q(`What is ${x}/${a} + ${y}/${b}?`, Rm(s), [`${x + y}/${a + b}`, Rm(R(x + y, b)), Rm(Radd(s, [1, b]))].filter((w) => w !== Rm(s)),
          [`Use a common denominator of ${b}: ${x}/${a} = ${x * (b / a)}/${b}.`, `${x * (b / a)}/${b} + ${y}/${b} = ${x * (b / a) + y}/${b}.`, `Simplify: ${Rm(s)}. (Don't add the denominators.)`], { fill: false });
      }, () => {
        let w1, w2, a, b, d; do { d = pick([2, 4, 3, 6, 8]); a = rand(1, d - 1); b = rand(1, d - 1); w1 = rand(3, 8); w2 = rand(1, w1 - 1); } while (a < b || gcd(a, d) > 1 && gcd(b, d) > 1);
        const A = R(w1 * d + a, d), B = R(w2 * d + b, d), D = Rsub(A, B);
        return Q(`What is ${mixed(A[0], A[1])} − ${mixed(B[0], B[1])}?`, Rm(D), [Rm(Radd(A, B)), Rm(Radd(D, [1, 1])), Rm(Rsub(D, [1, d]))],
          [`Subtract the whole numbers: ${w1} − ${w2} = ${w1 - w2}.`, `Subtract the fractions: ${a}/${d} − ${b}/${d} = ${frac(a - b, d)}.`, `Put them together: ${Rm(D)}.`], { fill: false });
      }],
      [() => {
        const [n, d] = pick([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [3, 10], [7, 10], [1, 8], [3, 8], [9, 20], [7, 25]]), v = n / d;
        return Q(`What is ${n}/${d} written as a decimal?`, num(v), [num(r4(n / 10 + d / 100)), num(r4(d / n / 10)), num(r4(v * 10)), num(r4(v + 0.1))],
          [`A fraction means divide: ${n} ÷ ${d}.`, d === 10 || d === 100 ? `${n}/${d} = ${num(v)}.` : `Make the bottom 10 or 100: ${n}/${d} = ${num(v * 100)}/100 = ${num(v)}.`]);
      }, () => {
        const v = pick([0.35, 0.7, 0.05, 0.42, 0.9, 0.125, 0.08, 1.5]);
        return Q(`What is ${num(v)} written as a percent?`, `${num(v * 100)}%`, [`${num(v * 10)}%`, `${num(v)}%`, `${num(v * 1000)}%`],
          [`Percent means "out of 100", so multiply by 100.`, `${num(v)} × 100 = ${num(v * 100)}, so ${num(v)} = ${num(v * 100)}%.`]);
      }],
      [() => {
        const p = pick([10, 25, 50, 20, 75]), n = rand(2, 20) * 20, v = (n * p) / 100;
        return Q(`What is ${p}% of ${n}?`, num(v), [num(n - v), num(n / p), num(v * 2), num(p)],
          [`${p}% = ${frac(p, 100)}.`, `${frac(p, 100)} of ${n} is ${n} ÷ ${100 / gcd(p, 100)} × ${p / gcd(p, 100)} = ${num(v)}.`]);
      }, () => {
        let n, d, w; do { d = pick([3, 4, 5, 6, 8]); n = rand(1, d - 1); w = d * rand(2, 9); } while (gcd(n, d) > 1);
        return Q(`What is ${n}/${d} of ${w}?`, num((w / d) * n), [num(w / d), num(w * n), num(w - (w / d) * n), num(w / n)].filter((x) => x !== num((w / d) * n)),
          [`Find 1/${d} of ${w}: ${w} ÷ ${d} = ${w / d}.`, `Then ${n}/${d} is ${n} of those: ${n} × ${w / d} = ${(w / d) * n}.`]);
      }],
      [() => {
        let a, b, c, d; do { [b, d] = pick([[8, 5], [3, 5], [4, 6], [6, 8], [5, 4], [10, 3]]); a = rand(1, b - 1); c = rand(1, d - 1); } while (a / b === c / d || gcd(a, b) > 1 || gcd(c, d) > 1);
        const big = a / b > c / d ? `${a}/${b}` : `${c}/${d}`, L = lcm(b, d);
        return Q(`Which fraction is greater: ${a}/${b} or ${c}/${d}?`, big, [], [`Use a common denominator of ${L}.`, `${a}/${b} = ${a * (L / b)}/${L} and ${c}/${d} = ${c * (L / d)}/${L}.`, `${Math.max(a * (L / b), c * (L / d))}/${L} is more, so ${big} is greater.`],
          { fixed: [`${a}/${b}`, `${c}/${d}`, "They are equal", "You can't tell"] });
      }, () => {
        let part, whole; do { whole = pick([20, 25, 50, 10, 4, 5]); part = rand(1, whole - 1); } while (((part * 100) / whole) % 1);
        return Q(`${name()} got ${part} out of ${whole} questions right. What percent is that?`, `${(part * 100) / whole}%`, [`${part}%`, `${whole - part}%`, `${100 - (part * 100) / whole}%`],
          [`Percent means "out of 100". Make the bottom 100: ${part}/${whole} = ${part * (100 / whole)}/100.`, `${part * (100 / whole)} out of 100 is ${(part * 100) / whole}%.`]);
      }],
      [() => {
        const P = rand(4, 20) * 4, d = pick([25, 50, 10, 20]), s = (P * (100 - d)) / 100;
        return Q(`A shirt costs $${P}. It's on sale for ${d}% off. What is the sale price?`, money(s, !Number.isInteger(s)), [money((P * d) / 100, !Number.isInteger(s)), money(P - d, !Number.isInteger(s)), money(P + (P * d) / 100, !Number.isInteger(s))],
          [`${d}% of $${P} is ${money((P * d) / 100, !Number.isInteger(s))}. That's how much you save.`, `Sale price: $${P} − ${money((P * d) / 100, !Number.isInteger(s))} = ${money(s, !Number.isInteger(s))}.`]);
      }, () => {
        let a, b, c, d; do { a = rand(1, 4); b = rand(2, 6); c = rand(1, 5); d = rand(2, 8); } while (a >= b || c >= d || gcd(a, b) > 1 || gcd(c, d) > 1);
        const p = Rmul([a, b], [c, d]);
        return Q(`What is ${a}/${b} × ${c}/${d}?`, Rs(p), [Rs(R(a + c, b + d)), Rs(R(a * d, b * c)), Rs(R(a * c, b + d)), Rs(Radd([a, b], [c, d]))].filter((w) => w !== Rs(p)),
          [`Multiply the tops and multiply the bottoms.`, `${a} × ${c} = ${a * c} and ${b} × ${d} = ${b * d}.`, `${a * c}/${b * d}${Rs(p) !== `${a * c}/${b * d}` ? ` = ${Rs(p)}` : ""}.`], { fill: false });
      }],
      [() => {
        const [s, sd] = pick([[1, 4], [1, 3], [1, 2], [1, 8], [2, 3], [3, 4]]), w = rand(2, 6), n = (w * sd) / s;
        if (!Number.isInteger(n)) return null;
        return Q(`How many ${s}/${sd}-cup scoops are in ${w} cups of rice?`, num(n), [num(w * s / sd) === num(n) ? num(n + 1) : Rm(R(w * s, sd)), num(w + sd), num(n / 2) === num(n) ? num(n + 2) : num(n / 2), num(w * sd)].filter((x) => x !== num(n)),
          [`Divide: ${w} ÷ ${s}/${sd}.`, s === 1 ? `Each cup has ${sd} scoops of 1/${sd}, so ${w} cups have ${w} × ${sd} = ${n}.` : `Multiply by the reciprocal: ${w} × ${sd}/${s} = ${w * sd}/${s} = ${n}.`]);
      }, () => {
        const b = rand(10, 60), t = pick([15, 20, 10]), tip = r2((b * t) / 100);
        return Q(`A meal costs $${b}. ${name()} leaves a ${t}% tip. How much is the tip?`, money(tip, true), [money(r2(b + tip), true), money(t, true), money(r2(tip * 10), true), money(r2(tip / 2), true)],
          [`Find 10% first by moving the decimal point one place left: 10% of $${b} is ${money(b / 10, true)}.`, t === 10 ? `So the tip is ${money(tip, true)}.` : t === 20 ? `20% is 2 × 10%: 2 × ${money(b / 10, true)} = ${money(tip, true)}.` : `15% is 10% + 5%: ${money(b / 10, true)} + ${money(b / 20, true)} = ${money(tip, true)}.`]);
      }],
    ];

    /* ---------- Ratios and rates ---------- */
    G.ratios = [null,
      [() => {
        let a, b; do { a = rand(2, 9); b = rand(2, 9); } while (a === b || gcd(a, b) > 1);
        const [x, y] = pick([["red marbles", "blue marbles"], ["cats", "dogs"], ["girls", "boys"], ["apples", "bananas"]]);
        return Q(`A box has ${a} ${x} and ${b} ${y}. What is the ratio of ${x} to ${y}?`, `${a} : ${b}`, [], [`"${x} to ${y}" means ${x} first, then ${y}.`, `There are ${a} ${x} and ${b} ${y}, so the ratio is ${a} : ${b}.`],
          { fixed: shuffle([`${a} : ${b}`, `${b} : ${a}`, `${a} : ${a + b}`, `${b} : ${a + b}`]) });
      }, () => {
        const each = rand(2, 9), n = rand(3, 9), [it, its] = pick([["notebook", "notebooks"], ["ticket", "tickets"], ["bracelet", "bracelets"]]);
        return Q(`${n} ${its} cost $${each * n}. What is the cost of 1 ${it}?`, money(each), [money(each * n * n), money(each + n), money(each * n - n), money(each + 1)],
          [`Unit rate: divide the total cost by the number of ${its}.`, `$${each * n} ÷ ${n} = $${each}.`]);
      }],
      [() => {
        let a, b; do { a = rand(2, 5); b = rand(3, 9); } while (a === b || gcd(a, b) > 1);
        const k = rand(3, 6), miss = rand(1, 2);
        const rows = [[a, b], [a * 2, b * 2], [a * k, b * k]], ask = miss === 1 ? [a * 2, "?"] : [a * k, "?"], ans = miss === 1 ? b * 2 : b * k;
        return Q(`The table shows equivalent ratios. What number is missing?`, num(ans), [num(ask[0] + (b - a)), num(ans + b), num(ans - 1)],
          [`The ratio is ${a} : ${b}.`, `${ask[0]} is ${ask[0] / a} times ${a}, so the missing number is ${ask[0] / a} times ${b}.`, `${ask[0] / a} × ${b} = ${ans}.`],
          { figure: table([["Cups of juice", ...rows.map((r, i) => String(i === miss ? ask[0] : r[0]))], ["Cups of water", ...rows.map((r, i) => (i === miss ? "?" : String(r[1])))]]) });
      }, () => {
        const f = rand(2, 5), c = rand(2, 4), k = rand(2, 5), C = c * k;
        return Q(`A recipe uses ${f} cups of flour to make ${c} cakes. How many cups of flour are needed for ${C} cakes?`, num(f * k), [num(f + C - c), num(f * C), num(C), num(f * k + f)],
          [`${C} cakes is ${k} times as many as ${c} cakes.`, `So you need ${k} times as much flour: ${k} × ${f} = ${f * k} cups.`]);
      }],
      [() => {
        const h = rand(2, 6), r = rand(4, 13) * 5, m = (v) => `${num(v)} miles per hour`;
        return Q(`A car travels ${r * h} miles in ${h} hours at a steady speed. What is its speed?`, m(r), [m(r * h * h), m(r + h), m(r * h - h), m(r / 5)].filter((w) => w !== m(r)),
          [`Speed = distance ÷ time.`, `${r * h} ÷ ${h} = ${r} miles per hour.`]);
      }, () => {
        const [a, pa] = pick([[6, 3], [4, 2.4], [5, 4], [3, 1.5]]), [b, pb] = pick([[10, 4.5], [8, 5.6], [12, 7.2], [10, 6.5]]), ua = pa / a, ub = pb / b;
        if (ua === ub) return null;
        const better = ua < ub ? `${a} for ${money(pa, true)}` : `${b} for ${money(pb, true)}`;
        return Q(`Which is the better buy for pencils: ${a} for ${money(pa, true)} or ${b} for ${money(pb, true)}?`, better, [],
          [`Find the price of 1 pencil each way.`, `${money(pa, true)} ÷ ${a} = ${money(ua, true)} and ${money(pb, true)} ÷ ${b} = ${money(ub, true)}.`, `${money(Math.min(ua, ub), true)} per pencil is cheaper, so ${better} is the better buy.`],
          { fixed: [`${a} for ${money(pa, true)}`, `${b} for ${money(pb, true)}`, "They cost the same per pencil", "You can't tell"] });
      }],
      [() => {
        let a, b, T; do { a = rand(2, 5); b = rand(2, 7); T = (a + b) * rand(3, 8); } while (a === b || gcd(a, b) > 1);
        const [x, y] = pick([["boys", "girls"], ["dogs", "cats"], ["red cars", "blue cars"]]), k = T / (a + b);
        return Q(`The ratio of ${x} to ${y} is ${a} : ${b}. There are ${T} in all. How many are ${y}?`, num(b * k), [num(a * k), num(b), num(T - b), num(T / 2) === num(b * k) ? num(b * k + 1) : num(T / 2)].filter((w) => w !== num(b * k)),
          [`Each "group" has ${a} ${x} and ${b} ${y}, which is ${a + b} in all.`, `${T} ÷ ${a + b} = ${k} groups.`, `${y[0].toUpperCase() + y.slice(1)}: ${k} × ${b} = ${b * k}.`]);
      }, () => {
        const h = pick([1.5, 2.5, 3, 0.5, 4, 1.25]), mins = h * 60;
        return Q(`How many minutes are in ${num(h)} hours?`, `${num(mins)} minutes`, [`${num(h * 100)} minutes`, `${num(h * 60 + 30)} minutes`, `${num(h * 10)} minutes`, `${num(r2(h * 60 / 2))} minutes`],
          [`There are 60 minutes in 1 hour.`, `${num(h)} × 60 = ${num(mins)} minutes.`]);
      }],
      [() => {
        const s = pick([3, 4, 5, 6]), t = pick([1.5, 2.5, 0.5, 3, 2, 1.5]), d = s * t, H = (v) => `${num(v)} hours`;
        return Q(`${name()} walks ${s} miles per hour. How long does it take to walk ${num(d)} miles?`, H(t), [H(d * s), H(t + 1), H(r4(s / d)), H(d)].filter((w) => w !== H(t)),
          [`Time = distance ÷ speed.`, `${num(d)} ÷ ${s} = ${num(t)} hours.`]);
      }, () => {
        const [a, b] = pick([[1, 2], [1, 3], [3, 4], [2, 3], [1, 4]]), n = rand(3, 8), tot = R(a * n, b);
        return Q(`One batch of muffins uses ${a}/${b} cup of sugar. How much sugar is needed for ${n} batches?`, cups(tot),
          [cups(R(a + n, b)), cups(R(n, b)), cups(Radd(tot, [1, 1])), cups(R(a, b * n)), cups(R(a * n, b + 1))],
          [`Multiply: ${n} × ${a}/${b} = ${a * n}/${b}.`, tot[1] > 1 && tot[0] > tot[1] ? `${a * n}/${b} = ${Rm(tot)} cups.` : `That's ${cups(tot)}.`], { fill: false });
      }],
      [() => {
        let p1, h1, p2, h2; do { h1 = rand(2, 6); h2 = rand(2, 6); p1 = h1 * rand(15, 40); p2 = h2 * rand(15, 40); } while (p1 / h1 === p2 / h2 || h1 === h2);
        const [A, B] = shuffle(["Ana", "Ben", "Cole", "Dee"]).slice(0, 2), fast = p1 / h1 > p2 / h2 ? A : B;
        return Q(`${A} read ${p1} pages in ${h1} hours. ${B} read ${p2} pages in ${h2} hours. Who read faster?`, fast, [],
          [`Find pages per hour for each reader.`, `${A}: ${p1} ÷ ${h1} = ${p1 / h1}. ${B}: ${p2} ÷ ${h2} = ${p2 / h2}.`, `${fast} read more pages each hour, so ${fast} read faster.`],
          { fixed: [A, B, "They read at the same speed", "You can't tell"] });
      }, () => {
        const s = pick([2, 5, 10, 4, 25]), c = rand(2, 9) + pick([0, 0.5]), km = (v) => `${num(v)} km`;
        return Q(`On a map, 1 cm stands for ${s} km. Two towns are ${num(c)} cm apart on the map. How far apart are they really?`, km(c * s), [km(c + s), km(r4(c / s)), km(s), km(c * s + s)],
          [`Each centimeter is ${s} km.`, `${num(c)} × ${s} = ${num(c * s)} km.`]);
      }],
      [() => {
        let a, b, n; do { a = rand(1, 4); b = rand(a + 1, 8); n = b * rand(3, 10); } while (gcd(a, b) > 1);
        return Q(`A team's ratio of wins to games played is ${a} : ${b}. The team played ${n} games. How many games did it win?`, num((n / b) * a), [num(n - (n / b) * a), num(n / b), num(a * n), num((n / b) * a + 1)],
          [`${a} : ${b} means ${cnt(a, "win")} for every ${b} games.`, `${n} games is ${n / b} groups of ${b}.`, `Wins: ${n / b} × ${a} = ${(n / b) * a}.`]);
      }, () => {
        const t = pick([2, 3, 4, 5]), per = rand(5, 30), m = t * per;
        return Q(`A machine makes ${m} toys in ${t} minutes. At that rate, how many toys does it make in 1 hour?`, num(per * 60), [num(m * 60), num(per), num(m * 6), num(per * 100)],
          [`Toys per minute: ${m} ÷ ${t} = ${per}.`, `1 hour = 60 minutes: ${per} × 60 = ${num(per * 60)} toys.`]);
      }],
    ];

    /* ---------- Exponents and square roots ---------- */
    G.exponents = [null,
      [() => {
        const b = rand(2, 9), e = rand(2, 4), rep = Array(e).fill(b).join(" × ");
        return Q(`Which expression is equal to ${b}${sup(e)}?`, rep, [], [`The exponent tells how many times to use the base as a factor.`, `${b}${sup(e)} = ${rep}. It is not ${b} × ${e}.`],
          { fixed: shuffle([rep, `${b} × ${e}`, b !== e ? Array(b).fill(e).join(" × ") : Array(e + 1).fill(b).join(" × "), Array(e).fill(b).join(" + ")]) });
      }, () => {
        const [b, e] = pick([[2, 4], [2, 5], [3, 3], [5, 2], [4, 3], [10, 3], [2, 3], [6, 2], [3, 4]]), v = b ** e;
        return Q(`What is the value of ${b}${sup(e)}?`, num(v), [num(b * e), num(e ** b) === num(v) ? num(v + b) : num(e ** b), num(b + e), num(v * b)],
          [`${b}${sup(e)} = ${Array(e).fill(b).join(" × ")}.`, `That equals ${num(v)}.`]);
      }],
      [() => {
        const r = rand(4, 12);
        return Q(`What is √${r * r}?`, num(r), [num((r * r) / 2), num(r * r), num(r + 1), num(r - 1)],
          [`√${r * r} asks: what number times itself is ${r * r}?`, `${r} × ${r} = ${r * r}, so √${r * r} = ${r}.`]);
      }, () => {
        const r = rand(11, 15);
        return Q(`What is ${r}²?`, num(r * r), [num(r * 2), num(r * r - r), num(r * r + 10), num(r * 10 + 2)],
          [`${r}² = ${r} × ${r}.`, `${r} × ${r} = ${r * r}.`]);
      }],
      [() => {
        const e = rand(2, 6), a = r2(rand(11, 99) / 10);
        return Q(`What is ${num(a)} × 10${sup(e)}?`, num(r4(a * 10 ** e)), [num(r4(a * 10 ** (e - 1))), num(r4(a * 10 ** (e + 1))), num(r4(a * e * 10)), num(r4(a + 10 ** e))],
          [`10${sup(e)} = ${num(10 ** e)}.`, `Multiplying by 10${sup(e)} moves the decimal point ${e} places to the right.`, `${num(a)} × 10${sup(e)} = ${num(r4(a * 10 ** e))}.`]);
      }, () => {
        const b = rand(2, 9), e = rand(3, 6), rep = Array(e).fill(b).join(" × ");
        return Q(`Which is ${rep} written with an exponent?`, `${b}${sup(e)}`, [`${e}${sup(b)}`, `${b} × ${e}`, `${b}${sup(e + 1)}`],
          [`Count how many times ${b} is multiplied: ${e} times.`, `So ${rep} = ${b}${sup(e)}.`], { fill: false });
      }],
      [() => {
        const a = rand(2, 9), b = rand(2, 5), c = rand(2, 6), v = a + b * b * c;
        return Q(`What is the value of ${a} + ${b}² × ${c}?`, num(v), [num((a + b * b) * c), num(a + b * 2 * c), num((a + b) ** 2 * c), num(v + 1)],
          [`Exponents first: ${b}² = ${b * b}.`, `Then multiply: ${b * b} × ${c} = ${b * b * c}.`, `Then add: ${a} + ${b * b * c} = ${v}.`]);
      }, () => {
        let a, b; do { a = rand(3, 10); b = rand(2, 9); } while (a <= b);
        return Q(`What is the value of ${a}² − ${b}²?`, num(a * a - b * b), [num((a - b) ** 2), num(2 * a - 2 * b), num(a * a + b * b), num(a * a - b)],
          [`${a}² = ${a * a} and ${b}² = ${b * b}.`, `${a * a} − ${b * b} = ${a * a - b * b}.`]);
      }],
      [() => {
        const sq = pick([16, 25, 36, 49, 64, 81, 100, 121, 144]), non = shuffle([18, 24, 32, 40, 45, 50, 60, 72, 80, 90, 27, 12]).filter((x) => x !== sq).slice(0, 3);
        return Q(`Which number is a perfect square?`, num(sq), non.map(num), [`A perfect square is a whole number times itself.`, `${Math.sqrt(sq)} × ${Math.sqrt(sq)} = ${sq}, so ${sq} is a perfect square.`, `No whole number times itself makes ${non.join(", ")}.`], { fill: false });
      }, () => {
        const [a, b] = pick([[2, 5], [3, 4], [2, 6], [4, 3], [5, 3], [2, 4]]), x = a ** b, y = b ** a;
        if (x === y) return null;
        const [hi, lo] = x > y ? [`${a}${sup(b)}`, `${b}${sup(a)}`] : [`${b}${sup(a)}`, `${a}${sup(b)}`];
        return Q(`How much greater is ${hi} than ${lo}?`, num(Math.abs(x - y)), [num(Math.abs(a * b - b * a) || 1), num(Math.max(x, y)), num(Math.abs(a - b)), num(Math.abs(x - y) + 2)],
          [`${a}${sup(b)} = ${x} and ${b}${sup(a)} = ${y}.`, `${Math.max(x, y)} − ${Math.min(x, y)} = ${Math.abs(x - y)}.`]);
      }],
      [() => {
        let a, b, c; do { a = rand(6, 15); b = rand(1, 5); c = rand(2, 5); } while (((a - b) ** 2) % c);
        return Q(`What is the value of (${a} − ${b})² ÷ ${c}?`, num((a - b) ** 2 / c), [num((a * a - b) / c) === num((a - b) ** 2 / c) ? num(1) : num(r2((a * a - b * b) / c)), num(((a - b) * 2) / c), num((a - b) ** 2), num((a - b) ** 2 / c + c)],
          [`Parentheses first: ${a} − ${b} = ${a - b}.`, `Then the exponent: ${a - b}² = ${(a - b) ** 2}.`, `Then divide: ${(a - b) ** 2} ÷ ${c} = ${num((a - b) ** 2 / c)}.`]);
      }, () => {
        const n = rand(2, 11), v = rand(n * n + 1, (n + 1) ** 2 - 1);
        return Q(`√${v} is between which two whole numbers?`, `${n} and ${n + 1}`, [], [`Find perfect squares on each side of ${v}.`, `${n}² = ${n * n} and ${n + 1}² = ${(n + 1) ** 2}.`, `${v} is between ${n * n} and ${(n + 1) ** 2}, so √${v} is between ${n} and ${n + 1}.`],
          { fixed: shuffle([`${n} and ${n + 1}`, `${n - 1} and ${n}`, `${n + 1} and ${n + 2}`, Math.floor(v / 2) > n + 1 ? `${Math.floor(v / 2)} and ${Math.floor(v / 2) + 1}` : `${n + 2} and ${n + 3}`]) });
      }],
      [() => {
        const x = rand(2, 9), c = rand(1, 12), L = pick(["x", "n", "a"]);
        return Q(`What is the value of ${L}² + ${c} when ${L} = ${x}?`, num(x * x + c), [num(2 * x + c), num((x + c) ** 2), num(x * x * c), num(x + c)],
          [`Put ${x} in for ${L}: ${x}² + ${c}.`, `${x}² = ${x * x}.`, `${x * x} + ${c} = ${x * x + c}.`]);
      }, () => {
        const e = rand(2, 3), a = rand(12, 98) * 10 ** (e - 1), v = a / 10 ** e;
        return Q(`What is ${num(a)} ÷ 10${sup(e)}?`, num(v), [num(a / 10 ** (e + 1)), num(a / 10 ** Math.max(0, e - 1)), num(a * 10 ** e), num(r4(a / (10 * e) + 1))],
          [`10${sup(e)} = ${10 ** e}.`, `Dividing by ${10 ** e} moves the decimal point ${e} place${e > 1 ? "s" : ""} to the left.`, `${num(a)} ÷ ${10 ** e} = ${num(v)}.`]);
      }],
    ];

    /* ---------- Expressions and equations ---------- */
    G.equations = [null,
      [() => {
        const a = rand(5, 40), x = rand(4, 60);
        return Q(`Solve for x:\nx + ${a} = ${a + x}`, num(x), [num(2 * a + x), num(a), num(x + 1), num(x - 1)],
          [`Undo adding ${a}: subtract ${a} from both sides.`, `x = ${a + x} − ${a} = ${x}.`]);
      }, () => {
        const a = rand(3, 12), x = rand(3, 12);
        return Q(`Solve for x:\n${a}x = ${a * x}`, num(x), [num(a * x - a), num(a * x * a), num(a + x), num(x + 1)],
          [`${a}x means ${a} times x. Undo it by dividing both sides by ${a}.`, `x = ${a * x} ÷ ${a} = ${x}.`]);
      }],
      [() => {
        const a = rand(2, 9), b = rand(1, 15), n = rand(2, 10), L = pick(["n", "x", "y"]);
        return Q(`What is the value of ${a}${L} + ${b} when ${L} = ${n}?`, num(a * n + b), [num(a + n + b), num(a * (n + b)), num(Number(`${a}${n}`) + b), num(a * n)],
          [`${a}${L} means ${a} × ${L}. Put ${n} in for ${L}: ${a} × ${n} + ${b}.`, `${a} × ${n} = ${a * n}.`, `${a * n} + ${b} = ${a * n + b}.`]);
      }, () => {
        const k = rand(2, 9), c = pick([...Array(14).keys()].map((i) => i + 2).filter((x) => x !== k)), words = pick([[`${c} more than ${k} times a number n`, `${k}n + ${c}`], [`${c} less than ${k} times a number n`, `${k}n − ${c}`], [`${k} times the sum of a number n and ${c}`, `${k}(n + ${c})`]]);
        const all = [`${k}n + ${c}`, `${k}n − ${c}`, `${k}(n + ${c})`, `${c}n + ${k}`, `${c} − ${k}n`];
        return Q(`Which expression means "${words[0]}"?`, words[1], [], [`"${k} times a number n" is ${k}n.`, words[1].includes("(") ? `"The sum of n and ${c}" is n + ${c}, and it all gets multiplied by ${k}: ${words[1]}.` : `"${c} ${words[1].includes("+") ? "more than" : "less than"}" means ${words[1].includes("+") ? "add" : "subtract"} ${c}: ${words[1]}.`],
          { fixed: shuffle([words[1], ...shuffle(all.filter((w) => w !== words[1])).slice(0, 3)]) });
      }],
      [() => {
        const div = Math.random() < 0.5, a = rand(3, 12), x = div ? a * rand(2, 12) : rand(5, 40), b = div ? x / a : rand(3, 30);
        return div ? Q(`Solve for x:\nx ÷ ${a} = ${b}`, num(x), [num(b / a) === num(x) ? num(x + a) : num(r2(b / a)), num(a + b), num(x - a), num(x + b)],
          [`Undo dividing by ${a}: multiply both sides by ${a}.`, `x = ${b} × ${a} = ${x}.`])
          : Q(`Solve for x:\nx − ${b} = ${x - b}`, num(x), [num(x - 2 * b), num(b), num(x + 1), num(x - b)],
            [`Undo subtracting ${b}: add ${b} to both sides.`, `x = ${x - b} + ${b} = ${x}.`]);
      }, () => {
        let m, b; do { m = rand(2, 5); b = rand(1, 9); } while (b === m || b === 1);
        const xs = [1, 2, 3, 4], ys = xs.map((x) => m * x + b), rule = `y = ${m}x + ${b}`;
        return Q(`Which rule matches the table?`, rule, [], [`Each time x goes up by 1, y goes up by ${m}. So the rule has ${m}x.`, `When x = 1, ${m}x = ${m}, and y is ${m + b}, so add ${b}.`, `The rule is ${rule}. Check: x = 4 gives ${m * 4 + b}.`],
          { figure: table([["x", ...xs.map(String)], ["y", ...ys.map(String)]]), fixed: shuffle([rule, `y = x + ${m + b - 1}`, `y = ${m + b}x`, `y = ${b}x + ${m}`]) });
      }],
      [() => {
        const a = rand(2, 9), x = rand(2, 12), b = rand(1, 20), c = a * x + b;
        return Q(`Solve for x:\n${a}x + ${b} = ${c}`, num(x), [num((c + b) / a) === num(x) ? num(x + 2) : num(r2((c + b) / a)), num(c - b), num(r2(c / a - b)), num(x + 1)],
          [`Undo adding ${b} first: ${a}x = ${c} − ${b} = ${c - b}.`, `Then undo multiplying by ${a}: x = ${c - b} ÷ ${a} = ${x}.`, `Check: ${a} × ${x} + ${b} = ${c}.`]);
      }, () => {
        const s = rand(5, 30), g = rand(5, 30), nm = name(), T = s + g;
        return Q(`${nm} had some stickers. Then ${nm} got ${g} more and now has ${T}. Which equation can be used to find s, the number of stickers ${nm} had at first?`, `s + ${g} = ${T}`, [],
          [`Start with s stickers. Getting ${g} more means adding: s + ${g}.`, `That equals ${T}: s + ${g} = ${T}. (Then s = ${s}.)`], { fixed: shuffle([`s + ${g} = ${T}`, `s − ${g} = ${T}`, `${g}s = ${T}`, `s + ${T} = ${g}`]) });
      }],
      [() => {
        let a, b, c, d; do { a = rand(12, 40); b = rand(2, 6); c = rand(2, 6); d = rand(1, 9); } while (a - b * c + d < 0);
        return Q(`What is the value of ${a} − ${b} × ${c} + ${d}?`, num(a - b * c + d), [num((a - b) * c + d), num(a - b * (c + d)), num(a - b * c - d), num(a + b * c + d)],
          [`Multiply first: ${b} × ${c} = ${b * c}.`, `Then go left to right: ${a} − ${b * c} = ${a - b * c}.`, `${a - b * c} + ${d} = ${a - b * c + d}.`]);
      }, () => {
        const s = rand(1, 12), d = rand(2, 9), seq = [0, 1, 2, 3].map((i) => s + i * d);
        return Q(`What is the next number in the pattern?\n${seq.join(", ")}, ?`, num(s + 4 * d), [num(s + 3 * d + 1), num(s + 5 * d), num(s + 4 * d + d), num(seq[3] * 2)].filter((w) => w !== num(s + 4 * d)),
          [`Find the rule: each number is ${d} more than the one before.`, `${seq[3]} + ${d} = ${s + 4 * d}.`]);
      }],
      [() => {
        const f = rand(2, 8) * 5, m = rand(2, 6) * 5, n = rand(3, 10), T = f + m * n;
        return Q(`A gym charges a $${f} joining fee plus $${m} per month. ${name()} paid $${T} in all. For how many months?`, num(n), [num(T / m) === num(n) ? num(n + 1) : num(r2(T / m)), num(n + 1), num((T + f) / m) === num(n) ? num(n - 1) : num(r2((T + f) / m)), num(T - f)],
          [`Take off the joining fee: $${T} − $${f} = $${T - f}.`, `Divide by the cost per month: $${T - f} ÷ $${m} = ${n} months.`]);
      }, () => {
        const k = rand(2, 12), op = pick([">", "<"]), good = op === ">" ? k + rand(1, 5) : k - rand(1, Math.min(5, k));
        const bads = op === ">" ? [k, k - 1, k - rand(2, 4)] : [k, k + 1, k + rand(2, 5)];
        return Q(`Which value of x makes the inequality x ${op} ${k} true?`, num(good), bads.filter((b) => b >= 0).map(num),
          [`x ${op} ${k} means x is ${op === ">" ? "greater" : "less"} than ${k}.`, `${k} itself doesn't work: ${k} is not ${op === ">" ? "greater" : "less"} than ${k}.`, `${good} ${op} ${k} is true.`], { fill: false });
      }],
      [() => {
        const a = rand(2, 9), b = rand(1, 12), L = pick(["x", "n", "y"]);
        return Q(`Which expression is equivalent to ${a}(${L} + ${b})?`, `${a}${L} + ${a * b}`, [`${a}${L} + ${b}`, `${L} + ${a * b}`, `${a + b}${L}`],
          [`The ${a} multiplies everything inside the parentheses.`, `${a} × ${L} = ${a}${L} and ${a} × ${b} = ${a * b}.`, `So ${a}(${L} + ${b}) = ${a}${L} + ${a * b}.`], { fill: false });
      }, () => {
        const a = rand(2, 9), b = rand(2, 8), c = rand(1, 12), L = pick(["x", "n", "y"]);
        return Q(`Which expression is equivalent to ${a}${L} + ${b}${L} − ${c}?`, `${a + b}${L} − ${c}`, [a + b - c ? coef(a + b - c, L) : `${a + b}${L} − ${c + 1}`, `${a * b}${L} − ${c}`, `${a + b}${L} + ${c}`],
          [`${a}${L} and ${b}${L} are like terms, so you can add them: ${a}${L} + ${b}${L} = ${a + b}${L}.`, `${c} has no ${L}, so it stays by itself: ${a + b}${L} − ${c}.`], { fill: false });
      }, () => {
        const a = rand(2, 6), x = rand(3, 12), b = rand(1, 9), c = a * x - b;
        return Q(`Solve for x:\n${a}x − ${b} = ${c}`, num(x), [num(r2((c - b) / a)), num(c + b), num(x - 1), num(x + 2)],
          [`Undo subtracting ${b}: add ${b} to both sides. ${a}x = ${c + b}.`, `Undo multiplying by ${a}: x = ${c + b} ÷ ${a} = ${x}.`]);
      }],
    ];

    /* ---------- Geometry ---------- */
    G.geometry = [null,
      [() => {
        const L = rand(4, 15), W = rand(2, L - 1), [u, U] = pick(UNITS), ln = lnU(U);
        return Q(`What is the perimeter of the rectangle?`, ln(2 * (L + W)), [ln(L * W), ln(L + W), ln(2 * L + W), ln(4 * L)],
          [`Perimeter is the distance around: add all 4 sides.`, `${L} + ${W} + ${L} + ${W} = ${2 * (L + W)}.`, `The perimeter is ${ln(2 * (L + W))}.`], { figure: figRect(L, W, u) });
      }, () => {
        const L = rand(4, 15), W = rand(2, L - 1), [u, U] = pick(UNITS), sq = sqU(U);
        return Q(`What is the area of the rectangle?`, sq(L * W), [sq(2 * (L + W)), sq(L + W), sq(L * W + L), sq(L * L)],
          [`Area of a rectangle = length × width.`, `${L} × ${W} = ${L * W}.`, `The area is ${sq(L * W)}.`], { figure: figRect(L, W, u) });
      }, () => {
        const [sides, ans, why] = pick([[[7, 7, 7], "Equilateral", "all 3 sides are the same length"], [[5, 5, 8], "Isosceles", "exactly 2 sides are the same length"], [[4, 6, 9], "Scalene", "no sides are the same length"], [[9, 6, 9], "Isosceles", "exactly 2 sides are the same length"], [[3, 5, 7], "Scalene", "no sides are the same length"]]);
        const k = rand(1, 3), s = sides.map((x) => x * k);
        return Q(`A triangle has sides of ${s[0]} cm, ${s[1]} cm, and ${s[2]} cm. What kind of triangle is it?`, ans, [],
          [`Equilateral: 3 equal sides. Isosceles: exactly 2 equal sides. Scalene: no equal sides.`, `This triangle is ${ans.toLowerCase()} because ${why}.`], { fixed: ["Equilateral", "Isosceles", "Scalene", "Right"] });
      }],
      [() => {
        let b, h; do { b = rand(4, 16); h = rand(3, 12); } while ((b * h) % 2);
        const [u, U] = pick(UNITS), sq = sqU(U);
        return Q(`What is the area of the triangle?`, sq((b * h) / 2), [sq(b * h), sq(b + h), sq(((b + h) * 2) / 2 + 1), sq((b * h) / 2 + b)],
          [`Area of a triangle = ½ × base × height.`, `${b} × ${h} = ${b * h}.`, `Half of ${b * h} is ${(b * h) / 2}. The area is ${sq((b * h) / 2)}.`], { figure: figTriangle(b, h, u) });
      }, () => {
        const b = rand(4, 15), h = rand(3, 12), [, U] = pick(UNITS), sq = sqU(U);
        return Q(`A parallelogram has a base of ${b} ${U} and a height of ${h} ${U}. What is its area?`, sq(b * h), [sq((b * h) / 2), sq(2 * (b + h)), sq(b + h), sq(b * h + h)],
          [`Area of a parallelogram = base × height.`, `${b} × ${h} = ${b * h}. The area is ${sq(b * h)}.`, `It's like a rectangle that leans over, so you don't take half.`]);
      }],
      [() => {
        let W, H, w, h; do { W = rand(8, 14); H = rand(6, 12); w = rand(2, W - 3); h = rand(2, H - 3); } while (false);
        const [u, U] = pick(UNITS), sq = sqU(U), A = W * H - w * h;
        return Q(`What is the area of the figure? All corners are right angles.`, sq(A), [sq(W * H), sq(2 * (W + H)), sq(A - w * h), sq((W - w) * H)],
          [`Think of it as a ${W} × ${H} rectangle with a ${w} × ${h} corner cut out.`, `Big rectangle: ${W} × ${H} = ${W * H}. Missing corner: ${w} × ${h} = ${w * h}.`, `${W * H} − ${w * h} = ${A}. The area is ${sq(A)}.`], { figure: figL(W, H, w, h, u) });
      }, () => {
        const L = rand(5, 20), W = rand(2, L - 1), P = 2 * (L + W), [, U] = pick(UNITS), ln = lnU(U);
        return Q(`A rectangle has a perimeter of ${P} ${U}. Its length is ${L} ${U}. What is its width?`, ln(W), [ln(P - L), ln(P / 2), ln(P - 2 * L), ln(r2(P / L))].filter((w) => w !== ln(W)),
          [`Perimeter = length + width + length + width. Two lengths: 2 × ${L} = ${2 * L}.`, `That leaves ${P} − ${2 * L} = ${P - 2 * L} for the two widths.`, `One width: ${P - 2 * L} ÷ 2 = ${W} ${U}.`]);
      }],
      [() => {
        let a; do { a = rand(25, 155); } while (Math.abs(a - 90) < 10);
        return Q(`What is the value of x?`, deg(180 - a), [deg(a), deg(Math.abs(90 - a)), deg(360 - a), deg(180 - a + 10)],
          [`The two angles make a straight line, so they add up to 180°.`, `x = 180° − ${a}° = ${180 - a}°.`], { figure: figLine(a) });
      }, () => {
        let A, B; do { A = rand(30, 90); B = rand(30, 90); } while (180 - A - B < 25);
        const C = 180 - A - B;
        return Q(`What is the value of x?`, deg(C), [deg(A + B), deg(360 - A - B), deg(90 - Math.min(A, B)), deg(C + 10)],
          [`The angles inside a triangle add up to 180°.`, `${A}° + ${B}° = ${A + B}°.`, `x = 180° − ${A + B}° = ${C}°.`], { figure: figTriAngles(A, B, `${A}°`, `${B}°`, "x") });
      }],
      [() => {
        const l = rand(3, 10), w = rand(2, 6), h = rand(2, 8), [u, U] = pick(UNITS), cu = cuU(U);
        return Q(`What is the volume of the rectangular prism?`, cu(l * w * h), [cu(l + w + h), cu(l * w), cu(2 * (l * w + l * h + w * h)), cu(l * w * h + l)],
          [`Volume = length × width × height.`, `${l} × ${w} = ${l * w}.`, `${l * w} × ${h} = ${l * w * h}. The volume is ${cu(l * w * h)}.`], { figure: figPrism(l, w, h, u) });
      }, () => {
        const s = rand(2, 9), [, U] = pick(UNITS), cu = cuU(U);
        return Q(`A cube has edges that are each ${s} ${U} long. What is its volume?`, cu(s ** 3), [cu(s * 3), cu(s * s), cu(s * 6), cu(6 * s * s)],
          [`All the edges of a cube are the same length.`, `Volume = ${s} × ${s} × ${s} = ${s ** 3}.`, `The volume is ${cu(s ** 3)}.`]);
      }],
      [() => {
        const r = rand(2, 10), giveD = Math.random() < 0.5, [u, U] = pick(UNITS), C = r4(PI * 2 * r), ln = lnU(U);
        return Q(`Use 3.14 for π. What is the circumference of the circle?`, ln(C), [ln(r4(PI * r)), ln(r4(PI * r * r)), ln(r4(PI * 4 * r)), ln(2 * r)],
          [`Circumference = π × diameter.`, giveD ? `The diameter is ${2 * r}.` : `The diameter is 2 × the radius: 2 × ${r} = ${2 * r}.`, `3.14 × ${2 * r} = ${num(C)}. The circumference is ${ln(C)}.`],
          { figure: figCircle(giveD ? "d" : "r", giveD ? 2 * r : r, u) });
      }, () => {
        let p1, p2; do { const y = rand(-5, 5), x1 = rand(-6, 1), x2 = rand(x1 + 2, 6); [p1, p2] = Math.random() < 0.5 ? [{ x: x1, y }, { x: x2, y }] : [{ x: y, y: x1 }, { x: y, y: x2 }]; } while (false);
        const d = Math.abs(p2.x - p1.x) + Math.abs(p2.y - p1.y), same = p1.y === p2.y ? "y" : "x", diff = same === "y" ? "x" : "y";
        return Q(`Points A and B are on the grid. How far apart are they?`, cnt(d, "unit"), [cnt(d + 1, "unit"), cnt(Math.abs(Math.abs(p2[diff]) - Math.abs(p1[diff])) || d + 2, "unit"), cnt(d - 1 || d + 3, "unit")],
          [`A and B have the same ${same}-value, so count how far apart the ${diff}-values are.`, `From ${num(p1[diff])} to ${num(p2[diff])} is ${d} units.`],
          { figure: figGrid([{ x: p1.x, y: p1.y, label: "A" }, { x: p2.x, y: p2.y, label: "B" }]) });
      }, () => {
        const s = rand(3, 12), [, U] = pick(UNITS);
        return Q(`A square has a perimeter of ${4 * s} ${U}. What is its area?`, `${s * s} square ${U}`, [`${num((4 * s) ** 2)} square ${U}`, `${s} square ${U}`, `${num((4 * s) ** 2 / 2)} square ${U}`, `${s * 4} square ${U}`],
          [`All 4 sides of a square are equal: ${4 * s} ÷ 4 = ${s}.`, `Area = ${s} × ${s} = ${s * s} square ${U}.`]);
      }],
      [() => {
        const l = rand(3, 9), w = rand(2, 6), h = rand(2, 7), [u, U] = pick(UNITS), sq = sqU(U), SA = 2 * (l * w + l * h + w * h);
        return Q(`What is the surface area of the rectangular prism?`, sq(SA), [sq(l * w * h), sq(l * w + l * h + w * h), sq(SA + l * w), sq(6 * l * w)],
          [`Surface area is the total area of all 6 faces. Opposite faces match.`, `Top and bottom: 2 × ${l} × ${w} = ${2 * l * w}. Front and back: 2 × ${l} × ${h} = ${2 * l * h}. Sides: 2 × ${w} × ${h} = ${2 * w * h}.`,
            `${2 * l * w} + ${2 * l * h} + ${2 * w * h} = ${SA}. The surface area is ${sq(SA)}.`], { figure: figPrism(l, w, h, u) });
      }, () => {
        const r = rand(2, 8), [u, U] = pick(UNITS), A = r4(PI * r * r), sq = sqU(U);
        return Q(`Use 3.14 for π. What is the area of the circle?`, sq(A), [sq(r4(PI * 2 * r)), sq(r4(PI * 4 * r * r)), sq(r4(PI * r)), sq(r * r)],
          [`Area of a circle = π × radius × radius.`, `${r} × ${r} = ${r * r}.`, `3.14 × ${r * r} = ${num(A)}. The area is ${sq(A)}.`], { figure: figCircle("r", r, u) });
      }, () => {
        let a, b; do { a = rand(-6, 6); b = rand(-6, 6); } while (!a || !b);
        const axis = pick(["x", "y"]), ans = axis === "x" ? pt(a, -b) : pt(-a, b);
        return Q(`Point P ${pt(a, b)} is reflected across the ${axis}-axis. What are the coordinates of the new point?`, ans, [axis === "x" ? pt(-a, b) : pt(a, -b), pt(-a, -b), pt(b, a)],
          [axis === "x" ? `Reflecting across the x-axis flips the point up or down. The x-value stays the same and the y-value changes sign.` : `Reflecting across the y-axis flips the point left or right. The y-value stays the same and the x-value changes sign.`,
            `${pt(a, b)} becomes ${ans}.`], { figure: figGrid([{ x: a, y: b, label: "P" }]), fill: false });
      }],
    ];

    /* ---------- Data & probability ---------- */
    G.data = [null,
      [() => {
        const cats = pick([["Dogs", "Cats", "Fish", "Birds"], ["Pizza", "Tacos", "Pasta", "Salad"], ["Soccer", "Basketball", "Baseball", "Swim"]]);
        let v; do { v = cats.map(() => rand(2, 12)); } while (new Set(v).size < 4);
        const i = rand(0, 3), j = (i + rand(1, 3)) % 4, [hi, lo] = v[i] > v[j] ? [i, j] : [j, i];
        return Q(`The bar graph shows students' favorites. How many more students chose ${cats[hi]} than ${cats[lo]}?`, num(v[hi] - v[lo]), [num(v[hi] + v[lo]), num(v[hi]), num(v[lo]), num(v[hi] - v[lo] + 1)],
          [`Read the bars: ${cats[hi]} has ${v[hi]} and ${cats[lo]} has ${v[lo]}.`, `${v[hi]} − ${v[lo]} = ${v[hi] - v[lo]} more students.`], { figure: figBar("Favorite choices", cats, v, 2) });
      }, () => {
        let d; do { const m = rand(2, 15); d = shuffle([m, m, m, rand(1, 15), rand(1, 15), rand(1, 15)]); } while ((() => { const c = {}; d.forEach((x) => (c[x] = (c[x] || 0) + 1)); const mx = Math.max(...Object.values(c)); return Object.values(c).filter((x) => x === mx).length > 1; })());
        const c = {}; d.forEach((x) => (c[x] = (c[x] || 0) + 1)); const mode = +Object.keys(c).sort((a, b) => c[b] - c[a])[0];
        const s = d.slice().sort((a, b) => a - b);
        return Q(`What is the mode of this data?\n${d.join(", ")}`, num(mode), [num(Math.max(...d)), num(Math.max(...d) - Math.min(...d)), num(Math.round(d.reduce((a, b) => a + b, 0) / d.length)), num((s[2] + s[3]) / 2)],
          [`The mode is the value that shows up most often.`, `${mode} appears ${c[mode]} times, more than any other value.`]);
      }],
      [() => {
        let d; do { d = Array.from({ length: rand(5, 7) }, () => rand(3, 60)); } while (new Set(d).size < d.length);
        const mx = Math.max(...d), mn = Math.min(...d);
        return Q(`What is the range of this data?\n${d.join(", ")}`, num(mx - mn), [num(mx), num(d[d.length - 1] - d[0]) === num(mx - mn) ? num(mx + mn) : num(Math.abs(d[d.length - 1] - d[0])), num(mx + mn), num(mx - mn + 1)],
          [`Range = greatest − least.`, `Greatest: ${mx}. Least: ${mn}.`, `${mx} − ${mn} = ${mx - mn}.`]);
      }, () => {
        let d; do { d = Array.from({ length: pick([5, 7]) }, () => rand(2, 40)); } while (new Set(d).size < d.length);
        const s = d.slice().sort((a, b) => a - b), med = s[(s.length - 1) / 2];
        return Q(`What is the median of this data?\n${d.join(", ")}`, num(med), [num(d[(d.length - 1) / 2]) === num(med) ? num(s[(s.length - 1) / 2 + 1]) : num(d[(d.length - 1) / 2]), num(Math.round(s.reduce((a, b) => a + b, 0) / s.length)), num(s[s.length - 1] - s[0]), num(s[(s.length - 1) / 2 - 1])],
          [`Put the values in order: ${s.join(", ")}.`, `The median is the middle value: ${med}.`, `(Don't use the middle of the list before it's in order.)`]);
      }],
      [() => {
        let d; do { d = Array.from({ length: pick([4, 5]) }, () => rand(5, 30)); } while (d.reduce((a, b) => a + b, 0) % d.length);
        const S = d.reduce((a, b) => a + b, 0), m = S / d.length;
        return Q(`What is the mean of this data?\n${d.join(", ")}`, num(m), [num(S), num(Math.max(...d) - Math.min(...d)), num(r2(S / (d.length + 1))), num(m + 2)],
          [`Mean = the total ÷ how many values.`, `${d.join(" + ")} = ${S}.`, `${S} ÷ ${d.length} = ${m}.`]);
      }, () => {
        let c; do { c = Array.from({ length: 7 }, () => rand(0, 5)); } while (Math.max(...c) < 3 || c.filter((x) => x === Math.max(...c)).length > 1);
        const mode = c.indexOf(Math.max(...c)), T = c.reduce((a, b) => a + b, 0);
        return Q(`The dot plot shows how many pets each student has. Which number of pets is most common?`, num(mode), [num(Math.max(...c)), num(T), num(c.lastIndexOf(Math.min(...c)))].filter((w) => w !== num(mode)).concat([num((mode + 1) % 7)]),
          [`Each dot is one student.`, `The tallest stack of dots is above ${mode}, with ${c[mode]} dots.`, `So ${mode} pets is the most common.`], { figure: figDot(c, "Number of pets") });
      }],
      [() => {
        const cols = ["red", "blue", "green", "yellow"], k = rand(1, 5), col = pick(cols), rest = cols.filter((x) => x !== col);
        const sec = shuffle([...Array(k).fill(col), ...Array.from({ length: 8 - k }, () => pick(rest))]), P = R(k, 8);
        return Q(`The spinner has 8 equal sections. What is the probability of landing on ${col}?`, Rs(P), [`${k}/${8 - k}`, Rs(R(1, k)) === Rs(P) ? Rs(R(k + 1, 8)) : Rs(R(1, k)), `${8 - k}/8`, `${k}/4`].filter((w) => w !== Rs(P)),
          [`Probability = favorable outcomes ÷ total outcomes.`, `${k} of the 8 sections are ${col}.`, `P(${col}) = ${k}/8${Rs(P) !== `${k}/8` ? ` = ${Rs(P)}` : ""}.`], { figure: figSpinner(sec), fill: false });
      }, () => {
        const r = rand(1, 8), b = rand(1, 8), g = rand(1, 6), T = r + b + g, col = pick([["red", r], ["blue", b], ["green", g]]), P = R(col[1], T);
        return Q(`A bag has ${r} red, ${b} blue, and ${g} green marbles. One marble is picked without looking. What is the probability it is ${col[0]}?`, Rs(P),
          [`${col[1]}/${T - col[1]}`, `1/3`, Rs(R(T - col[1], T)), `${col[1]}/${T + 1}`].filter((w) => w !== Rs(P)),
          [`There are ${r} + ${b} + ${g} = ${T} marbles in all.`, `${col[1]} of them are ${col[0]}.`, `P(${col[0]}) = ${col[1]}/${T}${Rs(P) !== `${col[1]}/${T}` ? ` = ${Rs(P)}` : ""}.`], { fill: false });
      }],
      [() => {
        let d; do { d = Array.from({ length: pick([6, 8]) }, () => rand(2, 30)); } while (new Set(d).size < d.length || (d.slice().sort((a, b) => a - b)[d.length / 2 - 1] + d.slice().sort((a, b) => a - b)[d.length / 2]) % 2);
        const s = d.slice().sort((a, b) => a - b), a = s[s.length / 2 - 1], b = s[s.length / 2], med = (a + b) / 2;
        return Q(`What is the median of this data?\n${d.join(", ")}`, num(med), [num(a), num(b), num(Math.round(s.reduce((x, y) => x + y, 0) / s.length)) === num(med) ? num(med + 1) : num(Math.round(s.reduce((x, y) => x + y, 0) / s.length)), num(a + b)],
          [`Put the values in order: ${s.join(", ")}.`, `There are ${s.length} values, so there are two middle values: ${a} and ${b}.`, `The median is halfway between them: (${a} + ${b}) ÷ 2 = ${med}.`]);
      }, () => {
        let c; do { c = Array.from({ length: 7 }, () => rand(0, 5)); } while (c.reduce((a, b) => a + b, 0) < 8);
        const k = rand(2, 4), more = c.slice(k + 1).reduce((a, b) => a + b, 0);
        return Q(`The dot plot shows how many books students read last month. How many students read more than ${k} books?`, num(more),
          [num(more + c[k]), num(c[k]), num(c.reduce((a, b) => a + b, 0) - more), num(c.slice(k + 2).reduce((a, b) => a + b, 0))].filter((w) => w !== num(more)),
          [`"More than ${k}" means ${k + 1} or more, so don't count the dots at ${k}.`, `${c.slice(k + 1).map((x, i) => `${k + 1 + i}: ${x}`).join(", ")}.`, `${c.slice(k + 1).join(" + ")} = ${more} students.`],
          { figure: figDot(c, "Books read") });
      }],
      [() => {
        const [a, an, b, bn] = pick([[2, "a coin (heads or tails)", 6, "a number cube (1 to 6)"], [3, "a spinner with 3 colors", 4, "a spinner with 4 numbers"], [2, "a coin", 4, "a spinner with 4 colors"], [6, "a number cube (1 to 6)", 6, "another number cube"]]);
        return Q(`You use ${an} and ${bn}. How many different outcomes are possible?`, num(a * b), [num(a + b), num(a * b * 2), num(Math.max(a, b)), num(a * b - 1)],
          [`Each of the ${a} results of the first can go with each of the ${b} results of the second.`, `${a} × ${b} = ${a * b} outcomes.`]);
      }, () => {
        const mn = rand(2, 10), q1 = mn + rand(2, 6), med = q1 + rand(2, 6), q3 = med + rand(2, 6), mx = q3 + rand(2, 8), lo = Math.floor(mn / 5) * 5, hi = Math.ceil(mx / 5) * 5;
        const ask = pick(["median", "range"]), ans = ask === "median" ? med : mx - mn;
        return Q(`The box plot shows the number of minutes students waited for the bus. What is the ${ask}?`, `${ans} minutes`,
          (ask === "median" ? [q1, q3, (mn + mx) / 2 === med ? mx : (mn + mx) / 2] : [q3 - q1, mx, med]).map((v) => `${num(v)} minutes`),
          [ask === "median" ? `The median is the line inside the box: ${med}.` : `Range = maximum − minimum, the ends of the whiskers: ${mx} − ${mn} = ${mx - mn}.`],
          { figure: figBox([mn, q1, med, q3, mx], lo, hi, hi - lo > 40 ? 10 : 5, "Minutes waiting") });
      }],
      [() => {
        const [n, d] = pick([[1, 4], [1, 2], [1, 5], [3, 4], [2, 5], [1, 3], [1, 6]]), N = d * rand(4, 15), col = pick(["red", "a 6", "heads", "blue"]);
        return Q(`The probability of landing on ${col} is ${n}/${d}. If you try ${N} times, about how many times would you expect to land on ${col}?`, num((N / d) * n),
          [num(N - (N / d) * n), num(N / n), num(n * d), num((N / d) * n + d)], [`Multiply the probability by the number of tries: ${n}/${d} × ${N}.`, `${N} ÷ ${d} = ${N / d}, and ${N / d} × ${n} = ${(N / d) * n}.`]);
      }, () => {
        const n = rand(3, 6), m = rand(70, 92), T = n * m;
        return Q(`The mean of ${name()}'s ${n} test scores is ${m}. What is the total of the ${n} scores?`, num(T), [num(m), num(m + n), num(r2(m / n)), num(T + m)],
          [`Mean = total ÷ number of tests, so total = mean × number of tests.`, `${m} × ${n} = ${T}.`]);
      }, () => {
        const [ev, ans] = pick([["rolling a 7 on a number cube with sides 1 to 6", "Impossible"], ["the sun rising tomorrow", "Certain"], ["flipping heads on a fair coin", "Equally likely as not"], ["picking a red marble from a bag of 9 red and 1 blue", "Likely"], ["picking a blue marble from a bag of 9 red and 1 blue", "Unlikely"]]);
        return Q(`How likely is this event: ${ev}?`, ans, [], [`Impossible means probability 0, certain means 1, and equally likely means 1/2.`, `This event is ${ans.toLowerCase()}.`],
          { fixed: (() => { const all = ["Impossible", "Unlikely", "Equally likely as not", "Likely", "Certain"], drop = pick(all.filter((x) => x !== ans)); return all.filter((x) => x !== drop); })() });
      }],
    ];
    return G;
  }, [
    // Calculator on these Tier 1 kinds of question (word problems where the arithmetic isn't the skill)
    "facts:7:0", "fdp:6:0", "fdp:7:1", "ratios:3:0", "ratios:5", "ratios:6", "ratios:7", "equations:6:0",
    "geometry:5", "geometry:6:0", "geometry:7:0", "geometry:7:1", "data:7:1",
  ]);
})(window.MML);
