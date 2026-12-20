/* CORTEX — lightweight SVG charts: radar + line. */
(function () {
  'use strict';
  const C = window.CORTEX;

  C.Charts = {
    /* scores: {catId: 0..200}; compare: optional second set drawn dashed */
    radar(scores, compare) {
      const cx = 150, cy = 140, R = 96;
      const cats = C.categories;
      const pt = (i, f) => {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / cats.length;
        return [cx + Math.cos(a) * R * f, cy + Math.sin(a) * R * f];
      };
      let g = '';
      [0.25, 0.5, 0.75, 1].forEach((f) => {
        g += '<polygon class="r-ring" points="' + cats.map((c, i) => pt(i, f).join(',')).join(' ') + '"/>';
      });
      cats.forEach((c, i) => { const p = pt(i, 1); g += '<line class="r-axis" x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '"/>'; });
      const shape = (sc, cls) => '<polygon class="' + cls + '" points="' + cats.map((c, i) => pt(i, Math.max(0.02, (sc[c.id] || 0) / 200)).join(',')).join(' ') + '"/>';
      if (compare) g += shape(compare, 'r-prev');
      g += shape(scores, 'r-area');
      cats.forEach((c, i) => {
        const p = pt(i, Math.max(0.02, (scores[c.id] || 0) / 200));
        g += '<circle class="r-dot" style="fill:var(--c-' + c.id + ')" cx="' + p[0] + '" cy="' + p[1] + '" r="5"/>';
        const l = pt(i, 1.24);
        const anchor = Math.abs(l[0] - cx) < 8 ? 'middle' : l[0] < cx ? 'end' : 'start';
        g += '<text class="r-label" text-anchor="' + anchor + '" x="' + l[0] + '" y="' + (l[1] + 4) + '">' + c.short.toUpperCase() +
          '<tspan class="r-val" x="' + l[0] + '" dy="14">' + (scores[c.id] || 0) + '</tspan></text>';
      });
      return C.svg(300, 290, g, 'radar', 'Radar chart of category scores');
    },

    /* values: numbers (null allowed); max: y max */
    line(values, opts) {
      opts = opts || {};
      const w = opts.w || 320, h = opts.h || 120, pad = 6;
      const max = opts.max || Math.max(1, ...values);
      const n = values.length;
      if (!n) return '<div class="empty">No sessions yet.</div>';
      const x = (i) => (n === 1 ? w / 2 : pad + (i * (w - 2 * pad)) / (n - 1));
      const y = (v) => h - pad - (v / max) * (h - 2 * pad);
      let g = '';
      [0.25, 0.5, 0.75].forEach((f) => { g += '<line class="l-grid" x1="0" x2="' + w + '" y1="' + y(max * f) + '" y2="' + y(max * f) + '"/>'; });
      const pts = values.map((v, i) => x(i) + ',' + y(v)).join(' ');
      g += '<polyline class="l-line" style="stroke:' + (opts.color || 'currentColor') + '" points="' + pts + '"/>';
      const best = Math.max(...values);
      values.forEach((v, i) => {
        if (n <= 30 || i === n - 1 || v === best) g += '<circle class="l-dot' + (v === best ? ' best' : '') + '" style="fill:' + (opts.color || 'currentColor') + '" cx="' + x(i) + '" cy="' + y(v) + '" r="' + (v === best ? 3.5 : 2.2) + '"/>';
      });
      return C.svg(w, h, g, 'line', opts.label || 'Score history');
    },
  };
})();
