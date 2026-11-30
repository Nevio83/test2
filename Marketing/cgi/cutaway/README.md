# Cutaway – Maios-Fassung

**Stand 26.11.2026.** Auf Nevios Wunsch („lade den skill und mach das als skill für videos und bau das in maios video ein“)
nach dem TikTok von @jackroberts____ (Sichtung `../vorbilder.md` Runde 10). Original: **Cutaway** von Nyxera0x,
github.com/Nyxera0x/cutaway (MIT, 506 Sterne am 26.11., durchgesehen auf Commit `5d8f1c6` vom 06.11.2026), baut auf
whaleyxbt/claude-motion (MIT) auf. Lizenz: `LICENSE-cutaway.txt`.
Bewegungs-Ideen (Kamera, Einrasten, Schweben, Etiketten, Maßlinien) nach dem Stil „Exploded Teardown“ von Lemo-Opuscar
(github.com/lemomo-ai/lemo-opuscar), in eigenen Worten umgesetzt. Dessen Stil-Texte stehen unter CC BY-NC 4.0 und sind
bewusst nicht kopiert.

## Was Cutaway macht und was wir anders machen

Cutaway: ein Bild rein → Claude baut das Objekt **frei in three.js nach** (Schalen, Zahnräder, Kolben), prüft es Zeile
für Zeile gegen das Bild, misst Verhältnisse und Dunkelanteil, hält nach Runde 2 für die Freigabe an und filmt dann, wie
es sich Teil für Teil zerlegt (eigene Kamera je Teil), explodiert und wieder zusammensetzt – mit Klängen auf derselben
Zeitleiste. Gedacht für Fantasie-Roboter.

| | Cutaway | Maios-Fassung |
|---|---|---|
| Teile | in Code erfunden | **aufgeblasene Reliefs aus echten Freistellern** (seit Fassung 2): jeder Punkt bekommt eine Höhe aus seinem Abstand zum Rand (z = √(R² − (R − d)²), R = Tiefe/2, geglättet, Rand geschlossen), vorn und hinten das echte Foto, Kante aus dem Alphakanal. Schmale Teile werden im Querschnitt rund, breite bekommen gerundete Kanten. Runde Teile (`"form": "kugel"`) werden echte Kugeln mit projiziertem Foto. `"form": "flach"` = alte Platte |
| Innenleben | Zahnräder, Kolben, Spulen | **nur, was auf Shopfotos zu sehen ist oder in products.json steht** (Aufsätze, Zubehör, Lieferumfang). Motor/Akku nur als Etikett mit Linie, nie als gezeichnetes Innenteil |
| Abgleich | Prüfliste + Dunkelanteil + Verhältnisse | Prüfliste (in der Konfiguration, `_pruefliste`) + **`form_check.py`**: Umriss des zusammengesetzten Modells gegen ganz.png (IoU ≥ 0,95) |
| Render | Playwright + esbuild, 60 fps, Querformat | `render_spot.mjs` (Chrome + ffmpeg, keine neuen Pakete), 30 fps, 1080×1920, three.js 0.170 aus `Marketing/cgi/node_modules` |
| Ton | eigene Python-Synthese | `spot_ton.py` (dieselbe Idee: Klänge aus der Zeitleiste, −14 LUFS) |
| Seite drumherum | erfundener Produktname, Knöpfe, Live-Karten | echter Name/Preis aus products.json, Werbung-Pille, Etiketten mit Linie, Endkarte |
| Look | weiße Schalen, grüner Akzent | Editorial Dark: warmes Schwarz, Lichtkegel, Gold nur als Linie/Punkt/Ring/Preis |

Warum Reliefs statt Nachbau: Regel „Produkt nie erfinden“. Ein nachgebautes Gerät sieht anders aus als das, was der
Kunde bekommt. Das Relief zeigt von vorn **genau das Shopfoto** und bekommt beim Drehen (bis ±30°) Tiefe.

## Dateien

| Datei | Zweck |
|---|---|
| `../spot/cutaway.html` | Vorlage: Reliefs aus Freistellern, Kamera je Takt, Tipp-Ring, Teil löst sich, Zubehör fliegt ein und reiht sich, Nahaufnahme mit Etiketten, Zusammenbau (Einrasten mit Klick), Maßlinien, Endkarte in Ansicht von Bild 0 (Loop), Kamera-Drift. Messmodus `"mess": true` |
| `../spot/58_mini-massagepistole_cutaway.json` | Beispiel (Test 26.11., noch nicht abgenommen): 4 Aufsätze, Motor, Akku |
| `../pruefung/form_check.py` | misst den Umriss gegen ganz.png (IoU, Höhe/Breite), Überlagerungsbild. Gegenprobe: Kugel 60 px versetzt → IoU 0,745, FEHLER |
| `LICENSE-cutaway.txt` | MIT-Lizenztext |

## Ablauf (aus Cutaway, für Maios)

