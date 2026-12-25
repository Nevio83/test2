# Stilkatalog für Maios (aus MotionForge)

**Stand 25.11.2026.** Quelle: MotionForge `skills/style-library` (100 Stile in 20 Kategorien, MIT, Commit `a7e53df` vom 03.11.2026),
für Maios durchgesehen und übersetzt. Jeder MotionForge-Stil ist ein Steckbrief mit neun Abschnitten (Kern, wofür, Farben,
Schrift, Flächen, Aufteilung, Bewegung, Ton, Bauplan). Hier steht, **welcher davon für Maios taugt und wie er in unsere Regeln
übersetzt wird**. Das Original liegt nicht im Repo (175 MB, fast nur Vorschau-GIFs); bei Bedarf
`git clone https://github.com/aykutucesai/motionforge` in einen Ordner **außerhalb** des Repos.

Ergebnis der Durchsicht: **7 ✅** (Vorlage vorhanden, davon 2 neu), **8 🟡 Kandidaten** (passen, Vorlage fehlt noch),
**14 💡 Ideen/Bausteine**, **71 ❌ raus** (falsches Thema, Person vor der Kamera, Rabatt-/Knappheits-Optik, verworfene Looks,
gesperrte Themen).

## So wird ein MotionForge-Stil zu einem Maios-Video

MotionForge-Regeln, die wir übernehmen: ein Stil ist ein **Vertrag** – Szenen werden daraus gebaut und dagegen geprüft.
Abweichungen schreibt man oben in die Konfiguration (`"_hinweis"`), nie in die Vorlage für ein einzelnes Video.

1. **Farben auf Editorial Dark legen** – die Rollen bleiben, die Werte werden unsere:

   | Rolle (MotionForge) | Maios-Wert | Aufgabe |
   |---|---|---|
   | background | `#0A0908`–`#0D0C0B` warmes Schwarz | Grund, mit Lichtkegel (radial `#2A2116` → Grund) und **statischem** Korn 5–7 % |
   | ink | `#EFE7D8` / `#F5F0E6` Elfenbein | Text, Werbung-Pille |
   | accent | `#C9A15A`–`#E4C077` Gold | **ein** Zeiger pro Bild: Linie, Nummer, Preis, ein Wort |
   | support | `#A39885` / `#B9AFA2` Taupe | Unterzeilen, Nummern |
   | surface | `#14120F` / Kachel `#F3EEE5` | Karten, Anhänger, Kacheln |

   Gold ist ein Faden, keine Fläche (MotionForge `luxury-product`): Linien und ein Wort, nie goldene Flächen oder Verläufe auf Text.
2. **Schriften:** nur aus `schriften/` – **Inter** (Hook, Etiketten, Fließtext), **Marcellus** (Preis, Namen im Edel-Look),
   Manrope/Outfit bei Bedarf. Beide Teilmengen laden (`latin` + `latin-ext`), sonst fallen ä/ö/ü/ß/€ ggf. auf Ersatzschrift.
3. **Takt kürzen:** MotionForge rechnet mit 3–5 s je Einstellung. Bei Maios **≤ 2 s** (erste bis ~3,2 s, Endkarte bis 3 s).
   Ruhige Stile werden nicht hektisch, sondern bekommen weniger Inhalt je Einstellung.
4. **Sperrzonen statt MotionForge-Sicherheitsband:** oben bis y 192, unten ab y 1536, rechts ab x 930 (MotionForge nimmt
   y 220–1600 und x > 940 – unsere Werte sind strenger und gehen vor). Werbung-Pille bei y 200, Produktwort daneben.
5. **Erste Sekunde echtes Produkt** + Hook groß in Bild 0 (MotionForge X7 sagt dasselbe: kein Logo-Intro, kein Einblenden aus Schwarz).
6. **Nur echtes Material:** Fotos aus `produkt bilder/` (Freisteller per `freistellen.py`, Rundbilder als Ausschnitt),
   Angaben aus `products.json`. MotionForge erlaubt Beispieldaten mit Hinweis – wir nicht.
7. **Deterministisch:** jede Bildzeit eine reine Funktion von t (`window.__frame(t)`), Zufall nur mit festem Startwert,
   **Korn statisch** (bewegtes Korn macht jedes Bild einzigartig und bläht die Datei auf).
