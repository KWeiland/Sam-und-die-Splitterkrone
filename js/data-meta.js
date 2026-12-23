/* Segen (Augments), Kommandanten, Ereignisse, Regeln, Erfolge, Wildnis-Runden.
   K = AB.Game (Regel-Funktionen), G = Spielstand, p = Spieler. */
(function (AB) {
  'use strict';
  const strongest = (all) => all.slice().sort((a, b) => AB.unitWorth(b.inst) - AB.unitWorth(a.inst))[0];
  AB.unitWorth = (x) => { const d = AB.UNITS[x.id]; return (d.cost || 1) * [0, 1, 2.4, 6][x.star] + (x.items || []).length * 1.5; };
  AB.strongest = strongest;

  /* ───────── Segen ───────── */
  const AUG = (AB.AUGS = {});
  const A = (id, tier, name, icon, desc, x) => (AUG[id] = Object.assign({ id, tier, name, icon, desc }, x));
  const all = (f) => (S, T, us) => us.forEach((u) => f(u, S));
  A('reisekasse', 1, 'Reisekasse', 'coin', 'Du erhältst sofort 11 Gold.', { now: (K, G, p) => K.gold(p, 11) });
  A('kiste', 1, 'Bauteilkiste', 'chest', 'Du erhältst 2 zufällige Bauteile.', { now: (K, G, p) => K.comps(G, p, 2) });
  A('zaeh', 1, 'Zähe Haut', 'heart', 'Dein Team hat 9 % mehr Leben.', { fx: all((u, S) => S.addHp(u, u.hpMax * 0.09)) });
  A('schleifstein', 1, 'Schleifstein', 'sword', 'Dein Team hat 14 % mehr Angriffsschaden.', { fx: all((u) => (u.adP += 0.14)) });
  A('runenlehre', 1, 'Runenlehre', 'orb', 'Dein Team hat 15 Fähigkeitsstärke mehr.', { fx: all((u) => (u.ap += 15)) });
  A('eilmarsch', 1, 'Eilmarsch', 'bolt', 'Dein Team greift 11 % schneller an.', { fx: all((u) => (u.asP += 0.11)) });
  A('lazarett', 1, 'Feldlazarett', 'sun', 'Niederlagen kosten dich 3 Leben weniger. Du heilst sofort 5 Leben.', { now: (K, G, p) => K.healP(p, 5), soften: 3 });
  A('zehnt', 1, 'Der Zehnte', 'coin', 'Jede Runde 1 zusätzliches Gold.', { income: 1 });
  A('rekruten', 1, 'Kampferprobte Rekruten', 'helm', 'Du erhältst zwei zufällige 2-Stern-Einheiten mit 1 Kosten.', { now: (K, G, p) => { for (let i = 0; i < 2; i++) K.give(G, p, AB.pick(G.rng, AB.unitsByCost[1]).id, 2); } });
  A('gunst', 1, 'Gunst der Händler', 'dice', 'Jede Runde ist dein erster neuer Laden kostenlos.', { free: 1 });
  A('schildwall', 1, 'Schildwall', 'shield', 'Einheiten in den zwei vorderen Reihen haben +22 Rüstung und Magieresistenz.', { fx: all((u) => { if (u.inst.r < 2) { u.arm += 22; u.mr += 22; } }) });
  A('hinterhalt', 1, 'Aus der Tiefe', 'bow', 'Einheiten in den zwei hinteren Reihen verursachen 12 % mehr Schaden.', { fx: all((u) => { if (u.inst.r >= 2) u.amp += 0.12; }) });
  A('klarer_geist', 1, 'Klarer Geist', 'gem', 'Dein Team beginnt mit 15 Mana mehr.', { fx: all((u) => (u.mana += 15)) });
  A('einzelgaenger', 1, 'Einzelgänger', 'moon', 'Einheiten ohne direkten Nachbarn haben +20 % Angriffstempo und +120 Leben.', { fx: (S, T, us) => us.forEach((u) => { if (!us.some((v) => v !== u && AB.DIST[u.cell][v.cell] === 1)) { u.asP += 0.2; S.addHp(u, 120); } }) });
  A('banner1', 1, 'Zeichen der Herkunft', 'flag', 'Deine stärkste Synergie zählt dauerhaft 1 höher.', { now: (K, G, p) => K.bonusTrait(p, 1, 1) });

  A('erbe', 2, 'Großes Erbe', 'coin', 'Du erhältst sofort 24 Gold.', { now: (K, G, p) => K.gold(p, 24) });
  A('schmied', 2, 'Meisterschmied', 'anvil', 'Du erhältst einen fertigen Gegenstand und ein Bauteil.', { now: (K, G, p) => { K.item(p, AB.pick(G.rng, AB.CRAFTED)); K.comps(G, p, 1); } });
  A('studium', 2, 'Schnellstudium', 'book', 'Sofort 6 Erfahrung und jede Runde 2 zusätzliche.', { now: (K, G, p) => K.xp(p, 6), xp: 2 });
  A('zinseszins', 2, 'Zinseszins', 'coin', 'Dein Zinslimit steigt von 5 auf 8 Gold. Sofort 8 Gold.', { now: (K, G, p) => K.gold(p, 8), int: 3 });
  A('blutmond', 2, 'Blutmond', 'drop', 'Dein Team erhält 13 % Lebensraub.', { fx: all((u) => (u.vamp += 0.13)) });
  A('widerstand', 2, 'Letzter Widerstand', 'fist', 'Dein Team verursacht 8 % mehr Schaden, ab 45 Leben oder weniger sogar 20 %.', { fx: (S, T, us, p) => us.forEach((u) => (u.amp += p.hp <= 45 ? 0.2 : 0.08)) });
  A('zwillinge', 2, 'Zwillingsbund', 'moon', 'Steht eine Einheit doppelt auf dem Feld, erhalten beide +35 % Schaden und +30 % Leben.', { fx: (S, T, us) => us.forEach((u) => { if (us.some((v) => v !== u && v.id === u.id)) { u.amp += 0.35; S.addHp(u, u.hpMax * 0.3); } }) });
  A('kettenreaktion', 2, 'Kettenreaktion', 'flame', 'Stirbt ein Feind, explodiert er für 12 % seines Maximallebens im Umkreis von 1 Feld.', { fx: (S, T, us) => S.anyDeath.push((s, t) => { if (t.team === T || t.token) return; const src = us.find((u) => u.alive) || us[0]; s.ring(t.cell, 1, '#ff8a3c'); s.around(t, 1).forEach((e) => s.dmg(src, e, t.hpMax * 0.12, 'm', { item: 1 })); }) });
  A('waffenkammer', 2, 'Waffenkammer', 'sword', 'Einheiten mit mindestens 2 fertigen Gegenständen haben +12 % Schaden und +220 Leben.', { fx: all((u, S) => { if ((u.inst.items || []).filter((i) => !AB.ITEMS[i].comp).length >= 2) { u.amp += 0.12; S.addHp(u, 220); } }) });
  A('fussvolk', 2, 'Stolz des Fußvolks', 'helm', 'Einheiten mit 1 oder 2 Kosten haben +16 % Leben und +11 % Schaden.', { fx: all((u, S) => { if (u.d.cost <= 2) { u.amp += 0.11; S.addHp(u, u.hpMax * 0.16); } }) });
  A('adel', 2, 'Hoher Adel', 'crown', 'Einheiten mit 4 oder 5 Kosten haben +12 % Schaden und +180 Leben.', { fx: all((u, S) => { if (u.d.cost >= 4) { u.amp += 0.12; S.addHp(u, 180); } }) });
  A('wappen', 2, 'Fremdes Wappen', 'flag', 'Du erhältst ein zufälliges Emblem und 4 Gold.', { now: (K, G, p) => { K.item(p, AB.pick(G.rng, AB.EMBLEMS)); K.gold(p, 4); } });
  A('zeitdehnung', 2, 'Zeitdehnung', 'gear', 'Nach 9 s Kampf greift dein Team 40 % schneller an.', { fx: (S, T, us) => S.after(9, () => us.forEach((u) => u.alive && (u.asP += 0.4))) });
  A('winteratem', 2, 'Atem des Winters', 'flake', 'Feinde beginnen den Kampf 7 s lang um 30 % verlangsamt.', { fx: (S, T) => S.after(0.1, () => S.foes(T).forEach((e) => S.chill(e, 0.3, 7))) });
  A('trophaeen', 2, 'Jagdtrophäen', 'skull', 'Je 3 besiegte Feinde im Kampf bringen 1 Gold.', { fx: (S, T, us) => { let n = 0; S.anyDeath.push((s, t) => { if (t.team !== T && !t.token && ++n % 3 === 0) s.loot(us[0], 1); }); } });
  A('banner2', 2, 'Doppelbanner', 'flag', 'Deine zwei stärksten Synergien zählen dauerhaft je 1 höher.', { now: (K, G, p) => K.bonusTrait(p, 2, 1) });
  A('barfuss', 2, 'Mit bloßen Händen', 'fist', 'Einheiten ohne Gegenstände haben +25 % Leben und +18 % Schaden.', { fx: all((u, S) => { if (!(u.inst.items || []).length) { u.amp += 0.18; S.addHp(u, u.hpMax * 0.25); } }) });

  A('neue_krone', 3, 'Neue Krone', 'crown', 'Du darfst dauerhaft eine Einheit mehr aufstellen.', { slot: 1 });
  A('schatz', 3, 'Königsschatz', 'chest', 'Du erhältst sofort 48 Gold.', { now: (K, G, p) => K.gold(p, 48) });
  A('artefakt', 3, 'Fund der Ahnen', 'gem', 'Du erhältst ein legendäres Artefakt und ein Bauteil.', { now: (K, G, p) => { K.item(p, AB.pick(G.rng, AB.ARTIFACTS)); K.comps(G, p, 1); } });
  A('hort', 3, 'Drachenhort', 'claw', 'Jeder Sieg bringt 3 zusätzliches Gold, jede Niederlage 1.', { win: 3, lose: 1 });
  A('unsterblich', 3, 'Schwur der Unsterblichen', 'skull', 'Die ersten 2 gefallenen Einheiten kehren mit 45 % Leben zurück.', { fx: (S, T, us) => { let n = 2; us.forEach((u) => S.on(u, 'death', (s, x) => { if (n <= 0 || x.sworn) return false; n--; x.sworn = 1; s.revive(x, 0.45, '#ffe6a0'); return true; })); } });
  A('grossmeister', 3, 'Großmeister', 'book', 'Sofort 24 Erfahrung.', { now: (K, G, p) => K.xp(p, 24) });
  A('goldwurf', 3, 'Goldener Wurf', 'dice', 'Neue Läden kosten nur noch 1 Gold.', { cheap: 1 });
  A('sternschmiede', 3, 'Sternenschmiede', 'star', 'Du erhältst eine zufällige 2-Stern-Einheit mit 4 Kosten.', { now: (K, G, p) => K.give(G, p, AB.pick(G.rng, AB.unitsByCost[4]).id, 2) });
  A('himmelszorn', 3, 'Himmelszorn', 'flame', 'Alle 4 s stürzt ein Meteor auf die dichteste Feindgruppe: 160 + 7 % Maximalleben, 0,8 s Betäubung.', { fx: (S, T, us) => S.every(4, () => { const u = us.find((x) => x.alive); if (!u) return; const c = S.dense(u, 1); S.ring(c, 1, '#ff7a3a', 1); S.zone(u, c, 1).forEach((e) => { S.dmg(u, e, 160 + e.hpMax * 0.07, 'm', { item: 1 }); S.stun(e, 0.8); }); }) });
  A('vielfalt', 3, 'Bund der Völker', 'flag', 'Für jede aktive Synergie erhält dein Team +3 % Schaden und +3 % Leben.', { fx: (S, T, us) => { const c = S.traits[T]; let n = 0; for (const k in c) if (AB.traitTier(k, c[k]) >= 0) n++; us.forEach((u) => { u.amp += 0.03 * n; S.addHp(u, u.hpMax * 0.03 * n); }); } });
  A('titan', 3, 'Wachstum des Titanen', 'fist', 'Deine stärkste Einheit hat +55 % Leben und +30 % Schaden.', { fx: (S, T, us) => { const u = strongest(us); if (u) { S.addHp(u, u.hpMax * 0.55); u.amp += 0.3; u.big = 1; } } });
  A('spiegelheer', 3, 'Spiegelheer', 'moon', 'Von deiner stärksten Einheit kämpft ein Spiegelbild mit (45 % Leben, 70 % Angriff).', { fx: (S, T, us) => S.after(0.05, () => { const u = strongest(us); if (u) S.mirror(u); }) });
  A('banner3', 3, 'Banner der Einheit', 'flag', 'Deine stärkste Synergie zählt dauerhaft 2 höher.', { now: (K, G, p) => K.bonusTrait(p, 1, 2) });
  A('beute', 3, 'Beutemeister', 'chest', 'Wildnis-Runden bringen dir ein zusätzliches fertiges Stück. Sofort 1 Bauteil.', { now: (K, G, p) => K.comps(G, p, 1), loot: 1 });

  /* ───────── Kommandanten ───────── */
  const CMD = (AB.CMDS = {});
  const C = (id, name, title, lvl, icon, col, pas, act, desc, cd, x) => (CMD[id] = Object.assign({ id, name, title, lvl, icon, col, pas, act, desc, cd }, x));
  C('sam', 'Sam', 'Der mit der Basecap', 1, 'cap', '#d8402f', 'Die Einheit Sam hat 20 % mehr Leben und verursacht 20 % mehr Schaden.', 'Kappe richten', 'Im nächsten Kampf beginnt dein Team mit einem Schild von 150 und verursacht 12 % mehr Schaden.', 3, { fx: all((u, S) => { if (u.id === 'sam') { S.addHp(u, u.hpMax * 0.2); u.amp += 0.2; } }), use: (K, G, p) => p.next.push('kappe') });
  C('brannt', 'Brannt', 'Der Kriegsherr', 1, 'sword', '#d9603f', 'Dein Team hat 9 % mehr Angriffsschaden.', 'Schlachtruf', 'Im nächsten Kampf greift dein Team 25 % schneller an.', 3, { fx: all((u) => (u.adP += 0.09)), use: (K, G, p) => p.next.push('schlachtruf') });
  C('aurelia', 'Aurelia', 'Die Münzmeisterin', 1, 'coin', '#e0b040', 'Dein Zinslimit steigt auf 6 Gold.', 'Kredit', 'Du erhältst sofort 7 Gold.', 5, { int: 1, use: (K, G, p) => K.gold(p, 7) });
  C('orin', 'Orin', 'Der Runenweise', 1, 'orb', '#5a8fe0', 'Du wählst Segen aus 4 statt 3 Angeboten.', 'Runenflut', 'Im nächsten Kampf hat dein Team +25 Fähigkeitsstärke und +20 Startmana.', 3, { aug: 1, use: (K, G, p) => p.next.push('runenflut') });
  C('sylva', 'Sylva', 'Die Hüterin', 2, 'leaf', '#5fae5a', 'Nach jedem Sieg heilst du 1 Leben.', 'Lebensquell', 'Du heilst 7 Leben.', 5, { winHeal: 1, use: (K, G, p) => K.healP(p, 7) });
  C('tikka', 'Tikka', 'Die Erfinderin', 3, 'gear', '#d08a50', 'Du beginnst mit einem zufälligen Bauteil.', 'Eilauftrag', 'Du erhältst ein zufälliges Bauteil.', 8, { start: (K, G, p) => K.comps(G, p, 1), use: (K, G, p) => K.comps(G, p, 1) });
  C('nyx', 'Nyx', 'Die Schattenhändlerin', 4, 'dice', '#9a62d8', 'Einheiten im Laden sind mit 10 % Chance um 1 Gold verbilligt.', 'Schwarzmarkt', 'Füllt den Laden mit Einheiten, die eine Stufe teurer sind als sonst.', 4, { sale: 0.1, use: (K, G, p) => K.rollShop(G, p, 1) });
  C('voss', 'Voss', 'Der Duellist', 5, 'dagger', '#c84a6a', 'Siegesserien bringen 1 Gold mehr.', 'Herausforderung', 'Im nächsten Kampf hat deine stärkste Einheit +50 % Leben und +40 % Schaden.', 3, { streak: 1, use: (K, G, p) => p.next.push('duell') });
  C('kaela', 'Kaela', 'Die Drachenzähmerin', 6, 'claw', '#e0703a', 'Du erhältst jede dritte Runde 1 zusätzliche Erfahrung.', 'Feuertaufe', 'Du erhältst sofort 5 Erfahrung.', 5, { xp3: 1, use: (K, G, p) => K.xp(p, 5) });
  C('morrgat', 'Morrgat', 'Der Totenfürst', 8, 'skull', '#5fc090', 'Stirbt deine erste Einheit im Kampf, erhebt sich ein Skelett.', 'Zweiter Atem', 'Im nächsten Kampf kehrt deine erste gefallene Einheit mit 70 % Leben zurück.', 3, { fx: (S, T, us) => { let n = 1; S.anyDeath.push((s, t) => { if (t.team === T && !t.token && n-- > 0) s.summon(t, 'skelett', t.cell); }); }, use: (K, G, p) => p.next.push('atem') });
  C('maris', 'Maris', 'Das Gezeitenorakel', 10, 'wave', '#45b5c4', 'Verkaufte Einheiten bringen immer den vollen Preis.', 'Ebenbild', 'Du erhältst eine 1-Stern-Kopie einer zufälligen eigenen Einheit mit höchstens 4 Kosten.', 6, { fullsell: 1, use: (K, G, p) => { const L = p.units.filter((u) => AB.UNITS[u.id].cost <= 4 && u.star < 3); if (!L.length) return false; K.give(G, p, AB.pick(G.rng, L).id, 1); } });
  /* Jeder Kommandant steht selbst als Einheit auf der Bank und taucht nur in seinem eigenen Laden auf. */
  for (const c in CMD) CMD[c].lead = c;
  AB.NEXT = {
    schlachtruf: all((u) => (u.asP += 0.25)),
    runenflut: all((u) => { u.ap += 25; u.mana += 20; }),
    duell: (S, T, us) => { const u = strongest(us); if (u) { S.addHp(u, u.hpMax * 0.5); u.amp += 0.4; u.big = 1; } },
    atem: (S, T, us) => { let n = 1; us.forEach((u) => S.on(u, 'death', (s, x) => { if (n <= 0) return false; n--; s.revive(x, 0.7, '#7fffbe'); return true; })); },
    kappe: all((u, S) => { u.amp += 0.12; S.after(0.05, () => S.shieldRaw(u, 150, 10)); }),
    zorn: all((u) => (u.amp += 0.15)),
    fluch: all((u) => { u.amp -= 0.12; }),
  };

  /* ───────── Schicksalsereignisse ───────── */
  const EV = (AB.EVENTS = []);
  const V = (id, name, icon, text, opts) => EV.push({ id, name, icon, text, opts });
  const o = (t, d, go, ok) => ({ t, d, go, ok });
  V('brunnen', 'Der flüsternde Brunnen', 'drop', 'Zwischen zwei Schlachten hört ihr Stimmen aus einem alten Brunnen. Sie versprechen viel und verlangen wenig.', [
    o('10 Gold hineinwerfen', 'Du erhältst einen fertigen Gegenstand.', (K, G, p) => { K.gold(p, -10); K.item(p, AB.pick(G.rng, AB.CRAFTED)); }, (p) => p.gold >= 10),
    o('Daraus trinken', 'Halbe-halbe: 10 Leben heilen oder 5 verlieren.', (K, G, p) => { if (AB.rnd(G.rng) < 0.5) { K.healP(p, 10); return 'Das Wasser ist klar. Du heilst 10 Leben.'; } K.hurtP(p, 5); return 'Das Wasser schmeckt nach Eisen. Du verlierst 5 Leben.'; }),
    o('Münzen herausfischen', 'Du erhältst 5 Gold.', (K, G, p) => K.gold(p, 5))]);
  V('schmiede', 'Die verlassene Schmiede', 'anvil', 'Die Esse glüht noch. Auf der Werkbank liegt, was der Schmied zurückließ.', [
    o('Bauteile einpacken', 'Du erhältst 2 zufällige Bauteile.', (K, G, p) => K.comps(G, p, 2)),
    o('Werkzeug mitnehmen', 'Du erhältst einen Wandelamboss und einen Runenlöser.', (K, G, p) => { K.item(p, 'amboss'); K.item(p, 'loeser'); }),
    o('Alles verkaufen', 'Du erhältst 9 Gold.', (K, G, p) => K.gold(p, 9))]);
  V('soeldner', 'Söldner am Lagerfeuer', 'helm', 'Drei Gestalten teilen ihr Brot mit euch. Sie suchen Arbeit und sind nicht billig.', [
    o('Den Veteranen anheuern', '8 Gold für eine zufällige 2-Stern-Einheit mit 2 Kosten.', (K, G, p) => { K.gold(p, -8); K.give(G, p, AB.pick(G.rng, AB.unitsByCost[2]).id, 2); }, (p) => p.gold >= 8),
    o('Die Fremde anheuern', '4 Gold für eine zufällige Einheit mit 4 Kosten.', (K, G, p) => { K.gold(p, -4); K.give(G, p, AB.pick(G.rng, AB.unitsByCost[4]).id, 1); }, (p) => p.gold >= 4),
    o('Nur das Brot nehmen', 'Du heilst 4 Leben.', (K, G, p) => K.healP(p, 4))]);
  V('altar', 'Altar der Leere', 'moon', 'Der Stein ist warm wie Haut. Wer hier opfert, wird erhört.', [
    o('Blut opfern', 'Du verlierst 9 Leben und erhältst ein Artefakt.', (K, G, p) => { K.hurtP(p, 9); K.item(p, AB.pick(G.rng, AB.ARTIFACTS)); }, (p) => p.hp > 9),
    o('Gold opfern', '6 Gold: Eine zufällige Synergie deines Teams zählt dauerhaft 1 höher.', (K, G, p) => { K.gold(p, -6); K.bonusTrait(p, 1, 1, G); }, (p) => p.gold >= 6),
    o('Den Altar zerschlagen', 'Du erhältst einen Kronensplitter.', (K, G, p) => K.item(p, 'ks'))]);
  V('lehrmeisterin', 'Die alte Lehrmeisterin', 'book', 'Sie hat drei Könige ausgebildet. Zwei davon hat sie überlebt.', [
    o('Taktik lernen', 'Du erhältst 8 Erfahrung.', (K, G, p) => K.xp(p, 8)),
    o('Härte lernen', 'Deine Einheiten auf dem Feld erhalten dauerhaft +90 Leben.', (K, G, p) => K.perm(p, { hp: 90 })),
    o('Präzision lernen', 'Deine Einheiten auf dem Feld erhalten dauerhaft +10 % Angriff und +10 Fähigkeitsstärke.', (K, G, p) => K.perm(p, { adP: 0.1, ap: 10 }))]);
  V('wuerfel', 'Der Würfelspieler', 'dice', 'Er lächelt mit zu vielen Zähnen und schiebt dir den Becher zu.', [
    o('Hoch setzen', '10 Gold Einsatz: mit 50 % Chance 24 Gold zurück.', (K, G, p) => { K.gold(p, -10); if (AB.rnd(G.rng) < 0.5) { K.gold(p, 24); return 'Doppelsechs! Du streichst 24 Gold ein.'; } return 'Der Becher ist leer. Der Einsatz ist weg.'; }, (p) => p.gold >= 10),
    o('Vorsichtig setzen', '3 Gold Einsatz: mit 70 % Chance ein Bauteil.', (K, G, p) => { K.gold(p, -3); if (AB.rnd(G.rng) < 0.7) { K.comps(G, p, 1); return 'Glück gehabt. Er schiebt dir ein Bauteil zu.'; } return 'Knapp daneben. Du gehst leer aus.'; }, (p) => p.gold >= 3),
    o('Ihm den Beutel stehlen', 'Du erhältst 8 Gold und verlierst 3 Leben.', (K, G, p) => { K.gold(p, 8); K.hurtP(p, 3); })]);
  V('karawane', 'Karawane im Sandsturm', 'chest', 'Die Händler sind froh über jede helfende Hand und zahlen in Waren.', [
    o('Ware aussuchen', 'Du erhältst ein Bauteil und 4 Gold.', (K, G, p) => { K.comps(G, p, 1); K.gold(p, 4); }),
    o('Seltenes kaufen', '14 Gold: ein fertiger Gegenstand und ein Bauteil.', (K, G, p) => { K.gold(p, -14); K.item(p, AB.pick(G.rng, AB.CRAFTED)); K.comps(G, p, 1); }, (p) => p.gold >= 14),
    o('Nach Abbildern fragen', 'Du erhältst eine Abbildkugel.', (K, G, p) => K.item(p, 'abbild'))]);
  V('ruine', 'Bibliothek unter der Erde', 'book', 'Regale bis zur Decke, und irgendwo schlägt eine Seite von selbst um.', [
    o('Den Seiten folgen', 'Du erhältst einen zufälligen Silber-Segen.', (K, G, p) => 'Du erhältst: ' + AUG[K.randAug(G, p, 1)].name + '.'),
    o('Wappenrollen suchen', 'Du erhältst ein zufälliges Emblem.', (K, G, p) => K.item(p, AB.pick(G.rng, AB.EMBLEMS))),
    o('Bücher verkaufen', 'Du erhältst 7 Gold.', (K, G, p) => K.gold(p, 7))]);
  V('verletzt', 'Verwundeter Greif', 'claw', 'Ein Flügel ist gebrochen. Seine Augen sind es nicht.', [
    o('Ihn pflegen', 'Du zahlst 5 Gold. Dein Team verursacht im nächsten Kampf 15 % mehr Schaden, und du heilst 6 Leben.', (K, G, p) => { K.gold(p, -5); p.next.push('zorn'); K.healP(p, 6); }, (p) => p.gold >= 5),
    o('Federn sammeln', 'Du erhältst einen Sehnenbogen und ein weiteres Bauteil.', (K, G, p) => { K.item(p, 'bo'); K.comps(G, p, 1); }),
    o('Weiterziehen', 'Du erhältst 3 Erfahrung und 3 Gold.', (K, G, p) => { K.xp(p, 3); K.gold(p, 3); })]);
  V('zwilling', 'Der Spiegelsee', 'wave', 'Euer Spiegelbild winkt, bevor ihr es tut.', [
    o('Die Hand reichen', 'Du erhältst eine Kopie einer zufälligen eigenen Einheit.', (K, G, p) => { const L = p.units.filter((u) => u.star < 3); if (L.length) K.give(G, p, AB.pick(G.rng, L).id, 1); else K.gold(p, 4); }),
    o('Hineinspringen', 'Alle fertigen Gegenstände im Lager werden zu anderen, dazu 1 Bauteil.', (K, G, p) => { p.items = p.items.map((i) => (AB.CRAFTED.includes(i) ? AB.pick(G.rng, AB.CRAFTED) : i)); K.comps(G, p, 1); }),
    o('Steine werfen', 'Du erhältst 6 Gold.', (K, G, p) => K.gold(p, 6))]);
  V('geist', 'Der König ohne Krone', 'crown', '„Sie zerbrach in meinen Händen“, sagt der Geist. „Nimm, was übrig ist.“', [
    o('Einen Splitter nehmen', 'Du erhältst einen Kronensplitter und 2 Gold.', (K, G, p) => { K.item(p, 'ks'); K.gold(p, 2); }),
    o('Seinen Schwur ablegen', 'Du verlierst 6 Leben und erhältst 2 Kronensplitter.', (K, G, p) => { K.hurtP(p, 6); K.item(p, 'ks'); K.item(p, 'ks'); }, (p) => p.hp > 6 && p.hp <= 60),
    o('Ihm zuhören', 'Du erhältst 7 Erfahrung.', (K, G, p) => K.xp(p, 7))]);
  V('markt', 'Nachtmarkt', 'coin', 'Laternen, Gewürze, Gerüchte. Heute Nacht hat alles seinen Preis.', [
    o('Rüstzeug kaufen', '5 Gold: Kettenhemd und Riesengürtel.', (K, G, p) => { K.gold(p, -5); K.item(p, 'ke'); K.item(p, 'gu'); }, (p) => p.gold >= 5),
    o('Waffen kaufen', '5 Gold: Klingenrohling und Glückshandschuh.', (K, G, p) => { K.gold(p, -5); K.item(p, 'sw'); K.item(p, 'ha'); }, (p) => p.gold >= 5),
    o('Magisches kaufen', '5 Gold: Runenstab und Manakristall.', (K, G, p) => { K.gold(p, -5); K.item(p, 'sta'); K.item(p, 'kr'); }, (p) => p.gold >= 5),
    o('Nur schauen', 'Du erhältst 3 Gold.', (K, G, p) => K.gold(p, 3))]);

  /* ───────── Regeln für besondere Partien ───────── */
  AB.MUTS = {
    reich: { id: 'reich', pay: 0.05, name: 'Goldrausch', icon: 'coin', desc: 'Alle erhalten 2 zusätzliches Gold pro Runde.', income: 2 },
    riesen: { id: 'riesen', pay: 0.1, name: 'Land der Riesen', icon: 'fist', desc: 'Alle Einheiten haben 40 % mehr Leben.', fx: all((u, S) => S.addHp(u, u.hpMax * 0.4)) },
    magie: { id: 'magie', pay: 0.1, name: 'Wilde Magie', icon: 'orb', desc: 'Alle Einheiten haben +30 Startmana und +25 Fähigkeitsstärke.', fx: all((u) => { u.mana += 30; u.ap += 25; }) },
    hast: { id: 'hast', pay: 0.1, name: 'Blutrausch', icon: 'bolt', desc: 'Alle Einheiten greifen 35 % schneller an.', fx: all((u) => (u.asP += 0.35)) },
    arsenal: { id: 'arsenal', pay: 0.05, name: 'Volles Arsenal', icon: 'sword', desc: 'Alle beginnen mit einem fertigen Gegenstand.', start: (K, G, p) => K.item(p, AB.pick(G.rng, AB.CRAFTED)) },
    splitter: { id: 'splitter', pay: 0.05, name: 'Splitterregen', icon: 'crown', desc: 'Alle beginnen mit einem Kronensplitter.', start: (K, G, p) => K.item(p, 'ks') },
    glas: { id: 'glas', pay: 0.15, name: 'Gläserne Heere', icon: 'gem', desc: 'Alle Einheiten verursachen 30 % mehr Schaden und haben 15 % weniger Leben.', fx: all((u, S) => { u.amp += 0.3; S.addHp(u, -u.hpMax * 0.15); }) },
    enge: { id: 'enge', pay: 0.05, name: 'Große Heere', icon: 'flag', desc: 'Alle dürfen eine Einheit mehr aufstellen.', slot: 1 },
    prisma: { id: 'prisma', pay: 0.05, name: 'Prismatische Zeiten', icon: 'star', desc: 'Alle Segen sind prismatisch.', prism: 1 },
    hart: { id: 'hart', pay: 0.15, name: 'Kurzer Prozess', icon: 'heart', desc: 'Alle beginnen mit 60 Leben.', hp: 60 },
    /* Nur du bist betroffen: schwerer, dafür mehr Lohn */
    mager: { id: 'mager', pay: 0.3, me: 1, name: 'Magere Jahre', icon: 'coin', desc: 'Du erhältst 1 Gold weniger pro Runde.', income: -1 },
    karg: { id: 'karg', pay: 0.25, me: 1, name: 'Karger Laden', icon: 'chest', desc: 'Dein Laden zeigt nur 4 Einheiten.', cards: -1 },
    stumm: { id: 'stumm', pay: 0.2, me: 1, name: 'Stummer Anführer', icon: 'cap', desc: 'Du kannst die Fähigkeit deines Kommandanten nicht einsetzen.', mute: 1 },
    macht: { id: 'macht', pay: 0.4, me: 1, name: 'Übermacht', icon: 'skull', desc: 'Alle Gegner haben 5 % mehr Leben und Angriffsschaden.', foe: 0.05 },
  };

  /* ───────── Schwierigkeit ───────── */
  AB.DIFFS = [
    { name: 'Lehrling', desc: 'Gegner handeln gemütlich und sind 3 % schwächer. Gut zum Lernen.', skill: 0.3, gold: -1, pw: -0.03, xp: 0.7, luck: 0.2 },
    { name: 'Krieger', desc: 'Fähige Gegner, 12 % stärker und mit 1 Gold mehr pro Runde.', skill: 0.8, gold: 1, pw: 0.12, xp: 1, luck: 0.7 },
    { name: 'Veteran', desc: 'Gegner bauen gezielt, sind 22 % stärker und erhalten 2 Gold mehr. Talente helfen sehr.', skill: 0.9, gold: 2, pw: 0.22, xp: 1.4, luck: 1.1 },
    { name: 'Meister', desc: 'Gegner sind 37 % stärker und erhalten 6 Gold mehr. Ohne Talente und Ausrüstung kaum zu schaffen.', skill: 1, gold: 6, pw: 0.37, xp: 1.9, luck: 1.8 },
    { name: 'Kronenprüfung', desc: 'Gegner sind 50 % stärker und erhalten 8 Gold mehr. Auch voll ausgerüstet eine harte Prüfung.', skill: 1, gold: 8, pw: 0.5, xp: 2.6, luck: 2.4 },
  ];

  /* ───────── Wildnis-Runden ───────── */
  const m = (id, star, c, r) => ({ id, star, c, r });
  AB.PVE = {
    '1-1': { name: 'Splitterschleime', team: [m('schleim', 1, 2, 0), m('schleim', 1, 4, 0)], loot: { comp: 1, gold: 2 } },
    '1-2': { name: 'Koboldspäher', team: [m('kobold', 1, 2, 0), m('kobold', 1, 4, 0), m('koboldwerfer', 1, 3, 2)], loot: { comp: 1, gold: 2 } },
    '1-3': { name: 'Koboldlager', team: [m('kobold', 1, 1, 0), m('kobold', 1, 3, 0), m('kobold', 1, 5, 0), m('koboldwerfer', 1, 2, 2), m('koboldwerfer', 1, 4, 2)], loot: { comp: 2, unit: 2 } },
    2: { name: 'Wolfsrudel', team: [m('leitwolf', 1, 3, 1), m('wolf', 1, 1, 0), m('wolf', 1, 2, 0), m('wolf', 1, 4, 0), m('wolf', 1, 5, 0)], loot: { comp: 3, gold: 3 } },
    3: { name: 'Steingolems', team: [m('steingolem', 1, 1, 0), m('steingolem', 1, 3, 0), m('steingolem', 1, 5, 0)], loot: { comp: 3, gold: 5 } },
    4: { name: 'Harpyiennest', team: [m('harpyienkoenigin', 1, 3, 2), m('harpyie', 1, 1, 1), m('harpyie', 1, 5, 1), m('harpyie', 1, 0, 2), m('harpyie', 1, 6, 2)], loot: { full: 1, comp: 2, gold: 6 } },
    5: { name: 'Der Älteste Drache', team: [m('aeltester', 1, 3, 1)], loot: { art: 1, gold: 10 } },
    6: { name: 'Leerenbrut', team: [m('kronenfresser', 1, 3, 2), m('leerenbrut', 1, 1, 0), m('leerenbrut', 1, 5, 0)], loot: { art: 1, full: 1, gold: 12 } },
  };

  AB.ARENAS = [
    { id: 'weihnacht', name: 'Weihnachtsdorf', lvl: 1, a: '#4f6c7b', b: '#5f7f8e', bg: '#1a3440', edge: '#0c1a22', glow: '#ffffff', snow: 1 },
    { id: 'heide', name: 'Nebelheide', lvl: 1, a: '#2f4a3f', b: '#3a5a4a', bg: '#16241f', edge: '#0d1613', glow: '#9fd8b0' },
    { id: 'glut', name: 'Glutkessel', lvl: 3, a: '#4e322b', b: '#5e3d33', bg: '#241512', edge: '#150b09', glow: '#ff9a5a' },
    { id: 'eis', name: 'Eisspiegel', lvl: 5, a: '#34506a', b: '#406079', bg: '#15222e', edge: '#0b141d', glow: '#b0e4ff' },
    { id: 'leere', name: 'Rand der Leere', lvl: 7, a: '#3d3358', b: '#4a3f69', bg: '#1a1428', edge: '#0f0b19', glow: '#c0a0ff' },
    { id: 'garten', name: 'Königsgarten', lvl: 9, a: '#5a5636', b: '#696440', bg: '#25240f', edge: '#171608', glow: '#ffe68a' },
  ];

  /* ───────── Erfolge: test(meta, partie) ───────── */
  AB.ACH = [
    ['erste', 'Erste Schritte', 'Beende eine Partie.', (M) => M.games >= 1],
    ['sieg', 'Neue Krone', 'Gewinne eine Partie.', (M) => M.wins >= 1],
    ['sieg5', 'Dynastie', 'Gewinne 5 Partien.', (M) => M.wins >= 5],
    ['top4', 'Unter den Besten', 'Erreiche 5-mal die obere Hälfte.', (M) => M.top4 >= 5],
    ['vet', 'Veteran', 'Gewinne auf „Veteran“ oder höher.', (M, g) => g && g.place === 1 && g.diff >= 2],
    ['krone', 'Kronenprüfung bestanden', 'Gewinne auf „Kronenprüfung“.', (M, g) => g && g.place === 1 && g.diff >= 4],
    ['stern3', 'Drei Sterne', 'Verschmelze eine Einheit auf 3 Sterne.', (M, g) => g && g.s3 >= 1],
    ['stern3x3', 'Sternenhimmel', 'Besitze in einer Partie drei 3-Stern-Einheiten.', (M, g) => g && g.s3 >= 3],
    ['legende3', 'Unmöglich', 'Bringe eine Einheit mit 4 oder 5 Kosten auf 3 Sterne.', (M, g) => g && g.s3hi >= 1],
    ['prisma', 'Reines Blut', 'Aktiviere eine Synergie auf der höchsten Stufe.', (M, g) => g && g.maxTrait],
    ['bunt', 'Bund der Völker', 'Habe 8 Synergien gleichzeitig aktiv.', (M, g) => g && g.nTrait >= 8],
    ['reich', 'Schatzkammer', 'Besitze 80 Gold auf einmal.', (M, g) => g && g.maxGold >= 80],
    ['serie', 'Unaufhaltsam', 'Gewinne 8 Kämpfe in Folge.', (M, g) => g && g.bestStreak >= 8],
    ['knapp', 'Auf Messers Schneide', 'Gewinne eine Partie mit höchstens 10 Leben.', (M, g) => g && g.place === 1 && g.hp <= 10],
    ['makellos', 'Makellos', 'Gewinne eine Partie mit mindestens 70 Leben.', (M, g) => g && g.place === 1 && g.hp >= 70],
    ['drache', 'Drachentöter', 'Besiege den Ältesten Drachen.', (M, g) => g && g.boss5],
    ['fresser', 'Kronenretter', 'Besiege den Kronenfresser.', (M, g) => g && g.boss6],
    ['schmied', 'Schmiedekunst', 'Baue 8 Gegenstände in einer Partie.', (M, g) => g && g.crafted >= 8],
    ['wucht', 'Verheerend', 'Verursache mit einer Einheit 15.000 Schaden in einem Kampf.', (M, g) => g && g.maxDmg >= 15000],
    ['taeglich', 'Tagewerk', 'Beende eine Tagesprüfung.', (M, g) => g && g.daily],
    ['kommandos', 'Viele Banner', 'Spiele mit 5 verschiedenen Kommandanten.', (M) => Object.keys(M.cmds || {}).length >= 5],
    ['sammler', 'Kenner', 'Stelle 40 verschiedene Einheiten auf.', (M) => Object.keys(M.seen || {}).length >= 40],
  ].map(([id, name, desc, test]) => ({ id, name, desc, test }));

  AB.NAMES = ['Isolde', 'Graubart', 'Kiran', 'Welf', 'Runa', 'Thaddäus', 'Mirelle', 'Osric', 'Yara', 'Balduin', 'Senna', 'Ragnhild', 'Corvin', 'Elowen', 'Hagen', 'Tamsin'];
  /* Feature-Wünsche an Kim: ab Stufe from + 1 ein Kronkorken je Ruhmstufe, cost davon ergeben einen Wunsch. Gespeichert werden nur die Wünsche */
  AB.WISH = { from: 10, cost: 10, max: 280 };
  AB.caps = (M) => Math.max(0, AB.accLevel(M.xp).l - AB.WISH.from - AB.WISH.cost * (M.wish || []).length);
  AB.wishClean = (L) => (Array.isArray(L) ? L : []).filter((w) => w && typeof w.x === 'string' && w.x.trim()).slice(0, 500).map((w) => ({ t: Math.min(1e14, Math.max(0, Math.floor(+w.t) || 0)), x: w.x.slice(0, AB.WISH.max) }));
  AB.accLevel = (xp) => { let l = 1, n = 100; while (xp >= n) { xp -= n; l++; n = 100 + (l - 1) * 60; } return { l, xp, n }; };
})(globalThis.AB);
