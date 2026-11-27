# Bewegungs-Handwerk (aus MotionForge, für Maios)

**Stand 25.11.2026.** Quelle: MotionForge `skills/motion-director/references/motion-craft.md` und `skills/qa-review`
(MIT, Commit `a7e53df`). Regeln, die ein im Code gebautes Video davor bewahren, „generiert“ auszusehen.
Maios-Werte stehen dabei, wo sie strenger sind. Die messbaren Punkte prüft `Marketing/cgi/pruefung/` (siehe `README.md`).

## Zeit

- **Halt nach jeder Ankunft:** 0,4–0,8 s, in denen nur noch leise Bewegung läuft. Gelesen wird im Halt.
- **Alle 2–4 s etwas Neues** (Maios: alle 1–2 s, Einstellung ≤ 2 s).
- **Mindestens zwei Tempi:** schnelle Aktionen (0,5–1,5 s) neben ruhigen; die langsamste Einstellung etwa 3× die schnellste.
- **Gruppen gestaffelt:** 40–80 ms zwischen Geschwistern, die ganze Gruppe unter 0,5 s.
- **Raus schneller als rein:** Ausblenden ≈ 70–80 % der Einblendzeit.
- **Vor der größten Enthüllung:** 0,3–0,8 s fast Stillstand und leiserer Ton.
- **Mit Stimme (Format W):** ein Element erscheint auf dem Wort, das es nennt, 0–3 Bilder früher; eine Einstellung
  wechselt 0,2–0,4 s nach Satzende; nie mitten in einem Wort schneiden.

## Kamera (seit 26.11.)

- **Das Bild steht nie ganz still.** Auch im Halt bewegt sich die Kamera leicht: alle fünf Vorlagen haben eine Drift
  (Hineinfahren 4–5 %, Schweben ±6–8 px, im Puppenhaus Pendeln ±0,8°). Zahlen und Messung: `Marketing/cgi/pitch.md` §4.
- Ausnahme: die letzte ~1 s der Endkarte (Lesepause vor dem Loop).
- Texte driften **nicht** mit, sonst wandern sie in die Sperrzonen.

## Kurven und Federn

- Was Masse hat, bewegt sich mit Feder oder Ausklang-Kurve (ease-out); linear nur für Dauerdrehung, Laufband, Schleifen.
- **Eine Überschwingung pro Einstellung**, nur auf dem Helden. Kein Federn/Elastik auf Text.
- Position und Maßstab ändern sich von einem festgelegten Ursprung aus (`transform-origin`), nicht immer aus der Mitte.
- Zählende Zahlen mit **tabellarischen Ziffern** (`font-variant-numeric: tabular-nums`), sonst zittern sie.

## Aus den Remotion Agent Skills (26.11.)

Quelle: github.com/remotion-dev/skills (Repo ohne Lizenzdatei, deshalb nur die Gedanken, nichts kopiert). Remotion
selbst nutzen wir nicht (bräuchte React + Pakete); die Regeln gelten aber für jede Vorlage. Bausteine in `spot/lib/effekte.js`.

- **Größe, Zoom und Kameraabstand im Logarithmus mischen** (`FX.skala(a, b, u)` = a · (b/a)^u): linear von 1× auf 4×
  wirkt hinten zu langsam, weil jeder Schritt relativ kleiner wird. Cutaway mischt den Kameraabstand so.
- **Stoß ohne Federn:** Kurve `FX.STOSS` (Bézier 0.16, 1, 0.3, 1) – schnell los, lang auslaufend. Für Text und alles
  ohne Masse; Federn bleiben dem Helden vorbehalten (eine Überschwingung je Einstellung).
- **Bewegungsunschärfe** nur bei schnellen Fahrten, Wischern und Einrasten: `render_spot.mjs … --unschaerfe 2`
  (2 Zwischenbilder je Bild über einen halben Bildabstand, gemittelt; 180°-Verschluss). Kostet 2× Rechenzeit. Text
  wird mit verwischt – deshalb nicht bei schnell eingeblendetem Text.
- **Effekte an Schnitten als Überlagerung**, nicht als Überblendung: ein warmer Lichtfleck (`FX.lichtfleck`) über
  dem Schnitt verkürzt nichts. Sparsam – höchstens an einem Schnitt je Video (Glow-Look ist verworfen).