8. **Ton:** Musik aus `Marketing/musik/` (Lizenz), Klänge synthetisch über `spot_ton.py`. MotionForge-Regel übernommen:
   Whoosh ~0,25 s **vor** dem Schnitt, Aufprall auf dem Kontaktbild, ein Klang pro bedeutendem Ereignis.

---

## ✅ Neue Vorlagen

### Edel (`spot/edel.html`) – aus `luxury-product`

> Das Produkt taucht aus warmem Schwarz in einen Lichtkegel auf, eine schmale goldene Lichtkante gleitet einmal pro
> Einstellung darüber, Namen in Marcellus über einer Goldlinie. Ruhig, genau, warm.

- **Wofür:** Produkte mit Flächen, die Licht zeigen – Glas, Metall, Holz, Stoff: 85 Öl-Sprühflasche, 92 Retro-Wasserkocher,
  82 Akku-Tischlampe, 87 LED-Flaschenlampe, 107/108 Holzpuzzle, 71 Laptopständer (Aluminium), 64 Ladestation. Geschenk-Serie im Dezember.
- **Nicht für:** Produkte ohne sauberes Foto auf Weiß (Freisteller nötig), Gesundheitsprodukte mit Wirkungsversprechen.
- **Ablauf (Beispiel 85, 11,75 s, 96 BPM → Schlag 0,625 s):**

  | Zeit | Einstellung | Was passiert |
  |---|---|---|
  | 0–3,1 s (5 Schläge) | Hook | Produkt ab Bild 0 sichtbar (50 % → 100 % in 0,9 s, sine.inOut), hebt sich 24 px, Maßstab 1,00 → 1,03; Hook ab Bild 0 lesbar, Zeile in Gold ab 0,9 s; Lichtkante 0,75–2,65 s |
  | 3,1–5,0 s | Makro 01 | Rundbild (720 px, Goldring) gleitet ~2 %/s, Schild: Nummer, Name (Marcellus 100 px, Laufweite 0,06 → 0,005 em), Goldlinie zieht sich aus der Mitte (0,6 s), Unterzeile |
  | 5,0–6,9 s | Makro 02 | wie 01 |
  | 6,9–8,75 s | Platte | Produkt zurück, kleiner, Schild darunter (y 1268), Lichtkante |
  | 8,75–11,75 s | Ende | Produkt oben, Name (Inter 48), Preis (Marcellus 156, Gold), Goldlinie, Versandhinweis (30 px), „Link im Profil“ |

- **Zahlen:** Lichtkante 120 px Band bei 115°, 1,4–1,9 s, Spitze 0,4–0,6, Mischmodus „screen“, **nur auf dem Produkt**
  (CSS-Maske = Freisteller). Überblendung 0,28 s. Nichts bewegt sich schneller als 0,3 s.
- **Konfiguration:** `85_oel-spruehflasche-glas_edel.json` (Vorlage). `einstellungen[]` mit `art: makro` (Rundbild) oder
  `art: platte` (Produkt + Titel), je `schlaege`. Preis und Name werden gegen products.json geprüft (sonst Abbruch),
  nicht lieferbare Produkte brechen ab. `freisteller.geraet.glas` macht leeres Glas durchsichtig (neu in `freistellen.py`).
- **Prüfpunkte:** Grund bleibt unter der Lichtkante schwarz; Gold nur als Linie/ein Wort; Display-Schrift ≥ 64 px,
  Etiketten ≥ 28 px; Kante nur einmal pro Einstellung.

### Katalog (`spot/katalog.html`) – aus `catalog-grid`

> Eine Wand aus hellen Produktkacheln auf warmem Schwarz, die Kamera gleitet darüber, taucht in eine Kachel ein, bis sie
> das Bild füllt, ein Anhänger schwingt am Faden ein. Am Ende zurück auf die ganze Wand.

- **Wofür:** mehrere Produkte in einem Video – Geschenkideen, „4 Dinge für …“, neue Produkte der Woche, Kategorie-Rundgang.
  Listen-Videos werden laut eigener Sichtung (15.11.) überdurchschnittlich oft gespeichert.
