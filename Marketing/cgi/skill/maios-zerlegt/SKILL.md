---
name: maios-zerlegt
description: "Maios-Video Format „Zerlegt“ (~11 s, von Nevio abgenommen und gelobt): dunkles Studio, echtes Produkt als Freisteller schwebt, ein abnehmbares Teil springt ab, Zubehör kommt in eine Reihe mit Nummern 01–04, Nahaufnahme mit goldenen Linien-Etiketten (Nummer, Name, graue Unterzeile), Maßlinien, ruhige Endkarte mit Preis. Nur echte Shopfotos (mit Pillow freigestellt), kein 3D, keine KI. Nutzen bei „zerlegt“, Explosionsansicht, „Teil für Teil“, „was steckt drin“, Zubehör oder Aufsätze zeigen, „wie das Massagepistolen-Video“, „so schöne Videos wie die Claude-Animationen“ – und immer, wenn ein Produkt Zubehör oder abnehmbare Teile auf weißen Shopfotos hat (z. B. 52, 56, 58, 60). Gemeinsame Regeln: zuerst Skill maios-video."
---

# maios-zerlegt – ein Produkt Teil für Teil

Vorbild: Stil „zerlegt“ aus „6 Animations-Stile mit Claude“ (@aiagentgeorg, Sichtung `Marketing/cgi/vorbilder.md` Runde 7):
dunkler Grund, ein Gegenstand fliegt auseinander, jedes Teil bekommt eine Linie mit Nummer, Name und Unterzeile.
Unsere Fassung kommt **ohne 3D-Modell** aus: Jedes Teil ist ein Freisteller eines echten Shopfotos. Deshalb stimmt
das Produkt immer, und eine KI-Kennzeichnung ist nicht nötig. Erstes Video: 58 Mini-Massagepistole (24.11.2026).
Nevio hat dazu gesagt: „das Video ist richtig gut“. Dieser Look ist damit der Qualitätsmaßstab.
Gemeinsame Regeln, Prüfer und Liefer-Paket stehen im **Skill `maios-video`** und in `Marketing/VIDEO-HANDBUCH.md`.

## Passt das Produkt?
- **Shopfotos mit weißem Hintergrund**, Produkt dunkel oder farbig. Ein weißes Produkt auf Weiß lässt sich so nicht
  freistellen, dann ein anderes Format wählen.
- **Echtes Zubehör oder abnehmbare Teile in products.json** (`features`, `description`). Dazu 2–3 weitere echte
  Eigenschaften für die Etiketten (Anzeige, Akku, Maße …).
- Kandidaten: 52 Reinigungsbürste (7 Aufsätze), 60 Bartschneider (4 Aufsteckkämme), 56 Dampfreiniger
  (9-teiliges Zubehör). Fertig: 58 Massagepistole, 52 Reinigungsbürste (Beispiel ohne abnehmbares Teil, zwei Reihen).
- **Nicht erlaubt:** Innenleben zeigen oder erfinden (kein „Röntgenbild“ vom Motor) und Teile, die nicht im
  Lieferumfang sind. Die Lage eines Details am Gerät (z. B. der Anzeige) bekommt nur dann eine Linie zum Gerät,
  wenn ein Foto sie belegt. Sonst wird das Detail als Rundbild ohne Linie gezeigt (`"bild"` statt `"anker"`).

## Werkzeuge (im Repo, vom Repo-Stamm aus aufrufen)
| Datei | Zweck |
|---|---|
| `Marketing/cgi/spot/zerlegt.html` | Vorlage: 5 Schnitte auf den Schlag (Hook 4 Schläge, dann je 3, Endkarte 3 s). Alles Produktbezogene kommt aus der Konfiguration. Prüft beim Laden Preis und Namen gegen products.json und bricht sonst ab |
| `Marketing/cgi/spot/freistellen.py` | Freisteller aus dem Abschnitt `freisteller` der Konfiguration → `assets/<ID>/` + `teile.json`. Mit `--raster` gibt es ein Foto mit Koordinatengitter aus, um Boxen und Saatpunkte abzulesen |
| `Marketing/cgi/spot/render_spot.mjs` | rendert mit Chrome + ffmpeg (Node ≥ 22), `--seite Marketing/cgi/spot/zerlegt.html`, 0,1 s/Bild |
| `musik.py` · `spot_ton.py` · `ton_check.py` · `lib/finish.py` | Musik wählen, Ton mischen (−14 LUFS), Ton prüfen, Bild + Ton zusammen |
| `Marketing/cgi/spot/58_mini-massagepistole_zerlegt.json` · `52_akku-reinigungsbuerste_zerlegt.json` | **Beispiele zum Kopieren**: 58 mit abnehmbarem Teil (abgenommen), 52 ohne Teil, 7 Aufsätze in zwei Reihen |

