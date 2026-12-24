/* Baut eine spielbare Vorschau in einer Datei: node tools/vorschau.js Ziel.html [Teststand.json]
   Sie fragt zuerst, womit es losgeht, und läuft ohne Intro-Video. Nur zum Ansehen, nicht für die Webseite. */
const fs = require('fs'), path = require('path'), W = path.join(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(W, f), 'utf8').replace(/\r\n/g, '\n');
const ziel = process.argv[2], stand = process.argv[3] ? JSON.parse(fs.readFileSync(process.argv[3], 'utf8')).alles : null; if (!ziel) throw new Error('Zieldatei fehlt');
const seite = lies('index.html'), js = [...seite.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]), css = [...seite.matchAll(/<link rel="stylesheet" href="([^"]+)">/g)].map((m) => m[1]);
const koerper = seite.slice(seite.indexOf('<body>') + 6, seite.indexOf('<script src=')), sicher = (s) => s.replace(/<\/script/g, '<\\/script');
const start = `(function () {
  var L = null; try { L = window.localStorage; L.setItem('sk_probe', '1'); L.removeItem('sk_probe'); } catch (e) { L = null; }
  /* Sperrt der Browser den Speicher, hält die Vorschau den Stand nur im Fenster */
  if (!L) { var m = {}; var S = { getItem: function (k) { return k in m ? m[k] : null; }, setItem: function (k, v) { m[k] = String(v); }, removeItem: function (k) { delete m[k]; } }; try { Object.defineProperty(window, 'localStorage', { value: S, configurable: true }); L = S; } catch (e) { L = S; } }
  var STAND = ${JSON.stringify(stand ? { meta: stand.meta, setup: stand.setup } : null)}, w = document.getElementById('vorschau'), leer = function () { ['meta', 'setup', 'slots', 'save', 'prev'].forEach(function (k) { L.removeItem('sk_' + k); }); };
  /* Dateien speichern geht in der Vorschau nicht, das soll sie auch sagen */
  var klick = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (!this.download) return klick.call(this); setTimeout(function () { var d = document.createElement('div'), t = document.getElementById('toast'); t.textContent = ''; d.textContent = 'In der Vorschau wird keine Datei gespeichert.'; t.append(d); setTimeout(function () { d.remove(); }, 3500); }, 0); };
  var los = function () { w.remove(); L.setItem('sk_intro', '{"seen":true,"skip":true}'); TEILE.forEach(function (f) { f(); }); };
  if (L.getItem('sk_meta')) w.querySelector('[data-w=weiter]').hidden = false; if (!STAND) w.querySelector('[data-w=viel]').hidden = true;
  w.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (b.dataset.w !== 'weiter') leer(); if (b.dataset.w === 'viel') { L.setItem('sk_meta', JSON.stringify(STAND.meta)); L.setItem('sk_setup', JSON.stringify(STAND.setup)); } los(); });
})();`;
const html = '<!DOCTYPE html>\n<html lang="de">\n<head>\n<meta charset="utf-8">\n<title>Splitterkrone: Dorf als Hauptmenü</title>\n<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">\n<meta name="theme-color" content="#0c1130">\n<style>\n' + css.map(lies).join('\n')
  + '\n#vorschau{position:fixed;inset:0;z-index:95;background:#0c1730;display:grid;place-content:center;gap:12px;padding:20px;text-align:center;overflow:auto}#vorschau h1{font-size:30px}#vorschau p{color:var(--dim);max-width:460px;margin:0 auto 4px;font-size:15px}#vorschau .btn{font-size:18px;padding:13px 20px}</style>\n</head>\n<body>'
  + koerper + '<div id="vorschau"><h1>Vorschau: Dorf als Hauptmenü</h1><p>Dein echter Spielstand bleibt unberührt. Womit möchtest Du anfangen?</p><button class="btn pri" data-w="neu">Ganz neu, so wie Sam</button><button class="btn" data-w="viel">Mit Fortschritt, Ruhmstufe 15</button><button class="btn" data-w="weiter" hidden>Vorschau weiterspielen</button></div>\n<script>\nvar TEILE = [\n'
  + js.map((f) => '/* ' + f + ' */ function () {\n' + sicher(lies(f)) + '\n}').join(',\n') + '\n];\n' + sicher(start) + '\n</script>\n</body>\n</html>\n';
fs.mkdirSync(path.dirname(path.resolve(ziel)), { recursive: true }); fs.writeFileSync(ziel, html); console.log(Math.round(html.length / 1024) + ' KB');
