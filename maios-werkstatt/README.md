# Maios Werkstatt

Programmieren und Schreiben für Maios mit Gratis-Modellen: als Windows-App und als Seitenleiste in VS Code. Auftrag
aufschreiben, zusehen, Änderung ansehen, behalten oder zurücknehmen. Gedacht wird wahlweise in der **Cloud** (schnell, gut im
Programmieren), auf dem **Laptop** (ohne Internet, nichts verlässt den Rechner) oder **automatisch** da, wo gerade etwas frei ist.
Kostet nichts, braucht kein Claude und kein Abo. Läuft auf Windows 10 und 11 (64 Bit), eine Grafikkarte ist nicht nötig.

Nur für den eigenen Gebrauch bei Maios. Lizenzen der mitgelieferten Teile: in der App unter „Einstellungen“, „Lizenzen“.

## Was drin ist

- **Aufträge am Shop:** Das Modell sucht, liest und ändert Dateien, prüft jede Änderung (Syntax, Klammern, Preise und Texte
  gegen `products.json`), sieht sich die Seite als Bild an und bessert nach. „Fragen“ erklärt nur, „Machen“ ändert.
- **Sieht selbst nach:** Ist ein Auftrag fertig, öffnet die Werkstatt die geänderte Seite am Handy und misst, ob etwas über den Rand
  ragt oder ein Skript stolpert. Im Shop startet sie außerdem den Server neu, wenn er dabei war, und lässt die Prüfungen laufen, die zu
  den geänderten Dateien gehören. Was vorher in Ordnung war und es jetzt nicht mehr ist, muss das Modell richten. Ragt etwas über den
  Rand, probiert die Werkstatt in der Seite aus, was hilft, und sagt es ihm. Bleibt etwas übrig, steht es unter der Antwort.
- **Vorschau des Shops** daneben, in Handy- und Computerbreite. „Antippen“: eine Stelle auf der Seite wählen, die geändert werden
  soll, die Werkstatt findet die passende Datei und Zeile dazu.
- **Auch für anderes als den Shop:** „Neues Projekt“ (oben links beim Ordnernamen) legt einen leeren Ordner an, dann reicht ein Satz
  wie „Bau ein Snake-Spiel“. Jeder andere Ordner geht genauso, auch in VS Code. Karten und Regeln, die nur zum Shop passen, fehlen dort.
  Wird ein Ordner verschoben, fragt die Werkstatt, wo er jetzt liegt, und nimmt seine Aufträge mit.
- **Karten für Alltägliches:** TikTok-Paket, Produkttext, Kunden antworten, Newsletter, Text verbessern, Übersetzen, Produkte
  durchsuchen, Fehler finden, Änderungen prüfen. Preise, Lieferzeiten und Eigenschaften kommen aus `products.json`; was dort
  nicht steht, wird angestrichen.
- **Alles umkehrbar:** Vor jeder Änderung merkt sich die Werkstatt den alten Stand. Zurück geht eine Stelle, eine Datei oder der
  ganze Auftrag, und das Zurücknehmen lässt sich wiederherstellen. Braucht kein Git.
- **Git ohne Git-Kenntnisse:** Liegt auf GitHub etwas Neueres als im Ordner, steht es auf der Startseite, und „Holen“ bringt es
  herein. Was im Ordner noch nicht gespeichert ist, bleibt dabei liegen; geht das Holen nicht, ist der Ordner danach wie vorher.
  Speichern: Beschreibung vorschlagen lassen, speichern, hochladen. Angekreuzt ist nur, was in der Werkstatt geändert wurde,
  alles andere steht eingeklappt unter „Andere Dateien“.
- **Gratis-Modelle an einer Stelle:** Google, Groq, OpenRouter, Z.ai, Cloudflare, ein laufendes FreeLLMAPI, Ollama, LM Studio und
  jede eigene Adresse mit OpenAI-Anschluss. Ist bei einem Modell das Tageskontingent leer oder antwortet es nicht, übernimmt
  mitten im Auftrag das nächste.
- **Anschluss für andere Programme:** `http://127.0.0.1:31416/v1`, Modelle `maios-auto`, `maios-cloud`, `maios-laptop`.
  Adresse und Schlüssel stehen unter „Modelle“. Geht für Cline, Continue, Open WebUI und alles mit OpenAI-Anschluss.

## Was sie nie macht

Fest eingebaut in `kern/schutz.js`, nicht nur als Bitte an das Modell:

- Zugangsdaten lesen, schreiben oder auflisten (`.env`, Schlüsseldateien). Stehen welche in einem anderen Text, werden sie
  unkenntlich gemacht, bevor etwas an ein Modell geht. Das gilt auch für den Chat von VS Code und den Anschluss.
