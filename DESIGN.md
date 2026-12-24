---
version: alpha
name: Maios Packzettel
description: Marke für den Maios-Shop ab 12/2026. Der Shop verschickt aus einem Lager in Deutschland, und genau das wird zur Gestalt – Paketschein, Lagernummer, Lieferzeit als Feld. Helles Packpapier, Tinte, ein Signalorange nur zum Kaufen.

colors:
  grund: "#F3F1EA"          # Packpapier hell, Seitenhintergrund
  flaeche: "#FFFFFF"        # Karten, Fotos, Felder
  flaeche-2: "#E8E5DB"      # Überfahren, Bänder
  linie: "rgba(23,25,28,.14)"
  tinte: "#17191C"          # Text 1, starke Rahmen, Fokus
  text-2: "#474B52"
  text-3: "#5F636A"
  akzent: "#B83A0B"         # Signalorange, nur Kaufknopf
  akzent-tief: "#9C3109"    # gedrückt / überfahren
  ok: "#1E6B45"
  fehler: "#B42318"
  fuss: "#17191C"
  fuss-text: "#F3F1EA"
  fuss-2: "#C9C6BD"

typography:
  anzeige:   { fontFamily: "Chivo", fontSize: "clamp(36px, 5.4vw, 64px)", fontWeight: 500, lineHeight: 1.04, letterSpacing: "-0.025em" }
  titel-1:   { fontFamily: "Chivo", fontSize: "clamp(28px, 3.2vw, 38px)", fontWeight: 500, lineHeight: 1.12, letterSpacing: "-0.015em" }
  titel-2:   { fontFamily: "Chivo", fontSize: "clamp(24px, 3vw, 32px)", fontWeight: 500, lineHeight: 1.2, letterSpacing: "-0.01em" }
  titel-3:   { fontFamily: "Chivo", fontSize: 18px, fontWeight: 500, lineHeight: 1.3 }
  text:      { fontFamily: "Chivo", fontSize: 16px, fontWeight: 400, lineHeight: 1.5 }
  text-gross:{ fontFamily: "Chivo", fontSize: 18px, fontWeight: 400, lineHeight: 1.55 }
  klein:     { fontFamily: "Chivo", fontSize: 14px, fontWeight: 400, lineHeight: 1.45 }
  feld:      { fontFamily: "Chivo Mono", fontSize: 13px, fontWeight: 400, lineHeight: 1.4 }   # Beschriftungen, Nummern, Pflichthinweis
  feld-klein:{ fontFamily: "Chivo Mono", fontSize: 12px, fontWeight: 400, lineHeight: 1.3 }
  preis:     { fontFamily: "Chivo", fontSize: 40px, fontWeight: 500, lineHeight: 1, fontFeature: "tnum" }

rounded:
  r-1: 2px
  r-2: 4px

spacing: [2, 4, 8, 12, 16, 24, 32, 48, 64, 96]

components:
  knopf-kauf:   { backgroundColor: "{colors.akzent}", textColor: "#FFFFFF", rounded: "{rounded.r-2}", height: 48px, padding: "0 20px" }
  knopf-rand:   { backgroundColor: "{colors.flaeche}", textColor: "{colors.tinte}", border: "1.5px solid {colors.tinte}", rounded: "{rounded.r-2}", height: 48px }
  karte:        { backgroundColor: "{colors.flaeche}", border: "1px solid {colors.linie}", rounded: "{rounded.r-2}" }
  paketschein:  { backgroundColor: "{colors.flaeche}", border: "1.5px solid {colors.tinte}", rounded: "{rounded.r-2}" }
  feld:         { backgroundColor: "{colors.flaeche}", border: "1px solid {colors.text-3}", rounded: "{rounded.r-2}", height: 48px }
---

## Overview

