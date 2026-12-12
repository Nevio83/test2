# Rebrand „Packzettel“: Umbauplan (Phase 3)

> Ablauf nach Superpowers `writing-plans`, der Maios-Skill `grossumbau` fehlt auf diesem Rechner.
> Ausführung in einer Sitzung, eine Aufgabe nach der anderen, Prüfung und Commit nach jeder.

**Ziel:** Alle Kundenseiten, die Mails und der Beleg tragen die Marke aus [`DESIGN.md`](../../../DESIGN.md).
Funktionen, Adressen, Preise und Rechtstexte bleiben gleich.

**Aufbau:** `marke.css` hält alle Werte (`--m-*`) und gemeinsamen Bausteine (`m-*`). Jede Seitengruppe hat danach
genau eine eigene Stildatei. Kopf und Fuß stehen als statisches HTML in jeder Seite, geschrieben von einem lokalen
Werkzeug (`.claude/rebrand-werkzeug/`, nicht im Repo, nichts davon läuft im Betrieb).

**Technik:** Vanilla HTML/CSS/JS, kein neues Paket, kein Build-Schritt. Chivo und Chivo Mono liegen schon in
`/schriften/`, Symbole sind Bootstrap Icons 1.11.3.

**Vorlage:** `DESIGN.md`; die Entwürfe liegen lokal in `design-entwuerfe/packzettel/`.

## Feste Grenzen

- Branch `rebrand`, nie `main`, nie pushen. `git add` nur mit einzelnen Pfaden, Commit-Text aus einer Datei.
- Unverändert: Funktionen, URLs, Slugs, `data-product-id`, Bildpfade, Kasse, Stripe, CJ, Preise, Rechtstexte,
  „Endpreis, keine MwSt.“.
- Keine Streichpreise, Countdowns, Bestseller-Labels, Besucherzähler, erfundenen Bewertungen, Bestände oder
  Kundenzahlen. Aussagen zu Produkten nur aus `products.json`.
- Kein Eingriff in `server.js`, `static-guard.js`, CSP, Datenbank und Tests. Nichts löschen, Altlasten nur auflisten.
- HTML bleibt UTF-8 ohne BOM. Nach jeder Aufgabe `npm run lint`, `npm test`, nach Seitenänderungen `npm run seo`.

## Worauf die Prüfung achtet

- **Lieferzeit:** Eine Produktseite nennt nur ihre eigene Spanne (`rechtstexte-kasse`), das Hinweisband dort also keine.
- **Warenkorb-Bestand im Browser:** Alte Einträge in `localStorage` (ohne `slug`, Bundles, entfernte IDs) müssen
  weiter angezeigt werden; 57 und 66 sind gesperrt.
- **Währung:** `cart.js` rechnet in andere Währungen um. Das deutsche Preisformat darf nur die Anzeige ändern,
  nicht die Beträge. `produkt-premium.js` liest den Bundle-Preis aus dem Text zurück.
- **Lange Namen** bei 320 px und 200 % Zoom, Produkte mit einer und mit vielen Farben.
- **CSP:** keine `onclick`-Attribute mit eingesetzten Werten, keine eingehängten Stile mit `${…}`.

## Haken, die bleiben

| Seite | Haken |
|---|---|
| Produkt | `data-product-id`, `<div class="pp-buybox">` mit `#colorSelection`, `#pp-qty`, `#cartBtn`, `.pp-delivery`, `.pp-trust-row`; `.pp-price-hint` einzeilig; ein `.main-product-image`; `.pp-bc-link` mit Kategorie-Schlüssel; `#bundle-section`; vier `.pp-similar-img` mit `?w=`; `#pp-sticky`, `#pp-toast`, `.pp-cart-badge`, `.pp-nav` |
| Startseite | alle IDs aus `home.js`, `var CAT_META`, Stilblock mit den zwei Handy-Regeln, Sprungmarken `deal`, `bestseller`, `sortiment`, `ablauf`, `fragen`, `newsletter`, `inhalt` |
| Alle | genau ein `<footer>`, Bootstrap Icons einmal aus `/schriften/`, `konsole-daempfer.js` dort, wo es heute steht |

