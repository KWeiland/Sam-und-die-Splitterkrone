/* Kulissen: Himmel, Berge, Boden, Requisiten und das steinerne Spielfeld. Wird einmal gemalt und dann nur noch kopiert. */
(function (AB) {
  'use strict';
  const SC = (AB.Scene = {}), Art = AB.Art, TAU = Math.PI * 2;
  const TH = (SC.TH = {
    weihnacht: { sky: ['#0b1236', '#2c3f86', '#c77f9d'], hill: ['#33457f', '#22315f', '#172349'], land: ['#a9c3e4', '#5676a8', '#1f3059'], tile: '#4d5f7d', edge: '#7f93b2', side: '#26304a', foe: '#6a4a66', glow: '#ffd68a', cap: '#eef6ff', air: 'snow', aur: ['#4dffc0', '#7a8cff'] },
    heide: { sky: ['#0a1a20', '#28514f', '#a3b47a'], hill: ['#2d5150', '#1f3b3c', '#142a2c'], land: ['#6c8a5c', '#36573f', '#12251f'], tile: '#53695c', edge: '#8aa287', side: '#1f2f2a', foe: '#6b5a48', glow: '#a8ffb0', cap: '#7fa85a', air: 'mist' },
    glut: { sky: ['#1a0710', '#6a1c1c', '#ff8a3a'], hill: ['#54202a', '#36131d', '#200a13'], land: ['#6a4038', '#3a1d20', '#17090f'], tile: '#58454a', edge: '#96706a', side: '#25141a', foe: '#74382f', glow: '#ff8a3a', cap: '#8a5a48', air: 'ember' },
    eis: { sky: ['#06182e', '#1f5f8f', '#aee8f4'], hill: ['#3a7ba6', '#24567f', '#163a5c'], land: ['#a8e0f0', '#4a94bc', '#143a5c'], tile: '#4a7896', edge: '#a6dcee', side: '#183a54', foe: '#5a5f92', glow: '#a8f0ff', cap: '#e6fbff', air: 'snow', aur: ['#5affe0', '#3f9cff'] },
    leere: { sky: ['#07031a', '#2b1261', '#b04aa8'], hill: ['#341c68', '#22104a', '#140830'], land: ['#4c3580', '#291a54', '#0c0620'], tile: '#544a7c', edge: '#9a86d0', side: '#1d1340', foe: '#7a3a70', glow: '#d08cff', cap: '#8a6ad0', air: 'star' },
    garten: { sky: ['#1c2750', '#a0607a', '#ffd08a'], hill: ['#7d6a78', '#574a5e', '#383247'], land: ['#a3ad5a', '#5d7a40', '#24391f'], tile: '#837a68', edge: '#d2c39c', side: '#40382e', foe: '#90644e', glow: '#ffe08a', cap: '#c9d67a', air: 'petal' },
  });
  const poly = (x, pts, c) => { x.beginPath(); pts.forEach((p, i) => (i ? (p.length === 4 ? x.quadraticCurveTo(...p) : x.lineTo(...p)) : x.moveTo(...p))); x.closePath(); x.fillStyle = c; x.fill(); };
  const halo = (x, a, b, r, c, o) => { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = o; const q = x.createRadialGradient(a, b, 0, a, b, r); q.addColorStop(0, c); q.addColorStop(1, c + '00'); x.fillStyle = q; x.fillRect(a - r, b - r, r * 2, r * 2); x.restore(); };
  const T = Art.tint;
  const shade = (x, a, b, w, h) => { x.save(); x.globalAlpha = 0.34; x.fillStyle = '#0a0b26'; x.beginPath(); x.ellipse(a + w * 0.18, b, w, h || w * 0.24, 0, 0, 7); x.fill(); x.restore(); };

  /* ───────── Requisiten, Fuß bei (0,0) ───────── */
  const lampSpots = (SC.lights = []);
  const PROP = {
    fir(x, r) { shade(x, 0, 0, 44); poly(x, [[-6, -12], [6, -12], [8, 3], [-8, 3]], '#4a2e2c'); [[-12, 46, 46], [-40, 38, 46], [-68, 29, 44], [-92, 19, 38]].forEach(([y, w, h]) => { poly(x, [[-w, y + 5], [-w * 0.45, y - 14, 0, y - h], [w * 0.45, y - 14, w, y + 5], [w * 0.5, y - 1, w * 0.3, y + 7], [0, y, -w * 0.3, y + 7], [-w * 0.5, y - 1, -w, y + 5]], '#173e45'); poly(x, [[-w, y + 5], [-w * 0.45, y - 14, 0, y - h], [-w * 0.05, y - 8], [-w * 0.3, y + 7], [-w * 0.6, y, -w, y + 5]], '#2a6a62'); poly(x, [[-w * 0.94, y + 2], [-w * 0.45, y - 15, 0, y - h], [w * 0.4, y - 16, w * 0.72, y - 4], [w * 0.4, y - 10, w * 0.22, y - 5], [0, y - 13, -w * 0.25, y - 4], [-w * 0.5, y - 9, -w * 0.94, y + 2]], '#e8f3ff'); }); },
    house(x, r) { shade(x, 0, 2, 62); poly(x, [[-46, -48], [46, -48], [44, 4], [-44, 4]], '#6e4038'); poly(x, [[14, -48], [46, -48], [44, 4], [14, 4]], '#4a2a34'); poly(x, [[-60, -42], [-34, -96], [30, -98], [58, -42]], '#e4effc'); poly(x, [[16, -42], [30, -98], [58, -42]], '#93abd0'); poly(x, [[-60, -42], [58, -42], [52, -35], [-54, -35]], '#c3d5ee'); poly(x, [[18, -92], [18, -116], [31, -116], [31, -80]], '#5a3436'); poly(x, [[15, -121], [34, -121], [33, -113], [16, -113]], '#eef6ff'); [[-34, -30], [-12, -30]].forEach(([a, b]) => { poly(x, [[a, b], [a + 14, b], [a + 14, b + 17], [a, b + 17]], '#ffd98a'); x.fillStyle = '#6e4038'; x.fillRect(a + 6, b, 2, 17); x.fillRect(a, b + 7, 14, 2); }); poly(x, [[20, -26], [36, -26], [36, 4], [20, 4]], '#ffb35a'); },
    lamp(x) { shade(x, 0, 0, 12); x.fillStyle = '#1a2140'; x.fillRect(-2.5, -78, 5, 78); x.fillRect(-7, -4, 14, 5); poly(x, [[-8, -96], [8, -96], [6, -78], [-6, -78]], '#ffe6a0'); poly(x, [[-11, -96], [0, -106], [11, -96]], '#1a2140'); poly(x, [[-9, -98], [0, -107], [9, -98]], '#eef6ff'); },
    gifts(x) { shade(x, 0, 2, 34); [[-26, -24, 26, '#d8362a', '#ffe9b0'], [2, -18, 24, '#2f7a6a', '#fff'], [-12, -42, 20, '#e8b030', '#d8362a']].forEach(([a, b, s, c, d]) => { poly(x, [[a, b], [a + s, b], [a + s, b + s], [a, b + s]], c); poly(x, [[a + s * 0.7, b], [a + s, b], [a + s, b + s], [a + s * 0.7, b + s]], T(c, -0.35)); x.fillStyle = d; x.fillRect(a + s * 0.4, b, s * 0.18, s); x.beginPath(); x.ellipse(a + s * 0.3, b - 3, 6, 3.500, 0.5, 0, 7); x.ellipse(a + s * 0.68, b - 3, 6, 3.500, -0.5, 0, 7); x.fill(); }); },
    snowman(x) { shade(x, 0, 2, 26); [[0, -15, 21], [0, -42, 15], [0, -63, 11]].forEach(([a, b, r]) => { x.fillStyle = '#9db7dc'; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); x.save(); x.clip(); x.fillStyle = '#f4f9ff'; x.beginPath(); x.arc(a - r * 0.24, b - r * 0.2, r, 0, 7); x.fill(); x.restore(); }); poly(x, [[2, -63], [18, -60], [2, -58]], '#ff8a2a'); x.fillStyle = '#1c2038'; [[-3, -67], [5, -67], [2, -46], [2, -38]].forEach(([a, b]) => { x.beginPath(); x.arc(a, b, 1.7, 0, 7); x.fill(); }); poly(x, [[-12, -53], [12, -53], [12, -48], [-12, -48]], '#d8362a'); poly(x, [[-12, -49], [-20, -32], [-13, -31], [-5, -48]], '#a82a1e'); poly(x, [[-11, -68], [-11, -83, 1, -83], [13, -82, 12, -68]], '#e0362a'); poly(x, [[8, -72], [23, -72, 25, -66], [8, -67]], '#a82a1e'); },
    stone(x, r, th) { const h = 78 + r * 50; shade(x, 0, 0, 24); poly(x, [[-17, 2], [-15, -h * 0.8], [-4, -h], [13, -h * 0.86], [18, 2]], '#33443f'); poly(x, [[-17, 2], [-15, -h * 0.8], [-4, -h], [0, -h * 0.75], [-2, 2]], '#7f9484'); poly(x, [[-15, -h * 0.8], [-4, -h], [13, -h * 0.86], [4, -h * 0.82]], '#9cbf6a'); Art.icon2d(x, 'rune', 2, -h * 0.5, 17, th.glow); },
    dead(x) { shade(x, 0, 0, 26); x.strokeStyle = '#1d2422'; x.lineCap = 'round'; [[0, 0, 4, -52, 11], [4, -50, -22, -92, 6], [4, -50, 26, -100, 6], [-12, -74, -34, -78, 3.6], [18, -80, 40, -88, 3.6], [-20, -88, -14, -112, 3], [25, -98, 18, -120, 3]].forEach(([a, b, c, d, w]) => { x.lineWidth = w; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }); },
    basalt(x, r, th) { shade(x, 0, 2, 40); [[-27, 62], [-9, 104], [11, 80], [27, 46]].forEach(([a, h]) => { h *= 0.75 + r * 0.5; poly(x, [[a - 11, 2], [a - 11, -h], [a, -h - 6], [a + 11, -h], [a + 11, 2]], '#2a161d'); poly(x, [[a - 11, 2], [a - 11, -h], [a, -h - 6], [a, 2]], '#6b4648'); x.fillStyle = th.glow; x.fillRect(a - 1, -h * 0.6, 2.400, h * 0.5); }); },
    crystal(x, r, th) { shade(x, 0, 2, 38); [[-20, 60, -14], [2, 118, 5], [21, 74, 17]].forEach(([a, h, l]) => { h *= 0.75 + r * 0.5; poly(x, [[a - 12, 2], [a - 8 + l * 0.6, -h * 0.7], [a + l, -h], [a + 10 + l * 0.6, -h * 0.62], [a + 12, 2]], T(th.hill[0], -0.1)); poly(x, [[a - 12, 2], [a - 8 + l * 0.6, -h * 0.7], [a + l, -h], [a + 1, 2]], T(th.glow, 0.35)); poly(x, [[a + 1, 2], [a + l, -h], [a + 4 + l * 0.6, -h * 0.55]], th.land[0]); }); },
    pillar(x, r) { shade(x, 0, 2, 26); const h = r > 0.5 ? 118 : 78; poly(x, [[-14, 0], [-12, -h], [12, -h], [14, 0]], '#8a7a7c'); poly(x, [[-14, 0], [-12, -h], [1, -h], [1, 0]], '#f0e2c4'); [[-7], [1], [7]].forEach(([a]) => { x.fillStyle = 'rgba(90,60,70,.35)'; x.fillRect(a, -h, 2, h); }); poly(x, [[-19, 3], [-19, -7], [19, -7], [19, 3]], '#cbb896'); poly(x, [[-18, -h + 4], [-18, -h - 8], [18, -h - 8], [18, -h + 4]], '#fff0cf'); if (r > 0.5) { poly(x, [[-10, -h - 8], [-12, -h - 26], [12, -h - 26], [10, -h - 8]], '#d8a030'); } },
    gold(x) { shade(x, 0, 0, 44); poly(x, [[-6, 2], [-4, -52], [5, -52], [8, 2]], '#5a3a34'); [[-24, -62, 25, '#b0702a'], [24, -64, 25, '#b0702a'], [0, -86, 30, '#d8962e'], [-9, -92, 21, '#ffcf62'], [-28, -68, 14, '#f0b040'], [17, -72, 13, '#f0b040']].forEach(([a, b, r, c]) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); }); },
    shardrock(x, r, th) { const y = -50 - r * 40; halo(x, 0, y, 70, th.glow, 0.35); poly(x, [[-34, y], [-16, y - 18], [14, y - 22], [36, y - 4], [18, y + 20], [2, y + 52], [-20, y + 22]], '#261548'); poly(x, [[-34, y], [-16, y - 18], [14, y - 22], [36, y - 4], [4, y + 3]], '#8a6ad0'); poly(x, [[-34, y], [4, y + 3], [2, y + 52], [-20, y + 22]], '#4a3286'); },
  };
  /* Verteilung links und rechts vom Feld: [Art, x, y, Größe] */
  const SET = {
    weihnacht: [['house', 60, 168, 0.8], ['fir', 150, 190, 0.7], ['fir', -20, 230, 0.95], ['house', 930, 160, 0.78], ['fir', 846, 178, 0.6], ['fir', 1010, 236, 1], ['lamp', 122, 268, 0.95], ['house', -120, 250, 1.1], ['house', 1130, 260, 1.12], ['fir', 40, 372, 1.18], ['fir', 985, 380, 1.2], ['snowman', 92, 430, 1.05], ['gifts', 930, 440, 1.1], ['lamp', 905, 300, 1], ['fir', -80, 470, 1.6], ['fir', 1090, 490, 1.65], ['gifts', 20, 520, 1]],
    heide: [['stone', 80, 190, 0.8], ['stone', 140, 178, 0.6], ['dead', 890, 190, 0.9], ['stone', 950, 250, 1], ['dead', 20, 330, 1.35], ['stone', 95, 400, 1.2], ['stone', 930, 420, 1.35], ['dead', 1030, 380, 1.5], ['stone', -60, 480, 1.6], ['stone', 1090, 510, 1.5]],
    glut: [['basalt', 80, 200, 0.8], ['basalt', 900, 190, 0.8], ['basalt', 10, 320, 1.25], ['basalt', 985, 330, 1.25], ['basalt', 75, 450, 1.1], ['basalt', 945, 470, 1.2], ['basalt', -90, 460, 1.7], ['basalt', 1100, 480, 1.7]],
    eis: [['crystal', 90, 190, 0.7], ['crystal', 905, 200, 0.8], ['crystal', 20, 320, 1.15], ['crystal', 985, 320, 1.15], ['crystal', 78, 440, 0.95], ['crystal', 940, 460, 1.1], ['crystal', -80, 470, 1.6], ['crystal', 1095, 490, 1.6]],
    leere: [['shardrock', 80, 210, 0.7], ['shardrock', 915, 190, 0.8], ['crystal', 30, 330, 1], ['shardrock', 990, 370, 1.3], ['shardrock', 50, 500, 1.3], ['crystal', 940, 480, 1.1], ['shardrock', -110, 420, 1.6], ['shardrock', 1120, 520, 1.5]],
    garten: [['pillar', 90, 200, 0.8], ['gold', 160, 178, 0.6], ['pillar', 905, 200, 0.8], ['gold', 1000, 240, 0.95], ['gold', 10, 320, 1.2], ['pillar', 85, 420, 1.15], ['pillar', 935, 430, 1.2], ['gold', 1060, 430, 1.5], ['gold', -80, 490, 1.6]],
  };
  const ridge = (x, x0, w, y, amp, step, seed, c, cap, flip) => { const r = AB.mkRng(seed), pts = []; for (let a = x0; a <= x0 + w + step; a += step) pts.push([a + (AB.rnd(r) - 0.5) * step * 0.5, y - amp * (0.25 + AB.rnd(r) * 0.75) * (pts.length % 2 ? 1 : 0.35)]); poly(x, [[x0 - 40, y + 200], [x0 - 40, y], ...pts, [x0 + w + 60, y + 200]], c); if (cap) pts.forEach((p, i) => { if (i % 2 === 0 || !pts[i + 1]) return; const l = pts[i - 1], n = pts[i + 1], k = 0.42; poly(x, [[p[0], p[1]], [p[0] + (l[0] - p[0]) * k, p[1] + (l[1] - p[1]) * k], [p[0] - step * 0.06, p[1] + (n[1] - p[1]) * 0.22], [p[0] + step * 0.03, p[1] + (n[1] - p[1]) * 0.5], [p[0] + (n[0] - p[0]) * k * 0.6, p[1] + (n[1] - p[1]) * k * 0.6]], cap); }); };

  /* Himmel und Berge, auch für den Startbildschirm: Horizont bei hy */
  SC.sky = (x, th, x0, w, y0, hy, k) => {
    const q = x.createLinearGradient(0, y0, 0, hy + 20 * k); q.addColorStop(0, th.sky[0]); q.addColorStop(0.6, th.sky[1]); q.addColorStop(1, th.sky[2]); x.fillStyle = q; x.fillRect(x0, y0, w, hy - y0 + 40 * k);
    const r = AB.mkRng(9); for (let i = 0; i < 130; i++) { const s = AB.rnd(r); x.globalAlpha = 0.25 + AB.rnd(r) * 0.75; x.fillStyle = '#fff'; x.beginPath(); x.arc(x0 + AB.rnd(r) * w, y0 + AB.rnd(r) * (hy - y0) * 0.75, (0.5 + s * 1.1) * k, 0, 7); x.fill(); } x.globalAlpha = 1;
    if (th.aur) { x.save(); x.globalCompositeOperation = 'lighter'; for (let b = 0; b < 2; b++) for (let i = 0; i < 130; i++) { const a = x0 + (i / 130) * w, y = y0 + (hy - y0) * (0.34 + b * 0.12) + Math.sin(i * 0.07 + b * 2) * (hy - y0) * 0.14, h = (hy - y0) * (0.3 + 0.14 * Math.sin(i * 0.33 + b)); const g = x.createLinearGradient(0, y - h, 0, y); g.addColorStop(0, th.aur[b] + '00'); g.addColorStop(0.85, th.aur[b]); g.addColorStop(1, th.aur[b] + '00'); x.globalAlpha = 0.13 + 0.1 * Math.sin(i * 0.21 + b); x.fillStyle = g; x.fillRect(a, y - h, w / 130 + 1, h); } x.restore(); }
    ridge(x, x0, w, hy, 78 * k, 74 * k, 5, th.hill[0], T(th.cap, -0.12)); ridge(x, x0, w, hy + 12 * k, 46 * k, 52 * k, 8, th.hill[1], T(th.cap, -0.35)); ridge(x, x0, w, hy + 20 * k, 20 * k, 26 * k, 12, th.hill[2]);
  };

  /* Das ganze Schlachtfeld als ein Bild */
  let key = '', pic = null;
  SC.paint = (A, V, scale, cw, ch, ox, oy) => {
    const k0 = [A.id, scale.toFixed(3), cw.toFixed(0), ch.toFixed(0)].join(); if (k0 === key) return pic; key = k0;
    const th = TH[A.id] || TH.weihnacht; pic = pic || document.createElement('canvas'); pic.width = Math.ceil((cw + 40) * scale); pic.height = Math.ceil((ch + 40) * scale);
    const x = pic.getContext('2d'); x.setTransform(scale, 0, 0, scale, (ox + 20) * scale, (oy + 20) * scale); const L = -ox - 20, W = cw + 40, top = -oy - 20, H = ch + 40, hy = 92;
    SC.sky(x, th, L, W, top, hy, 1);
    const q = x.createLinearGradient(0, hy, 0, 620); q.addColorStop(0, th.land[1]); q.addColorStop(0.25, th.land[0]); q.addColorStop(0.75, th.land[1]); q.addColorStop(1, th.land[2]); x.fillStyle = q; x.beginPath(); x.moveTo(L, hy + 18); for (let i = 0; i <= 20; i++) x.lineTo(L + (W * i) / 20, hy + 12 + Math.sin(i * 1.7) * 6); x.lineTo(L + W, top + H); x.lineTo(L, top + H); x.fill();
    const r = AB.mkRng(31); for (let i = 0; i < 70; i++) { const b = hy + 26 + AB.rnd(r) * 520, a = L + AB.rnd(r) * W, s = (b - 40) / 330, w = (34 + AB.rnd(r) * 80) * s; x.globalAlpha = 0.16; x.fillStyle = i % 2 ? T(th.land[0], 0.5) : T(th.land[1], -0.4); x.beginPath(); x.ellipse(a, b, w, w * 0.13, 0, 0, 7); x.fill(); } x.globalAlpha = 1;
    lampSpots.length = 0;
    (SET[A.id] || []).slice().sort((a, b) => a[2] - b[2]).forEach(([n, a, b, s], i) => { x.save(); x.translate(a, b); x.scale(s, s); PROP[n](x, ((i * 37) % 100) / 100, th); x.restore(); if (n === 'lamp') { halo(x, a, b - 87 * s, 100 * s, '#ffb44a', 0.75); lampSpots.push([a, b - 87 * s, 60 * s, '#ffb44a']); } if (n === 'house') { halo(x, a - 14 * s, b - 14 * s, 90 * s, '#ff9a3a', 0.55); } if (n === 'fir' && s > 0.65) lampSpots.push([a, b, s, 'fir']); if (n === 'basalt' || n === 'crystal' || n === 'stone') { halo(x, a, b - 40 * s, 90 * s, th.glow, 0.28); lampSpots.push([a, b - 45 * s, 42 * s, th.glow]); } });
    board(x, V, th, A);
    const v = x.createRadialGradient(500, 290, 300, 500, 300, Math.max(620, W * 0.62)); v.addColorStop(0, 'rgba(5,5,24,0)'); v.addColorStop(1, 'rgba(5,5,24,.72)'); x.fillStyle = v; x.fillRect(L, top, W, H);
    tusche(x, scale); return pic;
  };
  /* Graphic Novel: Helligkeit in feste Stufen, Schraffur an den Übergängen, Tuschelinien an harten Kanten */
  function tusche(x, sc) {
    const w = pic.width, h = pic.height, I = x.getImageData(0, 0, w, h), D = I.data, T2 = Art.blur(pic, 2.4 * sc).getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, LV = [9, 26, 47, 72, 104, 142, 190, 232], per = 6.5 * sc, thin = 1.7 * sc;
    const lev = (l) => (l < 20 ? 0 : l < 38 ? 1 : l < 62 ? 2 : l < 92 ? 3 : l < 128 ? 4 : l < 172 ? 5 : l < 218 ? 6 : 7);
    for (let y = 0, i = 0; y < h; y++) { const dy = (y / h - 0.48) * 2; for (let z = 0; z < w; z++, i += 4) {
      const l0 = D[i] * 0.3 + D[i + 1] * 0.59 + D[i + 2] * 0.11, r = T2[i], g = T2[i + 1], b = T2[i + 2], l = r * 0.3 + g * 0.59 + b * 0.11, dx = (z / w - 0.5) * 2, vg = 0.94 - Math.min(0.42, dx * dx * 0.34 + dy * dy * 0.26);
      if (l0 - l < -8) { D[i] = 8; D[i + 1] = 6; D[i + 2] = 18; continue; }
      const t = l * vg * 1.1 + 13, v = lev(t), q = (z + y * 0.7) % per < thin && lev(t + 11 + v * 2) > v ? LV[v + 1] : LV[v], k = q / Math.max(6, l), sat = 1.32;
      D[i] = Math.max(6, (l + (r - l) * sat) * k); D[i + 1] = Math.max(5, (l + (g - l) * sat) * k); D[i + 2] = Math.max(16, (l + (b - l) * sat) * k);
    } }
    x.putImageData(I, 0, 0);
  }
  function board(x, V, th, A) {
    const pr = V.proj, c = [pr(-0.95, -0.82), pr(7.45, -0.82), pr(7.55, 6.82), pr(-1.05, 6.82)], D = 30;
    const edge = (o) => { x.beginPath(); x.moveTo(c[0][0] + 26, c[0][1] + o); x.lineTo(c[1][0] - 26, c[1][1] + o); x.lineTo(c[1][0] + 2, c[1][1] + 20 + o); x.lineTo(c[2][0], c[2][1] - 26 + o); x.lineTo(c[2][0] - 34, c[2][1] + o); x.lineTo(c[3][0] + 34, c[3][1] + o); x.lineTo(c[3][0], c[3][1] - 26 + o); x.lineTo(c[0][0] - 2, c[0][1] + 20 + o); x.closePath(); };
    x.save(); x.shadowColor = 'rgba(4,4,28,.8)'; x.shadowBlur = 40; x.shadowOffsetY = 22; edge(D); x.fillStyle = T(th.side, -0.3); x.fill(); x.restore();
    for (let o = D; o > 0; o--) { edge(o); x.fillStyle = o > D - 5 ? T(th.side, -0.45) : o < 4 ? T(th.edge, -0.2) : th.side; x.fill(); }
    for (let i = 0; i < 17; i++) { const a = c[3][0] + 36 + i * ((c[2][0] - c[3][0] - 72) / 16); x.fillStyle = 'rgba(6,4,24,.42)'; x.fillRect(a, c[3][1] + 4, 2, D - 8); }
    edge(0); const q = x.createLinearGradient(c[0][0], c[0][1], c[2][0], c[2][1]); q.addColorStop(0, th.edge); q.addColorStop(1, T(th.edge, -0.36)); x.fillStyle = q; x.fill(); x.strokeStyle = T(th.edge, 0.45); x.lineWidth = 1.6; x.stroke();
    const r = AB.mkRng(77);
    for (let i = 0; i < AB.CELLS; i++) {
      const mine = i >= 28, n = (AB.rnd(r) - 0.5) * 0.2, b = T(mine ? th.tile : AB.mix(th.tile, th.foe, 0.55), n), p = V.cellPos(i), s = 42 * p[2];
      V.hexPath(i, 1, x); x.fillStyle = T(th.side, -0.2); x.fill();
      V.hexPath(i, 0.95, x); const g = x.createLinearGradient(p[0] - s, p[1] - s, p[0] + s * 0.6, p[1] + s); g.addColorStop(0, T(b, 0.24)); g.addColorStop(0.5, b); g.addColorStop(1, T(b, -0.3)); x.fillStyle = g; x.fill();
      x.lineWidth = 2.6; x.strokeStyle = '#0a0614'; V.hexPath(i, 0.955, x); x.stroke();
      if (AB.rnd(r) < 0.34) { x.strokeStyle = 'rgba(8,4,28,.32)'; x.lineWidth = 1.2; let a = p[0] - 24 + AB.rnd(r) * 20, d = p[1] - 12 + AB.rnd(r) * 10; x.beginPath(); x.moveTo(a, d); for (let j = 0; j < 4; j++) x.lineTo((a += 6 + AB.rnd(r) * 8), (d += (AB.rnd(r) - 0.4) * 11)); x.stroke(); }
      if (AB.rnd(r) < 0.3) { x.globalAlpha = 0.5; x.fillStyle = th.cap; const a = AB.rnd(r) * 6; x.beginPath(); x.ellipse(p[0] + Math.cos(a) * 24, p[1] + Math.sin(a) * 15, 13 * AB.rnd(r) + 5, 4, 0.2, 0, 7); x.fill(); x.globalAlpha = 1; }
    }
    /* Bewuchs, Schnee oder Moos auf der Kante */
    for (let i = 0; i < 46; i++) { const s = i % 4, t = AB.rnd(r), a = c[s], b = c[(s + 1) % 4], px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t; const f = s % 2 ? 0.3 : 1, w = (12 + AB.rnd(r) * 22) * f; x.fillStyle = T(th.cap, -0.1); x.beginPath(); x.ellipse(px, py + 2, w, 5, 0, 0, 7); x.fill(); x.fillStyle = T(th.cap, 0.3); x.beginPath(); x.ellipse(px - 1, py, w * 0.86, 3.4, 0, 0, 7); x.fill(); }
    /* Leuchtende Grenzlinie */
    const m = [pr(-0.75, 3.03), pr(7.25, 3.03)]; x.save(); x.globalCompositeOperation = 'lighter'; const g = x.createLinearGradient(m[0][0], 0, m[1][0], 0); g.addColorStop(0, th.glow + '00'); g.addColorStop(0.5, th.glow); g.addColorStop(1, th.glow + '00'); x.fillStyle = g; x.globalAlpha = 0.16; x.fillRect(m[0][0], m[0][1] - 9, m[1][0] - m[0][0], 18); x.globalAlpha = 0.7; x.fillRect(m[0][0], m[0][1] - 1, m[1][0] - m[0][0], 2); x.restore();
    /* Bankplätze: Steinsockel */
    for (let i = 0; i < 9; i++) { const [a, b] = V.benchPos(i); [[6, T(th.side, -0.35)], [3, T(th.edge, -0.4)], [0, T(th.edge, -0.16)]].forEach(([o, k]) => { x.fillStyle = k; x.beginPath(); x.ellipse(a, b + o, 36, 13, 0, 0, 7); x.fill(); }); x.fillStyle = T(th.tile, -0.42); x.beginPath(); x.ellipse(a, b, 30, 10, 0, 0, 7); x.fill(); }
  }
  /* Bewegtes: Lichterketten, Laternen, Schnee, Glut, Nebel */
  const mote = Array.from({ length: 90 }, (_, i) => { const f = (k) => { const v = Math.sin((i + 1) * k) * 9973.7; return v - Math.floor(v); }; return [f(12.9), f(78.2), f(37.7), f(4.1)]; });
  SC.live = (x, A, t, glow) => {
    x.save(); x.globalCompositeOperation = 'lighter';
    lampSpots.forEach(([a, b, r, c], i) => { if (c === 'fir') { [[-28, -10], [-6, -18], [18, -11], [34, -9], [-19, -40], [7, -48], [22, -39], [-12, -66], [10, -70], [0, -96]].forEach(([p, q], j) => glow(x, a + p * r, b + q * r, 9 * r, ['#ff5a3a', '#ffd04a', '#5ac8ff'][(i + j) % 3], 0.55 + 0.45 * Math.sin(t * 2.2 + j * 2.1 + i))); Art.icon2d(x, 'star', a, b - 133 * r, 22 * r, '#ffe27a'); glow(x, a, b - 133 * r, 34 * r, '#ffcf4a', 0.75 + 0.2 * Math.sin(t * 3 + i)); } else glow(x, a, b, r * (1 + 0.06 * Math.sin(t * 7 + i * 2)), c, 0.4 + 0.12 * Math.sin(t * 5 + i)); }); x.restore();
  };
  SC.air = (x, A, t, x0, y0, w, h, front) => {
    const m = (TH[A.id] || TH.weihnacht).air, g = (TH[A.id] || TH.weihnacht).glow; x.save();
    mote.forEach(([a, b, c, d], i) => { if ((i % 3 === 0) !== !!front) return; const big = front ? 1.9 : 1; if (m === 'snow') { const px = x0 + ((a * w + t * (14 + c * 26) * big + Math.sin(t * 0.9 + d * 9) * 16) % w), py = y0 + ((b * h + t * (34 + c * 40) * big) % h); x.globalAlpha = front ? 0.5 : 0.75; x.fillStyle = '#fff'; x.beginPath(); x.arc(px, py, (0.9 + c * 1.9) * big, 0, 7); x.fill(); } else if (m === 'ember' || m === 'star') { const py = y0 + h - ((b * h + t * (16 + c * 40)) % h), px = x0 + ((a * w + Math.sin(t + d * 9) * 22 + w) % w); x.globalCompositeOperation = 'lighter'; AB.Fx.glow(x, px, py, (3 + c * 5) * big, g, 0.35 + 0.45 * Math.sin(t * 3 + d * 9)); } else if (m === 'petal') { const px = x0 + ((a * w + t * (20 + c * 20)) % w), py = y0 + ((b * h + t * (20 + c * 22)) % h); x.save(); x.translate(px, py); x.rotate(t * 1.4 + d * 9); x.globalAlpha = 0.75; x.fillStyle = i % 2 ? '#ffc2d2' : '#ffe08a'; x.beginPath(); x.ellipse(0, 0, 4.4 * big, 2 * big, 0, 0, 7); x.fill(); x.restore(); } else { if (i % 5) return; const px = x0 + ((a * (w + 500) + t * (9 + c * 9)) % (w + 500)) - 250, py = y0 + b * h; x.globalAlpha = 0.09; x.fillStyle = '#d0ead2'; x.beginPath(); x.ellipse(px, py, 210, 26, 0, 0, 7); x.fill(); } }); x.restore();
  };
})(globalThis.AB);
