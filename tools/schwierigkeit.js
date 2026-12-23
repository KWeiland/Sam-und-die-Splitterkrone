/* Misst, wie ein solider Spieler (KI mit Können 0,8, ohne Boni) auf jeder Schwierigkeit abschneidet.
   node tools/schwierigkeit.js <Stufe 0-4> <Partien> [1 = volle Talente] [Kronenlast] [Kommandanten oder ''] [Seltenheit 0-3 der Ausrüstung] [Stufe 0-5] */
'use strict';
const path = require('path');
['core', 'data-units', 'data-traits', 'data-items', 'data-meta', 'talents', 'gear', 'sim', 'game', 'ai'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const AB = globalThis.AB, K = AB.Game, d = +process.argv[2] || 0, N = +process.argv[3] || 40, FULL = +process.argv[4] || 0, ASC = +process.argv[5] || 0, CM = process.argv[6] ? process.argv[6].split(',') : FULL ? Object.keys(AB.CMDS) : ['brannt', 'aurelia', 'orin'], GQ = process.argv[7] ? +process.argv[7] : -1, GL = +process.argv[8] || 0, P = [];
let end = 0;
for (let s = 1; s <= N; s++) {
  const G = K.create({ seed: s * 104729, diff: d, cmd: CM[s % CM.length], asc: ASC, tal: FULL ? Object.fromEntries(AB.TREES[CM[s % CM.length]].filter((x) => !x.pick || x.i % 2 === (s >> 1) % 2).map((x) => [x.i, x.max])) : null, rel: FULL ? 'beutel' : null, gear: GQ >= 0 ? AB.Gear.sample(s, GQ, GL, GQ > 1 ? CM[s % CM.length] : null) : null }), me = G.players[0], as = (f) => { const x = G.diff; G.diff = 2; f(); G.diff = x; };
  for (;;) {
    as(() => {
      if (G.offer) { K.takeAug(G, me, AB.AI.pickAug(G, me, G.offer.list)); G.offer = null; }
      if (G.event) { const ev = AB.EVENTS.find((e) => e.id === G.event), ok = ev.opts.map((_, i) => i).filter((i) => !ev.opts[i].ok || ev.opts[i].ok(me)); K.eventOpt(G, me, AB.pick(G.rng, ok)); G.event = null; }
      AB.AI.turn(G, me);
    });
    K.startCombat(G, false); if (K.endCombat(G).over) break; K.nextRound(G);
  }
  P.push(me.place); end += G.r;
}
console.log(AB.DIFFS[d].name, 'Platz im Schnitt', (P.reduce((a, b) => a + b, 0) / N).toFixed(2), 'Siege', P.filter((x) => x === 1).length + '/' + N, 'Ende', K.label(Math.round(end / N)));