- **Regeln:** höchstens **4 Produkte** in 12 s (3 Schläge je Produkt bei 112 BPM ≈ 1,6 s), Hook ≥ 3 s ohne Preis.
  Name und Preis liest die Vorlage **selbst aus products.json** – sie können nicht falsch sein. Mit
  `texte.titel_max_preis` (z. B. 25) prüft sie, ob „alle unter 25 €“ stimmt, bevor so etwas im Text steht.
- **Ablauf:** 0–3,2 s Wand gleitet (Maßstab 1,06 → 1,0), Hook; je Produkt: Kamera fährt in 0,5 s (power3.inOut) auf die Kachel,
  zwischen zwei Kacheln kurz 28 % herauszoomen („Katalog-Gleiten“), andere Kacheln 55 % dunkler + 3 px Unschärfe,
  Anhänger schwingt von −8° auf 0° (gedämpfte Feder, eine Überschwingung), Zähler „01 / 04“ oben links;
  Ende: zurück auf die Wand, „Alle 4 im Shop“, Versandhinweis, „Link im Profil“.
- **Fotos:** `box` je Produkt = sichtbarer Ausschnitt im Shopfoto (deckt Herstellertexte, Maßangaben in Zoll und Fremdlogos ab).
  Kacheln färben den weißen Fotogrund per „multiply“ in Kachelfarbe.
- **Produktwort-Pille:** bei mehreren Produkten die Kategorie („Geschenkideen“) – Ausnahme zur Ein-Produkt-Regel, mit Nevio klären.
- **Offen:** die Lesezeit langer Namen (z. B. „Elektrische Kaffee- und Gewürzmühle“) ist kürzer, als MotionForge verlangt
  (`text_check` meldet Warnungen). Lösung, wenn Nevio es will: 3 statt 4 Produkte oder 4 Schläge je Produkt.

---

## 🟡 Kandidaten (passen, Vorlage fehlt noch)

Je Kandidat die Werte aus dem MotionForge-Steckbrief, schon auf Maios übersetzt. Neue Vorlage = neuer Look →
erst Standbilder an Nevio, dann rendern (Regel aus `maios-video`).

**Vorher/Nachher (`before-after-split`).** Ein Bild, ein Schieberegler: links „vorher“, rechts „nachher“, runder Griff.
Trenner fährt von x 1080 auf 540 (0,9 s, power2.inOut), Pause 0,6 s, schiebt auf 160 und 920 (je 0,5 s, sine.inOut), zurück
auf 540. Gleicher Bildausschnitt auf beiden Seiten, sonst wertlos. **Nur mit echtem Vorher/Nachher-Foto aus dem Shop** –
nie das Vorher künstlich verschlechtern (MotionForge sagt dasselbe). Kandidaten: 52, 56, 91, 101, 93.

**Kassenbon (`receipt-roll`).** Ein Bondrucker druckt Zeile für Zeile (52 px je Zeile, 0,09–0,12 s je Schritt, 2 px Ruckeln):
Lieferumfang aus products.json, dann Strichlinie, 0,4 s Pause, Summe in halbem Tempo, Stempel „versandkostenfrei“ knallt
(1,4 → 1, −14° → −8°, 0,18 s, 6 px Wackler). Ehrlich-Optik passt zu Kleinunternehmer-Preisen. **Verboten:** „gespart“,
Streichpreis, „+X € weniger“. Gut für Sets: 52 (7 Aufsätze), 58 (4 Aufsätze), 87 (2er-Set), 106 (5er-Set).

**Auspacken (`unboxing-pop`).** Draufsicht, Teile steigen einzeln auf (220 px, back.out 1.8, 0,45 s, Stauchung 1,08/0,92),
Aufkleber mit Namen knallt (1,6 → 1, −12° → −3°, 0,22 s). Bei Maios: Teile = Freisteller wie bei Zerlegt, Aufkleber Gold
statt Pink, **keine gerenderte Schachtel** (die echte Verpackung kennen wir nicht).

