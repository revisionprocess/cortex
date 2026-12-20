/* CORTEX — Category 05: Processing Speed microgames.
 * Each challenge declares rt:{fast, slow} reference times (ms) that the
 * scoring system uses to reward quick, accurate responses. */
(function () {
  'use strict';
  const C = window.CORTEX;

  /* Generic tap-grid used by Odd Symbol and Number Search. */
  function tapGrid(stage, api, ch, cellsHtml, cols, onTap) {
    stage.innerHTML = (ch.head || '') + '<div class="tgrid" style="--n:' + cols + '">' + cellsHtml.map((h, i) => '<button class="tg" data-i="' + i + '">' + h + '</button>').join('') + '</div>';
    let done = false;
    stage.querySelectorAll('.tg').forEach((b) => b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (done) return;
      done = true;
      onTap(+b.dataset.i, b);
    }));
    api.markStart();
  }

  /* ---------- Odd Symbol ---------- */
  const PAIRS = [
    [['X', 'O'], ['A', 'V'], ['T', 'S'], ['H', 'K']],
    [['E', 'F'], ['C', 'G'], ['M', 'W'], ['3', '7']],
    [['O', 'Q'], ['P', 'R'], ['M', 'N'], ['6', '8'], ['V', 'Y']],
    [['b', 'd'], ['p', 'q'], ['6', '9'], ['u', 'n'], ['E', '3']],
  ];
  C.register({
    id: 'odd-symbol', category: 'speed', name: 'Odd Symbol',
    instruction: 'Tap the one that is different.',
    generate(rng, L) {
      const cols = C.byLevel([3, 3, 4, 4, 4, 5, 5, 5, 6, 6], L);
      const rows = C.byLevel([3, 3, 3, 4, 4, 4, 5, 5, 5, 6], L);
      const tier = C.byLevel([0, 0, 1, 1, 2, 2, 2, 3, 3, 3], L);
      const pair = rng.shuffle(rng.pick(PAIRS[tier]));
      const n = cols * rows;
      const odd = rng.int(0, n - 1);
      return { kind: 'custom', cols, n, odd, pair, k: n, rt: { fast: 500 + n * 22, slow: 2200 + n * 70 },
        explanation: 'The odd symbol was "' + pair[1] + '" among "' + pair[0] + '"s.' };
    },
    mount(stage, ch, api) {
      const cells = C.range(ch.n).map((i) => '<span class="sym">' + C.esc(i === ch.odd ? ch.pair[1] : ch.pair[0]) + '</span>');
      tapGrid(stage, api, ch, cells, ch.cols, (i, b) => {
        const ok = i === ch.odd;
        if (!ok) stage.querySelectorAll('.tg')[ch.odd].classList.add('reveal');
        api.submit(ok, { given: '"' + ch.pair[0] + '"', correct: '"' + ch.pair[1] + '"' });
      });
    },
  });

  /* ---------- Number Search ---------- */
  C.register({
    id: 'number-search', category: 'speed', name: 'Number Search',
    instruction: 'Find the target number.',
    generate(rng, L) {
      const cols = C.byLevel([3, 3, 4, 4, 4, 4, 5, 5, 5, 5], L);
      const rows = C.byLevel([3, 4, 3, 4, 4, 5, 4, 5, 5, 6], L);
      const digits = C.byLevel([2, 2, 2, 3, 3, 3, 3, 4, 4, 4], L);
      const n = cols * rows;
      const rnd = () => String(rng.int(Math.pow(10, digits - 1), Math.pow(10, digits) - 1));
      const target = rnd();
      const similar = () => {
        // permute or change one digit of the target
        const t = target.split('');
        if (rng.chance(0.5)) { const i = rng.int(0, t.length - 2); const x = t[i]; t[i] = t[i + 1]; t[i + 1] = x; }
        else t[rng.int(0, t.length - 1)] = String(rng.int(0, 9));
        return t[0] === '0' ? rnd() : t.join('');
      };
      const simShare = L <= 2 ? 0.1 : L <= 5 ? 0.4 : 0.7;
      const nums = [];
      while (nums.length < n - 1) {
        const v = rng.chance(simShare) ? similar() : rnd();
        if (v !== target) nums.push(v);
      }
      const pos = rng.int(0, n - 1);
      nums.splice(pos, 0, target);
      return { kind: 'custom', cols, nums, pos, target, k: n, rt: { fast: 600 + n * 30, slow: 2800 + n * 90 },
        head: '<div class="target">Find <b>' + target + '</b></div>',
        explanation: target + ' was in row ' + (Math.floor(pos / cols) + 1) + ', column ' + ((pos % cols) + 1) + '.' };
    },
    mount(stage, ch, api) {
      tapGrid(stage, api, ch, ch.nums.map((x) => '<span class="num">' + x + '</span>'), ch.cols, (i) => {
        const ok = i === ch.pos;
        if (!ok) stage.querySelectorAll('.tg')[ch.pos].classList.add('reveal');
        api.submit(ok, { given: ch.nums[i], correct: ch.target });
      });
    },
  });

  /* Two-button response (used by Compare and Sort). */
  function twoButtons(stage, api, head, left, right, onPick) {
    stage.innerHTML = head + '<div class="two">' +
      '<button class="big-btn" data-v="0"><span class="kbd">←</span>' + left + '</button>' +
      '<button class="big-btn" data-v="1">' + right + '<span class="kbd">→</span></button></div>';
    let done = false;
    const pick = (v) => { if (done) return; done = true; const b = stage.querySelectorAll('.big-btn')[v]; onPick(v, b); };
    stage.querySelectorAll('.big-btn').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); pick(+b.dataset.v); }));
    api.onKey((e) => { if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') pick(0); else if (e.key === 'ArrowRight' || e.key === 'l' || e.key === 'L') pick(1); });
    api.markStart();
  }

  /* ---------- Rapid Comparison ---------- */
  const LOOKALIKE = { b: 'd', d: 'b', p: 'q', q: 'p', E: 'F', F: 'E', O: 'Q', Q: 'O', M: 'N', N: 'M', '6': '9', '9': '6', '3': '8', '8': '3', C: 'G', G: 'C', P: 'R', R: 'P', V: 'Y', Y: 'V', u: 'n', n: 'u', '5': '6' };
  C.register({
    id: 'compare', category: 'speed', name: 'Rapid Compare',
    instruction: 'Are the two rows exactly the same?',
    generate(rng, L) {
      const len = C.byLevel([3, 4, 4, 5, 5, 6, 6, 7, 8, 9], L);
      const alpha = L <= 3 ? 'ACEHKLMNPRTWXZ'.split('') : L <= 6 ? 'ACEGHKMNPRTVXY3456789'.split('') : 'bdpqunEFOQMN6935CG'.split('');
      const a = C.range(len).map(() => rng.pick(alpha));
      const same = rng.chance(0.5);
      const b = a.slice();
      if (!same) {
        const i = rng.int(0, len - 1);
        const alt = L >= 4 && LOOKALIKE[a[i]] ? LOOKALIKE[a[i]] : rng.pick(alpha.filter((x) => x !== a[i]));
        b[i] = alt;
      }
      return { kind: 'custom', a: a.join(''), b: b.join(''), same, k: 2, rt: { fast: 600 + len * 70, slow: 2200 + len * 260 },
        explanation: same ? 'Both rows were identical: ' + a.join('') : 'The rows differ: ' + a.join('') + ' vs ' + b.join('') + '.' };
    },
    mount(stage, ch, api) {
      twoButtons(stage, api, '<div class="cmp"><div class="cmp-row">' + C.esc(ch.a) + '</div><div class="cmp-row">' + C.esc(ch.b) + '</div></div>',
        'SAME', 'DIFFERENT', (v) => {
          const ok = (v === 0) === ch.same;
          api.submit(ok, { given: v === 0 ? 'Same' : 'Different', correct: ch.same ? 'Same' : 'Different' });
        });
    },
  });

  /* ---------- Symbol Coding ---------- */
  const CODE_SHAPES = ['circle', 'square', 'triangle', 'star', 'diamond', 'plus', 'hexagon', 'arrow', 'ell'];
  C.register({
    id: 'symbol-code', category: 'speed', name: 'Symbol Code',
    instruction: 'Use the key: tap the number that matches the symbol.',
    generate(rng, L, state) {
      const k = C.byLevel([3, 4, 4, 5, 5, 6, 6, 7, 8, 9], L);
      // The key stays the same while the level is unchanged, like a real coding test.
      if (!state.key || state.key.length !== k) state.key = rng.sample(CODE_SHAPES, k);
      let idx;
      do { idx = rng.int(0, k - 1); } while (idx === state.last && k > 1);
      state.last = idx;
      return { kind: 'custom', key: state.key.slice(), idx, k, rt: { fast: 650 + k * 40, slow: 2400 + k * 150 },
        explanation: 'In the key, the ' + C.SHAPE_NAMES[state.key[idx]] + ' was number ' + (idx + 1) + '.' };
    },
    mount(stage, ch, api) {
      const key = '<div class="codekey">' + ch.key.map((s, i) => '<div class="ck">' + C.svg(30, 30, C.glyph(s, 15, 15, 20), 'mini') + '<b>' + (i + 1) + '</b></div>').join('') + '</div>';
      const target = '<div class="code-target">' + C.svg(60, 60, C.glyph(ch.key[ch.idx], 30, 30, 44), 'big') + '</div>';
      stage.innerHTML = key + target + '<div class="codepad" style="--n:' + Math.min(ch.k, 5) + '">' + ch.key.map((s, i) => '<button class="key" data-d="' + (i + 1) + '">' + (i + 1) + '</button>').join('') + '</div>';
      let done = false;
      const pick = (d) => {
        if (done || d < 1 || d > ch.k) return; done = true;
        const ok = d === ch.idx + 1;
        if (!ok) stage.querySelectorAll('.codepad .key')[ch.idx].classList.add('reveal');
        api.submit(ok, { given: String(d), correct: String(ch.idx + 1) });
      };
      stage.querySelectorAll('.codepad .key').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); pick(+b.dataset.d); }));
      api.onKey((e) => { if (/^[1-9]$/.test(e.key)) pick(+e.key); });
      api.markStart();
    },
  });

  /* ---------- Visual Sorting (with task switching at higher levels) ---------- */
  C.register({
    id: 'sort', category: 'speed', name: 'Quick Sort',
    instruction: 'Sort the number by the rule shown.',
    generate(rng, L) {
      const n = rng.pick([1, 2, 3, 4, 6, 7, 8, 9]);
      let mode;
      if (L <= 3) mode = 'parity';
      else if (L <= 6) mode = rng.pick(['parity', 'size']);
      else mode = 'switch';
      const cue = mode === 'switch' ? rng.pick(['parity', 'size']) : mode;
      const left = cue === 'parity' ? n % 2 === 0 : n > 5;
      return { kind: 'custom', n, mode, cue, left, k: 2, rt: { fast: 550, slow: mode === 'switch' ? 2400 : 1900 },
        explanation: cue === 'parity'
          ? n + ' is ' + (n % 2 === 0 ? 'even' : 'odd') + ', so it goes ' + (left ? 'left' : 'right') + '.'
          : n + ' is ' + (n > 5 ? 'more' : 'less') + ' than 5, so it goes ' + (left ? 'left' : 'right') + '.' };
    },
    mount(stage, ch, api) {
      let head, L, R;
      if (ch.mode === 'switch') {
        head = '<div class="sort-legend"><span><i class="cue-sq"></i> square: EVEN / ODD</span><span><i class="cue-ci"></i> circle: &gt;5 / &lt;5</span></div>' +
          '<div class="sort-item ' + (ch.cue === 'parity' ? 'cue-square' : 'cue-circle') + '">' + ch.n + '</div>';
        L = 'EVEN · &gt;5'; R = 'ODD · &lt;5';
      } else {
        head = '<div class="sort-rule">' + (ch.cue === 'parity' ? 'Even or odd?' : 'More or less than 5?') + '</div><div class="sort-item">' + ch.n + '</div>';
        L = ch.cue === 'parity' ? 'EVEN' : '&gt; 5'; R = ch.cue === 'parity' ? 'ODD' : '&lt; 5';
      }
      twoButtons(stage, api, head, L, R, (v) => {
        const ok = (v === 0) === ch.left;
        api.submit(ok, { given: v === 0 ? 'Left' : 'Right', correct: ch.left ? 'Left' : 'Right' });
      });
    },
  });
})();