Maios verkauft 64 praktische Dinge für Küche, Körperpflege, Technik und Licht. Die meisten Kundinnen und Kunden
kommen von TikTok aufs Handy und kennen den Shop nicht. Was sie überzeugt, sind keine großen Worte, sondern Fakten:
**ab Lager Deutschland, 3–8 Werktage, versandkostenfrei, 30 Tage Rückgabe, Karte oder Klarna.**

„Packzettel“ macht diese Fakten zur Gestalt. Die Seite sieht aus wie das, was am Ende wirklich ankommt: helles
Packpapier, Tinte, gestrichelte Abrisskanten, beschriftete Felder in Schreibmaschinenschrift. Jedes Produkt trägt seine
Lagernummer („Nr. 092“), die Kaufseite hat einen Paketschein mit Lager, Lieferzeit, Versand, Rückgabe und Zahlung.
Farbe gibt es nur an einer Stelle: das Signalorange des Kaufknopfs, wie Paketband.

**Begründung in zwei Sätzen:** Der einzige echte Vorsprung von Maios gegenüber Billig-Dropshipping ist der Versand aus
Deutschland, also gehört er nicht in ein Werbebanner, sondern in die Form jeder Seite. Ein Paketschein ist sachlich,
prüfbar und unverwechselbar, und die weißen CJ-Fotos stehen darin in weißen Feldern, als lägen sie im Karton.

**Prinzipien und woher sie kommen**
- **IBM (Carbon):** alles auf dem 4-px-Raster; Überzeilen in Satzschreibung statt Versalien; 48 px Tippfläche; Feldzustand
  über den Rand.
- **DJI:** Fotos als Studio-Kacheln auf Weiß mit Fugen; technische Werte groß und ruhig (Preis 40 px, Gewicht 500);
  Kaufleiste klebt unten.
- **Uber:** die Hauptaufgabe steht im Titelbereich („Sortiment ansehen“, dazu neun Produkte mit Preis); drei Knopfstufen ohne neue Farbe (gefüllt, Rand, Text).
- **Querschnitt (alle 28 Systeme):** eine Kauffarbe, Foto zuerst, Vertrauen an festen Orten.

**Kennzeichen**
- Zwei Schriften: Chivo für alles Lesbare, Chivo Mono für Beschriftungen, Nummern und Pflichthinweise.
- Gestrichelte Linie (`1px dashed tinte`) trennt Abschnitte wie eine Abrisskante; durchgezogene Haarlinien trennen
  Zeilen.
- Signatur: der **Paketschein** mit Lochung (zwei halbe Kreise an der Abrisslinie). Er erscheint genau zweimal: als
  „Tipp des Tages“ auf der Startseite und als Kaufbereich auf jeder Produktseite. Sonst nirgends.
- Radien klein (2 und 4 px): Papier hat Ecken.

## Colors

### Marke und Akzent
- **Signalorange** `#B83A0B` (`akzent`): nur der gefüllte Hauptknopf: kaufen, zur Kasse, ein Formular absenden,
  sonst der eine Weg, um den es auf der Seite geht („Sortiment ansehen“ auf der Startseite, „Weiter einkaufen“ im
  leeren Warenkorb, „Zum Newsletter“ bei den Gutscheinen). Weiß darauf **5,76 : 1**. Gedrückt/überfahren `#9C3109` (**7,35 : 1**). Nie als
  Text, nie als Fläche, nie für Symbole.
- **Tinte** `#17191C`: Text, starke Rahmen (Paketschein, Kopfband, Newsletter-Kasten), Fokusring, Zahl am Warenkorb.

### Flächen
- **Packpapier** `#F3F1EA` (`grund`): Seitenhintergrund, auch `theme-color`.
- **Weiß** `#FFFFFF` (`flaeche`): jede Karte, jedes Foto, jedes Feld. Produktfotos stehen **immer** auf reinem Weiß,
  nie auf Packpapier, nie eingefärbt (`mix-blend-mode` ist verboten).
