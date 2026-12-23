/* Zauber und Kampfeffekte. Jede Herkunft hat ein eigenes Element mit eigener Form, nicht nur eigener Farbe. */
(function (AB) {
  'use strict';
  const FX = (AB.Fx = {}), Art = AB.Art, TAU = Math.PI * 2;
  /* h: heller Kern, m: Hauptfarbe, d: Tiefe, p: Teilchenart */
  const EL = (FX.EL = {
    glut: { h: '#fff0b0', m: '#ff8a2a', d: '#c22a10', p: 'flame' }, frost: { h: '#f2fdff', m: '#7fd6ff', d: '#2a6fc0', p: 'shard' },
    schatten: { h: '#e8d0ff', m: '#9a5cff', d: '#2a0f5a', p: 'smoke' }, wald: { h: '#f0ffc0', m: '#8fdc4a', d: '#2f7a2a', p: 'leaf' },
    sturm: { h: '#ffffff', m: '#ffe04a', d: '#3f7cff', p: 'spark' }, grab: { h: '#e0fff0', m: '#4fe8a4', d: '#0f6a50', p: 'soul' },
    uhrwerk: { h: '#fff4d0', m: '#ffb23a', d: '#a0521a', p: 'spark' }, sterne: { h: '#ffffff', m: '#e08cff', d: '#5a3cff', p: 'star' },
    drache: { h: '#ffe8a0', m: '#ff5a2a', d: '#8a1010', p: 'flame' }, gezeiten: { h: '#f0fffc', m: '#3fd8d8', d: '#126a9a', p: 'drop' },
    sam: { h: '#fff6e0', m: '#ff4a38', d: '#f2b02a', p: 'star' },
  });
  const orgOf = (u) => { const d = u && u.d; if (!d) return null; const k = (d.look && d.look.pal) || (d.traits || [])[0]; return EL[k] ? k : null; };
  FX.elOf = (u) => orgOf(u) || 'sterne';

  /* Weiches Licht aus dem Vorrat, additiv gemalt */
  const lights = {};
  const lamp = (c) => { if (lights[c]) return lights[c]; if (c.length === 4) return (lights[c] = lamp(c.replace(/[^#]/g, '$&$&'))); const q = document.createElement('canvas'); q.width = q.height = 64; const y = q.getContext('2d'), a = y.createRadialGradient(32, 32, 0, 32, 32, 32), t = Art.tint(c, 0.0001); const f = (o) => t.replace('rgb', 'rgba').replace(')', ',' + o + ')'); a.addColorStop(0, f(1)); a.addColorStop(0.25, f(0.55)); a.addColorStop(0.6, f(0.14)); a.addColorStop(1, f(0)); y.fillStyle = a; y.fillRect(0, 0, 64, 64); return (lights[c] = q); };
  const glow = (FX.glow = (x, a, b, r, c, o, ry) => { x.globalAlpha = o; x.drawImage(lamp(c), a - r, b - (ry || r), r * 2, (ry || r) * 2); });

  /* Kleinteile in derselben Tusche wie die Figuren, je Form und Farbe einmal gerendert */
  const SHAPE = {
    stein: (K, c) => { K.P([[-15, 5], [-10, -10], [1, -15], [13, -8], [16, 5], [6, 14], [-8, 13]], c); K.P([[-10, -10], [1, -15], [13, -8], [2, -2]], Art.tint(c, 0.35), 0); K.P([[2, -2], [13, -8], [16, 5], [6, 14]], Art.tint(c, -0.35), 0); },
    splitter: (K, c) => { K.P([[0, -18], [8, -3, 7, 2], [5, 11, 0, 18], [-6, 9, -7, 1], [-6, -7, 0, -18]], c, 1.1); K.P([[-1, -13], [1, 0], [-1, 13], [-5, 1]], 'rgba(255,255,255,.55)', 0); },
    blatt: (K, c) => { K.P([[-18, 0], [-4, -14, 18, 0], [-4, 14, -18, 0]], c, 1.1); K.L(-12, 0, 13, 0, Art.tint(c, 0.35), 1.6); },
    tropfen: (K, c) => { K.C(0, 0, 13, c); K.C(-4, -5, 3.4, 'rgba(255,255,255,.85)', 0); },
    kristall: (K, c) => { K.P([[-10, 19], [-8, -6], [0, -19], [8, -4], [10, 19], [0, 21, -10, 19]], c); K.P([[-7, 17], [-6, -5], [-0.5, -16], [-1, 17]], 'rgba(255,255,255,.5)', 0); },
  }, shapes = {};
  const shape = (n, c) => shapes[n + c] || (shapes[n + c] = Art.studio(44, 44, 2, 22, 22, () => SHAPE[n](Art.kit, c.length === 4 ? c.replace(/[^#]/g, '$&$&') : c), '#ffffff', 0.6));
  const chip = (x, n, c, a, b, z, r, o) => { x.save(); x.globalCompositeOperation = 'source-over'; x.globalAlpha = o; x.translate(a, b); x.rotate(r); x.drawImage(shape(n, c), -z * 1.3, -z * 1.3, z * 2.6, z * 2.6); x.restore(); };

  /* ───────── Teilchen ───────── */
  let P = []; const R = Math.random, rr = (a, b) => a + R() * (b - a);
  const add = (o) => { if (P.length < 900) { o.t = 0; o.r = o.r || R() * TAU; o.vr = o.vr == null ? rr(-5, 5) : o.vr; P.push(o); } };
  FX.clear = () => { P = []; };
  function one(el, x, y, vx, vy, z, life) {
    const E = EL[el], c = R() < 0.3 ? E.h : R() < 0.65 ? E.m : E.d, o = { x, y, vx, vy, z, life: life * rr(0.7, 1.25), c, k: E.p, g: 0, q: 1.8 };
    if (E.p === 'flame') { o.g = -150; o.q = 2.4; } else if (E.p === 'shard') o.g = 210; else if (E.p === 'leaf') { o.g = 40; o.q = 2.6; } else if (E.p === 'drop') o.g = 300; else if (E.p === 'soul') { o.g = -70; o.q = 2; } else if (E.p === 'smoke') { o.g = -26; o.q = 2.8; o.c = R() < 0.55 ? '#241046' : E.m; } else if (E.p === 'spark') { o.g = 160; o.life *= 0.7; }
    add(o);
  }
  const burst = (FX.burst = (el, x, y, n, sp, z, up) => { for (let i = 0; i < n; i++) { const a = R() * TAU, v = sp * rr(0.35, 1); one(el, x, y, Math.cos(a) * v, Math.sin(a) * v * 0.7 - (up || 0) * R(), z * rr(0.6, 1.3), 0.7); } });
  const sparks = (x, y, c, n, sp) => { for (let i = 0; i < n; i++) { const a = R() * TAU, v = sp * rr(0.4, 1); add({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, z: rr(1.4, 2.6), life: rr(0.16, 0.34), c, k: 'spark', g: 120, q: 3 }); } };
  FX.sparks = sparks;
  FX.rocks = (x, y, n, sp) => { for (let i = 0; i < n; i++) add({ x: x + rr(-22, 22), y, vx: rr(-1, 1) * sp, vy: -rr(0.6, 1.7) * sp, z: rr(3, 8), life: rr(0.5, 0.9), c: ['#8d7c78', '#a89890', '#6b5c62'][i % 3], k: 'rock', g: 760, q: 0.6 }); };
  FX.step = (dt) => { for (const p of P) { p.t += dt; const f = Math.max(0, 1 - p.q * dt); p.vx *= f; p.vy = p.vy * f + p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; } P = P.filter((p) => p.t < p.life); };
  FX.parts = (x) => {
    x.save();
    for (const p of P) {
      const k = p.t / p.life, o = k < 0.12 ? k / 0.12 : 1 - (k - 0.12) / 0.88, z = p.z; x.globalCompositeOperation = 'lighter';
      if (p.k === 'smoke') { if (p.c === '#241046') { x.globalCompositeOperation = 'source-over'; glow(x, p.x, p.y, z * (2 + k * 3), p.c, o * 0.75); } else glow(x, p.x, p.y, z * (1 + k * 1.6), p.c, o * 0.7); continue; }
      if (p.k === 'spark') { x.globalAlpha = o; x.strokeStyle = p.c; x.lineWidth = z; x.lineCap = 'round'; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.vx * 0.045, p.y - p.vy * 0.045); x.stroke(); continue; }
      if (p.k === 'flame') { glow(x, p.x, p.y, z * 2.4 * (1 - k * 0.5), p.c, o * 0.85); const h = z * 2.2 * (1 - k * 0.6), a = Math.atan2(p.vy, p.vx); x.globalAlpha = o * 0.8; x.fillStyle = p.c; x.save(); x.translate(p.x, p.y); x.rotate(a); x.beginPath(); x.moveTo(h * 1.5, 0); x.quadraticCurveTo(-h * 0.4, h * 0.7, -h * 0.7, 0); x.quadraticCurveTo(-h * 0.4, -h * 0.7, h * 1.5, 0); x.fill(); x.restore(); continue; }
      if (p.k === 'rock') { chip(x, 'stein', p.c, p.x, p.y, z * 1.2, Math.sin(p.r) * 0.5, Math.min(1, o * 3)); continue; }
      if (p.k === 'glow') { glow(x, p.x, p.y, z * (1 - k * 0.4), p.c, o); continue; }
      if (p.k === 'soul') { glow(x, p.x, p.y, z * 2.6, p.c, o * 0.7); x.globalAlpha = o; x.fillStyle = p.c; x.beginPath(); x.arc(p.x, p.y, z * 0.7, 0, 7); x.fill(); x.beginPath(); x.moveTo(p.x - z * 0.6, p.y); x.quadraticCurveTo(p.x + Math.sin(p.t * 9) * z, p.y + z * 1.6, p.x, p.y + z * 3); x.lineTo(p.x + z * 0.6, p.y); x.fill(); continue; }
      x.save(); x.translate(p.x, p.y); x.globalAlpha = Math.min(1, o * 1.6);
      if (p.k === 'star') { x.restore(); glow(x, p.x, p.y, z * 2.2, p.c, o * 0.6); x.globalAlpha = o; Art.icon2d(x, 'star', p.x, p.y, z * 2.1, p.c); continue; }
      x.globalCompositeOperation = 'source-over'; x.rotate(p.r); x.fillStyle = p.c;
      const w = p.k === 'leaf' ? Math.abs(Math.cos(p.t * 5 + p.r)) * 0.7 + 0.3 : 1; x.scale(1, w); x.rotate(-p.r); x.translate(-p.x, -p.y);
      chip(x, p.k === 'shard' ? 'splitter' : p.k === 'leaf' ? 'blatt' : 'tropfen', p.k === 'shard' ? (p.c === EL.frost.d ? '#6cb8f4' : '#c4ecff') : p.c, p.x, p.y, z * (p.k === 'drop' ? 1.1 : 1.9), p.r, Math.min(1, o * 1.6));
      x.restore();
    }
    x.restore();
  };

  /* ───────── Formen ───────── */
  const rnd = (s) => { const v = Math.sin(s * 127.1) * 43758.5453; return v - Math.floor(v); };
  function boltPath(x, x0, y0, x1, y1, s, j) { const n = 10, dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, pts = [[x0, y0]]; x.beginPath(); x.moveTo(x0, y0); for (let i = 1; i <= n; i++) { const k = i / n, o = i === n ? 0 : (rnd(s + i * 3.3) - 0.5) * j * Math.min(1, L / 90); const p = [x0 + dx * k + nx * o, y0 + dy * k + ny * o]; pts.push(p); x.lineTo(p[0], p[1]); } return pts; }
  const bolt = (FX.bolt = (x, x0, y0, x1, y1, seed, E, o, w) => {
    x.save(); x.globalCompositeOperation = 'lighter'; x.lineJoin = 'miter'; x.lineCap = 'round'; const s = seed + Math.floor(AB.View.time * 22) * 7.7;
    const L = boltPath(x, x0, y0, x1, y1, s, 46); [[E.d, w * 5, 0.28], [E.m, w * 2.1, 0.75], ['#ffffff', w * 0.8, 1]].forEach(([c, q, a]) => { x.strokeStyle = c; x.lineWidth = q; x.globalAlpha = a * o; x.stroke(); });
    for (let i = 2; i < 9; i += 3) { const a = Math.atan2(y1 - y0, x1 - x0) + (rnd(s + i) - 0.5) * 2, l = 22 + rnd(s + i * 2) * 34; boltPath(x, L[i][0], L[i][1], L[i][0] + Math.cos(a) * l, L[i][1] + Math.sin(a) * l, s + i, 18); x.globalAlpha = o * 0.7; x.strokeStyle = E.m; x.lineWidth = w * 0.8; x.stroke(); }
    glow(x, x1, y1, w * 9, E.m, o * 0.8); x.restore();
  });
  /* Punkte in einer flachen Scheibe, je Effekt fest */
  const spots = (f, n, r) => f.sp || (f.sp = Array.from({ length: n }, (_, i) => { const a = i * 2.399 + f.seed, q = Math.sqrt((i + 0.5) / n) * r * 0.88; return [Math.cos(a) * q, Math.sin(a) * q * 0.58, rnd(f.seed + i)]; }).sort((a, b) => a[1] - b[1]));
  const tongue = (x, a, b, w, h, sway, c) => { x.fillStyle = c; x.beginPath(); x.moveTo(a - w, b); x.quadraticCurveTo(a - w * 1.1, b - h * 0.45, a + sway, b - h); x.quadraticCurveTo(a + w * 1.1, b - h * 0.45, a + w, b); x.quadraticCurveTo(a, b + w * 0.6, a - w, b); x.fill(); };
  const crystal = (x, a, b, w, h, lean, c, d) => { const q = shape('kristall', Art.tint(d, 0.0001) && (d === '#4a9ce0' ? '#6cb8f4' : '#a4e2ff')); x.save(); x.translate(a, b); x.transform(1, 0, -lean / h, 1, 0, 0); x.drawImage(q, -w * 1.5, -h * 1.06, w * 3, h * 1.12); x.restore(); };
  const gear = (x, r, n, w, c) => { x.beginPath(); for (let i = 0; i <= n * 4; i++) { const a = (i / (n * 4)) * TAU, q = i % 4 < 2 ? r : r * 0.86; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } x.closePath(); x.moveTo(r * 0.6, 0); x.arc(0, 0, r * 0.6, 0, 7); x.strokeStyle = c; x.lineWidth = w; x.stroke(); };
  const up = (k, a, b) => AB.clamp((k - a) / (b - a), 0, 1), ease = (k) => 1 - Math.pow(1 - k, 3);

  /* Druckwelle am Boden, gilt für alle Elemente */
  function shock(x, f, k, E) {
    const r = f.r * (0.2 + 0.86 * ease(k)), o = 1 - k; x.save(); x.scale(1, 0.58); x.globalCompositeOperation = 'lighter'; glow(x, 0, 0, f.r * 1.35, E.d, o * 0.85); glow(x, 0, 0, f.r * 0.8 * (1 - k * 0.5), E.m, o * 0.6);
    x.globalAlpha = o; x.strokeStyle = E.m; x.lineWidth = (f.big ? 16 : 9) * o + 0.5; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); x.strokeStyle = E.h; x.lineWidth = (f.big ? 5 : 3) * o + 0.4; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke();
    if (f.big) { x.globalAlpha = o * 0.6; x.lineWidth = 2; x.beginPath(); x.arc(0, 0, r * 0.68, 0, 7); x.stroke(); } x.restore();
  }
  const fire = (x, f, k, E) => { const n = f.big ? 17 : f.r > 130 ? 11 : 6; spots(f, n, f.r).forEach(([a, b, q]) => { const l = up(k, q * 0.3, 1), h = (f.big ? 118 : 66) * (0.55 + q * 0.7) * Math.sin(Math.min(1, l * 1.15) * Math.PI), s = Math.sin(AB.View.time * 11 + q * 30) * 9; if (h < 3) return; x.globalAlpha = 0.6; tongue(x, a, b, 15 + h * 0.08, h, s, E.d); x.globalAlpha = 0.85; tongue(x, a, b, 10 + h * 0.05, h * 0.74, s * 0.7, E.m); tongue(x, a, b, 5, h * 0.42, s * 0.4, E.h); }); };
  const GROUND = {
    glut: fire,
    drache: (x, f, k, E) => { fire(x, f, k, E); x.globalCompositeOperation = 'lighter'; for (let i = -1; i < 2; i++) { const l = up(k, 0.05 + (i + 1) * 0.07, 0.4), o = 1 - up(k, 0.4, 0.9); if (l <= 0) continue; x.save(); x.translate(i * f.r * 0.34, -26); x.rotate(0.5); const L = f.r * 0.95 * l; [[E.d, 15], [E.m, 8], [E.h, 3]].forEach(([c, w]) => { x.globalAlpha = o; x.fillStyle = c; x.beginPath(); x.moveTo(0, -f.r * 0.6); x.quadraticCurveTo(w, -f.r * 0.6 + L * 0.5, 0, -f.r * 0.6 + L * 1.2); x.quadraticCurveTo(-w, -f.r * 0.6 + L * 0.5, 0, -f.r * 0.6); x.fill(); }); x.restore(); } },
    frost: (x, f, k, E) => { const n = f.big ? 22 : f.r > 130 ? 13 : 7; spots(f, n, f.r).forEach(([a, b, q]) => { const g = ease(up(k, q * 0.18, 0.18 + q * 0.18)), h = (f.big ? 92 : 50) * (0.5 + q * 0.8) * g; x.globalAlpha = 1 - up(k, 0.62, 1); if (h > 2) crystal(x, a, b, 5 + h * 0.11, h, a * 0.14, E.h, q > 0.5 ? E.m : '#4a9ce0'); }); },
    schatten: (x, f, k, E) => { x.save(); x.scale(1, 0.58); x.globalAlpha = 0.85 * (1 - k); const q = x.createRadialGradient(0, 0, 4, 0, 0, f.r); q.addColorStop(0, '#05020d'); q.addColorStop(0.7, 'rgba(30,8,66,.85)'); q.addColorStop(1, 'rgba(30,8,66,0)'); x.fillStyle = q; x.beginPath(); x.arc(0, 0, f.r, 0, 7); x.fill(); x.globalCompositeOperation = 'lighter'; x.rotate(k * 5); x.lineCap = 'round'; for (let i = 0; i < 5; i++) { x.rotate(TAU / 5); x.strokeStyle = E.m; x.lineWidth = 7 * (1 - k); x.globalAlpha = 1 - k; x.beginPath(); for (let j = 0; j < 14; j++) { const a = j * 0.16, r = f.r * (1 - j / 14) * (1 - k * 0.4); x[j ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); } x.stroke(); } x.restore(); x.globalCompositeOperation = 'source-over'; spots(f, f.big ? 13 : 6, f.r).forEach(([a, b, q]) => { const h = (f.big ? 96 : 56) * (0.6 + q * 0.6) * Math.sin(up(k, q * 0.2, 1) * Math.PI); if (h < 3) return; x.globalAlpha = 0.95; tongue(x, a, b, 7, h, Math.sin(q * 40 + k * 7) * 24, '#150828'); x.globalAlpha = 0.9; tongue(x, a, b, 2.4, h * 0.8, Math.sin(q * 40 + k * 7) * 20, E.m); }); },
    wald: (x, f, k, E) => { x.lineCap = 'round'; const n = f.big ? 11 : 7; for (let i = 0; i < n; i++) { const a = (i / n) * TAU + f.seed, g = ease(up(k, 0, 0.35)), o = 1 - up(k, 0.65, 1), r = f.r * 0.92, a2 = a + 0.75, ex = Math.cos(a2) * r * g, ey = Math.sin(a2) * r * 0.58 * g, cx = Math.cos(a) * r * 0.6 * g, cy = Math.sin(a) * r * 0.35 * g - 38 * g; x.globalAlpha = o; [['#2c1c0e', 9], ['#6d4a26', 6], [E.m, 1.8]].forEach(([c, w]) => { x.strokeStyle = c; x.lineWidth = w * (0.4 + 0.6 * g); x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(cx, cy, ex, ey); x.stroke(); }); for (let j = 1; j < 4; j++) { const t = j / 4, px = 2 * (1 - t) * t * cx + t * t * ex, py = 2 * (1 - t) * t * cy + t * t * ey; x.fillStyle = j % 2 ? E.m : E.d; x.beginPath(); x.ellipse(px, py - 6, 11 * g, 5 * g, a + j, 0, 7); x.fill(); } } },
    sturm: (x, f, k, E) => { const n = f.big ? 6 : 3; spots(f, n, f.r).forEach(([a, b, q]) => { const l = up(k, q * 0.4, q * 0.4 + 0.45); if (l > 0 && l < 1) bolt(x, a + 40 - q * 80, -430, a, b, f.seed + q * 50, E, 1 - l, 3); }); },
    grab: (x, f, k, E) => { x.globalCompositeOperation = 'lighter'; spots(f, f.big ? 11 : 6, f.r).forEach(([a, b, q]) => { const l = up(k, q * 0.25, 1), o = Math.sin(l * Math.PI), y = b - l * (60 + q * 60), z = 17 + q * 13; glow(x, a, y, z * 1.7, E.m, o * 0.75); x.globalAlpha = o * 0.5; tongue(x, a, y + z * 2.4, z * 0.42, -z * 2.2, 0, E.m); x.globalAlpha = o; Art.icon2d(x, 'skull', a + Math.sin(l * 8 + q * 9) * 6, y, z, E.h); }); },
    uhrwerk: (x, f, k, E) => { x.save(); x.scale(1, 0.58); x.globalCompositeOperation = 'lighter'; const o = 1 - up(k, 0.5, 1); x.globalAlpha = o; x.save(); x.rotate(k * 2.2); gear(x, f.r * ease(up(k, 0, 0.3)), 14, 5, E.m); x.restore(); x.rotate(-k * 3.4); gear(x, f.r * 0.52 * ease(up(k, 0, 0.3)), 9, 4, E.h); x.restore(); },
    sterne: (x, f, k, E) => { x.globalCompositeOperation = 'lighter'; const S = spots(f, f.big ? 10 : 5, f.r); S.forEach(([a, b, q]) => { const l = up(k, q * 0.42, q * 0.42 + 0.26), o = 1 - up(k, q * 0.42 + 0.26, q * 0.42 + 0.55); if (l <= 0) return; if (l < 1) { const px = a + 150 * (1 - l), py = b - 330 * (1 - l), g = x.createLinearGradient(px, py, px + 66, py - 145); g.addColorStop(0, E.h); g.addColorStop(0.3, E.m); g.addColorStop(1, 'rgba(90,60,255,0)'); x.globalAlpha = 1; x.strokeStyle = g; x.lineWidth = 9; x.lineCap = 'round'; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 66, py - 145); x.stroke(); glow(x, px, py, 24, E.h, 1); } else { glow(x, a, b, 46, E.m, o); x.globalAlpha = o; [[1, 0.12], [0.12, 1]].forEach(([w, h]) => { x.fillStyle = E.h; x.beginPath(); x.ellipse(a, b, 40 * w, 40 * h, 0, 0, 7); x.fill(); }); } }); },
    gezeiten: (x, f, k, E) => {
      const o = 1 - up(k, 0.6, 1), n = 44, h = (f.big ? 92 : 54) * Math.sin(Math.min(1, k * 1.2) * Math.PI), t = AB.View.time;
      /* Eine geschlossene Wasserkrone aus zwei Hälften statt einzelner Tropfen */
      const wall = (a0, r, hh, c, al) => { x.globalAlpha = o * al; x.fillStyle = c; x.beginPath(); for (let i = 0; i <= n; i++) { const a = a0 + (i / n) * Math.PI, z = hh * (0.42 + 0.58 * Math.pow(Math.abs(Math.sin(i * 0.52 + f.seed)), 2.2)) * (0.8 + 0.25 * Math.sin(i * 1.9 + t * 9)), l = 1 + (z / 300); x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * l, Math.sin(a) * r * 0.58 * l - z); } for (let i = n; i >= 0; i--) { const a = a0 + (i / n) * Math.PI; x.lineTo(Math.cos(a) * r, Math.sin(a) * r * 0.58 + 5); } x.fill(); };
      const r = f.r * (0.3 + 0.68 * ease(k)); [Math.PI, 0].forEach((a) => { wall(a, r, h, E.d, 0.8); wall(a, r * 0.97, h * 0.72, E.m, 0.8); wall(a, r * 0.95, h * 0.3, E.h, 0.9); });
    },
    sam: (x, f, k, E) => { x.globalCompositeOperation = 'lighter'; x.save(); x.scale(1, 0.58); x.rotate(k); for (let i = 0; i < 12; i++) { x.rotate(TAU / 12); x.globalAlpha = (1 - k) * 0.8; x.fillStyle = i % 2 ? E.m : E.d; x.beginPath(); x.moveTo(0, -8); x.lineTo(f.r * 1.05 * ease(k), 0); x.lineTo(0, 8); x.fill(); } x.restore(); },
  };
  FX.ring = (x, f, k, under) => { const E = EL[f.el]; x.translate(f.x, f.y); if (under) return shock(x, f, Math.min(1, k * 1.5), E); GROUND[f.el](x, f, k, E); };
  FX.ringStart = (f) => { burst(f.el, f.x, f.y - 12, f.big ? 60 : f.r > 130 ? 30 : 16, f.r * (f.big ? 3 : 2.5), f.big ? 6.5 : 4.6, f.big ? 170 : 90); };

  /* Sams Kappe im Flug */
  const cap = (x, a, b, z, r) => { x.save(); x.translate(a, b); x.rotate(r); x.scale(z, z); x.fillStyle = '#5a120c'; x.beginPath(); x.ellipse(5, 3, 23, 7, 0, 0, 7); x.fill(); x.fillStyle = '#e0362a'; x.beginPath(); x.moveTo(-14, 2); x.quadraticCurveTo(-13, -15, 1, -15); x.quadraticCurveTo(14, -14, 14, 2); x.fill(); x.fillStyle = '#f7c23c'; x.beginPath(); x.moveTo(10, -1); x.quadraticCurveTo(25, -2, 27, 5); x.lineTo(8, 4); x.fill(); x.fillStyle = '#fff4e0'; x.beginPath(); x.arc(2, -7, 5, 0, 7); x.fill(); x.restore(); };
  FX.zap = (x, f, k, a, b) => {
    const E = EL[f.el]; if (f.el === 'sam') { const e = Math.min(1, k * 1.7), px = a[0] + (b[0] - a[0]) * e, py = a[1] + (b[1] - a[1]) * e - Math.sin(e * Math.PI) * 34; x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1 - k; const g = x.createLinearGradient(a[0], a[1], px, py); g.addColorStop(0, 'rgba(255,60,40,0)'); g.addColorStop(1, '#ff5a3a'); x.strokeStyle = g; x.lineWidth = 15; x.lineCap = 'round'; x.beginPath(); x.moveTo(a[0], a[1]); x.quadraticCurveTo((a[0] + px) / 2, Math.min(a[1], py) - 24, px, py); x.stroke(); x.strokeStyle = '#ffe9b0'; x.lineWidth = 3; x.stroke(); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1 - up(k, 0.8, 1); cap(x, px, py, 1.25, V().time * 26); return; }
    bolt(x, a[0], a[1], b[0], b[1], f.seed, E, 1 - k, f.el === 'sturm' ? 3.4 : 2.6);
  };
  const V = () => AB.View;
  FX.proj = (x, f, k, e) => {
    const E = EL[f.el], a = f.x0 + (e[0] - f.x0) * k, arc = f.big ? Math.sin(k * Math.PI) * 30 : 0, b = f.y0 + (e[1] - f.y0) * k - arc, an = Math.atan2(e[1] - f.y0, e[0] - f.x0) + (f.big ? Math.cos(k * Math.PI) * -0.3 : 0), z = f.big ? 1 : 0.5;
    const n = f.big ? 3 : 1; if (!V().calm) for (let i = 0; i < n; i++) if (f.big || R() < 0.5) one(f.el, a - Math.cos(an) * 8, b - Math.sin(an) * 8, -Math.cos(an) * 60 + rr(-34, 34), -Math.sin(an) * 60 + rr(-34, 34), 5.5 * z, 0.42);
    x.translate(a, b); x.rotate(an); x.globalCompositeOperation = 'lighter'; const L = 74 * z, g = x.createLinearGradient(-L, 0, 0, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.7, E.d); g.addColorStop(1, E.m); x.fillStyle = g; x.beginPath(); x.moveTo(-L, 0); x.quadraticCurveTo(-L * 0.3, -13 * z, 6 * z, -9 * z); x.lineTo(6 * z, 9 * z); x.quadraticCurveTo(-L * 0.3, 13 * z, -L, 0); x.fill(); glow(x, 0, 0, 34 * z, E.m, 1); glow(x, 2, 0, 15 * z, E.h, 1);
    if (f.arrow) { x.globalCompositeOperation = 'source-over'; x.strokeStyle = '#f0e2bc'; x.lineWidth = 2; x.beginPath(); x.moveTo(-22, 0); x.lineTo(8, 0); x.stroke(); x.fillStyle = E.h; x.beginPath(); x.moveTo(15, 0); x.lineTo(5, -4.5); x.lineTo(5, 4.5); x.fill(); }
    else if (f.big && E.p === 'shard') { x.globalCompositeOperation = 'source-over'; x.rotate(Math.PI / 2); crystal(x, 0, 14, 8, 36, 0, E.h, E.m); }
  };
  FX.beam = (x, f, k, a, b) => { const E = EL[f.el], o = 1 - k, n = 26, dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, e = ease(Math.min(1, k * 4)); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round'; [[1, E.m, 5], [-1, E.d, 5], [0, E.h, 3]].forEach(([s, c, w]) => { x.beginPath(); for (let i = 0; i <= n * e; i++) { const t = i / n, q = Math.sin(t * Math.PI) * 13 * s * Math.sin(t * 13 - V().time * 20), y = -Math.sin(t * Math.PI) * 24; x[i ? 'lineTo' : 'moveTo'](a[0] + dx * t + nx * q, a[1] + dy * t + ny * q + y); } x.strokeStyle = c; x.lineWidth = w * 3 * o; x.globalAlpha = 0.3 * o; x.stroke(); x.lineWidth = w * o + 0.5; x.globalAlpha = o; x.stroke(); }); glow(x, b[0], b[1], 44, E.m, o); };
  FX.lance = (x, f, k, a) => { const E = EL[f.el], o = 1 - k, e = ease(Math.min(1, k * 3)), bx = a[0] + (f.x1 - a[0]) * e, by = a[1] + (f.y1 - a[1]) * e, an = Math.atan2(by - a[1], bx - a[0]), L = Math.hypot(bx - a[0], by - a[1]); if (!f.sent) { f.sent = 1; for (let i = 0; i < 26; i++) { const t = R(); one(f.el, a[0] + (f.x1 - a[0]) * t, a[1] + (f.y1 - a[1]) * t, rr(-60, 60), rr(-80, 30), rr(3, 6), 0.6); } } x.translate(a[0], a[1]); x.rotate(an); x.globalCompositeOperation = 'lighter'; [[E.d, 34, 0.5], [E.m, 17, 0.9], [E.h, 6, 1]].forEach(([c, w, q]) => { x.globalAlpha = q * o; x.fillStyle = c; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(L * 0.55, -w, L, -w * 0.35); x.lineTo(L + 26, 0); x.lineTo(L, w * 0.35); x.quadraticCurveTo(L * 0.55, w, 0, 0); x.fill(); }); glow(x, L, 0, 50, E.m, o); };
  FX.cone = (x, f, k, u) => { const n = V().calm ? 1 : 6; if (k < 0.55) for (let i = 0; i < n; i++) { const a = f.ang + rr(-0.5, 0.5), v = f.len * 185 * rr(0.6, 1.1); one(f.el, u.px + Math.cos(a) * 16, u.py - 40 + Math.sin(a) * 8, Math.cos(a) * v, Math.sin(a) * v * 0.66, rr(5, 10), 0.55); } const E = EL[f.el], L = f.len * 82 * ease(Math.min(1, k * 2)), o = 1 - k; x.translate(u.px, u.py - 20); x.scale(1, 0.66); x.globalCompositeOperation = 'lighter'; const g = x.createRadialGradient(0, 0, 6, 0, 0, L + 1); g.addColorStop(0, E.h); g.addColorStop(0.35, E.m); g.addColorStop(0.8, E.d); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = o * 0.75; x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); for (let i = 0; i <= 12; i++) { const a = f.ang - 0.62 + (i / 12) * 1.24, r = L * (0.88 + 0.16 * Math.sin(i * 2.3 + V().time * 26)); x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.fill(); };
  FX.wave = (x, f, k) => {
    const E = EL[f.el], upw = f.team === 0, y = upw ? 520 - 470 * k : 60 + 460 * k, o = Math.sin(k * Math.PI), t = V().time, h = 96; x.globalCompositeOperation = 'lighter';
    const g = x.createLinearGradient(0, y, 0, y + (upw ? 1 : -1) * 150); g.addColorStop(0, E.m); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = o * (f.soft ? 0.22 : 0.6); x.fillStyle = g; x.beginPath(); x.ellipse(500, y, 370, 150, 0, upw ? 0 : Math.PI, upw ? Math.PI : TAU); x.fill();
    if (f.soft) return;
    [[E.d, 1, 0.7], [E.m, 0.7, 0.85], [E.h, 0.34, 1]].forEach(([c, z, a]) => { x.globalAlpha = o * a; x.fillStyle = c; x.beginPath(); x.moveTo(140, y + 10); for (let i = 0; i <= 60; i++) { const q = Math.pow(Math.abs(Math.sin(i * 0.41 + f.seed)), 1.8) * (0.7 + 0.5 * Math.sin(i * 1.7 + t * 11)), e = Math.sin((i / 60) * Math.PI); x.lineTo(140 + i * 12 + Math.sin(t * 8 + i) * 4, y - h * z * (0.25 + q) * Math.min(1, e * 2.5)); } x.lineTo(860, y + 10); x.fill(); });
    if (!V().calm) for (let i = 0; i < 5; i++) one(f.el, rr(150, 850), y - 10, rr(-40, 40), rr(-120, -20), rr(4, 8), 0.7);
  };
  FX.slash = (x, f, k, a) => { const E = EL[f.el], o = 1 - k; x.translate(a[0], a[1]); x.rotate(f.seed % 2 > 1 ? -0.75 : 0.6); x.globalCompositeOperation = 'lighter'; const L = 62 * (0.6 + ease(k) * 0.6); [[E.d, 22], [E.m, 12], ['#ffffff', 5]].forEach(([c, w]) => { x.globalAlpha = o; x.fillStyle = c; x.beginPath(); x.moveTo(-L, 9); x.quadraticCurveTo(0, -w * o - 12, L, 9); x.quadraticCurveTo(0, w * 0.15 * o - 8, -L, 9); x.fill(); }); };
  FX.shield = (x, f, k, a) => { const o = Math.sin(Math.min(1, k * 1.05) * Math.PI), rx = 34, ry = 46; x.translate(a[0], a[1]); x.globalCompositeOperation = 'lighter'; x.save(); x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.clip(); x.globalAlpha = o * 0.3; x.fillStyle = '#7ab8ff'; x.fillRect(-rx, -ry, rx * 2, ry * 2); x.strokeStyle = '#d8ecff'; x.lineWidth = 1.2; for (let r = -4; r < 5; r++) for (let q = -3; q < 4; q++) { const px = q * 16 + (r & 1 ? 8 : 0), py = r * 13.8, l = Math.max(0, 1 - Math.abs(py / ry + 1 - k * 2.6)); x.globalAlpha = o * (0.25 + l * 0.75); x.beginPath(); for (let i = 0; i < 6; i++) { const t = i * 1.047 + 0.5236; x[i ? 'lineTo' : 'moveTo'](px + Math.cos(t) * 8.6, py + Math.sin(t) * 8.6); } x.closePath(); x.stroke(); } x.restore(); x.globalAlpha = o; x.strokeStyle = '#eaf6ff'; x.lineWidth = 2.6; x.beginPath(); x.ellipse(0, 0, rx, ry, 0, 0, 7); x.stroke(); };
  /* Zauberkreis unter dem Zaubernden, bei großen Zaubern mit Lichtsäule */
  FX.sigil = (x, f, k, u) => { const E = EL[f.el], o = Math.sin(Math.min(1, k * 1.1) * Math.PI), r = (f.big ? 74 : 46) * ease(Math.min(1, k * 3)); x.save(); x.translate(u.px, u.py); x.scale(1, 0.42); x.globalCompositeOperation = 'lighter'; glow(x, 0, 0, r * 1.7, E.d, o * 0.9); x.globalAlpha = o; x.rotate(k * 2); x.strokeStyle = E.m; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); x.strokeStyle = E.h; x.lineWidth = 1.8; x.beginPath(); x.arc(0, 0, r * 0.8, 0, 7); x.stroke(); for (let q = 0; q < 2; q++) { x.beginPath(); for (let i = 0; i < 3; i++) { const a = i * 2.094 + q * 1.047; x[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8); } x.closePath(); x.stroke(); } for (let i = 0; i < 12; i++) { x.rotate(TAU / 12); x.fillStyle = E.h; x.fillRect(r * 0.86, -1.6, r * 0.1, 3.2); } x.restore(); };
  FX.pillar = (x, f, k, px, py) => { const E = EL[f.el], o = Math.sin(Math.min(1, k * 1.05) * Math.PI), w = (f.w || 50) * (1 - k * 0.5); x.globalCompositeOperation = 'lighter'; [[E.d, 1.5, 0.45], [E.m, 0.8, 0.6], [E.h, 0.28, 0.85]].forEach(([c, q, a]) => { const g = x.createLinearGradient(0, py, 0, py - 470); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = o * a; x.fillStyle = g; x.beginPath(); x.moveTo(px - w * q, py); x.lineTo(px - w * q * 0.6, py - 470); x.lineTo(px + w * q * 0.6, py - 470); x.lineTo(px + w * q, py); x.ellipse(px, py, w * q, w * q * 0.32, 0, 0, Math.PI); x.fill(); }); };
})(globalThis.AB);
