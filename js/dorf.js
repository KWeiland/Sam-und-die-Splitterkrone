/* Weihnachtsdorf: das Hauptmenü als Karte. Häuser öffnen die Fenster des Spiels, eigene Regeln stehen hier nicht.
   ui.js reicht mit D.start alles herein, was das Dorf wissen muss, und ruft D.zeig (Stand geändert), D.takt (ein Bild) und D.aus auf. */
(function (AB) {
  'use strict';
  const D = AB.Dorf, A = AB.Art, Au = AB.Audio, glow = AB.Fx.glow, { CMDS, MUTS } = AB, W = D.W, H = D.H, X0 = D.X0, X1 = D.X1, icon = A.icon;
  const touch = matchMedia('(pointer:coarse)').matches, S = (y) => 0.62 + ((Math.min(y, 1560) - 420) / 1000) * 0.62;
  let c = null, host = null, calm = false; const $ = (q) => host.querySelector(q);

  /* ───────── Orte ───────── */
  const O = [
    { id: 'huette', name: 'Sams Hütte', x: 838, y: 1002, tx: 875, ty: 1040, wy: 10, col: '#ffb45a', ic: 'cap' },
    { id: 'schmiede', name: 'Schmiede', x: 1640, y: 975, tx: 1550, ty: 1000, sx: 50, col: '#ff9a3c', ic: 'anvil', ruin: 'r_schmiede', person: 'kim', px: -152, py: 44, rv: [1650, 900, 380, 240] },
    { id: 'halle', name: 'Heldenhalle', x: 640, y: 700, tx: 672, ty: 722, wx: -40, wy: 50, col: '#ffc53a', ic: 'crown', person: 'marthe', px: 150, py: 62 },
    { id: 'baum', name: 'Der große Baum', x: 1200, y: 906, tx: 1130, ty: 968, col: '#ffe27a', ic: 'star' },
    { id: 'taverne', ruin: 'r_taverne', x: 90, y: 1150, tx: 545, ty: 1090, wy: 70, col: '#ffb45a' }, { id: 'spielzeug', ruin: 'r_spielzeug', x: 2560, y: 990, tx: 1990, ty: 962, wy: 50, col: '#ff8fb0' },
    { id: 'tor', ruin: 'r_tor', x: -170, y: 800, tx: 268, ty: 786, wx: 40, wy: -20, col: '#5fe0a0' }, { id: 'turm', ruin: 'r_turm', x: 2428, y: 512, tx: 1860, ty: 668, wx: 150, wy: -70, col: '#7fd6ff' },
  ], ORT = Object.fromEntries(O.map((o) => [o.id, o])), BAUM = ORT.baum, ESSE = ORT.schmiede, SAAL = ORT.halle, BR = { id: 'bruecke', x: 1950, y: 1390 };
  /* Ausbau: wo jedes Detail steht, Größe und eigene Schneefläche (rv). bild fehlt, wenn EXTRA es selbst zeichnet */
  const Ba = AB.Ausbau, BAU = {
    zucker: { x: 1085, y: 1000, bild: 'zuckerlampe', mehr: [[1318, 1004], [905, 836], [1000, 882]] }, vogel: { x: 560, y: 985, bild: 'vogelhaus', rv: [570, 970, 170, 84] }, schnee: { x: 1096, y: 1140, bild: 'schneekinder' }, katze: { x: 866, y: 1003, bild: 'katze', hoch: 134, k: 0.82 }, burg: { x: 590, y: 1220, bild: 'schneeburg', k: 0.92, rv: [610, 1196, 220, 100] },
    lebkuchen: { x: 1530, y: 1330, bild: 'lebkuchen', k: 0.98, rv: [1530, 1290, 240, 110] }, brunnen: { x: 1390, y: 982, bild: 'brunnen' }, eissam: { x: 1056, y: 946, bild: 'sockel' }, rodel: { x: 2190, y: 880, bild: 'rodel', k: 1.05, rv: [2160, 850, 270, 105] }, eisbahn: { x: 2150, y: 1256, bild: 'eisbahn', flach: 74, k: 1.05, rv: [2150, 1240, 250, 125] },
    rentier: { x: 250, y: 1010, bild: 'rentiere', rv: [260, 985, 240, 105] }, glocke: { x: 280, y: 760, bild: 'glockenturm', rv: [300, 745, 190, 90] }, muehle: { x: 1470, y: 622, bild: 'muehle', rv: [1470, 615, 180, 75] }, ballon: { x: 1990, y: 690, k: 0.92, rv: [1985, 690, 170, 78] }, karussell: { x: 860, y: 1560, k: 0.95, rv: [870, 1500, 360, 170] },
  };
  Ba.DET.forEach((q) => Object.assign(BAU[q.id], { q, id: q.id }));
  const zack = (rv, seed) => { const r = AB.mkRng(seed * 77 + 5), P = []; for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.2832, q = 1 + (i % 2 ? -0.05 : 0.05) + (AB.rnd(r) - 0.5) * 0.12; P.push([rv[0] + Math.cos(a) * rv[2] * q, rv[1] + Math.sin(a) * rv[3] * q]); } return P; };
  const male = (p, P, rv, k) => { P.forEach(([a, b], i) => { const u = rv[0] + (a - rv[0]) * k, v = rv[1] + (b - rv[1]) * k; i ? p.lineTo(u, v) : p.moveTo(u, v); }); p.closePath(); };
  /* Aufgetaute Flächen und Beiwerk wachsen mit der Ruhmstufe: [ab Stufe, Fläche]; -1 heißt: zusammen mit der Schmiede */
  const INSEL = [[0, [1080, 910, 470, 330]], [0, [700, 690, 440, 210]], [0, [890, 1160, 260, 135]], [-1, ESSE.rv], [2, [1420, 730, 230, 125]], [4, [1690, 722, 220, 120]], [5, [420, 880, 230, 130]], [7, [1300, 1240, 300, 135]], [-3, [1790, 950, 270, 180]], ['n5', [1180, 1490, 260, 140]], ['n9', [380, 1430, 270, 140]], ['n12', [2420, 1430, 270, 140]]].concat(Object.values(BAU).filter((b) => b.rv).map((b) => [b.id, b.rv])).map(([ab, rv], i) => ({ ab, rv, P: zack(rv, i + 1) }));
  /* Wald am Rand: feste Bäume, dazu ein gestreuter Saum, der allen Flächen und Orten ausweicht */
  const DEKO = [
    ['tanne2', 985, 645, 1, 0], ['tanne', 1120, 650, 0.9, 0], ['tanne2', 1290, 625, 0.9, 0],
    ['schneemann', 1030, 1106, 0.95, 0], ['lampe', 1000, 968, 1, 0], ['lampe', 900, 772, 1, 0], ['haus1', 1010, 750, 1, 0], ['feuer', 880, 1188, 1, 0], ['lampe', 1450, 950, 1, -1], ['lampe', 1620, 1128, 1, -1], ['schlitten', 1330, 1100, 1, -1],
    ['haus2', 1390, 746, 1, 2], ['stand', 1190, 1200, 0.95, 3], ['haus3', 1690, 740, 1, 4], ['haus2', 420, 895, 0.95, 5], ['lampe', 520, 880, 1, 5], ['stand', 1370, 1265, 0.95, 7],
    ['haus3', 1120, 1500, 1, 'n5'], ['lampe', 1290, 1530, 1, 'n5'], ['haus1', 320, 1440, 1, 'n9'], ['haus2', 480, 1480, 0.95, 'n9'], ['haus1', 2350, 1440, 1, 'n12'], ['haus3', 2520, 1470, 1, 'n12'],
  ].concat(Object.values(BAU).filter((b) => b.bild && !b.flach && !b.hoch).flatMap((b) => [[b.x, b.y], ...(b.mehr || [])].map(([a, y]) => [b.bild, a, y, b.k || 1, b.id])));
  { const r = AB.mkRng(2412), eng = O.map((o) => [o.x, o.y - 40, 230, 130]).concat(INSEL.map((q) => q.rv.map((v, i) => (i > 1 ? v + 46 : v))), [[1960, 1350, 170, 150]]), fluss = [[2960, 990], [2720, 1050], [2560, 1100], [2390, 1180], [2190, 1240], [2010, 1300], [1870, 1390], [1790, 1580], [1800, 1760], [1700, 1960]], B = [];
    for (let i = 0; i < 2600 && B.length < 92; i++) { const a = X0 + 20 + AB.rnd(r) * (W - 40), y = 590 + AB.rnd(r) ** 0.8 * 1350; if (eng.some(([p, q, u, v]) => ((a - p) / (u + 30)) ** 2 + ((y - q - 95) / (v + 125)) ** 2 < 1) || fluss.some(([p, q], j) => j && Array.from({ length: 5 }, (_, k) => k / 4).some((k) => Math.hypot(a - (fluss[j - 1][0] + (p - fluss[j - 1][0]) * k), (y - (fluss[j - 1][1] + (q - fluss[j - 1][1]) * k)) * 1.3) < 105)) || B.some(([, p, q]) => Math.hypot(a - p, (y - q) * 1.5) < 128)) continue; B.push([i % 2 ? 'tanne' : 'tanne2', Math.round(a), Math.round(y), 0.95 + AB.rnd(r) * 0.4, 0]); }
    DEKO.push(...B); }
  const LAMPEN = DEKO.filter((d) => d[0] === 'lampe' && d[4] !== 'x').map((d) => ({ tx: d[1] + 20, ty: d[2] + 6, r: 110, a: 0.34, licht: '#ffb44a' })).concat([{ tx: 880, ty: 1188, r: 170, a: 0.5, licht: '#ff7a2a' }, { tx: 1200, ty: 915, r: 300, a: 0.3, licht: '#ffcf6a' }]);
  /* Wer herumläuft: [Bild, x1, y1, x2, y2, Tempo, ab Stufe]. Freigespielte Kommandanten kommen auf ihre eigenen Plätze */
  const VOLK = [['kind1', 1090, 1010, 1380, 1030, 46, 0], ['kind2', 1330, 1052, 1080, 1056, 52, 0], ['frau', 980, 830, 1060, 1040, 26, 0], ['kind1', 1600, 1070, 1760, 1060, 40, -1], ['nussknacker', 1290, 820, 1440, 860, 22, 3], ['frau', 1180, 1190, 1390, 1200, 24, 7], ['kind2', 1600, 1370, 1480, 1240, 38, 'lebkuchen'], ['frau', 1540, 690, 1600, 640, 18, 'muehle'], ['kind1', 1060, 1580, 1010, 1470, 34, 'karussell'], ['nussknacker', 340, 800, 400, 820, 18, 'glocke'], ['frau', 1180, 1540, 1260, 1580, 22, 'n5'], ['kind2', 400, 1500, 300, 1500, 32, 'n9'], ['nussknacker', 2420, 1480, 2480, 1520, 18, 'n12'], ['kind1', 1460, 1080, 1560, 1074, 30, -3]];
  const PLATZ = { brannt: [800, 1180, 1], aurelia: [960, 1186, -1], orin: [834, 1236, 1], sylva: [1010, 820, 1130, 800, 20], tikka: [1300, 1085, -1], nyx: [760, 838, 1], voss: [1060, 1150, 1130, 1140, 24], kaela: [1420, 1010, 1330, 960, 22], morrgat: [500, 812, 620, 832, 16], maris: [1235, 1090, 1] };

  /* ───────── Zustand ───────── */
  let lvl = 1, esse = false, tafel = '', an = null, t = 0, bereit = false, satt = false, bodenK, bodenW, Q = 2, dpr = 1, vw = 1, vh = 1, cv, x, bn = -1, hn = -1, puls = 0, arbeit = null, gesamt = 1, uhr = 0, ruhe = 0;
  const cam = { x: 1170, y: 835, z: 0.9 }, ziel = { x: 1170, y: 835, z: 0.7 }, sam = { x: 950, y: 1062, f: 1, weg: [], hop: 0 }, teil = [], ringe = [], ein = {};
  const baumStufe = () => (lvl > 10 ? 7 : lvl > 8 ? 6 : lvl > 6 ? 5 : lvl > 4 ? 4 : Math.min(3, lvl)), frei = (o) => (o === ESSE ? esse : !o.ruin), ist = (ab) => (typeof ab === 'string' ? (ab[0] === 'n' && +ab.slice(1) ? (c.M.bau ? c.M.bau.d.length : 0) >= +ab.slice(1) : Ba.hat(c.M, ab)) : ab < -1 ? Ba.stufe(c.M) >= -ab : ab < 0 ? esse || (an && an.t > 1.9) : lvl >= ab);
  const zmin = () => Math.max(vw / W, vh / H), offen = () => (tafel ? $('#tafel').offsetWidth : 0);
  const klemm = (k) => { k.z = AB.clamp(k.z, zmin(), 3.2); const a = vw / 2 / k.z, b = vh / 2 / k.z; k.x = AB.clamp(k.x, Math.min(X0 + a, (X0 + X1) / 2), Math.max(X1 - a, (X0 + X1) / 2)); k.y = AB.clamp(k.y, Math.min(b, H / 2), Math.max(H - b, H / 2)); return k; };
  const rahmen = (bx, by, bw, bh) => { const f = offen(), z = Math.max(zmin(), Math.min((vw - f) / bw, (vh - 30) / bh)); ziel.z = z; ziel.x = bx + f / 2 / z; ziel.y = by + $('#leiste').offsetHeight * (vh < 600 ? 0.64 : 0.45) / z; klemm(ziel); };
  /* Mit dem Dorf wächst der Ausschnitt */
  let weit = false; const uebersicht = () => { if (weit) { const L = Object.values(BAU).filter((b) => Ba.hat(c.M, b.id)).map((b) => [b.x, b.y]).concat([[470, 700], [1840, 1240]]), a = Math.min(...L.map((p) => p[0])) - 190, b = Math.max(...L.map((p) => p[0])) + 190, u = Math.max(...L.map((p) => p[1])) + 90; return rahmen((a + b) / 2, (270 + u) / 2, b - a, u - 270); } const o = hn > 3 || bn > 5 || Ba.stufe(c.M) > 4 ? 290 : 365; rahmen(1155, (o + 1225) / 2, 1230, 1225 - o); };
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
  /* Neue Kommandanten: die Heldenhalle wird größer */
  const saalWaechst = (n) => { hn = n; neuSaal = t; ruhe = t + 2.4; schliess(1); rahmen(SAAL.x + 20, SAAL.y - 170, 900, 640); feier(SAAL.x + 20, SAAL.y, 330); Au.play('magic'); c.toast(n > 4 ? 'Alle elf Kommandanten sind da. Die Heldenhalle trägt jetzt eine Krone.' : 'Neue Kommandanten sind eingezogen. Die Heldenhalle wächst.'); clearTimeout(uhr); uhr = setTimeout(() => { if (host && !tafel && !an) uebersicht(); }, calm ? 0 : 2600); };
  const wachse = (n) => { bn = n; puls = t; funken(BAUM.x, BAUM.y - D.baumH(n) * S(BAUM.y) * 0.6, 44, ['#ffe27a', '#ffc53a', '#fff6d0'], 280, 'glut'); Au.play('magic'); };

  /* ───────── Ausbau: gewähltes Detail, Geisterbild, Einweihung ───────── */
  let wahl = '', neuBau = 0, neuSaal = 0, probe = 0; const hallZiel = () => probe || Ba.halle(lvl); const saalBild = () => (hn > 1 ? 'halle' + hn : 'halle'), essBild = () => (Ba.stufe(c.M) > 1 ? 'schmiede' + Ba.stufe(c.M) : 'schmiede');
  const zuBau = (b) => { const hoch = b.id === 'ballon' ? 300 : b.id === 'karussell' || b.id === 'glocke' || b.id === 'muehle' ? 150 : 70; rahmen(b.x, b.y - hoch * S(b.y), 620, 430 + hoch); };
  const zuEsse = () => rahmen(ESSE.x + 20, ESSE.y - 170, 700, 620);
  const feier = (a, y, r) => { ringe.push({ x: a, y, a: r, b: r * 0.42, t: 0, c: '#ffc53a' }); funken(a, y - 40, 30, ['#ffe27a', '#ffc53a', '#fff6d0'], 260, 'glut'); funken(a, y, 16, ['#e6f0fd', '#c9dbf4'], 190, 'staub'); Au.play('forge'); setTimeout(() => Au.play('star2'), 260); };
  const baue = (id) => { const b = BAU[id]; if (!Ba.kauf(c.M, id)) { Au.play('no'); return c.toast('Dafür fehlen Dir noch Splitter.'); } c.save(); wahl = ''; zuBau(b); feier(b.x, b.y - (b.hoch || 0), 170); rand(); tafelBau(); schilder(); };
  const baueEsse = () => { const q = Ba.ausbau(c.M); if (!q) { Au.play('no'); return c.toast('Dafür fehlt Dir noch etwas.'); } c.save(); neuBau = t; zuEsse(); feier(ESSE.x + 20, ESSE.y, 330); Au.play('boom'); rand(); tafelBau(); schilder(); };
  /* Bewegte Teile. Jede Funktion bekommt Ort und Maßstab und malt nach dem festen Bild */
  const EXTRA = {
    eissam: (a, y, k) => { const s = held('sam'), z = eisig(s); x.save(); x.translate(a, y - 42 * k); x.scale(k * 0.95, k * 0.95); x.drawImage(z, -s.ox, -s.oy, s.w, s.h); x.restore(); x.save(); x.globalCompositeOperation = 'lighter'; glow(x, a, y - 90 * k, (62 + 8 * Math.sin(t * 1.6)) * k, '#7fe0ff', 0.32); x.restore(); },
    burg: (a, y, k) => { [[-52, 'kind1', 0], [66, 'kind2', 1.7]].forEach(([p, n, f]) => { const b = D.bild(n, 2.5), h = Math.max(0, Math.sin(t * 2.4 + f)); x.save(); x.beginPath(); x.rect(a - 200, y - 260 * k, 400, 260 * k - 66 * k); x.clip(); setz(b, a + p * k, y - (36 + h * 16) * k, k * 0.95, { f: p > 0 ? -1 : 1 }); x.restore(); }); const v = (t * 0.55) % 1, r = Math.floor(t * 0.55) % 2 ? -1 : 1; x.fillStyle = '#fff'; x.strokeStyle = '#0a0614'; x.lineWidth = 1.6; x.beginPath(); x.arc(a + (7 + r * (v * 2 - 1) * 60) * k, y - (104 + Math.sin(v * 3.14) * 46) * k, 5.5 * k, 0, 7); x.fill(); x.stroke(); },
    rodel: (a, y, k) => { const v = (t * 0.22) % 1, W0 = [[-40, -138], [-14, -112], [16, -78], [56, -36], [104, -6], [168, 10]], u = v < 0.12 ? 0 : v > 0.72 ? 1 : ease(1 - (0.72 - v) / 0.6) ** 1.6 * 1, q = Math.min(4.999, u * 5), i = Math.floor(q), f = q - i, px = W0[i][0] + (W0[i + 1][0] - W0[i][0]) * f, py = W0[i][1] + (W0[i + 1][1] - W0[i][1]) * f, al = v > 0.86 ? Math.max(0, 1 - (v - 0.86) / 0.1) : Math.min(1, v / 0.06); setz(D.bild('rodler', Q), a + px * k, y + py * k, k * 0.92, { dreh: [0.5, 0.78, 0.8, 0.55, 0.2][i] * (u >= 1 ? 0 : 1), al }); },
    eisbahn: (a, y, k) => { [['kind2', 0, 0.8, 0.9], ['frau', 2.1, 0.62, 0.94], ['kind1', 4.2, 0.95, 0.86]].map(([n, f, v, z]) => { const w = t * v + f; return [Math.sin(w), Math.cos(w), n, z]; }).sort((p, q) => p[0] - q[0]).forEach(([s, o, n, z]) => { const px = a + o * 116 * k, py = y + s * 36 * k; schatten(px, py, 15 * k); setz(D.bild(n, 2.5), px, py, k * z, { f: s > 0 ? -1 : 1, dreh: (s > 0 ? -1 : 1) * 0.12 }); }); },
    glocke: (a, y, k) => { const w = Math.sin(t * 2.6) * 0.42 * Math.max(0, Math.sin(t * 0.42)); setz(D.bild('glocke1', Q), a, y - 264 * k, k * 0.95, { dreh: w }); },
    muehle: (a, y, k) => { setz(D.bild('fluegel', Q), a - 2 * k, y - 176 * k, k * 0.96, { dreh: t * 0.7 + 0.4 }); },
    ballon: (a, y, k) => { const b = D.bild('ballon', Q), h = 96 + Math.sin(t * 0.7) * 12, p = a + Math.sin(t * 0.4) * 14; x.strokeStyle = '#0a0614'; x.lineWidth = 4; x.beginPath(); x.moveTo(a, y); x.quadraticCurveTo(a + 26, y - 40 * k, p, y - (h + 10) * k); x.stroke(); x.strokeStyle = '#c9b48a'; x.lineWidth = 2; x.stroke(); setz(b, p, y - h * k, k, { dreh: Math.sin(t * 0.5) * 0.03 }); leben(b, p, y - h * k, k, 2, 'ballon'); },
    karussell: (a, y, k) => {
      const u = D.bild('karussell', Q), m = D.bild('karmitte', Q), o = D.bild('karhaube', Q); setz(u, a, y, k); leben(u, a, y, k, 1); const L = []; for (let i = 0; i < 6; i++) { const w = t * 0.75 + i * 1.047; L.push([Math.sin(w), Math.cos(w), i]); } L.sort((p, q) => p[0] - q[0]); let mitte = 0;
      const ross = ([s, q, i]) => { const px = a + q * 104 * k, py = y + (s * 24 - 34 - Math.sin(t * 2.6 + i * 2) * 10) * k; x.strokeStyle = '#0a0614'; x.lineWidth = 6 * k; x.beginPath(); x.moveTo(px, y + (s * 24 - 4) * k); x.lineTo(px, y - 176 * k); x.stroke(); x.strokeStyle = '#ffc53a'; x.lineWidth = 3 * k; x.stroke(); setz(D.bild('pferd' + (i % 3), Q), px, py, k * (0.72 + s * 0.08), { f: s > 0 ? -1 : 1 }); };
      L.forEach((h) => { if (!mitte && h[0] > 0) { setz(m, a, y - 6 * k, k); mitte = 1; } ross(h); }); setz(o, a, y - 182 * k, k); leben(o, a, y - 182 * k, k, 5); },
  };
  let eisSam = null; const eisig = (s) => { if (eisSam) return eisSam; const v = A.layer(s.cv.width, s.cv.height), g = v.getContext('2d'); g.drawImage(s.cv, 0, 0); g.globalCompositeOperation = 'saturation'; g.fillStyle = '#7f7f7f'; g.fillRect(0, 0, v.width, v.height); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(120,205,250,.58)'; g.fillRect(0, 0, v.width, v.height); g.globalCompositeOperation = 'destination-in'; g.drawImage(s.cv, 0, 0); return (eisSam = v); };
  /* Ein Detail ganz zeichnen, auch als Geisterbild vor dem Kauf */
  const stelleDar = (b, k) => { const q = S(b.y) * (b.k || 1); if (b.bild) [[b.x, b.y], ...(b.mehr || [])].forEach(([a, y]) => setz(D.bild(b.bild, Q), a, y - (b.hoch || 0) * S(y), q, { sy: k })); if (EXTRA[b.id]) EXTRA[b.id](b.x, b.y, q); };
  /* Ohne Geisterbild zeigt eine Marke, wo noch etwas hinpasst */
  const marken = () => (tafel === 'ausbau' ? Ba.DET.filter((q) => Ba.offen(c.M, q.reihe) && !Ba.hat(c.M, q.id) && q.id !== wahl).map((q) => BAU[q.id]) : []);
  const marke = (b) => { const r = 19 / Math.sqrt(cam.z), y = b.y - (b.hoch || 0) - r * 1.5 - (calm ? 0 : Math.abs(Math.sin(t * 2 + b.x)) * 6); x.save(); x.translate(b.x, y); x.fillStyle = '#ffc53a'; x.strokeStyle = '#0a0614'; x.lineWidth = r * 0.22; x.lineJoin = 'round'; x.beginPath(); x.moveTo(0, r * 1.7); x.lineTo(-r * 0.62, r * 0.78); x.arc(0, 0, r, 2.25, 0.89); x.closePath(); x.stroke(); x.fill(); x.fillStyle = '#241a05'; x.fillRect(-r * 0.52, -r * 0.13, r * 1.04, r * 0.26); x.fillRect(-r * 0.13, -r * 0.52, r * 0.26, r * 1.04); x.restore(); };

  /* ───────── Zeichnen ───────── */
  let geist = 1; const setz = (b, a, y, k, o) => { o = o || {}; x.save(); x.translate(a, y); if (o.dreh) x.rotate(o.dreh); x.scale(k * (o.f || 1) * (o.sx || 1), k * (o.sy || 1)); x.globalAlpha = (o.al == null ? 1 : o.al) * geist; x.drawImage(b.cv, -b.ox, -b.oy, b.w, b.h); x.restore(); };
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
    x.drawImage(bodenK, X0, 0, W, H); const p = new Path2D(); INSEL.forEach((q, i) => { const k = q.ab < 0 ? (esse ? 1 : an ? ease(seg(an.t, 1.15, 2.7)) : 0) : ist(q.ab) ? Math.max(0.01, Math.min(1, da('i' + i, q.ab))) : 0; if (k > 0) male(p, q.P, q.rv, k); });
    x.lineJoin = 'miter'; [['#0a0820', 17], ['#a8d8f8', 10]].forEach(([k, w]) => { x.strokeStyle = k; x.lineWidth = w; x.stroke(p); }); x.save(); x.clip(p); x.drawImage(bodenW, X0, 0, W, H); x.restore();
    ringe.forEach((r) => { const k = ease(r.t / 1.5); x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1 - k; x.strokeStyle = r.c; x.lineWidth = 16 * (1 - k) + 2; x.beginPath(); x.ellipse(r.x, r.y, r.a * k, r.b * k, 0, 0, 7); x.stroke(); x.restore(); });
    const E = [], neu = (y, f) => E.push([y, f]);
    DEKO.forEach(([n, a, y, s, ab], i) => { const k = da('d' + i, ab, 0.3 + (i % 5) * 0.12); if (!k) return; const b = D.bild(n, Q), q = S(y) * s; neu(y, () => { schatten(a, y, b.w * 0.34 * q); setz(b, a, y, q, { sy: k }); if (k > 0.9) leben(b, a, y, q, i, n); }); });
    Object.values(BAU).forEach((b, i) => { const k = da('x' + b.id, b.id, 0.3), q = S(b.y) * (b.k || 1); if (!k) return; const y = b.y - (b.flach || 0) * q; if (b.bild && (b.flach || b.hoch)) neu(b.hoch ? b.y : y, () => { setz(D.bild(b.bild, Q), b.x, b.y - (b.hoch || 0) * S(b.y), q, { sy: k }); if (b.flach) leben(D.bild(b.bild, Q), b.x, b.y, q, i, b.id); }); if (EXTRA[b.id] && k > 0.75) neu(b.y + (b.flach ? -8 : 1), () => { if (b.id === 'karussell') schatten(b.x, b.y + 20, 150 * q); EXTRA[b.id](b.x, b.y, q); }); });
    if (wahl && !Ba.hat(c.M, wahl)) { const b = BAU[wahl]; neu(b.y + 2, () => { const r = 66 + Math.sin(t * 3) * 5; x.strokeStyle = '#ffc53a'; x.lineWidth = 4; x.setLineDash([14, 9]); x.beginPath(); x.ellipse(b.x, b.y - (b.hoch || 0), r * 1.5, r * 0.6, 0, 0, 7); x.stroke(); x.setLineDash([]); x.save(); geist = 0.62 + 0.14 * Math.sin(t * 3); stelleDar(b, 1); geist = 1; x.restore(); }); }
    { const b = D.bild('baum' + bn, Q), k = S(BAUM.y) * 1.06, v = 0.86 + 0.14 * back(seg(t - puls, 0, 0.7)); neu(BAUM.y, () => { schatten(BAUM.x, BAUM.y, (74 + bn * 15) * k); setz(b, BAUM.x, BAUM.y, k, { sx: 2 - v - (1 - v) * 0.4, sy: v }); leben(b, BAUM.x, BAUM.y, k, 3); }); }
    O.forEach((o, i) => {
      if (o === BAUM) return; const q = S(o.y) * (o.id === 'turm' ? 0.98 : 1), auf = frei(o), los = an && o === ESSE, bau = los ? seg(an.t, 1.65, 2.5) : 0;
      if (auf || bau) neu(o.y, () => { const b = D.bild(o === ESSE ? essBild() : o === SAAL ? saalBild() : o.id, Q), nb = o === ESSE ? neuBau : o === SAAL ? neuSaal : 0, v = nb ? 0.8 + 0.2 * back(seg(t - nb, 0, 0.7)) : 1; schatten(o.x + 20, o.y, b.w * 0.36 * q); if (auf) { setz(b, o.x, o.y, q, { sy: v, sx: 2 - v }); leben(b, o.x, o.y, q, i, o.id); } else { const k = back(bau), hh = b.h * q * Math.min(1, bau * 1.25); x.save(); x.beginPath(); x.rect(o.x - b.w, o.y + 40 - hh - 20, b.w * 2, hh + 60); x.clip(); setz(b, o.x, o.y, q, { sy: Math.max(0.1, k), sx: 1.06 - 0.06 * bau }); x.restore(); if (bau > 0.9) leben(b, o.x, o.y, q, i, o.id); } });
      if (!auf && !(bau > 0.2)) { const rt = los ? an.t : 0; neu(o.y, () => { const b = D.bild(o.ruin, Q); schatten(o.x, o.y, b.w * 0.4 * q); setz(b, o.x, o.y, q); }); if (o === ESSE && rt < 1.15) neu(o.y + 26, () => splitter(o, o.x, o.y + 38, q, 1, rt, i)); }
      if (o.person && (auf || (los && an.t > 1.2))) { const j = los ? seg(an.t, 1.2, 2) : 1, a = o.x + o.px * q * ease(j), y = o.y + o.py * q, f = figur(o.person); neu(y, () => { const k = S(y) * 0.92 * (f.k || 1); schatten(a, y, 26 * k); setz(f, a, y - Math.sin(j * 3.14) * 110 * q, k, { sy: 1 + Math.sin(t * 2.1 + i) * 0.012 }); }); }
    });
    Object.keys(PLATZ).forEach((id, i) => { if (CMDS[id].lvl > lvl) return; const L = PLATZ[id], b = held(CMDS[id].lead); if (L.length > 3) return laeufer(E, b, L, i, 1, 0.72); const [a, y, f] = L, k = S(y) * 0.72; neu(y, () => { schatten(a, y, 24 * k); setz(b, a, y, k, { f, sy: 1 + Math.sin(t * 2 + i * 2) * 0.014 }); }); });
    VOLK.forEach((L, i) => { if (da('v' + i, L[6], 0.7)) laeufer(E, D.bild(L[0], 2.5), L.slice(1), i, 1, L[0] === 'nussknacker' ? 0.62 : 0.86); });
    { const b = held('sam'), k = S(sam.y) * 0.8, geht = sam.weg.length; neu(sam.y + 1, () => { schatten(sam.x, sam.y, 26 * k); setz(b, sam.x, sam.y - (geht ? Math.abs(Math.sin(sam.hop)) * 9 : 0), k, { f: sam.f, dreh: geht ? Math.sin(sam.hop) * 0.06 : 0, sy: 1 + (geht ? 0 : Math.sin(t * 2.3) * 0.012) }); }); }
    E.sort((a, b) => a[0] - b[0]).forEach((e) => e[1]());
    /* Lichtfunke von der Schmiede zum Baum */
    if (an && an.funke) { const k = seg(an.t, 2.6, 3.7); if (k < 1) for (let i = 0; i < 9; i++) { const u = ease(Math.max(0, k - i * 0.022)), hx = BAUM.x, hy = BAUM.y - 250, sx = ESSE.x, sy = ESSE.y - 130, mx = (sx + hx) / 2, my = Math.min(sy, hy) - 190, px = (1 - u) ** 2 * sx + 2 * u * (1 - u) * mx + u * u * hx, py = (1 - u) ** 2 * sy + 2 * u * (1 - u) * my + u * u * hy; x.save(); x.globalCompositeOperation = 'lighter'; glow(x, px, py, 58 - i * 5, i ? ESSE.col : '#fff6d0', 0.9 - i * 0.09); x.restore(); if (!i) A.icon2d(x, 'star', px, py, 30, '#fff6d0'); } }
    marken().forEach(marke);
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
  /* Schilder außerhalb des Bildes bleiben am Rand stehen und zeigen mit einem Pfeil, wohin es geht */
  const stelle = () => { const mob = vh < 520, links = 10, rechts = vw - offen() - 10, oben = mob ? 142 : 178, unten = vh - (mob ? 74 : 100), R = [];
    const L = [...$('#schilder').children].map((b, i) => { const o = SCH[i], k = S(o.y); return { b, w: b.offsetWidth / 2, h: b.offsetHeight, px: (o.x + (o === BAUM ? 0 : 20) - cam.x) * cam.z + vw / 2, py: (o.y + (o === BAUM || o === ORT.huette ? 50 : frei(o) ? 82 * k : 66 * k) - cam.y) * cam.z + vh / 2 }; }).sort((p, q) => p.py - q.py);
    L.forEach(({ b, w, h, px, py }) => { const fern = px < links || px > rechts || py < 30 || py > vh - 30; let a = px, y = py; if (fern) { a = AB.clamp(px, links + w + 14, rechts - w - 14); y = AB.clamp(py, 74, unten - h); }
      /* nicht unter Name, Ausbau-Knopf und die Knöpfe oben rechts geraten */
      if (a - w < (mob ? 172 : 232) && y < oben) y = oben; else if (a + w > rechts - 170 && y < 70) y = 70;
      for (let n = 0; n < 5; n++) R.forEach((q) => { if (Math.abs(q[0] - a) < q[2] + w + 4 && Math.abs(q[1] - y) < h + 4) y = q[1] + (fern && q[1] > (oben + unten) / 2 ? -1 : 1) * (h + 5); }); R.push([a, y, w]); if (fern) b.style.setProperty('--g', Math.atan2(py - y, px - a).toFixed(2) + 'rad');
      b.style.visibility = !bereit || an ? 'hidden' : 'visible'; b.classList.toggle('fern', fern); b.style.transform = 'translate(' + a.toFixed(1) + 'px,' + y.toFixed(1) + 'px) translate(-50%,0)'; }); };

  /* ───────── Rand: Name, Ruhmstufe, Knöpfe und die große Taste ───────── */
  function rand() {
    const z = c.stand(), a = AB.accLevel(c.M.xp), k = CMDS[c.setup.cmd];
    $('#kopf').innerHTML = '<h1>Sam <span>und die Splitterkrone</span></h1><div class="ruhm">Ruhmstufe ' + a.l + '<div class="xpb" title="' + a.xp + ' von ' + a.n + '"><i style="width:' + (a.xp / a.n) * 100 + '%"></i></div></div>' + '<button id="bau" data-v="ausbau" title="Dorf ausbauen">' + icon('gem', '#7fd6ff', 18) + '<b>' + c.M.gear.sc + '</b><span>Ausbauen</span></button>';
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
  /* Dorf ausbauen: Schmiede, Details in Reihen, Summe der Boni */
  const klein = (n) => '<canvas data-b="' + n + '" width="128" height="112"></canvas>', preis = (n) => icon('gem', '#7fd6ff', 15) + n, hell = (s) => '<b>' + s + '</b>';
  TAFEL.ausbau = () => {
    const M = c.M, sc = M.gear.sc, n = Ba.stufe(M), q = Ba.ESSE[n + 1], sieg = Ba.sieg(M); let h = '<header><h2>Dorf ausbauen</h2><span class="gsc">' + preis(sc) + '</span><button class="weg" data-v="zu" aria-label="Schließen">×</button></header><div class="setup">';
    if (esse) h += '<section class="esse"><div class="eb">' + klein('schmiede' + (q ? n + 1 : n)) + '<span><h3>' + (q ? q.name : 'Meisterschmiede') + '</h3><small>Schmiede, Stufe ' + n + ' von ' + Ba.MAX + '</small><i class="pips">' + [1, 2, 3, 4, 5].map((i) => '<u class="' + (i <= n ? 'an' : '') + '"></u>').join('') + '</i></span></div>' + (q ? '<p>' + q.text + '</p>' + (sieg >= q.sieg ? '<button class="btn pri' + (sc < q.preis ? ' zu' : '') + '" data-v="b:esse">Ausbauen für ' + q.preis + ' Splitter</button>' : '<p class="fehlt">' + icon('lock', '#ffb0a4', 15) + 'Kostet ' + q.preis + ' Splitter und einen Sieg auf „' + AB.DIFFS[q.sieg].name + '“.</p>') : '<p>' + Ba.ESSE[n].text + '</p>') + '</section>';
    /* Zuerst, was es noch zu bauen gibt, darunter das Gebaute */
    const zeile = (d) => { const da1 = Ba.hat(M, d.id), an1 = wahl === d.id, bo = Ba.BONI[d.bonus]; return '<div class="det' + (da1 ? ' da' : '') + (an1 ? ' on' : '') + '"><button data-v="w:' + d.id + '">' + klein(BILD1[d.id] || BAU[d.id].bild) + '<span>' + hell(d.name) + '<small>' + (da1 || an1 ? bo.t(1) : d.text) + '</small></span><em>' + (da1 ? icon('star', 'var(--gold)', 17) : preis(d.preis)) + '</em></button>' + (an1 && !da1 ? '<button class="btn pri' + (sc < d.preis ? ' zu' : '') + '" data-v="b:' + d.id + '">Bauen für ' + d.preis + ' Splitter</button>' : '') + '</div>'; }, liste = (L) => (L.length ? '<div class="dets">' + L.map(zeile).join('') + '</div>' : ''), zu = Ba.REIHEN.findIndex((_, i) => !Ba.offen(M, i));
    h += liste(Ba.DET.filter((d) => Ba.offen(M, d.reihe) && !Ba.hat(M, d.id)));
    if (zu > 0) { const f = Ba.WEITER - Ba.zahl(M, zu - 1); h += '<p class="mehr">' + icon('lock', 'var(--dim)', 15) + 'Noch ' + (f === 1 ? 'ein Detail' : f + ' Details') + ', dann gibt es Neues.</p>'; }
    { const L = Ba.DET.filter((d) => Ba.hat(M, d.id)); if (L.length) h += '<h3>Gebaut, ' + L.length + ' von ' + Ba.DET.length + '</h3>' + liste(L); }
    const L = Ba.boni(M); if (L.length || n > 1) h += '<section class="boni"><h3>Deine Boni</h3>' + L.map((b) => '<p>' + Ba.BONI[b.k].t(b.n) + '</p>').join('') + (Ba.wirkt(M).rival ? '<p class="aus">Zum Ausgleich finden auch die Gegner etwas, mit ' + Ba.wirkt(M).rival + ' % Chance.</p>' : '') + (M.gear.rest ? '<p class="aus">Angesparte Bruchteile: ' + String(M.gear.rest).replace('.', ',') + ' Splitter</p>' : '') + '</section>';
    if (AB.ENTWURF) { const f = q && sieg < q.sieg; h += '<section class="probe"><h3>Nur in der Vorschau</h3><p>Zum schnellen Ausprobieren, im Spiel gibt es diese Knöpfe nicht.</p><div><button class="btn" data-v="e:mehr">200 Splitter</button>' + (f ? '<button class="btn" data-v="e:sieg">Sieg auf ' + AB.DIFFS[q.sieg].name + '</button>' : '') + '<button class="btn" data-v="e:halle">Heldenhalle Stufe ' + ((hn % 5) + 1) + '</button><button class="btn" data-v="e:alles">Alles bauen</button><button class="btn" data-v="e:leer">Von vorn</button></div></section>'; }
    return h + '</div>';
  };
  const BILD1 = { ballon: 'ballon', eissam: 'eissam', karussell: 'karussell' };
  /* Kleine Bilder in der Tafel, eines je Bild, damit das Öffnen flüssig bleibt */
  function minis(e) { const L = [...e.querySelectorAll('canvas[data-b]')], ein1 = () => { const v = L.shift(); if (!v || !v.isConnected) return; const n = v.dataset.b, g = v.getContext('2d'), put = (b, X0, Y0, s) => g.drawImage(b.cv, X0 - b.ox * s, Y0 - b.oy * s, b.w * s, b.h * s); 
    if (n === 'karussell') { const s = 0.34; put(D.bild('karussell', Q), 64, 92, s); [-74, 0, 74].forEach((p, i) => put(D.bild('pferd' + i, Q), 64 + p * s, 84, s * 0.95)); put(D.bild('karhaube', Q), 64, 92 - 176 * s, s); } else if (n === 'eissam') { put(D.bild('sockel', Q), 64, 100, 0.8); const s = held('sam'); g.drawImage(eisig(s), 64 - s.ox * 0.8, 66 - s.oy * 0.8, s.w * 0.8, s.h * 0.8); }
    else { const b = D.bild(n, Q), s = Math.min(120 / b.w, 106 / b.h) * (n.startsWith('schmiede') ? 1.12 : 1.06); g.drawImage(b.cv, 64 - (b.w * s) / 2, 110 - b.h * s, b.w * s, b.h * s); if (n === 'muehle') put(D.bild('fluegel', Q), 62, 110 - (300 - 270 + 176) * s, s); if (n === 'glockenturm') put(D.bild('glocke1', Q), 64, 110 - (30 + 264) * s, s); if (n === 'rodel') put(D.bild('rodler', Q), 74, 62, s); } requestAnimationFrame(ein1); }; requestAnimationFrame(ein1); }
  const entwurf = (k) => { const M = c.M; if (!AB.ENTWURF) return; if (k === 'halle') { probe = (hn % 5) + 1; return saalWaechst(probe); } if (k === 'mehr') M.gear.sc += 200; if (k === 'sieg') { const q = Ba.ESSE[Ba.stufe(M) + 1], m = M.cm[c.setup.cmd] || (M.cm[c.setup.cmd] = { xp: 0, k: -1, t: {} }); if (q) m.k = Math.max(m.k, q.sieg); } if (k === 'alles') { M.bau = { d: Ba.DET.map((q) => q.id), s: Ba.MAX }; neuBau = t; Au.play('boom'); } if (k === 'leer') { M.bau = { d: [], s: 1 }; } wahl = ''; c.save(); if (k === 'alles') { schliess(); feier(1200, 930, 700); } else { if (k === 'leer') uebersicht(); tafelBau(); } rand(); schilder(); };
  function tafelBau() { const e = $('#tafel'), y = e.dataset.t === tafel ? (e.querySelector('.setup') || e).scrollTop : 0; e.hidden = !tafel; host.classList.toggle('auf', !!tafel); host.classList.toggle('pk', tafel === 'partie'); host.classList.toggle('bk', tafel === 'ausbau'); e.dataset.t = tafel; e.className = tafel; if (!tafel) { e.innerHTML = ''; return; } e.innerHTML = TAFEL[tafel](); (e.querySelector('.setup') || e).scrollTop = y; c.male(e); if (tafel === 'ausbau') minis(e); }
  const schliess = (still) => { clearTimeout(uhr); wahl = ''; if (tafel) { tafel = ''; tafelBau(); } if (!still) uebersicht(); };
  /* Ein Haus wurde gewählt: Tafel zeigen oder gleich das Fenster des Spiels öffnen */
  D.tu = (id) => {
    if (an) return; clearTimeout(uhr); if (id === 'zu') return schliess(); if (id === 'karte') { weit = !weit; return tafel ? schliess() : uebersicht(); } if (id[1] === ':') { const z = id.slice(2); if (id[0] === 'e') return entwurf(z); if (id[0] === 'b') return z === 'esse' ? baueEsse() : baue(z); if (tafel !== 'ausbau') tafel = 'ausbau'; wahl = Ba.hat(c.M, z) || wahl === z ? '' : z; zuBau(BAU[z]); tafelBau(); const w = $('.det.on'); if (w) w.scrollIntoView({ block: 'nearest' }); return; } wahl = ''; const o = ORT[id]; if (id === 'bruecke') id = 'partie';
    if (o && o !== ESSE && o.ruin) return c.toast('Hier liegt noch alles unter Schnee.');
    if (id === 'halle' || (id === 'schmiede' && esse)) { schliess(1); hin(o); geh(o); uhr = setTimeout(() => { if (host && c.ruht()) { id === 'halle' ? c.Ha.table() : c.Ha.forge(); uebersicht(); } }, calm || !bereit ? 0 : 420); return; }
    tafel = id; tafelBau(); if (o) { hin(o); if (frei(o)) geh(o); } else uebersicht();
  };

  /* ───────── Ziehen, Zoomen, Antippen ───────── */
  const welt = (a, b) => [(a - vw / 2) / cam.z + cam.x, (b - vh / 2) / cam.z + cam.y], fing = new Map(); let zug = 0, spann = 0;
  const treffer = (a, b) => { const [wx, wy] = welt(a, b), r = 30 / Math.sqrt(cam.z), m = marken().find((q) => Math.hypot(wx - q.x, wy - (q.y - (q.hoch || 0) - r)) < r * 1.3); if (m) return { id: 'w:' + m.id }; if (tafel === 'ausbau') return null; return O.concat(BR).filter((o) => { const k = S(o.y); if (o === BR) return Math.hypot(wx - 1950, wy - 1335) < 95; const h = o === BAUM ? D.baumH(Math.max(0, bn)) * k : (o.id === 'huette' ? 190 : frei(o) ? 330 : 230) * k, w = (o === BAUM ? 90 : o.id === 'huette' ? 120 : 175) * k; return Math.abs(wx - o.x - 15) < w && wy < o.y + (frei(o) ? 50 : 110) * k && wy > o.y - h; }).sort((p, q) => q.y - p.y)[0]; };
  const zoom = (a, b, f) => { const [wx, wy] = welt(a, b); cam.z = AB.clamp(cam.z * f, zmin(), 3.2); cam.x = wx - (a - vw / 2) / cam.z; cam.y = wy - (b - vh / 2) / cam.z; klemm(cam); Object.assign(ziel, cam); };
  function eingabe() {
    cv.addEventListener('pointerdown', (e) => { Au.init(); if (!bereit) return; if (an) { if (an.t > 0.6) fertig(); return; } try { cv.setPointerCapture(e.pointerId); } catch (q) { /* Finger schon weg */ } if (fing.size > 1) fing.clear(); fing.set(e.pointerId, [e.clientX, e.clientY]); if (fing.size === 1) zug = 0; if (fing.size === 2) { const [p, q] = [...fing.values()]; spann = Math.hypot(p[0] - q[0], p[1] - q[1]); zug = 99; } });
    cv.addEventListener('pointermove', (e) => { const v = fing.get(e.pointerId); if (!v) { if (!touch && bereit) cv.style.cursor = !an && treffer(e.clientX, e.clientY) ? 'pointer' : 'grab'; return; } const dx = e.clientX - v[0], dy = e.clientY - v[1]; fing.set(e.pointerId, [e.clientX, e.clientY]); if (an) return; if (fing.size === 2) { const [p, q] = [...fing.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (spann) zoom((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d / spann); spann = d; return; } zug += Math.abs(dx) + Math.abs(dy); if (zug > 8) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; klemm(cam); Object.assign(ziel, cam); } });
    const los = (e) => { if (!fing.delete(e.pointerId)) return; spann = 0; if (e.type === 'pointerup' && zug <= 8 && !an) { const o = treffer(e.clientX, e.clientY); if (o) { Au.play('click'); D.tu(o.id); } else if (tafel && tafel !== 'ausbau') schliess(); } }; cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);
    cv.addEventListener('wheel', (e) => { e.preventDefault(); if (!an && bereit) zoom(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
  }
  const mass = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h) return false; const d = Math.min(touch ? 1.75 : 2, devicePixelRatio || 1); if (w !== vw || h !== vh || d !== dpr || cv.width !== Math.round(w * d)) { vw = w; vh = h; dpr = d; cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); if (wahl) zuBau(BAU[wahl]); else if (tafel && ORT[tafel]) hin(ORT[tafel]); else uebersicht(); if (!satt) Object.assign(cam, ziel); } return true; };

  /* ───────── Bilder nacheinander malen, damit der Balken lebt ───────── */
  function vorrat() {
    Q = touch ? 1.6 : 2; const BQ = touch ? 0.72 : Math.min(1.2, 0.95 + 0.2 * (devicePixelRatio || 1)); arbeit = [() => (bodenK = D.tal(BQ, false, [], [])), () => (bodenW = D.tal(BQ, true, O.filter((o) => o !== BAUM && !(o.ruin && o !== ESSE)).map((o) => ({ tx: o.tx, ty: o.ty, wx: o.wx, wy: o.wy, licht: o.col })).concat({ tx: 2130, ty: 1500, wx: 140, wy: -43, r: 10 }), LAMPEN))];
    [...new Set(DEKO.map((d) => d[0]))].forEach((n) => arbeit.push(() => D.bild(n, Q))); Object.values(BAU).forEach((b) => { if (b.bild && !b.mehr && (b.flach || b.hoch)) arbeit.push(() => D.bild(b.bild, Q)); }); ['rodler', 'glocke1', 'fluegel', 'ballon', 'karussell', 'karmitte', 'karhaube', 'pferd0', 'pferd1', 'pferd2'].forEach((n) => arbeit.push(() => D.bild(n, Q))); arbeit.push(() => D.bild(essBild(), Q)); O.forEach((o) => { if (o !== BAUM && (!o.ruin || o === ESSE)) arbeit.push(() => D.bild(o === SAAL ? saalBild() : o === ESSE ? essBild() : o.id, Q)); if (o.ruin && !(o === ESSE && esse)) arbeit.push(() => D.bild(o.ruin, Q)); });
    arbeit.push(() => D.bild('baum' + bn, Q), () => D.bild('marthe', 2.5)); if (!esse) arbeit.push(() => D.bild('splitter', Q), () => schemen('kim', figur('kim'))); ['kind1', 'kind2', 'frau', 'nussknacker'].forEach((n) => arbeit.push(() => D.bild(n, 2.5))); arbeit.push(() => A.sprite('sam', 0, 1, 2.5), () => A.smith('ruhe', 1, 2.5), () => A.smith('hoch', 1, 2.5)); Object.keys(PLATZ).forEach((id) => { if (CMDS[id].lvl <= lvl) arbeit.push(() => A.sprite(CMDS[id].lead, 0, 1, 2.5)); }); gesamt = arbeit.length;
  }
  function malen() { const bis = performance.now() + 26; while (arbeit.length && performance.now() < bis) arbeit.shift()(); $('#lade i').style.width = Math.round((1 - arbeit.length / gesamt) * 100) + '%'; if (arbeit.length) return; bereit = true; uebersicht(); Object.assign(cam, ziel, { z: ziel.z * (calm ? 1 : 1.18) }); klemm(cam); $('#lade').classList.add('weg'); }

  /* ───────── Anschluss ans Spiel ───────── */
  D.start = (api) => { c = api; };
  D.auf = () => !!host;
  /* Stand hat sich geändert oder das Menü geht auf: alles Sichtbare neu schreiben */
  D.zeig = (el) => {
    const alt = host === el; host = el; calm = !!c.M.set.calm; lvl = AB.accLevel(c.M.xp).l; esse = c.esse(); if (bn < 0) bn = baumStufe(); if (hn < 0) hn = Ba.halle(lvl);
    if (!alt) { el.classList.add('dorf'); el.innerHTML = '<canvas id="karte" aria-label="Karte des Weihnachtsdorfs"></canvas><div id="rand"></div><div id="schilder"></div><header id="kopf"></header><nav id="ecke"><button class="ib" data-v="karte" aria-label="Ganzes Dorf zeigen" title="Ganzes Dorf zeigen">' + icon('eye', 'currentColor', 22) + '</button><button class="ib" data-m="help" aria-label="So wird gespielt" title="So wird gespielt">' + icon('help', 'currentColor', 22) + '</button><button class="ib" data-m="set" aria-label="Einstellungen" title="Einstellungen">' + icon('gear', 'currentColor', 22) + '</button></nav><footer id="leiste"></footer><aside id="tafel" hidden></aside><div id="lade"><b>Das Dorf wird gezeichnet</b><div><i></i></div></div>'; cv = $('#karte'); x = cv.getContext('2d'); vw = vh = 1; tafel = wahl = ''; eingabe(); if (bereit) $('#lade').classList.add('weg'); if (!arbeit) vorrat(); }
    if (tafel === 'schmiede' && esse) tafel = ''; rand(); tafelBau(); schilder(); if (!alt) mass();
  };
  /* Altes Menü oder Partie: Karte loslassen, die Bilder bleiben für die Rückkehr */
  D.aus = () => { clearTimeout(uhr); if (an) { an = null; host.classList.remove('eisbruch'); c.befreit(); } fing.clear(); if (host) { host.classList.remove('dorf', 'auf', 'pk', 'bk'); host.innerHTML = ''; } host = null; };
  D.heim = () => { clearTimeout(uhr); weit = false; if (an) fertig(); if (tafel) { tafel = ''; tafelBau(); } if (bereit) { uebersicht(); Object.assign(cam, ziel, { z: ziel.z * (calm ? 1 : 1.12) }); klemm(cam); } ruhe = t; };
  D.esc = () => { if (an) fertig(); else if (tafel) schliess(); };
  D.takt = (dt) => {
    if (!host || !mass()) return; calm = !!c.M.set.calm; if (!bereit) { malen(); return; } const frei1 = c.ruht(); if (!frei1 && !an && (ruhe2 = (ruhe2 + 1) % 3)) { t += dt; lauft(dt); return; }
    t += calm ? dt * 0.0001 : dt; lauf(dt); if (!host) return; lauft(dt);
    if (frei1 && !an && satt) { if (c.wartet() && t - ruhe > (calm ? 0 : 0.9)) befreie(); else if (baumStufe() !== bn && t - ruhe > (calm ? 0 : 0.9)) { wachse(baumStufe()); ruhe = t + 0.6; } else if (hallZiel() !== hn && t - ruhe > (calm ? 0 : 0.9)) saalWaechst(hallZiel()); }
    const k = calm ? 1 : 1 - Math.exp(-dt * (an ? 3 : 4.2)); if (!fing.size) { cam.z *= (ziel.z / cam.z) ** k; cam.x += (ziel.x - cam.x) * k; cam.y += (ziel.y - cam.y) * k; } klemm(cam);
    for (let i = teil.length - 1; i >= 0; i--) { const p = teil[i]; p.t += dt; if (p.t > p.l) { teil.splice(i, 1); continue; } p.v += p.g * dt; if (p.art !== 'eis') { p.u *= 0.97; p.v *= 0.97; } p.x += p.u * dt; p.y += p.v * dt; } for (let i = ringe.length - 1; i >= 0; i--) { ringe[i].t += dt; if (ringe[i].t > 1.5) ringe.splice(i, 1); }
    zeichne(); stelle(); satt = true;
  };
  let ruhe2 = 0;
  D.info = () => ({ halle: hn, weit, wahl, bereit, esse, an: !!an, tafel, lvl, baum: bn, cam: Object.assign({}, cam) });
})(globalThis.AB);