1. **Produkt wählen:** Freisteller auf Weiß vorhanden (sonst `freistellen.py`), am besten mit Zubehör/abnehmbaren Teilen
   (52, 56, 58, 60 haben schon Freisteller aus Zerlegt). Produkt lieferbar.
2. **Foto messen:** `ganz.png` (Größe), Teile-Boxen aus `teile.json` (freistellen.py schreibt sie). Verhältnisse notieren.
3. **Prüfliste schreiben, bevor gebaut wird** (10–12 Zeilen, `_pruefliste` in der Konfiguration, Vorlage unten).
4. **Standbild-Runde:** Standbilder bei 0 / Tipp / gelöst / Explosion / Nah / Ende, `kontaktbogen.py --sperrzonen`,
   `form_check.py` (IoU ≥ 0,95), jede Prüflisten-Zeile mit **ja / teilweise / nein** bewerten – gegen das Foto, nicht
   gegen die Erinnerung an den Bau. **Nach Runde 2 anhalten und Nevio zeigen.** Gefilmt wird erst nach seinem Ja.
5. **Film:** rendern, `spot_ton.py`, `finish.py`, `text_check.mjs`, `video_check.py`, Kritiker (`../motionforge/kritiker.md`).
6. **Jede Korrektur von Nevio** kommt als eine Zeile in den Abschnitt „Lektionen“ unten (Cutaway-Regel: so wiederholt
   Produkt 5 nicht die Fehler von Produkt 1).

## Konfiguration (Felder)

```
ganz            [Breite, Höhe] von ganz.png – alle Positionen in diesen Pixeln
koerper         { bild, pos:[x0,y0] (linke obere Ecke in ganz.png), tiefe }
teile[]         { name, bild, pos, tiefe, form?:"kugel", weg:[x,y,z] (wohin es sich löst), reihe?:[x,y,z] (reiht sich beim Zubehör ein),
                  etikett:{ nr, name, sub, seite } }
zubehoer[]      { bild, nr, name, hoehe (Weltpixel), tiefe, ziel:[x,y,z], start?:[x,y,z], dreh?, form? }
etiketten[]     { nr, name, sub, anker:[x,y] (in ganz.png), seite, x, y (Textposition auf dem Bildschirm) } – in der Nahaufnahme
takte           { tipp: 1.5, explosion: 6, nah: 11, zusammen: 15 } (in Schlägen, Standard)
effekte         { staub, funken, glanz, fluss, markiere } – Standard: funken + glanz an, staub + fluss aus (Nevio 27.11.: „mach“). staub = Goldstaub, funken = beim Einrasten,
                glanz = Lichtband über dem Preis, fluss = Goldfluss-Hintergrund, markiere = Nr. des Hook-Worts für den Unterstrich
masse           { laenge: "ca. 17,5 cm", hoehe: "ca. 14 cm" } – nur Werte aus products.json, sonst weglassen
kamera          { held, fokus, explosion, nah } – je { ziel:[x,y,z], az, el, d } überschreibt die Standardwerte
```

## Kamera (Cutaway-Regeln, Hochkant-Werte)

- Bild 0: Held 3/4 von vorn rechts (az 24°, el 7°), Produkt füllt ~65 % der Breite (d = 5,6 × größte Seite – im
  Hochformat begrenzt die Breite), bewegt sich ab Bild 0.
- Jeder Takt hat eine **eigene Seite, Höhe und Entfernung**: Tipp (az 20°), Fokus auf dem gelösten Teil (az 30°, näher),
  Explosion (az −18°, el 14°, weit, Blick auf die Reihe), Nah (az 12°, el 4°, nah), Ende (wie Bild 0, etwas weiter).
- Das Teil, das sich gerade öffnet, bleibt im Bild; der Rest darf aus dem Bild laufen.
- Die Kamera fährt als **monotone kubische Kurve** durch alle Stationen (Fritsch–Carlson, je Wert einzeln): kein Anhalten
  an jeder Station, kein Überschießen. Zwei gleiche Stationen hintereinander ergeben einen echten Halt – deshalb haben die
  Halte-Stationen immer eine kleine Änderung (az ±5–7°, in der Nahaufnahme 7 % näher).
- Ein Teil löst sich in ~0,9 s, hält, der Zusammenbau dauert 0,5 s und **rastet ein**: schnell hinein, 1,5 % zu weit,
  sofort zurück, Klick + dumpfer Anschlag. Nichts federt wie Gummi, was nicht aus Gummi ist.
- Gelöste Teile und Zubehör **schweben** in der Reihe leicht (±4 px, Periode 2,6 s, je Teil versetzt), auch in der Nahaufnahme.
- Etiketten: erst Punkt und Linie, dann gleitet der Text 10 px nach.
- Nach dem Zusammenbau zeichnen sich **Maßlinien** (Länge unten, Höhe links) mit leisem Tipp, nur wenn `masse` gesetzt ist.
- Kamera-Drift (±0,8°, ±1 %) läuft immer mit.

## Prüflisten-Vorlage (10–12 Zeilen)

