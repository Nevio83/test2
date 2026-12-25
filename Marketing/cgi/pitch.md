# Pitch-Runde, Geschichten-Rezept und Kamera-Drift

**Stand 26.11.2026.** Anlass: TikTok von @saraevdaily (Sichtung `vorbilder.md` Runde 9). Es stellt einen Prompt von Finn
(@finnardley auf X) vor: Claude schlägt 3 wenig bekannte wahre Geschichten mit Wendung vor, zeigt Skript und Timing vor
dem Bauen und programmiert dann eine 3D-Cartoonwelt mit Kamera, die nie stillsteht. Der Prompt selbst war nicht frei
auffindbar. Das Rezept unten stammt aus dem Transkript eines Videos über genau dieses Format („I Tried Making Viral
Cartoon Shorts Using ONLY Claude“, sozai.app). Nevio: „wieso nur wissen?“, also gilt alles hier **für jedes Format**.

## 1. Pitch-Runde: drei Vorschläge vor dem Bauen (jedes Format)

Bevor gebaut wird, legt Claude **3 Vorschläge** vor, Nevio wählt. Läuft Claude unbeaufsichtigt, wählt es selbst den
stärksten und schreibt in einem Satz, warum.

Je Vorschlag, eine Zeile pro Punkt:
- **Titel** (Arbeitstitel) · **Format** · **Produkt** (ID, lieferbar laut products.json)
- **Hook** mit Typ (P/C/F/R/N/T aus `motionforge/hooks.md` §2)
- **Ablauf** in einer Zeile: Einstellungen mit Zeit (z. B. „0–3 s Hook · 3–5 s Detail 1 · … · Ende“)
- **Belege:** welche Angaben aus products.json, bei „wahren“ Geschichten die 2 Quellen
- **Risiko:** was schiefgehen kann (Foto mit Fremdtext, Gesundheitsnähe, Lesezeit)

Die drei Vorschläge **müssen sich unterscheiden**: anderer Hook-Typ oder andere Erzählform (`hooks.md` §3), nicht drei
Formulierungen derselben Idee. **Mindestens einer ist ein Stil, den es bei Maios noch nie gab** (seit 25.12.2026, `Marketing/VIDEO-HANDBUCH.md`
§4a, Liste in `stilmenue/neue-stile.js`).

| Format | Was sich zwischen den 3 Vorschlägen ändert |
|---|---|
| Edel, Zerlegt | welches Detail im Mittelpunkt steht, welcher Hook-Typ (P Beweis, C Neugier, T Lob-dann-Haken) |
| Katalog | das Thema der Auswahl (Wichteln, Büro, Küche, Auto, „unter 25 €“ nur mit `titel_max_preis`) |
| Was wäre wenn | 3 Alltagsszenarien |
| Fallakte, Puppenhaus | 3 Problem-Geschichten (wer, wo, was nervt) |
| Motion-Spot | 3 Formen (`entdecken`, `vorkauf`, `gruende`, `duell`, `mischen`, `raetsel`, `suche`) |
| Format W | 3 wahre Geschichten mit Wendung (je 2 Quellen) |

## 2. Geschichten-Rezept (aus dem Transkript, für Maios übersetzt)

Fünf Takte. Die letzte Zeile dreht die erste um, deshalb schaut man nochmal (passt zu unserem Loop-Standard).

| Takt | Original | Maios |
|---|---|---|
| 1 Hook | eine unmöglich klingende Behauptung („In Japan kann man nicht gefeuert werden, aber die Firmen haben etwas viel Schlimmeres gefunden.“) | Aussage, die eine Frage aufmacht, ≤ 6 Wörter, ganz in Bild 0 |
| 2 Steigerung | die Geschichte wächst, eine kleine Szene nach der anderen | je Einstellung ein Schritt, ≤ 2 s |
| 3 Gegenreaktion | jemand lacht es weg (der Gerichtssaal lacht los) | ein Bildtext, der das Problem herunterspielt („Ist doch egal.“), oder eine Pause |
| 4 Erklärung | eine Zeile, die mit „You see,“ beginnt: hier klickt es | „Der Grund:“ / „Der Trick:“ + **eine** Tatsache aus products.json oder der Quelle |
| 5 Wendung | die letzte Zeile kehrt die erste um | Schlusszeile greift den Hook auf, dann Endkarte |

