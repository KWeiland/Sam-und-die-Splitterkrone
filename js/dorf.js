/* Weihnachtsdorf, Entwurf: Karte, Ablauf und Bedienung.
   Liest und schreibt keinen Spielstand. Der Fortschritt wird hier nur vorgeführt. */
(function (AB) {
  'use strict';
  const D = AB.Dorf, A = AB.Art, Au = AB.Audio, glow = AB.Fx.glow, { CMDS } = AB, W = D.W, H = D.H, $ = (q) => document.querySelector(q);
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, touch = matchMedia('(pointer:coarse)').matches, icon = A.icon;
  const S = (y) => 0.62 + ((y - 420) / 1000) * 0.62;

  /* ───────── Orte in der Reihenfolge, in der sie befreit werden ───────── */
  const cmd = (id) => () => A.sprite(CMDS[id].lead, 0, 1, 2.5), unit = (id) => () => A.sprite(id, 0, 1, 2.5), bild = (n) => () => D.bild(n, 2).cv;
  const O = [
    { id: 'huette', name: 'Sams Hütte', wer: 'Sam', x: 868, y: 992, tx: 905, ty: 1030, wy: 10, col: '#ffb45a', ic: 'cap', tag: 'Startpunkt',
      txt: 'Hier fängt alles an. Am Anfang stehen im Tal nur diese Hütte und ein kahler Baum.', kann: ['Spielstände laden und sichern', 'Einstellungen, Hilfe und Kodex'],
      talk: [['Sam', 'Ganz schön ruhig hier. Zu ruhig.']] },
    { id: 'schmiede', name: 'Schmiede', wer: 'Kim, Schmied', x: 1590, y: 965, tx: 1500, ty: 990, sx: 50, col: '#ff9a3c', ic: 'anvil', tag: 'Gibt es schon', ruin: 'r_schmiede', person: 'kim', px: -152, py: 44, rv: [1600, 890, 370, 240],
      ziel: 'Beende Deine erste Partie', txt: 'Kim holst Du als Erstes aus dem Eis. Kaum brennt die Esse, raucht auch schon der Kamin.', kann: ['Eigenschaften Deiner Ausrüstung umschmieden', 'Kronkorken gegen Feature-Wünsche tauschen'],
      talk: [['Kim', 'Eingefroren mitten im Satz. Wo war ich? Ach ja: Finger weg.'], ['Sam', 'Ich hab Dich gerade gerettet.'], ['Kim', 'Deshalb sag ich es ja freundlich.']] },
    { id: 'halle', name: 'Heldenhalle', wer: 'Marthe, Chronistin', x: 742, y: 712, tx: 775, ty: 728, wx: -40, wy: 40, col: '#ffc53a', ic: 'crown', tag: 'Gibt es schon', ruin: 'r_halle', person: 'marthe', px: 196, py: 24, rv: [780, 680, 380, 190],
      ziel: 'Komm auf „Krieger“ unter die ersten vier', txt: 'Zehn Banner hängen in der Halle, eines für jeden Kommandanten. Marthe schreibt auf, was Du mit ihnen erreichst.', kann: ['Talente, Kronen und Meisterschaft', 'Erfolge und die letzten Partien'],
      talk: [['Marthe', 'Dein Kapitel hat bisher zwei Zeilen. Eine davon ist Deine Kappe.'], ['Sam', 'Die Kappe braucht sowieso ein eigenes Kapitel.']] },
    { id: 'taverne', name: 'Taverne „Zum letzten Platz“', kurz: 'Taverne', wer: 'Bertram, Wirt', x: 506, y: 1052, tx: 545, ty: 1090, wy: 70, col: '#ffb45a', ic: 'flask', tag: 'Neu', ruin: 'r_taverne', person: 'bertram', px: 40, py: 46, rv: [520, 1020, 400, 270],
      ziel: 'Gewinne auf „Krieger“', txt: 'Am Feuer sitzen Deine Kommandanten. Jeder erzählt seine Geschichte und stellt Dir dafür eine persönliche Aufgabe. Sie zählt erst ab „Veteran“.',
      liste: [[cmd('voss'), 'Voss', 'Gewinne, ohne einen einzigen Magier aufzustellen.'], [cmd('aurelia'), 'Aurelia', 'Gewinne und besitze dabei einmal 80 Gold.'], [cmd('brannt'), 'Brannt', 'Gewinne acht Kämpfe in Folge.']],
      talk: [['Bertram', 'Der Laden heißt „Zum letzten Platz“. Du hast hier Stammrecht.'], ['Sam', 'Ich bin nur wegen der Suppe da.']] },
    { id: 'spielzeug', name: 'Spielzeugmacherei', wer: 'Pina, Spielzeugmacherin', x: 2016, y: 936, tx: 1990, ty: 962, wy: 50, col: '#ff8fb0', ic: 'gear', tag: 'Neu', ruin: 'r_spielzeug', person: 'pina', px: -70, py: 46, rv: [2030, 880, 380, 230],
      ziel: 'Gewinne auf „Veteran“', txt: 'Pina baut Einheiten, die es sonst nirgends gibt. Was sie fertig hat, taucht danach im Laden Deiner Partien auf.',
      liste: [[bild('nussknacker'), 'Nussknacker', 'Steht vorne und knackt mit jedem Biss Rüstung.'], [bild('teddy'), 'Flickenteddy', 'Steht einmal pro Kampf wieder auf.'], [bild('springteufel'), 'Springteufel', 'Springt in die hinterste Reihe der Gegner.']],
      talk: [['Pina', 'Nicht aufziehen! Nicht … na gut. Jetzt läuft er.'], ['Sam', 'Der Nussknacker schaut mich an.'], ['Pina', 'Der schaut jeden so an. Zähl trotzdem Deine Finger.']] },
    { id: 'tor', name: 'Tor zur Wildnis', wer: 'Runhild, Wildhüterin', x: 262, y: 768, tx: 268, ty: 786, wx: 40, wy: -20, col: '#5fe0a0', ic: 'claw', tag: 'Neu', ruin: 'r_tor', person: 'runhild', px: 186, py: 30, rv: [270, 740, 360, 230],
      ziel: 'Gewinne auf „Veteran“ mit drei verschiedenen Kommandanten', txt: 'Hinter dem Tor warten Bosse. Jeder bringt seine eigene Regel mit, auf die Dein Team vorbereitet sein muss.',
      liste: [[unit('harpyienkoenigin'), 'Harpyienkönigin', 'Stiehlt zu Beginn einen Deiner Gegenstände.'], [unit('aeltester'), 'Der Älteste Drache', 'Setzt immer wieder eine ganze Reihe in Brand.'], [unit('kronenfresser'), 'Kronenfresser', 'Wächst mit jeder Einheit, die fällt.']],
      talk: [['Runhild', 'Drinnen gilt eine einzige Regel: nicht trödeln.'], ['Sam', 'Klingt nach einer Regel zu viel.']] },
    { id: 'turm', name: 'Frostturm', wer: 'Ansgar, Türmer', x: 1978, y: 512, tx: 1860, ty: 668, wx: 150, wy: -70, col: '#7fd6ff', ic: 'flake', tag: 'Neu', ruin: 'r_turm', person: 'ansgar', px: -190, py: 172, rv: [1960, 665, 480, 225],
      ziel: 'Gewinne auf „Meister“', txt: 'Ein Endlosmodus für die Besten. Jede Etage ist härter als die davor, und nach einer Niederlage geht es wieder unten los. Deine höchste Etage bleibt stehen.', etagen: 1,
      talk: [['Ansgar', 'Vierhundert Stufen. Und oben zieht es.'], ['Sam', 'Hat der Turm einen Aufzug?'], ['Ansgar', 'Ja. Er heißt Beine.']] },
    { id: 'baum', name: 'Der große Baum', kurz: 'Baum', wer: 'Das ganze Dorf', x: 1200, y: 906, tx: 1130, ty: 968, col: '#ffe27a', ic: 'star', tag: 'Neu', rv: [1200, 860, 1900, 1050],
      ziel: 'Bestehe die Kronenprüfung', txt: 'Alle sieben Splitter sind zurück, und die Krone sitzt wieder auf der Spitze. Das ganze Tal taut auf und feiert.', kann: ['Fest mit Feuerwerk und allen Bewohnern', 'Das Dorf kann danach mit neuen Kapiteln weiterwachsen'],
      talk: [['Kim', 'Nicht schlecht, Kleiner.'], ['Sam', 'Sag das noch mal. Lauter.'], ['Kim', 'Ich sagte: Mach die Tür zu, es zieht.']] },
  ], N = 7, BR = { id: 'bruecke', name: 'Zum Kampf', wer: 'Weg ins Tal', x: 1650, y: 1290, tx: 1548, ty: 1130, lx: 1772, ly: 1168, col: '#ff5a48', ic: 'sword', tag: 'Gibt es schon', txt: 'Über die Brücke geht es in die Partie. Die Karte wäre damit das neue Hauptmenü.', kann: ['Kommandant und Schwierigkeit wählen', 'Neue Partie, Fortsetzen und Tagesprüfung'], talk: [['Sam', 'Kappe sitzt. Los geht’s.']] };
  const BAUM = O[7], alle = O.concat(BR), ort = (id) => alle.find((o) => o.id === id);
  O.forEach((o, i) => (o.i = i)); BR.i = 0; O[0].rv = [1070, 940, 370, 215];

  /* Beiwerk: [Bild, x, y, Größe, ab Stufe] */
  const DEKO = [
    ['tanne2', 1010, 640, 1, 0], ['tanne', 1420, 700, 0.95, 0], ['tanne2', 640, 836, 1, 0], ['tanne', 1130, 640, 0.9, 0], ['tanne2', 1330, 610, 0.9, 0], ['tanne', 400, 610, 0.9, 0], ['tanne2', 470, 650, 1, 0], ['tanne', 60, 700, 1.1, 0], ['tanne2', 20, 860, 1.25, 0], ['tanne', 110, 930, 1.2, 0], ['tanne2', 210, 1000, 1.2, 0], ['tanne', 70, 1130, 1.35, 0], ['tanne2', 170, 1250, 1.2, 0], ['tanne', 20, 1350, 1.3, 0], ['tanne2', 2350, 860, 1.25, 0], ['tanne', 2270, 800, 1.1, 0], ['tanne2', 2380, 1130, 1.3, 0], ['tanne', 2270, 1190, 1.35, 0], ['tanne2', 2120, 1270, 1.35, 0], ['tanne', 2340, 1330, 1.5, 0], ['tanne2', 1730, 740, 0.9, 0], ['tanne', 1660, 660, 0.9, 0], ['tanne', 330, 1390, 1.2, 0], ['tanne2', 130, 1450, 1.4, 0], ['tanne', 1990, 1390, 1.2, 0], ['tanne2', 2210, 1450, 1.4, 0], ['tanne', 560, 1470, 1, 0], ['tanne', 1310, 1490, 0.95, 0], ['tanne2', 1840, 1480, 1, 0],
    ['schneemann', 1052, 1096, 0.95, 0], ['lampe', 1010, 958, 1, 0], ['lampe', 1424, 940, 1, 1], ['lampe', 1570, 1112, 1, 1], ['schlitten', 1330, 1100, 1, 1], ['lampe', 960, 760, 1, 2], ['haus1', 1030, 742, 1, 2], ['lampe', 720, 1108, 1.05, 3], ['haus2', 1400, 720, 1, 3], ['feuer', 742, 1180, 1.05, 3], ['stand', 1010, 1210, 0.95, 3], ['lampe', 1830, 1010, 1, 4], ['haus3', 1570, 726, 1, 4], ['stand', 1290, 1240, 0.95, 4], ['lampe', 480, 860, 1, 5], ['haus2', 560, 862, 0.92, 5], ['lampe', 1756, 760, 0.9, 6], ['haus1', 2210, 760, 0.95, 6], ['stand', 1500, 1215, 0.9, 7], ['schneemann', 1880, 1050, 0.9, 7], ['haus3', 220, 1130, 0.95, 7],
  ];
  const LAMPEN = DEKO.filter((d) => d[0] === 'lampe').map((d) => ({ tx: d[1] + 20, ty: d[2] + 6, r: 110, a: 0.34, licht: '#ffb44a' })).concat([{ tx: 742, ty: 1180, r: 170, a: 0.5, licht: '#ff7a2a' }, { tx: 1200, ty: 915, r: 300, a: 0.3, licht: '#ffcf6a' }]);
  /* Gäste am Feuer der Taverne, dazu Dorfleute, die hin und her laufen: [Bild, x1, y1, x2, y2, Tempo, ab Stufe] */
  const GAST = [['brannt', 668, 1164, 1], ['aurelia', 816, 1170, -1], ['voss', 690, 1212, 1], ['sylva', 800, 1216, -1]];
  const VOLK = [['kind1', 1090, 1010, 1380, 1030, 46, 2], ['kind2', 1330, 1052, 1080, 1056, 52, 2], ['frau', 980, 830, 1060, 1040, 26, 3], ['frau', 1740, 1072, 1600, 1066, 24, 4], ['kind1', 1800, 1010, 1930, 1030, 40, 4], ['kind2', 600, 900, 700, 960, 40, 5], ['nussknacker', 1880, 996, 2110, 1008, 22, 4]];

  /* ───────── Zustand ───────── */
  let stufe = 0, an = null, wahl = null, film = 0, t = 0, bereit = false, bodenK, bodenW, Q = 2, dpr = 1, vw = 1, vh = 1;
  const cv = $('#karte'), x = cv.getContext('2d'), cam = { x: 1080, y: 860, z: 1 }, ziel = { x: 1080, y: 860, z: 1 }, sam = { x: 960, y: 1052, f: 1, weg: [], hop: 0 }, teil = [], ringe = [], rakete = { t: 0 };
  /* Ausschnitt je Stufe: Mitte und Größe; die Karte öffnet sich mit jedem Bewohner weiter */
  const BLICK = [[1060, 860, 1180, 680], [1240, 850, 1320, 700], [1160, 800, 1400, 740], [1060, 830, 1560, 860], [1260, 830, 1900, 900], [1130, 810, 2160, 960], [1200, 725, 2400, 1390], [1200, 725, 2400, 1390]];
  const zmin = () => Math.max(vw / W, vh / H), offen = () => (wahl && vw > vh ? $('#tafel').offsetWidth : 0);
  const klemm = (c) => { c.z = AB.clamp(c.z, zmin(), 3.2); const a = vw / 2 / c.z, b = vh / 2 / c.z; c.x = AB.clamp(c.x, Math.min(a, W / 2), Math.max(W - a, W / 2)); c.y = AB.clamp(c.y, Math.min(b, H / 2), Math.max(H - b, H / 2)); return c; };
  const zeig = (bx, by, bw, bh) => { const f = offen(), z = Math.max(zmin(), Math.min((vw - f) / bw, (vh - 40) / bh)); ziel.z = z; ziel.x = bx + f / 2 / z; ziel.y = by + (wahl && vw <= vh ? vh * 0.27 : $('#leiste').offsetHeight * 0.5) / z; klemm(ziel); };
  const uebersicht = () => { const [a, b, c, d] = BLICK[stufe]; zeig(a, b, c, d); if (stufe > 5 && vw > vh) { ziel.y = Math.min(ziel.y, 45 + vh / 2 / ziel.z); klemm(ziel); } };
  const hin = (o, k) => { const s = S(o.y) * (k || 1); zeig(o.x + 20, o.y - (o.id === 'turm' ? 190 : o.id === 'baum' ? 60 + D.baumH(stufe) * 0.45 : 110) * s, vw > vh ? 760 : 560, o.id === 'turm' ? 640 : o.id === 'baum' ? 380 + D.baumH(stufe) * 0.85 : 470); };

  /* ───────── Gezackter Rand der Lichtinsel ───────── */
  const zack = (rv, seed) => { const r = AB.mkRng(seed * 77 + 5), P = []; for (let i = 0; i < 46; i++) { const a = (i / 46) * 6.2832, q = 1 + (i % 2 ? -0.05 : 0.05) + (AB.rnd(r) - 0.5) * 0.12; P.push([rv[0] + Math.cos(a) * rv[2] * q, rv[1] + Math.sin(a) * rv[3] * q]); } return P; };
  const INSEL = O.map((o, i) => zack(o.rv, i + 1)), male = (p, P, rv, k) => { P.forEach(([a, b], i) => { const u = rv[0] + (a - rv[0]) * k, v = rv[1] + (b - rv[1]) * k; i ? p.lineTo(u, v) : p.moveTo(u, v); }); p.closePath(); };
  const ease = (k) => 1 - (1 - k) ** 3, back = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2, seg = (v, a, b) => AB.clamp((v - a) / (b - a), 0, 1);

  /* ───────── Befreiung: Ablauf in Sekunden ───────── */
  const DAUER = 5.2;
  function befreie(n) {
    if (an || n > N) return; schliess(1); Au.init(); $('#sage').classList.remove('on'); const o = O[n]; an = { n, o, t: 0, f: {} }; hin(o, n === 7 ? 1.05 : 1); knopf();
    if (calm) { fertig(); }
  }
  function fertig() { const n = an.n; stufe = n; an = null; knopf(); uebersicht(); if (!film) waehle(O[n], 1); else if (n < N) setTimeout(() => film && befreie(n + 1), 700); else { film = 0; knopf(); } }
  const einmal = (k, wann, f) => { if (an && !an.f[k] && an.t >= wann) { an.f[k] = 1; f(); } };
  const funken = (a, b, n, c, v, art) => { for (let i = 0; i < n; i++) { const w = Math.random() * 6.283, q = v * (0.3 + Math.random() * 0.9); teil.push({ x: a, y: b, u: Math.cos(w) * q, v: Math.sin(w) * q * 0.8 - v * 0.35, t: 0, l: 0.6 + Math.random() * 0.9, c: c[i % c.length], s: 2 + Math.random() * 5, art, w: Math.random() * 6, g: art === 'glut' ? 90 : 420 }); } };
  function lauf(dt) {
    if (!an) return; const o = an.o, letzter = an.n === N, k = S(o.y), sx = o.x + (o.id === 'turm' ? -110 : 0), sy = o.y - 10; an.t += dt;
    einmal('kling', 0.5, () => Au.play('zap')); einmal('kling2', 0.85, () => Au.play('zap'));
    einmal('bruch', 1.15, () => { Au.play('boom'); an.stoss = 1; if (!letzter) funken(sx, sy - 90 * k, 46, ['#d8f6ff', '#7fc4ee', '#ffffff', '#ffc53a'], 420, 'eis'); ringe.push({ x: o.rv[0], y: o.rv[1], a: o.rv[2], b: o.rv[3], t: 0, c: o.col }); });
    einmal('bau', 1.7, () => { Au.play('forge'); funken(o.x, o.y - 6, 26, ['#e6f0fd', '#c9dbf4'], 240, 'staub'); });
    einmal('steht', 2.45, () => { Au.play(letzter ? 'magic' : 'star2'); if (!letzter) an.funke = 1; else { funken(o.x, o.y - D.baumH(7) * k, 80, ['#ffe27a', '#ffc53a', '#fff6d0'], 380, 'glut'); } });
    einmal('baum', 3.7, () => { if (!letzter) { funken(BAUM.x, BAUM.y - D.baumH(an.n) * S(BAUM.y) * 0.6, 40, ['#ffe27a', o.col, '#fff6d0'], 260, 'glut'); Au.play('magic'); an.baum = an.t; } });
    if (!letzter) einmal('blick', 2.7, () => zeig((o.x + BAUM.x) / 2, Math.min(o.y, 860) - 90, Math.max(820, Math.abs(o.x - BAUM.x) + 620), 640));
    if (an.t >= (letzter ? 4 : DAUER)) fertig();
  }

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
  const ein = {}; /* wann ist etwas erschienen */
  const da = (key, ab, wart) => { const s = an && an.t > 1.9 + (wart || 0) ? an.n : stufe; if (ab > s) { delete ein[key]; return 0; } if (ab === 0 || calm) return 1; if (ein[key] == null) ein[key] = an ? t : t - 9; return back(seg(t - ein[key], 0, 0.55)); };
  function zeichne() {
    x.setTransform(1, 0, 0, 1, 0, 0); const z = cam.z * dpr, st = an && an.stoss ? (an.stoss *= 0.9) * 9 : 0; x.setTransform(z, 0, 0, z, cv.width / 2 - cam.x * z + (Math.random() - 0.5) * st * dpr, cv.height / 2 - cam.y * z + (Math.random() - 0.5) * st * dpr);
    x.drawImage(bodenK, 0, 0, W, H); const p = new Path2D(); for (let i = 0; i <= stufe; i++) male(p, INSEL[i], O[i].rv, 1); if (an) { const k = ease(seg(an.t, 1.15, an.n === 7 ? 3.4 : 2.7)); if (k > 0) male(p, INSEL[an.n], an.o.rv, k); }
    x.lineJoin = 'miter'; [['#0a0820', 17], ['#a8d8f8', 10]].forEach(([c, w]) => { x.strokeStyle = c; x.lineWidth = w; x.stroke(p); }); x.save(); x.clip(p); x.drawImage(bodenW, 0, 0, W, H); x.restore();
    ringe.forEach((r) => { const k = ease(r.t / 1.5); x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 1 - k; x.strokeStyle = r.c; x.lineWidth = 16 * (1 - k) + 2; x.beginPath(); x.ellipse(r.x, r.y, r.a * k, r.b * k, 0, 0, 7); x.stroke(); x.restore(); });
    const E = [], neu = (y, f) => E.push([y, f]);
    DEKO.forEach(([n, a, y, s, ab], i) => { const k = da('d' + i, ab, (i % 5) * 0.12); if (!k) return; const b = D.bild(n, Q), q = S(y) * s; neu(y, () => { schatten(a, y, b.w * 0.34 * q); setz(b, a, y, q, { sy: k }); if (k > 0.9) leben(b, a, y, q, i, n); }); });
    /* Baum */
    { const n = an ? (an.n === 7 ? (an.t > 2.45 ? 7 : stufe) : an.baum ? an.n : stufe) : stufe, b = D.bild('baum' + n, Q), k = S(BAUM.y) * 1.06, h = an && (an.baum || (an.n === 7 && an.t > 2.45 && 2.45)) ? back(seg(an.t - (an.baum || 2.45), 0, 0.7)) : 1, v = 0.86 + 0.14 * h; neu(BAUM.y, () => { schatten(BAUM.x, BAUM.y, (n ? 74 + n * 15 : 60) * k); setz(b, BAUM.x, BAUM.y, k, { sx: 2 - v - (1 - v) * 0.4, sy: v }); leben(b, BAUM.x, BAUM.y, k, 3); }); }
    O.forEach((o, i) => {
      if (o.id === 'baum') return; const q = S(o.y) * (o.id === 'turm' ? 0.98 : 1), frei = i <= stufe, bau = an && an.n === i ? seg(an.t, 1.65, 2.5) : 0;
      if (frei || bau) neu(o.y, () => { const b = D.bild(o.id, Q); schatten(o.x + 20, o.y, b.w * 0.36 * q); if (frei) { setz(b, o.x, o.y, q); leben(b, o.x, o.y, q, i, o.id); } else { const k = back(bau), hh = b.h * q * Math.min(1, bau * 1.25); x.save(); x.beginPath(); x.rect(o.x - b.w, o.y + 40 - hh - 20, b.w * 2, hh + 60); x.clip(); setz(b, o.x, o.y, q, { sy: Math.max(0.1, k), sx: 1.06 - 0.06 * bau }); x.restore(); if (bau > 0.9) leben(b, o.x, o.y, q, i, o.id); } });
      if (!frei && !(bau > 0.2)) { const c = o.id === 'turm' ? -110 : 0, naechst = i === stufe + 1, rt = an && an.n === i ? an.t : 0; neu(o.y, () => { const b = D.bild(o.ruin, Q); schatten(o.x, o.y, b.w * 0.4 * q); setz(b, o.x, o.y, q); }); if (rt < 1.15) neu(o.y + 26, () => splitter(o, o.x + c, o.y + 12 + (o.id === 'turm' ? 130 : 26), q, naechst, rt, i)); }
      if (o.person && (frei || (an && an.n === i && an.t > 1.2))) { const j = an && an.n === i ? seg(an.t, 1.2, 2) : 1, a = o.x + o.px * q * ease(j), y = o.y + o.py * q, f = figur(o.person); neu(y, () => { const k = S(y) * 0.92 * (f.k || 1); schatten(a, y, 26 * k); setz(f, a, y - Math.sin(j * 3.14) * 110 * q, k, { f: o.px > 0 && o.person !== 'marthe' ? -1 : 1, sy: 1 + Math.sin(t * 2.1 + i) * 0.012 }); }); }
    });
    const gast = da('gast', 3, 0.5); if (gast) GAST.forEach(([c, a, y, f], i) => { const b = held(CMDS[c].lead), k = S(y) * 0.72; neu(y, () => { schatten(a, y, 24 * k); setz(b, a, y, k, { f, sy: gast * (1 + Math.sin(t * 2 + i * 2) * 0.014) }); }); });
    VOLK.forEach(([n, a, b, c, d, v, ab], i) => { if (!da('v' + i, ab, 0.7)) return; const L = Math.hypot(c - a, d - b), u = (t * v + i * 170) % (L * 2), h = u < L, k = (h ? u : 2 * L - u) / L, px = a + (c - a) * k, py = b + (d - b) * k, f = D.bild(n, 2.5); neu(py, () => { const s = S(py) * (n === 'nussknacker' ? 0.62 : 0.86); schatten(px, py, 20 * s); setz(f, px, py - Math.abs(Math.sin(t * v * 0.16 + i)) * 5, s, { f: (c > a) === h ? 1 : -1, dreh: Math.sin(t * v * 0.16 + i) * 0.05 }); }); });
    { const b = held('sam'), k = S(sam.y) * 0.8, geht = sam.weg.length; neu(sam.y + 1, () => { schatten(sam.x, sam.y, 26 * k); setz(b, sam.x, sam.y - (geht ? Math.abs(Math.sin(sam.hop)) * 9 : 0), k, { f: sam.f, dreh: geht ? Math.sin(sam.hop) * 0.06 : 0, sy: 1 + (geht ? 0 : Math.sin(t * 2.3) * 0.012) }); }); }
    E.sort((a, b) => a[0] - b[0]).forEach((e) => e[1]());
    if (stufe === 7) fest();
    /* Lichtfunke vom befreiten Haus zum Baum */
    if (an && an.funke) { const k = seg(an.t, 2.6, 3.7); if (k < 1) for (let i = 0; i < 9; i++) { const u = ease(Math.max(0, k - i * 0.022)), a = an.o, hx = BAUM.x, hy = BAUM.y - 250, sx = a.x, sy = a.y - 130, mx = (sx + hx) / 2, my = Math.min(sy, hy) - 190, px = (1 - u) ** 2 * sx + 2 * u * (1 - u) * mx + u * u * hx, py = (1 - u) ** 2 * sy + 2 * u * (1 - u) * my + u * u * hy; x.save(); x.globalCompositeOperation = 'lighter'; glow(x, px, py, 58 - i * 5, i ? a.col : '#fff6d0', 0.9 - i * 0.09); x.restore(); if (!i) A.icon2d(x, 'star', px, py, 30, '#fff6d0'); } }
    teil.forEach((q) => { const k = 1 - q.t / q.l; x.save(); x.globalAlpha = Math.min(1, k * 1.6); x.translate(q.x, q.y); x.rotate(q.w + q.t * 5); if (q.art === 'eis') { x.fillStyle = q.c; x.strokeStyle = '#0a0614'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, -q.s * 3); x.lineTo(q.s * 1.3, 0); x.lineTo(0, q.s * 2.2); x.lineTo(-q.s, 0); x.closePath(); x.fill(); x.stroke(); } else if (q.art === 'staub') { x.fillStyle = q.c; x.beginPath(); x.arc(0, 0, q.s * (1.6 + q.t * 4), 0, 7); x.fill(); } else { x.fillStyle = q.c; x.beginPath(); x.moveTo(0, -q.s * 1.7); x.lineTo(q.s * 0.6, 0); x.lineTo(0, q.s * 1.7); x.lineTo(-q.s * 0.6, 0); x.fill(); } x.restore(); });
    schnee();
  }
  function splitter(o, a, y, q, naechst, rt, i) {
    const b = D.bild('splitter', Q), k = q * 0.98, w = calm ? 0 : Math.sin(t * 1.3 + i) * 7, z = rt ? Math.sin(rt * 60) * rt * 7 : 0, py = y - 34 * q + w * q; schatten(a, y + 6, 34 * k);
    x.save(); x.globalCompositeOperation = 'lighter'; glow(x, a, py - 80 * k, (naechst ? 150 : 90) * k * (1 + 0.06 * Math.sin(t * 2.2) + rt * 0.5), naechst ? '#ffcf6a' : '#5ab4f0', (naechst ? 0.55 : 0.32) + rt * 0.3); x.restore();
    setz(b, a + z, py, k); const f = figur(o.person); x.save(); x.translate(a + z, py - 34 * k); x.scale(k * 0.72 * (f.k || 1), k * 0.72 * (f.k || 1)); x.globalAlpha = 0.72; x.drawImage(schemen(o.person, f), -f.ox, -f.oy, f.w, f.h); x.restore();
    if (rt) { x.save(); x.strokeStyle = '#ffffff'; x.lineWidth = 3; x.globalAlpha = seg(rt, 0.3, 0.8); x.beginPath(); [[-30, -110, 6, -86, -12, -56, 14, -26], [30, -130, 4, -86, 26, -60]].forEach((l) => { x.moveTo(a + z + l[0] * k, py + l[1] * k); for (let j = 2; j < l.length; j += 2) x.lineTo(a + z + l[j] * k, py + l[j + 1] * k); }); x.stroke(); x.restore(); }
  }
  const schatz = {}; const schemen = (n, f) => { if (schatz[n]) return schatz[n]; const c = A.layer(f.cv.width, f.cv.height), g = c.getContext('2d'); g.drawImage(f.cv, 0, 0); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(18,52,110,.72)'; g.fillRect(0, 0, c.width, c.height); return (schatz[n] = c); };
  /* Festbeleuchtung vom Baum zu den Dächern und Feuerwerk */
  function fest() {
    const k = S(BAUM.y) * 1.06, tx = BAUM.x, ty = BAUM.y - D.baumH(7) * k * 0.86; x.save(); [['schmiede', 60, -190], ['halle', 10, -250], ['huette', 0, -120], ['spielzeug', 20, -290]].forEach(([id, a, b], i) => { const o = ort(id), s = S(o.y), ex = o.x + a * s, ey = o.y + b * s, mx = (tx + ex) / 2, my = (ty + ey) / 2 + 110; x.strokeStyle = '#141030'; x.lineWidth = 2.4; x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(mx, my, ex, ey); x.stroke(); const n = Math.round(Math.hypot(tx - ex, ty - ey) / 34); for (let j = 1; j < n; j++) { const u = j / n, px = (1 - u) ** 2 * tx + 2 * u * (1 - u) * mx + u * u * ex, py = (1 - u) ** 2 * ty + 2 * u * (1 - u) * my + u * u * ey, c = D.KUGEL[(j + i) % 7]; x.fillStyle = c; x.beginPath(); x.arc(px, py + 3, 3.6, 0, 7); x.fill(); x.globalCompositeOperation = 'lighter'; glow(x, px, py + 3, 17, c, 0.5 + 0.35 * Math.sin(t * 3 + j)); x.globalCompositeOperation = 'source-over'; } }); x.restore();
    if (!calm && t > rakete.t) { rakete.t = t + 0.7 + Math.random() * 1.1; const a = 260 + Math.random() * 1500, b = 90 + Math.random() * 210; funken(a, b, 44, [D.KUGEL[Math.floor(Math.random() * 7)], '#fff6d0'], 190, 'glut'); ringe.push({ x: a, y: b, a: 90, b: 90, t: 0.4, c: '#ffe27a' }); }
  }
  const flocke = Array.from({ length: touch ? 70 : 130 }, () => [Math.random(), Math.random(), Math.random()]);
  function schnee() { x.setTransform(dpr, 0, 0, dpr, 0, 0); x.fillStyle = '#f4f8ff'; const s = calm ? 0 : t; flocke.forEach(([a, b, c], i) => { x.globalAlpha = 0.35 + c * 0.5; const px = (a * vw + s * (10 + c * 30) + Math.sin(s * 0.8 + i) * 14 - cam.x * cam.z * 0.04 * c + vw * 4) % vw, py = (b * vh + s * (26 + c * 62)) % vh; x.beginPath(); x.arc(px, py, 0.9 + c * 2.3, 0, 7); x.fill(); }); x.globalAlpha = 1; }

  /* ───────── Sam läuft über den Platz zum gewählten Ort ───────── */
  const geh = (o) => { const ez = o.id === 'baum' ? [1096, 984] : [o.tx + (o.sx || 0), o.ty + 14], platz = (a) => [1200 + (a < 1200 ? -170 : 170), 966], L = []; if (Math.abs(sam.x - ez[0]) > 330) { L.push(platz(sam.x)); if ((sam.x < 1200) !== (ez[0] < 1200)) L.push([1200, 992]); L.push(platz(ez[0])); } L.push(ez); sam.weg = L; if (calm) { [sam.x, sam.y] = ez; sam.weg = []; } };
  const lauft = (dt) => { if (!sam.weg.length) return; const [a, b] = sam.weg[0], d = Math.hypot(a - sam.x, b - sam.y), v = 300 * dt; sam.hop += dt * 13; if (Math.abs(a - sam.x) > 4) sam.f = a > sam.x ? 1 : -1; if (d <= v) { sam.x = a; sam.y = b; sam.weg.shift(); } else { sam.x += ((a - sam.x) / d) * v; sam.y += ((b - sam.y) / d) * v; } };

  /* ───────── Schilder auf der Karte ───────── */
  const schild = $('#schilder'); schild.innerHTML = alle.map((o) => '<button data-o="' + o.id + '" style="--c:' + o.col + '"></button>').join(''); const schilder = [...schild.children];
  const frei = (o) => o === BR || o === BAUM || o.i <= stufe, art = (o) => (frei(o) ? 'frei' : o.i === stufe + 1 ? 'next' : 'zu');
  function beschrifte() { schilder.forEach((b, i) => { const o = alle[i], z = art(o); b.className = z + (wahl === o ? ' on' : ''); b.innerHTML = z === 'frei' ? icon(o.ic, o.col, 16) + '<span>' + (o.kurz || o.name) + '</span>' : z === 'next' ? icon('gem', '#ffe27a', 16) + '<span>Splitter ' + o.i + '</span>' : icon('lock', '#a9c4ee', 15); b.setAttribute('aria-label', z === 'frei' ? o.name : 'Eingefroren: Splitter ' + o.i); }); }
  const stelle = () => schilder.forEach((b, i) => { const o = alle[i], k = S(o.y), px = o.lx ? (o.lx - cam.x) * cam.z + vw / 2 : (o.x + (o.id === 'turm' ? (art(o) === 'frei' ? 0 : -110) : 20 * (o !== BAUM)) - cam.x) * cam.z + vw / 2, py = o.ly ? (o.ly - cam.y) * cam.z + vh / 2 : (o.y + (o === BAUM ? 50 : o.id === 'turm' ? (art(o) === 'frei' ? 40 : 160) : o === BR ? 40 : art(o) === 'frei' ? 82 * k : 66 * k) - cam.y) * cam.z + vh / 2; b.style.transform = 'translate(' + px.toFixed(1) + 'px,' + py.toFixed(1) + 'px) translate(-50%,0)'; b.style.visibility = an || px < -80 || px > vw + 80 || py < -20 || py > vh + 20 ? 'hidden' : 'visible'; });

  /* ───────── Tafel rechts ───────── */
  let uhr = []; const tafel = $('#tafel');
  function waehle(o, frisch) {
    if (an || film) return; wahl = o; uhr.forEach(clearTimeout); uhr = []; const z = art(o), i = o.i, blick = () => { if (frisch) uebersicht(); else if (o === BR) zeig(1640, 1130, vw > vh ? 780 : 560, 480); else hin(o); };
    if (z !== 'frei') tafel.innerHTML = '<button class="weg" aria-label="Schließen">' + icon('unlock', 'none', 1) + '×</button><p class="tag eis">' + icon('lock', '#a9c4ee', 14) + 'Eingefroren</p><h2>Splitter ' + i + '</h2><p>In diesem Splitter der Krone steckt ein Bewohner fest. Wer das ist und was er baut, siehst Du erst, wenn er frei ist.</p><div class="ziel"><small>So bricht das Eis</small><b>' + o.ziel + '</b></div>' + (z === 'next' ? '<button class="btn pri" data-los>Im Entwurf befreien</button>' : '<p class="leise">Vorher ist Splitter ' + (stufe + 1) + ' an der Reihe.</p>');
    else {
      const baumNoch = o === BAUM && stufe < 7;
      tafel.innerHTML = '<button class="weg" aria-label="Schließen">×</button><p class="tag ' + (o.tag === 'Neu' ? 'neu' : '') + '">' + (baumNoch ? stufe + ' von 7 Kugeln' : o.tag) + '</p><h2>' + o.name + '</h2><p class="wer">' + (baumNoch ? 'Mitte des Dorfes' : o.wer) + '</p><p>' + (baumNoch ? (stufe ? 'Mit jedem befreiten Bewohner wächst der Baum und bekommt eine Kugel. So siehst Du sofort, wie weit Du bist.' : 'Kahl und vereist. Er wächst mit jedem Bewohner, den Du befreist, und bekommt dafür eine Kugel.') : o.txt) + '</p>'
        + (o.kann && !baumNoch ? '<ul>' + o.kann.map((k) => '<li>' + icon(o.ic, o.col, 15) + '<span>' + k + '</span></li>').join('') + '</ul>' : '')
        + (o.liste ? '<div class="liste">' + o.liste.map((l, j) => '<div><canvas data-l="' + j + '" width="132" height="132"></canvas><p><b>' + l[1] + '</b>' + l[2] + '</p></div>').join('') + '</div>' : '')
        + (o.etagen ? '<div class="etagen">' + [[30, 'Kronenfresser und zwei Drachen'], [20, 'Gegner beginnen mit Artefakten'], [10, 'Erster Boss'], [1, 'So stark wie „Meister“']].map(([n, s], j) => '<div style="--w:' + (64 + j * 12) + '%"><b>' + n + '</b><span>' + s + '</span></div>').join('') + '<small>Beispiel, noch nicht ausgewogen</small></div>' : '')
        + (baumNoch ? '' : '<div class="reden" aria-live="polite">' + o.talk.map(([w, s]) => '<p class="' + (w === 'Sam' ? 'sam' : '') + '"><b>' + w + '</b>' + s + '</p>').join('') + '</div>') + (o.ziel ? '<div class="ziel"><small>' + (baumNoch ? 'Die Krone kommt zurück' : 'Freigeschaltet durch') + '</small><b>' + o.ziel + '</b></div>' : '');
      if (o.liste) tafel.querySelectorAll('canvas').forEach((c) => { const g = c.getContext('2d'), b = o.liste[+c.dataset.l][0](), kunst = b.width === D.bild('nussknacker', 2).cv.width || o.id === 'spielzeug', r = Math.min(132 / b.width, 132 / b.height) * (kunst ? 1 : 1.75); g.imageSmoothingQuality = 'high'; g.drawImage(b, 66 - (b.width * r) / 2, 132 - b.height * r + (kunst ? 0 : 22), b.width * r, b.height * r); });
      const R = [...tafel.querySelectorAll('.reden p')]; if (calm) R.forEach((p) => p.classList.add('on')); else R.forEach((p, j) => uhr.push(setTimeout(() => p.classList.add('on'), 450 + j * 1300)));
      geh(o);
    }
    tafel.hidden = false; tafel.scrollTop = 0; document.body.classList.add('auf'); beschrifte(); blick(); if (!frisch) Au.play('click');
  }
  function schliess(still) { if (!wahl) return; wahl = null; uhr.forEach(clearTimeout); tafel.hidden = true; document.body.classList.remove('auf'); beschrifte(); if (!still) uebersicht(); }
  tafel.addEventListener('click', (e) => { if (e.target.closest('.weg')) schliess(); else if (e.target.closest('[data-los]')) befreie(stufe + 1); });

  /* ───────── Leiste unten: die Krone aus sieben Splittern ───────── */
  const KR = ['14,62 40,62 40,78 16,78', '80,62 106,62 104,78 80,78', '8,18 33,42 40,62 14,62', '112,18 106,62 80,62 87,42', '33,42 60,4 60,62 40,62', '60,4 87,42 80,62 60,62', '40,62 80,62 80,78 40,78'];
  function knopf() {
    const n = an ? an.n : stufe, o = O[stufe + 1]; $('#krone').innerHTML = KR.map((p, i) => '<polygon points="' + p + '" fill="' + (i < stufe ? (i % 2 ? '#ffc53a' : '#ffd970') : '#1a2c55') + '" stroke="' + (i < stufe ? '#0a0614' : '#5d78b4') + '" stroke-width="2.4" stroke-linejoin="round"' + (i < stufe ? '' : ' stroke-dasharray="4 3"') + '/>').join('');
    $('#stand').innerHTML = '<b>' + stufe + ' von 7 Splittern</b><span>' + (an ? (an.n === 7 ? 'Die Krone kehrt zurück' : 'Das Eis bricht') : stufe === 7 ? 'Das Dorf ist wieder ganz' : 'Nächstes Ziel: ' + o.ziel) + '</span>';
    $('#stufen').innerHTML = Array.from({ length: 8 }, (_, i) => '<button data-s="' + i + '" class="' + (i === n ? 'on' : i < n ? 'ja' : '') + '" aria-label="Stufe ' + i + ' zeigen" title="' + (i ? 'Stufe ' + i : 'Anfang') + '"' + (an ? ' disabled' : '') + '>' + i + '</button>').join('');
    const h = $('#los'); h.disabled = !!an; h.textContent = stufe === 7 && !an ? 'Von vorn' : (an ? an.n : stufe + 1) === 7 ? 'Krone aufsetzen' : 'Splitter ' + (an ? an.n : stufe + 1) + ' befreien'; $('#film').innerHTML = film ? icon('pause', 'currentColor', 15) + '<span>Anhalten</span>' : icon('speed', 'currentColor', 15) + '<span>Zeitraffer</span>'; beschrifte();
  }
  function stell(n) { if (an) return; film = 0; schliess(1); stufe = AB.clamp(n, 0, N); Object.keys(ein).forEach((k) => delete ein[k]); teil.length = ringe.length = 0; if (!stufe) { sam.x = 960; sam.y = 1052; sam.weg = []; } $('#sage').classList.toggle('on', !stufe); knopf(); uebersicht(); }
  D.stell = stell; D.waehle = (id) => waehle(ort(id)); D.befreie = befreie; D.info = () => ({ stufe, an: !!an, cam: Object.assign({}, cam) });
  $('#los').onclick = () => { Au.init(); if (stufe === 7) return stell(0); film = 0; befreie(stufe + 1); };
  $('#film').onclick = () => { Au.init(); if (film) { film = 0; return knopf(); } if (stufe === 7) stell(0); film = 1; befreie(stufe + 1); };
  $('#stufen').onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) { Au.init(); Au.play('click'); stell(+b.dataset.s); } };
  $('#alles').innerHTML = icon('eye', 'currentColor', 19); $('#alles').onclick = () => { schliess(1); zeig(1200, 700, W, H); };
  const ton = $('#ton'); let laut = 1; const tonBild = () => { ton.innerHTML = icon(laut ? 'sound' : 'mute', 'currentColor', 19); ton.setAttribute('aria-pressed', !!laut); }; tonBild(); ton.onclick = () => { laut = laut ? 0 : 1; Au.sfx = laut ? 0.5 : 0; Au.music = laut ? 0.3 : 0; Au.init(); Au.set(); tonBild(); };

  /* ───────── Ziehen, Zoomen, Antippen ───────── */
  const welt = (a, b) => [(a - vw / 2) / cam.z + cam.x, (b - vh / 2) / cam.z + cam.y], fing = new Map(); let zug = 0, spann = 0;
  const treffer = (a, b) => { const [wx, wy] = welt(a, b); return alle.filter((o) => { const k = S(o.y); if (o === BR) return Math.hypot(wx - 1650, wy - 1235) < 95; const h = o === BAUM ? D.baumH(stufe) * k : frei(o) ? (o.id === 'turm' ? 620 : o.id === 'huette' ? 190 : 330) * k : 230 * k, w = (o === BAUM ? 90 : o.id === 'turm' ? 110 : o.id === 'huette' ? 120 : 175) * k; return Math.abs(wx - o.x - 15) < w && wy < o.y + (frei(o) ? 50 : 150) * k && wy > o.y - h; }).sort((p, q) => q.y - p.y)[0]; };
  const zoom = (a, b, f) => { const [wx, wy] = welt(a, b); cam.z = AB.clamp(cam.z * f, zmin(), 3.2); cam.x = wx - (a - vw / 2) / cam.z; cam.y = wy - (b - vh / 2) / cam.z; klemm(cam); Object.assign(ziel, cam); };
  cv.addEventListener('pointerdown', (e) => { if (an || !bereit) return; cv.setPointerCapture(e.pointerId); fing.set(e.pointerId, [e.clientX, e.clientY]); if (fing.size === 1) zug = 0; if (fing.size === 2) { const [p, q] = [...fing.values()]; spann = Math.hypot(p[0] - q[0], p[1] - q[1]); zug = 99; } });
  cv.addEventListener('pointermove', (e) => { const v = fing.get(e.pointerId); if (!v) { if (!touch && bereit) cv.style.cursor = !an && treffer(e.clientX, e.clientY) ? 'pointer' : 'grab'; return; } const dx = e.clientX - v[0], dy = e.clientY - v[1]; fing.set(e.pointerId, [e.clientX, e.clientY]); if (an) return; if (fing.size === 2) { const [p, q] = [...fing.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (spann) zoom((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, d / spann); spann = d; return; } zug += Math.abs(dx) + Math.abs(dy); if (zug > 8) { cam.x -= dx / cam.z; cam.y -= dy / cam.z; klemm(cam); Object.assign(ziel, cam); } });
  const los = (e) => { if (!fing.delete(e.pointerId)) return; spann = 0; if (e.type === 'pointerup' && zug <= 8 && !an) { Au.init(); const o = treffer(e.clientX, e.clientY); if (o) waehle(o); else schliess(); } }; cv.addEventListener('pointerup', los); cv.addEventListener('pointercancel', los);
  cv.addEventListener('wheel', (e) => { e.preventDefault(); if (!an) zoom(e.clientX, e.clientY, Math.exp(-e.deltaY * 0.0012)); }, { passive: false });
  schild.addEventListener('click', (e) => { const b = e.target.closest('[data-o]'); if (b) { Au.init(); waehle(ort(b.dataset.o)); } });
  addEventListener('keydown', (e) => { if (e.key === 'Escape') schliess(); });
  const mass = () => { vw = innerWidth; vh = innerHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr); if (bereit) { if (wahl) hin(wahl); else uebersicht(); } };
  addEventListener('resize', mass);

  /* ───────── Start: Bilder nacheinander malen, damit der Balken lebt ───────── */
  let alt = 0;
  function takt(now) {
    requestAnimationFrame(takt); const dt = Math.min(0.05, (now - alt) / 1000 || 0); alt = now; t += dt; lauf(dt); lauft(dt);
    const k = calm ? 1 : 1 - Math.exp(-dt * (an ? 3 : 4.2)); if (!fing.size) { cam.z *= (ziel.z / cam.z) ** k; cam.x += (ziel.x - cam.x) * k; cam.y += (ziel.y - cam.y) * k; } klemm(cam);
    for (let i = teil.length - 1; i >= 0; i--) { const p = teil[i]; p.t += dt; if (p.t > p.l) { teil.splice(i, 1); continue; } p.v += p.g * dt; if (p.art !== 'eis') { p.u *= 0.97; p.v *= 0.97; } p.x += p.u * dt; p.y += p.v * dt; } for (let i = ringe.length - 1; i >= 0; i--) { ringe[i].t += dt; if (ringe[i].t > 1.5) ringe.splice(i, 1); }
    zeichne(); stelle();
  }
  mass(); Q = touch ? 1.6 : 2; const BQ = touch ? 0.95 : Math.min(1.45, 1.05 + 0.25 * dpr), arbeit = [() => (bodenK = D.tal(BQ, false, [], [])), () => (bodenW = D.tal(BQ, true, O.filter((o) => o !== BAUM).map((o) => ({ tx: o.tx, ty: o.ty, wx: o.wx, wy: o.wy, licht: o.col })).concat({ tx: 1830, ty: 1400, wx: 130, wy: 20, r: 10 }), LAMPEN))];
  [...new Set(DEKO.map((d) => d[0]))].forEach((n) => arbeit.push(() => D.bild(n, Q))); O.forEach((o) => { if (o.id !== 'baum') arbeit.push(() => D.bild(o.id, Q)); if (o.ruin) arbeit.push(() => D.bild(o.ruin, Q)); if (o.person) arbeit.push(() => schemen(o.person, figur(o.person))); }); for (let i = 0; i < 8; i++) arbeit.push(() => D.bild('baum' + i, Q)); ['splitter'].forEach((n) => arbeit.push(() => D.bild(n, Q))); ['kind1', 'kind2', 'frau', 'nussknacker'].forEach((n) => arbeit.push(() => D.bild(n, 2.5))); arbeit.push(() => A.sprite('sam', 0, 1, 2.5), () => A.smith('hoch', 1, 2.5)); GAST.forEach((g) => arbeit.push(() => A.sprite(CMDS[g[0]].lead, 0, 1, 2.5)));
  const gesamt = arbeit.length; const mal = () => { const bis = performance.now() + 24; while (arbeit.length && performance.now() < bis) arbeit.shift()(); $('#lade i').style.width = Math.round((1 - arbeit.length / gesamt) * 100) + '%'; if (arbeit.length) return setTimeout(mal, 0); bereit = true; knopf(); uebersicht(); Object.assign(cam, ziel, { z: ziel.z * 1.25 }); klemm(cam); $('#lade').classList.add('weg'); $('#sage').classList.add('on'); D.fertig = 1; const h = /^#stufe-([0-7])$/.exec(location.hash); if (h) { stell(+h[1]); Object.assign(cam, ziel); } requestAnimationFrame(takt); }; setTimeout(mal, 30);
})(globalThis.AB);
