# Maios Studio

Das Stil-Menü als Windows-App: Stil antippen, Produkt wählen, die App macht das Video. Ohne Claude, ohne Konto, ohne
Internet und ohne Tagesgrenze. Läuft auf einem normalen Laptop mit Windows 10 oder 11 (64 Bit), eine Grafikkarte ist
nicht nötig. Ein Video braucht dort je nach Stil einige Minuten.

Nur für den eigenen Gebrauch bei Maios. Lizenzen der mitgelieferten Teile: `werkzeug/windows/LIZENZEN.txt`.

## Was drin ist

- **Alle 62 Stile aus dem Stil-Menü** (`Marketing/cgi/stilmenue/`): 21 fertige und 41 neue. Andere Stile gibt es in der
  App nicht. Namen, Texte und erlaubte Produkte kommen aus `stile.js` und `neue-stile.js`, ausgeliefert wird eine Kopie.
- **Geschichte, Bild und Ton entstehen auf dem Rechner.** Texte und Fakten je Produkt liegen fertig in
  `app/stile/inhalte.js`, die Freisteller in `app/oberflaeche/produkte/`. Es wird kein Bild von einer KI gemalt.
- **Stimme** auf Wunsch: Supertonic 3, acht Stimmen, rechnet offline. Beim Hochladen „KI-generiert“ einschalten,
  die App erinnert daran.
- **Fertig zum Hochladen:** 1080 × 1920, 30 Bilder, H.264, −14 LUFS, unter 10 MB, mit und ohne Musik, dazu Titelbild und
  Beitragstext. Hochladen macht der Mensch.

Preise und Lieferbarkeit holt die App beim Start von maiosshop.com. Ohne Internet gelten die eingebauten Werte.
Was gesperrt ist oder im Shop noch fehlt, kommt in keinem Film vor, auch nicht als Nebenprodukt.

## Entwickeln

```bash
npm install          # Electron, three.js, ONNX-Laufzeit
npm start            # App starten
npm test             # Inhalte, Drehpläne aller Stile, Kern
npm run bauen        # bau/Maios-Studio-Setup.exe, läuft auch unter Linux (braucht nsis)
```

`npm run bauen` holt ffmpeg und die Stimme (nicht im Repo) und den aktuellen Bestand selbst.

**Jeder Push läuft auf echtem Windows** (`.github/workflows/maios-studio.yml`): Dort steht die Anzeige auf 150 % wie bei
vielen Laptops, der Prüflauf bedient die App, rechnet ganze Filme und zeichnet alle 62 Stile. Bilder und Filme hängen drei
Tage am Lauf. Derselbe Lauf von Hand: `werkzeug/windows/probelauf.mjs`.

## Vom Tippen zum Film

`app/kern/werkstatt.js` startet je Video einen eigenen Prozess (`meister.js`): Drehplan → Stimme → Bilder → Ton → Film →
Prüfung. Die Bilder rechnen ein bis vier unsichtbare Fenster (`werkbank.js`) gleichzeitig. Unsichtbare Fenster nur über
`fenster.js` öffnen: Windows macht sie bei vergrößerter Anzeige sonst ein paar Punkte zu groß, und kein Video wird fertig.

| Pfad | Zweck |
|---|---|
| `app/haupt.js`, `app/vorspann.js` | Fenster, eigener Dateiweg, Brücke zur Oberfläche (Sandbox, keine Node-Rechte im Fenster) |
| `app/oberflaeche/` | das Menü, „Meine Videos“, Musik, Klänge, Hörproben, Freisteller, Clips der neuen Stile (`vorschau/`) |
| `app/stile/plan.js` | macht aus Stil, Produkt und Stimme den Drehplan. Ein Eintrag in `STILE` schaltet den Stil im Menü frei |
| `app/stile/inhalte.js` | Hooks, Sätze, Schritte und Fakten je Produkt, Aussagen nur aus `products.json` |
| `app/stile/neue/` | Drehpläne der 41 neuen Stile |
| `app/stile/leinwand/` | Zeichenwerkzeug der neuen Stile (`film.js`, `form.js`, `bild.js` …), je Stil ein Maler in `maler/` |
| `Marketing/cgi/spot/*.html` | Vorlagen der fertigen Stile, dieselben wie im Ablauf mit Claude |

## Etwas dazutun

- **Neues Produkt:** Freisteller mit `werkzeug/produkte/freistellen.py`, Eintrag in `app/stile/inhalte.js`, `npm test`.
  Der Test vergleicht jede Angabe mit dem Shop.
- **Neuer Stil:** Maler in `app/stile/leinwand/maler/<id>.js` (`baue(F)` gibt eine Funktion zurück, die Bild `t` malt),
  Drehplan in `app/stile/neue/`, danach `node werkzeug/vorschau.mjs <id>` für den Clip auf der Karte.
- **Musik und Klänge:** `werkzeug/klang/` (nur CC0-Instrumente und eigene Klänge). Hörproben: `werkzeug/hoerproben.mjs`.
