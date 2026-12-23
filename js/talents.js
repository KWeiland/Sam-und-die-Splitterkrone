/* Dauerhafter Fortschritt zwischen den Partien: Talentbäume, Kronen, Relikte, Kronenlast.
   Talente sind Datensätze wie Segen: Zahlen wirken über K.flag, fx im Kampf, start zu Beginn, use bei der Fähigkeit.
   r ist der gewählte Rang (1 oder 2). */
(function (AB) {
  'use strict';
  const { CMDS, NEXT } = AB, all = (f) => (S, T, us, p, r) => us.forEach((u) => f(u, r, S, p));
  const top = (f) => (S, T, us, p, r) => { const u = AB.strongest(us); if (u) f(u, r, S); };
  const foes = (f) => (S, T, us, p, r) => S.foes(T).forEach((e) => f(e, r, S));
  const T = (name, icon, desc, x) => Object.assign({ name, icon, desc }, x);
  const gold = (n) => ({ start: (K, G, p, r) => K.gold(p, n * r) });

  /* Reihe 1 und 3: zwei Talente mit je 2 Rängen. Reihe 2 und 4: eines von beiden. */
  const TREE = (AB.TREES = {
    sam: [
      T('Frische Kappe', 'cap', 'Sam hat je Rang 8 % mehr Leben.', { fx: all((u, r, S) => u.id === 'sam' && S.addHp(u, u.hpMax * 0.08 * r)) }),
      T('Fester Griff', 'sword', 'Sam verursacht je Rang 8 % mehr Schaden.', { fx: all((u, r) => u.id === 'sam' && (u.amp += 0.08 * r)) }),
      T('Bruderherz', 'heart', 'Einheiten direkt neben Sam beginnen mit einem Schild von 18 % ihres Lebens.', { fx: all((u, r, S) => u.id === 'sam' && S.after(0.05, () => S.around(u, 1).forEach((e) => S.shieldRaw(e, e.hpMax * 0.18, 10)))) }),
      T('Rampensau', 'fist', 'Steht niemand direkt neben Sam, verursacht er 25 % mehr Schaden und hat 15 % Lebensraub.', { fx: all((u, r, S) => { if (u.id === 'sam' && !S.around(u, 1).length) { u.amp += 0.25; u.vamp += 0.15; } }) }),
      T('Taschengeld', 'coin', 'Du beginnst je Rang mit 2 Gold mehr.', gold(2)),
      T('Fankurve', 'flag', 'Steht Sam auf dem Feld, greift dein Team je Rang 3 % schneller an.', { fx: (S, t, us, p, r) => us.some((u) => u.id === 'sam') && us.forEach((u) => (u.asP += 0.03 * r)) }),
      T('Zwei Kappen', 'star', 'Du beginnst jede Partie mit einem zweiten Sam.', { start: (K, G, p) => K.give(G, p, 'sam', 1) }),
      T('Schirm nach vorn', 'crown', 'Kappe richten wirkt doppelt so stark auf Sam und ist eine Runde früher bereit.', { cdr: 1, use: (K, G, p) => p.next.push('kappeSam') }),
    ],
    brannt: [
      T('Drill', 'sword', 'Dein Team hat je Rang 2 % mehr Angriffsschaden.', { fx: all((u, r) => (u.adP += 0.02 * r)) }),
      T('Marschtempo', 'bolt', 'Dein Team greift je Rang 2 % schneller an.', { fx: all((u, r) => (u.asP += 0.02 * r)) }),
      T('Erste Reihe', 'shield', 'Deine Nahkämpfer haben 9 % mehr Leben.', { fx: all((u, r, S) => u.rng <= 1 && S.addHp(u, u.hpMax * 0.09)) }),
      T('Hinterhalt', 'bow', 'Deine Fernkämpfer verursachen 9 % mehr Schaden.', { fx: all((u) => u.rng > 1 && (u.amp += 0.09)) }),
      T('Kriegskasse', 'coin', 'Du beginnst je Rang mit 2 Gold mehr.', gold(2)),
      T('Altgediente', 'star', 'Einheiten mit 2 oder 3 Sternen verursachen je Rang 3 % mehr Schaden.', { fx: all((u, r) => u.star > 1 && (u.amp += 0.03 * r)) }),
      T('Sturmangriff', 'flame', 'Schlachtruf erhöht auch den Schaden deines Teams um 15 %.', { use: (K, G, p) => p.next.push('zorn') }),
      T('Blutzoll', 'claw', 'Dein Team hat dauerhaft 9 % Lebensraub.', { fx: all((u) => (u.vamp += 0.09)) }),
    ],
    aurelia: [
      T('Startkapital', 'coin', 'Du beginnst je Rang mit 2 Gold mehr.', gold(2)),
      T('Mengenrabatt', 'dice', 'Einheiten im Laden sind je Rang mit 3 % Chance um 1 Gold verbilligt.', { sale: 0.03 }),
      T('Großbank', 'chest', 'Zu Beginn jedes Akts erhältst du 4 Gold.', { act: 4 }),
      T('Trostpreis', 'heart', 'Niederlagen bringen dir 1 Gold.', { lose: 1 }),
      T('Goldene Rüstung', 'shield', 'Je 10 Gold im Besitz hat dein Team je Rang 0,8 % mehr Leben, höchstens für 50 Gold.', { fx: all((u, r, S, p) => S.addHp(u, u.hpMax * 0.008 * r * Math.min(5, Math.floor(p.gold / 10)))) }),
      T('Goldene Klingen', 'sword', 'Je 10 Gold im Besitz verursacht dein Team je Rang 0,8 % mehr Schaden, höchstens für 50 Gold.', { fx: all((u, r, S, p) => (u.amp += 0.008 * r * Math.min(5, Math.floor(p.gold / 10)))) }),
      T('Großkredit', 'crown', 'Kredit bringt 4 Gold mehr.', { use: (K, G, p) => K.gold(p, 4) }),
      T('Stammkundin', 'roll', 'Du kannst den Laden jede Runde einmal kostenlos erneuern.', { free: 1 }),
    ],
    orin: [
      T('Runenlehre', 'orb', 'Dein Team hat je Rang 4 Fähigkeitsstärke mehr.', { fx: all((u, r) => (u.ap += 4 * r)) }),
      T('Wacher Geist', 'gem', 'Dein Team beginnt je Rang mit 4 Mana mehr.', { fx: all((u, r) => (u.mana += 4 * r)) }),
      T('Weitblick', 'dice', 'Du kannst jeden Segen einmal öfter neu ziehen.', { re: 1 }),
      T('Runenhaut', 'cloak', 'Dein Team hat 15 Magieresistenz mehr.', { fx: all((u) => (u.mr += 15)) }),
      T('Heilrunen', 'sun', 'Heilung deines Teams wirkt je Rang 6 % stärker.', { fx: all((u, r) => (u.healAmp += 0.06 * r)) }),
      T('Brandrunen', 'flame', 'Dein Team verursacht je Rang 2 % mehr Schaden.', { fx: all((u, r) => (u.amp += 0.02 * r)) }),
      T('Springflut', 'wave', 'Runenflut gibt 15 Fähigkeitsstärke mehr und ist eine Runde früher bereit.', { cdr: 1, use: (K, G, p) => p.next.push('flut2') }),
      T('Geschenkter Segen', 'star', 'Du beginnst jede Partie mit einem zufälligen silbernen Segen.', { start: (K, G, p) => K.randAug(G, p, 1) }),
    ],
    sylva: [
      T('Rinde', 'shield', 'Dein Team hat je Rang 2 % mehr Leben.', { fx: all((u, r, S) => S.addHp(u, u.hpMax * 0.02 * r)) }),
      T('Morgentau', 'sun', 'Heilung deines Teams wirkt je Rang 6 % stärker.', { fx: all((u, r) => (u.healAmp += 0.06 * r)) }),
      T('Zähe Wurzeln', 'leaf', 'Niederlagen kosten dich 2 Leben weniger.', { soften: 2 }),
      T('Dornenkleid', 'claw', 'Dein Team erleidet 5 % weniger Schaden.', { fx: all((u) => (u.dr += 0.05)) }),
      T('Neuer Trieb', 'heart', 'Fällt eine Einheit unter 40 % Leben, heilt sie einmal je Rang 7 % ihres Lebens.', { fx: all((u, r, S) => S.low(u, 0.4, (s, x) => s.healRaw(x, x, x.hpMax * 0.07 * r))) }),
      T('Harz', 'gem', 'Dein Team hat je Rang 4 Rüstung mehr.', { fx: all((u, r) => (u.arm += 4 * r)) }),
      T('Tiefer Quell', 'wave', 'Lebensquell heilt 5 Leben mehr und ist eine Runde früher bereit.', { cdr: 1, use: (K, G, p) => K.healP(p, 5) }),
      T('Zweite Blüte', 'star', 'Deine stärkste Einheit kehrt einmal je Kampf mit 30 % Leben zurück.', { fx: top((u, r, S) => { let n = 1; S.on(u, 'death', (s, x) => { if (n-- <= 0) return false; s.revive(x, 0.3, '#8fe07a'); return true; }); }) }),
    ],
    tikka: [
      T('Feinschliff', 'gear', 'Einheiten mit Gegenstand verursachen je Rang 3 % mehr Schaden.', { fx: all((u, r) => (u.inst.items || []).length && (u.amp += 0.03 * r)) }),
      T('Panzerplatten', 'shield', 'Einheiten mit Gegenstand haben je Rang 3 % mehr Leben.', { fx: all((u, r, S) => (u.inst.items || []).length && S.addHp(u, u.hpMax * 0.03 * r)) }),
      T('Ersatzteile', 'chest', 'Du beginnst mit einem weiteren zufälligen Bauteil.', { start: (K, G, p) => K.comps(G, p, 1) }),
      T('Werkzeugkasten', 'dice', 'Du beginnst mit einem Löser und einem Amboss.', { start: (K, G, p) => { K.item(p, 'loeser'); K.item(p, 'amboss'); } }),
      T('Schrotthandel', 'coin', 'Du beginnst je Rang mit 2 Gold mehr.', gold(2)),
      T('Ölkännchen', 'bolt', 'Dein Team greift je Rang 2 % schneller an.', { fx: all((u, r) => (u.asP += 0.02 * r)) }),
      T('Fließband', 'roll', 'Eilauftrag ist 3 Runden früher bereit.', { cdr: 3 }),
      T('Meisterstück', 'crown', 'Du beginnst jede Partie mit einem fertigen Gegenstand.', { start: (K, G, p) => K.item(p, AB.pick(G.rng, AB.CRAFTED)) }),
    ],
    nyx: [
      T('Schmuggelware', 'chest', 'Einheiten im Laden sind je Rang mit 4 % höherer Chance verbilligt.', { sale: 0.04 }),
      T('Offene Wunden', 'dagger', 'Dein Team hat je Rang 4 % mehr kritische Trefferchance.', { fx: all((u, r) => (u.crit += 0.04 * r)) }),
      T('Hehlerei', 'coin', 'Verkaufte Einheiten bringen immer den vollen Preis.', { fullsell: 1 }),
      T('Falschgeld', 'dice', 'Siege bringen dir 1 Gold mehr.', { win: 1 }),
      T('Schattenhieb', 'claw', 'Kritische Treffer deines Teams verursachen je Rang 7 % mehr Schaden.', { fx: all((u, r) => (u.critD += 0.07 * r)) }),
      T('Handgeld', 'coin', 'Du beginnst je Rang mit 2 Gold mehr.', gold(2)),
      T('Unter dem Tresen', 'star', 'Schwarzmarkt bringt zusätzlich 3 Gold und ist eine Runde früher bereit.', { cdr: 1, use: (K, G, p) => K.gold(p, 3) }),
      T('Meisterdiebin', 'roll', 'Du kannst den Laden jede Runde einmal kostenlos erneuern.', { free: 1 }),
    ],
    voss: [
      T('Klingenschliff', 'dagger', 'Deine stärkste Einheit verursacht je Rang 5 % mehr Schaden.', { fx: top((u, r) => (u.amp += 0.05 * r)) }),
      T('Eiserner Wille', 'shield', 'Deine stärkste Einheit hat je Rang 5 % mehr Leben.', { fx: top((u, r, S) => S.addHp(u, u.hpMax * 0.05 * r)) }),
      T('Blutdurst', 'heart', 'Deine stärkste Einheit hat 18 % Lebensraub.', { fx: top((u) => (u.vamp += 0.18)) }),
      T('Duellregeln', 'sword', 'Dein Team hat 9 % mehr kritische Trefferchance.', { fx: all((u) => (u.crit += 0.09)) }),
      T('Preisgeld', 'coin', 'Du beginnst je Rang mit 2 Gold mehr.', gold(2)),
      T('Leichter Fuß', 'bolt', 'Deine stärkste Einheit greift je Rang 6 % schneller an.', { fx: top((u, r) => (u.asP += 0.06 * r)) }),
      T('Zweikampf', 'flag', 'Herausforderung stärkt auch deine zweitstärkste Einheit, mit halber Wirkung.', { use: (K, G, p) => p.next.push('duell2') }),
      T('Ungeschlagen', 'crown', 'Ab 3 Siegen in Folge verursacht dein Team 11 % mehr Schaden.', { fx: all((u, r, S, p) => p.streak >= 3 && (u.amp += 0.11)) }),
    ],
    kaela: [
      T('Reitstunden', 'book', 'Du beginnst je Rang mit 2 Erfahrung.', { start: (K, G, p, r) => K.xp(p, 2 * r) }),
      T('Drachenhaut', 'shield', 'Dein Team hat je Rang 2 % mehr Leben.', { fx: all((u, r, S) => S.addHp(u, u.hpMax * 0.02 * r)) }),
      T('Brutpflege', 'leaf', 'Einheiten mit 1 oder 2 Kosten haben 9 % mehr Leben und Schaden.', { fx: all((u, r, S) => { if (u.d.cost <= 2) { S.addHp(u, u.hpMax * 0.09); u.amp += 0.09; } }) }),
      T('Alphatier', 'claw', 'Einheiten mit 4 oder 5 Kosten haben 7 % mehr Leben und Schaden.', { fx: all((u, r, S) => { if (u.d.cost >= 4) { S.addHp(u, u.hpMax * 0.07); u.amp += 0.07; } }) }),
      T('Schuppen', 'cloak', 'Dein Team hat je Rang 3 Rüstung und Magieresistenz mehr.', { fx: all((u, r) => { u.arm += 3 * r; u.mr += 3 * r; }) }),
      T('Glutatem', 'flame', 'Dein Team verursacht je Rang 2 % mehr Schaden.', { fx: all((u, r) => (u.amp += 0.02 * r)) }),
      T('Zweite Taufe', 'star', 'Feuertaufe bringt 5 Erfahrung mehr.', { use: (K, G, p) => K.xp(p, 5) }),
      T('Drachenbund', 'crown', 'Du erhältst jede Runde 1 Erfahrung mehr.', { xp: 1 }),
    ],
    morrgat: [
      T('Knochenmehl', 'skull', 'Dein Team hat je Rang 2 % mehr Leben.', { fx: all((u, r, S) => S.addHp(u, u.hpMax * 0.02 * r)) }),
      T('Grabeskälte', 'flake', 'Alle Gegner greifen je Rang 2 % langsamer an.', { fx: foes((e, r) => (e.asP -= 0.02 * r)) }),
      T('Zwei Gräber', 'flag', 'Auch deine zweite gefallene Einheit hinterlässt ein Skelett.', { fx: (S, T) => { let n = 0; S.anyDeath.push((s, t) => { if (t.team === T && !t.token && ++n === 2) s.summon(t, 'skelett', t.cell); }); } }),
      T('Totenpakt', 'heart', 'Fällt eine deiner Einheiten, verursachen die übrigen in diesem Kampf 4 % mehr Schaden.', { fx: (S, T, us) => S.anyDeath.push((s, t) => { if (t.team === T && !t.token) us.forEach((u) => u.alive && (u.amp += 0.04)); }) }),
      T('Seelenernte', 'orb', 'Dein Team hat je Rang 3 % Lebensraub.', { fx: all((u, r) => (u.vamp += 0.03 * r)) }),
      T('Fäulnis', 'flask', 'Alle Gegner haben je Rang 3 Rüstung und Magieresistenz weniger.', { fx: foes((e, r) => { e.arm -= 3 * r; e.mr -= 3 * r; }) }),
      T('Dritter Atem', 'star', 'Zweiter Atem holt zusätzlich deine zweite gefallene Einheit mit 40 % Leben zurück.', { use: (K, G, p) => p.next.push('atem2') }),
      T('Leibwache', 'crown', 'Neben deiner stärksten Einheit steht von Anfang an ein Skelett.', { fx: top((u, r, S) => S.after(0.05, () => S.summon(u, 'skelett', u.cell))) }),
    ],
    maris: [
      T('Flut', 'wave', 'Dein Team beginnt je Rang mit 4 Mana mehr.', { fx: all((u, r) => (u.mana += 4 * r)) }),
      T('Ebbe', 'cloak', 'Dein Team hat je Rang 5 Magieresistenz mehr.', { fx: all((u, r) => (u.mr += 5 * r)) }),
      T('Strandgut', 'chest', 'Du beginnst mit einem zufälligen Bauteil.', { start: (K, G, p) => K.comps(G, p, 1) }),
      T('Heilsame Strömung', 'sun', 'Nach 8 Sekunden Kampf heilt dein Team 14 % seines Lebens.', { fx: (S, T, us) => S.after(8, () => us.forEach((u) => u.alive && S.healRaw(u, u, u.hpMax * 0.14))) }),
      T('Gezeitenwechsel', 'bolt', 'Nach 10 Sekunden Kampf greift dein Team je Rang 6 % schneller an.', { fx: (S, T, us, p, r) => S.after(10, () => us.forEach((u) => u.alive && (u.asP += 0.06 * r))) }),
      T('Treibgut', 'coin', 'Du beginnst je Rang mit 2 Gold mehr.', gold(2)),
      T('Stille Wasser', 'roll', 'Ebenbild ist 2 Runden früher bereit.', { cdr: 2 }),
      T('Zwillingsflut', 'crown', 'Ebenbild bringt eine weitere Kopie, diesmal von einer Einheit mit höchstens 2 Kosten.', { use: (K, G, p) => { const L = p.units.filter((u) => AB.UNITS[u.id].cost <= 2 && u.star < 3); if (L.length) K.give(G, p, AB.pick(G.rng, L).id, 1); } }),
    ],
  });
  Object.assign(NEXT, {
    kappeSam: all((u, r, S) => { if (u.id === 'sam') { u.amp += 0.12; S.after(0.05, () => S.shieldRaw(u, 150, 10)); } }),
    flut2: all((u) => (u.ap += 15)),
    duell2: (S, T, us) => { const L = us.slice().sort((a, b) => AB.unitWorth(b.inst) - AB.unitWorth(a.inst)), u = L[1]; if (u) { S.addHp(u, u.hpMax * 0.25); u.amp += 0.2; } },
    atem2: (S, T, us) => { let n = 0; us.forEach((u) => { let one = 1; S.on(u, 'death', (s, x) => { if (one <= 0) return false; one--; if (++n !== 1) return false; s.revive(x, 0.4, '#7fffbe'); return true; }); }); },
  });
  for (const c in TREE) TREE[c].forEach((t, i) => { t.id = c + i; t.i = i; t.row = i >> 1; t.pick = t.row % 2 === 1; t.max = t.pick ? 1 : 2; t.cost = [1, 2, 1, 3][t.row]; });

  /* Reihe 2 bis 4 verlangt einen ersten Platz mit diesem Kommandanten auf diesem Schwierigkeitsgrad oder höher */
  AB.ROWCROWN = [-1, 0, 1, 2];
  AB.TALMAX = 13;
  AB.master = (xp) => { let l = 0, n = 45; while (l < AB.TALMAX && xp >= n) { xp -= n; l++; n = 45 + l * 25; } return l >= AB.TALMAX ? { l, xp: 1, n: 1 } : { l, xp, n }; };
  AB.talUsed = (cmd, t) => TREE[cmd].reduce((s, x) => s + (t[x.i] || 0) * x.cost, 0);
  /* Darf dieser Rang gewählt werden? Sonst der Grund als Text. */
  AB.talWhy = (cmd, c, x) => {
    const t = c.t, need = AB.ROWCROWN[x.row]; if ((t[x.i] || 0) >= x.max) return 'Voll ausgebaut';
    if (c.k < need) return 'Gewinne mit ' + CMDS[cmd].name + ' auf „' + AB.DIFFS[need].name + '“ oder höher';
    if (x.pick && t[x.i ^ 1] && !(c.k >= 4 && x.row === 1)) return 'Du hast in dieser Reihe das andere Talent gewählt';
    if (AB.master(c.xp).l - AB.talUsed(cmd, t) < x.cost) return x.cost === 1 ? 'Kostet 1 Talentpunkt' : 'Kostet ' + x.cost + ' Talentpunkte';
    return '';
  };
  /* Bereinigt gespeicherte Talente: nur bekannte Ränge */
  AB.talClean = (cmd, t) => { const o = {}; TREE[cmd].forEach((x) => { const r = Math.min(x.max, Math.floor(+(t || {})[x.i]) || 0); if (r > 0) o[x.i] = r; }); return o; };

  /* ───────── Relikte: eines darf mit in die Partie ───────── */
  AB.RELICS = [
    { id: 'muenze', name: 'Glücksmünze', icon: 'coin', col: '#e0b040', desc: 'Du beginnst mit 4 Gold mehr.', how: 'Gewinne auf „Lehrling“ oder höher.', test: (M, g) => g.place === 1, start: (K, G, p) => K.gold(p, 4) },
    { id: 'brot', name: 'Reiseproviant', icon: 'heart', col: '#d9604f', desc: 'Niederlagen kosten dich 1 Leben weniger.', how: 'Gewinne auf „Krieger“ oder höher.', test: (M, g) => g.place === 1 && g.diff >= 1, soften: 1 },
    { id: 'beutel', name: 'Bauteilbeutel', icon: 'chest', col: '#c08a50', desc: 'Du beginnst mit einem zufälligen Bauteil.', how: 'Gewinne auf „Veteran“ oder höher.', test: (M, g) => g.place === 1 && g.diff >= 2, start: (K, G, p) => K.comps(G, p, 1) },
    { id: 'karte', name: 'Sternenkarte', icon: 'star', col: '#8f7ae0', desc: 'Du kannst jeden Segen einmal öfter neu ziehen.', how: 'Gewinne auf „Meister“ oder höher.', test: (M, g) => g.place === 1 && g.diff >= 3, re: 1 },
    { id: 'zacke', name: 'Kronenzacke', icon: 'crown', col: '#f2c14e', desc: 'Zu Beginn von Akt 4 erhältst du einen Kronensplitter.', how: 'Gewinne auf „Kronenprüfung“.', test: (M, g) => g.place === 1 && g.diff >= 4, act4: 1 },
    { id: 'sanduhr', name: 'Gesprungene Sanduhr', icon: 'bolt', col: '#5ab8e8', desc: 'Die Fähigkeit deines Kommandanten ist eine Runde früher bereit.', how: 'Gewinne mit 5 verschiedenen Kommandanten.', test: (M) => Object.values(M.cm).filter((c) => c.k >= 0).length >= 5, cdr: 1 },
    { id: 'scherbe', name: 'Regelbrecher', icon: 'gem', col: '#d06ac0', desc: 'Dein Team verursacht für jede aktive Sonderregel 2 % mehr Schaden.', how: 'Gewinne mit 3 Sonderregeln auf „Veteran“ oder höher.', test: (M, g) => g.place === 1 && g.diff >= 2 && g.muts >= 3, fx: (S, T, us, p, r, G) => us.forEach((u) => (u.amp += 0.02 * G.muts.length)) },
    { id: 'zunder', name: 'Letzter Funke', icon: 'flame', col: '#e8703a', desc: 'Hast du höchstens 30 Leben, hat dein Team 10 % mehr Leben und Schaden.', how: 'Gewinne auf Kronenlast 3.', test: (M, g) => g.place === 1 && g.asc >= 3, fx: (S, T, us, p) => p.hp <= 30 && us.forEach((u) => { S.addHp(u, u.hpMax * 0.1); u.amp += 0.1; }) },
  ];
  AB.RELIC = Object.fromEntries(AB.RELICS.map((r) => [r.id, r]));

  /* ───────── Kronenlast: nach einem Sieg auf der Kronenprüfung, jede Stufe enthält alle vorigen ───────── */
  AB.ASC = [
    { d: 'Gegner sind 2 % stärker.', pw: 0.02 }, { d: 'Du beginnst mit 90 Leben.', hp: 90 }, { d: 'Gegner sind weitere 2 % stärker.', pw: 0.02 },
    { d: 'Niederlagen kosten 1 Leben mehr.', soften: -1 }, { d: 'Gegner erhalten 1 Gold mehr pro Runde.', gold: 1 }, { d: 'Gegner sind weitere 2 % stärker.', pw: 0.02 },
    { d: 'Du beginnst mit 80 Leben.', hp: 80 }, { d: 'Dein Zinslimit sinkt um 1 Gold.', int: -1 }, { d: 'Gegner beginnen mit einem fertigen Gegenstand.', item: 1 }, { d: 'Gegner sind weitere 4 % stärker.', pw: 0.04 },
  ];
  AB.ascSum = (G, k) => { let s = 0; for (let i = 0; i < (G.asc || 0); i++) s += AB.ASC[i][k] || 0; return s; };

  /* ───────── Lohn einer Partie ───────── */
  AB.rewardMul = (M, diff, muts, asc) => {
    const seals = Object.keys(M.seal || {}).length;
    return { diff: AB.DIFFS[diff].xp + (asc || 0) * 0.2, muts: muts.reduce((s, m) => s + (AB.MUTS[m].pay || 0), 0), seals: seals * 0.02 };
  };
  AB.mulTotal = (x) => x.diff * (1 + x.muts) * (1 + x.seals);
})(globalThis.AB);
