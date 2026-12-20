/* CORTEX — core utilities, registry, seeded RNG and SVG glyph helpers.
 * Everything hangs off the global CORTEX namespace so the game runs from
 * plain <script> tags (works on GitHub Pages and from file://). */
(function () {
  'use strict';
  const C = (window.CORTEX = window.CORTEX || {});

  /* ---------- Config (rename the game here) ---------- */
  C.config = {
    title: 'CORTEX',
    tagline: 'Five minutes. Five abilities. One score.',
    categoryDuration: 60000, // ms of scored play per category
    practiceDuration: 120000,
    maxLevel: 10,
    version: '1.0.0',
  };
  // Developer override for quick testing: ?dur=8 sets 8-second categories.
  try {
    const q = new URLSearchParams(window.location.search);
    if (q.get('dur')) C.config.categoryDuration = Math.max(3, +q.get('dur')) * 1000;
  } catch (e) { /* not in a browser */ }

  /* ---------- Categories ---------- */
  C.categories = [
    { id: 'verbal', num: '01', name: 'Verbal Comprehension', short: 'Verbal',
      blurb: 'Words, meanings and the relationships between them.' },
    { id: 'spatial', num: '02', name: 'Visual-Spatial Reasoning', short: 'Spatial',
      blurb: 'Rotate, reflect, fold and navigate shapes in your mind.' },
    { id: 'fluid', num: '03', name: 'Fluid Reasoning', short: 'Fluid',
      blurb: 'Find the hidden rule. Patterns, sequences and logic.' },
    { id: 'memory', num: '04', name: 'Working Memory', short: 'Memory',
      blurb: 'Hold information in mind, then recall or rearrange it.' },
    { id: 'speed', num: '05', name: 'Processing Speed', short: 'Speed',
      blurb: 'Spot, compare and sort — fast and accurately.' },
  ];
  C.cat = (id) => C.categories.find((c) => c.id === id);

  /* ---------- Microgame registry ---------- */
  C.games = [];
  C.register = function (game) {
    ['id', 'category', 'name', 'instruction', 'generate'].forEach((k) => {
      if (!game[k]) throw new Error('Microgame missing "' + k + '": ' + (game.id || '?'));
    });
    if (C.games.some((g) => g.id === game.id)) throw new Error('Duplicate microgame id ' + game.id);
    C.games.push(game);
  };
  C.gamesFor = (cat) => C.games.filter((g) => g.category === cat);

  /* ---------- Hash + seeded RNG ---------- */
  C.hash = function (str) {
    let h = 2166136261 >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  };

  C.RNG = function (seed) {
    let a = seed >>> 0;
    const next = function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    const r = {
      next,
      int: (min, max) => min + Math.floor(next() * (max - min + 1)),
      pick: (arr) => arr[Math.floor(next() * arr.length)],
      chance: (p) => next() < p,
      sign: () => (next() < 0.5 ? -1 : 1),
      shuffle: (arr) => {
        const b = arr.slice();
        for (let i = b.length - 1; i > 0; i--) {
          const j = Math.floor(next() * (i + 1));
          const t = b[i]; b[i] = b[j]; b[j] = t;
        }
        return b;
      },
      sample: (arr, n) => r.shuffle(arr).slice(0, n),
      seed: () => Math.floor(next() * 4294967296) >>> 0,
    };
    return r;
  };

  /* ---------- Small helpers ---------- */
  C.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  C.clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  C.range = (n) => Array.from({ length: n }, (_, i) => i);
  C.byLevel = (arr, level) => arr[C.clamp(level, 1, arr.length) - 1];

  /* Build a multiple-choice challenge. Options are either plain strings
   * (rendered as escaped text) or {key, html} objects. Throws on duplicate
   * options so generators can retry; the engine catches and regenerates. */
  C.choice = function (rng, correct, distractors, extra) {
    const all = [correct].concat(distractors);
    const keyOf = (o) => (typeof o === 'object' ? o.key : String(o));
    const keys = all.map(keyOf);
    if (new Set(keys).size !== keys.length) throw new Error('Duplicate options');
    if (all.length < 2) throw new Error('Too few options');
    const order = rng.shuffle(C.range(all.length));
    const opts = order.map((i) => all[i]);
    return Object.assign({
      kind: 'choice',
      options: opts.map((o) => (typeof o === 'object' ? o.html : C.esc(o))),
      optionKeys: opts.map(keyOf),
      answer: order.indexOf(0),
    }, extra);
  };

  /* ---------- SVG glyphs ----------
   * Shapes are defined in a unit box (-1..1) and placed with a transform.
   * Fill styles: solid | outline | inner (outline with a small solid core). */
  function poly(pts) { return '<polygon points="' + pts.map((p) => p[0].toFixed(3) + ',' + p[1].toFixed(3)).join(' ') + '"/>'; }
  function regular(n, r, off) {
    return C.range(n).map((i) => {
      const a = off + (i * 2 * Math.PI) / n;
      return [Math.cos(a) * r, Math.sin(a) * r];
    });
  }
  const star = [];
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const r = i % 2 ? 0.42 : 0.95;
    star.push([Math.cos(a) * r, Math.sin(a) * r + 0.06]);
  }
  C.SHAPES = {
    circle: '<circle r="0.82"/>',
    square: '<rect x="-0.74" y="-0.74" width="1.48" height="1.48"/>',
    triangle: poly([[0, -0.9], [0.86, 0.72], [-0.86, 0.72]]),
    diamond: poly([[0, -0.96], [0.68, 0], [0, 0.96], [-0.68, 0]]),
    star: poly(star),
    plus: poly([[-0.3, -0.9], [0.3, -0.9], [0.3, -0.3], [0.9, -0.3], [0.9, 0.3], [0.3, 0.3], [0.3, 0.9], [-0.3, 0.9], [-0.3, 0.3], [-0.9, 0.3], [-0.9, -0.3], [-0.3, -0.3]]),
    hexagon: poly(regular(6, 0.88, 0)),
    arrow: poly([[0, -0.95], [0.72, -0.15], [0.26, -0.15], [0.26, 0.92], [-0.26, 0.92], [-0.26, -0.15], [-0.72, -0.15]]),
    ell: poly([[-0.62, -0.92], [-0.08, -0.92], [-0.08, 0.38], [0.7, 0.38], [0.7, 0.92], [-0.62, 0.92]]),
  };
  C.SHAPE_NAMES = { circle: 'circle', square: 'square', triangle: 'triangle', diamond: 'diamond', star: 'star', plus: 'cross', hexagon: 'hexagon', arrow: 'arrow', ell: 'L-shape' };
  C.ROTATABLE = ['arrow', 'ell', 'triangle'];
  C.FILLS = ['solid', 'outline', 'inner'];

  C.glyph = function (shape, cx, cy, size, opts) {
    opts = opts || {};
    const fill = opts.fill || 'solid';
    const rot = opts.rot || 0;
    const s = C.SHAPES[shape];
    const tf = 'translate(' + (+cx).toFixed(2) + ' ' + (+cy).toFixed(2) + ') rotate(' + rot + ') scale(' + (size / 2).toFixed(3) + ')';
    if (fill === 'inner') {
      return '<g transform="' + tf + '"><g class="gl gl-outline">' + s + '</g><g class="gl gl-solid" transform="scale(0.42)">' + s + '</g></g>';
    }
    return '<g class="gl gl-' + fill + '" transform="' + tf + '">' + s + '</g>';
  };

  C.svg = function (w, h, content, cls, label) {
    return '<svg class="fig ' + (cls || '') + '" viewBox="0 0 ' + w + ' ' + h + '" xmlns="http://www.w3.org/2000/svg"' +
      (label ? ' role="img" aria-label="' + C.esc(label) + '"' : ' aria-hidden="true"') + '>' + content + '</svg>';
  };

  /* Arrange `count` glyphs in a box (dice-like layouts). */
  C.layout = function (count, cx, cy, box) {
    const L = {
      1: [[0, 0]],
      2: [[-0.25, 0], [0.25, 0]],
      3: [[-0.27, 0.22], [0.27, 0.22], [0, -0.24]],
      4: [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]],
      5: [[-0.27, -0.27], [0.27, -0.27], [0, 0], [-0.27, 0.27], [0.27, 0.27]],
      6: [[-0.3, -0.22], [0, -0.22], [0.3, -0.22], [-0.3, 0.22], [0, 0.22], [0.3, 0.22]],
    }[count];
    const size = box * (count === 1 ? 0.62 : count <= 2 ? 0.38 : count <= 4 ? 0.34 : 0.26);
    return { pts: L.map((p) => [cx + p[0] * box, cy + p[1] * box]), size };
  };

  /* Local date key (YYYY-MM-DD) in the player's own timezone. */
  C.dayKey = function (d) {
    d = d || new Date();
    const p = (n) => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };
})();
