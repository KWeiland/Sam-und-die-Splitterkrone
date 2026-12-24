/* Prüfungen und Balancing ohne Browser.
   node tools/test.js           – Regeln und Inhalte prüfen
   node tools/test.js balance 40 – 40 KI-Partien auswerten */
'use strict';
const path = require('path');
['core', 'data-units', 'data-traits', 'data-items', 'data-meta', 'talents', 'gear', 'ausbau', 'sim', 'game', 'ai'].forEach((f) => require(path.join(__dirname, '..', 'js', f + '.js')));
const AB = globalThis.AB, K = AB.Game;
let fails = 0;
const ok = (c, m) => { if (!c) { fails++; console.log('FEHLER', m); } };
const T = (units, x) => ({ units, fx: [], ...x });
const X = (id, star, c, r, items) => ({ id, star, c, r, items: items || [] });

function playGame(seed, diff, o) {
  const G = K.create({ seed, diff, auto: true, ...o }); G.sim = 1;
  let n = 0;
  while (G.players.filter((p) => !p.place).length > 1 && n++ < 80) {
    K.startCombat(G, false); K.endCombat(G);
    G.players.forEach((p) => {
      ok(Number.isFinite(p.hp) && Number.isFinite(p.gold), 'Zahlen ' + seed);
      ok(K.board(p).length <= K.slots(G, p), 'Zu viele Einheiten ' + K.label(G.r) + ' ' + K.board(p).length + '/' + K.slots(G, p));
      ok(p.units.every((u) => u.items.length <= 3), 'Zu viele Gegenstände');
      const pos = K.board(p).map((u) => u.c + '|' + u.r); ok(new Set(pos).size === pos.length, 'Doppelt belegtes Feld');
      const bp = K.bench(p).map((u) => u.b); ok(new Set(bp).size === bp.length && bp.every((b) => b < K.BENCH), 'Bank fehlerhaft ' + bp);
    });
    if (G.players.filter((p) => !p.place).length > 1) { G.phase = 'plan'; K.nextRound(G); }
  }
  return G;
}

