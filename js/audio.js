/* Klänge und Musik entstehen live über Web Audio, ohne Tondateien. */
(function (AB) {
  'use strict';
  const A = (AB.Audio = { sfx: 0.5, music: 0.3 });
  let ctx = null, out, mus, last = {}, step = 0, timer = null, mood = 0;
  A.init = () => {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const X = window.AudioContext || window.webkitAudioContext; if (!X) return;
    ctx = new X(); out = ctx.createGain(); mus = ctx.createGain();
    const c = ctx.createDynamicsCompressor(); out.connect(c); mus.connect(c); c.connect(ctx.destination);
    A.set(); timer = setInterval(tune, 300);
  };
  A.set = () => { if (!ctx) return; out.gain.value = A.sfx; mus.gain.value = A.music * 0.55; };
  const tone = (f, t, d, type, v, to, dest) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + d); o.connect(g); g.connect(dest || out); o.start(t); o.stop(t + d + 0.02);
  };
  let nb;
  const noise = (t, d, v, f, q) => {
    if (!nb) { nb = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const a = nb.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = nb; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q || 1;
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * 0.5); s.stop(t + d);
  };
  const S = {
    buy: (t) => { tone(520, t, 0.09, 'triangle', 0.3); tone(780, t + 0.06, 0.13, 'triangle', 0.28); },
    sell: (t) => { [900, 1200, 1500].forEach((f, i) => tone(f, t + i * 0.05, 0.12, 'sine', 0.2)); },
    roll: (t) => { for (let i = 0; i < 5; i++) noise(t + i * 0.035, 0.05, 0.25, 1500 + i * 350, 4); },
    drop: (t) => { tone(170, t, 0.12, 'sine', 0.5, 80); noise(t, 0.05, 0.2, 700); },
    pick: (t) => tone(360, t, 0.06, 'triangle', 0.2, 480),
    item: (t) => { tone(1250, t, 0.18, 'sine', 0.2); tone(1870, t + 0.05, 0.25, 'sine', 0.14); },
    forge: (t) => { noise(t, 0.12, 0.4, 3200, 6); tone(1400, t, 0.3, 'square', 0.07); tone(2100, t + 0.08, 0.35, 'sine', 0.14); },
    star2: (t) => [523, 659, 784].forEach((f, i) => tone(f, t + i * 0.07, 0.3, 'triangle', 0.3)),
    star3: (t) => [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, t + i * 0.09, 0.55, 'triangle', 0.32)),
    level: (t) => [392, 523, 659].forEach((f, i) => tone(f, t + i * 0.08, 0.32, 'sawtooth', 0.11)),
    no: (t) => tone(150, t, 0.14, 'square', 0.12, 110),
    click: (t) => tone(620, t, 0.035, 'square', 0.07),
    start: (t) => { tone(196, t, 0.5, 'sawtooth', 0.16); tone(294, t + 0.12, 0.5, 'sawtooth', 0.14); noise(t, 0.3, 0.2, 300); },
    win: (t) => [392, 494, 587, 784].forEach((f, i) => tone(f, t + i * 0.11, 0.5, 'triangle', 0.32)),
    lose: (t) => [330, 294, 233].forEach((f, i) => tone(f, t + i * 0.17, 0.5, 'triangle', 0.3)),
    hit: (t) => noise(t, 0.05, 0.16, 900 + Math.random() * 900, 1.5),
    crit: (t) => { noise(t, 0.09, 0.3, 2200, 2); tone(230, t, 0.09, 'square', 0.09, 90); },
    cast: (t) => { tone(430 + Math.random() * 200, t, 0.25, 'sine', 0.16, 1000); },
    boom: (t) => { tone(120, t, 0.4, 'sine', 0.5, 38); noise(t, 0.28, 0.32, 260); },
    zap: (t) => { noise(t, 0.1, 0.28, 4200, 3); tone(1800, t, 0.1, 'sawtooth', 0.06, 300); },
    heal: (t) => tone(880, t, 0.22, 'sine', 0.1, 1175),
    die: (t) => { tone(210, t, 0.25, 'triangle', 0.22, 60); noise(t, 0.12, 0.15, 500); },
    magic: (t) => [659, 880, 1109, 1319].forEach((f, i) => tone(f, t + i * 0.06, 0.45, 'sine', 0.15)),
  };
  const gap = { hit: 0.05, crit: 0.06, cast: 0.08, boom: 0.12, zap: 0.08, heal: 0.15, die: 0.06 };
  A.play = (n) => { if (!ctx || !S[n] || A.sfx <= 0) return; const t = ctx.currentTime; if (t - (last[n] || 0) < (gap[n] || 0.02)) return; last[n] = t; S[n](t); };
  A.mood = (m) => (mood = m);
  /* Kleine, endlose Harfenfigur; im Kampf tiefer und mit Puls. */
  const CH = [[0, 3, 7, 10], [-4, 0, 3, 7], [-2, 2, 5, 9], [-5, -2, 2, 7]], hz = (n) => 220 * Math.pow(2, n / 12);
  function tune() {
    if (ctx.state !== 'running' || A.music <= 0 || document.hidden) return;
    const t = ctx.currentTime + 0.05, c = CH[Math.floor(step / 16) % 4], i = step % 16;
    if (i === 0) { tone(hz(c[0] - 24), t, 4.4, 'sine', 0.32, 0, mus); tone(hz(c[2] - 12), t, 4.2, 'triangle', 0.07, 0, mus); }
    if (mood && i % 4 === 0) tone(hz(c[0] - 24), t, 0.16, 'triangle', 0.3, hz(c[0] - 36), mus);
    if (Math.random() < (mood ? 0.72 : 0.5)) tone(hz(c[(i * 3 + (step >> 5)) % 4] + (Math.random() < 0.3 ? 24 : 12)), t, 1.1, 'triangle', 0.11, 0, mus);
    step++;
  }
})(globalThis.AB);