## Ablauf
1. **Skill `maios-video` lesen**, in `Marketing/trends/vorrat.md` einen freien Slot suchen und auf
   „in Arbeit“ setzen. Format und Produkt wechseln (nicht zweimal hintereinander dasselbe).
2. **Fotos sichten:** alle Bilder aus `produkt bilder/<Name> bilder/` als Kontaktbogen ansehen. Gesucht werden
   (a) das **Gerätefoto**: groß, Seitenansicht auf Weiß, am besten mit Maßangabe; (b) ein Foto, auf dem das
   **Zubehör einzeln** liegt; (c) optional ein **Detailausschnitt** (Anzeige, Tasten).
3. **Koordinaten ablesen:** `py Marketing/cgi/spot/freistellen.py <cfg> --raster "produkt bilder/…jpg" --aus <scratch>/raster.jpg`
   und dann je Teil `box` [x0,y0,x1,y1] und einen `saat`-Punkt *mitten im Teil* notieren. Maßlinien und Schrift
   im Foto stören nicht: Es zählt nur die Fläche, die an der Saat hängt.
4. **Konfiguration** `Marketing/cgi/spot/<NN>_<slug>_zerlegt.json` als Kopie des Beispiels anlegen (Felder siehe unten).
5. **Freistellen:** `py Marketing/cgi/spot/freistellen.py <cfg>`. Danach alle PNGs auf dunklem Grund ansehen
   (Pillow: auf (58,52,45) einfügen, vergrößern). Prüfen: Läuft ein heller Ring um das Teil? Dann `kante` erhöhen.
   Ist das Gerät an der Trennstelle gerade abgeschnitten? Dann `bereich` enger um den schmalsten Hals legen.
   Sind gleiche Teile gleich groß? Dann `skal` angleichen (58: Kugel 124 px im Hauptfoto, 198 px im
   Gerätefoto → 1,6).
6. **Musik vorher wählen**, weil die Schlaglänge die Schnitte bestimmt:
   `py Marketing/cgi/spot/musik.py wahl --dauer 11.2 --stimmung warm` → `schlag` und `musik.ab` in die
   Konfiguration eintragen. Bewährt ist cinematic_soft_96bpm, Schlag 0,6269 s, ab 40,708 s.
7. **Standbilder:** `node Marketing/cgi/spot/render_spot.mjs <cfg> --seite Marketing/cgi/spot/zerlegt.html --stills 0,1.2,2.7,3.3,4.2,5.0,5.8,6.6,7.6,8.8,10.6 --dir <scratch>/st`
   und als Bogen ansehen. Text muss bei x ≤ 930 und y 192–1536 bleiben, kein Text auf dem Produkt, Etiketten
   dürfen sich nicht überdecken. Lagen über `geraet`, `reihe`, `nah` und `etiketten` nachstellen.
8. **Video und Ton** (Zwischendateien ins Scratchpad):
   ```
   node Marketing/cgi/spot/render_spot.mjs <cfg> --seite Marketing/cgi/spot/zerlegt.html --out <scratch>/bild.mp4
   py Marketing/cgi/spot/spot_ton.py <scratch>/bild.events.json Marketing/musik/<stück> <scratch>/ton.wav --musik-ab <ab> --musik-db -7 --sfx-db 6
   py Marketing/cgi/lib/finish.py <scratch>/bild.mp4 <scratch>/ton.wav Marketing/videos/geschnitten/<NN>_<slug>_zerlegt_<YYYYMMDD>.mp4 --titel 4.0
   py Marketing/cgi/spot/ton_check.py <fertig>.mp4 <scratch>/check --events <scratch>/bild.events.json
   ffmpeg -nostdin -y -i <scratch>/bild.mp4 -f lavfi -i anullsrc=r=48000:cl=stereo -shortest -c:v libx264 -crf 20 -pix_fmt yuv420p -c:a aac <fertig>_ohne_musik.mp4
   ```
   Soll: −14 LUFS ±1, Spitze ≤ −1 dBTP, mindestens die Hälfte der Klänge hörbar, ≤ 10 MB.
   Titelbild bei 4,0 s: Gerät und nummerierte Reihe.
9. **Zweiter Prüfer** (Subagent ohne Bau-Vorgeschichte): Standbilder aus der fertigen Datei, Konfiguration,
   Auszug aus products.json, Prüfliste aus `maios-video` und dazu die Punkte unter „Gelernt“. Muss-Punkte beheben
   und erneut prüfen lassen.
10. **Liefer-Paket** je Kanal in vorrat.md und in den Chat, Status „fertig, Nevio lädt hoch“. Das Format ist
    abgenommen: Neue Produkte brauchen keinen Zwischenstopp mit Standbildern, Nevio gibt das fertige Video frei.