- Kasse, Gutscheine, Preise, Bestellnummern, Lieferbarkeit, Anmeldung, Sicherheit, Datenbank oder Rechtstexte ändern, ohne dass
  die Änderung vorher gezeigt und erlaubt wurde.
- Einen Befehl ausführen, der mehr kann als lesen, ohne vorher zu fragen. Manche nie (löschen, veröffentlichen, `git push --force`).
- Auf `main` speichern oder hochladen. Live stellen geht von hier aus nicht.
- Außerhalb des Projektordners etwas anfassen.

Geprüft wird trotzdem vom Menschen: Gratis-Modelle irren sich öfter als Claude. Kasse, Rechtliches und Sicherheit gehören nicht hierher.

## Einrichten

1. `Maios-Werkstatt-Setup.exe` doppelklicken. Es fragt nichts, braucht keine Administratorrechte und öffnet danach die App.
   Sie findet den Maios-Ordner selbst. Ein neueres Setup ersetzt die alte Fassung, Aufträge und Schlüssel bleiben.
   Liegt er in „Dokumente“ und schützt Windows diesen Ordner vor Programmen, die es nicht kennt (Überwachter Ordnerzugriff), kann die
   Werkstatt dort nur lesen. Sie merkt das und bringt das Projekt auf Knopfdruck nach `C:\Users\<Name>\Projekte`. Der Schutz bleibt an,
   der alte Ordner bleibt liegen, und `.env` kommt nicht mit.
2. Ein Modell wählen, beides geht auch zusammen:
   - **Cloud:** kostenlosen Schlüssel bei Google AI Studio holen (die App öffnet die Seite) und einfügen. Läuft FreeLLMAPI auf dem
     Rechner, reicht ein Klick.
   - **Laptop:** Gemma 4 laden (4,2 GB, einmal). Hat Maios Studio es schon geladen, wird dieselbe Datei benutzt.
3. In VS Code: „Einstellungen“, „In VS Code einbauen“. Dort links auf das M, Modelle und Schlüssel kommen aus der App.
   Näheres in `vscode/README.md`.

Schlüssel liegen verschlüsselt über Windows (DPAPI) unter `%APPDATA%\Maios Werkstatt`, nie im Projektordner.

## Modelle

Gemessen am 28.12.2026. Welches Modell drankommt, entscheiden die Punkte in `kern/katalog.js` (Code, Text, Tempo), der
Verbrauch von heute und was gerade antwortet. Die Listen holt die Werkstatt bei den Anbietern ab, neue Modelle erscheinen von selbst.

| Cloud | gratis | gut für |
|---|---|---|
| Google AI Studio | je Modell ein eigenes Tageskontingent, zu sehen in AI Studio | alles, damit anfangen. Schnell: `gemini-3-flash`, `3.5-flash-lite`; stärker, aber langsamer: `3.5-flash`, `3.6-flash` |
| Groq | 100 Anfragen und 200.000 Tokens am Tag, 8.000 Tokens je Minute | Texte und kurze Fragen, sehr schnell |
| OpenRouter | 50 Anfragen am Tag für alle Modelle zusammen | Reserve. Die Gratis-Modelle dürfen mitlesen |
| Z.ai | kein festes Tageslimit, eine Anfrage nach der anderen | Reserve. Anbieter aus China |
| Cloudflare | kleines Tagesguthaben | Reserve |

Nicht dabei, weil nicht (mehr) kostenlos: Mistral, Cerebras, GitHub Models, Hugging Face. Karten mit Kundendaten gehen nie an
Anbieter, die mitlesen.

| Laptop | Datei | Arbeitsspeicher | liest | schreibt | gut für |
|---|---|---|---|---|---|
| Gemma 4 E4B (Vorgabe) | 4,2 GB | 7,1–7,6 GB, davon 4,1 GB die Datei selbst | 124/s | 13,5/s | Texte, Fragen, kleine Änderungen; bestes Deutsch der drei |
| Ling 3.0 Tiny | 4,8 GB | 5,3 GB | 103/s | 16,3/s | Code erklären, Stellen finden |
| MiniCPM5 15B | 8,6 GB | rund 9,5 GB | – | – | bester Code der drei, aber langsam und braucht 16 GB |

