/* Spielfeld auf der Leinwand: Hexfelder, Bank, Figuren, Balken, Effekte. Kennt keine Regeln. */
(function (AB) {
  'use strict';
  const V = (AB.View = {}), Art = AB.Art, Fx = AB.Fx, Sc = AB.Scene, W = 1000, H = 606, HW = 85;
  V.W = W; V.H = H;
  let cv, x, scale = 1, ox = 0, oy = 0, cw = W, ch = H, css = 1, fx = [], ghosts = [], shake = 0, dim = 0, evo = null, zoom = 0, zx = 500, zy = 300, flash = 0;
  V.time = 0; V.calm = false;

  V.init = (c) => { cv = c; x = c.getContext('2d'); };
  V.resize = () => {
    const b = cv.parentElement.getBoundingClientRect(), s = Math.min(b.width / W, b.height / H), d = Math.min(2, window.devicePixelRatio || 1);
    cv.style.width = b.width + 'px'; cv.style.height = b.height + 'px'; cv.width = Math.round(b.width * d); cv.height = Math.round(b.height * d); scale = s * d; css = s;
    cw = b.width / s; ch = b.height / s; ox = (cw - W) / 2; oy = (ch - H) / 2; /* Feld mittig, Hintergrund füllt die ganze Fläche */
  };
  V.toLocal = (e) => { const b = cv.getBoundingClientRect(); const k = b.width / cw; return { x: (e.clientX - b.left) / k - ox, y: (e.clientY - b.top) / k - oy }; };
  V.toPage = (px, py) => { const b = cv.getBoundingClientRect(); const k = b.width / cw; return { x: b.left + (px + ox) * k, y: b.top + (py + oy) * k }; };

  /* Leichte Perspektive: hintere Reihen schmaler */
  const YM = 6.062;
  const proj = (hx, hy) => { const t = hy / YM, s = 0.83 + 0.17 * t; return [500 + (hx - 3.25) * HW * s, 84 + 402 * (t * 0.86 + 0.14 * t * t), s]; };
  V.proj = proj; V.cellPos = (i) => proj(AB.PX[i], AB.PY[i]);
  V.benchPos = (i) => [500 + (i - 4) * 78, 583, 1];
  const HEX = []; for (let i = 0; i < 6; i++) { const a = (Math.PI / 3) * i + Math.PI / 6; HEX.push([Math.cos(a) * 0.577, Math.sin(a) * 0.577]); }
  const hexPath = (i, k, q) => { const x0 = x; if (q) x = q; const hx = AB.PX[i], hy = AB.PY[i]; x.beginPath(); HEX.forEach(([a, b], j) => { const p = proj(hx + a * k, hy + b * k); j ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]); }); x.closePath(); x = x0; };
  V.hexPath = hexPath;
  V.pickCell = (px, py) => { let b = -1, bd = 1e9; for (let i = 0; i < AB.CELLS; i++) { const p = V.cellPos(i), d = Math.hypot(p[0] - px, (p[1] - py) * 1.3); if (d < bd) { bd = d; b = i; } } return bd < 48 ? b : -1; };
  V.pickBench = (px, py) => { if (py < 528) return -1; const i = Math.round((px - 500) / 78 + 4); return i >= 0 && i < 9 && Math.abs(px - V.benchPos(i)[0]) < 40 ? i : -1; };

  /* ───────── Hintergrund ───────── */
  function ground(A, o) {
    const im = Sc.paint(A, V, scale, cw, ch, ox, oy); x.drawImage(im, -ox - 20, -oy - 20, im.width / scale, im.height / scale);
    const t = V.calm ? 0 : V.time; Sc.live(x, A, t, Fx.glow); Sc.air(x, A, t, -ox, -oy, cw, ch, 0); x.globalAlpha = 1;
    if (dim > 0.01) { x.fillStyle = 'rgba(6,3,26,' + (dim * 0.5).toFixed(3) + ')'; x.fillRect(-ox - 20, -oy - 20, cw + 40, ch + 40); }
    if (o.hoverBench >= 0) { const [bx, by] = V.benchPos(o.hoverBench); x.beginPath(); x.ellipse(bx, by, 34, 12, 0, 0, 7); x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.stroke(); }
    (o.marks || []).forEach(([i, col, al]) => { hexPath(i, 0.95); x.fillStyle = col; x.globalAlpha = al || 0.3; x.fill(); x.globalAlpha = 1; });
    if (o.hoverCell >= 0) { hexPath(o.hoverCell, 0.95); x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke(); }
    if (o.cursor) { const c = o.cursor; if (c.cell >= 0) { hexPath(c.cell, 1); x.strokeStyle = '#fff'; x.lineWidth = 4; x.stroke(); } else { const [bx, by] = V.benchPos(c.bench); x.beginPath(); x.ellipse(bx, by, 38, 14, 0, 0, 7); x.strokeStyle = '#fff'; x.lineWidth = 4; x.stroke(); } }
  }

  const stars = (px, py, n) => { const c = AB.STAR_COL[n]; for (let i = 0; i < n; i++) Art.icon2d(x, 'star', px + (i - (n - 1) / 2) * 12, py, 13 + n, '#17120f'), Art.icon2d(x, 'star', px + (i - (n - 1) / 2) * 12, py, 9 + n, c); };
  const itemAt = (id, a, b, s) => x.drawImage(Art.itemCanvas(id, 40), a - s / 2, b - s / 2, s, s);
  function itemsRow(px, py, L) { L.forEach((id, i) => { const a = px + (i - (L.length - 1) / 2) * 24; x.fillStyle = '#35508c'; x.strokeStyle = '#0b0a1c'; x.lineWidth = 2; x.beginPath(); x.roundRect(a - 11.5, py - 10, 23, 23, 6); x.fill(); x.stroke(); itemAt(id, a, py + 1.5, 26); }); }
  const heightOf = (d, star) => Art.top(d.id, star) * ((d.look || {}).size || 1);
  const FIG = 0.92, grow = (n) => Art.GROW[n] || 1;

  /* Schatten der wirklichen Figur, vom Licht links oben nach rechts hinten geworfen */
  function cast(id, star, px, py, k, face, a) { x.save(); x.globalAlpha *= a; x.translate(px, py + 2); x.transform(1, 0, -0.62, 0.34, 0, 0); x.scale(k * face, k); x.drawImage(Art.shadow(id, star), -Art.OX, -Art.OY, Art.W, Art.H); x.restore(); }
  function base(px, py, s, col, a) { x.save(); x.globalAlpha *= a; x.beginPath(); x.ellipse(px + 3, py + 1, 29 * s, 10.500 * s, 0, 0, 7); x.fillStyle = 'rgba(8,4,30,.5)'; x.fill(); x.beginPath(); x.ellipse(px, py, 27 * s, 9.500 * s, 0, 0, 7); x.lineWidth = 2; x.strokeStyle = col; x.stroke(); x.restore(); }

  /* Figur in der Planungsphase, samt Verwandlung beim Aufstieg */
  function idle(u, px, py, s, o) {
    const d = AB.UNITS[u.id], ev = evo && evo.u === u.u ? V.time - evo.t0 : 9; let star = u.star || 1, fl = 0, pop = 1, lift = o.lift || 0;
    if (ev < 0.6) { star = Math.max(1, star - 1); fl = Math.min(1, ev / 0.5); lift += ev * 26; pop = 1 + ev * 0.16; } else if (ev < 1.5) { const k = (ev - 0.6) / 0.9; fl = Math.max(0, 1 - k * 2.6); pop = 1 + Math.exp(-k * 5) * Math.cos(k * 15) * 0.32; lift += 15 * (1 - k); }
    const k = FIG * s * ((d.look || {}).size || 1) * grow(star), bob = V.calm ? 0 : Math.sin(V.time * 2 + u.u * 1.7) * 0.014, hov = star === 3 && !V.calm ? 2 + Math.sin(V.time * 1.8 + u.u) * 2 : 0;
    x.save(); x.globalAlpha = o.alpha || 1; if (!o.lift) base(px, py, k * 1.1, d.cost ? AB.COST_COL[d.cost] : '#a0574a', 1); if (!o.lift) cast(u.id, star, px, py, k, o.face || 1, 0.42);
    if (o.glow) { x.save(); x.shadowColor = o.glow; x.shadowBlur = 24; }
    x.save(); x.translate(px, py - lift - hov); x.scale((1 - bob) * pop, (1 + bob) * pop); Art.draw(x, u.id, k, o.face || 1, fl, star); x.restore(); if (o.glow) x.restore();
    const top = py - lift - heightOf(d, star) * FIG * s * grow(star) - 12;
    if (!d.pve && ev > 0.6) stars(px, top, u.star); if (u.items && u.items.length) itemsRow(px, py + 5 - (o.lift || 0), u.items);
    x.restore();
  }
  /* Aufstieg: Licht zieht sich zusammen, dann bricht die neue Gestalt hervor */
  V.evolve = (u, px, py) => {
    const el = Fx.elOf({ d: AB.UNITS[u.id] }), t = V.time, big = u.star === 3; evo = { u: u.u, t0: t }; V.add({ k: 'suck', el, x: px, y: py - 40, d: 0.6, seed: t });
    V.add({ k: 'pillar', el, x: px, y: py, d: 1.5, w: big ? 78 : 50, wait: 0.35 }); V.add({ k: 'ring', el, x: px, y: py, r: big ? 210 : 130, d: 1, big, wait: 0.6, seed: t, boom: big ? 14 : 5 }); if (big) V.add({ k: 'dim', d: 1.7 });
  };

  /* ───────── Kampf ───────── */
  const posOf = (u) => { const b = V.cellPos(u.cell); if (u.mvT <= 0 || !u.mvD) return [b[0], b[1], b[2], 0]; const a = V.cellPos(u.from), k = 1 - AB.clamp((u.mvT - V.lerp) / u.mvD, 0, 1), e = u.jump ? k : k * k * (3 - 2 * k); return [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, Math.sin(k * Math.PI) * (u.jump ? 60 : 7)]; };
  V.lerp = 0;
  function fighter(S, u) {
    const [px, py, s, lift] = posOf(u), d = u.d, sz = ((d.look || {}).size || 1) * (u.big ? 1.25 : 1) * (d.pve || u.token ? 1 : grow(u.star)), k = FIG * s * sz, t = S.t + V.lerp;
    u.px = px; u.py = py; const star = d.pve || u.token ? 1 : u.star; u.ph = heightOf(d, star) * FIG * s * (u.big ? 1.25 : 1) * grow(star);
    const at = AB.clamp(1 - (t - u.lunge) / 0.22, 0, 1) * (u.lunge > 0 ? 1 : 0), ca = u.castT ? AB.clamp(1 - (t - u.castT) / 0.4, 0, 1) : 0, hit = u.hitT ? AB.clamp(1 - (t - u.hitT) / 0.12, 0, 1) : 0;
    const hid = t < u.hideT, stun = t < u.stunT, bob = V.calm || stun ? 0 : Math.sin(t * 4 + u.uid) * 0.018;
    x.save(); x.globalAlpha = hid ? 0.25 : u.ghost || (d.look || {}).ghost ? 0.62 : 1;
    base(px, py, k * 1.1, u.team === 0 ? '#6fe0b0' : '#ff5a48', 1); if (!hid) cast(u.id, star, px, py, k, u.face, 0.42);
    if (t < u.burnT) { x.globalAlpha *= 0.9; for (let i = 0; i < 3; i++) Art.icon2d(x, 'flame', px + (i - 1) * 15, py - 4 - ((t * 40 + i * 13) % 20), 13, i % 2 ? '#ffb347' : '#ff7a3a'); }
    x.save(); x.translate(px + u.face * Math.sin(at * Math.PI) * (u.rng > 1 ? -4 : 13), py - lift);
    x.rotate(u.face * Math.sin(at * Math.PI) * (u.rng > 1 ? -0.07 : 0.17)); x.scale(1 - bob - ca * 0.06, 1 + bob + ca * 0.1);
    if (ca > 0) { x.shadowColor = '#fff2b0'; x.shadowBlur = 26 * ca; }
    Art.draw(x, u.id, k, u.face, Math.max(hit * 0.6, ca * 0.35), star); x.restore();
    if (t < u.chillT || (stun && u.stunK === 'ice')) { x.globalAlpha = stun ? 0.55 : 0.28; x.fillStyle = '#9fe4ff'; x.beginPath(); const w = 26 * s * sz, h = u.ph * (stun ? 0.95 : 0.35); x.moveTo(px - w, py + 5); x.lineTo(px - w * 0.7, py - h); x.lineTo(px, py - h * 1.1); x.lineTo(px + w * 0.8, py - h * 0.9); x.lineTo(px + w, py + 5); x.fill(); x.globalAlpha = 1; }
    if (stun && u.stunK === 'bubble') { x.globalAlpha = 0.4; x.strokeStyle = '#d8fffa'; x.fillStyle = '#7ff0e0'; x.beginPath(); x.ellipse(px, py - u.ph * 0.45, 32 * s, u.ph * 0.6, 0, 0, 7); x.fill(); x.globalAlpha = 0.9; x.stroke(); x.globalAlpha = 1; }
    if (stun && u.stunK === 'root') { x.strokeStyle = '#6fae3f'; x.lineWidth = 4; for (let i = -1; i < 2; i++) { x.beginPath(); x.moveTo(px + i * 18, py + 5); x.quadraticCurveTo(px - i * 16, py - 16, px + i * 12, py - 34); x.stroke(); } }
    x.restore();
  }
  function bars(S, u) {
    const w = u.big || (u.d.look || {}).size > 1.4 ? 64 : u.token ? 34 : 46, a = u.px - w / 2, y = Math.max(16 - oy, u.py - u.ph - 17), sh = S.shieldSum(u), tot = Math.max(u.hpMax, u.hp + sh), t = S.t;
    if (t < u.hideT) return;
    x.fillStyle = '#0b0a1c'; x.beginPath(); x.roundRect(a - 2, y - 2, w + 4, u.m1 ? 13 : 9, 3); x.fill();
    x.fillStyle = '#3a2a28'; x.fillRect(a, y, w, 5.5);
    const hw = (u.hp / tot) * w; x.fillStyle = u.team === 0 ? '#58d08c' : '#e8604c'; x.fillRect(a, y, hw, 5.5);
    if (sh > 0) { x.fillStyle = '#f0f4ff'; x.fillRect(a + hw, y, (sh / tot) * w, 5.5); }
    x.fillStyle = 'rgba(0,0,0,.55)'; const seg = tot > 6000 ? 2000 : 300; for (let h = seg; h < tot; h += seg) x.fillRect(a + (h / tot) * w, y, 1, 4);
    if (u.m1) { x.fillStyle = '#4a9cf0'; x.fillRect(a, y + 7, (u.mana / u.m1) * w, 3); }
    if (!u.token && !u.d.pve) { stars(u.px, y - 9, u.star); const L = u.inst.items; if (L && L.length) L.forEach((id, i) => { const c = u.px + (i - (L.length - 1) / 2) * 19; x.fillStyle = '#35508c'; x.strokeStyle = '#0b0a1c'; x.lineWidth = 1.5; x.beginPath(); x.roundRect(c - 9, y + 13, 18, 18, 5); x.fill(); x.stroke(); itemAt(id, c, y + 22, 21); }); }
    if (t < u.stunT && u.stunK === 'stun') for (let i = 0; i < 3; i++) { const q = t * 6 + i * 2.1; Art.icon2d(x, 'star', u.px + Math.cos(q) * 16, y - 6 + Math.sin(q) * 4, 10, '#ffe05a'); }
    if (t < u.woundT) Art.icon2d(x, 'heart', u.px + w / 2 + 9, y + 3, 11, '#a03a4a');
    if (t < u.poisT) Art.icon2d(x, 'drop', u.px - w / 2 - 9, y + 3, 11, '#a4e23e');
  }

  /* ───────── Effekte ───────── */
  V.reset = () => { V.by = {}; V.hitAt = 0; fx = []; ghosts = []; shake = 0; dim = 0; evo = null; zoom = 0; flash = 0; Fx.clear(); };
  /* Wucht: Beben, kurzer Kameraruck zum Einschlag und ein Lichtblitz */
  V.jolt = (p, px, py) => { if (V.calm) return; shake = Math.min(17, Math.max(shake, 5.5 * p)); if (p > 0.95 && V.time > (V.hitAt || 0)) { V.hitAt = V.time + 0.7; zoom = Math.min(0.04, 0.02 * p); zx = px; zy = py; flash = Math.min(0.2, 0.1 * p); } };
  V.count = (k) => { let n = 0; for (const f of fx) if (f.k === k && f.b !== 'riss') n++; return n; };
  V.add = (o) => { o.t0 = V.time + (o.wait || 0); fx.push(o); };
  const fmt = (n) => (n >= 1000 ? (n / 1000).toFixed(1).replace('.', ',') + 'k' : n);
  V.consume = (S, snd) => {
    const by = V.by || (V.by = {}); S.units.forEach((u) => (by[u.uid] = u));
    const at = (id) => by[id], dense = fx.length > 220;
    for (const e of S.ev) {
      const a = at(e.a), b = at(e.b), src = at(e.s), el = Fx.elOf(src || a), seed = Math.random() * 99;
      switch (e.k) {
        case 'proj': if (a && b) V.add({ k: 'proj', a, b, d: e.d, el, big: e.big, arrow: (a.d.traits || []).includes('schuetze'), x0: a.px + a.face * 18, y0: a.py - a.ph * 0.5 }); break;
        case 'dmg': if (!a || a.px == null) break; if (e.dot && dense) break; if (!e.dot) { snd(e.crit ? 'crit' : 'hit'); if (!dense && !V.calm) Fx.sparks(a.px, a.py - a.ph * 0.5, e.ty === 'm' ? '#b8d8ff' : '#ffe0a0', e.crit ? 14 : 5, e.crit ? 330 : 210); } if (e.v >= 4) V.add({ k: 'num', x: a.px + (Math.random() - 0.5) * 30, y: a.py - a.ph * 0.75, s: e.v > 999 ? fmt(e.v) : e.v, col: e.ty === 'p' ? '#ffb27a' : e.ty === 'm' ? '#9ac4ff' : '#fff', z: e.dot ? 12 : AB.clamp(15 + e.v / 40, 16, 36), crit: e.crit, d: 0.75 }); break;
        case 'heal': if (a && a.px != null) { snd('heal'); if (!dense) for (let i = 0; i < 5; i++) V.add({ k: 'mote', x: a.px + (Math.random() - 0.5) * 40, y: a.py - Math.random() * 34, d: 0.6 + Math.random() * 0.5 }); V.add({ k: 'num', x: a.px, y: a.py - a.ph * 0.9, s: '+' + e.v, col: '#7df0a0', z: 14, d: 0.8 }); } break;
        case 'gold': if (a) V.add({ k: 'num', x: a.px, y: a.py - a.ph, s: '+' + e.v + ' Gold', col: '#ffd65a', z: 18, d: 1.4 }); break;
        case 'cast': if (a && a.px != null) { snd('cast'); { const g = at(e.g), i = S.ev.indexOf(e), rg = S.ev.slice(i + 1).find((q) => q.k === 'ring' && q.s === e.a); Fx.cast(a, g && g.px != null ? [g.px, g.py] : null, rg ? V.cellPos(rg.c) : null); } const big = !a.token && !V.calm && (a.d.cost === 5 || a.star === 3 || a.d.pve && a.big), E = Fx.elOf(a); V.add({ k: 'sigil', a, el: E, d: big ? 1.1 : 0.7, big }); if (big) { V.add({ k: 'dim', d: 1 }); V.add({ k: 'pillar', a, el: E, d: 0.75, w: 40 }); Fx.burst(E, a.px, a.py - a.ph * 0.4, 26, 260, 5, 160); } V.add({ k: 'num', x: a.px, y: a.py - a.ph - 28, s: e.n, col: big ? Fx.EL[E].h : '#fff', z: big ? 25 : 14, d: big ? 1.3 : 0.8, slow: 1 }); } break;
        case 'die': if (a && a.px != null) { snd('die'); ghosts.push({ u: a, x: a.px, y: a.py, t0: V.time }); Fx.burst(Fx.elOf(a), a.px, a.py - a.ph * 0.45, V.calm ? 6 : 20, 170, 4.5, 120); } break;
        case 'ring': snd(e.big ? 'boom' : 'hit'); if (e.big && !V.calm) shake = Math.max(shake, 5 + e.r * 2); { const p = V.cellPos(e.c); const f = { k: 'ring', el, seed, x: p[0], y: p[1], r: (e.r + 0.55) * HW * p[2], d: e.big ? 1.15 : 0.8, big: e.big }; V.add(f); if (!V.calm && fx.length < 90) Fx.ringStart(f); } break;
        case 'zap': if (a && b) { snd('zap'); V.add({ k: 'zap', a, b, el, d: el === 'sam' ? 0.4 : 0.36, seed }); if (!V.calm && b.px != null) Fx.burst(el, b.px, b.py - b.ph * 0.5, 8, 190, 3.6, 40); } break;
        case 'beam': if (a && b) V.add({ k: 'beam', a, b, el, d: 0.55 }); break;
        case 'slash': if (a) { V.add({ k: 'slash', a, el, d: 0.3, seed }); if (!V.calm && a.px != null) Fx.burst(el, a.px, a.py - a.ph * 0.5, 9, 210, 3.8, 30); } break;
        case 'strike': if (a) { snd('zap'); V.add({ k: 'strike', a, el, d: 0.42, seed }); if (!V.calm && a.px != null) { Fx.burst(el, a.px, a.py - 10, 14, 260, 4, 110); shake = Math.max(shake, 3); } } break;
        case 'line': if (a) { const p0 = [AB.PX[a.cell], AB.PY[a.cell]], p1 = proj(p0[0] + e.dx * e.len, p0[1] + e.dy * e.len); V.add({ k: 'line', a, x1: p1[0], y1: p1[1] - 26, el, d: 0.5 }); } break;
        case 'cone': if (a) V.add({ k: 'cone', a, ang: e.ang, len: e.len, el, d: 0.65 }); break;
        case 'wave': V.add({ k: 'wave', team: e.team, el, seed, d: 1.1, soft: e.soft }); if (!e.soft) { snd('boom'); if (!V.calm) shake = 9; } break;
        case 'puff': case 'spawn': case 'buff': case 'shield': case 'revive': { const u = a; if (u) { const p = u.px != null ? [u.px, u.py] : V.cellPos(u.cell); V.add({ k: e.k === 'shield' ? 'shield' : 'puff', u, x: p[0], y: p[1] - 24, col: e.col || '#fff', el, d: e.k === 'shield' ? 0.8 : e.k === 'revive' ? 1 : 0.5 }); if (e.k === 'revive') { V.add({ k: 'pillar', x: p[0], y: p[1], el: Fx.elOf(u), d: 1.1, w: 60 }); Fx.burst(Fx.elOf(u), p[0], p[1] - 30, 40, 260, 5, 200); } if (e.k === 'revive') snd('magic'); } } break;
      }
    }
    S.ev.length = 0;
  };
  const mid = (u) => [u.px || 0, (u.py || 0) - (u.ph || 50) * 0.45];
  function drawFx(under) {
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (const f of fx) {
      const isU = f.k === 'ring' || f.k === 'sigil' || f.under; if (under && !isU || !under && f.under) continue;
      const k = (V.time - f.t0) * V.fxSpeed / f.d; if (k >= 1 || k < 0) continue; const o = 1 - k; x.save();
      if (f.boom) { shake = V.calm ? 0 : f.boom; f.boom = 0; if (!V.calm) Fx.ringStart(f); }
      if (f.k === 'num') { if (!under) { x.globalAlpha = Math.min(1, o * 2.4); const y = f.y - (f.slow ? 14 : 42) * (1 - o * o), z = f.z * (V.big || 1) * (f.crit ? 1.3 : 1) * (k < 0.14 ? 1.5 - k * 3.6 : 1); x.font = '700 ' + z.toFixed(0) + 'px Bahnschrift, "DIN Condensed", "Arial Narrow", sans-serif'; x.textAlign = 'center'; x.lineWidth = z * 0.2; x.strokeStyle = 'rgba(14,6,34,.9)'; const s = f.crit ? f.s + '!' : String(f.s); x.strokeText(s, f.x, y); x.fillStyle = f.crit ? '#ffd83a' : f.col; x.fillText(s, f.x, y); } }
      else if (f.k === 'ring') Fx.ring(x, f, k, under);
      else if (f.k === 'sp') Fx.spell(x, f, k);
      else if (f.k === 'sigil') { if (under && f.a.px != null) Fx.sigil(x, f, k, f.a); }
      else if (f.k === 'pillar') Fx.pillar(x, f, k, f.a ? f.a.px : f.x, f.a ? f.a.py : f.y);
      else if (f.k === 'suck') { x.globalCompositeOperation = 'lighter'; const E = Fx.EL[f.el]; for (let i = 0; i < 26; i++) { const a = i * 2.399 + k * 3, r = (1 - ((k * 1.5 + i * 0.13) % 1)) * 120; Fx.glow(x, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.8, 9, i % 2 ? E.m : E.h, Math.min(1, k * 3)); } Fx.glow(x, f.x, f.y, 90 * k, E.h, k); }
      else if (f.k === 'mote') { x.globalCompositeOperation = 'lighter'; Fx.glow(x, f.x, f.y - k * 46, 11, '#4dff9a', Math.sin(k * 3.14)); x.globalAlpha = Math.sin(k * 3.14); x.fillStyle = '#d8ffe4'; x.fillRect(f.x - 4, f.y - k * 46 - 1.2, 8, 2.4); x.fillRect(f.x - 1.2, f.y - k * 46 - 4, 2.4, 8); }
      else if (f.k === 'cone') Fx.cone(x, f, k, f.a);
      else if (f.k === 'wave') Fx.wave(x, f, k);
      else if (f.k === 'proj') Fx.proj(x, f, k, mid(f.b));
      else if (f.k === 'zap') Fx.zap(x, f, k, mid(f.a), mid(f.b));
      else if (f.k === 'strike') { const b = mid(f.a); Fx.bolt(x, b[0] + 46, -60, b[0], b[1] + 22, f.seed, Fx.EL[f.el], o, 4.6); }
      else if (f.k === 'beam') Fx.beam(x, f, k, mid(f.a), mid(f.b));
      else if (f.k === 'line') Fx.lance(x, f, k, mid(f.a));
      else if (f.k === 'slash') Fx.slash(x, f, k, mid(f.a));
      else if (f.k === 'shield') Fx.shield(x, f, k, mid(f.u));
      else if (f.k === 'puff') { x.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const a = i * 0.9 + f.t0 * 3, r = 8 + 36 * Math.sqrt(k); Fx.glow(x, f.x + Math.cos(a) * r, f.y + Math.sin(a) * r * 0.7, 18 * o + 2, f.col, o); } }
      x.restore();
    }
    if (!under) { Fx.parts(x); fx = fx.filter((f) => ((V.time - f.t0) * V.fxSpeed) / f.d < 1); }
  }
  V.fxSpeed = 1;

  /* Lichtstimmung: helle Stellen strahlen aus, warmes Licht links oben, kühle Tiefe rechts unten */
  let b1 = null, b2 = null, gr = null, grk = '';
  function grade() {
    const w = cv.width, h = cv.height, q = Math.max(2, Math.round(w / 260)), a = Math.ceil(w / q), b = Math.ceil(h / q);
    if (!b1) { b1 = document.createElement('canvas'); b2 = document.createElement('canvas'); }
    if (b1.width !== a || b1.height !== b) { b1.width = a; b1.height = b; b2.width = Math.ceil(a / 3); b2.height = Math.ceil(b / 3); }
    x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1;
    if (!V.calm) {
      const p = b1.getContext('2d'), r = b2.getContext('2d'); p.globalCompositeOperation = 'source-over'; p.drawImage(cv, 0, 0, a, b); p.globalCompositeOperation = 'multiply'; p.drawImage(b1, 0, 0); p.drawImage(b1, 0, 0);
      r.drawImage(b1, 0, 0, b2.width, b2.height); x.globalCompositeOperation = 'screen'; x.imageSmoothingQuality = 'high'; x.globalAlpha = 0.34; x.drawImage(b2, 0, 0, w, h); x.globalAlpha = 0.22; x.drawImage(b1, 0, 0, w, h);
    }
    if (grk !== w + 'x' + h) { grk = w + 'x' + h; gr = x.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,196,120,.34)'); gr.addColorStop(0.45, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(30,20,120,.42)'); }
    x.globalCompositeOperation = 'soft-light'; x.globalAlpha = 1; x.fillStyle = gr; x.fillRect(0, 0, w, h); x.restore();
  }

  /* o: {arena, battle, mine:[units], foe:[units], drag:{u,x,y}, sel, hoverCell, hoverBench, cursor, marks, hiUid} */
  V.draw = (o, dt) => {
    if (dt) V.slow = (V.slow || 0.016) * 0.95 + dt * 0.05; /* langsamer Rechner: weniger Schichten je Zauber */ V.time += dt; Fx.step(dt * V.fxSpeed); const dk = fx.some((f) => f.k === 'dim' && V.time >= f.t0) ? 1 : 0; dim += (dk - dim) * Math.min(1, dt * (dk ? 12 : 4)); x.setTransform(scale, 0, 0, scale, ox * scale, oy * scale);
    if (shake > 0.3) { x.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= Math.pow(0.002, dt); }
    if (zoom > 0.001) { x.translate(zx, zy); x.scale(1 + zoom, 1 + zoom); x.translate(-zx, -zy); zoom *= Math.pow(0.004, dt); }
    ground(o.arena, o);
    const S = o.battle;
    (o.mine || []).forEach((u) => { if (u.b >= 0 && !(o.drag && o.drag.u === u)) { const p = V.benchPos(u.b); idle(u, p[0], p[1], 0.94, { glow: o.sel === u ? '#ffe9a8' : null }); } });
    if (S) {
      drawFx(true);
      ghosts = ghosts.filter((q) => V.time - q.t0 < 0.5);
      ghosts.forEach((q) => { const k = (V.time - q.t0) / 0.5; x.save(); x.globalAlpha = 1 - k; x.translate(q.x, q.y + 4 * k); x.rotate(-q.u.face * k * 1.1); const st = q.u.d.pve || q.u.token ? 1 : q.u.star; Art.draw(x, q.u.id, FIG * ((q.u.d.look || {}).size || 1) * grow(st), q.u.face, 0.8 * (1 - k), st); x.restore(); });
      const L = S.units.filter((u) => u.alive); L.forEach((u) => { const p = posOf(u); u.sy = p[1]; }); L.sort((a, b) => a.sy - b.sy);
      L.forEach((u) => fighter(S, u)); L.forEach((u) => bars(S, u)); drawFx(false);
    } else {
      const L = []; (o.foe || []).forEach((u) => L.push([u, V.cellPos(AB.toCell(1, u.c, u.r)), 1])); (o.mine || []).forEach((u) => { if (u.b < 0 && !(o.drag && o.drag.u === u)) L.push([u, V.cellPos(AB.toCell(0, u.c, u.r)), 0]); });
      L.sort((a, b) => a[1][1] - b[1][1]);
      L.forEach(([u, p, f]) => idle(u, p[0], p[1], p[2], { face: f ? -1 : 1, alpha: f ? 0.88 : 1, glow: o.sel === u ? '#ffe9a8' : u.u === o.hiUid ? '#ffd65a' : null }));
      drawFx(true); drawFx(false);
    }
    if (o.drag && o.drag.u) idle(o.drag.u, o.drag.x, o.drag.y + 26, 1.08, { lift: 8, glow: '#ffe9a8' });
    if (flash > 0.01) { x.save(); x.globalCompositeOperation = 'overlay'; x.fillStyle = 'rgba(255,250,235,' + flash.toFixed(3) + ')'; x.fillRect(-ox - 40, -oy - 40, cw + 80, ch + 80); x.restore(); flash *= Math.pow(0.0004, dt); }
    Sc.air(x, o.arena, V.calm ? 0 : V.time, -ox, -oy, cw, ch, 1); grade();
  };
  /* Trifft der Zeiger eine Figur? (Kampf) */
  V.pickFighter = (S, px, py) => { let b = null, bd = 1e9; S.units.forEach((u) => { if (!u.alive || u.px == null) return; const dx = Math.abs(u.px - px), dy = py - (u.py - u.ph * 0.5); if (dx < 27 && Math.abs(dy) < u.ph * 0.6) { const d = dx + Math.abs(dy) * 0.5; if (d < bd) { bd = d; b = u; } } }); return b; };
})(globalThis.AB);
