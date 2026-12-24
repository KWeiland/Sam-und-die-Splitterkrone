/* Baut den Dorf-Entwurf als eine einzelne Datei: node tools/dorf-entwurf.js */
const fs = require('fs'), path = require('path'), W = path.join(__dirname, '..'), lies = (f) => fs.readFileSync(path.join(W, f), 'utf8');
const s = lies('dorf.html').replace(/<link rel="stylesheet" href="([^"]+)">/g, (_, f) => '<style>\n' + lies(f) + '</style>').replace(/<script src="([^"]+)"><\/script>/g, (_, f) => '<script>\n' + lies(f).replace(/<\/script/g, '<\\/script') + '</script>');
fs.mkdirSync(path.join(W, 'entwurf'), { recursive: true }); fs.writeFileSync(path.join(W, 'entwurf', 'Weihnachtsdorf-Entwurf.html'), s); console.log(Math.round(s.length / 1024) + ' KB');
