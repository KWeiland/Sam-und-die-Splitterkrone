/* Die Schmiede: Kim steht am Amboss, redet mit Sam und schmiedet Eigenschaften der Ausrüstung um.
   Regeln und Kosten stehen in gear.js (Ge.reforge, Ge.reforgeCost), hier ist nur Bild, Gespräch und Bedienung. */
(function (AB) {
  'use strict';
  const Ge = AB.Gear, A = AB.Art, X = A.kit, { P, C, L, Q2, glow, at, blade, two, INK } = X, { CMDS } = AB, icon = A.icon;

  /* ───────── Gespräche: [Kim, Sams Antwort] ───────── */
  const TALK = (AB.SMITHTALK = {
    hallo: [
      ['Ah, Sam. Was hast Du diesmal kaputt gemacht?', 'Nichts. Das war schon so.'],
      ['Familienrabatt? Klar. Du zahlst das Doppelte.', 'Dann komm ich morgen mit falschem Bart wieder.'],
      ['Die Kappe schmiede ich nicht um. Die ist inzwischen angewachsen.', 'Die Kappe war auch nie im Angebot.'],
      ['Komm rein. Nichts anfassen. Sam. NICHTS anfassen.', 'Ich guck doch nur. Mit den Händen.'],
      ['Willkommen in der besten Schmiede weit und breit. Es gibt nur die eine.', 'Dann ist sie auch die schlechteste.'],
      ['Du schon wieder? Ich hatte das Schild extra auf „Geschlossen“ gedreht.', 'Hab ich zurückgedreht.'],
    ],
    schlag: [
      ['Ich hau jetzt drauf und tu so, als wäre das Absicht.', 'Machst Du das nicht immer so?'],
      ['Halt mal kurz. Nein, nicht am glühenden Ende.', 'Sag das doch VORHER.'],
      ['Vertrau mir, ich hab das schon mal gesehen. Also, von Weitem.', 'Von wie weit genau?'],
      ['Geh mal einen Schritt zurück. Noch einen. Perfekt, jetzt stehst Du im Weg.', 'Ich steh da, wo es warm ist.'],
      ['Das Geräusch eben war normal. Glaub ich.', 'Welches von den dreien?'],
    ],
    gut: [
      ['Siehst Du? Das Talent liegt in der Familie. Größtenteils bei mir.', 'Und das gute Aussehen bei mir.'],
      ['Das ist so gut, das behalte ich eigentlich lieber selbst.', 'Finger weg. Bezahlt ist bezahlt.'],
      ['Guck nicht so. Ich bin selbst überrascht.', 'Das beruhigt mich jetzt gar nicht.'],
      ['Rahm es Dir ein. Oder zieh es an, geht auch.', 'Na gut. Ausnahmsweise: Respekt.'],
    ],
    schlecht: [
      ['Das gehört so. Das ist jetzt modern.', 'Modern hieß früher mal kaputt.'],
      ['Umtausch ausgeschlossen. Heulen erlaubt.', 'Ich heule nicht. Das ist der Rauch.'],
      ['Ich sag Mama nichts, wenn Du nichts sagst.', 'Mein Schweigen kostet extra.'],
      ['Das war der Hammer. Ganz klar der Hammer.', 'Den Hammer hältst Du.'],
    ],
    leer: [
      ['Schön, dass Du da bist. Und wo ist das, was ich schmieden soll?', 'Ich dachte, Du bringst was mit.'],
      ['Du hast ja gar nichts dabei. Luft schmiede ich nicht um. Hab ich versucht.', 'Und, wie war’s?'],
      ['Leere Hände, große Kappe. Spiel erst mal eine Partie, dann reden wir.', 'Ich wollte nur gucken, ob Du arbeitest.'],
      ['Ohne Ausrüstung steh ich hier nur warm rum.', 'Das machst Du aber sehr gut.'],
    ],
    arm: [
      ['Anschreiben? Bei Dir? Ich kenn Dich, seit Du laufen kannst.', 'Eben. Weglaufen kann ich also auch.'],
      ['Komm wieder, wenn Du reich bist. Oder wenigstens Erster.', 'Erster werd ich sowieso.'],
      ['Dafür bekommst Du bei mir höchstens den Griff.', 'Dann nehm ich zwei Griffe.'],
    ],
    letzter: [['Letzter Platz? Am Hammer lag es nicht.', 'Ich hab den anderen nur Vorsprung gelassen.']],
    verloren: [['Ich hab zugeschaut. Ich hab dann weggeschaut.', 'Dann hast Du das Beste verpasst.']],
    erster: [
      ['Erster? Du? Zeig mal die Krone. Ist die echt?', 'Echter als Dein Meisterbrief.'],
      ['Schau an, der Sieger. Glaub nicht, dass es deshalb billiger wird.', 'Ein Versuch war es wert.'],
    ],
    plausch: [
      ['Das ist kein Rauch, das ist Atmosphäre.', 'Deine Atmosphäre brennt in den Augen.'],
      ['Frag ruhig. Ich weiß alles. Außer, wo mein zweiter Handschuh ist.', 'Den such ich jetzt nicht mit.'],
      ['Ich arbeite nicht langsam. Ich arbeite dramatisch.', 'Sehr dramatisch. Ich steh hier seit Stunden.'],
      ['Starr mich nicht so an, sonst triff ich noch besser.', 'Dann starr ich weiter.'],
    ],
    wunsch: [['Ich schau, was sich machen lässt. Das heißt nein. Vielleicht.'], ['Schreib leserlich. Ich bin Schmied, kein Hellseher.'], ['Du hast bezahlt, also muss ich zuhören. So sind die Regeln.']],
    korken: [['Ohne Kronkorken kein Wunsch. Ich hab die Regeln nicht gemacht. Doch, hab ich.'], ['Knöpfe zählen nicht. Ich hab nachgesehen.']],
    eingeloest: [['Ist notiert. Lieferzeit: irgendwas zwischen morgen und nie.'], ['Angenommen. Beschwerden bitte in den Amboss sprechen.']],
    tschuess: [['Mach mich stolz. Oder mach wenigstens nichts kaputt.'], ['Pass auf Dich auf, Kleiner. Den Amboss trägt sonst keiner für mich.']],
  });
  const lastTalk = {};
  /* nie zweimal hintereinander derselbe Spruch */
  const line = (k) => { const T = TALK[k]; let i = Math.floor(Math.random() * T.length); if (i === lastTalk[k] && T.length > 1) i = (i + 1) % T.length; lastTalk[k] = i; return T[i]; }; AB.smithLine = line;

  /* ───────── Kim als Schmied. Füße bei (0,0), Blick nach rechts ───────── */
  const SKIN = '#eab48e', SKD = '#c98a68', HAIR = '#33251f', HAIL = '#5f473b', FADE = '#8d6a56', SHIRT = '#36558f', SHD = '#22365f', LEA = '#9a6236', LED = '#6a3f22', GLOVE = '#5b3a28', STEEL = '#d6e0e8';
  const pen = (c, w, f) => { const g = X.g(); g.beginPath(); f(g); g.strokeStyle = c; g.lineWidth = w; g.lineCap = 'round'; g.lineJoin = 'round'; g.stroke(); };
  const dot = (x, y, rx, ry, c) => { const g = X.g(); g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fillStyle = c; g.fill(); };
  /* mood: 0 ernst, 1 zufrieden, 2 zerknirscht */
  const head = (mood) => {
    P([[-7, -52], [6, -50], [8, -38], [-8, -38]], SKD);
    C(-11.5, -57.5, 3.6, SKIN, 1.6, 4.4); pen(SKD, 1.1, (g) => { g.moveTo(-12.6, -59.5); g.quadraticCurveTo(-10, -58, -11.6, -55.4); });
    /* hohe Stirn, markantes Kinn */
    P([[-10.5, -60], [-11.5, -76, 1, -77], [13.500, -77, 13.200, -63], [13.800, -56, 11.500, -49.500], [9.500, -45, 6.500, -44.200], [2, -43.600, -0.500, -45.200], [-7, -48.500, -9.500, -54]], SKIN, 0);
    pen('#0a0614', 1.7, (g) => { g.moveTo(13.300, -68); g.quadraticCurveTo(13.900, -56, 11.500, -49.500); g.quadraticCurveTo(9.500, -45, 6.500, -44.200); g.quadraticCurveTo(2, -43.600, -0.500, -45.200); g.quadraticCurveTo(-7, -48.500, -9.300, -53.500); });
    /* sehr kurze Seiten, oben länger und nach hinten zur Seite gekämmt */
    P([[-11, -57.5], [-14, -68, -9, -76], [-3, -78, -3.500, -72], [-6.500, -68, -6, -63], [-8, -61, -8.400, -57]], FADE, 0);
    P([[-12, -68], [-16, -76, -9.500, -80], [-3, -85.500, 5, -83], [13.500, -82, 14, -74.500], [13.500, -72, 12, -71.500], [8, -76.500, 0, -75], [-6, -74, -8, -67.500]], HAIR);
    [[10.5, -76, 2, -81.500, -8.500, -76.500], [6, -76, -2, -79.500, -10.500, -73], [12, -77.500, 6, -82, -2, -81]].forEach(([a, b, c, d, e, f]) => pen(HAIL, 1.1, (g) => { g.moveTo(a, b); g.quadraticCurveTo(c, d, e, f); }));
    [[1.800, 2.7], [9.6, 2.300]].forEach(([x, r]) => { dot(x, -60.300, r, 1.9, '#fffaf0'); dot(x + 0.7, -60.200, 1.45, 1.8, '#3c4c58'); dot(x + 0.8, -60.200, 0.7, 0.9, INK); pen(INK, 0.9, (g) => { g.moveTo(x - r, -61.300); g.quadraticCurveTo(x, -62.900, x + r, -61.200); }); });
    /* gerade, dunkle Brauen */
    const q = mood === 2 ? -1.4 : mood === 1 ? 0.6 : 0; pen('#2c1d17', 2.1, (g) => { g.moveTo(-2.300, -64.300 - q * 0.3); g.lineTo(4.700, -64.200 + (mood === 2 ? -1.300 : 0.5)); g.moveTo(7.700, -64.200 + (mood === 2 ? -1.300 : 0.5)); g.lineTo(12.700, -64.500 - q); });
    pen('#a8684c', 1.2, (g) => { g.moveTo(6.6, -60.500); g.lineTo(8.700, -54.700); g.quadraticCurveTo(8, -53.500, 5.700, -53.900); });
    if (mood === 1) { pen(INK, 1.4, (g) => { g.moveTo(2, -50.200); g.quadraticCurveTo(6, -47.300, 10.800, -51.400); }); pen(SKD, 0.9, (g) => { g.moveTo(11.500, -53); g.quadraticCurveTo(12.500, -51.500, 11.500, -50); }); }
    else if (mood === 2) pen(INK, 1.4, (g) => { g.moveTo(2.600, -49.400); g.quadraticCurveTo(5, -51.300, 7, -49.900); g.quadraticCurveTo(8.500, -48.900, 10.300, -50.200); });
    else { pen(INK, 1.4, (g) => { g.moveTo(2.300, -50); g.quadraticCurveTo(6, -49.400, 10.500, -50.300); }); pen('#b5705a', 1.1, (g) => { g.moveTo(4.500, -47.900); g.lineTo(8.500, -48); }); }
    pen(SKD, 0.9, (g) => { g.moveTo(5.800, -45.900); g.lineTo(7.400, -45.900); });
  };
  const torsoK = () => {
    P([[-13, -20], [-1, -20], [-2, -4], [-13, -4]], '#2b3144'); P([[1, -20], [13, -20], [13, -4], [2, -4]], '#2b3144');
    P([[-14, -7], [-2, -7], [-1, 1], [-16, 1]], '#4a3022'); P([[2, -7], [13, -7], [18, 1], [2, 1]], '#4a3022');
    P([[-16, -44], [-8, -49, 0, -48], [9, -49, 16, -44], [15, -18], [-14, -18]], SHIRT); P([[-8, -48], [0, -42, 8, -48], [6, -40, 0, -38], [-6, -40, -8, -48]], SHD, 1.2);
    P([[-9, -39], [10, -39], [13, -26], [16, -5], [1, -2, -14, -5], [-12, -26]], LEA); L(-9, -39, -11, -47, LED, 2.6); L(10, -39, 11, -47, LED, 2.6);
    L(-13, -24, 14, -24, LED, 3.4); P([[-1.5, -26.5], [4.5, -26.5], [4.5, -21.5], [-1.5, -21.5]], '#d9a441', 1); P([[-8, -18], [3, -18], [2, -9], [-7, -9]], LED, 1.2); L(-5, -18, -7, -27, STEEL, 1.6); L(-2, -18, -2, -26, '#c8923e', 1.8);
    [[8, -13], [10, -32], [-5, -33]].forEach(([x, y]) => dot(x, y, 1.1, 0.8, '#4a2a16')); 
  };
  /* Arm aus Ärmel, Unterarm und Handschuh */
  const limb = (sx, sy, ex, ey, hx, hy) => { L(ex, ey, hx, hy, SKIN, 6.6); L(sx, sy, ex, ey, SHIRT, 8.6); C(ex, ey, 4.6, SHD, 1.4); C(hx, hy, 5, GLOVE, 1.8); };
  const hammer = (x, y, a) => at(x, y, 1, () => { L(0, 9, 0, -27, '#a87444', 4); P([[-13, -37], [11, -37], [14, -35], [14, -25], [11, -23], [-13, -23]], '#8b98a6'); P([[-13, -37], [-9, -37], [-9, -23], [-13, -23]], STEEL, 1); P([[-3, -38], [4, -38], [4, -22], [-3, -22]], '#5b6672', 1.2); }, a);
  const POSE = {
    ruhe: (m) => { limb(-13, -42, -18, -30, -9, -22); body(m); limb(13, -42, 21, -33, 24, -44); hammer(24, -44, 0.42); },
    hoch: (m) => { limb(-13, -42, -8, -30, 20, -28); body(m); limb(13, -42, 21, -53, 14, -68); hammer(14, -68, -0.62); },
    tief: (m) => { limb(-13, -42, -6, -30, 20, -27); at(1.5, 1, 1, () => body(m)); limb(13, -42, 9, -30, 18, -44); hammer(18, -44, 1.5); },
  };
  const body = (m) => { torsoK(); head(m); };
  const frames = {}, FW = 190, FH = 170, FX = 84, FY = 150;
  const frame = (pose, m, Q) => { const k = pose + m + '/' + Q; return frames[k] || (frames[k] = A.studio(FW, FH, Q, FX, FY, () => at(0, 0, 1.18, () => POSE[pose](m)), '#ff9a3c')); };
  A.smith = frame;

  /* ───────── Werkstatt ───────── */
  const anvil = () => { P([[-26, 0], [-23, -26], [25, -26], [28, 0]], '#7a4f2c'); L(-25, -8, 27, -8, '#4a3a34', 3); L(-24, -20, 26, -20, '#4a3a34', 3); P([[-20, -26], [-14, -36], [-12, -42], [14, -42], [16, -36], [22, -26]], '#5f6c7c'); P([[-24, -58], [30, -58], [30, -48], [16, -41], [-14, -41], [-20, -46], [-46, -50, -52, -57]], '#8494a6'); P([[-22, -58], [30, -58], [30, -54], [-24, -54]], '#dbe6ee', 0); };
  const EXTRA = {}, extra = (k, w, h, Q, ox, oy, f, c) => EXTRA[k + Q] || (EXTRA[k + Q] = A.studio(w, h, Q, ox, oy, f, c));
  const BW = 940, BH = 440, BY = 384; /* Boden liegt bei y = 0, Bild von -384 bis 56 */
  const room = () => {
    const r = AB.mkRng(24), w = BW / 2 + 10, R = (a, b, c, d, f, l) => P([[a, b], [c, b], [c, d], [a, d]], f, l);
    R(-w, -BY - 10, w, -30, '#2a2c46', 0);
    for (let y = 0; y < 9; y++) for (let x = -w - 40 + (y % 2) * 38; x < w; x += 76) if (AB.rnd(r) < 0.72) { const a = x + AB.rnd(r) * 8, b = -376 + y * 40, z = 60 + AB.rnd(r) * 10; P([[a, b + 4], [a + 5, b], [a + z, b + 1], [a + z + 3, b + 30], [a + z - 6, b + 34], [a + 3, b + 33]], ['#343757', '#2f3250', '#3a3c5a'][AB.rint(r, 3)], 1.4); }
    /* Boden */
    R(-w, -34, w, 70, '#3a2a30', 0); [-34, -18, 4, 32].forEach((y, i) => { R(-w, y, w, y + [15, 21, 27, 30][i], ['#4a3438', '#523a3a', '#5a403c', '#62463e'][i], 1.6); for (let x = -w + AB.rnd(r) * 120; x < w; x += 110 + AB.rnd(r) * 70) L(x, y + 2, x - 3, y + 14 + i * 4, '#24181e', 1.4); });
    /* Esse mit Haube */
    P([[-330, -384], [-190, -384], [-168, -236], [-352, -236]], '#4c4152'); P([[-362, -242], [-158, -242], [-158, -224], [-362, -224]], '#7a6470'); P([[-346, -224], [-318, -224], [-318, -96], [-346, -96]], '#5c4c58'); P([[-202, -224], [-174, -224], [-174, -96], [-202, -96]], '#5c4c58');
    R(-318, -224, -202, -96, '#1a0d14', 1.6); P([[-364, -104], [-156, -104], [-162, -28], [-358, -28]], '#6a5662'); [[-340, -82], [-290, -90], [-240, -80], [-196, -88], [-318, -56], [-262, -54], [-210, -56]].forEach(([x, y]) => P([[x - 18, y - 9], [x + 17, y - 10], [x + 19, y + 9], [x - 17, y + 10]], '#7a6672', 1.4));
    [-300, -278, -256, -236, -218].forEach((x, i) => C(x, -104 - (i % 2) * 5, 13, '#2c1a1e', 1.4)); [[-292, 46], [-262, 74], [-232, 50]].forEach(([x, h], i) => { P([[x - 17, -104], [x - 22, -104 - h * 0.6, x - 3 + i * 3, -104 - h], [x + 6, -104 - h * 0.62, x + 14, -104 - h * 0.7], [x + 24, -120, 17 + x, -104]], '#ff6a1e'); P([[x - 9, -104], [x - 11, -104 - h * 0.4, x + 1, -104 - h * 0.62], [x + 11, -104 - h * 0.34, x + 9, -104]], '#ffd45a', 0); }); glow(-262, -130, 130, '#ff7a1e', 0.75);
    /* Fenster mit Winternacht */
    R(20, -330, 176, -190, '#6a4630'); R(30, -320, 166, -200, '#16265c', 1.4); C(134, -292, 13, '#fff2c8', 0); glow(134, -292, 40, '#ffe9a8', 0.6); P([[30, -200], [30, -232], [58, -252], [82, -228], [112, -258], [142, -230], [166, -244], [166, -200]], '#3a558f', 1.2); P([[44, -242], [58, -252], [70, -240], [58, -243]], '#f0f7ff', 0); P([[98, -244], [112, -258], [127, -244], [112, -247]], '#f0f7ff', 0);
    for (let i = 0; i < 26; i++) dot(34 + AB.rnd(r) * 128, -316 + AB.rnd(r) * 108, 1.5, 1.5, '#e6f0ff'); L(98, -320, 98, -200, '#6a4630', 6); L(30, -262, 166, -262, '#6a4630', 6); P([[12, -196], [184, -196], [184, -184], [12, -184]], '#8a5c3c'); P([[16, -196], [30, -206, 60, -200], [100, -208, 130, -200], [166, -207, 180, -196]], '#f0f7ff', 1.4);
    /* Werkzeug an der Wand */
    L(222, -286, 398, -286, '#7a4f2c', 9); [246, 284, 322, 366].forEach((x) => C(x, -286, 3.400, '#c8923e', 1)); at(246, -236, 1.15, () => { L(0, 30, 0, -34, '#a87444', 4.600); P([[-15, -40], [15, -40], [15, -24], [-15, -24]], '#8b98a6'); }); at(284, -238, 1.15, () => two((s) => { Q2(s * 3, -38, s * -9, -8, s * 7, 34, '#76859a', 4); })); at(322, -236, 1.1, () => { P([[-5, 28], [-6, -22], [0, -40], [6, -22], [5, 28]], STEEL); L(-13, 26, 13, 26, '#d9a441', 4.600); L(0, 28, 0, 42, LED, 5); }); at(366, -240, 1.1, () => { P([[-22, -32], [0, -40, 22, -32], [22, 4, 0, 26], [-22, 4, -22, -32]], '#b8382c'); P([[-4, -34], [4, -34], [4, 20], [0, 24], [-4, 20]], '#ffd45a', 1); L(-20, -12, 20, -12, '#ffd45a', 5); });
    /* Werkbank und Wasserfass */
    P([[226, -112], [452, -112], [452, -96], [226, -96]], '#8a5c3c'); [240, 428].forEach((x) => P([[x, -96], [x + 14, -96], [x + 14, -22], [x, -22]], '#5c3c2a')); P([[276, -112], [280, -138], [322, -138], [326, -112]], '#6f7f92'); P([[340, -112], [340, -126], [404, -126], [404, -112]], '#a87444'); [352, 368, 384].forEach((x) => L(x, -126, x + 2, -146, STEEL, 3.400)); C(420, -120, 8, '#d9a441');
    P([[-444, -100], [-390, -100], [-384, -60, -392, -20], [-442, -20], [-450, -60, -444, -100]], '#8a5c3c'); C(-417, -100, 27, '#4a92b8', 1.8, 7); [-80, -40].forEach((y) => L(-446, y, -388, y, '#4a4a58', 4.600));
    /* Balken mit Lichterkette und Laterne */
    P([[-w, -384], [w, -384], [w, -360], [-w, -360]], '#5c3c2a'); L(-w, -371, w, -371, '#3f281e', 1.6); for (let i = 0; i < 9; i++) { const a = -470 + i * 105; Q2(a, -360, a + 52, -330, a + 105, -360, '#2f5a3c', 2.4); [0.25, 0.5, 0.75].forEach((t, j) => { const x = a + 105 * t, y = -360 + 60 * t * (1 - t), c = ['#ffd45a', '#ff5a4a', '#6fe08a', '#7ab8ff'][(i * 3 + j) % 4]; C(x, y + 5, 3.800, c, 1, 5); glow(x, y + 5, 14, c, 0.8); }); }
    L(-70, -360, -70, -330, '#2a2028', 2.4); P([[-82, -330], [-58, -330], [-54, -298], [-86, -298]], '#ffd77a'); P([[-86, -332], [-70, -344], [-54, -332]], '#4a3a40'); P([[-88, -300], [-52, -300], [-52, -293], [-88, -293]], '#4a3a40'); glow(-70, -314, 60, '#ffcf6a', 0.8);
  };

  /* ───────── Bühne: ein Bild je Takt, endet mit dem Fenster ───────── */
  function stage(cv, S, calm) {
    const x = cv.getContext('2d'), sparks = [], Q = Math.min(2, devicePixelRatio || 1); let old = 0, pic = null, src = '';
    S.sparks = (n) => { for (let i = 0; i < n; i++) sparks.push({ x: 8, y: -64, u: (Math.random() - 0.4) * 330, v: -90 - Math.random() * 230, t: 0, l: 0.35 + Math.random() * 0.55, c: i % 3 ? '#ffb03a' : '#fff0b0' }); };
    const draw = (now) => {
      if (!cv.isConnected) return; requestAnimationFrame(draw); const dt = Math.min(0.05, (now - old) / 1000); old = now;
      const w = cv.clientWidth, h = cv.clientHeight; if (!w || !h) return; if (cv.width !== Math.round(w * Q) || cv.height !== Math.round(h * Q)) { cv.width = Math.round(w * Q); cv.height = Math.round(h * Q); }
      const s = Math.min(w / 370, h / 330), bs = Math.max(s, w / (BW - 10), (h - 30 * s) / BY), fq = s * Q > 1.9 ? 4 : 2.500, t = calm ? 0 : now / 1000; x.setTransform(Q, 0, 0, Q, 0, 0); x.imageSmoothingQuality = 'high';
      const jolt = calm ? 0 : S.jolt * 5; S.jolt = Math.max(0, S.jolt - dt * 6); x.translate(w / 2, h - 34 * s + jolt);
      x.save(); x.translate(58 * s, 0); x.scale(bs, bs); x.drawImage(extra('raum', BW, BH, 1.250, BW / 2, BY, room, '#ff9a3c'), -BW / 2, -BY, BW, BH); x.restore();
      x.scale(s, s); x.globalCompositeOperation = 'lighter'; const fl = 0.2 + (calm ? 0 : 0.05 * Math.sin(t * 7.300) + 0.03 * Math.sin(t * 17)) + S.jolt * 0.25, gr = x.createRadialGradient(-210, -100, 0, -210, -100, 330); gr.addColorStop(0, 'rgba(255,130,40,' + fl + ')'); gr.addColorStop(1, 'rgba(255,90,20,0)'); x.fillStyle = gr; x.fillRect(-480, -400, 960, 460); x.globalCompositeOperation = 'source-over';
      const sh = (a, b, r) => { x.fillStyle = 'rgba(8,4,20,.5)'; x.beginPath(); x.ellipse(a, b, r, r * 0.2, 0, 0, 7); x.fill(); }; sh(-84, 4, 44); sh(4, 12, 46); sh(116, 6, 42);
      const br = Math.sin(t * 2.100) * 0.008, put = (c, X0, Y0, k, W, H, OX, OY, b, f) => { x.save(); x.translate(X0, Y0); x.scale(k * f, k * (1 + b)); x.drawImage(c, -OX, -OY, W, H); x.restore(); };
      put(A.sprite('sam', 0, 1, fq), 118, 4, 1.720, A.W, A.H, A.OX, A.OY, Math.sin(t * 2.300 + 1) * 0.009, -1);
      put(frame(S.pose, S.mood, fq), -84, 2, 1.720, FW, FH, FX, FY, S.pose === 'ruhe' ? br : 0, 1);
      put(extra('amboss', 110, 84, fq, 60, 72, anvil, '#ff9a3c'), 6, 12, 1.050, 110, 84, 60, 72, 0, 1);
      if (S.src !== src) { src = S.src; pic = null; if (src) { const im = new Image(); im.onload = () => { if (S.src === im.src) pic = im; }; im.src = src; src = S.src = im.src; } }
      if (pic) { const hot = S.hot; x.save(); x.translate(6, -70); x.globalCompositeOperation = 'lighter'; const q = x.createRadialGradient(0, 0, 0, 0, 0, 46); q.addColorStop(0, 'rgba(255,150,50,' + (0.3 + hot * 0.6) + ')'); q.addColorStop(1, 'rgba(255,110,30,0)'); x.fillStyle = q; x.fillRect(-50, -50, 100, 100); x.globalCompositeOperation = 'source-over'; x.drawImage(pic, -23, -23, 46, 46); x.restore(); }
      for (let i = sparks.length - 1; i >= 0; i--) { const p = sparks[i]; p.t += dt; if (p.t > p.l) { sparks.splice(i, 1); continue; } p.v += 620 * dt; p.x += p.u * dt; p.y += p.v * dt; if (p.y > 8) { p.y = 8; p.v *= -0.35; p.u *= 0.6; } x.strokeStyle = p.c; x.globalAlpha = 1 - p.t / p.l; x.lineWidth = 2.4; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x - p.u * 0.03, p.y - p.v * 0.03); x.stroke(); } x.globalAlpha = 1;
    };
    requestAnimationFrame((n) => { old = n; draw(n); });
  }

  /* ───────── Fenster ───────── */
  AB.Schmiede = (c, H) => {
    const { M, modal, Au } = c, may = Ge.may; let met = -1;
    H.forge = (cmd, n) => {
      if (!c.esse()) { Au.play('no'); return c.toast('Die Schmiede ist noch eingefroren. Nach Deinem ersten Kampf bricht das Eis.'); }
      const b = M.gear, S = { pose: 'ruhe', mood: 0, jolt: 0, hot: 0, src: '' }, own = (cd, g) => (b.eq[cd] || []).includes(g.n), lvl = AB.accLevel(M.xp).l; let sel = n || 0, row = 0, busy = false, res = null, bo = AB.Ausbau.wirkt(M), root = null, T = [];
      if (!CMDS[cmd]) cmd = c.setup.cmd;
      const list = () => b.list.filter((g) => may(g, cmd)).sort((x, y) => own(cmd, y) - own(cmd, x) || y.q - x.q || y.l - x.l || x.s - y.s || y.n - x.n), cur = () => b.list.find((g) => g.n === sel), $ = (q) => root.querySelector(q), live = () => root && root.isConnected, later = (ms, f) => T.push(setTimeout(() => { if (live()) f(); }, ms));
      const text = (g, a) => Ge.lines(Object.assign({}, g, { a: [a] }), Ge.soul(g) || cmd)[0], pure = (g, a) => { const [lo, hi] = Ge.span(g); return Math.max(0, Math.min(100, Math.round((a[1] - lo) / (hi - lo) * 100))); };
      /* Kim spricht zuerst, Sam antwortet kurz danach */
      const say = (k) => { const [a, z] = line(k), K = $('.sb.kim'), Z = $('.sb.sam'); T.forEach(clearTimeout); T = []; K.lastChild.textContent = '„' + a + '“'; K.classList.remove('on'); Z.classList.remove('on'); void K.offsetWidth; K.classList.add('on'); if (z) later(Math.min(2600, 700 + a.length * 24), () => { Z.lastChild.textContent = '„' + z + '“'; Z.classList.add('on'); }); };
      const panel = () => {
        const Z = list(); if (!cur() || !may(cur(), cmd)) { sel = (Z[0] || { n: 0 }).n; row = 0; res = null; } const g = cur(), old = $('.sli'), y = old ? old.scrollTop : 0, cost = g ? Ge.reforgeCost(g, bo, b) : 0, holt = g && res && !busy && bo.stufe > 1 ? res.c : 0;
        $('.gsc').innerHTML = icon('gem', '#7fd6ff', 18) + b.sc + ' Splitter'; $('.cts').innerHTML = Object.values(CMDS).map((k) => '<button class="ct' + (k.id === cmd ? ' on' : '') + '" data-c="' + k.id + '" style="--c:' + k.col + '" title="' + k.name + '" aria-label="' + k.name + '" ' + (k.lvl > lvl || busy ? 'disabled' : '') + '>' + icon(k.icon, '#fff', 21) + '</button>').join('');
        if (g && row >= g.a.length) row = 0; S.src = g ? (H.gearPic(g, 92).match(/src="([^"]+)"/) || [])[1] || '' : '';
        $('.spa').innerHTML = !g ? '<p class="gw">Für ' + CMDS[cmd].name + ' gibt es noch nichts zu schmieden. Ausrüstung steckt in den Truhen, die Du für beendete Partien bekommst, nur nicht auf dem letzten Platz.</p>' + (b.box.length ? '<button class="btn pri" data-back>Truhen öffnen</button>' : '') : '<div class="sli">' + Z.map((x) => '<button class="gt' + (x.n === sel ? ' on' : '') + (own(cmd, x) ? ' eq' : '') + '" data-g="' + x.n + '" style="--q:' + Ge.Q[x.q].col + '" aria-label="' + Ge.name(x) + '" ' + (busy ? 'disabled' : '') + '>' + H.gearPic(x, 46) + '</button>').join('') + '</div>'
          + '<div class="shd" style="--q:' + Ge.Q[g.q].col + '"><h3>' + Ge.name(g) + '</h3><small>' + Ge.Q[g.q].name + ', ' + Ge.SLOTS[g.s].name + (g.l ? ', Stufe ' + g.l : '') + '</small></div><p class="gw swa">Wähle die Eigenschaft, die neu gewürfelt wird:</p><div class="saf" role="radiogroup">'
          + g.a.map((a, i) => { const R = res && res.i === i ? res : null; return '<button role="radio" aria-checked="' + (i === row) + '" class="sa' + (i === row ? ' on' : '') + (R ? (R.good ? ' gut' : ' schl') : '') + '" data-r="' + i + '" ' + (busy ? 'disabled' : '') + '>' + (R ? '<s>' + text(g, R.old) + '</s>' : '') + '<b>' + text(g, a) + '</b><i class="sq" title="Güte des Wurfs"><u style="width:' + pure(g, a) + '%"></u></i><small>Güte ' + pure(g, a) + ' von 100</small></button>'; }).join('') + '</div>'
          + '<button class="btn pri sgo' + (b.sc < cost ? ' zu' : '') + '" data-hit ' + (busy ? 'disabled' : '') + '>' + (busy ? 'Kim hämmert …' : 'Umschmieden für ' + cost + ' Splitter') + '</button>' + (holt ? '<button class="btn sgz' + (b.sc < holt ? ' zu' : '') + '" data-alt>Alten Wert zurückholen für ' + holt + ' Splitter</button>' : '') + '<p class="gw">' + (bo.stufe > 3 && b.halb ? 'Der erste Versuch nach einer Partie kostet nur die Hälfte. ' : '') + (bo.stufe > 1 ? 'Der alte Wert lässt sich danach nur zurückholen, solange er durchgestrichen dasteht.' : 'Ersetzt den alten Wert sofort.') + ' Jeder weitere Versuch kostet mehr.' + (g.u || g.e ? ' Der besondere Effekt bleibt, wie er ist.' : '') + '</p>';
        const li = $('.sli'); if (li) li.scrollTop = y;
      };
      const hit = () => {
        const g = cur(); if (busy || !g) return; if (b.sc < Ge.reforgeCost(g, bo, b)) { Au.play('no'); S.mood = 0; return say('arm'); }
        const i = row, r = Ge.reforge(b, g, i, AB.mkRng(Math.floor(Math.random() * 4294967295) + 1), bo); if (!r) return Au.play('no');
        /* Ergebnis steht fest und ist gesichert, bevor der Hammer fällt */
        c.save(); const neu = g.a[i]; g.a[i] = r.old; busy = true; res = null; S.mood = 0; try { panel(); } finally { g.a[i] = neu; } say('schlag');
        const N = 3, gap = 620; for (let k = 0; k < N; k++) { later(150 + k * gap, () => { S.pose = 'hoch'; }); later(150 + k * gap + 330, () => { S.pose = 'tief'; S.jolt = 1; S.hot = (k + 1) / N; S.sparks(calm() ? 6 : 16 + k * 10); Au.play('forge'); }); }
        later(150 + N * gap + 250, () => { const good = r.neu[1] > r.old[1]; S.pose = 'ruhe'; S.hot = 0; S.mood = good ? 1 : 2; busy = false; res = { i, old: r.old, good, c: r.c }; panel(); Au.play(good ? 'star2' : 'drop'); const e = $('.sgo'); if (e && !matchMedia('(pointer:coarse)').matches) e.focus({ preventScroll: true }); say(good ? 'gut' : 'schlecht'); });
      }, calm = () => !!M.set.calm || matchMedia('(prefers-reduced-motion:reduce)').matches;
      modal('<div class="win smith"><header><h2>Schmiede</h2><div class="cts"></div><span class="gsc" title="Splitter"></span><button class="btn" data-back>Ausrüstung</button><button class="btn" data-bye>Schließen</button><button data-close hidden></button></header><div class="bd"><div class="sst"><canvas aria-hidden="true"></canvas><button class="stk1" data-talk aria-label="Mit Kim reden" title="Mit Kim reden"></button><button class="btn swb" data-wish title="Feature-Wunsch bei Kim">' + A.capPic(26) + '<span>Wunsch ' + Math.min(AB.caps(M), 99) + '/' + AB.WISH.cost + '</span></button><div class="sb kim" aria-live="polite"><b>Kim</b><span></span></div><div class="sb sam" aria-live="polite"><b>Sam</b><span></span></div></div><div class="spa"></div></div></div>', { id: 'forge', click: (e) => {
        const d = e.dataset, bye = () => c.toast('Kim: „' + line('tschuess')[0] + '“');
        if (d.back != null) { bye(); return H.gear(cmd); } if (d.bye != null) { bye(); return $('[data-close]').click(); } if (busy) return; if (d.wish != null) { Au.play('click'); return H.wish(cmd, sel); }
        if (d.hit != null) return hit(); if (d.alt != null) { const g = cur(); if (!res || !g) return; if (Ge.zurueck(b, g, res.i, res.old, res.c) == null) { Au.play('no'); return say('arm'); } res = null; c.save(); Au.play('forge'); return panel(); } if (d.talk != null) { Au.play('click'); S.mood = 1; return say('plausch'); }
        if (d.c) { cmd = d.c; sel = 0; res = null; if (!list().length) say('leer'); } else if (d.g) { sel = +d.g; row = 0; res = null; } else if (d.r != null) { row = +d.r; res = null; } else return; Au.play('click'); panel();
      } });
      root = document.querySelector('.smith'); panel(); stage($('canvas'), S, calm());
      /* Nach einer neuen Partie redet Kim zuerst über deren Ausgang */
      const last = (M.hist || [])[0], neu = last && met !== M.games; met = M.games; later(350, () => say(!list().length ? 'leer' : neu && last.place === 8 ? 'letzter' : neu && last.place > 4 ? 'verloren' : neu && last.place === 1 ? 'erster' : 'hallo'));
    };
  };
})(globalThis.AB);
