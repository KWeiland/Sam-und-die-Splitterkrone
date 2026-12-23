/* Einheiten. Werte in v gelten je Stern [1,2,3]; {0} im Text wird durch v[0] ersetzt.
   S = Kampf, u = Zaubernder, t = Ziel, v = Werte für den aktuellen Stern. */
(function (AB) {
  'use strict';
  const ROLE = {
    tank: { hp: 700, ad: 48, as: 0.6, arm: 38, mr: 38, rng: 1, n: 'Schildwall' },
    brawl: { hp: 690, ad: 56, as: 0.66, arm: 28, mr: 28, rng: 1, n: 'Kämpfer' },
    duel: { hp: 630, ad: 59, as: 0.78, arm: 28, mr: 24, rng: 1, n: 'Duellant' },
    sin: { hp: 540, ad: 58, as: 0.76, arm: 22, mr: 22, rng: 1, n: 'Attentäter' },
    range: { hp: 500, ad: 59, as: 0.72, arm: 16, mr: 16, rng: 4, n: 'Fernkämpfer' },
    mage: { hp: 490, ad: 38, as: 0.68, arm: 16, mr: 18, rng: 4, n: 'Zauberer' },
    supp: { hp: 540, ad: 38, as: 0.68, arm: 20, mr: 22, rng: 3, n: 'Unterstützer' },
  };
  AB.ROLE = ROLE;
  const HPM = [0, 1, 1.12, 1.25, 1.45, 1.75], ADM = [0, 1, 1.08, 1.18, 1.38, 1.55];
  const UNITS = (AB.UNITS = {});

  function U(id, name, cost, traits, role, mana, abil, desc, v, cast, look) {
    const R = ROLE[role];
    UNITS[id] = {
      id, name, cost, traits: traits.split(' '), role,
      hp: Math.round((R.hp * HPM[cost]) / 10) * 10,
      ad: Math.round(R.ad * ADM[cost]),
      as: R.as + (cost - 1) * 0.02,
      arm: R.arm + (cost - 1) * 5, mr: R.mr + (cost - 1) * 5,
      rng: R.rng, m0: mana[0], m1: mana[1],
      abil, desc, v, cast, look: look || {},
    };
  }

  /* ───────── Glutgeborene ───────── */
  U('fackel', 'Fackelträger', 1, 'glut klinge', 'duel', [0, 40], 'Feuerhieb',
    'Schlägt das Ziel für {0} % Angriffsschaden. Nachbarn des Ziels erleiden die Hälfte.', [[230, 240, 260]],
    (S, u, t, v) => { S.ring(t.cell, 1, '#ff8a3c'); S.around(t, 1).forEach((e) => S.phys(u, e, v[0] / 2)); S.phys(u, t, v[0]); });
  U('schlacke', 'Schlackenschläger', 1, 'glut raufbold', 'brawl', [20, 70], 'Zweite Hitze',
    'Heilt sich um {0} und erhält 5 s lang {1} % Angriffsschaden.', [[220, 330, 500], [40, 50, 70]],
    (S, u, t, v) => { S.heal(u, u, v[0]); S.buff(u, { adP: v[1] / 100 }, 5); }, { body: 'golem' });
  U('glutmagierin', 'Glutmagierin', 2, 'glut magier', 'mage', [10, 60], 'Feuerkugel',
    'Schleudert eine Kugel, die im Umkreis von 1 Feld {0} magischen Schaden verursacht.', [[230, 345, 540]],
    (S, u, t, v) => S.bolt(u, t, '#ff6a2a', () => { S.ring(t.cell, 1, '#ff6a2a'); S.zone(u, t.cell, 1).forEach((e) => S.mag(u, e, v[0])); }));
  U('feuerschuetzin', 'Feuerschützin', 3, 'glut schuetze', 'range', [0, 60], 'Brandsalve',
    'Schießt je einen Brandpfeil auf {1} Feinde. Jeder verursacht {0} % Angriffsschaden.', [[210, 220, 240], [3, 3, 5]],
    (S, u, t, v) => S.near(u, v[1]).forEach((e) => S.bolt(u, e, '#ffae42', () => S.phys(u, e, v[0]))));
  U('aschenritter', 'Aschenritter', 4, 'glut ritter', 'tank', [40, 100], 'Glutrüstung',
    'Erhält einen Schild von {0}. 4 s lang erleiden Feinde im Umkreis von 2 Feldern {1} magischen Schaden pro Sekunde.', [[480, 720, 1800], [95, 145, 500]],
    (S, u, t, v) => { S.shield(u, u, v[0], 5); for (let i = 1; i <= 4; i++) S.after(i, () => { if (!u.alive) return; S.ring(u.cell, 2, '#ff7a30'); S.zone(u, u.cell, 2).forEach((e) => S.mag(u, e, v[1])); }); }, { size: 1.12 });
  U('phoenix', 'Phönixkönigin', 5, 'glut magier priester', 'mage', [30, 90], 'Wiedergeburt der Flammen',
    'Feuersturm auf die dichteste Feindgruppe: {0} magischer Schaden im Umkreis von 2 Feldern. Verbündete heilen {1}. Kehrt einmal pro Kampf mit 50 % Leben aus der Asche zurück.', [[290, 435, 2300], [140, 210, 800]],
    (S, u, t, v) => { const c = S.dense(u, 2); S.ring(c, 2, '#ffcf4a', 1); S.zone(u, c, 2).forEach((e) => S.mag(u, e, v[0])); S.allies(u).forEach((a) => S.heal(u, a, v[1])); }, { size: 1.12, wings: 1, passive: 'rebirth' });

  /* ───────── Frostwacht ───────── */
  U('eiswall', 'Eiswall', 1, 'frost bollwerk', 'tank', [30, 80], 'Eispanzer',
    'Erhält 4 s lang einen Schild von {0} und verlangsamt Feinde neben sich um 30 %.', [[260, 380, 580]],
    (S, u, t, v) => { S.shield(u, u, v[0], 4); S.zone(u, u.cell, 1).forEach((e) => S.chill(e, 0.3, 3)); S.ring(u.cell, 1, '#9fe3ff'); }, { body: 'golem' });
  U('frostjaegerin', 'Frostjägerin', 2, 'frost schuetze', 'range', [0, 60], 'Durchschlagpfeil',
    'Ein Pfeil durchbohrt alle Feinde in einer Linie für {0} % Angriffsschaden und verlangsamt sie um 35 %.', [[230, 240, 260]],
    (S, u, t, v) => S.line(u, t, 6, '#a8e8ff').forEach((e) => { S.phys(u, e, v[0]); S.chill(e, 0.35, 3); }));
  U('reifritter', 'Reifritter', 2, 'frost ritter', 'tank', [30, 80], 'Frostschlag',
    'Verursacht {0} magischen Schaden und friert das Ziel {1} s lang ein.', [[190, 285, 450], [1.5, 1.75, 2.25]],
    (S, u, t, v) => { S.mag(u, t, v[0]); S.stun(t, v[1], 'ice'); });
  U('schneehexe', 'Schneehexe', 3, 'frost magier', 'mage', [20, 80], 'Blizzard',
    'Ein Schneesturm im Umkreis von 2 Feldern verursacht über 3 s {0} magischen Schaden und verlangsamt um 35 %.', [[300, 450, 750]],
    (S, u, t, v) => { const c = t.cell; for (let i = 0; i < 4; i++) S.after(i * 0.9, () => { S.ring(c, 2, '#c5efff'); S.zone(u, c, 2).forEach((e) => { S.mag(u, e, v[0] / 4); S.chill(e, 0.35, 1.5); }); }); });
  U('gletscher', 'Gletscherklinge', 4, 'frost klinge', 'duel', [0, 60], 'Eiswirbel',
    'Wirbelt dreimal und trifft alle Nachbarn für je {0} % Angriffsschaden. Verlangsamte Feinde erleiden 40 % mehr.', [[125, 135, 330]],
    (S, u, t, v) => { for (let i = 0; i < 3; i++) S.after(i * 0.25, () => { if (!u.alive) return; S.ring(u.cell, 1, '#8fdcff'); S.zone(u, u.cell, 1).forEach((e) => S.phys(u, e, v[0] * (S.isChilled(e) ? 1.4 : 1))); }); }, { size: 1.08 });
  U('winterkoenig', 'Winterkönig', 5, 'frost bollwerk ritter', 'tank', [60, 130], 'Ewiger Winter',
    'Friert alle Feinde im Umkreis von 3 Feldern {1} s lang ein und verursacht {0} magischen Schaden.', [[220, 330, 2000], [1.75, 2.25, 6]],
    (S, u, t, v) => { S.ring(u.cell, 3, '#d5f6ff', 1); S.zone(u, u.cell, 3).forEach((e) => { S.mag(u, e, v[0]); S.stun(e, v[1], 'ice'); }); }, { size: 1.25, hat: 'crown' });

  /* ───────── Schattenhof ───────── */
  U('dieb', 'Gassendieb', 1, 'schatten assassine', 'sin', [0, 40], 'Taschenspiel',
    'Sticht für {0} % Angriffsschaden zu. Tötet der Stich, bringt er mit 35 % Chance 1 Gold.', [[260, 275, 300]],
    (S, u, t, v) => { S.phys(u, t, v[0]); if (!t.alive && S.r() < 0.35) S.loot(u, 1); });
  U('nachtklinge', 'Nachtklinge', 2, 'schatten klinge', 'duel', [0, 50], 'Dreischnitt',
    'Drei schnelle Hiebe für je {0} % Angriffsschaden. Heilt sich um 40 % davon.', [[110, 115, 125]],
    (S, u, t, v) => { for (let i = 0; i < 3; i++) S.after(i * 0.15, () => { if (!u.alive) return; const x = t.alive ? t : S.near(u, 1, 1)[0]; if (x) S.healRaw(u, u, S.phys(u, x, v[0]) * 0.4); }); });
  U('fluchweber', 'Fluchweber', 3, 'schatten magier', 'mage', [10, 60], 'Seelenfluch',
    'Verflucht das Ziel und bis zu 2 weitere Feinde: {0} magischer Schaden über 4 s und 50 % weniger Heilung.', [[340, 510, 830]],
    (S, u, t, v) => { [t, ...S.near(u, 3).filter((e) => e !== t)].slice(0, 3).forEach((e) => { S.beam(u, e, '#9a5cff'); S.wound(e, 5); for (let i = 1; i <= 4; i++) S.after(i, () => S.mag(u, e, v[0] / 4)); }); });
  U('blutfalke', 'Blutfalke', 3, 'schatten schuetze', 'range', [0, 60], 'Sturzflug',
    'Trifft den Feind mit dem niedrigsten Leben für {0} % Angriffsschaden und heilt sich um die Hälfte des Schadens.', [[330, 345, 370]],
    (S, u, t, v) => { const e = S.weakest(u); S.bolt(u, e, '#d23b5e', () => S.healRaw(u, u, S.phys(u, e, v[0]) * 0.5)); }, { body: 'bird' });
  U('meuchel', 'Meuchelfürstin', 4, 'schatten assassine', 'sin', [0, 60], 'Todesliste',
    'Springt zum schwächsten Feind und trifft ihn für {0} % Angriffsschaden. Stirbt er, folgt sofort der nächste (höchstens 3).', [[310, 325, 900]],
    (S, u, t, v) => { const go = (n) => { if (!u.alive) return; const e = S.weakest(u); if (!e) return; S.blink(u, e.cell); S.slash(e, '#c77dff'); S.phys(u, e, v[0]); u.target = e.alive ? e : null; if (!e.alive && n < 3) S.after(0.25, () => go(n + 1)); }; go(1); }, { size: 1.05 });
  U('leere', 'Herrin der Leere', 5, 'schatten assassine beschwoerer', 'sin', [20, 90], 'Leerenriss',
    'Reißt im Umkreis von 2 Feldern alles auf: {0} magischer Schaden. Ruft {1} Schattenklone.', [[330, 495, 2600], [1, 2, 4]],
    (S, u, t, v) => { S.ring(u.cell, 2, '#7a35ff', 1); S.zone(u, u.cell, 2).forEach((e) => S.mag(u, e, v[0])); for (let i = 0; i < v[1]; i++) S.summon(u, 'klon', u.cell); }, { size: 1.15, wings: 2 });

  /* ───────── Wurzelbund ───────── */
  U('moos', 'Moosheilerin', 1, 'wald priester', 'supp', [20, 60], 'Taufrische',
    'Heilt den schwächsten Verbündeten um {0}.', [[240, 360, 560]],
    (S, u, t, v) => { const a = S.hurt(u); S.beam(u, a, '#7be08a'); S.heal(u, a, v[0]); });
  U('rinde', 'Rindenwächter', 1, 'wald bollwerk', 'tank', [30, 80], 'Borkenhaut',
    'Heilt sich um {0} und zwingt Feinde im Umkreis von 2 Feldern 2 s lang, ihn anzugreifen.', [[230, 340, 520]],
    (S, u, t, v) => { S.heal(u, u, v[0]); S.taunt(u, 2, 2); }, { body: 'tree' });
  U('dorn', 'Dornenschütze', 2, 'wald schuetze', 'range', [0, 60], 'Rankenschuss',
    'Verursacht {0} % Angriffsschaden und fesselt das Ziel {1} s lang.', [[290, 305, 330], [1, 1.25, 1.75]],
    (S, u, t, v) => S.bolt(u, t, '#6fc04f', () => { S.phys(u, t, v[0]); S.stun(t, v[1], 'root'); }));
  U('baer', 'Bärenpranke', 3, 'wald raufbold', 'brawl', [10, 60], 'Prankenhieb',
    'Trifft alle Feinde neben sich für {0} % Angriffsschaden und heilt sich um {1}.', [[200, 210, 230], [180, 270, 430]],
    (S, u, t, v) => { S.ring(u.cell, 1, '#c79a5a'); S.zone(u, u.cell, 1).forEach((e) => S.phys(u, e, v[0])); S.heal(u, u, v[1]); }, { body: 'beast', size: 1.15 });
  U('hain', 'Hainruferin', 4, 'wald beschwoerer', 'supp', [40, 100], 'Baumhirte',
    'Ruft einen Baumhirten an die Front. Verbündete erhalten 4 s lang {0} % Angriffstempo.', [[20, 30, 90]],
    (S, u, t, v) => { S.summon(u, 'baumhirte', t ? t.cell : u.cell); S.allies(u).forEach((a) => S.buff(a, { asP: v[0] / 100 }, 4)); }, { size: 1.05 });
  U('urbaum', 'Urbaum', 5, 'wald bollwerk priester', 'tank', [50, 120], 'Weltwurzeln',
    'Wurzeln fesseln Feinde im Umkreis von 2 Feldern {1} s lang und verursachen {0} magischen Schaden. Alle Verbündeten heilen {2}.', [[220, 330, 1800], [1.5, 2, 5], [260, 390, 1500]],
    (S, u, t, v) => { S.ring(u.cell, 2, '#6fd05f', 1); S.zone(u, u.cell, 2).forEach((e) => { S.mag(u, e, v[0]); S.stun(e, v[1], 'root'); }); S.allies(u).forEach((a) => S.heal(u, a, v[2])); }, { body: 'tree', size: 1.35, hat: 'crown' });

  /* ───────── Sturmkinder ───────── */
  U('boee', 'Böenläufer', 1, 'sturm schuetze', 'range', [0, 50], 'Rückenwind',
    'Erhält 5 s lang {0} % Angriffstempo.', [[65, 80, 110]],
    (S, u, t, v) => S.buff(u, { asP: v[0] / 100 }, 5));
  U('blitzklinge', 'Blitzklinge', 2, 'sturm klinge', 'duel', [0, 50], 'Funkenschlag',
    'Ein Blitz springt über {1} Feinde und verursacht je {0} magischen Schaden.', [[165, 250, 400], [3, 3, 4]],
    (S, u, t, v) => S.chain(u, t, v[1], '#ffe65a').forEach((e) => S.mag(u, e, v[0])));
  U('trommler', 'Donnertrommler', 3, 'sturm priester', 'supp', [20, 80], 'Kriegstrommel',
    'Verbündete im Umkreis von 3 Feldern erhalten 4 s lang {0} % Angriffstempo und heilen {1}.', [[25, 32, 50], [130, 195, 320]],
    (S, u, t, v) => { S.ring(u.cell, 3, '#ffe07a'); S.allies(u, 3).forEach((a) => { S.buff(a, { asP: v[0] / 100 }, 4); S.heal(u, a, v[1]); }); });
  U('sturmreiter', 'Sturmreiter', 3, 'sturm ritter', 'brawl', [20, 70], 'Sturmangriff',
    'Prescht durch alle Feinde in einer Linie für {0} % Angriffsschaden und erhält einen Schild von {1}.', [[230, 245, 270], [230, 345, 560]],
    (S, u, t, v) => { S.shield(u, u, v[1], 4); S.line(u, t, 4, '#bfe0ff').forEach((e) => { S.phys(u, e, v[0]); S.stun(e, 0.5); }); });
  U('gewitter', 'Gewitterzauberer', 4, 'sturm magier', 'mage', [10, 80], 'Kettenblitz',
    'Ein Blitz springt über {1} Feinde. Jeder erleidet {0} magischen Schaden.', [[310, 465, 1500], [5, 5, 8]],
    (S, u, t, v) => S.chain(u, t, v[1], '#fff07a').forEach((e) => S.mag(u, e, v[0])), { size: 1.08 });
  U('donnergott', 'Donnergott', 5, 'sturm raufbold klinge', 'brawl', [20, 80], 'Himmelssturz',
    'Springt in die dichteste Feindgruppe: {0} magischer Schaden im Umkreis von 2 Feldern, 1,25 s Betäubung und 5 s lang 50 % Angriffstempo.', [[300, 450, 2400]],
    (S, u, t, v) => { const c = S.dense(u, 2); S.blink(u, c); S.ring(u.cell, 2, '#fff3a0', 1); S.zone(u, u.cell, 2).forEach((e) => { S.mag(u, e, v[0]); S.stun(e, 1.25); }); S.buff(u, { asP: 0.5 }, 5); u.target = null; }, { size: 1.25, hat: 'crown' });

  /* ───────── Grabruf ───────── */
  U('knochen', 'Knochenwache', 1, 'grab ritter', 'tank', [30, 70], 'Totenstarre',
    'Erhält einen Schild von {0} und betäubt das Ziel 1 s lang.', [[200, 300, 460]],
    (S, u, t, v) => { S.shield(u, u, v[0], 4); S.stun(t, 1); });
  U('grabraeuber', 'Grabräuber', 1, 'grab alchemist', 'range', [0, 50], 'Säureflasche',
    'Wirft Säure auf das Ziel und seine Nachbarn: {0} magischer Schaden und 4 s lang 25 weniger Rüstung.', [[170, 255, 400]],
    (S, u, t, v) => S.bolt(u, t, '#a7e04a', () => { S.ring(t.cell, 1, '#a7e04a'); S.zone(u, t.cell, 1).forEach((e) => { S.mag(u, e, v[0]); S.buff(e, { arm: -25 }, 4); }); }));
  U('ghul', 'Ghulwüter', 2, 'grab raufbold', 'brawl', [0, 50], 'Leichenschmaus',
    'Beißt für {0} % Angriffsschaden zu und heilt sich um {1}.', [[230, 240, 260], [190, 285, 450]],
    (S, u, t, v) => { S.slash(t, '#b04a4a'); S.phys(u, t, v[0]); S.heal(u, u, v[1]); });
  U('nekro', 'Nekromant', 3, 'grab beschwoerer', 'mage', [40, 80], 'Totenruf',
    'Ruft {1} Skelette und entzieht dem Ziel {0} Leben als magischen Schaden.', [[190, 285, 460], [1, 2, 3]],
    (S, u, t, v) => { S.beam(u, t, '#7fffbe'); S.healRaw(u, u, S.mag(u, t, v[0])); for (let i = 0; i < v[1]; i++) S.summon(u, 'skelett', t.cell); });
  U('seuche', 'Seuchendoktor', 4, 'grab alchemist', 'mage', [20, 80], 'Pestwolke',
    'Eine Wolke auf der dichtesten Feindgruppe verursacht über 4 s {0} magischen Schaden, halbiert Heilung und senkt Magieresistenz um 30.', [[350, 525, 1900]],
    (S, u, t, v) => { const c = S.dense(u, 2); S.zone(u, c, 2).forEach((e) => S.buff(e, { mr: -30 }, 5)); for (let i = 0; i < 5; i++) S.after(i, () => { S.ring(c, 2, '#9ed04a'); S.zone(u, c, 2).forEach((e) => { S.mag(u, e, v[0] / 5); S.wound(e, 2); }); }); }, { size: 1.05, hat: 'beak' });
  U('lich', 'Lichfürst', 5, 'grab magier beschwoerer', 'mage', [30, 90], 'Seelenernte',
    'Greift nach {1} Feinden und verursacht je {0} magischen Schaden. Für jeden Getöteten erhebt sich ein Skelett, mindestens eines.', [[310, 465, 2500], [4, 5, 9]],
    (S, u, t, v) => { let k = 0; S.near(u, v[1]).forEach((e) => { S.beam(u, e, '#59ffb0'); S.mag(u, e, v[0]); if (!e.alive) k++; }); for (let i = 0; i < Math.max(1, Math.min(4, k)); i++) S.summon(u, 'skelett', t.cell); }, { size: 1.2, hat: 'crown' });

  /* ───────── Uhrwerk ───────── */
  U('zahnrad', 'Zahnradknappe', 1, 'uhrwerk bollwerk', 'tank', [20, 70], 'Verriegeln',
    'Erhält 5 s lang {0} Rüstung und Magieresistenz und heilt {1}.', [[45, 65, 100], [130, 195, 300]],
    (S, u, t, v) => { S.buff(u, { arm: v[0], mr: v[0] }, 5); S.heal(u, u, v[1]); });
  U('kupfer', 'Kupferschütze', 1, 'uhrwerk schuetze', 'range', [0, 60], 'Trommelfeuer',
    'Feuert 5 Kugeln auf nahe Feinde. Jede verursacht {0} % Angriffsschaden.', [[62, 65, 72]],
    (S, u, t, v) => { for (let i = 0; i < 5; i++) S.after(i * 0.12, () => { if (!u.alive) return; const e = S.near(u, 2)[i % 2] || S.near(u, 1)[0]; if (e) S.bolt(u, e, '#ffd08a', () => S.phys(u, e, v[0])); }); });
  U('bastlerin', 'Bastlerin', 2, 'uhrwerk alchemist', 'range', [20, 70], 'Rasselbombe',
    'Eine Bombe verursacht im Umkreis von 1 Feld {0} magischen Schaden und betäubt 1 s lang.', [[190, 285, 450]],
    (S, u, t, v) => S.bolt(u, t, '#ffb35c', () => { S.ring(t.cell, 1, '#ffb35c'); S.zone(u, t.cell, 1).forEach((e) => { S.mag(u, e, v[0]); S.stun(e, 1); }); }));
  U('drohnen', 'Drohnenmeister', 2, 'uhrwerk beschwoerer', 'supp', [30, 70], 'Schwarmstart',
    'Startet eine Kampfdrohne und trifft das Ziel für {0} magischen Schaden.', [[140, 210, 340]],
    (S, u, t, v) => { S.beam(u, t, '#ffcf6a'); S.mag(u, t, v[0]); S.summon(u, 'drohne', u.cell); });
  U('stahl', 'Stahlkoloss', 4, 'uhrwerk bollwerk', 'tank', [40, 100], 'Überdruck',
    'Erhält einen Schild von {0}, verspottet Feinde im Umkreis von 2 Feldern und feuert einen Strahl durch die Linie für {1} magischen Schaden.', [[450, 675, 1800], [230, 345, 1300]],
    (S, u, t, v) => { S.shield(u, u, v[0], 5); S.taunt(u, 2, 2); S.line(u, t, 7, '#ffdf8a').forEach((e) => S.mag(u, e, v[1])); }, { body: 'golem', size: 1.25 });
  U('chrono', 'Zeitwandlerin', 5, 'uhrwerk assassine alchemist', 'sin', [20, 80], 'Stillstand',
    'Hält die Zeit an: Alle Feinde sind {1} s lang betäubt. Trifft dabei {2} Feinde für je {0} % Angriffsschaden.', [[230, 245, 900], [1, 1.35, 4], [4, 5, 9]],
    (S, u, t, v) => { S.ring(24, 4, '#ffe9b0', 1); S.enemies(u).forEach((e) => S.stun(e, v[1])); S.near(u, v[2]).forEach((e, i) => S.after(0.12 * i, () => { S.slash(e, '#ffe9b0'); S.phys(u, e, v[0]); })); }, { size: 1.12, hat: 'halo' });

  /* ───────── Sternenseher ───────── */
  U('stern', 'Sternschülerin', 1, 'sterne magier', 'mage', [0, 50], 'Sternschnuppe',
    'Verursacht {0} magischen Schaden und erhält für den Rest des Kampfes 12 Fähigkeitsstärke.', [[270, 405, 635]],
    (S, u, t, v) => S.bolt(u, t, '#ffd9ff', () => { S.mag(u, t, v[0]); u.ap += 12; }));
  U('mond', 'Mondpriesterin', 2, 'sterne priester', 'supp', [20, 70], 'Mondlicht',
    'Schützt die 2 schwächsten Verbündeten 4 s lang mit einem Schild von {0}.', [[210, 315, 500]],
    (S, u, t, v) => S.allies(u).sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax).slice(0, 2).forEach((a) => { S.beam(u, a, '#e8d8ff'); S.shield(u, a, v[0], 4); }));
  U('deuter', 'Sterndeuter', 2, 'sterne beschwoerer', 'mage', [20, 70], 'Lebendes Sternbild',
    'Ruft einen Sterngeist und verursacht {0} magischen Schaden am Ziel.', [[180, 270, 430]],
    (S, u, t, v) => S.bolt(u, t, '#c8b0ff', () => { S.mag(u, t, v[0]); S.summon(u, 'sterngeist', u.cell); }));
  U('komet', 'Kometenjäger', 3, 'sterne assassine', 'sin', [10, 60], 'Einschlag',
    'Stürzt auf den Feind mit dem niedrigsten Leben und verursacht im Umkreis von 1 Feld {0} magischen Schaden.', [[270, 405, 660]],
    (S, u, t, v) => { const e = S.weakest(u); S.blink(u, e.cell); S.ring(e.cell, 1, '#ffb0f0', 1); S.zone(u, e.cell, 1).forEach((x) => S.mag(u, x, v[0])); u.target = e.alive ? e : null; });
  U('astral', 'Astralritter', 4, 'sterne ritter', 'tank', [40, 100], 'Himmelszelt',
    'Verbündete im Umkreis von 2 Feldern erhalten einen Schild von {0}. Feinde dort erleiden {1} magischen Schaden.', [[290, 435, 1400], [160, 240, 900]],
    (S, u, t, v) => { S.ring(u.cell, 2, '#d0b8ff', 1); S.allies(u, 2).forEach((a) => S.shield(u, a, v[0], 5)); S.zone(u, u.cell, 2).forEach((e) => S.mag(u, e, v[1])); }, { size: 1.15 });
  U('orakel', 'Orakel der Sterne', 5, 'sterne priester magier', 'supp', [30, 90], 'Sternenregen',
    '{2} Sterne fallen auf zufällige Feinde und verursachen je {0} magischen Schaden. Verbündete erhalten {1} Mana.', [[260, 390, 1400], [15, 20, 60], [6, 7, 12]],
    (S, u, t, v) => { S.allies(u).forEach((a) => a !== u && S.mana(a, v[1])); for (let i = 0; i < v[2]; i++) S.after(i * 0.15, () => { const e = S.rand(u); if (e) { S.ring(e.cell, 0, '#ffe0ff', 1); S.mag(u, e, v[0]); } }); }, { size: 1.12, hat: 'halo' });

  /* ───────── Drachenblut ───────── */
  U('welpe', 'Schuppenwelpe', 1, 'drache raufbold', 'brawl', [10, 60], 'Feueratem',
    'Speit in einem Kegel Feuer für {0} magischen Schaden.', [[190, 285, 450]],
    (S, u, t, v) => S.cone(u, t, 2, '#ff9a4a').forEach((e) => S.mag(u, e, v[0])), { body: 'dragon', size: 0.85 });
  U('hueter', 'Drachenhüter', 2, 'drache bollwerk', 'tank', [30, 90], 'Schuppenwall',
    'Erhält einen Schild von {0} und verspottet Feinde im Umkreis von 2 Feldern 2,5 s lang.', [[330, 495, 780]],
    (S, u, t, v) => { S.shield(u, u, v[0], 4); S.taunt(u, 2, 2.5); });
  U('gift', 'Giftdrache', 3, 'drache alchemist', 'mage', [10, 70], 'Giftatem',
    'Giftwolke im Kegel: {0} magischer Schaden über 4 s und 25 weniger Magieresistenz.', [[300, 450, 740]],
    (S, u, t, v) => S.cone(u, t, 5, '#9be04a').forEach((e) => { S.buff(e, { mr: -25 }, 5); for (let i = 0; i < 4; i++) S.after(i, () => S.mag(u, e, v[0] / 4)); }), { body: 'dragon' });
  U('reiterin', 'Drachenreiterin', 3, 'drache klinge', 'duel', [0, 50], 'Klauenstoß',
    'Trifft das Ziel für {0} % Angriffsschaden. Stirbt es, steigt ihr Angriffsschaden im Kampf um 20 %.', [[270, 285, 310]],
    (S, u, t, v) => { S.slash(t, '#ff8f6a'); S.phys(u, t, v[0]); if (!t.alive) u.adP += 0.2; });
  U('himmel', 'Himmelsschütze', 4, 'drache schuetze', 'range', [0, 80], 'Drachenpfeil',
    'Ein Pfeil durchschlägt das ganze Feld für {0} % Angriffsschaden.', [[420, 440, 1200]],
    (S, u, t, v) => S.line(u, t, 9, '#ff9f7a').forEach((e) => S.phys(u, e, v[0])), { size: 1.08 });
  U('urdrache', 'Urdrache', 5, 'drache raufbold', 'brawl', [20, 90], 'Weltenbrand',
    'Feuer im weiten Kegel: {0} magischer Schaden, 1 s Betäubung und 4 s lang Brand.', [[420, 630, 3500]],
    (S, u, t, v) => S.cone(u, t, 4, '#ff5a2a').forEach((e) => { S.mag(u, e, v[0]); S.stun(e, 1); S.burn(u, e, 0.02, 4); }), { body: 'dragon', size: 1.45, trait2: 1 });

  /* ───────── Gezeiten ───────── */
  U('krabbe', 'Krabbenpanzer', 1, 'gezeiten bollwerk', 'tank', [20, 70], 'Einigeln',
    'Erhält einen Schild von {0}. Feinde neben ihm erleiden {1} magischen Schaden.', [[230, 340, 520], [90, 135, 210]],
    (S, u, t, v) => { S.shield(u, u, v[0], 4); S.ring(u.cell, 1, '#5ad0c8'); S.zone(u, u.cell, 1).forEach((e) => S.mag(u, e, v[1])); }, { body: 'crab' });
  U('perle', 'Perlentaucherin', 1, 'gezeiten assassine', 'sin', [0, 50], 'Auftauchen',
    'Verursacht {0} magischen Schaden und heilt sich um {1}.', [[230, 345, 540], [110, 165, 260]],
    (S, u, t, v) => { S.slash(t, '#8ff0e8'); S.mag(u, t, v[0]); S.heal(u, u, v[1]); });
  U('quelle', 'Quellnymphe', 2, 'gezeiten priester', 'supp', [20, 60], 'Springquell',
    'Heilung springt über die 3 schwächsten Verbündeten: je {0}.', [[150, 225, 350]],
    (S, u, t, v) => { let p = u; S.allies(u).sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax).slice(0, 3).forEach((a) => { S.beam(p, a, '#6fe0ff'); S.heal(u, a, v[0]); p = a; }); });
  U('koralle', 'Korallenalchemist', 3, 'gezeiten alchemist', 'mage', [20, 80], 'Schaumfalle',
    'Schließt das Ziel und seine Nachbarn {1} s lang ein und verursacht {0} magischen Schaden.', [[235, 350, 570], [1.25, 1.5, 2]],
    (S, u, t, v) => S.bolt(u, t, '#7ff0e0', () => { S.ring(t.cell, 1, '#7ff0e0'); S.zone(u, t.cell, 1).forEach((e) => { S.mag(u, e, v[0]); S.stun(e, v[1], 'bubble'); }); }));
  U('harpunier', 'Harpunier', 4, 'gezeiten schuetze', 'range', [0, 80], 'Harpune',
    'Zieht den entferntesten Feind heran, verursacht {0} % Angriffsschaden und betäubt ihn {1} s lang.', [[450, 470, 1300], [1.5, 1.75, 4]],
    (S, u, t, v) => { const e = S.far(u); S.beam(u, e, '#b8f0ff'); S.blink(e, u.cell, 3); S.phys(u, e, v[0]); S.stun(e, v[1]); u.target = e.alive ? e : null; }, { size: 1.08 });
  U('leviathan', 'Leviathan', 5, 'gezeiten beschwoerer', 'mage', [40, 110], 'Sturmflut',
    'Eine Flutwelle trifft alle Feinde für {0} magischen Schaden und betäubt sie 1 s lang. Ruft {1} Tentakel.', [[225, 340, 1900], [2, 2, 4]],
    (S, u, t, v) => { S.wave(u.team, '#4ac8e0'); S.enemies(u).forEach((e) => { S.mag(u, e, v[0]); S.stun(e, 1); }); for (let i = 0; i < v[1]; i++) S.summon(u, 'tentakel', t.cell); }, { body: 'squid', size: 1.3 });

  /* ───────── Verstärkung: je Herkunft drei weitere Einheiten ───────── */
  U('schmiedin', 'Glutschmiedin', 2, 'glut bollwerk', 'tank', [30, 80], 'Ambossschlag',
    'Erhält einen Schild von {0}. Der Hammerschlag verursacht am Ziel und seinen Nachbarn {1} magischen Schaden.', [[270, 405, 640], [110, 165, 270]],
    (S, u, t, v) => { S.shield(u, u, v[0], 4); S.ring(t.cell, 1, '#ff8a3c'); S.zone(u, t.cell, 1).forEach((e) => S.mag(u, e, v[1])); });
  U('salamander', 'Lavasalamander', 3, 'glut assassine', 'sin', [0, 60], 'Magmaspur',
    'Schießt durch die Linie und verursacht {0} magischen Schaden. Getroffene brennen 4 s lang.', [[280, 420, 690]],
    (S, u, t, v) => S.line(u, t, 4, '#ff7a3a').forEach((e) => { S.mag(u, e, v[0]); S.burn(u, e, 0.015, 4); }), { body: 'lizard' });
  U('magma', 'Magmabrauer', 4, 'glut alchemist', 'mage', [20, 80], 'Vulkanausbruch',
    'Drei Ausbrüche auf der dichtesten Feindgruppe verursachen im Umkreis von 1 Feld je {0} magischen Schaden und senken Rüstung um 20.', [[185, 280, 950]],
    (S, u, t, v) => { for (let i = 0; i < 3; i++) S.after(i * 0.45, () => { const c = S.dense(u, 1); S.ring(c, 1, '#ff6a2a', 1); S.zone(u, c, 1).forEach((e) => { S.mag(u, e, v[0]); S.buff(e, { arm: -20 }, 5); }); }); }, { size: 1.12 });

  U('fuchs', 'Schneefuchs', 1, 'frost assassine', 'sin', [0, 45], 'Kalte Fährte',
    'Beißt für {0} % Angriffsschaden zu und verlangsamt das Ziel um 40 %. Verlangsamte Ziele erleiden 30 % mehr.', [[220, 235, 260]],
    (S, u, t, v) => { S.slash(t, '#c9f1ff'); S.phys(u, t, v[0] * (S.isChilled(t) ? 1.3 : 1)); S.chill(t, 0.4, 3); }, { body: 'fox' });
  U('mammut', 'Eismammut', 3, 'frost raufbold', 'brawl', [20, 80], 'Lawinenstampfer',
    'Stampft auf: {0} magischer Schaden im Umkreis von 1 Feld und 1 s Betäubung. Heilt sich um {1}.', [[210, 315, 520], [160, 240, 390]],
    (S, u, t, v) => { S.ring(u.cell, 1, '#c5efff', 1); S.zone(u, u.cell, 1).forEach((e) => { S.mag(u, e, v[0]); S.stun(e, 1); }); S.heal(u, u, v[1]); }, { body: 'mammoth', size: 1.22 });
  U('aurora', 'Aurora', 5, 'frost schuetze priester', 'range', [20, 90], 'Polarlicht',
    'Ein Lichtband fegt durch die Linie: {0} magischer Schaden und 1 s eingefroren. Alle Verbündeten erhalten einen Schild von {1}.', [[380, 570, 2600], [160, 240, 900]],
    (S, u, t, v) => { S.line(u, t, 9, '#a8ffe8').forEach((e) => { S.mag(u, e, v[0]); S.stun(e, 1, 'ice'); }); S.allies(u).forEach((a) => S.shield(u, a, v[1], 4)); }, { size: 1.15 });

  U('spinne', 'Schattenspinne', 1, 'schatten beschwoerer', 'brawl', [20, 70], 'Brutnetz',
    'Fesselt das Ziel 1 s lang, verursacht {0} magischen Schaden und ruft einen Spinnling.', [[120, 180, 290]],
    (S, u, t, v) => { S.beam(u, t, '#c9b0ff'); S.mag(u, t, v[0]); S.stun(t, 1, 'root'); S.summon(u, 'spinnling', u.cell); }, { body: 'spider' });
  U('daemmer', 'Dämmerpriester', 2, 'schatten priester', 'supp', [20, 70], 'Blutopfer',
    'Entzieht dem Ziel {0} Leben als magischen Schaden und heilt den schwächsten Verbündeten um {1}.', [[150, 225, 360], [200, 300, 470]],
    (S, u, t, v) => { S.beam(u, t, '#c0407a'); S.mag(u, t, v[0]); const a = S.hurt(u); S.beam(t, a, '#c0407a'); S.heal(u, a, v[1]); });
  U('gargoyle', 'Nachtgargoyle', 4, 'schatten bollwerk', 'tank', [40, 100], 'Steinerner Schlaf',
    'Erstarrt: Schild von {0} und Heilung um {1}. Bricht nach 2 s hervor und verursacht im Umkreis von 2 Feldern {2} magischen Schaden.', [[420, 630, 1700], [180, 270, 900], [200, 300, 1100]],
    (S, u, t, v) => { S.shield(u, u, v[0], 4); S.heal(u, u, v[1]); S.taunt(u, 2, 2); S.after(2, () => { if (!u.alive) return; S.ring(u.cell, 2, '#a56bff', 1); S.zone(u, u.cell, 2).forEach((e) => S.mag(u, e, v[2])); }); }, { body: 'gargoyle', size: 1.18 });

  U('pilz', 'Pilzbrauer', 2, 'wald alchemist', 'mage', [10, 65], 'Sporenwolke',
    'Sporen im Umkreis von 1 Feld um das Ziel: über 3 s {0} magischer Schaden und 25 % langsamer.', [[230, 345, 550]],
    (S, u, t, v) => { const c = t.cell; for (let i = 0; i < 3; i++) S.after(i, () => { S.ring(c, 1, '#b8e06a'); S.zone(u, c, 1).forEach((e) => { S.mag(u, e, v[0] / 3); S.chill(e, 0.25, 1.5); }); }); }, { body: 'mushroom' });
  U('hirsch', 'Hirschritter', 3, 'wald ritter', 'brawl', [20, 75], 'Geweihsturm',
    'Rammt das Ziel für {0} % Angriffsschaden, betäubt es {1} s lang und erhält einen Schild von {2}.', [[270, 285, 310], [1.25, 1.5, 2], [220, 330, 540]],
    (S, u, t, v) => { S.shield(u, u, v[2], 4); S.slash(t, '#a8d467'); S.phys(u, t, v[0]); S.stun(t, v[1]); }, { body: 'stag', size: 1.12 });
  U('luchs', 'Luchsklinge', 4, 'wald klinge', 'duel', [0, 60], 'Rudeljagd',
    'Springt zwischen {1} nahen Feinden umher und trifft jeden für {0} % Angriffsschaden. Erhält 4 s lang 40 % Angriffstempo.', [[210, 220, 560], [4, 4, 7]],
    (S, u, t, v) => { S.near(u, v[1], 4).forEach((e, i) => S.after(i * 0.13, () => { if (!u.alive || !e.alive) return; S.slash(e, '#b8f07a'); S.phys(u, e, v[0]); })); S.buff(u, { asP: 0.4 }, 4); }, { size: 1.08 });

  U('widder', 'Donnerwidder', 1, 'sturm raufbold', 'brawl', [10, 60], 'Kopfstoß',
    'Verursacht {0} % Angriffsschaden und betäubt das Ziel {1} s lang.', [[200, 215, 240], [1, 1.25, 1.75]],
    (S, u, t, v) => { S.strike(t, '#ffe65a'); S.phys(u, t, v[0]); S.stun(t, v[1]); }, { body: 'ram' });
  U('wolke', 'Wolkentänzerin', 2, 'sturm assassine', 'sin', [0, 50], 'Windschritt',
    'Trifft zweimal für je {0} % Angriffsschaden und weicht 0,8 s lang allen Angriffen aus.', [[145, 155, 170]],
    (S, u, t, v) => { S.slash(t, '#dff0ff'); S.phys(u, t, v[0]); S.phys(u, t, v[0]); S.hide(u, 0.8); });
  U('dschinn', 'Sturmdschinn', 4, 'sturm bollwerk', 'tank', [40, 100], 'Auge des Orkans',
    'Erhält einen Schild von {0}. 4 s lang schlägt jede Sekunde ein Blitz in 2 Feinde in der Nähe ein: je {1} magischer Schaden.', [[430, 645, 1700], [120, 180, 620]],
    (S, u, t, v) => { S.shield(u, u, v[0], 5); for (let i = 0; i < 4; i++) S.after(0.2 + i, () => { if (!u.alive) return; S.near(u, 2, 3).forEach((e) => { S.strike(e, '#ffe65a'); S.mag(u, e, v[1]); }); }); }, { body: 'djinn', size: 1.2 });

  U('banshee', 'Klageweib', 2, 'grab priester', 'supp', [20, 70], 'Klagelied',
    'Schrei im Kegel: {0} magischer Schaden und 5 s lang 25 % weniger Tempo. Heilt nahe Verbündete um {1}.', [[130, 195, 310], [110, 165, 260]],
    (S, u, t, v) => { S.cone(u, t, 4, '#8ff5c6').forEach((e) => { S.mag(u, e, v[0]); S.chill(e, 0.25, 5); }); S.allies(u, 2).forEach((a) => S.heal(u, a, v[1])); }, { body: 'ghost', ghost: 1 });
  U('armbrust', 'Knochenschütze', 3, 'grab schuetze', 'range', [0, 70], 'Grabbolzen',
    'Ein schwerer Bolzen trifft für {0} % Angriffsschaden. Stirbt das Ziel, erhebt sich dort ein Skelett.', [[360, 375, 400]],
    (S, u, t, v) => S.bolt(u, t, '#8ff5c6', () => { const c = t.cell; S.phys(u, t, v[0]); if (!t.alive) S.summon(u, 'skelett', c); }));
  U('schnitter', 'Gevatter Tod', 5, 'grab klinge assassine', 'duel', [20, 80], 'Letzte Ernte',
    'Die Sense trifft alle Feinde im Umkreis von 2 Feldern für {0} % Angriffsschaden. Wer danach unter {1} % Leben liegt, stirbt sofort.', [[210, 220, 800], [12, 15, 50]],
    (S, u, t, v) => { S.ring(u.cell, 2, '#6fffb8', 1); S.zone(u, u.cell, 2).forEach((e) => { S.slash(e, '#8ff5c6'); S.phys(u, e, v[0]); if (e.alive && e.hp < (e.hpMax * v[1]) / 100) S.dmg(u, e, e.hpMax * 2, 't', { abil: 1 }); }); }, { size: 1.18 });

  U('moerser', 'Dampfmörser', 3, 'uhrwerk schuetze', 'range', [0, 70], 'Sperrfeuer',
    'Feuert auf die dichteste Feindgruppe: {0} % Angriffsschaden im Umkreis von 1 Feld.', [[230, 240, 260]],
    (S, u, t, v) => { const c = S.dense(u, 1); S.after(0.35, () => { S.ring(c, 1, '#ffc060', 1); S.zone(u, c, 1).forEach((e) => S.phys(u, e, v[0])); }); }, { body: 'mortar' });
  U('saege', 'Sägenläufer', 3, 'uhrwerk klinge', 'duel', [0, 55], 'Kreissäge',
    'Fünf schnelle Schnitte für je {0} % Angriffsschaden. Jeder senkt die Rüstung des Ziels 4 s lang um 6.', [[68, 72, 80]],
    (S, u, t, v) => { for (let i = 0; i < 5; i++) S.after(i * 0.12, () => { if (!u.alive) return; const x = t.alive ? t : S.near(u, 1, 1)[0]; if (x) { S.phys(u, x, v[0]); S.buff(x, { arm: -6 }, 4); } }); }, { body: 'sawbot' });
  U('dampfross', 'Dampfross', 4, 'uhrwerk ritter', 'brawl', [30, 90], 'Volldampf',
    'Stürmt durch die Linie: {0} % Angriffsschaden und 1 s Betäubung. Verbündete im Umkreis von 2 Feldern erhalten einen Schild von {1}.', [[260, 275, 800], [220, 330, 1100]],
    (S, u, t, v) => { S.line(u, t, 5, '#ffd58a').forEach((e) => { S.phys(u, e, v[0]); S.stun(e, 1); }); S.allies(u, 2).forEach((a) => S.shield(u, a, v[1], 4)); }, { body: 'steed', size: 1.2 });

  U('hase', 'Mondhase', 1, 'sterne raufbold', 'brawl', [0, 50], 'Sternenhaken',
    'Ein Kinnhaken für {0} % Angriffsschaden. Erhält 4 s lang 30 % Angriffstempo und heilt sich um {1}.', [[190, 205, 230], [90, 135, 210]],
    (S, u, t, v) => { S.slash(t, '#f0b8ff'); S.phys(u, t, v[0]); S.buff(u, { asP: 0.3 }, 4); S.heal(u, u, v[1]); }, { body: 'rabbit' });
  U('sternklinge', 'Sternenklinge', 3, 'sterne klinge', 'duel', [0, 55], 'Sternbildtanz',
    'Zeichnet einen Stern: 3 Hiebe für je {0} % Angriffsschaden und am Ende {1} magischer Schaden an allen Nachbarn.', [[95, 100, 110], [140, 210, 340]],
    (S, u, t, v) => { for (let i = 0; i < 3; i++) S.after(i * 0.14, () => { if (u.alive && t.alive) { S.slash(t, '#f0b8ff'); S.phys(u, t, v[0]); } }); S.after(0.5, () => { if (!u.alive) return; S.ring(u.cell, 1, '#f0b8ff'); S.zone(u, u.cell, 1).forEach((e) => S.mag(u, e, v[1])); }); });
  U('wal', 'Sternenwal', 4, 'sterne bollwerk', 'tank', [40, 100], 'Gesang der Tiefe',
    'Verspottet Feinde im Umkreis von 2 Feldern und erhält einen Schild von {0}. Verbündete erhalten 10 Mana und heilen {1}.', [[460, 690, 1800], [120, 180, 650]],
    (S, u, t, v) => { S.shield(u, u, v[0], 5); S.taunt(u, 2, 2); S.allies(u).forEach((a) => { if (a !== u) { S.mana(a, 10); S.heal(u, a, v[1]); } }); }, { body: 'whale', size: 1.22 });

  U('echse', 'Echsenkrieger', 1, 'drache ritter', 'tank', [20, 70], 'Schwanzhieb',
    'Trifft alle Feinde neben sich für {0} magischen Schaden und erhält einen Schild von {1}.', [[100, 150, 240], [190, 285, 440]],
    (S, u, t, v) => { S.shield(u, u, v[1], 4); S.ring(u.cell, 1, '#ff9a5a'); S.zone(u, u.cell, 1).forEach((e) => S.mag(u, e, v[0])); });
  U('nest', 'Nesthüterin', 2, 'drache beschwoerer', 'supp', [30, 80], 'Schlüpfzeit',
    'Ein Ei bricht auf: Ruft einen Jungdrachen. Verbündete neben ihr heilen {0}.', [[130, 195, 310]],
    (S, u, t, v) => { S.summon(u, 'jungdrache', t.cell); S.allies(u, 1).forEach((a) => S.heal(u, a, v[0])); });
  U('basilisk', 'Basilisk', 4, 'drache magier', 'mage', [20, 85], 'Steinblick',
    'Der Blick trifft {1} Feinde: je {0} magischer Schaden und {2} s Betäubung.', [[300, 450, 1500], [3, 3, 6], [1.25, 1.5, 4]],
    (S, u, t, v) => S.near(u, v[1]).forEach((e) => { S.beam(u, e, '#ffb05a'); S.mag(u, e, v[0]); S.stun(e, v[2]); }), { body: 'serpent', size: 1.18 });

  U('qualle', 'Leuchtqualle', 2, 'gezeiten magier', 'mage', [10, 65], 'Nesselschlag',
    'Ein Stromschlag springt über {1} Feinde: je {0} magischer Schaden und 0,5 s Betäubung.', [[150, 225, 360], [3, 3, 4]],
    (S, u, t, v) => S.chain(u, t, v[1], '#9ff0e4').forEach((e) => { S.mag(u, e, v[0]); S.stun(e, 0.5); }), { body: 'jelly' });
  U('hai', 'Riffhai', 3, 'gezeiten raufbold', 'brawl', [0, 60], 'Blutrausch',
    'Beißt für {0} % Angriffsschaden zu. Gegen Ziele unter halbem Leben sind es 50 % mehr. Heilt sich um 40 % des Schadens.', [[290, 305, 335]],
    (S, u, t, v) => { S.slash(t, '#9ff0e4'); S.healRaw(u, u, S.phys(u, t, v[0] * (t.hp < t.hpMax / 2 ? 1.5 : 1)) * 0.4); }, { body: 'shark', size: 1.12 });
  U('kroete', 'Riffschildkröte', 4, 'gezeiten ritter', 'tank', [40, 100], 'Korallenpanzer',
    'Alle Verbündeten im Umkreis von 2 Feldern erhalten {0} Rüstung und Magieresistenz für 5 s. Sie selbst erhält einen Schild von {1}.', [[30, 45, 130], [480, 720, 1900]],
    (S, u, t, v) => { S.ring(u.cell, 2, '#6fe8e0', 1); S.shield(u, u, v[1], 5); S.allies(u, 2).forEach((a) => S.buff(a, { arm: v[0], mr: v[0] }, 5)); }, { body: 'turtle', size: 1.22 });

  /* ───────── Sam: nur für den Spieler, Starteinheit des Kommandanten Sam ───────── */
  U('sam', 'Sam', 3, 'original klinge', 'duel', [0, 50], 'Cap-Wurf',
    'Wirft seine Basecap. Sie prallt von {1} Feinden ab, verursacht je {0} % Angriffsschaden und betäubt den ersten 1 s lang. Zurück auf dem Kopf heilt sie 30 % seines fehlenden Lebens.', [[125, 135, 170], [3, 4, 6]],
    (S, u, t, v) => { S.stun(t, 1); S.chain(u, t, v[1], '#ff5a4a').forEach((e, i) => S.after(0.08 * i, () => S.phys(u, e, v[0]))); S.after(0.5, () => S.healRaw(u, u, (u.hpMax - u.hp) * 0.3)); }, { pal: 'sam', cls: 'sam', size: 1.08 });

  /* ───────── Die übrigen Kommandanten: jeder nur für den Spieler, der ihn gewählt hat ───────── */
  U('brannt', 'Brannt', 3, 'glut raufbold anfuehrer', 'brawl', [0, 60], 'Kriegsbanner',
    'Rammt sein Banner in den Boden: {0} % Angriffsschaden an allen Feinden im Umkreis von 1 Feld. Verbündete im Umkreis von 2 Feldern greifen 4 s lang {1} % schneller an.', [[225, 240, 300], [25, 35, 55]],
    (S, u, t, v) => { S.ring(u.cell, 2, '#ff8a3c', 1); S.zone(u, t.cell, 1).forEach((e) => S.phys(u, e, v[0])); S.allies(u, 2).forEach((a) => S.buff(a, { asP: v[1] / 100 }, 4)); }, { size: 1.12 });
  U('aurelia', 'Aurelia', 3, 'uhrwerk alchemist anfuehrer', 'mage', [10, 70], 'Goldregen',
    'Lässt Münzen auf die dichteste Feindgruppe regnen: {0} magischer Schaden im Umkreis von 1 Feld und {1} s Betäubung. In jeder zweiten Runde bringt dir der erste Goldregen 1 Gold.', [[190, 285, 480], [0.75, 1, 1.5]],
    (S, u, t, v) => { const c = S.dense(u, 1); S.ring(c, 1, '#ffd65a', 1); S.zone(u, c, 1).forEach((e) => { S.mag(u, e, v[0]); S.stun(e, v[1]); }); if (!u.paid && S.round % 2 === 0) { u.paid = 1; S.loot(u, 1); } });
  U('orin', 'Orin', 3, 'sterne magier anfuehrer', 'mage', [10, 70], 'Runenkette',
    'Eine Rune springt über {1} Feinde und verursacht je {0} magischen Schaden. Jeder Treffer gibt dem Verbündeten mit dem wenigsten Mana 6 Mana.', [[180, 270, 450], [3, 4, 6]],
    (S, u, t, v) => S.chain(u, t, v[1], '#7ab8ff').forEach((e, i) => S.after(0.1 * i, () => { S.mag(u, e, v[0]); let b = null; S.allies(u).forEach((a) => { if (a !== u && a.m1 && (!b || a.mana / a.m1 < b.mana / b.m1)) b = a; }); if (b) S.mana(b, 6); })));
  U('sylva', 'Sylva', 3, 'wald priester anfuehrer', 'supp', [20, 70], 'Blütenkreis',
    'Heilt Verbündete im Umkreis von 2 Feldern um {0}. Ranken halten das Ziel {1} s lang fest und verursachen {2} magischen Schaden.', [[215, 325, 540], [1.5, 1.75, 2.25], [220, 330, 550]],
    (S, u, t, v) => { S.ring(u.cell, 2, '#b8f08a', 1); S.allies(u, 2).forEach((a) => S.heal(u, a, v[0])); S.mag(u, t, v[2]); S.stun(t, v[1]); });
  U('tikka', 'Tikka', 3, 'uhrwerk schuetze anfuehrer', 'range', [0, 70], 'Prototyp',
    'Feuert Raketen auf {1} Feinde für je {0} % Angriffsschaden und wirft eine Kampfdrohne in die Luft.', [[148, 158, 182], [3, 3, 5]],
    (S, u, t, v) => { S.near(u, v[1]).forEach((e) => S.bolt(u, e, '#ffb23a', () => S.phys(u, e, v[0]))); S.summon(u, 'drohne', u.cell); });
  U('nyx', 'Nyx', 3, 'schatten assassine anfuehrer', 'sin', [0, 60], 'Gezinkte Würfel',
    'Wirft zwei Würfel auf das Ziel: {0} % Angriffsschaden, dazu {1} % je Auge. Bei einem Pasch fällt der Schaden doppelt aus.', [[150, 160, 180], [18, 20, 26]],
    (S, u, t, v) => { const a = 1 + Math.floor(S.r() * 6), b = 1 + Math.floor(S.r() * 6); S.slash(t, '#c77dff'); S.phys(u, t, (v[0] + v[1] * (a + b)) * (a === b ? 2 : 1)); });
  U('voss', 'Voss', 3, 'sturm klinge anfuehrer', 'duel', [0, 50], 'Riposte',
    'Drei schnelle Stiche für je {0} % Angriffsschaden. Danach hebt er die Klinge und erhält 3 s lang einen Schild von {1}.', [[94, 100, 116], [160, 240, 430]],
    (S, u, t, v) => { for (let i = 0; i < 3; i++) S.after(0.12 * i, () => { if (u.alive && t.alive) { S.slash(t, '#ff8fb0'); S.phys(u, t, v[0]); } }); S.shield(u, u, v[1], 3); });
  U('kaela', 'Kaela', 3, 'drache beschwoerer anfuehrer', 'range', [20, 90], 'Brutruf',
    'Ruft einen Jungdrachen. Gemeinsam speien sie Feuer: {0} magischer Schaden in einem Kegel von 3 Feldern.', [[140, 210, 350]],
    (S, u, t, v) => { S.cone(u, t, 3, '#ff7a3a').forEach((e) => S.mag(u, e, v[0])); S.summon(u, 'jungdrache', t.cell); });
  U('morrgat', 'Morrgat', 3, 'grab ritter anfuehrer', 'tank', [30, 80], 'Seelenernte',
    'Entreißt allen Feinden im Umkreis von 2 Feldern {0} Leben als magischen Schaden und heilt sich um {1} % davon.', [[185, 280, 470], [70, 75, 85]],
    (S, u, t, v) => { S.ring(u.cell, 2, '#6fffb8', 1); let n = 0; S.zone(u, u.cell, 2).forEach((e) => { n += S.mag(u, e, v[0]) || 0; }); S.healRaw(u, u, (n * v[1]) / 100); }, { size: 1.14 });
  U('maris', 'Maris', 3, 'gezeiten priester anfuehrer', 'mage', [20, 80], 'Springflut',
    'Eine Welle rollt durch die Reihe des Ziels: {0} magischer Schaden an allen Getroffenen. Die drei schwächsten Verbündeten heilt sie um {1}.', [[215, 325, 540], [130, 195, 330]],
    (S, u, t, v) => { S.line(u, t, 7, '#6fe8e0').forEach((e) => S.mag(u, e, v[0])); S.allies(u).sort((a, b) => a.hp / a.hpMax - b.hp / b.hpMax).slice(0, 3).forEach((a) => S.heal(u, a, v[1])); });

  /* ───────── Beschworene Helfer (nicht kaufbar) ───────── */
  const T = (id, name, hp, ad, as, res, rng, look, extra) => {
    UNITS[id] = Object.assign({ id, name, cost: 0, token: true, traits: [], role: 'brawl', hp, ad, as, arm: res, mr: res, rng, m0: 0, m1: 0, look }, extra);
  };
  T('skelett', 'Skelett', 300, 38, 0.75, 10, 1, { pal: 'grab', size: 0.8, cls: 'klinge' });
  T('spinnling', 'Spinnling', 230, 34, 0.9, 10, 1, { pal: 'schatten', body: 'spider', size: 0.6 });
  T('jungdrache', 'Jungdrache', 380, 48, 0.75, 20, 1, { pal: 'drache', body: 'dragon', size: 0.65 });
  T('klon', 'Schattenklon', 420, 65, 0.85, 20, 1, { pal: 'schatten', size: 0.9, cls: 'assassine', ghost: 1 });
  T('baumhirte', 'Baumhirte', 950, 70, 0.6, 40, 1, { pal: 'wald', body: 'tree', size: 1.05 });
  T('drohne', 'Kampfdrohne', 250, 40, 0.9, 10, 3, { pal: 'uhrwerk', body: 'orb', size: 0.7 });
  T('sterngeist', 'Sterngeist', 280, 42, 0.8, 15, 3, { pal: 'sterne', body: 'orb', size: 0.75 });
  T('tentakel', 'Tentakel', 520, 70, 0.7, 25, 2, { pal: 'gezeiten', body: 'tentacle', size: 0.95 });
  T('kappe', 'Herrenlose Kappe', 620, 80, 1.05, 30, 1, { pal: 'sam', body: 'kappe', size: 0.95 });
  T('waechter', 'Geisterwächter', 600, 50, 0.7, 30, 1, { pal: 'sterne', body: 'golem', size: 1, ghost: 1 });

  /* ───────── Monster der Wildnis ───────── */
  const M = (id, name, hp, ad, as, res, rng, look, mana, abil, desc, v, cast) => {
    UNITS[id] = { id, name, cost: 0, pve: true, traits: [], role: rng > 1 ? 'range' : 'brawl', hp, ad, as, arm: res, mr: res, rng, m0: 0, m1: mana || 0, look, abil, desc, v, cast };
  };
  M('schleim', 'Splitterschleim', 260, 24, 0.55, 0, 1, { pal: 'gezeiten', body: 'blob', size: 0.8 });
  M('kobold', 'Kobold', 330, 30, 0.65, 5, 1, { pal: 'wald', cls: 'klinge', size: 0.75 });
  M('koboldwerfer', 'Koboldwerfer', 260, 32, 0.6, 0, 3, { pal: 'wald', cls: 'alchemist', size: 0.75 });
  M('wolf', 'Schattenwolf', 720, 68, 0.8, 15, 1, { pal: 'schatten', body: 'beast', size: 0.95 });
  M('leitwolf', 'Leitwolf', 1700, 105, 0.85, 25, 1, { pal: 'schatten', body: 'beast', size: 1.3 }, 60, 'Heulen', 'Alle Verbündeten erhalten 5 s lang {0} % Angriffstempo.', [[35, 50, 70]],
    (S, u, t, v) => { S.ring(u.cell, 3, '#b58aff'); S.allies(u).forEach((a) => S.buff(a, { asP: v[0] / 100 }, 5)); });
  M('steingolem', 'Steingolem', 3000, 150, 0.6, 50, 1, { pal: 'uhrwerk', body: 'golem', size: 1.2 }, 70, 'Erdstoß', 'Betäubt Nachbarn 1,25 s lang und verursacht {0} magischen Schaden.', [[190, 260, 340]],
    (S, u, t, v) => { S.ring(u.cell, 1, '#d8b070'); S.zone(u, u.cell, 1).forEach((e) => { S.mag(u, e, v[0]); S.stun(e, 1.25); }); });
  M('harpyie', 'Sturmharpyie', 2300, 165, 0.85, 30, 3, { pal: 'sturm', body: 'bird', size: 1.05 }, 60, 'Klingenfedern', 'Trifft 3 Feinde für je {0} % Angriffsschaden.', [[150, 170, 190]],
    (S, u, t, v) => S.near(u, 3).forEach((e) => S.bolt(u, e, '#ffe98a', () => S.phys(u, e, v[0]))));
  M('harpyienkoenigin', 'Harpyienkönigin', 6500, 240, 0.9, 45, 3, { pal: 'sturm', body: 'bird', size: 1.45, hat: 'crown' }, 70, 'Orkanruf', 'Ein Blitz springt über 5 Feinde für je {0} magischen Schaden.', [[330, 400, 480]],
    (S, u, t, v) => S.chain(u, t, 5, '#ffef8a').forEach((e) => S.mag(u, e, v[0])));
  M('aeltester', 'Der Älteste Drache', 26000, 480, 0.9, 80, 2, { pal: 'glut', body: 'dragon', size: 1.8 }, 80, 'Aschesturm', 'Alle Feinde erleiden {0} magischen Schaden und brennen.', [[480, 580, 700]],
    (S, u, t, v) => { S.wave(u.team, '#ff6a2a'); S.enemies(u).forEach((e) => { S.mag(u, e, v[0]); S.burn(u, e, 0.02, 4); }); });
  M('leerenbrut', 'Leerenbrut', 6500, 300, 0.9, 60, 1, { pal: 'schatten', body: 'squid', size: 1.1 }, 60, 'Zerren', 'Betäubt das Ziel 1,5 s lang und heilt sich um {0}.', [[500, 700, 900]],
    (S, u, t, v) => { S.stun(t, 1.5); S.heal(u, u, v[0]); });
  M('kronenfresser', 'Kronenfresser', 38000, 620, 0.9, 90, 2, { pal: 'schatten', body: 'squid', size: 1.8, hat: 'crown' }, 80, 'Weltenriss', 'Alle Feinde erleiden {0} magischen Schaden und sind 1 s betäubt.', [[650, 800, 950]],
    (S, u, t, v) => { S.wave(u.team, '#8a4aff'); S.enemies(u).forEach((e) => { S.mag(u, e, v[0]); S.stun(e, 1); }); });

  /* solo: gehört nur dem Spieler, nie in den allgemeinen Vorrat */
  Object.values(UNITS).forEach((u) => { if (u.traits.includes('original') || u.traits.includes('anfuehrer')) u.solo = 1; });
  AB.SHOP_UNITS = Object.values(UNITS).filter((u) => u.cost > 0);
  AB.unitText = (d, star) => (d.desc || '').replace(/\{(\d)\}/g, (_, i) => {
    const a = d.v[i].map((x) => String(x).replace('.', ','));
    if (star) return '<b>' + a[star - 1] + '</b>';
    return a.every((x) => x === a[0]) ? a[0] : a.join('/');
  });
  AB.unitsByCost = [0, 1, 2, 3, 4, 5].map((c) => AB.SHOP_UNITS.filter((u) => u.cost === c && c && !u.solo));
})(globalThis.AB);