**Mit Stimme (Format W):** 30–45 s, 75–110 Wörter. Das Original arbeitet mit 65 s (~240 Wörter), weil längere Fassungen
dort angeblich besser laufen. Bei uns bleibt es bei höchstens 45 s, bis eigene Zahlen etwas anderes zeigen.

**Ohne Stimme (alle anderen Formate):** 4–5 Bildtexte in 10–13 s, je ≤ 6 Wörter. Takt 3 darf wegfallen. Geht in Edel
(Schilder), Puppenhaus (Plaketten), Motion-Spot (`typo`) und Was wäre wenn.

**Wahre Geschichten nur mit Beleg** (2 unabhängige Quellen, wie bei W). Ohne Beleg wird daraus „Was wäre wenn“, also klar
als Gedankenspiel erkennbar, nie als Tatsache.

**Einzelwort-Untertitel** (Original: ein Wort nach dem anderen): als Option für den Hook-Moment im Format W. Sonst gilt
weiter: höchstens 2 Zeilen, ganze Sinneinheiten.

## 3. Freigaben in dieser Reihenfolge

Das Original lässt sich Skript, Stimme und Storyboard einzeln freigeben, bevor gebaut wird. Bei Maios:

1. **Pitch** (3 Vorschläge) → Nevio wählt
2. **Storyboard**: Einstellungsliste mit Zeit, Bild (welches Foto/Freisteller), Text, Klang → bei neuen Formaten Nevio
3. **Standbilder** + `text_check` + Faktenprüfer + Kritiker (`maios-video` Schritt 4)
4. **Rendern**, `video_check`, Liefer-Paket

Ein Prüfpunkt aus dem Original kommt dazu: **„schwebende Teile“**. Ein Gegenstand, der in der Luft hängt, obwohl er liegen
oder gehalten werden müsste (im Original: eine Tasse, die die Figur nicht hält). Bei uns: Freisteller ohne Schatten oder
Spiegelung, Zubehör ohne Bezug zum Gerät, Produkt halb außerhalb des Bildes. Steht in `motionforge/kritiker.md`.

## 4. Kamera, die nie stillsteht

Gemessen am 26.11. (Bildvergleich, Stillstand ≥ 0,35 s): Zerlegt stand an 3 Stellen (bis 0,9 s), Motion-Spot an 4,
Puppenhaus an 1, Edel an 2, Katalog auf der Endkarte. Eingebaut in **alle fünf Vorlagen**:

| Vorlage | Drift |
|---|---|
| `zerlegt.html`, `edel.html`, `katalog.html` | Hineinfahren um 5 % über das ganze Video + Schweben ±8 px (6,4 s) / ±6 px (4,9 s). Gilt für Bild/Produkt, **nicht** für Texte. Etiketten in Zerlegt folgen der Kamera wie bisher |
| `spot.html` | je Szene 4 % statt 2 % Hineinfahren + Schweben ±6/±4 px |
| `haus3d.html` | Kamera pendelt ±0,8° um das Ziel und atmet ±1 % |

Nachher: kein Stillstand mehr außer 0,4 s im Motion-Spot und den letzten 0,8 s der Edel-Endkarte (Lesepause, gewollt).
`text_check` danach: 0 neue Fehler. Abschalten je Video mit `"drift": false` in der Konfiguration.
`video_check.py` meldet Stillstand ≥ 0,6 s als Warnung (die letzten 1,5 s ausgenommen).

## 5. Nicht übernommen

- **2D-Figuren** (Kugelkopf, Bohnenkörper): Figuren und Maskottchen hat Nevio am 14.11. verworfen.
- **ElevenLabs** (22–28 Cent je Short): kostet Geld, die lokale Stimme „Thorsten CC0“ reicht.
- **Vorlagen-Shop Ovra** und die Verdienstzahlen aus dem Transkript (31 Mio. Aufrufe, „$4.000 aus einem Cartoon“):
  Werbung des Erstellers, nicht geprüft.
- **65-s-Länge:** nicht ohne eigene Zahlen.
