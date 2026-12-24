/* Ausrüstung für Kommandanten: Teile, Eigenschaften, Truhen. Ohne Anzeige, läuft auch in Node.
   Ein Teil ist { n: Nummer, s: Platz, b: Form, q: Seltenheit, l: Stufe, a: [[Eigenschaft, Wurf 0 bis 100]], e: Eigenart } */
(function (AB) {
  'use strict';
  const { CMDS, UNITS } = AB, Ge = (AB.Gear = {}), pc = (x) => String(Math.round(x * 10) / 10).replace('.', ',') + ' %';
  Ge.SLOTS = [
    { id: 'waffe', name: 'Waffe', icon: 'sword', base: ['Klinge', 'Axt', 'Hammer', 'Speer', 'Zepter'] },
    { id: 'ruest', name: 'Rüstung', icon: 'shield', base: ['Harnisch', 'Umhang', 'Helm', 'Schild', 'Panzerhandschuh'] },
    { id: 'talis', name: 'Talisman', icon: 'gem', base: ['Amulett', 'Ring', 'Kompass', 'Laterne', 'Glocke'] },
    { id: 'stiefel', name: 'Stiefel', icon: 'boot', base: ['Wanderstiefel', 'Sandalen', 'Turnschuhe', 'Eisenschuhe', 'Pantoffeln'] },
    { id: 'tier', name: 'Begleiter', icon: 'paw', base: ['Dachs', 'Eule', 'Kröte', 'Katze', 'Minidrache'] },
    { id: 'erbe', name: 'Erbstück', icon: 'crown', base: ['Erbstück'] },
  ];
  Ge.Q = [{ name: 'Gewöhnlich', col: '#a9b9d8' }, { name: 'Selten', col: '#6db8ff' }, { name: 'Episch', col: '#c98bff' }, { name: 'Legendär', col: '#ffc53a' }, { name: 'Einzigartig', col: '#ff7f6b' }];
  Ge.MAXL = 5; Ge.MAXW = 3; Ge.CAP = 150; const NS = Ge.SLOTS.length;
  const hero = (us, p) => us.filter((u) => u.id === CMDS[p.cmd].lead).sort((a, b) => b.star - a.star)[0];
  const h = (f) => (v) => ({ fx: (S, T, us, p) => { const u = hero(us, p); if (u) f(u, v, S, us, p); } }), team = (f) => (v) => ({ fx: (S, T, us) => us.forEach((u) => f(u, v, S)) }), beat = (S, u, sec, f) => S.every(sec, () => u.alive && !S.over && f());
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
    tempo: A(3, 'des Windes', [5, 12], (v) => '{H} greift ' + pc(v) + ' schneller an', h((u, v) => (u.asP += v / 100))),
    zaeh: A(3, 'der dicken Sohle', [5, 12], (v) => '{H} erleidet in den ersten 8 Sekunden ' + pc(v) + ' weniger Schaden', h((u, v, S) => S.buff(u, { dr: v / 100 }, 8))),
    stand: A(3, 'des festen Stands', [4, 10], (v) => '{H} hat ' + Math.round(v) + ' mehr Rüstung und Magieresistenz', h((u, v) => { u.arm += Math.round(v); u.mr += Math.round(v); })),
    spurt: A(3, 'des Frühstarts', [3, 7], (v) => 'Dein Team greift in den ersten 5 Sekunden ' + pc(v) + ' schneller an', team((u, v, S) => S.buff(u, { asP: v / 100 }, 5))),
    umweg: A(3, 'des Umwegs', [1, 2.4], (v) => 'Niederlagen kosten dich ' + v + ' Leben weniger', (v) => ({ soften: v }), 1),
    biss: A(4, 'mit Biss', [25, 60], (v) => 'Beißt alle 3 Sekunden das Ziel von {H} für ' + Math.round(v) + ' % Angriffsschaden', h((u, v, S) => beat(S, u, 3, () => { const t = u.target; if (t && t.alive) { S.slash(t, '#ffd98a'); S.dmg(u, t, S.ad(u) * v / 100, 'p'); } }))),
    kuscheln: A(4, 'zum Kuscheln', [5, 11], (v) => 'Einheiten direkt neben {H} erleiden ' + pc(v) + ' weniger Schaden', h((u, v, S) => S.after(0.05, () => S.around(u, 1).forEach((e) => (e.dr += v / 100))))),
    spuer: A(4, 'mit Spürnase', [2, 4.5], (v) => 'Dein Team hat ' + pc(v) + ' mehr kritische Trefferchance', team((u, v) => (u.crit += v / 100))),
    apport: A(4, 'der Schatzsuche', [1, 2.6], (v) => 'Bringt zu Beginn jedes Akts ' + v + ' Gold', (v) => ({ act: v }), 1),
    leck: A(4, 'mit rauer Zunge', [8, 18], (v) => 'Leckt {H} unter 40 % Leben einmal gesund: ' + pc(v) + ' Heilung', h((u, v, S) => S.low(u, 0.4, () => S.healRaw(u, u, u.hpMax * v / 100)))),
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
    sprung: E(3, 'des Überfalls', [35, 50], (v) => '{H} springt zu Beginn hinter den entferntesten Feind und verursacht 6 Sekunden lang ' + v + ' % mehr Schaden.', h((u, v, S) => S.after(0.12, () => { const e = S.far(u); if (e) { S.blink(u, e.cell); S.buff(u, { amp: v / 100 }, 6); } }))),
    eisspur: E(3, 'der Eisspur', [20, 30], (v) => 'Feinde neben {H} rutschen aus und greifen ' + v + ' % langsamer an.', h((u, v, S) => S.on(u, 'tick', (s, x) => s.zone(x, x.cell, 1).forEach((e) => s.chill(e, v / 100, 0.8))))),
    tanz: E(3, 'des Tänzers', [0.6, 1], (v) => 'Nach jeder Fähigkeit tänzelt {H} davon und ist ' + String(v).replace('.', ',') + ' Sekunden lang nicht zu treffen.', h((u, v, S) => S.on(u, 'cast', (s, x) => s.hide(x, v)))),
    stampf: E(3, 'des Stampfers', [0.7, 1.1], (v) => 'Alle 6 Sekunden stampft {H} auf und betäubt alle Feinde daneben ' + String(v).replace('.', ',') + ' Sekunden lang.', h((u, v, S) => beat(S, u, 6, () => { S.ring(u.cell, 1, '#d8b070', 1); S.zone(u, u.cell, 1).forEach((e) => S.stun(e, v)); }))),
    flucht: E(3, 'der geordneten Flucht', [22, 32], (v) => 'Unter 30 % Leben rennt {H} einmal ans andere Ende des Feldes und heilt ' + v + ' % Leben.', h((u, v, S) => S.low(u, 0.3, () => { const L = S.enemies(u); let b = u.cell, m = -1; S.occ.forEach((o, c) => { if (o) return; const d = Math.min(...L.map((e) => AB.DIST[c][e.cell])); if (d > m) { m = d; b = c; } }); S.blink(u, b); S.healRaw(u, u, u.hpMax * v / 100); }))),
    dieb: E(4, 'mit klebrigen Pfoten', [30, 45], (v) => 'Nach einem Sieg bringt dir dein Begleiter mit ' + v + ' % Chance 1 Gold.', (v) => ({ won: (K, G, p) => { if (AB.rnd(G.rng) < v / 100) K.gold(p, 1); } })),
    laut: E(4, 'mit schlechter Laune', [20, 30], (v) => 'Schreit alle 7 Sekunden so laut, dass zwei Feinde ' + v + ' Mana verlieren.', h((u, v, S) => beat(S, u, 7, () => { S.ring(u.cell, 3, '#c9b0ff'); [S.rand(u), S.rand(u)].forEach((e) => e && (e.mana = Math.max(0, e.mana - v))); }))),
    echo: E(4, 'mit Sprachtalent', [4, 3], (v) => 'Plappert jede ' + v + '. Fähigkeit von {H} nach und löst sie sofort noch einmal aus.', h((u, v, S) => { let n = 0; S.on(u, 'cast', (s, x, g) => { if (++n % v === 0 && g && x.alive) s.after(0.4, () => x.alive && s.enemies(x).length && x.d.cast(s, x, g.alive ? g : s.near(x, 1)[0] || g, x.d.v.map((q) => q[x.star - 1]))); }); })),
    blitz: E(4, 'unter Strom', [35, 50], (v) => 'Entlädt sich alle 5 Sekunden auf drei Feinde: je ' + v + ' % Angriffsschaden als Magieschaden.', h((u, v, S) => beat(S, u, 5, () => { const t = S.near(u, 1)[0]; if (t) S.chain(u, t, 3, '#ffe65a').forEach((e) => S.dmg(u, e, S.ad(u) * v / 100, 'm')); }))),
    glueck: E(4, 'mit Glückspfote', [20, 30], (v) => 'Jede Runde ist dein erster neuer Laden mit ' + v + ' % Chance kostenlos.', (v) => ({ turn: (K, G, p) => { if (AB.rnd(G.rng) < v / 100) p.free++; } })),
  };
  /* Erbstücke: gehören einem Kommandanten und tun, was sie wollen. Text und Wirkung hängen an der Erweckung w (0 bis 3), w = 0 ist das unerweckte Stück */
  const U = (cmd, name, d, m) => ({ cmd, name, d, m }), hu = (f) => (w) => h(f)(w), W = (...v) => (w) => v[w || 0], T1 = (v) => String(v).replace('.', ',');
  /* Beschworene Helfer erweckter Stücke sind kräftiger */
  const kraft = (S, s, k) => { if (s && k > 0) { S.addHp(s, s.hpMax * k); s.amp += k; } return s; }, mehr = (k, wer) => (k ? ' ' + wer + ' ' + Math.round(k * 100) + ' % mehr Leben und Schaden.' : '');
  const V = {
    kap: [W(7, 8, 9, 10), W(5, 6, 7, 8)], her: W(0, 0.3, 0.6, 1), tau: [W(25, 28, 31, 35), W(0, 8, 14, 20)], tro: [W(45, 50, 55, 60), W(15, 12, 9, 5)], dic: [W(1.2, 1.5, 1.8, 2.1), W(4, 4.5, 5, 5.5)],
    kan: W(6, 7, 8, 9.5), spa: W(9, 10, 11, 12), feh: W(1, 1.2, 1.4, 1.7), lau: [W(10, 12, 14, 16), W(2, 2.5, 3, 4)], rie: [W(25, 30, 35, 42), W(12, 14, 17, 20)], pic: [W(2.5, 2.8, 3.1, 3.5), W(15, 19, 23, 28)],
    kno: [W(35, 42, 50, 58), W(1, 1, 1, 2)], toa: W(11, 13, 15, 18), wah: [W(25, 20, 15, 10), W(2, 2.3, 2.6, 3), W(2, 2, 2, 3)], sch: W(2, 3, 4, 5), fed: [W(6, 7, 8, 9), W(35, 42, 50, 60)], kon: [W(25, 29, 33, 38), W(55, 62, 70, 78)],
    ei: W(0, 0.25, 0.5, 0.8), zwi: [W(15, 18, 21, 25), W(0, 0.1, 0.2, 0.35)], bet: [W(45, 52, 60, 70), W(4, 4, 5, 6)], ter: W(14, 16, 18, 21), rue: W(0, 6, 10, 15), kra: W(9, 8, 7, 6),
  }, ZAHL = ['', 'einen', 'zwei', 'drei', 'vier', 'fünf', 'sechs'];
  Ge.UNI = {
    kappenturm: U('sam', 'Turm aus Kappen', (w) => 'Bei jedem Cap-Wurf setzt Sam eine weitere Kappe auf: ' + V.kap[0](w) + ' % mehr Schaden und ' + V.kap[1](w) + ' % mehr Leben bis zum Kampfende, bis zu 10 Kappen.', hu((u, w, S) => { let n = 0; S.on(u, 'cast', () => { if (n++ < 10) { u.amp += V.kap[0](w) / 100; S.addHp(u, u.hpMax * V.kap[1](w) / 100); if (n > 3) u.big = 1; } }); })),
    herrenlos: U('sam', 'Kappe mit eigenem Willen', (w) => 'Fällt Sam, kämpft seine Kappe allein weiter. Sie ist ' + ['beleidigt und stark.', 'sehr beleidigt', 'zutiefst gekränkt', 'außer sich vor Wut'][w] + (w ? ' und hat ' + Math.round(V.her(w) * 100) + ' % mehr Leben und Schaden.' : ''), hu((u, w, S) => S.on(u, 'death', (s, x) => { s.after(0.1, () => kraft(s, s.summon(x, 'kappe', x.cell), V.her(w))); return false; }))),
    tausch: U('sam', 'Verkehrt herum getragen', (w) => 'Unter ' + V.tau[0](w) + ' % Leben dreht Sam einmal die Kappe um und tauscht seinen Lebensanteil mit dem gesündesten Feind.' + (w ? ' Danach schützt ihn ein Schild von ' + V.tau[1](w) + ' % seines Lebens.' : ''), hu((u, w, S) => S.low(u, V.tau[0](w) / 100, () => { let b = null; S.enemies(u).forEach((e) => { if (!b || e.hp / e.hpMax > b.hp / b.hpMax) b = e; }); if (!b || u.hp <= 0) return; if (w) S.shieldRaw(u, u.hpMax * V.tau[1](w) / 100, 6); const a = u.hp / u.hpMax, c = b.hp / b.hpMax; if (c <= a) return; u.hp = u.hpMax * c; b.hp = Math.max(1, b.hpMax * Math.max(a, b.d.pve ? c * 0.85 : 0)); S.beam(u, b, '#ff5a4a'); S.ring(u.cell, 1, '#fff4e0', 1); }))),
    trommel: U('brannt', 'Trommel mit Eigenleben', (w) => 'Trommelt alle 5 Sekunden von selbst. Alle auf dem Feld greifen 3 Sekunden lang schneller an: dein Team ' + V.tro[0](w) + ' %, die Feinde leider auch ' + V.tro[1](w) + ' %.', hu((u, w, S) => beat(S, u, 5, () => { S.wave(u.team, '#ff8a3c', 1); S.allies(u).forEach((e) => S.buff(e, { asP: V.tro[0](w) / 100 }, 3)); S.enemies(u).forEach((e) => S.buff(e, { asP: V.tro[1](w) / 100 }, 3)); }))),
    dickkopf: U('brannt', 'Helm des Dickschädels', (w) => 'Brannt springt zu Beginn mit dem Kopf voran in die dichteste Feindgruppe, betäubt sie ' + T1(V.dic[0](w)) + ' Sekunden lang und zieht ' + (w ? T1(V.dic[1](w)) + ' Sekunden lang ' : '') + 'alle Angriffe auf sich.', hu((u, w, S) => { S.after(0.15, () => { S.blink(u, S.dense(u, 1)); S.ring(u.cell, 1, '#ff8a3c', 1); S.taunt(u, 2, V.dic[1](w)); S.zone(u, u.cell, 1).forEach((e) => S.stun(e, V.dic[0](w))); }); })),
    kanone: U('aurelia', 'Kanone für Kleingeld', (w) => 'Schießt alle 4 Sekunden mit deinem Ersparten auf einen zufälligen Feind: 30 Magieschaden und ' + T1(V.kan(w)) + ' mehr je Gold, das du besitzt, bis 50 Gold. Das Geld kommt zurück.', hu((u, w, S, us, p) => beat(S, u, 4, () => { const e = S.rand(u); if (e) S.bolt(u, e, '#ffd65a', () => S.dmg(u, e, 30 + V.kan(w) * Math.min(50, p.gold), 'm')); }))),
    sparschwein: U('aurelia', 'Sparschwein mit Zähnen', (w) => 'Frisst jede Runde 1 Gold. In jeder 4. Runde rülpst es ' + V.spa(w) + ' Gold wieder aus.', (w) => ({ turn: (K, G, p) => { p.schwein = (p.schwein || 0) + 1; if (p.schwein % 4 === 0) { K.gold(p, V.spa(w)); K.note(p, 'Dein Sparschwein rülpst ' + V.spa(w) + ' Gold aus.'); } else if (p.gold > 0) K.gold(p, -1); } })),
    fehlrune: U('orin', 'Falsch übersetzte Rune', (w) => 'Jede Fähigkeit von Orin löst zusätzlich etwas Unerwartetes aus: Feuerregen, Eiszeit, Schutzkuppel oder einen verwirrten Sterngeist.' + (w ? ' Alles davon wirkt ' + Math.round(V.feh(w) * 100 - 100) + ' % stärker.' : ''), hu((u, w, S) => S.on(u, 'cast', (s, x) => { const k = Math.floor(s.r() * 4), f = V.feh(w); if (k === 0) { const c = s.dense(x, 1); s.ring(c, 1, '#ff7a1e', 1); s.zone(x, c, 1).forEach((e) => s.dmg(x, e, e.hpMax * 0.08 * f, 'm')); } else if (k === 1) { s.wave(x.team, '#8fe8ff'); s.enemies(x).forEach((e) => s.chill(e, 0.35 * f, 3)); } else if (k === 2) s.allies(x).forEach((e) => s.shieldRaw(e, e.hpMax * 0.1 * f, 5)); else kraft(s, s.summon(x, 'sterngeist', x.cell), f - 1); }))),
    lauscher: U('orin', 'Buch, das mitschreibt', (w) => 'Setzt ein Feind eine Fähigkeit ein, schreibt das Buch mit: Orin erhält ' + V.lau[0](w) + ' Mana und ' + T1(V.lau[1](w)) + ' Fähigkeitsstärke bis zum Kampfende.', hu((u, w, S) => S.enemies(u).forEach((e) => S.on(e, 'cast', () => { if (u.alive) { S.mana(u, V.lau[0](w)); u.ap += V.lau[1](w); } })))),
    riesensamen: U('sylva', 'Samen des Größenwahns', (w) => 'Jede Fähigkeit von Sylva lässt einen zufälligen Verbündeten riesig werden: ' + V.rie[0](w) + ' % mehr Leben und ' + V.rie[1](w) + ' % mehr Schaden.', hu((u, w, S) => S.on(u, 'cast', (s, x) => { const L = s.allies(x).filter((e) => !e.big), e = L[Math.floor(s.r() * L.length)]; if (e) { e.big = 1; s.addHp(e, e.hpMax * V.rie[0](w) / 100); e.amp += V.rie[1](w) / 100; s.ring(e.cell, 1, '#b8f08a'); } }))),
    picknick: U('sylva', 'Picknickdecke', (w) => 'Wer neben Sylva startet, hat erst einmal Pause: ' + T1(V.pic[0](w)) + ' Sekunden lang nicht zu treffen, danach ' + V.pic[1](w) + ' % mehr Angriffstempo.', hu((u, w, S) => S.after(0.05, () => S.around(u, 1).forEach((e) => { S.hide(e, V.pic[0](w)); e.asP += V.pic[1](w) / 100; })))),
    knopf: U('tikka', 'Roter Knopf, nicht drücken', (w) => 'Deine Drohnen und anderen Helfer explodieren, wenn sie fallen: ' + V.kno[0](w) + ' % ihres Lebens als Magieschaden im Umkreis von 1 Feld. Tikka startet mit ' + (V.kno[1](w) > 1 ? 'zwei Drohnen.' : 'einer Drohne.'), hu((u, w, S) => { const T = u.team; S.after(0.05, () => { for (let i = 0; i < V.kno[1](w); i++) S.summon(u, 'drohne', u.cell); }); S.anyDeath.push((s, t) => { if (t.team !== T || !t.token) return; s.ring(t.cell, 1, '#ff7a3a', 1); s.zone(t, t.cell, 1).forEach((e) => s.dmg(u, e, t.hpMax * V.kno[0](w) / 100, 'm')); }); })),
    toaster: U('tikka', 'Toaster der Vorsehung', (w) => 'Wirft jede Runde mit ' + V.toa(w) + ' % Chance ein Bauteil aus, leicht angebrannt.', (w) => ({ turn: (K, G, p) => { if (AB.rnd(G.rng) < V.toa(w) / 100) { K.comps(G, p, 1); K.note(p, 'Pling! Dein Toaster wirft ein Bauteil aus.'); } } })),
    wahnwuerfel: U('nyx', 'Würfel des Wahnsinns', (w) => 'Würfelt vor jedem Kampf. Bei 1 verliert Nyx ' + V.wah[0](w) + ' % ihres Lebens. Bei 2 bis 5 verursacht dein Team je Auge ' + T1(V.wah[1](w)) + ' % mehr Schaden. Bei 6 kommen ' + ZAHL[V.wah[2](w)] + ' Schattenklone.', (w) => ({ fx: (S, T, us, p) => { const u = hero(us, p); if (!u) return; const k = 1 + Math.floor(S.r() * 6); if (k === 1) { u.hpMax *= 1 - V.wah[0](w) / 100; u.hp = u.hpMax; } else if (k < 6) us.forEach((e) => (e.amp += V.wah[1](w) / 100 * k)); else S.after(0.05, () => { for (let i = 0; i < V.wah[2](w); i++) S.summon(u, 'klon', u.cell); }); } })),
    schattendieb: U('nyx', 'Handschuhe für fremde Schatten', (w) => 'Die ersten ' + ZAHL[V.sch(w)] + ' Feinde, die Nyx tötet, lassen ihren Schatten zurück. Er kämpft ab sofort für dich.', hu((u, w, S) => { let n = V.sch(w); S.on(u, 'kill', (s, x, t) => { if (t.token || n-- <= 0) return; s.summon(x, 'klon', t.cell); }); })),
    fehde: U('voss', 'Handschuh ins Gesicht', (w) => 'Voss ohrfeigt zu Beginn den Feind mit dem meisten Leben. Der greift ' + V.fed[0](w) + ' Sekunden lang nur noch Voss an und erleidet von ihm ' + V.fed[1](w) + ' % mehr Schaden.', hu((u, w, S) => S.after(0.1, () => { let b = null; S.enemies(u).forEach((e) => { if (!b || e.hpMax > b.hpMax) b = e; }); if (!b) return; b.tauntT = S.t + V.fed[0](w); b.tauntBy = u; S.beam(u, b, '#ff8fb0'); S.on(u, 'amp', (s, x, t) => (t === b ? V.fed[1](w) / 100 : 0)); }))),
    konter: U('voss', 'Rapier mit Widerworten', (w) => 'Das Rapier antwortet auf Treffer: Mit ' + V.kon[0](w) + ' % Chance sticht Voss sofort für ' + V.kon[1](w) + ' % Angriffsschaden zurück.', hu((u, w, S) => S.on(u, 'hurt', (s, x, a, d, o) => { if (a && a.team !== x.team && a.alive && x.alive && !(o && (o.dot || o.kon)) && s.r() < V.kon[0](w) / 100) { s.slash(a, '#ff8fb0'); s.dmg(x, a, s.ad(x) * V.kon[1](w) / 100, 'p', { kon: 1 }); } }))),
    ei: U('kaela', 'Überraschungsei', (w) => 'Vor jedem Kampf schlüpft etwas anderes: Jungdrache, Baumhirte, Tentakel, Drohne, Skelett oder ein verschlafener Geisterwächter.' + mehr(V.ei(w), 'Was schlüpft, hat'), hu((u, w, S) => S.after(0.05, () => kraft(S, S.summon(u, ['jungdrache', 'baumhirte', 'tentakel', 'drohne', 'skelett', 'waechter'][Math.floor(S.r() * 6)], u.cell), V.ei(w))))),
    zwillinge: U('kaela', 'Pfeife, die Drachen verstehen', (w) => 'Jeder Brutruf lockt einen zweiten Jungdrachen an. Solange einer von ihnen lebt, erleidet Kaela ' + V.zwi[0](w) + ' % weniger Schaden.' + mehr(V.zwi[1](w), 'Der zweite Drache hat'), hu((u, w, S) => { S.on(u, 'cast', (s, x) => kraft(s, s.summon(x, 'jungdrache', x.cell), V.zwi[1](w))); S.on(u, 'guard', (s, x) => (s.units.some((e) => e.alive && e.team === x.team && e.id === 'jungdrache') ? V.zwi[0](w) / 100 : 0)); })),
    betriebsrat: U('morrgat', 'Betriebsrat der Toten', (w) => 'Gefallene Feinde wechseln mit ' + V.bet[0](w) + ' % Chance die Seite und arbeiten als Skelett für dich weiter, höchstens ' + ZAHL[V.bet[1](w)] + ' je Kampf.', hu((u, w, S) => { let n = V.bet[1](w); const T = u.team; S.anyDeath.push((s, t) => { if (t.team !== T && !t.token && n > 0 && s.r() < V.bet[0](w) / 100) { n--; s.summon(u, 'skelett', t.cell); } }); })),
    termin: U('morrgat', 'Verschobener Termin', (w) => 'Morrgat hat gerade keine Zeit zu sterben. In den ersten ' + V.ter(w) + ' Sekunden fällt er nie unter 1 Leben.', hu((u, w, S) => S.on(u, 'death', (s, x) => { if (s.t >= V.ter(w)) return false; x.hp = 1; return true; }))),
    rueckspul: U('maris', 'Muschel zum Zurückspulen', (w) => 'Nach 10 Sekunden Kampf spult die Muschel zurück: Wer aus deinem Team noch steht, hat wieder so viel Leben wie nach 4 Sekunden' + (w ? ' und bekommt einen Schild von ' + V.rue(w) + ' % seines Lebens.' : '.'), (w) => ({ fx: (S, T, us, p) => { if (!hero(us, p)) return; S.after(4, () => us.forEach((e) => (e.merk = e.alive ? e.hp : 0))); S.after(10, () => { S.wave(T, '#6fe8e0'); us.forEach((e) => { if (!e.alive) return; if (e.merk > e.hp) e.hp = e.merk; if (w) S.shieldRaw(e, e.hpMax * V.rue(w) / 100, 6); }); }); } })),
    krake: U('maris', 'Krake im Wasserglas', (w) => 'Alle ' + V.kra(w) + ' Sekunden greift ein Tentakel aus dem Glas, mitten zwischen die Feinde.', hu((u, w, S) => beat(S, u, V.kra(w), () => { const e = S.rand(u); if (e) S.summon(u, 'tentakel', e.cell); }))),
  };
  Ge.fits = (k, s) => (s === 5 ? ['wucht', 'hast', 'praez', 'durst', 'macht', 'leben', 'eisen', 'bann', 'heil'].includes(k) : Ge.AFF[k].s === s);
  Ge.BOXCOL = ['#c08a50', '#b9c6d6', '#ffc53a', '#ff6a55', '#ff7f6b'];
  /* Wer schon vor der Ausrüstung gespielt hat, bekommt Truhen für seine Kronen */
  Ge.welcome = (M) => { if (!M.games) return {}; let n = 0; Object.values(M.cm || {}).forEach((c) => (n += (c.k == null ? -1 : c.k) + 1)); const box = [[1, 11]]; for (let i = 0; i < Math.min(5, n); i++) box.push([2, 100 + i * 7919 + (M.xp || 0)]); return { box }; };
  const own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), int = (x, a, b) => Math.min(b, Math.max(a, Math.floor(+x) || 0));
  /* Gespeicherte oder fremde Teile prüfen */
  Ge.clean = (g) => {
    if (!g || typeof g !== 'object') return null; const s = int(g.s, 0, NS - 1), q = s === 5 ? 4 : int(g.q, 0, 3), a = []; if (s === 5 && !own(Ge.UNI, g.u)) return null;
    (Array.isArray(g.a) ? g.a : []).forEach((x) => { if (Array.isArray(x) && own(Ge.AFF, x[0]) && Ge.fits(x[0], s) && a.length < COUNT[q] && !a.some((y) => y[0] === x[0])) a.push([x[0], int(x[1], 0, 100)]); });
    if (!a.length) return null; const o = { n: int(g.n, 1, 1e9), s, b: int(g.b, 0, 4), q, l: int(g.l, 0, Ge.MAXL), a }; if (s === 5) { o.u = g.u; const w = int(g.w, 0, Ge.MAXW); if (w) o.w = w; } else if (q > 1 && own(Ge.OWN, g.e) && Ge.OWN[g.e].s === s) o.e = g.e; if (s !== 5 && own(CMDS, g.c)) o.c = g.c; { const r = int(g.r, 0, 999); if (r) o.r = r; } if (g.neu) o.neu = 1; return o;
  };
  const COUNT = [1, 2, 2, 3, 2];
  Ge.val = (g, i, l) => { const [id, w] = g.a[i], x = Ge.AFF[id], v = (x.r[0] + (x.r[1] - x.r[0]) * w / 100) * (1 + 0.1 * (l == null ? g.l : l)); return x.int ? Math.floor(v) : Math.round(v * 10) / 10; };
  Ge.name = (g) => g.u ? Ge.UNI[g.u].name : Ge.SLOTS[g.s].base[g.b] + (g.e ? ' ' + Ge.OWN[g.e].name : g.q ? ' ' + Ge.AFF[g.a[0][0]].of : '');
  Ge.lines = (g, cmd, l) => g.a.map((_, i) => Ge.AFF[g.a[i][0]].d(Ge.val(g, i, l)).replace(/\{H\}/g, UNITS[CMDS[cmd].lead].name));
  Ge.ownText = (g, cmd) => (g.u ? Ge.UNI[g.u].d(g.w || 0) : g.e ? Ge.OWN[g.e].d(Ge.OWN[g.e].v[g.q - 2]).replace(/\{H\}/g, UNITS[CMDS[cmd].lead].name) : '');
  /* Wirkung der angelegten Teile, im gleichen Format wie Talente */
  const cache = new WeakMap();
  Ge.mods = (L) => { let m = cache.get(L); if (!m) { m = []; L.forEach((g) => { g.a.forEach(([id], i) => m.push([Ge.AFF[id].m(Ge.val(g, i)), 1])); if (g.e) m.push([Ge.OWN[g.e].m(Ge.OWN[g.e].v[g.q - 2]), 1]); if (g.u) m.push([Ge.UNI[g.u].m(g.w || 0), 1]); }); cache.set(L, m); } return m; };

  /* ───────── Truhen: nur durch Spielen, der Lohn der Partie bestimmt die Art ───────── */
  Ge.BOX = [
    { name: 'Holztruhe', from: 12, odds: [80, 19, 1, 0, 0], n: 1, sc: 3 },
    { name: 'Eisentruhe', from: 45, odds: [54, 39.5, 6, 0, 0.5], n: 1, sc: 7 },
    { name: 'Goldtruhe', from: 95, odds: [25, 54, 19, 0.3, 1.7], n: 2, sc: 14 },
    { name: 'Kronentruhe', from: 170, odds: [7, 54.4, 35, 1, 2.6], n: 2, sc: 28 },
    { name: 'Erbtruhe', from: Infinity, odds: [0, 0, 0, 0, 1], n: 1, sc: 10 },
  ];
  /* Grundlohn je Platz, Chance je Fundstück und je Truhe, dazu die Regel für die Erbtruhe: die Anzeige im Spiel liest genau diese Werte */
  Ge.PLACE = [0, 100, 72, 56, 44, 30, 20, 12, 0]; /* letzter Platz: gar kein Lohn */
  /* Glück: vervielfacht die Chance auf Legendäres und Erbstücke. Schwere Grade, Kronenlast und Sonderregeln erhöhen es, damit sich das Schwerste am meisten lohnt */
  Ge.luck = (diff, muts, asc) => (AB.DIFFS[diff].luck + 0.2 * (asc || 0)) * (1 + 0.5 * (muts || []).reduce((s, m) => s + (AB.MUTS[m].pay || 0), 0));
  Ge.weights = (t, L) => { const o = Ge.BOX[t].odds; if (t === 4) return o; const a = Math.min(45, o[3] * L), b = Math.min(45, o[4] * L), k = (100 - a - b) / (o[0] + o[1] + o[2]); return [o[0] * k, o[1] * k, o[2] * k, a, b]; };
  Ge.odds = (t, q, L) => (t === 4 ? (q === 4 ? 1 : 0) : Ge.weights(t, L == null ? 1 : L)[q] / 100);
  Ge.chance = (t, q, L) => 1 - Math.pow(1 - Ge.odds(t, q, L), Ge.BOX[t].n);
  Ge.heir = (cm, cmd, diff) => { const k = (id) => (cm[id] && cm[id].k != null ? cm[id].k : -1); return diff >= 1 && diff > k(cmd) && (diff === 4 || !Object.keys(cm).some((id) => k(id) >= 1)); };
  Ge.boxFor = (gain) => { let t = -1; Ge.BOX.forEach((b, i) => { if (gain >= b.from) t = i; }); return t; };
  Ge.TWIN = 0.2;
  Ge.roll = (r, q, n, cmd, have) => {
    if (q === 4) {
      /* have = Erbstücke im Lager. Fehlende kommen bevorzugt, ab und zu aber ein Doppeltes, das sich noch zum Erwecken lohnt */
      const H = {}; (have || []).forEach((x) => x.u && (H[x.u] = (H[x.u] || 0) + (x.w || 0) + 1));
      const safe = cmd && cmd[0] === '!', K = Object.keys(Ge.UNI), M = cmd && (AB.rnd(r) < 0.6 || safe) ? K.filter((k) => Ge.UNI[k].cmd === cmd.replace('!', '')) : K, all = K.filter((k) => !H[k]), mm = M.filter((k) => !H[k]), dup = K.filter((k) => H[k] && H[k] <= Ge.MAXW), dm = dup.filter((k) => M.includes(k));
      const miss = mm.length ? mm : safe && dm.length ? dm : all, u = AB.pick(r, miss.length && (safe || !dup.length || AB.rnd(r) >= Ge.TWIN) ? miss : dm.length ? dm : dup.length ? dup : M), L = AB.sample(r, Object.keys(Ge.AFF).filter((k) => Ge.fits(k, 5)), 2);
      return { n, s: 5, b: 0, q: 4, l: 0, a: L.map((k) => [k, 40 + AB.rint(r, 61)]), u, neu: 1 };
    }
    const s = AB.rint(r, 5), L = AB.sample(r, Object.keys(Ge.AFF).filter((k) => Ge.AFF[k].s === s), COUNT[q]), g = { n, s, b: AB.rint(r, 5), q, l: 0, a: L.map((k) => [k, q * 20 + AB.rint(r, q === 3 ? 41 : 51)]) };
    if (q > 1) g.e = AB.pick(r, Object.keys(Ge.OWN).filter((k) => Ge.OWN[k].s === s)); g.neu = 1; return g;
  };
  Ge.SALV = [4, 10, 30, 80, 90]; const COST = [6, 10, 16, 24, 36], CM = [1, 1.5, 2.2, 3, 3];
  Ge.cost = (g) => (g.l >= Ge.MAXL ? 0 : Math.round(COST[g.l] * CM[g.q]));
  Ge.salvage = (g) => { let s = Ge.SALV[g.q] * (1 + (g.w || 0)); for (let i = 0; i < g.l; i++) s += Math.round(COST[i] * CM[g.q] / 2); return s; };
  /* ───────── Umschmieden: eine Zusatzeigenschaft neu auswürfeln. Art und Wert sind neu, die Spanne entspricht der Seltenheit, jeder Versuch am selben Teil (g.r) kostet mehr ───────── */
  Ge.FORGE = [6, 10, 16, 24, 32];
  /* bo = Boni des Dorfs (Ausbau.wirkt). Der Aufschlag je Versuch sinkt mit dem Hammerturm, mit der Schmelzrinne ist der erste Versuch nach einer Partie (bag.halb) halb so teuer */
  Ge.reforgeCost = (g, bo, bag) => Math.round(Ge.FORGE[g.q] * (1 + (bo && bo.stufe > 2 ? Ge.MEHR[1] : Ge.MEHR[0]) * (g.r || 0)) * (bo && bo.stufe > 3 && bag && bag.halb ? 0.5 : 1)); Ge.MEHR = [0.5, 0.4]; Ge.MIND = 10;
  /* Zweite Esse: den alten Wert zurückholen kostet noch einmal den Preis des Versuchs */
  Ge.ZURUECK = 1; Ge.zurueck = (bag, g, i, old, c) => { const p = Math.round(c * Ge.ZURUECK); if (!bag.list.includes(g) || !g.a[i] || bag.sc < p) return null; bag.sc -= p; g.a[i] = old; return p; };
  /* Bruchteile von Splittern gehen nicht verloren, sie sammeln sich in bag.rest */
  Ge.gut = (bag, x) => { const v = Math.round(((bag.rest || 0) + x) * 100) / 100, n = Math.floor(v); bag.rest = Math.round((v - n) * 100) / 100; bag.sc += n; return n; };
  Ge.span = (g) => (g.q === 4 ? [40, 100] : [g.q * 20, g.q * 20 + (g.q === 3 ? 40 : 50)]);
  Ge.reforge = (bag, g, i, r, bo) => {
    const c = Ge.reforgeCost(g, bo, bag), old = g.a[i]; if (!old || !bag.list.includes(g) || bag.sc < c) return null;
    const K = Object.keys(Ge.AFF).filter((k) => Ge.fits(k, g.s) && !g.a.some((x, j) => j !== i && x[0] === k)), [l0, hi] = Ge.span(g), lo = bo && bo.stufe > 4 ? l0 + Math.ceil((hi - l0) * Ge.MIND / 100) : l0, neu = [AB.pick(r, K), lo + AB.rint(r, hi - lo + 1)];
    bag.sc -= c; if (bo && bo.stufe > 3) delete bag.halb; if (bo && bo.schmied) Ge.gut(bag, c * bo.schmied / 100); g.r = (g.r || 0) + 1; g.a[i] = neu; return { old, neu, c };
  };
  /* ───────── Erwecken: ein doppeltes Erbstück verschmilzt mit dem ersten und verstärkt dessen Spezialeffekt ───────── */
  Ge.pair = (bag, g) => { if (!g || !g.u) return null; const L = bag.list.filter((x) => x.u === g.u).sort((a, b) => (b.w || 0) - (a.w || 0) || b.l - a.l || a.n - b.n); return L.length > 1 && (L[0].w || 0) < Ge.MAXW ? [L[0], L[L.length - 1]] : null; };
  /* Zusatzeigenschaften beider Stücke, gleiche mit dem besseren Wert, beste zuerst */
  Ge.choice = (a, b) => { const m = {}; a.a.concat(b.a).forEach(([k, v]) => { if (!(k in m) || m[k] < v) m[k] = v; }); return Object.entries(m).sort((x, y) => y[1] - x[1]); };
  Ge.awaken = (bag, g, keep) => {
    const P = Ge.pair(bag, g); if (!P) return null; const [a, b] = P, C = Ge.choice(a, b), L = [...new Set(keep || [])].map((k) => C.find((c) => c[0] === k)).filter(Boolean).slice(0, 2); C.forEach((c) => { if (L.length < 2 && !L.includes(c)) L.push(c); });
    const lo = a.l < b.l ? a.l : b.l; a.l = Math.max(a.l, b.l); for (let i = 0; i < lo; i++) bag.sc += Math.round(COST[i] * CM[4] / 2);
    a.a = L; if (b.r > (a.r || 0)) a.r = b.r; a.w = Math.min(Ge.MAXW, (a.w || 0) + (b.w || 0) + 1); delete a.neu; bag.list.splice(bag.list.indexOf(b), 1);
    Object.keys(bag.eq).forEach((k) => { bag.eq[k] = bag.eq[k].map((n) => (n === b.n ? (bag.eq[k].includes(a.n) ? 0 : a.n) : n)); }); return a;
  };
  /* Vorrat des Spielers: Teile, angelegte Nummern je Kommandant, Truhen [Art, Startwert], Splitter */
  Ge.cleanBag = (x) => {
    x = x && typeof x === 'object' ? x : {}; const o = { v: +x.v === 1 || +x.v === 2 ? +x.v : 3, sc: int(x.sc, 0, 1e6), n: 1, list: [], eq: {}, box: [] }, seen = new Set(); if (+x.rest > 0 && +x.rest < 1) o.rest = Math.round(x.rest * 100) / 100; if (x.halb) o.halb = 1;
    (Array.isArray(x.list) ? x.list : []).slice(0, Ge.CAP + 2).forEach((g) => { const c = Ge.clean(g); if (c && !seen.has(c.n)) { seen.add(c.n); o.list.push(c); } });
    o.n = Math.max(int(x.n, 1, 1e9), ...o.list.map((g) => g.n + 1));
    Object.keys(CMDS).forEach((c) => { const e = x.eq && Array.isArray(x.eq[c]) ? x.eq[c] : []; const L = Ge.SLOTS.map((_, s) => (o.list.some((g) => g.n === e[s] && g.s === s && Ge.may(g, c)) ? e[s] : 0)); if (L.some(Boolean)) o.eq[c] = L; });
    (Array.isArray(x.box) ? x.box : []).slice(0, 200).forEach((b) => { if (Array.isArray(b)) o.box.push([int(b[0], 0, 4), int(b[1], 1, 4294967295), ...(own(CMDS, b[2]) ? (b[3] > 0 ? [b[2], int(b[3], 1, 3000)] : [b[2]]) : [])]); });
    return o;
  };
  /* Seelenbindung: Erbstücke gehören von Geburt an ihrem Kommandanten, alles andere ab dem ersten Anlegen (g.c) */
  Ge.soul = (g) => (g.u ? Ge.UNI[g.u].cmd : g.c || null);
  Ge.may = (g, cmd) => !Ge.soul(g) || Ge.soul(g) === cmd;
  Ge.wear = (bag, cmd, g) => { if (!Ge.may(g, cmd)) return 0; const n = (bag.eq[cmd] || [0, 0, 0, 0, 0, 0]).slice(); n[g.s] = n[g.s] === g.n ? 0 : g.n; if (n.some(Boolean)) bag.eq[cmd] = n; else delete bag.eq[cmd]; if (!g.u) g.c = cmd; delete g.neu; return n[g.s]; };
  /* Angelegte Teile ohne Bindung gehen an den Kommandanten, mit dem am meisten gespielt wurde */
  Ge.bind = (bag, cm) => { const xp = (c) => (cm && cm[c] && +cm[c].xp) || 0; bag.list.forEach((g) => { const W = Object.keys(bag.eq).filter((c) => bag.eq[c].includes(g.n)).sort((a, b) => xp(b) - xp(a)); if (!g.u && W.length && !g.c) g.c = W[0]; }); Object.keys(bag.eq).forEach((c) => { bag.eq[c] = bag.eq[c].map((n) => { const g = bag.list.find((x) => x.n === n); return g && Ge.may(g, c) ? n : 0; }); if (!bag.eq[c].some(Boolean)) delete bag.eq[c]; }); return bag; };
  /* Lager aus der ersten Fassung: für jede Krone ab Krieger eine Erbtruhe nachreichen */
  Ge.migrate = (bag, M) => { if (bag.v > 2) return Ge.bind(bag, M.cm); const alt = bag.v; bag.v = 3; Ge.bind(bag, M.cm); if (alt === 1) Object.keys(CMDS).forEach((c, i) => { if (M.cm && M.cm[c] && M.cm[c].k >= 1) bag.box.push([4, 7001 + i * 101, c]); }); return bag; };
  Ge.worn = (bag, cmd) => (bag.eq[cmd] || []).map((n) => bag.list.find((g) => g.n === n)).filter(Boolean);
  Ge.open = (bag, i, bo) => {
    const b = bag.box[i]; if (!b) return null; const B = Ge.BOX[b[0]]; if (bag.list.length + B.n > Ge.CAP) return 'voll';
    const r = AB.mkRng(b[1]), L = []; bag.box.splice(i, 1); for (let k = 0; k < B.n; k++) { const g = Ge.roll(r, AB.weighted(r, Ge.weights(b[0], b[3] ? b[3] / 100 : 1)), bag.n++, b[2] && (b[0] === 4 ? '!' : '') + b[2], bag.list); L.push(g); bag.list.push(g); }
    const sc = B.sc + ((bo && bo.truhe) || 0); bag.sc += sc; return { box: b[0], sc, list: L };
  };
  /* Mustersatz für Messungen: q = Seltenheit, l = Stufe */
  Ge.sample = (seed, q, l, cmd, w) => { const r = AB.mkRng(seed), o = [null, null, null, null, null]; if (cmd) { o.push(Ge.roll(r, 4, 99, '!' + cmd)); o[5].l = l; if (w) o[5].w = w; } for (let i = 1; o.includes(null); i++) { const g = Ge.roll(r, q, i); if (!o[g.s]) { g.l = l; o[g.s] = g; } } return o; };
})(globalThis.AB);
