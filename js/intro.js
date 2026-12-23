/* Intro-Video vor dem Spiel: jederzeit überspringbar, fragt nach dem ersten Mal, ob es künftig wegbleiben soll */
(function (AB) {
  'use strict';
  const KEY = 'sk_intro', I = (AB.Intro = {});
  const get = () => { try { const o = JSON.parse(localStorage.getItem(KEY)) || {}; return { seen: !!o.seen, skip: !!o.skip }; } catch (e) { return { seen: false, skip: false }; } };
  const set = (o) => { try { localStorage.setItem(KEY, JSON.stringify(Object.assign(get(), o))); } catch (e) { /* dann läuft es beim nächsten Mal wieder */ } };
  I.skip = () => get().skip; I.setSkip = (on) => set({ seen: true, skip: !!on });
  /* In der Einzeldatei steckt das Video als Text im Skript, daraus wird hier eine Datei im Speicher */
  const source = () => {
    if (!AB.INTRO) return 'video/intro.mp4';
    const b = atob(AB.INTRO), a = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return URL.createObjectURL(new Blob([a], { type: 'video/mp4' }));
  };
  /* again: aus den Einstellungen geöffnet, dann ohne Nachfrage. done läuft immer genau einmal */
  I.play = (o, done) => {
    if (!o.again && get().skip) return done();
    const el = document.createElement('div'), url = source(); el.id = 'intro';
    el.innerHTML = '<video playsinline preload="auto" aria-label="Weihnachtliches Intro"></video><button class="istart" data-i="play" hidden><svg viewBox="0 0 24 24" width="46" height="46" aria-hidden="true"><path fill="currentColor" d="M6 3l15 9-15 9z"/></svg><b>Intro abspielen</b></button><button class="btn iskip" data-i="skip">Überspringen <kbd>Esc</kbd></button><div class="iask" tabindex="-1" hidden><h2>Intro künftig überspringen?</h2><p>In den Einstellungen kannst du das jederzeit ändern und das Intro noch einmal ansehen.</p><div class="choices"><button class="btn pri" data-i="never">Immer überspringen</button><button class="btn" data-i="keep">Weiterhin zeigen</button></div></div>';
    const v = el.querySelector('video'), q = (s) => el.querySelector(s), start = q('.istart'), ask = q('.iask'); let over = 0;
    const EV = ['pointerdown', 'pointerup', 'click', 'keydown', 'keyup'];
    const quit = () => { if (over === 2) return; over = 2; EV.forEach((n) => removeEventListener(n, on, true)); v.pause(); v.removeAttribute('src'); v.load(); if (AB.INTRO) URL.revokeObjectURL(url); el.remove(); done(); };
    const end = () => { if (over) return; over = 1; v.pause(); if (o.again || get().seen) return quit(); set({ seen: true }); q('.iskip').hidden = start.hidden = true; ask.hidden = false; ask.focus(); };
    const play = () => { start.hidden = true; const p = v.play(); if (p) p.catch((e) => { if (!over && e.name === 'NotAllowedError') { start.hidden = false; start.focus(); } }); };
    /* Solange das Intro offen ist, bekommt das Spiel darunter keine Eingaben */
    function on(e) {
      e.stopPropagation();
      if (e.type === 'click') { const b = e.target.closest && e.target.closest('[data-i]'), d = b && b.dataset.i; if (d === 'play') play(); else if (d === 'skip') end(); else if (d === 'never' || d === 'keep') { set({ skip: d === 'never' }); quit(); } }
      if (e.type === 'keydown' && e.key === 'Escape') { e.preventDefault(); if (over) quit(); else end(); }
      if (e.type === 'keydown' && e.key === ' ' && !over && !(e.target.closest && e.target.closest('[data-i]'))) { e.preventDefault(); if (v.paused) play(); else end(); }
    }
    EV.forEach((n) => addEventListener(n, on, true));
    v.volume = Math.min(1, Math.max(0, o.vol)); v.muted = !o.vol;
    v.onended = end; v.onerror = () => { if (!over) quit(); };
    document.body.append(el); v.src = url;
    if (matchMedia('(orientation:portrait) and (pointer:coarse)').matches) start.hidden = false; else play();
  };
})(globalThis.AB);