```
1. Umriss und Ansicht: [Form, Held-Winkel]. Verhältnisse aus ganz.png: [Höhe/Länge, Teil/Länge].
2. Erkennungsmerkmal: [was man sich merkt] – alles aus dem Foto, nichts nachgemalt.
3. Ruhezustand: Teile sitzen bündig, NIE mit Lücke (form_check IoU ≥ 0,95).
4. Tiefe je Teil [Zahlen] – bis ±30° nie flacher Keks oder Puck (runde Teile: form kugel).
5. Seitenwände in der Randfarbe des Fotos, nie bunt.
6. Gelöstes Teil: [Weg, Dauer], Etikett [Nr, Name aus products.json].
7. Zubehör: genau [n] laut products.json, nie mehr.
8. Etiketten nur aus products.json, Linie zeigt aufs Teil, Text nie auf dem Produkt.
9. Gold nur als Linie, Punkt, Ring, Preis.
10. Kein Teil schwebt beim Halt ohne Bezug (Reihe, Schatten, Nähe zum Körper).
11. Zusammenbau: alles zurück, letzte Ansicht wie Bild 0 (Loop).
12. Bild 0: Produkt groß, 3/4, bewegt sich, Hook ganz lesbar (≤ 6 Wörter, endet vor x 930).
```

## Lektionen (eine Zeile je Fehler, Cutaway-Regel)

| Was passiert ist | Wie es aussah | Regel daraus |
|---|---|---|
| Umriss als geschlossene Linie vereinfacht | Teile unsichtbar (Umriss auf einen Punkt geschrumpft) | Umriss am weitesten Punkt teilen, beide Hälften einzeln vereinfachen (in cutaway.html) |
| Kamera mit Querformat-Abständen | Produkt sprengte das Hochformat | d nach der Bildbreite rechnen: 5,6 × größte Seite für ~65 % Breite |
| Kugelkopf als flaches Relief | von der Seite ein Puck | runde Teile `"form": "kugel"` |
| Gelöste Kugel blieb in der Luft | schwebendes Teil ohne Bezug | gelöstes Teil reiht sich beim Zubehör ein (`reihe`) |
| Zubehör flog erst beim Zusammenbau weg | Teile unten im Bild während der Nahaufnahme | Zubehör geht vor der Nahaufnahme nach hinten |
| Hook „Ein Tipp, dann zerlegt sie sich.“ | ragte bis x 1026 in die rechte Sperrzone | Hook ≤ 24 Zeichen; Vorlage verkleinert notfalls bis 56 px, sonst Abbruch |
| Endkarte bei y 1190 | „Link im Profil“ über y 1536 | Endkarte bei y 1130, Preis 140 px |
| Teile als flach extrudierte Platten (Nevio 26.11.: „sieht so 2D aus und sehr flach“) | Pappaufsteller mit einfarbiger Seitenwand | Teile aufblasen statt extrudieren; weniger Eigenleuchten (0,28), stärkere Kanten- und Führungslichter |
| Glatte Höhen nur aus dem Abstandsfeld | Streifen im Licht (Raster) | Höhen 3× glätten, Rand danach wieder auf die ungeglättete Höhe begrenzen (sonst doppelte Kante) |
| Kugel am Ende „nicht richtig drauf“ (Nevio) | kleine Lücke zum Hals | Kugel 12 px tiefer in den Hals setzen (`pos` [12, 0]); form_check danach 0,971 |
| Kamera linear von Station zu Station | Kamera stoppt an jeder Station, `video_check` meldet Stillstand | monotone kubische Kurve; Halte-Stationen nie ganz gleich (8,5 s: NAH-Halt jetzt mit 7 % Heranfahren) |
| Zusammenbau mit back.out | wirkte wie Gummi | Einrasten (1,5 % zu weit, sofort zurück) + Klick |
| Aufsätze „nicht so realistisch“ (Nevio) | heller Saum vom weißen Fotogrund, harte Glanzlichter auf hochgerechneten Freistellern | Kantenpixel bekommen die Farbe des dunkelsten deckenden Nachbarn; Zubehör matter (Rauheit 0,6); Kugel-Projektion 6 % nach innen |

## Offene Punkte

- Dunkelanteil-Messung (Cutaway: Anteil Pixel mit Helligkeit < 80) ist bei echten Fotos von selbst gleich, deshalb weggelassen.
- Produkte ohne Zubehör: Explosion nur mit sichtbaren Teilen (z. B. Deckel, Kopf). Gibt es keine, ist Cutaway das falsche
  Format → Edel oder Motion-Spot.
- Render auf Nevios PC mit echter Grafikkarte; im Cloud-Container lief es mit Software-WebGL (0,23–0,4 s/Bild).
- Grenze der Methode: es gibt nur eine Ansicht (das Shopfoto). Über ±30° Drehung sieht man, dass die Rückseite gespiegelt ist. Kleine, hochgerechnete Freisteller (Aufsätze aus einem Gesamtfoto) bleiben etwas weich – bessere Einzelfotos des Zubehörs würden helfen.