- **Packpapier dunkel** `#E8E5DB` (`flaeche-2`): Überfahren von Randknöpfen, ruhige Bänder.
- **Haarlinie** `rgba(23,25,28,.14)`: Kartenrand, Zeilentrenner.
- **Fuß** `#17191C` mit Text `#F3F1EA` (**15,58 : 1**) und gedämpft `#C9C6BD` (**10,31 : 1**).

### Text (drei Rollen)
| Rolle | Farbe | auf Packpapier | auf Weiß |
|---|---|---|---|
| Text 1 | `#17191C` | 15,58 : 1 | 17,61 : 1 |
| Text 2 | `#474B52` | 7,75 : 1 | 8,76 : 1 |
| Text 3 (Beschriftung) | `#5F636A` | 5,34 : 1 | 6,04 : 1 (auf `#E8E5DB`: 4,79 : 1) |

### Status (nie nur über Farbe, immer mit Symbol und Satz)
- **Erfolg** `#1E6B45`: 6,47 : 1 auf Weiß, 5,73 : 1 auf Packpapier.
- **Fehler** `#B42318`: 6,57 : 1 auf Weiß, 5,82 : 1 auf Packpapier. Fehlerfarbe ist nie Kauffarbe.

## Typography

### Schriften
- **Chivo** (Omnibus-Type, SIL OFL 1.1), variabel 400–800, `latin` + `latin-ext`, liegt in `/schriften/`.
  Benutzt werden nur 400 und 500.
- **Chivo Mono** (Omnibus-Type, SIL OFL 1.1), variabel 400–800, `latin` + `latin-ext`, in `/schriften/`. Benutzt wird
  nur 400.
- Symbole: Bootstrap Icons 1.11.3 aus `/schriften/bootstrap-icons/` (MIT), eine Größe je Ort (20 px im Kopf, 18 px im
  Text), Farbe = Textrolle.

### Stufen
| Stufe | Größe | Gewicht | Zeilenhöhe | Wofür |
|---|---|---|---|---|
| Anzeige | 36 → 64 px | 500 | 1,04 | eine Aussage je Seite (Startseite) |
| Titel 1 | 28 → 38 px | 500 | 1,12 | Produktname |
| Titel 2 | 24 → 32 px | 500 | 1,2 | Abschnitte |
| Titel 3 | 18 px | 500 | 1,3 | Kartenblöcke, Fragen |
| Preis | 40 px | 500 | 1 | Produktseite, `tabular-nums` |
| Text | 16 px | 400 | 1,5 | Fließtext, max. 65 Zeichen |
| Text groß | 18 px | 400 | 1,55 | Unterzeile der Anzeige |
| Klein | 14–15 px | 400 | 1,45 | Kartennamen, Fuß |
| Feld | 13 px Mono | 400 | 1,4 | Beschriftungen, „Nr. 092“, „Endpreis inkl. MwSt.“ |
| Feld klein | 12 px Mono | 400 | 1,3 | `dt` im Paketschein, Kartennummer |

### Regeln
- Satzschreibung überall, keine Versalien mit Laufweite. Die Wortmarke ist das einzige Versalwort.
- Negative Laufweite nur ab Titel 2 aufwärts; Mono nie mit Laufweite.
- Hierarchie über Größe und Farbe, nicht über Gewicht. Kein Kursiv zur Betonung.
- Beträge immer `font-variant-numeric: tabular-nums`, deutsches Format „58,99 €“.
- Zahlenbereiche („3–8 Werktage“) nie am Gedankenstrich umbrechen: `<span class="m-zeitraum">` (nowrap). Keine
  Wortverbinder `&#8288;`, denn `test/rechtstexte-kasse.test.js` liest die Lieferzeiten im Quelltext.
- Eingabefelder mindestens 16 px (sonst zoomt Safari).

## Layout