- **Alles hängt nur von t ab** – auch Partikel und Shader. Nichts animiert „von selbst“ (sonst Flackern beim Rendern).
- **Markierung von Hand** unter einem Hook-Wort (`FX.markierung`, Unterstrich oder Kreis, in 0,5 s gezogen) statt Farbe
  oder Glow im Text.

## Bild

- **Ein Held pro Einstellung.** Das Auge weiß in 0,3 s, wohin. Ein zweites Element bewegt sich höchstens mit einem
  Drittel des Ausschlags.
- **Maßstab wechseln:** weit, mittel und mindestens eine extreme Nahaufnahme (ein Knopf, eine Ziffer).
- **Text:** höchstens zwei Zeilen je Block; bei 1080 px Breite Untertitel ≥ 48 px, Überschriften ≥ 64 px, **nichts
  Lesbares unter 28 px**.
- **Lesezeit:** mindestens 1,5 s + 0,3 s je Wort (Prüfwerkzeug: 0,6 s + Zeichen/14). Bei Maios-Takt (≤ 2 s) heißt das:
  **kurze Texte**, nicht längere Einstellungen.
- **Kontrast:** Text gegen Grund ≥ 4,5 : 1 (über 40 px ≥ 3 : 1). Gold `#E4C077` auf `#0D0C0B` ≈ 11 : 1, Taupe
  `#A39885` ≈ 7,0 : 1 – beides sicher; Gold auf Elfenbein-Kachel dagegen nur ≈ 1,5 : 1 → nie.
- **Sperrzonen (Maios):** oben bis y 192, unten ab y 1536, rechts ab x 930. Titelbild: Text im mittleren 3:4-Ausschnitt
  (y 240–1680), weil das Profilraster ihn so beschneidet.

## Looks, die „generiert“ aussehen (vermeiden)

- bildfüllende Lila-/Blau-Verläufe; Gitter- oder Karopapier-Hintergründe
- **alles** blendet ein und schwebt nach oben
- zentrierter Titel auf Verlauf als Einstieg
- Leuchten, Glas-Effekte, Lens Flares auf allem (bei Maios ohnehin verworfen: Glow)
- Emojis als Symbole; „KI-Gehirn“-Bilder
- dieselbe Karte, die in jeder Einstellung reinrutscht
- ein Logo-Einspieler als einziges Ende

Bevorzugter Grund: flacher dunkler oder heller Ton mit weicher Vignette und feinem Korn, ein unscharfes echtes Foto,
oder eine echte Szene. **Korn statisch** – bewegtes Korn macht jedes Bild einzigartig und bläht die Datei auf
(zerlegt.html hat noch bewegtes Korn, 15 Wechsel/s – bei der nächsten Überarbeitung prüfen, ob statisch reicht).

## Echtheit

- Das Echte zeigen: das echte Produktfoto, die echte Shopseite.
- Ist der Gegenstand körperlich, ein Foto statt eines flachen Symbols (bei uns: Freisteller aus `produkt bilder/`).
- MotionForge erlaubt Beispieldaten mit Hinweis bei der Lieferung – **Maios nicht**: keine erfundenen Zahlen, Namen,
  Bewertungen, Oberflächen.

## Gleichbleibende Bilder (deterministisch)

Jedes Bild ist eine Funktion von t allein. Zufall nur mit festem Startwert je Objekt. Kein `Math.random()`, `Date.now()`,
`setTimeout`, keine CSS-`transition`/`animation`/`@keyframes`, die nach eigener Uhr laufen. Im Zweifel ein Bild zweimal
rendern und vergleichen (gleiche Datei = gleich). Suche vor dem Rendern:
`grep -nE "Math.random|Date.now|performance.now|setTimeout|transition:|animation:|@keyframes" <vorlage>.html`

## Klang (mit `spot_ton.py`)

- Ein Klang je bedeutendem Ereignis. Whoosh ~0,25 s **vor** dem Schnitt, Aufprall auf dem Kontaktbild.
- Mit Stimme: Klänge 12–18 dB unter der Stimme, Musik 18–25 dB darunter; der wichtigste Klang nie unter einem Wort,
  sondern in einer Pause.
- Maios-Erfahrung dazu (VIDEO-HANDBUCH §10a): Text-Klänge erst ~0,3 s nach dem Schnitt, „pop“ unter 1,5 kHz geht unter
  ruhiger Musik unter → zusätzlich „tipp“.

---
© 2026 motionforge contributors, MIT (`LICENSE-motionforge.txt`). Übersetzung und Maios-Ergänzungen: Claude, 25.11.2026.
