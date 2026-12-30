---
tags: [maios, entscheidungen]
---
# Entscheidungen

Neueste oben. Je Eintrag: Datum, was entschieden wurde, Link auf die Datei, in der es umgesetzt ist.
Wird von Claude nach jeder Sitzung mit einer Entscheidung ergänzt (siehe [[CLAUDE#10. Obsidian — Wissensablage (seit 16.11.2026, ersetzt Graphify)|CLAUDE §10]]).

## 2026-12-30
- **Werkstatt 1.3.2: Das Modell auf dem Laptop liest nichts zweimal.** Ein Nachtrag nach einer Pause dauerte auf Nevios Laptop drei Minuten, und fast die ganze Zeit las Gemma, was es schon
  kannte. Jetzt liegt das Gelesene auf der Platte und ist beim Tippen gleich wieder da, auch nach einem Neustart. Höchstens 1 GB, Texte mit Kundendaten nie: „Gelesenes behalten“ in
  [[maios-werkstatt/kern/lokal.js]].
- **„Noch etwas größer“ ändert die Zeile von eben.** Gemma hängte stattdessen eine zweite Regel an. Nach jeder Änderung steht jetzt im Gespräch, welche Zeile es war und wie sie heißt:
  `ebenGeaendert` in [[maios-werkstatt/kern/agent.js]].
- **Genannte Seiten findet die Werkstatt selbst, nicht das Modell.** „Ändere auf der Versandseite die große Überschrift“: Gemma suchte selbst und nahm in einem von sieben Versuchen die falsche.
  Jetzt liegt die Zeile schon beim Auftrag, bei „schreib darunter noch einen Satz“ der ganze Abschnitt. Neun von neun richtig, in 26 statt 81 Sekunden (hier gemessen, auf dem Laptop dauert
  beides rund dreimal so lang): [[maios-werkstatt/kern/seiten.js]].
- **Außerhalb von Maios zeigt die Werkstatt dem Modell selbst, was im Ordner ist.** Nevio will auch „einfach so coden“. Dort gibt es keine Landkarte, und Gemma fragte zurück, statt
  loszulegen, setzte Code an geratene Zeilen oder baute einen Knopf, der nichts tut. Jetzt liegt ein kleines Projekt ganz bei, ein größeres als Verzeichnis mit Zeilennummern, für neue
  Knöpfe und Felder ein Bauplan aus zwei Schritten und dazu, welche Funktion alles neu zeichnet: Vorher überschrieb ein Suchfeld die gespeicherte Liste, jetzt filtert es nur. „Bau einen
  Knopf ein, der alle Dinge abhakt“: sechs von sechs Mal richtig, jeder Knopf im Browser gedrückt. Ein Knopf ohne Code, ein überschriebener Knopf, eine gelöschte Zeile, die noch gebraucht
  wird, und Code, der als Text auf der Seite stünde, fallen auf, bevor „fertig“ dasteht: [[maios-werkstatt/kern/umriss.js]], [[maios-werkstatt/kern/ohne-wirkung.js]].

## 2026-12-29
- **Werkstatt 1.3: Sie sieht nach jeder Änderung selbst nach, bevor „fertig“ dasteht.** Anlass: Ein Modell baute einen Einkaufszettel fürs Handy, dessen Knopf halb aus dem Bild ragte,
  und meldete „für Smartphones optimiert“. Jetzt misst die Werkstatt die Seite am Handy, startet den Shop neu, wenn eine Datei des Servers dabei war, und lässt die passenden Prüfungen aus
  `test/` laufen (zusammen rund eine Sekunde statt zwei Minuten für alle). Gezählt wird nur, was vor der Änderung noch stimmte. Das Modell muss es richten; bleibt etwas übrig, steht es
  unter der Antwort: [[maios-werkstatt/kern/nachsehen.js]].
- **Die Lösung probiert die Werkstatt selbst aus, das Modell trägt sie nur ein.** Gemma riet beim zu breiten Knopf jedes Mal etwas anderes. Darum stellt das unsichtbare Fenster nacheinander
  die üblichen Lösungen ein, misst nach und nennt die, die wirklich hilft, samt Regel und Datei: `probiere` in [[maios-werkstatt/app/ansicht.js]].
- **Findet die Werkstatt einen Ordner nicht mehr, fragt sie, wo er jetzt liegt.** Nevio hat `vscode` auf dem Laptop von „Dokumente“ nach „Projekte“ verschoben. Windows meldet für einen
  fehlenden Ordner denselben Fehler wie für einen geschützten, und die Werkstatt hätte von einem Schutz geredet. Seine Aufträge kommen mit: `_istNochDa` in [[maios-werkstatt/kern/werkstatt.js]].
- **Auf dem Laptop liest Gemma in kleinen Schritten.** Beim ersten echten Auftrag dort (2 min 54 s, ohne Internet, richtig gelöst) stand die Anzeige eine Minute lang auf 0 %. Mit `-b 256` meldet
  das Modell achtmal so oft, wie weit es ist. Das kostet 3 % Tempo: [[maios-werkstatt/kern/lokal.js]].

## 2026-12-28
- **Eigene App „Maios Werkstatt“ und dasselbe in VS Code** (Nevio: „eine App zum programmieren oder weitere Dinge für maios wo das entweder lokal oder auch cloud geht sowas wie
  freellmapi nur als schöne app und in vscode“). Gratis-Modelle aus der Cloud oder Gemma auf dem Laptop, von selbst im Wechsel. Aufträge am Shop, Vorschau zum Antippen, Karten für
  TikTok, Produkttexte und Kundenantworten, Anschluss für andere Programme. FreeLLMAPI bleibt, wie es ist, und lässt sich als Quelle mitbenutzen. [[maios-werkstatt/README]].
- **Was die Werkstatt nie darf, steht im Programm und nicht nur in der Anweisung an das Modell:** `.env` bleibt zu; Kasse, Preise, Bestellnummern, Lieferant, Sicherheit und
  Rechtstexte nur nach einem Ja je Datei; nichts auf `main`, nichts live: [[maios-werkstatt/kern/schutz.js]]. Ausnahme: Im Chat, den VS Code selbst mitbringt, fragt niemand
  eigens nach, dort werden nur Zugangsdaten unkenntlich. Das steht neben dem Knopf, der ihn öffnet.
- **Werkstatt 1.1: neuesten Stand holen auf Knopfdruck, zum Speichern nur das Eigene angekreuzt.** Der Shop-Ordner auf dem Laptop war beim Einrichten fünf Tage alt, und 230 alte
  Dateien (Fotos, Seiten, Notizen) standen zum Speichern bereit und wären ins öffentliche Repo gekommen. Beim Holen geht nichts verloren, was nur auf dem Laptop liegt:
  [[maios-werkstatt/kern/git.js]].
- **Werkstatt 1.2: Der Shop zieht auf dem Laptop aus „Dokumente“ aus.** „Holen“ ging dort nicht, weil der Überwachte Ordnerzugriff von Windows in „Dokumente“ keinem Programm etwas
  zu ändern erlaubt, das er nicht kennt, auch Git nicht. Der Schutz bleibt an. Die Werkstatt merkt ihn und bringt den Shop mit einem Klick nach `C:\Users\nevio\Projekte\Maios`; der
  alte Ordner bleibt liegen, `.env` kommt nicht mit: [[maios-werkstatt/kern/ort.js]].
- **Werkstatt 1.2.1: Das Modell kennt seinen Namen, und „auf der Startseite“ heißt nur dort.** Auf „welches llm?“ kam „Ich bin ein KI-Assistent“, und eine Schrift auf den
  Produktkarten der Startseite wurde an der falschen Stelle größer. Der Hinweis vorab nennt jetzt die richtige Regel, und was nur eine Seite betrifft, kommt in deren eigenes
  Stylesheet statt in `marke.css`: [[maios-werkstatt/kern/stellen.js]].
- **Programmieren auch außerhalb des Shops** (Nevio: „geht das bei vscode auch ausserhalb von maios also einfach so coden“): „Neues Projekt“ in App und VS Code. Die strengen Regeln für
  Kasse, Preise und Recht und die Karten für den Shop gibt es nur dort.
- **„git merge“ läuft nie im Projektordner, wenn es dort eigene Stände gibt.** Scheitert es, setzt es den Ordner zurück, und wegen der gemischten Zeilenenden in
  `Marketing/trends/vorrat.md` ging im Test Ungespeichertes verloren. Beides wird jetzt neben dem Ordner zusammengeführt: `_zusammen` in [[maios-werkstatt/kern/git.js]].
- **Maios Studio 2.4.0: jedes Produkt in jedem Stil, nie zweimal dasselbe Video, mehr selbst bestimmen** (Nevio: „mach noch einen knop rein wo man jedes einzelne produkte
  auswählen kann für jedes einzelne stil“, „das man mehr für das video sagen kann wie ein prompter“, „das man immer wieder ein neues resultat bekommt“). Unter jedem Stil steht
  „Produkt wählen“, das Fenster „Anpassen“ zeigt das Video sofort als Vorschau, und jede Fassung hat andere Texte, Farben, Musik und Szenen. [[maios-studio/README]].
- **Texthelfer: ein Sprachmodell auf dem Laptop schreibt die Texte nach Wunsch** (Nevio per Karte: „Ja, mit Texthelfer“, dann „ich will texthelfer das man es immer dynamisch
  ändern kann“). Gemma 4 E4B von Google, Apache 2.0, einmal 4,2 GB, danach offline. Die kleinere Schwester (2,8 GB) schrieb deutlich schlechteres Deutsch. Was nicht im Shop
  steht, fällt durch die Prüfung: [[maios-studio/app/stile/schreibauftrag.js]].
- **Texthelfer ohne fremde Marken (2.4.1):** In einem fertigen Powerbank-Video stand „wir schauen Netflix“. Marken bleiben jetzt nur stehen, wenn der Shop sie beim
  Produkt nennt: `MARKE` in [[maios-studio/app/stile/schreibauftrag.js]].
- **Gemeinsame Vorlagen geprüft:** Alle 31 vorhandenen Video-Konfigurationen in `Marketing/cgi/spot/` sehen mit den Zusätzen für die App aus wie vorher (Bild für Bild
  verglichen, für gelöschte Produktfotos mit Ersatzfoto). Neue Zusätze an diesen Vorlagen nur so einbauen, dass sie ohne Schalter in der Konfiguration nichts ändern.

## 2026-12-27
- **Maios Studio läuft auch bei vergrößerter Windows-Anzeige** (Fassung 2.3.1). Auf Nevios Laptop brach das erste Video ab („Kein neues Bild vom Grafiksystem (1080x1928)“):
  Bei 150 % Anzeigegröße macht Windows das unsichtbare Rechenfenster 8 Punkte zu hoch. Unsichtbare Fenster gehen jetzt nur noch über [[maios-studio/app/kern/fenster.js]],
  Test: [[maios-studio/test/fenster.test.js]]. Jeder Push an der App läuft seitdem auf einem echten Windows mit 150 %: [[maios-studio/README]].
  Der Hochdruckreiniger (93) trägt in den Videos den Aufdruck „48VF MAX“ nicht mehr, passend zum Shop.
- **Hochdruckreiniger: Foto und Text passen zusammen** (Nevio per Karte: „Nur den Hochdruckreiniger“, PR 42 auf `main`, **live**, und im neuen Look). Auf dem Akku steht „48VF MAX“,
  der Akku hat 21 V. Das neue Hauptfoto zeigt den Aufdruck nicht, ein Satz in der Produktbeschreibung erklärt ihn. Das alte Hauptfoto liegt weiter im Ordner.
  [[products.json]], [[produkte/akku-hochdruckreiniger-6in1.html]].

## 2026-12-25
- **Eigene Windows-App „Maios Studio“ = das Stil-Menü ohne Claude.** Auslöser war die Frage nach einem Gratis-Higgsfield, danach hat Nevio die Richtung festgelegt: „das es so
  aussieht wie beim Artefakt nur ohne claude und als app für Nutzung sparen“ und „es sollen auch nur die aus den artefakten drin sein … das man es andrückt und dan erstellt“.
  Drin sind genau die 62 Stile aus dem Stil-Menü (21 fertige, 41 neue), gerechnet wird auf dem Laptop, mit echten Produktfotos, Texten nur aus `products.json` und auf Wunsch
  einer Stimme, die ohne Internet läuft. KI-Clips, Konto und Kontingent sind wieder raus. [[maios-studio/README]].
- **Vier Produkte vorerst nicht lieferbar** (Nevio per Karte): LED-Flaschenlampe (87), Elektrorasierer (98), Fensterputzroboter (100) und Akku-Poliermaschine (111),
  im heutigen Shop und im neuen Look. Freigeben nur mit seinem Ja. [[products.json]], lieferbare Reserve für die Startseite in [[home.js]].
- **Immer wieder neue Video-Stile** (Nevio: „merk dir das werkzeug … und das er immer wieder aus dem werkzeug neue stile nimmt für keine eintönigkeit“). Nennt er keinen Stil,
  bekommt das nächste Video einen, den es bei Maios noch nie gab, und nie läuft derselbe zweimal hintereinander: [[Marketing/VIDEO-HANDBUCH]] §4a. Das Stil-Menü zeigt dafür
  41 neue Stile aus Lemo-Opuscar mit Vorschlag der Woche und „Überrasch mich“: [[Marketing/cgi/stilmenue/index.html]], Liste [[Marketing/cgi/stilmenue/neue-stile.js]].
  Test: [[test/stilmenue.test.js]].
- **Drei Videos in neuen Stilen** (Nevio: „mach mal so 3 videos aus dem werkzeug“, gemeint ist Lemo-Opuscar): Kaffeepresse als Bedienungsanleitung, Paket-Rätsel im
  Röntgenbild, Stirnlampe als Pixel-Spiel. Mit kostenloser Google-Stimme und eigener Musik, von Nevio am selben Tag abgenommen („das ist gut“), nicht gepostet.
  [[Marketing/cgi/spot/anleitung.html]], [[Marketing/cgi/spot/roentgen.html]], [[Marketing/cgi/spot/pixelspiel.html]], Musik: [[Marketing/cgi/spot/ton/README]],
  Regeln: [[Marketing/VIDEO-HANDBUCH]], Herkunft: [[Marketing/cgi/vorbilder]].
- **Altes schwarzes Logo wieder im Browser-Tab** (Nevio: „mach mal das logo noch zum alten in der adresse“), statt des orangen M, noch nicht live. App-Symbole und Lesezeichen
  zeigen das ganze alte Logo. Im Tab steht nur das geschwungene M daraus, der Schriftzug war bei 16 Pixeln nicht lesbar. [[images/favicon.svg]]. Der Rest des neuen Looks bleibt.
- **Neue Produktseite** (Nevio: „das ist super“ zur Probe am Retro-Wasserkocher, danach auf alle 64 Seiten gebracht, noch nicht live). Der Kaufbereich ist ein Paketschein mit
  Abrisskante. „Auf einen Blick“ zeigt bei 18 Produkten das Foto mit Linien und Erklärungen und ersetzt „Schau genauer hin“, sonst vier Sätze auf Weiß.
  [[produkte/produkt-premium.css]], [[produkte/produkt-premium.js]], [[DESIGN]]. Test: [[test/kaufbereich.test.js]].
- **Videos wahlweise mit Sprecherstimme, kostenlos über Google** (Nevio: „das ist echt gut“ zum Küchenvideo mit Stimme). Kein ElevenLabs, kein Guthaben. [[Marketing/cgi/lib/stimme_google.py]]
  Im Stil-Menü wählt man jetzt „Ohne Stimme“ oder „Mit Stimme“ (acht Stimmen, vier Frauen und vier Männer, je mit Hörprobe), die Zähl-Liste ist dort der 18. Stil: [[Marketing/cgi/stilmenue/index.html]].

## 2026-12-24
- **Neues Videoformat „Zähl-Liste“** (Nevio: „Ja“ zu „5 Helfer für deine Küche“ im Stil eines TikToks von @nicksaraev.daily): fünf Küchenprodukte, am Ende die Liste mit Preisen.
  Von Nevio am selben Abend abgenommen. [[Marketing/cgi/spot/liste.html]], [[Marketing/VIDEO-HANDBUCH]], Vorbild in [[Marketing/cgi/vorbilder]].
- **Neues Videoformat „Ring-Spot“** (Nevio: „Mach sowas auch“ zu einem TikTok von @10xvid): Marken-Video, in dem ein Ring vom Hook bis zur Wortmarke durchläuft.
  Von Nevio am selben Abend abgenommen. [[Marketing/cgi/spot/ring.html]], [[Marketing/VIDEO-HANDBUCH]], Vorbild in [[Marketing/cgi/vorbilder]].
  Seit dem Abend auch als 17. Stil im Stil-Menü: [[Marketing/cgi/stilmenue/index.html]].
- **Bestellt wird die Farbe, die man sieht** (Nevio: „Ja, beides“, PR 30 auf `main`, **live seit 22:22 Uhr**). Ein Tipp auf das kleine Farbfoto wählt die Farbe jetzt auch im
  Live-Shop, „Passt gut dazu“ nimmt sie mit, und die Munddusche (84) startet mit Pink wie auf dem Foto. Vorher war dort Grün gewählt. Im neuen Look war das schon so.
  [[product-gallery-complete.js]], [[bundle-images-final.js]], [[products.json]]. Tests: [[test/farbe-im-korb.test.js]], [[test/galerie-wischen.test.js]].
- **Ersatz für entfernte Produkte, Live-Shop repariert** (Nevio: „Ja, alles so“, PR 28 auf `main`, **live seit 21:55 Uhr**, und PR 29 im neuen Look).
  - Rasierer (98, 19,99 €) und Poliermaschine (111, 47,99 €) sind wieder kaufbar: dieselben Geräte von einem anderen CJ-Lieferanten. Lunchbox (54) und
    Mini-Beamer (88) sind gesperrt, CJ hat keinen Versandweg mehr. Die Lupenleuchte (95) gibt es nur noch in Weiß. [[products.json]].
  - „Das könnte Ihnen gefallen“ und „Mehr aus …“ stehen fest im HTML und zeigten auf 46 von 61 Seiten gesperrte Produkte. Beim Laden rückt jetzt ein
    lieferbares derselben Kategorie nach. [[produkte/produkt-premium.js]]. Test: [[test/karten-auf-produktseiten.test.js]].
  - Der Live-Warenkorb hat sich nach zehn Minuten selbst geleert, die Uhr dazu ist weg. [[cart.js]]. Test: [[test/warenkorb-bleibt.test.js]].
  - Nur im neuen Look: Monitorständer (118, 33,99 €), Bürstenaufsätze (119, 30,99 €) und Zuckerwattemaschine (120, 35,99 €). Maße, Anzahl und Zubehör stehen so auf
    der CJ-Seite oder sind am Foto gezählt. Der tägliche Abgleich zählt nur noch die Varianten, die der Shop verkauft. [[cj-stock-sync.js]], [[cj-price-sync.js]].
  - Wer unter dem großen Foto auf das Bild einer anderen Farbe tippt, hat sie damit gewählt. Vorher zeigte das Foto Weiß, in den Warenkorb kam Rot.
    [[product-gallery-complete.js]]. Test: [[test/galerie-wischen.test.js]].
- **Der Shop liefert nur noch nach Deutschland** (Nevio: „Nur noch Deutschland“, **live**, PR 24 auf `main`). Bisher versprach er kostenlosen Versand auch nach
  Frankreich, Italien, Spanien und Irland. CJ verlangt dorthin je Paket 7,50 bis 28 $ oder liefert gar nicht (23 Produkte geprüft, bei allen so).
  Die Liste steht nur in [[shipping-calculator.js]] (`LIEFERLAENDER`), daraus kommen Stripe-Kasse und Strukturdaten. Mitgezogen: AGB § 3/§ 5
  ([[infos/agb.html]]), [[infos/versand.html]], [[infos/kontakt.html]], [[cart.js]], Startseite und Fußzeilen. Test: [[test/rechtstexte-kasse.test.js]].
  Nachgezogen um 21:34 Uhr (PR 26): Auf der Live-Startseite stand noch „DE & EU“, im neuen Look nannten alle Produktseiten, die Startseite und der Warenkorb an der
  Seite noch die alten Länder. [[index.html]], [[verkauf.js]]. Seitdem prüft [[test/lieferland.test.js]] jede Kundenseite und jedes Skript darauf.
- **Schallzahnbürste (57) wieder freigegeben** (Nevio: „Suchen, Zahnbürste freigeben“, **live**, PR 22 auf `main`). Vorher bei CJ geprüft: beide Farben mit
  unveränderter Nummer, Einkaufspreis wie in der Preisliste, über 3.000 Stück je Farbe im deutschen Lager, Versand in Deutschland kostenlos. [[products.json]].
- **15 Produkte sind bei CJ verschwunden, der Shop bietet sie nicht mehr an** (Nevio: „Beides“, **live seit 16:21 Uhr**, PR 19 und 20 auf `main`). CJ zeigt für
  52, 53, 55, 64, 66, 70, 79, 82, 89, 94, 98, 102, 104, 109 und 111 „Product removed“ (alle 61 geprüft). Der Bestandsabgleich ([[cj-stock-sync.js]]) merkt das
  nicht: ohne Antwort von CJ ändert er bewusst nichts. Jetzt `inStock: false` in [[products.json]], raus aus `passtDazu`, Showreel, Highlights, Tipp des Tages,
  Produktwand und Regal-Kacheln ([[home.js]], [[index.html]]). Die Schallzahnbürste (57) gibt es bei CJ wieder (Eintrag darüber).
  Test: [[test/gesperrtes-nicht-anbieten.test.js]].
- **Bestellung, Widerruf und Rechtstexte ergänzt** (Nevio: „Ja, alles bauen“, nicht live). Alle Rechtstexte sind Entwürfe, die er vor dem Live-Gang prüfen lässt.
  - Nach der Zahlung gehen zwei Mails raus: Bestellbestätigung mit AGB, Widerrufsbelehrung und Muster-Formular an den Kunden, „Neue Bestellung“ an uns.
    [[server.js]], [[resend-service.js]], [[rechtstexte.js]]. Tests: [[test/stripe-webhook-bezahlt.test.js]], [[test/rechtstexte-mail.test.js]].
  - Kaufknopf „Zahlungspflichtig bestellen“, Gesamtbetrag direkt darüber, Kurzbeschreibung je Artikel. Die Knöpfe „Google Pay“ und „Klarna“ sind ein
    Hinweis geworden, weil sie dasselbe taten wie der Kaufknopf. [[cart.js]], [[infos/agb.html]] § 2.
  - Widerruf ohne Rechenaufgabe, Knopf „Widerruf bestätigen“, Fehler werden gemeldet, Eingang mit Datum und Uhrzeit bestätigt.
    [[infos/widerruf.html]], [[infos/formular.js]]. Test: [[test/formular-routen.test.js]].
  - Hinweis der EU zur gesetzlichen Gewährleistung: offen im Warenkorb, nicht zum Aufklappen, weil Händlerbund und IT-Recht
    Kanzlei das trotz der EU-Leitlinien für zu wenig halten. Dazu eine eigene Seite mit Textfassung, ein Link in jeder Fußzeile, ein Satz in AGB § 7 und das Bild in der
    Bestellbestätigung. Die Datei ist die amtliche und bleibt unverändert. [[infos/gewaehrleistung.html]], [[cart.js]], [[rechtstexte.js]].
    Test: [[test/gewaehrleistungslabel.test.js]].
  - Neben den Bewertungen steht, dass der Kauf nicht geprüft wird. [[product-reviews.js]].
  - Datenschutz: Bewertungen, „Sag mir Bescheid“, Warenkorb-Erinnerung, Formulare, Dienste außerhalb der EU, Fristen (Rechnungen 8 Jahre).
    Auskunft und Löschung umfassen auch „Sag mir Bescheid“. [[infos/datenschutz.html]], [[database.js]]. Test: [[test/auskunft-loeschung.test.js]].
- **Bestellt wird die Farbe, die man sieht** (Fehlerbehebung, nicht live). Munddusche (84) und Lupenleuchte (95) zeigten ein Foto in Pink und Weiß, vorgewählt
  waren Grün und Schwarz; jetzt steht die Farbe vom Hauptfoto an erster Stelle ([[products.json]] und Produktseite). „Passt gut dazu“ nimmt die gewählte Farbe
  mit in den Warenkorb ([[bundle-images-final.js]]). Regel für neue Produkte: erste Farbe = Hauptfoto. Test: [[test/farbe-im-korb.test.js]].
- **Bestellmail und Beleg auf „du“, Werbelinks nur so lange gemerkt wie erlaubt** (Nevio: „ja“, nicht live). „Du“ jetzt auch in der Bestellbestätigung
  ([[resend-service.js]]), auf dem Beleg ([[receipt-generator.js]]), in der Fußzeile der Stripe-Rechnung und in zwei Meldungen aus [[server.js]]; Rechtstexte bleiben.
  Aus welchem Werbelink jemand kommt, merkt sich der Shop bei „Nur notwendige“ nur noch für den einen Besuch, wie es die Datenschutzerklärung sagt
  ([[view-tracker.js]], [[cart.js]]). Die Zuordnung an der Kasse geht in beiden Fällen. Test: [[test/besuch-merken.test.js]].
- **Cookie-Fenster auf „du“, Cookie-Seite ergänzt** (Nevio: „ja“, nicht live). Neuer Punkt „Zuletzt angesehene Produkte“ in Abschnitt 6 von [[infos/cookies.html]].
  Damit er stimmt, merkt sich jetzt auch die Schnellansicht der Startseite ([[home.js]]) nur noch nach „Alle akzeptieren“ etwas; vorher tat sie es immer.
- **Seite „Mitteilungen“ ohne Häkchen** (Nevio: „ja“, nicht live). Die vier Häkchen wurden nur im Browser gemerkt und nirgends ausgewertet. Die Seite verweist jetzt
  nur noch auf den Newsletter, Adresse und Fußzeilen-Link bleiben. Alle Kundenseiten danach auf Schalter ohne Wirkung geprüft: keine weiteren. Datei: [[infos/mitteilungen.html]].
- **Häkchen zur Datenweitergabe aus dem Warenkorb entfernt** (Nevio: „ja“, nicht live). Es fragte nach Werbung und Weitergabe an Marketing-Partner,
  wurde aber nirgends ausgewertet oder gespeichert. AGB-Häkchen und Warenkorb-Erinnerung bleiben, die Datenschutzerklärung erwähnte es nicht. Datei: [[cart.js]].

## 2026-12-23
- **Zugangsregel der Beleg-Adressen auf `main` vorgezogen** (Nevios Ja vom 23.12.): ohne Anmeldung geht nur noch das Anlegen nach der
  Kasse, wie schon in `rebrand`. Umgesetzt in [[server.js]], geprüft in `test/beleg-zugang.test.js`. Design unverändert.
- **Drei Hauptfotos ohne englischen Text** (Nevio: „ja“ zum Vorschlag, nicht live): Ladepad (65), Akku-Tischlampe (82), Ansteckmikrofon (103).
  Ausschnitte aus den vorhandenen Fotos, Schrift und Banner entfernt, neue Dateien im jeweiligen Galerieordner. Die alten Hauptfotos bleiben liegen, bei
  Ladepad und Tischlampe stehen sie weiter an zweiter Stelle in der Galerie. Umgestellt in [[products.json]] und auf den Produktseiten.
- **Eine Stunde Shop verbessert** (Nevio: „bau jetzt 1 ganze stunde durch“, nicht live, eigener PR nach `rebrand`). Funktionen, Preise,
  Adressen, Kasse und Rechtstexte unverändert, keine neue Abhängigkeit. Regeln: [[DESIGN.md]].
  - Startseite: Sortiment in Schritten statt 61 Karten am Stück, reihum aus allen Regalen; Suche mit Ergebnisliste und Adresse
    (`/?suche=…`); „Zurück“ landet wieder bei derselben Karte; Karten gleiten beim Sortieren. [[home.js]], [[suche.js]].
  - Produktseite: „Ähnlich und lieferbar“ bei Ausverkauftem, „Kürzlich angesehen“ (nur mit Einwilligung), Links aus dem Paketschein.
    [[product-availability.js]], [[produkte/produkt-premium.js]].
  - Warenkorb am Handy: Leiste mit Summe und „Zur Bestellung“, nichts springt mehr beim Laden. [[cart.js]].
  - Newsletter-Fenster liegt beim ersten Besuch am Handy nicht mehr unter dem Cookie-Banner und nennt die 10 %. [[newsletter-popup.js]].
  - Tablet hochkant zweispaltig, vier Karten je Reihe; leeres Suchfeld zeigt die Regale; Ladefehler mit „Neu laden“. [[marke.css]], [[suche.js]].
  - Tempo: Symbolschrift 4 statt 130 KB, Hausschrift und Produktliste vorgeladen (erste Karten am Handy rund 0,4 s früher), Produktseiten laden beim
    Antippen schon vor. Die Suche versteht rund 60 Wörter, die Kunden statt unserer benutzen (`ANDERS`).
  - Überall „du“ statt „Sie“ (Rechtstexte und Cookie-Banner ausgenommen). Tests: [[test/sortiment.test.js]],
    [[test/ersatz-und-verlauf.test.js]], [[test/leiste-und-symbole.test.js]].
- **Fünf Animationen eingebaut** (Nevio: „alle außer 3 sind cool“, nicht live): Foto wächst in die Produktseite, Foto springt in die Tasche,
  Farbe auf der Karte antippen, „Licht im Raum aus“ bei drei Lampen (Feld `nacht` in [[products.json]]), Paket fährt beim Scrollen mit. Nicht
  gebaut: Knopf wird zu − 1 +. Nach Nevios Test auf dem Laptop ruckelt
  das Hineinwachsen nicht mehr (Bewegung nur über `transform`, Foto vorab geladen, Zielgröße fest). Regeln: [[DESIGN.md]], Code: [[verkauf.js]], [[seitenwechsel.js]]. Test: [[test/verkauf.test.js]].
- **Wunschliste einfach wie bei Amazon** (Nevio: „einfach sachen für später speichern“, nicht live). [[wishlist.html]] ist jetzt eine Liste mit
  Preis, Lieferzeit, „In den Warenkorb“ und „Entfernen“. Im Warenkorb gibt es „Für später speichern“, die Einträge stehen auch dort unten.
  Farbe und Menge bleiben erhalten. Der Wunschzettel zum Verschicken, am selben Tag gebaut, ist wieder raus. Regeln: [[verkauf.js]], Test: [[test/verkauf.test.js]].
- **Punkte auf dem Foto eingebaut, Größenvergleich und Lieferdatum wieder raus** (Nevio nach dem Ansehen auf dem Laptop, nicht live). „Schau genauer
  hin“ (Feld `punkte` in [[products.json]]) bleibt, „So groß ist es wirklich“ und die Zeile „Bestellt heute …“ auf der Produktseite sind weg. Die
  Lieferzeit steht weiter im Paketschein. Ebenfalls nicht gebaut: Handy-Check, Geschenkkarte, Durchwischen.
- **Oben auf der Startseite stehen neun Produkte mit Preis** statt der drei Fotos (Nevio: „mach da etwas anderes hin“; von ihm aus
  drei Entwürfen gewählt). Der Kontaktknopf zeigt überall nur noch sein Symbol, mit Text verdeckte er Fotos und Tabellen. [[index.html]], [[marke.css]].
- **+ und − setzen kein Fenster mehr zurück** (Nevio: „resetet sich das fenster“): Die Schnellansicht ging bei jedem Klick neu auf, der
  Warenkorb an der Seite sprang nach oben. [[home.js]], [[verkauf.js]], [[cart.js]].
- **Vier von sechs neuen Ideen eingebaut** (Nevio: „Bau alles außer 6 und 3“, nicht live): Fotos oben auf der Startseite (der Tipp des
  Tages steht jetzt darunter), Karten mit Merkmal und Farben, Warenkorb an der Seite, geschätztes Lieferdatum. Nicht gebaut: Filter
  nach Preis/Merkmal und große Fotos auf Produktseiten. Gemeinsame Datei: [[verkauf.js]], neues Feld `kurz` in [[products.json]],
  Regeln in [[DESIGN.md]]. Test: [[test/verkauf.test.js]].
- **„Nach oben“ und Einblenden beim Scrollen eingebaut** (Nevios Wunsch nach dem TikTok von @saraevuploads, nicht live). Der Knopf kommt
  nach einer Bildschirmhöhe, Karten und Abschnitte kommen einmal sanft herein. Die Regel „kein Einfliegen“ in [[DESIGN.md]] ist damit
  ersetzt. Umgesetzt in [[seiten-zusatz.js]] und [[marke.css]]. Test: [[test/einblenden.test.js]].
- **Die GbR rechnet mit Mehrwertsteuer** (Nevio: „mit mwst“), nicht als Kleinunternehmer. Endpreise bleiben gleich und enthalten 19 %.
  Neu: [[mwst.js]], Stripe-Rechnung mit Steuersatz, Beleg mit Steuerbetrag, alle § 19-Hinweise ersetzt. Rechnungen von vor dem
  23.12. behalten § 19. Offen: Steuernummer oder USt-IdNr. der GbR. Test: [[test/mwst.test.js]].
- **Fünf Ideen für den Shop eingebaut** (Nevio: „noch ideen von der website“, vor dem Live-Gang, nicht live). Neue Seiten: [[infos/anlaesse.html]],
  [[infos/geschenkefinder.html]], [[infos/aus-dem-video.html]] (Link fürs TikTok-Profil) und [[infos/vergleichen.html]]. Auf jeder
  Produktseite stehen „Vergleichen“ und „Teilen“ ([[produkte/produkt-premium.js]]). Regeln in [[stoebern.js]], gepflegt wird in
  [[products.json]] über `anlaesse`, `geschenk` und `imVideo`. Rasierer, Waage und Zahnbürsten schlägt der Geschenkefinder mit Absicht
  nicht vor. Test: [[test/stoebern.test.js]].
- **Maios ist jetzt eine GbR** (Nevio, Gewerbeanmeldung vom 23.12.): „Maios Shop Michelhans GbR“, Gesellschafter Noah und Nevio
  Michelhans. Geändert in Impressum, AGB, Datenschutz, Cookies, Widerruf, [[index.html]] (Strukturdaten), [[mail-look.js]] und
  [[receipt-generator.js]]. Rechnungen von vor dem 23.12. behalten den alten Aussteller. Test: [[test/firmendaten-gbr.test.js]].
  Dazu in Impressum und AGB (Nevio: „mach alles was wichtig ist“): Link zur EU-Streitbeilegung raus (Plattform seit 20.07.2025
  eingestellt), § 5 TMG → § 5 DDG, § 55 RStV → § 18 MStV.
- **Stil-Menü für Videos** (Anregung: TikTok von @unlimitaid, von Nevio geschickt: „bau das ein wenn nötig“). Im Kundenshop bringt
  die Idee nichts, für die Maios-Videos schon: [[Marketing/cgi/stilmenue/index.html]] zeigt 16 Stile als bewegte Karten, filtert nach
  Produkt und Zweck und schreibt den Auftrag an Claude. Nur eigene Clips aus den vorhandenen Vorlagen, nichts gekauft. Stil `real`
  fehlt mit Absicht: kein Produkt hat zurzeit fünf Farben mit Foto. Test: [[test/stilmenue.test.js]].
- **Suche und Empfehlungen verbessert** (Nevio: „ja“ zu den Vorschlägen 1 bis 3, nur `rebrand`, nicht live). Die Suche liest jetzt auch
  Stichwörter und Beschreibung und verzeiht Tippfehler, und sie steht im Kopf jeder Kundenseite ([[suche.js]]). „Passt gut dazu“ und
  „Noch etwas dazu?“ richten sich nach dem neuen Feld `passtDazu` in [[products.json]]. Test: [[test/suche.test.js]].
- **Beleg- und Webhook-Änderungen vom 08. bis 14.12. in `rebrand` übernommen**, bei Mails und Beleg gilt die Fassung im Look
  „Packzettel“. Dazu die Zugangsregel für `/api/receipt` vereinfacht ([[server.js]]), Test: [[test/beleg-zugang.test.js]].
- **`rebrand` darf auf GitHub** (Nevio: „wenn ja mach“), damit auch ohne laufenden PC daran gearbeitet werden kann. `main` und
  der Live-Shop bleiben dabei unverändert.
- **Rebrand „Packzettel“ abgeschlossen** (Branch `rebrand`, nicht auf `main`, nicht gepusht). Mails und Beleg kamen am 14.12.
  dazu, jetzt die Abschlussprüfung. Dabei behoben: Tastaturfokus lag hinter festen Leisten und dem Kontaktknopf
  (`marke.css`), die Suchliste blieb bei Tab offen (`home.js`), der Datenschutz-Link im Cookie-Banner führte auf
  Produktseiten ins Leere (`cookie-consent.js`), der Anmelden-Knopf im Newsletter-Popup wurde am Handy nach dem Antippen
  grün. Das Popup hat jetzt eine sichtbare Beschriftung am Feld und hält den Tastaturfokus. Doku auf [[DESIGN]]
  umgestellt, Altlasten in [[Rebrand-Altlasten]], gelöscht wurde nichts.

## 2026-12-14
- **Der Stripe-Webhook speichert die Bestellung selbst** (Nevio: „Ja, hier machen“). Bisher tat das nur `/api/receipt/create`, und
  die ruft keine Seite auf: Echte Käufe fehlten in der Bestellübersicht, Umsatz, Bestellstatus und Retouren hatten keine Daten.
  Jetzt legt [[server.js]] Bestellung und Positionen ab, bevor Rechnung und CJ-Bestellung laufen, mit derselben Bestell- und
  Rechnungsnummer wie auf der Stripe-Rechnung. `createOrder` in [[database.js]] schreibt dabei den Zahlstatus mit. Vorher stand jede
  Bestellung auf `pending`, und der Umsatz im Dashboard wäre bei 0 € geblieben. Keine Änderung am Datenbankschema.
- **Wenn etwas ausfällt:** Ohne Datenbank laufen Rechnung und CJ-Bestellung weiter, und die vollständigen Bestelldaten kommen per Mail
  (`retteBezahlteBestellung`). Bricht ein Lauf ab, macht die nächste Zustellung von Stripe unter denselben Nummern weiter, statt die
  Bestellung doppelt zu speichern.
- **Bestellansicht im Dashboard** ([[a29715347575/admin-orders.js]]): liest die Adresse auch im Format von Stripe
  (`line1`/`postal_code`), sonst wären Straße und PLZ leer. Kundeneingaben erscheinen als Text.
- **Was sich dadurch mit ändert:** Wer gekauft hat, bekommt keine Warenkorb-Erinnerung mehr. Bewertungs-Anfragen verschickt der Shop nur,
  wenn `REVIEW_REQUEST_ENABLED` auf Render eingeschaltet ist; sie haben ab jetzt echte Bestellungen als Grundlage. Frühere Käufe werden
  nicht nachgetragen. Der Knopf „Kassenbon“ findet zu diesen Bestellungen kein PDF, die Rechnung liegt bei Stripe.
  Tests mit Gegenproben: [[test/stripe-webhook-bezahlt.test.js]], [[test/admin-bestellungen.test.js]].

## 2026-12-13
- **Rebrand „Packzettel“: alle Kundenseiten umgestellt** (Branch `rebrand`, nicht auf `main`). Startseite, 61 Produktseiten,
  Warenkorb und übrige Shopseiten, 13 Infoseiten, dazu Favicon, App-Icons und ein Teilen-Bild mit echten Shopfotos. Maßgeblich
  ist [[DESIGN]], die Bausteine stehen in `marke.css`. Rechtstexte Wort für Wort unverändert. Offen: Mails und Beleg,
  Altlasten-Liste, Abschlussprüfung, Doku.

## 2026-12-10
- **CJ-Sperre über die Render-IP erkannt, IP-Whitelist von CJ abgelehnt.** `/api/cj/test` meldete 429 „one ip limit
  3 users“: CJ lässt je IP höchstens 3 Konten in 24 Stunden zu, Render teilt seine Adressen mit anderen Kunden. Nevio
  wollte die Whitelist mit den Render-Bereichen einschalten („Ja, einschalten“), CJ lehnte ab („nur für Accounts ab
  Level 1“). Nichts gespeichert. Danach Ticket an CJ (Technologische Beratung) mit der Bitte um Freischaltung
  (Nevio: „Ja, abschicken“), Antwort offen. Stand und Auswege in [[CLAUDE-CODE.md]] §2.
- **Stripe: zweites Webhook-Ziel „Automatische Rechnungen“ deaktiviert** (Nevio: „mach alles selber ohne zu fragen bis
  es fertig ist“). Es schickte `checkout.session.completed` an dieselbe Adresse wie „playful-legacy“, der Server prüft
  aber nur ein Geheimnis (`STRIPE_WEBHOOK_SECRET` in [[server.js]]). Jede Zustellung darüber wäre mit 400 gescheitert.
  In Render steht das Geheimnis von „playful-legacy“ (per Prüfsumme verglichen, ohne den Wert anzuzeigen). Das alte
  Ziel ist nur deaktiviert, nicht gelöscht. Die lokale `.env` trägt noch sein Geheimnis, für den Shop egal.
- **Berichtigung zum 05.12.:** Das Meta-Tag `cjdropshipping-key` trug nur einen alten 32-stelligen Wert, nicht den
  aktiven API-Schlüssel. Neu ist der Schlüssel trotzdem (seit 08.12.). Stand in [[CLAUDE-CODE.md]] §2.
- **Stripe-Webhook verarbeitet jede Zahlung nur einmal** (Nevio: „Ja, hier machen“). Stellte Stripe dasselbe Ereignis erneut zu,
  entstanden bisher eine zweite Beleg-Rechnung mit neuer Rechnungsnummer und die Mail „bitte von Hand bestellen“, weil CJ die
  Bestellnummer als Duplikat ablehnt. Jetzt setzt [[server.js]] am Ende jedes Laufs eine Marke an der Stripe-Zahlung
  (Metadaten `maios_beleg` = Rechnungsnummer, im Stripe-Dashboard sichtbar) und überspringt eine schon markierte Zahlung, noch
  bevor eine Rechnungsnummer vergeben wird. Die Marke kommt erst nach der CJ-Bestellung: Bricht ein Lauf vorher ab, holt die
  nächste Zustellung alles nach. Bewusst ohne Datenbank, damit der Webhook auch bei einem Datenbank-Ausfall weiterläuft.
  Zwei gleichzeitige Zustellungen können weiter doppelt durchlaufen (selten). Test: [[test/stripe-webhook-bezahlt.test.js]].
- **Beleg-Route `POST /api/receipt/create`** ([[server.js]], [[checkout-receipt.js]]): Der Browser schickt nur noch die
  Stripe-Sitzungs-ID, `success_url` trägt dafür `?session_id={CHECKOUT_SESSION_ID}`. Alle Bestelldaten kommen aus der bezahlten
  Sitzung, jede Sitzung wird nur einmal zur Bestellung. Test mit Gegenproben: [[test/beleg-nur-bezahlt.test.js]].
- **Offen, Entscheidung Nevio:** Der Shop ruft die Route heute nirgends auf, gespeichert wird seit dem 14.12. über den Webhook. Wird
  sie auf der Erfolgsseite eingeschaltet, bekommt jeder Kauf neben der Stripe-Rechnung einen zweiten Beleg mit eigener
  Rechnungsnummer. Der eigene Beleg zeigt außerdem keinen Rabatt-Posten und Klarna als „Kreditkarte“.

## 2026-12-08
- **CJ-Anmeldung auf das apiKey-Verfahren umgestellt** (Nevio: „mach jetzt alles zu Ende“). Mit dem am 08.12. bei CJ
  neu erzeugten Schlüssel lief der Shop im Notbetrieb: CJ lehnte die alte Anmeldung (E-Mail + Schlüssel im Feld
  „password“) ab, mit dem Hinweis „switching to the apiKey mode“. [[cj-dropshipping-api.js]] schickt den Schlüssel
  jetzt als `{"apiKey": …}`, wie es CJs Doku (Authentication 1.1) beschreibt; E-Mail + `CJ_PASSWORD` bleibt nur als
  Rückfall. Der Token gilt laut CJ 180 Tage. Commit `25bcb5f` auf `rebrand`, als `a278310` auf `main` übernommen
  (Nevio: „mach selber“), Prüflauf grün, seit 08.12. live.
- **Stripe-Webhook: Bestellung nur bei bezahlter Sitzung** (Absicherung gegen gefälschte Ereignisse). In [[server.js]]
  (`POST /stripe-webhook`, `checkout.session.completed`) geht es nach dem Nachladen der Sitzung nur weiter, wenn Stripe sie
  als `paid` führt. Sonst: Warnung im Protokoll ohne Kundendaten, Antwort 200, keine Rechnungsnummer, Rechnung oder
  CJ-Bestellung. Karte und Klarna melden sofort, echte Käufe sind also nicht betroffen. Die Zahlungs-ID für die
  CJ-Bestellnummer kommt jetzt aus der nachgeladenen Sitzung statt aus dem Ereignis, damit CJ Wiederholungen weiter als
  Duplikat abweist. `payment_intent.succeeded` schreibt nur eine Logzeile und bleibt, wie er ist (Hinweis im Code).
  Test mit Gegenprobe, der den echten Handler mit Stripe-Attrappen ausführt: [[test/stripe-webhook-bezahlt.test.js]].
  Doppelte Zustellung desselben Ereignisses: am 10.12. abgefangen (siehe oben).

## 2026-12-05
- **Meta-Tag `cjdropshipping-key` aus der Startseite entfernt, der CJ-API-Schlüssel muss neu** (berichtigt am 10.12.,
  siehe oben) (Nevio: Der Wert gleicht
  dem API-Schlüssel). Die Vermutung „Bestätigungs-Tag“ im Eintrag darunter war damit falsch: Der echte Schlüssel stand
  seit 09/2025 öffentlich in [[index.html]] und bleibt in der Git-Geschichte. Im Branch `rebrand` sind beide Stellen
  raus, auf `main` bis zum Merge nicht. Wirksam wird das erst mit dem neuen Schlüssel bei CJ; die Schritte stehen in
  [[CLAUDE-CODE.md]] §2.
- **Unbenutzte Variable `window.CJ_DROPSHIPPING_KEY` aus der Startseite entfernt** (Nevio: „Ja, entfernen“). Sie stand
  seit dem ersten Upload (09/2025) in [[index.html]], kein Skript hat sie je gelesen. Das Meta-Tag `cjdropshipping-key`
  mit demselben Wert bleibt vorerst: Der Wert stand nie im Server-Code, vermutlich ist es ein Bestätigungs-Tag von CJ
  und kein API-Schlüssel. Ob er dem API-Schlüssel gleicht, prüft Nevio im CJ-Konto (offener Punkt in
  [[CLAUDE-CODE.md]] §2).
- **Versprechen, „So liefern wir“ und Fragen jetzt in allen drei Designs, „Gut zu wissen“ überall weg** (Nevio: „Ja,
  einbauen“). Jedes Design zeigt die drei Teile in seiner eigenen Sprache:
  - Galerie ([[design-galerie.css]]): die Leiste als weiße Kachel, ab 1024 px vier Spalten mit blauen Zeichen; der
    Ablauf als vier hellgraue Kacheln mit großen grauen Nummern; die Fragen als weiße Liste, deren „+“ sich beim
    Öffnen zum „×“ dreht.
  - Pinnwand ([[design-pinnwand.css]]): die Leiste als graue Karten, das Zeichen im weißen Kreis; der Ablauf als vier
    Zettel in Pastell mit roter Reißzwecke (die Zettel von „Gut zu wissen“ ziehen hierher um); die Fragen als graue
    Karten, die geöffnete hebt sich weiß ab.
  - „Gut zu wissen“ entfällt jetzt in allen Designs, samt `STAT_RETURN_DAYS` in [[home.js]]: Versand, Lieferzeit und
    Rückgabe stünden sonst dreimal auf einer Seite. Die Lieferzeit aus `products.json` füllt weiter jede Stelle, die sie
    nennt (Schaufenster, Leiste, Ablauf, Fragen).
  - Die kleine Vertrauenszeile unter dem Karussell ist in Galerie und Pinnwand ausgeblendet, wie schon in der Mischung:
    die Leiste direkt darunter sagt dasselbe ausführlicher. Nur die zwei Wege im Schaufenster bleiben `.nur-mischung`
    ([[design-basis.css]]).
  - Fehler vom selben Tag behoben: In der Mischung stand die Leiste schon ab 360 px zweispaltig, „Versandkostenfrei“
    ragte bei 360 px 16 px und bei 375 px rund 8 px aus der Spalte. Jetzt einspaltig bis 420 px
    ([[design-mischung.css]]). Die Prüfung über alle Größen sah das nicht, weil sie nur die Seitenbreite misst; ein
    neues lokales Werkzeug (`.claude/rebrand-werkzeug/ueberlauf.mjs`) prüft jede Textzeile gegen ihren Kasten.

  Geprüft: kein Text läuft aus seinem Kasten (29 Breiten × 3 Designs), 19 Größen × 3 Designs ohne Befund,
  Funktionstest je Design 28/28, schwebende Knöpfe verdecken nichts, Tab-Fokus auf der ganzen Seite sichtbar (Galerie,
  Pinnwand), die Navigation fasst die vier Links auch bei 1100 px, Lint, 682 Tests (676 grün, 6 ohne Datenbank
  übersprungen), Strukturdaten 80 aktuell. Weiter offen wie notiert: „Nackenmassagegerät“ im Pinnwand-Sortiment bei
  280 px.
- **Mischung: am Rechner keine feste Bühne mehr, dazu Versprechen, „So liefern wir“ und Fragen** (Nevio: „mach das
  anders … das das highlight nicht fest an der seite ist … lass dir neue sachen einfallen … wie eine professionelle
  website mit USP“). Ab 1024 px läuft die Seite normal: oben die dunkle Bühne über die ganze Breite, links die
  Überschrift mit zwei Wegen („Sortiment ansehen“, „So liefern wir“), rechts die Story-Karte. Die geteilte Seite mit
  stehender Bühne links ist weg und mit ihr das Foto rechts im Tipp des Tages (Eintrag weiter unten). Die Highlights
  stehen am Rechner als Raster 4 × 2 auf einem dunklen Band statt als Reihe, die am Rand abreißt
  ([[design-mischung.css]]). Neu und nur in der Mischung (Klasse `.nur-mischung`, in Galerie und Pinnwand ausgeblendet
  über [[design-basis.css]], Markup in [[index.html]]):
  - eine Leiste mit dem Versprechen direkt unter der Bühne: Versand aus Deutschland in 3–8 Werktagen, versandkostenfrei
    nach DE, FR, IT, ES und IE, 30 Tage Rückgabe, Karte oder Klarna,
  - „So liefern wir“ in vier Schritten (Bestellen, verschickt aus Deutschland, in 3–8 Werktagen da, 30 Tage Rückgabe),
    Angaben aus [[infos/versand.html]] und [[infos/retouren.html]],
  - „Häufige Fragen“ mit sechs Antworten zum Aufklappen (`<details>`, ohne Skript): Lieferzeit, Versandkosten, Zahlung,
    Rückgabe, Sendungsverfolgung, „Endpreis, keine MwSt.“,
  - „Gut zu wissen“ entfällt in der Mischung, dieselben Angaben stehen jetzt in Leiste und Ablauf.

  Bewusst nicht als Versprechen: „keine versteckten Kosten“ und gesetzliche Rechte (Werbung mit
  Selbstverständlichkeiten). In allen drei Designs ([[home.js]]) dreht das Karussell 7 statt 5 s je Produkt und bleibt
  stehen, sobald jemand selbst blättert; „Abspielen“ startet es wieder. Die Story-Karte ist bei jedem Produkt gleich
  hoch, die Seite darunter springt beim Weiterdrehen nicht. Grundlage: Baymard (Startseite, Karussell), die Fallstudie
  von Conversion Rate Experts zu Green Building Supply und die Prinzipien aus den DESIGN.md von Shopify, Meta und Ramp
  (VoltAgent/awesome-design-md). Geprüft: 19 Größen ohne Befund, Funktionstest 28/28, schwebende Knöpfe verdecken
  nichts, 682 Tests (676 grün, 6 ohne Datenbank übersprungen).
- **Kaufknopf auch auf sehr kurzen Handys über der Leiste.** Unter 620 px Höhe (iPhone SE der 1. Generation, Browser in
  TikTok oder Instagram mit eigenen Leisten) entfällt im Handy-Aufbau der Rabatt-Hinweis ganz oben; der
  Newsletter-Abschnitt weiter unten nennt denselben Rabatt ([[design-basis.css]]). Bei 320 × 568 steht der Knopf jetzt
  für alle fünf Produkte frei (Mischung 21 px, Galerie 81 px, Pinnwand 39 px zur Leiste), knapp über der Schwelle
  (375 × 620, Hinweis sichtbar) mit 5 bzw. 7 px. Die Schwelle liegt bei 620 statt 600 px, weil die Mischung bei
  360 × 610 nur noch 2 px Luft hatte. In der Galerie darf der Name im Karussell auf kurzen Handys drei Zeilen haben,
  vorher stand dort „Hochdruckreiniger …“ ([[design-galerie.css]]).
- **Schwebende Knöpfe verdecken den Tipp des Tages nicht mehr.** Mit dem neuen Produkt des Tages (Name in zwei Zeilen)
  lagen in der Mischung bei 1280 × 720 und 1366 × 768 „In den Warenkorb“ und die Schnellansicht unter Kontakt- und
  Cookie-Knopf. In der geteilten Seite steht das Foto jetzt rechts, wo diese Knöpfe sitzen, Text und Knöpfe links –
  egal wie lang der Name ist ([[design-mischung.css]]). Der Design-Knopf zeigt nur noch den kurzen Namen
  („Design: Pinnwand“, 165 statt 269 px, [[design-wahl.js]]); mit „(nach Pinterest)“ lag er bei 1920 × 1080 über der
  ersten Kategorie-Kachel. Die vollen Namen stehen weiter in der Liste.

## 2026-12-04
- **Startseite neu in drei Designs statt sechs** (Nevio: „mach alles nochmal weg … mach 3 aussehen 1 ist die mischung
  und 2 ist apple design 3 irgendein design aus dem repo … komplett unterschiedlich auch von den anordnungen“):
  [[design-wahl.js]] kennt nur noch `mischung` (Standard), `galerie` und `pinnwand`. Die sechs Designs von gestern und
  heute früh (Schaufenster, Feed, Kariert, Datenblatt, Katalog, Bühne) sind aus der Auswahl; ihre CSS-Dateien liegen noch
  im Ordner, gelöscht wird erst nach Nevios Ja.
  - **Mischung** ([[design-mischung.css]]): Schaufenster trifft Feed. Am Handy eine Story-Karte mit Balken, Kategorien als
    Story-Kreise, der Tipp des Tages als angehefteter Beitrag, Highlights als dunkles Regal zum Wischen. Am Rechner ab
    1280 × 700 eine geteilte Seite: links bleibt die Bühne stehen (43 %), rechts läuft der Feed. Schwarz, Papier und
    Zitronengelb als einzige Akzentfarbe; Gabarito, Manrope, Chivo Mono.
  - **Galerie** ([[design-galerie.css]], Prinzipien von Apple): hellgrau und zentriert, weiße Kacheln mit großem Radius,
    Text über dem Bild, Punkte statt Balken, Kategorien als Reihe weißer Quadrate, Tipp des Tages und Newsletter als
    schwarze Bänder, Highlights als Karussell bis an den Rand, Fakten als große Zahlen, Glas nur in der Kopfleiste. Blau
    für Links, Inter.
  - **Pinnwand** ([[design-pinnwand.css]], Prinzipien von Pinterest): weiß, große Suche in der Kopfleiste, das Karussell
    als Nahaufnahme-Karte mit Vorschaubildern, Kategorien als Collage aus drei Fotos, der Tipp des Tages schief
    angeheftet, das Sortiment als versetztes Raster (Masonry), „Merken“ als Knopf auf jedem Foto, Fakten als Notizzettel.
    Rot als Akzent, Figtree.
  - Gemeinsam: ein Markup. [[home.js]] liefert bis zu drei Bilder je Kategorie und den Text „Schnellansicht“ im
    Augen-Knopf, [[design-basis.css]] blendet beides aus, wo ein Design es nicht zeigt (die Bilder laden dann gar nicht,
    sie tragen `loading="lazy"`). Die Höhe der Pinnwand-Karten misst `home.js` nur in der Pinnwand (ResizeObserver,
    Raster aus 4 px hohen Zeilen); Tab und Vorleseprogramm folgen weiter der Sortierung. Keine Marke nachgebaut, keine
    neue Schrift, kein neues Paket. Besley, Libre Franklin und Chivo nutzt seitdem kein Design mehr.
- Geprüft in 13 Größen (280 × 640, 360 × 640, 375 × 667, 390 × 844, 430 × 932, 600 × 844, 768 × 1024, 820 × 1180,
  1024 × 768, 1280 × 720, 1366 × 768, 1440 × 900, 1920 × 1080): keine Überbreite, alle Tippflächen ab 44 px, kein Text
  unter 4,5:1, Funktionstest 28 von 28 je Design; Kontakt-, Cookie-Knopf und Design-Auswahl verdecken nichts. Der
  Kaufknopf im Karussell ist für **alle fünf** Produkte gemessen, nicht nur für das erste (Namen und Kurztexte sind
  verschieden lang): am Handy überall über der Leiste, am Rechner frei von den schwebenden Knöpfen. Dafür entfallen am
  Handy Unterzeile bzw. Kurztext, Platte und Foto passen sich der Bildschirmhöhe an, und in der Pinnwand stehen die
  Vorschaubilder ab 900 px oben links auf dem Foto. Lint, `npm test` (676 grün, 6 übersprungen) und
  `seo-strukturdaten.js --pruefen` (80 aktuell) grün. Die eine 404 in der Konsole der unsichtbaren Prüf-Chromes kommt
  nicht von den Designs: Im echten Browser lädt die Seite samt aller 100 Bilder ohne Fehler.
- **Kein Produktname bricht mehr mitten im Wort um** (vorher z. B. „Fensterputzrobo|ter“, „Nackenmassageger|ät“,
  „Bewegungsmeld|er“, ohne Strich). Chrome unter Windows trennt Deutsch nicht (`hyphens: auto` wirkt dort nicht), dann
  zerlegt `overflow-wrap: anywhere` das Wort; Handys setzen einen Trennstrich. Die Namensgrößen in Sortiment,
  Highlights, Karussell und Tipp des Tages sind jetzt so gewählt, dass das breiteste Wort **aller 61 Namen**
  („Nackenmassagegerät“) in jede Fläche passt, denn der Tipp des Tages wechselt täglich. Wo es schon passte, blieb die
  Größe. Dazu: Mischung unter 360 px einspaltig wie ein Feed, Galerie-Highlights mit dem Namen unter dem Herz statt
  daneben, gekappte Namen (Pinnwand, Karussell am kurzen Handy) mit `text-wrap: pretty` statt `balance` – beides
  zusammen mit der Zeilenkappung stellte in Chrome „Solar-“ allein in die erste Zeile. Prüfwerkzeug lokal:
  `.claude/rebrand-werkzeug/woerter.mjs`.
- Offen: Im Pinnwand-Sortiment bei 280 px (Galaxy Fold außen) passt „Nackenmassagegerät“ nur in 11-px-Schrift, dort
  trennt das Handy das Wort. (Der Kaufknopf bei 320 × 568, hier zuerst als offen notiert, ist seit 05.12. frei.)
- **Handy-Knopfzeile aus Bühne in die anderen fünf Designs übertragen** (Nevio: „Ja, übertragen“):
  [[design-schaufenster.css]], [[design-feed.css]], [[design-kariert.css]], [[design-datenblatt.css]],
  [[design-katalog.css]]. Kaufknopf und „Details“ stehen am Handy in einer Zeile, der Knopf nimmt den Rest der Breite.
  Unter 360 px wird „Details“ ein Knopf mit Pfeil in der Form der Karussell-Knöpfe des jeweiligen Designs (rund, Kachel,
  Feld; vorgelesen wird weiter „Details zu …“ aus `aria-label`), und der Zähler „01 / 05“ entfällt: Er brach dort in zwei
  bis drei Zeilen um und lag im Feed über dem Foto; die Folie nennt „1 von 5“. Auf kurzen Handys (bis 760 px Höhe)
  entfallen die Unterzeile der Überschrift und die Kategorie über dem Namen, das Foto wird kleiner, der Name hat höchstens
  zwei Zeilen. Unter 360 px wird das Foto noch etwas kleiner, weil Preis und Lieferzeit dort umbrechen.
- Gemessen über alle fünf Produkte des Karussells: Der Kaufknopf liegt jetzt in allen sechs Designs von 280 × 640 bis
  430 × 932 über der Leiste (vorher in den fünf je nach Größe 54 bis 251 px darunter). Katalog bei 360 × 640 war der
  knappste Fall: Bei 115,99 € bricht dort die Preiszeile um, deshalb ist das Foto in Katalog etwas kleiner als in den
  anderen. Funktionstest 28 von 28, kein Text unter 4,5:1, Tab-Fokus sichtbar, Kontakt- und Cookie-Knopf verdecken nichts.
- **Offen (unverändert, nicht durch diese Änderung):** bei 600 × 844 (Schaufenster, Feed, Kariert, Katalog) und
  768 × 1024 (Kariert, Katalog) liegt der Kaufknopf unter der Leiste; Bühne löst das mit zwei Spalten ab 600 px. Bei
  280 px sind die Vorschaubilder im Karussell 40–42 px breit (Schaufenster, Feed, Katalog), und die Katalog-Kopfleiste ist
  9 px zu breit. In Datenblatt ist bei 600–820 px ein Produktlink 43 statt 44 px hoch.
- **Sechstes Design „Bühne“** (Nevio: „bau eine mischung aus schaufenster und feed … orientier dich an apple usw und an
  den großen seiten in dem repo“): [[design-buehne.css]], in [[design-wahl.js]] als `buehne` eingetragen. Schwarze und
  helle Bänder im Wechsel statt Trennlinien, Produkt auf weißer Platte mit leisem Lichtkegel, Karussell als Story mit
  Balken (aus Feed) und einer Kapsel für Zähler und Knöpfe, zweifarbige Überschriften, Kategorien als Bento-Raster,
  Highlights als Regal zum Wischen, Fakten als große Zahlen, Glas nur für Kopf- und Fußleiste. Eine Aktionsfarbe in zwei
  Stufen: Grün auf Hell (5,4:1), Limette auf Dunkel (15:1). Auftritt beim Scrollen nur per CSS
  (`animation-timeline: view()`) und nur, wenn Bewegung erwünscht ist. Prinzipien aus VoltAgent/awesome-design-md (Apple,
  Meta, DJI, Pinterest), online gelesen; keine Marke nachgebaut, keine neue Schrift (Inter).
- Neue Bausteine nur in Bühne: Pfeil der Kategorie-Kachel steht in der Zeile mit der Anzahl (der Name hat die ganze
  Breite, „Beleuchtung“ brach sonst mitten im Wort). Sortieren ist am Handy ein durchgehender Umschalter, die Filterreihe
  läuft bis an den Rand, und der Fuß reicht hinter die Leiste. Kaufknopf und „Details“ stehen am Handy in einer Zeile,
  unter 360 px ist „Details“ ein Pfeil im Kreis (vorgelesen aus `aria-label`). Bei „Bewegung reduzieren“ steht der
  Balken des aktiven Produkts voll statt leer.
- Geprüft in 15 Breiten von 280 bis 1920 px: keine Überbreite, alle Tippflächen ab 44 px, kein Text unter 4,5:1,
  Funktionstest 28 von 28, Tab-Fokus überall sichtbar, Kontakt- und Cookie-Knopf verdecken nichts. In Bühne liegt der
  Kaufknopf auch bei 375 × 667, 360 × 640 und 300 × 640 über der Leiste (später am Tag in die anderen fünf übertragen,
  siehe oben).
- **Neue Schriften für drei Startseiten-Designs eingebaut** (Nevio: „Ja, Schriften rein“): Katalog Besley (auch kursiv) +
  Libre Franklin, Datenblatt Chivo + Chivo Mono, Kariert Gabarito + Figtree. 14 Dateien, 345 KB, selbst ausgeliefert aus
  [[schriften/README.md|schriften/]], Lizenz SIL OFL 1.1, Lizenztext und Copyright-Zeilen in `schriften/OFL.txt` (in den
  Schriftdateien steht nur der Verweis). [[test/schriften-selbst.test.js]] erwartet jetzt 22 Schriftdateien und prüft je
  Familie **und Stil** latin + latin-ext (vorher nur je Familie, ein fehlender Kursivschnitt wäre durchgerutscht).
- Nachgezogen, weil die echten Schriften breiter laufen als der Rückfall: Katalog-Kopfleiste bleibt bei 1000–1240 px
  einzeilig (Suchfeld gibt nach), Kariert stellt die Überschrift am Rechner links neben das Karussell (vorher rutschte sie
  durch die automatische Platzierung in die falsche Spalte), Datenblatt setzt die Anzahl unter 360 px unter die Kategorie
  („Beleuchtung“ brach in fünf Zeilen). Gemessen mit Schrift-Vergleich (jede Seite einmal mit gesperrten, einmal mit echten
  Schriften, 10 Breiten): nirgends Überbreite; in Katalog brechen Produktnamen öfter in eine dritte Zeile, das bleibt so.
- **Offen:** am Rechner liegt der Kontakt-Knopf (176 × 44 px unten rechts) bei 1024 × 768 in vier Designs über dem Link
  „Details“ im Karussell, bei 1440 × 900 in Kariert ebenso. (Der Kaufknopf auf kleinen Handys ist seit der Übertragung
  oben erledigt.) `.claude/design-ideen/` (Design-Systeme großer Seiten) fehlt lokal, gelesen wurde online.

## 2026-12-03
- **Rebrand: Ziel sind jetzt fünf Designs zum Testen, zuerst nur die Startseite** (Nevio: „ich will am Ende 5 Websites mit
  komplett unterschiedlichen Designs zum testen“, dann „bau erstmal nur 5 mal den home screen“). Vorher hatte er aus den
  Entwürfen der Phase 2 (lokal in `design-entwuerfe/`, gitignored) „Schaufenster“ gewählt; das bleibt der Standard.
  Umgesetzt im Branch `rebrand` (nicht gepusht): ein neutrales Markup in [[index.html]] und [[home.js]], das Aussehen kommt
  aus [[design-schaufenster.css]], [[design-feed.css]], [[design-kariert.css]], [[design-datenblatt.css]] oder
  [[design-katalog.css]], gewählt über `/?design=…` ([[design-wahl.js]]); die gemeinsame Mechanik steht in
  [[design-basis.css]]. Texte ohne Beleg ersetzt: „Gratis Versand“ → „Versandkostenfrei nach DE, FR, IT, ES, IE“,
  „Käuferschutz“ → „Karte oder Klarna“, „handverlesen“ → „aus dem deutschen Lager“; Countdown bis Mitternacht entfernt,
  Kennzahlen zählen nicht mehr hoch. Geprüft je Design bei 300, 360, 375, 390 und 1440 px: Überbreite, Tippflächen,
  Kontrast (mit Cookie-Banner und Newsletter-Fenster), Konsole, Abrufe, Tab-Fokus und ein Funktionstest mit 28 Schritten.
- **Produktfotos nie mit `mix-blend-mode: multiply` einfärben**: das gleicht die Produktfarbe an den Untergrund an
  (in Kariert deutlich, in Schaufenster um 4 %). Stattdessen weiße Fotoflächen in farbigen Rahmen.
- **Kontakt- und Cookie-Knopf sitzen am Handy in der Leiste unten** (links vor „Tipp des Tages“, Kontakt nur als
  Sprechblase), nicht mehr darüber: dort verdeckten sie in allen fünf Designs den Kaufknopf im Karussell und ganz unten
  dauerhaft den Link „Vertrag widerrufen“. Beide liegen jetzt auch unter Warenkorb, Schnellansicht und Menü. Die
  Design-Auswahl der Testansicht steht am Handy im Menü. Umgesetzt in [[design-basis.css]] und [[design-wahl.js]].
- **Offen:** neue Schriften (Besley, Libre Franklin, Gabarito, Figtree, Chivo, Chivo Mono), bis dahin Ersatzschriften;
  auf kleinen Handys (375×667, 360×640) liegt der Kaufknopf im Karussell unter dem ersten Bildschirm; am Rechner liegt der
  Kontakt-Knopf bei 1280×720 und 1366×768 in Kariert und Datenblatt beim ersten Bild über dem Karussell, bis man scrollt;
  Produkt-, Warenkorb- und Infoseiten haben noch den alten Look.

## 2026-11-27
- **Neues Format „Ausbruch“** (TikTok @taki.gpt, 20 Schnitt-Effekte, Anleitung kostenpflichtig – nur die Effekt-Namen genutzt).
  [[Marketing/cgi/spot/ausbruch.html]]: Produkt im Papierrahmen, Ruck-Zoom, bricht nach vorn heraus, Papier-Aufkleber mit Wortlaut aus
  products.json. Test 58, 11 s, Prüfungen 0 Fehler. Nicht übernommen: Chat-Übernahme (gefälschte Nachrichten), Wachstumskurve
  (keine echten Zahlen), Magazin-Cover (wirkt wie echte Presse), Liquid Glass (Glow), Greenscreen/Talking-Head-Effekte (keine Person).
- **„Everything Claude Code“ nicht genommen** (TikTok @benkimball.ai): Werkzeugsammlung für allgemeines Programmieren, kein Video-Bezug,
  Hooks/Regeln würden die eigenen Abläufe überlagern. Vermerkt in [[SKILLS-MAIOS.md]] unter „Geprüft und bewusst nicht genommen“.
- **Neues Format „Route“** (Nevio schickt TikTok von @aiagentgeorg mit 6 Animations-Stilen). Die Prompts liegen auf dessen Seite,
  die sich nicht abrufen lässt (robots.txt) – genutzt wurde nur die Beschreibung im Video. Gebaut: [[Marketing/cgi/spot/route.html]]
  (abstrakte 3D-Stadt, Route vom „Lager in Deutschland“ zum echten Produktfoto, Lieferzeit aus products.json). Test 58, 11,9 s,
  Prüfungen 0 Fehler. Von den 6 Stilen nicht gebaut: Zerlegt (haben wir), Zahlen-Chart (Kandidat, nur ohne erfundene Kurve),
  Schlagzeile (Zeitungs-Optik wirkt wie echte Presse – irreführend), Tusche und Schreibtisch (passen nicht zu Editorial Dark).
- **Neues Format „Knopf“** (Nevio zum TikTok von @skill.stack.store: „wenn es hilft bau es“). Das Video selbst ist Werbung für
  einen bezahlten Skill, brauchbar war nur die Hook-Idee „ein Knopf, den jeder kennt“. Gebaut: [[Marketing/cgi/spot/seitenfoto.mjs]]
  (echtes Handy-Foto der eigenen Produktseite, nur maiosshop.com) und [[Marketing/cgi/spot/knopf.html]] (Warenkorb-Knopf im Spot →
  Tipp → Handy → Seite scrollt zum Produkt → Endkarte). Test 58, 9,3 s, Prüfungen 0 Fehler, noch nicht abgenommen.
  Nebenbei gesehen: die Live-Seite zeigt den Preis als „€24.99“ statt „24,99 €“ (Lieferzeit 5–8 Werktage stimmt mit products.json).
- **Cutaway-Effekte festgelegt** (Nevio: „mach“, Auswahl Claude): Standard an = Funken beim Einrasten, Glanz über dem Preis;
  Unterstrich je Video über `effekte.markiere`; aus = Goldstaub und Goldfluss (zu nah an Glow bzw. Muster-Hintergrund).
  Test 58 v5 in [[Marketing/cgi/spot/cutaway.html]].

## 2026-11-26
- **Rest der „15 Repos“ eingebaut** (Nevio: „und warum hast du die anderen nicht eingebaut“ → „ja“). Ohne neue Pakete:
  Bewegungsregeln aus den Remotion Skills in [[Marketing/cgi/motionforge/handwerk.md]] (Zoom im Logarithmus, Stoß-Kurve,
  Bewegungsunschärfe, Effekte nur als Überlagerung am Schnitt); Bausteine [[Marketing/cgi/spot/lib/effekte.js]] (Goldstaub,
  Funken, Lichtfleck, Goldfluss nach algorithmic-art, Unterstrich von Hand, Glanz); `render_spot.mjs --unschaerfe 2`;
  11 Stil-Ideen aus Lemo-Opuscar in [[Marketing/cgi/motionforge/stile.md]]. In Cutaway alle Effekte Standard aus
  (Glow-Look ist verworfen), Test 58 v4 mit allen an zum Vergleichen. **Nicht gebaut:** Remotion selbst und Blender MCP
  (Installation nötig, wartet auf Nevios Ja), GSAP ist schon in maios-hyperframes. Die 8 im Video nicht genannten Repos sind unbekannt.
- **Cutaway v3 + Schnitt-Analyse** (Nevio zum TikTok „15 Repos“ von @saraevarchive: „bau die sachen die gut für maios videos passen ein“,
  Sichtung [[Marketing/cgi/vorbilder.md]] Runde 11). In [[Marketing/cgi/spot/cutaway.html]] nach Lemo-Opuscar „Exploded Teardown“
  (eigene Umsetzung, deren Texte CC BY-NC, nicht kopiert): Kamera als monotone Kurve ohne Stopps, Einrasten mit Klick statt
  Gummi-Feder, Teile schweben versetzt, Etiketten-Text gleitet nach, Maßlinien aus `masse` (nur products.json). Test 58 v3:
  0 Fehler, form_check 0,970. Neu [[Marketing/cgi/pruefung/schnitt_analyse.py]]: Einstellungen, Tempo, Taktpunkte, Kontaktbogen;
  Gegenprobe mit bekannten Schnitten bei 1,2/3,7 s exakt getroffen. Übrige Repos der Liste passen nicht (Begründung in vorbilder.md).
- **Neues Format „Cutaway“** (Nevio: „lade den skill und mach das als skill für videos und bau das in maios video ein“,
  nach @jackroberts____, Sichtung [[Marketing/cgi/vorbilder.md]] Runde 10). Original Cutaway (Nyxera0x, MIT) baut Objekte frei in
  three.js nach. **Bei Maios bewusst anders:** jedes Teil ist ein Relief aus einem echten Freisteller (Umriss mit Tiefe, Shopfoto
  vorn, runde Teile als Kugel), keine erfundenen Innenteile. Vorlage [[Marketing/cgi/spot/cutaway.html]], Methode, Prüfliste und
  Lektionen in [[Marketing/cgi/cutaway/README]], neue Messung [[Marketing/cgi/pruefung/form_check.py]] (Umriss gegen ganz.png,
  Test 58: IoU 0,986, Gegenprobe mit versetzter Kugel 0,745 = FEHLER). Testvideo 58 ohne Fehler in text_check/video_check,
  noch nicht abgenommen. Das Cutaway-Plugin selbst ist nicht installiert (bräuchte Playwright, esbuild, three 0.186).
- **Pitch-Runde für jedes Format** (Nevio zum Story-Shorts-TikTok von @saraevdaily: „wieso nur wissen?“, dann „bau“):
  vor dem Bauen 3 unterschiedliche Vorschläge, Nevio wählt. Dazu das 5-Takt-Geschichten-Rezept (Hook → Steigerung →
  Gegenreaktion → „Der Grund:“ → Wendung, die den Hook umdreht) mit und ohne Stimme und die Freigabe-Reihenfolge
  Pitch → Storyboard → Standbilder → Render. Alles in [[Marketing/cgi/pitch.md]], Ablauf in [[Marketing/VIDEO-HANDBUCH.md]] §6.
  Finns Original-Prompt war nicht frei auffindbar; das Rezept stammt aus einem Transkript zum selben Format.
- **Kamera steht nie still:** Drift in [[Marketing/cgi/spot/zerlegt.html]], [[Marketing/cgi/spot/spot.html]],
  [[Marketing/cgi/spot/haus3d.html]], [[Marketing/cgi/spot/edel.html]], [[Marketing/cgi/spot/katalog.html]]
  (Hineinfahren 4–5 %, Schweben ±6–8 px, Puppenhaus ±0,8°). Vorher gemessen: Stillstände bis 0,9 s in Zerlegt, 4 im
  Motion-Spot; danach keiner außer der Lesepause am Ende. Abschaltbar mit `"drift": false`. `video_check.py` warnt bei
  Stillstand ≥ 0,6 s. Betrifft auch das abgenommene Zerlegt-Format: beim nächsten Zerlegt-Video Nevio die Drift zeigen.
- **Preisanalyse neu** für alle 61 DE-Produkte: `excel/Maios Preisanalyse 2026-11.xlsx` (nur lokal, Formeln, Annahmen-Blatt). Die Fassung 2026-06 (40 alte Produkte) wird gelöscht.
- **Alte Produktbilder raus:** Bilder der entfernten China-/AliExpress-Produkte werden aus `produkt bilder/` gelöscht (Skript `alte-bilder-weg.ps1`, behält nur Bilder der 61 Produkte und `ware.png`).
- **OmniRoute komplett weg**, nur noch FreeLLMAPI: Hinweise in [[SKILLS-MAIOS.md]] und [[free-claude/ANLEITUNG.md]] entfernt; Abschnitt für die Projektanweisungen steht in [[free-claude/PROJEKTANWEISUNG-abschnitt.md]].
- **Neuer Skill `stimme`** (Nevio: „Bau ein skill der Stimme heißt … nur mit pc … den lokalen voice app vom PC nutzen für stimmen im video“).
  Erzeugt die Sprecherstimme mit VoiceStudio (MOSS-TTS-Nano, Profil Thorsten CC0, `55f1d935`), läuft nur mit Shell auf dem PC.
  Neues Skript [[Marketing/cgi/lib/stimme_vs.mjs]] (Node, keine Pakete): spricht direkt mit VoiceStudios MCP-Server
  (`127.0.0.1:3900`), schreibt je Satz eine WAV, die Gesamt-WAV und Wortzeiten fürs `untertitel`-Feld nach
  `Marketing/videos/rohmaterial/eigenes/stimme/<video>/`. Bricht ab, wenn OmniVoice gemeldet wird. Gegen einen nachgebauten
  Server getestet, **gegen das echte VoiceStudio noch nicht** (erster Lauf: `node Marketing/cgi/lib/stimme_vs.mjs pruefen`).
  Skill: `.claude/skills/stimme/`, versioniert [[Marketing/cgi/skill/stimme/SKILL]], Eintrag in [[SKILLS-MAIOS]].

## 2026-11-25
- **MotionForge eingebaut, nicht installiert** (Nevio: „bau das für /maios-video ein so gut es geht und so detailliert es geht“,
  nach dem TikTok von @jackroberts____, Sichtung [[Marketing/cgi/vorbilder.md]] Runde 8). Durchgesehen: alle 100 Stile, Hooks,
  Erzählformen, Bewegungsregeln, Prüfung, Kritiker. Übernommen als Maios-Fassung in [[Marketing/cgi/motionforge/README|Marketing/cgi/motionforge/]]
  (Stilkatalog mit Urteil je Stil, Hooks + eine Tabuliste, Handwerk, Kritiker-Auftrag, MIT-Lizenz). **Bewusst nicht:** Plugin,
  GSAP, HyperFrames, Playwright, KI-Avatare, Beispieldaten – alles läuft über `render_spot.mjs` ohne neue Pakete.
- **Zwei neue Vorlagen (Test, noch nicht abgenommen):** „Edel“ [[Marketing/cgi/spot/edel.html]] (Stil `luxury-product`:
  Produkt taucht aus Schwarz in Lichtkegel, Goldkante, Marcellus) mit 85 Öl-Sprühflasche, und „Katalog“
  [[Marketing/cgi/spot/katalog.html]] (Stil `catalog-grid`: Kachelwand, Kamera taucht ein, Anhänger mit Name + Preis direkt aus
  products.json) mit 4 Wichtel-Ideen (55, 71, 113, 85). `freistellen.py` kann jetzt leeres Glas durchsichtig machen (`"glas"`).
- **Neue Prüfwerkzeuge** in [[Marketing/cgi/pruefung/]]: `text_check.mjs` (Sperrzonen, Überlappung, Schriftgröße, Lesezeit,
  Hook in Bild 0), `video_check.py` (Datenstrom, Schwarzbild, Blitze, Lautheit, 10 MB, Fassung ohne Musik), `kontaktbogen.py`.
  Befund am abgenommenen Zerlegt-Video 58: kein großer Hook-Text in Bild 0, Versandzeile 27 px – nicht geändert, Nevio entscheidet.
- **Nur noch Ware aus dem deutschen CJ-Lager** (Nevio: „Ich will die China Produkte nicht mehr im Sortiment“,
  danach „bau alle ein und die anderen raus und such mehr produkte … ca. 30“). Alle 41 China-/AliExpress-Produkte
  entfernt, 42 neue aus dem DE-Lager (IDs 76–117) in [[products.json]]: 17 Ersatz für alte Produkte, 25 neu.
  Preise nach der 40-%-Formel (Einkauf inkl. Versand × 0,92 × 1,19 + Klarna, auf x,99), Holzpuzzles wegen
  Mindestpreis des Herstellers 36,99 €. Weiterleitungen in [[server.js]] (`ENTFERNTE_PRODUKTE`), Startseite
  ([[home.js]] Showreel), Lieferzeit-Texte (Startseite, [[infos/versand.html]], [[infos/kontakt.html]]) auf 3–8 Werktage.
- Bewusst **nicht** aufgenommen: Turbo-Gebläse und Kfz-Batterieladegerät (Bilder zeigen UK-Stecker),
  Glättbürste (unklar ob elektrisch, 11 Stück Bestand), Gesichtssprüher (sieht aus wie ein Inhalator),
  Kinder-Zahnbürste (nur spanische Bilder), Walking Pad (Bestand 0), Tablet und Speisenwärmematte (Versand nicht DE→DE).
- Bot: dreistellige Produktnummern erlaubt, Wasserspender als eingefrorene Testdaten
  ([[bot/test-daten/produkt-10-wasserspender.json]]).
- Lieferländer auf DE, FR, IT, ES, IE gekürzt (dorthin liefert CJ DE-Lager-Ware), überall versandkostenfrei: [[shipping-calculator.js]], AGB, [[infos/versand.html]], Warenkorb.
- OmniRoute wird nicht mehr genutzt, nur noch FreeLLMAPI; der OmniRoute-Rückfall in `Marketing/cgi/spot/spot_ki.mjs` ist raus.

## 2026-11-24
- **Neues Format „Zerlegt“** nach Nevios Vorbild (@aiagentgeorg, „6 Animations-Stile mit Claude“, Sichtung in
  [[Marketing/cgi/vorbilder.md]] Runde 7): dunkles Studio, ein Teil springt ab, Zubehör fliegt in eine Reihe mit Nummern,
  Linien-Etiketten am Gerät, Maßlinien, Endkarte. Vorlage [[Marketing/cgi/spot/zerlegt.html]], Freisteller
  [[Marketing/cgi/spot/freistellen.py]]. **Bewusst ohne 3D-Modell und ohne KI:** alle Teile sind Freisteller echter Shopfotos,
  Etiketten nur aus [[products.json]]. Erstes Video: 58 Mini-Massagepistole (DE-Lager, lief noch nie),
  `58_mini-massagepistole_zerlegt_20261125.mp4`, von Nevio freigegeben für Mi 25.11. 12:00.
  Format in [[Marketing/VIDEO-HANDBUCH.md]] §4.
- Gelernt: TikTok liefert manche Videos im Web gar nicht aus (keine Abspieladresse) – dann über die Begleitseite des
  Creators sichten. Zweiter Prüfer fand: Zubehör, das „aus dem Gerät“ fliegt, behauptet, es werde darin aufbewahrt –
  Zubehör kommt jetzt von außen ins Bild.
- **Nevio: „das Video ist richtig gut“** → Zerlegt-Look ist Qualitätsmaßstab. Daraus der **Skill `maios-zerlegt`**
  (lokal `.claude/skills/maios-zerlegt/`, versioniert [[Marketing/cgi/skill/maios-zerlegt/SKILL.md]] + `maios-zerlegt.skill`
  fürs Konto). Dafür Vorlage und Freisteller auf die Konfiguration umgestellt (Boxen, Lagen, Etiketten mit Anker oder
  Rundbild, auch ohne abnehmbares Teil); `freistellen_58.py` ist im allgemeinen `freistellen.py` aufgegangen. Gegenprobe:
  die 58-Konfiguration ergibt pixelgleiche Freisteller und bis auf JPEG-Rauschen gleiche Bilder. Eingetragen in
  [[SKILLS-MAIOS.md]].
- **Zweites Zerlegt-Video mit dem Skill:** 52 Akku-Reinigungsbürste (Nevio: „Ja, 52 bauen“),
  `52_akku-reinigungsbuerste_zerlegt_20261126.mp4`, von Nevio freigegeben und selbst auf Mi 25.11. 18:00 gelegt
  (58 läuft am selben Tag um 12:00 – Zahlen beider Zerlegt-Videos vergleichen).
  Vorlage dafür erweitert (zwei Reihen, Etiketten ohne Nummer, Takt/Einblendzeiten einstellbar, Umbruch langer Namen),
  Freisteller um `schwelle` und `boden` (Ellipsen-Unterkante gegen Fotoschatten). 58 nach jeder Änderung gegengeprüft:
  unverändert. Konfiguration [[Marketing/cgi/spot/52_akku-reinigungsbuerste_zerlegt.json]].

## 2026-11-23
- **CGI/3D wieder erlaubt, als Ausnahme:** Nevio wollte ausdrücklich ein „CGI/3D-Animationsvideo“ nach dem Vorbild der
  „mit Claude gebauten“ 3D-TikToks (Sichtung in [[Marketing/cgi/vorbilder.md]], Runde 6). Gebaut als neue Vorlage
  [[Marketing/cgi/spot/haus3d.html]] (three.js, isometrisches Puppenhaus). Das Produkt ist ein 3D-Körper in echter Größe mit
  dem echten Shopfoto als Vorderseite – kein KI-Bild, keine KI-Rekonstruktion. Erstes Video: 69 WLAN-Repeater (DE-Lager),
  `69_wlan-repeater-dual-band_3d_20261124.mp4`, von Nevio freigegeben für Di 24.11. 18:00. Format in [[Marketing/VIDEO-HANDBUCH.md]] §4.
- **three.js installiert** (Nevios Ja): `Marketing/cgi/node_modules` (gitignored) + `package-lock.json`. HyperFrames fehlt in
  diesem Ordner; `render_spot.mjs` rendert das 3D genauso Bild für Bild, gemessen 0,1 s/Bild auf dem Laptop.
- **Recherche** „Claude TikTok CGI Produktvideos“ (Bericht in `Marketing/videos/geschnitten/reports/`, gitignored): Blender-MCP
  und Bild-zu-3D nicht nehmen (Sicherheit, Lizenz – Hunyuan3D schließt die EU aus –, Rechenzeit); echte Fotos + Code-Animation
  brauchen nach dem Wortlaut der Regeln kein KI-Label; TikTok Shop verbietet „fake 3D“ aus flachen Fotos.

## 2026-11-22
- **Motion-Spots ohne KI und ohne Claude:** neuer Befehl `npm run spot` ([[Marketing/cgi/spot/spot.mjs]]) über der
  vorhandenen Vorlage `spot.html`. `neu <ID>` legt ein Gerüst aus [[products.json]] an (Fotos, Name, Preis; Platzhalter
  `HIER_` für Hook und Nutzen), `<ID>` prüft (Preis = products.json, Fotos vorhanden, keine Platzhalter, Szenen ≤ 4 s) und
  rendert Bild, Musik, Ton und eine Fassung ohne Musik nach `Marketing/videos/geschnitten/`. Erstes Beispiel:
  `Marketing/cgi/spot/11_350ml-elektrischer-mixer_spot.json` (9,6 s, −14,3 LUFS, 1,7 MB). Galerie erst ab 5 Fotos.
- **Mehr Abwechslung:** `npm run spot -- neu` wechselt zwischen 7 Formen, 8 Farbpaletten und je zwei Musikstücken pro Stimmung.
  Mit `--ki` schreibt eine lokale/kostenlose KI (OmniRoute, sonst Ollama) Hook und Texte ([[Marketing/cgi/spot/spot_ki.mjs]]);
  geprüft werden Länge, Hook als Aussage, keine Zahlen außerhalb von products.json, kein Preis, keine Werbe-/Gesundheitswörter,
  keine Doppelungen. Nevio hat das am 22.11. ausdrücklich gewollt (Ausnahme zur Regel „Maios-Videos nur mit Claude“, nur für die Texte).
- **Lokale KI (Wan2GP, Arena) getestet:** KI-Videos verformen den Mixer (Henkel, Farbe, Sockel), nur Arena B blieb sauber.
  KI bleibt Baustein, das Produkt im Shop bleibt das echte Foto.

## 2026-11-18
- **Preischeck 18.11. (`npm run preischeck`, Ergebnis `Claude outputs/cj-preischeck.json`):** 49/50 ok.
  **57 Schallzahnbürste** ist bei CJ ausgelistet („removed from shelves“), **66 Monitorständer** hat nur noch das
  China-Lager mit Bestand 0 und keinen Versandweg nach DE. Beide in [[products.json]] auf `inStock: false`.
  Neu in `server.js`: `inStock: false` aus der Datei sperrt jetzt auch die Kasse (409), nicht nur der CJ-Abgleich
  aus der Datenbank – vorher war die Datei-Angabe an der Kasse wirkungslos. Strukturdaten neu geschrieben (`npm run seo`).
- **Margen laut Preischeck** (EK + günstigster Versand, × 0,92 × 1,19, + Klarna; grob gerechnet): DE-Lager-Ware 37–68 %,
  Runde 2 aus China 39–45 %, aber viele ältere China-Produkte nur 15–30 %, am schwächsten 43 Mini-Thermodrucker (≈ 7 %)
  und 51 Auto-Bildschirm (≈ 8 %). Preise unverändert (Nevio 08.11.: gesenkte Preise erstmal lassen).
- **Video für Do 19.11. 18 Uhr gebaut:** Motion-Spot „3 Dinge vor dem Kauf.“ für Produkt 70 (Magnetische Powerbank,
  erstes Video eines Produkts aus Runde 2), Liefer-Paket in `Marketing/trends/vorrat.md`. `spot.html` kann jetzt
  `karte` mit `sofort: true` (ab Bild 0 sichtbar) und Zahlen mit Tausenderpunkt; im Skill `maios-motion-spot` vermerkt.
- **Rechtstexte-Fix aus dem Worktree übernommen** (Commit `22bb2c4` vom 21.10., war nie auf `main`): AGB nennen jetzt
  die elf Lieferländer und 12 € für die USA, Versandseite 3–20 Werktage je Artikel und Rechner ohne CA/AU/JP/BR/MX,
  Warenkorb ohne PayPal-Knopf, 20 Produktseiten mit Lieferzeit aus [[products.json]], Datenschutz mit jsDelivr,
  Google Analytics, Standortdiensten und TDDDG. Neu dazu: Adresssuche (OpenStreetMap/Nominatim) und technische
  Dienstleister (Render, Neon, Resend) in [[infos/datenschutz.html]]. Prüfung: `test/rechtstexte-kasse.test.js`.
- **Prüfliste ElektroG/BattDG/LUCID** angelegt: [[Pflichten-ElektroG-BattDG-Verpackung]]. Nächster Schritt: CJ nach
  WEEE-, Batterie- und LUCID-Nummern fragen.
- **AGB und Datenschutz an den echten Stand angepasst** ([[infos/agb.html]], [[infos/datenschutz.html]], Stand November 2026):
  PayPal und „Vorkasse“ raus (gibt es nicht), Zahlarten = Karte, Apple/Google Pay über Stripe, Klarna. Versand außerhalb
  Europas nicht mehr „4,99 €“ (Kasse rechnet 12–20 €), sondern Verweis auf die Kasse. §5 Lieferung: kein „DHL/UPS,
  nur DE/AT, 3–5 Werktage“ mehr, sondern Lieferländer laut Kasse, Lager DE oder China, Lieferzeit laut Produktseite.
- **9 neue Produkte (IDs 67–75)**, Auswahl von Nevio aus CJ-Recherche (Projektor 360° bewusst nicht):
  Mini-Schlafkopfhörer 14,99 €, USB-Ladegerät 7 Anschlüsse 19,99 €, WLAN-Repeater 30,99 €, magnetische Powerbank 21,99 €,
  Laptopständer 15,99 € (diese vier aus dem DE-Lager), Salz-/Pfeffermühle 35,99 €, Thermobecher mit Temperaturanzeige
  21,99 €, Akku-Munddusche 28,99 €, Astronaut-Projektor 34,99 € (China). Eingetragen in [[products.json]], Seiten unter
  `produkte/`, Marge in `Marketing/config/marketing.config.json`, CSV-Zeilen in `excel/Maios Produkte.csv`, Bot-Quellen
  in `bot/tiktok-quellen.json`. Ladegerät bewusst ohne „120 W“ im Namen (Herstellerbilder zeigen 15 W je Anschluss).
- **Offen:** Astronaut-Projektor nutzt laut CJ einen grünen Laser (532 nm), Laserklasse unbekannt; ElektroG/BattDG
  gilt für alle neun.

## 2026-11-17
- **Neue Vollbild-Vorlage `Marketing/cgi/spot/voll.html`** (Editorial Dark: warmes Schwarz, Gold, Marcellus + Manrope,
  Federn nach `apple-design`): große echte Fotos statt kleiner Karten, umgesetzt aus der Lehre des HyperFrames-Tests vom
  16.11. Läuft über `render_spot.mjs --seite`, also ohne Installation und ohne CDN. Bausteine: `duell` (Runden als Feed),
  `finale` (Fächer → Endkarte), `bild` (Foto-Band über Unschärfe, Untertitel Wort für Wort), `typo`, `ende`. Siehe
  [[VIDEO-HANDBUCH]] §9.
- **Nevio: „mach ohne Bilder“** – die Herstellerfotos sahen in den ersten Fassungen schlecht aus. Beide Videos sind jetzt
  reine 2D-Animation ohne Produktfoto (Einstieg ohne Foto damit freigegeben): Tumbler-Duell mit Farbflächen in den aus
  den Shopfotos gemessenen Becherfarben und gezeichnetem Becher (`farbduell`, `farbfinale`), Lunchbox-„Was wäre wenn“
  mit eigenen Strich-Piktogrammen in Gold (`zeichen`). Slots Mi 18.11. 18 Uhr und Do 19.11. 12 Uhr, Details in
  `Marketing/trends/vorrat.md`.
- **Tumbler 47 hat 8 Becherfarben, nicht 7:** „Thermal Sublimation“ ist ein weißer Becher und im Shop wählbar
  (CSV „Tumbler Weiß“), nur „Strohalm“ ist keine Farbe. Fund des zweiten Prüfers, im [[VIDEO-HANDBUCH]] §4 korrigiert.
  Das real-Video vom 14.11. nannte noch „7“.
- **Gelernt:** Klänge direkt nach einem Whoosh gehen unter (Tipp je Wort ab 0,3 s nach dem Schnitt ist hörbar);
  Herstellerfotos tragen oft englische Schilder mit abweichenden Werten („220V“ statt 230 V laut products.json),
  deshalb immer auf Ausschnitt prüfen. Neue Dateien in `Marketing/videos/geschnitten/` legt die Shell hier nicht an,
  Python und PowerShell schon.

## 2026-11-16
- **Neues Videoformat Vision-Edit (Marken-Video)** auf Nevios Wunsch, Vorbild @lowkey.focus: Figurenreihe im Dunkeln,
  Drop, Vision „Jedes Zuhause ein Stück besser“, Kategorien mit echten Shopfotos, MAIOS am Ende, kein Preis. Vorlage
  `Marketing/cgi/spot/vision.html`, Renderer kann jetzt `--seite`. Nevios Satz „wir verbessern das Leben von jedem“
  bewusst entschärft (steht fast wörtlich als Negativbeispiel in `Marketing/config/brand_voice.md`). Siehe
  [[VIDEO-HANDBUCH]] §4 und `Marketing/cgi/vorbilder.md` Runde 5. Erstes Video: Mi 18.11. 12 Uhr.
- **Skills aus TikTok-Sichtung eingebaut** (alle in `.claude/skills/`, Übersicht in [[SKILLS-MAIOS]]):
  `apple-design` (Grundlage für Bedienung/Bewegung, siehe [[CLAUDE-DESIGN]]), `swiftui-expert-skill`
  (nur Swift), `webapp-testing` (Shop durchklicken gegen localhost), `grossumbau` mit Superpowers
  (nur große Umbauten), `ponytail` (kleinste vollständige Code-Änderung), `marketing-psychology`
  (mit Maios-Filter), `last30days` (Trendrecherche ohne Schlüssel), Obsidian-Skills von kepano.
- **Nicht genommen:** Karpathy-Regeln, Addy Osmanis Agent Skills, Chief of Staff (doppelt zu
  Superpowers, viele Tokens), Anatomy, Teach, Chrome DevTools MCP, Obsidian-Copilot-Plugin.
- **Frei-Modus:** bei erreichtem Claude-Limit Claude Code über FreeLLMAPI starten
  (`free-claude/claude-free.cmd`, Anleitung `free-claude/ANLEITUNG.md`). Kein Abo in Drittanbieter-Gateways.
- **Neues Videoformat WW „Was wäre wenn …“** (Skill `maios-wasweare`): Frage → Szenario → Produkt als Auflösung, optional Serie Teil 1/2. Vorbild-Formel übernommen, nicht der 3D-Figuren-Look.
- **GSAP, Lenis, React Bits nicht in den Shop:** GSAP läuft schon in den Videos (HyperFrames). Lenis = Scroll-Übernahme (KI-Merkmal laut unslop), React Bits braucht React. Shop-Bewegung bleibt CSS nach `apple-design`.
- **awesome-design-md** als Ideen-Bibliothek eingebaut (Skill `design-ideen`, 84 Systeme in `.claude/design-ideen/`): nur Prinzipien, Marke bleibt Editorial Dark.
- **web-design-guidelines** (Vercel, MIT) eingebaut, Regeln lokal statt Abruf aus dem Netz. Nicht genommen: impeccable, taste-skill (doppelt zu unslop), Playwright-MCP (doppelt zu webapp-testing).
- **unslop-Audit** gemacht: Emoji-Icons auf bunten Kacheln (alle 51 Produktseiten), Lila-Glow in `styles.css`, pulsierender Punkt auf der Startseite. Umbau wartet auf Nevios Ok.
- **unslop** (heydamir, CC BY 4.0) für Design-Aufräumen eingebaut: Richtung „Editorial Dark“, erst Audit, dann umbauen ([[CLAUDE-DESIGN]]).
- **HyperFrames für TikTok-Videos** (heygen-com/hyperframes, Apache-2.0): neuer Skill `maios-hyperframes`,
  Format „HyperFrames-Spot“ in `maios-video`. Lokal, Telemetrie aus, kein HeyGen-Konto. Upstream-Skills
  gesperrt in `.claude/hyperframes/`. Probe-Spot Produkt 50 gerendert (11 s, −14,2 LUFS, 3,8 MB, Render 1:17 min auf dem Laptop). Technik läuft; erstes Layout zu klein/zu viel Leerfläche gegenüber dem Galerie-Video vom 14.11. Windows braucht `HYPERFRAMES_RENDER_DETACHED=1`. Quelle `Marketing/cgi/hyperframes/_quelle/50_krystall-ball/`, Start `probe.ps1`.
- **Weitere MCPs aus dem Video nicht genommen:** Perplexity, Firecrawl (kosten), Playwright-MCP, Chrome-MCP (doppelt).
- **Obsidian statt graphify:** graphify lief nie. Maios-Ordner ist jetzt der Vault, Einstieg [[Start]],
  Obsidian-CLI eingeschaltet und im PATH.