### Abstände
4-px-Raster mit 2-px-Halbschritt: **2 · 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96**. Abstand innen < Abstand zwischen
Gruppen < Abstand zwischen Abschnitten. Abschnitte am Handy 48 px, am Rechner 48–72 px. Kaufen ist dicht (Warenkorb,
Kasse, Kaufspalte), erzählen hat Luft (Startseite).

### Raster
- Seitenbreite max. 1280 px, Rand 16 px (Handy) bzw. 24 px.
- Karten: 2 Spalten am Handy, 4 ab 700 px (auf dem Tablet so groß wie am Handy), Abstand 12 bzw. ab 900 px 16 px.
- Tablet hochkant (700–899 px): Titelbereich, Produktseite und Schaufenster schon zweispaltig, Kopf und Leisten wie am Handy.
- Produktseite ab 900 px: Galerie 1,15 fr (klebt), Kaufspalte 1 fr, Abstand 56 px.

### Leerraum
Keine Abschnittshintergründe im Wechsel. Abschnitte trennt eine gestrichelte Linie, nicht eine Farbfläche.

## Elevation & Depth
Flach. **Keine Schatten** außer dem Fokusring. Tiefe entsteht nur durch Weiß auf Packpapier und durch Rahmen
(1 px Haarlinie für Karten, 1,5 px Tinte für Paketschein, Kopf- und Kaufleiste). Ebenen über feste Namen:
`--m-z-leiste: 200`, Dialoge und Hinweise `--m-z-dialog: 300`.

## Shapes

### Radien
- `2px` Vorschaubilder, `4px` alles andere (Knöpfe, Karten, Felder, Paketschein). Keine Pillen außer der Warenkorb-Zahl.
- Innen = außen − Abstand; bei 4 px Außenradius bleiben innen 2 px oder 0.

### Fotogeometrie (Bildstil für die weißen CJ-Fotos)
- Immer quadratisch (`aspect-ratio: 1`), `object-fit: contain`, auf reinem Weiß, Innenabstand 12–24 px, damit das
  Produkt etwa 70–80 % der Fläche füllt.
- Rahmen 1 px Haarlinie; das Foto selbst bekommt keinen Radius, keinen Schatten, keine Bewegung beim Überfahren.
- Kein Text auf Fotos. Viele CJ-Fotos tragen eigene Schrift; dagegen hilft nur ein ruhiges Umfeld.
- Bildbeschriftung („Nr. 092 · Bild 1 von 5“) steht im weißen Rand unten links in Mono, nie auf dem Motiv.
- Szenenfotos (Produkt in einer Umgebung) nur in der Galerie, nicht als Kartenbild, wenn ein weißes Foto existiert.
- Titelbereich der Startseite (Nevios Wahl, 23.12.2026): neun Produkte mit Preis, keine Szenenfotos.
- Ausnahme von Farben und Schrift: der amtliche EU-Hinweis zur Gewährleistung (blau, `images/eu-gewaehrleistung-de.jpg`). Immer ganz und
  unverändert zeigen, ohne Rahmen, Zuschnitt oder Zusatz, am Computer höchstens 560 px breit im Warenkorb.

## Components

### Knöpfe
Eine Form (48 px hoch, 4 px Radius, 0 20 px Polsterung, Chivo 500 16 px). Varianten nur über Füllung und Rand:
1. **Kauf** – Signalorange gefüllt, weißer Text. Genau einer je Ansicht.
2. **Rand** – Weiß mit 1,5 px Tinte (z. B. „So liefern wir“, Merken).
3. **Text** – unterstrichen, ohne Fläche („Details“).
- Symbolknopf 44 × 44 px, Symbol 20 px; kleine Symbole bekommen die volle Fläche.
- Zustände: siehe unten.