**Produktseite (`screencast-zoom`) – seit 27.11. gebaut als Vorlage „Knopf“ (`spot/knopf.html`, Seitenfoto `seitenfoto.mjs`).** Echter Screenshot von maiosshop.com im Handyrahmen, Fenster steigt (160 px, 12° → 0,
0,7 s), Zoom 1,4–2,2× auf Preis oder Warenkorb-Knopf (0,8–1,0 s), Halt ≥ 1,5 s, Lichtkegel + Tipp-Welle. Ersetzt das blasse
„Link im Profil“ durch die echte Seite. Screenshot nur von der eigenen Seite.

**Plakat (`swiss-poster`).** Riesige Grotesk-Typo, eine Farbfläche, strenge Kante. Für Maios: Endkarte oder Zahlen-Moment
(„470 ml“) – als Einstieg nur mit Nevios Freigabe (reiner Typo-Einstieg ist ausdrücklich freigabepflichtig).

**Zahlen-Moment (`data-story`).** Ein Balken wächst, eine Zahl zählt hoch, der Kernpunkt leuchtet in Gold. Nur Zahlen aus
products.json, Einheit immer dabei, tabellarische Ziffern (sonst zittert der Zähler). Kein Vergleich mit Fremdprodukten.

**Nachtlicht (`neon-noir`).** Tiefes Nachtblau, ein Licht schaltet sich ein, Spiegelung. Für Beleuchtung (78, 79, 83, 87,
113, 114). Nur das echte Licht aus dem Produktfoto, keine zusätzlichen Leuchteffekte (Glow ist verworfen).

**Tagebuch (`minimal-journal`).** Beige Seite, dünne Serifenzeilen nacheinander, kleine aufgeklebte Fotos, lange Überblendungen.
Für ruhige Geschenk-Themen. Bei Maios: Überblendungen auf 0,3–0,4 s kürzen, eine Zeile je Einstellung.

---

## Ideen aus Lemo-Opuscar (26.11.)

Quelle: github.com/lemomo-ai/lemo-opuscar, 99 Filmstile. Code MIT, die Stil-Texte CC BY-NC 4.0 – deshalb hier nur
eigene Kurzfassungen, nichts übernommen. Durchgesehen wurden die Stile mit Produkt-, Marken- und Erklär-Bezug.
Stile, die erfundene Innenteile bräuchten (Röntgen, aufgeschnittene Mechanik), sind raus.

**Seit 25.12. gibt es dafür eine eigene Liste zum Ansehen:** „Neue Stile“ im Stil-Menü (`../stilmenue/`), Regel und Ablauf in `../../VIDEO-HANDBUCH.md` §4a.
Das Röntgenbild ist inzwischen als Paket-Rätsel gebaut, mit Teilen, die Foto oder products.json belegen.

| Stil | Was wir daraus nehmen | Wo |
|---|---|---|
| `teardown` | Kamera fährt durch, Einrasten statt Federn, Schweben, Etiketten-Text gleitet nach, Maßlinien | ✅ in `cutaway.html` (v3) |
| `art-deco` | Gold als Metall mit wanderndem Lichtband (`FX.glanz`); Aufklappen aus der Mitte: Punkt → Haarlinie → Balken öffnen sich → Text steigt; Mechanik mit festem Ein-/Ausklang und kleinem Nachsetzen | 💡 Endkarten aller Formate; Glanz in Cutaway (`effekte.glanz`) |
| `glass-product` | Lichtstreifen wandern über das Produkt; eine Akzentfarbe nur für Licht; dünne, weit gesperrte Titel; Teile einer Explosion mit kleiner fester Neigung und Drehung je nach Abstand | 💡 Edel (Lichtkante gibt es schon) |
| `hologram-hud` | Ziel-Rahmen: übergroß, 45° gedreht, schnappt in 0,2 s auf das Teil; ein Wert wird erst in der Akzentfarbe, wenn er „stimmt“; fertige Werte docken an einer Seitenleiste an | 🟡 Kandidat für Datenblatt-Videos (Maße, Akku) – in Gold, ohne Sci-Fi-Blau |
| `swiss-motion` | Alles rastet auf ein Raster, jede Bewegung landet auf dem Takt, Einblenden durch Wischen/Aufdecken statt Ausblenden, eine Signalfarbe (Gold), riesige Zahl neben winzigen Notizen, Kurve `FX.RASTER` | 🟡 passt zu Katalog und „Plakat“ |
| `text-flash-cuts` | Kurze Wort-Blitze (2–9 Bilder), die nur Wörter wiederholen, die auch ganz zu lesen sind; Karte knallt mit 1,08 → 1,02 → 1; schneller werden durch kürzere Einstellungen, nicht schnellere Bewegung | 💡 Hook-Einstieg; Grenze: höchstens 3 Helligkeitssprünge/s (`video_check` T4) |
| `pop-art` | Wand aus demselben Produktfoto, ein Feld weicht ab | 💡 Produkte mit vielen Farben (17, 33, 43): eine Farbe sticht heraus – in Editorial Dark, nicht in Pop-Farben |
| `one-line` | Eine einzige Linie zeichnet den Umriss, dann kommt das Foto | 💡 Umriss aus dem Freisteller (Cutaway kann ihn schon berechnen) als Gold-Linie vor dem Foto |
| `instruction-manual` | Erst der Pfeil, dann die Bewegung; das neue Teil kurz hervorgehoben, dann normal | 💡 „So einfach geht’s“ mit echten Fotos |
| `dark-keynote` | Licht als Enthüllung: nur, wo es vorbeigezogen ist, wird das Bild hell; die große Zahl bekommt eine eigene Einstellung ohne Text darüber | 💡 Edel / Zahlen-Moment |
| `flow-field` | Feine Linien in einem Flussfeld als Hintergrund | ✅ `FX.goldfluss` (Cutaway `effekte.fluss`) |

