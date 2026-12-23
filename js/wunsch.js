/* Feature-Wünsche beim Schmied: Ab Ruhmstufe 11 gibt es je Stufe einen Kronkorken, mehrere davon ergeben einen Wunsch an Kim.
   Guthaben und Regeln stehen in data-meta.js (AB.WISH, AB.caps), hier sind Fenster und Wunschkarte. Bezahlt wird vor dem Verschicken, verschickt wird nur, was Sam selbst teilt. */
(function (AB) {
  'use strict';
  const A = AB.Art, X = A.kit, { C, starP } = X, W = AB.WISH, CW = 800, CH = 1000;
  const cap = () => { for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2; C(Math.cos(a) * 25, Math.sin(a) * 25, 5.5, '#b8322a', 1.4); } C(0, 0, 25, '#d8402f', 1.6); C(0, 0, 18, '#fff0d0', 1.4); starP(0, 1, 12, '#ffc53a'); };
  let capUrl = ''; const capPic = (s, off) => { capUrl = capUrl || A.studio(72, 72, 2, 36, 36, cap, '#ffc53a').toDataURL(); return '<img src="' + capUrl + '" alt="" draggable="false" class="kk' + (off ? ' aus' : '') + '" style="width:' + s + 'px;height:' + s + 'px">'; };
  A.capPic = capPic;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])), day = (t) => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  const wrap = (x, t, w) => { const out = []; t.split('\n').forEach((p) => { let l = ''; p.split(/\s+/).forEach((q) => { while (x.measureText(q).width > w) { let n = q.length; while (n > 1 && x.measureText(q.slice(0, n)).width > w) n--; if (l) { out.push(l); l = ''; } out.push(q.slice(0, n)); q = q.slice(n); } const z = l ? l + ' ' + q : q; if (x.measureText(z).width > w) { out.push(l); l = q; } else l = z; }); out.push(l); }); return out; };
  /* Wunschkarte als Bild */
  const card = (cv, nr, text, t, open) => {
    cv.width = CW; cv.height = CH; const x = cv.getContext('2d'), H = '"Bahnschrift","DIN Condensed","Avenir Next Condensed","Arial Narrow",sans-serif', INK = '#0a0614'; x.fillStyle = '#132342'; x.fillRect(0, 0, CW, CH);
    x.strokeStyle = 'rgba(8,12,30,.55)'; x.lineWidth = 5; x.beginPath(); for (let i = -CH; i < CW; i += 22) { x.moveTo(i, CH); x.lineTo(i + CH * 0.7, 0); } x.stroke();
    x.fillStyle = INK; x.fillRect(46, 50, 720, 690); x.fillStyle = '#fff6e2'; x.fillRect(36, 38, 720, 690); x.strokeStyle = INK; x.lineWidth = 8; x.strokeRect(36, 38, 720, 690); x.fillStyle = '#e0362a'; x.fillRect(40, 42, 712, 112);
    x.textBaseline = 'alphabetic'; x.fillStyle = '#fff8ea'; x.font = '700 62px ' + H; x.fillText('Feature-Wunsch', 72, 120); x.textAlign = 'right'; x.fillText('Nr. ' + nr, 722, 120); x.textAlign = 'left';
    x.fillStyle = '#6a6454'; x.font = '600 26px "Segoe UI",system-ui,sans-serif'; x.fillText('Von Sam an Kim, ' + day(t), 72, 204);
    let s = 50, L; do { s -= 2; x.font = '600 ' + s + 'px "Segoe UI",system-ui,sans-serif'; L = wrap(x, text || 'Hier steht gleich Dein Wunsch.', 640); } while (L.length * s * 1.28 > 370 && s > 18);
    x.fillStyle = text ? '#17120f' : '#a59d88'; L.slice(0, 26).forEach((l, i) => x.fillText(l, 72, 262 + s * 0.4 + i * s * 1.28));
    const c = A.studio(72, 72, 3, 36, 36, cap, '#ffc53a'); if (!open) for (let i = 0; i < W.cost; i++) x.drawImage(c, 400 - W.cost * 38 + i * 76, 644, 76, 76);
    const k = A.smith('ruhe', 1, 4), sm = A.sprite('sam', 0, 1, 4); x.imageSmoothingQuality = 'high'; x.drawImage(k, 20, 676, 380, 340); x.save(); x.translate(640, 984); x.scale(-1.85, 1.85); x.drawImage(sm, -A.OX, -A.OY, A.W, A.H); x.restore();
    x.fillStyle = '#ffc53a'; x.font = '700 30px ' + H; x.textAlign = 'center'; x.fillText(open ? 'Noch nicht' : 'Bezahlt mit ' + W.cost, 440, 846); x.fillText(open ? 'bezahlt' : 'Kronkorken', 440, 880);
    if (open) { x.save(); x.translate(396, 420); x.rotate(-0.32); x.globalAlpha = 0.3; x.strokeStyle = x.fillStyle = '#c8281e'; x.lineWidth = 10; x.strokeRect(-270, -80, 540, 160); x.font = '700 128px ' + H; x.fillText('ENTWURF', 0, 46); x.restore(); }
    x.textAlign = 'left';
  };

  AB.Wunsch = (c, H) => {
    const { M, modal, Au } = c; let draft = '';
    /* Erst bezahlen, dann verschicken: v = Index eines bezahlten Wunsches. Sein Text und seine Nummer stehen fest, er lässt sich beliebig oft kostenlos senden */
    H.wish = (cmd, n, v) => {
      M.wish = M.wish || []; const paid = M.wish[v], have = AB.caps(M), can = !paid && have >= W.cost, nr = paid ? v + 1 : M.wish.length + 1, lvl = AB.accLevel(M.xp).l, now = paid ? paid.t : Date.now(); let blob = null, tm = 0;
      const text = () => (paid ? paid.x : draft.trim()), say = AB.smithLine(paid ? 'eingeloest' : can ? 'wunsch' : 'korken'), msg = () => 'Feature-Wunsch Nr. ' + nr + ' für „Sam und die Splitterkrone“:\n„' + text() + '“\nBezahlt mit ' + W.cost + ' Kronkorken. Gruß, Sam';
      const old = M.wish.length ? '<h3 class="hh">Bezahlte Wünsche</h3><ol class="wol">' + M.wish.map((w, i) => (i === v ? '' : '<li><b>Nr. ' + (i + 1) + ', ' + day(w.t) + '</b><p>' + esc(w.x) + '</p><button class="btn" data-w="' + i + '">Nochmal senden</button></li>')).reverse().join('') + '</ol>' : '';
      const caps = '<div class="wkk">' + Array.from({ length: W.cost }, (_, i) => capPic(34, i >= have)).join('') + '<b>' + Math.min(have, W.cost) + ' von ' + W.cost + (have > W.cost ? ', ' + have + ' insgesamt' : '') + '</b></div>';
      modal('<div class="win wish"><header><h2>Feature-Wunsch</h2><button class="btn" data-back>Zur Schmiede</button><button class="btn" data-close>Schließen</button></header><div class="bd"><div class="wka"><canvas class="wcv" aria-label="Wunschkarte"></canvas></div><div class="wre">' + caps + '<p class="wsay"><b>Kim:</b> „' + say[0] + '“</p>'
        + (paid ? '<p><b>Nr. ' + nr + ' ist bezahlt.</b> Schick den Wunsch jetzt an Kim. Klappt es nicht, kannst Du ihn jederzeit kostenlos nochmal senden.</p><div class="wb1"><button class="btn pri" data-share hidden>Teilen</button><button class="btn pri" data-copy>Text kopieren</button><button class="btn" data-png>Karte als Bild</button><button class="btn" data-new>Neuer Wunsch</button></div>'
          : can ? '<label for="wtx">Was soll Kim ins Spiel einbauen?</label><textarea id="wtx" maxlength="' + W.max + '" rows="4"></textarea><small class="wz"></small><div class="wb1"><button class="btn pri" data-pay>Für ' + W.cost + ' Kronkorken einlösen</button></div><div class="wb2" hidden><p>Wirklich ' + W.cost + ' Kronkorken bezahlen? Danach steht der Text fest, und Du kannst den Wunsch an Kim schicken.</p><button class="btn pri" data-yes>Ja, bezahlen</button><button class="btn" data-no>Noch nicht</button></div>'
          : '<p>' + (lvl <= W.from ? 'Ab Ruhmstufe ' + (W.from + 1) + ' bekommst Du je Stufe einen Kronkorken. Du bist auf Stufe ' + lvl + '.' : 'Jede neue Ruhmstufe bringt einen Kronkorken. Du bist auf Stufe ' + lvl + '.') + ' Für ' + W.cost + ' Kronkorken darfst Du Dir von Kim etwas Neues für dieses Spiel wünschen.</p>') + (M.wish.length > (paid ? 1 : 0) ? old : '') + '</div></div></div>', { id: 'wish', click: (e) => {
        const d = e.dataset;
        if (d.back != null) { Au.play('click'); return H.forge(cmd, n); } if (d.w != null) { Au.play('click'); return H.wish(cmd, n, +d.w); } if (d.new != null) { Au.play('click'); return H.wish(cmd, n); }
        if (can) {
          const ask = root.querySelector('.wb2'); if (d.no != null) { ask.hidden = true; root.querySelector('.wb1').hidden = false; return; }
          if (!draft.trim()) { Au.play('no'); c.toast('Schreib zuerst Deinen Wunsch auf.'); return tx.focus(); }
          if (d.pay != null) { ask.hidden = false; root.querySelector('.wb1').hidden = true; return ask.scrollIntoView({ block: 'nearest' }); }
          if (d.yes != null && AB.caps(M) >= W.cost) { M.wish.push({ t: now, x: draft.trim().slice(0, W.max) }); draft = ''; c.save(); Au.play('star3'); return H.wish(cmd, n, M.wish.length - 1); }
          return;
        }
        if (!paid) return;
        if (d.share != null) { const f = blob && typeof File === 'function' ? [new File([blob], 'Feature-Wunsch-' + nr + '.png', { type: 'image/png' })] : null, o = f && navigator.canShare && navigator.canShare({ files: f }) ? { files: f, text: msg() } : { text: msg() }; navigator.share(o).catch((x) => c.toast(x && x.name === 'AbortError' ? 'Noch nicht verschickt. Du kannst es kostenlos nochmal versuchen.' : 'Teilen ging nicht. Kopiere den Text stattdessen.')); return; }
        if (d.copy != null) { copy(msg()).then((ok) => c.toast(ok ? 'Kopiert. Füge den Text jetzt in eine Nachricht an Kim ein.' : 'Kopieren ging nicht. Speichere die Karte als Bild.')); return; }
        if (d.png != null) { const a = document.createElement('a'); a.href = cv.toDataURL('image/png'); a.download = 'Feature-Wunsch-' + nr + '.png'; a.click(); }
      } });
      const root = document.querySelector('.wish'), cv = root.querySelector('.wcv'), tx = root.querySelector('#wtx');
      const show = () => { if (!cv.isConnected) return; card(cv, nr, text(), now, !paid); if (paid) cv.toBlob((z) => { blob = z; }, 'image/png'); };
      if (tx) { tx.value = draft; const z = () => { root.querySelector('.wz').textContent = tx.value.length + ' von ' + W.max + ' Zeichen'; }; z(); tx.oninput = () => { draft = tx.value; z(); clearTimeout(tm); tm = setTimeout(show, 250); }; }
      if (paid && navigator.share) { root.querySelector('[data-share]').hidden = false; root.querySelector('[data-copy]').classList.remove('pri'); }
      show();
    };
    const copy = (t) => (navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(t).then(() => true, () => false) : Promise.resolve(false)).then((ok) => { if (ok) return true; const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); let r = false; try { r = document.execCommand('copy'); } catch (e) { /* unten gemeldet */ } a.remove(); return r; });
  };
})(globalThis.AB);
