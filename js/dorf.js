/* Weihnachtsdorf: das Hauptmenü als Karte. Häuser öffnen die Fenster des Spiels, eigene Regeln stehen hier nicht.
   ui.js reicht mit D.start alles herein, was das Dorf wissen muss, und ruft D.zeig (Stand geändert), D.takt (ein Bild) und D.aus auf. */
(function (AB) {
  'use strict';
  const D = AB.Dorf, A = AB.Art, Au = AB.Audio, glow = AB.Fx.glow, { CMDS, MUTS } = AB, W = D.W, H = D.H, icon = A.icon;
  const touch = matchMedia('(pointer:coarse)').matches, S = (y) => 0.62 + ((y - 420) / 1000) * 0.62;
  let c = null, host = null, calm = false; const $ = (q) => host.querySelector(q);

  /* ───────── Orte ───────── */
  const O = [
    { id: 'huette', name: 'Sams Hütte', x: 868, y: 992, tx: 905, ty: 1030, wy: 10, col: '#ffb45a', ic: 'cap' },
    { id: 'schmiede', name: 'Schmiede', x: 1590, y: 965, tx: 1500, ty: 990, sx: 50, col: '#ff9a3c', ic: 'anvil', ruin: 'r_schmiede', person: 'kim', px: -152, py: 44, rv: [1600, 890, 370, 240] },
    { id: 'halle', name: 'Heldenhalle', x: 742, y: 712, tx: 775, ty: 728, wx: -40, wy: 40, col: '#ffc53a', ic: 'crown', person: 'marthe', px: 196, py: 24 },
    { id: 'baum', name: 'Der große Baum', x: 1200, y: 906, tx: 1130, ty: 968, col: '#ffe27a', ic: 'star' },
    { id: 'taverne', ruin: 'r_taverne', x: 506, y: 1052, tx: 545, ty: 1090, wy: 70, col: '#ffb45a' }, { id: 'spielzeug', ruin: 'r_spielzeug', x: 2016, y: 936, tx: 1990, ty: 962, wy: 50, col: '#ff8fb0' },
    { id: 'tor', ruin: 'r_tor', x: 262, y: 768, tx: 268, ty: 786, wx: 40, wy: -20, col: '#5fe0a0' }, { id: 'turm', ruin: 'r_turm', x: 1978, y: 512, tx: 1860, ty: 668, wx: 150, wy: -70, col: '#7fd6ff' },
  ], ORT = Object.fromEntries(O.map((o) => [o.id, o])), BAUM = ORT.baum, ESSE = ORT.schmiede, BR = { id: 'bruecke', x: 1650, y: 1290 };
  const zack = (rv, seed) => { const r = AB.mkRng(seed * 77 + 5), P = []; for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.2832, q = 1 + (i % 2 ? -0.05 : 0.05) + (AB.rnd(r) - 0.5) * 0.12; P.push([rv[0] + Math.cos(a) * rv[2] * q, rv[1] + Math.sin(a) * rv[3] * q]); } return P; };
  const male = (p, P, rv, k) => { P.forEach(([a, b], i) => { const u = rv[0] + (a - rv[0]) * k, v = rv[1] + (b - rv[1]) * k; i ? p.lineTo(u, v) : p.moveTo(u, v); }); p.closePath(); };
  /* Aufgetaute Flächen und Beiwerk wachsen mit der Ruhmstufe: [ab Stufe, Fläche]; -1 heißt: zusammen mit der Schmiede */
  const INSEL = [[0, [1080, 900, 420, 330]], [0, [780, 690, 380, 200]], [0, [880, 1140, 210, 120]], [-1, ESSE.rv], [2, [1400, 705, 210, 120]], [4, [1585, 712, 210, 120]], [5, [560, 850, 210, 125]], [7, [1330, 1190, 260, 110]]].map(([ab, rv], i) => ({ ab, rv, P: zack(rv, i + 1) }));
  const DEKO = [
    ['tanne2', 1010, 640, 1, 0], ['tanne', 1420, 640, 0.95, 0], ['tanne2', 640, 836, 1, 0], ['tanne', 1130, 640, 0.9, 0], ['tanne2', 1330, 610, 0.9, 0], ['tanne', 400, 610, 0.9, 0], ['tanne2', 470, 650, 1, 0], ['tanne', 60, 700, 1.1, 0], ['tanne2', 20, 860, 1.25, 0], ['tanne', 110, 930, 1.2, 0], ['tanne2', 210, 1000, 1.2, 0], ['tanne', 70, 1130, 1.35, 0], ['tanne2', 170, 1250, 1.2, 0], ['tanne', 20, 1350, 1.3, 0], ['tanne2', 2350, 860, 1.25, 0], ['tanne', 2270, 800, 1.1, 0], ['tanne2', 2380, 1130, 1.3, 0], ['tanne', 2270, 1190, 1.35, 0], ['tanne2', 2120, 1270, 1.35, 0], ['tanne', 2340, 1330, 1.5, 0], ['tanne2', 1730, 700, 0.9, 0], ['tanne', 1660, 640, 0.9, 0], ['tanne', 330, 1390, 1.2, 0], ['tanne2', 130, 1450, 1.4, 0], ['tanne', 1990, 1390, 1.2, 0], ['tanne2', 2210, 1450, 1.4, 0], ['tanne', 560, 1470, 1, 0], ['tanne', 1310, 1490, 0.95, 0], ['tanne2', 1840, 1480, 1, 0],
    ['schneemann', 1052, 1096, 0.95, 0], ['lampe', 1010, 958, 1, 0], ['lampe', 960, 760, 1, 0], ['haus1', 1030, 742, 1, 0], ['feuer', 880, 1168, 1, 0], ['lampe', 1424, 940, 1, -1], ['lampe', 1570, 1112, 1, -1], ['schlitten', 1330, 1100, 1, -1],
    ['haus2', 1400, 720, 1, 2], ['stand', 1180, 1165, 0.95, 3], ['haus3', 1585, 728, 1, 4], ['haus2', 560, 862, 0.92, 5], ['lampe', 480, 860, 1, 5], ['stand', 1360, 1235, 0.95, 7],
  ];
  const LAMPEN = DEKO.filter((d) => d[0] === 'lampe').map((d) => ({ tx: d[1] + 20, ty: d[2] + 6, r: 110, a: 0.34, licht: '#ffb44a' })).concat([{ tx: 880, ty: 1168, r: 170, a: 0.5, licht: '#ff7a2a' }, { tx: 1200, ty: 915, r: 300, a: 0.3, licht: '#ffcf6a' }]);
  /* Wer herumläuft: [Bild, x1, y1, x2, y2, Tempo, ab Stufe]. Freigespielte Kommandanten kommen auf ihre eigenen Plätze */
  const VOLK = [['kind1', 1090, 1010, 1380, 1030, 46, 0], ['kind2', 1330, 1052, 1080, 1056, 52, 0], ['frau', 980, 830, 1060, 1040, 26, 0], ['kind1', 1560, 1050, 1700, 1040, 40, -1], ['nussknacker', 1290, 820, 1440, 860, 22, 3], ['frau', 1180, 1190, 1390, 1200, 24, 7]];
  const PLATZ = { brannt: [806, 1160, 1], aurelia: [954, 1166, -1], orin: [834, 1212, 1], sylva: [1010, 820, 1130, 800, 20], tikka: [1300, 1085, -1], nyx: [690, 780, 1], voss: [1060, 1150, 1130, 1140, 24], kaela: [1420, 1010, 1330, 960, 22], morrgat: [560, 780, 640, 800, 16], maris: [1235, 1090, 1] };

  /* ───────── Zustand ───────── */
  let lvl = 1, esse = false, tafel = '', an = null, t = 0, bereit = false, satt = false, bodenK, bodenW, Q = 2, dpr = 1, vw = 1, vh = 1, cv, x, bn = -1, puls = 0, arbeit = null, gesamt = 1, uhr = 0, ruhe = 0;
  const cam = { x: 1170, y: 835, z: 0.9 }, ziel = { x: 1170, y: 835, z: 0.7 }, sam = { x: 960, y: 1052, f: 1, weg: [], hop: 0 }, teil = [], ringe = [], ein = {};
  const baumStufe = () => (lvl > 10 ? 7 : lvl > 8 ? 6 : lvl > 6 ? 5 : lvl > 4 ? 4 : Math.min(3, lvl)), frei = (o) => (o === ESSE ? esse : !o.ruin), ist = (ab) => (ab < 0 ? esse || (an && an.t > 1.9) : lvl >= ab);
  const zmin = () => Math.max(vw / W, vh / H), offen = () => (tafel ? $('#tafel').offsetWidth : 0);
  const klemm = (k) => { k.z = AB.clamp(k.z, zmin(), 3.2); const a = vw / 2 / k.z, b = vh / 2 / k.z; k.x = AB.clamp(k.x, Math.min(a, W / 2), Math.max(W - a, W / 2)); k.y = AB.clamp(k.y, Math.min(b, H / 2), Math.max(H - b, H / 2)); return k; };
  const rahmen = (bx, by, bw, bh) => { const f = offen(), z = Math.max(zmin(), Math.min((vw - f) / bw, (vh - 30) / bh)); ziel.z = z; ziel.x = bx + f / 2 / z; ziel.y = by + $('#leiste').offsetHeight * (vh < 600 ? 0.64 : 0.45) / z; klemm(ziel); };
  const uebersicht = () => rahmen(1165, bn > 5 ? 752 : 790, 1150, bn > 5 ? 905 : 830);
  const hin = (o) => { const s = S(o.y), b = o === BAUM; rahmen(o.x + 20, o.y - (b ? 60 + D.baumH(Math.max(0, bn)) * 0.45 : 110) * s, 760, b ? 380 + D.baumH(Math.max(0, bn)) * 0.7 : 470); };
  const ease = (k) => 1 - (1 - k) ** 3, back = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2, seg = (v, a, b) => AB.clamp((v - a) / (b - a), 0, 1);

  /* ───────── Das Eis um die Schmiede bricht: Ablauf in Sekunden ───────── */
  const DAUER = 5.2, einmal = (k, wann, f) => { if (an && !an.f[k] && an.t >= wann) { an.f[k] = 1; f(); } };
  const funken = (a, b, n, k, v, art) => { for (let i = 0; i < n; i++) { const w = Math.random() * 6.283, q = v * (0.3 + Math.random() * 0.9); teil.push({ x: a, y: b, u: Math.cos(w) * q, v: Math.sin(w) * q * 0.8 - v * 0.35, t: 0, l: 0.6 + Math.random() * 0.9, c: k[i % k.length], s: 2 + Math.random() * 5, art, w: Math.random() * 6, g: art === 'glut' ? 90 : 420 }); } };
  const befreie = () => { schliess(1); an = { t: 0, f: {} }; hin(ESSE); host.classList.add('eisbruch'); if (calm) fertig(); };
  function fertig() { an = null; host.classList.remove('eisbruch'); esse = true; c.befreit(); tafel = 'frisch'; tafelBau(); schilder(); hin(ESSE); }
  function lauf(dt) {
    if (!an) return; const o = ESSE, k = S(o.y); an.t += dt; einmal('kling', 0.5, () => Au.play('zap')); einmal('kling2', 0.85, () => Au.play('zap'));
    einmal('bruch', 1.15, () => { Au.play('boom'); an.stoss = 1; funken(o.x, o.y - 10 - 90 * k, 46, ['#d8f6ff', '#7fc4ee', '#ffffff', '#ffc53a'], 420, 'eis'); ringe.push({ x: o.rv[0], y: o.rv[1], a: o.rv[2], b: o.rv[3], t: 0, c: o.col }); });
    einmal('bau', 1.7, () => { Au.play('forge'); funken(o.x, o.y - 6, 26, ['#e6f0fd', '#c9dbf4'], 240, 'staub'); }); einmal('steht', 2.45, () => { Au.play('star2'); an.funke = 1; });
    einmal('blick', 2.7, () => rahmen((o.x + BAUM.x) / 2, 770, 1000, 640)); einmal('baum', 3.7, () => { wachse(bn); });
    if (an.t >= DAUER) fertig();
  }
  const wachse = (n) => { bn = n; puls = t; funken(BAUM.x, BAUM.y - D.baumH(n) * S(BAUM.y) * 0.6, 44, ['#ffe27a', '#ffc53a', '#fff6d0'], 280, 'glut'); Au.play('magic'); };

  /* ───────── Zeichnen ───────── */
  const setz = (b, a, y, k, o) => { o = o || {}; x.save(); x.translate(a, y); if (o.dreh) x.rotate(o.dreh); x.scale(k * (o.f || 1) * (o.sx || 1), k * (o.sy || 1)); if (o.al != null) x.globalAlpha = o.al; x.drawImage(b.cv, -b.ox, -b.oy, b.w, b.h); x.restore(); };
  const schatten = (a, y, w) => { x.fillStyle = 'rgba(6,6,34,.42)'; x.beginPath(); x.ellipse(a + w * 0.12, y + 2, w, w * 0.16, 0, 0, 7); x.fill(); };
  const figur = (id) => { if (id === 'kim') { const m = an && an.n === 1 && an.t < DAUER; return { cv: A.smith(Math.sin(t * 2.2) > 0.72 && !m ? 'hoch' : 'ruhe', 1, 2.5), w: 190, h: 170, ox: 84, oy: 150, k: 0.86 }; } return D.bild(id, 2.5); };
  const held = (id) => ({ cv: A.sprite(id, 0, 1, 2.5), w: A.W, h: A.H, ox: A.OX, oy: A.OY });
  /* Lichter, Rauch und Feuer eines Bildes */
  const leben = (b, a, y, k, i, st) => {
    const m = b.meta; x.save(); x.globalCompositeOperation = 'lighter';
    m.bulbs.forEach(([p, q, c, r], j) => glow(x, a + p * k, y + q * k, r * k * 1.2, c, 0.45 + 0.4 * Math.sin(t * 2.4 + j * 1.9 + i))); m.wins.forEach((w, j) => { if (w.w > 2 && w.h > 2) glow(x, a + w.p[0] * k, y + w.p[1] * k, w.w * w.s * k * 1.5, w.c2, 0.26 + 0.05 * Math.sin(t * 3 + j * 2 + i)); });
    m.fire.forEach(([p, q, r], j) => glow(x, a + p * k, y + q * k, r * k * (1 + 0.07 * Math.sin(t * 9 + j * 3 + i)), b === D.bild('turm', Q) ? '#6fd8ff' : st === 'tor' ? '#4fe89a' : '#ff9a3c', 0.5 + 0.1 * Math.sin(t * 7 + j))); 
    if (m.portal) { const [p, q] = m.portal; for (let j = 0; j < 9; j++) { const w = t * (0.5 + j * 0.05) + j * 0.7, z = 1 - ((t * 0.16 + j / 9) % 1); glow(x, a + (p + Math.cos(w * 2) * 66 * z) * k, y + (q + Math.sin(w * 2) * 104 * z) * k, 16 * k, '#9affc0', 0.55); } }
    if (m.beacon) glow(x, a + m.beacon[0] * k, y + m.beacon[1] * k, (90 + 14 * Math.sin(t * 2)) * k, '#7fe0ff', 0.7); if (m.crown) { glow(x, a + m.crown[0] * k, y + m.crown[1] * k, (190 + 16 * Math.sin(t * 1.7)) * k, '#ffc53a', 0.62); }
    x.restore();
    m.smoke.forEach(([p, q], j) => { for (let n = 0; n < 5; n++) { const v = (t * 0.17 + n / 5 + j * 0.3 + i * 0.13) % 1; x.globalAlpha = 0.42 * Math.sin(v * 3.14); x.fillStyle = n % 2 ? '#9aa8d4' : '#b8c4e6'; x.beginPath(); x.arc(a + (p + Math.sin(v * 5 + n) * 7 + v * 26) * k, y + (q - v * 92) * k, (6 + v * 17) * k, 0, 7); x.fill(); } x.globalAlpha = 1; });
  };
  const da = (key, ab, wart) => { if (!ist(ab)) { delete ein[key]; return 0; } if (ein[key] == null) ein[key] = satt && !calm ? t + (wart || 0) : t - 9; return t < ein[key] ? 0 : back(seg(t - ein[key], 0, 0.55)); };
  const laeufer = (E, b, L, i, k0, form) => { const [x1, y1, x2, y2, v] = L, len = Math.hypot(x2 - x1, y2 - y1), u = (t * v + i * 170) % (len * 2 + 160), steht = (u > len && u < len + 80) || u > len * 2 + 80, h = u < len + 80, k = h ? Math.min(1, u / len) : Math.max(0, 1 - (u - len - 80) / len), px = x1 + (x2 - x1) * k, py = y1 + (y2 - y1) * k; E.push([py, () => { const s = S(py) * k0, w = t * v * 0.16 + i; schatten(px, py, 22 * s); setz(b, px, py - (steht ? 0 : Math.abs(Math.sin(w)) * 5), s * form, { f: (x2 > x1) === h ? 1 : -1, dreh: steht ? 0 : Math.sin(w) * 0.05, sy: steht ? 1 + Math.sin(t * 2.2 + i) * 0.012 : 1 }); }]); };
  function zeichne() {
    x.setTransform(1, 0, 0, 1, 0, 0); const z = cam.z * dpr, st = an && an.stoss ? (an.stoss *= 0.9) * 9 : 0; x.setTransform(z, 0, 0, z, cv.width / 2 - cam.x * z + (Math.random() - 0.5) * st * dpr, cv.height / 2 - cam.y * z + (Math.random() - 0.5) * st * dpr);
    x.drawImage(bodenK, 0, 0, W, H); const p = new Path2D(); INSEL.forEach((q, i) => { const k = q.ab < 0 ? (esse ? 1 : an ? ease(seg(an.t, 1.15, 2.7)) : 0) : ist(q.ab) ? Math.max(0.01, Math.min(1, da('i' + i, q.ab))) : 0; if (k > 0) male(p, q.P, q.rv, k); });
    x.lineJoin = 'miter'; [['#0a0820', 17], ['#a8d8f8', 10]].forEach(([k, w]) => { x.strokeStyle = k; x.lineWidth = w; x.stroke(p); }); x.save(); x.clip(p); x.drawImage(bodenW, 0, 0, W, H); x.restore();
    ringe.forEach((r) => { const k = ease(r.t / 1.5); x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1 - k; x.strokeStyle = r.c; x.lineWidth = 16 * (1 - k) + 2; x.beginPath(); x.ellipse(r.x, r.y, r.a * k, r.b * k, 0, 0, 7); x.stroke(); x.restore(); });
    const E = [], neu = (y, f) => E.push([y, f]);
    DEKO.forEach(([n, a, y, s, ab], i) => { const k = da('d' + i, ab, 0.3 + (i % 5) * 0.12); if (!k) return; const b = D.bild(n, Q), q = S(y) * s; neu(y, () => { schatten(a, y, b.w * 0.34 * q); setz(b, a, y, q, { sy: k }); if (k > 0.9) leben(b, a, y, q, i, n); }); });
    { const b = D.bild('baum' + bn, Q), k = S(BAUM.y) * 1.06, v = 0.86 + 0.14 * back(seg(t - puls, 0, 0.7)); neu(BAUM.y, () => { schatten(BAUM.x, BAUM.y, (74 + bn * 15) * k); setz(b, BAUM.x, BAUM.y, k, { sx: 2 - v - (1 - v) * 0.4, sy: v }); leben(b, BAUM.x, BAUM.y, k, 3); }); }
    O.forEach((o, i) => {
      if (o === BAUM) return; const q = S(o.y) * (o.id === 'turm' ? 0.98 : 1), auf = frei(o), los = an && o === ESSE, bau = los ? seg(an.t, 1.65, 2.5) : 0;
      if (auf || bau) neu(o.y, () => { const b = D.bild(o.id, Q); schatten(o.x + 20, o.y, b.w * 0.36 * q); if (auf) { setz(b, o.x, o.y, q); leben(b, o.x, o.y, q, i, o.id); } else { const k = back(bau), hh = b.h * q * Math.min(1, bau * 1.25); x.save(); x.beginPath(); x.rect(o.x - b.w, o.y + 40 - hh - 20, b.w * 2, hh + 60); x.clip(); setz(b, o.x, o.y, q, { sy: Math.max(0.1, k), sx: 1.06 - 0.06 * bau }); x.restore(); if (bau > 0.9) leben(b, o.x, o.y, q, i, o.id); } });
      if (!auf && !(bau > 0.2)) { const rt = los ? an.t : 0; neu(o.y, () => { const b = D.bild(o.ruin, Q); schatten(o.x, o.y, b.w * 0.4 * q); setz(b, o.x, o.y, q); }); if (o === ESSE && rt < 1.15) neu(o.y + 26, () => splitter(o, o.x, o.y + 38, q, 1, rt, i)); }
      if (o.person && (auf || (los && an.t > 1.2))) { const j = los ? seg(an.t, 1.2, 2) : 1, a = o.x + o.px * q * ease(j), y = o.y + o.py * q, f = figur(o.person); neu(y, () => { const k = S(y) * 0.92 * (f.k || 1); schatten(a, y, 26 * k); setz(f, a, y - Math.sin(j * 3.14) * 110 * q, k, { sy: 1 + Math.sin(t * 2.1 + i) * 0.012 }); }); }
    });
    Object.keys(PLATZ).forEach((id, i) => { if (CMDS[id].lvl > lvl) return; const L = PLATZ[id], b = held(CMDS[id].lead); if (L.length > 3) return laeufer(E, b, L, i, 1, 0.72); const [a, y, f] = L, k = S(y) * 0.72; neu(y, () => { schatten(a, y, 24 * k); setz(b, a, y, k, { f, sy: 1 + Math.sin(t * 2 + i * 2) * 0.014 }); }); });
    VOLK.forEach((L, i) => { if (da('v' + i, L[6], 0.7)) laeufer(E, D.bild(L[0], 2.5), L.slice(1), i, 1, L[0] === 'nussknacker' ? 0.62 : 0.86); });
    { const b = held('sam'), k = S(sam.y) * 0.8, geht = sam.weg.length; neu(sam.y + 1, () => { schatten(sam.x, sam.y, 26 * k); setz(b, sam.x, sam.y - (geht ? Math.abs(Math.sin(sam.hop)) * 9 : 0), k, { f: sam.f, dreh: geht ? Math.sin(sam.hop) * 0.06 : 0, sy: 1 + (geht ? 0 : Math.sin(t * 2.3) * 0.012) }); }); }
    E.sort((a, b) => a[0] - b[0]).forEach((e) => e[1]());
    /* Lichtfunke von der Schmiede zum Baum */
    if (an && an.funke) { const k = seg(an.t, 2.6, 3.7); if (k < 1) for (let i = 0; i < 9; i++) { const u = ease(Math.max(0, k - i * 0.022)), hx = BAUM.x, hy = BAUM.y - 250, sx = ESSE.x, sy = ESSE.y - 130, mx = (sx + hx) / 2, my = Math.min(sy, hy) - 190, px = (1 - u) ** 2 * sx + 2 * u * (1 - u) * mx + u * u * hx, py = (1 - u) ** 2 * sy + 2 * u * (1 - u) * my + u * u * hy; x.save(); x.globalCompositeOperation = 'lighter'; glow(x, px, py, 58 - i * 5, i ? ESSE.col : '#fff6d0', 0.9 - i * 0.09); x.restore(); if (!i) A.icon2d(x, 'star', px, py, 30, '#fff6d0'); } }
    teil.forEach((q) => { const k = 1 - q.t / q.l; x.save(); x.globalAlpha = Math.min(1, k * 1.6); x.translate(q.x, q.y); x.rotate(q.w + q.t * 5); x.fillStyle = q.c; x.beginPath(); if (q.art === 'eis') { x.strokeStyle = '#0a0614'; x.lineWidth = 2; x.moveTo(0, -q.s * 3); x.lineTo(q.s * 1.3, 0); x.lineTo(0, q.s * 2.2); x.lineTo(-q.s, 0); x.closePath(); x.fill(); x.stroke(); } else if (q.art === 'staub') { x.arc(0, 0, q.s * (1.6 + q.t * 4), 0, 7); x.fill(); } else { x.moveTo(0, -q.s * 1.7); x.lineTo(q.s * 0.6, 0); x.lineTo(0, q.s * 1.7); x.lineTo(-q.s * 0.6, 0); x.fill(); } x.restore(); });
    schnee();
  }
  function splitter(o, a, y, q, naechst, rt, i) {
    const b = D.bild('splitter', Q), k = q * 0.98, w = calm ? 0 : Math.sin(t * 1.3 + i) * 7, z = rt ? Math.sin(rt * 60) * rt * 7 : 0, py = y - 34 * q + w * q; schatten(a, y + 6, 34 * k);
    x.save(); x.globalCompositeOperation = 'lighter'; glow(x, a, py - 80 * k, (naechst ? 150 : 90) * k * (1 + 0.06 * Math.sin(t * 2.2) + rt * 0.5), naechst ? '#ffcf6a' : '#5ab4f0', (naechst ? 0.55 : 0.32) + rt * 0.3); x.restore();
    setz(b, a + z, py, k); const f = figur(o.person); x.save(); x.translate(a + z, py - 34 * k); x.scale(k * 0.72 * (f.k || 1), k * 0.72 * (f.k || 1)); x.globalAlpha = 0.72; x.drawImage(schemen(o.person, f), -f.ox, -f.oy, f.w, f.h); x.restore();
    if (rt) { x.save(); x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.globalAlpha = seg(rt, 0.3, 0.8); x.beginPath(); [[-30, -110, 6, -86, -12, -56, 14, -26], [30, -130, 4, -86, 26, -60]].forEach((l) => { x.moveTo(a + z + l[0] * k, py + l[1] * k); for (let j = 2; j < l.length; j += 2) x.lineTo(a + z + l[j] * k, py + l[j + 1] * k); }); x.stroke(); x.restore(); }
  }
  const schatz = {}; const schemen = (n, f) => { if (schatz[n]) return schatz[n]; const c = A.layer(f.cv.width, f.cv.height), g = c.getContext('2d'); g.drawImage(f.cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(18,52,110,.72)'; g.fillRect(0, 0, c.width, c.height); return (schatz[n] = c); };
  const flocke = Array.from({ length: touch ? 70 : 130 }, () => [Math.random(), Math.random(), Math.random()]);
  function schnee() { x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#f4f8ff'; const s = calm ? 0 : t; flocke.forEach(([a, b, c], i) => { x.globalAlpha = 0.35 + c * 0.5; const px = (a * vw + s * (10 + c * 30) + Math.sin(s * 0.8 + i) * 14 - cam.x * cam.z * 0.04 * c + vw * 4) % vw, py = (b * vh + s * (26 + c * 62)) % vh; x.beginPath(); x.arc(px, py, 0.9 + c * 2.3, 0, 7); x.fill(); }); x.globalAlpha = 1; }


  const geh = (o) => { const ez = o.id === 'baum' ? [1096, 984] : [o.tx + (o.sx || 0), o.ty + 14], platz = (a) => [1200 + (a < 1200 ? -170 : 170), 966], L = []; if (Math.abs(sam.x - ez[0]) > 330) { L.push(platz(sam.x)); if ((sam.x < 1200) !== (ez[0] < 1200)) L.push([1200, 992]); L.push(platz(ez[0])); } L.push(ez); sam.weg = L; if (calm) { [sam.x, sam.y] = ez; sam.weg = []; } };
  const lauft = (dt) => { if (!sam.weg.length) return; const [a, b] = sam.weg[0], d = Math.hypot(a - sam.x, b - sam.y), v = 300 * dt; sam.hop += dt * 13; if (Math.abs(a - sam.x) > 4) sam.f = a > sam.x ? 1 : -1; if (d <= v) { sam.x = a; sam.y = b; sam.weg.shift(); } else { sam.x += ((a - sam.x) / d) * v; sam.y += ((b - sam.y) / d) * v; } };


  /* ───────── Schilder: nur Häuser, in denen es etwas zu tun gibt ───────── */
  const SCH = [ORT.huette, ORT.halle, ESSE, BAUM];
  function schilder() { const z = c.stand(); $('#schilder').innerHTML = SCH.map((o) => { const auf = frei(o), n = z.neu[o.id]; return '<button data-v="' + o.id + '" class="' + (auf ? '' : 'zu') + '" style="--c:' + o.col + '">' + icon(auf ? o.ic : 'lock', auf ? o.col : '#a9d4f8', 16) + '<span>' + (auf ? o.name : 'Eingefroren') + '</span>' + (auf && n ? '<b>' + (n === true ? '!' : n) + '</b>' : '') + '</button>'; }).join(''); stelle(); }
  const stelle = () => { [...$('#schilder').children].forEach((b, i) => { const o = SCH[i], k = S(o.y), w = b.offsetWidth / 2 + 4, px = (o.x + (o === BAUM ? 0 : 20) - cam.x) * cam.z + vw / 2, py = (o.y + (o === BAUM ? 50 : o === ORT.huette ? 50 : frei(o) ? 82 * k : 66 * k) - cam.y) * cam.z + vh / 2; b.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px) translate(-50%,0)'; b.style.visibility = !bereit || an || px < -w || px > vw + w || py < -20 || py > vh + 20 ? 'hidden' : 'visible'; }); };

  /* ───────── Rand: Name, Ruhmstufe, Knöpfe und die große Taste ───────── */
  function rand() {
    const z = c.stand(), a = AB.accLevel(c.M.xp), k = CMDS[c.setup.cmd];
    $('#kopf').innerHTML = '<h1>Sam <span>und die Splitterkrone</span></h1><div class="ruhm">Ruhmstufe ' + a.l + '<div class="xpb" title="' + a.xp + ' von ' + a.n + '"><i style="width:' + (a.xp / a.n) * 100 + '%"></i></div></div>';
    $('#leiste').innerHTML = '<button class="wer" data-v="halle" aria-label="Kommandant ' + k.name + ', in der Heldenhalle wechseln" title="Kommandant wechseln"><canvas data-p="' + k.lead + ':52:52:1"></canvas></button>' + (z.lauf ? '<button class="btn pri gross1" data-m="cont">Fortsetzen<span>Runde ' + z.lauf + '</span></button><button class="btn neu1" data-v="partie">Neue Partie</button>' : '<button class="btn pri gross1" data-v="partie">Neue Partie<span>' + k.name + ', ' + AB.DIFFS[c.setup.diff].name + '</span></button>');
    c.male($('#leiste'));
  }

  /* ───────── Tafel rechts ───────── */
  const kachel = (attr, ic, col, name, sub) => '<button class="kachel" ' + attr + '>' + icon(ic, col, 26) + '<span><b>' + name + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</span></button>', kopf = (t1) => '<header><h2>' + t1 + '</h2><button class="weg" data-v="zu" aria-label="Schließen">×</button></header>';
  const reden = (L) => '<div class="reden">' + L.map(([w, s], i) => '<p class="' + (w === 'Sam' ? 'sam' : '') + '" style="animation-delay:' + (0.3 + i * 1.1) + 's"><b>' + w + '</b>' + s + '</p>').join('') + '</div>';
  const TAFEL = {
    partie: () => {
      const { setup, Ha } = c, k = CMDS[setup.cmd], hm = Ha.menu(), l = AB.accLevel(c.M.xp).l, z = c.stand();
      return kopf('Neue Partie') + '<div class="setup"><button class="kwahl" data-v="halle"><canvas data-p="' + k.lead + ':52:52:1"></canvas><span><b>' + k.name + '</b><small>' + k.title + '</small></span><u>Wechseln</u></button>'
        + '<section><h2>Schwierigkeit</h2><div class="pills">' + AB.DIFFS.map((d, i) => '<button data-d="' + i + '" class="' + (i === setup.diff ? 'on' : '') + '">' + d.name + (hm.crown >= i ? icon('crown', 'var(--gold)', 12) : '') + '</button>').join('') + '</div><p class="leise">' + AB.DIFFS[setup.diff].desc + '</p>' + hm.asc + '</section><section><h2>Sonderregeln</h2>' + hm.rules + '</section>'
        + '<section><h2>Arena</h2><div class="mut">' + AB.ARENAS.map((a) => '<button data-ar="' + a.id + '" class="' + (setup.arena === a.id ? 'on' : '') + '" ' + (a.lvl > l ? 'disabled' : '') + '><i style="background:' + a.b + ';border-color:' + a.glow + '"></i>' + a.name + (a.lvl > l ? ' (ab ' + a.lvl + ')' : '') + '</button>').join('') + '</div></section>' + hm.pay + '</div>'
        + '<footer>' + (z.lauf ? '<p class="leise">Deine laufende Partie findest Du danach unter „Spielstände“.</p>' : '') + '<button class="btn pri" data-m="new">Partie beginnen</button></footer>';
    },
    huette: () => { const z = c.stand(); return kopf('Sams Hütte') + '<div class="kacheln">' + kachel('data-m="saves"', 'disk', '#ffb45a', 'Spielstände', z.slots ? z.slots + (z.slots === 1 ? ' Platz belegt' : ' Plätze belegt') : 'Speichern und laden') + kachel('data-m="prof"', 'trophy', '#ffc53a', 'Erfolge und Chronik', Object.keys(c.M.ach).length + ' von ' + AB.ACH.length + ' Erfolgen') + kachel('data-m="codex"', 'book', '#8fd0ff', 'Kodex', 'Einheiten, Synergien, Gegenstände') + '</div>'; },
    baum: () => { const z = c.stand(), T = z.tag; return kopf('Der große Baum') + '<p class="leise">' + (lvl > 10 ? 'Die Krone sitzt wieder auf der Spitze.' : 'Er wächst mit Deiner Ruhmstufe. Ab Stufe 11 trägt er die Krone.') + '</p><div class="kacheln">' + kachel('data-m="daily" title="' + T.muts.map((m) => MUTS[m].name + ': ' + MUTS[m].desc).join(' ') + '"', 'star', '#ffe27a', 'Tagesprüfung', (z.tagPlatz ? 'Heute ' + z.tagPlatz + '. Platz' : CMDS[T.cmd].name + ', ' + T.muts.map((m) => MUTS[m].name).join(', '))) + kachel('data-m="gift"', 'chest', '#ff8f7a', 'Weihnachtsgruß', 'Von Kim') + '</div>'; },
    schmiede: () => { const z = c.stand(); return kopf('Eingefroren') + '<p>In diesem Splitter der Krone steckt jemand fest. Nach Deinem ersten Kampf bricht das Eis.</p>' + (z.lauf ? '<button class="btn pri" data-m="cont">Fortsetzen</button>' : '<button class="btn pri" data-v="partie">Neue Partie</button>'); },
    frisch: () => kopf('Die Schmiede ist frei') + reden([['Kim', 'Eingefroren mitten im Satz. Wo war ich? Ach ja: Finger weg.'], ['Sam', 'Ich hab Dich gerade gerettet.'], ['Kim', 'Deshalb sag ich es ja freundlich.']]) + '<button class="btn pri" data-v="schmiede">In die Schmiede</button>',
  };
  function tafelBau() { const e = $('#tafel'), y = e.dataset.t === tafel ? (e.querySelector('.setup') || e).scrollTop : 0; e.hidden = !tafel; host.classList.toggle('auf', !!tafel); host.classList.toggle('pk', tafel === 'partie'); e.dataset.t = tafel; e.className = tafel; if (!tafel) { e.innerHTML = ''; return; } e.innerHTML = TAFEL[tafel](); (e.querySelector('.setup') || e).scrollTop = y; c.male(e); }
  const schliess = (still) => { clearTimeout(uhr); if (tafel) { tafel = ''; tafelBau(); } if (!still) uebersicht(); };
  /* Ein Haus wurde gewählt: Tafel zeigen oder gleich das Fenster des Spiels öffnen */
  D.tu = (id) => {
    if (an) return; clearTimeout(uhr); if (id === 'zu') return schliess(); const o = ORT[id]; if (id === 'bruecke') id = 'partie';
    if (o && o !== ESSE && o.ruin) return c.toast('Hier liegt noch alles unter Schnee.');
    if (id === 'halle' || (id === 'schmiede' && esse)) { schliess(1); hin(o); geh(o); uhr = setTimeout(() => { if (host && c.ruht()) { id === 'halle' ? c.Ha.table() : c.Ha.forge(); uebersicht(); } }, calm || !bereit ? 0 : 420); return; }
    tafel = id; tafelBau(); if (o) { hin(o); if (frei(o)) geh(o); } else uebersicht();
  };

  /* ───────── Ziehen, Zoomen, Antippen ───────── */
  const welt = (a, b) => [(a - vw / 2) / cam.z + cam.x, (b - vh / 2) / cam.z + cam.y], fing = new Map(); let zug = 0, spann = 0;
  const treffer = (a, b) => { const [wx, wy] = welt(a, b); return O.concat(BR).filter((o) => { const k = S(o.y); if (o === BR) return Math.hypot(wx - 1650, wy - 1235) < 95; const h = o === BAUM ? D.baumH(Math.max(0, bn)) * k : (o.id === 'huette' ? 190 : frei(o) ? 330 : 230) * k, w = (o === BAUM ? 90 : o.id === 'huette' ? 120 : 175) * k; return Math.abs(wx - o.x - 15) < w && wy < o.y + (frei(o) ? 50 : 110) * k && wy > o.y - h; }).sort((p, q) => q.y - p.y)[0]; };
  const zoom = (a, b, f) => { const [wx, wy] = welt(a, b); cam.z = AB.clamp(cam.z * f, zmin(), 3.2); cam.x = wx - (a - vw / 2) / cam.z; cam.y = wy - (b - vh / 2) / cam.z; klemm(cam); Object.assign(ziel, cam); };
  function eingabe() {
    cv.addEventListener('pointerdown', (e) => { Au.init(); if (!bereit) return; if (an) { if (an.t > 0.6) fertig(); return; } try { cv.setPointerCapture(e.pointerId); } catch (q) { /* Finger schon weg */ } if (fing.size > 1) fing.clear(); fing.set(e.pointerId, [e.clientX, e.clientY]); if (fing.size === 1) zug = 0; if (fing.size === 2) { const [p, q] = [...fing.values()]; spann = Math.hypot(p[0] - q[0], p[1] - q[1]); zug = 99; } });
    cv.addEventListener('pointermove', (e) => { const v = fing.get(e.pointerId); if (!v) { if (!touch && bereit) cv.style.cursor = !an && treffer(e.clientX, e.clientY) ? 'pointer' : 'grab'; return; } const dx = e.clientX - v[0], dy = e.clientY - v[1]; fing.set(e.pointerId, [e.clientX, e.clientY]); if (an) return; if (fing.size === 2) { const [p, q] = [...fing.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (spann) zoom((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d / spann); spann = d; return; } zug += Math.abs(dx) + Math.abs(dy); if (zug > 8) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; klemm(cam); Object.assign(ziel, cam); } });
    const los = (e) => { if (!fing.delete(e.pointerId)) return; spann = 0; if (e.type === 'pointerup' && zug <= 8 && !an) { const o = treffer(e.clientX, e.clientY); if (o) { Au.play('click'); D.tu(o.id); } else if (tafel) schliess(); } }; cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); if (!an && bereit) zoom(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
  }
  const mass = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return false; const d = Math.min(touch ? 1.75 : 2, devicePixelRatio || 1); if (w !== vw || h !== vh || d !== dpr || cv.width !== Math.round(w * d)) { vw = w; vh = h; dpr = d; cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); if (tafel && ORT[tafel]) hin(ORT[tafel]); else uebersicht(); if (!satt) Object.assign(cam, ziel); } return true; };

  /* ───────── Bilder nacheinander malen, damit der Balken lebt ───────── */
  function vorrat() {
    Q = touch ? 1.6 : 2; const BQ = touch ? 0.95 : Math.min(1.45, 1.05 + 0.25 * (devicePixelRatio || 1)); arbeit = [() => (bodenK = D.tal(BQ, false, [], [])), () => (bodenW = D.tal(BQ, true, O.filter((o) => o !== BAUM && !(o.ruin && o !== ESSE)).map((o) => ({ tx: o.tx, ty: o.ty, wx: o.wx, wy: o.wy, licht: o.col })).concat({ tx: 1830, ty: 1400, wx: 130, wy: 20, r: 10 }), LAMPEN))];
    [...new Set(DEKO.map((d) => d[0]))].forEach((n) => arbeit.push(() => D.bild(n, Q))); O.forEach((o) => { if (o !== BAUM && (!o.ruin || o === ESSE)) arbeit.push(() => D.bild(o.id, Q)); if (o.ruin && !(o === ESSE && esse)) arbeit.push(() => D.bild(o.ruin, Q)); });
    arbeit.push(() => D.bild('baum' + bn, Q), () => D.bild('marthe', 2.5)); if (!esse) arbeit.push(() => D.bild('splitter', Q), () => schemen('kim', figur('kim'))); ['kind1', 'kind2', 'frau', 'nussknacker'].forEach((n) => arbeit.push(() => D.bild(n, 2.5))); arbeit.push(() => A.sprite('sam', 0, 1, 2.5), () => A.smith('ruhe', 1, 2.5), () => A.smith('hoch', 1, 2.5)); Object.keys(PLATZ).forEach((id) => { if (CMDS[id].lvl <= lvl) arbeit.push(() => A.sprite(CMDS[id].lead, 0, 1, 2.5)); }); gesamt = arbeit.length;
  }
  function malen() { const bis = performance.now() + 26; while (arbeit.length && performance.now() < bis) arbeit.shift()(); $('#lade i').style.width = Math.round((1 - arbeit.length / gesamt) * 100) + '%'; if (arbeit.length) return; bereit = true; uebersicht(); Object.assign(cam, ziel, { z: ziel.z * (calm ? 1 : 1.18) }); klemm(cam); $('#lade').classList.add('weg'); }

  /* ───────── Anschluss ans Spiel ───────── */
  D.start = (api) => { c = api; };
  D.auf = () => !!host;
  /* Stand hat sich geändert oder das Menü geht auf: alles Sichtbare neu schreiben */
  D.zeig = (el) => {
    const alt = host === el; host = el; calm = !!c.M.set.calm; lvl = AB.accLevel(c.M.xp).l; esse = c.esse(); if (bn < 0) bn = baumStufe();
    if (!alt) { el.classList.add('dorf'); el.innerHTML = '<canvas id="karte" aria-label="Karte des Weihnachtsdorfs"></canvas><div id="rand"></div><div id="schilder"></div><header id="kopf"></header><nav id="ecke"><button class="ib" data-m="help" aria-label="So wird gespielt" title="So wird gespielt">' + icon('help', 'currentColor', 22) + '</button><button class="ib" data-m="set" aria-label="Einstellungen" title="Einstellungen">' + icon('gear', 'currentColor', 22) + '</button></nav><footer id="leiste"></footer><aside id="tafel" hidden></aside><div id="lade"><b>Das Dorf wird gezeichnet</b><div><i></i></div></div>'; cv = $('#karte'); x = cv.getContext('2d'); vw = vh = 1; tafel = ''; eingabe(); if (bereit) $('#lade').classList.add('weg'); if (!arbeit) vorrat(); }
    if (tafel === 'schmiede' && esse) tafel = ''; rand(); tafelBau(); schilder(); if (!alt) mass();
  };
  /* Altes Menü oder Partie: Karte loslassen, die Bilder bleiben für die Rückkehr */
  D.aus = () => { clearTimeout(uhr); if (an) { an = null; host.classList.remove('eisbruch'); c.befreit(); } fing.clear(); if (host) { host.classList.remove('dorf', 'auf', 'pk'); host.innerHTML = ''; } host = null; };
  D.heim = () => { clearTimeout(uhr); if (an) fertig(); if (tafel) { tafel = ''; tafelBau(); } if (bereit) { uebersicht(); Object.assign(cam, ziel, { z: ziel.z * (calm ? 1 : 1.12) }); klemm(cam); } ruhe = t; };
  D.esc = () => { if (an) fertig(); else if (tafel) schliess(); };
  D.takt = (dt) => {
    if (!host || !mass()) return; calm = !!c.M.set.calm; if (!bereit) { malen(); return; } const frei1 = c.ruht(); if (!frei1 && !an && (ruhe2 = (ruhe2 + 1) % 3)) { t += dt; lauft(dt); return; }
    t += calm ? dt * 0.0001 : dt; lauf(dt); if (!host) return; lauft(dt);
    if (frei1 && !an && satt) { if (c.wartet() && t - ruhe > (calm ? 0 : 0.9)) befreie(); else if (baumStufe() !== bn && t - ruhe > (calm ? 0 : 0.9)) wachse(baumStufe()); }
    const k = calm ? 1 : 1 - Math.exp(-dt * (an ? 3 : 4.2)); if (!fing.size) { cam.z *= (ziel.z / cam.z) ** k; cam.x += (ziel.x - cam.x) * k; cam.y += (ziel.y - cam.y) * k; } klemm(cam);
    for (let i = teil.length - 1; i >= 0; i--) { const p = teil[i]; p.t += dt; if (p.t > p.l) { teil.splice(i, 1); continue; } p.v += p.g * dt; if (p.art !== 'eis') { p.u *= 0.97; p.v *= 0.97; } p.x += p.u * dt; p.y += p.v * dt; } for (let i = ringe.length - 1; i >= 0; i--) { ringe[i].t += dt; if (ringe[i].t > 1.5) ringe.splice(i, 1); }
    zeichne(); stelle(); satt = true;
  };
  let ruhe2 = 0;
  D.info = () => ({ bereit, esse, an: !!an, tafel, lvl, baum: bn, cam: Object.assign({}, cam) });
})(globalThis.AB);