if (process.argv[2] === 'balance') {
  const N = +process.argv[3] || 30, diff = process.argv[4] ? +process.argv[4] : 3;
  const U = {}, TT = {}, AU = {}, CM = {}, IT = {}; let R = 0, dur = [], pveLoss = {}, over = 0, fights = 0;
  const add = (o, k, pl) => { o[k] = o[k] || { n: 0, s: 0, w: 0 }; o[k].n++; o[k].s += pl; if (pl === 1) o[k].w++; };
  const end = K.endCombat;
  K.endCombat = (G) => { G.fights.forEach((f) => { const S = f.S; fights++; dur.push(S.t); if (S.t >= 40) over++; if (f.b == null) { const k = K.round(G.r).key; pveLoss[k] = pveLoss[k] || [0, 0]; pveLoss[k][0]++; if (S.winner !== 0) pveLoss[k][1]++; } }); return end(G); };
  const lv = {};
  const OFF = +process.argv[5] || 0;
  for (let s = 1 + OFF; s <= N + OFF; s++) {
    const G = playGame(s * 7919, diff); R += G.r;
    G.players.forEach((p) => {
      const b = K.board(p); b.forEach((u) => { add(U, u.id, p.place); u.items.forEach((i) => add(IT, i, p.place)); });
      const c = AB.countTraits(b, p.bonus); for (const t in c) { const k = AB.traitTier(t, c[t]); if (k >= 0) add(TT, t + ' ' + AB.TRAITS[t].steps[k], p.place); }
      p.augs.forEach((a) => add(AU, a, p.place)); add(CM, p.cmd, p.place);
      if (p.place === 1) { lv[p.lvl] = (lv[p.lvl] || 0) + 1; }
    });
  }
  const show = (n, o, min) => { console.log('\n' + n); Object.entries(o).filter(([, v]) => v.n >= (min || 1)).sort((a, b) => a[1].s / a[1].n - b[1].s / b[1].n).forEach(([k, v]) => console.log((v.s / v.n).toFixed(2), String(v.n).padStart(4), k)); };
  dur.sort((a, b) => a - b);
  console.log('Runden im Schnitt', (R / N).toFixed(1), '→', K.label(Math.round(R / N)), '| Kampfdauer Median', dur[dur.length >> 1].toFixed(1), 'p95', dur[Math.floor(dur.length * 0.95)].toFixed(1), '| >40s', ((over / fights) * 100).toFixed(1) + '%', '| Sieger-Stufe', JSON.stringify(lv));
  console.log('Wildnis verloren', Object.entries(pveLoss).map(([k, v]) => k + ': ' + Math.round((v[1] / v[0]) * 100) + '%').join('  '));
  show('Einheiten', U, 5); show('Synergien', TT, 5); show('Kommandanten', CM); show('Segen', AU, 5); show('Gegenstände', IT, 8);
} else {
  ok(AB.SHOP_UNITS.length === 101, '101 Einheiten: ' + AB.SHOP_UNITS.length);
  const tc = {}; AB.SHOP_UNITS.forEach((u) => u.traits.forEach((t) => { ok(AB.TRAITS[t], 'Synergie ' + t); tc[t] = (tc[t] || 0) + 1; }));
  { /* Kommandanten als Einheiten: nur der eigene (und Sam) im Laden, bei Gegnern keiner */
    const solo = Object.keys(AB.CMDS); solo.forEach((c) => ok(AB.UNITS[c] && AB.UNITS[c].solo && AB.CMDS[c].lead === c && !AB.unitsByCost[3].includes(AB.UNITS[c]), 'Kommandant als Einheit ' + c));
    const K = AB.Game || AB.K; if (K) solo.forEach((c) => { const g = K.create({ seed: 5, cmd: c }), me = K.me(g); me.lvl = 7; g.players.forEach((p) => { for (let i = 0; i < 60; i++) { K.rollShop(g, p); p.shop.forEach((x) => x && solo.includes(x.id) && ok(p.human && (x.id === c || x.id === 'sam'), 'Fremder Kommandant im Laden: ' + x.id)); } }); }); else ok(0, 'Spielmodul nicht gefunden');
  }
  console.log('Einheiten je Synergie', JSON.stringify(tc)); console.log('je Kosten', AB.unitsByCost.map((x) => x.length).join(','));
  ok(AB.CRAFTED.length === 36, 'Rezepte ' + AB.CRAFTED.length); ok(Object.keys(AB.RECIPES).length === 45, 'Kombinationen');
  const dummy = () => T([X('eiswall', 2, 2, 0), X('eiswall', 2, 3, 0), X('eiswall', 2, 4, 0), X('kupfer', 2, 3, 3), X('stern', 2, 1, 3)]);
  Object.values(AB.UNITS).forEach((d) => [1, 2, 3].forEach((s) => {
    ok(!/\{|undefined/.test(AB.unitText(d)), 'Text ' + d.id);
    const S = new AB.Battle(T([X(d.id, s, 3, 1), X('mond', 1, 3, 3)]), dummy(), { seed: 5, vis: true }).run();
    ok(S.over && S.units.every((u) => Number.isFinite(u.hp) && Number.isFinite(u.sDmg)), 'Kampf ' + d.id);
    if (d.cast && s === 2) ok(S.units.some((u) => u.id === d.id && u.casts), 'zaubert nie: ' + d.id);
  }));
  Object.values(AB.ITEMS).filter((i) => !i.tool).forEach((i) => { const S = new AB.Battle(T([X('gletscher', 2, 3, 0, [i.id]), X('gewitter', 2, 3, 3, [i.id])]), dummy(), { seed: 9, vis: true }).run(); ok(S.over && S.units.every((u) => Number.isFinite(u.hp)), 'Gegenstand ' + i.id); });
  Object.values(AB.AUGS).filter((a) => a.fx).forEach((a) => { const S = new AB.Battle(T([X('gletscher', 2, 3, 0), X('gewitter', 2, 3, 3)], { fx: [(s, t, u) => a.fx(s, t, u, { hp: 30 })] }), dummy(), { seed: 9 }).run(); ok(S.over, 'Segen ' + a.id); });
  /* Gleicher Startwert ergibt den gleichen Kampf */
  const one = () => new AB.Battle(T([X('gletscher', 2, 3, 0)]), dummy(), { seed: 77 }).run(); const a = one(), b = one(); ok(a.t === b.t && a.winner === b.winner, 'Kampf nicht reproduzierbar');
  /* Alle Ereignisse und Segen auf einen Spieler anwenden */
  const G = K.create({ seed: 3, diff: 1 }), p = K.me(G);
  AB.EVENTS.forEach((e) => e.opts.forEach((_, i) => { p.gold = 50; p.hp = 50; G.event = e.id; ok(typeof K.eventOpt(G, p, i) === 'string', 'Ereignis ' + e.id + i); }));
  Object.keys(AB.AUGS).forEach((x) => K.takeAug(G, p, x));
  Object.keys(AB.CMDS).forEach((c) => { p.cmd = c; p.cd = 0; K.useCmd(G, p); });
  /* Talente, Relikte, Regeln und Kronenlast */
  Object.keys(AB.CMDS).forEach((c, n) => {
    { const g = K.create({ seed: 9 + n, cmd: c }), L = AB.CMDS[c].lead, us = K.me(g).units; ok(AB.UNITS[L].cost === 3 && us.length === 1 && us[0].id === L, 'Starteinheit ' + c); g.r = 2; K.nextRound(g); ok(K.me(g).shop.some((x) => x.id === L), 'Starteinheit im Laden ' + c); }
    ok(AB.TREES[c] && AB.TREES[c].length === 8, 'Talentbaum ' + c);
    [0, 1].forEach((side) => { const t = {}; AB.TREES[c].forEach((x) => { if (!x.pick || x.i % 2 === side) t[x.i] = x.max; });
      const g = K.create({ seed: 50 + n, diff: 4, cmd: c, tal: t, rel: AB.RELICS[(n + side) % 8].id, asc: 10, muts: ['mager', 'karg', 'macht'] }), q = K.me(g); ok(q.shop.length === 4, 'Karger Laden');
      for (let i = 0; i < 24 && !q.place; i++) { if (g.offer) { K.takeAug(g, q, g.offer.list[0]); g.offer = null; } g.event = null; K.useCmd(g, q); AB.AI.turn(g, q); K.startCombat(g, false); ok(g.fights.every((f) => f.S.units.every((u) => Number.isFinite(u.hp) && Number.isFinite(u.amp))), 'Talentkampf ' + c); if (K.endCombat(g).over) break; ok(Number.isFinite(q.gold) && Number.isFinite(q.hp), 'Talentwerte ' + c); K.nextRound(g); }
      const j = JSON.parse(JSON.stringify(g)); ok(K.mods(K.me(j)).length === K.mods(q).length, 'Talente gespeichert'); });
  });
  { const c = { xp: 99999, k: -1, t: {} }, L = AB.TREES.sam; ok(AB.master(c.xp).l === 13, 'Meisterschaft'); ok(!AB.talWhy('sam', c, L[0]) && AB.talWhy('sam', c, L[2]), 'Krone verlangt'); c.k = 0; ok(!AB.talWhy('sam', c, L[2]), 'Reihe 2 frei'); c.t[2] = 1; ok(AB.talWhy('sam', c, L[3]), 'Nur eines von beiden'); c.k = 4; ok(!AB.talWhy('sam', c, L[3]), 'Beide mit Kronenprüfung'); }
  /* Ausrüstung: jede Eigenschaft und Eigenart im Kampf, Truhen, Prüfung fremder Werte */
  { const Ge = AB.Gear;
    Object.keys(Ge.OWN).forEach((e, i) => [2, 3].forEach((q) => { const s = Ge.OWN[e].s, A = Object.keys(Ge.AFF).filter((k) => Ge.AFF[k].s === s); [0, 3].forEach((o) => {
      const g0 = Ge.clean({ n: 1, s, b: i % 5, q, l: 5, a: A.slice(o, o + 3).map((k) => [k, 100]), e }), cmd = Object.keys(AB.CMDS)[i % 11], g = K.create({ seed: 70 + i, diff: 4, cmd, gear: [g0] }), p = K.me(g); ok(g0.e === e && p.gear.length === 1, 'Ausrüstung angelegt ' + e);
      ok(Ge.lines(g0, cmd).concat(Ge.ownText(g0, cmd), Ge.name(g0)).every((x) => x && !/undefined|NaN|\{/.test(x)), 'Text ' + e);
      for (let r = 0; r < 12 && !p.place; r++) { if (g.offer) { K.takeAug(g, p, g.offer.list[0]); g.offer = null; } g.event = null; AB.AI.turn(g, p); K.startCombat(g, false); ok(g.fights.every((f) => f.S.units.every((u) => Number.isFinite(u.hp) && Number.isFinite(u.amp))), 'Ausrüstungskampf ' + e); if (K.endCombat(g).over) break; ok(Number.isFinite(p.gold), 'Gold ' + e); K.nextRound(g); }
      ok(K.mods(K.me(JSON.parse(JSON.stringify(g)))).length === K.mods(p).length, 'Ausrüstung gespeichert'); }); }));
    Object.keys(Ge.UNI).forEach((u, i) => { const X = Ge.UNI[u]; ok(X.cmd in AB.CMDS && [0, 1, 2, 3].every((w) => X.d(w) && !/[<>{]|undefined|NaN/.test(X.d(w)) && (!w || X.d(w) !== X.d(w - 1))), 'Erbstück ' + u); let hit = 0;
      [1, 2, 3].forEach((q) => { const g0 = Ge.clean({ n: 1, s: 5, l: 5, a: [['wucht', 100], ['leben', 100]], u, w: q }), g = K.create({ seed: 170 + i * 7 + q, diff: 3, cmd: X.cmd, gear: [g0].concat(Ge.sample(i + q, 3, 5)) }), p = K.me(g); ok(p.gear.length === 6, 'Sechs Plätze ' + u);
        for (let r = 0; r < 22 && !p.place; r++) { if (g.offer) { K.takeAug(g, p, g.offer.list[0]); g.offer = null; } g.event = null; AB.AI.turn(g, p); K.startCombat(g, false); ok(g.fights.every((f) => f.S.units.every((x) => Number.isFinite(x.hp) && Number.isFinite(x.amp) && Number.isFinite(x.hpMax))), 'Erbstückkampf ' + u); if (g.fights.some((f) => f.S.units.some((x) => x.team === 0 && x.id === X.cmd))) hit++; if (K.endCombat(g).over) break; ok(Number.isFinite(p.gold), 'Gold ' + u); K.nextRound(g); } }); ok(hit > 5, 'Held kaum im Kampf ' + u); });
    Object.keys(AB.CMDS).forEach((c) => ok(Object.values(Ge.UNI).filter((x) => x.cmd === c).length >= 2, 'Erbstücke für ' + c));
    { const old = { v: 1, sc: 5, n: 4, list: [{ n: 1, s: 0, b: 0, q: 0, l: 1, a: [['wucht', 50]] }, { n: 2, s: 2, b: 0, q: 0, l: 0, a: [['gold', 50]] }, { n: 3, s: 5, u: 'krake', l: 0, a: [['wucht', 5]] }], eq: { sam: [1, 0, 2], nyx: [0, 0, 0, 0, 0, 3] }, box: [[1, 5]] }, b = Ge.migrate(Ge.cleanBag(old), { cm: { sam: { k: 2 }, nyx: { k: 0 } } }); ok(b.eq.sam.join() === '1,0,2,0,0,0' && !b.eq.nyx && b.box.length === 2 && b.box[1][2] === 'sam' && Ge.open(b, 1).list[0].u && Ge.migrate(Ge.cleanBag(b), { cm: { sam: { k: 4 } } }).box.length === 1, 'Altes Lager übernommen'); }
    ok(Ge.BOX.slice(0, 4).every((b) => Math.abs(b.odds.reduce((x, y) => x + y, 0) - 100) < 1e-9), 'Truhenchancen ergeben 100 %');
    ok(Ge.PLACE[8] === 0 && Ge.PLACE[7] > 0 && Ge.boxFor(Ge.PLACE[8] * 99) === -1, 'Letzter Platz ohne Lohn');
    ok([0, 1, 2, 3].every((d) => Ge.luck(d + 1, [], 0) > Ge.luck(d, [], 0)) && Ge.luck(2, ['macht'], 0) > Ge.luck(2, [], 0) && Ge.luck(4, [], 3) > Ge.luck(4, [], 2), 'Schwereres bringt mehr Glück');
    ok([0, 1, 2, 3].every((t) => [0.2, 1, 5, 30].every((L) => { const w = Ge.weights(t, L); return w.every((x) => x >= 0) && Math.abs(w.reduce((a, x) => a + x, 0) - 100) < 1e-9; })), 'Chancen mit Glück ergeben 100 %');
    { const c = Ge.cleanBag({ v: 2, box: [[3, 9, 'sam', 330], [3, 9, 'sam', -4], [3, 9, 'sam', 'x'], [2, 5]] }); ok(c.box[0][3] === 330 && c.box.slice(1).every((b) => b[3] == null), 'Truhen mit Glück prüfen');
      let a = 0, b = 0; for (let i = 1; i < 4000; i++) { const g = Ge.cleanBag({ v: 2, box: [[3, i * 7919, 'sam', 100], [3, i * 7919, 'sam', 500]] }); a += Ge.open(g, 0).list.filter((x) => x.q > 2).length; b += Ge.open(g, 0).list.filter((x) => x.q > 2).length; } ok(a / 8000 > 0.02 && a / 8000 < 0.04 && b / a > 4 && b / a < 6.2, 'Glück wirkt in der Truhe'); }
    ok(Ge.heir({}, 'sam', 1) && !Ge.heir({}, 'sam', 0) && !Ge.heir({ sam: { k: 1 } }, 'nyx', 2) && Ge.heir({ sam: { k: 4 } }, 'nyx', 4) && !Ge.heir({ sam: { k: 4 } }, 'sam', 4), 'Regel für die Erbtruhe');
    { const P = (n) => ({ n, s: 0, b: 0, q: 1, l: 0, a: [['wucht', 50], ['hast', 50]] }), old = { v: 2, sc: 0, list: [P(1), P(2)], eq: { sam: [1, 0, 0, 0, 0, 0], nyx: [1, 0, 0, 0, 0, 0] } }, b = Ge.migrate(Ge.cleanBag(old), { cm: { sam: { xp: 10 }, nyx: { xp: 90 } } });
      ok(b.v === 3 && b.list[0].c === 'nyx' && !b.list[1].c && b.eq.nyx[0] === 1 && !b.eq.sam && !b.box.length, 'Doppelt getragenes Teil bleibt beim meistgespielten'); ok(!Ge.wear(b, 'sam', b.list[0]) && !b.eq.sam && Ge.wear(b, 'sam', b.list[1]) === 2 && b.list[1].c === 'sam', 'Seelenbindung'); Ge.wear(b, 'sam', b.list[1]);
      ok(!b.eq.sam && b.list[1].c === 'sam' && JSON.stringify(Ge.migrate(Ge.cleanBag(JSON.parse(JSON.stringify(b))), {})) === JSON.stringify(b), 'Bindung bleibt nach Ablegen und Laden'); }
    { const L = [0, 1, 2, 3].flatMap((q) => [0, 1, 2, 3, 4].map((s) => { let g, i = 1; do g = Ge.roll(AB.mkRng(i++ * 7919 + q), q, 1); while (g.s !== s); return g; })).concat(Ge.roll(AB.mkRng(5), 4, 1));
      L.forEach((g, j) => { const r = AB.mkRng(j + 1), u = g.u, e = g.e, bag = { sc: 0, list: [g], eq: {} }; ok(Ge.reforge(bag, g, 0, r) === null && !g.r, 'Umschmieden ohne Splitter'); for (let n = 0; n < 40; n++) { const c = Ge.reforgeCost(g), i = n % g.a.length, k = g.a.map((x) => x.slice()); bag.sc = c; const R = Ge.reforge(bag, g, i, r), z = Ge.span(g); ok(R && bag.sc === 0 && g.r === n + 1 && Ge.reforgeCost(g) > c && R.neu[1] >= z[0] && R.neu[1] <= z[1] && R.neu[1] <= 100 && g.a.every((x, m) => m === i || x.join() === k[m].join()), 'Umschmieden'); }
        ok(g.u === u && g.e === e && JSON.stringify(Ge.clean(g).a) === JSON.stringify(g.a) && Ge.clean(g).r === 40, 'Umgeschmiedetes Teil gültig'); }); }
    { const mk = (n, w, l, A) => ({ n, s: 5, b: 0, q: 4, l, a: A, u: 'krake', ...(w ? { w } : {}) }), bag = Ge.cleanBag({ v: 2, sc: 0, list: [mk(1, 0, 2, [['wucht', 50], ['leben', 90]]), mk(2, 1, 0, [['wucht', 80], ['macht', 70]])], eq: { maris: [0, 0, 0, 0, 0, 1] } });
      ok(bag.list[1].w === 1 && !('w' in bag.list[0]), 'Erweckung bleibt beim Laden'); const z = Ge.awaken(bag, bag.list[0], ['macht', 'leben']); ok(bag.list.length === 1 && z.w === 2 && z.l === 2 && JSON.stringify(z.a) === '[["macht",70],["leben",90]]' && bag.eq.maris[5] === z.n && !Ge.pair(bag, z), 'Erwecken');
      bag.list.push(mk(9, 3, 0, [['wucht', 90], ['hast', 50]])); ok(!Ge.pair(bag, z), 'Voll erweckt'); ok(Ge.clean(mk(1, 99, 0, [['wucht', 1]])).w === 3 && !('w' in Ge.clean({ n: 1, s: 0, q: 1, w: 3, a: [['wucht', 1]] })), 'Erweckung begrenzt');
      let d = 0; const have = [{ u: 'krake' }]; for (let i = 0; i < 4000; i++) if (Ge.roll(AB.mkRng(i * 7919 + 3), 4, 1, 'maris', have).u === 'krake') d++; ok(d > 660 && d < 940, 'Anteil Doppelte ' + d);
      const full = Object.keys(Ge.UNI).map((u) => ({ u, w: u === 'ei' ? 2 : 3 })); ok([1, 2, 3, 4, 5].every((i) => Ge.roll(AB.mkRng(i), 4, 1, 'sam', full).u === 'ei'), 'Volle kommen zuletzt'); }
    const bag = Ge.cleanBag({}); for (let i = 0; i < 40; i++) bag.box.push([i % 5, i * 77 + 1, 'nyx']); let R, n = 0; while (bag.box.length && (R = Ge.open(bag, 0)) !== 'voll') { n++; ok(R.list.every((g) => g.a.length === [1, 2, 2, 3, 2][g.q] && !!g.e === (g.q > 1 && g.q < 4) && !!g.u === (g.q === 4)), 'Truheninhalt'); } ok(n > 30 && bag.list.length <= Ge.CAP, 'Truhen öffnen');
    ok(JSON.stringify(Ge.cleanBag(JSON.parse(JSON.stringify(bag)))) === JSON.stringify(bag), 'Lager bleibt beim Laden gleich');
    const bad = Ge.cleanBag({ sc: 'x', list: [null, 5, { n: 2, s: 0, q: 9, l: 99, a: [['constructor', 1], ['wucht', 1e9]], e: '__proto__' }], eq: { sam: [2, 9, 0], x: [1] }, box: [[9, -1], 'a'] }); ok(bad.sc === 0 && bad.list.length === 1 && bad.list[0].l === 5 && bad.list[0].a.length === 1 && bad.list[0].a[0][1] === 100 && !bad.list[0].e && bad.eq.sam.join() === '2,0,0,0,0,0' && !bad.eq.x && bad.box.length === 1, 'Fremde Ausrüstung bereinigt');
    ok(Ge.boxFor(5) === -1 && Ge.boxFor(1e4) === 3 && Ge.worn(bad, 'sam').length === 1, 'Truhenart'); }
  /* Feature-Wünsche: Guthaben folgt aus der Ruhmstufe, Wünsche überstehen die Sicherung */
  { const xp = (l) => { let s = 0; for (let i = 1; i < l; i++) s += 100 + (i - 1) * 60; return s; }, w = { t: 5, x: 'Drache mit Kappe' }, k = AB.WISH.cost;
    ok(k === 5 && AB.caps({ xp: xp(10) }) === 0 && AB.caps({ xp: xp(11) }) === 1 && AB.caps({ xp: xp(10 + k) }) === k && AB.caps({ xp: xp(11 + k), wish: [w] }) === 1 && AB.caps({ xp: 0, wish: [w] }) === 0, 'Kronkorken');
    const L = AB.wishClean([w, null, 5, { x: 7 }, { x: '  ' }, { t: 'x', x: 'a'.repeat(999) }]); ok(L.length === 2 && L[0].x === w.x && L[1].t === 0 && L[1].x.length === 280 && !AB.wishClean('x').length, 'Wünsche geprüft'); }
  /* Dorfausbau: Preise, Sperren, Boni, Ausgleich und keine Splitter aus dem Nichts */
  { const Ba = AB.Ausbau, Ge = AB.Gear, M = { gear: { sc: 5000, list: [], eq: {}, box: [] }, cm: {} }, leer = Ba.wirkt({});
    ok(leer.stufe === 1 && !leer.fund && !leer.rival && !leer.truhe, 'Ohne Dorf kein Bonus'); ok(!Ba.kauf(M, 'brunnen') && !Ba.ausbau(M) && M.gear.sc === 5000, 'Dorf gesperrt');
    let s = 5000; Ba.DET.forEach((q) => { ok(Ba.kauf(M, q.id) && !Ba.kauf(M, q.id), 'Kauf ' + q.id); s -= q.preis; }); for (let n = 2; n <= Ba.MAX; n++) { ok(!Ba.ausbau(M), 'Schmiede ohne Sieg'); M.cm.sam = { k: Ba.ESSE[n].sieg }; ok(Ba.ausbau(M), 'Schmiede ' + n); s -= Ba.ESSE[n].preis; } ok(M.gear.sc === s && Ba.stufe(M) === 5 && !Ba.ausbau(M), 'Dorf bezahlt');
    const bo = Ba.wirkt(M); ok(bo.fund === 3 && bo.rival === 7 && bo.schmied === 5 && bo.ruhm === 3 && bo.truhe === 2 && bo.zerleg === 2, 'Boni ' + JSON.stringify(bo)); ok(JSON.stringify(Ba.clean(JSON.parse(JSON.stringify(M.bau)))) === JSON.stringify(M.bau) && Ba.clean({ d: ['x', 'burg', 'burg'], s: 99 }).d.length === 1, 'Dorf gesichert');
    for (let i = 1; i < 200; i++) { const g = Ge.sample(i, i % 4, 0)[i % 5], bag = { sc: 9999, list: [g], eq: {} }; let aus = 0; for (let l = 0; l < 5; l++) { aus += Ge.cost(g); g.l++; } const v = Ge.salvage(g), w = Ge.salvage(Object.assign({}, g, { l: 0 })); ok((v - w) * (1 + bo.zerleg / 100) < aus, 'Kein Kreislauf'); const c = Ge.reforgeCost(g, bo, bag), alt = g.a[0].slice(), R = Ge.reforge(bag, g, 0, AB.mkRng(i), bo), [lo, hi] = Ge.span(g); ok(R && R.c === c && bag.sc + bag.rest <= 9999 - c * 0.949 && R.neu[1] >= lo + (hi - lo) * 0.099, 'Umschmieden mit Dorf'); const vor = bag.sc; ok(Ge.zurueck(bag, g, 0, R.old, R.c) === c && bag.sc === vor - c && g.a[0].join() === alt.join(), 'Alter Wert zurück'); }
    { const b = { sc: 0 }; for (let i = 0; i < 100; i++) Ge.gut(b, 0.06); ok(b.sc === 6 && !b.rest, 'Bruchteile ' + b.sc + ' ' + b.rest); const z = Ge.cleanBag({ sc: 1, rest: 0.4, halb: 1 }); ok(z.rest === 0.4 && z.halb === 1 && !('rest' in Ge.cleanBag({ sc: 1, rest: 7 })), 'Rest gesichert'); }
    const g = K.create({ seed: 5, diff: 2, fund: 100, rival: 100 }), h = K.create({ seed: 5, diff: 2 }); ok(g.players.every((p) => p.fund === 100) && h.players.every((p) => !p.fund), 'Zusatzfund gesetzt'); const n0 = g.players[0].items.length, L = K.loot(g, g.players[0], K.round(0), true); ok(L.fund === 1 && g.players[0].items.length > n0 && !K.loot(h, h.players[0], K.round(0), true).fund && !K.loot(g, g.players[0], K.round(0), false).fund, 'Zusatzfund');
    ok([1, 2, 3, 4, 5, 6, 8, 10].map(Ba.halle).join('') === '11223345', 'Heldenhalle ' + [1, 2, 3, 4, 5, 6, 8, 10].map(Ba.halle).join('')); }
  /* Verschmelzen */
  const H = K.create({ seed: 4, diff: 1 }), q = K.me(H); q.units = []; for (let i = 0; i < 9; i++) K.give(H, q, 'fackel', 1); ok(q.units.length === 1 && q.units[0].star === 3, 'Verschmelzen auf 3 Sterne');
  /* Speichern und Laden ändert den Verlauf nicht */
  const s1 = JSON.parse(JSON.stringify(H)); K.startCombat(H, false); K.endCombat(H); K.startCombat(s1, false); K.endCombat(s1); ok(JSON.stringify(H.players) === JSON.stringify(s1.players), 'Speicherstand weicht ab');
  for (let d = 0; d < 5; d++) for (let s = 1; s <= 3; s++) { const g = playGame(s * 31 + d, d, { muts: Object.keys(AB.MUTS).filter((_, i) => i % 5 === d) }); ok(g.players.map((x) => x.place).sort().join('') === '12345678', 'Platzierungen ' + g.players.map((x) => x.place)); }
  console.log(fails ? fails + ' Fehler' : 'Alle Prüfungen bestanden');
  process.exit(fails ? 1 : 0);
}
