/* CORTEX generator validator — run with: node tests/validate.js
 * Generates thousands of challenges for every microgame at every level and
 * checks structural validity (unique options, valid answer index, etc.). */
'use strict';
const fs = require('fs');
const path = require('path');
global.window = global;
const root = path.join(__dirname, '..');
['js/core/util.js', 'js/core/engine.js', 'js/data/verbal-bank.js', 'js/games/verbal.js', 'js/games/spatial.js',
  'js/games/fluid.js', 'js/games/memory.js', 'js/games/speed.js'].forEach((f) => {
  // eslint-disable-next-line no-eval
  (0, eval)(fs.readFileSync(path.join(root, f), 'utf8'));
});
const C = global.CORTEX;
let failures = 0;
const fail = (m) => { failures++; if (failures < 40) console.error('FAIL', m); };

// Bank checks
const B = C.VerbalBank;
const seenWords = new Map();
B.categories.forEach((c) => c.words.forEach((w) => {
  const k = w.toLowerCase();
  if (seenWords.has(k)) fail('word in two categories: ' + w + ' (' + seenWords.get(k) + ', ' + c.name + ')');
  seenWords.set(k, c.name);
}));
B.analogies.forEach((a) => { if (new Set([a[3]].concat(a[4])).size !== 4) fail('analogy dup ' + a[0]); });
B.opposites.forEach((a) => { if (new Set([a[1]].concat(a[2])).size !== 4 || a[2].includes(a[0])) fail('opposite dup ' + a[0]); });
const defs = new Set(); B.vocab.forEach((v) => { if (defs.has(v[1])) fail('dup def ' + v[1]); defs.add(v[1]); });

// Cube nets
const nets = C.cubeNets();
if (nets.length !== 11) fail('expected 11 cube nets, got ' + nets.length);

console.log('Microgames:', C.games.length, C.categories.map((c) => c.id + '=' + C.gamesFor(c.id).length).join(' '));
const N = +(process.argv[2] || 300);
const t0 = Date.now();
C.games.forEach((g) => {
  for (let L = 1; L <= 10; L++) {
    const rng = C.RNG(C.hash(g.id + L));
    const state = {};
    let errors = 0;
    for (let i = 0; i < N; i++) {
      let ch;
      try { ch = g.generate(rng, L, state); } catch (e) { errors++; continue; }
      if (ch.kind === 'choice') {
        if (!Array.isArray(ch.options) || ch.options.length < 2) fail(g.id + ' L' + L + ' options');
        if (!(ch.answer >= 0 && ch.answer < ch.options.length)) fail(g.id + ' L' + L + ' answer idx');
        if (new Set(ch.options).size !== ch.options.length) fail(g.id + ' L' + L + ' duplicate option html');
        if (ch.optionKeys && new Set(ch.optionKeys).size !== ch.optionKeys.length) fail(g.id + ' L' + L + ' duplicate keys');
        if (!ch.prompt) fail(g.id + ' prompt');
        if (!ch.explanation) fail(g.id + ' explanation');
      } else if (ch.kind === 'custom') {
        if (typeof g.mount !== 'function') fail(g.id + ' custom without mount');
        if (!ch.k) fail(g.id + ' missing k');
        if (g.category === 'speed' && !ch.rt) fail(g.id + ' missing rt');
      } else fail(g.id + ' unknown kind');
    }
    if (errors / N > 0.02) fail(g.id + ' L' + L + ' generator failure rate ' + errors + '/' + N);
  }
});

// Deep checks on specific games
(function deep() {
  const rng = C.RNG(42);
  const P = C.Poly;
  const g = C.games.find((x) => x.id === 'logic');
  for (let i = 0; i < 300; i++) {
    const ch = g.generate(rng, 1 + (i % 10), {});
    if (!/Ava|Ben|Cleo|Dev|Eli|Faye|Gus|Hana|Ivo|Juno/.test(ch.options[ch.answer])) fail('logic answer');
  }
  // rotation: correct option must be a rotation of the prompt shape, distractors must not
  const chk = P.orientations([[0, 0], [1, 0], [2, 0], [2, 1]]);
  if (P.rotKey(chk[1]) !== P.rotKey(chk[0])) fail('rotKey');
  if (P.rotKey(chk[4]) === P.rotKey(chk[0])) fail('chiral');
  // Scoring sanity
  const S = C.Scoring;
  const perfect = Array(40).fill(0).map(() => ({ correct: true, level: 10, rt: 400, ref: { fast: 600, slow: 2000 }, k: 4 }));
  if (S.category('speed', perfect).score !== 200) fail('speed max != 200');
  const guess = Array(40).fill(0).map((_, i) => ({ correct: i % 4 === 0, level: 3, rt: 1000, k: 4 }));
  console.log('Random guessing (25% acc) verbal score:', S.category('verbal', guess).score);
  // Skips: cost less than a wrong answer, never count as errors for accuracy.
  [2, 4, 10, 36].forEach((k) => {
    const sk = S.answerPoints('verbal', { skipped: true, correct: false, level: 5, k });
    const wr = S.answerPoints('verbal', { correct: false, level: 5, k });
    if (!(sk < 0 && sk > wr)) fail('skip penalty not between 0 and wrong penalty for k=' + k);
  });
  const withSkip = S.category('verbal', [{ correct: true, level: 3, rt: 900, k: 4 }, { skipped: true, correct: false, level: 3, rt: 400, k: 4 }]);
  if (withSkip.accuracy !== 1 || withSkip.skipped !== 1 || withSkip.wrong !== 0) fail('skip accounting');
  const none = S.category('fluid', []);
  if (none.score !== 0) fail('empty score');
})();

console.log('Validated', C.games.length * 10 * N, 'challenges in', Date.now() - t0, 'ms');
if (failures) { console.error(failures + ' failure(s)'); process.exit(1); }
console.log('ALL CHECKS PASSED');
