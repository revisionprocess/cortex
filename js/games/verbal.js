/* CORTEX — Category 01: Verbal Comprehension microgames. */
(function () {
  'use strict';
  const C = window.CORTEX;
  const B = C.VerbalBank;
  const tierFor = (L) => Math.ceil(L / 2); // levels 1–10 → tiers 1–5
  const b = (w) => '<b>' + C.esc(w) + '</b>';

  /* Pick an unused bank item closest to the wanted tier. */
  function pickItem(rng, list, tierIdx, tier, state, ns) {
    state.used = state.used || {};
    const used = (state.used[ns] = state.used[ns] || new Set());
    for (let d = 0; d <= 4; d++) {
      for (const t of d === 0 ? [tier] : [tier - d, tier + d]) {
        const pool = list.map((x, i) => i).filter((i) => list[i][tierIdx] === t && !used.has(i));
        if (pool.length) { const i = rng.pick(pool); used.add(i); return list[i]; }
      }
    }
    used.clear();
    return rng.pick(list.filter((x) => x[tierIdx] === tier));
  }

  C.register({
    id: 'analogies', category: 'verbal', name: 'Analogies',
    instruction: 'Complete the relationship.',
    generate(rng, L, state) {
      const a = pickItem(rng, B.analogies, 5, tierFor(L), state, 'an');
      return C.choice(rng, a[3], a[4], {
        prompt: '<div class="q-text">' + b(a[0]) + ' is to ' + b(a[1]) + '<br>as ' + b(a[2]) + ' is to <span class="blank">?</span></div>',
        layout: 'list',
        explanation: a[6],
      });
    },
  });

  C.register({
    id: 'opposites', category: 'verbal', name: 'Opposites',
    instruction: 'Choose the word that means the opposite.',
    generate(rng, L, state) {
      const o = pickItem(rng, B.opposites, 3, tierFor(L), state, 'op');
      return C.choice(rng, o[1], o[2], {
        prompt: '<div class="q-label">Opposite of</div><div class="q-word">' + C.esc(o[0]) + '</div>',
        layout: 'list',
        explanation: '"' + o[0] + '" and "' + o[1] + '" are antonyms. The other choices are similar in meaning or unrelated.',
      });
    },
  });

  C.register({
    id: 'vocabulary', category: 'verbal', name: 'Vocabulary',
    instruction: 'Choose the correct definition.',
    generate(rng, L, state) {
      const tier = tierFor(L);
      const v = pickItem(rng, B.vocab, 2, tier, state, 'vo');
      const pool = B.vocab.filter((x) => x !== v && x[3] !== v[3] && Math.abs(x[2] - tier) <= 1);
      const distract = rng.sample(pool, 3).map((x) => x[1]);
      return C.choice(rng, v[1], distract, {
        prompt: '<div class="q-label">Define</div><div class="q-word">' + C.esc(v[0]) + '</div>',
        layout: 'list',
        explanation: '"' + v[0] + '" means ' + v[1] + '.',
      });
    },
  });

  function compatible(a, b) {
    return a !== b && !(a.clash || []).includes(b.name) && !(b.clash || []).includes(a.name);
  }
  const maxTier = (L) => (L <= 2 ? 1 : L <= 5 ? 2 : 3);

  C.register({
    id: 'odd-word', category: 'verbal', name: 'Odd One Out',
    instruction: 'Which word does not belong?',
    generate(rng, L) {
      const cats = B.categories.filter((c) => c.tier <= maxTier(L));
      const base = rng.pick(cats);
      let others = cats.filter((c) => compatible(base, c));
      if (L >= 5) {
        const fam = others.filter((c) => c.family === base.family);
        if (fam.length) others = fam;
      } else {
        others = others.filter((c) => c.family !== base.family);
      }
      const oddCat = rng.pick(others);
      const n = L >= 7 ? 5 : 4;
      const group = rng.sample(base.words, n - 1);
      const odd = rng.pick(oddCat.words);
      return C.choice(rng, odd, group, {
        prompt: '<div class="q-label">Find the odd one out</div>',
        layout: 'list',
        explanation: group.join(', ') + ' are all ' + base.label + '. "' + odd + '" belongs to ' + oddCat.label + '.',
      });
    },
  });

  C.register({
    id: 'categorise', category: 'verbal', name: 'Categorise',
    instruction: 'What connects these words?',
    generate(rng, L) {
      const cats = B.categories.filter((c) => c.tier <= maxTier(L) + 1);
      const base = rng.pick(cats.filter((c) => c.tier <= maxTier(L)));
      let others = B.categories.filter((c) => compatible(base, c));
      const fam = others.filter((c) => c.family === base.family);
      let picks = L >= 5 ? rng.shuffle(fam) : [];
      picks = picks.concat(rng.shuffle(others.filter((c) => picks.indexOf(c) < 0))).slice(0, 3);
      const words = rng.sample(base.words, L >= 5 ? 3 : 4);
      return C.choice(rng, base.name, picks.map((c) => c.name), {
        prompt: '<div class="q-words">' + words.map((w) => '<span>' + C.esc(w) + '</span>').join('') + '</div>',
        layout: 'list',
        explanation: words.join(', ') + ' are all ' + base.label + '.',
      });
    },
  });
})();
