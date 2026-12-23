/* Gegenstände: 9 Bauteile, 45 Kombinationen, 8 Artefakte, 3 Werkzeuge.
   st = Werte (adP/asP/crit/amp/dr/vamp als Anteil), ap(S,u) = Effekt zu Kampfbeginn. */
(function (AB) {
  'use strict';
  const IT = (AB.ITEMS = {}), REC = (AB.RECIPES = {});
  const C = (id, name, icon, col, st, desc) => (IT[id] = { id, name, icon, col, st, desc, comp: 1 });
  C('sw', 'Klingenrohling', 'sword', '#d9725a', { adP: 0.12 }, '+12 % Angriffsschaden');
  C('sta', 'Runenstab', 'orb', '#6a9cff', { ap: 12 }, '+12 Fähigkeitsstärke');
  C('bo', 'Sehnenbogen', 'bow', '#d8c25a', { asP: 0.12 }, '+12 % Angriffstempo');
  C('kr', 'Manakristall', 'gem', '#5ab8e8', { mana: 12 }, '+12 Startmana');
  C('ke', 'Kettenhemd', 'shield', '#b0a080', { arm: 20 }, '+20 Rüstung');
  C('ma', 'Bannmantel', 'cloak', '#c070d0', { mr: 20 }, '+20 Magieresistenz');
  C('gu', 'Riesengürtel', 'belt', '#7ab860', { hp: 160 }, '+160 Leben');
  C('ha', 'Glückshandschuh', 'glove', '#e8a0b0', { crit: 0.15 }, '+15 % Kritchance');
  C('ks', 'Kronensplitter', 'crown', '#ffd65a', { hp: 60 }, 'Verbindet sich zu Emblemen und zur Splitterkrone.');

  const R = (a, b, id, name, st, desc, ap, x) => { IT[id] = Object.assign({ id, name, st, desc, ap, from: [a, b], col: IT[a].col, col2: IT[b].col, icon: IT[a].icon, icon2: IT[b].icon }, x); REC[[a, b].sort().join('+')] = id; };
  const on = (h, f) => (S, u) => S.on(u, h, f);

  R('sw', 'sw', 'weltenspalter', 'Weltenspalter', { adP: 0.5, amp: 0.1 }, '+50 % Angriffsschaden, +10 % Schaden.');
  R('sw', 'sta', 'blutpakt', 'Blutpakt', { adP: 0.18, ap: 20, vamp: 0.15 }, '15 % Lebensraub. Die Hälfte der Heilung erhält auch der schwächste Verbündete.', on('dealt', (S, u, t, d) => S.healRaw(u, S.hurt(u), d * 0.075, 1)));
  R('sw', 'bo', 'riesentoeter', 'Riesentöter', { adP: 0.2, ap: 15, asP: 0.15 }, '+22 % Schaden gegen Ziele mit über 1500 Leben.', on('amp', (S, u, t) => (t.hpMax > 1500 ? 0.22 : 0)));
  R('sw', 'kr', 'stromspeer', 'Speer der Strömung', { adP: 0.2, mana: 15 }, 'Angriffe geben 5 zusätzliches Mana.', on('hit', (S, u) => S.mana(u, 5)));
  R('sw', 'ke', 'schattenplatte', 'Schattenplatte', { adP: 0.2, arm: 25 }, 'Unter 60 % Leben: 1 s unangreifbar, danach dauerhaft +25 % Angriffstempo.', (S, u) => S.low(u, 0.6, (s, x) => { s.hide(x, 1); x.asP += 0.25; }));
  R('sw', 'ma', 'blutduerster', 'Blutdürster', { adP: 0.2, mr: 20, vamp: 0.2 }, '20 % Lebensraub. Unter 40 % Leben ein Schild von 25 % des Maximallebens.', (S, u) => S.low(u, 0.4, (s, x) => s.shieldRaw(x, x.hpMax * 0.25, 5)));
  R('sw', 'gu', 'titanenhammer', 'Titanenhammer', { adP: 0.2, hp: 200 }, 'Unter 60 % Leben: +25 % Maximalleben und +25 % Angriffsschaden.', (S, u) => S.low(u, 0.6, (s, x) => { s.addHp(x, x.hpMax * 0.25); x.adP += 0.25; }));
  R('sw', 'ha', 'klingenherz', 'Klingenherz', { adP: 0.32, crit: 0.35, abilCrit: 1 }, '+32 % Angriff, +35 % Krit. Fähigkeiten können kritisch treffen.');
  R('sta', 'sta', 'erzhut', 'Hut des Erzmagiers', { ap: 60, amp: 0.12 }, '+60 Fähigkeitsstärke, +12 % Schaden.');
  R('sta', 'bo', 'wutklinge', 'Wutklinge', { ap: 15, asP: 0.12 }, 'Jeder Angriff gibt dauerhaft +5 % Angriffstempo.', on('hit', (S, u) => (u.asP += 0.05)));
  R('sta', 'kr', 'erzstab', 'Stab der Ewigkeit', { ap: 25, mana: 15 }, 'Alle 5 s +22 Fähigkeitsstärke.', (S, u) => S.every(5, () => u.alive && (u.ap += 22)));
  R('sta', 'ke', 'kronenschild', 'Runenschild', { ap: 25, arm: 20 }, 'Beginnt 8 s lang mit einem Schild von 30 % des Lebens.', (S, u) => S.after(0.05, () => S.shieldRaw(u, u.hpMax * 0.3, 8)));
  R('sta', 'ma', 'ionenkern', 'Bannkern', { ap: 20, mr: 25 }, 'Feinde im Umkreis von 2 Feldern haben 30 % weniger Magieresistenz.', (S, u) => S.on(u, 'tick', (s, x) => s.zone(x, x.cell, 2).forEach((e) => s.shred(e, 'mr', 0.3, 1))));
  R('sta', 'gu', 'hoellenfibel', 'Höllenfibel', { ap: 25, hp: 180 }, 'Fähigkeitsschaden verbrennt 1,2 % Leben pro Sekunde und halbiert Heilung für 5 s.', on('dealt', (S, u, t, d, o) => { if (o.abil && !o.dot) { S.burn(u, t, 0.012, 5); S.wound(t, 5); } }));
  R('sta', 'ha', 'juwelenhand', 'Juwelenhandschuh', { ap: 35, crit: 0.35, abilCrit: 1 }, '+35 Fähigkeitsstärke, +35 % Krit. Fähigkeiten können kritisch treffen.');
  R('bo', 'bo', 'schnellfeuer', 'Schnellfeuerbogen', { asP: 0.5, rng: 1, amp: 0.05 }, '+50 % Angriffstempo, +1 Reichweite, +5 % Schaden.');
  R('bo', 'kr', 'statikklinge', 'Statikklinge', { asP: 0.22, ap: 15, mana: 12 }, 'Jeder 3. Angriff entlädt 45 magischen Schaden auf 4 Feinde und senkt Magieresistenz um 25 %.', (S, u) => { let n = 0; S.on(u, 'hit', (s, a, t) => { if (++n % 3 === 0) s.chain(a, t, 4, '#ffe65a').forEach((e) => { s.dmg(a, e, 45, 'm', { item: 1 }); s.shred(e, 'mr', 0.25, 4); }); }); });
  R('bo', 'ke', 'titanenschwur', 'Titanenschwur', { asP: 0.12, arm: 20 }, 'Austeilen und Einstecken stapelt +2 % Angriff und +1 Fähigkeitsstärke (25-mal). Voll: +25 Rüstung und Magieresistenz.', (S, u) => { let n = 0; const f = () => { if (n >= 25) return; n++; u.adP += 0.02; u.ap += 1; if (n === 25) { u.arm += 25; u.mr += 25; } }; S.on(u, 'hit', f); S.on(u, 'hurt', f); });
  R('bo', 'ma', 'zwillingswind', 'Zwillingswind', { asP: 0.18, mr: 20, adP: 0.15 }, 'Angriffe treffen einen zweiten Feind für 55 % Angriffsschaden.', on('hit', (S, u, t) => { const e = S.near(u, 4).find((x) => x !== t && AB.DIST[x.cell][t.cell] <= 3); if (e) S.bolt(u, e, '#d8f0ff', () => S.dmg(u, e, S.ad(u) * 0.55, 'p', { item: 1 })); }));
  R('bo', 'gu', 'wolfszahn', 'Wolfszahn', { asP: 0.15, hp: 180, ap: 10 }, 'Nach jeder Fähigkeit 5 s lang +45 % Angriffstempo.', on('cast', (S, u) => S.buff(u, { asP: 0.45 }, 5)));
  R('bo', 'ha', 'letzterhauch', 'Letzter Hauch', { asP: 0.22, adP: 0.18, crit: 0.2 }, 'Treffer senken Rüstung 4 s lang um 30 %.', on('hit', (S, u, t) => S.shred(t, 'arm', 0.3, 4)));
  R('kr', 'kr', 'blauquell', 'Blauer Quell', { mana: 25, ap: 15, manaCost: -10 }, 'Fähigkeiten kosten 10 weniger Mana. Nach jedem Zauber 10 Mana zurück.', on('cast', (S, u) => S.after(1.05, () => S.mana(u, 10))));
  R('kr', 'ke', 'banner', 'Banner der Wacht', { mana: 12, arm: 20, ap: 10 }, 'Zu Beginn erhalten Verbündete im Umkreis von 2 Feldern 10 s lang einen Schild von 220.', (S, u) => S.after(0.05, () => S.allies(u, 2).forEach((a) => S.shieldRaw(a, 220, 10))));
  R('kr', 'ma', 'wandelhelm', 'Wandelhelm', { mana: 15, mr: 20 }, 'Nahkämpfer: +35 Rüstung und Magieresistenz. Fernkämpfer: +20 Fähigkeitsstärke und alle 3 s 10 Mana.', (S, u) => { if (u.rng < 3) { u.arm += 35; u.mr += 35; } else { u.ap += 20; S.every(3, () => S.mana(u, 10)); } });
  R('kr', 'gu', 'erloesung', 'Erlösung', { mana: 12, hp: 200 }, 'Heilt alle 5 s Verbündete im Umkreis von 2 Feldern um 13 % ihres fehlenden Lebens.', (S, u) => S.every(5, () => u.alive && S.allies(u, 2).forEach((a) => S.healRaw(u, a, (a.hpMax - a.hp) * 0.13))));
  R('kr', 'ha', 'gerechtehand', 'Hand der Gerechtigkeit', { mana: 12, crit: 0.2, adP: 0.2, ap: 20, vamp: 0.12 }, '+20 % Angriff, +20 Fähigkeitsstärke, 12 % Lebensraub.');
  R('ke', 'ke', 'dornenpanzer', 'Dornenpanzer', { arm: 60, dr: 0.05 }, 'Wer den Träger angreift, erleidet 45 magischen Schaden.', on('hurt', (S, u, a, d, o) => { if (o.basic && a) S.dmg(u, a, 45, 'm', { item: 1, noVamp: 1 }); }));
  R('ke', 'ma', 'wasserspeier', 'Wasserspeier', { arm: 30, mr: 30 }, '+12 Rüstung und Magieresistenz für jeden Feind, der den Träger angreift.', (S, u) => { let last = 0; S.on(u, 'tick', (s, x) => { const n = s.enemies(x).filter((e) => e.target === x).length * 12; x.arm += n - last; x.mr += n - last; last = n; }); });
  R('ke', 'gu', 'sonnenglut', 'Sonnenglut', { arm: 20, hp: 200 }, 'Verbrennt alle 2 s Feinde im Umkreis von 2 Feldern (1 % Leben pro Sekunde) und halbiert Heilung.', (S, u) => S.every(2, () => u.alive && S.zone(u, u.cell, 2).forEach((e) => { S.burn(u, e, 0.01, 3); S.wound(e, 3); })));
  R('ke', 'ha', 'standherz', 'Standhaftes Herz', { arm: 20, crit: 0.15, hp: 220, dr: 0.08 }, '8 % weniger Schaden, über 50 % Leben sogar 18 %.', on('guard', (S, u) => (u.hp > u.hpMax / 2 ? 0.1 : 0)));
  R('ma', 'ma', 'drachenklaue', 'Drachenklaue', { mr: 65 }, 'Heilt alle 2 s 4,5 % des Maximallebens.', (S, u) => S.every(2, () => u.alive && S.healRaw(u, u, u.hpMax * 0.045)));
  R('ma', 'gu', 'abendhuelle', 'Abendhülle', { mr: 20, hp: 200 }, 'Feinde im Umkreis von 2 Feldern haben 30 % weniger Rüstung. Der Träger erhält 12 s lang +25 Resistenzen.', (S, u) => { S.buff(u, { arm: 25, mr: 25 }, 12); S.on(u, 'tick', (s, x) => s.zone(x, x.cell, 2).forEach((e) => s.shred(e, 'arm', 0.3, 1))); });
  R('ma', 'ha', 'quecksilber', 'Quecksilber', { mr: 20, crit: 0.2, asP: 0.25 }, '14 s lang immun gegen Betäubung. Alle 2 s +3 % Angriffstempo.', (S, u) => { u.ccImm = 14; S.every(2, () => (u.asP += 0.03)); });
  R('gu', 'gu', 'kriegsharnisch', 'Kriegsharnisch', { hp: 550, hpP: 0.1 }, '+550 Leben und +10 % Maximalleben.');
  R('gu', 'ha', 'zerschmetterer', 'Zerschmetterer', { hp: 160, crit: 0.2, asP: 0.15, ap: 15 }, '+22 % Schaden gegen Ziele über 50 % Leben.', on('amp', (S, u, t) => (t.hp > t.hpMax / 2 ? 0.22 : 0)));
  R('ha', 'ha', 'diebeshand', 'Diebeshandschuhe', { crit: 0.2, hp: 150 }, 'Leiht sich jeden Kampf 2 zufällige fertige Gegenstände.', (S, u) => { const L = AB.CRAFTED.filter((x) => x !== 'diebeshand'); u.borrowed = [0, 1].map(() => L[Math.floor(S.r() * L.length)]); u.borrowed.forEach((id) => S.applyItem(u, id)); });

  const E = (c, tr) => { const T = AB.TRAITS[tr]; R('ks', c, 'emblem_' + tr, 'Emblem: ' + T.name, { hp: 100 }, 'Der Träger zählt zusätzlich als ' + T.name + '.', null, { trait: tr, icon: T.icon, icon2: null, col: T.col, col2: '#ffd65a' }); };
  E('sw', 'klinge'); E('sta', 'magier'); E('bo', 'uhrwerk'); E('kr', 'sterne'); E('ke', 'ritter'); E('ma', 'gezeiten'); E('gu', 'wald'); E('ha', 'schatten');
  R('ks', 'ks', 'splitterkrone', 'Splitterkrone', { hp: 250, amp: 0.08 }, 'Du darfst eine Einheit mehr aufstellen. Der Träger erhält +250 Leben und +8 % Schaden.', null, { slot: 1, icon2: null });

  const A = (id, name, icon, col, st, desc, ap) => (IT[id] = { id, name, icon, col, col2: '#fff0b0', st, desc, ap, art: 1 });
  A('phoenixherz', 'Phönixherz', 'flame', '#ff8a3c', { hp: 300 }, 'Kehrt einmal pro Kampf mit 60 % Leben zurück.', (S, u) => { let n = 1; S.on(u, 'death', (s, x) => { if (n-- <= 0) return false; s.revive(x, 0.6, '#ffb04a'); return true; }); });
  A('zeitglas', 'Zeitglas', 'gear', '#e8c87a', { mana: 20, ap: 20 }, 'Nach jedem Zauber kehrt die Hälfte des Manas zurück.', on('cast', (S, u) => S.after(1.05, () => S.mana(u, u.m1 * 0.5))));
  A('weltenwurzel', 'Weltenwurzel', 'leaf', '#7ad05a', { hp: 900 }, '+900 Leben und 2 % Regeneration pro Sekunde.', on('tick', (S, u) => S.healRaw(u, u, u.hpMax * 0.01, 1)));
  A('sternenherz', 'Sternenherz', 'star', '#f0b0ff', { ap: 80, mana: 200 }, '+80 Fähigkeitsstärke. Beginnt mit vollem Mana.');
  A('koenigsmoerder', 'Königsmörder', 'dagger', '#e05a5a', { adP: 0.4, crit: 0.2 }, 'Jeder Kill gibt dauerhaft im Kampf +25 % Angriff und heilt 20 %.', on('kill', (S, u) => { u.adP += 0.25; S.healRaw(u, u, u.hpMax * 0.2); }));
  A('leerenspiegel', 'Spiegel der Leere', 'moon', '#9a6aff', { hp: 200, asP: 0.2 }, 'Ein Spiegelbild kämpft mit: gleiche Einheit mit 45 % Leben und 70 % Angriff.', (S, u) => S.after(0.05, () => S.mirror(u)));
  A('goldgans', 'Goldene Gans', 'coin', '#ffd65a', { hp: 250, asP: 0.25 }, 'Kills des Trägers geben mit 40 % Chance 1 Gold.', on('kill', (S, u) => S.r() < 0.4 && S.loot(u, 1)));
  A('sturmhorn', 'Sturmhorn', 'bolt', '#ffe65a', { asP: 0.35, adP: 0.2 }, 'Jeder 5. Angriff betäubt alle Feinde um das Ziel 0,8 s lang und verursacht 120 magischen Schaden.', (S, u) => { let n = 0; S.on(u, 'hit', (s, a, t) => { if (++n % 5 === 0) { s.ring(t.cell, 1, '#ffe65a'); s.zone(a, t.cell, 1).forEach((e) => { s.stun(e, 0.8); s.dmg(a, e, 120, 'm', { item: 1 }); }); } }); });

  const W = (id, name, icon, col, desc) => (IT[id] = { id, name, icon, col, desc, tool: 1, st: {} });
  W('loeser', 'Runenlöser', 'magnet', '#9ad0ff', 'Auf eine Einheit ziehen: Alle ihre Gegenstände kehren ins Lager zurück.');
  W('amboss', 'Wandelamboss', 'anvil', '#ffb070', 'Auf eine Einheit ziehen: Jeder fertige Gegenstand wird zu einem zufälligen anderen.');
  W('abbild', 'Abbildkugel', 'orb', '#d0a0ff', 'Auf eine Einheit mit höchstens 3 Kosten ziehen: Du erhältst eine 1-Stern-Kopie.');

  AB.COMPS = ['sw', 'sta', 'bo', 'kr', 'ke', 'ma', 'gu', 'ha'];
  AB.CRAFTED = Object.values(IT).filter((x) => x.from && !x.trait && !x.slot).map((x) => x.id);
  AB.EMBLEMS = Object.values(IT).filter((x) => x.trait).map((x) => x.id);
  AB.ARTIFACTS = Object.values(IT).filter((x) => x.art).map((x) => x.id);
  AB.TOOLS = ['loeser', 'amboss', 'abbild'];
  AB.combine = (a, b) => REC[[a, b].sort().join('+')];
  /* Für KI und Empfehlungen: wofür taugt ein Gegenstand? */
  AB.itemRole = (id) => {
    const i = IT[id], s = i.st || {};
    const t = (s.hp || 0) / 160 + (s.arm || 0) / 20 + (s.mr || 0) / 20 + (s.dr || 0) * 12;
    const p = (s.adP || 0) / 0.12 + (s.asP || 0) / 0.12 + (s.crit || 0) / 0.15 + (s.rng || 0);
    const m = (s.ap || 0) / 12 + (s.mana || 0) / 14;
    return { t, p, m };
  };
})(globalThis.AB);