## Aufgaben

### a. Werte und gemeinsame Bausteine
- [ ] `marke.css`: Grundlagen, Kopf, Knöpfe, Felder, Karte, Paketschein, Fragen, Leerhinweis, Toast, Fuß,
      Cookie-Banner, Newsletter, Kontakt- und Widerrufsknopf, reduzierte Bewegung.
- [ ] `seiten-zusatz.js`, `widerruf-button.js`: Aussehen aus `marke.css` statt aus `cssText`; Warenkorb-Zahl im Kopf.
- [ ] Prüfen: Lint, Tests. Commit „Rebrand a“.

### b. Startseite
- [ ] `index.html`: Hinweisband, Kopf mit Suche und Menü, Titelbereich mit Paketschein (`#deal`), Fakten, Regale,
      Schaufenster, Auswahl, Sortiment mit Filter, Ablauf, Fragen, Newsletter, Verlauf, Fuß, Handy-Leiste.
- [ ] `home.js`: nur Vorlagen und Bildauswahl (weiße Fotos), keine Logik. `startseite.css` neu.
- [ ] Prüfen: Suche, Filter, Sortierung, Schnellansicht, Schublade, Merkzettel, Menü per Tastatur; 320/390/768/1440 px.
      Commit „Rebrand b“.

### c. Produktseiten
- [ ] Vorlage `produkte/kabelloses-ladepad.html` von Hand, dann Skript über alle 61. Jeder Ersetzungsschritt muss auf
      jeder Seite genauso oft treffen wie in der Vorlage, sonst bricht es ab und schreibt nichts.
- [ ] `produkt-premium.css` neu, `produkt-premium.js` nur Preisformat samt Rücklesen; eingehängte Stile in
      `color-image-selection.js`, `bundle-images-final.js`, `product-availability.js`, `product-reviews.js`,
      `product-video.js`, `product-gallery-complete.js` auf die Variablen.
- [ ] Prüfen an 65 (eine Variante), 96 (vier Farben), 57 (nicht lieferbar). `npm run seo`. Commit „Rebrand c“.

### d. Übrige Seiten
- [ ] d1 Warenkorb (`cart.html`, `cart.js`; Zehn-Minuten-Uhr entfällt), Merkzettel, Gutscheine, Bestätigung,
      Sendungsverfolgung, 404. Commit „Rebrand d1“.
- [ ] d2 alle `infos/`: Hülle und Klassen, kein Wort der Rechtstexte. Commit „Rebrand d2“.

### e. Favicon, Manifest, Teilen-Bild
- [ ] `images/favicon.svg`, PNG-Größen daraus mit `sharp` (schon im Projekt), `site.webmanifest`, `theme-color`,
      Bild fürs Teilen (1200 × 630). Commit „Rebrand e“.

### f. Mails und Beleg
- [ ] `resend-service.js`, `receipt-generator.js`: nur Farben, Schrift, Abstände. Pflichtangaben per Textvergleich
      vorher/nachher gleich. Commit „Rebrand f“.

### g. Admin
- Nicht angefasst, nur im Bericht.

### h. Altlasten
- [ ] Liste nicht mehr eingebundener Dateien und toten Codes. Nichts löschen.

### Abschluss
- [ ] Klicktest gegen localhost, Kontrast, Fokus, Überlauf, `web-design-guidelines`, `unslop`, Vorher/Nachher.
- [ ] `node seo-strukturdaten.js --pruefen`, Lint, alle Tests.
- [ ] `CLAUDE.md` §0, `CLAUDE-DESIGN.md`, `SKILLS-MAIOS.md`, `notizen/Entscheidungen.md`. Commit „Rebrand Doku“.

## Betroffene Tests

Geplante Teständerungen: keine. `startseite-stile` verlangt zwei Regeln aus dem alten Karussell; das Karussell bleibt,
also bleiben auch die Regeln. Muss doch ein Test angepasst werden, kommt er in den Bericht statt in den Commit.