## Alle 100 Stile im Überblick

### Creator

| Stil | Urteil | Für Maios |
|---|---|---|
| `creator-reels-dark` | ❌ raus | Person spricht in die Kamera – bei Maios keine Stimme/Person vor der Kamera. |
| `kinetic-captions` | ✅ Vorlage | Untertitel im **Format W** (`maios-wissen`). Übernehmbar: Betonungswort wechselt genau auf der Silbe in Gold (+6 % Puls, 0,12 s). |
| `vlog-film-diary` | ❌ raus | Braucht eigene Tagesaufnahmen (echte Clips sind pausiert). Später evtl. für `maios-schnitt`. |
| `podcast-clip-studio` | ❌ raus | Gesprächsausschnitte – gibt es nicht. |
| `talking-head-pop` | ❌ raus | Person spricht in die Kamera. |
| `minimal-journal` | 🟡 Kandidat | Ruhige **Tagebuch-Seite** (beige, dünne Serifen, kleine Fotos). Für Geschenk-/Abend-Themen (82 Tischlampe, 107/108 Holzpuzzle). Einstellungen auf ≤ 2 s kürzen. |
| `cinematic-quote` | 💡 Idee/Baustein | Breitwand-Band + Serifenzeile: als **Baustein** für eine ruhige Hook-Zeile über einem Produktfoto. |

### Shop & Produkte

| Stil | Urteil | Für Maios |
|---|---|---|
| `product-hero-turntable` | 💡 Idee/Baustein | Drehteller braucht ein 3D-Modell – gibt es nicht (Regel: Produkt nie erfinden). Nur die **Linien-Etiketten** sind übernehmbar (stecken schon in Zerlegt). |
| `unboxing-pop` | 🟡 Kandidat | **Auspacken** nur mit echten Fotos des Lieferumfangs (Freisteller wie bei Zerlegt). Aufkleber-Knall statt Pink in Gold. Kein Paket-Rendering erfinden. |
| `flash-sale` | ❌ raus | Streichpreise, Countdown, „Sale“ – im ganzen Shop verboten (seit 11/2026). |
| `ugc-testimonial` | ❌ raus | Lebt von Kundenstimmen/Sternen – Maios hat keine echten Bewertungen; erfundene sind verboten (UWG). |
| `catalog-grid` | ✅ Vorlage | **Katalog** – `spot/katalog.html` (neu 25.11.). Mehrere Produkte, Kamera taucht in Kacheln, Anhänger mit Name + Preis aus products.json. |
| `before-after-split` | 🟡 Kandidat | Vorher/Nachher mit Schieberegler. **Nur mit echtem Vorher/Nachher-Foto** aus dem Shop (z. B. Reinigungsbürste 52, Dampfreiniger 56, Ultraschallreiniger 91, Polsterreiniger 101), sonst nicht. |
| `luxury-product` | ✅ Vorlage | **Edel** – `spot/edel.html` (neu 25.11.). Produkt taucht aus Schwarz in Lichtkegel, Goldkante, Marcellus-Schild. Passt 1:1 zu Editorial Dark. |
| `beauty-glow` | 💡 Idee/Baustein | Nur der **Glanzstreifen über der Flasche** (= Lichtkante in Edel). Rest: Hautnahaufnahmen, Wirkstoff-Erklärungen → Heilversprechen-Gefahr. |

