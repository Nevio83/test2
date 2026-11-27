# Hooks, Aufbau und Tabuwörter (aus MotionForge, für Maios)

**Stand 25.11.2026.** Quelle: MotionForge `skills/script-and-hooks` (Hook-Typen, Sprachliste Deutsch) und
`skills/motion-director/references/story-formats.md` (MIT, Commit `a7e53df`). Zusammengeführt mit `Marketing/config/brand_voice.md`
und `compliance_rules.json` – **die beiden Maios-Dateien gehen bei Widerspruch vor.**

## 1. Hook-Regeln (beides zusammen)

| Regel | Quelle |
|---|---|
| Hook = Aussage, die eine Frage aufmacht, **höchstens 6 Wörter**, steht groß in Bild 0 | Maios (MotionForge erlaubt 10 Wörter) |
| Kein Preis, keine Auflösung, kein „Link im Profil“ vor 3 s | Maios |
| Konkret: eine Zahl, ein Gegenstand, ein sichtbares Ergebnis. Keine Begrüßung, kein Anlauf | MotionForge |
| Innerhalb von 3 s weiß man, was man bekommt (eine Anzahl, ein Ergebnis, eine Lösung) | MotionForge |
| Das Versprechen wird im Video eingelöst (Hook ohne Einlösung = Klickköder) | MotionForge |
| **2–3 Hooks verschiedener Typen** vorschlagen, Typ dazuschreiben, einen empfehlen und warum | MotionForge |
| Jedes Mal neu formulieren, nie denselben Hook zweimal | Maios |
| @maiosshop.com bekommt eine leicht andere Hook-Zeile | Maios |

## 2. Die acht Hook-Typen – mit Maios-Beispielen

Beispiele nur mit Angaben aus products.json (Stand 25.11.). Vor Verwendung neu prüfen.

| Kürzel | Typ | Wann | Maios-Beispiel |
|---|---|---|---|
| **P** | Beweis | das Video selbst zeigt es | „Eine Flasche, zwei Jobs.“ (85: sprühen oder gießen) |
| **C** | Neugier-Lücke | es gibt ein nicht offensichtliches Detail, die Antwort kommt später | „Achte auf den Kopf der Lampe.“ (113: Kopf bis 90° neigbar) |
| **S** | eigene Geschichte | nur echte Erlebnisse von Nevio | – (nicht erfinden; nur wenn Nevio etwas erzählt) |
| **F** | Problem benennen | eine konkrete, bekannte Situation | „Handy leer, Steckdose weit weg?“ → als Aussage: „Steckdose weit weg. Kein Problem.“ (70/96/97) |
| **B** | Irrtum aufdecken | ein verbreiteter Glaube ist falsch – **braucht eine Quelle** | nur im Format W mit Beleg |
| **R** | Ergebnis vorab | es gibt ein sichtbares Vorher/Nachher | „Vorher Fugen, nachher …“ (52, nur mit echtem Foto) |
| **N** | Zahlen-Versprechen | Liste, feste Anzahl | „4 Ideen fürs Wichteln.“ (Katalog) · „7 Aufsätze, ein Griff.“ (52) |
| **T** | Lob, dann Haken | ein ehrlicher Nachteil | „Lädt durch die Hülle. Aber nicht ohne Netzteil.“ (65: Netzteil nicht enthalten) |

Typ **T** ist für Maios besonders wertvoll: `brand_voice.md` verlangt Ehrlichkeit über Grenzen („kostet ein paar Klicks und
spart Retouren“), und products.json nennt solche Grenzen oft selbst (65 „Netzteil nicht enthalten“, 55 „Nur für trockene Zutaten“).

## 3. Aufbau: acht Erzählformen → Maios-Formate

MotionForge wählt die Form nach dem Inhalt, nicht nach Geschmack. Wenn zwei passen: die, deren erstes Bild sich leichter
stark machen lässt.

| Inhalt | Form (MotionForge) | Maios-Format | Ablauf in 10–13 s |
|---|---|---|---|
| ein Ergebnis, das kaum zu glauben ist | 1 Beweis zuerst | Edel, Zerlegt | Ergebnis + Hook → „so geht’s“ → 2–3 Schritte → Ergebnis mit neuem Detail → Ende |
| ein Problem, das man gerade hat | 2 Problem → Lösung | WW, Fallakte, Puppenhaus | Problem in einem Bild → Ursache → Lösung in 1–3 Schritten → gelöster Zustand → Ende |
| mehrere Dinge/Tipps | 3 Liste | **Katalog**, Motion-Spot `gruende` | Anzahl + Versprechen → je Punkt ein Takt, gleicher Rhythmus → Ende (speicherbar) |
| ein verbreiteter Irrtum | 4 Irrtum prüfen | Format W | Glaube → Gegenbeleg (mit Quelle) → was stattdessen gilt → Merksatz |
| eine sichtbare Veränderung | 5 Vorher/Nachher | Kandidat `before-after-split` | Nachher kurz → Vorher → Veränderung → Nachher mit Schieberegler |
| ein Ablauf zum Nachmachen | 6 Anleitung | Motion-Spot, Zoom-Rätsel | was man danach kann → Schritt 1..n (je ein Ergebnis) → fertig |
| eine Entwicklung über Zeit | 7 Zeitleiste | Format W | heute → Ursprung → Stationen (immer schneller) → heute verstanden |
| ein Produkt mit einem Ziel | 8 Kleine Geschichte | WW „Was wäre wenn“, Vision-Edit | Wunsch → Hindernis → Wendung → Ergebnis → Merksatz |

