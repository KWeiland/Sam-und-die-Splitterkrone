/* Alle Figuren und Symbole werden per Code gezeichnet, es gibt keine Bilddateien.
   Herkunft bestimmt Farben und Kopf, Klasse bestimmt Waffe und Rüstung. */
(function (AB) {
  'use strict';
  const Art = (AB.Art = {});
  const PAL = (Art.PAL = {
    glut: { m: '#c2452b', d: '#5f1d18', l: '#ff9d47', s: '#eeb08a', h: '#ffb63d', g: '#ff7a3a' },
    frost: { m: '#4d86b8', d: '#1f3f63', l: '#c9f1ff', s: '#bcd9ea', h: '#eefaff', g: '#8fdcff' },
    schatten: { m: '#4b3a73', d: '#221a3a', l: '#a986f0', s: '#8f84b0', h: '#2a2145', g: '#b48aff' },
    wald: { m: '#4f7f42', d: '#26401f', l: '#a8d467', s: '#c9a274', h: '#7a4f2a', g: '#9be06a' },
    sturm: { m: '#3f5f9e', d: '#1e2f56', l: '#ffe25e', s: '#e6bd97', h: '#f4f0d0', g: '#ffe86a' },
    grab: { m: '#4a6b5b', d: '#1f322a', l: '#7fe8b4', s: '#dcd9c0', h: '#3a4a42', g: '#6fffb8' },
    uhrwerk: { m: '#a9763c', d: '#4f3318', l: '#ffd58a', s: '#c9a26a', h: '#6a4a2a', g: '#ffc060' },
    sterne: { m: '#6a4fa8', d: '#2c1f57', l: '#f0b8ff', s: '#d8c0ea', h: '#f6dcff', g: '#e8a8ff' },
    drache: { m: '#a8392f', d: '#4a1512', l: '#ffb05a', s: '#c85a44', h: '#5a1a16', g: '#ff7a4a' },
    sam: { m: '#3c4a63', d: '#26324a', l: '#f4efe2', s: '#efb993', h: '#5a3a24', g: '#ff5a4a' },
    gezeiten: { m: '#2f8f94', d: '#134449', l: '#9ff0e4', s: '#7cc4bc', h: '#2a6f86', g: '#6fe8e0' },
  });
  const INK = '#17120f';

  /* ───────── Zeichenhilfen ───────── */
  let g, gl = null, nl = null;
  const mixes = {};
  const tint = (Art.tint = (c, k) => {
    const rgb = c.startsWith('rgb('); if (!rgb && (c[0] !== '#' || c.length !== 7)) return c; const key = c + k; if (mixes[key]) return mixes[key];
    const t = k > 0 ? [255, 244, 214] : [18, 8, 44], a = Math.abs(k), v = (rgb ? c.slice(4, -1).split(',').map(Number) : [1, 3, 5].map((i) => parseInt(c.substr(i, 2), 16))).map((z, j) => Math.round(z * (1 - a) + t[j] * a));
    return (mixes[key] = 'rgb(' + v.join(',') + ')');
  });
  /* Werkstoff wechseln: alle Farben einer Zeichnung wandern in Richtung eines Tons, hell und dunkel bleiben erhalten */
  let tone = null; const toned = {};
  const tc = (c) => { if (!tone || !c || c[0] !== '#' || c.length !== 7) return c; const key = c + tone; if (toned[key]) return toned[key]; const h = (s) => [1, 3, 5].map((i) => parseInt(s.substr(i, 2), 16)), a = h(c), t = h(tone[0]), l = (a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11) / 255, k = tone[1]; const r = t.map((v, i) => { const q = l < 0.5 ? v * (0.12 + l * 1.76) : v + (255 - v) * (l - 0.5) * 1.7; return Math.round(a[i] * (1 - k) + Math.min(255, q) * k); }); return (toned[key] = '#' + r.map((v) => AB.clamp(v, 0, 255).toString(16).padStart(2, '0')).join('')); };
  const withTone = (t, f) => { const o = tone; if (t) tone = t[0].length === 4 ? [t[0].replace(/[^#]/g, '$&$&'), t[1]] : t; try { f(); } finally { tone = o; } };
  const INKC = '#0a0614';
  /* Flächen mit Tuschelinie; Licht und Schraffur kommen später aus der Wölbung. */
  function solid(path, f, lw, b) {
    f = tc(f);
    const w = b[2] - b[0], h = b[3] - b[1], mn = Math.min(w, h);
    if (f) {
      if (lw === 0 || f[0] !== '#') g.fillStyle = f; else { const q = g.createLinearGradient(b[0] + w * 0.25, b[1], b[0] + w * 0.75, b[3]); q.addColorStop(0, tint(f, 0.1)); q.addColorStop(0.45, f); q.addColorStop(1, tint(f, -0.16)); g.fillStyle = q; }
      g.fill(path);
    }
    /* Wölbung der Form für das Licht: Rot = links/rechts, Grün = oben/unten */
    if (nl && f && lw !== 0 && w > 0.5 && h > 0.5) {
      nl.setTransform(g.getTransform()); nl.globalCompositeOperation = 'source-over'; nl.fillStyle = '#000'; nl.fill(path); nl.globalCompositeOperation = 'lighter';
      [[b[0], 0, b[2], 0], [0, b[1], 0, b[3]]].forEach(([x0, y0, x1, y1], i) => { const q = nl.createLinearGradient(x0, y0, x1, y1); q.addColorStop(0, i ? 'rgb(0,18,0)' : 'rgb(18,0,0)'); q.addColorStop(1, i ? 'rgb(0,237,0)' : 'rgb(237,0,0)'); nl.fillStyle = q; nl.fill(path); });
    }
    if (lw !== 0) { g.lineWidth = Math.min((lw || 2.2) * 0.8, 0.9 + mn * 0.09); g.strokeStyle = INKC; g.stroke(path); }
  }
  const P = (pts, f, lw) => { const q = new Path2D(), b = [1e9, 1e9, -1e9, -1e9]; pts.forEach((p, i) => { i ? (p.length === 4 ? q.quadraticCurveTo(...p) : q.lineTo(...p)) : q.moveTo(...p); const x = p[p.length - 2], y = p[p.length - 1]; b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); }); q.closePath(); solid(q, f, lw, b); };
  const C = (x, y, r, f, lw, ry) => { const q = new Path2D(); ry = ry || r; q.ellipse(x, y, r, ry, 0, 0, 7); solid(q, f, lw, [x - r, y - ry, x + r, y + ry]); };
  /* Stab oder Schlauch: rund beleuchtet wie ein Zylinder */
  const tube = (path, x0, y0, x1, y1, c, w) => {
    c = tc(c); g.lineCap = 'round';
    [[INKC, w + 1.9, 0], [c, w, 0]].forEach(([k, q, o]) => { g.save(); g.translate(o, o); g.strokeStyle = k; g.lineWidth = q; g.stroke(path); g.restore(); });
    if (nl && w > 1.2) {
      const d = Math.hypot(x1 - x0, y1 - y0) || 1, nx = -(y1 - y0) / d, ny = (x1 - x0) / d, mx = (x0 + x1) / 2, my = (y0 + y1) / 2, r = w / 2, col = (k) => 'rgb(' + Math.round(127 + nx * k * 112) + ',' + Math.round(127 + ny * k * 112) + ',0)';
      nl.setTransform(g.getTransform()); nl.globalCompositeOperation = 'source-over'; nl.lineCap = 'round'; nl.lineWidth = w; const q = nl.createLinearGradient(mx - nx * r, my - ny * r, mx + nx * r, my + ny * r); q.addColorStop(0, col(-1)); q.addColorStop(1, col(1)); nl.strokeStyle = q; nl.stroke(path);
    }
  };
  const L = (x1, y1, x2, y2, c, w) => { const q = new Path2D(); q.moveTo(x1, y1); q.lineTo(x2, y2); tube(q, x1, y1, x2, y2, c, w); };
  const Q2 = (x0, y0, cx, cy, x1, y1, c, w) => { const q = new Path2D(); q.moveTo(x0, y0); q.quadraticCurveTo(cx, cy, x1, y1); tube(q, x0, y0, x1, y1, c, w); };
  /* Leuchten liegt auf einer eigenen Ebene, damit es die Umrisse nicht verschmiert. */
  const glow = (x, y, r, c, a) => { const t = gl || g; t.save(); if (gl) t.setTransform(g.getTransform()); const q = t.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, c); q.addColorStop(1, c.length === 7 ? c + '00' : 'rgba(0,0,0,0)'); t.globalAlpha = a || 0.7; t.fillStyle = q; t.beginPath(); t.arc(x, y, r, 0, 7); t.fill(); t.restore(); };
  const at = (x, y, k, f, rot) => { g.save(); g.translate(x, y); if (rot) g.rotate(rot); g.scale(k, k); f(); g.restore(); };
  /* Geschwungene Klinge, Flamme oder Feder vom Nullpunkt aus; a zählt ab der Senkrechten */
  const blade = (a, len, w, f, bend, lw) => { const x = Math.sin(a), y = -Math.cos(a), n = -y, m = x, b = bend || 0; P([[n * w * 0.4, m * w * 0.4], [x * len * 0.5 + n * (w + b), y * len * 0.5 + m * (w + b), x * len, y * len], [x * len * 0.5 - n * (w - b), y * len * 0.5 - m * (w - b), -n * w * 0.4, -m * w * 0.4]], f, lw); };
  const shard = (a, len, w, f) => { const x = Math.sin(a), y = -Math.cos(a), n = -y, m = x, q = 0.62; P([[0, 0], [x * len * q + n * w, y * len * q + m * w], [x * len, y * len], [x * len * q - n * w, y * len * q - m * w]], f); P([[0, 0], [x * len * q - n * w, y * len * q - m * w], [x * len, y * len]], 'rgba(255,255,255,.45)', 0); };
  const two = (f) => { f(-1); f(1); };
  const gem = (x, y, r, p) => { P([[x, y - r * 1.3], [x + r, y], [x, y + r * 1.3], [x - r, y]], p.g); P([[x, y - r * 1.3], [x, y + r * 1.3], [x - r, y]], 'rgba(255,255,255,.45)', 0); glow(x, y, r * 3.6, p.g, 0.9); };
  const starP = (x, y, r, f, n, k) => { const p = []; n = n || 5; for (let i = 0; i < n * 2; i++) { const a = -Math.PI / 2 + (i * Math.PI) / n, q = i % 2 ? r * (k || 0.45) : r; p.push([x + Math.cos(a) * q, y + Math.sin(a) * q]); } P(p, f, 1.2); };

  /* ───────── Köpfe je Herkunft (Mittelpunkt 0,-60) ───────── */
  const eyes = (c, y) => { y = y || -59; [[2, -1], [9, 1]].forEach(([x, d]) => { g.fillStyle = '#fffaf0'; g.beginPath(); g.ellipse(x, y, 2.7, 2.9, 0, 0, 7); g.fill(); g.fillStyle = c || INK; g.beginPath(); g.ellipse(x + 0.7, y + 0.2, 1.7, 2.5, 0, 0, 7); g.fill(); g.lineCap = 'round'; g.lineWidth = 1.7; g.strokeStyle = 'rgba(30,14,20,.9)'; g.beginPath(); g.moveTo(x + d * 3.4, y - 4.6); g.lineTo(x - d * 2.2, y - 2.7); g.stroke(); }); };
  const HEAD = {
    glut: (p) => { P([[-13, -58], [-19, -74, -11, -84], [-8, -74, -3, -91], [3, -76, 9, -86], [15, -74, 13, -58]], p.h); P([[-7, -64], [-8, -73, -3, -78], [2, -72, 7, -76], [9, -70, 8, -64]], '#ffe58a', 0); C(0, -58, 12.5, p.s); P([[-12, -62], [-4, -70, 12, -64], [2, -68, -12, -62]], p.h, 0); eyes(); },
    frost: (p) => { P([[-13, -60], [-18, -44, -15, -34], [-9, -40, -7, -48]], p.h); C(0, -58, 12.5, p.s); P([[-13, -58], [-13, -74, 1, -73], [15, -72, 13, -61], [6, -68, -4, -66], [-9, -62, -13, -58]], p.h); P([[-7, -71], [-5, -82], [-1, -73], [2, -86], [6, -73], [10, -80], [11, -69]], '#bfeeff'); eyes('#1f5f8f'); },
    schatten: (p) => { P([[-15, -46], [-20, -74, 1, -80], [19, -74, 15, -46], [8, -42, 0, -43]], p.d); P([[-10, -48], [-12, -68, 2, -70], [14, -68, 12, -48], [6, -45, -4, -45]], '#0d0a16', 1.5); glow(2, -58, 9, p.g, 0.5); eyes(p.g); },
    wald: (p) => { L(-7, -70, -15, -84, '#c9a878', 2.6); L(-11, -77, -19, -78, '#c9a878', 2); L(7, -70, 14, -85, '#c9a878', 2.6); L(10, -77, 19, -79, '#c9a878', 2); C(0, -58, 12.5, p.s); P([[-14, -54], [-16, -73, 0, -73], [16, -72, 13, -60], [8, -68, 0, -66], [-7, -65, -14, -54]], p.h); P([[-12, -66], [-5, -76, 3, -69], [-4, -66, -12, -66]], p.l, 1.4); eyes(); },
    sturm: (p) => { C(0, -58, 12.5, p.s); P([[-14, -52], [-21, -66], [-13, -66], [-17, -80], [-6, -73], [-3, -88], [4, -74], [13, -83], [12, -70], [18, -67], [13, -60], [4, -66], [-6, -63]], p.h); eyes('#2a4aa0'); g.fillStyle = p.l; g.fillRect(-9, -53, 4, 2); },
    grab: (p) => { C(0, -60, 13, p.s); P([[-7, -51], [8, -51], [7, -43], [-5, -43]], p.s); g.fillStyle = '#14110f'; g.beginPath(); g.ellipse(-1, -60, 4, 4.6, 0, 0, 7); g.ellipse(9, -60, 3.4, 4.4, 0, 0, 7); g.fill(); g.fillRect(3.5, -54, 2, 3); [-2, 1.5, 5].forEach((x) => g.fillRect(x, -48, 1, 5)); glow(-1, -60, 6, p.g, 0.95); glow(9, -60, 6, p.g, 0.95); },
    uhrwerk: (p) => { P([[-12, -48], [-14, -70], [-6, -76], [8, -76], [14, -69], [13, -48]], p.m); P([[-12, -64], [14, -64], [14, -54], [-12, -54]], '#2a1a10', 1.5); C(4, -59, 4.6, '#ffe9b0', 1.4); glow(4, -59, 11, p.g, 0.7); L(-3, -76, -5, -87, p.l, 1.8); C(-5, -88, 3, '#ff8a4a', 1.4); },
    sterne: (p) => { P([[-13, -62], [-22, -44, -17, -30], [-9, -36, -6, -48]], p.h); C(0, -58, 12.5, p.s); P([[-14, -56], [-15, -75, 1, -74], [16, -73, 13, -60], [7, -69, -2, -67], [-9, -63, -14, -56]], p.h); starP(3, -74, 7, '#ffe9a0'); eyes('#6a2fa0'); },
    drache: (p) => { P([[-6, -70], [-14, -84, -22, -82], [-18, -74, -12, -62]], '#e8d8b0'); P([[4, -72], [3, -86, 10, -90], [11, -80, 11, -69]], '#e8d8b0'); P([[-13, -52], [-15, -74, 2, -74], [14, -73, 15, -63], [23, -60, 22, -53], [14, -48, 2, -46]], p.s); g.fillStyle = p.l; g.beginPath(); g.ellipse(6, -62, 3, 2.4, 0, 0, 7); g.fill(); g.fillStyle = INK; g.fillRect(5.4, -64.4, 1.5, 4.8); g.fillRect(18, -57, 2, 1.6); },
    gezeiten: (p) => { P([[-10, -62], [-25, -72], [-20, -58], [-25, -47], [-10, -52]], p.l); C(0, -58, 12.5, p.s); P([[-10, -67], [-8, -86, 6, -84], [3, -77, 11, -73], [5, -70, 8, -66]], p.h); eyes('#0f3f4a'); g.strokeStyle = p.h; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-9, -54); g.lineTo(-5, -53); g.moveTo(-9, -50); g.lineTo(-5, -49.5); g.stroke(); },
  };

  /* Sam: Basecap mit Schirm nach vorn, Dreitagebart */
  HEAD.sam = (p) => { P([[-13, -56], [-14, -66], [12, -66], [12, -60], [-8, -58], [-10, -51]], p.h); C(0, -57, 12.5, p.s); P([[-10, -53], [-4, -50, 2, -51], [8, -52, 11, -53], [9, -44, 0, -44], [-8, -44, -10, -53]], 'rgba(90,58,36,.5)', 0); eyes(INK, -57); g.beginPath(); g.moveTo(1, -49); g.quadraticCurveTo(6, -46, 10, -50); g.strokeStyle = INK; g.lineWidth = 1.7; g.stroke();
    P([[-14, -61], [-15, -80, 1, -80], [15, -79, 14, -62], [0, -66, -14, -61]], '#a5a084'); P([[10, -67], [25, -67, 30, -59], [20, -60, 9, -61]], '#8b866b'); C(0, -80, 2.2, '#5f5c47', 1.4); C(3, -71, 4.6, '#fff6e6', 1.2); g.fillStyle = '#a82a1e'; g.font = '900 8px "Segoe UI", sans-serif'; g.textAlign = 'center'; g.fillText('S', 3, -68); };

  /* ───────── Klassen: Rumpf und Waffen ───────── */
  const robe = (p, c) => { P([[-9, -46], [9, -46], [13, -26, 18, 0], [0, 4, -18, 0], [-13, -26, -9, -46]], c || p.m); P([[-3, -45], [3, -45], [6, -20, 7, 1], [0, 3, -7, 1], [-6, -20, -3, -45]], p.d, 0); L(-10, -28, 10, -28, p.l, 2); };
  const legs = (p) => { P([[-11, -20], [-2, -20], [-2, 0], [-13, 0]], p.d); P([[2, -20], [11, -20], [13, 0], [2, 0]], p.d); };
  const torso = (p, w, c) => { w = w || 12; P([[-w, -46], [w, -46], [w - 2, -18], [-w + 2, -18]], c || p.m); L(-w + 3, -21, w - 3, -21, p.l, 2.2); };
  const BODY = {
    bollwerk: (p) => { legs(p); torso(p, 15, '#7d8a94'); P([[-9, -44], [9, -44], [0, -26]], p.m, 1.6); C(-15, -43, 8, p.m); C(15, -43, 8, p.m); },
    ritter: (p) => { P([[-10, -46], [-24, -20, -20, 0], [0, -4, 6, -2], [8, -46]], p.m); legs(p); torso(p, 13, '#a8a08c'); P([[-7, -44], [7, -44], [5, -24], [0, -20], [-5, -24]], p.m, 1.6); C(-13, -44, 6.5, '#c8c0a8'); C(13, -44, 6.5, '#c8c0a8'); },
    klinge: (p) => { legs(p); torso(p, 11); P([[-11, -46], [6, -46], [11, -30], [-8, -19]], p.d, 1.4); },
    raufbold: (p) => { legs(p); torso(p, 15, p.s); P([[-15, -46], [-6, -46], [13, -19], [2, -18]], p.d, 1.6); P([[-22, -46], [-17, -56, -8, -47], [-13, -38, -22, -46]], '#8a6a4a'); P([[22, -46], [17, -56, 8, -47], [13, -38, 22, -46]], '#8a6a4a'); },
    schuetze: (p) => { P([[-16, -52], [-9, -55], [-6, -28], [-13, -26]], '#6a4a2a'); L(-15, -52, -17, -61, '#e8e0c8', 1.4); L(-12, -54, -12, -63, '#e8e0c8', 1.4); legs(p); torso(p, 10.5); P([[-11, -46], [11, -46], [7, -38], [-7, -38]], p.l, 1.4); },
    assassine: (p) => { legs(p); torso(p, 10, p.d); P([[-13, -49], [0, -44, 13, -49], [14, -42, 0, -37], [-14, -42, -13, -49]], p.m); P([[-12, -46], [-27, -38], [-24, -30], [-10, -40]], p.m); },
    magier: (p) => { robe(p); P([[-15, -47], [0, -40, 15, -47], [11, -39, 0, -34], [-11, -39, -15, -47]], p.l, 1.6); },
    priester: (p) => { robe(p, '#e9e2cc'); P([[-4, -45], [4, -45], [5, 1], [-5, 1]], p.m, 1.4); },
    beschwoerer: (p) => { robe(p, p.d); [-9, 0, 9].forEach((x, i) => { g.fillStyle = p.g; g.fillRect(x - 1.4, -14 + (i % 2) * 3, 2.8, 5); }); P([[-13, -48], [13, -48], [9, -36], [-9, -36]], p.m, 1.6); },
    alchemist: (p) => { legs(p); torso(p, 12, '#8a6a48'); L(-10, -44, 9, -24, '#3a2a1a', 3); [[-6, -38, '#a8e04a'], [0, -32, '#ff9a5a'], [6, -26, '#7ad0ff']].forEach(([x, y, c]) => C(x, y, 3, c, 1.2)); },
  };
  BODY.sam = (p) => { P([[-11, -20], [-2, -20], [-2, -3], [-12, -3]], '#4a6a9a'); P([[2, -20], [11, -20], [12, -3], [2, -3]], '#4a6a9a'); P([[-14, -5], [-2, -5], [-1, 1], [-14, 1]], '#f4efe2'); P([[2, -5], [12, -5], [16, 1], [2, 1]], '#f4efe2'); P([[-13, -47], [13, -47], [12, -17], [-12, -17]], p.m); P([[-11, -48], [0, -40, 11, -48], [8, -37, 0, -35], [-8, -37, -11, -48]], p.d, 1.6); P([[-7, -28], [7, -28], [9, -19], [-9, -19]], p.d, 1.4); L(-3, -38, -3, -31, p.l, 1.2); L(3, -38, 3, -31, p.l, 1.2); };
  const arm = (x1, y1, x2, y2, p) => { L(x1, y1, x2, y2, p.s, 5.5); C(x2, y2, 3.6, p.s, 1.6); };
  const WEAPON = {
    bollwerk: (p) => { L(-15, -38, -22, -26, '#7d8a94', 6); P([[5, -48], [32, -48], [33, -22, 19, -6], [4, -22, 5, -48]], p.m, 2.6); P([[10, -43], [27, -43], [27, -25, 19, -14], [10, -25, 10, -43]], p.d, 1.4); C(18.5, -31, 5.5, p.l, 1.6); },
    ritter: (p) => { L(20, 2, 32, -76, '#8a6a4a', 3); P([[28, -74], [37, -72], [35, -94]], '#e4e8ea'); P([[30, -72], [30, -56], [14, -60], [22, -65], [14, -71]], p.l, 1.6); arm(12, -40, 24, -32, p); P([[-26, -42], [-9, -42], [-9, -24, -17, -16], [-26, -24, -26, -42]], p.d); C(-17.5, -32, 3.5, p.l, 1.4); },
    klinge: (p) => { arm(-10, -40, -17, -28, p); P([[21, -34], [38, -74], [44, -80], [43, -70], [26, -31]], '#e6ebee'); L(17, -37, 29, -29, p.l, 3); arm(10, -40, 21, -30, p); },
    raufbold: (p) => { arm(-13, -40, -21, -27, p); L(18, -10, 32, -68, '#7a5a3a', 4); P([[25, -66], [36, -84, 48, -70], [48, -56, 38, -50], [36, -58, 25, -66]], '#c8ced2'); arm(13, -40, 24, -32, p); },
    schuetze: (p) => { g.lineCap = 'round'; g.beginPath(); g.moveTo(18, -72); g.quadraticCurveTo(42, -40, 18, -8); g.strokeStyle = INK; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#a87a44'; g.lineWidth = 3.6; g.stroke(); g.beginPath(); g.moveTo(18, -72); g.lineTo(10, -40); g.lineTo(18, -8); g.strokeStyle = '#e8e0c8'; g.lineWidth = 1.2; g.stroke(); L(8, -40, 38, -40, '#d8c8a0', 1.6); P([[36, -44], [45, -40], [36, -36]], p.g, 1.4); arm(9, -41, 27, -40, p); },
    assassine: (p) => { P([[-23, -28], [-38, -44], [-41, -50], [-34, -47], [-19, -33]], '#dfe5e8'); arm(-9, -40, -20, -30, p); P([[22, -34], [40, -46], [48, -48], [43, -41], [26, -29]], '#dfe5e8'); arm(9, -40, 23, -31, p); },
    magier: (p) => { L(22, 2, 25, -66, '#6a4a34', 3); P([[17, -66], [15, -78, 25, -84], [35, -78, 33, -66], [28, -72, 25, -72], [21, -72, 17, -66]], p.l, 1.8); glow(25, -76, 17, p.g, 0.85); C(25, -77, 5.5, p.g, 1.6); arm(9, -40, 23, -34, p); arm(-9, -40, -18, -30, p); },
    priester: (p) => { L(22, 2, 24, -62, '#c8a860', 3); C(24, -73, 10, null, 5.5); g.beginPath(); g.arc(24, -73, 10, 0, 7); g.strokeStyle = '#ffd97a'; g.lineWidth = 3; g.stroke(); C(24, -73, 4, '#fff4c8', 1.4); glow(24, -73, 19, '#ffe9a0', 0.6); arm(9, -40, 23, -34, p); arm(-9, -40, -17, -32, p); },
    beschwoerer: (p) => { arm(-9, -40, -20, -40, p); arm(9, -40, 21, -44, p); P([[14, -58], [26, -62], [38, -58], [38, -45], [26, -49], [14, -45]], '#efe6cc', 2); L(26, -62, 26, -49, p.d, 1); glow(26, -68, 16, p.g, 0.8); starP(26, -70, 5.5, p.g, 4, 0.35); glow(-22, -48, 12, p.g, 0.7); C(-22, -48, 4, p.g, 1.2); },
    alchemist: (p) => { arm(-11, -40, -20, -28, p); arm(11, -40, 23, -44, p); P([[21, -62], [29, -62], [29, -54], [37, -42, 25, -39], [13, -42, 21, -54]], 'rgba(220,240,240,.85)'); P([[17, -48], [33, -48], [35, -40, 25, -40], [15, -40, 17, -48]], '#a4e23e', 1); C(25, -66, 2.4, '#c8f07a', 1); C(29, -71, 1.8, '#c8f07a', 1); },
  };

  WEAPON.sam = (p) => WEAPON.klinge(p);

  /* ───────── Besondere Körper ───────── */
  const SPECIAL = {
    golem: (p) => { P([[-16, -20], [-3, -20], [-4, 0], [-20, 0]], p.d); P([[3, -20], [16, -20], [20, 0], [4, 0]], p.d); P([[-24, -54], [-12, -64], [14, -64], [25, -52], [18, -18], [-18, -18]], p.m); P([[-24, -54], [-12, -64], [2, -64], [-6, -44], [-20, -38]], p.l, 0); P([[-36, -48], [-24, -58], [-18, -44], [-24, -14], [-38, -16]], p.m); P([[36, -48], [24, -58], [18, -44], [24, -14], [40, -16]], p.m); P([[-10, -62], [-8, -80], [9, -81], [14, -62]], p.m); glow(3, -70, 13, p.g, 0.8); g.fillStyle = p.g; g.fillRect(-3, -73, 4, 4); g.fillRect(6, -73, 4, 4); C(0, -40, 6, p.g, 1.8); glow(0, -40, 16, p.g, 0.7); },
    tree: (p) => { P([[-12, -46], [-13, -16, -26, 2], [-10, -4, -4, 2], [0, -5, 6, 2], [14, -4, 26, 2], [12, -18, 13, -46]], '#7a5534'); L(-11, -38, -29, -52, '#7a5534', 6); L(-27, -50, -33, -40, '#7a5534', 3); L(11, -38, 29, -54, '#7a5534', 6); L(27, -52, 35, -44, '#7a5534', 3); C(-15, -66, 15, p.m); C(15, -67, 15, p.m); C(0, -78, 17, p.l); C(-3, -62, 12, p.m, 0); g.fillStyle = '#1c120a'; g.beginPath(); g.ellipse(-4, -39, 3, 4, 0, 0, 7); g.ellipse(6, -39, 3, 4, 0, 0, 7); g.fill(); glow(-4, -39, 6, '#ffe98a', 0.9); glow(6, -39, 6, '#ffe98a', 0.9); g.beginPath(); g.moveTo(-5, -27); g.quadraticCurveTo(1, -23, 7, -27); g.strokeStyle = '#1c120a'; g.lineWidth = 2; g.stroke(); },
    beast: (p) => { P([[-28, -34], [-44, -42, -42, -22], [-36, -26, -28, -24]], p.m); [[-24, p.d], [10, p.d], [-15, p.m], [19, p.m]].forEach(([x, c]) => P([[x - 5, -22], [x + 6, -22], [x + 6, 0], [x - 6, 0]], c)); P([[-32, -34], [-24, -54, 2, -50], [22, -54, 26, -36], [22, -14, -4, -16], [-30, -14, -32, -34]], p.m); P([[-26, -44], [-20, -58], [-13, -49], [-6, -60], [0, -50], [8, -61], [13, -50]], p.d); P([[8, -48], [12, -68, 28, -64], [38, -58, 45, -47], [42, -38, 28, -37], [12, -36, 8, -48]], p.m); P([[13, -62], [13, -76], [23, -65]], p.d); P([[24, -64], [28, -76], [32, -62]], p.d); g.fillStyle = p.g; g.beginPath(); g.ellipse(28, -54, 2.8, 2.4, 0, 0, 7); g.fill(); C(43, -47, 2.6, INK, 0); P([[32, -40], [34, -34], [37, -40]], '#fff', 1); },
    dragon: (p) => { P([[-4, -46], [-24, -88], [-46, -72], [-38, -62], [-44, -50], [-28, -50], [-26, -38]], p.d); g.strokeStyle = p.l; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-8, -46); g.lineTo(-26, -82); g.moveTo(-12, -44); g.lineTo(-40, -68); g.stroke(); P([[-20, -22], [-42, -14, -46, 0], [-34, -4, -18, -6]], p.m); P([[-16, -18], [-2, -18], [0, 0], [-18, 0]], p.d); P([[6, -18], [18, -18], [21, 0], [5, 0]], p.d); P([[-22, -24], [-20, -50, 0, -50], [18, -52, 20, -30], [18, -10, -2, -10], [-22, -10, -22, -24]], p.m); P([[2, -44], [16, -40, 17, -22], [10, -12, 0, -12], [8, -28, 2, -44]], p.l, 1.4); P([[2, -42], [0, -66, 14, -74], [26, -80, 32, -70], [48, -66, 47, -58], [36, -52, 24, -54], [18, -48, 18, -38]], p.m); P([[12, -72], [0, -84], [-3, -92], [12, -88], [21, -76]], '#ecdcb4'); g.fillStyle = '#ffe27a'; g.beginPath(); g.ellipse(27, -67, 3.2, 2.6, 0, 0, 7); g.fill(); g.fillStyle = INK; g.fillRect(26.6, -69, 1.6, 4); g.fillRect(42, -62, 2, 2); P([[34, -55], [36, -49], [39, -55.5]], '#fff', 1); },
    bird: (p) => { P([[-6, -44], [-20, -84], [-50, -88], [-42, -74], [-46, -64], [-34, -58], [-34, -48], [-16, -36]], p.d); P([[-16, -30], [-38, -20], [-32, -30], [-40, -34], [-18, -40]], p.m); L(-3, -14, -6, 0, '#d8a850', 2.6); L(6, -14, 6, 0, '#d8a850', 2.6); P([[-18, -34], [-14, -56, 6, -54], [22, -52, 18, -30], [12, -12, -4, -12], [-18, -14, -18, -34]], p.m); P([[4, -44], [18, -42, 15, -26], [8, -14, 0, -16]], p.l, 0); C(15, -61, 11.5, p.m); P([[24, -66], [40, -57], [24, -53]], '#e8b850'); P([[6, -68], [-6, -80], [8, -76], [6, -88], [17, -72]], p.l, 1.6); g.fillStyle = p.g; g.beginPath(); g.arc(19, -63, 2.8, 0, 7); g.fill(); P([[2, -46], [26, -92], [40, -98], [38, -82], [44, -76], [34, -66], [34, -56], [12, -38]], p.m); },
    crab: (p) => { [-26, -17, 17, 26].forEach((x) => { L(x * 0.6, -16, x, -10, p.d, 4); L(x, -10, x * 1.15, 0, p.d, 3); }); P([[-28, -22], [-24, -48, 0, -48], [24, -48, 28, -22], [14, -8, 0, -8], [-14, -8, -28, -22]], p.m); P([[-19, -28], [-14, -42, 0, -42], [6, -42, 8, -36], [-8, -36, -19, -28]], p.l, 0); [-10, 2, 13].forEach((x) => P([[x - 4, -44], [x, -55], [x + 5, -43]], p.d, 1.6)); L(-6, -26, -6, -32, p.d, 2); L(7, -26, 7, -32, p.d, 2); C(-6, -24, 4, '#fff', 1.6); C(7, -24, 4, '#fff', 1.6); C(-5, -24, 1.8, INK, 0); C(8, -24, 1.8, INK, 0); P([[22, -30], [30, -56, 46, -50], [40, -46, 42, -42], [48, -44, 48, -36], [38, -24, 22, -30]], '#e8836a'); P([[-22, -28], [-34, -46, -44, -40], [-38, -36, -40, -32], [-46, -32, -44, -26], [-34, -18, -22, -28]], '#e8836a'); },
    squid: (p) => { [[-24, -44], [-12, -20], [12, 20], [24, 44]].forEach(([a, b], i) => { g.lineCap = 'round'; g.beginPath(); g.moveTo(a * 0.6, -26); g.quadraticCurveTo(b * 1.1, -14, b, i % 2 ? 2 : -4); g.strokeStyle = INK; g.lineWidth = 12; g.stroke(); g.strokeStyle = p.d; g.lineWidth = 8; g.stroke(); }); P([[-24, -30], [-30, -72, 0, -86], [30, -72, 24, -30], [12, -16, 0, -20], [-12, -16, -24, -30]], p.m); P([[-16, -56], [-12, -76, 2, -79], [0, -66, -16, -56]], p.l, 0); [[-6, 0], [9, 0]].forEach(([x]) => { C(x, -42, 6, '#fff2b0', 1.8, 7); C(x + 1.4, -41, 2.4, INK, 0, 4.5); }); [[-14, -30], [0, -26], [14, -30]].forEach(([a, b]) => L(a, b, a * 1.3, -4, p.m, 7)); glow(1, -42, 26, p.g, 0.28); },
    tentacle: (p) => { g.lineCap = 'round'; [[16, INK], [12, p.m]].forEach(([w, c]) => { g.beginPath(); g.moveTo(-4, 0); g.bezierCurveTo(-22, -34, 26, -40, 4, -66); g.quadraticCurveTo(-6, -80, 10, -82); g.strokeStyle = c; g.lineWidth = w; g.stroke(); }); [[-6, -16], [2, -32], [10, -46], [8, -60]].forEach(([x, y], i) => C(x, y, 3.4 - i * 0.4, p.l, 1.2)); C(-2, 0, 15, p.d, 2, 5); },
    orb: (p) => { glow(0, -42, 34, p.g, 0.55); L(-16, -42, -30, -52, p.l, 3); L(16, -42, 30, -52, p.l, 3); C(-31, -53, 9, 'rgba(255,255,255,.55)', 1.4, 3); C(31, -53, 9, 'rgba(255,255,255,.55)', 1.4, 3); C(0, -42, 16, p.m); C(0, -42, 9, p.d, 1.6); C(1, -42, 5, p.g, 1); L(0, -26, 0, -20, p.l, 3); },
    blob: (p) => { P([[-26, -2], [-30, -34, -6, -44], [2, -52, 10, -42], [30, -30, 27, -2], [0, 4, -26, -2]], p.m); P([[-16, -24], [-14, -36, -4, -37], [-8, -28, -16, -24]], '#e8fffa', 0); starP(12, -16, 7, p.l, 4, 0.4); eyes(INK, -24); },
  };
  /* ───────── Anschluss für figures.js und items.js ───────── */
  const kit = (Art.kit = { P, C, L, Q2, glow, at, blade, shard, two, starP, gem, eyes, legs, arm, withTone, EVO: {}, tint, INK, PAL, HEAD, SPECIAL, g: () => g, WPN: {}, HATS: {}, FACES: {}, BODY2: {}, UNDER: {}, OVER: {}, LOOK: {}, anchor: {} });
  const crown = (y) => P([[-11, y], [-14, y - 14], [-6, y - 8], [0, y - 18], [6, y - 8], [14, y - 14], [11, y]], '#ffd65a');
  const HATY = { golem: -80, tree: -92, dragon: -80, squid: -82, bird: -72 };

  function figure(d, st) {
    const k = d.look || {}, org = k.pal || (d.traits || [])[0] || 'grab', K0 = kit.LOOK[d.id], e = (st > 1 && (kit.EVO[d.id] || {})[st]) || {}, p = Object.assign({ st }, PAL[org], K0 && K0.c, e.c);
    const cls = k.cls || (d.traits || []).find((t) => BODY[t]) || 'klinge';
    if (d.cost === 5) glow(0, -46, 62, p.g, 0.34);
    if (e.back) e.back(p);
    if (!e.back && k.wings === 1) two((s) => P([[s * 6, -44], [s * 30, -86], [s * 54, -90], [s * 46, -74], [s * 52, -62], [s * 38, -54], [s * 40, -40], [s * 14, -30]], '#ffb040'));
    if (!e.back && k.wings === 2) two((s) => P([[s * 6, -44], [s * 26, -82], [s * 50, -78], [s * 40, -62], [s * 48, -46], [s * 32, -46], [s * 32, -30], [s * 12, -32]], '#2a1a4a'));
    const [ex, ey, es] = e.at || [0, 0, 1], S = es || 1;
    const one = () => { g.save(); g.translate(ex, ey); g.scale(S, S); person(); g.restore(); };
    (e.echo || []).forEach(([dx, al, t]) => { g.save(); g.globalAlpha = al; g.translate(dx, 0); withTone(t, one); g.restore(); });
    withTone(e.tone, one);
    if (e.front) e.front(p);
    function person() {
      const hats = () => {
        if (k.hat === 'crown' && !e.bare) { const x = k.body === 'dragon' || k.body === 'bird' ? 14 : 0; at(x, 0, 1, () => crown(HATY[k.body] || -70)); }
        if (k.hat === 'halo') { g.beginPath(); g.ellipse(0, -84, 17, 5, 0, 0, 7); g.strokeStyle = '#6a4a10'; g.lineWidth = 5; g.stroke(); g.strokeStyle = '#ffe9a0'; g.lineWidth = 3; g.stroke(); glow(0, -84, 24, '#ffe9a0', 0.6); }
        if (k.hat === 'beak') { P([[2, -62], [27, -50], [2, -50]], '#d8c8a0'); P([[-17, -68], [17, -68], [17, -72], [10, -73], [9, -87], [-9, -87], [-10, -73], [-17, -72]], '#1d1a18'); }
      };
      const body = e.body || k.body;
      if (body) { SPECIAL[body](p); hats(); return; }
      if (K0) {
        const K = Object.assign({}, K0, e), [bx, bh, hk] = K.b || [1, 1, 1], ty = 46 * (bh - 1) * 1.12;
        if (K.up) { glow(0, -2, 22, p.g, 0.6); g.save(); g.translate(0, -K.up); }
        const hand = (n, x, y, s, r) => at(x, y, s, () => kit.WPN[n](p, st), r), sc = K.ws || [0, 1, 1.08, 1.16][st];
        g.save(); g.scale(1.06 * bx, 1.12 * bh); if (K.u) kit.UNDER[K.u](p); K.d ? kit.BODY2[K.d](p) : BODY[cls](p); if (K.o) kit.OVER[K.o](p); g.restore();
        if (K.w2) { arm(-11 * bx, -44 * bh, -21 * bx, -34 * bh, p); if (K.w2 === 'towershield' || K.w2 === 'cogshieldless') hand(K.w2, -20 * bx, -32 * bh, sc * 0.78); else { g.save(); g.translate(-21 * bx, -34 * bh); g.scale(-1, 1); hand(K.w2, 0, 0, sc * 0.86, 0.3); g.restore(); } }
        g.save(); g.translate(0, -51.5 - ty); g.scale(0.88 * hk, 0.88 * hk); g.translate(0, 46);
        if (K.f !== 'none') (K.f ? kit.FACES[K.f] : HEAD[org])(p); if (K.h) kit.HATS[K.h](p); if (k.hat && (k.hat !== 'crown' || !K.h)) hats(); if (e.top) e.top(p); g.restore();
        if (K.w && kit.WPN[K.w]) { if (!K.w2) arm(-11 * bx, -44 * bh, -19 * bx, -32 * bh, p); hand(K.w, 24 * bx, -36 * bh, sc, K.wr != null ? K.wr : K.w === 'crossbow' || K.w === 'musket' || K.w === 'harpoon' || K.w === 'book' || K.w === 'scope' ? 0 : 0.14); arm(11 * bx, -44 * bh, 24 * bx, -36 * bh, p); }
        else if (K.w !== null) { g.save(); g.scale(1.06 * bx, 1.12 * bh); WEAPON[cls](p); g.restore(); }
        if (K.up) g.restore(); return;
      }
      /* Kleinerer Kopf, längerer Körper: wirkt erwachsener und heldenhafter */
      g.save(); g.scale(1.06, 1.12); BODY[cls](p); g.restore();
      g.save(); g.translate(0, -51.5); g.scale(0.88, 0.88); g.translate(0, 46);
      HEAD[org](p); if (e.top) e.top(p); hats(); g.restore();
      g.save(); g.scale(1.06, 1.12); if (e.wf) e.wf(p); else WEAPON[cls](p); g.restore();
    }
  }

  /* ───────── Zwischenspeicher für fertige Figuren ───────── */
  const cache = {}, W = 216, H = 196, OX = 108, OY = 172;
  Art.W = W; Art.H = H; Art.OX = OX; Art.OY = OY; Art.GROW = [1, 1, 1, 0.94];
  const layer = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  /* Weichzeichnen durch Verkleinern: schnell und in jedem Browser gleich */
  const blur = (c, r) => { const f = Math.max(1, r), w = Math.max(1, Math.round(c.width / f)), h = Math.max(1, Math.round(c.height / f)); let s = c; for (let k = 2; k < f; k *= 2) { const t = layer(Math.ceil(c.width / k), Math.ceil(c.height / k)), y = t.getContext('2d'); y.drawImage(s, 0, 0, t.width, t.height); s = t; } const t = layer(w, h); t.getContext('2d').drawImage(s, 0, 0, w, h); const o = layer(c.width, c.height), x = o.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(t, 0, 0, o.width, o.height); return o; };
  const px = (c, w, h) => c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  /* Graphic Novel: harte Licht- und Schattenflächen, Schraffur im Halbschatten, Farbkante nur am äußeren Rand.
     w und h müssen ganzzahlig sein. */
  function ink(a, n, w, h, Q, glowCol) {
    const ax = a.getContext('2d', { willReadFrequently: true }), I = ax.getImageData(0, 0, w, h), D = I.data, G = px(blur(a, 5 * Q), w, h), R = px(blur(a, 2.2 * Q), w, h), N = px(blur(n, 1.1 * Q), w, h), e = [1, 3, 5].map((i) => parseInt((glowCol[0] === '#' ? glowCol : '#ffffff').substr(i, 2), 16)), s = Math.max(1, Math.round(2 * Q)), W4 = w * 4, per = 3.3 * Q, em = Math.max(e[0], e[1], e[2]) || 1, c = [0, 0, 0];
    for (let y = s; y < h - s; y++) for (let z = s; z < w - s; z++) {
      const i = (y * w + z) * 4; if (D[i + 3] < 8) continue;
      const gu = (G[i - s * 4 + 3] - G[i + s * 4 + 3]) / 110, gv = (G[i - s * W4 + 3] - G[i + s * W4 + 3]) / 110; let u = gu, v = gv; if (N[i + 3] > 40) { u += (N[i] / 127.5 - 1) * 0.8; v += (N[i + 1] / 127.5 - 1) * 0.8; }
      const m = u * u + v * v; if (m > 0.93) { const q = Math.sqrt(0.93 / m); u *= q; v *= q; } const f = Math.sqrt(1 - u * u - v * v), lit = -0.56 * u - 0.5 * v + 0.6 * f;
      const r0 = D[i], g0 = D[i + 1], b0 = D[i + 2], lum = r0 * 0.3 + g0 * 0.59 + b0 * 0.11; if (lum < 24) { D[i] = 10; D[i + 1] = 6; D[i + 2] = 20; continue; }
      const mx = Math.max(r0, g0, b0), mn = Math.min(r0, g0, b0), metal = mx - mn < 40 && mx > 120, hat = (z + y * 0.72) % per;
      let k = 1.04, sat = 1.34, cool = 0;
      if (gu * 0.9 - gv * 0.2 > 0.3 && R[i + 3] < 228) { const q = 255 / em; D[i] = Math.min(255, e[0] * q * 0.9 + 18); D[i + 1] = Math.min(255, e[1] * q * 0.9 + 18); D[i + 2] = Math.min(255, e[2] * q * 0.9 + 18); continue; }
      if (lit > 0.9) { k = metal ? 1.5 : 1.3; sat = 1.1; } else if (lit < 0.1) { k = 0.17; sat = 0.9; cool = 16; } else if (lit < 0.36) { k = hat < per * 0.4 ? 0.17 : 0.6; sat = 1.2; cool = hat < per * 0.4 ? 14 : 8; }
      c[0] = (lum + (r0 - lum) * sat) * k + cool * 0.5 + (lit > 0.9 ? 16 : 0); c[1] = (lum + (g0 - lum) * sat) * k + (lit > 0.9 ? 14 : 0); c[2] = (lum + (b0 - lum) * sat) * k + cool + (lit > 0.9 ? 8 : 0);
      D[i] = Math.max(0, Math.min(255, c[0])); D[i + 1] = Math.max(0, Math.min(255, c[1])); D[i + 2] = Math.max(0, Math.min(255, c[2]));
    }
    ax.putImageData(I, 0, 0);
  }
  Art.ink = ink; Art.blur = blur; Art.layer = layer;
  /* Kräftige Außenlinie, unten rechts dicker wie mit dem Pinsel gezogen */
  function edge(x, a, w, h, Q, t) { t = t || 1; const m = layer(w, h), mx = m.getContext('2d'); mx.drawImage(a, 0, 0); mx.globalCompositeOperation = 'source-in'; mx.fillStyle = INKC; mx.fillRect(0, 0, w, h); for (let i = 0; i < 16; i++) x.drawImage(m, (Math.cos(i * 0.3927) * 1.75 + 0.5) * Q * t, (Math.sin(i * 0.3927) * 1.75 + 0.6) * Q * t); }
  /* Zeichnet beliebige Entwürfe mit derselben Tusche (Gegenstände, Zauber) */
  Art.studio = (w, h, Q, ox, oy, f, glowCol, line) => {
    w = Math.round(w * Q); h = Math.round(h * Q); const a = layer(w, h), b = layer(w, h), n = layer(w, h), c = layer(w, h), ax = a.getContext('2d', { willReadFrequently: true }), og = g, ol = gl, on = nl; ax.scale(Q, Q); ax.translate(ox, oy); ax.lineJoin = 'round'; g = ax; gl = b.getContext('2d'); nl = n.getContext('2d', { willReadFrequently: true }); f(); g = og; gl = ol; nl = on;
    ink(a, n, w, h, Q, glowCol); const x = c.getContext('2d'); x.drawImage(b, 0, 0); edge(x, a, w, h, Q, line); x.drawImage(a, 0, 0); return c;
  };
  /* Schlagschatten: Umriss der Figur, klein und dunkel */
  Art.shadow = (id, star) => { star = star || 1; const key = id + star + 'sh'; if (cache[key]) return cache[key]; const c = layer(W, H), x = c.getContext('2d'); if ('filter' in x) x.filter = 'blur(1.6px)'; x.drawImage(sprite(id, 0, star), 0, 0, W, H); x.filter = 'none'; x.globalCompositeOperation = 'source-in'; x.fillStyle = '#070420'; x.fillRect(0, 0, W, H); return (cache[key] = c); };
  /* Vorarbeit: höchstens eine neue Figur je Bild, damit der Kampf nicht ruckelt */
  Art.has = (id, star) => !!cache[id + (star || 1) + 'q2.5'];
  Art.warm = (L) => { const u = L.find((x) => !Art.has(x.id, x.star) || !cache[x.id + (x.star || 1) + 'q2.5!']); if (u) sprite(u.id, 1, u.star || 1); return !!u; };
  function sprite(id, flash, star, Q) {
    star = star || 1; Q = Q || 2.5; const key = id + star + 'q' + Q + (flash ? '!' : ''); if (cache[key]) return cache[key];
    const w = Math.round(W * Q), h = Math.round(H * Q), c = layer(w, h), x = c.getContext('2d');
    if (flash) { x.drawImage(sprite(id, 0, star, Q), 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); return (cache[key] = c); }
    const d = AB.UNITS[id], p = PAL[(d.look && d.look.pal) || (d.traits || [])[0] || 'grab'], a = layer(w, h), b = layer(w, h), n = layer(w, h), ax = a.getContext('2d', { willReadFrequently: true }), og = g, ol = gl;
    ax.scale(Q, Q); ax.translate(OX, OY); ax.lineJoin = 'round'; g = ax; gl = b.getContext('2d'); nl = n.getContext('2d', { willReadFrequently: true }); figure(d, star); g = og; gl = ol; nl = null;
    ink(a, n, w, h, Q, p.g); x.globalAlpha = 0.85; x.drawImage(b, 0, 0); edge(x, a, w, h, Q); x.drawImage(a, 0, 0); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.16; x.drawImage(b, 0, 0);
    return (cache[key] = c);
  }
  Art.sprite = sprite;
  /* Wirkliche Höhe der Figur über dem Boden, aus dem Bild gemessen (Leuchten zählt nicht) */
  const tops = {};
  Art.top = (id, star) => { star = star || 1; const key = id + star; if (tops[key]) return tops[key]; const a = W / 2, b = H / 2, c = layer(a, b), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(sprite(id, 0, star), 0, 0, a, b); const D = x.getImageData(0, 0, a, b).data; let y = 0; for (; y < b; y++) { let n = 0; for (let i = 0; i < a; i++) if (D[(y * a + i) * 4 + 3] > 225) n++; if (n >= 4) break; } return (tops[key] = Math.max(48, OY - y * 2)); };
  /* ctx: Füße bei (0,0) */
  Art.draw = (ctx, id, s, face, flash, star, Q) => { ctx.save(); ctx.scale((face < 0 ? -1 : 1) * s, s); ctx.drawImage(sprite(id, false, star, Q), -OX, -OY, W, H); if (flash > 0) { ctx.globalAlpha *= flash; ctx.drawImage(sprite(id, true, star, Q), -OX, -OY, W, H); } ctx.restore(); };
  /* Porträt für Karten: Bühnenlicht in Herkunftsfarbe */
  Art.portrait = (cv, id, w, h, star, full) => {
    const r = Math.min(2, (typeof devicePixelRatio === 'number' && devicePixelRatio) || 1) || 1; cv.width = w * r; cv.height = h * r; cv.style.width = w + 'px'; cv.style.height = h + 'px'; star = star || 1;
    const x = cv.getContext('2d'), d = AB.UNITS[id], p = PAL[(d.look && d.look.pal) || (d.traits || [])[0] || 'grab']; x.scale(r, r);
    x.fillStyle = tint(p.d, -0.5); x.fillRect(0, 0, w, h);
    const q = Math.max(w, h), a = w * 0.58, b = h * 0.42; [[0.56, tint(p.d, -0.1)], [0.4, p.d], [0.25, tint(p.m, -0.12)]].forEach(([k, c]) => { x.fillStyle = c; x.beginPath(); x.arc(a, b, q * k, 0, 7); x.fill(); });
    x.save(); x.strokeStyle = tint(p.d, -0.75); x.lineWidth = Math.max(0.8, q / 90); x.globalAlpha = 0.6; x.beginPath(); for (let i = -h; i < w + h; i += q / 22) { x.moveTo(i, h); x.lineTo(i + h * 0.72, h * 0.28 - i * 0.12); } x.stroke(); x.restore();
    const s = (full ? h / (star === 3 ? 172 : star === 2 ? 142 : 118) : Math.max(w / 92, h / 80)), big = d.look && d.look.body;
    x.translate(w * (full === 2 ? 0.6 : 0.5), full ? h * 0.95 : big ? h * 0.98 : h * 1.24); x.scale(s * (big && !full ? 0.86 : 1), s * (big && !full ? 0.86 : 1)); x.drawImage(sprite(id, 0, star), -OX, -OY, W, H);
  };

  /* ───────── Symbole (24×24) ───────── */
  const I = {
    disk: 'M3 3h14l4 4v14H3zM7 5v5h9V5zM12.500 6h2v3h-2zM7 13v6h10v-6z',
    flame: 'M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-2 1-4 2.500-5 0 2 1 3 2 3C12 9 10 6 12 2z',
    flake: 'M11 2h2v5l3-2 1 1.700-4 2.600v1.700l1.500-.9.3-4.700 2 .1-.2 3.500 4.300-2.500 1 1.700-4.300 2.500 3.200 1.500-.9 1.800-4.300-2.200L14 12l1.600.9 4.300-2.200.9 1.800-3.200 1.500 4.300 2.500-1 1.700-4.300-2.500.2 3.500-2 .1-.3-4.700L13 13.700v1.700l4 2.600-1 1.700-3-2v4.300h-2v-4.300l-3 2-1-1.700 4-2.600v-1.700l-1.500.9-.3 4.700-2-.1.2-3.500-4.300 2.500-1-1.700 4.300-2.500-3.200-1.500.9-1.800 4.300 2.200L10 12l-1.600-.9-4.300 2.200-.9-1.800L6.400 10 2.100 7.500l1-1.700 4.300 2.500-.2-3.500 2-.1.300 4.700 1.500.9V8.600L7 6l1-1.700 3 2z',
    moon: 'M15 2a10 10 0 1 0 7 14A8.500 8.500 0 0 1 15 2z',
    leaf: 'M21 3C10 3 4 8 4 15c0 1 .2 2 .5 2.800L2 21l1.500 1.200L6 19c7 3 15-3 15-16zM8 16c2-4 5-6.500 9-9-3 3.500-5 6.500-9 9z',
    bolt: 'M14 1L4 14h6l-2 9 12-14h-7z',
    skull: 'M12 2a9 9 0 0 0-9 9c0 3 1.500 5 4 6.500V21h2.500v-2h1.500v2h2v-2h1.500v2H17v-3.500c2.500-1.500 4-3.500 4-6.500a9 9 0 0 0-9-9zM8.500 9a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600zm7 0a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600zM12 13l1.300 3h-2.600z',
    gear: 'M10 2h4l.6 2.700 1.900.8L19 4l2.500 2.700-1.600 2.300.7 1.700 2.400.6v3.600l-2.600.6-.8 1.800L21 19.600 18.300 22 16 20.600l-1.700.7L13.700 23h-3.600l-.6-2.300-1.800-.8L5.300 21.300 2.700 18.700l1.500-2.300-.8-1.900L1 14v-3.700l2.500-.5.8-1.800L2.900 5.600 5.500 3l2.300 1.500 1.700-.7zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z',
    star: 'M12 1.500l3 7 7.500.6-5.700 5 1.800 7.400L12 17.500l-6.600 4 1.800-7.400-5.700-5 7.500-.6z',
    claw: 'M4 3c4 3 6 8 5 18-4-5-6-11-5-18zm7-1c4 4 5 9 3 19-3-6-4-12-3-19zm7 1c3 5 3 10 0 17-2-6-2-11 0-17z',
    wave: 'M2 15c3-9 9-12 15-10-3 0-5 2-4 4 2 3 6 2 9 0-1 6-5 8-8 8-4 0-4-3-7-3-2 0-3 1-5 1zm0 3c3-2 5-1 7 0s5 2 13-1v3c-7 3-10 2-13 1s-4-1-7 1z',
    shield: 'M12 2l9 3v7c0 5-4 8.500-9 10-5-1.500-9-5-9-10V5z',
    sword: 'M21 2l-1 5L10.500 16.500l2 2-1.500 1.500-2.700-2.700L4.500 21 3 19.500l3.700-3.800L4 13l1.500-1.500 2 2L17 4z',
    bow: 'M4 2c10 0 18 8 18 18l-2-1C19 11 13 5 5 4zM3 21l1-5 2.500 1L17 6.500 17.500 7 7 17.500 8 20z',
    orb: 'M12 2a8 8 0 0 0-4.500 14.600L6 22h12l-1.500-5.400A8 8 0 0 0 12 2zm-3 5c1-1.500 2.500-2 4-2-2 1-3 2.500-3.500 4.500C8.700 9 8.500 8 9 7z',
    dagger: 'M20 2L9 11l-2-1-1.500 1.500L8 14l-5 5 2 2 5-5 2.500 2.500L14 17l-1-2z',
    sun: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM11 1h2v4h-2zm0 18h2v4h-2zM1 11h4v2H1zm18 0h4v2h-4zM4 5.400L5.400 4l2.800 2.800-1.400 1.400zM15.800 17.200l1.400-1.400L20 18.600 18.600 20zM4 18.600l2.800-2.800 1.400 1.400L5.400 20zM15.800 6.800L18.600 4 20 5.400l-2.800 2.800z',
    rune: 'M12 1l10 11-10 11L2 12zm0 5l-5.500 6L12 18l5.500-6zm0 3l3 3-3 3-3-3z',
    fist: 'M5 9c0-3 2-4 3-3 0-2 3-3 4-1 1-2 4-1 4 1 2-1 4 0 4 3v5c0 4-3 6-4 7v2H8v-2c-2-1.500-3-3-3-5zm3 2v3h2v-3zm4 0v3h2v-3z',
    flask: 'M9 2h6v2h-1v5l6 10c1 2 0 3-2 3H6c-2 0-3-1-2-3l6-10V4H9zm.500 11L7 17h10l-2.500-4z',
    helm: 'M12 2c5 0 8 4 8 9v9l-5 2v-8h2v-3h-4v11h-2V11H7v3h2v8l-5-2v-9c0-5 3-9 8-9z',
    coin: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 3a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 2.500L8.500 12l3.500 4.500 3.500-4.500z',
    chest: 'M5 4h14c2 0 3 2 3 4v3h-8V9h-4v2H2V8c0-2 1-4 3-4zM2 13h8v2h4v-2h8v7H2z',
    heart: 'M12 21C5 16 2 12 2 8c0-5 7-7 10-2 3-5 10-3 10 2 0 4-3 8-10 13z',
    dice: 'M4 3h16l1 1v16l-1 1H4l-1-1V4zm4 3a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm8 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-4 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-4 4a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm8 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
    gem: 'M7 3h10l5 6-10 13L2 9zm1 2L6 8h4zm8 0l-2 3h4zM12 5l-2 3h4zm-5.500 5L11 17 9.500 10zm11 0h-3L13 17z',
    flag: 'M4 2h2v20H4zM7 3h14l-4 5 4 5H7z',
    anvil: 'M2 6h5V4h15v3c-4 0-6 2-6 5h-2v3c2 0 4 1 4 4H8c0-3 2-4 4-4v-3H9C5 12 2 10 2 6z',
    book: 'M2 4c4-1 7-1 9 1v16c-2-2-5-2-9-1zm20 0c-4-1-7-1-9 1v16c2-2 5-2 9-1z',
    drop: 'M12 2c4 6 7 9 7 13a7 7 0 0 1-14 0c0-4 3-7 7-13z',
    crown: 'M2 6l5 5 5-8 5 8 5-5-2 13H4zM4 20h16v2H4z',
    cloak: 'M8 2h8l1 3 4 16c-3 1-6 1-9 1s-6 0-9-1L7 5zm2 3l2 14 2-14z',
    belt: 'M1 8h7v8H1zm15 0h7v8h-7zM8 6h8v12H8zm2 3v6h4V9z',
    glove: 'M6 10V5c0-2 2-2 2 0V3c0-2 3-2 3 0v0c0-2 3-2 3 0v2c0-2 3-1 3 1v7l2-2c2-1 3 1 2 2l-5 6v4H7v-5c-1-2-1-5-1-8z',
    magnet: 'M3 3h6v9a3 3 0 0 0 6 0V3h6v9a9 9 0 0 1-18 0zm0 3h6v2H3zm12 0h6v2h-6z',
    mark: 'M6 2h12v20l-6-5-6 5z',
    boot: 'M7 2h8v10l6 3c1 1 1 2 1 4H7zM7 20h15v2H7z',
    cap: 'M3 15C3 8 7 4 12 4s8 4 8 8l3 3c1 1 0 2-1 2-4-2-8-2-11-1-3 0-6 1-8 1zM11 2h2v2h-2z',
    lock: 'M7 10V7a5 5 0 0 1 10 0v3h2v11H5V10zm3 0h4V7a2 2 0 0 0-4 0z',
    unlock: 'M7 10V6a5 5 0 0 1 9.800-1.500L14 5.500A2 2 0 0 0 10 6v4h9v11H5V10z',
    up: 'M12 2l9 9h-5v11H8V11H3z',
    roll: 'M12 4a8 8 0 0 1 7.500 5.200L22 8v7h-7l2.600-2.600A6 6 0 1 0 17 16h3A9 9 0 1 1 12 4z',
    speed: 'M2 4l9 8-9 8zm10 0l9 8-9 8z',
    pause: 'M5 3h5v18H5zm9 0h5v18h-5z',
    help: 'M12 1a11 11 0 1 0 0 22 11 11 0 0 0 0-22zm-1 16h2.500v2.500H11zm-3-9c0-5 9-5 9 0 0 3-3.500 3.500-3.500 7H11c0-4 3.300-4.500 3.300-7 0-2-3.500-2-3.500 0z',
    sound: 'M3 8h5l6-5v18l-6-5H3zm13 0c3 1 3 7 0 8zm1-5c7 2 7 16 0 18v-2c4-2 4-12 0-14z',
    mute: 'M3 8h5l6-5v18l-6-5H3zm13 1l1.500-1.500L20 10l2.500-2.500L24 9l-2.500 2.500L24 14l-1.500 1.500L20 13l-2.500 2.500L16 14l2.500-2.500z',
    menu: 'M2 4h20v3H2zm0 6.500h20v3H2zM2 17h20v3H2z',
    eye: 'M12 5C6 5 2 12 2 12s4 7 10 7 10-7 10-7-4-7-10-7zm0 3a4 4 0 1 1 0 8 4 4 0 0 1 0-8z',
    trophy: 'M6 2h12v2h4c0 6-2 8-5 8-1 2-2 3-4 3.500V19h4v3H7v-3h4v-3.500C9 15 8 14 7 12 4 12 2 10 2 4h4z',
    paw: 'M12 11c4 0 7 4 7 7s-3 4-7 3c-4 1-7 0-7-3s3-7 7-7zM5 7a2.500 3 0 1 1 0 6 2.500 3 0 0 1 0-6zm14 0a2.500 3 0 1 1 0 6 2.500 3 0 0 1 0-6zM9 2a2.500 3.500 0 1 1 0 7 2.500 3.500 0 0 1 0-7zm6 0a2.500 3.500 0 1 1 0 7 2.500 3.500 0 0 1 0-7z',
  };
  Art.icon = (n, col, size) => '<svg class="ic" viewBox="0 0 24 24" width="' + (size || 18) + '" height="' + (size || 18) + '" aria-hidden="true"><path fill="' + (col || 'currentColor') + '" fill-rule="evenodd" d="' + (I[n] || I.star) + '"/></svg>';
  const paths = {};
  Art.icon2d = (ctx, n, x, y, s, col) => { const p = paths[n] || (paths[n] = new Path2D(I[n] || I.star)); ctx.save(); ctx.translate(x - s / 2, y - s / 2); ctx.scale(s / 24, s / 24); ctx.fillStyle = col; ctx.fill(p, 'evenodd'); ctx.restore(); };
})(globalThis.AB);