Tempo in Zeichenstücken (Tokens) auf vier Rechenkernen ohne Grafikkarte, Denkmodus aus. Nevios Laptop (i5-8250U) liest nur rund
26/s: die feste Anweisung 43 Sekunden, ein ganzes Gespräch gut zweieinhalb Minuten. Darum liest das Modell nichts zweimal. Was es
gelesen hat, legt die Werkstatt auf die Platte (`modelle/gelesen` neben den Einstellungen, „Gelesenes behalten“ in `kern/lokal.js`)
und holt es schon beim Tippen zurück (`Wechsler.waerme`), auch nach einer Pause oder einem Neustart. Es bleiben drei Anweisungen und
die zwei neuesten Aufträge, zusammen höchstens 1 GB. Karten mit Kundendaten und Fragen anderer Programme kommen nie auf die Platte,
ein gelöschter Auftrag verschwindet auch dort (aus VS Code nur, wenn die App läuft). Nach fünf Minuten ohne Auftrag macht das Modell
den Arbeitsspeicher wieder frei. Ausprobiert und verworfen: Vorhersage mit einem zweiten kleinen Modell oder aus dem eigenen Text
(`--draft`, `ngram`), beides war bei freien Texten langsamer.

## Entwickeln

```bash
npm install            # Electron, Preact, CodeMirror, esbuild
npm start              # Oberfläche bauen und App starten
npm test               # Kern, Schutzregeln, Wechsel zwischen Modellen, Vorschau, Schnittstelle
npm run oberflaeche    # nur die Oberfläche neu bauen (oberflaeche/fertig/)
npm run erweiterung    # bau/beilage/maios-werkstatt.vsix
npm run bauen          # bau/Maios-Werkstatt-Setup.exe, läuft auch unter Linux (braucht nsis)
```

`npm run bauen` holt llama.cpp und die Bausteine von Microsoft selbst und prüft ihre Prüfsummen. Die Prüfungen reden mit einem
Schein-Modell auf dem eigenen Rechner (`test/hilfe.js`), kein Schlüssel und kein Internet nötig.

**Jeder Push läuft auf echtem Windows** (`.github/workflows/maios-werkstatt.yml`), Anzeige auf 150 %: Setup per Doppelklick, ein
Auftrag von Anfang bis Zurücknehmen, Gemma ohne Internet, das echte VS Code samt Chat, ein Shop in einem Ordner, den Windows schützt.
Dasselbe von Hand: `node werkzeug/windows/probelauf.mjs programm|laptop|vscode`. Die Bilder hängen drei Tage am Lauf und stehen als Text im
Protokoll; `probelauf.mjs bilder <protokoll.txt>` macht wieder Bilder daraus.

## Vom Auftrag zur Änderung

`kern/werkstatt.js` ist die Zentrale: Die Oberfläche ruft Befehle mit Namen (`rufe(name, args)`) und hört auf Ereignisse. App und
VS Code sind nur zwei Hüllen darum. Eine Runde läuft so:

1. `hinweise.js` sucht vorab, welche Stellen zum Auftrag passen (Text auf der Seite → HTML/JS → passende CSS-Regel). Kleine Modelle
   finden sonst die richtige Datei nicht. In eigenen Projekten gibt es keine Landkarte, dort zeigt `umriss.js` einmal, was da ist.
2. `agent.js` fragt über `wechsler.js` ein Modell und führt dessen Aufrufe aus (`werkzeuge.js`: suchen, lesen, ändern, ansehen,
   Befehl). Kleine Modelle bekommen eine kürzere Anweisung und weniger Werkzeuge.
3. Jede Änderung geht durch `aendern.js` (findet die Stelle auch bei ungenauem Zitat), `schutz.js`, `sicherung.js` und
   `pruefen.js`. Geht dabei etwas kaputt, erfährt es das Modell sofort und bessert nach.
4. Sagt das Modell „fertig“, sieht `nachsehen.js` nach: Start des Shops, die Seite am Handy, die passenden Prüfungen aus `test/`.
   Scheitert etwas, läuft dieselbe Prüfung mit dem alten Stand noch einmal (`ohne-zugang.js` legt ihn dem Prozess unter, auf der
   Festplatte ändert sich nichts). Nur was dort noch ging, bekommt das Modell zum Richten, höchstens zweimal, auf dem Laptop einmal.
   Gemessen wird in `app/ansicht.js`; dort probiert `probiere` auch die Lösung aus, die das Modell dann nur noch einträgt.
5. Fällt ein Modell aus, macht das nächste mit demselben Verlauf weiter.

Läuft die App, benutzt VS Code deren Modelle und Schlüssel (`fern.js`); ist sie zu, startet die Erweiterung sie unsichtbar.
Ohne App verwaltet die Erweiterung eigene Schlüssel.

