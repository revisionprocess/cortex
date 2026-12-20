/* CORTEX — Category 02: Visual-Spatial Reasoning microgames.
 * All figures are procedurally generated polyominoes / grids / nets, and
 * every answer is verified by comparing canonical cell sets. */
(function () {
  'use strict';
  const C = window.CORTEX;
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  /* ---------- Polyomino toolkit ---------- */
  const P = (C.Poly = {
    norm(cells) {
      const mx = Math.min.apply(null, cells.map((c) => c[0]));
      const my = Math.min.apply(null, cells.map((c) => c[1]));
      return cells.map((c) => [c[0] - mx, c[1] - my]).sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    },
    key: (cells) => P.norm(cells).map((c) => c.join(',')).join(';'),
    rot: (cells) => P.norm(cells.map((c) => [-c[1], c[0]])), // 90° clockwise on screen
    mirrorX: (cells) => P.norm(cells.map((c) => [-c[0], c[1]])),
    mirrorY: (cells) => P.norm(cells.map((c) => [c[0], -c[1]])),
    /* 8 orientations: 0–3 rotations, 4–7 rotations of the mirror image. */
    orientations(cells) {
      const out = [];
      let c = P.norm(cells);
      for (let i = 0; i < 4; i++) { out.push(c); c = P.rot(c); }
      c = P.mirrorX(cells);
      for (let i = 0; i < 4; i++) { out.push(c); c = P.rot(c); }
      return out;
    },
    rotKey: (cells) => P.orientations(cells).slice(0, 4).map(P.key).sort()[0],
    freeKey: (cells) => P.orientations(cells).map(P.key).sort()[0],
    chiral: (cells) => P.rotKey(cells) !== P.rotKey(P.mirrorX(cells)),
    grow(rng, n, inBounds) {
      const cells = [[0, 0]];
      const has = new Set(['0,0']);
      let guard = 0;
      while (cells.length < n && guard++ < 500) {
        const c = rng.pick(cells);
        const d = rng.pick(DIRS);
        const nx = c[0] + d[0], ny = c[1] + d[1];
        if (has.has(nx + ',' + ny) || (inBounds && !inBounds(nx, ny))) continue;
        has.add(nx + ',' + ny);
        cells.push([nx, ny]);
      }
      return inBounds ? cells : P.norm(cells);
    },
    size(cells) {
      return [Math.max.apply(null, cells.map((c) => c[0])) + 1, Math.max.apply(null, cells.map((c) => c[1])) + 1];
    },
    /* Render a polyomino centred in a box (default 100×100). */
    svg(cells, box, extra) {
      box = box || 100;
      const n = P.norm(cells);
      const sz = P.size(n);
      const s = Math.min((box * 0.84) / Math.max(sz[0], sz[1]), box * 0.22);
      const ox = (box - sz[0] * s) / 2, oy = (box - sz[1] * s) / 2;
      let out = '';
      n.forEach((c) => { out += '<rect class="cell" x="' + (ox + c[0] * s).toFixed(2) + '" y="' + (oy + c[1] * s).toFixed(2) + '" width="' + s.toFixed(2) + '" height="' + s.toFixed(2) + '"/>'; });
      return C.svg(box, box, out + (extra || ''), 'poly');
    },
  });
  const opt = (cells) => ({ key: P.key(cells), html: P.svg(cells) });

  /* ---------- Shape Rotation ---------- */
  C.register({
    id: 'rotation', category: 'spatial', name: 'Shape Rotation',
    instruction: 'Which option is the same shape, only rotated?',
    generate(rng, L) {
      const n = C.byLevel([4, 4, 5, 5, 6, 6, 7, 7, 8, 8], L);
      const nOpt = L <= 2 ? 3 : 4;
      for (let tries = 0; tries < 60; tries++) {
        const shape = P.grow(rng, n);
        if (!P.chiral(shape)) continue;
        const ori = P.orientations(shape);
        const baseKey = P.key(ori[0]);
        const rots = [1, 2, 3].filter((i) => P.key(ori[i]) !== baseKey);
        if (!rots.length) continue;
        const ri = rng.pick(rots);
        const mirrors = [];
        rng.shuffle([4, 5, 6, 7]).forEach((i) => { if (!mirrors.some((m) => P.key(m) === P.key(ori[i]))) mirrors.push(ori[i]); });
        if (mirrors.length < nOpt - 1) continue;
        return C.choice(rng, opt(ori[ri]), mirrors.slice(0, nOpt - 1).map(opt), {
          prompt: '<div class="fig-main">' + P.svg(ori[0]) + '</div>',
          layout: 'tiles',
          explanation: 'The answer is the original turned ' + ri * 90 + '° clockwise. The other options are mirror images — no rotation can produce them.',
        });
      }
      throw new Error('rotation: no shape');
    },
  });

  /* ---------- Mirror Image ---------- */
  C.register({
    id: 'mirror', category: 'spatial', name: 'Mirror Image',
    instruction: 'Choose the reflection across the dashed line.',
    generate(rng, L) {
      const n = C.byLevel([4, 4, 5, 5, 5, 6, 6, 7, 7, 8], L);
      for (let tries = 0; tries < 60; tries++) {
        const shape = P.norm(P.grow(rng, n));
        if (!P.chiral(shape)) continue;
        const vertical = rng.chance(0.5);
        const correct = vertical ? P.mirrorX(shape) : P.mirrorY(shape);
        const ck = P.key(correct);
        const ori = P.orientations(shape);
        // Harder levels use the trickiest distractors: other mirror orientations.
        const pool = [];
        const add = (c) => { const k = P.key(c); if (k !== ck && !pool.some((p) => P.key(p) === k)) pool.push(c); };
        if (L >= 5) { rng.shuffle([4, 5, 6, 7]).forEach((i) => add(ori[i])); rng.shuffle([0, 1, 2, 3]).forEach((i) => add(ori[i])); }
        else { add(ori[0]); rng.shuffle([1, 2, 3, 4, 5, 6, 7]).forEach((i) => add(ori[i])); }
        if (pool.length < 3) continue;
        const sz = P.size(shape);
        const s = Math.min(84 / Math.max(sz[0], sz[1]), 22);
        const line = vertical
          ? '<line class="axis" x1="' + (50 + (sz[0] * s) / 2 + 6) + '" y1="4" x2="' + (50 + (sz[0] * s) / 2 + 6) + '" y2="96"/>'
          : '<line class="axis" x1="4" y1="' + (50 + (sz[1] * s) / 2 + 6) + '" x2="96" y2="' + (50 + (sz[1] * s) / 2 + 6) + '"/>';
        return C.choice(rng, opt(correct), pool.slice(0, 3).map(opt), {
          prompt: '<div class="fig-main">' + P.svg(shape, 100, line) + '</div>',
          layout: 'tiles',
          explanation: vertical
            ? 'A vertical mirror swaps left and right; top and bottom stay where they are.'
            : 'A horizontal mirror swaps top and bottom; left and right stay where they are.',
        });
      }
      throw new Error('mirror: no shape');
    },
  });

  /* ---------- Missing Piece ---------- */
  C.register({
    id: 'missing-piece', category: 'spatial', name: 'Missing Piece',
    instruction: 'Which piece fills the gap exactly? Pieces may be rotated, not flipped.',
    generate(rng, L) {
      const k = C.byLevel([4, 4, 4, 5, 5, 5, 6, 6, 6, 7], L);
      const W = L <= 3 ? 4 : 5, H = L <= 3 ? 4 : 5;
      for (let tries = 0; tries < 80; tries++) {
        const sx = rng.int(0, W - 1), sy = rng.int(0, H - 1);
        const hole = P.grow(rng, k, (x, y) => x + sx >= 0 && x + sx < W && y + sy >= 0 && y + sy < H).map((c) => [c[0] + sx, c[1] + sy]);
        if (hole.length !== k) continue;
        const holeSet = new Set(hole.map((c) => c.join(',')));
        const free = P.freeKey(hole);
        const distract = [];
        const keys = new Set([free]);
        for (let g = 0; g < 200 && distract.length < 3; g++) {
          const d = P.grow(rng, k);
          const fk = P.freeKey(d);
          if (keys.has(fk)) continue;
          keys.add(fk);
          distract.push(d);
        }
        if (distract.length < 3) continue;
        const rotate = L >= 4;
        const orient = (cells) => { let c = P.norm(cells); const r = rotate ? rng.int(0, 3) : 0; for (let i = 0; i < r; i++) c = P.rot(c); return c; };
        const cs = 84 / Math.max(W, H);
        const ox = (100 - W * cs) / 2, oy = (100 - H * cs) / 2;
        let board = '';
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const cls = holeSet.has(x + ',' + y) ? 'hole' : 'cell';
          board += '<rect class="' + cls + '" x="' + (ox + x * cs).toFixed(2) + '" y="' + (oy + y * cs).toFixed(2) + '" width="' + cs.toFixed(2) + '" height="' + cs.toFixed(2) + '"/>';
        }
        const mk = (c) => ({ key: P.freeKey(c), html: P.svg(c) });
        return C.choice(rng, mk(orient(hole)), distract.map((d) => mk(orient(d))), {
          prompt: '<div class="fig-main">' + C.svg(100, 100, board, 'poly board') + '</div>',
          layout: 'tiles',
          explanation: 'Only one piece has exactly the outline of the gap' + (rotate ? ' (after rotating it)' : '') + '. The others have a different shape.',
        });
      }
      throw new Error('missing piece');
    },
  });

  /* ---------- Spatial Navigation ---------- */
  const ARROW = { '1,0': '→', '-1,0': '←', '0,1': '↓', '0,-1': '↑' };
  C.register({
    id: 'navigation', category: 'spatial', name: 'Navigation',
    instruction: 'Follow the moves. Where does the marker end?',
    generate(rng, L) {
      const N = C.byLevel([4, 4, 5, 5, 5, 5, 6, 6, 6, 6], L);
      const relative = L >= 5;
      const nMoves = C.byLevel([3, 4, 5, 6, 4, 5, 6, 7, 8, 9], L);
      const inB = (x, y) => x >= 0 && y >= 0 && x < N && y < N;
      for (let tries = 0; tries < 50; tries++) {
        let x = rng.int(0, N - 1), y = rng.int(0, N - 1);
        const sx = x, sy = y;
        let dir = rng.int(0, 3); // 0 up,1 right,2 down,3 left
        const startDir = dir;
        const DV = [[0, -1], [1, 0], [0, 1], [-1, 0]];
        const moves = [];
        const path = [[x, y]];
        let fwd = 0;
        for (let m = 0; m < nMoves; m++) {
          if (!relative) {
            const opts = DIRS.filter((d) => inB(x + d[0], y + d[1]));
            const d = rng.pick(opts);
            x += d[0]; y += d[1];
            moves.push(ARROW[d.join(',')]);
          } else {
            const canFwd = inB(x + DV[dir][0], y + DV[dir][1]);
            const last = moves[moves.length - 1];
            if (canFwd && (rng.chance(0.55) || last === 'LEFT' || last === 'RIGHT')) {
              const steps = L >= 8 && inB(x + 2 * DV[dir][0], y + 2 * DV[dir][1]) && rng.chance(0.4) ? 2 : 1;
              x += DV[dir][0] * steps; y += DV[dir][1] * steps; fwd++;
              moves.push(steps === 2 ? 'FWD ×2' : 'FWD');
            } else {
              const turn = rng.chance(0.5) ? 'LEFT' : 'RIGHT';
              dir = (dir + (turn === 'LEFT' ? 3 : 1)) % 4;
              moves.push(turn);
            }
          }
          path.push([x, y]);
        }
        if (relative && fwd < 2) continue;
        if (x === sx && y === sy) continue;
        // Distractors: intermediate positions and neighbours of the answer.
        const key = (p) => p[0] + ',' + p[1];
        const cand = [];
        const add = (p) => { if (inB(p[0], p[1]) && key(p) !== key([x, y]) && key(p) !== key([sx, sy]) && !cand.some((c) => key(c) === key(p))) cand.push(p); };
        rng.shuffle(path.slice(1, -1)).forEach(add);
        rng.shuffle(DIRS).forEach((d) => add([x + d[0], y + d[1]]));
        rng.shuffle(DIRS).forEach((d) => add([x + 2 * d[0], y + 2 * d[1]]));
        if (cand.length < 3) continue;
        const cells = rng.shuffle([[x, y]].concat(rng.shuffle(cand.slice(0, 5)).slice(0, 3)));
        const ans = cells.findIndex((c) => key(c) === key([x, y]));
        const cs = 92 / N, o = 4;
        let g = '';
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) g += '<rect class="gcell" x="' + (o + i * cs) + '" y="' + (o + j * cs) + '" width="' + cs + '" height="' + cs + '"/>';
        cells.forEach((c, i) => { g += '<text class="glabel" x="' + (o + (c[0] + 0.5) * cs) + '" y="' + (o + (c[1] + 0.5) * cs) + '">' + 'ABCD'[i] + '</text>'; });
        g += relative
          ? C.glyph('arrow', o + (sx + 0.5) * cs, o + (sy + 0.5) * cs, cs * 0.7, { rot: startDir * 90 })
          : '<circle class="token" cx="' + (o + (sx + 0.5) * cs) + '" cy="' + (o + (sy + 0.5) * cs) + '" r="' + cs * 0.3 + '"/>';
        const chips = moves.map((m) => '<span class="chip">' + m + '</span>').join('');
        return {
          kind: 'choice', options: ['A', 'B', 'C', 'D'], optionKeys: ['A', 'B', 'C', 'D'], answer: ans, layout: 'row',
          prompt: '<div class="fig-main nav">' + C.svg(100, 100, g, 'grid') + '</div><div class="chips">' + chips + '</div>' +
            (relative ? '<div class="q-note">FWD moves the way the arrow faces. LEFT / RIGHT turn on the spot.</div>' : ''),
          explanation: 'Following all ' + moves.length + ' moves from the start ends on square ' + 'ABCD'[ans] + '.',
        };
      }
      throw new Error('navigation');
    },
  });

  /* ---------- Cube Folding ---------- */
  // Fold a net: returns the outward normal of each face, or null if invalid.
  const neg = (v) => [-v[0], -v[1], -v[2]];
  function fold(cells) {
    const idx = new Map(cells.map((c, i) => [c[0] + ',' + c[1], i]));
    const f = new Array(cells.length).fill(null);
    f[0] = { n: [0, 0, -1], r: [1, 0, 0], u: [0, 1, 0] };
    const q = [0];
    while (q.length) {
      const i = q.shift();
      const a = f[i];
      DIRS.forEach((d) => {
        const j = idx.get((cells[i][0] + d[0]) + ',' + (cells[i][1] + d[1]));
        if (j === undefined || f[j]) return;
        let o;
        if (d[0] === 1) o = { n: a.r, r: neg(a.n), u: a.u };
        else if (d[0] === -1) o = { n: neg(a.r), r: a.n, u: a.u };
        else if (d[1] === 1) o = { n: a.u, u: neg(a.n), r: a.r };
        else o = { n: neg(a.u), u: a.n, r: a.r };
        f[j] = o; q.push(j);
      });
    }
    if (f.some((x) => !x)) return null;
    const keys = f.map((x) => x.n.join(','));
    return new Set(keys).size === 6 ? keys : null;
  }
  C.foldNet = fold;
  // Enumerate all 11 cube nets once (connected 6-cell sets in a 5×4 box).
  let NETS = null;
  function nets() {
    if (NETS) return NETS;
    const all = [];
    for (let y = 0; y < 4; y++) for (let x = 0; x < 5; x++) all.push([x, y]);
    const seen = new Set();
    NETS = [];
    const pick = [];
    (function rec(start) {
      if (pick.length === 6) {
        const cells = pick.map((i) => all[i]);
        const nc = P.norm(cells);
        if (!fold(nc)) return;
        const fk = P.freeKey(nc);
        if (!seen.has(fk)) { seen.add(fk); NETS.push(nc); }
        return;
      }
      for (let i = start; i < all.length; i++) { pick.push(i); rec(i + 1); pick.pop(); }
    })(0);
    return NETS;
  }
  C.cubeNets = nets;
  const FACE_SHAPES = ['circle', 'triangle', 'square', 'star', 'plus', 'diamond'];
  const has4 = (cells) => {
    const s = new Set(cells.map((c) => c.join(',')));
    return cells.some((c) => [0, 1, 2, 3].every((k) => s.has((c[0] + k) + ',' + c[1])) || [0, 1, 2, 3].every((k) => s.has(c[0] + ',' + (c[1] + k))));
  };

  C.register({
    id: 'cube-net', category: 'spatial', name: 'Cube Folding',
    instruction: 'Fold the net into a cube in your mind.',
    generate(rng, L) {
      let pool = nets();
      if (L <= 2) pool = pool.filter((n) => P.freeKey(n) === P.freeKey([[1, 0], [0, 1], [1, 1], [2, 1], [3, 1], [1, 2]]));
      else if (L <= 6) pool = pool.filter(has4);
      let net = rng.pick(pool);
      const r = L <= 2 ? rng.pick([0, 1]) : rng.int(0, 7);
      net = P.orientations(net)[r];
      const normals = fold(net);
      const shapes = rng.shuffle(FACE_SHAPES);
      const opposite = (i) => normals.indexOf(neg(normals[i].split(',').map(Number)).join(','));
      const sz = P.size(net);
      const cs = Math.min(88 / sz[0], 88 / sz[1], 26);
      const ox = (100 - sz[0] * cs) / 2, oy = (100 - sz[1] * cs) / 2;
      const ref = rng.int(0, 5);
      const pairMode = L >= 7;
      let g = '';
      net.forEach((c, i) => {
        g += '<rect class="face' + (!pairMode && i === ref ? ' ref' : '') + '" x="' + (ox + c[0] * cs) + '" y="' + (oy + c[1] * cs) + '" width="' + cs + '" height="' + cs + '"/>';
        g += C.glyph(shapes[i], ox + (c[0] + 0.5) * cs, oy + (c[1] + 0.5) * cs, cs * 0.55);
      });
      const gl = (i) => C.svg(40, 40, C.glyph(shapes[i], 20, 20, 26), 'mini');
      if (!pairMode) {
        const opp = opposite(ref);
        const adj = rng.sample(C.range(6).filter((i) => i !== ref && i !== opp), 3);
        return C.choice(rng, { key: 'f' + opp, html: gl(opp) }, adj.map((i) => ({ key: 'f' + i, html: gl(i) })), {
          prompt: '<div class="fig-main">' + C.svg(100, 100, g, 'net') + '</div><div class="q-note">Which face ends up <b>opposite</b> the highlighted ' + C.SHAPE_NAMES[shapes[ref]] + '?</div>',
          layout: 'tiles',
          explanation: 'When folded, the ' + C.SHAPE_NAMES[shapes[ref]] + ' and the ' + C.SHAPE_NAMES[shapes[opp]] + ' never touch — they are on opposite sides. The other faces all share an edge with the ' + C.SHAPE_NAMES[shapes[ref]] + '.',
        });
      }
      const pairs = [];
      for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) pairs.push([i, j, opposite(i) === j]);
      const oppPair = rng.pick(pairs.filter((p) => p[2]));
      const adjPairs = rng.sample(pairs.filter((p) => !p[2]), 3);
      const ph = (p) => ({ key: p[0] + '-' + p[1], html: C.svg(80, 40, C.glyph(shapes[p[0]], 20, 20, 24) + C.glyph(shapes[p[1]], 60, 20, 24), 'pair') });
      return C.choice(rng, ph(oppPair), adjPairs.map(ph), {
        prompt: '<div class="fig-main">' + C.svg(100, 100, g, 'net') + '</div><div class="q-note">Which pair of faces end up <b>opposite</b> each other?</div>',
        layout: 'tiles',
        explanation: 'The ' + C.SHAPE_NAMES[shapes[oppPair[0]]] + ' and the ' + C.SHAPE_NAMES[shapes[oppPair[1]]] + ' fold onto opposite sides. Each other pair shares an edge.',
      });
    },
  });
})();
