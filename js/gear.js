/* Ausrüstung für Kommandanten: Teile, Eigenschaften, Truhen. Ohne Anzeige, läuft auch in Node.
   Ein Teil ist { n: Nummer, s: Platz, b: Form, q: Seltenheit, l: Stufe, a: [[Eigenschaft, Wurf 0 bis 100]], e: Eigenart } */
(function (AB) {
  'use strict';
  const { CMDS, UNITS } = AB, Ge = (AB.Gear = {}), pc = (x) => String(Math.round(x * 10) / 10).replace('.', ',') + ' %';
  Ge.SLOTS = [
    { id: 'waffe', name: 'Waffe', icon: 'sword', base: ['Klinge', 'Axt', 'Hammer', 'Speer', 'Zepter'] },
    { id: 'ruest', name: 'Rüstung', icon: 'shield', base: ['Harnisch', 'Umhang', 'Helm', 'Schild', 'Panzerhandschuh'] },
    { id: 'talis', name: 'Talisman', icon: 'gem', base: ['Amulett', 'Ring', 'Kompass', 'Laterne', 'Glocke'] },
  ];
  Ge.Q = [{ name: 'Gewöhnlich', col: '#a9b9d8' }, { name: 'Selten', col: '#6db8ff' }, { name: 'Episch', col: '#c98bff' }, { name: 'Legendär', col: '#ffc53a' }];
  Ge.MAXL = 5; Ge.CAP = 60;
  const hero = (us, p) => us.filter((u) => u.id === CMDS[p.cmd].lead).sort((a, b) => b.star - a.star)[0];
  const h = (f) => (v) => ({ fx: (S, T, us, p) => { const u = hero(us, p); if (u) f(u, v, S, us, p); } }), team = (f) => (v) => ({ fx: (S, T, us) => us.forEach((u) => f(u, v, S)) });
  /* s = Plätze, r = Bereich, d = Text ({H} = Kommandant), m = Wirkung */
  const A = (s, of, r, d, m, int) => ({ s, of, r, d, m, int });
  Ge.AFF = {
    wucht: A(0, 'der Wucht', [6, 14], (v) => '{H} verursacht ' + pc(v) + ' mehr Schaden', h((u, v) => (u.amp += v / 100))),
    hast: A(0, 'der Hast', [6, 14], (v) => '{H} greift ' + pc(v) + ' schneller an', h((u, v) => (u.asP += v / 100))),
    praez: A(0, 'der Präzision', [6, 14], (v) => '{H} hat ' + pc(v) + ' mehr kritische Trefferchance', h((u, v) => (u.crit += v / 100))),
    durst: A(0, 'des Durstes', [4, 9], (v) => '{H} hat ' + pc(v) + ' Lebensraub', h((u, v) => (u.vamp += v / 100))),
    macht: A(0, 'der Macht', [6, 14], (v) => '{H} hat ' + Math.round(v) + ' mehr Fähigkeitsstärke', h((u, v) => (u.ap += Math.round(v)))),
    front: A(0, 'der Heerführung', [1, 2.6], (v) => 'Dein Team verursacht ' + pc(v) + ' mehr Schaden', team((u, v) => (u.amp += v / 100))),
    leben: A(1, 'des Bären', [7, 16], (v) => '{H} hat ' + pc(v) + ' mehr Leben', h((u, v, S) => S.addHp(u, u.hpMax * v / 100))),
    eisen: A(1, 'des Eisens', [7, 16], (v) => '{H} hat ' + Math.round(v) + ' mehr Rüstung', h((u, v) => (u.arm += Math.round(v)))),
    bann: A(1, 'des Banns', [7, 16], (v) => '{H} hat ' + Math.round(v) + ' mehr Magieresistenz', h((u, v) => (u.mr += Math.round(v)))),
    halt: A(1, 'des Bollwerks', [2.5, 6], (v) => '{H} erleidet ' + pc(v) + ' weniger Schaden', h((u, v) => (u.dr += v / 100))),
    heil: A(1, 'der Genesung', [7, 16], (v) => 'Heilung und Schilde von {H} wirken ' + pc(v) + ' stärker', h((u, v) => (u.healAmp += v / 100))),
    schar: A(1, 'der Schar', [1, 2.6], (v) => 'Dein Team hat ' + pc(v) + ' mehr Leben', team((u, v, S) => S.addHp(u, u.hpMax * v / 100))),
    gold: A(2, 'des Wohlstands', [1, 3.2], (v) => 'Du beginnst mit ' + v + ' Gold mehr', (v) => ({ start: (K, G, p) => K.gold(p, v) }), 1),
    lehre: A(2, 'der Lehre', [1, 2.6], (v) => 'Du beginnst mit ' + v + ' Erfahrung', (v) => ({ start: (K, G, p) => K.xp(p, v) }), 1),
    markt: A(2, 'des Feilschens', [2, 5], (v) => 'Einheiten im Laden sind mit ' + pc(v) + ' Chance um 1 Gold verbilligt', (v) => ({ sale: v / 100 })),
    quell: A(2, 'der Quelle', [8, 20], (v) => '{H} beginnt mit ' + Math.round(v) + ' Mana mehr', h((u, v) => (u.mana += Math.round(v)))),
    schild: A(2, 'des Schutzes', [7, 16], (v) => '{H} beginnt mit einem Schild von ' + pc(v) + ' seines Lebens', h((u, v, S) => S.after(0.05, () => S.shieldRaw(u, u.hpMax * v / 100, 10)))),
    takt: A(2, 'des Takts', [1, 2.6], (v) => 'Dein Team greift ' + pc(v) + ' schneller an', team((u, v) => (u.asP += v / 100))),
  };
  Ge.AFF.schild.d = (v) => 'Schild zu Beginn für {H}: ' + pc(v) + ' des Lebens';
  /* Eigenarten verändern den Spielstil. Nur epische und legendäre Teile haben eine, v = [episch, legendär] */
  const E = (s, name, v, d, m) => ({ s, name, v, d, m });
  Ge.OWN = {
    ernte: E(0, 'der Ernte', [10, 15], (v) => 'Tötet {H} einen Feind, greift {H} bis zum Kampfende ' + v + ' % schneller an, bis zu 5-mal.', h((u, v, S) => { let n = 0; S.on(u, 'kill', () => { if (n++ < 5) u.asP += v / 100; }); })),
    raserei: E(0, 'der Raserei', [30, 45], (v) => 'Unter halbem Leben greift {H} ' + v + ' % schneller an.', h((u, v, S) => S.low(u, 0.5, () => (u.asP += v / 100)))),
    knall: E(0, 'des letzten Worts', [28, 40], (v) => 'Fällt {H}, explodiert der Boden: ' + v + ' % des Lebens von {H} als magischer Schaden im Umkreis von 2 Feldern.', h((u, v, S) => S.on(u, 'death', (s, x) => { s.ring(x.cell, 2, '#ff7a3a', 1); s.zone(x, x.cell, 2).forEach((e) => s.dmg(x, e, x.hpMax * v / 100, 'm')); return false; }))),
    ruhm: E(0, 'des Ruhms', [1.5, 2.2], (v) => 'Jeder Sieg in der Partie gibt {H} ' + pc(v) + ' mehr Schaden, höchstens 12-mal.', h((u, v, S, us, p) => (u.amp += v / 100 * Math.min(12, p.st.wins)))),
    spalter: E(0, 'des Spalters', [55, 80], (v) => 'Jeder 4. Angriff von {H} trifft auch alle neben dem Ziel für ' + v + ' % Angriffsschaden.', h((u, v, S) => { let n = 0; S.on(u, 'hit', (s, a, t) => { if (++n % 4) return; s.ring(t.cell, 1, '#ffd98a'); s.zone(a, t.cell, 1).forEach((e) => e !== t && s.dmg(a, e, s.ad(a) * v / 100, 'p')); }); })),
    wall: E(1, 'des Walls', [14, 20], (v) => 'Einheiten direkt neben {H} beginnen mit einem Schild von ' + v + ' % ihres Lebens.', h((u, v, S) => S.after(0.05, () => S.around(u, 1).forEach((e) => S.shieldRaw(e, e.hpMax * v / 100, 10))))),
    haut: E(1, 'der zweiten Haut', [30, 45], (v) => '{H} kehrt einmal je Kampf mit ' + v + ' % Leben zurück.', h((u, v, S) => { let n = 1; S.on(u, 'death', (s, x) => { if (n-- <= 0) return false; s.revive(x, v / 100, '#ffe9a0'); return true; }); })),
    frost: E(1, 'der Kälte', [14, 20], (v) => 'Alle Feinde greifen in den ersten 6 Sekunden ' + v + ' % langsamer an.', (v) => ({ fx: (S, T, us, p) => { if (hero(us, p)) S.foes(T).forEach((e) => S.buff(e, { asP: -v / 100 }, 6)); } })),
    opfer: E(1, 'des Opfers', [16, 24], (v) => 'Fällt {H}, heilt dein Team ' + v + ' % seines Lebens.', h((u, v, S) => S.on(u, 'death', (s, x) => { s.around(x, 99).forEach((e) => s.healRaw(x, e, e.hpMax * v / 100)); return false; }))),
    garde: E(1, 'der kleinen Garde', [7, 10], (v) => 'Einheiten mit 1 oder 2 Kosten haben ' + v + ' % mehr Leben und Schaden.', (v) => ({ fx: (S, T, us) => us.forEach((u) => { if (u.d.cost <= 2) { S.addHp(u, u.hpMax * v / 100); u.amp += v / 100; } }) })),
    akt: E(2, 'der Zeitenwende', [3, 5], (v) => 'Zu Beginn jedes Akts erhältst du ' + v + ' Gold.', (v) => ({ act: v })),
    trotz: E(2, 'des Trotzes', [8, 12], (v) => 'Hast du höchstens 40 Leben, verursacht dein Team ' + v + ' % mehr Schaden.', (v) => ({ fx: (S, T, us, p) => p.hp <= 40 && us.forEach((u) => (u.amp += v / 100)) })),
    vielfalt: E(2, 'der Vielfalt', [1, 1.5], (v) => 'Je aktiver Synergie hat dein Team ' + pc(v) + ' mehr Leben, höchstens 8-mal.', (v) => ({ fx: (S, T, us) => { const c = S.traits[T], n = Math.min(8, Object.keys(c).filter((t) => AB.traitTier(t, c[t]) >= 0).length); us.forEach((u) => S.addHp(u, u.hpMax * v / 100 * n)); } })),
    eile: E(2, 'der Eile', [1, 2], (v) => 'Die Fähigkeit deines Kommandanten ist ' + (v === 1 ? 'eine Runde' : v + ' Runden') + ' früher bereit.', (v) => ({ cdr: v })),
    fund: E(2, 'des Finders', [1, 2], (v) => 'Du beginnst mit ' + (v === 1 ? 'einem zufälligen Bauteil.' : v + ' zufälligen Bauteilen.'), (v) => ({ start: (K, G, p) => K.comps(G, p, v) })),
  };
  Ge.BOXCOL = ['#c08a50', '#b9c6d6', '#ffc53a', '#ff6a55'];
  /* Wer schon vor der Ausrüstung gespielt hat, bekommt Truhen für seine Kronen */
  Ge.welcome = (M) => { if (!M.games) return {}; let n = 0; Object.values(M.cm || {}).forEach((c) => (n += (c.k == null ? -1 : c.k) + 1)); const box = [[1, 11]]; for (let i = 0; i < Math.min(5, n); i++) box.push([2, 100 + i * 7919 + (M.xp || 0)]); return { box }; };
  const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), int = (x, a, b) => Math.min(b, Math.max(a, Math.floor(+x) || 0));
  /* Gespeicherte oder fremde Teile prüfen */
  Ge.clean = (g) => {
    if (!g || typeof g !== 'object') return null; const s = int(g.s, 0, 2), q = int(g.q, 0, 3), a = [];
    (Array.isArray(g.a) ? g.a : []).forEach((x) => { if (Array.isArray(x) && own(Ge.AFF, x[0]) && Ge.AFF[x[0]].s === s && a.length < COUNT[q] && !a.some((y) => y[0] === x[0])) a.push([x[0], int(x[1], 0, 100)]); });
    if (!a.length) return null; const o = { n: int(g.n, 1, 1e9), s, b: int(g.b, 0, 4), q, l: int(g.l, 0, Ge.MAXL), a }; if (q > 1 && own(Ge.OWN, g.e) && Ge.OWN[g.e].s === s) o.e = g.e; if (g.neu) o.neu = 1; return o;
  };
  const COUNT = [1, 2, 2, 3];
  Ge.val = (g, i, l) => { const [id, w] = g.a[i], x = Ge.AFF[id], v = (x.r[0] + (x.r[1] - x.r[0]) * w / 100) * (1 + 0.1 * (l == null ? g.l : l)); return x.int ? Math.floor(v) : Math.round(v * 10) / 10; };
  Ge.name = (g) => Ge.SLOTS[g.s].base[g.b] + (g.e ? ' ' + Ge.OWN[g.e].name : g.q ? ' ' + Ge.AFF[g.a[0][0]].of : '');
  Ge.lines = (g, cmd, l) => g.a.map((_, i) => Ge.AFF[g.a[i][0]].d(Ge.val(g, i, l)).replace(/\{H\}/g, UNITS[CMDS[cmd].lead].name));
  Ge.ownText = (g, cmd) => (g.e ? Ge.OWN[g.e].d(Ge.OWN[g.e].v[g.q - 2]).replace(/\{H\}/g, UNITS[CMDS[cmd].lead].name) : '');
  /* Wirkung der angelegten Teile, im gleichen Format wie Talente */
  const cache = new WeakMap();
  Ge.mods = (L) => { let m = cache.get(L); if (!m) { m = []; L.forEach((g) => { g.a.forEach(([id], i) => m.push([Ge.AFF[id].m(Ge.val(g, i)), 1])); if (g.e) m.push([Ge.OWN[g.e].m(Ge.OWN[g.e].v[g.q - 2]), 1]); }); cache.set(L, m); } return m; };

  /* ───────── Truhen: nur durch Spielen, der Lohn der Partie bestimmt die Art ───────── */
  Ge.BOX = [
    { name: 'Holztruhe', from: 12, odds: [76, 22, 2, 0], n: 1, sc: 3 },
    { name: 'Eisentruhe', from: 45, odds: [46, 42, 11, 1], n: 1, sc: 7 },
    { name: 'Goldtruhe', from: 95, odds: [15, 52, 28, 5], n: 2, sc: 14 },
    { name: 'Kronentruhe', from: 170, odds: [0, 42, 44, 14], n: 2, sc: 28 },
  ];
  Ge.boxFor = (gain) => { let t = -1; Ge.BOX.forEach((b, i) => { if (gain >= b.from) t = i; }); return t; };
  Ge.roll = (r, q, n) => {
    const s = AB.rint(r, 3), L = AB.sample(r, Object.keys(Ge.AFF).filter((k) => Ge.AFF[k].s === s), COUNT[q]), g = { n, s, b: AB.rint(r, 5), q, l: 0, a: L.map((k) => [k, q * 20 + AB.rint(r, q === 3 ? 41 : 51)]) };
    if (q > 1) g.e = AB.pick(r, Object.keys(Ge.OWN).filter((k) => Ge.OWN[k].s === s)); g.neu = 1; return g;
  };
  Ge.SALV = [4, 10, 30, 80]; const COST = [6, 10, 16, 24, 36], CM = [1, 1.5, 2.2, 3];
  Ge.cost = (g) => (g.l >= Ge.MAXL ? 0 : Math.round(COST[g.l] * CM[g.q]));
  Ge.salvage = (g) => { let s = Ge.SALV[g.q]; for (let i = 0; i < g.l; i++) s += Math.round(COST[i] * CM[g.q] / 2); return s; };
  /* Vorrat des Spielers: Teile, angelegte Nummern je Kommandant, Truhen [Art, Startwert], Splitter */
  Ge.cleanBag = (x) => {
    x = x && typeof x === 'object' ? x : {}; const o = { v: 1, sc: int(x.sc, 0, 1e6), n: 1, list: [], eq: {}, box: [] }, seen = new Set();
    (Array.isArray(x.list) ? x.list : []).slice(0, Ge.CAP + 2).forEach((g) => { const c = Ge.clean(g); if (c && !seen.has(c.n)) { seen.add(c.n); o.list.push(c); } });
    o.n = Math.max(int(x.n, 1, 1e9), ...o.list.map((g) => g.n + 1));
    Object.keys(CMDS).forEach((c) => { const e = x.eq && Array.isArray(x.eq[c]) ? x.eq[c] : []; const L = [0, 1, 2].map((s) => (o.list.some((g) => g.n === e[s] && g.s === s) ? e[s] : 0)); if (L.some(Boolean)) o.eq[c] = L; });
    (Array.isArray(x.box) ? x.box : []).slice(0, 200).forEach((b) => { if (Array.isArray(b)) o.box.push([int(b[0], 0, 3), int(b[1], 1, 4294967295)]); });
    return o;
  };
  Ge.worn = (bag, cmd) => (bag.eq[cmd] || []).map((n) => bag.list.find((g) => g.n === n)).filter(Boolean);
  Ge.open = (bag, i) => {
    const b = bag.box[i]; if (!b) return null; const B = Ge.BOX[b[0]]; if (bag.list.length + B.n > Ge.CAP) return 'voll';
    const r = AB.mkRng(b[1]), L = []; bag.box.splice(i, 1); for (let k = 0; k < B.n; k++) { const g = Ge.roll(r, AB.weighted(r, B.odds), bag.n++); L.push(g); bag.list.push(g); }
    bag.sc += B.sc; return { box: b[0], sc: B.sc, list: L };
  };
  /* Mustersatz für Messungen: q = Seltenheit, l = Stufe */
  Ge.sample = (seed, q, l) => { const r = AB.mkRng(seed), o = [null, null, null]; for (let i = 1; o.includes(null); i++) { const g = Ge.roll(r, q, i); if (!o[g.s]) { g.l = l; o[g.s] = g; } } return o; };
})(globalThis.AB);
