/* Fenster für den dauerhaften Fortschritt: Talentbaum, Kronen und Relikte, Sonderregeln, Lohn */
(function (AB) {
  'use strict';
  const { CMDS, MUTS, DIFFS, TREES, RELICS } = AB, icon = AB.Art.icon, pc = (x) => Math.round(x * 100) + ' %';
  /* Figur, die neben dem Baum steht */
  const CROWN = ['#c98d5a', '#b9c6d6', '#f2c14e', '#7fd6ff', '#ff6a55'];
  const POS = [[196, 418], [364, 418], [120, 302], [440, 302], [196, 186], [364, 186], [120, 66], [440, 66]], LINK = [[0, 2], [1, 3], [0, 1], [2, 4], [3, 5], [4, 5], [4, 6], [5, 7]];

  AB.Halle = (c) => {
    const { M, setup, modal, win, Au } = c, H = {};
    M.cm = M.cm || {}; M.rel = M.rel || {}; M.seal = M.seal || {}; M.asc = M.asc || 0; M.paid = M.paid || []; M.gear = AB.Gear.migrate(AB.Gear.cleanBag(M.gear || Object.assign({ v: 1 }, AB.Gear.welcome(M))), M);
    /* Gespeicherte Werte prüfen; ältere Siege aus der Chronik zählen nachträglich */
    if (!M.v2) { M.v2 = 1; M.hist.forEach((h) => { if (h.place === 1 && CMDS[h.cmd]) { const m = (M.cm[h.cmd] = M.cm[h.cmd] || { xp: 0, k: -1, t: {} }); m.k = Math.max(m.k, h.diff); } }); }
    H.cm = (id) => { const m = (M.cm[id] = M.cm[id] || { xp: 0, k: -1, t: {} }); m.t = AB.talClean(id, m.t); return m; };
    H.free = (id) => { const m = H.cm(id); return AB.master(m.xp).l - AB.talUsed(id, m.t); };
    H.can = (id) => { const m = H.cm(id); return TREES[id].some((x) => !AB.talWhy(id, m, x)); };
    const crown = (d, on, s) => '<span class="kr' + (on ? ' on' : '') + '" style="--k:' + CROWN[d] + '">' + icon('crown', 'currentColor', s || 20) + '</span>';
    const crowns = (id, s) => DIFFS.map((d, i) => '<span title="' + d.name + '">' + crown(i, H.cm(id).k >= i, s) + '</span>').join('');
    const pay = (mu) => AB.rewardMul(M, setup.diff, mu || setup.muts, H.asc());
    H.asc = () => (setup.diff === 4 ? Math.min(setup.asc || 0, M.asc) : 0);
    H.pay = () => AB.mulTotal(pay());

    /* ── Talentbaum ── */
    let sel = 0;
    H.talents = (id) => {
      const lvl = AB.accLevel(M.xp).l; id = id || setup.cmd; const C = CMDS[id], m = H.cm(id), L = TREES[id], a = AB.master(m.xp), free = H.free(id), why = (x) => AB.talWhy(id, m, x);
      const state = (x) => ((m.t[x.i] || 0) >= x.max ? 'max' : m.t[x.i] ? 'part' : '') + (why(x) ? '' : ' can') + (m.k < AB.ROWCROWN[x.row] ? ' lock' : '');
      const links = LINK.map(([p, q]) => { const A = POS[p], B = POS[q], on = m.t[p] && m.t[q]; return '<path d="M' + A + ' C' + A[0] + ' ' + (A[1] + B[1]) / 2 + ' ' + B[0] + ' ' + (A[1] + B[1]) / 2 + ' ' + B + '" class="' + (on ? 'on' : '') + '"/>'; }).join('');
      const rows = [0, 1, 2, 3].map((r) => { const n = AB.ROWCROWN[r], y = POS[r * 2][1], ok = m.k >= n; return (n >= 0 ? '<div class="gate' + (ok ? ' ok' : '') + '" style="top:' + (y + 58) + 'px"><i></i><span>' + crown(n, ok, 17) + (ok ? DIFFS[n].name : 'Sieg auf ' + DIFFS[n].name) + '</span><i></i></div>' : '') + (r % 2 ? '<b class="or" style="top:' + (y - 11) + 'px">' + (r === 1 && m.k >= 4 ? 'und' : 'oder') + '</b>' : ''); }).join('');
      const node = (x) => '<button class="tn ' + state(x) + (x.row === 3 ? ' big' : '') + '" data-t="' + x.i + '" style="left:' + POS[x.i][0] + 'px;top:' + POS[x.i][1] + 'px" aria-label="' + x.name + '"><span class="hx2">' + icon(x.icon, 'currentColor', x.row === 3 ? 38 : 30) + '</span><small>' + x.name + (x.max > 1 ? ' <em>' + (m.t[x.i] || 0) + '/' + x.max + '</em>' : '') + '</small></button>';
      const info = (x) => { const w = why(x), r = m.t[x.i] || 0; return '<h3>' + icon(x.icon, 'var(--c)', 26) + x.name + '</h3><p>' + x.desc + '</p><p class="w ' + (w ? (r >= x.max ? 'ok' : 'no') : 'go') + '">' + (w || (r ? 'Klicken für Rang ' + (r + 1) : 'Klicken zum Erlernen') + ', kostet ' + x.cost + (x.cost > 1 ? ' Punkte' : ' Punkt')) + '</p>'; };
      const tabs = Object.values(CMDS).map((x) => { const lock = x.lvl > lvl; return '<button class="ct' + (x.id === id ? ' on' : '') + '" data-c="' + x.id + '" style="--c:' + x.col + '" title="' + x.name + (lock ? ', ab Ruhmstufe ' + x.lvl : '') + '" ' + (lock ? 'disabled' : '') + '>' + icon(x.icon, '#fff', 21) + (!lock && H.can(x.id) ? '<i></i>' : '') + '</button>'; }).join('');
      const html = '<div class="win tal" style="--c:' + C.col + '"><header><h2>Talente</h2><div class="cts">' + tabs + '</div><button class="btn" data-hall>Kronen und Relikte</button><button class="btn" data-close>Schließen <kbd>Esc</kbd></button></header><div class="bd"><div class="who"><canvas data-p="' + id + ':270:290:3:1"></canvas><div class="wt"><h2>' + C.name + '</h2><p>' + C.title + '</p></div><div class="ks">' + crowns(id, 25) + '</div><div class="ml">Meisterschaft ' + a.l + '<span>' + (a.l >= AB.TALMAX ? 'vollendet' : a.xp + ' / ' + a.n) + '</span></div><div class="xpb"><i style="width:' + (a.xp / a.n) * 100 + '%"></i></div></div>'
        + '<div class="tree"><svg viewBox="0 0 560 500" width="560" height="500" aria-hidden="true">' + links + '</svg>' + rows + L.map(node).join('') + '</div>'
        + '<div class="ti"><div class="pts"><b>' + free + '</b>' + (free === 1 ? 'freier Talentpunkt' : 'freie Talentpunkte') + '</div><div id="tinfo">' + info(L[sel]) + '</div><div class="tb"><p>Jede Partie mit ' + C.name + ' bringt Meisterschaft. Bessere Plätze, höhere Grade und harte Sonderregeln bringen mehr. ' + (m.k >= 4 ? 'Deine rote Krone erlaubt dir beide Talente der zweiten Reihe.' : 'Mit der Krone der Kronenprüfung darfst du in der zweiten Reihe beide Talente lernen.') + '</p><button class="btn" data-re ' + (Object.keys(m.t).length ? '' : 'disabled') + '>Kostenlos neu verteilen</button></div></div></div></div>';
      modal(html, { id: 'tal', click: (b) => {
        const d = b.dataset; if (d.hall != null) return H.hall(); if (d.c) { sel = 0; Au.play('click'); return H.talents(d.c); }
        if (d.re != null) { m.t = {}; c.save(); Au.play('roll'); return H.talents(id); }
        if (d.t != null) { const x = L[+d.t]; sel = x.i; if (why(x)) { Au.play('no'); const n = document.querySelector('.tn[data-t="' + sel + '"]'); n.classList.remove('nope'); void n.offsetWidth; n.classList.add('nope'); document.querySelector('#tinfo').innerHTML = info(x); return; } m.t[x.i] = (m.t[x.i] || 0) + 1; c.save(); Au.play(x.row === 3 ? 'star3' : 'magic'); H.talents(id); const n = document.querySelector('.tn[data-t="' + sel + '"]'); n.classList.add('new'); n.focus({ preventScroll: true }); }
      } });
      const show = (e) => { const n = e.target.closest && e.target.closest('.tn'); if (n) { sel = +n.dataset.t; document.querySelector('#tinfo').innerHTML = info(L[sel]); } }, w = document.querySelector('.tree'); w.onmouseover = show; w.addEventListener('focusin', show);
    };

    /* ── Kronen und Relikte ── */
    H.hall = () => {
      const have = RELICS.filter((r) => M.rel[r.id]).length, n = Object.keys(CMDS).reduce((s, id) => s + H.cm(id).k + 1, 0), lvl = AB.accLevel(M.xp).l;
      const rel = RELICS.map((r) => { const on = M.rel[r.id]; return '<button class="rl' + (on ? '' : ' no') + (setup.rel === r.id ? ' on' : '') + '" data-r="' + r.id + '" style="--c:' + r.col + '" ' + (on ? '' : 'disabled') + '><span class="orb">' + icon(r.icon, '#fff', 34) + '</span><b>' + r.name + '</b><small>' + r.desc + '</small><u>' + (setup.rel === r.id ? 'Kommt mit' : on ? 'Mitnehmen' : r.how) + '</u></button>'; }).join('');
      const tab = Object.values(CMDS).map((x) => '<button class="kc" data-c="' + x.id + '" ' + (x.lvl > lvl ? 'disabled' : '') + '>' + c.av(x.id) + '<span><b>' + x.name + '</b><small>' + (x.lvl > lvl ? 'ab Ruhmstufe ' + x.lvl : 'Meisterschaft ' + AB.master(H.cm(x.id).xp).l) + '</small></span><span class="ks">' + crowns(x.id, 20) + '</span></button>').join('');
      const seals = Object.values(MUTS).map((m) => '<span class="sl' + (M.seal[m.id] ? ' on' : '') + '" title="' + m.name + (M.seal[m.id] ? '' : ': noch offen') + '">' + icon(m.icon, 'currentColor', 20) + '</span>').join('');
      modal(win('Kronen und Relikte', '<h3 class="hh">Relikte <small>' + have + ' von ' + RELICS.length + ' gefunden, eines darf mit in die Partie</small></h3><div class="rls">' + rel + '</div><h3 class="hh">Kronen <small>' + n + ' von 55. Ein erster Platz zählt auch für alle leichteren Grade.</small></h3><div class="kcs">' + tab + '</div><h3 class="hh">Regelsiegel <small>Gewinne ab „Krieger“ mit einer Sonderregel. Jedes Siegel erhöht deinen Lohn dauerhaft um 2 %.</small></h3><div class="sls">' + seals + '</div>', 'hall'), { id: 'hall', click: (b) => {
        const d = b.dataset; if (d.c) return H.talents(d.c); if (d.r) { setup.rel = setup.rel === d.r ? null : d.r; Au.play('magic'); c.keep(); const y = document.querySelector('#modal .bd').scrollTop; H.hall(); document.querySelector('#modal .bd').scrollTop = y; }
      } });
    };

    /* ── Sonderregeln ── */
    H.rules = () => {
      const card = (m) => '<button class="ru' + (setup.muts.includes(m.id) ? ' on' : '') + (m.pay >= 0.2 ? ' hard' : '') + '" data-u="' + m.id + '">' + icon(m.icon, 'currentColor', 30) + '<span><b>' + m.name + '</b><small>' + m.desc + '</small></span><em>+' + pc(m.pay) + '</em>' + (M.seal[m.id] ? '<i title="Siegel verdient">' + icon('star', 'var(--gold)', 15) + '</i>' : '') + '</button>';
      const L = Object.values(MUTS), A = L.filter((m) => m.pay < 0.2), B = L.filter((m) => m.pay >= 0.2), x = pay();
      modal(win('Sonderregeln', '<div class="lohn"><b>+' + pc(x.muts) + '</b><span>Ruhm und Meisterschaft durch ' + setup.muts.length + ' von 3 Regeln</span></div><h3 class="hh">Harte Regeln <small>mehr Risiko, mehr Lohn</small></h3><div class="rus">' + B.map(card).join('') + '</div><h3 class="hh">Andere Partien <small>gelten für alle, der Lohn ist kleiner</small></h3><div class="rus">' + A.map(card).join('') + '</div>', 'hall'), { id: 'rules', click: (b) => {
        const u = b.dataset.u; if (!u) return; const i = setup.muts.indexOf(u); if (i >= 0) setup.muts.splice(i, 1); else if (setup.muts.length < 3) setup.muts.push(u); else { Au.play('no'); return c.toast('Höchstens 3 Regeln. Nimm zuerst eine heraus.'); }
        Au.play('click'); c.keep(); const y = document.querySelector('#modal .bd').scrollTop; H.rules(); document.querySelector('#modal .bd').scrollTop = y; } });
    };

    /* ── Bereich im Hauptmenü ── */
    H.menu = () => {
      const R = AB.RELIC[setup.rel], f = H.free(setup.cmd), x = pay();
      return { tal: '<button class="btn mt' + (H.can(setup.cmd) ? ' hot' : '') + '" data-h="talents">' + icon('star', 'currentColor', 16) + 'Talente' + (f ? '<b>' + f + '</b>' : '') + '</button><button class="btn mt" data-h="hall">' + icon(R && M.rel[setup.rel] ? R.icon : 'crown', R ? R.col : 'currentColor', 16) + (R && M.rel[setup.rel] ? R.name : 'Kein Relikt') + '</button>' + H.gearBtn(),
        rules: '<button class="btn mt wide2" data-h="rules">' + (setup.muts.length ? setup.muts.map((m) => icon(MUTS[m].icon, 'currentColor', 16) + MUTS[m].name).join(' ') : 'Ohne Sonderregeln') + '<span>' + (setup.muts.length ? '+' + pc(x.muts) : 'auswählen') + '</span></button>',
        asc: setup.diff === 4 && M.asc ? '<div class="asc"><button data-as="-1" aria-label="Kronenlast senken">−</button><b>Kronenlast ' + H.asc() + '</b><button data-as="1" aria-label="Kronenlast erhöhen">+</button><small>' + (H.asc() ? AB.ASC[H.asc() - 1].d + (H.asc() > 1 ? ' Dazu alle vorigen Stufen.' : '') : 'Frei bis Stufe ' + M.asc) + '</small></div>' : '',
        pay: '<div class="pay"><span>Lohn je Partie</span><b>×' + AB.mulTotal(x).toFixed(2).replace('.', ',') + '</b></div>', crown: H.cm(setup.cmd).k };
    };
    H.click = (d) => { if (d.h) { H[d.h](); return 1; } if (d.as) { setup.asc = Math.max(0, Math.min(M.asc, H.asc() + +d.as)); return 0; } return 0; };
    H.opts = (cmd) => ({ tal: H.cm(cmd).t, rel: M.rel[setup.rel] ? setup.rel : null, gear: AB.Gear.worn(M.gear, cmd) });
    Object.assign(H, AB.GearUI(c, H));

    /* ── Abrechnung: verändert M und liefert, was neu ist ── */
    H.settle = (G, p, place, base) => {
      const out = { again: M.paid.includes(G.seed), neu: [] }, m = H.cm(p.cmd), x = AB.rewardMul(M, G.diff, G.muts, G.asc), l0 = AB.master(m.xp).l;
      out.gain = out.again ? 0 : Math.round(base * AB.mulTotal(x) * (G.daily ? 1.5 : 1)); if (out.again) return out;
      M.paid.push(G.seed); M.paid = M.paid.slice(-80); m.xp += out.gain; const l1 = AB.master(m.xp).l; out.x = x;
      if (l1 > l0) out.neu.push(['star', CMDS[p.cmd].col, (l1 - l0 === 1 ? 'Ein neuer Talentpunkt' : l1 - l0 + ' neue Talentpunkte') + ' für ' + CMDS[p.cmd].name]);
      { const t = AB.Gear.boxFor(out.gain); if (t >= 0) { M.gear.box.push([t, Math.floor(Math.random() * 4e9) + 1, p.cmd]); out.box = t; out.neu.push(['chest', AB.Gear.BOXCOL[t], AB.Gear.BOX[t].name + ' mit Ausrüstung']); } }
      if (place === 1) {
        if (G.diff > m.k) { if (G.diff >= 1) { M.gear.box.push([4, Math.floor(Math.random() * 4e9) + 1, p.cmd]); out.box = 4; out.neu.push(['chest', AB.Gear.BOXCOL[4], 'Erbtruhe für ' + CMDS[p.cmd].name]); } m.k = G.diff; out.neu.push(['crown', CROWN[G.diff], 'Krone „' + DIFFS[G.diff].name + '“ für ' + CMDS[p.cmd].name]); }
        if (G.diff >= 1) G.muts.forEach((u) => { if (!M.seal[u]) { M.seal[u] = Date.now(); out.neu.push([MUTS[u].icon, '#ffc53a', 'Regelsiegel „' + MUTS[u].name + '“']); } });
        if (G.diff === 4 && M.asc < 10 && (G.asc || 0) >= M.asc) { M.asc = (G.asc || 0) + 1; out.neu.push(['flame', '#ff6a55', 'Kronenlast ' + M.asc + ' steht dir offen']); }
      }
      const g = { place, diff: G.diff, muts: G.muts.length, asc: G.asc || 0 };
      RELICS.forEach((r) => { if (!M.rel[r.id] && r.test(M, g)) { M.rel[r.id] = Date.now(); if (!setup.rel) { setup.rel = r.id; c.keep(); } out.neu.push([r.icon, r.col, 'Relikt „' + r.name + '“: ' + r.desc]); } });
      return out;
    };
    return H;
  };
})(globalThis.AB);
