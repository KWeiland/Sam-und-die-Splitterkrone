/* Kampfsimulation: feste Schritte von 50 ms, ohne Zugriff auf Oberfläche oder DOM.
   Läuft gleich im Browser (sichtbar) und ohne Anzeige (KI gegen KI, Tests). */
(function (AB) {
  'use strict';
  const DT = 0.05, { DIST, NEI, PX, PY, CELLS } = AB;
  const HPSTAR = [0, 1, 1.8, 3.24], ADSTAR = [0, 1, 1.5, 2.25];
  let UID = 1;

  class Battle {
    /* A/B: {units:[{id,star,items,c,r,perm}], traitBonus, fx:[fn(S,T,all)], hpP} */
    constructor(A, B, opt) {
      opt = opt || {};
      this.rng = AB.mkRng(opt.seed || 1);
      this.vis = !!opt.vis; this.round = opt.round || 0;
      this.t = 0; this.tick = 0; this.over = false; this.winner = null;
      this.units = []; this.occ = new Array(CELLS).fill(null);
      this.ev = []; this.q = []; this.timers = []; this.anyDeath = [];
      this.sumMul = [1, 1]; this.winGold = [0, 0]; this.gold = [0, 0];
      this.traits = [null, null];
      this.teams = [A, B];
      const orig = [[], []];
      [A, B].forEach((team, T) => team.units.forEach((x) => {
        const u = this.make(AB.UNITS[x.id], x.star, T, AB.toCell(T, x.c, x.r));
        if (!u) return;
        u.inst = x; orig[T].push(u);
      }));
      [A, B].forEach((team, T) => {
        const all = orig[T];
        all.forEach((u) => {
          const x = u.inst;
          (x.items || []).forEach((id) => this.applyItem(u, id));
          const p = x.perm; if (p) { if (p.hp) this.addHp(u, p.hp); u.adP += p.adP || 0; u.ap += p.ap || 0; u.asP += p.asP || 0; }
          if (team.hpP) { this.addHp(u, u.hpMax * team.hpP); }
          if (team.adP) u.adP += team.adP;
          if (u.d.passive === 'rebirth') { let n = 1; this.on(u, 'death', (s, y) => { if (n-- <= 0) return false; s.revive(y, 0.5, '#ffb04a'); return true; }); }
        });
      });
      [A, B].forEach((team, T) => {
        const all = orig[T], cnt = AB.countTraits(team.units, team.traitBonus);
        this.traits[T] = cnt;
        for (const id in cnt) {
          const i = AB.traitTier(id, cnt[id]);
          if (i < 0) continue;
          const us = all.filter((u) => AB.unitTraits(u.inst).includes(id));
          if (us.length) AB.TRAITS[id].apply(this, T, us, i, all);
        }
        (team.fx || []).forEach((f) => f(this, T, all));
      });
      this.units.forEach((u) => { u.hp = u.hpMax; u.mana = Math.min(u.mana, u.m1); });
      this.after(0.1, () => this.units.forEach((u) => {
        if (u.token || !u.alive || !AB.unitTraits(u.inst).includes('assassine')) return;
        const e = this.far(u); if (e) this.blink(u, e.cell);
      }));
    }

    r() { return AB.rnd(this.rng); }
    e(x) { if (this.vis) { x.t = this.t; if (this.src) x.s = this.src.uid; this.ev.push(x); } }

    make(d, star, team, cell) {
      cell = this.free(cell); if (cell < 0) return null;
      const u = {
        uid: UID++, d, id: d.id, star, team, cell, from: cell, mvT: 0, mvD: 0,
        hpMax: d.hp * HPSTAR[star], ad0: d.ad * ADSTAR[star], adP: 0, ap: 100, as0: d.as, asP: 0,
        arm: d.arm, mr: d.mr, rng: d.rng, crit: 0.2, critD: 1.45, amp: 0, dr: 0, vamp: 0, healAmp: 0, abilCrit: 0,
        mana: d.m0, m1: d.m1, mLock: 0, alive: true, token: !!d.token, target: null, atk: 0.2 + this.r() * 0.2, lock: 0,
        stunT: 0, hideT: 0, chillV: 0, chillT: 0, woundT: 0, tauntT: 0, tauntBy: null, ccImm: 0,
        burnP: 0, burnT: 0, burnS: null, poisV: 0, poisT: 0, poisS: null, shr: { arm: [0, 0], mr: [0, 0] },
        shields: [], lows: [], h: {}, sDmg: 0, sTank: 0, sHeal: 0, face: team === 0 ? 1 : -1, inst: { id: d.id, items: [] },
        lunge: 0, castT: 0, hitT: 0,
      };
      u.hp = u.hpMax;
      this.units.push(u); this.occ[cell] = u;
      return u;
    }
    applyItem(u, id) {
      const it = AB.ITEMS[id]; if (!it) return;
      const s = it.st || {};
      for (const k in s) {
        if (k === 'hp') this.addHp(u, s.hp);
        else if (k === 'hpP') this.addHp(u, u.hpMax * s.hpP);
        else if (k === 'manaCost') u.m1 = Math.max(20, u.m1 + s.manaCost) * (u.m1 ? 1 : 0);
        else if (k === 'abilCrit') u.abilCrit = 1;
        else u[k] += s[k];
      }
      if (it.ap) it.ap(this, u);
    }

    /* ── Hilfen für Fähigkeiten und Effekte ── */
    on(u, k, f) { (u.h[k] = u.h[k] || []).push(f); }
    fire(u, k, a, b, c) { const L = u.h[k]; if (L) for (let i = 0; i < L.length; i++) L[i](this, u, a, b, c); }
    low(u, p, f) { u.lows.push({ p, f }); }
    after(s, f) { const c = this.src; this.q.push({ t: this.t + s, f: c ? () => { this.src = c; f(); this.src = null; } : f }); }
    every(s, f) { this.timers.push({ t: this.t + s, s, f }); }
    addHp(u, x) { u.hpMax += x; u.hp += x; }
    ad(u) { return u.ad0 * (1 + u.adP); }
    speed(u) { return Math.min(5, u.as0 * (1 + u.asP)) * (this.t < u.chillT ? 1 - u.chillV : 1); }
    vis1(e) { return e.alive && this.t >= e.hideT; }
    enemies(u) { return this.units.filter((e) => e.alive && e.team !== u.team); }
    foes(T) { return this.units.filter((e) => e.team !== T); }
    allies(u, r) { return this.units.filter((e) => e.alive && e.team === u.team && (r == null || DIST[u.cell][e.cell] <= r)); }
    near(u, n, r) { return this.enemies(u).filter((e) => this.vis1(e) && (!r || DIST[u.cell][e.cell] <= r)).sort((a, b) => DIST[u.cell][a.cell] - DIST[u.cell][b.cell] || a.uid - b.uid).slice(0, n); }
    far(u) { let b = null; this.enemies(u).forEach((e) => { if (this.vis1(e) && (!b || DIST[u.cell][e.cell] > DIST[u.cell][b.cell])) b = e; }); return b; }
    weakest(u) { let b = null; this.enemies(u).forEach((e) => { if (this.vis1(e) && (!b || e.hp < b.hp)) b = e; }); return b; }
    hurt(u) { let b = u.alive ? u : null; this.allies(u).forEach((e) => { if (!b || e.hp / e.hpMax < b.hp / b.hpMax) b = e; }); return b || u; }
    rand(u) { const L = this.enemies(u).filter((e) => this.vis1(e)); return L.length ? L[Math.floor(this.r() * L.length)] : null; }
    zone(u, cell, r) { return this.units.filter((e) => e.alive && e.team !== u.team && DIST[cell][e.cell] <= r); }
    around(t, r) { return this.units.filter((e) => e.alive && e.team === t.team && e !== t && DIST[t.cell][e.cell] <= r); }
    dense(u, r) {
      let best = u.cell, n = -1;
      this.enemies(u).forEach((e) => { const k = this.zone(u, e.cell, r).length * 10 - DIST[u.cell][e.cell] * 0.1; if (k > n) { n = k; best = e.cell; } });
      return best;
    }
    line(u, t, len, col) {
      let dx = PX[t.cell] - PX[u.cell], dy = PY[t.cell] - PY[u.cell]; const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L;
      this.e({ k: 'line', a: u.uid, dx, dy, len: Math.max(L, Math.min(len, 9)), col });
      return this.enemies(u).filter((e) => { const x = PX[e.cell] - PX[u.cell], y = PY[e.cell] - PY[u.cell], f = x * dx + y * dy; return e === t || (f > 0 && f <= len && Math.abs(x * dy - y * dx) < 0.62); });
    }
    cone(u, t, len, col) {
      const a = Math.atan2(PY[t.cell] - PY[u.cell], PX[t.cell] - PX[u.cell]);
      this.e({ k: 'cone', a: u.uid, ang: a, len, col });
      return this.enemies(u).filter((e) => { if (e === t) return true; if (DIST[u.cell][e.cell] > len) return false; let d = Math.abs(Math.atan2(PY[e.cell] - PY[u.cell], PX[e.cell] - PX[u.cell]) - a); if (d > Math.PI) d = 2 * Math.PI - d; return d < 0.72; });
    }
    chain(u, t, n, col) {
      const hit = [t]; let c = t; this.e({ k: 'zap', a: u.uid, b: t.uid, col });
      while (hit.length < n) {
        let b = null; this.enemies(u).forEach((e) => { if (!hit.includes(e) && DIST[c.cell][e.cell] <= 4 && (!b || DIST[c.cell][e.cell] < DIST[c.cell][b.cell])) b = e; });
        if (!b) break; this.e({ k: 'zap', a: c.uid, b: b.uid, col }); hit.push(b); c = b;
      }
      return hit;
    }
    ring(cell, r, col, big) { this.e({ k: 'ring', c: cell, r, col, big }); }
    beam(a, b, col) { this.e({ k: 'beam', a: a.uid, b: b.uid, col }); }
    slash(t, col) { this.e({ k: 'slash', a: t.uid, col }); }
    strike(t, col) { this.e({ k: 'strike', a: t.uid, col }); }
    wave(T, col, soft) { this.e({ k: 'wave', team: T, col, soft }); }
    bolt(u, t, col, f) { const d = 0.08 + DIST[u.cell][t.cell] * 0.055; this.e({ k: 'proj', a: u.uid, b: t.uid, d, col, big: 1 }); this.after(d, f); }

    isChilled(e) { return this.t < e.chillT; }
    chill(e, v, d) { if (this.t < e.ccImm) return; if (this.t >= e.chillT || v >= e.chillV) { e.chillV = v; e.chillT = this.t + d; } else e.chillT = Math.max(e.chillT, this.t + d * 0.5); }
    stun(e, d, kind) { if (!e.alive || this.t < e.ccImm) return; if (this.t + d > e.stunT) { e.stunT = this.t + d; e.stunK = kind || 'stun'; } }
    hide(e, d) { e.hideT = this.t + d; this.e({ k: 'puff', a: e.uid, col: '#6a4a9a' }); }
    wound(e, d) { e.woundT = Math.max(e.woundT, this.t + d); }
    burn(u, e, p, d) { if (this.t >= e.burnT || p >= e.burnP) { e.burnP = p; e.burnS = u; } e.burnT = this.t + d; }
    poison(u, e, v, d) { if (this.t >= e.poisT || v >= e.poisV) { e.poisV = v; e.poisS = u; } e.poisT = this.t + d; }
    shred(e, k, v, d) { const s = e.shr[k]; if (this.t >= s[1] || v >= s[0]) s[0] = v; s[1] = Math.max(s[1], this.t + d); }
    taunt(u, r, d) { this.ring(u.cell, r, '#ffb0a0'); this.zone(u, u.cell, r).forEach((e) => { if (this.t < e.ccImm) return; e.tauntT = this.t + d; e.tauntBy = u; }); }
    buff(u, o, d) { for (const k in o) u[k] += o[k]; this.after(d, () => { for (const k in o) u[k] -= o[k]; }); if (o.asP > 0 || o.adP > 0) this.e({ k: 'buff', a: u.uid, col: '#ffd98a' }); }
    mana(u, x) { if (!u.alive || !u.m1 || this.t < u.mLock) return; u.mana = Math.min(u.m1, u.mana + x); }
    loot(u, n) { this.gold[u.team] += n; this.e({ k: 'gold', a: u.uid, v: n }); }
    heal(u, e, x) { return this.healRaw(u, e, (x * u.ap) / 100); }
    healRaw(u, e, x, quiet) {
      if (!e.alive || !(x > 0)) return 0;
      x *= 1 + u.healAmp; if (this.t < e.woundT) x *= 0.5; if (this.t > 30) x *= 0.5;
      const v = Math.min(x, e.hpMax - e.hp); e.hp += v; u.sHeal += v;
      if (!quiet && v > 25) this.e({ k: 'heal', a: e.uid, v: Math.round(v) });
      return v;
    }
    shield(u, e, x, d) { this.shieldRaw(e, (x * u.ap) / 100 * (1 + u.healAmp), d); u.sHeal += (x * u.ap) / 100; }
    shieldRaw(e, x, d) { if (e.alive) { e.shields.push({ v: x, t: this.t + d }); this.e({ k: 'shield', a: e.uid }); } }
    shieldSum(u) { let s = 0; for (const x of u.shields) s += x.v; return s; }
    revive(u, p, col) {
      u.hp = u.hpMax * p; u.stunT = this.t + 0.4; u.stunK = 'rise'; u.burnT = u.poisT = u.woundT = u.chillT = 0; u.hideT = this.t + 0.4;
      this.e({ k: 'revive', a: u.uid, col });
    }
    free(cell) {
      if (cell >= 0 && !this.occ[cell]) return cell;
      let b = -1; for (let i = 0; i < CELLS; i++) if (!this.occ[i] && (b < 0 || DIST[cell][i] < DIST[cell][b])) b = i;
      return b;
    }
    blink(u, cell, maxR) {
      const c = this.free(cell); if (c < 0 || !u.alive || (maxR && DIST[c][cell] > maxR)) return;
      this.occ[u.cell] = null; u.from = u.cell; u.cell = c; this.occ[c] = u; u.mvD = u.mvT = 0.18; u.jump = 1;
    }
    summon(u, kind, cell) {
      if (this.units.filter((x) => x.alive && x.token && x.team === u.team).length >= 8) return null;
      const s = this.make(AB.UNITS[kind], u.star, u.team, cell); if (!s) return null;
      const m = this.sumMul[u.team]; s.hpMax *= m; s.hp = s.hpMax; s.ad0 *= 1 + (m - 1) * 0.7; s.owner = u;
      this.e({ k: 'spawn', a: s.uid, col: '#a0ffd0' });
      return s;
    }
    mirror(u) {
      const s = this.make(u.d, u.star, u.team, u.cell); if (!s) return;
      s.token = true; s.ghost = 1; s.hpMax = s.hp = u.hpMax * 0.45; s.ad0 = this.ad(u) * 0.7; s.ap = u.ap * 0.7; s.asP = u.asP; s.owner = u;
      this.e({ k: 'spawn', a: s.uid, col: '#b58aff' });
    }
    phys(u, t, pct) { return this.dmg(u, t, (this.ad(u) * pct) / 100, 'p', { abil: 1 }); }
    mag(u, t, x) { return this.dmg(u, t, (x * u.ap) / 100, 'm', { abil: 1 }); }

    /* Zentrale Schadensrechnung */
    dmg(u, t, x, type, o) {
      if (!t.alive || !(x > 0) || this.t < t.hideT) return 0;
      o = o || {}; o.phys = type === 'p';
      let amp = 1 + u.amp;
      const L = u.h.amp; if (L) for (const f of L) amp += f(this, u, t, o) || 0;
      if (this.t > 30) amp += (this.t - 30) * 0.12;
      x *= amp;
      let crit = false;
      if ((o.basic || (o.abil && u.abilCrit && !o.dot)) && this.r() < u.crit) { crit = true; x *= u.critD + Math.max(0, u.crit - 1) * 0.5; }
      if (type !== 't') {
        const k = type === 'p' ? 'arm' : 'mr'; let res = t[k];
        if (res > 0 && this.t < t.shr[k][1]) res *= 1 - t.shr[k][0];
        x *= res >= 0 ? 100 / (100 + res) : 2 - 100 / (100 - res);
      }
      let dr = t.dr; const G = t.h.guard; if (G) for (const f of G) dr += f(this, t) || 0;
      x *= 1 - Math.min(0.7, dr);
      const total = x;
      for (const s of t.shields) { if (x <= 0) break; const a = Math.min(s.v, x); s.v -= a; x -= a; }
      const dealt = total;
      t.hp -= x; t.hitT = this.t;
      const cap = Math.min(total, t.hpMax);
      (u.owner || u).sDmg += cap; t.sTank += cap;
      if (!o.dot || cap > 12) this.e({ k: 'dmg', a: t.uid, v: Math.round(total), ty: type, crit, dot: o.dot });
      if (!o.dot) this.mana(t, Math.min(18, (total / t.hpMax) * 55));
      if (u.vamp && !o.noVamp && u.alive && !o.dot) this.healRaw(u, u, cap * u.vamp, 1);
      if (u.alive || o.abil) this.fire(u, 'dealt', t, dealt, o);
      if (t.alive) this.fire(t, 'hurt', u, dealt, o);
      if (t.alive && t.hp > 0) for (let i = t.lows.length - 1; i >= 0; i--) if (t.hp < t.hpMax * t.lows[i].p) { const f = t.lows[i].f; t.lows.splice(i, 1); f(this, t); }
      if (t.alive && t.hp <= 0) this.die(t, u);
      return dealt;
    }
    die(t, u) {
      const D = t.h.death; if (D) for (const f of D) if (f(this, t)) return;
      t.alive = false; t.hp = 0; t.diedAt = this.t; if (this.occ[t.cell] === t) this.occ[t.cell] = null;
      this.e({ k: 'die', a: t.uid });
      if (u && u !== t) { this.fire(u, 'kill', t); u.kills = (u.kills || 0) + 1; }
      for (const f of this.anyDeath) f(this, t, u);
    }

    /* ── Ein Schritt ── */
    step() {
      if (this.over) return;
      this.t += DT; this.tick++;
      const t = this.t;
      if (this.q.length) {
        const due = this.q.filter((x) => x.t <= t + 1e-6);
        if (due.length) { this.q = this.q.filter((x) => x.t > t + 1e-6); due.sort((a, b) => a.t - b.t).forEach((x) => x.f()); }
      }
      for (const m of this.timers) if (t >= m.t) { m.t += m.s; m.f(); }
      const half = this.tick % 10 === 0, U = this.units, n = U.length, fwd = this.tick & 1;
      for (let i = 0; i < n; i++) { const u = U[fwd ? i : n - 1 - i]; if (u.alive) this.act(u, half); }
      const a = U.some((x) => x.alive && x.team === 0), b = U.some((x) => x.alive && x.team === 1);
      if (!a || !b) this.finish(a ? 0 : b ? 1 : -1);
      else if (t >= 50) {
        const f = (T) => U.reduce((s, x) => s + (x.alive && x.team === T ? x.hp / x.hpMax : 0), 0);
        const x = f(0), y = f(1); this.finish(x > y ? 0 : y > x ? 1 : -1);
      }
    }
    finish(w) {
      this.over = true; this.winner = w;
      this.left = w < 0 ? [] : this.units.filter((u) => u.alive && u.team === w && !u.token);
      this.e({ k: 'end', w });
    }
    act(u, half) {
      const t = this.t;
      if (half) {
        this.fire(u, 'tick');
        if (t < u.burnT) this.dmg(u.burnS, u, u.hpMax * u.burnP * 0.5, 't', { dot: 1 });
        if (u.alive && t < u.poisT) this.dmg(u.poisS, u, u.poisV * 0.5, 'm', { dot: 1 });
        if (u.alive && t > 38) this.dmg(u, u, u.hpMax * 0.03 * (t - 37), 't', { dot: 1 });
        if (u.shields.length) u.shields = u.shields.filter((s) => s.v > 0 && s.t > t);
        if (!u.alive) return;
      }
      if (u.mvT > 0) { u.mvT -= DT; if (u.mvT <= 0) { u.mvT = 0; u.jump = 0; } return; }
      if (t < u.stunT) return;
      u.atk -= DT * this.speed(u);
      if (t < u.lock) return;
      /* Ziel wählen */
      const tb = t < u.tauntT && u.tauntBy && this.vis1(u.tauntBy) ? u.tauntBy : null;
      if (tb) u.target = tb;
      if (u.target && (!this.vis1(u.target) || (!tb && DIST[u.cell][u.target.cell] > u.rng))) u.target = null;
      if (!u.target) { const e = this.near(u, 1, u.rng)[0]; if (e) u.target = e; }
      const g = u.target;
      if (g && DIST[u.cell][g.cell] <= u.rng) {
        u.face = PX[g.cell] === PX[u.cell] ? u.face : PX[g.cell] > PX[u.cell] ? 1 : -1;
        if (u.m1 && u.mana >= u.m1 && u.d.cast && t >= u.mLock) return this.cast(u, g);
        if (u.atk <= 0) this.attack(u, g);
        return;
      }
      this.walk(u, tb);
    }
    cast(u, g) {
      u.mana = 0; u.mLock = this.t + 1; u.lock = this.t + 0.35; u.castT = this.t;
      this.e({ k: 'cast', a: u.uid, n: u.d.abil, g: g ? g.uid : 0 });
      u.casts = (u.casts || 0) + 1;
      const o = this.src; this.src = u; u.d.cast(this, u, g, u.d.v.map((x) => x[u.star - 1])); this.src = o;
      this.fire(u, 'cast', g);
    }
    attack(u, g) {
      u.atk = 1; u.lunge = this.t;
      this.mana(u, 10);
      const hit = () => {
        if (!g.alive) return;
        const d = this.dmg(u, g, this.ad(u), 'p', { basic: 1 });
        if (d > 0) this.fire(u, 'hit', g, d);
      };
      if (u.rng > 1 && DIST[u.cell][g.cell] > 1) { const d = 0.06 + DIST[u.cell][g.cell] * 0.05; this.e({ k: 'proj', a: u.uid, b: g.uid, d }); this.after(d, hit); } else this.after(0.1, hit);
    }
    walk(u, only) {
      const E = only ? [only] : this.units.filter((e) => e.team !== u.team && this.vis1(e));
      if (!E.length) return;
      const prev = new Int8Array(CELLS).fill(-1), Q = [u.cell]; prev[u.cell] = u.cell;
      let goal = -1, tgt = null, near = -1, nd = 99;
      for (let i = 0; i < Q.length && goal < 0; i++) {
        const c = Q[i];
        for (const e of E) { const d = DIST[c][e.cell]; if (d <= u.rng) { goal = c; tgt = e; break; } if (d < nd) { nd = d; near = c; } }
        if (goal >= 0) break;
        for (const x of NEI[c]) if (prev[x] < 0 && !this.occ[x]) { prev[x] = c; Q.push(x); }
      }
      if (goal < 0) goal = near;
      if (goal < 0 || goal === u.cell) return;
      while (prev[goal] !== u.cell) goal = prev[goal];
      if (tgt) u.face = PX[tgt.cell] >= PX[u.cell] ? 1 : -1;
      this.occ[u.cell] = null; u.from = u.cell; u.cell = goal; this.occ[goal] = u; u.mvD = u.mvT = 0.42;
    }
    run() { let g = 0; while (!this.over && g++ < 1200) this.step(); return this; }
  }
  Battle.DT = DT;
  AB.Battle = Battle;
})(globalThis.AB);