Im **Chat, den VS Code selbst mitbringt**, antworten dieselben Modelle (`vscode/sprachmodelle.js`). Er verlangt eine Anmeldung bei
GitHub, bis zwei Dinge stimmen; „Chat mit diesen Modellen öffnen“ auf der Seite „Modelle“ erledigt beide. Dort arbeiten die Werkzeuge
von VS Code, nicht die der Werkstatt: Nur Zugangsdaten werden auch da unkenntlich, vor Kasse und Preisen fragt er nicht eigens. Zum
Ausprobieren ohne Windows das `.deb` von `packages.microsoft.com/repos/code` auspacken und mit `xvfb-run` starten.

| Pfad | Zweck |
|---|---|
| `kern/schutz.js`, `kern/ohne-zugang.js` | was gesperrt ist, was gefragt werden muss, Umgebung für Befehle ohne Zugangsdaten |
| `kern/wissen.js` | die Anweisung an das Modell, Landkarte des Shops, Produktliste |
| `kern/anbieter/` | Übersetzer für Google und für alles mit OpenAI-Anschluss; `rettung.js` liest verunglückte Aufrufe |
| `kern/katalog.js`, `kern/wechsler.js` | Anbieter und Modelle mit Punkten; wer ist dran, Verbrauch, Pausen, Wechsel |
| `kern/lokal.js` | Modelle auf dem Laptop: laden, prüfen, starten, wieder schließen (llama.cpp) |
| `kern/vorlagen.js`, `kern/fakten.js` | die Karten; gleicht jede Angabe im Text mit `products.json` ab |
| `kern/sicherung.js`, `kern/git.js` | alten Stand je Auftrag merken und zurücknehmen; speichern, hochladen, neuesten Stand holen (nachgesehen wird höchstens alle zehn Minuten, ohne etwas zu laden) |
| `kern/ort.js` | wo ein Projekt liegt: geschützte Ordner erkennen, das Projekt umziehen, ein neues anlegen |
| `kern/nachsehen.js` | nach der Änderung selbst nachsehen: Start, Handy, Prüfungen, jeweils gegen den alten Stand |
| `kern/vorschau.js`, `kern/stellen.js` | Server des Shops ohne Zugangsdaten starten, angetippte Stelle in Dateien finden |
| `kern/hinweise.js`, `kern/seiten.js` | vor dem ersten Modell selbst nachsehen, wo etwas steht; „auf der Versandseite“ wird zu Datei, Zeile und Überschrift |
| `kern/umriss.js` | eigene Projekte: dem Modell einmal zeigen, was im Ordner ist, kleine Projekte ganz, größere als Verzeichnis mit Zeilen; welche Funktion alles neu zeichnet; Bauplan für neue Knöpfe und Felder |
| `kern/aendern.js` | die gemeinte Stelle treffen, auch mit ungenauem Zitat oder Zeilennummern von vorhin; Code ins Skript, CSS in den Stil |
| `kern/ohne-wirkung.js` | Knöpfe finden, auf die kein Code hört, Code, dessen Knopf weg ist, Namen, deren Zeile verschwunden ist, und Code, der als Text auf der Seite steht |
| `kern/schnittstelle.js` | Anschluss für andere Programme und für VS Code |
| `app/` | Fenster, Schlüssel über Windows verschlüsseln, Bilder der Seiten, Einbau in VS Code |
| `oberflaeche/` | Preact, eine Oberfläche für App und VS Code; Aussehen nach `DESIGN.md` in `stil.css` |
| `vscode/` | Erweiterung: Seitenleiste, Rechtsklick, Glühbirne, Modelle für den Chat von VS Code |

## Etwas dazutun

- **Neuer Anbieter:** Eintrag in `ANBIETER` (`kern/katalog.js`) mit Adresse, Seite für den Schlüssel, Grenzen und `liestMit`, wenn er mit
  den Eingaben lernt. Mit OpenAI-Anschluss reicht das.
- **Neues Modell zu weit hinten?** Muster mit Punkten in `PUNKTE` (`kern/katalog.js`) dazuschreiben.
- **Neues Laptop-Modell:** Eintrag in `MODELLE` (`kern/lokal.js`) mit Adresse, Größe und Prüfsumme der GGUF-Datei.
- **Neue Karte:** Eintrag in `kern/vorlagen.js`, Symbol in `oberflaeche/symbole.jsx`.
- **Datei im Shop umbenannt oder dazugekommen:** Landkarte `KARTE` in `kern/wissen.js` anpassen, der Test nennt fehlende Dateien. Heißt
  eine Seite im Gespräch anders als ihre Datei („Warenkorb“, `cart.html`), auch `ANDERS` in `kern/seiten.js`.
- **Neuer heikler Bereich im Shop:** `kern/schutz.js`, dann fragt die Werkstatt vor jeder Änderung daran.
