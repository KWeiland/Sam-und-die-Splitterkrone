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
  Ge.MAXL = 5; Ge.CAP = 90; const NS = Ge.SLOTS.length;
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
  /* Erbstücke: gehören einem Kommandanten und tun, was sie wollen */
  const U = (cmd, name, d, m) => ({ cmd, name, d, m }), hu = (f) => h(f)(0);
  Ge.UNI = {
    kappenturm: U('sam', 'Turm aus Kappen', 'Bei jedem Cap-Wurf setzt Sam eine weitere Kappe auf: 7 % mehr Schaden und 5 % mehr Leben bis zum Kampfende, bis zu 10 Kappen.', hu((u, v, S) => { let n = 0; S.on(u, 'cast', () => { if (n++ < 10) { u.amp += 0.07; S.addHp(u, u.hpMax * 0.05); if (n > 3) u.big = 1; } }); })),
    herrenlos: U('sam', 'Kappe mit eigenem Willen', 'Fällt Sam, kämpft seine Kappe allein weiter. Sie ist beleidigt und stark.', hu((u, v, S) => S.on(u, 'death', (s, x) => { s.after(0.1, () => s.summon(x, 'kappe', x.cell)); return false; }))),
    tausch: U('sam', 'Verkehrt herum getragen', 'Unter 25 % Leben dreht Sam einmal die Kappe um und tauscht seinen Lebensanteil mit dem gesündesten Feind.', hu((u, v, S) => S.low(u, 0.25, () => { let b = null; S.enemies(u).forEach((e) => { if (!b || e.hp / e.hpMax > b.hp / b.hpMax) b = e; }); if (!b || u.hp <= 0) return; const a = u.hp / u.hpMax, c = b.hp / b.hpMax; if (c <= a) return; u.hp = u.hpMax * c; b.hp = Math.max(1, b.hpMax * Math.max(a, b.d.pve ? c * 0.85 : 0)); S.beam(u, b, '#ff5a4a'); S.ring(u.cell, 1, '#fff4e0', 1); }))),
    trommel: U('brannt', 'Trommel mit Eigenleben', 'Trommelt alle 5 Sekunden von selbst. Alle auf dem Feld greifen 3 Sekunden lang schneller an: dein Team 45 %, die Feinde leider auch 15 %.', hu((u, v, S) => beat(S, u, 5, () => { S.wave(u.team, '#ff8a3c', 1); S.allies(u).forEach((e) => S.buff(e, { asP: 0.45 }, 3)); S.enemies(u).forEach((e) => S.buff(e, { asP: 0.15 }, 3)); }))),
    dickkopf: U('brannt', 'Helm des Dickschädels', 'Brannt springt zu Beginn mit dem Kopf voran in die dichteste Feindgruppe, betäubt sie 1,2 Sekunden lang und zieht alle Angriffe auf sich.', hu((u, v, S) => { S.after(0.15, () => { S.blink(u, S.dense(u, 1)); S.ring(u.cell, 1, '#ff8a3c', 1); S.taunt(u, 2, 4); S.zone(u, u.cell, 1).forEach((e) => S.stun(e, 1.2)); }); })),
    kanone: U('aurelia', 'Kanone für Kleingeld', 'Schießt alle 4 Sekunden mit deinem Ersparten auf einen zufälligen Feind. Je mehr Gold du besitzt, desto härter, bis 50 Gold. Das Geld kommt zurück.', hu((u, v, S, us, p) => beat(S, u, 4, () => { const e = S.rand(u); if (e) S.bolt(u, e, '#ffd65a', () => S.dmg(u, e, 30 + 6 * Math.min(50, p.gold), 'm')); }))),
    sparschwein: U('aurelia', 'Sparschwein mit Zähnen', 'Frisst jede Runde 1 Gold. In jeder 4. Runde rülpst es 9 Gold wieder aus.', { turn: (K, G, p) => { p.schwein = (p.schwein || 0) + 1; if (p.schwein % 4 === 0) { K.gold(p, 9); K.note(p, 'Dein Sparschwein rülpst 9 Gold aus.'); } else if (p.gold > 0) K.gold(p, -1); } }),
    fehlrune: U('orin', 'Falsch übersetzte Rune', 'Jede Fähigkeit von Orin löst zusätzlich etwas Unerwartetes aus: Feuerregen, Eiszeit, Schutzkuppel oder einen verwirrten Sterngeist.', hu((u, v, S) => S.on(u, 'cast', (s, x) => { const k = Math.floor(s.r() * 4); if (k === 0) { const c = s.dense(x, 1); s.ring(c, 1, '#ff7a1e', 1); s.zone(x, c, 1).forEach((e) => s.dmg(x, e, e.hpMax * 0.08, 'm')); } else if (k === 1) { s.wave(x.team, '#8fe8ff'); s.enemies(x).forEach((e) => s.chill(e, 0.35, 3)); } else if (k === 2) s.allies(x).forEach((e) => s.shieldRaw(e, e.hpMax * 0.1, 5)); else s.summon(x, 'sterngeist', x.cell); }))),
    lauscher: U('orin', 'Buch, das mitschreibt', 'Setzt ein Feind eine Fähigkeit ein, schreibt das Buch mit: Orin erhält 10 Mana und 2 Fähigkeitsstärke bis zum Kampfende.', hu((u, v, S) => S.enemies(u).forEach((e) => S.on(e, 'cast', () => { if (u.alive) { S.mana(u, 10); u.ap += 2; } })))),
    riesensamen: U('sylva', 'Samen des Größenwahns', 'Jede Fähigkeit von Sylva lässt einen zufälligen Verbündeten riesig werden: 25 % mehr Leben und 12 % mehr Schaden.', hu((u, v, S) => S.on(u, 'cast', (s, x) => { const L = s.allies(x).filter((e) => !e.big), e = L[Math.floor(s.r() * L.length)]; if (e) { e.big = 1; s.addHp(e, e.hpMax * 0.25); e.amp += 0.12; s.ring(e.cell, 1, '#b8f08a'); } }))),
    picknick: U('sylva', 'Picknickdecke', 'Wer neben Sylva startet, hat erst einmal Pause: 2,5 Sekunden lang nicht zu treffen, danach 15 % mehr Angriffstempo.', hu((u, v, S) => S.after(0.05, () => S.around(u, 1).forEach((e) => { S.hide(e, 2.5); e.asP += 0.15; })))),
    knopf: U('tikka', 'Roter Knopf, nicht drücken', 'Deine Drohnen und anderen Helfer explodieren, wenn sie fallen: 35 % ihres Lebens als Magieschaden im Umkreis von 1 Feld. Tikka startet mit einer Drohne.', hu((u, v, S) => { const T = u.team; S.after(0.05, () => S.summon(u, 'drohne', u.cell)); S.anyDeath.push((s, t) => { if (t.team !== T || !t.token) return; s.ring(t.cell, 1, '#ff7a3a', 1); s.zone(t, t.cell, 1).forEach((e) => s.dmg(u, e, t.hpMax * 0.35, 'm')); }); })),
    toaster: U('tikka', 'Toaster der Vorsehung', 'Wirft jede Runde mit 11 % Chance ein Bauteil aus, leicht angebrannt.', { turn: (K, G, p) => { if (AB.rnd(G.rng) < 0.11) { K.comps(G, p, 1); K.note(p, 'Pling! Dein Toaster wirft ein Bauteil aus.'); } } }),
    wahnwuerfel: U('nyx', 'Würfel des Wahnsinns', 'Würfelt vor jedem Kampf. Bei 1 verliert Nyx ein Viertel ihres Lebens. Bei 2 bis 5 verursacht dein Team je Auge 2 % mehr Schaden. Bei 6 kommen zwei Schattenklone.', { fx: (S, T, us, p) => { const u = hero(us, p); if (!u) return; const k = 1 + Math.floor(S.r() * 6); if (k === 1) { u.hpMax *= 0.75; u.hp = u.hpMax; } else if (k < 6) us.forEach((e) => (e.amp += 0.02 * k)); else S.after(0.05, () => { S.summon(u, 'klon', u.cell); S.summon(u, 'klon', u.cell); }); } }),
    schattendieb: U('nyx', 'Handschuhe für fremde Schatten', 'Die ersten zwei Feinde, die Nyx tötet, lassen ihren Schatten zurück. Er kämpft ab sofort für dich.', hu((u, v, S) => { let n = 2; S.on(u, 'kill', (s, x, t) => { if (t.token || n-- <= 0) return; s.summon(x, 'klon', t.cell); }); })),
    fehde: U('voss', 'Handschuh ins Gesicht', 'Voss ohrfeigt zu Beginn den Feind mit dem meisten Leben. Der greift 6 Sekunden lang nur noch Voss an und erleidet von ihm 35 % mehr Schaden.', hu((u, v, S) => S.after(0.1, () => { let b = null; S.enemies(u).forEach((e) => { if (!b || e.hpMax > b.hpMax) b = e; }); if (!b) return; b.tauntT = S.t + 6; b.tauntBy = u; S.beam(u, b, '#ff8fb0'); S.on(u, 'amp', (s, x, t) => (t === b ? 0.35 : 0)); }))),
    konter: U('voss', 'Rapier mit Widerworten', 'Das Rapier antwortet auf Treffer: Mit 25 % Chance sticht Voss sofort für 55 % Angriffsschaden zurück.', hu((u, v, S) => S.on(u, 'hurt', (s, x, a, d, o) => { if (a && a.team !== x.team && a.alive && x.alive && !(o && (o.dot || o.kon)) && s.r() < 0.25) { s.slash(a, '#ff8fb0'); s.dmg(x, a, s.ad(x) * 0.55, 'p', { kon: 1 }); } }))),
    ei: U('kaela', 'Überraschungsei', 'Vor jedem Kampf schlüpft etwas anderes: Jungdrache, Baumhirte, Tentakel, Drohne, Skelett oder ein verschlafener Geisterwächter.', hu((u, v, S) => S.after(0.05, () => S.summon(u, ['jungdrache', 'baumhirte', 'tentakel', 'drohne', 'skelett', 'waechter'][Math.floor(S.r() * 6)], u.cell)))),
    zwillinge: U('kaela', 'Pfeife, die Drachen verstehen', 'Jeder Brutruf lockt einen zweiten Jungdrachen an. Solange einer von ihnen lebt, erleidet Kaela 15 % weniger Schaden.', hu((u, v, S) => { S.on(u, 'cast', (s, x) => s.summon(x, 'jungdrache', x.cell)); S.on(u, 'guard', (s, x) => (s.units.some((e) => e.alive && e.team === x.team && e.id === 'jungdrache') ? 0.15 : 0)); })),
    betriebsrat: U('morrgat', 'Betriebsrat der Toten', 'Gefallene Feinde wechseln mit 45 % Chance die Seite und arbeiten als Skelett für dich weiter, höchstens vier je Kampf.', hu((u, v, S) => { let n = 4; const T = u.team; S.anyDeath.push((s, t) => { if (t.team !== T && !t.token && n > 0 && s.r() < 0.45) { n--; s.summon(u, 'skelett', t.cell); } }); })),
    termin: U('morrgat', 'Verschobener Termin', 'Morrgat hat gerade keine Zeit zu sterben. In den ersten 14 Sekunden fällt er nie unter 1 Leben.', hu((u, v, S) => S.on(u, 'death', (s, x) => { if (s.t >= 14) return false; x.hp = 1; return true; }))),
    rueckspul: U('maris', 'Muschel zum Zurückspulen', 'Nach 10 Sekunden Kampf spult die Muschel zurück: Wer aus deinem Team noch steht, hat wieder so viel Leben wie nach 4 Sekunden.', { fx: (S, T, us, p) => { if (!hero(us, p)) return; S.after(4, () => us.forEach((e) => (e.merk = e.alive ? e.hp : 0))); S.after(10, () => { S.wave(T, '#6fe8e0'); us.forEach((e) => { if (e.alive && e.merk > e.hp) e.hp = e.merk; }); }); } }),
    krake: U('maris', 'Krake im Wasserglas', 'Alle 9 Sekunden greift ein Tentakel aus dem Glas, mitten zwischen die Feinde.', hu((u, v, S) => beat(S, u, 9, () => { const e = S.rand(u); if (e) S.summon(u, 'tentakel', e.cell); }))),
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
    if (!a.length) return null; const o = { n: int(g.n, 1, 1e9), s, b: int(g.b, 0, 4), q, l: int(g.l, 0, Ge.MAXL), a }; if (s === 5) o.u = g.u; else if (q > 1 && own(Ge.OWN, g.e) && Ge.OWN[g.e].s === s) o.e = g.e; if (g.neu) o.neu = 1; return o;
  };
  const COUNT = [1, 2, 2, 3, 2];
  Ge.val = (g, i, l) => { const [id, w] = g.a[i], x = Ge.AFF[id], v = (x.r[0] + (x.r[1] - x.r[0]) * w / 100) * (1 + 0.1 * (l == null ? g.l : l)); return x.int ? Math.floor(v) : Math.round(v * 10) / 10; };
  Ge.name = (g) => g.u ? Ge.UNI[g.u].name : Ge.SLOTS[g.s].base[g.b] + (g.e ? ' ' + Ge.OWN[g.e].name : g.q ? ' ' + Ge.AFF[g.a[0][0]].of : '');
  Ge.lines = (g, cmd, l) => g.a.map((_, i) => Ge.AFF[g.a[i][0]].d(Ge.val(g, i, l)).replace(/\{H\}/g, UNITS[CMDS[cmd].lead].name));
  Ge.ownText = (g, cmd) => (g.u ? Ge.UNI[g.u].d : g.e ? Ge.OWN[g.e].d(Ge.OWN[g.e].v[g.q - 2]).replace(/\{H\}/g, UNITS[CMDS[cmd].lead].name) : '');
  /* Wirkung der angelegten Teile, im gleichen Format wie Talente */
  const cache = new WeakMap();
  Ge.mods = (L) => { let m = cache.get(L); if (!m) { m = []; L.forEach((g) => { g.a.forEach(([id], i) => m.push([Ge.AFF[id].m(Ge.val(g, i)), 1])); if (g.e) m.push([Ge.OWN[g.e].m(Ge.OWN[g.e].v[g.q - 2]), 1]); if (g.u) m.push([Ge.UNI[g.u].m, 1]); }); cache.set(L, m); } return m; };

  /* ───────── Truhen: nur durch Spielen, der Lohn der Partie bestimmt die Art ───────── */
  Ge.BOX = [
    { name: 'Holztruhe', from: 12, odds: [80, 19, 1, 0, 0], n: 1, sc: 3 },
    { name: 'Eisentruhe', from: 45, odds: [54, 39.5, 6, 0, 0.5], n: 1, sc: 7 },
    { name: 'Goldtruhe', from: 95, odds: [25, 54.4, 19, 0.3, 1.3], n: 2, sc: 14 },
    { name: 'Kronentruhe', from: 170, odds: [7, 55, 35, 1, 2], n: 2, sc: 28 },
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
  Ge.roll = (r, q, n, cmd, have) => {
    if (q === 4) { const K = Object.keys(Ge.UNI), M = cmd && (AB.rnd(r) < 0.6 || cmd[0] === '!') ? K.filter((k) => Ge.UNI[k].cmd === cmd.replace('!', '')) : K, N = M.filter((k) => !(have || []).includes(k)), u = AB.pick(r, N.length ? N : M), L = AB.sample(r, Object.keys(Ge.AFF).filter((k) => Ge.fits(k, 5)), 2); return { n, s: 5, b: 0, q: 4, l: 0, a: L.map((k) => [k, 40 + AB.rint(r, 61)]), u, neu: 1 }; }
    const s = AB.rint(r, 5), L = AB.sample(r, Object.keys(Ge.AFF).filter((k) => Ge.AFF[k].s === s), COUNT[q]), g = { n, s, b: AB.rint(r, 5), q, l: 0, a: L.map((k) => [k, q * 20 + AB.rint(r, q === 3 ? 41 : 51)]) };
    if (q > 1) g.e = AB.pick(r, Object.keys(Ge.OWN).filter((k) => Ge.OWN[k].s === s)); g.neu = 1; return g;
  };
  Ge.SALV = [4, 10, 30, 80, 90]; const COST = [6, 10, 16, 24, 36], CM = [1, 1.5, 2.2, 3, 3];
  Ge.cost = (g) => (g.l >= Ge.MAXL ? 0 : Math.round(COST[g.l] * CM[g.q]));
  Ge.salvage = (g) => { let s = Ge.SALV[g.q]; for (let i = 0; i < g.l; i++) s += Math.round(COST[i] * CM[g.q] / 2); return s; };
  /* Vorrat des Spielers: Teile, angelegte Nummern je Kommandant, Truhen [Art, Startwert], Splitter */
  Ge.cleanBag = (x) => {
    x = x && typeof x === 'object' ? x : {}; const o = { v: +x.v === 1 ? 1 : 2, sc: int(x.sc, 0, 1e6), n: 1, list: [], eq: {}, box: [] }, seen = new Set();
    (Array.isArray(x.list) ? x.list : []).slice(0, Ge.CAP + 2).forEach((g) => { const c = Ge.clean(g); if (c && !seen.has(c.n)) { seen.add(c.n); o.list.push(c); } });
    o.n = Math.max(int(x.n, 1, 1e9), ...o.list.map((g) => g.n + 1));
    Object.keys(CMDS).forEach((c) => { const e = x.eq && Array.isArray(x.eq[c]) ? x.eq[c] : []; const L = Ge.SLOTS.map((_, s) => (o.list.some((g) => g.n === e[s] && g.s === s && Ge.may(g, c)) ? e[s] : 0)); if (L.some(Boolean)) o.eq[c] = L; });
    (Array.isArray(x.box) ? x.box : []).slice(0, 200).forEach((b) => { if (Array.isArray(b)) o.box.push([int(b[0], 0, 4), int(b[1], 1, 4294967295), ...(own(CMDS, b[2]) ? (b[3] > 0 ? [b[2], int(b[3], 1, 3000)] : [b[2]]) : [])]); });
    return o;
  };
  Ge.may = (g, cmd) => !g.u || Ge.UNI[g.u].cmd === cmd;
  /* Lager aus der ersten Fassung: für jede Krone ab Krieger eine Erbtruhe nachreichen */
  Ge.migrate = (bag, M) => { if (bag.v !== 1) return bag; bag.v = 2; Object.keys(CMDS).forEach((c, i) => { if (M.cm && M.cm[c] && M.cm[c].k >= 1) bag.box.push([4, 7001 + i * 101, c]); }); return bag; };
  Ge.worn = (bag, cmd) => (bag.eq[cmd] || []).map((n) => bag.list.find((g) => g.n === n)).filter(Boolean);
  Ge.open = (bag, i) => {
    const b = bag.box[i]; if (!b) return null; const B = Ge.BOX[b[0]]; if (bag.list.length + B.n > Ge.CAP) return 'voll';
    const r = AB.mkRng(b[1]), L = []; bag.box.splice(i, 1); for (let k = 0; k < B.n; k++) { const g = Ge.roll(r, AB.weighted(r, Ge.weights(b[0], b[3] ? b[3] / 100 : 1)), bag.n++, b[2] && (b[0] === 4 ? '!' : '') + b[2], bag.list.map((x) => x.u)); L.push(g); bag.list.push(g); }
    bag.sc += B.sc; return { box: b[0], sc: B.sc, list: L };
  };
  /* Mustersatz für Messungen: q = Seltenheit, l = Stufe */
  Ge.sample = (seed, q, l, cmd) => { const r = AB.mkRng(seed), o = [null, null, null, null, null]; if (cmd) { o.push(Ge.roll(r, 4, 99, '!' + cmd)); o[5].l = l; } for (let i = 1; o.includes(null); i++) { const g = Ge.roll(r, q, i); if (!o[g.s]) { g.l = l; o[g.s] = g; } } return o; };
})(globalThis.AB);