## Konfiguration
| Feld | Bedeutung |
|---|---|
| `produkt`, `produktwort` | ID und Wort neben „Werbung“ (wie in products.json) |
| `assets` | Zielordner der Freisteller, z. B. `/Marketing/cgi/spot/assets/52/` |
| `schlag`, `musik` | Schlaglänge (s); Stück, `ab`, `musik_db`, `sfx_db` (für den Tonschritt) |
| `texte` | `titel` („<Produktbegriff>, zerlegt.“), `z1` Hook-Frage (Schnitt 1), `z2` Reihe („4 Aufsätze dabei“), `z3` Nahaufnahme („Im und am Gerät“), `z4` Nutzen aus der description |
| `freisteller.kante` | 230 für dunkle Produkte; bei farbigen/grauen etwa 252 minus kleinster Farbwert der Produktfläche (52, silbergrau: 150) |
| `freisteller.schwelle` | ab welcher Helligkeit ein Pixel Hintergrund ist (Standard 238). Bei weißen Produktteilen (Sockel, Bezug) auf reinweißem Grund 246–250; auch je Teil setzbar |
| `freisteller.geraet` | `foto`, `box`, `saat`; optional `teil` {`achse` x\|y, `seite` anfang\|ende, `bereich` [von, bis] = Suchbereich der schmalsten Stelle, `rund` = Kappe ergänzen bei runden Teilen} |
| `freisteller.teile[]` | Zubehör: `name`, `foto`, `box`, `saat`, `skal` (hochrechnen, wird dann sanft geschärft) |
| `freisteller.ausschnitte[]` | Detailbild: `name`, `foto`, `box`, `form` „kreis“ |
| `geraet` | `stellung1` (Schnitt 1 und 4), `stellung2` (Schnitt 2 und 3), `stellung_ende`, jeweils [x, y, Maßstab] |
| `aufsaetze[]` | Reihe: `bild`, `name`. Mit abnehmbarem Teil ist `aufsaetze[0]` dieses Teil, dazu `teil_mitte` [x,y] = Mitte des Teils in seinem Reihenbild |
| `freisteller.teile[].boden` | [cx, cy, a, b] in Foto-Pixeln: Unterkante als Ellipsenbogen (Mitte, halbe Breite, Tiefe) – trennt Sockel/Ring vom Fotoschatten, wenn die Helligkeit es nicht kann. `a` = halbe Ringbreite, `cy` über die Zeile legen, ab der der Schatten seitlich hervortritt |
| `reihe` | `y` (Unterkante; eine Zahl oder **je Aufsatz eine**, z. B. zwei Reihen 4 + 3 bei 7 Aufsätzen), `x` (ein Platz je Aufsatz), `massstab`, optional `start` / `takt` (Nummern ab … s, Abstand; Standard 0,56 / 0,16 – bei 7 Aufsätzen 0,45 / 0,1) |
| `zeilen_ab` | optional: Einblendzeit je Zeile z1–z4 in s nach Schnittbeginn (Standard [0,42, 0,32, 0,32, 0,32]) |
| `nah` | Kamera in Schnitt 3: `cx`, `cy`, `s` |
| `etiketten[]` | `nr` (leer = ohne Nummer), `name`, `sub` (`\n` = Umbruch), `einstellung` nah\|klein, dazu entweder `anker` [x,y in ganz.png] + `linie` senkrecht (`y`) \| waagerecht (`x`) + `seite` links\|rechts, oder `bild` + `mitte` [x,y] (Rundbild ohne Linie). Optional `ab` (s nach Schnittbeginn) |
| `masse` | `laenge`, `hoehe` (nur Werte aus products.json, sonst Feld weglassen) |
| `ende` | `name` und `preis` exakt wie in products.json (die Vorlage prüft das), `versand`, `cta` |

## Texte
- Hook = Titel + `z1`, zusammen höchstens 6 Wörter, mit einer offenen Frage: „Massagepistole, zerlegt.“ + „Was steckt drin?“.
  Kein Preis vor der Endkarte.
- Etiketten: Name höchstens etwa 12 Zeichen, Unterzeile im Wortlaut der features. Keine Wirkversprechen; gerade
  bei Wellness und Massage nichts zu Muskeln, Schmerzen oder Verspannung. Kein Wort aus `compliance_rules.json`
  (z. B. „Messer“ steht auf der Themen-Sperrliste, deshalb lieber „Klinge“; das Produktwort aus products.json ist
  erlaubt).
- Nummern dürfen nicht mit Zahlen im Foto zusammenfallen: Die Anzeige zeigte „06“, deshalb trägt sie das Etikett 05.

