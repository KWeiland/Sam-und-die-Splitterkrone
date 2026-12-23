/* Splitterkrone – Grundlagen: Namensraum, Zufall, Hex-Geometrie.
   Klassische Skripte statt ES-Module, damit index.html per Doppelklick läuft. */
(function (g) {
  'use strict';
  const AB = (g.AB = g.AB || {});

  /* Zufall: Zustand liegt in einem einfachen Objekt und ist damit speicherbar. */
  AB.mkRng = (seed) => ({ s: seed >>> 0 || 1 });
  AB.rnd = (r) => {
    r.s = (r.s + 0x6d2b79f5) >>> 0;
    let t = r.s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  AB.rint = (r, n) => Math.floor(AB.rnd(r) * n);
  AB.pick = (r, a) => a[AB.rint(r, a.length)];
  AB.shuffle = (r, a) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = AB.rint(r, i + 1);
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  AB.sample = (r, a, n) => AB.shuffle(r, a).slice(0, n);
  AB.weighted = (r, weights) => {
    const sum = weights.reduce((x, y) => x + y, 0);
    let x = AB.rnd(r) * sum;
    for (let i = 0; i < weights.length; i++) {
      x -= weights[i];
      if (x < 0) return i;
    }
    return weights.length - 1;
  };
  AB.clamp = (x, a, b) => (x < a ? a : x > b ? b : x);

  /* Kampffeld: 7 Spalten, 8 Reihen, Hexfelder mit versetzten ungeraden Reihen. */
  const COLS = (AB.COLS = 7), ROWS = (AB.ROWS = 8), N = (AB.CELLS = COLS * ROWS);
  AB.cell = (c, r) => r * COLS + c;
  const cube = (i) => {
    const r = Math.floor(i / COLS), c = i % COLS;
    const x = c - (r - (r & 1)) / 2;
    return [x, -x - r, r];
  };
  AB.DIST = [];
  AB.NEI = [];
  AB.PX = [];
  AB.PY = [];
  for (let a = 0; a < N; a++) {
    const A = cube(a), row = [];
    for (let b = 0; b < N; b++) {
      const B = cube(b);
      row.push(Math.max(Math.abs(A[0] - B[0]), Math.abs(A[1] - B[1]), Math.abs(A[2] - B[2])));
    }
    AB.DIST.push(row);
    AB.NEI.push(row.map((d, i) => (d === 1 ? i : -1)).filter((i) => i >= 0));
    const r = Math.floor(a / COLS), c = a % COLS;
    AB.PX.push(c + (r & 1 ? 0.5 : 0));
    AB.PY.push(r * 0.866);
  }
  /* Eigene Aufstellung (Reihe 0 = Front) in Kampffeld-Zellen übersetzen. */
  AB.toCell = (team, c, r) => (team === 0 ? AB.cell(c, r + 4) : AB.cell(6 - c, 3 - r));

  AB.COST_COL = ['', '#98a6a4', '#4fae74', '#4a90dc', '#b565d6', '#eab63e'];
  AB.mix = (a, b, k) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(a.substr(i, 2), 16) * (1 - k) + parseInt(b.substr(i, 2), 16) * k).toString(16).padStart(2, "0")).join("");
  AB.STAR_COL = ['', '#c08a5a', '#cfd8dc', '#ffd65a'];
})(typeof globalThis !== 'undefined' ? globalThis : window);