### Karten
Weiß, 1 px Haarlinie, 4 px Radius. Foto oben (quadratisch, 16 px Innenabstand, Trennlinie darunter), dann Mono-Nummer,
Name (ungekürzt, 15 px 500), ein Merkmal (`kurz` aus `products.json`, 14 px, höchstens 40 Zeichen), bei mehreren Farben
antippbare Punkte (Fläche 44 px, das Foto wechselt auf der Karte) mit Anzahl oder gewählter Farbe, Fuß mit Preis links und Lieferzeit rechts (Mono 12 px). Merken-Herz als
44-px-Symbolknopf rechts neben der Nummer, nie auf dem Foto. Überfahren: Rand wird Tinte, sonst bewegt sich nichts.
Im Sortiment der Startseite folgt unten eine Zeile mit „In den Warenkorb“ (Text, kein Orange) und dem Symbolknopf für
die Schnellansicht. Nicht lieferbar: „Zurzeit nicht lieferbar“ statt der Lieferzeit, der Knopf wird zu
„Benachrichtigen lassen“.

### Sortiment in Schritten (Startseite)
Zuerst 12 Karten am Handy, 16 am Computer, reihum aus allen vier Regalen, die neun Produkte aus dem Titelbereich zuletzt.
Darunter Stand („12 von 64 Produkten“) und der Rand-Knopf „24 weitere anzeigen“; neue Karten kommen darunter dazu, der Fokus
geht auf die erste neue. Kein endloses Nachladen: Der Fuß bleibt erreichbar. Regal, Sortierung und Suche stehen in der
Adresse; wer vom Produkt zurückkommt, landet bei derselben Karte.

### Suche und Ergebnisliste
Leeres Feld angetippt: die vier Regale, „Nach Anlass“ und „Geschenkefinder“ als Knöpfe (`STOEBERN` in `suche.js`), auf Unterseiten am
Handy ist das zugleich das Menü. Die Liste unter dem Feld zeigt höchstens acht Treffer, darunter „Alle 14 Treffer ansehen“. Enter zeigt die Treffer im
Sortiment, Überschrift „Treffer für „lampe““, daneben „Suche aufheben“. Keine Treffer: ein Satz, dazu „Alle Produkte“, „Nach
Anlass“ und „Geschenkefinder“, nie eine leere Fläche. Andere Wörter für dieselbe Sache stehen in `ANDERS` in `suche.js`.

### Paketschein (Signatur)
Weiß, 1,5 px Tinte. Kopfzeile in Mono („Tipp des Tages · Nr. 056“), Foto, Felder als Raster (`dl`, Beschriftung Mono
12 px, Wert Chivo 500), gestrichelte Abrisslinie mit zwei halben Lochungen, darunter die Handlung. Auf der Produktseite
ist er der ganze Kaufbereich: oben Preis (40 px), Farbe, Menge und Kaufknopf, unter der Abrisslinie die Felder Ab Lager · Lieferzeit · Rückgabe ·
Zahlung · Versand, Beschriftung über dem Wert. Alle Werte aus `products.json`,
`shipping-calculator.js` und den Rechtstexten.

Am Computer (ab 1100 px) liegt der „Tipp des Tages“ quer, die Abrisskante steht senkrecht vor dem Kaufknopf.

### Warenkorb an der Seite
`<dialog>` rechts, 420 px, am Handy volle Breite, 1,5 px Tinte links. Klappt auf Produktseiten nach dem Kaufknopf auf, dazu
über die Tasche im Kopf (auch auf der Startseite). Inhalt: Bestätigung, Artikel mit Menge, höchstens zwei Vorschläge aus
`passtDazu`, Zwischensumme, „Zur Kasse“ (das eine Orange), „Weiter einkaufen“.

### Wunschliste und „Für später“
Zeilen in einem weißen Kasten statt Karten: Foto 96 px, Name, Farbe/Menge, Preis, Lieferzeit, darunter „In den Warenkorb“ (Rand) und
„Entfernen“ (Text). Dieselbe Zeile auf der Wunschliste und unten im Warenkorb. Neueste oben.

