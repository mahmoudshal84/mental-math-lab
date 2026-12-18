/* Mental Math Lab: MAP Practice, Tier 2 (Dec 2026)
   About RIT 215-235: stage 1 is about 215, stage 7 about 235. On grade level for grades 6-7: decimal and
   fraction operations, rational numbers, percent problems, proportions, exponent rules and scientific
   notation, multi-step equations and inequalities, slope, angles, circles, the Pythagorean theorem,
   transformations, measures of center and spread, and probability.
   Same format as the other tiers: G[topic][stage] is a list of question makers (see map-questions.js). */
(function (MML) {
  const MQ = MML.mapQuestions;
  if (!MQ || !MQ.addTier) return;
  MQ.addTier(2, (K) => {
    const { MINUS, rand, pick, shuffle, r2, r4, gcd, lcm, num, money, frac, sup, par, coef, signed, name, factors, multiples, Q,
      figRight, figTriAngles, figGrid, figDot, figBox, table, figTrap, figX, figQ1, figHist, figBox2,
      R, Radd, Rsub, Rmul, Rdiv, Rs, Rp, mixed, Rm, cups, sci, deg, sqU, cuU, lnU, pt, lineEq, UNITS, PI, FLIP } = K;
    const G = {};
    const sum = (a) => a.reduce((s, v) => s + v, 0);
    const C = (v) => money(v, true);
    const ONE = { centimeters: "centimeter", inches: "inch", feet: "foot", meters: "meter" };

    /* ---------- Quick facts: decimal and fraction operations ---------- */
    G.facts = [null,
      [() => {
        const d = rand(3, 9), q = r2(rand(11, 99) / 10 + (Math.random() < 0.4 ? rand(1, 9) / 100 : 0)), n = r2(q * d);
        return Q(`What is ${num(n)} ÷ ${d}?`, num(q), [num(r4(q * 10)), num(r4(q / 10)), num(r2(q + 1)), num(r4(n - d))],
          [`Divide as with whole numbers and put the decimal point in the answer right above the one in ${num(n)}.`, `${num(n)} ÷ ${d} = ${num(q)}.`, `Check: ${num(q)} × ${d} = ${num(n)}.`]);
      }, () => {
        const [a, b] = shuffle(pick([[8, 12], [6, 10], [9, 12], [10, 15], [12, 18], [6, 8], [4, 14], [15, 20]])), L = lcm(a, b);
        return Q(`What is the least common multiple of ${a} and ${b}?`, num(L), [num(a * b), num(gcd(a, b)), num(L * 2), num(a + b)],
          [`List multiples of each number until one matches.`, `${a}: ${multiples(a, L)}. ${b}: ${multiples(b, L)}.`, `The first number in both lists is ${L}.`]);
      }],
      [() => {
        const a = r2(rand(5, 40) + rand(1, 9) / 10), b = r2(rand(1, Math.floor(a) - 1) + rand(1, 99) / 100), d = r2(a - b);
        return Q(`What is ${num(a)} − ${num(b)}?`, num(d), [num(r2(a + b)), num(r2(d + 1)), num(r2(d - 0.1)), num(r2(Math.abs(a * 10 - b) / 10))],
          [`Line up the decimal points. Write ${num(a)} as ${a.toFixed(2)} so both numbers have hundredths.`, `${a.toFixed(2)} − ${b.toFixed(2)} = ${d.toFixed(2).replace(/0$/, "").replace(/\.$/, "")}.`]);
      }, () => {
        const d = pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1.2, 0.25]), q = rand(3, 15), n = r4(d * q);
        return Q(`What is ${num(n)} ÷ ${num(d)}?`, num(q), [num(r4(q / 10)), num(q * 10), num(r4(n * d)), num(q + 1)],
          [`Move the decimal point in both numbers so you divide by a whole number.`, `${num(n)} ÷ ${num(d)} = ${num(r4(n * (d < 1 && d * 10 % 1 ? 100 : 10)))} ÷ ${num(r4(d * (d * 10 % 1 ? 100 : 10)))}.`, `That equals ${q}.`]);
      }],
      [() => {
        let w, n, d, k; do { d = pick([2, 3, 4, 5]); n = rand(1, d - 1); w = rand(1, 4); k = d * rand(1, 3); } while (gcd(n, d) > 1);
        const A = R(w * d + n, d), p = Rmul(A, [k, 1]);
        return Q(`What is ${mixed(A[0], A[1])} × ${k}?`, Rm(p), [num(w * k) + (n ? "" : ""), Rm(R(w * k * d + n, d)), Rm(Radd(p, [k, 1])), Rm(R(A[0] * k, d * k))].filter((x) => x !== Rm(p)),
          [`Write ${mixed(A[0], A[1])} as an improper fraction: ${A[0]}/${A[1]}.`, `${A[0]}/${A[1]} × ${k} = ${A[0] * k}/${A[1]}.`, `That equals ${Rm(p)}. (You can't just multiply the whole number part.)`], { fill: false });
      }, () => {
        let a, b; do { a = R(rand(1, 7), pick([2, 3, 4, 8])); b = R(1, pick([2, 3, 4, 6, 8])); } while (a[1] === 1 || a[0] > a[1] * 2 || Rdiv(a, b)[1] > 3);
        const q = Rdiv(a, b);
        return Q(`What is ${Rs(a)} ÷ ${Rs(b)}?`, Rm(q), [Rm(Rmul(a, b)), Rm(Rdiv(b, a)), Rm(Radd(q, [1, 1])), Rm(R(a[0], a[1] * b[1]))].filter((x) => x !== Rm(q)),
          [`Dividing by a fraction is the same as multiplying by its reciprocal.`, `${Rs(a)} × ${b[1]}/${b[0]} = ${a[0] * b[1]}/${a[1] * b[0]}.`, `That equals ${Rm(q)}.`], { fill: false });
      }],
      [() => {
        let a, b, g; do { a = rand(12, 60); b = rand(12, 60); g = gcd(a, b); } while (a === b || g < 4);
        const ans = `${g}(${a / g} + ${b / g})`;
        return Q(`Which expression uses the greatest common factor to rewrite ${a} + ${b}?`, ans, [],
          [`The greatest common factor of ${a} and ${b} is ${g}.`, `${a} = ${g} × ${a / g} and ${b} = ${g} × ${b / g}.`, `So ${a} + ${b} = ${ans}.`],
          { fixed: shuffle([ans, g % 2 === 0 ? `2(${a / 2} + ${b / 2})` : `${g * 2}(${a / g} + ${b / g})`, `${g}(${a} + ${b})`, `${g}(${a / g} + ${b})`]) });
      }, () => {
        const a = r2(rand(11, 49) + pick([-0.2, -0.1, 0.1, 0.2])), b = r2(rand(3, 9) + pick([-0.1, 0.1, -0.2, 0.2])), est = Math.round(a) * Math.round(b);
        if (Math.abs(Math.round(a) - a) < 0.05) return null;
        return Q(`Which is the best estimate of ${num(a)} × ${num(b)}?`, num(est), [num(est * 10), num(Math.round(a) + Math.round(b)), num(r2(est / 10)), num(est + 50)],
          [`Round each number to the nearest whole number: ${num(a)} ≈ ${Math.round(a)} and ${num(b)} ≈ ${Math.round(b)}.`, `${Math.round(a)} × ${Math.round(b)} = ${est}.`]);
      }],
      [() => {
        let items; do {
          const d = pick([7, 9, 11, 3, 6, 12]), n = rand(1, d - 1); const f = n / d;
          items = [{ s: frac(n, d), v: f }, { s: num(r2(f + pick([-0.03, 0.03, -0.02, 0.02]))), v: 0 }, { s: num(r2(f + pick([-0.07, 0.07]))), v: 0 }, { s: "", v: 0 }];
          items[1].v = r2(f + 0) && +items[1].s.replace(MINUS, "-"); items[2].v = +items[2].s.replace(MINUS, "-");
          const n2 = n + pick([-1, 1]), d2 = d + pick([1, 2]); items[3] = { s: frac(n2, d2), v: n2 / d2 };
          if (gcd(n, d) > 1 || n2 <= 0 || n2 >= d2) items = null;
        } while (!items || items.some((i, k) => items.some((j, l) => k !== l && Math.abs(i.v - j.v) < 0.004)) || items.some((i) => i.v <= 0 || i.v >= 1));
        const big = items.reduce((a, b) => (b.v > a.v ? b : a));
        return Q(`Which number is the greatest?`, big.s, [], [`Change each fraction to a decimal so they're easy to compare: ${items.filter((i) => i.s.includes("/")).map((i) => `${i.s} ≈ ${i.v.toFixed(3)}`).join(", ")}.`, `Compare: ${items.map((i) => i.v.toFixed(3)).join(", ")}.`, `${big.s} is the greatest.`],
          { fixed: shuffle(items.map((i) => i.s)) });
      }, () => {
        const per = pick([0.8, 1.2, 0.65, 2.4, 1.5, 0.75, 3.2]), w = pick([1.5, 2.5, 4.2, 3.5, 2.4, 1.2]), T = r2(per * w);
        if (!Number.isInteger(r4(T * 100))) return null;
        return Q(`${num(w)} pounds of grapes cost ${C(T)}. What is the price per pound?`, C(per), [C(r2(T * w)), C(r2(w / T)), C(r2(T - w)), C(r2(per + 0.1))],
          [`Price per pound = total cost ÷ pounds.`, `${C(T)} ÷ ${num(w)} = ${C(per)}.`]);
      }],
      [() => {
        let a, b; do { a = R(rand(3, 11), pick([3, 4, 6])); b = R(rand(3, 9), pick([2, 4, 8])); } while (a[1] === 1 || b[1] === 1 || a[0] / a[1] <= b[0] / b[1] || a[0] < a[1] || b[0] < b[1]);
        const d = Rsub(a, b);
        return Q(`A recipe needs ${Rm(a)} cups of milk. You have ${Rm(b)} cups. How much more milk do you need?`, cups(d), [cups(Radd(a, b)), cups(Radd(d, [1, 1])), cups(R(Math.abs(a[0] - b[0]), Math.abs(a[1] - b[1]) || 1)), cups(Rsub(d, [1, 4]))].filter((x) => !/−/.test(x)),
          [`Subtract: ${Rm(a)} − ${Rm(b)}.`, `Use a common denominator of ${lcm(a[1], b[1])}: ${Rs(a)} − ${Rs(b)} = ${Rs(d)}.`, `You need ${cups(d)} more.`], { fill: false });
      }, () => {
        let a, b, q; do { a = R(rand(5, 23), pick([2, 4, 3])); b = R(rand(4, 11), pick([4, 3, 2])); q = Rdiv(a, b); } while (a[1] === 1 || b[1] === 1 || b[0] < b[1] || a[0] < a[1] || q[1] !== 1 || q[0] < 2);
        return Q(`What is ${Rm(a)} ÷ ${Rm(b)}?`, num(q[0]), [Rm(Rmul(a, b)), num(q[0] + 1), Rm(Rdiv(b, a)), num(Math.round(a[0] / a[1]) - Math.round(b[0] / b[1]))].filter((x) => x !== num(q[0])),
          [`Write both as improper fractions: ${Rs(a)} ÷ ${Rs(b)}.`, `Multiply by the reciprocal: ${Rs(a)} × ${b[1]}/${b[0]} = ${a[0] * b[1]}/${a[1] * b[0]}.`, `That equals ${q[0]}.`], { fill: false });
      }],
      [() => {
        const p = pick([3.4, 3.6, 3.2, 3.8, 4.2]), g = pick([12.5, 7.5, 10, 9.5, 11.5]), cost = r2(p * g), pay = cost < 40 ? 40 : cost < 50 ? 50 : 60;
        if (!Number.isInteger(r4(cost * 100))) return null;
        return Q(`Gas costs ${C(p)} per gallon. ${name()} buys ${num(g)} gallons and pays with $${pay}. How much change is there?`, C(r2(pay - cost)), [C(cost), C(r2(pay - p * Math.floor(g))), C(r2(pay - cost + p)), C(r2(pay - g))],
          [`Cost: ${num(g)} × ${C(p)} = ${C(cost)}.`, `Change: $${pay}.00 − ${C(cost)} = ${C(r2(pay - cost))}.`]);
      }, () => {
        let a, b, c; do { a = R(1, pick([2, 3, 4, 6])); b = R(rand(1, 3), pick([4, 5, 3])); c = R(rand(1, 3), pick([2, 3, 6])); } while (b[1] === 1 || c[1] === 1);
        const ans = Radd(a, Rmul(b, c)), ltr = Rmul(Radd(a, b), c);
        return Q(`What is the value of ${Rs(a)} + ${Rs(b)} × ${Rs(c)}?`, Rm(ans), [Rm(ltr), Rm(Radd(Radd(a, b), c)), Rm(Rmul(a, Rmul(b, c))), Rm(Radd(ans, [1, 2]))].filter((x) => x !== Rm(ans)),
          [`Multiply before you add: ${Rs(b)} × ${Rs(c)} = ${Rs(Rmul(b, c))}.`, `Then add: ${Rs(a)} + ${Rs(Rmul(b, c))} = ${Rs(ans)}${ans[0] > ans[1] && ans[1] > 1 ? ` = ${Rm(ans)}` : ""}.`], { fill: false });
      }],
    ];

    /* ---------- Integers and rational numbers ---------- */
    G.integers = [null,
      [() => {
        const a = rand(2, 15), b = rand(3, 18), c = rand(2, 12), v = -a + b + c;
        return Q(`What is the value of ${num(-a)} + ${b} − (${num(-c)})?`, num(v), [num(-a + b - c), num(a + b + c), num(-a - b + c), num(-v)],
          [`Subtracting a negative is the same as adding: − (${num(-c)}) = + ${c}.`, `${num(-a)} + ${b} = ${num(-a + b)}.`, `${num(-a + b)} + ${c} = ${num(v)}.`]);
      }, () => {
        const lo = -rand(10, 60), hi = rand(5, 80), m = (v) => `${num(v)} meters`;
        return Q(`A submarine is at ${m(lo)}. A helicopter is at ${m(hi)}. How far apart are they?`, m(hi - lo), [m(hi + lo), m(Math.abs(hi + lo) + 10), m(-lo), m(hi)].filter((w) => w !== m(hi - lo)),
          [`Distance = higher − lower = ${hi} − (${num(lo)}).`, `Subtracting a negative means adding: ${hi} + ${-lo} = ${hi - lo}.`, `They are ${m(hi - lo)} apart.`]);
      }],
      [() => {
        const a = rand(2, 6), b = rand(2, 6), c = rand(2, 5), negs = rand(1, 3), sg = negs % 2 ? -1 : 1;
        const fs = [a, b, c].map((x, i) => (i < negs ? `(${num(-x)})` : String(x)));
        return Q(`What is the value of ${shuffle(fs).join(" × ")}?`, num(sg * a * b * c), [num(-sg * a * b * c), num(sg * (a + b + c)), num(-sg * (a + b + c))],
          [`Multiply the sizes: ${a} × ${b} × ${c} = ${a * b * c}.`, `There ${negs === 1 ? "is 1 negative factor" : `are ${negs} negative factors`}. An ${sg < 0 ? "odd" : "even"} number of negatives makes the answer ${sg < 0 ? "negative" : "positive"}.`, `So the answer is ${num(sg * a * b * c)}.`]);
      }, () => {
        const a = rand(2, 9), b = rand(2, 6), c = rand(2, 5), N = a * b * c, s1 = pick([-1, 1]), s2 = pick([-1, 1]), s3 = s1 * s2 === 1 ? pick([-1, 1]) : -1;
        const v = (s3 * N) / (s1 * b) / (s2 * c);
        return Q(`What is the value of ${num(s3 * N)} ÷ ${par(s1 * b)} ÷ ${par(s2 * c)}?`, num(v), [num(-v), num(a * b), num((s3 * N) / (s1 * b))].filter((w) => w !== num(v)),
          [`Work left to right. ${num(s3 * N)} ÷ ${par(s1 * b)} = ${num((s3 * N) / (s1 * b))}.`, `${num((s3 * N) / (s1 * b))} ÷ ${par(s2 * c)} = ${num(v)}.`, `Same signs give a positive answer; different signs give a negative answer.`]);
      }],
      [() => {
        const a = rand(2, 15), b = rand(2, 15), kind = Math.random() < 0.5;
        if (kind) return Q(`What is the value of |${num(-a)}| − |${b}|?`, num(a - b), [num(-a - b), num(b - a), num(a + b)].filter((w) => w !== num(a - b)),
          [`Find each absolute value first: |${num(-a)}| = ${a} and |${b}| = ${b}.`, `${a} − ${b} = ${num(a - b)}.`]);
        let x, y; do { x = rand(-9, 9); y = rand(-9, 9); } while (x === y || !x || !y);
        return Q(`What is the value of |${num(x)} − ${par(y)}|?`, num(Math.abs(x - y)), [num(x - y) === num(Math.abs(x - y)) ? num(-(x - y)) : num(x - y), num(Math.abs(Math.abs(x) - Math.abs(y))), num(Math.abs(x + y))].filter((w) => w !== num(Math.abs(x - y))).concat([num(Math.abs(x - y) + 2)]),
          [`Work inside the bars first: ${num(x)} − ${par(y)} = ${num(x - y)}.`, `Then take the absolute value: |${num(x - y)}| = ${Math.abs(x - y)}.`]);
      }, () => {
        const a = -r2(rand(1, 9) + pick([0.5, 0.25, 0.75])), b = r2(rand(1, 12) + pick([0, 0.5, 0.25, 0.75])), s = r2(a + b);
        return Q(`What is ${num(a)} + ${num(b)}?`, num(s), [num(r2(-a + b)), num(-s), num(r2(a - b)), num(r2(s + 1))],
          [`The signs are different, so subtract the sizes: ${num(Math.max(-a, b))} − ${num(Math.min(-a, b))} = ${num(Math.abs(s))}.`, `The answer takes the sign of the number with the bigger size: ${num(s)}.`]);
      }],
      [() => {
        const a = r2(rand(1, 9) + rand(1, 9) / 10), b = r2(rand(1, 9) + rand(1, 9) / 10);
        return Q(`What is ${num(a)} − (${num(-b)})?`, num(r2(a + b)), [num(r2(a - b)), num(r2(-a - b)), num(r2(b - a)), num(r2(a + b + 1))],
          [`Subtracting a negative is the same as adding its opposite.`, `${num(a)} − (${num(-b)}) = ${num(a)} + ${num(b)} = ${num(r2(a + b))}.`]);
      }, () => {
        const a = rand(2, 12), b = rand(2, 6), c = rand(2, 6), v = -a + b * -c;
        return Q(`What is the value of ${num(-a)} + ${b} × (${num(-c)})?`, num(v), [num((-a + b) * -c), num(-a + b * c), num(a + b * c), num(-a - b - c)].filter((w) => w !== num(v)),
          [`Multiply first: ${b} × (${num(-c)}) = ${num(-b * c)}.`, `Then add: ${num(-a)} + (${num(-b * c)}) = ${num(v)}.`]);
      }],
      [() => {
        let a, b; do { a = R(-rand(1, 5), pick([2, 4, 3, 6, 8])); b = R(rand(1, 5), pick([2, 4, 3, 8])); } while (a[1] === 1 || b[1] === 1 || a[1] === b[1] && false);
        const s = Radd(a, b);
        return Q(`What is ${Rs(a)} + ${Rs(b)}?`, Rm(s), [Rm(Radd([-a[0], a[1]], b)), Rm([-s[0], s[1]]), Rm(R(a[0] + b[0], a[1] + b[1])), Rm(Rsub(a, b))].filter((w) => w !== Rm(s)),
          (() => { const L = lcm(a[1], b[1]), na = a[0] * (L / a[1]), nb = b[0] * (L / b[1]);
            return [`Use a common denominator of ${L}: ${Rs(a)} = ${num(na)}/${L} and ${Rs(b)} = ${nb}/${L}.`, `Add the numerators: ${num(na)} + ${nb} = ${num(na + nb)}, so the sum is ${num(na + nb)}/${L}.`, `Simplified, that's ${Rm(s)}.`]; })(), { fill: false });
      }, () => {
        let a, k; do { a = R(-rand(1, 7), pick([2, 3, 4, 5, 6])); k = a[1] * rand(1, 4); } while (a[1] === 1);
        const p = Rmul(a, [k, 1]);
        return Q(`What is ${Rs(a)} × ${k}?`, Rm(p), [Rm([-p[0], p[1]]), Rm(R(a[0], a[1] * k)), Rm(R(a[0] * k, a[1] * k)) === Rm(p) ? Rm(Radd(p, [-1, 1])) : Rm(R(a[0] * k, a[1] * k)), Rm(Radd(p, [-1, 1]))].filter((w) => w !== Rm(p)),
          [`Multiply the numerator by ${k}: ${num(a[0])} × ${k} = ${num(a[0] * k)}, so it's ${num(a[0] * k)}/${a[1]}.`, `A negative times a positive is negative. ${num(a[0] * k)}/${a[1]} = ${Rm(p)}.`], { fill: false });
      }],
      [() => {
        const y = rand(-5, 5), x1 = -rand(1, 6), x2 = rand(1, 6), d = x2 - x1;
        const u = (n) => `${n} unit${n === 1 ? "" : "s"}`;
        return Q(`What is the distance between point A ${pt(x1, y)} and point B ${pt(x2, y)}?`, u(d), [u(Math.abs(x1 + x2) || d + 2), u(x2), u(d + 1), u(-x1)].filter((w, i, a) => w !== u(d) && a.indexOf(w) === i),
          [`A and B have the same y-value, so find how far apart the x-values are.`, `They're on opposite sides of the y-axis: ${-x1} units to the left and ${x2} units to the right.`, `${-x1} + ${x2} = ${d} units.`],
          { figure: figGrid([{ x: x1, y, label: "A" }, { x: x2, y, label: "B" }]) });
      }, () => {
        let v; do { v = Array.from({ length: 4 }, () => rand(-9, 6)); } while (sum(v) % 4 || v.every((x) => x >= 0) || sum(v) === 0);
        const m = sum(v) / 4, F = (x) => `${num(x)}°C`;
        return Q(`The low temperatures for 4 days were ${v.map(F).join(", ")}. What was the mean low temperature?`, F(m), [F(sum(v)), F(sum(v.map(Math.abs)) / 4), F(-m), F(m + 1)],
          [`Add the temperatures: ${v.map(num).join(" + ")} = ${num(sum(v))}.`, `Divide by 4: ${num(sum(v))} ÷ 4 = ${num(m)}.`, `The mean is ${F(m)}.`]);
      }],
      [() => {
        const a = pick([-1.5, -2.5, -0.5, -3.5]), b = 2 * rand(1, 5), c = 2 * rand(2, 8), d = -2, v = a * b + c / d;
        return Q(`What is the value of (${num(a)})(${b}) + ${c} ÷ (${num(d)})?`, num(v), [num(a * b - c / d), num(-a * b + c / d), num((a * b + c) / d), num(-v)].filter((w) => w !== num(v)),
          [`Multiply and divide before you add.`, `(${num(a)})(${b}) = ${num(a * b)} and ${c} ÷ (${num(d)}) = ${num(c / d)}.`, `${num(a * b)} + (${num(c / d)}) = ${num(v)}.`]);
      }, () => {
        let a, b, c; do { a = R(-1, pick([2, 3, 4])); b = -a[1] * rand(1, 4); c = rand(1, 9); } while (false);
        const p = Rmul(a, [b, 1]), v = Rsub(p, [c, 1]);
        return Q(`What is the value of (${Rs(a)})(${num(b)}) − ${c}?`, Rm(v), [Rm(Rsub([-p[0], p[1]], [c, 1])), Rm(Radd(p, [c, 1])), Rm([-v[0], v[1]])].filter((w) => w !== Rm(v)),
          [`Multiply first: (${Rs(a)})(${num(b)}) = ${Rs(p)}, because a negative times a negative is positive.`, `Then subtract: ${Rs(p)} − ${c} = ${Rm(v)}.`]);
      }],
    ];

    /* ---------- Fractions & percents: percent problems ---------- */
    G.fdp = [null,
      [() => {
        let p, n; do { p = pick([30, 40, 60, 70, 15, 35, 45, 5]); n = rand(2, 24) * 10; } while ((p * n) % 100);
        return Q(`What is ${p}% of ${n}?`, num((p * n) / 100), [num(n - (p * n) / 100), num(r2(n / p)), num((p * n) / 10), num(p + n)],
          [`${p}% = ${num(p / 100)}.`, `${num(p / 100)} × ${n} = ${num((p * n) / 100)}.`, `Check: 10% of ${n} is ${num(n / 10)}, and ${p}% is ${num(p / 10)} times that.`]);
      }, () => {
        const [n, d] = pick([[7, 20], [3, 25], [9, 50], [11, 20], [17, 25], [3, 8], [5, 8], [1, 40]]), p = (n / d) * 100;
        return Q(`What is ${n}/${d} written as a percent?`, `${num(p)}%`, [`${num(n / d)}%`, `${num(r2((d / n) * 100))}%`, `${n}%`, `${num(p + 10)}%`],
          [`Divide: ${n} ÷ ${d} = ${num(n / d)}.`, `Multiply by 100 to make a percent: ${num(n / d)} × 100 = ${num(p)}%.`]);
      }],
      [() => {
        let p, w; do { p = pick([20, 25, 40, 50, 75, 10, 30, 60]); w = rand(4, 40) * 4; } while ((p * w) % 100);
        const part = (p * w) / 100;
        return Q(`${part} is ${p}% of what number?`, num(w), [num((p * part) / 100), num(part + p), num(part * 2), num(w + p)],
          [`Write it as an equation: ${num(p / 100)} × n = ${part}.`, `Divide: n = ${part} ÷ ${num(p / 100)} = ${w}.`, `Check: ${p}% of ${w} is ${part}.`]);
      }, () => {
        const [n, d] = pick([[3, 8], [5, 8], [1, 8], [7, 8], [3, 4], [2, 5], [7, 20], [3, 16]]), v = n / d, pl = String(v).split(".")[1].length, D = 10 ** pl, N = Math.round(v * D);
        return Q(`Which fraction is equal to ${num(v)}?`, `${n}/${d}`, [`${n}/${d * 2}`, `${n + 1}/${d}`, `${d}/${n}`, `${n}/${d + 2}`].filter((w) => w !== `${n}/${d}`),
          [`${num(v)} has ${pl} decimal place${pl > 1 ? "s" : ""}, so write it over ${num(D)}: ${num(v)} = ${num(N)}/${num(D)}.`, `Simplify: divide the top and bottom by ${num(N / n)}. ${num(N)}/${num(D)} = ${n}/${d}.`], { fill: false });
      }],
      [() => {
        let P, d; do { P = rand(4, 30) * 5; d = pick([15, 30, 35, 10, 20, 40]); } while ((P * d) % 100 && (P * d) % 50);
        const s = (P * (100 - d)) / 100, ct = !Number.isInteger(s), M = (v) => money(v, ct);
        return Q(`A jacket costs ${money(P)}. It's on sale for ${d}% off. What is the sale price?`, M(s), [M((P * d) / 100), M(P - d), M(r2(P * (1 + d / 100))), M(r2(s - 5))],
          [`Discount: ${d}% of ${money(P)} = ${num(d / 100)} × ${P} = ${M((P * d) / 100)}.`, `Sale price: ${money(P)} − ${M((P * d) / 100)} = ${M(s)}.`, `Or in one step: ${100 - d}% of ${money(P)} = ${M(s)}.`]);
      }, () => {
        const P = rand(12, 90), t = pick([5, 6, 7, 8]), T = r2(P * (1 + t / 100));
        return Q(`A video game costs ${money(P)}. The sales tax is ${t}%. What is the total cost?`, C(T), [C(r2(P * (t / 100))), C(P + t), C(r2(P * (1 - t / 100))), C(r2(T + 1))],
          [`Tax: ${t}% of ${money(P)} = ${num(t / 100)} × ${P} = ${C(r2(P * t / 100))}.`, `Total: ${money(P)} + ${C(r2(P * t / 100))} = ${C(T)}.`]);
      }],
      [() => {
        let b, p; do { b = pick([20, 25, 40, 50, 60, 80, 120, 200]); p = pick([10, 20, 25, 50, 30, 75, 5, 15]); } while ((b * p) % 100);
        const n = b + (b * p) / 100;
        return Q(`The number of students in a club went from ${b} to ${n}. What is the percent increase?`, `${p}%`, [`${(b * p) / 100}%`, `${num(r2(((n - b) / n) * 100))}%`, `${100 + p}%`, `${p * 2}%`],
          [`Increase: ${n} − ${b} = ${(b * p) / 100}.`, `Divide by the original: ${(b * p) / 100} ÷ ${b} = ${num(p / 100)}.`, `${num(p / 100)} = ${p}%.`]);
      }, () => {
        let part, whole; do { whole = pick([24, 32, 40, 16, 48, 60, 36, 80]); part = rand(2, whole - 2); } while (((part * 100) / whole) % 1 && ((part * 200) / whole) % 1);
        const p = (part * 100) / whole;
        return Q(`${name()} answered ${part} of ${whole} questions correctly. What percent is that?`, `${num(p)}%`, [`${part}%`, `${num(r2((whole / part) * 100))}%`, `${num(100 - p)}%`, `${num(p / 10)}%`],
          [`${part} ÷ ${whole} = ${num(part / whole)}.`, `${num(part / whole)} × 100 = ${num(p)}%.`]);
      }],
      [() => {
        const s = rand(10, 60) * 100, c = pick([3, 4, 5, 6, 8, 10]), v = (s * c) / 100;
        return Q(`A salesperson earns ${c}% commission. She sold ${money(s)} worth of furniture. How much commission did she earn?`, money(v, !Number.isInteger(v)), [money(s * c / 10, !Number.isInteger(v)), money(c * 10, !Number.isInteger(v)), money(s - v, !Number.isInteger(v)), money(v / 10, !Number.isInteger(v))],
          [`${c}% = ${num(c / 100)}.`, `${num(c / 100)} × ${num(s)} = ${num(v)}.`, `She earned ${money(v)}.`]);
      }, () => {
        let b, p; do { b = pick([40, 60, 80, 120, 200, 250, 50]); p = pick([10, 15, 20, 25, 30, 40]); } while ((b * p) % 100);
        const n = b - (b * p) / 100;
        return Q(`A store's price for a scooter dropped from ${money(b)} to ${money(n)}. What is the percent decrease?`, `${p}%`, [`${(b * p) / 100}%`, `${num(Math.round(((b - n) / n) * 1000) / 10)}%`, `${100 - p}%`, `${p + 5}%`],
          [`Decrease: ${money(b)} − ${money(n)} = ${money(b - n)}.`, `Divide by the original price: ${b - n} ÷ ${b} = ${num(p / 100)}.`, `${num(p / 100)} = ${p}%.`]);
      }],
      [() => {
        const P = pick([200, 300, 400, 500, 600, 800, 1000, 1500]), r = pick([2, 3, 4, 5, 6]), t = rand(2, 5), I = (P * r * t) / 100;
        return Q(`${name()} puts ${money(P)} in a savings account that earns ${r}% simple interest per year. How much interest is earned in ${t} years?`, money(I),
          [money((P * r) / 100), money(P + I), money(P * r * t), money(I + (P * r) / 100)],
          [`Simple interest: I = P × r × t.`, `I = ${num(P)} × ${num(r / 100)} × ${t}.`, `${num(P)} × ${num(r / 100)} = ${num((P * r) / 100)} per year, and × ${t} years = ${money(I)}.`]);
      }, () => {
        let O, d; do { O = rand(4, 40) * 4; d = pick([25, 20, 40, 50, 10]); } while ((O * d) % 100);
        const S = (O * (100 - d)) / 100;
        return Q(`After a ${d}% discount, a backpack costs ${money(S)}. What was the original price?`, money(O), [money(r2(S * (1 + d / 100)), true), money(S + d), money((S * d) / 100), money(O + 4)],
          [`The sale price is ${100 - d}% of the original price.`, `${num((100 - d) / 100)} × original = ${S}.`, `Original = ${S} ÷ ${num((100 - d) / 100)} = ${money(O)}. (Adding ${d}% back to ${money(S)} doesn't work.)`]);
      }],
      [() => {
        let a, b; do { a = pick([40, 50, 60, 80, 30, 75]); b = pick([20, 25, 50, 10, 40]); } while ((a * b) % 100);
        const g = pick(["girls", "seventh graders", "boys"]), h = pick(["play chess", "are in band", "have a dog"]);
        return Q(`In a class, ${a}% of the students are ${g}. ${b}% of the ${g} ${h}. What percent of the whole class are ${g} who ${h}?`, `${(a * b) / 100}%`, [`${a - b}%`, `${b}%`, `${a + b}%`, `${num(r2((b / a) * 100))}%`],
          [`You want ${b}% of ${a}% of the class.`, `${num(b / 100)} × ${a}% = ${(a * b) / 100}%.`, `Try it with 100 students: ${a} are ${g}, and ${b}% of ${a} is ${(a * b) / 100}.`]);
      }, () => {
        let P, m, d, F; do { P = rand(4, 20) * 5; m = pick([50, 25, 20, 40]); d = pick([20, 10, 25, 50]); F = (P * (100 + m) * (100 - d)) / 10000; } while (!Number.isInteger(F * 4));
        const ct = !Number.isInteger(F) || !Number.isInteger((P * (100 + m)) / 100), M = (v) => money(v, ct);
        return Q(`A store buys sneakers for ${money(P)}, marks them up ${m}%, and later puts them on sale for ${d}% off. What is the sale price?`, M(F),
          [M((P * (100 + m - d)) / 100), M((P * (100 + m)) / 100), M((P * (100 - d)) / 100), M(F + 5)],
          [`Markup: ${100 + m}% of ${money(P)} = ${M((P * (100 + m)) / 100)}.`, `Sale: ${100 - d}% of ${M((P * (100 + m)) / 100)} = ${M(F)}.`, `The discount is taken from the marked-up price, not from ${money(P)}.`]);
      }],
    ];

    /* ---------- Ratios and proportional relationships ---------- */
    G.ratios = [null,
      [() => {
        const per = pick([1.5, 2.25, 0.75, 1.2, 3.5, 2.5]), n = rand(2, 6), T = r2(per * n), [it, u] = pick([["apples", "pound"], ["rice", "kilogram"], ["juice", "liter"]]);
        return Q(`${n} ${u}s of ${it} cost ${C(T)}. What is the unit price?`, `${C(per)} per ${u}`, [`${C(r2(T * n))} per ${u}`, `${C(r2(T - n))} per ${u}`, `${C(r2(n / T))} per ${u}`, `${C(r2(per + 0.5))} per ${u}`],
          [`Unit price = total ÷ number of ${u}s.`, `${C(T)} ÷ ${n} = ${C(per)} per ${u}.`]);
      }, () => {
        let a, b, k; do { a = rand(2, 7); b = rand(2, 9); k = rand(2, 5); } while (gcd(a, b) > 1 || a === b);
        return Q(`Which ratio is equivalent to ${a * k} : ${b * k}?`, `${a} : ${b}`, [], [`Divide both numbers by their greatest common factor, ${k}.`, `${a * k} ÷ ${k} = ${a} and ${b * k} ÷ ${k} = ${b}.`, `So ${a * k} : ${b * k} = ${a} : ${b}.`],
          { fixed: shuffle([`${a} : ${b}`, `${b} : ${a}`, `${a * k - 1} : ${b * k - 1}`, `${a + k} : ${b + k}`]) });
      }],
      [() => {
        let a, b, k; do { a = rand(1, 7); b = rand(a + 1, 10); k = rand(3, 12); } while (gcd(a, b) > 1);
        return Q(`Solve the proportion:\n${a}/${b} = x/${b * k}`, num(a * k), [num(b * k - (b - a)), num(a + b * k - b), num(a * b * k), num(a * k + 1)],
          [`${b * k} is ${k} times ${b}.`, `So x is ${k} times ${a}: x = ${a * k}.`, `Check: ${a * k}/${b * k} = ${a}/${b}.`]);
      }, () => {
        const n = rand(3, 6), p = pick([0.3, 0.25, 0.4, 0.35, 0.6]), m = rand(7, 15), T = r2(n * p);
        return Q(`${n} pencils cost ${C(T)}. How much do ${m} pencils cost?`, C(r2(p * m)), [C(r2(T * m)), C(r2(T + m - n)), C(r2(p * (m - n))), C(r2(p * m + p))],
          [`Cost of 1 pencil: ${C(T)} ÷ ${n} = ${C(p)}.`, `${m} pencils: ${m} × ${C(p)} = ${C(r2(p * m))}.`]);
      }],
      [() => {
        const k = pick([2.5, 3, 4, 1.5, 6, 0.5, 12]), xs = shuffle([2, 3, 4, 5, 6, 8, 10]).slice(0, 4).sort((a, b) => a - b), [xl, yl] = pick([["Hours", "Miles"], ["Tickets", "Cost ($)"], ["Minutes", "Pages"]]);
        return Q(`The table shows a proportional relationship. What is the constant of proportionality (y ÷ x)?`, num(k), [num(r4(1 / k)), num(r4(k * xs[0])), num(r4(k * xs[1] - k * xs[0])) === num(k) ? num(k + 1) : num(r4(k * xs[1] - k * xs[0])), num(k + 1)],
          [`The constant of proportionality is y ÷ x, and it's the same for every column.`, `${num(k * xs[0])} ÷ ${xs[0]} = ${num(k)}.`, `Check another: ${num(k * xs[2])} ÷ ${xs[2]} = ${num(k)}.`],
          { figure: table([[`${xl} (x)`, ...xs.map(String)], [`${yl} (y)`, ...xs.map((x) => num(r4(k * x)))]]) });
      }, () => {
        const [from, to, f, w] = pick([["kilograms", "grams", 1000, [3.5, 2.25, 0.8, 1.6, 4.2]], ["liters", "milliliters", 1000, [1.5, 0.75, 2.4, 3.25]], ["meters", "centimeters", 100, [2.5, 1.75, 0.6, 3.4]], ["feet", "inches", 12, [3.5, 5.5, 2.25, 4.5]], ["yards", "feet", 3, [4.5, 12.5, 7.5, 2.25]]]), v = pick(w);
        return Q(`How many ${to} are in ${num(v)} ${from}?`, `${num(r4(v * f))} ${to}`, [`${num(r4(v / f))} ${to}`, `${num(r4(v * (f === 1000 ? 100 : f === 100 ? 10 : f === 12 ? 10 : 12)))} ${to}`, `${num(r4(v * f + f))} ${to}`, `${num(r4(v + f))} ${to}`],
          [`1 ${from.replace(/s$/, "")} = ${num(f)} ${to}.`, `Multiply: ${num(v)} × ${num(f)} = ${num(r4(v * f))} ${to}.`]);
      }],
      [() => {
        const s = pick([24, 18, 32, 20, 16]), m = rand(4, 10) + pick([0, 0.5]), inch = m * s, ft = inch / 12;
        if (!Number.isInteger(ft * 4)) return null;
        return Q(`A model car is built with a scale of 1 : ${s}. The model is ${num(m)} inches long. How long is the real car, in feet? (12 inches = 1 foot)`, `${num(ft)} feet`,
          [`${num(inch)} feet`, `${num(r2(m * s / 10))} feet`, `${num(r2(m / s * 12))} feet`, `${num(ft + 1)} feet`],
          [`The real car is ${s} times as long: ${num(m)} × ${s} = ${num(inch)} inches.`, `Change to feet: ${num(inch)} ÷ 12 = ${num(ft)} feet.`]);
      }, () => {
        const v = rand(2, 9), t = rand(2, 6), D = v * t * 60;
        return Q(`A cyclist rides ${num(D)} meters in ${t} minutes at a steady speed. What is her speed in meters per second?`, `${v} meters per second`,
          [`${D / t} meters per second`, `${num(r2(D / t / 100))} meters per second`, `${v * 60} meters per second`, `${v + 1} meters per second`],
          [`${t} minutes = ${t} × 60 = ${t * 60} seconds.`, `${num(D)} ÷ ${t * 60} = ${v} meters per second.`]);
      }],
      [() => {
        const k = rand(2, 9), b = rand(1, 9), ans = `y = ${k}x`;
        return Q(`Which equation shows a proportional relationship between x and y?`, ans, [], [`A proportional relationship has the form y = kx: no number added, and the line goes through (0, 0).`, `${ans} is the only one with nothing added or subtracted.`],
          { fixed: shuffle([ans, `y = ${k}x + ${b}`, `y = x + ${k}`, `y = ${k}x − ${b}`]) });
      }, () => {
        const k = pick([8, 12, 15, 10, 9, 14]), x0 = pick([2, 3, 4, 5]), p = [x0, k * x0], ymax = Math.ceil((k * 6) / 10) * 10;
        return Q(`The graph shows how much a babysitter earns. How much does the babysitter earn for 1 hour?`, money(k),
          [money(k * x0), money(x0), money(k + x0), money(Math.round(k / 2))],
          [`The line goes through (0, 0), so the pay is proportional to the hours.`, `The point ${pt(p[0], p[1])} means ${x0} hours pays ${money(p[1])}.`, `For 1 hour: ${money(p[1])} ÷ ${x0} = ${money(k)}.`],
          { figure: figQ1(6, 1, ymax, ymax <= 60 ? 10 : 20, k, p, "Hours", "Pay (dollars)") });
      }],
      [() => {
        let a, b, c, k; do { a = rand(1, 5); b = rand(1, 5); c = rand(1, 6); k = rand(2, 8); } while (new Set([a, b, c]).size < 3);
        const T = (a + b + c) * k;
        return Q(`A bag of marbles has red, blue, and green marbles in the ratio ${a} : ${b} : ${c}. There are ${T} marbles. How many are blue?`, num(b * k), [num(b), num(Math.round(T / 3)) === num(b * k) ? num(b * k + k) : num(Math.round(T / 3)), num(a * k), num(T - b * k)].filter((w) => w !== num(b * k)),
          [`Each "group" has ${a} + ${b} + ${c} = ${a + b + c} marbles.`, `${T} ÷ ${a + b + c} = ${k} groups.`, `Blue: ${b} × ${k} = ${b * k}.`]);
      }, () => {
        let ma, ga, mb, gb; do { ga = rand(6, 14); gb = rand(6, 14); ma = ga * rand(22, 40); mb = gb * rand(18, 36); } while (ma / ga <= mb / gb || ga === gb);
        return Q(`Car A goes ${ma} miles on ${ga} gallons of gas. Car B goes ${mb} miles on ${gb} gallons. How many more miles per gallon does Car A get?`, num(ma / ga - mb / gb),
          [num(ma - mb), num(ma / ga), num(Math.abs(ga - gb)), num(ma / ga + mb / gb)], [`Car A: ${ma} ÷ ${ga} = ${ma / ga} miles per gallon.`, `Car B: ${mb} ÷ ${gb} = ${mb / gb} miles per gallon.`, `${ma / ga} − ${mb / gb} = ${ma / ga - mb / gb}.`]);
      }],
      [() => {
        const [w1, h1] = pick([[4, 6], [3, 8], [6, 4], [2, 9], [5, 6], [6, 6]]), w2 = pick([2, 3, 8, 12, 4, 9].filter((x) => x !== w1 && (w1 * h1) % x === 0)), h2 = (w1 * h1) / w2;
        if (!w2) return null;
        return Q(`${w1} workers can paint a fence in ${h1} hours. How long would it take ${w2} workers working at the same rate?`, `${num(h2)} hours`,
          [`${num(r2((h1 * w2) / w1))} hours`, `${num(h1 + w1 - w2)} hours`, `${num(Math.abs(h1 - (w2 - w1)))} hours`, `${num(h2 + 1)} hours`].filter((w) => w !== `${num(h2)} hours`),
          [`The whole job takes ${w1} × ${h1} = ${w1 * h1} worker-hours.`, `With ${w2} workers: ${w1 * h1} ÷ ${w2} = ${num(h2)} hours.`, `More workers means less time, so this isn't a "multiply up" proportion.`]);
      }, () => {
        const [a, b] = pick([[1, 3], [1, 4], [2, 3], [1, 2], [2, 5]]), T = (a + b) * pick([2, 2.5, 3, 4, 1.5, 5]);
        const c = (T / (a + b)) * a;
        return Q(`Juice is made by mixing concentrate and water in a ratio of ${a} : ${b}. How many cups of concentrate are needed to make ${num(T)} cups of juice?`, cups(R(c * 4, 4)),
          [cups(R(Math.round(T * a / b * 4), 4)), cups(R(T * 4 - c * 4, 4)), cups(R(a * 4, 4)), cups(R(T * 2, 4 * b))].filter((w) => w !== cups(R(c * 4, 4))),
          [`Each "group" is ${a} + ${b} = ${a + b} cups of juice.`, `${num(T)} ÷ ${a + b} = ${num(T / (a + b))} groups.`, `Concentrate: ${num(T / (a + b))} × ${a} = ${num(c)} cups.`], { fill: false });
      }],
    ];

    /* ---------- Exponents, roots, and scientific notation ---------- */
    G.exponents = [null,
      [() => {
        const [a, m] = pick([[2, 3], [2, 4], [3, 2], [4, 2], [5, 2], [2, 5]]), [b, n] = pick([[3, 2], [3, 3], [2, 2], [6, 2], [10, 2]]), v = a ** m + b ** n;
        return Q(`What is the value of ${a}${sup(m)} + ${b}${sup(n)}?`, num(v), [num(a * m + b * n), num((a + b) ** (m + n) > 9999 ? v + 2 : (a + b) ** Math.max(m, n)), num(v - 1), num(a ** m * b ** n)],
          [`${a}${sup(m)} = ${a ** m} and ${b}${sup(n)} = ${b ** n}.`, `${a ** m} + ${b ** n} = ${v}.`]);
      }, () => {
        let n, d; do { n = rand(1, 5); d = rand(2, 7); } while (gcd(n, d) > 1 || n >= d);
        const e = pick([2, 3]);
        return Q(`What is the value of (${n}/${d})${sup(e)}?`, `${n ** e}/${d ** e}`, [`${n * e}/${d * e}`, `${n}/${d ** e}`, `${n ** e}/${d}`].filter((w) => w !== `${n ** e}/${d ** e}`),
          [`Raise the top and the bottom to the ${e === 2 ? "2nd" : "3rd"} power.`, `${n}${sup(e)} = ${n ** e} and ${d}${sup(e)} = ${d ** e}.`, `So (${n}/${d})${sup(e)} = ${n ** e}/${d ** e}.`], { fill: false });
      }],
      [() => {
        const a = rand(3, 11), n = rand(a * a + 1, (a + 1) ** 2 - 1), near = n - a * a < (a + 1) ** 2 - n ? a : a + 1;
        if (n - a * a === (a + 1) ** 2 - n) return null;
        return Q(`√${n} is closest to which whole number?`, num(near), [num(near === a ? a + 1 : a), num(Math.round(n / 2)), num(near + 2), num(near === a ? a - 1 : a + 2)],
          [`${a}² = ${a * a} and ${a + 1}² = ${(a + 1) ** 2}.`, `${n} is ${n - a * a} away from ${a * a} and ${(a + 1) ** 2 - n} away from ${(a + 1) ** 2}.`, `It's closer to ${near === a ? a * a : (a + 1) ** 2}, so √${n} is closest to ${near}.`]);
      }, () => {
        const c = rand(2, 6), cube = Math.random() < 0.5;
        return cube ? Q(`What is the value of ${c}³?`, num(c ** 3), [num(c * 3), num(c * c), num(3 ** c) === num(c ** 3) ? num(c ** 3 + c) : num(3 ** c), num(c ** 3 + 1)], [`${c}³ = ${c} × ${c} × ${c}.`, `${c} × ${c} = ${c * c}, and ${c * c} × ${c} = ${c ** 3}.`])
          : Q(`What is ∛${c ** 3}?`, num(c), [num(c ** 3 / 3), num(c * c), num(c + 1), num(c - 1)].filter((w) => w !== num(c)), [`∛${c ** 3} asks: what number times itself 3 times is ${c ** 3}?`, `${c} × ${c} × ${c} = ${c ** 3}, so ∛${c ** 3} = ${c}.`]);
      }],
      [() => {
        const b = rand(2, 9), m = rand(2, 6), n = rand(2, 6);
        return Q(`Which expression is equal to ${b}${sup(m)} × ${b}${sup(n)}?`, `${b}${sup(m + n)}`, [`${b}${sup(m * n)}`, `${b * b}${sup(m + n)}`, `${b * b}${sup(m * n)}`],
          [`When you multiply powers with the same base, add the exponents.`, `${m} + ${n} = ${m + n}, so ${b}${sup(m)} × ${b}${sup(n)} = ${b}${sup(m + n)}.`, `Check with ${b}² × ${b}³: that's 5 factors of ${b}, so ${b}⁵.`], { fill: false });
      }, () => {
        const b = rand(2, 99), plus = rand(1, 9);
        return Q(`What is the value of ${b}⁰ + ${plus}?`, num(1 + plus), [num(plus), num(b + plus), num(b * 0 + plus) === num(plus) ? num(b + plus + 1) : num(plus), num(10 * plus)].filter((w, i, a) => a.indexOf(w) === i),
          [`Any nonzero number to the 0 power is 1: ${b}⁰ = 1.`, `1 + ${plus} = ${1 + plus}.`]);
      }],
      [() => {
        const a = r2(rand(11, 98) / 10), e = rand(3, 7), v = r4(a * 10 ** e);
        return Q(`What is ${sci(a, e)} written in standard form?`, num(v), [num(r4(a * 10 ** (e - 1))), num(r4(a * 10 ** (e + 1))), num(r4(a * e * 10))],
          [`Multiplying by 10${sup(e)} moves the decimal point ${e} places to the right.`, `${num(a)} → ${num(v)}.`]);
      }, () => {
        const a = r2(rand(11, 98) / 10), e = rand(3, 7), v = r4(a * 10 ** e);
        return Q(`What is ${num(v)} written in scientific notation?`, sci(a, e), [sci(a, e - 1), sci(a, e + 1), sci(r2(a * 10), e - 1) === sci(a, e) ? sci(a, -e) : sci(a, -e)],
          [`Scientific notation is a number from 1 to 10 times a power of 10.`, `Put the decimal point after the first digit: ${num(a)}.`, `You moved it ${e} places, so it's ${sci(a, e)}.`], { fill: false });
      }],
      [() => {
        const b = rand(2, 9), m = rand(5, 12), n = rand(2, m - 2);
        return Q(`Which expression is equal to ${b}${sup(m)} ÷ ${b}${sup(n)}?`, `${b}${sup(m - n)}`, [`${b}${sup(m + n)}`, m % n === 0 && m / n !== m - n ? `${b}${sup(m / n)}` : `${b}${sup(m - n + 1)}`, `1${sup(m - n)}`],
          [`When you divide powers with the same base, subtract the exponents.`, `${m} − ${n} = ${m - n}, so ${b}${sup(m)} ÷ ${b}${sup(n)} = ${b}${sup(m - n)}.`], { fill: false });
      }, () => {
        const a = rand(2, 5), x = rand(2, 4), L = pick(["x", "n"]);
        return Q(`What is the value of ${a}${L}³ when ${L} = ${x}?`, num(a * x ** 3), [num((a * x) ** 3), num(a * x * 3), num(a + x ** 3), num(a * x * x)],
          [`The exponent goes only on ${L}: ${a}${L}³ means ${a} × ${L}³.`, `${x}³ = ${x ** 3}.`, `${a} × ${x ** 3} = ${a * x ** 3}.`]);
      }],
      [() => {
        const b = pick([2, 3, 4, 5, 10]), k = b === 2 ? rand(1, 4) : rand(1, 2);
        return Q(`What is the value of ${b}${sup(-k)}?`, `1/${num(b ** k)}`, [num(-(b ** k)), num(-b * k), `1/${num(b * k)}`].filter((w) => w !== `1/${num(b ** k)}`).concat([num(b ** k)]),
          [`A negative exponent means "1 over": ${b}${sup(-k)} = 1/${b}${sup(k)}.`, `${b}${sup(k)} = ${num(b ** k)}, so ${b}${sup(-k)} = 1/${num(b ** k)}. It's not negative.`], { fill: false });
      }, () => {
        let xs; do { xs = Array.from({ length: 4 }, () => [r2(rand(11, 98) / 10), rand(3, 6)]); } while (new Set(xs.map(([a, e]) => a * 10 ** e)).size < 4);
        const big = xs.reduce((m, x) => (x[0] * 10 ** x[1] > m[0] * 10 ** m[1] ? x : m));
        return Q(`Which number is the greatest?`, sci(...big), [], [`Compare the powers of 10 first. A bigger exponent means a bigger number.`, `If two exponents match, compare the numbers in front.`, `${sci(...big)} = ${num(r4(big[0] * 10 ** big[1]))} is the greatest.`],
          { fixed: xs.map((x) => sci(...x)) });
      }],
      [() => {
        const b = pick([2, 3]), m = rand(2, 3), n = rand(2, 3), v = b ** (m * n);
        if (v > 1000) return null;
        return Q(`What is the value of (${b}${sup(m)})${sup(n)}?`, num(v), [num(b ** (m + n)), num(b ** m * n), num((b * n) ** m), num(v * b)].filter((w) => w !== num(v)),
          [`A power of a power: multiply the exponents. (${b}${sup(m)})${sup(n)} = ${b}${sup(m * n)}.`, `${b}${sup(m * n)} = ${num(v)}.`]);
      }, () => {
        let n, d; do { n = rand(1, 11); d = rand(2, 12); } while (gcd(n, d) > 1 || n >= d);
        return Q(`What is the value of √(${n * n}/${d * d})?`, `${n}/${d}`, [`${n * n}/${d}`, `${n}/${d * d}`, `${Math.round((n * n) / 2)}/${Math.round((d * d) / 2)}`, `${d}/${n}`].filter((w) => w !== `${n}/${d}`),
          [`Take the square root of the top and the bottom.`, `√${n * n} = ${n} and √${d * d} = ${d}.`, `So the answer is ${n}/${d}.`], { fill: false });
      }],
    ];

    /* ---------- Equations, inequalities, and lines ---------- */
    G.equations = [null,
      [() => {
        const a = rand(2, 9), x = rand(-6, 12), b = rand(1, 15), c = a * x - b;
        return Q(`Solve for x:\n${a}x − ${b} = ${num(c)}`, num(x), [num(r2((c - b) / a)), num(c + b), num(-x), num(x + 1)].filter((w) => w !== num(x)),
          [`Add ${b} to both sides: ${a}x = ${num(c + b)}.`, `Divide both sides by ${a}: x = ${num(x)}.`, `Check: ${a}(${num(x)}) − ${b} = ${num(c)}.`]);
      }, () => {
        const a = rand(2, 6), k = rand(-4, 9), b = rand(1, 12), x = a * k, c = k + b;
        return Q(`Solve for x:\nx/${a} + ${b} = ${num(c)}`, num(x), [num(a * (c + b)), num(k), num(r2(c / a - b)), num(x + a)].filter((w) => w !== num(x)),
          [`Subtract ${b} from both sides: x/${a} = ${num(k)}.`, `Multiply both sides by ${a}: x = ${num(x)}.`]);
      }],
      [() => {
        const a = rand(2, 6), b = rand(1, 9), x = rand(-3, 10), c = a * (x + b);
        return Q(`Solve for x:\n${a}(x + ${b}) = ${num(c)}`, num(x), [num(r2(c / a + b)), num(r2((c - b) / a)), num(c - a * b + b), num(x + 1)].filter((w) => w !== num(x)),
          [`Divide both sides by ${a}: x + ${b} = ${num(c / a)}.`, `Subtract ${b}: x = ${num(x)}.`, `(Or distribute first: ${a}x + ${a * b} = ${num(c)}.)`]);
      }, () => {
        const a = rand(2, 7), b = rand(2, 6), c = rand(1, 15), x = rand(1, 12), d = (a + b) * x + c;
        return Q(`Solve for x:\n${a}x + ${b}x + ${c} = ${d}`, num(x), [num(r2((d - c) / (a * b))), num(r2((d + c) / (a + b))), num(d - c), num(x + 1)].filter((w) => w !== num(x)),
          [`Combine like terms: ${a}x + ${b}x = ${a + b}x.`, `${a + b}x + ${c} = ${d}, so ${a + b}x = ${d - c}.`, `x = ${d - c} ÷ ${a + b} = ${x}.`]);
      }],
      [() => {
        const b = rand(2, 15), k = rand(-5, 15), op = pick([">", "<", "≥", "≤"]);
        return Q(`Which inequality is the solution to x + ${b} ${op} ${k + b}?`, `x ${op} ${num(k)}`, [`x ${op} ${num(k + 2 * b)}`, `x ${FLIP[op]} ${num(k)}`, `x ${op} ${num(k + b)}`].filter((w) => w !== `x ${op} ${num(k)}`),
          [`Subtract ${b} from both sides, just like an equation.`, `x ${op} ${num(k + b)} − ${b}, so x ${op} ${num(k)}.`, `Adding or subtracting doesn't flip the inequality sign.`], { fill: false });
      }, () => {
        const n = rand(10, 60), [ctx, op, word] = pick([["You must be at least {n} inches tall to ride.", "≥", "at least"], ["A bag can hold at most {n} pounds.", "≤", "at most"], ["The temperature stayed above {n}°F.", ">", "above"], ["Fewer than {n} people can be in the room.", "<", "fewer than"]]);
        const ans = `x ${op} ${n}`;
        return Q(`${ctx.replace("{n}", n)} Which inequality shows this?`, ans, [], [`"${word}" means ${op === "≥" ? "greater than or equal to" : op === "≤" ? "less than or equal to" : op === ">" ? "greater than" : "less than"}.`, `So the inequality is ${ans}.`],
          { fixed: shuffle(["≥", "≤", ">", "<"].map((o) => `x ${o} ${n}`)) });
      }],
      [() => {
        const a = rand(2, 7), b = rand(1, 12), k = rand(1, 9), op = pick(["<", "≤", ">", "≥"]), c = a * k - b;
        return Q(`Which inequality is the solution to ${a}x − ${b} ${op} ${num(c)}?`, `x ${op} ${k}`, [`x ${FLIP[op]} ${k}`, `x ${op} ${num(r2((c - b) / a))}`, `x ${op} ${c + b}`].filter((w, i, arr) => w !== `x ${op} ${k}` && arr.indexOf(w) === i),
          [`Add ${b} to both sides: ${a}x ${op} ${num(c + b)}.`, `Divide by ${a}: x ${op} ${k}.`, `Dividing by a positive number keeps the sign the same.`], { fill: false });
      }, () => {
        const a = rand(2, 6), b = rand(2, 5), c = rand(1, 9), d = rand(1, 4), X = a * b + d;
        return Q(`Which expression is equivalent to ${a}(${b}x − ${c}) + ${coef(d)}?`, `${X}x − ${a * c}`, [`${a * b}x − ${c} + ${coef(d)}`.replace(" + 1x", " + x"), `${X}x − ${c}`, `${a * b + d}x + ${a * c}`, `${b + d}x − ${a * c}`].filter((w) => w !== `${X}x − ${a * c}`),
          [`Distribute: ${a} × ${b}x = ${a * b}x and ${a} × ${c} = ${a * c}.`, `${a * b}x − ${a * c} + ${coef(d)}.`, `Combine like terms: ${a * b}x + ${coef(d)} = ${X}x. The answer is ${X}x − ${a * c}.`], { fill: false });
      }],
      [() => {
        let a, c, b, x, d; do { a = rand(3, 9); c = rand(1, a - 1); x = rand(-4, 10); b = rand(-10, 15); d = a * x + b - c * x; } while (!b || !d || x === 0);
        const S = (v) => (v < 0 ? ` − ${-v}` : ` + ${v}`);
        return Q(`Solve for x:\n${a}x${S(b)} = ${coef(c)}${S(d)}`, num(x), [num(r2((d - b) / (a + c))), num(-x), num(r2((d + b) / (a - c))), num(x + 2)].filter((w) => w !== num(x)),
          [`Subtract ${coef(c)} from both sides: ${coef(a - c)}${S(b)} = ${num(d)}.`, `${b < 0 ? "Add" : "Subtract"} ${Math.abs(b)}: ${coef(a - c)} = ${num(d - b)}.`, a - c === 1 ? `So x = ${num(x)}.` : `Divide by ${a - c}: x = ${num(x)}.`]);
      }, () => {
        const k = rand(2, 5), x = rand(3, 15), b = rand(1, 12), minus = Math.random() < 0.5, v = minus ? k * x - b : k * x + b;
        const words = minus ? `${k === 2 ? "Twice" : k === 3 ? "Three times" : `${k} times`} a number, decreased by ${b}, is ${v}.` : `${b} more than ${k === 2 ? "twice" : `${k} times`} a number is ${v}.`;
        return Q(`${words} What is the number?`, num(x), [num(minus ? r2((v - b) / k) : r2((v + b) / k)), num(minus ? v + b : v - b), num(x + 1), num(r2(v / k))].filter((w) => w !== num(x)),
          [`Write an equation: ${k}n ${minus ? "−" : "+"} ${b} = ${v}.`, `${minus ? "Add" : "Subtract"} ${b}: ${k}n = ${minus ? v + b : v - b}.`, `Divide by ${k}: n = ${x}.`]);
      }],
      [() => {
        let m, b, x1, x2; do { m = rand(-5, 5); b = rand(-6, 8); x1 = rand(-3, 3); x2 = x1 + rand(1, 4); } while (!m);
        const y1 = m * x1 + b, y2 = m * x2 + b;
        return Q(`What is the slope of the line through ${pt(x1, y1)} and ${pt(x2, y2)}?`, num(m), [num(-m), Rs(R(x2 - x1, y2 - y1)), num(y2 - y1), num(m + 1)].filter((w) => w !== num(m)),
          [`Slope = change in y ÷ change in x.`, `(${num(y2)} − ${par(y1)}) ÷ (${num(x2)} − ${par(x1)}) = ${num(y2 - y1)} ÷ ${x2 - x1}.`, `That equals ${num(m)}.`], { fill: false });
      }, () => {
        let m, b; do { m = rand(-4, 4); b = rand(-5, 9); } while (!m || !b);
        const xs = [0, 1, 2, 3], ys = xs.map((x) => m * x + b), ans = lineEq(m, b);
        return Q(`Which equation matches the table?`, ans, [lineEq(b, m), lineEq(-m, b), lineEq(m, -b), lineEq(m, b + m)].filter((w, i, a) => w !== ans && a.indexOf(w) === i),
          [`When x = 0, y = ${num(b)}. That's the y-intercept.`, `Each time x goes up 1, y changes by ${num(m)}. That's the slope.`, `y = mx + b gives ${ans}.`],
          { figure: table([["x", ...xs.map(String)], ["y", ...ys.map(num)]]), fill: false });
      }, () => {
        const [what, u] = pick([["A taxi ride", "mile"], ["A bike rental", "hour"], ["A phone plan", "gigabyte"]]), m = r2(rand(2, 9) + pick([0, 0.5, 0.25])), b = rand(2, 9);
        return Q(`${what} costs y = ${num(m)}x + ${b} dollars for x ${u}s. What is the cost per ${u}?`, C(m), [C(b), C(r2(m + b)), C(r2(m * 10 + b)), C(r2(b / m))].filter((w) => w !== C(m)),
          [`In y = mx + b, m is the rate of change: how much y goes up when x goes up by 1.`, `Here m = ${num(m)}, so each ${u} costs ${C(m)}. The ${b} is a one-time starting fee.`]);
      }],
      [() => {
        const b = rand(2, 10) * 5, m = rand(2, 9) * 5, [who, u] = pick([["A plumber", "hour"], ["A dog walker", "walk"], ["A DJ", "hour"]]), ans = `y = ${m}x + ${b}`;
        return Q(`${who} charges a $${b} fee plus $${m} per ${u}. Which equation shows the total cost y for x ${u}s?`, ans, [],
          [`The $${m} is paid for each ${u}, so it multiplies x: ${m}x.`, `The $${b} fee is paid once, so it's added: ${ans}.`], { fixed: shuffle([ans, `y = ${b}x + ${m}`, `y = ${m + b}x`, `y = ${m}(x + ${b})`]) });
      }, () => {
        const [n, d] = pick([[2, 3], [3, 4], [1, 2], [2, 5], [3, 5], [1, 3]]), k = rand(2, 6), x = d * k, b = rand(1, 12), c = n * k + b;
        return Q(`Solve for x:\n(${n}/${d})x + ${b} = ${c}`, num(x), [num(n * k), num(r2(((c - b) * n) / d)), num(r2((c + b) * d / n)), num(x + d)].filter((w) => w !== num(x)),
          [`Subtract ${b}: (${n}/${d})x = ${c - b}.`, `Multiply both sides by ${d}/${n}, the reciprocal: x = ${c - b} × ${d}/${n} = ${x}.`, `Check: ${n}/${d} of ${x} is ${n * k}, and ${n * k} + ${b} = ${c}.`]);
      }],
    ];

    /* ---------- Geometry ---------- */
    G.geometry = [null,
      [() => {
        let b1, b2, h; do { b1 = rand(6, 16); b2 = rand(2, b1 - 2); h = rand(2, 9); } while (((b1 + b2) * h) % 2);
        const [u, U] = pick(UNITS), sq = sqU(U), A = ((b1 + b2) * h) / 2;
        return Q(`What is the area of the trapezoid?`, sq(A), [sq((b1 + b2) * h), sq(b1 * h), sq(b1 * b2), sq(b1 + b2 + h)].filter((w) => w !== sq(A)),
          [`Area of a trapezoid = ½ × (base 1 + base 2) × height.`, `(${b1} + ${b2}) × ${h} = ${(b1 + b2) * h}.`, `Half of ${(b1 + b2) * h} is ${A}. The area is ${sq(A)}.`], { figure: figTrap(b1, b2, h, u) });
      }, () => {
        const L = rand(4, 18), W = rand(3, 15), [, U] = pick(UNITS), ln = lnU(U);
        return Q(`A rectangular rug has an area of ${L * W} square ${U}. It is ${L} ${U} long. How wide is it?`, ln(W), [ln(L * W - L), ln(r2((L * W) / 2 - L)), ln(L * W * L > 9999 ? W + 2 : W + 1), ln(r2(L * W / (2 * L)))].filter((w) => w !== ln(W)),
          [`Area = length × width, so ${L * W} = ${L} × width.`, `Width = ${L * W} ÷ ${L} = ${W} ${U}.`]);
      }],
      [() => {
        const comp = Math.random() < 0.5, T = comp ? 90 : 180, a = rand(15, T - 15);
        return Q(`Angles A and B are ${comp ? "complementary" : "supplementary"}. Angle A measures ${a}°. What is the measure of angle B?`, deg(T - a), [deg((comp ? 180 : 90) - a), deg(a), deg(360 - a)].filter((w) => !/−/.test(w) && w !== deg(T - a)).concat([deg(T - a + 10)]),
          [`${comp ? "Complementary" : "Supplementary"} angles add up to ${T}°.`, `B = ${T}° − ${a}° = ${T - a}°.`]);
      }, () => {
        let a; do { a = rand(30, 150); } while (Math.abs(a - 90) < 12);
        const vert = Math.random() < 0.5, ans = vert ? a : 180 - a;
        return Q(`What is the value of x?`, deg(ans), [deg(vert ? 180 - a : a), deg(Math.abs(90 - a)), deg(360 - a)],
          vert ? [`x and the ${a}° angle are across from each other. They are vertical angles.`, `Vertical angles are equal, so x = ${a}°.`] : [`x and ${a}° are side by side on a straight line, so they add up to 180°.`, `x = 180° − ${a}° = ${180 - a}°.`], { figure: figX(a, vert) });
      }],
      [() => {
        const d = 2 * rand(2, 10), [, U] = pick(UNITS), A = r4(PI * (d / 2) ** 2);
        return Q(`A circular table has a diameter of ${d} ${U}. Use 3.14 for π. What is the area of the tabletop?`, `${num(A)} square ${U}`, [`${num(r4(PI * d * d))} square ${U}`, `${num(r4(PI * d))} square ${U}`, `${num(r4(PI * d / 2))} square ${U}`, `${num(r4(A / 2))} square ${U}`],
          [`The radius is half the diameter: ${d} ÷ 2 = ${d / 2}.`, `Area = π × r × r = 3.14 × ${d / 2} × ${d / 2}.`, `3.14 × ${(d / 2) ** 2} = ${num(A)} square ${U}.`]);
      }, () => {
        const d = pick([20, 24, 26, 28, 30, 18]), t = pick([10, 5, 20, 50, 100]), D = r4(PI * d * t);
        return Q(`A bike wheel has a diameter of ${d} inches. Use 3.14 for π. How far does the bike go when the wheel turns ${t} times?`, `${num(D)} inches`, [`${num(r4(PI * d))} inches`, `${num(r4(PI * (d / 2) ** 2 * t))} inches`, `${num(d * t)} inches`, `${num(r4(PI * d * t / 2))} inches`],
          [`One full turn moves the bike one circumference: 3.14 × ${d} = ${num(r4(PI * d))} inches.`, `${t} turns: ${num(r4(PI * d))} × ${t} = ${num(D)} inches.`]);
      }],
      [() => {
        let b, h, L; do { b = rand(3, 10); h = rand(2, 9); L = rand(3, 12); } while ((b * h) % 2);
        const [, U] = pick(UNITS), cu = cuU(U), V = (b * h * L) / 2;
        return Q(`A tent is shaped like a triangular prism. Each triangle end has a base of ${b} ${U} and a height of ${h} ${U}. The tent is ${L} ${U} long. What is its volume?`, cu(V),
          [cu(b * h * L), cu((b * h) / 2 + L), cu(b + h + L), cu((b * h) / 2)], [`Volume of a prism = area of the base × length.`, `Triangle: ½ × ${b} × ${h} = ${(b * h) / 2} square ${U}.`, `${(b * h) / 2} × ${L} = ${V} cubic ${U}.`]);
      }, () => {
        const s = rand(2, 12), [, U] = pick(UNITS), sq = sqU(U);
        return Q(`What is the surface area of a cube with edges ${s} ${U} long?`, sq(6 * s * s), [sq(s ** 3), sq(4 * s * s), sq(s * s), sq(6 * s)].filter((w) => w !== sq(6 * s * s)),
          [`A cube has 6 square faces, each ${s} by ${s}.`, `One face: ${s} × ${s} = ${s * s}.`, `6 × ${s * s} = ${6 * s * s} square ${U}.`]);
      }, () => {
        const [l, w, h] = [rand(1, 4), rand(1, 3), rand(1, 3)], n = l * w * h * 8;
        return Q(`How many cubes with ½-inch edges fit inside a box that is ${l} in by ${w} in by ${h} in?`, num(n), [num(l * w * h), num(l * w * h * 2), num(l * w * h * 4), num(n * 2)],
          [`Each inch holds 2 half-inch cubes in each direction.`, `That's ${l * 2} by ${w * 2} by ${h * 2} small cubes.`, `${l * 2} × ${w * 2} × ${h * 2} = ${n} cubes.`]);
      }],
      [() => {
        const [p, q, r] = pick([[1, 2, 3], [1, 2, 6], [2, 3, 4], [1, 3, 5], [1, 1, 2], [2, 3, 5]]), x = 180 / (p + q + r);
        if (!Number.isInteger(x)) return null;
        const E = (k) => (k === 1 ? "x" : `${k}x`);
        return Q(`The angles of a triangle measure ${E(p)}°, ${E(q)}°, and ${E(r)}°. What is the measure of the largest angle?`, deg(r * x), [deg(x), deg(q * x), deg(r * x + 10), deg(180 - r * x)].filter((w, i, a) => w !== deg(r * x) && a.indexOf(w) === i),
          [`The angles of a triangle add up to 180°: ${E(p)} + ${E(q)} + ${E(r)} = ${p + q + r}x = 180.`, `x = 180 ÷ ${p + q + r} = ${x}.`, `Largest angle: ${r} × ${x} = ${r * x}°.`]);
      }, () => {
        let a, b, c; do { a = rand(60, 130); b = rand(60, 130); c = rand(50, 120); } while (360 - a - b - c < 40 || 360 - a - b - c > 160);
        return Q(`Three angles of a quadrilateral measure ${a}°, ${b}°, and ${c}°. What is the fourth angle?`, deg(360 - a - b - c), [deg(Math.abs(180 - a - b - c) || 10), deg(a + b + c), deg(360 - a - b), deg(360 - a - b - c + 10)].filter((w) => w !== deg(360 - a - b - c)),
          [`The angles of a quadrilateral add up to 360°.`, `${a} + ${b} + ${c} = ${a + b + c}.`, `360° − ${a + b + c}° = ${360 - a - b - c}°.`]);
      }],
      [() => {
        const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [8, 15, 17], [9, 12, 15], [7, 24, 25]]), [, U] = pick(UNITS), ln = lnU(U);
        return Q(`A right triangle has legs of ${a} ${U} and ${b} ${U}. How long is the hypotenuse?`, ln(c), [ln(a + b), ln(a * a + b * b), ln(r2(Math.sqrt(b * b - a * a))), ln(c + 1)].filter((w) => w !== ln(c)),
          [`Pythagorean theorem: a² + b² = c².`, `${a}² + ${b}² = ${a * a} + ${b * b} = ${c * c}.`, `c = √${c * c} = ${c} ${U}.`], { figure: figRight(a, b, `${a} ${U}`, `${b} ${U}`, "?") });
      }, () => {
        const [a, b, c] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [12, 16, 20]]), U = pick(["feet", "meters"]), ln = lnU(U);
        return Q(`A ${c}-${ONE[U]} ladder leans against a wall. Its bottom is ${a} ${U} from the wall. How high up the wall does the ladder reach?`, ln(b),
          [ln(c - a), ln(r2(Math.sqrt(c * c + a * a))), ln(c + a), ln(b + 1)], [`The wall, the ground, and the ladder make a right triangle. The ladder is the hypotenuse.`, `a² + b² = c²: ${a}² + b² = ${c}², so b² = ${c * c} − ${a * a} = ${b * b}.`, `b = √${b * b} = ${b} ${U}.`]);
      }, () => {
        const [s, ok] = pick([[[5, 12, 13], true], [[6, 8, 10], true], [[4, 5, 6], false], [[7, 8, 11], false], [[9, 12, 15], true], [[5, 6, 8], false], [[8, 15, 17], true], [[6, 7, 9], false]]);
        const ans = ok ? "Yes, because " + `${s[0]}² + ${s[1]}² = ${s[2]}²` : "No, because " + `${s[0]}² + ${s[1]}² ≠ ${s[2]}²`;
        return Q(`A triangle has sides of ${s[0]}, ${s[1]}, and ${s[2]} units. Is it a right triangle?`, ans, [],
          [`A triangle is a right triangle when the two shorter sides squared add up to the longest side squared.`, `${s[0]}² + ${s[1]}² = ${s[0] ** 2} + ${s[1] ** 2} = ${s[0] ** 2 + s[1] ** 2}, and ${s[2]}² = ${s[2] ** 2}.`, ok ? "They're equal, so it is a right triangle." : "They aren't equal, so it isn't a right triangle."],
          { fixed: [`Yes, because ${s[0]}² + ${s[1]}² = ${s[2]}²`, `No, because ${s[0]}² + ${s[1]}² ≠ ${s[2]}²`, `Yes, because ${s[0]} + ${s[1]} > ${s[2]}`, `No, because ${s[2]} is the longest side`] });
      }],
      [() => {
        let a, b, dx, dy; do { a = rand(-5, 5); b = rand(-5, 5); dx = pick([-1, 1]) * rand(1, 5); dy = pick([-1, 1]) * rand(1, 5); } while (Math.abs(a + dx) > 6 || Math.abs(b + dy) > 6);
        const dir = `${Math.abs(dx)} unit${Math.abs(dx) > 1 ? "s" : ""} ${dx > 0 ? "right" : "left"} and ${Math.abs(dy)} unit${Math.abs(dy) > 1 ? "s" : ""} ${dy > 0 ? "up" : "down"}`;
        return Q(`Point P ${pt(a, b)} is translated ${dir}. What are the coordinates of the new point?`, pt(a + dx, b + dy), [pt(a + dy, b + dx), pt(a - dx, b - dy), pt(a + dx, b - dy), pt(a - dx, b + dy)].filter((w, i, arr) => w !== pt(a + dx, b + dy) && arr.indexOf(w) === i),
          [`Left and right change x; up and down change y.`, `x: ${num(a)} ${dx > 0 ? "+" : "−"} ${Math.abs(dx)} = ${num(a + dx)}. y: ${num(b)} ${dy > 0 ? "+" : "−"} ${Math.abs(dy)} = ${num(b + dy)}.`, `The new point is ${pt(a + dx, b + dy)}.`],
          { figure: figGrid([{ x: a, y: b, label: "P" }]), fill: false });
      }, () => {
        let ab, de, bc; do { ab = rand(3, 10); de = ab * pick([1.5, 2, 2.5, 3, 0.5]); bc = rand(4, 14); } while (!Number.isInteger(de) || !Number.isInteger((bc * de) / ab * 2) || de === ab);
        const ef = (bc * de) / ab, [, U] = pick(UNITS), ln = lnU(U);
        return Q(`Triangle ABC is similar to triangle DEF. AB = ${ab} ${U}, BC = ${bc} ${U}, and DE = ${num(de)} ${U}. How long is EF?`, ln(ef), [ln(bc + de - ab), ln(r2((bc * ab) / de)), ln(bc * de), ln(ef + 1)].filter((w) => w !== ln(ef)),
          [`In similar triangles, matching sides have the same ratio.`, `Scale factor: DE ÷ AB = ${num(de)} ÷ ${ab} = ${num(de / ab)}.`, `EF = ${bc} × ${num(de / ab)} = ${num(ef)} ${U}.`]);
      }, () => {
        const w = 2 * rand(2, 6), l = rand(5, 14), [, U] = pick(UNITS), A = r4(l * w + (PI * (w / 2) ** 2) / 2);
        return Q(`A garden is a rectangle ${l} ${U} long and ${w} ${U} wide, with a semicircle on one ${w}-${ONE[U]} end. Use 3.14 for π. What is the total area?`, `${num(A)} square ${U}`,
          [`${num(r4(l * w + PI * (w / 2) ** 2))} square ${U}`, `${num(l * w)} square ${U}`, `${num(r4(l * w + (PI * w * w) / 2))} square ${U}`, `${num(r4(l * w + PI * (w / 2)))} square ${U}`],
          [`Rectangle: ${l} × ${w} = ${l * w}.`, `The semicircle's radius is half of ${w}: ${w / 2}. A whole circle would be 3.14 × ${w / 2} × ${w / 2} = ${num(r4(PI * (w / 2) ** 2))}, so the half is ${num(r4((PI * (w / 2) ** 2) / 2))}.`, `Total: ${l * w} + ${num(r4((PI * (w / 2) ** 2) / 2))} = ${num(A)} square ${U}.`]);
      }],
    ];

    /* ---------- Statistics & probability ---------- */
    G.data = [null,
      [() => {
        let d; do { d = Array.from({ length: rand(4, 6) }, () => rand(2, 25)); } while (sum(d) % d.length);
        const m = sum(d) / d.length, s = d.slice().sort((a, b) => a - b), med = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
        return Q(`${name()} scored ${d.join(", ")} points in ${d.length} games. What is the mean number of points?`, num(m), [num(sum(d)), num(med) === num(m) ? num(m + 2) : num(med), num(r2(sum(d) / (d.length - 1))), num(s[s.length - 1] - s[0])],
          [`Add the points: ${d.join(" + ")} = ${sum(d)}.`, `Divide by ${d.length} games: ${sum(d)} ÷ ${d.length} = ${m}.`]);
      }, () => {
        let c; do { c = Array.from({ length: 7 }, () => rand(0, 4)); } while (sum(c) % 2 === 0 || sum(c) < 7);
        const vals = c.flatMap((n, v) => Array(n).fill(v)), med = vals[(vals.length - 1) / 2];
        return Q(`The dot plot shows how many hours students spent on homework. What is the median?`, `${med} hours`, [`${c.indexOf(Math.max(...c))} hours`, `${num(r2(sum(vals) / vals.length))} hours`, `${med + 1} hours`, `3 hours`].filter((w, i, a) => w !== `${med} hours` && a.indexOf(w) === i),
          [`There are ${vals.length} dots, so the median is dot number ${(vals.length + 1) / 2} counting from the left.`, `Counting the dots in order lands on ${med}.`],
          { figure: figDot(c, "Hours of homework"), fill: false });
      }],
      [() => {
        const mn = rand(10, 30), q1 = mn + rand(3, 8), med = q1 + rand(2, 8), q3 = med + rand(2, 8), mx = q3 + rand(3, 10), lo = Math.floor(mn / 10) * 10, hi = Math.ceil(mx / 10) * 10;
        return Q(`The box plot shows the ages of people at a museum tour. What is the interquartile range (IQR)?`, num(q3 - q1), [num(mx - mn), num(med - q1), num(q3), num(q3 - med)].filter((w, i, a) => a.indexOf(w) === i && w !== num(q3 - q1)),
          [`The IQR is the length of the box: Q3 − Q1.`, `Q1 = ${q1} and Q3 = ${q3}.`, `${q3} − ${q1} = ${q3 - q1}.`], { figure: figBox([mn, q1, med, q3, mx], lo, hi, hi - lo > 50 ? 10 : 5, "Ages on the tour") });
      }, () => {
        const vals = [1, 2, 3, 4, 5], f = vals.map(() => rand(1, 9)), k = rand(1, 4), atl = sum(f.slice(k));
        return Q(`The table shows how many pets the students in a class have. How many students have at least ${vals[k]} pets?`, num(atl), [num(f[k]), num(sum(f)), num(sum(f) - atl), num(sum(f.slice(k + 1))) === num(atl) ? num(atl + 1) : num(sum(f.slice(k + 1)))],
          [`"At least ${vals[k]}" means ${vals[k]} or more.`, k === vals.length - 1 ? `Only the last column counts: ${atl} students.` : `Add those frequencies: ${f.slice(k).join(" + ")} = ${atl}.`],
          { figure: table([["Pets", ...vals.map(String)], ["Students", ...f.map(String)]]) });
      }],
      [() => {
        const T = pick([8, 10, 12, 20, 6]), r = rand(1, T - 1), col = pick(["red", "blue", "striped"]), P = R(T - r, T);
        return Q(`A bag has ${T} marbles. ${r} of them are ${col}. One marble is picked at random. What is the probability that it is NOT ${col}?`, Rs(P), [Rs(R(r, T)), Rs(R(T - r, r)), `1/${T}`, Rs(R(1, 2))].filter((w) => w !== Rs(P)),
          [`P(not ${col}) = 1 − P(${col}).`, `P(${col}) = ${r}/${T}, so P(not ${col}) = 1 − ${r}/${T} = ${T - r}/${T}${Rs(P) !== `${T - r}/${T}` ? ` = ${Rs(P)}` : ""}.`], { fill: false });
      }, () => {
        let n, k; do { n = pick([40, 50, 60, 80, 100, 120]); k = rand(4, n / 2); } while (gcd(k, n) === 1);
        const face = pick(["a 6", "a 1", "an even number", "heads"]), P = R(k, n);
        return Q(`${name()} did an experiment ${n} times and got ${face} ${k} times. What is the experimental probability of getting ${face}?`, Rs(P), [Rs(R(k, n - k)), Rs(R(1, 6)) === Rs(P) ? Rs(R(1, 2)) : Rs(R(1, 6)), Rs(R(n - k, n)), `${k}/100`].filter((w, i, a) => w !== Rs(P) && a.indexOf(w) === i),
          [`Experimental probability = times it happened ÷ total tries.`, `${k}/${n}${Rs(P) !== `${k}/${n}` ? ` = ${Rs(P)}` : ""}.`], { fill: false });
      }],
      [() => {
        const [a, A, b, B, x, y] = pick([[2, "flipping a coin", 6, "rolling a number cube", "heads", "an even number"], [2, "flipping a coin", 6, "rolling a number cube", "tails", "a number greater than 4"], [6, "rolling a number cube", 4, "spinning a spinner with 4 equal colors", "a 3", "blue"]]);
        const px = a === 2 ? R(1, 2) : R(1, 6), py = y === "an even number" ? R(1, 2) : y === "a number greater than 4" ? R(1, 3) : R(1, 4), P = Rmul(px, py);
        return Q(`What is the probability of getting ${x} when ${A} AND ${y} when ${B}?`, Rs(P), [Rs(Radd(px, py)), Rs(px), Rs(py), Rs(R(1, a * b))].filter((w, i, arr) => w !== Rs(P) && arr.indexOf(w) === i),
          [`The two events don't affect each other, so multiply their probabilities.`, `P(${x}) = ${Rs(px)} and P(${y}) = ${Rs(py)}.`, `${Rs(px)} × ${Rs(py)} = ${Rs(P)}.`], { fill: false });
      }, () => {
        const s = rand(3, 5), d = rand(2, 4), e = rand(2, 3), want = pick(["turkey", "ham", "veggie"]);
        return Q(`A lunch special has ${s} kinds of sandwiches (one is ${want}), ${d} drinks, and ${e} desserts. You choose one of each. How many different lunches include a ${want} sandwich?`, num(d * e), [num(s * d * e), num(d + e), num(1 + d + e), num(s * d)].filter((w) => w !== num(d * e)),
          [`The sandwich is already chosen: ${want}.`, `That leaves ${d} drinks × ${e} desserts.`, `${d} × ${e} = ${d * e} lunches.`]);
      }],
      [() => {
        let v, x, m; do { v = Array.from({ length: 3 }, () => rand(5, 30)); m = rand(10, 25); x = 4 * m - sum(v); } while (x < 1 || x > 40 || v.includes(x));
        return Q(`The mean of 4 numbers is ${m}. Three of the numbers are ${v.join(", ")}. What is the fourth number?`, num(x), [num(m), num(Math.round(sum(v) / 3)), num(3 * m - sum(v)) === num(x) || 3 * m - sum(v) < 0 ? num(x + 4) : num(3 * m - sum(v)), num(4 * m)],
          [`A mean of ${m} for 4 numbers means they add up to 4 × ${m} = ${4 * m}.`, `${v.join(" + ")} = ${sum(v)}.`, `The fourth number is ${4 * m} − ${sum(v)} = ${x}.`]);
      }, () => {
        let d; do { d = Array.from({ length: 6 }, () => rand(20, 40)); } while (new Set(d).size < 5);
        const big = rand(90, 150), list = shuffle([...d, big]);
        return Q(`House prices on a street (in thousands of dollars) are ${list.join(", ")}. Which measure best describes a typical price?`, "The median, because the outlier pulls the mean up", [],
          [`${big} is much bigger than the rest. It's an outlier.`, `An outlier pulls the mean toward it, but it barely moves the median.`, `So the median describes a typical price better here.`],
          { fixed: ["The median, because the outlier pulls the mean up", "The mean, because it uses every price", "The range, because it shows the spread", "The mean, because the outlier doesn't matter"] });
      }],
      [() => {
        const bins = ["0–9", "10–19", "20–29", "30–39"];
        let c; do { c = bins.map(() => rand(1, 10)); } while ((sum(c.slice(2)) * 100) % sum(c) || new Set(c).size < 3);
        const p = (sum(c.slice(2)) * 100) / sum(c);
        return Q(`The histogram shows how many minutes students spent reading. What percent of the students read for 20 minutes or more?`, `${p}%`,
          [`${sum(c.slice(2))}%`, `${100 - p}%`, `${num(r2((c[2] * 100) / sum(c)))}%`, `${num(r2((c[3] * 100) / sum(c)))}%`].filter((w, i, a) => w !== `${p}%` && a.indexOf(w) === i),
          [`Students with 20 or more minutes: ${c[2]} + ${c[3]} = ${sum(c.slice(2))}.`, `Total students: ${c.join(" + ")} = ${sum(c)}.`, `${sum(c.slice(2))} ÷ ${sum(c)} = ${num(p / 100)} = ${p}%.`],
          { figure: figHist(bins, c, "Minutes reading", "Minutes"), fill: false });
      }, () => {
        const mk = () => { const mn = rand(2, 8) * 5, q1 = mn + 5 * rand(1, 2), med = q1 + 5 * rand(1, 2), q3 = med + 5 * rand(1, 2), mx = q3 + 5 * rand(1, 3); return [mn, q1, med, q3, mx]; };
        let a, b; do { a = mk(); b = mk(); } while (a[4] - a[0] === b[4] - b[0]);
        const lo = Math.min(a[0], b[0]) - 5, hi = Math.max(a[4], b[4]) + 5, big = a[4] - a[0] > b[4] - b[0] ? "A" : "B";
        return Q(`The box plots show the heights, in inches, of plants in two gardens. How much greater is the range of Garden ${big} than the range of Garden ${big === "A" ? "B" : "A"}?`, `${Math.abs(a[4] - a[0] - (b[4] - b[0]))} inches`,
          [`${Math.abs(a[2] - b[2]) || 5} inches`, `${Math.max(a[4] - a[0], b[4] - b[0])} inches`, `${Math.abs(a[4] - b[4]) || 10} inches`, `${Math.abs((a[3] - a[1]) - (b[3] - b[1])) || 15} inches`].filter((w, i, arr) => arr.indexOf(w) === i),
          [`Range = maximum − minimum (the ends of the whiskers).`, `Garden A: ${a[4]} − ${a[0]} = ${a[4] - a[0]}. Garden B: ${b[4]} − ${b[0]} = ${b[4] - b[0]}.`, `Difference: ${Math.abs(a[4] - a[0] - (b[4] - b[0]))} inches.`],
          { figure: figBox2(a, b, ["Garden A", "Garden B"], Math.floor(lo / 5) * 5, Math.ceil(hi / 5) * 5, 5, "Plant heights (inches)") });
      }],
      [() => {
        let n, k, N; do { n = pick([40, 50, 60, 80, 100]); k = rand(5, n - 5); N = pick([300, 400, 500, 600, 800, 1000, 1200]); } while ((k * N) % n);
        const food = pick(["pizza", "tacos", "chicken", "pasta"]), est = (k * N) / n;
        return Q(`In a random sample of ${n} students, ${k} said ${food} is their favorite lunch. There are ${num(N)} students in the school. About how many students would you expect to pick ${food}?`, num(est),
          [num(k), num(N - est), num(Math.round(N / n)), num(est + k)], [`The sample suggests ${k}/${n} of the students pick ${food}.`, `${Rs(R(k, n))} × ${num(N)} = ${num(est)}.`]);
      }, () => {
        let M, d; do { M = rand(10, 25); d = Array.from({ length: 4 }, () => rand(-6, 6)); d.push(-sum(d)); } while (Math.abs(d[4]) > 8 || sum(d.map(Math.abs)) % 5 || new Set(d).size < 4);
        const v = d.map((x) => M + x), mad = sum(d.map(Math.abs)) / 5;
        return Q(`The data shows how many minutes 5 students took to get to school: ${v.join(", ")}. The mean is ${M}. What is the mean absolute deviation (MAD)?`, num(mad),
          [num(Math.max(...v) - Math.min(...v)), num(sum(d.map(Math.abs))), num(M), num(r2(sum(d.map(Math.abs)) / 4))],
          [`Find how far each value is from the mean ${M}: ${d.map(Math.abs).join(", ")}.`, `Add the distances: ${sum(d.map(Math.abs))}.`, `MAD = ${sum(d.map(Math.abs))} ÷ 5 = ${num(mad)}.`]);
      }, () => {
        let T, s, both; do { T = pick([40, 50, 60, 80]); s = rand(10, T - 10); both = rand(2, s - 2); } while ((both * 100) % s);
        return Q(`In a group of ${T} students, ${s} play a sport. Of those ${s}, ${both} also play an instrument. What percent of the students who play a sport also play an instrument?`, `${(both * 100) / s}%`,
          [`${num(r2((both * 100) / T))}%`, `${both}%`, `${num(r2((s * 100) / T))}%`, `${100 - (both * 100) / s}%`],
          [`Only look at the ${s} students who play a sport.`, `${both} ÷ ${s} = ${num(both / s)}.`, `${num(both / s)} = ${(both * 100) / s}%.`]);
      }],
    ];
    return G;
  }, [
    // Calculator on these Tier 2 kinds of question
    "facts:5:1", "facts:7:0",
    "fdp:1", "fdp:2:0", "fdp:3", "fdp:4", "fdp:5", "fdp:6", "fdp:7",
    "ratios:1:0", "ratios:2:1", "ratios:3:1", "ratios:4", "ratios:5:1", "ratios:6", "ratios:7",
    "equations:6:2", "equations:7:0",
    "geometry:1", "geometry:3", "geometry:4:0", "geometry:4:1", "geometry:6", "geometry:7:1", "geometry:7:2",
    "data:1:0", "data:3", "data:5:0", "data:6", "data:7",
  ]);
})(window.MML);
