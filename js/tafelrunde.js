/* Heldenhalle: Hier sitzen die freigespielten Kommandanten an zwei Tafeln. Antippen wählt den Kommandanten für die nächste Partie.
   Talente, Relikte und Ausrüstung öffnen die Fenster aus halle.js und gear-ui.js. */
(function (AB) {
  'use strict';
  const A = AB.Art, X = A.kit, { P, C, L, Q2, glow, at, two, starP } = X, { CMDS } = AB, icon = A.icon;
  /* Bühne 1000 x 480: hintere Reihe mit fünf, vordere mit sechs Plätzen. [Mitte, Tischkante, Größe] */
  const BW = 1000, BH = 480, HINTEN = [180, 340, 500, 660, 820].map((x) => [x, 196, 1.3]), VORN = [100, 260, 420, 580, 740, 900].map((x) => [x, 408, 1.72]);
  const SITZ = { sam: VORN[2], brannt: VORN[3], aurelia: VORN[1], orin: VORN[4], sylva: VORN[0], tikka: VORN[5], nyx: HINTEN[2], voss: HINTEN[1], kaela: HINTEN[3], morrgat: HINTEN[0], maris: HINTEN[4] };
  const R = (a, b, c, d, col, w) => P([[a, b], [c, b], [c, d], [a, d]], col, w);

  const raum = () => {
    const w = 900, r = AB.mkRng(12); R(-w, -200, w, 260, '#4a2f2c', 0);
    for (let x = -w; x < w; x += 46) { R(x, -200, x + 46, 250, ['#563632', '#4c302e', '#5e3c34'][AB.rint(r, 3)], 1.4); if (AB.rnd(r) < 0.5) L(x + 14 + AB.rnd(r) * 18, -120 + AB.rnd(r) * 60, x + 16 + AB.rnd(r) * 14, 40 + AB.rnd(r) * 120, '#2e1c20', 1.6); }
    /* Fenster mit Winternacht, dazwischen Banner */
    [-420, -260, 260, 420].forEach((x) => { P([[x - 34, 74], [x - 34, -30], [x - 30, -76, x, -84], [x + 30, -76, x + 34, -30], [x + 34, 74]], '#7a4f38'); P([[x - 25, 66], [x - 25, -28], [x - 22, -66, x, -72], [x + 22, -66, x + 25, -28], [x + 25, 66]], '#1b3070', 1.4); P([[x - 25, 66], [x - 25, 40], [x, 26, x + 25, 44], [x + 25, 66]], '#e6f0ff', 0); L(x, -72, x, 66, '#7a4f38', 4); L(x - 25, -8, x + 25, -8, '#7a4f38', 4); for (let i = 0; i < 9; i++) C(x - 20 + AB.rnd(r) * 40, -50 + AB.rnd(r) * 80, 1.4, '#fff', 0); });
    [[-340, '#b8322a'], [-176, '#2f5aa8'], [176, '#2f8f6a'], [340, '#7a4fc0']].forEach(([x, c], i) => { L(x - 34, -92, x + 34, -92, '#d9a441', 5); P([[x - 28, -90], [x + 28, -90], [x + 28, 56], [x, 34], [x - 28, 56]], c); at(x, -26, 1, () => (i % 2 ? starP(0, 0, 17, '#ffc53a') : P([[-17, 12], [-19, -10], [-8, 0], [0, -17], [8, 0], [19, -10], [17, 12]], '#ffc53a'))); });
    /* Kamin in der Mitte */
    P([[-96, 230], [-96, -60], [-70, -92], [70, -92], [96, -60], [96, 230]], '#5c5470'); P([[-110, -52], [110, -52], [110, -34], [-110, -34]], '#8b7f98'); P([[-62, 230], [-62, 26], [-50, -14, 0, -16], [50, -14, 62, 26], [62, 230]], '#1c0f18');
    [[-34, 74], [0, 104], [32, 80]].forEach(([x, h]) => { P([[x - 22, 150], [x - 26, 150 - h * 0.6, x - 4, 150 - h], [x + 8, 150 - h * 0.6, x + 16, 150 - h * 0.75], [x + 28, 130, 22 + x, 150]], '#ff6a1e'); P([[x - 11, 150], [x - 13, 150 - h * 0.4, x + 1, 150 - h * 0.6], [x + 13, 150 - h * 0.35, x + 11, 150]], '#ffd45a', 0); }); glow(0, 90, 190, '#ff8a2e', 0.8);
    at(0, -62, 1.2, () => P([[-22, 6], [-24, -14], [-11, -3], [0, -24], [11, -3], [24, -14], [22, 6]], '#ffc53a'));
    /* Balken, Tannengrün und Lichter */
    R(-w, -132, w, -106, '#6a4430'); for (let i = 0; i < 12; i++) { const a = -600 + i * 100; Q2(a, -106, a + 50, -76, a + 100, -106, '#2f6a44', 6); [0.2, 0.5, 0.8].forEach((t, j) => { const x = a + 100 * t, y = -106 + 60 * t * (1 - t), c = ['#ffd45a', '#ff5a4a', '#6fe08a', '#7ab8ff'][(i * 3 + j) % 4]; C(x, y + 5, 4, c, 1.2); glow(x, y + 5, 15, c, 0.8); }); }
    R(-w, 236, w, 660, '#4a3038', 0); for (let y = 0; y < 9; y++) { R(-w, 236 + y * 44, w, 280 + y * 44, ['#4e343a', '#573a3c', '#60403e', '#6a4640'][Math.min(3, y)], 1.6); for (let x = -w + AB.rnd(r) * 140; x < w; x += 130 + AB.rnd(r) * 60) L(x, 238 + y * 44, x - 4, 278 + y * 44, '#24181e', 1.6); }
  };
  const stuhl = (x, y, k) => at(x - BW / 2, y, k, () => { P([[-40, 20], [-42, -112], [-30, -126], [30, -126], [42, -112], [40, 20]], '#6a3a34'); P([[-29, 16], [-30, -100], [30, -100], [29, 16]], '#8f2f34'); two((s) => C(s * 36, -128, 6, '#d9a441')); P([[-14, -124], [-16, -140], [-7, -132], [0, -146], [7, -132], [16, -140], [14, -124]], '#ffc53a', 1.8); });
  const tisch = (y, w, h, seed) => { const r = AB.mkRng(seed); P([[-w, y - 4], [w, y - 4], [w + 12, y + 14], [-w - 12, y + 14]], '#b07a4c'); P([[-w - 12, y + 14], [w + 12, y + 14], [w + 8, y + h], [-w - 8, y + h]], '#6e2430'); L(-w - 10, y + 20, w + 10, y + 20, '#d9a441', 3.4); L(-w - 8, y + h - 5, w + 8, y + h - 5, '#d9a441', 2.6);
    for (let i = 0; i < 6; i++) { const x = -w + (w * 2 * (i + 0.5)) / 6 + (i % 2 ? 26 : -26); if (i % 3 === 0) { P([[x - 5, y + 4], [x - 4, y - 20], [x + 4, y - 20], [x + 5, y + 4]], '#fff0d0', 1.6); P([[x - 4, y - 21], [x, y - 36], [x + 4, y - 21]], '#ffb43a', 1); glow(x, y - 27, 34, '#ffb43a', 0.9); } else if (i % 3 === 1) { P([[x - 9, y + 6], [x - 10, y - 14], [x + 10, y - 14], [x + 9, y + 6]], '#c8923e', 1.8); C(x, y - 15, 9, '#fff6e2', 1.4); } else { P([[x - 22, y + 6], [x + 22, y + 6], [x + 15, y - 2], [x - 15, y - 2]], '#dfe8ee', 1.6); [-8, 2, 10].forEach((q) => C(x + q, y - 5 - AB.rnd(r) * 3, 6, ['#d8402f', '#5fae5a', '#ffb43a'][AB.rint(r, 3)], 1.4)); } } };
  const lager = {}, bild = (n, f, y0, h) => (lager[n] = lager[n] || { cv: A.studio(1800, h, 1.1, 900, y0, f, '#ff9a3c'), y0, h });

  /* ein Bild je Takt, endet mit dem Fenster */
  function stage(cv, wahl, frei, calm, passt) {
    const x = cv.getContext('2d'), Q = Math.min(2, devicePixelRatio || 1); let lw = 0, lh = 0;
    const draw = (now) => {
      if (!cv.isConnected) return; requestAnimationFrame(draw); const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; if (w !== lw || h !== lh) { lw = w; lh = h; cv.width = Math.round(w * Q); cv.height = Math.round(h * Q); passt(); }
      const s = Math.min(w / BW, h / BH), t = calm ? 0 : now / 1000, on = wahl(); x.setTransform(Q, 0, 0, Q, 0, 0); x.imageSmoothingQuality = 'high'; x.fillStyle = '#1c0f18'; x.fillRect(0, 0, w, h); x.translate(w / 2, (h - BH * s) / 2); x.scale(s, s);
      const leg = (b) => x.drawImage(b.cv, -900, -b.y0, 1800, b.h);
      const reihe = (L) => Object.keys(SITZ).forEach((id, i) => { const [a, y, k] = SITZ[id]; if (!L.includes(SITZ[id]) || !frei(id)) return; const me = on === id, b = Math.sin(t * 2 + i * 1.7) * 0.012; if (me) { x.save(); x.globalCompositeOperation = 'lighter'; AB.Fx.glow(x, a - BW / 2, y - 62 * k, 120 * k, '#ffc53a', 0.75); x.restore(); x.globalAlpha = 1; } x.save(); x.translate(a - BW / 2, y + 30 * k); x.scale(k * (me ? 1.1 : 1), k * (me ? 1.1 : 1) * (1 + b)); x.drawImage(A.sprite(CMDS[id].lead, 0, 1, 3), -A.OX, -A.OY, A.W, A.H); x.restore(); });
      leg(bild('raum', () => { raum(); HINTEN.forEach(([a, b]) => stuhl(a, b, 1.12)); }, 200, 860)); x.save(); x.globalCompositeOperation = 'lighter'; AB.Fx.glow(x, 0, 90, 220 + (calm ? 0 : 14 * Math.sin(t * 7)), '#ff7a2a', 0.3); x.restore(); x.globalAlpha = 1;
      reihe(HINTEN); leg(bild('t1', () => tisch(196, 420, 40, 3), 0, 300)); leg(bild('st', () => VORN.forEach(([a, b]) => stuhl(a, b, 1.08)), 0, 480)); reihe(VORN); leg(bild('t2', () => tisch(408, 520, 52, 8), 0, 520));
    };
    requestAnimationFrame(draw);
  }

  AB.Tafelrunde = (c, H) => {
    const { M, setup, modal, Au } = c;
    H.table = () => {
      const lvl = AB.accLevel(M.xp).l, frei = (id) => CMDS[id].lvl <= lvl; let root = null;
      const plaetze = () => Object.keys(SITZ).map((id) => { const k = CMDS[id], auf = frei(id); return '<button data-c="' + id + '" class="platz' + (setup.cmd === id ? ' on' : '') + (auf ? '' : ' leer') + '" ' + (auf ? 'aria-pressed="' + (setup.cmd === id) + '"' : 'disabled') + '><span>' + (auf ? k.name + (H.can(id) ? '<i title="Freier Talentpunkt"></i>' : '') : icon('lock', 'currentColor', 12) + 'Stufe ' + k.lvl) + '</span></button>'; }).join('');
      const info = () => { const k = CMDS[setup.cmd], hm = H.menu(); return '<h3 data-tip="unit:' + k.lead + ':1">' + k.name + '<small>' + k.title + '</small></h3><div class="rtx"><p><b>Dauerhaft:</b> ' + k.pas + '</p><p><b>' + k.act + ':</b> ' + k.desc + ' Abklingzeit ' + k.cd + ' Runden.</p></div><div class="mts">' + hm.tal + '</div>'; };
      const passt = () => { if (!root) return; const e = root.querySelector('.sitze'), w = e.clientWidth, h = e.clientHeight, s = Math.min(w / BW, h / BH), oy = (h - BH * s) / 2; [...e.children].forEach((b) => { const [a, y, k] = SITZ[b.dataset.c], br = 154 * s; b.style.cssText = 'left:' + (w / 2 + (a - BW / 2) * s - br / 2) + 'px;top:' + (oy + (y - 84 * k) * s) + 'px;width:' + br + 'px;height:' + (84 * k + (k > 1.5 ? 54 : 42)) * s + 'px'; }); };
      modal('<div class="win runde"><header><h2>Heldenhalle</h2><button class="btn" data-close>Schließen <kbd>Esc</kbd></button></header><div class="bd"><div class="saal"><canvas aria-hidden="true"></canvas><div class="sitze">' + plaetze() + '</div></div><div class="rin">' + info() + '</div></div></div>', { id: 'runde', click: (b) => {
        const d = b.dataset; if (d.h) { Au.play('click'); return H[d.h](); }
        if (d.c && frei(d.c)) { setup.cmd = d.c; Au.play('buy'); c.keep(); root.querySelector('.sitze').innerHTML = plaetze(); passt(); root.querySelector('.rin').innerHTML = info(); const n = root.querySelector('[data-c="' + d.c + '"]'); if (n) n.focus({ preventScroll: true }); }
      } });
      root = document.querySelector('.runde'); stage(root.querySelector('canvas'), () => setup.cmd, frei, !!M.set.calm, passt);
    };
  };
})(globalThis.AB);
