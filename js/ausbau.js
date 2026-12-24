/* Dorfausbau: Regeln ohne Anzeige, läuft auch in Node. Bezahlt wird mit den Splittern aus der Ausrüstung (M.gear.sc).
   Gespeichert wird M.bau = { d: [gebaute Details], s: Stufe der Schmiede }. Was davon im Spiel wirkt, liefert B.wirkt. */
(function (AB) {
  'use strict';
  const B = (AB.Ausbau = {});
  /* Boni: Text der Summe, Obergrenze, ob er im Kampf hilft */
  B.BONI = {
    schmied: { t: (n) => 'Umschmieden kostet ' + n + ' % weniger', max: 5 },
    zerleg: { t: (n) => 'Zerlegen bringt ' + n + ' % mehr Splitter', max: 5 },
    truhe: { t: (n) => 'Jede Truhe enthält ' + n + ' Splitter mehr', max: 3 },
    ruhm: { t: (n) => n + ' % mehr Ruhm je Partie', max: 5 },
    fund: { t: (n) => n + ' % Chance auf einen Zusatzfund in Monsterrunden', max: 3, kampf: 1 },
  };
  const d = (id, name, preis, bonus, text) => ({ id, name, preis, bonus, text });
  /* Drei Reihen, die nächste öffnet nach vier Details der vorigen */
  B.REIHEN = [
    [d('zucker', 'Zuckerstangen', 8, 'schmied', 'Vier Laternen am Platz'), d('vogel', 'Vogelhaus', 8, 'zerleg', 'Drei Rotkehlchen ziehen ein'), d('schnee', 'Schneefamilie', 10, 'fund', 'Der Schneemann bleibt nicht allein'), d('katze', 'Dachkatze', 12, 'schmied', 'Wohnt jetzt auf Sams Hütte'), d('burg', 'Schneeburg', 15, 'ruhm', 'Zwei Kinder, eine Schlacht')],
    [d('lebkuchen', 'Lebkuchenhaus', 20, 'truhe', 'Frisch aus dem Ofen'), d('brunnen', 'Wunschbrunnen', 22, 'fund', 'Manchmal kommt etwas zurück'), d('eissam', 'Sam aus Eis', 25, 'schmied', 'Ein Denkmal mit Kappe'), d('rodel', 'Rodelhügel', 28, 'zerleg', 'Runter geht es schnell'), d('eisbahn', 'Eisbahn', 32, 'ruhm', 'Auf dem gefrorenen Fluss')],
    [d('rentier', 'Rentiergehege', 40, 'fund', 'Eine Nase leuchtet'), d('glocke', 'Glockenturm', 48, 'truhe', 'Läutet über dem Tal'), d('muehle', 'Windmühle', 52, 'schmied', 'Dreht sich auch nachts'), d('ballon', 'Heißluftballon', 58, 'schmied', 'Schwebt über dem Dorf'), d('karussell', 'Karussell', 65, 'ruhm', 'Das Herz vom Markt')],
  ];
  B.DET = B.REIHEN.flatMap((R, i) => R.map((x) => Object.assign(x, { reihe: i }))); B.WEITER = 4;
  /* Schmiede: Preis und die Schwierigkeit, auf der ein Sieg vorliegen muss. Kronen aus früheren Partien zählen */
  B.ESSE = [null, { name: 'Schmiede' },
    { name: 'Zweite Esse', preis: 40, sieg: 1, text: 'Misslingt ein Wurf, holst Du den alten Wert zurück. Das kostet noch einmal so viel wie der Versuch.' },
    { name: 'Hammerturm', preis: 90, sieg: 2, text: 'Jeder weitere Versuch am selben Teil wird nur noch 40 statt 50 % teurer.' },
    { name: 'Schmelzrinne', preis: 160, sieg: 3, text: 'Das erste Umschmieden nach jeder Partie kostet die Hälfte.' },
    { name: 'Meisterschmiede', preis: 260, sieg: 4, text: 'Kein neuer Wert liegt mehr unter Güte 10.' }];
  B.MAX = B.ESSE.length - 1;
  /* Heldenhalle: wächst von selbst nach je zwei neuen Kommandanten und noch einmal, wenn alle da sind */
  B.HALLE = [0, 6, 8, 10, 11]; B.helden = (lvl) => Object.values(AB.CMDS).filter((c) => c.lvl <= lvl).length;
  B.halle = (lvl) => { const n = B.helden(lvl); return B.HALLE.filter((v) => n >= v).length; };
  B.clean = (x) => { x = x && typeof x === 'object' ? x : {}; const L = new Set(Array.isArray(x.d) ? x.d : []); return { d: B.DET.filter((q) => L.has(q.id)).map((q) => q.id), s: Math.min(B.MAX, Math.max(1, Math.floor(+x.s) || 1)) }; };
  B.hat = (M, id) => !!M.bau && M.bau.d.includes(id);
  B.stufe = (M) => (M.bau ? M.bau.s : 1);
  B.zahl = (M, i) => B.REIHEN[i].filter((q) => B.hat(M, q.id)).length;
  B.offen = (M, i) => i === 0 || (B.offen(M, i - 1) && B.zahl(M, i - 1) >= B.WEITER);
  /* Bester Sieg über alle Kommandanten, -1 heißt noch keiner */
  B.sieg = (M) => Math.max(-1, ...Object.values(M.cm || {}).map((c) => (c && c.k != null ? +c.k : -1)));
  B.kauf = (M, id) => { const q = B.DET.find((v) => v.id === id); if (!q || B.hat(M, id) || !B.offen(M, q.reihe) || M.gear.sc < q.preis) return null; M.gear.sc -= q.preis; M.bau = B.clean({ d: (M.bau ? M.bau.d : []).concat(id), s: B.stufe(M) }); return q; };
  B.ausbau = (M) => { const n = B.stufe(M) + 1, q = B.ESSE[n]; if (!q || B.sieg(M) < q.sieg || M.gear.sc < q.preis) return null; M.gear.sc -= q.preis; M.bau = { d: M.bau ? M.bau.d : [], s: n }; return q; };
  /* Was davon im Spiel wirkt: Prozente, Splitter je Truhe und die Stufe der Schmiede. gear.js, halle.js und game.js rechnen nur hiermit */
  B.wirkt = (M) => { const o = { stufe: B.stufe(M) }; Object.keys(B.BONI).forEach((k) => { o[k] = Math.min(B.BONI[k].max, B.DET.filter((q) => q.bonus === k && B.hat(M, q.id)).length); });
    /* Ausgleich: Auch die Gegner finden mehr, und zwar etwas öfter als Du, weil die Schmiede Deine Ausrüstung besser macht. Gemessen mit tools/dorfbalance.js */
    o.rival = o.fund + o.stufe - 1; return o; };
  B.boni = (M) => Object.keys(B.BONI).map((k) => ({ k, n: Math.min(B.BONI[k].max, B.DET.filter((q) => q.bonus === k && B.hat(M, q.id)).length) })).filter((b) => b.n);
})(globalThis.AB);
