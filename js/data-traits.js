/* Synergien. apply(S, team, us, i, all): us = Träger, i = Stufe (0-basiert), all = ganzes Team. */
(function (AB) {
  'use strict';
  const TR = (AB.TRAITS = {});
  const add = (id, name, kind, icon, col, steps, desc, tiers, apply) => (TR[id] = { id, name, kind, icon, col, steps, desc, tiers, apply });

  /* ── Herkunft ── */
  add('glut', 'Glutgeborene', 'Herkunft', 'flame', '#ff7a3a', [2, 4, 6, 8],
    'Schaden der Glutgeborenen setzt Feinde 4 s lang in Brand. Brand nimmt pro Sekunde einen Teil des maximalen Lebens.',
    ['0,8 % Brand, +7 % Schaden', '1,4 % Brand, +18 % Schaden', '2,2 % Brand, +34 % Schaden', '4 % Brand, +70 % Schaden'],
    (S, T, us, i) => us.forEach((u) => {
      u.amp += [0.07, 0.18, 0.34, 0.7][i];
      S.on(u, 'dealt', (s, a, b, d, o) => { if (!o.dot) s.burn(a, b, [0.008, 0.014, 0.022, 0.04][i], 4); });
    }));
  add('frost', 'Frostwacht', 'Herkunft', 'flake', '#8fdcff', [2, 4, 6, 8],
    'Angriffe der Frostwacht verlangsamen Feinde 2 s lang und frieren sie mit etwas Glück ein.',
    ['15 % langsamer, +12 Rüstung und Magieresistenz', '25 % langsamer, 5 % Einfrieren, +25', '35 % langsamer, 11 % Einfrieren, +45', '55 % langsamer, 25 % Einfrieren, +100'],
    (S, T, us, i) => us.forEach((u) => {
      const a = [12, 25, 45, 100][i]; u.arm += a; u.mr += a;
      S.on(u, 'hit', (s, x, y) => { s.chill(y, [0.15, 0.25, 0.35, 0.55][i], 2); if (s.r() < [0, 0.05, 0.11, 0.25][i]) s.stun(y, 1, 'ice'); });
    }));
  add('schatten', 'Schattenhof', 'Herkunft', 'moon', '#a56bff', [2, 4, 6, 8],
    'Mehr kritische Treffer. Unter 50 % Leben verschwindet ein Träger einmalig 1,2 s im Schatten und heilt sich.',
    ['+12 % Kritchance, 10 % Heilung', '+22 % Krit, +15 % Kritschaden, 20 % Heilung', '+38 % Krit, +35 % Kritschaden, 35 % Heilung', '+60 % Krit, +80 % Kritschaden, 60 % Heilung'],
    (S, T, us, i) => us.forEach((u) => {
      u.crit += [0.12, 0.22, 0.38, 0.6][i]; u.critD += [0, 0.15, 0.35, 0.8][i];
      S.low(u, 0.5, (s, x) => { s.hide(x, 1.2); s.healRaw(x, x, x.hpMax * [0.1, 0.2, 0.35, 0.6][i]); });
    }));
  add('wald', 'Wurzelbund', 'Herkunft', 'leaf', '#6fc45a', [2, 4, 6, 8],
    'Der Wurzelbund hat mehr Leben und regeneriert jede Sekunde.',
    ['+130 Leben, 1 % Regeneration', '+280 Leben, 1,8 % Regeneration', '+520 Leben, 3 % Regeneration', '+1200 Leben, 6 % Regeneration'],
    (S, T, us, i) => us.forEach((u) => {
      S.addHp(u, [130, 280, 520, 1200][i]);
      S.on(u, 'tick', (s, x) => s.healRaw(x, x, x.hpMax * [0.01, 0.018, 0.03, 0.06][i] * 0.5, 1));
    }));
  add('sturm', 'Sturmkinder', 'Herkunft', 'bolt', '#ffe05a', [2, 4, 6, 8],
    'Alle 3 s schlagen Blitze in zufällige Feinde ein. Sturmkinder greifen schneller an.',
    ['+12 % Tempo, 1 Blitz zu 80', '+24 % Tempo, 2 Blitze zu 130', '+40 % Tempo, 3 Blitze zu 230', '+80 % Tempo, 6 Blitze zu 500'],
    (S, T, us, i) => {
      us.forEach((u) => (u.asP += [0.12, 0.24, 0.4, 0.8][i]));
      S.every(3, () => {
        const src = us.find((u) => u.alive); if (!src) return;
        for (let k = 0; k < [1, 2, 3, 6][i]; k++) { const e = S.rand(src); if (e) { S.strike(e, '#ffef8a'); S.dmg(src, e, [80, 130, 230, 500][i], 'm', { abil: 1 }); } }
      });
    });
  add('grab', 'Grabruf', 'Herkunft', 'skull', '#6fe0a8', [2, 4, 6, 8],
    'Die ersten gefallenen Verbündeten stehen wieder auf. Feinde verlieren Rüstung und Magieresistenz.',
    ['1 Rückkehrer mit 25 % Leben, −6 Resistenzen', '1 Rückkehrer mit 60 %, −14', '3 Rückkehrer mit 60 %, −25', '7 Rückkehrer mit 100 %, −50'],
    (S, T, us, i, all) => {
      let n = [1, 1, 3, 7][i];
      S.foes(T).forEach((e) => { e.arm -= [6, 14, 25, 50][i]; e.mr -= [6, 14, 25, 50][i]; });
      all.forEach((u) => S.on(u, 'death', (s, x) => { if (n <= 0 || x.graved) return false; n--; x.graved = 1; s.revive(x, [0.25, 0.6, 0.6, 1][i], '#7fffbe'); return true; }));
    });
  add('uhrwerk', 'Uhrwerk', 'Herkunft', 'gear', '#e0a65a', [2, 4, 6, 8],
    'Alle 3 s beschleunigt das Uhrwerk dauerhaft. Andere Verbündete erhalten die Hälfte.',
    ['+5 % Angriffstempo', '+9 % Angriffstempo', '+15 % Angriffstempo', '+35 % Angriffstempo'],
    (S, T, us, i, all) => S.every(3, () => all.forEach((u) => { if (u.alive) u.asP += [0.05, 0.09, 0.15, 0.35][i] * (us.includes(u) ? 1 : 0.5); })));
  add('sterne', 'Sternenseher', 'Herkunft', 'star', '#e6a8ff', [2, 4, 6, 8],
    'Sternenseher beginnen mit Mana und zaubern stärker.',
    ['+10 Startmana, +15 Fähigkeitsstärke', '+20 Startmana, +35', '+30 Startmana, +65', '+60 Startmana, +160'],
    (S, T, us, i) => us.forEach((u) => { u.mana += [10, 20, 30, 60][i]; u.ap += [15, 35, 65, 160][i]; }));
  add('drache', 'Drachenblut', 'Herkunft', 'claw', '#e0533f', [2, 4, 6, 8],
    'Drachenblut verursacht mehr und erleidet weniger Schaden.',
    ['+13 % Schaden, 9 % weniger erlitten', '+23 % / 15 %', '+35 % / 21 %', '+70 % / 40 %'],
    (S, T, us, i) => us.forEach((u) => { u.amp += [0.13, 0.23, 0.35, 0.7][i]; u.dr += [0.09, 0.15, 0.21, 0.4][i]; }));
  add('gezeiten', 'Gezeiten', 'Herkunft', 'wave', '#4ec6d0', [2, 4, 6, 8],
    'Alle 4 s heilt eine Welle das ganze Team. Gezeiten-Einheiten erhalten zusätzlich Mana.',
    ['3 % Leben, 5 Mana', '5,5 % Leben, 10 Mana', '9 % Leben, 18 Mana', '20 % Leben, 40 Mana'],
    (S, T, us, i, all) => S.every(4, () => { S.wave(T, '#4ec6d0', 1); all.forEach((u) => { if (!u.alive) return; S.healRaw(u, u, u.hpMax * [0.03, 0.055, 0.09, 0.2][i]); if (us.includes(u)) S.mana(u, [5, 10, 18, 40][i]); }); }));

  /* ── Klassen ── */
  add('bollwerk', 'Bollwerk', 'Klasse', 'shield', '#8fa6b8', [2, 4, 6, 8],
    'Das Team erhält Rüstung und Magieresistenz, Bollwerke deutlich mehr.',
    ['Team +8, Bollwerk +22', 'Team +15, Bollwerk +50', 'Team +25, Bollwerk +95', 'Team +50, Bollwerk +200'],
    (S, T, us, i, all) => all.forEach((u) => { const a = us.includes(u) ? [22, 50, 95, 200][i] : [8, 15, 25, 50][i]; u.arm += a; u.mr += a; }));
  add('klinge', 'Klinge', 'Klasse', 'sword', '#d8dde0', [2, 4, 6],
    'Jeder Angriff erhöht das Angriffstempo, bis zu 12-mal.',
    ['+6 % je Angriff', '+11 % je Angriff', '+18 % je Angriff'],
    (S, T, us, i) => us.forEach((u) => { let n = 0; S.on(u, 'hit', (s, a) => { if (n < 12) { n++; a.asP += [0.06, 0.11, 0.18][i]; } }); }));
  add('schuetze', 'Schütze', 'Klasse', 'bow', '#b8d070', [2, 4, 6, 8],
    'Schützen erhalten Angriffsschaden und treffen härter, je weiter das Ziel entfernt ist.',
    ['+16 % Angriff, +2 % je Feld', '+36 %, +3 % je Feld, +1 Reichweite', '+60 %, +5 % je Feld, +2 Reichweite', '+110 %, +10 % je Feld, +3 Reichweite'],
    (S, T, us, i) => us.forEach((u) => { u.adP += [0.16, 0.36, 0.6, 1.1][i]; u.rng += i; S.on(u, 'amp', (s, a, b) => AB.DIST[a.cell][b.cell] * [0.02, 0.03, 0.05, 0.1][i]); }));
  add('magier', 'Magier', 'Klasse', 'orb', '#6a9cff', [2, 4, 6, 8],
    'Magier erhalten Fähigkeitsstärke.', ['+20', '+45', '+85', '+170'],
    (S, T, us, i) => us.forEach((u) => (u.ap += [20, 45, 85, 170][i])));
  add('assassine', 'Assassine', 'Klasse', 'dagger', '#e05a86', [2, 4, 6],
    'Assassinen springen zu Kampfbeginn in die hintere Reihe. Ihre Fähigkeiten können kritisch treffen.',
    ['+12 % Kritchance, +15 % Kritschaden', '+28 % Krit, +40 % Kritschaden', '+50 % Krit, +80 % Kritschaden'],
    (S, T, us, i) => us.forEach((u) => { u.crit += [0.12, 0.28, 0.5][i]; u.critD += [0.15, 0.4, 0.8][i]; u.abilCrit = 1; }));
  add('priester', 'Priester', 'Klasse', 'sun', '#ffe6a0', [2, 4, 6],
    'Heilung und Schilde sind stärker. Alle 3 s heilt der schwächste Verbündete.',
    ['+20 % Heilung, 90 Leben', '+40 % Heilung, 200 Leben', '+75 % Heilung, 420 Leben'],
    (S, T, us, i, all) => { all.forEach((u) => (u.healAmp += [0.2, 0.4, 0.75][i])); S.every(3, () => { const p = us.find((u) => u.alive); if (p) S.healRaw(p, S.hurt(p), [90, 200, 420][i]); }); });
  add('beschwoerer', 'Beschwörer', 'Klasse', 'rune', '#7ad0b0', [2, 4, 6],
    'Beschworene Helfer sind stärker. Ein Geisterwächter kämpft von Beginn an mit.',
    ['Helfer +20 %, 1 Wächter', 'Helfer +60 %, 2 Wächter', 'Helfer +150 %, 3 Wächter'],
    (S, T, us, i) => { S.sumMul[T] += [0.2, 0.6, 1.5][i]; for (let k = 0; k <= i; k++) S.summon(us[0], 'waechter', AB.toCell(T, 3 + (k ? (k === 1 ? 2 : -2) : 0), 0)); });
  add('raufbold', 'Raufbold', 'Klasse', 'fist', '#d08850', [2, 4, 6],
    'Mehr Leben. Je weniger davon übrig ist, desto höher der Angriffsschaden.',
    ['+18 % Leben, bis +20 % Angriff', '+36 % Leben, bis +40 %', '+65 % Leben, bis +75 %'],
    (S, T, us, i) => us.forEach((u) => { S.addHp(u, u.hpMax * [0.18, 0.36, 0.65][i]); S.on(u, 'amp', (s, a, b, o) => (o.phys ? (1 - a.hp / a.hpMax) * [0.2, 0.4, 0.75][i] : 0)); }));
  add('alchemist', 'Alchemist', 'Klasse', 'flask', '#a8d84a', [2, 4, 6],
    'Schaden der Alchemisten vergiftet 3 s lang und halbiert Heilung.',
    ['15 Schaden pro Sekunde', '45 pro Sekunde, +1 Gold nach Siegen', '120 pro Sekunde, +2 Gold nach Siegen'],
    (S, T, us, i) => { S.winGold[T] += i; us.forEach((u) => S.on(u, 'dealt', (s, a, b, d, o) => { if (!o.dot) { s.poison(a, b, [15, 45, 120][i], 3); s.wound(b, 3); } })); });
  add('ritter', 'Ritter', 'Klasse', 'helm', '#c8b070', [2, 4, 6],
    'Zu Kampfbeginn und nach 8 s erhalten Ritter Schilde, Verbündete neben ihnen die Hälfte.',
    ['Schild 170', 'Schild 380', 'Schild 760'],
    (S, T, us, i) => { const go = () => us.forEach((u) => { if (!u.alive) return; S.shield(u, u, [170, 380, 760][i], 8); S.allies(u, 1).forEach((a) => a !== u && S.shield(u, a, [85, 190, 380][i], 8)); }); S.after(0.05, go); S.after(8, go); });

  add('original', 'Das Original', 'Einzigartig', 'cap', '#ff5a4a', [1],
    'Sam gibt es nur einmal. Steht er auf dem Feld, spielt das ganze Team besser.', ['Team: +6 % Schaden, +6 % Leben'],
    (S, T, us, i, all) => all.forEach((u) => { u.amp += 0.06; S.addHp(u, u.hpMax * 0.06); }));

  add('anfuehrer', 'Anführer', 'Einzigartig', 'crown', '#ffc53a', [1],
    'Ein Kommandant kämpft selbst mit. Solange er auf dem Feld steht, gibt sein Team mehr.', ['Team: +6 % Schaden, +6 % Leben'],
    (S, T, us, i, all) => all.forEach((u) => { u.amp += 0.06; S.addHp(u, u.hpMax * 0.06); }));

  AB.traitTier = (id, n) => { const s = TR[id].steps; let k = -1; s.forEach((x, i) => { if (n >= x) k = i; }); return k; };
  /* Zählt Synergien: gleiche Einheiten zählen einmal, Embleme zusätzlich. */
  AB.countTraits = (units, bonus) => {
    const seen = {}, cnt = {};
    units.forEach((u) => {
      const d = AB.UNITS[u.id]; if (!d || d.token || d.pve) return;
      const set = new Set(d.traits); (u.items || []).forEach((it) => { const e = AB.ITEMS[it]; if (e && e.trait) set.add(e.trait); });
      set.forEach((t) => { const k = t + '|' + u.id; if (!seen[k]) { seen[k] = 1; cnt[t] = (cnt[t] || 0) + 1; } });
    });
    if (bonus) for (const t in bonus) if (TR[t]) cnt[t] = (cnt[t] || 0) + bonus[t];
    return cnt;
  };
  AB.unitTraits = (u) => { const s = new Set(AB.UNITS[u.id].traits); (u.items || []).forEach((it) => { const e = AB.ITEMS[it]; if (e && e.trait) s.add(e.trait); }); return [...s]; };
})(globalThis.AB);