## Gelernt beim ersten Video (24.11.)
- **Zubehör, das aus dem Gerät herausfliegt, behauptet, es werde darin aufbewahrt** (Muss-Punkt des Prüfers).
  Die Vorlage lässt Zubehör deshalb von unten einfliegen, nur das echte abnehmbare Teil springt vom Gerät ab.
- **Heller Ring um dunkle Produkte** entstand mit `kante` 44: Graue Mischpixel galten als deckend. Mit 230 und
  1 px Einziehen ist der Rand sauber.
- **Trennstelle:** Geschnitten wird an der schmalsten Stelle zwischen Teil und Gerät. Wird weiter innen geschnitten,
  wirkt das Gerät beschädigt (gerade abgeschnittene Front). Ist die Kappe eines runden Teils im Foto verdeckt,
  ergänzt `rund` sie für den Flug.
- **Hochgerechnete Teile** werden weich: `skal` höchstens 1,6, nur sanft schärfen (stärker gibt Treppenkanten).
- **Unterzeilen** mindestens 34 px und hell; lange Unterzeilen mit `\n` umbrechen.
- **Ton:** Ein „pop“ allein geht unter der Musik unter. Die Vorlage legt deshalb auf jedes Etikett zusätzlich einen
  „tipp“. Whooshs höchstens 0,5, sonst steigt die Spitze nach AAC über −1 dBTP. Mit −7/+6 dB ergab
  cinematic_soft −14,9 LUFS, −2,8 dBTP und 22 von 28 hörbaren Klängen.
- **Prüfer-Punkte für dieses Format:** Passen „zerlegt“ und „Was steckt drin?“ zu dem, was gezeigt wird?
  Kommt Zubehör von außen? Ist das Gerät an der Trennstelle unversehrt? Gibt es Säume oder Zacken an den
  Freistellern? Fallen Nummern mit Zahlen im Foto zusammen? Sind Linien nur dort gezogen, wo ein Foto die Lage belegt?

## Gelernt beim zweiten Video (52 Reinigungsbürste, 24.11.)
- **Ohne abnehmbares Teil:** Gibt es das Gerät mit Aufsatz nur mit Effekten (Wasserspritzer, Röntgenbild),
  das Maßfoto ohne Aufsatz nehmen und `teil` weglassen: Das Gerät bleibt ganz, alles Zubehör kommt von unten.
- **Namen nur aus products.json:** Nennt products.json die Aufsätze nicht einzeln, bekommen sie nur Nummern
  (`"name": ""`). Herstellernamen aus Fotos (z. B. „Lamb Fleece“) würden Material behaupten.
- **Maße nur aus products.json:** Stehen sie nur im Foto, `masse` weglassen. Die Etiketten des Schnitts „klein“
  dann mit `ab` (0,45 / 0,85 s) früher setzen, sonst ist das letzte nur 0,6 s zu sehen.
- **Schatten unter Sockeln** im Herstellerfoto ist teils dunkler als der weiße Ring – Helligkeit trennt das nicht,
  eine waagerechte Box-Kante sieht abgeschnitten aus (Muss-Punkt des Prüfers). Lösung: `boden`-Ellipse je Teil
  (Ringbreite je Zeile messen: links/rechts erste Pixel < 248), `schwelle` 246. Eine Griffkante am Boxrand hängt
  sonst als Strich am Teil.
- **Merkmale am Gerät ohne Nummer**, wenn die Reihe schon nummeriert ist: „08 Akku“ direkt nach „7 Aufsätze dabei“
  wirkte wie ein weiteres Teil im Paket (Prüfer). Bei 58 (4 Aufsätze, „Was steckt drin?“) passten die Nummern.
- **„alles“ vermeiden:** „Was ist alles dabei?“ verspricht Vollständigkeit, das Paket enthält aber auch Kabel und
  Halter → „Was ist dabei?“.
- **Lange Produktnamen** bricht die Endkarte bei 660 px um („Akku-Reinigungsbürste / mit 7 Aufsätzen“).
- Titel höchstens etwa 21 Zeichen bei 66 px („Reinigungsbürste, zerlegt.“ war zu breit → „Putzbürste, zerlegt.“).
- **Jeder Hook ist neu:** 58 „Was steckt drin?“, 52 „Was ist dabei?“.
- Silbergraues Produkt auf dunklem Grund wirkt sehr gut (Kontrast größer als bei Schwarz). Ton mit −7/+6 dB:
  −14,9 LUFS, −2,6 dBTP, 28 von 32 Klängen hörbar.
- **Gegenprobe bei Vorlagenänderungen:** 58 neu rendern und die Standbilder mit der Referenz vergleichen. Eine
  geänderte Zeilenhöhe auf der Endkarte hatte die abgenommene Fassung verschoben.

KI-Kennzeichnung: **nein** (echte Shopfotos, eigene Animation per Code, eigene Musik, synthetische Klänge).