### Felder und Formulare
48 px hoch, Weiß, 1 px Rand `#5F636A` (6,04 : 1), 4 px Radius, Beschriftung darüber (14 px 500), nie nur Platzhalter.
Fokus: Rand Tinte + 1 px Innenring. Fehler: Rand Fehlerfarbe, darunter Symbol + Satz („Bitte eine E-Mail-Adresse mit @
eingeben.“), `aria-invalid` und `aria-describedby`.

### Navigation
Kopf 64 px auf Packpapier: Wortmarke links, Textlinks (ab 900 px), Suche, Merkzettel, Warenkorb (mit Zahl in Tinte).
Die Suche ist ab 900 px ein Feld im Kopf; darunter öffnet die Lupe sie unter dem Kopf (Startseite: im Menü).
Darüber das Hinweisband in Mono („Ab Lager Deutschland · 3–8 Werktage · versandkostenfrei“) mit gestrichelter
Unterkante; auf Produktseiten steht dort keine Lieferzeit, weil jedes Produkt seine eigene Spanne nennt. Nur die
Startseite hat am Handy unten eine feste Leiste: Kontakt, Tipp des Tages, Warenkorb. „Vertrag widerrufen“ steht auf
jeder Seite im Fuß.

### Klebende Leiste unten (Produktseite und Warenkorb, nur Handy)
Weiß mit 1,5 px Tinte oben, Preis links, Kaufknopf rechts. Der Kontaktknopf sitzt darüber. Im Warenkorb steht links die
Summe, rechts „Zur Bestellung“; die Leiste geht weg, sobald der Bestellbereich im Bild ist. Regeln in `marke.css`.

### Ersatz und „Kürzlich angesehen“
Ausverkauft: unter dem Hinweis ein lieferbares, ähnliches Produkt als Zeile mit Foto, Name, Preis („Ähnlich und lieferbar“),
nie eine Sackgasse. „Kürzlich angesehen“ (kleine Karten, seitlich zu schieben) steht auf der Startseite nach den Fakten und
auf der Produktseite nach „Mehr aus …“, gespeichert nur im Browser und nur nach „Alle akzeptieren“.

### Auf einen Blick (Produktseite)
Weiße Fläche mit Haarlinie. Mit `punkte` in `products.json`: Foto in der Mitte, alle Erklärungen stehen gleich da. Ab 1100 px führt je eine
Linie waagerecht vom Text zu einem 12-px-Punkt am Teil, die Texte verteilen sich auf links und rechts. Darunter Kreise 32 px mit Zahl und eine
nummerierte Liste, am Tablet neben dem Foto, am Handy darunter. Tippfläche 44 px, der gewählte Punkt hebt seine Erklärung hervor. Der Punkt sitzt
am Rand des Teils, nie darüber, und nur, wo man das Teil wirklich sieht; Punkte untereinander mindestens 20 % Höhe Abstand, sonst müssen sie auf
verschiedene Seiten passen. Ohne `punkte`: vier Sätze in vier Feldern, am Handy als Zeilen.

### Nach oben
Rand-Knopf 48 × 48 px mit Pfeil, unten rechts über dem Kontaktknopf bzw. über der unteren Leiste. Erscheint erst nach einer
Bildschirmhöhe, auf allen Kundenseiten außer dem Warenkorb.

### Fragen
`details`/`summary`, Zeilen 56 px hoch, Plus dreht sich um 45° (160 ms), Haarlinie unten.

### Fuß
Tinte als Fläche, Wortmarke hell, drei Linkgruppen (Shop, Hilfe, Rechtliches) mit Mono-Überschrift, darunter die
Zeile „Alle Preise inkl. MwSt.“.

## Bewegung (nach apple-design)
- Rückmeldung beim Drücken, nicht beim Loslassen: `:active { transform: scale(.98) }`.
- Eine Kurve für alles: `cubic-bezier(.25, 1, .5, 1)` (sanfter Auslauf, kein Nachfedern). Dauer 160 ms für Druck und
  Farbe, 320 ms für Ein- und Ausblenden.
