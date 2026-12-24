/* Oberfläche: Menü, Spielablauf, Maus- und Tastatursteuerung, Fenster. */
(function (AB) {
  'use strict';
  const K = AB.Game, V = AB.View, Art = AB.Art, Au = AB.Audio, { UNITS, ITEMS, TRAITS, AUGS, CMDS, MUTS } = AB;
  const $ = (s) => document.querySelector(s), icon = Art.icon;
  const store = { get: (k, d) => { try { return JSON.parse(localStorage.getItem('sk_' + k)) || d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem('sk_' + k, JSON.stringify(v)); return true; } catch (e) { return false; /* Speicher gesperrt oder voll: Spiel läuft trotzdem */ } }, del: (k) => { try { localStorage.removeItem('sk_' + k); } catch (e) { /* egal */ } } };
  const M = Object.assign({ xp: 0, games: 0, wins: 0, top4: 0, best: 0, cmds: {}, seen: {}, ach: {}, daily: {}, hist: [], set: {} }, store.get('meta', {}));
  M.merk = Object.assign({ u: [], t: [] }, M.merk);
  M.set = Object.assign({ sfx: 0.5, music: 0.25, calm: window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches, hints: true, speed: 1 }, M.set);
  /* Schmiede: 0 im Eis, 1 der erste Kampf ist vorbei, 2 frei. Wer schon gespielt hat, behält sie */
  if (M.esse == null) M.esse = M.games || M.xp || store.get('save', { r: 0 }).r > 0 || store.get('slots', []).some(Boolean) || store.get('prev', null) ? 2 : 0;
  const esse = () => M.esse === 2 || (M.esse === 1 && !!M.set.alt);
  const saveMeta = () => store.set('meta', M);
  const setup = Object.assign({ cmd: 'sam', diff: 0, arena: 'weihnacht', muts: [] }, store.get('setup', {}));

  let G = null, F = null, me = null, st = null;
  const fresh = () => ({ speed: M.set.speed || 1, paused: false, sel: null, held: -1, drag: null, hoverCell: -1, hoverBench: -1, hoverU: null, cursor: null, scout: -1, acc: 0, wait: 0, res: null, tab: 'T', dmgTeam: 0, hud: 0, modal: null, mx: 0, my: 0 });
  const plan = () => G && G.phase === 'plan' && !F;
  const pct = (x) => Math.round(x * 100) + ' %';
  const av = (c) => '<span class="av" style="background:' + CMDS[c].col + '">' + icon(CMDS[c].icon, '#fff', 20) + '</span>';
  const toast = (t) => { const d = document.createElement('div'); d.textContent = t; $('#toast').append(d); setTimeout(() => d.remove(), 2600); while ($('#toast').children.length > 3) $('#toast').firstChild.remove(); };
  const no = (t) => { Au.play('no'); if (t) toast(t); };
  /* Fertige Figuren sofort zeigen, neue nacheinander zeichnen, damit nichts stockt */
  let wait = [];
  const paint = (c) => { const [id, w, h, s, f] = c.dataset.p.split(':'); Art.portrait(c, id, +w, +h, +s || 1, +f || 0); };
  const portraits = (root) => root.querySelectorAll('canvas[data-p]').forEach((c) => { const [id, w, h, s] = c.dataset.p.split(':'); if (Art.has(id, +s || 1)) return paint(c); c.width = c.height = 1; c.style.width = w + 'px'; c.style.height = h + 'px'; wait.push(c); });
  function paintNext() { const t = performance.now(); while (wait.length && performance.now() - t < 12) { const c = wait.shift(); if (c.isConnected) paint(c); } return wait.length; }
  let last = null, warned = 0;
  const save = () => { if (G && G.phase === 'plan' && !F) { last = JSON.stringify(G); if (!store.set('save', G) && !warned++) toast('Der Browser erlaubt kein Speichern. Sichere die Partie im Fenster „Spielstände“ als Datei.'); } };

  /* ═════════ Anzeige ═════════ */
  /* Handy und Tablet: touch = Fingerbedienung, mob = enges Querformat mit eigenem Aufbau (css/handy.css) */
  const HTML = document.documentElement, coarse = matchMedia('(pointer:coarse)').matches || /[?&]handy/.test(location.search); let touchy = coarse;
  const setMob = () => { const w = innerWidth, h = innerHeight; HTML.classList.toggle('touch', coarse); if (!/^(input|textarea)$/i.test((document.activeElement || {}).tagName)) HTML.classList.toggle('mob', coarse && Math.min(w, h) < 600); };
  const setBig = () => { HTML.classList.toggle('gross', !!M.set.big); V.big = M.set.big ? 1.2 : 1; }; setBig();
  const mob = () => HTML.classList.contains('mob'); setMob();
  const goFull = () => { if (!mob() || document.fullscreenElement || !HTML.requestFullscreen) return; HTML.requestFullscreen({ navigationUI: 'hide' }).then(() => screen.orientation && screen.orientation.lock && screen.orientation.lock('landscape')).catch(() => 0); };
  /* Beim Finger bleibt e.target am Startpunkt hängen, darum unter dem Finger nachsehen */
  const under = (e) => (e.pointerType === 'touch' ? document.elementFromPoint(e.clientX, e.clientY) : e.target);
  let selShown = null;
  function renderSel() {
    const u = selShown = st ? st.sel : null, w = $('#wahl'); w.hidden = !u || !coarse; if (w.hidden) return;
    w.innerHTML = '<b>' + UNITS[u.id].name + '</b><button class="btn" data-w="info">Info</button><button class="btn" data-w="swap">' + (u.b < 0 ? 'Auf die Bank' : 'Aufs Feld') + '</button><button class="btn" data-w="sell">Verkaufen +' + K.sellPrice(G, me, u) + '</button>';
  }
  function render() { if (!G) return; $('#game').classList.toggle('kampf', !plan()); $('#game').classList.toggle('zu', !!st.zu); $('#game').classList.toggle('spaeht', st.scout > 0); renderSel(); renderTop(); renderTraits(); renderPlayers(); renderItems(); renderEcon(); renderShop(); renderCmd(); renderGo(); if (st.tab === 'D') renderDamage(); refreshTip(); }

  function renderTop() {
    const R = K.round(G.r), a = R.stage === 1 ? 0 : 3 + (R.stage - 2) * 6, n = R.stage === 1 ? 3 : 6; let h = '<b>' + K.label(G.r) + '</b>';
    for (let i = a; i < a + n; i++) { const q = K.round(i), ic = q.type === 'pve' ? 'paw' : q.aug ? 'star' : q.ev ? 'dice' : 'sword', w = (st.log || G.log || {})[i]; h += '<span class="pip ' + (i < G.r ? 'done ' + (w ? 'w' : 'l') : i === G.r ? 'now' : '') + '" data-tip="round:' + i + '">' + icon(ic, 'currentColor', 13) + '</span>'; }
    $('#rounds').innerHTML = h;
    const o = K.opponent(G, 0), foe = R.type === 'pve' ? AB.PVE[R.key].name : o ? o.p.name + (o.ghost ? ' (Abbild)' : '') : '';
    $('#phase').innerHTML = (F ? 'Kampf' : G.phase === 'over' ? 'Ende' : 'Planung') + '<small>gegen ' + foe + '</small>';
    $('#sys').innerHTML = '<button class="btn savebtn" data-act="saves" title="Spielstände (S)">' + icon('disk', 'currentColor', 17) + 'Speichern</button><button class="ib" data-act="speed" title="Tempo (+/−)">' + st.speed + '×</button><button class="ib' + (st.paused ? ' on' : '') + '" data-act="pause" title="Pause (P)">' + icon('pause') + '</button><button class="ib" data-act="codex" title="Kodex (K)">' + icon('book') + '</button><button class="ib" data-act="help" title="Hilfe (H)">' + icon('help') + '</button><button class="ib" data-act="mute" title="Ton (M)">' + icon(M.set.sfx || M.set.music ? 'sound' : 'mute') + '</button><button class="ib" data-act="menu" title="Menü (Esc)">' + icon('menu') + '</button>';
  }

  /* ═════════ Merkliste: vorgemerkte Einheiten und Synergien leuchten im Laden auf ═════════ */
  const marked = (k, id) => M.merk[k].includes(id), hits = (d) => (marked('u', d.id) ? ['u'] : []).concat(d.traits.filter((t) => marked('t', t)));
  function mark(k, id) {
    const L = M.merk[k], i = L.indexOf(id), n = k === 'u' ? UNITS[id].name : TRAITS[id].name; if (i < 0) L.push(id); else L.splice(i, 1);
    saveMeta(); Au.play('pick'); toast(n + (i < 0 ? ' ist vorgemerkt.' : ' ist nicht mehr vorgemerkt.')); if (G) { renderTraits(); renderShop(); refreshTip(); }
    if ($('#modal .cxw')) codex();
  }
  /* Aus einem Tooltip-Ziel wie „unit:sam:1“ oder „trait:glut“ */
  const markable = (s) => { const [t, id] = (s || '').split(':'); return t === 'trait' ? ['t', id] : t === 'unit' && UNITS[id] && UNITS[id].cost && !UNITS[id].pve ? ['u', id] : null; };
  const markTip = (k, id) => { const on = marked(k, id); return touchy ? '<button class="btn mkb" data-mk="' + k + ':' + id + '">' + icon('mark', 'currentColor', 15) + (on ? 'Nicht mehr merken' : 'Vormerken') + '</button>' : '<p class="d"><kbd>V</kbd> ' + (on ? 'nicht mehr merken' : 'vormerken') + '</p>'; };
  const markBtn = (k, id) => { const on = marked(k, id); return '<button class="mk' + (on ? ' on' : '') + '" data-mk="' + k + ':' + id + '" aria-pressed="' + on + '" aria-label="' + (k === 'u' ? UNITS : TRAITS)[id].name + ' vormerken" title="Vormerken">' + icon('mark', 'currentColor', 17) + '</button>'; };

  const shown = () => (st.scout > 0 ? G.players[st.scout] : me);
  function traitRows(p) {
    const c = AB.countTraits(K.board(p), p.bonus);
    if (p === me) M.merk.t.forEach((t) => { if (!(t in c)) c[t] = 0; });
    return Object.keys(c).map((t) => ({ t, n: c[t], k: AB.traitTier(t, c[t]) })).sort((a, b) => b.k - a.k || b.n - a.n).map(({ t, n, k }) => {
      const T = TRAITS[t], top = T.steps.length - 1, cl = k < 0 ? '' : 'act t' + (k === top && T.steps.length > 3 ? 3 : k === top ? 2 : Math.min(2, k));
      return '<div class="tr ' + cl + (marked('t', t) ? ' mkd' : '') + '" data-tip="trait:' + t + '"><span class="hx">' + icon(T.icon) + '</span><div><b><span>' + (marked('t', t) ? icon('mark', 'currentColor', 11) + ' ' : '') + T.name + '</span><span>' + n + '</span></b><small>' + T.steps.map((s, i) => (i === k ? '<i>' + s + '</i>' : s)).join(' / ') + '</small></div></div>';
    }).join('');
  }
  function renderTraits() {
    $('#tabT').className = st.tab === 'T' ? 'on' : ''; $('#tabD').className = st.tab === 'D' ? 'on' : ''; $('#traits').hidden = st.tab !== 'T'; $('#damage').hidden = st.tab !== 'D';
    $('#traits').innerHTML = (st.scout > 0 ? '<p style="padding:4px;color:var(--gold)">Späht: ' + shown().name + '</p>' : '') + (traitRows(shown()) || '<p style="padding:8px;color:var(--dim)">Stelle Einheiten auf. Gleiche Herkunft oder Klasse schaltet hier Boni frei.</p>');
  }
  function renderDamage() {
    const S = F ? F.S : st.lastS; if (!S) { $('#damage').innerHTML = '<p style="padding:8px;color:var(--dim)">Hier siehst du nach dem ersten Kampf, wer wie viel beigetragen hat.</p>'; return; }
    const L = S.units.filter((u) => u.team === st.dmgTeam && !u.token).sort((a, b) => b.sDmg - a.sDmg), mx = Math.max(1, ...L.map((u) => Math.max(u.sDmg, u.sTank, u.sHeal)));
    const n = (v) => Math.round(v).toLocaleString('de-DE');
    const html = '<div class="sw"><button data-act="dt0" class="' + (st.dmgTeam ? '' : 'on') + '">Dein Team</button><button data-act="dt1" class="' + (st.dmgTeam ? 'on' : '') + '">Gegner</button></div>' + L.map((u) => '<div class="dm" title="Schaden ' + n(u.sDmg) + ', eingesteckt ' + n(u.sTank) + ', geheilt ' + n(u.sHeal) + '" style="' + (u.alive ? '' : 'opacity:.6') + '"><canvas data-p="' + u.id + ':34:34"></canvas><div>' + UNITS[u.id].name + ' <b style="float:right">' + n(u.sDmg) + '</b><div class="bar"><i style="width:' + (u.sDmg / mx) * 100 + '%;background:#ff9a5a"></i></div><div class="bar" style="height:4px;margin-top:2px"><i style="width:' + (u.sTank / mx) * 100 + '%;background:#8fa6b8"></i></div>' + (u.sHeal > 20 ? '<div class="bar" style="height:4px;margin-top:2px"><i style="width:' + (u.sHeal / mx) * 100 + '%;background:#7df0a0"></i></div>' : '') + '</div></div>').join('') + '<p style="color:var(--dim);font-size:max(var(--m,0px),calc(12px*var(--k,1)));padding:2px">Orange: Schaden. Grau: eingesteckt. Grün: Heilung und Schilde.</p>';
    if (html !== st.dHtml) { st.dHtml = html; $('#damage').innerHTML = html; portraits($('#damage')); }
  }
  function renderPlayers() {
    const o = K.opponent(G, 0), L = G.players.slice().sort((a, b) => (a.place || 0) - (b.place || 0) || b.hp - a.hp);
    $('#players').innerHTML = L.map((p) => '<button class="pl' + (p.i === 0 ? ' me' : '') + (o && o.p === p && !p.place ? ' opp' : '') + (st.scout === p.i ? ' scout' : '') + (p.hp <= 0 ? ' out' : '') + '" data-scout="' + p.i + '" data-tip="player:' + p.i + '">' + av(p.cmd) + '<span><b>' + p.name + '</b><small>Stufe ' + p.lvl + (Math.abs(p.streak) > 1 ? ' <span class="stk' + (p.streak < 0 ? ' c' : '') + '">' + icon(p.streak > 0 ? 'flame' : 'flake', 'currentColor', 11) + Math.abs(p.streak) + '</span>' : '') + '</small><span class="hb" style="display:block"><i style="width:' + Math.max(0, p.hp) + '%;background:' + (p.hp > 50 ? 'var(--green)' : p.hp > 25 ? 'var(--gold)' : 'var(--red)') + '"></i></span></span><span class="hpn">' + (p.hp > 0 ? p.hp : p.place + '.') + '</span></button>').join('');
  }
  function renderItems() {
    const h = st.held >= 0 ? me.items[st.held] : st.drag && st.drag.item != null ? me.items[st.drag.item] : null;
    $('#items').innerHTML = me.items.map((id, i) => '<button data-item="' + i + '" data-tip="item:' + id + '" class="' + (i === st.held ? 'held' : h && ITEMS[h].comp && ITEMS[id].comp && (st.held !== i) ? 'can' : '') + '" aria-label="' + ITEMS[id].name + '">' + Art.item(id, 34) + '</button>').join('') || '<span style="color:var(--dim);font-size:max(var(--m,0px),calc(13px*var(--k,1)))">Noch leer. Wildnis-Runden bringen Bauteile. Zwei Bauteile ergeben einen Gegenstand.</span>';
  }
  function renderEcon() {
    const need = K.need(me), P = plan(), I = K.incomeParts(G, me, G.r + 1), inc = I.base + I.int + I.streak + I.extra, od = K.ODDS[me.lvl], rc = K.rollCost(G, me);
    $('#econ').innerHTML = '<button class="btn ladenbtn" data-act="laden">' + (st.scout > 0 ? 'Zurück' : st.zu ? 'Laden ▾' : 'Laden ▴') + '</button><span class="lv" data-tip="level">Stufe ' + me.lvl + '<span><span class="xpb" style="display:block"><i style="width:' + (need ? (me.xp / need) * 100 : 100) + '%"></i></span></span><small>' + (need ? me.xp + '/' + need : 'max.') + '</small></span>'
      + '<button class="btn" data-act="xp" ' + (P && me.gold >= 4 && need ? '' : 'disabled') + '>' + icon('up', 'var(--blue)', 15) + '4 EP für 4 <kbd>F</kbd></button>'
      + '<span class="odds" data-tip="odds">' + od.map((x, i) => '<span style="color:' + AB.COST_COL[i + 1] + '">' + x + '%</span>').join('') + '</span>'
      + '<span class="gold" data-tip="gold">' + icon('coin', 'currentColor', 21) + me.gold + '<small>nächste Runde +' + inc + '</small></span>'
      + '<button class="btn" data-act="lock" ' + (P ? '' : 'disabled') + ' title="Laden für die nächste Runde behalten">' + icon(me.lock ? 'lock' : 'unlock', me.lock ? 'var(--gold)' : 'currentColor', 15) + (me.lock ? 'Gesperrt' : 'Sperren') + ' <kbd>L</kbd></button>'
      + '<button class="btn" data-act="roll" ' + (P && me.gold >= rc ? '' : 'disabled') + '>' + icon('roll', 'var(--gold)', 15) + 'Neu für ' + rc + ' <kbd>D</kbd></button>';
  }
  function renderShop() {
    const P = plan();
    $('#shop').innerHTML = me.shop.map((s, i) => {
      if (!s) return '<div class="empty"></div>';
      const d = UNITS[s.id], hit = hits(d), own = me.units.filter((u) => u.id === s.id && u.star === 1).length, any = me.units.some((u) => u.id === s.id), nx = own < 2 ? 1 : me.units.filter((u) => u.id === s.id && u.star === 2).length > 1 ? 3 : 2;
      return '<button class="card' + (own >= 2 ? ' up' : any ? ' own' : '') + (me.gold < s.cost ? ' poor' : '') + (hit.length ? ' merk' : '') + (hit[0] === 'u' ? ' mu' : '') + '" style="--c:' + AB.COST_COL[d.cost] + '" data-buy="' + i + '" data-tip="unit:' + s.id + ':1" ' + (P ? '' : 'disabled') + '><span><canvas data-p="' + s.id + ':190:104:' + nx + ':2"></canvas>' + (nx > 1 ? '<span class="nx">wird ' + '★'.repeat(nx) + '</span>' : '') + (hit.length ? '<span class="mf' + (hit[0] === 'u' ? '' : ' nt') + '">' + icon('mark', 'currentColor', 12) + '<span>Gemerkt</span></span>' : '') + '<span class="tx"><span class="tl">' + d.traits.map((t) => '<span' + (hit.includes(t) ? ' class="ht"' : '') + '>' + icon(TRAITS[t].icon, hit.includes(t) ? 'currentColor' : TRAITS[t].col, 13) + ' ' + TRAITS[t].name + '</span>').join('') + '</span><span class="nm"><span>' + d.name + '</span><span class="co">' + icon('coin', 'currentColor', 12) + ' ' + s.cost + '</span></span></span><kbd class="kn">' + (i + 1) + '</kbd></span></button>';
    }).join('');
    portraits($('#shop'));
  }
  function renderCmd() {
    const c = CMDS[me.cmd];
    $('#cmd').innerHTML = '<div class="cn" data-tip="cmd:' + me.cmd + '">' + av(me.cmd) + '<span><b>' + c.name + '</b><small>' + c.title + '</small></span></div><button class="btn" data-act="cmd" data-tip="cmd:' + me.cmd + '" ' + (plan() && !me.cd && !K.flag(G, me, 'mute') ? '' : 'disabled') + '>' + c.act + (me.cd ? ' (' + me.cd + ' R.)' : '') + ' <kbd>C</kbd></button><div class="augs">' + me.augs.map((a) => '<span class="aug q' + AUGS[a].tier + '" data-tip="aug:' + a + '">' + icon(AUGS[a].icon, 'currentColor', 19) + '</span>').join('') + '</div>';
  }
  function renderGo() {
    const b = $('#go'); if (!plan()) { b.innerHTML = ''; b.className = ''; return; }
    b.className = 'btn pri'; b.innerHTML = (mob() ? 'Kampf!' : 'Kampf beginnen') + ' <kbd>Leertaste</kbd>';
  }

  /* ═════════ Tooltips ═════════ */
  const line = (a, b) => '<span><i>' + a + '</i>' + b + '</span>';
  function unitTip(d, star, u, S) {
    const m = [0, 1, 1.8, 3.24][star], a = [0, 1, 1.5, 2.25][star], f = S && u;
    const hp = f ? Math.round(u.hp) + ' / ' + Math.round(u.hpMax) : Math.round(d.hp * m), ad = f ? Math.round(S.ad(u)) : Math.round(d.ad * a);
    const items = f ? (u.borrowed ? u.inst.items.concat(u.borrowed) : u.inst.items) : u ? u.items : [], tr = u && !f ? AB.unitTraits(u) : f ? AB.unitTraits(u.inst) : d.traits;
    return '<div class="hd"><canvas data-p="' + d.id + ':54:54:' + (d.pve ? 1 : star) + '"></canvas><div><h3>' + d.name + (d.pve ? '' : ' <span style="color:' + AB.STAR_COL[star] + '">' + '★'.repeat(star) + '</span>') + '</h3><div class="tg">' + (tr || []).map((t) => '<span>' + icon(TRAITS[t].icon, TRAITS[t].col, 13) + ' ' + TRAITS[t].name + '</span>').join('') + '</div><span class="d">' + AB.ROLE[d.role].n + (d.cost ? ', ' + d.cost + ' Gold' : '') + '</span></div></div>'
      + '<div class="st">' + line('Leben', hp) + line('Angriff', ad) + line('Tempo', (f ? S.speed(u) : d.as).toFixed(2).replace('.', ',')) + line('Reichweite', f ? u.rng : d.rng) + line('Rüstung', Math.round(f ? u.arm : d.arm)) + line('Magieres.', Math.round(f ? u.mr : d.mr)) + (f ? line('Fähigkeitsst.', Math.round(u.ap)) + line('Krit', pct(u.crit)) : '') + '</div>'
      + (d.abil ? '<p><b>' + d.abil + '</b>' + (d.m1 ? ' <span style="color:var(--blue)">' + (f ? Math.round(u.mana) + '/' + u.m1 : d.m0 + '/' + d.m1) + ' Mana</span>' : '') + '<br>' + AB.unitText(d) + '</p>' : '')
      + (!d.pve && d.cost ? '<div class="forms">' + [1, 2, 3].map((n) => '<span class="' + (n === star ? 'on' : '') + '"><canvas data-p="' + d.id + ':90:84:' + n + ':1"></canvas>' + '★'.repeat(n) + '</span>').join('') + '</div>' : '')
      + (items.length ? '<p>' + items.map((i) => Art.item(i, 22) + ' <b>' + ITEMS[i].name + '</b><br><span class="d">' + ITEMS[i].desc + '</span>').join('<br>') + '</p>' : '')
      + (u && u.perm ? '<p class="d">Dauerhaft: ' + Object.entries(u.perm).map(([k, v]) => ({ hp: '+' + v + ' Leben', adP: '+' + pct(v) + ' Angriff', ap: '+' + v + ' Fähigkeitsstärke' }[k])).join(', ') + '</p>' : '')
      + (u && !f && u.u && me.units.includes(u) && !coarse ? '<p class="d"><kbd>E</kbd> verkaufen für ' + K.sellPrice(G, me, u) + ' Gold &nbsp; <kbd>W</kbd> Bank/Feld</p>' : '') + (!d.pve && d.cost ? markTip('u', d.id) : '');
  }
  const TIPS = {
    unit: (id, s) => unitTip(UNITS[id], +s || 1),
    trait: (t) => {
      const T = TRAITS[t], p = G ? shown() : null, n = p ? AB.countTraits(K.board(p), p.bonus)[t] || 0 : 0, k = AB.traitTier(t, n), have = p ? new Set(p.units.map((u) => u.id)) : new Set();
      return '<h3>' + icon(T.icon, T.col, 19) + T.name + '</h3><span class="d">' + T.kind + '</span><p>' + T.desc + '</p>' + T.tiers.map((x, i) => '<div class="tier' + (i === k ? ' on' : '') + '"><i>' + T.steps[i] + '</i><span>' + x + '</span></div>').join('') + '<div class="fc">' + AB.SHOP_UNITS.filter((u) => u.traits.includes(t)).sort((a, b) => a.cost - b.cost).map((u) => '<canvas class="' + (have.has(u.id) || !G ? 'on' : '') + '" style="--c:' + AB.COST_COL[u.cost] + '" data-p="' + u.id + ':34:34"></canvas>').join('') + '</div>' + markTip('t', t);
    },
    item: (id, bare) => {
      const i = ITEMS[id]; let h = '<h3>' + Art.item(id, 30) + i.name + '</h3>' + (i.art ? '<span class="d">Legendäres Artefakt</span>' : '') + '<p>' + i.desc + '</p>';
      const s = i.st || {}, N = { hp: 'Leben', arm: 'Rüstung', mr: 'Magieresistenz', ap: 'Fähigkeitsstärke', mana: 'Startmana' }, Q = { adP: 'Angriff', asP: 'Tempo', crit: 'Krit', vamp: 'Lebensraub', dr: 'weniger Schaden', amp: 'Schaden' };
      if (!i.comp && !i.tool) h += '<p class="d">' + Object.keys(s).map((k) => (N[k] ? '+' + s[k] + ' ' + N[k] : Q[k] ? '+' + pct(s[k]) + ' ' + Q[k] : '')).filter(Boolean).join(', ') + '</p>';
      if (i.from && bare !== 1) h += '<p>' + i.from.map((c) => Art.item(c, 22)).join(' + ') + '</p>';
      if (i.comp) h += '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:max(var(--m,0px),calc(12px*var(--k,1)))">' + [...AB.COMPS, 'ks'].map((c) => '<span>' + Art.item(c, 18) + ' ' + ITEMS[AB.combine(id, c)].name.replace('Emblem: ', 'Emblem ') + '</span>').join('') + '</div>';
      return h;
    },
    aug: (a) => '<h3>' + icon(AUGS[a].icon, 'currentColor', 18) + AUGS[a].name + '</h3><span class="d">' + ['', 'Silber', 'Gold', 'Prisma'][AUGS[a].tier] + '-Segen</span><p>' + AUGS[a].desc + '</p>',
    cmd: (c) => '<h3>' + CMDS[c].name + '</h3><span class="d">' + CMDS[c].title + '</span><p><b>Dauerhaft:</b> ' + CMDS[c].pas + '</p><p><b>' + CMDS[c].act + ':</b> ' + CMDS[c].desc + ' <span class="d">Abklingzeit ' + CMDS[c].cd + ' Runden.</span></p>' + (G && me && me.cmd === c && K.mods(me).some(([x]) => x.name) ? '<p><b>Talente und Relikt:</b> ' + K.mods(me).filter(([x]) => x.name).map(([x, r]) => x.name + (r > 1 ? ' ' + r : '')).join(', ') + '</p>' : '') + (G && me && me.cmd === c && me.gear ? '<p><b>Ausrüstung:</b> ' + me.gear.map((g) => '<span style="color:' + AB.Gear.Q[g.q].col + '">' + AB.Gear.name(g) + '</span>').join(', ') + '</p>' : ''),
    player: (i) => { const p = G.players[i]; return '<h3>' + p.name + '</h3><span class="d">' + CMDS[p.cmd].name + ', ' + CMDS[p.cmd].title + '</span><p>' + (K.topTraits(p).filter((t) => AB.traitTier(t, AB.countTraits(K.board(p), p.bonus)[t] || 0) >= 0).slice(0, 5).map((t) => icon(TRAITS[t].icon, TRAITS[t].col, 14) + ' ' + TRAITS[t].name).join('<br>') || 'Noch keine Synergien') + '</p><p class="d">' + p.gold + ' Gold. ' + (p.augs.length ? 'Segen: ' + p.augs.map((a) => AUGS[a].name).join(', ') + '. ' : '') + (p.i ? 'Klicken, um das Feld zu sehen.' : '') + '</p>'; },
    round: (i) => { const q = K.round(+i); return '<h3>Runde ' + K.label(+i) + '</h3><p>' + (q.type === 'pve' ? 'Wildnis: ' + AB.PVE[q.key].name + '. Siege bringen Beute.' : 'Kampf gegen einen Mitspieler.') + (q.aug ? ' Davor wählst du einen Segen.' : q.ev ? ' Davor wartet ein Schicksalsereignis.' : '') + '</p>'; },
    odds: () => '<h3>Ladenchancen auf Stufe ' + me.lvl + '</h3>' + K.ODDS[me.lvl].map((x, i) => '<div class="tier on"><i style="color:' + AB.COST_COL[i + 1] + '">' + (i + 1) + '</i><span>' + x + ' % für Einheiten mit ' + (i + 1) + ' Kosten</span></div>').join('') + '<p class="d">Einheiten kommen aus einem gemeinsamen Vorrat. Was andere sammeln, fehlt dir.</p>',
    gold: () => { const I = K.incomeParts(G, me, G.r + 1); return '<h3>Einkommen nächste Runde</h3><div class="st" style="grid-template-columns:1fr">' + line('Grundeinkommen', '+' + I.base) + line('Zinsen (1 je 10 Gold)', '+' + I.int) + line('Serie', '+' + I.streak) + (I.extra ? line('Boni', '+' + I.extra) : '') + '</div><p class="d">Gewonnene Kämpfe gegen Mitspieler bringen 1 weiteres Gold. Sieg- und Niederlagenserien zahlen sich beide aus.</p>'; },
    level: () => '<h3>Stufe ' + me.lvl + '</h3><p>Du darfst ' + K.slots(G, me) + ' Einheiten aufstellen, ' + K.board(me).length + ' stehen auf dem Feld. Jede Runde bringt 2 Erfahrung.</p>',
  };
  /* Vorschau: Was entsteht, wenn man das hier darauf fallen lässt? */
  const mixRow = (a, b, n) => '<div class="mix">' + Art.item(a, 38) + '<i>+</i>' + Art.item(b, 38) + '<i>=</i><span class="out">' + Art.item(n, 58) + '</span></div>';
  const plain = (id, t) => '<h3>' + Art.item(id, 30) + ITEMS[id].name + '</h3><p>' + t + '</p>';
  const mixTip = (a, b) => {
    const A = ITEMS[a], B = ITEMS[b]; if (A.comp && B.comp) { const n = AB.combine(a, b); return '<span class="d">Daraus wird</span>' + mixRow(a, b, n) + TIPS.item(n, 1); }
    const x = A.comp ? B : A; return plain(x.id, x.art ? 'Artefakte sind schon vollendet. Sie lassen sich nicht weiter verbinden, nur anlegen.' : x.tool ? 'Dieses Werkzeug wirkt auf Einheiten, nicht auf Gegenstände.' : 'Dieser Gegenstand ist schon fertig. Nur zwei Bauteile lassen sich verbinden.');
  };
  const mixUnit = (id, u) => {
    const i = ITEMS[id], n = UNITS[u.id].name, j = u.items.findIndex((x) => ITEMS[x].comp), own = AB.unitTraits(u);
    if (id === 'loeser') return plain(id, u.items.length ? n + ' legt alles ab. Zurück ins Lager:<br>' + u.items.map((x) => Art.item(x, 30)).join(' ') : n + ' trägt nichts, was sich lösen ließe.');
    if (id === 'amboss') { const L = u.items.filter((x) => AB.CRAFTED.includes(x)); return plain(id, L.length ? 'Diese Gegenstände von ' + n + ' werden zu zufälligen anderen:<br>' + L.map((x) => Art.item(x, 30)).join(' ') : n + ' trägt keinen fertigen Gegenstand.'); }
    if (id === 'abbild') return plain(id, K.canEquip(u, id) ? 'Du erhältst eine Kopie: <b>' + n + '</b> mit 1 Stern.' : 'Die Kugel wirkt nur bei Einheiten mit höchstens 3 Kosten.');
    if (i.comp && j >= 0) { const r = AB.combine(u.items[j], id); return '<span class="d">' + n + ' trägt danach</span>' + mixRow(u.items[j], id, r) + (K.canEquip(u, id) ? '' : '<p style="color:#ff8a78">Geht nicht: ' + n + ' gehört schon zu ' + TRAITS[ITEMS[r].trait].name + '.</p>') + TIPS.item(r, 1); }
    if (!K.canEquip(u, id)) return plain(id, i.trait && own.includes(i.trait) ? n + ' gehört schon zu ' + TRAITS[i.trait].name + '.' : n + ' trägt schon drei Gegenstände.');
    return '<span class="d">' + n + ' legt an</span>' + (i.comp ? plain(id, i.desc + '<br><span class="d">Ein zweites Bauteil macht daraus einen fertigen Gegenstand.</span>') : TIPS.item(id, 1));
  };
  /* Beim Ziehen: Ziel unter dem Zeiger suchen, hervorheben und Ergebnis zeigen */
  function preview(e, id, idx, u) {
    const b = e.target.closest && e.target.closest('[data-item]'), t = b && +b.dataset.item !== idx ? +b.dataset.item : -1, key = t >= 0 ? 'i' + t : u ? 'u' + u.u : null;
    document.querySelectorAll('#items .aim').forEach((x) => x !== b && x.classList.remove('aim'));
    if (!key) { if (st.mix) { st.mix = null; hideTip(); } return; }
    if (t >= 0) b.classList.toggle('aim', !!(ITEMS[id].comp && ITEMS[me.items[t]].comp));
    if (st.mix !== key) { st.mix = key; Au.play('click'); } showTip(t >= 0 ? mixTip(id, me.items[t]) : mixUnit(id, u), e.clientX + 16, e.clientY + 10);
  }
  let tipKey = null, tipEl = null;
  function showTip(html, px, py) {
    const t = $('#tip'); t.innerHTML = html; t.hidden = false; portraits(t);
    if (mob()) { t.style.zoom = 1; const z = Math.max(0.62, Math.min(1, (innerHeight - 14) / t.offsetHeight)); t.style.zoom = z; t.style.top = 6 / z + 'px'; t.style.left = (px < innerWidth / 2 ? innerWidth - t.offsetWidth * z - 8 : 8) / z + 'px'; return; }
    const w = t.offsetWidth, h = t.offsetHeight; let a = px + 18, b = py + 14; if (a + w > innerWidth - 8) a = px - w - 18; if (b + h > innerHeight - 8) b = Math.max(8, innerHeight - h - 8);
    t.style.left = Math.max(8, a) + 'px'; t.style.top = b + 'px';
  }
  const hideTip = () => { $('#tip').hidden = true; tipKey = tipEl = null; };
  function refreshTip() { if (tipEl && !document.contains(tipEl)) hideTip(); }
  document.addEventListener('mouseover', (e) => {
    if (touchy) return;
    const el = e.target.closest && e.target.closest('[data-tip]'); if (!el) { if (tipEl) hideTip(); return; }
    if (el === tipEl || (st && st.drag)) return; if (st && st.held >= 0 && el.dataset.item != null && +el.dataset.item !== st.held) { tipEl = el; return showTip(mixTip(me.items[st.held], me.items[+el.dataset.item]), e.clientX, e.clientY); } const [k, a, b] = el.dataset.tip.split(':'); tipEl = el; showTip(TIPS[k](a, b), e.clientX, e.clientY);
  });

  /* ═════════ Leinwand: Zeichnen und Zeitablauf ═════════ */
  const arena = () => AB.ARENAS.find((a) => a.id === (G ? G.arena : setup.arena)) || AB.ARENAS[0];
  let lastT = 0;
  function frame(t) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (t - lastT) / 1000 || 0); lastT = t;
    if (st && G && st.sel !== selShown) renderSel();
    const busy = paintNext(); if (!G) return menuFrame(dt);
    if (!busy && !F) { const o = K.opponent(G, 0), q = K.round(G.r); const E = q.type === 'pve' ? AB.PVE[q.key].team : o ? K.board(o.p) : []; if (!Art.warm(me.units) && !Art.warm(E)) AB.Fx.warm(me.units.concat(E).map((u) => u.id)); }
    V.calm = M.set.calm; V.lerp = 0;
    if (F && !st.paused && !st.modal) {
      const S = F.S;
      if (!S.over) {
        st.acc += dt * st.speed; let n = 0; while (st.acc >= AB.Battle.DT && n++ < 14 && !S.over) { S.step(); st.acc -= AB.Battle.DT; }
        V.lerp = Math.min(st.acc, AB.Battle.DT); V.consume(S, Au.play);
        if ((st.hud -= dt) <= 0) { st.hud = 0.3; if (st.tab === 'D') renderDamage(); if (st.hoverF && !$('#tip').hidden) unitHover(); }
        if (S.over) st.wait = 0.8;
      } else if ((st.wait -= dt * Math.max(1, st.speed * 0.7)) <= 0) st.res ? advance() : finish();
    }
    V.fxSpeed = F ? Math.max(1, st.speed * 0.8) : 1;
    const R = K.round(G.r), P = shown(); let foe = null;
    if (!F) { if (st.scout > 0) foe = K.board(P); else if (R.type === 'pve') foe = AB.PVE[R.key].team.map((m, i) => ({ ...m, u: -1 - i, items: [] })); }
    V.draw({ arena: arena(), battle: F ? F.S : null, mine: F ? K.bench(me) : me.units, foe, drag: st.drag && st.drag.on && st.drag.u ? st.drag : null, sel: st.sel, hoverCell: !F ? st.hoverCell : -1, hoverBench: st.hoverBench, cursor: st.cursor, hiUid: st.hi && V.time < st.hi.t ? st.hi.u : 0, marks: marks() }, F && st.paused ? 0 : dt);
  }
  function marks() { if (F || !(st.sel || (st.drag && st.drag.on && st.drag.u))) return []; const L = []; for (let i = 28; i < 56; i++) if (!K.at(me, i % 7, Math.floor(i / 7) - 4)) L.push([i, '#ffe9a8', 0.13]); return L; }

  /* ═════════ Spielablauf ═════════ */
  /* Eine angefangene Partie geht nicht verloren, wenn eine neue beginnt */
  function keep() { const s = store.get('save', null); if (s && s.r > 0) store.set('prev', { t: Date.now(), g: s }); }
  function begin(o) { keep(); store.del('save'); G = K.create(Object.assign({ name: 'Sam' }, o)); G.log = {}; enter(); }
  function enter() {
    me = K.me(G); G.log = G.log || {}; if (G.pool.sam == null) G.pool.sam = K.POOL[3]; AB.SHOP_UNITS.forEach((d) => { if (G.pool[d.id] == null) G.pool[d.id] = K.POOL[d.cost]; }); F = null; st = fresh(); $('#menu').hidden = true; $('#game').hidden = false; closeModal(); AB.Dorf.aus(); $('#sich').hidden = true; V.reset(); V.resize(); Au.mood(0);
    render(); save(); pending(); hint(); $('#board').focus({ preventScroll: true });
  }
  function toMenu() { G = null; F = null; me = null; st = null; closeModal(); hideTip(); $('#game').hidden = true; $('#menu').hidden = false; $('#banner').className = ''; Au.mood(0); renderMenu(); if (AB.Dorf.auf()) AB.Dorf.heim(); erinnern(); }
  function pending() { if (G.offer) augModal(); else if (G.event && !G.evDone) eventModal(); }
  function fight() {
    if (!plan() || st.modal) return; if (G.offer || (G.event && !G.evDone)) return pending();
    if (!me.units.length) return no('Kaufe zuerst eine Einheit im Laden.');
    const n = K.autofill(G, me); if (n) toast(n === 1 ? 'Eine Einheit rückt von der Bank nach.' : n + ' Einheiten rücken von der Bank nach.');
    st.sel = null; st.held = -1; st.scout = -1; st.drag = null; st.cursor = null; st.hoverCell = -1; hideTip();
    K.board(me).forEach((u) => (M.seen[u.id] = 1));
    save(); V.reset(); F = K.startCombat(G, true); st.acc = 0; st.res = null; st.tab = 'D'; st.dmgTeam = 0; Au.play('start'); Au.mood(1); $('#hint').className = ''; render();
  }
  function finish() {
    const r = K.endCombat(G), m = r.mine; if (!M.esse) { M.esse = 1; saveMeta(); } st.res = r; st.lastS = F.S; G.log[G.r] = m.won ? 1 : 0; Au.play(m.won ? 'win' : 'lose');
    let h = '<h2 class="' + (m.won ? 'w' : 'l') + '">' + (m.won ? 'Sieg' : m.draw ? 'Unentschieden' : 'Niederlage') + '</h2><p>' + [m.dmg ? '−' + m.dmg + ' Leben' : '', m.gold ? '+' + m.gold + ' Gold' : '', m.loot && m.loot.gold ? '+' + m.loot.gold + ' Gold Beute' : '', m.loot && m.loot.fund ? 'Zusatzfund durch Dein Dorf' : ''].filter(Boolean).join(', ') + '</p>';
    if (m.loot && (m.loot.items.length || m.loot.units.length)) h += '<div class="loot">' + m.loot.items.map((i) => Art.item(i, 38)).join('') + m.loot.units.map((u) => '<canvas data-p="' + u + ':38:38"></canvas>').join('') + '</div>';
    const D = r.dead.filter((i) => i).map((i) => G.players[i].name); if (D.length) h += '<p style="color:var(--dim);margin-top:6px">Ausgeschieden: ' + D.join(', ') + '</p>';
    $('#banner').innerHTML = '<div>' + h + '</div>'; portraits($('#banner')); $('#banner').className = 'on'; st.wait = m.loot ? 2.8 : 1.9; render();
  }
  function advance() {
    $('#banner').className = ''; F = null; Au.mood(0);
    if (st.res.over) return gameOver();
    st.res = null; const lv = me.lvl; G.evDone = false; K.nextRound(G); (me.notes || []).forEach((t) => toast(t)); me.notes = []; st.tab = 'T'; V.reset(); if (me.lvl > lv) { Au.play('level'); toast('Stufe ' + me.lvl + ' erreicht'); } mergeFx();
    render(); save(); pending(); hint();
  }
  function mergeFx(before) {
    if (me.merged) { const u = me.units.find((x) => x.u === me.merged); me.merged = 0; if (u) { Au.play(u.star === 3 ? 'star3' : 'star2'); toast(UNITS[u.id].name + ' hat jetzt ' + u.star + ' Sterne'); const p = u.b >= 0 ? V.benchPos(u.b) : V.cellPos(AB.toCell(0, u.c, u.r)); V.evolve(u, p[0], p[1]); return true; } }
    return false;
  }

  /* ── Aktionen ── */
  const act = (f) => { f(); if (G) { render(); save(); } };
  const buy = (i) => { if (!plan()) return; const s = me.shop[i]; if (!s) return; if (!K.buy(G, me, i)) return no(me.gold < s.cost ? 'Dafür reicht dein Gold nicht.' : 'Deine Bank ist voll.'); act(() => mergeFx() || Au.play('buy')); };
  const roll = () => { if (!plan()) return; if (!K.reroll(G, me)) return no('Dafür reicht dein Gold nicht.'); act(() => Au.play('roll')); };
  const xp = () => { if (!plan()) return; const l = me.lvl; if (!K.buyXp(G, me)) return no(me.lvl >= K.MAXLVL ? 'Du hast die höchste Stufe erreicht.' : 'Dafür reicht dein Gold nicht.'); act(() => Au.play(me.lvl > l ? 'level' : 'click')); };
  const lock = () => { if (plan()) act(() => { me.lock = !me.lock; Au.play('click'); }); };
  const sell = (u) => { if (!plan() || !u || !me.units.includes(u)) return; act(() => { K.sell(G, me, u); Au.play('sell'); if (st.sel === u) st.sel = null; st.hoverU = null; hideTip(); }); };
  const cmd = () => { if (!plan()) return; if (me.cd) return no('Noch ' + me.cd + ' Runden Abklingzeit.'); const l = me.lvl; if (!K.useCmd(G, me)) return no('Das geht gerade nicht.'); act(() => { mergeFx(); Au.play(me.lvl > l ? 'level' : 'magic'); toast(CMDS[me.cmd].act + ' eingesetzt'); }); };
  const moveTo = (u, to) => { if (!K.move(G, me, u, to)) { no('Du darfst nur ' + K.slots(G, me) + ' Einheiten aufstellen. Steige eine Stufe auf.'); render(); return false; } act(() => Au.play('drop')); return true; };
  const swap = (u) => { if (!plan() || !u || !me.units.includes(u)) return; if (u.b < 0) { const b = K.freeBench(me); if (b < 0) return no('Deine Bank ist voll.'); moveTo(u, { b }); } else { const h = K.freeHex(me, UNITS[u.id].rng > 1 ? [3, 2, 1, 0] : [0, 1, 2, 3]); if (h) moveTo(u, h); } hideTip(); };
  const equip = (idx, u) => {
    if (!plan() || !u) return false; const id = me.items[idx]; if (!id) return false;
    if (!K.canEquip(u, id)) { no(ITEMS[id].trait ? 'Diese Einheit gehört schon dazu.' : ITEMS[id].tool ? 'Das wirkt bei dieser Einheit nicht.' : 'Hier passt der Gegenstand nicht. Drei sind das Limit.'); return false; }
    const n = u.items.length, had = u.items.slice(); K.equip(G, me, idx, u); st.held = -1;
    act(() => { mergeFx(); const forged = u.items.find((x, i) => x !== had[i] && !ITEMS[x].comp && ITEMS[id].comp); if (forged) { Au.play('forge'); toast('Geschmiedet: ' + ITEMS[forged].name); } else Au.play('item'); }); return n !== null;
  };
  const speed = (d) => { const L = [1, 2, 4], i = AB.clamp(L.indexOf(st.speed) + d, 0, 2); st.speed = d === 0 ? L[(L.indexOf(st.speed) + 1) % 3] : L[i]; M.set.speed = st.speed; saveMeta(); renderTop(); };
  const pause = () => { st.paused = !st.paused; renderTop(); };
  const mute = () => { const on = M.set.sfx || M.set.music; if (on) { M.set.old = [M.set.sfx, M.set.music]; M.set.sfx = M.set.music = 0; } else [M.set.sfx, M.set.music] = M.set.old || [0.5, 0.25]; audio(); saveMeta(); if (G) renderTop(); };
  const audio = () => { Au.sfx = M.set.sfx; Au.music = M.set.music; Au.set(); };
  const arrange = () => { if (plan() && me.units.length) act(() => { AB.AI.arrange(G, me); Au.play('drop'); toast('Aufstellung vorgeschlagen'); }); };
  const ACT = { laden: () => { st.zu = st.scout > 0 ? false : !st.zu; st.scout = -1; render(); }, xp, roll, lock, cmd, speed: () => speed(0), pause, mute, codex: () => codex(), help: () => help(), menu: () => settings(), saves: () => saves(), dt0: () => { st.dmgTeam = 0; renderDamage(); }, dt1: () => { st.dmgTeam = 1; renderDamage(); } };

  /* ═════════ Maus ═════════ */
  document.addEventListener('pointerdown', () => Au.init(), { capture: true });
  /* Finger: lange drücken zeigt Infos, kurz tippen auf reine Anzeigen ebenso */
  let lp = 0, lpOn = false, lx = 0, ly = 0;
  const tipOf = (el) => { const [k, a, b] = el.dataset.tip.split(':'); tipEl = el; showTip(TIPS[k](a, b), lx, ly); };
  const lpEnd = () => { clearTimeout(lp); lp = 0; };
  document.addEventListener('pointerdown', (e) => {
    touchy = e.pointerType === 'touch'; lpEnd(); lpOn = false; if (!touchy || (e.target.closest && e.target.closest('.mkb'))) return; hideTip(); lx = e.clientX; ly = e.clientY; const t = e.target;
    lp = setTimeout(() => {
      const el = t.closest && t.closest('[data-tip]'); if (!el && t !== board) return; if (st && st.drag && st.drag.on) return;
      if (st && st.drag) endDrag(); lpOn = true; if (navigator.vibrate) navigator.vibrate(12);
      if (el) tipOf(el); else if (G) { st.mx = lx; st.my = ly; unitHover(); st.hoverCell = st.hoverBench = -1; }
    }, 380);
  }, { capture: true });
  document.addEventListener('pointermove', (e) => { if (lp && Math.hypot(e.clientX - lx, e.clientY - ly) > 9) lpEnd(); }, { capture: true });
  ['pointerup', 'pointercancel'].forEach((n) => document.addEventListener(n, lpEnd, { capture: true }));
  document.addEventListener('contextmenu', (e) => { if (touchy) return e.preventDefault(); const el = e.target.closest && e.target.closest('[data-tip]'), m = el && markable(el.dataset.tip); if (m) { e.preventDefault(); mark(...m); } });
  $('#tip').addEventListener('click', (e) => { const b = e.target.closest('[data-mk]'); if (b) { mark(...b.dataset.mk.split(':')); hideTip(); } });
  $('#traits').addEventListener('click', (e) => { const el = !touchy && e.target.closest('[data-tip]'), m = el && markable(el.dataset.tip); if (m) mark(...m); });
  const markKey = () => { const m = st && st.hoverU ? ['u', st.hoverU.id] : tipEl && tipEl.isConnected ? markable(tipEl.dataset.tip) : null; if (m && m[1] && (m[0] === 't' || markable('unit:' + m[1]))) mark(...m); };
  document.addEventListener('click', (e) => {
    if (!touchy) return; if (lpOn) { lpOn = false; e.preventDefault(); e.stopPropagation(); return; }
    const el = e.target.closest && e.target.closest('[data-tip]'); if (el && !e.target.closest('button')) return tipOf(el);
    if (e.target === board && G && (F || (!st.sel && !unitAt(V.toLocal(e))))) { st.mx = e.clientX; st.my = e.clientY; unitHover(); st.hoverCell = st.hoverBench = -1; }
  }, { capture: true });
  $('#wahl').addEventListener('click', (e) => { const b = e.target.closest('button'), u = st && st.sel; if (!b || !u) return; if (b.dataset.w === 'info') { return showTip(unitTip(UNITS[u.id], u.star, u), 0, 0); } st.sel = null; if (b.dataset.w === 'sell') sell(u); else swap(u); renderSel(); });
  $('#game').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.buy != null) return buy(+b.dataset.buy); if (b.dataset.act) return ACT[b.dataset.act]();
    if (b.dataset.scout != null) return scout(+b.dataset.scout);
    if (b.id === 'go') return fight(); if (b.id === 'tabT' || b.id === 'tabD') { st.tab = b.id.slice(3); render(); }
  });
  const scout = (i) => { if (F) return; st.scout = i === 0 || st.scout === i || G.players[i].place ? -1 : i; Au.play('click'); render(); };
  const unitAt = (p) => { if (F) return null; const b = V.pickBench(p.x, p.y); if (b >= 0) return K.atBench(me, b) || null; let best = null, bd = 1e9; K.board(me).forEach((u) => { const q = V.cellPos(AB.toCell(0, u.c, u.r)), dx = Math.abs(q[0] - p.x), dy = p.y - (q[1] - 28); if (dx < (touchy ? 40 : 32) && Math.abs(dy) < 48) { const d = dx + Math.abs(dy) * 0.7; if (d < bd) { bd = d; best = u; } } }); return best; };
  const foeAt = (p) => { let r = null; const L = st.scout > 0 ? K.board(shown()) : K.round(G.r).type === 'pve' ? AB.PVE[K.round(G.r).key].team : []; L.forEach((u) => { const q = V.cellPos(AB.toCell(1, u.c, u.r)); if (Math.abs(q[0] - p.x) < 30 && Math.abs(p.y - q[1] + 26) < 46) r = u; }); return r; };
  const spot = (p) => { const b = V.pickBench(p.x, p.y); if (b >= 0) return { b }; const c = V.pickCell(p.x, p.y); return c >= 28 ? { c: c % 7, r: Math.floor(c / 7) - 4 } : null; };
  const board = $('#board');
  board.addEventListener('pointerdown', (e) => {
    if (!plan() || e.button) return; st.cursor = null; const p = V.toLocal(e), u = unitAt(p);
    if (st.held >= 0) { if (u) equip(st.held, u); else { st.held = -1; renderItems(); } return; }
    if (st.sel && u !== st.sel) { const s = spot(p), x = st.sel; st.sel = null; if (s) moveTo(x, s); return; }
    if (u) { st.drag = { u, x: p.x, y: p.y, sx: e.clientX, sy: e.clientY, on: false }; hideTip(); }
  });
  $('#items').addEventListener('pointerdown', (e) => { const b = e.target.closest('[data-item]'); if (!b || !plan() || e.button) return; e.preventDefault(); if (e.pointerType === 'touch') try { $('#items').setPointerCapture(e.pointerId); } catch (x) { /* der Finger ist schon weg */ } st.drag = { item: +b.dataset.item, sx: e.clientX, sy: e.clientY, on: false }; });
  $('#items').addEventListener('click', (e) => { if (e.detail === 0) { const b = e.target.closest('[data-item]'); if (b) pickItem(+b.dataset.item); } });
  function pickItem(i) { if (!plan()) return; if (st.held >= 0 && st.held !== i) { const n = K.combineBench(G, me, st.held, i); if (n) { st.held = -1; return act(() => { Au.play('forge'); toast('Geschmiedet: ' + ITEMS[n].name); }); } } st.held = st.held === i ? -1 : i; Au.play('pick'); renderItems(); }
  document.addEventListener('pointermove', (e) => {
    if (!G) return; st.mx = e.clientX; st.my = e.clientY; const d = st.drag;
    if (d) {
      if (!d.on && Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6) { d.on = true; Au.play('pick'); hideTip(); if (d.u) { st.sel = null; $('#game').classList.add('zieht'); const z = mob() ? $('#game') : $('#shop'); z.insertAdjacentHTML('beforeend', '<div id="sellzone">' + (mob() ? 'Verkaufen<br>+' + K.sellPrice(G, me, d.u) : 'Hier verkaufen: ' + K.sellPrice(G, me, d.u) + ' Gold') + '</div>'); $('#shop').style.position = 'relative'; } else { renderItems(); $('#ghost').innerHTML = Art.item(me.items[d.item], 40); $('#ghost').hidden = false; } }
      if (d.on) { const p = V.toLocal(e); if (d.u) { d.x = p.x; d.y = p.y; const s = spot(p); st.hoverCell = s && s.r != null ? AB.toCell(0, s.c, s.r) : -1; st.hoverBench = s && s.b != null ? s.b : -1; const z = $('#sellzone'); if (z) z.className = overShop(e) ? 'hot' : ''; } else { $('#ghost').style.left = e.clientX + 'px'; $('#ghost').style.top = e.clientY + 'px'; const u = unitAt(p); st.hi = u && K.canEquip(u, me.items[d.item]) ? { u: u.u, t: 1e9 } : null; { const t = under(e); preview({ target: t || HTML, clientX: e.clientX, clientY: e.clientY }, me.items[d.item], d.item, t === board ? u : null); }; } }
      return;
    }
    if (e.pointerType === 'touch') return;
    if (e.target !== board) { st.hoverCell = st.hoverBench = -1; st.hoverU = st.hoverF = null; return; }
    unitHover(e);
  });
  function unitHover() {
    const p = V.toLocal({ clientX: st.mx, clientY: st.my });
    if (F) { const u = V.pickFighter(F.S, p.x, p.y); st.hoverF = u; if (u) showTip(unitTip(u.d, u.star, u, F.S), st.mx, st.my); else hideTip(); return; }
    const u = unitAt(p), s = spot(p); st.hoverU = u; st.hoverCell = s && s.r != null ? AB.toCell(0, s.c, s.r) : -1; st.hoverBench = s && s.b != null ? s.b : -1;
    const f = !u && foeAt(p); if (u && st.held >= 0 && me.items[st.held]) showTip(mixUnit(me.items[st.held], u), st.mx, st.my); else if (u || f) { const x = u || f; showTip(unitTip(UNITS[x.id], x.star, x), st.mx, st.my); } else hideTip();
  }
  const overShop = (e) => { if (mob()) { const z = $('#sellzone'), r = z && z.getBoundingClientRect(); return !!r && e.clientX > r.left; } const b = $('#bottom').getBoundingClientRect(); return e.clientY > b.top + 4; };
  const endDrag = () => { $('#game').classList.remove('zieht'); if (touchy) st.hoverCell = st.hoverBench = -1; if (st.mix) { st.mix = null; hideTip(); } st.drag = null; st.hi = null; $('#ghost').hidden = true; const z = $('#sellzone'); if (z) z.remove(); };
  document.addEventListener('pointerup', (e) => {
    if (!G || !st.drag) return; const d = st.drag, p = V.toLocal(e), shop = d.on && d.u && overShop(e); endDrag(); const tg = under(e);
    if (!plan()) return render();
    if (!d.on) { if (d.u) { st.sel = st.sel === d.u ? null : d.u; Au.play('pick'); } else pickItem(d.item); return; }
    if (d.u) { if (shop) return sell(d.u); const s = tg === board && spot(p); if (s) moveTo(d.u, s); else render(); return; }
    const t = tg && tg.closest && tg.closest('[data-item]'); if (t) { const n = K.combineBench(G, me, d.item, +t.dataset.item); if (n) return act(() => { Au.play('forge'); toast('Geschmiedet: ' + ITEMS[n].name); }); return renderItems(); }
    const u = tg === board && unitAt(p); if (u) equip(d.item, u); renderItems();
  });
  document.addEventListener('pointercancel', () => { if (st && st.drag) { endDrag(); render(); } });
  board.addEventListener('contextmenu', (e) => { e.preventDefault(); if (plan() && !touchy) swap(unitAt(V.toLocal(e))); });
  addEventListener('resize', () => { setMob(); if (G) { V.resize(); render(); } });

  /* ═════════ Tastatur ═════════ */
  const curUnit = () => { const c = st.cursor; if (!c) return null; return c.cell >= 0 ? K.at(me, c.cell % 7, Math.floor(c.cell / 7) - 4) : K.atBench(me, c.bench); };
  function cursor(dx, dy) {
    if (!plan()) return; let c = st.cursor; if (!c) c = { cell: 31, bench: 0 };
    else if (c.cell >= 0) { let x = c.cell % 7, y = Math.floor(c.cell / 7) - 4; if (y + dy > 3) c = { cell: -1, bench: Math.round((x * 8) / 6) }; else { x = AB.clamp(x + dx, 0, 6); y = Math.max(0, y + dy); c = { cell: AB.toCell(0, x, y), bench: 0 }; } }
    else if (dy < 0) c = { cell: AB.toCell(0, Math.round((c.bench * 6) / 8), 3), bench: 0 }; else c = { cell: -1, bench: AB.clamp(c.bench + dx, 0, 8) };
    st.cursor = c; st.hoverCell = st.hoverBench = -1; const u = curUnit(); st.hoverU = u;
    if (u) { const held = st.held >= 0 && me.items[st.held], p = c.cell >= 0 ? V.cellPos(c.cell) : V.benchPos(c.bench), q = V.toPage(p[0] + 30, p[1] - 60); showTip(held ? mixUnit(held, u) : unitTip(UNITS[u.id], u.star, u), q.x, q.y); } else hideTip();
  }
  function enterKey() {
    if (!plan() || !st.cursor) return; const u = curUnit(), c = st.cursor;
    if (st.held >= 0) { if (u) equip(st.held, u); return; }
    if (st.sel) { const x = st.sel; st.sel = null; if (x !== u) moveTo(x, c.cell >= 0 ? { c: c.cell % 7, r: Math.floor(c.cell / 7) - 4 } : { b: c.bench }); } else if (u) { st.sel = u; Au.play('pick'); }
  }
  addEventListener('keydown', (e) => {
    Au.init(); if (e.ctrlKey || e.metaKey || e.altKey) return; const k = e.key.toLowerCase(), typing = /^(input|select|textarea)$/i.test(e.target.tagName);
    if (st && st.modal || (!G && !$('#modal').hidden)) {
      if (k === 'v' && !typing && $('#modal .cxw')) return markKey();
      if (k === 'escape' && !$('#modal').dataset.force) { e.preventDefault(); return closeModal(); }
      if (/^[1-5]$/.test(k)) { const b = $('#modal').querySelector('[data-n="' + k + '"]'); if (b && !b.disabled) { e.preventDefault(); b.click(); } }
      if ((k === 'd' || k === 'r') && $('#modal [data-re]')) $('#modal [data-re]').click();
      if ((k === ' ' || k === 'enter') && $('#modal [data-ok]') && e.target.tagName !== 'BUTTON') { e.preventDefault(); $('#modal [data-ok]').click(); }
      return;
    }
    if (!G && k === 'escape' && AB.Dorf.auf()) return AB.Dorf.esc();
    if (!G || typing) return;
    const go = { d: roll, r: roll, f: xp, l: lock, c: cmd, a: arrange, p: pause, m: mute, s: () => saves(), h: () => help(), k: () => codex(), escape: () => { if (st.sel || st.held >= 0 || st.cursor) { st.sel = null; st.held = -1; st.cursor = null; hideTip(); renderItems(); } else settings(); }, '+': () => speed(1), '-': () => speed(-1), e: () => sell(st.hoverU || st.sel), w: () => swap(st.hoverU || st.sel), enter: enterKey, arrowleft: () => cursor(-1, 0), arrowright: () => cursor(1, 0), arrowup: () => cursor(0, -1), arrowdown: () => cursor(0, 1),
      v: markKey,
      x: () => { st.tab = st.tab === 'T' ? 'D' : 'T'; render(); },
      q: () => { if (!plan() || !me.items.length) return; st.held = st.held + 1 >= me.items.length ? -1 : st.held + 1; Au.play('pick'); renderItems(); const b = $('#items .held'); if (b) { b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); showTip(TIPS.item(me.items[st.held]), r.right, r.top - 200); } else hideTip(); },
      tab: () => { if (F) return; const L = K.alive(G).map((p) => p.i), i = L.indexOf(Math.max(0, st.scout)); st.scout = L[(i + (e.shiftKey ? L.length - 1 : 1)) % L.length] || -1; render(); },
      ' ': () => { if (F) { if (st.res) st.wait = 0; else if (e.repeat) return; else pause(); } else fight(); } };
    if (/^[1-5]$/.test(k)) { e.preventDefault(); return buy(+k - 1); }
    if (k === 'enter' && e.target.tagName === 'BUTTON' && !st.cursor) return;
    if (go[k]) { e.preventDefault(); if (e.repeat && !k.startsWith('arrow') && k !== 'd') return; go[k](); }
  });

  /* ═════════ Fenster ═════════ */
  function modal(html, o) { o = o || {}; hideTip(); const m = $('#modal'); m.innerHTML = html; m.hidden = false; if (o.force) m.dataset.force = 1; else delete m.dataset.force; if (st) { st.modal = o.id || 'x'; st.sel = null; } portraits(m); m.onclick = (e) => { if (e.target === m && !o.force) return closeModal(); const b = e.target.closest('button'); if (b && b.dataset.close != null) return closeModal(); if (o.click && b) o.click(b, e); }; }
  function closeModal() { const m = $('#modal'); m.hidden = true; m.innerHTML = ''; hideTip(); if (st) { st.modal = null; if (G && G.phase === 'plan' && !F) pending(); } }
  const win = (t, b, x) => '<div class="win ' + (x || '') + '"><header><h2>' + t + '</h2><button class="btn" data-close>Schließen <kbd>Esc</kbd></button></header><div class="bd">' + b + '</div></div>';

  function augModal() {
    const o = G.offer, q = ['', 'Silberner', 'Goldener', 'Prismatischer'][o.tier];
    modal('<div class="win"><header><h2>' + q + ' Segen</h2><span style="color:var(--dim)">Er bleibt bis zum Ende der Partie.</span><button class="btn" data-re ' + (o.re ? '' : 'disabled') + '>' + icon('roll', 'var(--gold)', 15) + 'Neu ziehen (' + o.re + ') <kbd>D</kbd></button></header><div class="bd"><div class="choices">' + o.list.map((a, i) => { const A = AUGS[a]; let d = A.desc; if (a.startsWith('banner')) d += ' Aktuell: ' + K.topTraits(me).slice(0, a === 'banner2' ? 2 : 1).map((t) => TRAITS[t].name).join(' und ') + '.'; return '<button class="choice q' + A.tier + '" data-n="' + (i + 1) + '" data-a="' + a + '">' + icon(A.icon, 'var(--q)', 44) + '<h3>' + A.name + '</h3><p>' + d + '</p><kbd>' + (i + 1) + '</kbd></button>'; }).join('') + '</div><p style="text-align:center;margin-top:14px;color:var(--dim)">Dein Team: ' + (K.topTraits(me).slice(0, 5).map((t) => TRAITS[t].name + ' ' + (AB.countTraits(K.board(me).length ? K.board(me) : me.units, me.bonus)[t])).join(', ') || 'noch leer') + '</p></div></div>',
      { force: 1, id: 'aug', click: (b) => { if (b.dataset.re != null) { if (K.rerollOffer(G)) { Au.play('roll'); augModal(); save(); } return; } if (!b.dataset.a) return; const l = me.lvl; K.takeAug(G, me, b.dataset.a); G.offer = null; Au.play('magic'); act(() => mergeFx()); if (me.lvl > l) Au.play('level'); closeModal(); } });
  }
  function eventModal() {
    const ev = AB.EVENTS.find((e) => e.id === G.event);
    modal('<div class="win ev"><header>' + icon(ev.icon, 'var(--gold)', 30) + '<h2>' + ev.name + '</h2><span style="color:var(--dim)">' + me.gold + ' Gold, ' + me.hp + ' Leben</span></header><div class="bd"><p class="tale">' + ev.text + '</p>' + ev.opts.map((x, i) => '<button class="opt" data-n="' + (i + 1) + '" data-o="' + i + '" ' + (x.ok && !x.ok(me) ? 'disabled' : '') + '><kbd>' + (i + 1) + '</kbd><b>' + x.t + '</b><span>' + x.d + '</span></button>').join('') + '</div></div>',
      { force: 1, id: 'event', click: (b) => { if (b.dataset.o == null) return; const n0 = me.items.length, t = K.eventOpt(G, me, +b.dataset.o); if (t == null) return; G.evDone = true; Au.play('magic'); const got = me.items.slice(n0); act(() => mergeFx());
        modal('<div class="win ev"><header>' + icon(ev.icon, 'var(--gold)', 30) + '<h2>' + ev.name + '</h2></header><div class="bd"><p class="tale">' + t + '</p>' + (got.length ? '<p style="margin-bottom:16px">' + got.map((i) => '<span data-tip="item:' + i + '">' + Art.item(i, 44) + '</span>').join(' ') + '</p>' : '') + '<button class="btn pri" data-close data-ok>Weiter <kbd>Leertaste</kbd></button></div></div>', { id: 'res' }); } });
  }
  const heim = () => (M.set.alt ? 'Zum Menü' : 'Zum Dorf');
  function gameOver() {
    const p = me, place = p.place, D = AB.DIFFS[G.diff], l0 = AB.accLevel(M.xp).l; store.del('save');
    M.games++; if (place === 1) M.wins++; if (place <= 4) M.top4++; M.best = M.best ? Math.min(M.best, place) : place; M.cmds[p.cmd] = (M.cmds[p.cmd] || 0) + 1; if (G.daily) M.daily[G.daily] = Math.min(M.daily[G.daily] || 9, place);
    M.hist.unshift({ place, cmd: p.cmd, diff: G.diff, r: K.label(G.r), units: K.board(p).map((u) => u.id), d: Date.now() }); M.hist = M.hist.slice(0, 20);
    const Z = Ha.settle(G, p, place, AB.Gear.PLACE[place]), gain = Z.gain; M.xp += gain + (Z.plus || 0);
    const g = Object.assign({ place, diff: G.diff, hp: p.hp, daily: G.daily }, p.st), neu = Z.none ? [] : AB.ACH.filter((a) => !M.ach[a.id] && a.test(M, g)); neu.forEach((a) => { M.ach[a.id] = Date.now(); M.xp += 25; }); saveMeta();
    const l1 = AB.accLevel(M.xp).l, un = []; for (let l = l0 + 1; l <= l1; l++) { Object.values(CMDS).forEach((c) => c.lvl === l && un.push('Kommandant ' + c.name)); AB.ARENAS.forEach((a) => a.lvl === l && un.push('Arena „' + a.name + '“')); } { const n = l1 - Math.max(l0, AB.WISH.from); if (n > 0) un.push((n === 1 ? 'Ein Kronkorken' : n + ' Kronkorken') + ' für deinen Feature-Wunsch beim Schmied'); }
    const top = Object.entries(p.st.dmg).sort((a, b) => b[1] - a[1]).slice(0, 5), mx = top.length ? top[0][1] : 1; Au.play(place <= 4 ? 'star3' : 'lose');
    G.phase = 'over'; render();
    modal('<div class="win"><div class="bd over"><p class="pl1">' + place + '. Platz</p><h2 style="margin:8px 0 14px">' + (place === 1 ? 'Die Krone gehört dir.' : place <= 4 ? 'Stark gekämpft, obere Hälfte.' : 'Die Splitter warten auf den nächsten Versuch.') + '</h2><p style="color:var(--dim)">Runde ' + K.label(G.r) + ', ' + p.st.wins + (p.st.wins === 1 ? ' Sieg, ' : ' Siege, ') + p.st.losses + (p.st.losses === 1 ? ' Niederlage, ' : ' Niederlagen, ') + p.st.rolls + ' neue Läden, ' + p.st.crafted + ' Gegenstände geschmiedet</p><div style="display:grid;grid-template-columns:1fr 1fr;gap:26px;text-align:left;margin:18px 0;min-width:min(700px,80vw)"><div><h3 style="margin-bottom:8px">Größter Schaden der Partie</h3>' + top.map(([id, v]) => '<div class="dm"><canvas data-p="' + id + ':34:34"></canvas><div>' + UNITS[id].name + ' <b style="float:right">' + v.toLocaleString('de-DE') + '</b><div class="bar"><i style="width:' + (v / mx) * 100 + '%;background:#ff9a5a"></i></div></div></div>').join('') + '</div><div><h3 style="margin-bottom:8px">Fortschritt</h3>' + (Z.again ? '<p>Diese Partie wurde schon abgerechnet.</p>' : Z.none ? '<p><b>Kein Lohn</b></p><p style="color:var(--dim)">Auf dem letzten Platz gibt es weder Ruhm und Meisterschaft noch eine Truhe.</p>' : '<p><b class="big">+' + gain + '</b> Ruhm und Meisterschaft</p><p style="color:var(--dim)">' + D.name + (G.asc ? ', Kronenlast ' + G.asc : '') + (Z.x.muts ? ', Sonderregeln +' + pct(Z.x.muts) : '') + (Z.x.seals ? ', Siegel +' + pct(Z.x.seals) : '') + (Z.plus ? '<br>Dazu +' + Z.plus + ' Ruhm durch Dein Dorf' : '') + '</p>' + Z.neu.map((n) => '<p class="neu">' + icon(n[0], n[1], 22) + '<b>' + n[2] + '</b></p>').join('')) + neu.map((a) => '<p>' + icon('trophy', 'var(--gold)', 15) + ' <b>' + a.name + '</b> +25<br><span style="color:var(--dim)">' + a.desc + '</span></p>').join('') + un.map((x) => '<p style="color:var(--green)">Freigeschaltet: ' + x + '</p>').join('') + '</div></div><div class="choices"><button class="btn pri" data-again data-ok>Noch eine Partie</button>' + (Z.box != null ? '<button class="btn" data-box>Truhe öffnen</button>' : '') + (Ha.can(p.cmd) ? '<button class="btn" data-tal>Talente wählen</button>' : '') + '<button class="btn" data-home>' + heim() + '</button></div></div></div>',
      { force: 1, id: 'over', click: (b) => { if (b.dataset.home != null) toMenu(); else if (b.dataset.box != null) { const c = p.cmd; toMenu(); Ha.openBox(M.gear.box.length - 1, c); } else if (b.dataset.tal != null) { const c = p.cmd; toMenu(); Ha.talents(c); } else if (b.dataset.again != null) newGame(); } });
  }

  /* ── Kodex ── */
  let cxTab = 'units', cxF = '';
  const merkInfo = () => { const n = M.merk.u.length + M.merk.t.length; return '<div class="mki"><p>' + (n ? 'Diese Einheiten leuchten im Laden auf. ' + (M.merk.t.length ? 'Vorgemerkte Synergien: ' + M.merk.t.map((t) => icon(TRAITS[t].icon, TRAITS[t].col, 14) + ' ' + TRAITS[t].name).join(', ') + '.' : '') : 'Noch nichts vorgemerkt. Tippe bei Einheiten oder Synergien auf das Lesezeichen, dann leuchten passende Karten im Laden auf.') + '</p>' + (n ? '<button class="btn" data-leer>Merkliste leeren</button>' : '') + '</div>'; };
  function codex(t) {
    if (t) cxTab = t; const T = { units: 'Einheiten', traits: 'Synergien', items: 'Gegenstände', augs: 'Segen', cmds: 'Kommandanten', pve: 'Wildnis' }; let b = '';
    if (cxTab === 'units') b = '<div class="pills" style="margin-bottom:14px"><button data-f="" class="' + (cxF ? '' : 'on') + '">Alle</button><button data-f="*" class="' + (cxF === '*' ? 'on' : '') + '">' + icon('mark', 'currentColor', 13) + ' Merkliste</button>' + Object.values(TRAITS).map((x) => '<button data-f="' + x.id + '" class="' + (cxF === x.id ? 'on' : '') + '">' + x.name + '</button>').join('') + '</div>' + (cxF === '*' ? merkInfo() : '') + '<div class="grid">' + AB.SHOP_UNITS.filter((u) => !cxF || (cxF === '*' ? hits(u).length : 0) || u.traits.includes(cxF)).sort((a, b2) => a.cost - b2.cost).map((u) => '<div class="cx" style="--c:' + AB.COST_COL[u.cost] + '" data-tip="unit:' + u.id + ':1"><canvas data-p="' + u.id + ':64:64:' + 1 + '"></canvas><span><b>' + u.name + '</b><small>' + u.cost + ' Gold<br>' + u.traits.map((x) => icon(TRAITS[x].icon, TRAITS[x].col, 14)).join(' ') + '</small></span>' + markBtn('u', u.id) + '</div>').join('') + '</div>';
    if (cxTab === 'traits') b = '<div class="grid wide">' + Object.values(TRAITS).map((x) => '<div class="cx" style="--c:' + x.col + ';align-items:flex-start" data-tip="trait:' + x.id + '">' + icon(x.icon, x.col, 28) + '<span><b>' + x.name + '</b><small>' + x.desc + '<br>' + x.tiers.map((q, i) => '<b style="display:inline;color:var(--gold)">' + x.steps[i] + '</b> ' + q).join('<br>') + '</small></span>' + markBtn('t', x.id) + '</div>').join('') + '</div>';
    if (cxTab === 'items') { const L = [...AB.COMPS, 'ks']; b = '<p style="margin-bottom:12px;text-align:center">Zwei Bauteile ergeben einen Gegenstand. Fahre über ein Feld für Details.</p><table class="rec"><tr><td></td>' + L.map((c) => '<td data-tip="item:' + c + '">' + Art.item(c, 38) + '</td>').join('') + '</tr>' + L.map((r) => '<tr><td data-tip="item:' + r + '">' + Art.item(r, 38) + '</td>' + L.map((c) => '<td data-tip="item:' + AB.combine(r, c) + '">' + Art.item(AB.combine(r, c), 38) + '</td>').join('') + '</tr>').join('') + '</table><h3 style="margin:20px 0 10px">Artefakte und Werkzeuge</h3><div class="grid wide">' + [...AB.ARTIFACTS, ...AB.TOOLS].map((i) => '<div class="cx">' + Art.item(i, 38) + '<span><b>' + ITEMS[i].name + '</b><small>' + ITEMS[i].desc + '</small></span></div>').join('') + '</div>'; }
    if (cxTab === 'augs') b = [1, 2, 3].map((q) => '<h3 style="margin:4px 0 10px">' + ['', 'Silber', 'Gold', 'Prisma'][q] + '</h3><div class="grid wide" style="margin-bottom:18px">' + Object.values(AUGS).filter((a) => a.tier === q).map((a) => '<div class="cx q' + q + '" style="--c:var(--q)">' + icon(a.icon, 'var(--q)', 26) + '<span><b>' + a.name + '</b><small>' + a.desc + '</small></span></div>').join('') + '</div>').join('');
    if (cxTab === 'cmds') b = '<div class="grid wide">' + Object.values(CMDS).map((c) => '<div class="cx" style="--c:' + c.col + '">' + av(c.id) + '<span><b>' + c.name + ', ' + c.title + '</b><small>' + c.pas + '<br><b style="display:inline">' + c.act + ':</b> ' + c.desc + ' (alle ' + c.cd + ' Runden)' + (c.lvl > 1 ? '<br>Ab Ruhmstufe ' + c.lvl : '') + '</small></span></div>').join('') + '</div>';
    if (cxTab === 'pve') b = Object.entries(AB.PVE).map(([k, p]) => '<h3 style="margin:4px 0 8px">' + (k.length > 1 ? k : k + '-6') + ' ' + p.name + '</h3><div class="grid wide" style="margin-bottom:16px">' + [...new Set(p.team.map((m) => m.id))].map((id) => { const d = UNITS[id]; return '<div class="cx"><canvas data-p="' + id + ':52:52"></canvas><span><b>' + d.name + '</b><small>' + d.hp + ' Leben, ' + d.ad + ' Angriff' + (d.abil ? '<br>' + d.abil + ': ' + AB.unitText(d).replace(/\/[\d/]+/g, '') : '') + '</small></span></div>'; }).join('') + '</div>').join('');
    const s = $('#modal .bd') && $('#modal .cxw') ? $('#modal .bd').scrollTop : 0;
    modal('<div class="win cxw" style="width:1040px;height:88vh"><header><h2>Kodex</h2><div class="pills">' + Object.keys(T).map((k) => '<button data-t="' + k + '" class="' + (k === cxTab ? 'on' : '') + '">' + T[k] + '</button>').join('') + '</div><button class="btn" data-close>Schließen <kbd>Esc</kbd></button></header><div class="bd">' + b + '</div></div>', { id: 'codex', click: (x) => { if (x.dataset.mk) mark(...x.dataset.mk.split(':')); else if (x.dataset.leer != null) { M.merk = { u: [], t: [] }; saveMeta(); if (G) render(); codex(); } else if (x.dataset.t) codex(x.dataset.t); else if (x.dataset.f != null) { cxF = x.dataset.f; codex(); } } });
    if (!t) $('#modal .bd').scrollTop = s;
  }
  function help() {
    const R = (k, t) => '<tr><td>' + k.split(' ').map((x) => '<kbd>' + x + '</kbd>').join(' ') + '</td><td>' + t + '</td></tr>';
    modal(win('So wird gespielt', '<div class="cols"><h3>Ziel</h3><p style="margin:6px 0 14px">Acht Anführer kämpfen um die Splitterkrone. Wer keine Leben mehr hat, scheidet aus. Der Letzte gewinnt.</p><h3>Kommandant</h3><p style="margin:6px 0 14px">Dein Kommandant kämpft selbst mit und wartet von Anfang an auf der Bank. Er kommt häufiger in den Laden, zu Beginn jedes Akts ab Runde 2-1 sogar sicher.</p><h3>Sam</h3><p style="margin:6px 0 14px">Nur du kannst Sam im Laden finden, deine Gegner bekommen ihn nie. Er taucht auch dann auf, wenn du einen anderen Kommandanten spielst.</p><h3>Ablauf</h3><p style="margin:6px 0 14px">In der Planung kaufst du Einheiten, stellst sie auf und rüstest sie aus. Der Kampf läuft von selbst. Verlierst du, kosten dich die überlebenden Gegner Leben.</p><h3>Drei werden eins</h3><p style="margin:6px 0 14px">Drei gleiche Einheiten verschmelzen zu einer mit 2 Sternen, drei davon zu einer mit 3 Sternen.</p><h3>Synergien</h3><p style="margin:6px 0 14px">Jede Einheit hat Herkunft und Klasse. Verschiedene Einheiten derselben Gruppe schalten Boni frei, meist bei 2, 4 und 6. Embleme zählen als zusätzliches Mitglied.</p><h3>Speichern</h3><p style="margin:6px 0 14px">Das Spiel sichert jede Planungsphase von selbst. Mit ' + (coarse ? '' : 'S oder ') + 'dem Knopf „Speichern“ oben rechts legst du eigene Spielstände an und lädst sie wieder.</p><h3>Merkliste</h3><p style="margin:6px 0 14px">Merke Einheiten und Synergien vor, dann leuchten passende Karten im Laden auf. ' + (coarse ? 'Drücke lange auf eine Karte, Einheit oder Synergie und wähle „Vormerken“.' : 'Dafür reicht ein Rechtsklick auf eine Karte im Laden oder ein Klick auf eine Synergie links.') + ' Die ganze Liste steht im Kodex unter „Einheiten“.</p><h3>Gold</h3><p style="margin:6px 0 14px">Je 10 gesparte Gold bringen 1 Gold Zinsen, höchstens 5. Serien aus Siegen oder Niederlagen bringen ebenfalls Gold.</p><h3>Kronen und Talente</h3><p style="margin:6px 0 14px">Jede Partie, in der du nicht Letzter wirst, bringt Ruhm für dich und Meisterschaft für deinen Kommandanten. Mit Meisterschaft kaufst du Talente. Ein erster Platz bringt die Krone des Schwierigkeitsgrads und öffnet die nächste Reihe seines Talentbaums. Relikte findest du über besondere Siege, eines darf mit in die Partie. Harte Sonderregeln und Kronenlast erhöhen den Lohn.</p><h3>Ausrüstung</h3><p style="margin:6px 0 14px">Eine beendete Partie bringt meist eine Truhe, auf dem letzten Platz und beim Aufgeben gehst du ganz leer aus. Je höher dein Lohn, desto besser die Truhe. Schwere Grade, Kronenlast und Sonderregeln erhöhen außerdem die Chance auf Legendäres und Erbstücke. Darin liegt Ausrüstung für deine Kommandanten. Jeder Kommandant hat sechs Plätze: Waffe, Rüstung, Talisman, Stiefel, Begleiter und Erbstück. Erbstücke gehören genau einem Kommandanten und haben eigenwillige Wirkungen. Findest du eines doppelt, kannst du beide im Fenster „Ausrüstung“ verschmelzen: Das erweckt den Spezialeffekt, bis zu dreimal. Deine allererste Krone ab „Krieger“ und jede erste Krone der „Kronenprüfung“ bringen sicher eines. Alle Chancen stehen im Hauptmenü unter „Lohn je Partie“. Alles andere ist seelengebunden: Mit dem ersten Anlegen gehört ein Teil für immer diesem Kommandanten. Zerlegen kannst du es jederzeit. Was du nicht brauchst, zerlegst du in Splitter und wertest damit andere Teile auf. In der Schmiede würfelt Kim für Splitter eine Eigenschaft neu aus, jeder weitere Versuch am selben Teil kostet mehr. Truhen gibt es nur durch Spielen.</p><h3>Gegenstände</h3><p style="margin:6px 0 14px">Ziehe Bauteile auf Einheiten oder aufeinander. Drei fertige Stücke passen auf eine Einheit. Beim Verkauf bekommst du sie zurück.</p>' + (coarse ? '<h3>Finger</h3><p style="margin:6px 0 14px">Ziehe Einheiten und Gegenstände mit dem Finger. Oder tippe sie an und danach auf das Ziel. Lange drücken zeigt Infos zu Karten, Einheiten, Synergien und Gegenständen. Eine Einheit verkaufst du über den Knopf nach dem Antippen oder indem du sie ganz nach rechts ziehst. Tippe auf einen Mitspieler, um sein Feld zu sehen. „Laden“ klappt die Karten auf und zu.</p></div>' : '<h3>Maus</h3><p style="margin:6px 0 14px">Ziehen oder anklicken zum Aufstellen, Rechtsklick wechselt zwischen Bank und Feld. Einheiten nach unten in den Laden ziehen verkauft sie. Klicke auf einen Mitspieler, um sein Feld zu sehen.</p><h3>Tastatur</h3><table class="keys">' + R('Leertaste', 'Kampf beginnen, im Kampf Pause') + R('1 2 3 4 5', 'Einheit kaufen, Auswahl treffen') + R('D', 'Neuer Laden') + R('F', 'Erfahrung kaufen') + R('V', 'Karte, Einheit oder Synergie unter dem Zeiger vormerken') + R('L', 'Laden sperren') + R('E', 'Einheit unter dem Zeiger verkaufen') + R('W', 'Einheit unter dem Zeiger auf Bank oder Feld') + R('C', 'Kommandantenfähigkeit') + R('A', 'Aufstellung vorschlagen') + R('← ↑ ↓ →', 'Feldmarkierung bewegen') + R('Enter', 'Einheit aufnehmen und absetzen') + R('Q', 'Nächsten Gegenstand wählen, Enter gibt ihn') + R('Tab', 'Mitspieler ausspähen') + R('X', 'Synergien oder Schaden') + R('+ −', 'Kampftempo') + R('S', 'Spielstände: speichern und laden') + R('K H M Esc', 'Kodex, Hilfe, Ton, Menü') + '</table></div>')), { id: 'help' });
  }
  function settings() {
    const s = M.set;
    modal(win(G ? 'Pause' : 'Einstellungen', '<div class="set"><label for="s1">Effekte</label><input id="s1" type="range" min="0" max="1" step=".05" value="' + s.sfx + '"><label for="s2">Musik</label><input id="s2" type="range" min="0" max="1" step=".05" value="' + s.music + '"><label for="s3">Ruhige Darstellung</label><input id="s3" type="checkbox" ' + (s.calm ? 'checked' : '') + '><label for="s4">Tipps anzeigen</label><input id="s4" type="checkbox" ' + (s.hints ? 'checked' : '') + '><label for="s5">Intro beim Start zeigen</label><input id="s5" type="checkbox" ' + (AB.Intro.skip() ? '' : 'checked') + '><label for="s6">Große Schrift</label><input id="s6" type="checkbox" ' + (s.big ? 'checked' : '') + '>' + (G ? '' : '<label for="s7">Altes Menü statt Dorf</label><input id="s7" type="checkbox" ' + (s.alt ? 'checked' : '') + '>') + '</div><div class="choices" style="margin-top:22px;justify-content:flex-start"><button class="btn" data-full>Vollbild</button>' + (G ? '<button class="btn" data-saves>Spielstände</button><button class="btn" data-home>Speichern und ' + heim().replace('Z', 'z') + '</button><button class="btn bad" data-quit>Partie aufgeben</button>' : '<button class="btn" data-film>Intro ansehen</button><button class="btn bad" data-reset>Alles zurücksetzen</button>') + '</div>' + (G ? '<p style="color:var(--dim);margin-top:12px">Gespeichert wird automatisch in jeder Planungsphase.</p>' : '')), { id: 'set', click: (b) => {
      if (b.dataset.full != null) { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => no('Vollbild ist hier nicht möglich.')); }
      if (b.dataset.saves != null) return saves();
      if (b.dataset.film != null) return AB.Intro.play({ again: 1, vol: filmVol() }, () => 0);
      if (b.dataset.reset != null) return resetAll();
      if (b.dataset.home != null) { save(); toMenu(); }
      if (b.dataset.quit != null) { if (b.dataset.sure) { store.del('save'); toMenu(); } else { b.dataset.sure = 1; b.textContent = 'Ohne Lohn aufgeben?'; } } } });
    $('#s1').oninput = (e) => { s.sfx = +e.target.value; audio(); Au.play('buy'); saveMeta(); }; $('#s2').oninput = (e) => { s.music = +e.target.value; audio(); saveMeta(); }; $('#s3').onchange = (e) => { s.calm = e.target.checked; saveMeta(); }; $('#s4').onchange = (e) => { s.hints = e.target.checked; saveMeta(); if (G) hint(); }; $('#s5').onchange = (e) => AB.Intro.setSkip(!e.target.checked); $('#s6').onchange = (e) => { s.big = e.target.checked; saveMeta(); setBig(); if (G) { V.resize(); render(); } }; if (!G) $('#s7').onchange = (e) => { s.alt = e.target.checked; saveMeta(); renderMenu(); };
  }
  /* ── Alles löschen: danach ist das Spiel wie beim allerersten Start ── */
  function resetAll() {
    modal(win('Alles zurücksetzen?', '<p>Danach beginnt das Spiel wie beim allerersten Start. Gelöscht werden:</p><p style="margin:12px 0"><b>Alle Partien und Spielstände</b><br><b>Ruhmstufe, Erfolge und Chronik</b><br><b>Meisterschaft, Talente, Kronen, Relikte und Ausrüstung</b><br><b>Einstellungen</b></p><p>Das lässt sich nicht rückgängig machen.</p><div class="choices" style="margin-top:20px;justify-content:flex-start"><button class="btn pri" data-wipe>Endgültig löschen</button><button class="btn" data-close>Abbrechen</button></div>'), { id: 'reset', click: (b) => {
      if (b.dataset.wipe == null) return;
      try { Object.keys(localStorage).filter((k) => k.startsWith('sk_')).forEach((k) => localStorage.removeItem(k)); } catch (e) { return no('Der Browser gibt den Speicher nicht frei.'); }
      location.reload();
    } });
  }
  /* ── Spielstände: 6 Plätze, dazu automatisch gesicherte Partie und Datei ── */
  const SLOTS = 6, when = (t) => (t ? new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) + ' Uhr' : '');
  const slots = () => { const L = store.get('slots', []); return Array.from({ length: SLOTS }, (_, i) => (Array.isArray(L) && L[i]) || null); };
  /* Fremde Dateien prüfen: nur bekannte Einheiten und Gegenstände, kein HTML */
  function valid(g) {
    try {
      const flat = JSON.stringify(g); if (!g || g.v !== 1 || flat.length > 2e6 || /[<>]/.test(flat) || g.players.length !== 8 || !(g.r >= 0) || g.phase !== 'plan' || !AB.DIFFS[g.diff]) return false; const p = K.me(g);
      return !!p && g.players.every((q) => CMDS[q.cmd] && q.units.every((u) => UNITS[u.id] && u.star >= 1 && u.star <= 3 && (u.items || []).every((i) => ITEMS[i])) && q.items.every((i) => ITEMS[i])) && g.muts.every((m) => MUTS[m]) && (g.asc == null || (g.asc >= 0 && g.asc <= 10)) && (p.gear == null || (Array.isArray(p.gear) && p.gear.length < 7 && p.gear.every((x) => { const c = AB.Gear.clean(x); return c && c.a.length === x.a.length && x.l === c.l && x.q === c.q && x.s === c.s && x.b === c.b && x.e === c.e && x.u === c.u; }))) && /^[\w-]+$/.test(g.arena);
    } catch (e) { return false; }
  }
  function load(g) {
    if (!valid(g)) return no('Dieser Spielstand lässt sich nicht lesen.'); const old = G;
    try { G = JSON.parse(JSON.stringify(g)); enter(); toast('Spielstand geladen: Runde ' + K.label(G.r)); } catch (e) { G = old; toMenu(); no('Dieser Spielstand lässt sich nicht laden.'); }
  }
  /* ── Sicherungsdatei: ganzer Fortschritt samt Spielständen. Fremde Dateien Feld für Feld prüfen, Unbekanntes fällt weg ── */
  const num = (x, a, b) => Math.min(b, Math.max(a, Math.floor(+x) || 0)), own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
  const pickKeys = (o, ok, f) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([k]) => ok(k)).map(([k, v]) => [k, f(v, k)]));
  const isCmd = (k) => own(CMDS, k), isUnit = (k) => own(UNITS, k), isMut = (k) => own(MUTS, k);
  function cleanMeta(m) {
    if (!m || typeof m !== 'object' || Array.isArray(m)) return null; const big = 1e7, z = m.set || {}, vol = (x, d) => (x == null || !(+x >= 0) ? d : Math.min(1, +x));
    const o = { xp: num(m.xp, 0, big), games: num(m.games, 0, big), wins: num(m.wins, 0, big), top4: num(m.top4, 0, big), best: num(m.best, 0, 8), asc: num(m.asc, 0, 10), esse: m.esse == null ? undefined : num(m.esse, 0, 2), sich: Math.min(num(m.sich, 0, big), num(m.games, 0, big)), bau: AB.Ausbau.clean(m.bau), v2: 1, gift: 1, wish: AB.wishClean(m.wish) };
    o.cmds = pickKeys(m.cmds, isCmd, (v) => num(v, 0, big)); o.seen = pickKeys(m.seen, isUnit, (v) => num(v, 1, big)); o.ach = pickKeys(m.ach, (k) => AB.ACH.some((a) => a.id === k), (v) => num(v, 1, 1e14));
    o.daily = pickKeys(m.daily, (k) => /^\d{4}-\d{1,2}-\d{1,2}$/.test(k), (v) => num(v, 1, 8)); o.rel = pickKeys(m.rel, (k) => own(AB.RELIC, k), (v) => num(v, 1, 1e14)); o.seal = pickKeys(m.seal, isMut, (v) => num(v, 1, 1e14));
    o.cm = pickKeys(m.cm, isCmd, (v, k) => ({ xp: num(v && v.xp, 0, big), k: num(v && v.k != null ? v.k : -1, -1, 4), t: AB.talClean(k, v && v.t) }));
    o.hist = (Array.isArray(m.hist) ? m.hist : []).filter((h) => h && isCmd(h.cmd) && AB.DIFFS[h.diff] && /^[\d-]{1,9}$/.test(h.r) && Array.isArray(h.units) && h.units.every(isUnit)).slice(0, 20).map((h) => ({ place: num(h.place, 1, 8), cmd: h.cmd, diff: num(h.diff, 0, 4), r: String(h.r), units: h.units.slice(0, 20), d: num(h.d, 0, 1e14) }));
    o.paid = (Array.isArray(m.paid) ? m.paid : []).filter((x) => typeof x === 'number' || (typeof x === 'string' && /^[\w:.-]{1,60}$/.test(x))).slice(0, 200); o.gear = AB.Gear.cleanBag(m.gear || Object.assign({ v: 1 }, AB.Gear.welcome(o)));
    { const k = m.merk || {}, pick = (L, ok) => [...new Set(Array.isArray(L) ? L : [])].filter((x) => typeof x === 'string' && ok(x)); o.merk = { u: pick(k.u, (x) => isUnit(x) && UNITS[x].cost && !UNITS[x].pve), t: pick(k.t, (x) => own(TRAITS, x)) }; }
    o.set = { sfx: vol(z.sfx, 0.5), music: vol(z.music, 0.25), calm: !!z.calm, hints: z.hints !== false, big: !!z.big, alt: !!z.alt, speed: [1, 2, 4].includes(z.speed) ? z.speed : 1 }; return o;
  }
  function readBackup(j) {
    const f = j && j.alles, meta = f && cleanMeta(f.meta); if (!meta) return null; const s = f.setup || {}, slot = (x) => (x && valid(x.g) ? { t: num(x.t, 0, 1e14), g: x.g } : null);
    const o = { meta, setup: { cmd: isCmd(s.cmd) ? s.cmd : 'sam', diff: num(s.diff, 0, 4), arena: AB.ARENAS.some((a) => a.id === s.arena) ? s.arena : 'weihnacht', muts: (Array.isArray(s.muts) ? s.muts : []).filter(isMut), asc: num(s.asc, 0, 10), rel: own(AB.RELIC, s.rel) ? s.rel : null }, slots: Array.from({ length: SLOTS }, (_, i) => slot(Array.isArray(f.slots) && f.slots[i])) };
    if (valid(f.save)) o.save = f.save; if (slot(f.prev)) o.prev = slot(f.prev); return o;
  }
  const PARTS = ['meta', 'setup', 'slots', 'save', 'prev'];
  /* Alle fünf beendeten Partien ans Sichern erinnern. M.sich ist die Partienzahl bei der letzten Sicherung oder Erinnerung.
     Wartet noch die Splitter-Animation, kommt der Hinweis erst bei der nächsten Rückkehr */
  const ERINNERN = 5;
  function erinnern() { if (M.games - (M.sich || 0) >= ERINNERN && (M.set.alt || M.esse !== 1)) $('#sich').hidden = false; }
  $('#sich').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; $('#sich').hidden = true; if (b.dataset.si != null) return writeBackup(); Au.play('click'); M.sich = M.games; saveMeta(); });
  function writeBackup() {
    M.sich = M.games; saveMeta(); $('#sich').hidden = true;
    const alles = { meta: M, setup, slots: slots(), save: store.get('save', null), prev: store.get('prev', null) }, d = new Date(), two = (n) => String(n).padStart(2, '0'), a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify({ spiel: 'splitterkrone', t: Date.now(), g: alles.save, alles })], { type: 'application/json' })); a.download = 'Splitterkrone-Sicherung-' + d.getFullYear() + '-' + two(d.getMonth() + 1) + '-' + two(d.getDate()) + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Gesichert. Die Datei liegt in deinem Download-Ordner.');
  }
  function takeBackup(B) {
    const raw = {}; try { PARTS.forEach((k) => { raw[k] = localStorage.getItem('sk_' + k); }); } catch (e) { return no('Der Browser gibt den Speicher nicht frei.'); }
    if (PARTS.every((k) => (B[k] ? store.set(k, B[k]) : (store.del(k), true)))) { try { sessionStorage.setItem('sk_neu', '1'); } catch (e) { /* nur die Meldung entfällt */ } return location.reload(); }
    PARTS.forEach((k) => { store.del(k); }); PARTS.forEach((k) => { if (raw[k] != null) try { localStorage.setItem('sk_' + k, raw[k]); } catch (e) { /* war vorher auch da */ } }); no('Der Browser hat zu wenig Platz. Es wurde nichts verändert.');
  }
  function askBackup(B, t) {
    const line = (m, sl, sv) => { const n = sl.filter(Boolean).length, k = Object.values(m.cm || {}).reduce((q, x) => q + (x.k || 0) + 1, 0); return '<p>Ruhmstufe ' + AB.accLevel(m.xp).l + '<br>' + m.games + (m.games === 1 ? ' Partie, ' : ' Partien, ') + m.wins + (m.wins === 1 ? ' Sieg' : ' Siege') + '<br>' + k + (k === 1 ? ' Krone, ' : ' Kronen, ') + Object.keys(m.rel || {}).length + (Object.keys(m.rel || {}).length === 1 ? ' Relikt<br>' : ' Relikte<br>') + (m.gear ? m.gear.list.length : 0) + ' Ausrüstungsteile, ' + ((n) => n + (n === 1 ? ' Truhe<br>' : ' Truhen<br>'))(m.gear ? m.gear.box.length : 0) + n + (n === 1 ? ' Spielstand' : ' Spielstände') + (sv ? '<br>Laufende Partie: Runde ' + K.label(sv.r) : '') + '</p>'; };
    const sv = store.get('save', null);
    modal(win('Fortschritt ersetzen?', '<div style="display:grid;grid-template-columns:1fr 1fr;gap:26px"><div><h3>In der Datei</h3>' + line(B.meta, B.slots, B.save) + (t ? '<small style="color:var(--dim)">Gesichert am ' + when(t) + '</small>' : '') + '</div><div><h3>Auf diesem Gerät</h3>' + line(M, slots(), sv && valid(sv) ? sv : null) + '</div></div><p style="margin-top:14px">Der Fortschritt auf diesem Gerät wird vollständig durch die Datei ersetzt.</p><div class="choices" style="margin-top:16px;justify-content:flex-start;flex-wrap:wrap"><button class="btn pri" data-all>Alles ersetzen</button>' + (B.save ? '<button class="btn" data-one>Nur die Partie laden</button>' : '') + '<button class="btn" data-no>Abbrechen</button></div>'), { id: 'saves', click: (b) => { const d = b.dataset; if (d.all != null) takeBackup(B); if (d.one != null) { if (G || sv) keep(); load(B.save); } if (d.no != null) saves(); } });
  }
  const current = () => (G && last ? JSON.parse(last) : null);
  function saves(ask) {
    if (G && G.phase === 'over') return; if (G) save(); const L = slots(), cur = current(), auto = store.get('save', null), prev = store.get('prev', null);
    const team = (g) => { const p = K.me(g); return p.units.slice().sort((a, b) => (a.b >= 0) - (b.b >= 0) || b.star - a.star || UNITS[b.id].cost - UNITS[a.id].cost).slice(0, 7).map((u) => '<canvas data-p="' + u.id + ':36:36"></canvas>').join(''); };
    const info = (g, t) => { const p = K.me(g); return '<span class="si"><b>Runde ' + K.label(g.r) + '</b> ' + CMDS[p.cmd].name + ', ' + AB.DIFFS[g.diff].name + '<small>' + Math.max(0, p.hp) + ' Leben, Stufe ' + p.lvl + ', ' + p.gold + ' Gold' + (t ? '<br>' + when(t) : '') + '</small></span><span class="tm">' + team(g) + '</span>'; };
    const row = (name, body, btn, c) => '<div class="slot ' + (c || '') + '"><h3>' + name + '</h3>' + body + '<span class="sb">' + btn + '</span></div>', ok = (s) => s && valid(s.g);
    let h = '<p style="margin-bottom:14px">' + (F ? 'Während des Kampfs wird der Stand vor diesem Kampf gesichert.' : G ? 'Wähle einen Platz für die laufende Partie oder lade eine andere.' : 'Lade eine Partie und spiele dort weiter. Neue Spielstände legst du im Spiel ' + (coarse ? 'über das Diskettensymbol' : 'mit S') + ' an.') + '</p>';
    if (auto && valid(auto)) h += row('Automatisch', info(auto), G ? '<i>läuft gerade</i>' : '<button class="btn pri" data-la>Fortsetzen</button>', 'au');
    if (ok(prev)) h += row('Vorige Partie', info(prev.g, prev.t), '<button class="btn" data-lp>Laden</button>', 'au');
    L.forEach((s, i) => { h += ok(s) ? row('Platz ' + (i + 1), info(s.g, s.t), ask === 'd' + i ? '<button class="btn bad on" data-dy="' + i + '">Wirklich löschen</button><button class="btn" data-no>Abbrechen</button>' : ask === 'o' + i ? '<button class="btn pri" data-sy="' + i + '">Überschreiben</button><button class="btn" data-no>Abbrechen</button>' : '<button class="btn" data-l="' + i + '">Laden</button>' + (cur ? '<button class="btn" data-so="' + i + '">Hier speichern</button>' : '') + '<button class="btn bad" data-de="' + i + '" aria-label="Platz ' + (i + 1) + ' löschen">Löschen</button>') : row('Platz ' + (i + 1), '<span class="si"><small>Leer</small></span><span class="tm"></span>', cur ? '<button class="btn pri" data-sy="' + i + '">Hier speichern</button>' : '', 'em'); });
    h += '<div class="choices" style="margin-top:16px;justify-content:flex-start">' + '<button class="btn" data-ex>Als Datei sichern</button><button class="btn" data-im>Aus Datei laden</button>' + (G ? '' : '<button class="btn bad" data-reset>Alles zurücksetzen</button>') + '<input type="file" id="sfile"' + (coarse ? '' : ' accept=".json,application/json"') + ' hidden></div><p style="margin-top:10px;color:var(--dim)">Die Datei enthält alles: Talente, Kronen, Relikte, Ausrüstung, Erfolge und alle Spielstände. So nimmst du deinen Fortschritt in einen anderen Browser oder auf ein anderes Gerät mit.</p>';
    modal(win('Spielstände', h), { id: 'saves', click: (b) => {
      const d = b.dataset, put = (i, v, t) => { const N = slots(); N[i] = v; if (store.set('slots', N)) { Au.play(v ? 'magic' : 'click'); toast(t); } else no('Speichern hat nicht geklappt: Der Browser gibt keinen Platz frei. Nutze „Als Datei sichern“.'); saves(); };
      if (d.la != null) return load(auto); if (d.lp != null) { const g = prev.g; if (!G) keep(); return load(g); } if (d.l != null) { if (G || auto) keep(); return load(L[+d.l].g); }
      if (d.so != null) return saves('o' + d.so); if (d.de != null) return saves('d' + d.de); if (d.no != null) return saves();
      if (d.sy != null) return put(+d.sy, { t: Date.now(), g: cur }, 'Gespeichert auf Platz ' + (+d.sy + 1)); if (d.dy != null) return put(+d.dy, null, 'Platz ' + (+d.dy + 1) + ' ist wieder frei');
      if (d.ex != null) writeBackup();
      if (d.im != null) $('#sfile').click(); if (d.reset != null) return resetAll();
    } });
    $('#sfile').onchange = (e) => { const f = e.target.files[0]; if (!f || f.size > 2e7) return no('Das ist keine Spielstand-Datei.'); f.text().then((t) => { let j = null; try { j = JSON.parse(t); } catch (x) { /* unten gemeldet */ } const B = readBackup(j); if (B) { if (M.games || M.xp || slots().some(Boolean) || store.get('save', null)) askBackup(B, num(j.t, 0, 1e14)); else takeBackup(B); return; } if (!j || !valid(j.g)) return no('Das ist keine Spielstand-Datei.'); if (G || auto) keep(); load(j.g); }); };
  }
  function profile() {
    const a = AB.accLevel(M.xp);
    modal(win('Erfolge und Chronik', '<p style="margin-bottom:16px">Ruhmstufe ' + a.l + ', ' + M.games + ' Partien, ' + M.wins + ' Siege, ' + M.top4 + '-mal obere Hälfte, ' + Object.keys(M.seen).length + ' von ' + AB.SHOP_UNITS.length + ' Einheiten aufgestellt</p><div class="grid wide">' + AB.ACH.map((x) => '<div class="cx" style="' + (M.ach[x.id] ? '--c:var(--gold)' : 'opacity:.5') + '">' + icon('trophy', M.ach[x.id] ? 'var(--gold)' : 'currentColor', 24) + '<span><b>' + x.name + '</b><small>' + x.desc + '</small></span></div>').join('') + '</div>' + (M.hist.length ? '<h3 style="margin:20px 0 8px">Letzte Partien</h3><table><tr><th>Platz</th><th>Kommandant</th><th>Schwierigkeit</th><th>Bis Runde</th><th>Team</th></tr>' + M.hist.slice(0, 10).map((h) => '<tr><td><b>' + h.place + '.</b></td><td>' + CMDS[h.cmd].name + '</td><td>' + AB.DIFFS[h.diff].name + '</td><td>' + h.r + '</td><td>' + h.units.map((u) => '<canvas data-p="' + u + ':28:28" data-tip="unit:' + u + ':1"></canvas>').join(' ') + '</td></tr>').join('') + '</table>' : '')), { id: 'prof' });
  }

  /* ── Tipps für die ersten Runden ── */
  const HINTS = ['Deine erste Einheit wartet schon auf der Bank: {0}. Kaufe unten weitere Einheiten mit der Maus oder den Tasten 1 bis 5 und ziehe alle auf dein Feld. Danach startet die Leertaste den Kampf.', 'Du hast ein Bauteil gewonnen. Ziehe es aus dem Lager auf eine Einheit. Ein zweites Bauteil auf derselben Einheit wird zu einem Gegenstand.', 'Drei gleiche Einheiten verschmelzen zu einer stärkeren. Leuchtende Karten im Laden vervollständigen ein Trio.', 'Ab jetzt kämpfst du gegen Mitspieler. Nahkämpfer gehören nach vorn, Fernkämpfer nach hinten.', 'Links siehst du deine Synergien. Zwei verschiedene Einheiten derselben Gruppe geben schon einen Bonus.', 'Zinsen: Je 10 gesparte Gold bringen jede Runde 1 Gold extra, höchstens 5.', 'Mit F kaufst du Erfahrung. Höhere Stufen erlauben mehr Einheiten und bringen seltenere in den Laden.', 'Klicke rechts auf deinen rot markierten Gegner, um seine Aufstellung zu sehen und deine anzupassen.', 'Assassinen springen in die hintere Reihe. Stelle einen robusten Kämpfer neben deine Fernkämpfer.', 'Vergiss deine Kommandantenfähigkeit unten rechts nicht (Taste C).'];
  const THINTS = { 0: 'Deine erste Einheit wartet schon auf der Bank: {0}. Tippe Karten oben an, um sie zu kaufen, und ziehe Einheiten mit dem Finger auf dein Feld. Lange drücken zeigt überall Infos.', 1: 'Du hast ein Bauteil gewonnen. Ziehe es von links auf eine Einheit. Ein zweites Bauteil auf derselben Einheit wird zu einem Gegenstand.', 6: 'Mit „4 EP“ kaufst du Erfahrung. Höhere Stufen erlauben mehr Einheiten und bringen seltenere in den Laden.', 7: 'Tippe rechts auf deinen rot markierten Gegner, um seine Aufstellung zu sehen und deine anzupassen.', 9: 'Vergiss deine Kommandantenfähigkeit unten rechts nicht.' };
  function hint() { const h = $('#hint'), t = M.set.hints && M.games < 2 && (coarse ? Object.assign([...HINTS], THINTS) : HINTS)[G.r]; h.className = t ? 'on' : ''; h.innerHTML = t ? '<span>' + t.replace('{0}', UNITS[CMDS[K.me(G).cmd].lead].name) + '</span><button aria-label="Tipp schließen">×</button>' : ''; if (t) h.querySelector('button').onclick = () => (h.className = ''); }

  /* ═════════ Dauerhafter Fortschritt ═════════ */
  const Ha = AB.Halle({ M, setup, modal, win, Au, av, toast, esse, portraits, save: () => { saveMeta(); if (!G) renderMenu(); }, keep: () => { store.set('setup', setup); if (!G) renderMenu(); } });

  /* ═════════ Hauptmenü ═════════ */
  const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
  function daily() { const t = today(); let s = 7; for (const c of t) s = (s * 31 + c.charCodeAt(0)) >>> 0; const r = AB.mkRng(s); return { seed: s, muts: AB.sample(r, Object.keys(MUTS), 2), cmd: AB.pick(r, Object.keys(CMDS)), diff: 2, daily: t, arena: AB.pick(r, AB.ARENAS).id }; }
  function goDaily() { const o = daily(); begin(Object.assign(o, Ha.opts(o.cmd))); }
  function newGame() { store.set('setup', setup); begin({ seed: (Date.now() ^ (Math.random() * 1e9)) >>> 0, cmd: setup.cmd, diff: setup.diff, muts: setup.muts.slice(), arena: setup.arena, asc: Ha.asc(), ...Ha.opts(setup.cmd) }); }
  function renderMenu() {
    const a = AB.accLevel(M.xp), sv = store.get('save', null), D = daily(), done = M.daily[today()]; if (CMDS[setup.cmd].lvl > a.l) setup.cmd = 'brannt'; if (!M.set.alt) return AB.Dorf.zeig($('#menu')); AB.Dorf.aus(); const c = CMDS[setup.cmd], hm = Ha.menu();
    $('#menu').innerHTML = '<canvas id="mbg"></canvas><div class="mm"><div><h1><b>Sam' + '<svg viewBox="0 0 120 62" aria-hidden="true"><path d="M14 47C10 14 32 3 55 4c26 1 40 17 39 40-22-9-55-9-80 3z" fill="#a5a184"/><path d="M55 4c26 1 40 17 39 40-9-4-19-6-30-6C66 26 63 12 55 4z" fill="#7f7b61"/><path d="M66 37c20-3 42 0 52 13-14 3-34 2-52-3z" fill="#c9c5a8"/><circle cx="55" cy="4" r="4" fill="#7f7b61"/></svg>' + '</b><span>und die Splitterkrone</span></h1><div class="mbt">' + (sv ? '<button class="btn pri" data-m="cont">Fortsetzen<span style="font-weight:400">Runde ' + K.label(sv.r) + '</span></button>' : '') + '<button class="btn ' + (sv ? '' : 'pri') + '" data-m="new">Neue Partie</button><button class="btn" data-m="saves">Spielstände<span style="font-weight:400;color:var(--dim)">' + (slots().filter(Boolean).length || 'speichern und laden') + '</span></button><button class="btn" data-m="daily" title="' + D.muts.map((m) => MUTS[m].name + ': ' + MUTS[m].desc).join(' ') + '">Tagesprüfung<span style="font-weight:400;color:var(--dim)">' + (done ? done + '. Platz' : D.muts.map((m) => MUTS[m].name).join(', ')) + '</span></button><button class="btn" data-h="forge">Schmiede' + (esse() ? '' : '<span style="font-weight:400;color:var(--dim)">nach dem ersten Kampf</span>') + '</button><button class="btn" data-m="codex">Kodex</button><button class="btn" data-m="tal">Talente und Relikte</button><button class="btn" data-m="prof">Erfolge und Chronik</button><button class="btn" data-m="help">So wird gespielt</button><button class="btn" data-m="gift">Weihnachtsgruß</button><button class="btn" data-m="set">Einstellungen</button></div><div class="acc">Ruhmstufe ' + a.l + ' <span style="float:right">' + a.xp + ' / ' + a.n + '</span><div class="xpb"><i style="width:' + (a.xp / a.n) * 100 + '%"></i></div></div></div>'
      + '<div class="setup"><section><h2>Kommandant</h2><div class="cmds">' + Object.values(CMDS).map((x) => '<button class="cm' + (x.id === setup.cmd ? ' on' : '') + '" data-c="' + x.id + '" ' + (x.lvl > a.l ? 'disabled' : '') + '>' + av(x.id) + x.name + '<small>' + (x.lvl > a.l ? 'ab Stufe ' + x.lvl : x.title) + '</small></button>').join('') + '</div><div class="cun"><span data-tip="unit:' + c.lead + ':1"><canvas data-p="' + c.lead + ':84:96:1"></canvas></span><p class="cinfo"><b class="cw">' + c.name + ': ' + c.title + '</b><b>Dauerhaft:</b> ' + c.pas + '<br><b>' + c.act + ':</b> ' + c.desc + ' Abklingzeit ' + c.cd + ' Runden.</p></div><div class="mts">' + hm.tal + '</div></section><section><h2>Schwierigkeit</h2><div class="pills">' + AB.DIFFS.map((d, i) => '<button data-d="' + i + '" class="' + (i === setup.diff ? 'on' : '') + '">' + d.name + (hm.crown >= i ? icon('crown', 'var(--gold)', 12) : '') + '</button>').join('') + '</div><p style="margin-top:8px;color:var(--dim)">' + AB.DIFFS[setup.diff].desc + '</p>' + hm.asc + '</section><section><h2>Sonderregeln</h2>' + hm.rules + '</section><section><h2>Arena</h2><div class="mut">' + AB.ARENAS.map((x) => '<button data-ar="' + x.id + '" class="' + (setup.arena === x.id ? 'on' : '') + '" ' + (x.lvl > a.l ? 'disabled' : '') + '><span style="width:14px;height:14px;background:' + x.b + ';border:2px solid ' + x.glow + '"></span>' + x.name + (x.lvl > a.l ? ' (ab ' + x.lvl + ')' : '') + '</button>').join('') + '</div></section>' + hm.pay + '</div></div>'; portraits($('#menu'));
    key = '';
  }
  $('#menu').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) return; Au.play('click'); const d = b.dataset; if (/^(cont|new|daily)$/.test(d.m)) goFull(); if (d.v) return AB.Dorf.tu(d.v);
    if (d.m) return { cont: () => { G = store.get('save', null); if (G) enter(); }, saves: () => saves(), new: newGame, daily: goDaily, codex: () => codex(), tal: () => Ha.talents(), prof: profile, help, gift, set: settings }[d.m]();
    if (Ha.click(d)) return;
    if (d.c) setup.cmd = d.c; if (d.d) setup.diff = +d.d; if (d.ar) setup.arena = d.ar;
    store.set('setup', setup); const y = $('#menu').scrollTop; renderMenu(); $('#menu').scrollTop = y;
  });
  /* Das Dorf ist das Hauptmenü, das alte Menü bleibt über die Einstellungen erreichbar */
  const lauf = () => { const g = store.get('save', null); return g ? K.label(g.r) : ''; };
  AB.Dorf.start({ M, setup, Ha, toast, esse, save: () => saveMeta(), male: portraits, ruht: () => !G && $('#modal').hidden && !$('#intro'), wartet: () => M.esse === 1, befreit: () => { M.esse = 2; saveMeta(); },
    stand: () => ({ lauf: lauf(), slots: slots().filter(Boolean).length, tag: daily(), tagPlatz: M.daily[today()] || 0, neu: { halle: M.gear.box.length || Object.values(CMDS).some((x) => x.lvl <= AB.accLevel(M.xp).l && Ha.can(x.id)), schmiede: AB.caps(M) >= AB.WISH.cost, baum: M.games > 0 && !M.daily[today()] } }) });
  /* Titelbild: Sam vor dem Drachen, darüber Schnee oder Glut der gewählten Arena */
  let key = '', art = null, mt = 0;
  function menuFrame(dt) {
    if (AB.Dorf.auf()) return AB.Dorf.takt(dt);
    const c = $('#mbg'); if (!c) return; if (!M.set.calm) mt += dt; const w = innerWidth, h = innerHeight, r = Math.min(2, devicePixelRatio || 1), A = arena(), S = AB.Scene, th = S.TH[A.id] || S.TH.weihnacht, wide = w > 1000;
    if (c.width !== Math.round(w * r) || c.height !== Math.round(h * r)) { c.width = Math.round(w * r); c.height = Math.round(h * r); key = ''; }
    const cx = wide ? (380 + w - 420) / 2 : w * 0.72, fy = h * 0.9, k = Math.min(h / 800, w / 1180), x = c.getContext('2d');
    if (key !== w + 'x' + h + A.id) {
      key = w + 'x' + h + A.id; art = document.createElement('canvas'); art.width = c.width; art.height = c.height; const y = art.getContext('2d'); y.scale(r, r);
      S.sky(y, th, 0, w, 0, h * 0.66, 2.1 * k);
      const q = 7, D = Art.sprite('urdrache', 0, 2, q), m = document.createElement('canvas'); m.width = D.width; m.height = D.height; const mx = m.getContext('2d'); mx.drawImage(D, 0, 0); mx.globalCompositeOperation = 'source-atop'; mx.globalAlpha = 0.74; const g = mx.createLinearGradient(0, D.height * 0.35, 0, D.height * 0.9); g.addColorStop(0, th.hill[2]); g.addColorStop(1, th.hill[1]); mx.fillStyle = g; mx.fillRect(0, 0, m.width, m.height);
      const s = 5.6 * k; y.save(); y.translate(cx + 84 * k, h * 0.76); y.scale(-s, s); y.shadowColor = th.sky[2]; y.shadowBlur = 40; y.drawImage(m, -Art.OX, -Art.OY, Art.W, Art.H); y.restore();
      const l = y.createLinearGradient(0, h * 0.7, 0, h); l.addColorStop(0, th.land[0]); l.addColorStop(1, th.land[2]); y.fillStyle = l; y.beginPath(); y.moveTo(0, h * 0.8); y.quadraticCurveTo(w * 0.25, h * 0.7, cx - 120 * k, h * 0.79); y.quadraticCurveTo(cx, h * 0.83, cx + 170 * k, h * 0.78); y.quadraticCurveTo(w * 0.85, h * 0.71, w, h * 0.79); y.lineTo(w, h); y.lineTo(0, h); y.fill();
      const v = y.createLinearGradient(0, 0, w, 0); v.addColorStop(0, 'rgba(9,14,36,.86)'); v.addColorStop(wide ? 0.34 : 0.7, 'rgba(9,14,36,0)'); y.fillStyle = v; y.fillRect(0, 0, w, h);
    }
    x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(art, 0, 0); x.setTransform(r, 0, 0, r, 0, 0);
    const G2 = AB.Fx.glow, s = 5.6 * k; x.save(); x.globalCompositeOperation = 'lighter'; G2(x, cx + 84 * k - 27 * s, h * 0.76 - 67 * s, 30 * k, '#ffb02a', 0.75 + 0.25 * Math.sin(mt * 1.3)); G2(x, cx, fy - 120 * k, 270 * k, '#ff6a2a', 0.34 + 0.05 * Math.sin(mt * 2)); x.restore();
    S.air(x, A, mt, 0, 0, w, h, 0);
    x.save(); x.fillStyle = 'rgba(8,8,34,.5)'; x.beginPath(); x.ellipse(cx + 12 * k, fy, 150 * k, 22 * k, 0, 0, 7); x.fill(); const b = Math.sin(mt * 1.7) * 0.008; x.translate(cx, fy); x.scale(1 - b, 1 + b); Art.draw(x, 'sam', 2.6 * k, 1, 0, 3, Math.min(8, Math.ceil(2.6 * k * r))); x.restore();
    S.air(x, A, mt, 0, 0, w, h, 1); x.globalAlpha = 1;
  }

  /* Weihnachtsgruß bei jedem Start, dazu jederzeit über das Menü */
  const filmVol = () => Math.min(1, Math.max(M.set.sfx, M.set.music) * 1.6);
  function gift() {
    M.gift = 1; saveMeta();
    modal('<div class="win gift"><div class="bd"><canvas data-p="sam:400:230:3:1"></canvas><h2>Frohe Weihnachten, Sam!</h2><p>Dieses Spiel gibt es nur einmal, und du spielst darin die Hauptrolle. Hol dir die Krone. Die Basecap darfst du natürlich aufbehalten.</p><p class="from">Von Kim</p><button class="btn pri" data-close data-ok>Auspacken <kbd>Leertaste</kbd></button></div></div>', { id: 'gift' });
  }

  /* ═════════ Start ═════════ */
  V.init(board); audio(); renderMenu(); requestAnimationFrame(frame);
  let neu = null; try { neu = sessionStorage.getItem('sk_neu'); sessionStorage.removeItem('sk_neu'); } catch (e) { /* ohne Meldung weiter */ }
  if (neu) toast('Dein Fortschritt ist da.'); else AB.Intro.play({ vol: filmVol() }, gift);
  /* Zugriff für Tests in der Browserkonsole */
  AB.debug = { get G() { return G; }, get st() { return st; }, get F() { return F; }, fight, begin, enter: (g) => { G = g; G.log = G.log || {}; enter(); }, render };
})(globalThis.AB);
