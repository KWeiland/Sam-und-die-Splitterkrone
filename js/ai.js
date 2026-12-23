/* KI-Gegner: kaufen, wirtschaften, aufstellen, ausrüsten. Auch für „Aufstellung vorschlagen“ genutzt. */
(function (AB) {
  'use strict';
  const AI = (AB.AI = {}), K = AB.Game, { UNITS, TRAITS, ITEMS } = AB;
  const COSTV = [0.5, 1, 1.22, 1.5, 2.05, 2.7], STARV = [0, 1, 1.95, 3.8];

  AI.power = (u) => COSTV[UNITS[u.id].cost] * STARV[u.star] + u.items.reduce((s, i) => s + (ITEMS[i].comp ? 0.15 : ITEMS[i].art ? 0.7 : 0.45), 0);
  AI.synergy = (units, bonus) => {
    const c = AB.countTraits(units, bonus); let s = 0;
    for (const t in c) {
      const k = AB.traitTier(t, c[t]), st = TRAITS[t].steps;
      if (k >= 0) s += [0.55, 1.6, 3.2, 7][k];
      const nx = st[k + 1]; if (nx) s += (0.25 * (c[t] - (k >= 0 ? st[k] : 0))) / (nx - (k >= 0 ? st[k] : 0));
    }
    return s;
  };
  AI.value = (units, bonus) => units.reduce((s, u) => s + AI.power(u), 0) * (1 + 0.14 * AI.synergy(units, bonus));

  /* Beste Auswahl für n Plätze: gierig aufbauen, dann tauschen. */
  AI.choose = (p, n) => {
    const all = p.units.slice(); if (all.length <= n) return all;
    let pick = [], rest = all.slice();
    while (pick.length < n) {
      let b = null, bv = -1;
      rest.forEach((u) => { const v = AI.value([...pick, u], p.bonus) - (pick.some((x) => x.id === u.id) ? 0.6 : 0); if (v > bv) { bv = v; b = u; } });
      pick.push(b); rest.splice(rest.indexOf(b), 1);
    }
    let cur = AI.value(pick, p.bonus);
    for (let pass = 0, ch = true; ch && pass < 4; pass++) {
      ch = false;
      for (let i = 0; i < pick.length; i++) for (let j = 0; j < rest.length; j++) {
        const t = pick.slice(); t[i] = rest[j]; const v = AI.value(t, p.bonus);
        if (v > cur + 0.01) { const x = pick[i]; pick = t; rest[j] = x; cur = v; ch = true; }
      }
    }
    return pick;
  };

  AI.place = (G, p, units, skill) => {
    p.units.forEach((u) => { if (u.b < 0) u.b = 99; });
    const bench = p.units.filter((u) => !units.includes(u)); let k = 0;
    bench.forEach((u) => (u.b = -5));
    bench.forEach((u) => (u.b = k++));
    const used = new Set(), put = (u, rows, cols) => {
      for (const r of rows) for (const c of cols) if (!used.has(c + '|' + r)) { used.add(c + '|' + r); u.b = -1; u.c = c; u.r = r; return; }
      for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) if (!used.has(c + '|' + r)) { used.add(c + '|' + r); u.b = -1; u.c = c; u.r = r; return; }
    };
    const ord = { tank: 0, brawl: 1, duel: 2, sin: 3, supp: 4, mage: 5, range: 6 }, side = (p.i + G.r) % 2 ? [6, 5, 4, 3, 2, 1, 0] : [0, 1, 2, 3, 4, 5, 6];
    const mid = [3, 2, 4, 1, 5, 0, 6], rnd = AB.shuffle(G.rng, mid);
    units.slice().sort((a, b) => ord[UNITS[a.id].role] - ord[UNITS[b.id].role] || AI.power(b) - AI.power(a)).forEach((u) => {
      const role = UNITS[u.id].role; if (skill < 0.3) return put(u, UNITS[u.id].rng > 1 ? [2, 3] : [0, 1], rnd);
      if (role === 'tank' || role === 'brawl') put(u, [0, 1], mid);
      else if (role === 'duel') put(u, [0, 1], [1, 5, 2, 4, 0, 6, 3]);
      else if (role === 'sin') put(u, [1, 2], [0, 6, 1, 5, 2, 4, 3]);
      else if (role === 'supp') put(u, [2, 3], mid);
      else put(u, [3, 2], side);
    });
  };
  AI.arrange = (G, p) => { const n = K.slots(G, p); let pick = AI.choose(p, Math.min(n, p.units.length)); AI.place(G, p, pick, 1); K.fix(G, p); };

  AI.itemFit = (u, id) => {
    const r = UNITS[u.id].role, x = AB.itemRole(id), w = { tank: [1, 0.1, 0.25], brawl: [0.7, 0.75, 0.1], duel: [0.3, 1, 0.1], sin: [0.2, 0.9, 0.35], range: [0.05, 1, 0.2], mage: [0.05, 0.05, 1], supp: [0.25, 0.1, 0.8] }[r];
    return x.t * w[0] + x.p * w[1] + x.m * w[2] + (ITEMS[id].trait ? 1 : 0);
  };
  AI.equip = (G, p, skill) => {
    const B = K.board(p); if (!B.length) return;
    p.items.slice().filter((i) => ITEMS[i].tool).forEach((i) => { const ix = p.items.indexOf(i); if (i === 'abbild') { const L = B.filter((u) => UNITS[u.id].cost <= 3 && u.star < 3); if (L.length) K.equip(G, p, ix, L[0]); else p.items.splice(ix, 1); } else p.items.splice(ix, 1); });
    for (let guard = 0; guard < 12; guard++) {
      const comps = p.items.map((x, i) => [x, i]).filter(([x]) => ITEMS[x].comp); let best = null;
      const cand = p.items.filter((x) => !ITEMS[x].comp).map((x) => ({ id: x, src: [p.items.indexOf(x)] }));
      for (let i = 0; i < comps.length; i++) for (let j = i + 1; j < comps.length; j++) cand.push({ id: AB.combine(comps[i][0], comps[j][0]), src: [comps[i][1], comps[j][1]] });
      cand.forEach((c) => B.forEach((u) => {
        if (u.items.length >= 3 || !K.canEquip(u, c.id)) return;
        const s = AI.itemFit(u, c.id) * (0.5 + AI.power(u) * 0.35) * (u.items.length && u.items.length < 3 ? 1.15 : 1) + AB.rnd(G.rng) * (1 - skill) * 4;
        if (!best || s > best.s) best = { s, c, u };
      }));
      if (!best) break;
      best.c.src.sort((a, b) => b - a).forEach((i) => p.items.splice(i, 1));
      best.u.items.push(best.c.id);
    }
  };

  AI.pickAug = (G, p, L) => {
    const sk = AB.DIFFS[G.diff].skill;
    const good = { neue_krone: 9, titan: 7, vielfalt: 6, unsterblich: 7, himmelszorn: 7, banner3: 6, spiegelheer: 7, hort: 5, schatz: 6, blutmond: 7, kettenreaktion: 6, adel: 5, winteratem: 5, zeitdehnung: 5, zaeh: 5, schleifstein: 5, eilmarsch: 5, studium: 5, erbe: 5, schmied: 5 };
    return L.slice().sort((a, b) => (good[b] || 4) * sk + AB.rnd(G.rng) * 3 - (good[a] || 4) * sk - AB.rnd(G.rng) * 3)[0];
  };

  /* Wie sehr will dieser Spieler diese Einheit? */
  AI.want = (G, p, id, plan) => {
    const d = UNITS[id], own = p.units.filter((u) => u.id === id), R = K.round(G.r);
    const one = own.filter((u) => u.star === 1).length, two = own.filter((u) => u.star === 2).length;
    if (own.some((u) => u.star === 3)) return -5;
    let s = 0;
    if (one === 2) s += two >= 1 ? 6 : 5; else if (one === 1) s += 2.2; else if (two) s += d.cost <= 3 ? 1.2 : 1.5;
    d.traits.forEach((t) => (s += (plan[t] || 0) * 0.9));
    s += COSTV[d.cost] * (R.stage >= 4 && d.cost >= 4 ? 1.5 : 0.7);
    if (R.stage >= 4 && d.cost === 1 && !own.length) s -= 2.5;
    return s;
  };
  AI.plan = (p) => { const c = AB.countTraits(p.units, p.bonus), o = {}; Object.keys(c).sort((a, b) => c[b] - c[a]).slice(0, 5).forEach((t) => (o[t] = Math.min(4, c[t]))); return o; };

  AI.turn = (G, p) => {
    const D = AB.DIFFS[G.diff], sk = AB.clamp(D.skill + (p.style.noise - 0.5) * 0.25, 0, 1), R = K.round(G.r), st = R.stage;
    const danger = p.hp < 35 || (p.hp < 50 && p.streak <= -3);
    let plan = AI.plan(p);
    if (p.cd === 0 && AB.rnd(G.rng) < 0.3 + sk * 0.6 && (R.type === 'pvp' || AB.CMDS[p.cmd].cd > 3)) K.useCmd(G, p);
    const reserve = () => (danger ? 0 : Math.min(50, Math.floor((st - 1) * 14 * (0.45 + sk * 0.6)) + (p.style.econ > 0.6 ? 6 : 0)));
    const shopPass = (min) => {
      for (let i = 0; i < 5; i++) {
        const s = p.shop[i]; if (!s) continue;
        let w = AI.want(G, p, s.id, plan) + (AB.rnd(G.rng) - 0.5) * 3 * (1 - sk);
        const need = K.board(p).length + K.bench(p).length < K.slots(G, p) + 1;
        if (need) w += 3;
        const bar = p.gold - s.cost < reserve() * 0.8 ? min + 1.4 : min;
        if (w < bar) continue;
        if (K.freeBench(p) < 0) AI.trim(G, p, plan, 1);
        if (K.buy(G, p, i)) plan = AI.plan(p);
      }
    };
    shopPass(2.3);
    /* Stufe steigern */
    const goal = [0, 3, 4 + (R.sub >= 4 ? 1 : 0), 6, 7, 8, 9, 9, 10, 10, 10][Math.min(10, st)] + (p.style.roll < 0.25 && st >= 3 ? 1 : 0);
    while (p.lvl < Math.min(goal, K.MAXLVL) && p.gold >= 4 && (p.gold - 4 >= reserve() * 0.6 || (sk > 0.3 && K.need(p) - p.xp <= 4))) K.buyXp(G, p);
    /* Neue Läden */
    let rolls = Math.round((danger ? 14 : st >= 4 ? 7 : 3) * (0.5 + sk * 0.7));
    while (rolls-- > 0 && p.gold - K.rollCost(G, p) >= reserve()) { if (!K.reroll(G, p)) break; shopPass(2.6); }
    if (st >= 6 && p.gold > 30) while (p.lvl < K.MAXLVL && p.gold >= 34) K.buyXp(G, p);
    AI.trim(G, p, plan, 0);
    const n = K.slots(G, p); let pick = AI.choose(p, n);
    if (sk < 0.3) pick = p.units.slice().sort((a, b) => AI.power(b) - AI.power(a)).slice(0, n);
    AI.place(G, p, pick, sk);
    AI.equip(G, p, sk);
    /* Embleme und Kronen können die Auswahl ändern */
    if (K.slots(G, p) > pick.length && p.units.length > pick.length) { pick = AI.choose(p, K.slots(G, p)); AI.place(G, p, pick, sk); }
    K.fix(G, p);
  };
  AI.trim = (G, p, plan, force) => {
    const max = force ? K.BENCH - 1 : 6;
    while (K.bench(p).length > max) {
      const L = K.bench(p).sort((a, b) => AI.keep(G, p, a, plan) - AI.keep(G, p, b, plan)); K.sell(G, p, L[0]);
    }
  };
  AI.keep = (G, p, u, plan) => AI.want(G, p, u.id, plan) + AI.power(u) * 0.8 + (u.star === 2 ? 2 : 0);
})(globalThis.AB);