- Nur `transform` und `opacity` (und Farben) animieren; nie `width`, `height`, `top`, `margin`; nie `transition: all`.
- Keine Schleifen (kein Pulsieren, Schimmern, Atmen), keine Bewegung an Fotos außer den folgenden.
- Fünf Bewegungen auf Nevios Wunsch (23.12.2026), jede zeigt, was gerade passiert:
  - Das Kartenfoto wächst in die Produktseite (420 ms, Seite blendet in 240 ms über). Freigabe und Skript (`seitenwechsel.js`)
    stehen im Kopf der Seite, bewegt wird nur mit `transform`.
  - Nach „In den Warenkorb“ springt das Foto in die Tasche (440 ms), erst danach zählt die Zahl hoch. Nur Startseite.
  - Ein Farbpunkt auf der Karte blendet das Foto dieser Farbe ein.
  - Lampen: „Licht im Raum aus“ legt einen dunklen Schleier über die Seite, das Foto (Feld `nacht`) leuchtet. Der unscharfe
    Schein dahinter ist die einzige Ausnahme vom Verbot „kein Leuchten“. Nur Fotos, auf denen die Lampe sichtbar an ist.
  - „So liefern wir“: Ein Paket fährt beim Scrollen die Schritte ab, am Handy senkrecht, ab 900 px waagerecht.
- Regal oder Sortierung gewechselt: Karten gleiten in 320 ms an ihren neuen Platz (View Transition, nur sichtbare Karten).
  Ohne Unterstützung im Browser oder bei „Bewegung reduzieren“ wechselt die Liste sofort.
- Einblenden beim Scrollen (Nevios Wunsch, 23.12.2026): Produktkarten und Abschnitte kommen einmal herein, 20 px von unten,
  480 ms, höchstens 180 ms versetzt. Nur was beim Laden noch unter dem Bildschirm liegt, nie Rechtstexte, nie zweimal.
- Galerie: Wischen folgt dem Finger 1 : 1, beim Loslassen weiter in Wischrichtung (vorhandenes Verhalten bleibt).
- Ein- und Ausgang auf demselben Weg (Menü, Dialog).
- `prefers-reduced-motion: reduce` setzt alle Dauern auf 0.

## Zustände (nach Astryx)
| Zustand | Umsetzung |
|---|---|
| Ruhe | Grundwerte der Variablen |
| Überfahren | nur bei `(hover: hover)`: Kauf → `#9C3109`, Rand → Fläche `#E8E5DB`, Karte → Rand Tinte |
| Gedrückt | `scale(.98)` in 160 ms |
| Fokus | `outline: 2px solid tinte; outline-offset: 3px` (15,58 : 1), auf dem Fuß hell; Felder: Rand + Innenring |
| Ausgewählt | Rand: Tinte + 1 px Innenring (Farbkacheln, Vorschaubilder), am ARIA-Attribut (`aria-current`, `:checked`) |
| Deaktiviert | natives `disabled`, Fläche `#E8E5DB`, Text `#5F636A`, daneben der Grund in einem Satz |
| Lädt | Knopf behält Größe, Text transparent, Kreisel 18 px; doppelter Klick gesperrt (`aria-busy`) |
| Leer | gleicher Rahmen wie gefüllt, ein Satz, ein Knopf („Weiter einkaufen“), keine Fehlerfarbe |
| Fehler | Feld: Rand + Symbol + Satz; Seite: Meldung im Textfluss mit `role="alert"`; lädt etwas nicht: Satz + Knopf „Neu laden“ (`ladefehler` in `verkauf.js`), nie eine leere Fläche |
| Bestätigung | kurzer Hinweis auf Tinte mit `role="status"` („In den Warenkorb gelegt“) |

