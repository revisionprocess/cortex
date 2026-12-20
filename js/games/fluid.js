/* CORTEX — Category 03: Fluid Reasoning microgames. */
(function () {
  'use strict';
  const C = window.CORTEX;

  /* ---------- Number Sequences ---------- */
  const SEQ = [
    { min: 1, max: 3, gen(r) { const a = r.int(1, 20), d = r.int(2, 9); return { t: [0, 1, 2, 3, 4, 5].map((k) => a + k * d), rule: 'Add ' + d + ' each time.' }; } },
    { min: 1, max: 4, gen(r) { const d = r.int(3, 9), a = r.int(6 * d, 9 * d); return { t: [0, 1, 2, 3, 4, 5].map((k) => a - k * d), rule: 'Subtract ' + d + ' each time.' }; } },
    { min: 2, max: 5, gen(r) { const m = r.pick([2, 3]), a = r.int(1, m === 2 ? 5 : 3); return { t: [0, 1, 2, 3, 4, 5].map((k) => a * Math.pow(m, k)), rule: 'Multiply by ' + m + ' each time.' }; } },
    { min: 3, max: 7, gen(r) { const a = r.int(1, 15), d0 = r.int(1, 4), inc = r.int(1, 3); const t = [a]; for (let k = 0; k < 5; k++) t.push(t[k] + d0 + k * inc); return { t, rule: 'The amount added grows by ' + inc + ' each step (+' + d0 + ', +' + (d0 + inc) + ', +' + (d0 + 2 * inc) + ' …).' }; } },
    { min: 4, max: 8, gen(r) { const p = r.int(4, 9), q = r.int(1, p - 2), a = r.int(1, 15); const t = [a]; for (let k = 0; k < 5; k++) t.push(t[k] + (k % 2 ? -q : p)); return { t, rule: 'Alternate: add ' + p + ', then subtract ' + q + '.' }; } },
    { min: 4, max: 8, gen(r) { const s = r.int(1, 5), c = r.pick([0, 0, 1, -1, 2]); return { t: [0, 1, 2, 3, 4, 5].map((k) => (k + s) * (k + s) + c), rule: 'Square numbers' + (c ? (c > 0 ? ' plus ' + c : ' minus ' + -c) : '') + ' (' + s + '², ' + (s + 1) + '², …).' }; } },
    { min: 5, max: 10, gen(r) { const a = r.int(1, 4), c = r.pick([-1, 1, 2, 3]); const t = [a]; for (let k = 0; k < 5; k++) t.push(t[k] * 2 + c); if (t[1] <= t[0]) return null; return { t, rule: 'Double the number, then ' + (c > 0 ? 'add ' + c : 'subtract ' + -c) + '.' }; } },
    { min: 5, max: 10, gen(r) { const a = r.int(1, 6), b = r.int(a, a + 6); const t = [a, b]; for (let k = 0; k < 4; k++) t.push(t[k] + t[k + 1]); return { t, rule: 'Each number is the sum of the two before it.' }; } },
    { min: 6, max: 10, gen(r) { const a = r.int(1, 9), d = r.int(2, 6), b = r.int(20, 40), e = r.int(2, 5); const t = []; for (let k = 0; k < 7; k++) t.push(k % 2 ? b - ((k - 1) / 2) * e : a + (k / 2) * d); return { t, show: 6, rule: 'Two interleaved sequences: odd positions add ' + d + ', even positions subtract ' + e + '.' }; } },
    { min: 6, max: 10, gen(r) { const a = r.int(1, 5), p = r.int(1, 4); const t = [a]; for (let k = 0; k < 5; k++) t.push(k % 2 ? t[k] + p : t[k] * 2); return { t, rule: 'Alternate: multiply by 2, then add ' + p + '.' }; } },
    { min: 7, max: 10, gen(r) { const a = r.int(1, 20), d = r.int(1, 4); const t = [a]; for (let k = 0; k < 5; k++) t.push(t[k] + d * Math.pow(2, k)); return { t, rule: 'The amount added doubles each step (+' + d + ', +' + 2 * d + ', +' + 4 * d + ' …).' }; } },
    { min: 8, max: 10, gen(r) { const s = r.int(1, 4); return { t: [0, 1, 2, 3, 4, 5].map((k) => ((k + s) * (k + s + 1)) / 2), rule: 'Triangular numbers: add ' + (s + 1) + ', then ' + (s + 2) + ', then ' + (s + 3) + ' …' }; } },
    { min: 8, max: 10, gen(r) { const s = r.int(1, 3), c = r.pick([0, 1, -1]); return { t: [0, 1, 2, 3, 4, 5].map((k) => Math.pow(k + s, 3) + c), rule: 'Cube numbers' + (c ? (c > 0 ? ' plus 1' : ' minus 1') : '') + '.' }; } },
    { min: 9, max: 10, gen(r) { const a = r.int(2, 4), c = r.int(1, 3); const t = [a]; for (let k = 0; k < 5; k++) t.push(t[k] * 3 - c); return { t, rule: 'Multiply by 3, then subtract ' + c + '.' }; } },
    { min: 9, max: 10, gen(r) { const a = r.int(2, 9); const t = [a, a + 1]; for (let k = 0; k < 4; k++) t.push(t[k + 1] * 2 - t[k] + (k + 1)); return { t, rule: 'The differences increase by 1 each step: second-order pattern.' }; } },
  ];
  C.register({
    id: 'number-seq', category: 'fluid', name: 'Number Sequence',
    instruction: 'What comes next?',
    generate(rng, L) {
      const pool = SEQ.filter((s) => s.min <= L && s.max >= L);
      for (let tries = 0; tries < 40; tries++) {
        const s = rng.pick(pool).gen(rng);
        if (!s) continue;
        const show = s.show || 5;
        const t = s.t.slice(0, show + 1);
        const ans = t[show];
        if (Math.abs(ans) > 9999 || t.some((x) => !Number.isInteger(x))) continue;
        const shown = t.slice(0, show);
        const lastD = shown[show - 1] - shown[show - 2];
        const cand = [ans + 1, ans - 1, ans + 2, ans - 2, shown[show - 1] + lastD, ans + lastD, ans - lastD, ans + 10, ans - 10, Math.round(ans * 1.5)]
          .filter((x) => x !== ans && (ans < 0 || x >= 0));
        const uniq = Array.from(new Set(rng.shuffle(cand.slice(0, 7)).concat(cand)));
        if (uniq.length < 3) continue;
        return C.choice(rng, String(ans), uniq.slice(0, 3).map(String), {
          prompt: '<div class="q-seq">' + shown.map((x) => '<span>' + x + '</span>').join('') + '<span class="blank">?</span></div>',
          layout: 'grid',
          explanation: s.rule + ' The next number is ' + ans + '.',
        });
      }
      throw new Error('number seq');
    },
  });

  /* ---------- Shared figure attributes (for sequences + matrices) ---------- */
  const fkey = (f) => [f.shape, ((f.rot % 360) + 360) % 360, f.count, f.fill].join('|');
  function frameSvg(f, box) {
    box = box || 80;
    const lay = C.layout(f.count, box / 2, box / 2, box * 0.9);
    return C.svg(box, box, lay.pts.map((p) => C.glyph(f.shape, p[0], p[1], lay.size, { fill: f.fill, rot: f.rot })).join(''), 'frame');
  }
  const fopt = (f) => ({ key: fkey(f), html: frameSvg(f) });

  /* ---------- Visual Sequence ---------- */
  C.register({
    id: 'visual-seq', category: 'fluid', name: 'Visual Sequence',
    instruction: 'Which figure continues the pattern?',
    generate(rng, L) {
      const nRules = L <= 2 ? 1 : L <= 5 ? 2 : 3;
      const avail = ['rot', 'count', 'fill'].concat(L >= 3 ? ['shape'] : []);
      for (let tries = 0; tries < 40; tries++) {
        const rules = rng.sample(avail, nRules);
        const useRot = rules.includes('rot');
        const shapePool = useRot ? C.ROTATABLE : ['circle', 'square', 'star', 'diamond', 'hexagon', 'plus', 'triangle'];
        const shapeCycle = rng.sample(shapePool, L >= 7 ? 3 : 2);
        const fillCycle = rng.sample(C.FILLS, L >= 6 ? 3 : 2);
        const step = useRot ? (L < 4 ? rng.pick([90, -90]) : rng.pick([45, 90, -90, 135, -45])) : 0;
        const r0 = useRot ? rng.pick([0, 90, 180, 270]) : 0;
        const c0 = rules.includes('count') ? 1 : rng.int(1, 3);
        const shape0 = rng.pick(shapePool);
        const fill0 = rng.pick(C.FILLS);
        const frames = C.range(5).map((k) => ({
          shape: rules.includes('shape') ? shapeCycle[k % shapeCycle.length] : shape0,
          rot: useRot ? r0 + step * k : 0,
          count: rules.includes('count') ? c0 + k : c0,
          fill: rules.includes('fill') ? fillCycle[k % fillCycle.length] : fill0,
        }));
        const ans = frames[4];
        if (rules.includes('rot') && !C.ROTATABLE.includes(ans.shape)) continue;
        const muts = [];
        const push = (o) => { const f = Object.assign({}, ans, o); if (fkey(f) !== fkey(ans) && !muts.some((m) => fkey(m) === fkey(f))) muts.push(f); };
        rng.shuffle([
          () => useRot && push({ rot: ans.rot + step }), () => useRot && push({ rot: ans.rot - step }), () => useRot && push({ rot: ans.rot + 180 }),
          () => push({ count: ans.count > 1 ? ans.count - 1 : ans.count + 1 }), () => ans.count < 6 && push({ count: ans.count + 1 }),
          () => push({ fill: rng.pick(C.FILLS.filter((x) => x !== ans.fill)) }),
          () => push({ shape: rng.pick((useRot ? C.ROTATABLE : shapePool).filter((x) => x !== ans.shape)) }),
          () => push(frames[3]),
        ]).forEach((fn) => fn());
        if (muts.length < 3) continue;
        const ruleText = {
          rot: 'rotates ' + Math.abs(step) + '° ' + (step > 0 ? 'clockwise' : 'anticlockwise') + ' each step',
          count: 'gains one more copy each step',
          fill: 'cycles its fill style (' + fillCycle.join(' → ') + ')',
          shape: 'cycles its shape (' + shapeCycle.map((s) => C.SHAPE_NAMES[s]).join(' → ') + ')',
        };
        return C.choice(rng, fopt(ans), muts.slice(0, 3).map(fopt), {
          prompt: '<div class="q-strip">' + frames.slice(0, 4).map((f) => frameSvg(f)).join('') + '<div class="frame-q">?</div></div>',
          layout: 'tiles',
          explanation: 'The figure ' + rules.map((r) => ruleText[r]).join('; ') + '.',
        });
      }
      throw new Error('visual seq');
    },
  });

  /* ---------- Matrix Reasoning ---------- */
  C.register({
    id: 'matrix', category: 'fluid', name: 'Matrix',
    instruction: 'Complete the 3×3 grid.',
    generate(rng, L) {
      const spec = C.byLevel([[1, 0], [1, 0], [2, 0], [2, 0], [2, 1], [2, 1], [3, 1], [3, 1], [3, 2], [3, 2]], L);
      const attrs = rng.shuffle(['shape', 'count', 'fill']);
      const vals = {
        shape: rng.sample(['circle', 'square', 'triangle', 'star', 'diamond', 'plus', 'hexagon'], 3),
        count: rng.shuffle([1, 2, 3]),
        fill: rng.shuffle(C.FILLS.slice()),
      };
      const rule = {};
      attrs.forEach((a, i) => {
        if (i >= spec[0]) rule[a] = 'const';
        else if (i < spec[1]) rule[a] = 'latin' + rng.pick([1, 2]);
        else rule[a] = rng.pick(['row', 'col']);
      });
      const cell = (r, c) => {
        const o = { rot: 0 };
        attrs.forEach((a) => {
          const v = vals[a];
          o[a] = rule[a] === 'const' ? v[0] : rule[a] === 'row' ? v[r] : rule[a] === 'col' ? v[c] : v[(r * (rule[a] === 'latin1' ? 1 : 2) + c) % 3];
        });
        return o;
      };
      const ans = cell(2, 2);
      const nOpt = L >= 6 ? 6 : 4;
      const muts = [];
      const push = (o) => { const f = Object.assign({}, ans, o); if (fkey(f) !== fkey(ans) && !muts.some((m) => fkey(m) === fkey(f))) muts.push(f); };
      const alt = {
        shape: rng.shuffle(vals.shape.concat(rng.sample(['circle', 'square', 'triangle', 'star', 'diamond', 'plus', 'hexagon'], 2))),
        count: rng.shuffle([1, 2, 3, 4]),
        fill: rng.shuffle(C.FILLS.slice()),
      };
      rng.shuffle(attrs.reduce((acc, a) => acc.concat(alt[a].map((v) => ({ [a]: v }))), [])).forEach(push);
      // a few two-attribute changes for variety
      if (muts.length < nOpt - 1) throw new Error('matrix opts');
      let g = '';
      const cs = 33;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
        const x = 1 + c * cs, y = 1 + r * cs;
        g += '<rect class="mcell" x="' + x + '" y="' + y + '" width="' + cs + '" height="' + cs + '"/>';
        if (r === 2 && c === 2) { g += '<text class="mq" x="' + (x + cs / 2) + '" y="' + (y + cs / 2) + '">?</text>'; continue; }
        const f = cell(r, c);
        const lay = C.layout(f.count, x + cs / 2, y + cs / 2, cs * 0.92);
        lay.pts.forEach((p) => { g += C.glyph(f.shape, p[0], p[1], lay.size, { fill: f.fill }); });
      }
      const nm = { shape: 'shape', count: 'number of figures', fill: 'fill style' };
      const expl = attrs.filter((a) => rule[a] !== 'const').map((a) => {
        const rr = rule[a];
        return rr === 'row' ? 'the ' + nm[a] + ' stays the same along each row'
          : rr === 'col' ? 'the ' + nm[a] + ' stays the same down each column'
            : 'each row and column contains every ' + nm[a] + ' exactly once';
      });
      return C.choice(rng, fopt(ans), muts.slice(0, nOpt - 1).map(fopt), {
        prompt: '<div class="fig-main matrix">' + C.svg(101, 101, g, 'mat') + '</div>',
        layout: 'tiles',
        explanation: 'Rules: ' + expl.join('; ') + '. Everything else stays constant.',
      });
    },
  });

  /* ---------- Logical Deduction ---------- */
  const NAMES = ['Ava', 'Ben', 'Cleo', 'Dev', 'Eli', 'Faye', 'Gus', 'Hana', 'Ivo', 'Juno'];
  const REL = [
    ['taller', 'shorter', 'tallest', 'shortest'], ['older', 'younger', 'oldest', 'youngest'],
    ['faster', 'slower', 'fastest', 'slowest'], ['heavier', 'lighter', 'heaviest', 'lightest'],
  ];
  function perms(n) {
    const out = [];
    (function rec(a, rest) { if (!rest.length) { out.push(a); return; } rest.forEach((x, i) => rec(a.concat([x]), rest.slice(0, i).concat(rest.slice(i + 1)))); })([], C.range(n));
    return out;
  }
  C.register({
    id: 'logic', category: 'fluid', name: 'Deduction',
    instruction: 'Use the clues to work it out.',
    generate(rng, L) {
      const n = C.byLevel([3, 3, 3, 4, 4, 4, 4, 5, 5, 5], L);
      const rel = rng.pick(REL);
      const names = rng.sample(NAMES, n);
      const order = rng.shuffle(C.range(n)); // order[0] is the "most"
      const pos = {}; order.forEach((p, i) => { pos[p] = i; });
      const qType = L >= 6 && rng.chance(0.6) ? 'second' : rng.pick(['most', 'least']);
      const qPos = qType === 'most' ? 0 : qType === 'least' ? n - 1 : rng.pick([1, n - 2]);
      const target = order[qPos];
      const all = perms(n);
      const pairs = [];
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (pos[i] < pos[j]) pairs.push([i, j]); // i is "more" than j
      // Prefer adjacent-in-order clues at higher levels (requires chaining).
      const pool = rng.shuffle(pairs).sort((a, b) => (L >= 4 ? (pos[a[1]] - pos[a[0]]) - (pos[b[1]] - pos[b[0]]) : 0));
      const consistent = (clues) => all.filter((p) => { const ps = {}; p.forEach((x, i) => { ps[x] = i; }); return clues.every((c) => ps[c[0]] < ps[c[1]]); });
      const determined = (clues) => { const ok = consistent(clues); return ok.length && ok.every((p) => p[qPos] === target); };
      const clues = [];
      for (const c of pool) { if (determined(clues)) break; clues.push(c); }
      for (let i = clues.length - 1; i >= 0; i--) { const t = clues.slice(0, i).concat(clues.slice(i + 1)); if (determined(t)) clues.splice(i, 1); }
      const text = rng.shuffle(clues).map((c) => rng.chance(0.5)
        ? names[c[0]] + ' is ' + rel[0] + ' than ' + names[c[1]] + '.'
        : names[c[1]] + ' is ' + rel[1] + ' than ' + names[c[0]] + '.');
      const q = qType === 'most' ? 'Who is the ' + rel[2] + '?' : qType === 'least' ? 'Who is the ' + rel[3] + '?'
        : qPos === 1 ? 'Who is the second ' + rel[2] + '?' : 'Who is the second ' + rel[3] + '?';
      const others = rng.sample(C.range(n).filter((i) => i !== target), Math.min(3, n - 1)).map((i) => names[i]);
      const full = consistent(clues).length === 1;
      return C.choice(rng, names[target], others, {
        prompt: '<div class="q-clues">' + text.map((t) => '<p>' + t + '</p>').join('') + '</div><div class="q-ask">' + q + '</div>',
        layout: 'grid',
        explanation: full
          ? 'From the clues the order (' + rel[2] + ' first) is: ' + order.map((i) => names[i]).join(' › ') + '. So the answer is ' + names[target] + '.'
          : 'Every arrangement that fits the clues puts ' + names[target] + ' in that position (one such order: ' + order.map((i) => names[i]).join(' › ') + ').',
      });
    },
  });

  /* ---------- Balance Puzzle ---------- */
  const BAL_SHAPES = ['circle', 'square', 'triangle', 'star', 'diamond', 'hexagon'];
  function pan(items, x0, y) {
    // items: [shapeIndexList]; draw up to 6 glyphs on a pan centred at x0
    const n = items.length;
    const s = n > 4 ? 9 : 11;
    let out = '';
    items.forEach((sh, i) => { out += C.glyph(sh, x0 + (i - (n - 1) / 2) * (s + 2), y - s / 2 - 1, s); });
    return out + '<line class="pan" x1="' + (x0 - 32) + '" y1="' + y + '" x2="' + (x0 + 32) + '" y2="' + y + '"/>';
  }
  function scale(left, right) {
    const g = pan(left, 36, 26) + pan(right, 124, 26) +
      '<line class="beam" x1="36" y1="26" x2="124" y2="26"/><polygon class="fulcrum" points="80,27 72,40 88,40"/>';
    return C.svg(160, 42, g, 'scale');
  }
  C.register({
    id: 'balance', category: 'fluid', name: 'Balance',
    instruction: 'Use the scales to find the weight.',
    generate(rng, L) {
      const sh = rng.sample(BAL_SHAPES, 4);
      const unit = sh[0];
      for (let tries = 0; tries < 60; tries++) {
        const w = { [unit]: 1 };
        const eqs = [];
        const nEq = L <= 3 ? 1 : L <= 6 ? 2 : 3;
        const a = rng.int(2, L <= 3 ? 4 : 3);
        w[sh[1]] = a;
        eqs.push([[sh[1]], Array(a).fill(unit)]);
        if (nEq >= 2) {
          if (L >= 7 && rng.chance(0.6)) {
            const k = rng.int(1, 2);
            w[sh[2]] = a + k; eqs.push([[sh[2]], [sh[1]].concat(Array(k).fill(unit))]);
          } else {
            const b = 2; w[sh[2]] = a * b; eqs.push([[sh[2]], Array(b).fill(sh[1])]);
          }
        }
        if (nEq >= 3) {
          const extra = rng.chance(0.5) ? [sh[1]] : [unit, unit];
          w[sh[3]] = w[sh[2]] + extra.reduce((s, x) => s + w[x], 0);
          eqs.push([[sh[3]], [sh[2]].concat(extra)]);
        }
        const top = sh[nEq];
        let ask;
        if (L <= 2) ask = Array(rng.int(1, 2)).fill(top);
        else if (L <= 5) ask = rng.chance(0.5) ? [top, top] : [top, sh[nEq - 1] || unit];
        else ask = [top].concat(rng.chance(0.5) ? [sh[1]] : [unit]).concat(L >= 9 ? [sh[nEq - 1]] : []);
        const ans = ask.reduce((s, x) => s + w[x], 0);
        if (ans > 24 || ans < 2) continue;
        if (eqs.some((e) => e[1].length > 6)) continue;
        const cand = rng.shuffle([ans + 1, ans - 1, ans + 2, ans - 2, ans + a, ans - a].filter((x) => x > 0 && x !== ans));
        const d = Array.from(new Set(cand)).slice(0, 3);
        const askSvg = C.svg(16 * ask.length + 4, 20, ask.map((s, i) => C.glyph(s, 10 + i * 16, 10, 14)).join(''), 'ask');
        const unitSvg = C.svg(20, 20, C.glyph(unit, 10, 10, 14), 'ask');
        return C.choice(rng, String(ans), d.map(String), {
          prompt: '<div class="scales">' + eqs.map((e) => scale(e[0], e[1])).join('') + '</div>' +
            '<div class="q-ask">' + askSvg + '<span>balances how many</span>' + unitSvg + '?</div>',
          layout: 'grid',
          explanation: 'Weights in ' + C.SHAPE_NAMES[unit] + 's: ' + sh.slice(1, nEq + 1).map((s) => C.SHAPE_NAMES[s] + ' = ' + w[s]).join(', ') + '. Adding up the group gives ' + ans + '.',
        });
      }
      throw new Error('balance');
    },
  });
})();
