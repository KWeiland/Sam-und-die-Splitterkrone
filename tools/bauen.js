/* Packt das ganze Spiel in eine einzige HTML-Datei: node tools/bauen.js */
'use strict';
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), rd = (f) => fs.readFileSync(path.join(root, f), 'utf8');
let h = rd('index.html');
h = h.replace(/<link rel="(manifest|apple-touch-icon)"[^>]*>\r?\n/g, '').replace(/<script>\r?\n\/\* Nur auf der Webseite[\s\S]*?<\/script>\r?\n/, '');
h = h.replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => '<style>\n' + rd(f) + '</style>');
const film = path.join(root, 'video/intro.mp4');
if (fs.existsSync(film)) h = h.replace('<script src="js/intro.js">', () => '<script>AB.INTRO = "' + fs.readFileSync(film).toString('base64') + '";</script>\n<script src="js/intro.js">');
h = h.replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>\n' + rd(f).replace(/<\/script/g, '<\\/script') + '</script>');
fs.writeFileSync(path.join(root, 'Sam-und-die-Splitterkrone.html'), h);
console.log('Sam-und-die-Splitterkrone.html', Math.round(h.length / 1024) + ' KB');