## Barrierefreiheit
Zoom erlaubt (`width=device-width, initial-scale=1`, kein `maximum-scale`). Text ≥ 4,5 : 1, Bedienelemente ≥ 3 : 1.
Tippflächen ≥ 44 px, Kaufknopf 48 px. Jede Seite hat „Zum Inhalt springen“, `main`, Überschriften in Reihenfolge, Felder
mit `label`. Symbole `aria-hidden`, Symbolknöpfe mit `aria-label`.

## Umsetzung im Code
- **`marke.css`** hält alle Werte als `--m-*` und die Bausteine mit Präfix `m-` (Kopf, Knöpfe, Karten, Paketschein,
  Felder, Fragen, Fuß, Cookie-Banner, Newsletter, Kontakt- und Widerrufsknopf). Jede Kundenseite lädt sie direkt nach
  `/schriften/schriften.css` und den Bootstrap Icons. Seiteneigene Regeln stehen in einer eigenen CSS-Datei danach.
- Namen hier → Variable: `grund` → `--m-grund`, `flaeche` → `--m-flaeche`, `flaeche-2` → `--m-flaeche2`,
  `linie` → `--m-rand`, `tinte` → `--m-text`, `text-2`/`text-3` → `--m-text2`/`--m-text3`, `akzent` → `--m-akzent`,
  `akzent-tief` → `--m-akzent-hover`, `fuss` → `--m-fuss`, Kurve und Dauer → `--m-kurve`, `--m-t-schnell`, `--m-t-mittel`.
- Werte nie als Zahl in Seiten-CSS wiederholen, immer die Variable nehmen.
- **Nichts springt beim Laden:** Bereiche, die ein Skript füllt, halten vorher Platz (`m-laedt`), Fotos haben `width`/`height`
  oder `aspect-ratio`. Die Hausschrift wird im Kopf jeder Seite vorgeladen.
- **Symbole:** `schriften/bootstrap-icons/fonts/shop-symbole.woff2` enthält nur die benutzten Zeichen (4 statt 130 KB). Neues
  Symbol: Zeichen in die Datei aufnehmen (`schriften/README.md`), sonst lädt der Browser wieder die ganze Schrift.
  `test/leiste-und-symbole.test.js` meldet fehlende.
- Kein Framework für neue Teile. Bootstrap bleibt nur dort geladen, wo bestehendes JS es braucht; das Aussehen kommt
  trotzdem aus `marke.css`.

## Do's and Don'ts

### Do
- Fakten statt Versprechen: Lager, Lieferzeit, Versand, Rückgabe, Zahlung, Lagernummer.
- Jede Produktangabe aus `products.json`; Länder und Kosten aus `shipping-calculator.js`.
- Weiße Fotos auf weißen Feldern, Packpapier nur drumherum.
- Ein Signalorange je Ansicht.

### Don't
- Keine Streichpreise, Countdowns, „Bestseller“, Besucherzähler, erfundenen Bewertungen, Bestände oder Kundenzahlen.
- Keine Verläufe, kein Leuchten (einzige Ausnahme: „Licht im Raum aus“, siehe Bewegung), kein Glas, keine Schatten, keine Emojis.
- Kein Versal-Text mit Laufweite (außer der Wortmarke), kein Fett über 500 im Fließtext.
- Den Paketschein nicht als Dekoration verteilen; er hat genau zwei Orte.
- Keine fremden Marken nachbauen: keine Paketdienst-Farben, keine Logos von DHL, DPD & Co.

## Quellen
Prinzipien aus VoltAgent/awesome-design-md (nur Prinzipien, keine Farben, Schriften oder Logos übernommen) und den
Astryx-Wiki-Regeln (Meta, MIT). Die Auswahl und die beiden anderen Richtungen (Stube, Klartext) liegen lokal in
`design-entwuerfe/`, nicht im Repo. Hairline ist nicht verwendet (nicht installiert).