### Immobilien & Karten

| Stil | Urteil | Für Maios |
|---|---|---|
| `map-flyover-pins` | ❌ raus | Karten/Orte – kein Bezug zum Sortiment. |
| `floorplan-draw-on` | ❌ raus | Grundrisse – kein Bezug. |
| `listing-tour-cards` | ❌ raus | Immobilien. |
| `neighborhood-guide` | ❌ raus | Immobilien. |
| `luxury-estate` | ❌ raus | Immobilien. |
| `market-stats` | ❌ raus | Immobilienmarkt. |

### Sport

| Stil | Urteil | Für Maios |
|---|---|---|
| `matchday-graphics` | ❌ raus | Sport, fremde Vereinsfarben. |
| `tactics-board` | ❌ raus | Sport. |
| `player-stat-card` | ❌ raus | Sport, echte Spieler. |
| `transfer-breaking` | ❌ raus | Sport-Nachrichten. |
| `telestrator-replay` | ❌ raus | Sport-Analyse. |
| `fixture-countdown` | ❌ raus | Spielplan. |
| `athlete-hype-reel` | ❌ raus | Sportler-Highlights. |

### Doku & Geschichten

| Stil | Urteil | Für Maios |
|---|---|---|
| `archival-newsreel` | 💡 Idee/Baustein | Schwarzweiß-Filmlook nur als **Baustein im Format W** („Wie es anfing“), mit belegter Geschichte. |
| `true-crime-board` | ✅ Vorlage | gibt es schon als **Fallakte** (Baustein `akte` in spot.html, 16.11.). Ideen daraus: Schwärzungsbalken, die sich heben = Detail enthüllen. |
| `nature-field-notes` | ❌ raus | Natur/Tiere – kein Bezug. |
| `history-map-campaign` | ❌ raus | Geschichtskarten. |
| `interview-doc` | ❌ raus | Interviews mit Personen. |
| `timeline-chronicle` | 💡 Idee/Baustein | Zeitleiste mit Jahreszahlen als **Baustein im Format W** – jede Jahreszahl braucht eine Quelle. |
| `cosmos-scale` | ❌ raus | Weltraum. |

### Erklären

| Stil | Urteil | Für Maios |
|---|---|---|
| `math-explainer` | ❌ raus | Mathe. |
| `marker-whiteboard` | 💡 Idee/Baustein | Gezeichnete Pfeile/Kästen: als **Baustein** für „so funktioniert’s“ (z. B. Vakuumierer 53), eigene Strichsymbole wie in voll.html `zeichen`. |
| `blueprint-schematic` | ✅ Vorlage | steckt im **Zerlegt**-Format (`zerlegt.html`). Daraus übernehmbar: Umriss zeichnet sich selbst (stroke-dashoffset 0,6–1,2 s), Rückwärts-Löschen als Übergang. |
| `storybook-isometric` | ✅ Vorlage | gibt es schon als **3D-Puppenhaus** (`haus3d.html`, 23.11.). Ideen: Teile bauen sich selbst zusammen. |
| `science-lab` | ❌ raus | Labor/Chemie – Gefahr von Wirkversprechen. |
| `language-flashcards` | ❌ raus | Sprachenlernen. |
| `quiz-countdown` | ✅ Vorlage | steckt im **Zoom-Rätsel** (Baustein `raetsel`). Übernehmbar: 3-2-1-Ring exakt auf 30 Bilder je Sekunde, „Kommentier A oder B“-Pause vor der Auflösung. |
| `chalkboard-lesson` | ❌ raus | Kreidetafel/Schule – passt nicht zur Marke. |

### Tech & KI

