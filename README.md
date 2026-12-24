# Sam und die Splitterkrone

Ein Autobattler für den Browser, Einzelspieler gegen sieben KI-Gegner. Keine Installation, keine Internetverbindung nötig.

**Spielen:** https://kweiland.github.io/Sam-und-die-Splitterkrone/ am PC und am Handy. Zum Entwickeln reicht ein Doppelklick auf `index.html`.

**Auf dem Handy:** https://kweiland.github.io/Sam-und-die-Splitterkrone/ im Browser öffnen und quer halten. Über das Browsermenü lässt sich das Spiel auf den Startbildschirm legen und startet dann wie eine App, auch ohne Netz.

Regeln und Tastenbelegung stehen im Spiel unter „So wird gespielt“ (Taste H).

## Aufbau

| Datei | Inhalt |
|---|---|
| `js/data-units.js` | Einheiten und Fähigkeiten |
| `js/data-traits.js` | Synergien |
| `js/data-items.js` | Bauteile, Gegenstände, Artefakte |
| `js/data-meta.js` | Segen, Kommandanten, Ereignisse, Sonderregeln, Erfolge, Wildnis |
| `js/sim.js` | Kampfsimulation ohne Anzeige |
| `js/game.js` | Runden, Gold, Laden, Auswertung |
| `js/ai.js` | KI-Gegner |
| `js/art.js`, `js/figures.js` | Zeichenhilfen, Licht und Figuren je Sternstufe; eigene Körper, Köpfe und Waffen je Einheit |
| `js/items.js` | gezeichnete Gegenstände |
| `js/heroes.js` | Aussehen, Sternstufen und Zauberbilder der zehn Kommandanten außer Sam |
| `js/evolution.js` | Verwandlung auf Stufe 2 und 3, für jede Einheit einzeln |
| `js/spells.js` | Eigenes Zauberbild je Einheit |
| `js/fx.js`, `js/scene.js` | Licht und Teilchen, Arenen |
| `js/view.js`, `js/audio.js` | Spielfeld, Klang |
| `js/ui.js` | Menüs und Steuerung |
| `css/style.css` | Aussehen, vor allem am PC |
| `css/handy.css` | Aufbau im Querformat (`html.mob`) und Fingerbedienung (`html.touch`) |
| `sw.js`, `manifest.webmanifest`, `icons/` | Start vom Startbildschirm und ohne Netz, nur für die Webseite |

## Werkzeuge (Node.js)

- `node tools/test.js` prüft Inhalte und Regeln
- `node tools/test.js balance 30` lässt KI-Partien laufen und zeigt, was zu stark oder zu schwach ist
- `node tools/schwierigkeit.js 2 40` misst eine Schwierigkeitsstufe, Talente, Kronenlast und Ausrüstung lassen sich anhängen

Mit `index.html?handy` lässt sich der Aufbau fürs Handy am PC ansehen, wenn das Fenster klein genug ist.

Spielstände (Knopf „Speichern“ oder Taste S) und Fortschritt liegen im Speicher des Browsers und lassen sich im Fenster „Spielstände“ als Datei sichern. Die Datei enthält den ganzen Fortschritt samt Spielständen und lässt sich in einem anderen Browser oder auf einem anderen Gerät laden. „Alles zurücksetzen“ in den Einstellungen und bei den Spielständen (nur im Hauptmenü) löscht alles.

## Dauerhafter Fortschritt

- `js/talents.js`: Talentbäume der 11 Kommandanten, Relikte, Kronenlast und die Berechnung des Lohns.
- `js/schmied.js`, `js/wunsch.js`: Schmiede mit Kim (Bild, Gespräche, Umschmieden) und Feature-Wünsche. Preis und Startstufe der Kronkorken in `AB.WISH` (`js/data-meta.js`).
- `js/dorf.js`, `js/dorf-kunst.js`: Weihnachtsdorf als Hauptmenü (Karte und Bilder). Die Häuser öffnen nur vorhandene Fenster. `js/tafelrunde.js`: Heldenhalle mit den freigespielten Kommandanten. Das alte Menü steht in `js/ui.js` und lässt sich in den Einstellungen wieder einschalten. `M.esse` merkt sich, ob die Schmiede frei ist (0 im Eis, 1 erster Kampf vorbei, 2 frei).
- `js/ausbau.js`, `js/ausbau-kunst.js`: Dorfausbau mit Splittern (15 Details, Schmiede in fünf Stufen) und die wachsende Heldenhalle. Preise, Boni und Schritte stehen in `js/ausbau.js`. `node tools/dorfbalance.js 4 0 2200` misst, ob das Spiel dadurch leichter wird. Vorschau mit dem Zusatz `ausbau`.
- `node tools/vorschau.js Ziel.html` baut eine spielbare Vorschau in einer Datei, mit eigenem Spielstand.
- `js/gear.js`: Ausrüstung und Truhen (sechs Plätze, Eigenschaften, Eigenarten, Erbstücke der Kommandanten in `Ge.UNI`, Seltenheiten, Aufwerten, Prüfung). Truhenchancen in `Ge.BOX`, Regel für Erbtruhen in `Ge.heir`; Erwecken doppelter Erbstücke in `Ge.awaken` (Werte je Erweckung oben in `V`, Anteil der Doppelten in `Ge.TWIN`), Seelenbindung in `Ge.wear` und `Ge.bind`, Umschmieden in `Ge.reforge`; das Fenster „Lohn und Beute“ liest dieselben Werte.
- `js/intro.js`: Intro-Video vor dem Start, erwartet `video/intro.mp4`.
- `js/gear-ui.js`: gezeichnete Teile und Truhen, Fenster für Ausrüstung und zum Öffnen.
- `js/halle.js`: Fenster für Talente, Kronen, Relikte und Sonderregeln sowie die Abrechnung nach der Partie.
- Kronen gibt es nur für erste Plätze. Eine Krone gilt auch für alle leichteren Grade und öffnet Reihen im Talentbaum.
- Kein Talent darf die Zinsgrenze von 5 anheben.
- `node tools/schwierigkeit.js` nimmt als weitere Angaben volle Talente (1), Kronenlast und Kommandanten.

## Kommandanten als Einheiten

- Alle elf Kommandanten sind eigene Einheiten (Kennung = Kennung des Kommandanten, `lead` in `js/data-meta.js`). Sie kosten 3, stehen beim Start auf der Bank und haben `solo`: Gegner und Zufallsbelohnungen bekommen sie nie.
- Im Laden liegt nur der eigene Kommandant, dazu Sam für alle Spieler. Der eigene kommt häufiger, zu Beginn jedes Akts ab 2-1 sicher.
- Synergie „Anführer“ (alle außer Sam) wirkt wie Sams „Das Original“: Team +6 % Schaden und Leben.
- Werte in `js/data-units.js`, Aussehen und Zauberbilder in `js/heroes.js`.

## Grafikstil „Graphic Novel“

- `Art.ink` in `js/art.js` gibt Figuren, Gegenständen und Kleinteilen harte Schatten, Schraffur und Tuschekanten. `tusche` in `js/scene.js` macht dasselbe mit den Arenen.
- `ink` braucht ganzzahlige Bildgrößen, sonst wird es sehr langsam.