Regeln für jede Form (MotionForge, passen 1:1): Hook wird eingelöst · alle 2–4 s etwas Neues (Maios: 1–2 s) · **eine**
Akzentfarbe bedeutet im ganzen Video dasselbe (bei uns Gold) · vor der größten Enthüllung 0,3–0,8 s fast Stille in Bild
und Ton, der stärkste Klang auf der Enthüllung · das letzte Bild steht mindestens 1 s · das Ende greift das erste Bild auf
(Loop – passt zu unserem Loop-Clip-Standard).

## 4. Behauptungsliste (vor jedem Text)

Aus MotionForge `script-and-hooks` §5, für Maios vereinfacht. Jede prüfbare Aussage im Bild, in der Caption und im
angepinnten Kommentar kommt in eine Liste:

| Aussage | wo | Risiko | Quelle | Status |
|---|---|---|---|---|
| „470 ml“ | Platte, Caption | hoch (Zahl) | products.json 85 `features` | steht drin |
| „sprühen oder gießen“ | Makro 01/02 | mittel | products.json 85 `description` | steht drin |

Risiko **hoch**: Zahlen, Maße, Leistung, Zeiten, Vergleiche, „erste/einzige/beste“. Ohne Quelle in products.json →
streichen oder abschwächen („laut Hersteller“ nur, wenn es so in products.json steht). Claude markiert nie selbst etwas als
„wahr“ – „steht drin“ heißt nur: nachvollziehbar. Die Liste geht mit dem Liefer-Paket an Nevio, wenn etwas unsicher ist.

## 5. Tabuwörter (eine Liste für alles)

Gilt für Hook, Bildtext, Caption, Kommentar, Titelbild. Auch **ähnliche Formulierungen** gleicher Bauart.

**Aus `brand_voice.md` / `compliance_rules.json` (rechtlich oder Markenstimme):** revolutionär, bahnbrechend, Gamechanger ·
Must-have, No-Brainer, Life-Hack · unglaublich, wahnsinnig, krass · perfekt, das Beste, Nummer 1, Marktführer · nur heute,
letzte Chance, nur noch wenige · heilt, lindert, hilft gegen, therapiert, gegen Schmerzen, stärkt das Immunsystem ·
garantiert, 100 % sicher, ohne Risiko · Schnäppchen, Mega-Deal, unschlagbar, günstigster Preis · zzgl./inkl. MwSt. ·
fremde Marken (Apple/iPhone, Samsung, Dyson, Amazon, TikTok Shop …).

**Neu aus MotionForge (deutsche „KI-Sprech“-Liste):** Das ändert alles · Keiner spricht darüber · Lass uns eintauchen ·
In der heutigen schnelllebigen Welt · Schnallt euch an · Die Ära von … ist vorbei · Stell dir eine Welt vor, in der … ·
Aber das ist noch nicht alles · Entfessle das volle Potenzial · Es ist nicht nur X, es ist Y · Auf das nächste Level heben ·
Ohne Umschweife · Zusammenfassend lässt sich sagen · Hier kommt der Clou.

**Muster, die raus müssen (jede Sprache):** „nicht X, sondern Y“ als Füllsatz · eine Frage, die der nächste Satz grundlos
beantwortet · drei Adjektive hintereinander · eine Enthüllung **ankündigen** statt sie zu zeigen.
**Stattdessen:** die konkrete Tatsache – welches Teil, welche Zahl, was es macht – und es im Bild zeigen.

> Achtung bei Produktnamen: 97 heißt „Mini-Powerbank 5.000 mAh **für iPhone**“, 103 „Ansteckmikrofon **fürs iPhone**“.
> `compliance_rules.json` sperrt „iphone“ als Fremdmarke. Diese Produkte nur nach Rücksprache mit Nevio in Videos.

## 6. Schlusszeilen (Handlungsaufforderung)

MotionForge-Vorlagen, auf Maios angepasst. Höchstens zwei Aufforderungen stapeln; die Zeile passt zur Endkarte.
- „Link im Profil.“ (Standard, steht auf jeder Endkarte)
- „Speicher dir das für die Geschenkesuche.“ (erlaubt laut VIDEO-HANDBUCH, keine Belohnung)
- „Schick das jemandem, der noch Wichtelideen sucht.“
- Entweder-oder-Frage für den angepinnten Kommentar („Schwarz oder Weiß?“ – nur Farben/Varianten aus products.json)
- **Nicht:** „Kommentier X und ich schick dir …“ (Bedingung fürs Kommentieren – nicht erlaubt)

## 7. Für Format W (Stimme): Zahlen so schreiben, wie sie gesprochen werden

Tempo Deutsch 2,0–2,3 Wörter/s → 30 s ≈ 65 Wörter, 45 s ≈ 100 Wörter. Mehr Text = kürzen, nie die Stimme beschleunigen.

| im Bild | für die Stimme |
|---|---|
| 470 ml | vierhundertsiebzig Milliliter |
| 20,99 € | zwanzig Euro neunundneunzig (Preis bei W aber nur in der Caption) |
| 10.000 mAh | zehntausend Milliampere-Stunden |
| 3. Schritt | dritter Schritt |
| z. B. / ca. | zum Beispiel / etwa |

Keine Zeichen im Sprechtext, die falsch vorgelesen werden: `%`, `&`, `/`, `°`, `+`, `#`, Emojis. Satzzeichen sind Timing:
ein Punkt gibt eine längere Pause als ein Komma.

---
Hook-Typen, Erzählformen und deutsche Tabuliste: © 2026 motionforge contributors, MIT (`LICENSE-motionforge.txt`).