| Stil | Urteil | Für Maios |
|---|---|---|
| `screencast-zoom` | ✅ seit 27.11. als **Knopf** (`spot/knopf.html`) | **Produktseite**: echter Screenshot von maiosshop.com im Handyrahmen, Zoom auf Preis/„In den Warenkorb“. Nur eigene Seite (Screenshot von Nevio oder per Browser, ohne Login). |
| `terminal-crt` | ❌ raus | Entwickler-Terminal. |
| `keynote-dark` | 💡 Idee/Baustein | Produktbühne mit einem leuchtenden Objekt – Edel deckt das ab; **Verlaufswort** nicht (kein Glow). |
| `saas-launch-glass` | ❌ raus | Glaseffekte, Software. |
| `ai-agent-flow` | ❌ raus | KI-Diagramme. |
| `code-diff` | ❌ raus | Code. |

### Geld

| Stil | Urteil | Für Maios |
|---|---|---|
| `data-story` | 🟡 Kandidat | **Zahlen-Moment**: ein ehrlicher Balken/Zähler aus products.json (Akku 1200 mAh, 470 ml, 200 W, 10.000 mAh). Nie Vergleich mit Fremdprodukten ohne Quelle. |
| `market-terminal` | ❌ raus | Börse – gesperrtes Thema (compliance: aktien/rendite). |
| `crypto-neon-chart` | ❌ raus | Krypto – gesperrtes Thema. |
| `budget-infographic` | ❌ raus | Haushaltsbuch/Finanzen – Nähe zu Finanzthemen. |
| `receipt-roll` | 🟡 Kandidat | **Kassenbon**: Zeile für Zeile Lieferumfang + Preis, Versand 0,00 €, Stempel „versandkostenfrei“. Kein Streichpreis, kein „gespart“. Gut für Sets (52, 58, 87, 106, 116). |

### Essen

| Stil | Urteil | Für Maios |
|---|---|---|
| `bistro-menu-cards` | ❌ raus | Restaurant-Karte. |
| `recipe-top-down` | 💡 Idee/Baustein | Draufsicht mit Zutaten-Häkchen: für **Küchenprodukte** (55, 76, 77, 85, 94) nur mit eigenen Clips (pausiert). |
| `food-macro-warm` | 💡 Idee/Baustein | Warme Nahaufnahme + großes Kursivwort: Idee für **Kaffeemühle 55 / Ölflasche 85**, nur mit echten Fotos. |

### Fitness & Gesundheit

| Stil | Urteil | Für Maios |
|---|---|---|
| `gym-hype` | ❌ raus | Fitness-Hype – Nähe zu Gesundheits-/Körperversprechen (58, 59, 106 vorsichtig). |
| `workout-intervals` | ❌ raus | Trainingsplan – Gesundheitsnähe. |
| `wellness-sage` | ❌ raus | Atem/Entspannung – Heilversprechen-Gefahr (89 Nackenmassage!). |
| `clinic-clean` | ❌ raus | Gesundheitsinfos – gesperrt. |

### Reisen

| Stil | Urteil | Für Maios |
|---|---|---|
| `passport-stamps` | ❌ raus | Reisen. |
| `route-journey` | ❌ raus | Reiserouten. |
| `postcard-collage` | 💡 Idee/Baustein | Polaroids mit Washi-Tape: Idee für **Geschenk-Serie** (Fotos als Polaroids), kein Reisebezug nötig. |

### Musik & Events

| Stil | Urteil | Für Maios |
|---|---|---|
| `lyric-kinetic` | ❌ raus | Songtexte – urheberrechtlich heikel. |
| `gig-poster-grunge` | ❌ raus | Konzertplakat. |
| `festival-lineup` | ❌ raus | Festival. |
| `wedding-elegant` | ❌ raus | Hochzeit. |
| `ticket-stub-event` | 💡 Idee/Baustein | Eintrittskarte, deren Felder sich füllen: Idee für **Wichtel-/Geschenkkarte** („Für: … Von: …“) – Felder nur mit Produktangaben. |

### Nachrichten

| Stil | Urteil | Für Maios |
|---|---|---|
| `breaking-ticker` | ❌ raus | Nachrichten-Look (kein Laufband mit erfundenen Meldungen). |
| `newspaper-print` | ❌ raus | Zeitungsseite – Gefahr falscher „Pressestimmen“. |
| `social-recap` | ❌ raus | Fremde Posts als Karten – fremde Inhalte. |

