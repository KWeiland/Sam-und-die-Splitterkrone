/* Spielregeln: Runden, Gold, Laden, Verschmelzen, Kämpfe auswerten.
   Der Spielstand G ist reines JSON und lässt sich jederzeit speichern. */
(function (AB) {
  'use strict';
  const K = (AB.Game = {});
  const { UNITS, ITEMS, AUGS, CMDS, MUTS } = AB;
  K.ODDS = [null, [100, 0, 0, 0, 0], [100, 0, 0, 0, 0], [75, 25, 0, 0, 0], [55, 30, 15, 0, 0], [45, 33, 20, 2, 0], [28, 36, 29, 7, 0], [19, 29, 35, 15, 2], [16, 21, 31, 26, 6], [9, 17, 25, 33, 16], [5, 9, 19, 37, 30]];
  K.POOL = [0, 24, 20, 17, 11, 9];
  K.PULL = 1.7; /* Was du schon besitzt, taucht häufiger im Laden auf: gleicht die größere Auswahl aus */
  K.XP = [0, 0, 2, 4, 8, 14, 22, 36, 50, 66, 80]; /* K.XP[l] = nötige Erfahrung, um Stufe l zu erreichen */
  K.MAXLVL = 10; K.BENCH = 9; K.ROLL = 2; K.XPCOST = 4;
  K.BASEDMG = [0, 0, 2, 5, 8, 11, 15, 20, 26, 32];

  K.round = (r) => {
    if (r < 3) return { r, stage: 1, sub: r + 1, type: 'pve', key: '1-' + (r + 1) };
    const s = Math.floor((r - 3) / 6) + 2, sub = ((r - 3) % 6) + 1;
    return { r, stage: s, sub, type: sub === 6 ? 'pve' : 'pvp', key: sub === 6 ? String(Math.min(6, s)) : null, aug: sub === 1 && s >= 2 && s <= 4, ev: sub === 3 };
  };
  K.label = (r) => { const x = K.round(r); return x.stage + '-' + x.sub; };

  /* Talente und Relikt eines Spielers als [Eintrag, Rang] */
  K.mods = (p) => {
    const L = []; if (p.tal) for (const i in p.tal) { const x = AB.TREES[p.cmd][i]; if (x) L.push([x, p.tal[i]]); }
    if (p.rel && AB.RELIC[p.rel]) L.push([AB.RELIC[p.rel], 1]); if (p.gear) L.push(...AB.Gear.mods(p.gear)); return L;
  };
  /* Summe eines Schalters über Talente, Segen, Kommandant und Partieregeln */
  K.flag = (G, p, k) => {
    let s = CMDS[p.cmd][k] || 0; if (typeof s !== 'number') s = 0;
    K.mods(p).forEach(([x, r]) => (s += (+x[k] || 0) * r));
    if (p.human) s += AB.ascSum(G, k);
    p.augs.forEach((a) => (s += +AUGS[a][k] || 0));
    G.muts.forEach((m) => { if (typeof MUTS[m][k] === 'number' && (p.human || !MUTS[m].me)) s += MUTS[m][k]; });
    return s;
  };
  K.slots = (G, p) => p.lvl + K.flag(G, p, 'slot') + p.units.filter((u) => u.b < 0).reduce((s, u) => s + u.items.filter((i) => ITEMS[i].slot).length, 0);
  K.board = (p) => p.units.filter((u) => u.b < 0);
  K.bench = (p) => p.units.filter((u) => u.b >= 0);
  K.at = (p, c, r) => p.units.find((u) => u.b < 0 && u.c === c && u.r === r);
  K.atBench = (p, b) => p.units.find((u) => u.b === b);
  K.freeBench = (p) => { for (let i = 0; i < K.BENCH; i++) if (!K.atBench(p, i)) return i; return -1; };
  K.freeHex = (p, rows) => { for (const r of rows || [0, 1, 2, 3]) for (const c of [3, 2, 4, 1, 5, 0, 6]) if (!K.at(p, c, r)) return { c, r }; return null; };

  K.gold = (p, n) => { p.gold = Math.max(0, p.gold + n); if (n > 0) p.st.earned += n; if (p.gold > p.st.maxGold) p.st.maxGold = p.gold; };
  K.note = (p, t) => { (p.notes = p.notes || []).push(t); };
  K.item = (p, id) => { p.items.push(id); };
  K.comps = (G, p, n) => {
    for (let i = 0; i < n; i++) { /* weniger Wiederholungen: Bauteile kommen aus einem gemischten Beutel */
      if (!p.bag || !p.bag.length) p.bag = AB.shuffle(G.rng, AB.COMPS);
      K.item(p, p.bag.pop());
    }
  };
  K.healP = (p, n) => { p.hp = Math.min(100, p.hp + n); };
  K.hurtP = (p, n) => { p.hp = Math.max(1, p.hp - n); };
  K.need = (p) => (p.lvl >= K.MAXLVL ? 0 : K.XP[p.lvl + 1]);
  K.xp = (p, n) => {
    if (p.lvl >= K.MAXLVL) return;
    p.xp += n;
    while (p.lvl < K.MAXLVL && p.xp >= K.XP[p.lvl + 1]) { p.xp -= K.XP[p.lvl + 1]; p.lvl++; p.leveled = 1; }
    if (p.lvl >= K.MAXLVL) p.xp = 0;
  };
  K.perm = (p, o) => K.board(p).forEach((u) => { u.perm = u.perm || {}; for (const k in o) u.perm[k] = (u.perm[k] || 0) + o[k]; });
  K.topTraits = (p) => {
    const c = AB.countTraits(K.board(p).length ? K.board(p) : p.units, p.bonus);
    return Object.keys(c).filter((t) => AB.TRAITS[t].kind !== 'Einzigartig').sort((a, b) => c[b] - c[a] || AB.traitTier(b, c[b]) - AB.traitTier(a, c[a]));
  };
  K.bonusTrait = (p, n, amt, G) => {
    let L = K.topTraits(p); if (G) L = AB.shuffle(G.rng, L.slice(0, 5));
    L.slice(0, n).forEach((t) => (p.bonus[t] = (p.bonus[t] || 0) + amt));
  };

  /* ── Einheiten ── */
  K.give = (G, p, id, star) => {
    const b = K.freeBench(p), u = { u: G.uid++, id, star: star || 1, items: [], b, c: 0, r: 0 };
    const twins = p.units.filter((x) => x.id === id && x.star === u.star).length;
    if (b < 0 && !(twins >= 2 && u.star < 3)) {
      const h = K.board(p).length < K.slots(G, p) && K.freeHex(p);
      if (h) { u.c = h.c; u.r = h.r; p.units.push(u); return u; }
      K.gold(p, UNITS[id].cost * Math.pow(3, u.star - 1)); return null;
    }
    G.pool[id] = Math.max(0, G.pool[id] - Math.pow(3, u.star - 1));
    p.units.push(u);
    K.merge(G, p);
    return u;
  };
  K.merge = (G, p) => {
    let again = true;
    while (again) {
      again = false;
      const m = {};
      for (const u of p.units) { if (u.star >= 3) continue; const k = u.id + u.star; (m[k] = m[k] || []).push(u); }
      for (const k in m) if (m[k].length >= 3) {
        const L = m[k].sort((a, b) => (a.b < 0 ? 0 : 1) - (b.b < 0 ? 0 : 1) || b.items.length - a.items.length).slice(0, 3), keep = L[0];
        L.slice(1).forEach((x) => {
          x.items.forEach((i) => K.equipId(G, p, keep, i) || p.items.push(i));
          if (x.perm) { keep.perm = keep.perm || {}; for (const q in x.perm) keep.perm[q] = Math.max(keep.perm[q] || 0, x.perm[q]); }
          p.units.splice(p.units.indexOf(x), 1);
        });
        keep.star++; p.merged = keep.u; again = true;
        if (keep.star === 3) { p.st.s3++; if (UNITS[keep.id].cost >= 4) p.st.s3hi++; }
        break;
      }
    }
    K.fix(G, p);
  };
  /* Fällt ein Zusatzplatz weg (Splitterkrone), wandert die schwächste Einheit auf die Bank. */
  K.fix = (G, p) => {
    while (K.board(p).length > K.slots(G, p)) {
      const x = K.board(p).filter((u) => !u.items.some((i) => ITEMS[i].slot)).sort((a, b) => AB.unitWorth(a) - AB.unitWorth(b))[0], b = K.freeBench(p);
      if (!x) break; if (b < 0) K.sell(G, p, x); else x.b = b;
    }
  };
  K.sellPrice = (G, p, u) => { const c = UNITS[u.id].cost, v = c * Math.pow(3, u.star - 1); return u.star > 1 && c > 1 && !K.flag(G, p, 'fullsell') ? v - 1 : v; };
  K.sell = (G, p, u) => {
    K.gold(p, K.sellPrice(G, p, u)); p.items.push(...u.items);
    G.pool[u.id] += Math.pow(3, u.star - 1);
    p.units.splice(p.units.indexOf(u), 1);
    K.fix(G, p);
  };
  /* Ziel: {b} für Bank oder {c,r} für das Feld. Besetzte Plätze werden getauscht. */
  K.move = (G, p, u, to) => {
    const bench = to.b != null, o = bench ? K.atBench(p, to.b) : K.at(p, to.c, to.r);
    if (o === u) return true;
    if (!bench && u.b >= 0 && !o && K.board(p).length >= K.slots(G, p)) return false;
    const old = { b: u.b, c: u.c, r: u.r };
    if (bench) u.b = to.b; else { u.b = -1; u.c = to.c; u.r = to.r; }
    if (o) { o.b = old.b; o.c = old.c; o.r = old.r; }
    /* Splitterkrone auf die Bank gelegt: überzählige Einheit zurücknehmen verhindern */
    if (K.board(p).length > K.slots(G, p)) { u.b = old.b; u.c = old.c; u.r = old.r; if (o) { if (bench) o.b = to.b; else { o.b = -1; o.c = to.c; o.r = to.r; } } return false; }
    return true;
  };

  /* ── Gegenstände ── */
  K.canEquip = (u, id) => {
    const it = ITEMS[id];
    if (it.tool) return id === 'loeser' ? u.items.length > 0 : id === 'amboss' ? u.items.some((i) => AB.CRAFTED.includes(i)) : UNITS[u.id].cost <= 3;
    const own = AB.unitTraits(u);
    if (it.trait && own.includes(it.trait)) return false;
    if (it.comp) {
      const j = u.items.findIndex((i) => ITEMS[i].comp);
      if (j >= 0) { const n = AB.combine(u.items[j], id); return !(ITEMS[n].trait && own.includes(ITEMS[n].trait)); }
    }
    return u.items.length < 3;
  };
  K.equipId = (G, p, u, id) => {
    if (!K.canEquip(u, id) || ITEMS[id].tool) return false;
    if (ITEMS[id].comp) {
      const j = u.items.findIndex((i) => ITEMS[i].comp);
      if (j >= 0) { u.items[j] = AB.combine(u.items[j], id); p.st.crafted++; return true; }
    }
    u.items.push(id); return true;
  };
  K.equip = (G, p, idx, u) => {
    const id = p.items[idx]; if (!id || !K.canEquip(u, id)) return false;
    if (id === 'loeser') { p.items.splice(idx, 1); p.items.push(...u.items); u.items = []; K.fix(G, p); return 'tool'; }
    if (id === 'amboss') { p.items.splice(idx, 1); u.items = u.items.map((i) => (AB.CRAFTED.includes(i) ? AB.pick(G.rng, AB.CRAFTED.filter((x) => x !== i)) : i)); return 'tool'; }
    if (id === 'abbild') { p.items.splice(idx, 1); K.give(G, p, u.id, 1); return 'tool'; }
    K.equipId(G, p, u, id); p.items.splice(idx, 1);
    return ITEMS[u.items[u.items.length - 1]] ? 'ok' : false;
  };
  K.combineBench = (G, p, i, j) => {
    const a = p.items[i], b = p.items[j];
    if (i === j || !a || !b || !ITEMS[a].comp || !ITEMS[b].comp) return false;
    const n = AB.combine(a, b); p.items.splice(Math.max(i, j), 1); p.items.splice(Math.min(i, j), 1, n); p.st.crafted++;
    return n;
  };

  /* ── Laden ── */
  K.rollShop = (G, p, up) => {
    const od = K.ODDS[p.lvl], sale = K.flag(G, p, 'sale'), slots = 5 + K.flag(G, p, 'cards'), lead = CMDS[p.cmd].lead;
    p.shop = [];
    for (let i = 0; i < slots; i++) {
      let c = Math.min(5, AB.weighted(G.rng, od) + 1 + (up || 0));
      let L = (p.human && c === 3 ? AB.unitsByCost[c].concat(lead === 'sam' ? [] : UNITS[lead], UNITS.sam) : AB.unitsByCost[c]).filter((d) => G.pool[d.id] > 0 && !p.units.some((u) => u.id === d.id && u.star === 3));
      while (!L.length && c > 1) { c--; L = AB.unitsByCost[c].filter((d) => G.pool[d.id] > 0); }
      const d = L[AB.weighted(G.rng, L.map((x) => G.pool[x.id] * (p.human && x.id === lead ? 6 : p.units.some((u) => u.id === x.id) ? K.PULL : 1)))];
      p.shop.push({ id: d.id, cost: Math.max(1, d.cost - (sale && AB.rnd(G.rng) < sale ? 1 : 0)) });
    }
    /* Ab Akt 2 bringt der erste Laden jedes Akts dem Spieler sicher seine Starteinheit. */
    if (p.leadDue) { p.leadDue = 0; if (G.pool[lead] > 0 && !p.shop.some((x) => x.id === lead) && !p.units.some((u) => u.id === lead && u.star === 3)) p.shop[0] = { id: lead, cost: UNITS[lead].cost }; }
  };
  K.rollCost = (G, p) => (p.free > 0 ? 0 : K.flag(G, p, 'cheap') ? 1 : K.ROLL);
  K.reroll = (G, p) => {
    const c = K.rollCost(G, p); if (p.gold < c) return false;
    if (p.free > 0) p.free--; else p.gold -= c;
    p.lock = false; p.st.rolls++; K.rollShop(G, p); return true;
  };
  K.canBuy = (G, p, i) => {
    const s = p.shop[i]; if (!s || p.gold < s.cost) return false;
    return K.freeBench(p) >= 0 || p.units.filter((x) => x.id === s.id && x.star === 1).length >= 2;
  };
  K.buy = (G, p, i) => {
    if (!K.canBuy(G, p, i)) return false;
    const s = p.shop[i]; p.gold -= s.cost; p.shop[i] = null; K.give(G, p, s.id, 1); return true;
  };
  K.buyXp = (G, p) => { if (p.gold < K.XPCOST || p.lvl >= K.MAXLVL) return false; p.gold -= K.XPCOST; K.xp(p, 4); return true; };
  K.interest = (G, p) => Math.min(Math.max(0, 5 + K.flag(G, p, 'int')), Math.floor(p.gold / 10));
  K.streakGold = (G, p) => { const s = Math.abs(p.streak); let g = s >= 6 ? 3 : s >= 4 ? 2 : s >= 2 ? 1 : 0; if (p.streak >= 2) g += K.flag(G, p, 'streak'); return g; };
  K.baseIncome = (r) => (r < 1 ? 0 : r < 3 ? 3 : r < 5 ? 4 : 5);
  K.incomeParts = (G, p, r) => ({ base: K.baseIncome(r), int: r < 1 ? 0 : K.interest(G, p), streak: K.streakGold(G, p), extra: K.flag(G, p, 'income') + (p.human || r < 1 ? 0 : AB.DIFFS[G.diff].gold + AB.ascSum(G, 'gold')) });
  K.useCmd = (G, p) => {
    if (p.cd > 0 || K.flag(G, p, 'mute')) return false;
    if (CMDS[p.cmd].use(K, G, p) === false) return false;
    K.mods(p).forEach(([x, r]) => x.use && x.use(K, G, p, r));
    p.cd = Math.max(1, CMDS[p.cmd].cd - K.flag(G, p, 'cdr')); return true;
  };

  /* ── Segen und Ereignisse ── */
  K.augTier = (G, stage) => (G.muts.includes('prisma') ? 3 : G.tiers[stage - 2]);
  K.offerAugs = (G, p, tier) => {
    const L = Object.values(AUGS).filter((a) => a.tier === tier && !p.augs.includes(a.id) && !(G.offered || []).includes(p.human ? a.id : ''));
    return AB.sample(G.rng, L, 3 + K.flag(G, p, 'aug')).map((a) => a.id);
  };
  K.takeAug = (G, p, id) => { p.augs.push(id); if (AUGS[id].now) AUGS[id].now(K, G, p); };
  K.randAug = (G, p, tier) => { const L = Object.values(AUGS).filter((a) => a.tier === tier && !p.augs.includes(a.id)); const a = AB.pick(G.rng, L); K.takeAug(G, p, a.id); return a.id; };
  K.eventOpt = (G, p, i) => {
    const ev = AB.EVENTS.find((e) => e.id === G.event), op = ev.opts[i];
    if (op.ok && !op.ok(p)) return null;
    const before = { items: p.items.length, gold: p.gold, hp: p.hp, n: p.units.length }, txt = op.go(K, G, p);
    const got = p.items.slice(before.items).map((x) => ITEMS[x].name);
    return txt || (got.length ? 'Erhalten: ' + got.join(', ') + '.' : op.d);
  };

  /* ── Partie anlegen ── */
  K.create = (o) => {
    const G = { v: 1, seed: o.seed >>> 0 || 1, rng: AB.mkRng(o.seed), r: -1, uid: 1, diff: o.diff || 0, muts: o.muts || [], daily: o.daily || null, arena: o.arena || 'heide', asc: o.asc || 0, phase: 'plan', players: [], pool: {}, dead: [], seenEv: [], offered: [], hist: [] };
    AB.SHOP_UNITS.forEach((d) => (G.pool[d.id] = K.POOL[d.cost]));
    G.tiers = AB.pick(G.rng, [[1, 2, 2], [1, 2, 3], [1, 1, 3], [2, 2, 2], [2, 2, 3], [1, 3, 2], [2, 1, 3], [3, 2, 2]]);
    const cm = AB.shuffle(G.rng, Object.keys(CMDS).filter((c) => c !== 'sam')), nm = AB.shuffle(G.rng, AB.NAMES);
    for (let i = 0; i < 8; i++) {
      const p = { i, name: i ? nm[i] : o.name || 'Du', human: i === 0 && !o.auto, cmd: i === 0 && o.cmd ? o.cmd : cm[i % cm.length], hp: 100, gold: 4, lvl: 2, xp: 0, streak: 0, units: [], items: [], augs: [], bonus: {}, shop: [], lock: false, free: 0, cd: 0, next: [], place: 0, last: [], look: {}, st: { earned: 0, rolls: 0, crafted: 0, s3: 0, s3hi: 0, maxGold: 0, dmg: {}, wins: 0, losses: 0, bestStreak: 0, maxDmg: 0, maxTrait: 0, nTrait: 0 } };
      p.style = { econ: AB.rnd(G.rng), roll: AB.rnd(G.rng), noise: AB.rnd(G.rng) };
      G.players.push(p);
      G.muts.forEach((m) => { const M = MUTS[m]; if (M.hp) p.hp = M.hp; if (M.start) M.start(K, G, p); });
      if (CMDS[p.cmd].start) CMDS[p.cmd].start(K, G, p);
      if (i === 0) {
        if (o.tal) p.tal = AB.talClean(p.cmd, o.tal); if (AB.RELIC[o.rel]) p.rel = o.rel;  if (o.gear) { const L = o.gear.map(AB.Gear.clean).filter(Boolean); L.forEach((g) => delete g.neu); if (L.length) p.gear = L; }
        K.mods(p).forEach(([x, r]) => x.start && x.start(K, G, p, r));
        AB.ASC.slice(0, G.asc).forEach((a) => { if (a.hp) p.hp = Math.min(p.hp, a.hp); });
      } else AB.ASC.slice(0, G.asc).forEach((a) => a.item && K.item(p, AB.pick(G.rng, AB.CRAFTED)));
      if (p.human) K.give(G, p, CMDS[p.cmd].lead, 1);
    }
    /* Zusatzfunde aus dem Dorfausbau: Chance in Prozent je gewonnener Monsterrunde, für den Spieler und für die Gegner */
    G.players.forEach((p) => { const v = Math.min(100, +(p.i ? o.rival : o.fund) || 0); if (v > 0) p.fund = v; });
    K.nextRound(G);
    return G;
  };
  K.me = (G) => G.players[0];
  K.alive = (G) => G.players.filter((p) => p.hp > 0 && !p.place);

  K.nextRound = (G) => {
    G.r++;
    const R = K.round(G.r); G.phase = 'plan'; G.offer = null; G.event = null; G.evRes = null;
    K.alive(G).forEach((p) => {
      const I = K.incomeParts(G, p, G.r); K.gold(p, I.base + I.int + I.streak + I.extra);
      p.inc = I;
      if (G.r > 0) K.xp(p, 2 + K.flag(G, p, 'xp') + (CMDS[p.cmd].xp3 && G.r % 3 === 0 ? 1 : 0));
      if (R.sub === 1 && R.stage > 1) { const a = K.flag(G, p, 'act'); if (a) K.gold(p, a); if (R.stage === 4 && K.flag(G, p, 'act4')) K.item(p, 'ks'); }
      p.free = K.flag(G, p, 'free'); if (p.cd > 0) p.cd--; K.mods(p).forEach(([x, k]) => x.turn && x.turn(K, G, p, k));
      if (p.human && R.stage > 1 && R.sub === 1) p.leadDue = 1;
      if (!p.lock || !p.shop.length) K.rollShop(G, p); else { p.lock = false; }
    });
    if (R.type === 'pvp') K.pair(G); else G.pairs = null;
    const tier = R.aug ? K.augTier(G, R.stage) : 0;
    if (R.ev) { const L = AB.EVENTS.filter((e) => !G.seenEv.includes(e.id)); const e = AB.pick(G.rng, L.length ? L : AB.EVENTS); G.event = e.id; G.seenEv.push(e.id); }
    K.alive(G).forEach((p) => {
      if (R.aug) { const L = K.offerAugs(G, p, tier); if (p.human) { G.offer = { tier, list: L, re: 1 + K.flag(G, p, 're') }; G.offered = L.slice(); } else K.takeAug(G, p, AB.AI.pickAug(G, p, L)); }
      if (R.ev && !p.human) { const ev = AB.EVENTS.find((e) => e.id === G.event), ok = ev.opts.map((x, i) => i).filter((i) => !ev.opts[i].ok || ev.opts[i].ok(p)); K.eventOpt(G, p, AB.pick(G.rng, ok)); }
      if (!p.human) AB.AI.turn(G, p);
    });
  };
  K.rerollOffer = (G) => { const p = K.me(G); if (!G.offer || G.offer.re < 1) return false; G.offer.re--; G.offer.list = K.offerAugs(G, p, G.offer.tier); G.offered = G.offered.concat(G.offer.list); if (G.offer.list.length < 3) G.offered = []; return true; };

  /* Paarungen: möglichst niemand zweimal hintereinander, bei ungerader Zahl kämpft einer gegen ein Abbild. */
  K.pair = (G) => {
    const L = K.alive(G); let best = null, bs = 1e9;
    for (let k = 0; k < 30; k++) {
      const s = AB.shuffle(G.rng, L), P = []; let sc = 0;
      for (let i = 0; i + 1 < s.length; i += 2) { P.push([s[i].i, s[i + 1].i, 0]); [[s[i], s[i + 1]], [s[i + 1], s[i]]].forEach(([a, b]) => { const j = a.last.indexOf(b.i); if (j >= 0) sc += 5 - j; }); }
      if (s.length % 2) { const a = s[s.length - 1], o = AB.pick(G.rng, s.slice(0, -1)); P.push([a.i, o.i, 1]); if (a.ghosted) sc += 1; }
      if (sc < bs) { bs = sc; best = P; }
    }
    best.forEach(([a, b, g]) => { const A = G.players[a], B = G.players[b]; A.last = [b, ...A.last].slice(0, 4); if (!g) B.last = [a, ...B.last].slice(0, 4); A.ghosted = !!g; });
    G.pairs = best;
  };
  K.opponent = (G, i) => { if (!G.pairs) return null; for (const [a, b, g] of G.pairs) { if (a === i) return { p: G.players[b], ghost: !!g }; if (b === i && !g) return { p: G.players[a], ghost: false }; } return null; };

  K.team = (G, p, ghost) => {
    const fx = [];
    G.muts.forEach((m) => MUTS[m].fx && fx.push(MUTS[m].fx));
    const wrap = (f) => (S, T, us) => f(S, T, us, p);
    if (CMDS[p.cmd].fx) fx.push(wrap(CMDS[p.cmd].fx));
    K.mods(p).forEach(([x, r]) => x.fx && fx.push((S, T, us) => x.fx(S, T, us, p, r, G)));
    p.augs.forEach((a) => AUGS[a].fx && fx.push(wrap(AUGS[a].fx)));
    if (!ghost) p.next.forEach((n) => fx.push(wrap(AB.NEXT[n])));
    const pw = p.human || G.sim ? 0 : AB.DIFFS[G.diff].pw + AB.ascSum(G, 'pw') + G.muts.reduce((s, m) => s + (MUTS[m].foe || 0), 0);
    return { units: K.board(p).map((u) => ({ u: u.u, id: u.id, star: u.star, items: u.items.slice(), c: u.c, r: u.r, perm: u.perm })), traitBonus: p.bonus, fx, hpP: pw, adP: pw };
  };
  K.pveTeam = (G, R) => {
    const P = AB.PVE[R.key], x = Math.max(0, R.stage - 6);
    return { units: P.team.map((m) => ({ ...m, items: [], star: Math.min(3, m.star + x) })), fx: [], hpP: AB.DIFFS[G.diff].pw + AB.ascSum(G, 'pw'), adP: AB.DIFFS[G.diff].pw + AB.ascSum(G, 'pw') };
  };
  /* Bestückt freie Plätze von der Bank, damit niemand versehentlich unterbesetzt kämpft. */
  K.autofill = (G, p) => {
    let n = 0;
    while (K.board(p).length < K.slots(G, p)) {
      const L = K.bench(p).sort((a, b) => AB.unitWorth(b) - AB.unitWorth(a)); if (!L.length) break;
      const d = UNITS[L[0].id], h = K.freeHex(p, d.rng > 1 ? [3, 2, 1, 0] : [0, 1, 2, 3]); if (!h) break;
      L[0].b = -1; L[0].c = h.c; L[0].r = h.r; n++;
    }
    return n;
  };

  /* Startet alle Kämpfe. KI-Kämpfe laufen sofort durch, der eigene wird zurückgegeben. */
  K.startCombat = (G, vis) => {
    const R = K.round(G.r); let mine = null;
    G.phase = 'battle'; G.fights = [];
    K.alive(G).forEach((p) => K.autofill(G, p));
    const go = (a, b, ghost) => {
      const A = G.players[a], pve = b == null, seed = Math.floor(AB.rnd(G.rng) * 4e9) + 1, human = A.human || (!pve && !ghost && G.players[b].human);
      const flip = !pve && !ghost && G.players[b].human; const x = flip ? b : a, y = flip ? a : b;
      const S = new AB.Battle(K.team(G, G.players[x]), pve ? K.pveTeam(G, R) : K.team(G, G.players[y], ghost), { seed, round: G.r, vis: vis && human });
      const f = { a: x, b: pve ? null : y, ghost: !!ghost, S };
      if (vis && human) mine = f; else S.run();
      G.fights.push(f);
    };
    if (R.type === 'pve') K.alive(G).forEach((p) => go(p.i, null)); else G.pairs.forEach(([a, b, g]) => go(a, b, g));
    return mine;
  };

  K.loot = (G, p, R, won) => {
    const L = AB.PVE[R.key].loot, got = { items: [], gold: 0, units: [] }, n0 = p.items.length;
    const h = won ? 1 : 0.5;
    if (L.comp) K.comps(G, p, Math.max(1, Math.round(L.comp * h)));
    if (won) {
      for (let i = 0; i < (L.full || 0) + K.flag(G, p, 'loot'); i++) K.item(p, AB.pick(G.rng, AB.CRAFTED));
      for (let i = 0; i < (L.art || 0); i++) K.item(p, AB.pick(G.rng, AB.ARTIFACTS));
      for (let i = 0; i < (L.unit || 0); i++) { const d = AB.pick(G.rng, AB.unitsByCost[AB.rint(G.rng, 2) + 1]); K.give(G, p, d.id, 1); got.units.push(d.id); }
    }
    /* Zusatzfund aus dem Dorf, mit eigenem Zufall, damit der Rest der Partie gleich bleibt */
    if (won && p.fund) { const r = AB.mkRng(G.seed * 7 + G.r * 7919 + p.i * 104729 + 13); if (AB.rnd(r) * 100 < p.fund) { K.item(p, AB.pick(r, AB.COMPS)); got.fund = 1; } }
    got.gold = Math.round((L.gold || 0) * h); K.gold(p, got.gold);
    got.items = p.items.slice(n0);
    return got;
  };

  K.endCombat = (G) => {
    const R = K.round(G.r), out = { R, mine: null, dead: [] };
    const before = K.alive(G).map((p) => [p, p.hp]);
    G.fights.forEach((f) => {
      const S = f.S; if (!S.over) S.run();
      const sides = f.b == null || f.ghost ? [[f.a, 0]] : [[f.a, 0], [f.b, 1]];
      sides.forEach(([i, T]) => {
        const p = G.players[i], won = S.winner === T, res = { won, draw: S.winner < 0, dmg: 0, gold: S.gold[T], opp: f.b == null ? null : f.a === i ? f.b : f.a, ghost: f.ghost, pve: f.b == null };
        K.gold(p, S.gold[T]);
        if (won) { K.gold(p, S.winGold[T] + K.flag(G, p, 'win') + (res.pve ? 0 : 1)); res.gold += S.winGold[T] + K.flag(G, p, 'win') + (res.pve ? 0 : 1); const wh = K.flag(G, p, 'winHeal'); if (wh) K.healP(p, wh); K.mods(p).forEach(([x]) => x.won && x.won(K, G, p)); }
        else { K.gold(p, K.flag(G, p, 'lose')); res.gold += K.flag(G, p, 'lose'); }
        if (res.pve) { res.loot = K.loot(G, p, R, won); if (!won) res.dmg = Math.min(10, S.left.length * 2 + (R.stage > 1 ? 2 : 0)); if (won && p.human) { if (R.key === '5') p.st.boss5 = 1; if (R.key === '6') p.st.boss6 = 1; } }
        else {
          if (won) { p.streak = p.streak > 0 ? p.streak + 1 : 1; p.st.wins++; } else { p.streak = p.streak < 0 ? p.streak - 1 : -1; p.st.losses++; }
          p.st.bestStreak = Math.max(p.st.bestStreak, p.streak);
          if (!won) res.dmg = K.BASEDMG[Math.min(9, R.stage)] + (S.winner < 0 ? 0 : S.left.length);
        }
        if (res.dmg) res.dmg = Math.max(1, res.dmg - K.flag(G, p, 'soften'));
        p.hp -= res.dmg; p.res = { won: res.won, dmg: res.dmg, opp: res.opp };
        const my = S.units.filter((u) => u.team === T && !u.token);
        my.forEach((u) => { p.st.dmg[u.id] = (p.st.dmg[u.id] || 0) + Math.round(u.sDmg); p.st.maxDmg = Math.max(p.st.maxDmg, Math.round(u.sDmg)); });
        const tr = S.traits[T]; let act = 0; for (const t in tr) { const k = AB.traitTier(t, tr[t]); if (k >= 0) act++; if (k > 0 && k === AB.TRAITS[t].steps.length - 1) p.st.maxTrait = 1; }
        p.st.nTrait = Math.max(p.st.nTrait, act);
        if (i === 0) out.mine = res;
      });
    });
    K.alive(G);
    const fallen = before.filter(([p]) => p.hp <= 0).sort((a, b) => a[0].hp - b[0].hp || a[1] - b[1]);
    let n = G.players.filter((p) => !p.place).length;
    /* Fallen alle zugleich, gewinnt, wer am wenigsten ins Minus rutschte. */
    fallen.forEach(([p]) => { p.place = n--; p.outAt = G.r; p.hp = 0; p.units.forEach((u) => (G.pool[u.id] += Math.pow(3, u.star - 1))); out.dead.push(p.i); G.dead.push(p.i); });
    const left = G.players.filter((p) => !p.place); if (left.length === 1) { left[0].place = 1; }
    G.players.forEach((p) => (p.next = []));
    G.hist.push({ r: G.r, hp: G.players.map((p) => p.hp) });
    G.fights = null;
    G.phase = K.me(G).place || left.length <= 1 ? 'over' : 'result';
    out.over = G.phase === 'over';
    return out;
  };
})(globalThis.AB);
