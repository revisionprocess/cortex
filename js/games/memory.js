/* CORTEX — Category 04: Working Memory microgames.
 * Custom microgames implement mount(stage, challenge, api). Information is
 * always removed from the screen before the recall stage begins. */
(function () {
  'use strict';
  const C = window.CORTEX;

  function studyBar(ms) {
    return '<div class="study-bar" aria-hidden="true"><i style="--dur:' + ms + 'ms"></i></div>';
  }

  /* Numeric keypad with answer slots. Calls done(array) when full. */
  function keypad(stage, api, len, label, done) {
    const entered = [];
    stage.innerHTML =
      '<div class="recall-label">' + label + '</div>' +
      '<div class="slots">' + C.range(len).map(() => '<span class="slot"></span>').join('') + '</div>' +
      '<div class="keypad">' + [1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => '<button class="key" data-d="' + d + '">' + d + '</button>').join('') +
      '<button class="key key-del" data-d="del" aria-label="Delete">⌫</button><button class="key" data-d="0">0</button><span></span></div>';
    const slots = stage.querySelectorAll('.slot');
    let locked = false;
    const press = (d) => {
      if (locked) return;
      if (d === 'del') { if (entered.length) { entered.pop(); slots[entered.length].textContent = ''; slots[entered.length].classList.remove('on'); } return; }
      entered.push(+d);
      slots[entered.length - 1].textContent = d;
      slots[entered.length - 1].classList.add('on');
      api.tap();
      if (entered.length === len) { locked = true; done(entered.slice(), slots); }
    };
    stage.querySelectorAll('.key').forEach((k) => k.addEventListener('pointerdown', (e) => { e.preventDefault(); press(k.dataset.d); }));
    api.onKey((e) => {
      if (/^[0-9]$/.test(e.key)) press(e.key);
      else if (e.key === 'Backspace') press('del');
    });
    api.markStart();
  }

  function markSlots(slots, given, expected) {
    slots.forEach((s, i) => s.classList.add(given[i] === expected[i] ? 'ok' : 'bad'));
  }

  /* Present digits one at a time, then call next(). */
  function present(stage, api, seq, on, off, note, next) {
    stage.innerHTML = '<div class="recall-label">' + note + '</div><div class="flash-digit" aria-live="off"></div>' + studyBar(seq.length * (on + off));
    const el = stage.querySelector('.flash-digit');
    let i = 0;
    const show = () => {
      if (i >= seq.length) { next(); return; }
      el.textContent = seq[i];
      el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop');
      api.after(on, () => { el.textContent = ''; i++; api.after(off, show); });
    };
    api.after(250, show);
  }

  function digitSeq(rng, n, distinct) {
    const out = [];
    while (out.length < n) {
      const d = rng.int(0, 9);
      if (distinct ? out.includes(d) : out[out.length - 1] === d) continue;
      out.push(d);
    }
    return out;
  }
  const timing = (L) => ({ on: L <= 4 ? 750 : L <= 7 ? 650 : 560, off: 180 });

  /* ---------- Sequence Recall ---------- */
  C.register({
    id: 'digit-span', category: 'memory', name: 'Sequence Recall',
    instruction: 'Watch the digits, then type them in the same order.',
    generate(rng, L) {
      const seq = digitSeq(rng, C.byLevel([3, 4, 4, 5, 5, 6, 6, 7, 8, 9], L));
      return { kind: 'custom', seq, k: 10, explanation: 'The sequence was ' + seq.join(' ') + '.' };
    },
    mount(stage, ch, api) {
      const t = timing(ch.level);
      present(stage, api, ch.seq, t.on, t.off, 'Memorise', () => keypad(stage, api, ch.seq.length, 'Type them in order', (g, slots) => {
        markSlots(slots, g, ch.seq);
        api.submit(g.join('') === ch.seq.join(''), { given: g.join(' '), correct: ch.seq.join(' ') });
      }));
    },
  });

  /* ---------- Reverse Recall ---------- */
  C.register({
    id: 'reverse-span', category: 'memory', name: 'Reverse Recall',
    instruction: 'Watch the digits, then type them in REVERSE order.',
    generate(rng, L) {
      const seq = digitSeq(rng, C.byLevel([2, 3, 3, 4, 4, 5, 5, 6, 6, 7], L));
      const rev = seq.slice().reverse();
      return { kind: 'custom', seq, rev, k: 10, explanation: 'Shown: ' + seq.join(' ') + ' — reversed: ' + rev.join(' ') + '.' };
    },
    mount(stage, ch, api) {
      const t = timing(ch.level);
      present(stage, api, ch.seq, t.on, t.off, 'Memorise', () => keypad(stage, api, ch.seq.length, 'Type them <b>backwards</b>', (g, slots) => {
        markSlots(slots, g, ch.rev);
        api.submit(g.join('') === ch.rev.join(''), { given: g.join(' '), correct: ch.rev.join(' ') });
      }));
    },
  });

  /* ---------- Sorted Recall (sequence manipulation) ---------- */
  C.register({
    id: 'sorted-span', category: 'memory', name: 'Sort It',
    instruction: 'Remember the digits, then enter them sorted.',
    generate(rng, L) {
      const seq = digitSeq(rng, C.byLevel([3, 3, 4, 4, 5, 5, 5, 6, 6, 7], L), true);
      const desc = L >= 5 && rng.chance(0.5);
      const sorted = seq.slice().sort((a, b) => (desc ? b - a : a - b));
      return { kind: 'custom', seq, sorted, desc, late: L >= 7, k: 10, explanation: 'Shown: ' + seq.join(' ') + ' — sorted ' + (desc ? 'high → low' : 'low → high') + ': ' + sorted.join(' ') + '.' };
    },
    mount(stage, ch, api) {
      const t = timing(ch.level);
      const dir = ch.desc ? '<b>high → low</b>' : '<b>low → high</b>';
      present(stage, api, ch.seq, t.on, t.off, ch.late ? 'Memorise' : 'Memorise · then sort ' + dir, () => keypad(stage, api, ch.seq.length, 'Enter them ' + dir, (g, slots) => {
        markSlots(slots, g, ch.sorted);
        api.submit(g.join('') === ch.sorted.join(''), { given: g.join(' '), correct: ch.sorted.join(' ') });
      }));
    },
  });

  /* ---------- Grid Memory ---------- */
  C.register({
    id: 'grid-memory', category: 'memory', name: 'Grid Memory',
    instruction: 'Memorise the lit squares, then tap them all.',
    generate(rng, L) {
      const n = C.byLevel([3, 3, 4, 4, 4, 5, 5, 5, 6, 6], L);
      const count = C.byLevel([3, 4, 4, 5, 6, 6, 7, 8, 8, 9], L);
      const cells = rng.sample(C.range(n * n), count);
      return { kind: 'custom', n, cells, k: n * n - count + 1, study: 900 + count * 260 - L * 30, explanation: 'You needed to tap the ' + count + ' highlighted squares.' };
    },
    mount(stage, ch, api) {
      const n = ch.n;
      const set = new Set(ch.cells);
      const html = (cls) => '<div class="mgrid" style="--n:' + n + '">' + C.range(n * n).map((i) => '<button class="mg ' + (cls(i) || '') + '" data-i="' + i + '" aria-label="square ' + (i + 1) + '"></button>').join('') + '</div>';
      stage.innerHTML = '<div class="recall-label">Memorise</div>' + html((i) => (set.has(i) ? 'lit' : '')) + studyBar(ch.study);
      api.after(ch.study, () => {
        stage.innerHTML = '<div class="recall-label">Tap the ' + ch.cells.length + ' squares</div>' + html(() => '');
        api.markStart();
        const found = new Set();
        let done = false;
        const snapshot = () => C.svg(n * 10, n * 10, C.range(n * n).map((i) => '<rect class="' + (set.has(i) ? 'cell' : 'gcell') + '" x="' + (i % n) * 10 + '" y="' + Math.floor(i / n) * 10 + '" width="10" height="10"/>').join(''), 'poly');
        stage.querySelectorAll('.mg').forEach((b) => b.addEventListener('pointerdown', (e) => {
          e.preventDefault();
          if (done) return;
          const i = +b.dataset.i;
          if (found.has(i)) return;
          if (set.has(i)) {
            found.add(i); b.classList.add('lit'); api.tap();
            if (found.size === set.size) { done = true; api.submit(true, { given: 'All squares', correct: snapshot() }); }
          } else {
            done = true;
            b.classList.add('miss');
            stage.querySelectorAll('.mg').forEach((x) => { if (set.has(+x.dataset.i) && !found.has(+x.dataset.i)) x.classList.add('reveal'); });
            api.submit(false, { given: found.size + ' of ' + set.size + ' found before a wrong square', correct: snapshot() });
          }
        }));
      });
    },
  });

  /* ---------- Object Memory (choice with a study phase) ---------- */
  const OBJ_SHAPES = ['circle', 'square', 'triangle', 'star', 'diamond', 'plus', 'hexagon', 'arrow', 'ell'];
  C.register({
    id: 'object-memory', category: 'memory', name: 'Object Memory',
    instruction: 'Study the objects. They will disappear.',
    generate(rng, L) {
      const k = C.byLevel([3, 3, 4, 4, 5, 5, 6, 6, 7, 8], L);
      const fills = L >= 4 ? C.FILLS : ['solid'];
      const all = [];
      OBJ_SHAPES.forEach((s) => fills.forEach((f) => all.push({ s, f, key: s + '|' + f })));
      const pick = rng.sample(all, k);
      const pickKeys = new Set(pick.map((o) => o.key));
      const unseen = all.filter((o) => !pickKeys.has(o.key));
      // Similar foils at higher levels: same shape as a shown object, different fill.
      const similar = unseen.filter((o) => pick.some((p) => p.s === o.s));
      const foilPool = L >= 6 && similar.length >= 3 ? similar : unseen;
      const notMode = L >= 4 && rng.chance(0.5);
      const ic = (o) => ({ key: o.key, html: C.svg(40, 40, C.glyph(o.s, 20, 20, 28, { fill: o.f, rot: 0 }), 'mini') });
      const cols = Math.min(4, k);
      const rows = Math.ceil(k / cols);
      const study = C.svg(cols * 44, rows * 44, pick.map((o, i) => C.glyph(o.s, 22 + (i % cols) * 44, 22 + Math.floor(i / cols) * 44, 30, { fill: o.f })).join(''), 'study');
      const ms = 1300 + k * 450 - L * 40;
      let ch;
      if (notMode) {
        const foil = rng.pick(foilPool);
        ch = C.choice(rng, ic(foil), rng.sample(pick, 3).map(ic), { explanation: 'That object was not in the group you studied.' });
      } else {
        ch = C.choice(rng, ic(rng.pick(pick)), rng.sample(foilPool, 3).map(ic), { explanation: 'Only that object appeared in the group you studied.' });
      }
      return Object.assign(ch, {
        study: { html: '<div class="recall-label">Memorise</div><div class="fig-main wide">' + study + '</div>', ms },
        prompt: '<div class="q-ask">' + (notMode ? 'Which one was <b>NOT</b> shown?' : 'Which one did you see?') + '</div>',
        reviewPrompt: '<div class="fig-main wide">' + study + '</div><div class="q-ask">' + (notMode ? 'Which one was NOT shown?' : 'Which one did you see?') + '</div>',
        layout: 'tiles',
      });
    },
  });
})();