### Firma & lokal

| Stil | Urteil | Für Maios |
|---|---|---|
| `annual-report` | ❌ raus | Geschäftsbericht. |
| `now-hiring` | ❌ raus | Stellenanzeigen. |
| `case-study` | ❌ raus | Kundenfälle. |
| `local-shop-promo` | ❌ raus | Ladengeschäft – Maios ist reiner Onlineshop. |

### Gaming

| Stil | Urteil | Für Maios |
|---|---|---|
| `pixel-quest` | ❌ raus | Pixel-Spiel – Figuren (verworfen). |
| `esports-hud` | ❌ raus | E-Sport. |
| `patch-notes` | ❌ raus | Spiele-Updates. |

### Kinder & Animation

| Stil | Urteil | Für Maios |
|---|---|---|
| `rubber-hose-toon` | ❌ raus | Cartoon-Figuren – verworfen (Figuren/Mo). |
| `retro-anime-cel` | ❌ raus | Anime – Figuren, Stilnähe zu fremden Werken. |
| `crayon-story` | ❌ raus | Kinderzeichnung. |
| `clay-look` | ❌ raus | Knete – verworfen (15.11.). |

### Mode & Beauty

| Stil | Urteil | Für Maios |
|---|---|---|
| `fashion-editorial` | 💡 Idee/Baustein | Magazin-Doppelseite: Idee für **Farbvarianten** (97, 92, 87) als „Ausgabe“; Kopfzeile nur „Maios“. |
| `runway-flash` | ❌ raus | Laufsteg/Models. |
| `streetwear-drop` | ❌ raus | „Drop“/limitiert = vorgetäuschte Knappheit. |

### Auto

| Stil | Urteil | Für Maios |
|---|---|---|
| `car-spec-hud` | 💡 Idee/Baustein | Tacho-Anzeige: Idee für **Auto-Produkte** (61, 62, 105) – nur Angaben aus products.json, keine erfundene Messung. |
| `garage-build-log` | ❌ raus | Werkstatt-Tagebuch – braucht eigene Aufnahmen. |

### Gestaltung

| Stil | Urteil | Für Maios |
|---|---|---|
| `paper-cutout` | ❌ raus | Papier-/Pop-up-Look – verworfen. |
| `ink-crosshatch` | ❌ raus | Federzeichnung – Produkt würde gezeichnet statt echt. |
| `riso-print` | ❌ raus | Neonfarben-Druck – passt nicht zu Editorial Dark. |
| `swiss-poster` | 🟡 Kandidat | Große Typo + eine Farbfläche, streng ausgerichtet. Als **Hook-Einstieg** nur mit Nevios Freigabe (Regel: erste Sekunde echtes Produkt) – sonst als Endkarte/Zahlen-Moment. |
| `sketchbook-pencil` | ❌ raus | Bleistiftskizzen – Produkt gezeichnet statt echt. |
| `agency-info-brand` | 💡 Idee/Baustein | Tipps-/Mythos-Karten im Markenstil: Idee für **Speicher-Videos** („3 Dinge vor dem Kauf“), Inhalte nur aus products.json. |
| `y2k-chrome` | ❌ raus | Chrom/Glanz – Glow-Look verworfen. |
| `collage-zine` | ❌ raus | Ausschnitt-Collage – wirkt billig, fremde Buchstaben. |
| `neon-noir` | 🟡 Kandidat | Für **Beleuchtung** (78, 79, 83, 87, 113, 114) abends: dunkles Blau, eine Lichtfarbe. Achtung „kein Glow-Look“ – nur das echte Licht des Produkts leuchten lassen. |
| `watercolor-wash` | ❌ raus | Aquarell. |

### Gemeinnützig

| Stil | Urteil | Für Maios |
|---|---|---|
| `cause-documentary` | ❌ raus | Spendenaufrufe. |
| `impact-annual` | ❌ raus | Jahresbericht Verein. |

---
Stil-Steckbriefe © 2026 motionforge contributors, MIT (siehe `LICENSE-motionforge.txt`). Übersetzung und Maios-Urteile: Claude, 25.11.2026.
