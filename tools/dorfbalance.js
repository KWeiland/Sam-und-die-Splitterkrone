/* Misst, ob der Dorfausbau das Spiel leichter macht. Gleiche Partien, einmal ohne Dorf und einmal mit voll ausgebautem Dorf.
   node tools/dorfbalance.js guete             Güte der Ausrüstung nach 100 bis 800 Partien, alte und neue Schmiede bei gleichen Einnahmen
   node tools/dorfbalance.js <Stufe> <Kronenlast> <Partien>   Siege und Platz des Testspielers, verteilt auf alle Kerne */
'use strict';
const path = require('path'), os = require('os'), { fork } = require('child_process');
['core', 'data-units', 'data-traits', 'data-items', 'data-meta', 'talents', 'gear', 'ausbau', 'sim', 'game', 'ai'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const AB = globalThis.AB, K = AB.Game, Ge = AB.Gear, Ba = AB.Ausbau;
const GRENZE = {}, CM = Object.keys(AB.CMDS);
const VOLL = Ba.wirkt({ bau: { d: Ba.DET.map((q) => q.id), s: Ba.MAX } }), KEIN = Ba.wirkt({});
const PREIS = Ba.DET.reduce((a, q) => a + q.preis, 0) + Ba.ESSE.reduce((a, q) => a + ((q && q.preis) || 0), 0), JE = 30; /* Splitter je Partie */
/* Ein Satz Legendäres mit Erbstück auf Stufe 5; was nach dem Aufwerten übrig ist, geht ins Umschmieden der schlechtesten Eigenschaft */
function satz(seed, cmd, partien, bo, ab) {
  /* Ohne Auswahl zwischen alt und neu lohnt ein Versuch nur unter einer Grenze; genommen wird die beste */
  if (bo.stufe < 2 && ab == null) return GRENZE[partien] = GRENZE[partien] || [0.5, 0.6, 0.7, 0.8, 0.9].map((v) => { let q = 0; for (let s = 1; s < 120; s++) q += satz(s, CM[s % 11], partien, bo, v).q; return [q, v]; }).sort((a, b) => b[0] - a[0])[0][1], satz(seed, cmd, partien, bo, GRENZE[partien]);
  const L = Ge.sample(seed, 3, 5, cmd), r = AB.mkRng(seed * 31 + 7), auf = L.reduce((a, g) => { let s = 0; for (let l = 0; l < 5; l++) s += Ge.cost(Object.assign({}, g, { l })); return a + s; }, 0);
  const bag = { sc: Math.max(0, Math.round(partien * (JE + bo.truhe + JE * 0.6 * bo.zerleg / 100) - auf - (bo.stufe > 1 ? PREIS : 0))), list: L, eq: {}, rest: 0 }, pur = (g, a) => { const [lo, hi] = Ge.span(g); return (a[1] - lo) / (hi - lo); };
  let halb = bo.stufe > 3 ? partien : 0;
  for (;;) {
    let best = null; L.forEach((g) => g.a.forEach((a, i) => { const q = pur(g, a), w = (bo.stufe > 1 ? (1 - q) ** 2 / 2 : q < ab ? 1 - q : 0) / Ge.reforgeCost(g, bo, bag); if (w > 0 && (!best || w > best.w)) best = { g, i, w }; }));
    if (halb > 0) { bag.halb = 1; halb--; } if (!best || bag.sc < Ge.reforgeCost(best.g, bo, bag)) break;
    const R = Ge.reforge(bag, best.g, best.i, r, bo); if (!R) break; if (bo.stufe > 1 && R.old[1] - R.neu[1] > 6) Ge.zurueck(bag, best.g, best.i, R.old, R.c);
  }
  return { L, q: L.reduce((s, g) => s + g.a.reduce((a, x) => a + pur(g, x), 0) / g.a.length, 0) / L.length };
}
/* Fund = Chance in Prozent, dazu die Ausrüstung */
function partie(s, d, asc, gear, fund, cmd, rival) {
  const G = K.create({ seed: s * 104729, diff: d, cmd, asc, fund, rival, tal: Object.fromEntries(AB.TREES[cmd].filter((x) => !x.pick || x.i % 2 === (s >> 1) % 2).map((x) => [x.i, x.max])), rel: 'beutel', gear }), me = G.players[0], as = (f) => { const x = G.diff; G.diff = 2; f(); G.diff = x; };
  for (;;) {
    as(() => {
      if (G.offer) { K.takeAug(G, me, AB.AI.pickAug(G, me, G.offer.list)); G.offer = null; }
      if (G.event) { const ev = AB.EVENTS.find((e) => e.id === G.event), ok = ev.opts.map((_, i) => i).filter((i) => !ev.opts[i].ok || ev.opts[i].ok(me)); K.eventOpt(G, me, AB.pick(G.rng, ok)); G.event = null; }
      AB.AI.turn(G, me);
    });
    K.startCombat(G, false); if (K.endCombat(G).over) break; K.nextRound(G);
  }
  return me.place;
}
const FAELLE = { ohne: [KEIN, 0, 0], schmiede: [VOLL, 0, 0], voll: [VOLL, VOLL.fund, VOLL.rival], fund100: [KEIN, 100, 0], rival100: [KEIN, 0, 100] };
if (process.send) process.on('message', ({ von, bis, d, asc, n }) => { const o = {}; for (const k in FAELLE) o[k] = []; for (let s = von; s < bis; s++) for (const k in FAELLE) { const cmd = CM[s % CM.length]; o[k].push(partie(s, d, asc, satz(s, cmd, n, FAELLE[k][0]).L, FAELLE[k][1], cmd, FAELLE[k][2])); } process.send(o, () => process.exit()); });
else if (process.argv[2] === 'guete') { if (process.argv[3]) [Ge.ZURUECK, Ge.MEHR[1], Ge.MIND] = process.argv[3].split(',').map(Number); console.log('Dorf kostet', PREIS); [100, 200, 400, 800].forEach((n) => { let a = 0, b = 0; for (let s = 1; s <= 400; s++) { a += satz(s, CM[s % 11], n, KEIN).q; b += satz(s, CM[s % 11], n, VOLL).q; } console.log(n + ' Partien: Güte ohne Dorf ' + (a / 4).toFixed(1) + ', mit Dorf ' + (b / 4).toFixed(1)); }); }
else { const d = +process.argv[2], asc = +process.argv[3] || 0, N = +process.argv[4] || 440, n = +process.argv[5] || 200, C = Math.min(os.cpus().length - 6, 22) || 2, S = {}; let fertig = 0;
  for (let i = 0; i < C; i++) { const p = fork(__filename, []); p.on('message', (o) => { for (const k in o) S[k] = (S[k] || []).concat(o[k]); }); p.on('exit', () => { if (++fertig < C) return; console.log(AB.DIFFS[d].name, 'Kronenlast', asc, 'nach', n, 'Partien'); for (const k in FAELLE) console.log('  ' + k.padEnd(9), 'Siege', ((S[k].filter((x) => x === 1).length / S[k].length) * 100).toFixed(1) + ' %', 'Platz', (S[k].reduce((a, b) => a + b, 0) / S[k].length).toFixed(3), 'n', S[k].length); }); p.send({ von: 1 + Math.floor((i * N) / C), bis: 1 + Math.floor(((i + 1) * N) / C), d, asc, n }); }
}
