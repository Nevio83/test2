# CLAUDE.md

Leitfaden für Claude Code / Claude Designer beim Arbeiten in diesem Repository (Maios Shop).
Sprache im Repo: Deutsch (Code-Kommentare, UI, Logs). Antworten und Commits auf Deutsch halten.

> **Drei Doku-Dateien:** `CLAUDE.md` (dieser Guide: Architektur, Stand, Setup) ·
> `CLAUDE-CODE.md` (Backlog: Sicherheit, Bugs, Aufräumen, Ausbau, Git) ·
> `CLAUDE-DESIGN.md` (UI/UX, Design-System, Accessibility, SEO).
> Wissensablage: der Maios-Ordner ist ein **Obsidian-Vault** (Einstieg `notizen/Start.md`, siehe §10).

---

## 0. Aktueller Stand (2026-11-08)

### Neu seit November 2026 (zuerst lesen)
- **Sortiment seit 24.12.2026: 64 Produkte, alle aus dem deutschen CJ-Lager** (Feld `lager: "DE"` in
  `products.json`, dazu `cjPid`): IDs 52–66, 68–71 und 76–120, davon 15 gesperrt (unten). Live sind es 61, ohne 118–120. Versand DE → DE kostenlos, 3–8 Werktage.
  **Alle 41 China-Produkte sind raus** (IDs 10–27, 29, 31–33, 35–38, 40–45, 47, 48, 50, 51, 67, 72–75,
  darunter die 10 `ALI`-Produkte). Ihre Adressen leiten per 301 auf den Ersatz oder ein verwandtes Produkt
  (`ENTFERNTE_PRODUKTE`/`ENTFERNTE_IDS` in `server.js`, Liste auch für 28, 34, 39, 46). **Entfernte IDs nicht
  neu vergeben.** Seit IDs ab 100 gibt es, haben die Bot-Ordner/Dateinamen eine dreistellige Nummer
  (`bot/tiktok-video-sync.js`, Muster `\d{2,}`). Die Prüfkette des Bots misst weiter an den echten
  Untertiteln des alten Wasserspenders: eingefroren in `bot/test-daten/produkt-10-wasserspender.json`.
  **Lieferland seit 24.12.2026: nur Deutschland**, versandkostenfrei (vorher auch FR, IT, ES, IE; dorthin
  kostet der CJ-Versand extra oder geht gar nicht). `LIEFERLAENDER` in `shipping-calculator.js`, AGB §3/§5,
  Versandseite, Kontakt-FAQ und Warenkorb sind angepasst; `test/rechtstexte-kasse.test.js` hält sie gleich.
- **Preise: ca. 40 % Gewinn auf die Gesamtkosten** (Einkauf × 0,92 €/$, 19 % Einfuhr-USt bzw.
  MwSt., Versand, Klarna 2,99 % + 0,35 €). Formel und alle Zahlen: `excel/Maios Preisanalyse
  2026-06.xlsx` (nicht im Repo) und `excel/Maios Produkte.csv`. Seit 23.12.2026 mit
  MwSt.: Preis-Hinweis „Endpreis inkl. MwSt.", Endpreise unverändert (die Formel rechnet noch ohne abzuführende MwSt.)
- **Keine Rabatt-Anzeigen mehr:** keine Streichpreise, kein Flash-Sale/Countdown, kein
  Mengenrabatt, keine Besucherzähler, kein „Bestseller", „Passt gut dazu" statt „Häufig zusammen
  gekauft". Gutscheine: WELCOME25 und BUNDLE30 aus, WILLKOMMEN10 aktiv. Zahlarten nur **Karte +
  Klarna** (kein PayPal; AGB/Datenschutz seit 18.11. angepasst).
- **Bestellung ab Lager DE:** `cj-bestellung.js` teilt einen Warenkorb nach Lager auf
  (`nachLager`) und schickt je Lager eine eigene CJ-Bestellung (`MAIOS-…-DE` / `-CN`), ab EU-Lager
  ohne IOSS. **Am 08.11.2026 mit einer echten Bestellung bei CJ geprüft** (angenommen, DPD DE to
  DE, danach gelöscht). Bestand und Preis gleichen `cj-stock-sync.js` / `cj-price-sync.js` über
  die CJ-Links in der CSV ab, bei DE-Produkten zählt nur der DE-Bestand.
- **Neues Produkt anlegen (Ablauf):** `node cj-bestseller.js` (Kandidaten im DE-Lager suchen) →
  `node cj-neue-produkte.js` (Daten + Bilder nach `Claude outputs/neue-produkte/<pid>/`) →
  Seite aus `produkte/kabelloses-ladepad.html` als Vorlage, Galerie über `window.product.galerie`
  (keine Einträge mehr in `product-gallery-complete.js` nötig) → `npm run seo` → CSV-Zeile mit
  CJ-Link, `matching.einkaufspreise` in der Marketing-Config, Eintrag in
  `bot/tiktok-quellen.json` (sonst wird der Bot-Test rot) → Seitenzahl in den Tests anpassen.
  Prüfen: `npm run preischeck` fragt jedes CJ-Produkt live ab.
  **Runde 2 (18.11.2026):** IDs 67–75 dazu (5 aus China, 4 aus DE), eingebaut mit
  `Claude outputs/neue-produkte/einbauen-runde2.js` + `spec-runde2.json` (Kopie von `einbauen.js`, setzt
  `lager` nur bei DE-Ware und kennt die Kategorie Beleuchtung).
  **Runde 3 (25.11.2026):** 42 Produkte (IDs 76–117) aus dem DE-Lager, Daten von den CJ-Produktseiten
  (`window.productDetailData`), Bilder direkt vom CJ-CDN, gebaut mit einem Generator auf Basis von
  `produkte/kabelloses-ladepad.html`.
  **Runde 4 (24.12.2026, nur im neuen Look):** Ersatz für Produkte, die CJ entfernt hat: 118 Monitorständer (für 66),
  119 Bürstenaufsätze (für 52), 120 Zuckerwattemaschine (für 94). Auf den Fotos steht die Marke vidaXL. Beim Monitorständer zeigt CJ
  nur Fotos der 60-cm-Größe, verkauft wird die mit 80 bis 120 cm; das steht auch im Text. Führt CJ mehr Varianten als der Shop
  (118: sechs, 119: drei), zählen `cj-stock-sync.js` und `cj-price-sync.js` nur unsere (`verkaufteSkus`).
- **CJ-API nur vom eigenen PC:** Die Zugangsdaten liegen in der lokalen `.env`; Skripte, die CJ
  fragen, laufen im VS-Code-Terminal. Seit 08.12.2026 holt der Shop den CJ-Token über den API-Schlüssel
  (`{"apiKey": …}`), E-Mail + Passwort nur als Rückfall.
- **Nicht lieferbar (Stand 25.12.):** 13 Produkte hat CJ aus dem Sortiment genommen („Product removed“): 52, 53, 55, 64, 66, 70, 79, 82, 89,
  94, 102, 104, 109. Dazu 54 und 88: bei CJ je nur noch 1 Stück und kein Versandweg mehr. Seit 25.12. vorerst auch 87, 98, 100 und 111,
  freigeben nur mit Nevios Ja. Alle stehen in `products.json` auf
  `inStock: false` – das sperrt auch die Kasse (`dateiGesperrteIds` in `server.js`), zusätzlich zum CJ-Abgleich aus der Datenbank.
  95 Lupenleuchte gibt es nur noch in Weiß, Schwarz ist im deutschen Lager leer. 57 Schallzahnbürste gibt es bei CJ wieder, seit 24.12. mit Nevios Ja freigegeben (auch live). **98 Elektrorasierer und 111
  Poliermaschine** waren auch entfernt; seit 24.12. kommen dieselben Geräte von einem anderen CJ-Lieferanten (neue `cjPid`/`sku`/Preise,
  auch in der CSV und in `matching.einkaufspreise`). Die festen Karten „Mehr aus …“ tauschen gesperrte Produkte beim Laden gegen
  lieferbare derselben Kategorie (`kartenAuswahl` in `produkte/produkt-premium.js`). **Der Abgleich merkt nicht, wenn CJ ein Produkt ganz entfernt**, das zeigt nur die CJ-Seite
  `/product/-p-<cjPid>.html` (404). **Produkt sperren:** `inStock: false` setzen, `npm run seo`, aus `passtDazu` anderer Produkte und der
  Produktwand (`index.html`) nehmen; die Tests melden, was fehlt.
- **Offene Punkte:** Registrierungen für Elektrogeräte und Batterien (ElektroG/stiftung ear, BattDG) und
  Verpackung (LUCID) prüfen, bevor die neuen Elektro-Produkte in größerer Zahl verkauft werden.
- **Rebrand „Packzettel“ (Branch `rebrand`, fertig seit 23.12.2026, nicht auf `main`, nicht live):** Alle Kundenseiten,
  Mails und Beleg tragen einen gemeinsamen hellen Look: Packpapier, Tinte, ein Signalorange nur zum Kaufen, Schriften Chivo
  und Chivo Mono. **Maßgeblich ist `DESIGN.md`** (Werte, Bausteine, Regeln, Verbote), umgesetzt in `marke.css` (`--m-*`,
  `m-*`), das jede Kundenseite lädt. Dazu je Seitengruppe eine Datei: `startseite.css`, `produkte/produkt-premium.css`,
  `infos/info.css`, `gutscheine.css`, `success.css`; Mails und Beleg nehmen `mail-look.js`. Cookie-Banner und
  Newsletter-Popup laden weiter ihre eigene CSS-Datei, das Aussehen überschreibt `marke.css` (`html .maios-cc-*`,
  `html .mn-*`), auch deren alte `:hover`-Farben, die am Handy nach dem Antippen hängen blieben. Tastaturfokus: `html` hat
  oben und unten 80 px `scroll-padding`, damit nichts hinter Kopf oder festen Leisten hält. Funktionen, Adressen, Preise,
  Kasse und Rechtstexte sind unverändert. Die drei Startseiten-Designs vom 04.12. (`design-*.css`, `?design=`) sind
  abgelöst. Was jetzt überflüssig ist, steht in `notizen/Rebrand-Altlasten.md`; gelöscht wurde nichts. Bewusst alt
  geblieben: Admin-Seiten und die Seiten, die `server.js` selbst baut. Prüfwerkzeug und Entwürfe liegen nur lokal
  (`.claude/rebrand-werkzeug/`, `design-entwuerfe/`).
  **Seit 23.12.2026 abends:** Das Sortiment der Startseite kommt in Schritten (12/16 Karten, dann je 24, `renderAllGrid` in
  `home.js`), Suche und Regal stehen in der Adresse (`/?suche=…`, `/?category=…`). **Neue Kundenseite:** im Kopf Schrift-Preload und,
  wenn sie auf Produkte verlinkt, die `speculationrules`-Zeile übernehmen; zeigt sie
  Produktkarten, auch das Preload von `/products.json` (mit `crossorigin`, sonst lädt die Liste zweimal). **Neues Symbol (`bi-…`):** in
  `schriften/bootstrap-icons/fonts/shop-symbole.woff2` aufnehmen (`schriften/README.md`), der Test meldet fehlende.
  **Seit 24.12.2026 (Bestellung und Rechtstexte, von Nevio freigegeben):** Der Webhook schickt Bestellbestätigung (mit AGB und
  Widerrufsbelehrung im Text) und „Neue Bestellung“. Der Kaufknopf heißt „Zahlungspflichtig bestellen“, derselbe Wortlaut steht in
  AGB § 2, der Betrag direkt darüber. Der EU-Hinweis zur Gewährleistung (`images/eu-gewaehrleistung-de.jpg`, **amtliche Datei, nie
  verändern**) steht offen im Warenkorb, auf `infos/gewaehrleistung.html` und in der Bestellbestätigung. AGB, Widerruf und
  Datenschutz (Abschnitte 8, 11, 12) sind ein **Entwurf, den Nevio noch rechtlich prüfen lässt**. **Neues Formular mit E-Mail-Adresse:** in Datenschutz, Auskunft und Löschung aufnehmen, der Test meldet es.

- **Live:** **https://maiosshop.com** (Custom-Domain auf Render, `www` leitet auf Apex) +
  Fallback `https://maios-shop.onrender.com`. Free-Plan (schläft nach 15 Min → erster Aufruf
  ~50 s, aber per Keep-Alive-Cron gemildert — siehe unten). Repo `Nevio83/test2`, nur Branch
  `main`.
- **🔴 Kein Auto-Deploy mehr.** `render.yaml` hat seit dem 03.08. `autoDeploy: false`. Ausgerollt
  wird **nur über den Prüflauf** (`.github/workflows/pruefung.yml`): Lint → Tests → Prüfung auf
  Ereignisbehandler mit eingesetzten Werten → **Startprüfung** (Server hochfahren, `/health`
  abfragen, beenden) → erst dann der Deploy-Hook. Ist ein Schritt rot, bleibt der alte Stand live.
  Von Hand: Render-Dashboard → „Manual Deploy". **682 automatische Prüfungen** im Prüflauf via
  `npm test` — 287 Shop und 357 Bot (`test/lauf.js` sammelt `bot/*.test.js` mit ein, also **nicht
  addieren**: genau das ist einmal passiert), dazu **362 Marketing** via
  `py -m pytest Marketing/tests`, die **nur lokal** laufen (Stand 21.10.).
- **Sicherheitsschicht** (alles seit Ende Juli, Details in §3): Datei-Freigabe
  (`static-guard.js`), Content-Security-Policy ohne `'unsafe-inline'` für Skripte
  (`csp-policy.js` + `csp-inline.js`), HSTS (`hsts-policy.js`), CSRF-Herkunftsprüfung,
  Rate-Limiting, Brute-Force-Schutz am Admin-Login, Audit-Log, Absturzschutz.
- **Marketing-Automat** (`Marketing/`, seit 17.08. auf `main`): Trend → Produkt → Briefing →
  Rechtsprüfung → Video → Warteschlange → Veröffentlichung → Kennzahlen → Umsatzzuordnung →
  Lernen. Zustand in **17 `mkt_*`-Tabellen** derselben Neon-Datenbank, Takt von außen
  (`.github/workflows/marketing.yml`, alle 30 Min). **Der Trockenlauf ist der Standard** und
  lässt sich nur von Hand abschalten (`MARKETING_DRY_RUN`) — es geht nichts nach draußen.
  Drei unabhängige Notaus: ENV `MARKETING_ENABLED=false`, Datei `Marketing/STOP`, Kennzeichen in
  `mkt_jobs`. Was einen Browser oder eine Grafikkarte braucht (`requires_local`), läuft nur über
  `npm run marketing:local` auf dem eigenen PC — **der TikTok-Upload gehört dazu.**
- **TikTok-Rohmaterial-Bot** (`bot/`, seit 27.08.): sucht fremdes TikTok-Material zu den eigenen
  Produkten, prüft jede Adresse gegen alle 40 und lädt nur über der Trefferschwelle. Alles bleibt
  auf `rechte_geprueft: false` — das ist Recherche, kein Sendematerial. **Seit 02.10. schaut er
  ins Bild** (`Marketing/pipelines/video/bild.py`, vier ONNX-Modelle, 157 MB, kein neues Paket):
  Ähnlichkeit zu den Produktfotos, „ist überhaupt ein Gerät dieser Art zu sehen", Gesichter,
  Einblendungen — als **Hinweise im Kontaktbogen, nichts sortiert von selbst aus** (Abstand an
  der Schwelle 0,622/0,636, Einzelwerte schwanken um bis zu 0,04). Ein sicher erkanntes Gesicht
  verlangt in der Rechteakte einen eigenen Beleg.
- **Margen im Marketing** (seit 07.09.): `matching.einkaufspreise` in
  `Marketing/config/marketing.config.json` hat **27 von 40 Produkten** mit Einkauf und Versand,
  der Automat rechnet damit echte Margen (35–46 %). ⚠️ Der **Versand ist größtenteils geschätzt**
  — bei doppeltem Versand fiele *jedes* Produkt unter die Mindestmarge. Siehe `CLAUDE-CODE.md` §2.
- **Datenbank:** **Neon-Postgres** (dauerhaft, kostenlos) via `DATABASE_URL`. SQLite ist Geschichte.
- **Hosting:** Netlify ist komplett raus (Domain auf Render, Repo entkoppelt, `netlify/`-Ordner
  **gelöscht**). **Render = einzige Quelle der Wahrheit.**
- **SEO-URLs:** Produktseiten haben **sprechende Slug-URLs** (`/produkte/<slug>.html`, z.B.
  `elektrischer-wasserspender-fuer-schreibtisch.html`). `products.json` hat ein Feld `slug`;
  `server.js` leitet alte ID-URLs (`/produkte/produkt-NN.html`) per **301** auf den Slug um.
  Produkt-ID steht zur Laufzeit in `<body data-product-id="NN">` (siehe §4).
- **Strukturdaten für Google** (`seo-strukturdaten.js`, `npm run seo`): Die Produktseiten weisen
  jetzt **kostenlosen Versand, Lieferzeit, 30 Tage Rückgabe, Neuware und Preisgültigkeit** aus —
  vorher nur Name/Bild/Preis. Alle Angaben kommen aus echten Quellen, nichts ist eingetippt.
  **Kanonische Adresse** auf allen 54 indexierbaren Seiten, **`noindex`** auf Warenkorb, Merkzettel,
  Bestellbestätigung, Sendungsverfolgung und Auskunftsformular. Sitemap, Canonical und Noindex
  hängen an **einer** Liste (`FESTE_SEITEN`). Sterne kommen zur Laufzeit aus der Datenbank
  (`product-reviews.js`) — **es stehen keine erfundenen Bewertungen im Markup**. Das galt bis
  zum 25.09. nur für die Strukturdaten: sichtbar trugen alle 40 Produktseiten eingetippte
  Bewertungen („Markus T. — Verifiziert", „4.9 · 61 Bewertungen"), „201x bestellt" und „Nur noch
  9 Stück — 79% verkauft"; die Startseite rechnete Sterne, „heute gekauft" und Bestand aus der
  Produkt-ID aus und zeigte erfundene Kundenstimmen und „2.400+ Kunden". Alles entfernt, dazu die
  **Telefonnummer an der Kasse** (`phone_number_collection` aus, CJ braucht sie nicht).
  Wächter: `test/keine-erfundenen-angaben.test.js`.
- **Cookie-Consent (DSGVO):** Eigener Banner `cookie-consent.js/.css` (kein Drittanbieter),
  Zwei-Stufen-Einwilligung (Alle / Nur notwendige), `window.MaiosConsent`-API, 12-Monats-TTL.
- **Aufrufe-/Besucher-Tracking** (consent-gated): `page_views` + `user_consent_events`,
  `POST /api/track/view|duration|consent`, Client `view-tracker.js`; Besucher-Insights
  (Gerät/Browser/OS, Einstiegsseiten, Verweildauer, Wiederkehrer) im Dashboard `orders.html`.
  Die Kacheln „Aufrufe"/„Eindeutige Besucher" folgen dem Zeitraum-Filter (`/api/views/totals`).
  Zeitraum-Filter (`orders.html` + `produkt-analyse.html`): **Heute** / 7 Tage / Letzter Monat /
  1 Jahr / Gesamt (`range=today|7d|30d|12m|all`); `markt-insights.html` nutzt `data-days`
  (Heute=`1`/7/30/365). „Heute" = Tagesraster ab `CURRENT_DATE` (`resolveSeries`/`analysisRangeFilter`).
- **Marktforschungs-Dashboard** (aggregiert, DSGVO-konform): `a29715347575/markt-insights.html`
  zeigt Conversion-Funnel (inkl. Warenkorbabbruch- + Gesamt-Conversion), Top-/Null-Treffer-
  Suchbegriffe, Referrer/Kanäle, Regionen (Land + PLZ-Leitregion), Geräte-Conversion, Zeit-/
  Tagesmuster, Ein-/Ausstiegsseiten. Net-New: anonymes **Suchbegriff-Tracking** (`search_events`,
  `POST /api/track/search`, Hook in `app.js`-Suche) + `orders.device` (Gerät an der Bestellung,
  reine Metadaten). Endpoints unter `/a29715347575/api/insights/*`. Keine Personen-Profile.
- **Keep-Alive** gegen Free-Plan-Sleep: `GET /health` + GitHub-Actions-Workflow
  `.github/workflows/keep-alive.yml` (jeder Lauf pingt ~13 Min alle 60 s, gratis da Repo
  öffentlich). GitHub-Cron ist „best effort" → **keine 100%-Garantie**; für „nie wieder
  Cold-Start" zusätzlich externer Pinger (cron-job.org, gratis) oder Render Starter-Plan.
- **Betreiber seit 23.12.2026: Maios Shop Michelhans GbR** (Gesellschafter Noah und Nevio Michelhans), vorher
  Einzelunternehmen. Steht in Impressum, AGB, Datenschutz, Cookies, Widerruf, Mail-Fuß und Beleg
  (Wächter: `test/firmendaten-gbr.test.js`). Rechnungen vor dem 23.12. behalten den alten Aussteller.
- **Belege rechtskonform:** 19 % MwSt. enthalten und ausgewiesen (`mwst.js`, auch auf der Stripe-Rechnung; vor dem 23.12.2026 §19 UStG),
  fortlaufende Rechnungsnummer (`RE-000001`, Postgres-Sequence), echte Firmendaten (ENV),
  **GoBD**-Archiv: Beleg-PDF zusätzlich per Mail an `RECEIPT_ARCHIVE_EMAIL` (Renders FS ist flüchtig).
- **EU-Widerruf:** `infos/widerruf.html` (Online-Formular, Belehrung, Muster-Formular), `POST /api/widerruf`
  (Erfolg nur, wenn die Mail an den Shop rausging; der Kunde bekommt Inhalt, Datum und Uhrzeit bestätigt),
  `widerruf-button.js` (Footer-Button auf allen anderen Seiten).
- **Newsletter (Double-Opt-In, DSGVO/UWG §7):** Anmelde-Popup `newsletter-popup.js/.css`
  (erscheint **nach 6 s** auf der Startseite via einfachem `setTimeout`, Cooldown via localStorage;
  hängt **nicht** an der Cookie-Entscheidung, außer der Banner läge auf dem Anmeldeknopf (Handy, niedrige Laptops): dann
  1,5 s nach der Entscheidung, Test `newsletter-fenster.test.js`). `POST /api/newsletter/subscribe` speichert
  `pending` + schickt Bestätigungsmail (bei Mail-Fehlschlag **502** statt falschem Erfolg);
  `GET /api/newsletter/confirm|unsubscribe?token=` aktivieren/abmelden (gebrandete Statusseite).
  Tabelle `newsletter_subscribers` (Tokens als Einwilligungs-Nachweis). Admin:
  `a29715347575/newsletter.html` (Abonnenten + Kennzahlen, **Mehrfachauswahl + Sammel-Löschen**
  `POST …/subscribers/delete-bulk` bzw. `DELETE …/subscribers/:id`, Werbe-Mail an alle Bestätigten
  via `POST …/api/newsletter/broadcast`, individueller Abmeldelink + `List-Unsubscribe`-Header).
- **E-Mail-Versand (Resend) live:** Domain **`maiosshop.com` in Resend verifiziert** (DKIM/SPF bei
  IONOS), Absender `noreply@maiosshop.com`, `RESEND_API_KEY` im Render-Dashboard. `resend-service.js`
  wertet jetzt das `{ data, error }`-Resultat aus (früher wurden Resend-Fehler verschluckt → stiller
  Fehlschlag). Resend-Konto kann bei Neuanlage kurz „suspended"/in Review sein (Reaktivierungsformular).
- **Stripe-Webhook:** zeigt auf `https://maiosshop.com/stripe-webhook` (Events
  `checkout.session.completed` + `payment_intent.succeeded`).
- **Admin-Dashboard:** `…/a29715347575/orders.html` (+ `produkt-analyse.html`,
  `markt-insights.html`, `newsletter.html`, `retouren.html`, `audit-log.html` und
  **`marketing.html`** — die einzige Stelle, an der ein Mensch sieht, was der Automat tut, und
  der einzige Ort, an dem er ihn anhalten kann). Login via `ADMIN_USER`/`ADMIN_PASSWORD`.
- **Wo anfangen:** offene Aufgaben stehen in `CLAUDE-CODE.md`, Design-Themen in
  `CLAUDE-DESIGN.md`. Großes Repo → erst gezielt suchen (`grep`), Notizen in `notizen/` (§10).

---

## 1. Was ist das hier?

Maios ist ein **deutschsprachiger E-Commerce-/Dropshipping-Shop**. Kunden kaufen über
einen Vanilla-JS-Frontend-Shop, gezahlt wird über **Stripe**, bestellt wird automatisch
beim Lieferanten **CJ Dropshipping**, Belege/Mails laufen über **Resend** + **PDFKit**,
Mehrwährung über **ExchangeRate-API**. Dazu gibt es eine separate **Python-Marketing-
Automatisierung** (`Marketing/`), die TikTok-Creatives generiert.

**Stack:** Node.js + Express (Backend) · Vanilla JS + Bootstrap/Tailwind (Frontend) ·
PostgreSQL/Neon (Bestellungen) · **Render** (Hosting, live) · Python (Marketing-Pipelines).

> ⚠️ Produktion läuft komplett aus `server.js` auf **Render**. Der alte `netlify/`-Pfad wurde
> **entfernt** — `server.js` ist die alleinige Quelle der Wahrheit für Checkout/Zahlung (siehe §4).

---

## 2. Befehle

```bash
npm install                  # Dependencies installieren
npm run dev                  # Dev-Server mit Auto-Reload (nodemon) -> http://localhost:3000
npm start                    # Produktions-Server (node server.js)
npm test                     # Tests (test/lauf.js sammelt alle test/*.test.js ein)
npm run lint                 # ESLint
npm run seo                  # Strukturdaten + kanonische Adressen in die Seiten schreiben
npm run test-cj-api          # CJ Dropshipping API-Integration testen
npm run preischeck           # jedes CJ-Produkt live bei CJ abfragen (Preis, Varianten, Versand)
npm run spot -- neu 11       # Motion-Spot-Gerüst aus products.json, wechselnde Form (--form entdecken|vorkauf|gruende|duell|mischen|raetsel|suche)
npm run spot -- neu 11 --ki  # Texte schreibt FreeLLMAPI (Gratis-Modelle) oder Ollama, mit harter Prüfung; Rest bleibt HIER_
npm run spot -- 11           # Motion-Spot fertig rendern, ohne KI: Prüfung (Preis/Fotos/Platzhalter) → Bild → Musik → Ton → Marketing/videos/geschnitten/
npm run stilmenue            # Stil-Menü der Videos auffrischen (Produktliste + fehlende Vorschau-Clips), ansehen: Marketing/cgi/stilmenue/index.html
npm run spot -- 11 --stills  # nur Standbilder + Übersicht · `npm run spot -- liste` zeigt alle Konfigurationen
node Marketing/cgi/pruefung/text_check.mjs <cfg.json> --seite Marketing/cgi/spot/<vorlage>.html   # Text im Spot prüfen (Sperrzonen, Größe, Lesezeit)
py Marketing/cgi/pruefung/video_check.py <video.mp4> --ohne-musik <..._ohne_musik.mp4>             # fertiges Video technisch prüfen
py Marketing/cgi/pruefung/kontaktbogen.py <video.mp4|ordner> --sperrzonen                          # Kontaktbogen (--handy: 1 Bild/s in 360 px)
node cj-bestseller.js        # Kandidaten für neue Produkte im deutschen CJ-Lager suchen
node cj-neue-produkte.js     # Daten + Bilder ausgewählter Produkte holen
node test-retouren-email.js  # Retouren-/Refund-Mail-Flow testen
node test-cj-api.js          # CJ-Verbindung direkt testen
node get-cj-token.js         # CJ Access-Token holen/erneuern

# ── Marketing-Automat (Python-Kette, Zustand in Postgres) ──────────────
npm run marketing:status     # Zustand einmal anzeigen (Trockenlauf, Notaus, Budget, Fälligkeit)
npm run marketing:once       # genau ein Durchgang
npm run marketing:local      # Dauerläufer für alles mit Browser/GPU (5-Min-Takt)
npm run marketing:vorlage -- problem_loesung --produkt 10   # Schnitt-Entwurf aus einer Vorlage
npm run marketing:pruefen -- fassung-10.json --bauversuch   # Schnittliste gegenlesen, ohne zu rendern
npm run marketing:rendern    # Schnittlisten im Hintergrund rendern (fragt die DB NICHT im Takt)
npm run marketing:rueckschau # beste/schwächste 5 Beiträge je Merkmal — Vorschläge für die Vorlagen, ändert nichts
npm run marketing:antworten -- --produkt 10 [--beitrag 42]   # Antwortbausteine für Kommentare, nur aus echten Quellen
py -m pytest Marketing/tests # 362 Prüfungen der Marketing-Kette (49 davon nur mit Datenbank)
py -m pipelines.orchestrator.run_loop --job render_style_a --once   # aus Marketing/ heraus

# ── TikTok-Rohmaterial (Recherche, lädt nur über der Trefferschwelle) ──
npm run tiktok:status        # Bestand und Grenzen anzeigen
npm run tiktok:probe         # fragt nur die in tiktok-quellen.json EINGETRAGENEN Adressen ab — sucht NICHT, lädt NICHTS
npm run tiktok:vorschau      # sucht + bewertet wie der Planlauf, lädt NICHTS, schreibt nur vorschau.json
npm run tiktok -- --produkt 12 --vorschau   # dasselbe für ein Produkt
npm run tiktok:laden -- --max 2   # erst wenn die Prüfliste plausibel aussieht
npm run tiktok:plan          # Planlauf: 2×/Woche, 5 Produkte rollierend — läuft nur, wenn fällig
npm run tiktok:plan -- --aufgabe  # schtasks-Befehl für die Aufgabenplanung AUSGEBEN (nicht anlegen)
npm run tiktok:bild          # alle Clips ansehen: Produkt, Gesichter, Einblendungen (~8 s je Clip)
node bot/tiktok-video-sync.test.js  # 317 Prüfungen des Bots
# YouTube Shorts ist zweite Quelle ("plattformen" in bot/tiktok-quellen.json) — eine Sperre gilt
# nur für die Plattform, die sperrt. Instagram bewusst nicht (geht nur mit Anmeldung).
```

> ⚠️ **Der Marketing-Code braucht `py`/`python3`, nicht `python`.** Auf diesem Rechner zeigt
> `python` auf eine Installation ohne `psycopg` — die Kette meldet dann „Keine Datenbank" und
> überspringt jeden Ablauf, ohne zu scheitern. `run-local.js` probiert deshalb `py` zuerst.

**Kein Build-Step.** HTML/CSS/JS werden statisch ausgeliefert. Kein Bundler, kein Transpiler
in Produktion (Vite ist zwar in devDependencies, wird aber nicht im Flow benutzt).

**Tests** (`test/*.test.js`, laufen bei jedem Push über `.github/workflows/pruefung.yml`).
Abgedeckt sind bewusst die Stellen, an denen ein Fehler **Geld kostet, Daten preisgibt oder
lautlos wirkt** — jeweils mit einem Test für den real aufgetretenen Fehler:

| Datei | sichert ab | realer Vorfall, der abgedeckt ist |
|---|---|---|
| `smoke.test.js` | Preis-/Mengenprüfung, Versandkosten | manipulierte Preise aus dem Browser |
| `voucher-validator.test.js` | Gutscheine (echtes Geld) | zweite, abweichende Codeliste in einer verwaisten Admin-Seite |
| `static-guard.test.js` | Datei-Freigabe | `server.js`, Gutscheincodes und Lieferantenliste waren am 27.07. öffentlich |
| `csp-inline.test.js` | Fingerabdrücke des Inline-Codes | CRLF-Seiten waren **ohne Fehlermeldung** funktionslos |
| `csp-stile.test.js` | Auslesen der Stylesheets aus JS | Kommentar mitten in einer CSS-Verkettung ließ 40 Seiten zurückfallen |
| `cj-stock-sync.test.js` | Bestandsauswertung | `Number(null) === 0` sperrte 3 Produkte fälschlich als ausverkauft |
| `job-scheduler.test.js` | Fälligkeit zeitgesteuerter Läufe | Neustart setzte den Zeitplan zurück → Wochenlauf lief nie |
| `stripe-webhook-bezahlt.test.js` | der echte Webhook-Handler mit Stripe- und CJ-Attrappen: nur bezahlte Sitzungen, jede Zahlung einmal, Bestellung als `paid` samt Positionen in der Datenbank, Bestellbestätigung und „Neue Bestellung“ gehen genau einmal raus; bei Datenbank-Ausfall laufen Rechnung und CJ weiter und die Bestelldaten kommen per Mail | gespeichert hat nur eine Route, die keine Seite aufruft — echte Käufe fehlten in der Bestellübersicht, ohne Fehlermeldung |
| `rechtstexte-mail.test.js` | die Bestellbestätigung enthält AGB, Widerrufsbelehrung und Muster-Formular vollständig, so wie sie auf den Seiten stehen | Absicherung (12/2026): die Texte müssen in der Bestätigung stehen (§ 312f BGB); fehlt ein Absatz, fällt es im Alltag niemandem auf |
| `gewaehrleistungslabel.test.js` | der EU-Hinweis zur Gewährleistung ist Byte für Byte die amtliche Datei (auch so ausgeliefert, nie als WebP), steht im Warenkorb ohne Klick vor dem Kaufknopf und als Bild in der Bestellbestätigung | Absicherung (12/2026): fehlt er oder rechnet der Server das Bild um, fällt es im Alltag niemandem auf |
| `formular-routen.test.js` | Widerruf, Retoure und Kontakt an den echten Handlern: Erfolg nur bei verschickter Mail, Eingangsbestätigung mit Uhrzeit, Eingaben als Text | Absicherung (12/2026): ein Erfolg ohne verschickte Mail wäre ein verlorener Widerruf |
| `auskunft-loeschung.test.js` | Auskunft, Löschung und Datenschutzerklärung kennen jede Stelle, an der jemand seine E-Mail-Adresse hinterlässt | Absicherung (12/2026): sonst hieße es „Erledigt“, und die Adresse aus einem neuen Formular bliebe gespeichert |
| `admin-bestellungen.test.js` | Bestellansicht im Dashboard: Lieferadresse aus Stripe (`line1`/`postal_code`), Kundeneingaben als Text statt HTML | die Ansicht las `street`/`zip` — Straße und PLZ wären leer geblieben, ohne Fehlermeldung |
| `seo-strukturdaten.test.js` | Angaben, die Google ausliest | Preis/Frist im Markup kann von der Wahrheit abweichen — **sichtbar nirgends**, nur im Suchergebnis |
| `geo-tracker.test.js` | was an Google Analytics geht | die IP wurde mitgeschickt und hob das dort gesetzte `anonymize_ip` auf |
| `bilder-groesse.test.js` | Breitenangaben der Bilder | eine Breite außerhalb der Allowlist wird still ignoriert → Original, sieht aber eingebaut aus |
| `hsts-policy.test.js` | Dauer + Reichweite von HSTS | die einzige Kopfzeile, die sich **nicht zurückrufen** lässt — ein Fehler sperrt Besucher aus |
| `db-backup.test.js` | welche Tabellen die tägliche Sicherung erfasst | Einwilligungs-Nachweise fehlten; ein hartes `ORDER BY id` hätte bei 3 Tabellen ohne `id`-Spalte den ganzen Lauf lautlos abstürzen lassen |
| `kasse-fehlermeldung.test.js` | was der Kunde sieht, wenn die Kasse scheitert | ein Meldungsfenster mit rohem JSON öffnete sich im teuersten Moment des Shops |
| `sprungmarken.test.js` | interne Links auf Sprungmarken | fünf Links zeigten auf eine Sprungmarke, die es seit dem Startseiten-Umbau nicht mehr gibt |
| `startseite-stile.test.js` | Klammer-Balance des Stilblocks der Startseite | eine fehlende `}` löscht lautlos alle Regeln danach — keine Fehlermeldung, keine Konsolenausgabe |
| `styles-css-gueltig.test.js` | Syntax der 219 KB großen `styles.css` | beim Ausmessen kamen **zwei echte, unbemerkte Fehler in der Live-Datei** zutage: eine Regel ohne schließende Klammer und ein nie geschlossener Kommentar |
| `formular-beschriftung.test.js` | Beschriftung der Eingabefelder | wer nicht sieht, hört an einem unbeschrifteten Feld nur „Eingabefeld" — optisch fehlt nichts. Ein `placeholder` zählt bewusst **nicht** als Beschriftung |
| `konsolen-laerm.test.js` | was die Browser-Konsole auf Kundenseiten preisgibt | eine Produktseite schrieb ~30 Meldungen inkl. vollständiger Produktdaten und interner Dateipfade; 47 davon zusätzlich durch einen Kodierungsfehler zerschossen |
| `geraete-abdeckung.test.js` | Ehrlichkeit der Geräte-Kachel im Dashboard | ohne Einwilligung fehlt das Gerät — die Kachel zeigte nur die *bekannten* Besuche und sah wie eine vollständige Verteilung aus (an einem Tag fehlten 56 von 175) |
| `marketing-betrieb.test.js` | Workflow, lokaler Läufer, npm-Skripte des Automaten | ein Workflow, der einen Ablauf nie zuteilt, sieht aus wie „gerade nichts fällig" — **und ein versehentlich abgeschalteter Trockenlauf sieht aus wie Normalbetrieb, bis der erste Beitrag öffentlich steht** |
| `marketing-dashboard.test.js` | die Admin-Seite des Automaten | ein Feld, das nie gefüllt wird, steht dauerhaft auf „Lädt…" und wirkt wie „nichts zu zeigen" — keine Fehlermeldung, kein Protokolleintrag |
| `keine-erfundenen-angaben.test.js` | fest eingetragene Sterne, Bewertungs-, Verkaufs-, Bestands- und Kundenzahlen; Telefonabfrage an der Kasse | alle 40 Produktseiten trugen eingetippte Bewertungen samt „Verifiziert"-Haken und „201x bestellt", die Startseite rechnete Sterne aus der Produkt-ID — sieht aus wie echt, keine Fehlermeldung, rechtlich irreführend (UWG Anhang Nr. 23b/23c). Seit 12/2026 auch: neben den Bewertungen steht, dass der Kauf nicht geprüft wird |
| `kaufbereich.test.js` | Farbwahl, Menge, Warenkorb-Knopf, Lieferzeit und Vertrauenszeile stehen in der rechten Spalte (`pp-buybox`); jedes `<div>` wird geschlossen | beim Entfernen des Countdowns blieb auf allen Produktseiten ein `</div>` zu viel stehen — am Computer rutschte der ganze Kaufbereich unter die Galerie, ohne Fehlermeldung |
| `suche.test.js` | Suchtreffer (Stichwörter, Tippfehler, Umlaute), Suchfeld auf jeder Kundenseite, `passtDazu` je Produkt | „putzen“, „bad“ und „camping“ meldeten „Keine Treffer“, obwohl es passende Produkte gab |
| `stoebern.test.js` | die Felder `anlaesse`, `geschenk`, `imVideo`; Budget und Lieferbarkeit im Geschenkefinder; Obergrenze im Vergleich; Abstand der `punkte` auf dem Foto | ein Tippfehler im Feld lässt ein Produkt still von der Seite verschwinden, ohne Fehlermeldung |
| `produktliste-einmal.test.js` | dass eine Produktseite `products.json` **einmal** lädt (gemeinsames Versprechen `window.__maiosProdukte`) | sechs Skripte holten die Liste je selbst, teils mit `?v=Date.now()` — 5–8 Abrufe à 48 KB je Seitenaufruf, und der Zeitstempel hebelte das ETag aus (nie 304) |
| `galerie-wischen.test.js` | Wischen in der Produktgalerie, Hauptbild bleibt dasselbe Element | `touchend` rief `this.handleSwipe()` — die Methode gab es nicht, auf dem Handy ein TypeError bei **jeder** Wischgeste, am Rechner unsichtbar |
| `icons-eine-version.test.js` | eine Bootstrap-Icons-Version je Seite und im ganzen Shop — bei der lokalen Kopie aus dem Dateikopf gelesen | fünf Infoseiten luden 1.10.0 **und** (über `info.css`) 1.11.3 — zwei Schriftdateien für dieselben Symbole |
| `schriften-selbst.test.js` | Schriften und Icons kommen aus `/schriften/`, nicht von Google/jsdelivr; jede Schriftdatei existiert; Datei-Freigabe und CSP passen dazu | Google Fonts hielt auf dem Handy die Darstellung auf und sah bei jedem Aufruf die Adresse des Besuchers — **ohne Einwilligung, ohne Erwähnung in der Datenschutzerklärung**. Eine fehlende Schriftdatei fiele lautlos auf die Ersatzschrift zurück |
| `rechtstexte-kasse.test.js` | AGB, Versandseite, Warenkorb, Produktseiten und Datenschutz gegen die echte Kasse: Zahlarten aus `server.js`, Länder und Versandkosten aus `shipping-calculator.js`, Lieferzeiten aus `products.json`, fremde Quellen aus den Seiten, Wortlaut des Kaufknopfs in Warenkorb und AGB | AGB nannten PayPal, Vorkasse, „DE/AT, DHL/UPS, 3–5 Werktage“ und 4,99 € außerhalb Europas; 20 Produktseiten widersprachen sich bei der Lieferzeit; die Datenschutzerklärung bestritt Google Analytics. Lag seit 21.10. ungemergt im Worktree `sweet-colden`, am 18.11. übernommen |
| `lieferland.test.js` | keine Kundenseite und kein Skript darauf verspricht Versand in ein Land, das nicht in `LIEFERLAENDER` steht | nach der Umstellung auf Deutschland stand auf der Startseite weiter „Gratis Versand (DE & EU)“, auf 61 Produktseiten „nach DE, FR, IT, ES, IE“ |
| `beleg-nur-bezahlt.test.js` | `POST /api/receipt/create` am echten Handler mit Stripe-Attrappen: nur bezahlte Sitzungen, Daten aus der Sitzung, jede Sitzung einmal (auch bei gleichzeitigen Aufrufen), Rettung mit vollständigen Daten; Kundeneingaben in Bestätigung, Admin-Mail und HTML-Beleg als Text | Absicherung (12/2026): Bestelldaten kommen aus der Stripe-Sitzung, nicht aus der Anfrage |
| `verkauf.test.js` | jede Zahl im Karten-Merkmal steht in den Produktdaten, Vorschläge im Warenkorb nur lieferbar, Farbe und Menge überleben „Für später speichern“ | Absicherung (12/2026): eine verlorene Farbe hieße falsche Ware, ohne Fehlermeldung |
| `einblenden.test.js` | „Nach oben“ und Einblenden beim Scrollen (`seiten-zusatz.js`): versteckt wird nur per Skript, nur unter dem Bildschirm, nie bei „Bewegung reduzieren“ | Absicherung (12/2026): ein Fehler ließe Produkte still verschwinden |
| `beleg-zugang.test.js` | welche `/api/receipt`-Adressen ohne Anmeldung gehen: nur `POST /create` | Absicherung (12/2026) |
| `sortiment.test.js` | Mischung und Schritte im Sortiment, jedes Produkt genau einmal; andere Wörter in der Suche (`ANDERS`) zeigen auf Wörter, die es gibt; Listenseiten laden `products.json` im Kopf vor, und nur einmal | Absicherung (12/2026): ein Produkt, das in keinem Schritt vorkommt, wäre unsichtbar, ohne Fehlermeldung |
| `ersatz-und-verlauf.test.js` | „Ähnlich und lieferbar“ nur lieferbar und wirklich ähnlich; „Kürzlich angesehen“ wird nur mit Einwilligung gespeichert | Absicherung (12/2026) |
| `newsletter-fenster.test.js` | das Newsletter-Fenster wartet, wenn der Cookie-Banner auf seinem Knopf läge, und kommt danach sicher; Fenster und Startseite versprechen dasselbe | beim ersten Besuch am Handy lagen zwei Fenster übereinander, „Jetzt anmelden“ war verdeckt |
| `besuch-merken.test.js` | was sich der Browser über einen Besuch merkt: Kennung und Werbelink bei „Nur notwendige“ nur für den einen Besuch, wie es in der Datenschutzerklärung steht; die Kasse findet den Werbelink in beiden Fällen | Absicherung (12/2026) |
| `farbe-im-korb.test.js` | die erste Farbe in `products.json` ist die vom Hauptfoto (gemessen am Bild), Liste und Produktseite nennen dieselben Varianten, „Passt gut dazu“ nimmt die gewählte Farbe mit | zwei Produkte zeigten Pink und Weiß, bestellt wurde Grün und Schwarz, ohne Fehlermeldung |
| `leiste-und-symbole.test.js` | Regeln der Leiste unten stehen in `marke.css`; jedes benutzte Symbol steckt in der kleinen Symbolschrift | ein Symbol, das fehlt, lädt still wieder 130 KB nach |
| `gesperrtes-nicht-anbieten.test.js` | gesperrte Produkte (`inStock: false`) stehen nicht im Showreel, in den Highlights, als Tipp des Tages, auf der Produktwand oder in „Passt gut dazu“ | nach dem Sperren von 14 Produkten standen zwei weiter mit „In den Warenkorb“ oben auf der Startseite, erst die Kasse lehnte ab |

Faustregel beim Ergänzen: **ein Test, der nur grün werden kann, ist wertlos.** Zu jedem
behobenen Fehler gehört eine Gegenprobe, die das alte Verhalten nachbildet und belegt, dass
der Test es rot gemeldet hätte (Beispiele in `job-scheduler.test.js` und `cj-stock-sync.test.js`).

### 2a. Vom Rohclip zum TikTok-Beitrag (Ablauf)

Dieselbe Anleitung liegt zum Nachschlagen als `Marketing/videos/ANLEITUNG.txt`.
Anhalten, egal was läuft: Datei `Marketing/STOP` anlegen.

**1. Videos herunterladen**

```bash
npm run tiktok:status                        # Zustand, lädt nichts
npm run tiktok:vorschau                      # was würde geladen? sucht + bewertet, lädt NICHTS
npm run tiktok -- --produkt 12 --vorschau    # dasselbe für ein Produkt
npm run tiktok -- --produkt 12               # laden, ein Produkt, geführt
npm run tiktok:plan                          # laden, 5 Produkte (bis 15 Clips) + Mail — nur wenn fällig
npm run tiktok:plan -- --sofort              # jetzt, egal wann der letzte war
npm run tiktok:bild                          # Clips ansehen: Produkt, Gesichter, Einblendungen
npm run tiktok:plan -- --aufgabe             # Befehl für die Windows-Aufgabe AUSGEBEN (legt nichts an)
```

Clips landen in `Marketing/videos/rohmaterial/<NN>_<slug>/`, der Kontaktbogen entsteht von
selbst. Blockt TikTok, endet der Lauf und das wird protokolliert.

**2. Schneiden** — am einfachsten Claude sagen: „Schneid aus den Clips von Produkt 12 einen
Werbeclip". Eigene Aufnahmen gehören nach `Marketing/videos/rohmaterial/eigenes/`; die
Schnittkette rendert eigenes Material und alles mit Lizenzeintrag. Selbst über die Kette:

```bash
npm run marketing:vorlage                                                  # Formen anzeigen
npm run marketing:vorlage -- problem_loesung --produkt 12 --hook "…"       # → schnittlisten/_entwurf-12-problem_loesung.json
npm run marketing:pruefen -- 12_a.json --bauversuch                        # nach dem Ausfüllen + Umbenennen
npm run marketing:rendern                                                  # rendert im Hintergrund, Strg+C beendet
```

Formen: `problem_loesung`, `vorher_nachher`, `drei_gruende`, `alltag_szene`, `auspacken_kurz`.
Ein Entwurf mit `_` am Anfang wird nie gerendert.

**3. Auf TikTok veröffentlichen** — Standard ist der **Trockenlauf** (`npm run marketing:status`
zeigt ihn), und jeder Beitrag braucht eine Freigabe in `…/a29715347575/marketing.html`.
**Seit 9.11.2026 lädt Nevio selbst in TikTok Studio hoch und plant selbst**; Claude liefert nur das
Liefer-Paket (siehe `Marketing/VIDEO-HANDBUCH.md` §7). Der frühere Upload-Skill `/veroeffentlichen`
ist am 15.11. entfernt (Sicherung `Marketing/cgi/skill/alt-stand-20261115/veroeffentlichen/`). Später automatisch: `MARKETING_DRY_RUN=false` in
`Marketing/.env`, dann `npm run marketing:local` (veröffentlicht nur Freigegebenes, wenn fällig).
Antworten auf Kommentare: `npm run marketing:antworten -- --produkt 12 --beitrag 42`.

---

## 3. Verzeichnis- & Datei-Landkarte

### Backend (Node/Express)
| Datei | Zweck |
|---|---|
| `server.js` | Express-Server, **alle** API-Routen, Stripe-Webhook, CJ-Auto-Bestellung, Retouren-Logik, Tracking-/Consent-Endpoints, Marktforschungs-Insights (`/a29715347575/api/insights/*`, `/api/track/search`), `GET /health` (Keep-Alive), 301-Slug-Redirects. ~2000 Zeilen, Herzstück. |
| `database.js` | **PostgreSQL** (`pg`) — Schema + `dbOperations`. Tabellen: `orders` (+ `device`), `order_items`, `receipts`, `order_tracking`, `page_views`, `user_consent_events`, `search_events`, `newsletter_subscribers`, `job_runs` + Analytics-/Insights-Methoden. Verbindung via `DATABASE_URL` (Neon). |
| `db-backup.js` | **Zusätzliches Sicherheitsnetz neben Neons eigenen Backups** — exportiert die geschäftskritischen Tabellen täglich als gzip-komprimiertes JSON und verschickt es per Mail (`DB_BACKUP_EMAIL`, sonst `RECEIPT_ARCHIVE_EMAIL`). Erfasst **14 Tabellen**: Bestellungen, Retouren, Bewertungen, Newsletter, Audit-Log **und** die Nachweise, die sich nicht wiederherstellen lassen — `user_consent_events` (Einwilligungs-Nachweis nach Art. 7 Abs. 1 DSGVO), `privacy_requests`, `stock_notifications`, dazu die Besucher-Historie (`page_views`, `search_events`). Bewusst **nicht** dabei: `cj_price_watch`, `cj_stock_watch`, `job_runs` — reine Arbeitsstände, die sich beim nächsten Abgleich von selbst neu aufbauen. Die Sortierspalte wird **pro Tabelle ermittelt** (`id`, sonst `product_id`, sonst `job`) statt hart `ORDER BY id` anzunehmen — drei Tabellen des Schemas haben gar keine `id`-Spalte, ein hartes `ORDER BY id` hätte den gesamten Lauf lautlos abstürzen lassen. Tests: `test/db-backup.test.js` (DB-Tests überspringen sich ohne `DATABASE_URL`, wie in CI). |
| `job-scheduler.js` | **Zeitgesteuerte Abläufe, die einen Neustart überleben.** Vorher hatte jeder Ablauf ein eigenes `setInterval` im Prozess — das begann bei jedem Neustart von vorn, und bei ~2 Deploys täglich kam ein Tageslauf selten durch, ein **Wochenlauf praktisch nie** (Datenbank-Sicherung, Stripe-Abgleich, CJ-Bestand, CJ-Preise). Jetzt entscheidet der **letzte Lauf aus `job_runs`** über die Fälligkeit, nicht die Prozess-Laufzeit; ein 5-Minuten-Takt sieht nach, was dran ist. Prüfen **und** Belegen passieren in **einer** SQL-Anweisung (`dbOperations.claimJobRun`) → derselbe Lauf kann nicht doppelt starten. Der erste Eintrag setzt `last_run_at` auf **jetzt**, damit beim Erststart nicht alles gleichzeitig losrennt. Ohne `DATABASE_URL` Rückfall auf Speicher (= altes Verhalten), kein Fehlerfall. Status: `GET /a29715347575/api/jobs` (mit Restzeit bis zum nächsten Lauf). Tests: `test/job-scheduler.test.js`. |
| `cj-dropshipping-api.js` | Vollständiger CJ-API-Client (Produkte, Orders, Logistik, Disputes, Returns) mit Fallback. |
| `cj-fallback-system.js` | Lokaler Fallback, wenn CJ-API nicht erreichbar ist. |
| `cj-payment-calculator.js` | Berechnet CJ-Kosten + Gewinn-Split. |
| `price-validator.js` | **Serverseitige Preis-/Mengenvalidierung** gegen `products.json` (in `server.js`). Schützt vor Preis-Manipulation. |
| `exchange-rate-service.js` | Live-Wechselkurse, Cache, `convertPrice()`. |
| `shipping-calculator.js` | Pauschale Versandkosten nach Land + **`LIEFERLAENDER`** — die eine Liste, aus der die Länderauswahl der Stripe-Kasse *und* die Versandangaben in den Strukturdaten kommen (vorher stand die Liste doppelt). |
| `seo-strukturdaten.js` | **Strukturdaten (JSON-LD) + kanonische Adressen.** Erzeugt für alle 60 Produktseiten den `Product`-Block aus echten Quellen: Preis/Lieferzeit aus `products.json`, Versandkosten und Lieferländer aus `shipping-calculator.js`, die 30-Tage-Rückgabe aus `infos/retouren.html`. Zusätzlich `FESTE_SEITEN` — eine Liste, die **Sitemap, `<link rel="canonical">` und `noindex` gemeinsam** steuert (vorher standen Warenkorb und Merkzettel in der Sitemap, während vier echte Inhaltsseiten fehlten). Lauf: `npm run seo`; `--pruefen` schreibt nichts, `--neu-datieren` setzt `priceValidUntil` neu. **Sternebewertungen stehen bewusst NICHT hier** — die trägt `product-reviews.js` zur Laufzeit aus der Datenbank nach, damit nie erfundene Werte im Markup stehen. Tests: `test/seo-strukturdaten.test.js`. |
| `receipt-generator.js` | **Rechnung** (PDFKit-PDF + HTML), mit ausgewiesener MwSt., echte Firmendaten aus ENV. |
| `resend-service.js` | Transaktions-Mails (Bestellbestätigung, Admin-Benachrichtigung, **GoBD-Beleg-Archiv** mit PDF-Anhang) via Resend. |
| `rechtstexte.js` | Holt AGB, Widerrufsbelehrung und Muster-Formular beim Start aus `infos/agb.html` und `infos/widerruf.html` für die Bestellbestätigung, dazu den EU-Hinweis zur Gewährleistung als Bild in der Mail. **Der Text steht nur auf den Seiten**, die Mail zieht nach. Fehlt ein Abschnitt, startet der Server nicht (die Startprüfung meldet es). |
| `geolocation-tracker.js` | Standort-/Analytics-Tracking (Backend-Helfer für Dashboard). |
| `cj-bestellung.js` | **Baut aus einer bezahlten Bestellung die Bestellung bei CJ** (seit 23.09.). SKU → Varianten-Nummer bei CJ nachschlagen, günstigster Versandweg, flache Adressfelder, IOSS (`CJ_IOSS_TYPE`, Standard 3 = CJs IOSS, über 150 € keine Automatik), Bestellnummer `MAIOS-<Stripe-Zahlung>` gegen Doppelbestellungen. **Seit 11/2026 mit Lagern:** Positionen werden nach `lager` getrennt (`nachLager`), je Lager eine Bestellung mit Zusatz `-DE`/`-CN`, ab EU-Lager ohne IOSS. **Bezahlt wird aus dem CJ-Wallet** (payType 2) nur, wenn es die Kosten mit 30 % Steuerpuffer deckt — sonst nur angelegt + Mail „bitte in CJ BEZAHLEN". **Stripe kann CJ nicht bezahlen**; der frühere „Stripe-Split an CJ" (`setup-stripe-cj-split.js`, `CJ_STRIPE_ACCOUNT_ID`) schickte Geld auf ein zweites *eigenes* Stripe-Konto und ist entfernt. Handbuch: `CJ-AUTOMATISIERUNG.md`. Tests: `test/cj-bestellung.test.js`. |
| `get-cj-token.js`, `test-*.js` | Einmal-/Hilfsskripte. |

### Frontend (statisch)
| Datei | Zweck |
|---|---|
| `index.html` + `home.js` | Startseite. Aussehen aus `marke.css` + `startseite.css` (Look „Packzettel“, Branch `rebrand`), Regeln in `DESIGN.md`. |
| `app.js` (56 KB) | Frontend-Logik der **Produktseiten**: Produkte laden, in den Warenkorb legen, Merkzettel, Bildplatzhalter. Helper `productHref(id)` baut Slug-URLs. **Seit 2026-08-06 nur noch 1.798 statt 4.430 Zeilen** — die Kategorie-, Bestseller-, Such-, Sortier- und Scrollleisten-Maschinerie ist raus. Sie sprach **sieben Raster** an (`technikGrid`, `bestsellerGrid`, `productGrid` …), die in **keiner** Seite mehr vorkommen: die Startseite läuft seit ihrem Umbau auf `home.js` und lädt `app.js` nicht einmal, ein Suchfeld gibt es nur in `404.html` — die `app.js` ebenfalls nicht einbindet. **Nicht anfassen:** `addProductToCart` (die Produktseiten rufen sie über `window.addProductToCart([], id)` auf) und der `loadProducts()`-Aufruf beim Start — daraus zieht sie ihre Produktdaten. |
| `cart.html` / `cart.js` (101 KB) | Warenkorb-Seite + Logik. Aussehen seit dem Rebrand aus `marke.css`; das Bootstrap-Skript ist nur noch wegen eines Tests eingebunden (`notizen/Rebrand-Altlasten.md`). Helper `cartProductHref(id)` für Slug-URLs. |
| `products.json` | **Single Source of Truth** für Produkte: id, name, **slug**, Preis, SKU, Farben, Bilder, Bundles. Produkte aus einem EU-Lager tragen zusätzlich `lager` (z. B. `"DE"`) und `cjPid`. Bei nur einer Variante ist `sku` die Varianten-SKU, bei mehreren `"CJ"+pid` und die Varianten-SKUs stehen in `colors[].sku`. |
| `color-image-selection.js` | Farbvarianten-Auswahl auf Produktseiten. |
| `suche.js` | **Produktsuche für alle Kundenseiten** (seit 23.12.2026): `finde()` ist die eine Suchregel (Name, Stichwörter, Kategorie, Beschreibung, Tippfehler, andere Wörter aus `ANDERS`), benutzt von `home.js`, `404.html` und dem Suchfeld, das die Datei auf Unterseiten in den Kopf setzt. Aussehen in `marke.css`. **Neue Kundenseite: Skript einbinden**, der Test `suche.test.js` prüft es. |
| `bundle-images-final.js` | „Passt gut dazu“ auf der Produktseite. Auswahl aus **`passtDazu`** in `products.json` (von Hand gepflegte IDs, mindestens zwei), Rest aus derselben Kategorie. Dasselbe Feld nutzt der Warenkorb für „Noch etwas dazu?“. **Neues Produkt: Feld mitpflegen.** |
| `stoebern.js` | **Regeln für „Nach Anlass“, Geschenkefinder, „Aus dem Video“ und Vergleich** (`infos/anlaesse.html`, `geschenkefinder.html`, `aus-dem-video.html`, `vergleichen.html`, seit 23.12.2026). Liest aus `products.json` die von Hand gepflegten Felder `anlaesse`, `geschenk` und `imVideo` (Datum des letzten eigenen TikToks). **Neues Produkt oder neues Video: Felder mitpflegen**, `test/stoebern.test.js` prüft die Werte. „Vergleichen“ und „Teilen“ auf den Produktseiten setzt `produkte/produkt-premium.js` ein; der Vergleich liegt nur im Browser (`maios_vergleich`). |
| `verkauf.js` | **Gemeinsame Bausteine rund ums Kaufen** (seit 23.12.2026): Merkmal + antippbare Farbpunkte auf Produktkarten (die gewählte Farbe geht in den Warenkorb und per sessionStorage `maios_farbe` auf die Produktseite), Foto springt in die Tasche (Feld **`kurz`** in `products.json`, höchstens 40 Zeichen, **bei neuem Produkt mitpflegen**) und der Warenkorb an der Seite (`oeffneKorb`, Ereignis `maios:korb`). Auf Startseite, Produktseiten, Wunschliste und den `stoebern.js`-Seiten eingebunden, immer vor deren Skript. |
| **Wunschliste** (`wishlist.html`) und „Für später speichern“ (`cart.html`) | Eine gemeinsame Liste (seit 23.12.2026, localStorage `wishlist`), Regeln und Zeile in `verkauf.js` (`merkeArtikel`, `merkInKorb`, `merkZeile`). Einträge aus dem Warenkorb tragen zusätzlich `farbe` und `menge`, damit beim Zurücklegen dieselbe Variante bestellt wird; das Herz speichert ohne beides. |
| **Feld `nacht`** in `products.json` | Nur bei Lampen: Foto für „So wirkt es im Dunkeln“ auf der Produktseite (`images/nacht-<id>.jpg`, ohne Schrift, Lampe sichtbar an). Gebaut in `produkte/produkt-premium.js`. |
| **Foto wächst in die Produktseite** | `seitenwechsel.js` + `marke.css` (View Transitions). **Neue Seite mit Produktfotos:** die `<style>`-Zeile mit `@view-transition` und das Skript vor `schriften.css` übernehmen, sonst fällt der Übergang oft aus. Das Foto muss vor und nach dem Aufbau der Galerie gleich groß sein (`.pp-main-img` in `produkt-premium.css`), sonst springt es mitten in der Bewegung. |
| **Feld `punkte`** in `products.json` | Produktseite: „Auf einen Blick“ mit Linien vom Text zum Hauptfoto (`x`/`y` in Prozent, Text nur aus den Merkmalen). Gebaut in `produkte/produkt-premium.js`. **Neues Hauptfoto: `punkte` neu setzen.** |
| `color-cart-bridge.js` | Brücke Farbauswahl → Warenkorb. |
| `product-gallery-complete.js` (60 KB) | Produkt-Bildergalerie/Lightbox. Baut ihre Galerie nur für eine **fest kodierte ID-Liste** (Produkte mit Bildordner), alle anderen Seiten behalten das schlichte Einzelbild. |
| `product-video.js` | Optionales Produktvideo als erstes Galerie-Thumbnail (Play-Overlay). Liest `video`/`videoPoster` aus `products.json`; ohne `video`-Feld null Footprint. Bewusst **nicht** in die Galerie integriert (die arbeitet mit Positions-Indizes über `.gallery-thumbnail`) — eigene Klasse `.pv-thumb` + Overlay. Anleitung: `produkt videos/README.md`. |
| **Bilder in Anzeigegröße** (in `server.js` + `home.js`) | Route `?w=160\|320\|480\|640` liefert eine verkleinerte Fassung, kombinierbar mit WebP (`Accept`). Breiten als **feste Allowlist** (sonst könnte man beliebige Umrechnungen erzwingen), Prüfung streng auf Ziffern (`parseInt` würde „320px" durchlassen → zwei URLs für denselben Inhalt). `withoutEnlargement` → kleine Originale werden nie hochgerechnet. `home.js` liefert `srcset` + `sizes` (gemessen: Kachel zeigt 286–301 px) und `thumbUrl()` mit festem `?w=160` für Vorschaubilder (Showreel-Streifen zeigte 38 px bei 1500 px Quelle). **Varianten sind gitignored** — sie entstehen bei Bedarf und sind ableitbar (wären ~450 Dateien/2,8 MB). **Seit 2026-08-05 auch auf den Produktseiten:** Galerie-Vorschau und Farbkacheln `?w=160`, Bundle- und Empfehlungskacheln `?w=320`; das **Hauptbild bleibt bewusst voll** (294 px Anzeige zu 800 px Quelle = Faktor 2,7, Reserve für Lupe und feine Displays). **Rückfall-Reihenfolge:** klappt die verkleinerte Fassung nicht, wird erst die volle Größe als WebP versucht, dann das Original — vorher ging der Rückfall direkt aufs rohe Original und war mit 489 KB statt 36 KB *schlechter als gar keine Verkleinerung*. `Vary: Accept` steht auf **beiden** Wegen, sonst legt ein Abruf ohne WebP-Kennung das Original unter derselben Adresse in den Zwischenspeicher. Tests: `test/bilder-groesse.test.js`. |
| **Zwischenspeicherung** (in `server.js`, bei `express.static`) | Vorher ging für **jede** Datei `no-store` raus („for development", lief aber im Betrieb mit) — jeder Seitenaufruf lud alles neu. Jetzt drei Stufen: **Bilder/Video/Schriften** `public, max-age=86400`; die Seiten aus `NICHT_INDEXIEREN` (Warenkorb, Merkzettel, Bestellbestätigung, Sendungsverfolgung, Auskunftsformular) behalten `no-store`; **alles Übrige** `no-cache` + **ETag** → 304 statt der ganzen Datei, und ein Deploy wirkt trotzdem sofort, weil sich das ETag ändert. Messung Produktseite: erster Aufruf 678 → 237 KB Bilder, zweiter Aufruf 17 KB gesamt. |
| **Absturzschutz** (in `server.js`) | `process.on('unhandledRejection'/'uncaughtException')` + zentrale Express-Fehlerbehandlung (4-Parameter, **muss nach allen Routen stehen**) + `asyncSafe()`-Hülle für async-Routen ohne eigenes try/catch. Vorher gab es **null** Handler: ein unbehandelter Fehler beendete den Prozess (live nachgewiesen am entfernten `/api/create-payment-intent`). Verhalten: protokollieren, einmalig warnen (15-Min-Sperre), weiterlaufen — bei **5 Ausnahmen in 60 s** aber `process.exit(1)` für einen sauberen Neustart durch Render. Warnmails laufen über `sendOpsAlert()`, denselben Weg wie der 5xx-Zähler. |
| **CSRF-Schutz** (in `server.js`) | `requireSameOrigin` vor `requireAdminAuth` auf `/a29715347575` + `/api/cj`. Prüft bei **POST/PUT/PATCH/DELETE** die Herkunft (Origin, sonst Referer) gegen `req.headers.host` — port-/domainunabhängig, keine Liste zu pflegen. Nötig, weil **Basic Auth kein SameSite kennt**: der Browser hängt gespeicherte Zugangsdaten auch an fremd ausgelöste Anfragen. Fehlen Origin *und* Referer → durchlassen (curl/Skripte, kein CSRF-Weg). Lesende Anfragen bleiben unberührt. **Kein Frontend-Eingriff nötig** — alle Admin-Aufrufe sind same-origin `fetch`. |
| `static-guard.js` | **Datei-Freigabe vor `express.static`.** Ohne sie liefert `express.static(__dirname)` das *gesamte* Projekt aus (am 27.07. live nachgewiesen: `server.js`, `voucher-validator.js` = alle Gutscheincodes, `excel/`-Lieferantenliste, `receipts/`-PDFs, interne Docs). Prinzip **Allowlist**: erlaubte Verzeichnisse + Endungen; `.js`/`.css` nur, wenn eine HTML-Seite sie einbindet (beim Start abgeleitet, 2. Durchgang für selbstladende CSS wie `cookie-consent.css`). **Wichtig:** blockt nur, wenn die Datei wirklich existiert — sonst `next()`, sonst wären die 89 nach `express.static` registrierten API-Routen tot. **Seit 07.09. zusätzlich `PUBLIC_ROOT_HTML`:** `.html` stand pauschal auf der Endungsliste und gab damit *jede* HTML-Datei im Wurzelverzeichnis frei — die internen Fortschrittsberichte antworteten live mit 200, ohne `noindex`, bei `Allow: /`. Jetzt sind dort nur die sieben Kundenseiten frei; `produkte/` und `infos/` bleiben unberührt, neue Produkt-/Infoseiten brauchen also keinen Eintrag. Eine Prüfung liest das Wurzelverzeichnis zur Laufzeit aus und meldet künftige interne Dokumente von selbst. |
| `csp-policy.js` | **Content-Security-Policy** — Liste der im Browser erlaubten Quellen (Stripe, jsdelivr für Bootstrap, Tracker, Nominatim-Adresssuche, IP-Geo-Dienste). Jede Quelle ist durch eine Code-Fundstelle belegt. Standard: **Beobachtungsmodus** (`Content-Security-Policy-Report-Only`), scharf per `CSP_ENFORCE=true`. Verstöße gehen an `POST /api/csp-report` (Ringpuffer im Speicher) und sind unter `/a29715347575/api/csp-reports` einsehbar. **`script-src` kommt ohne `'unsafe-inline'` aus** (siehe `csp-inline.js`) → blockt nachgeladenen Fremdcode, Datenabfluss **und eingeschleusten Inline-Code**. Bei der Gestaltung trennt die Richtlinie: **`style-src-elem` ohne `'unsafe-inline'`** (Hashes für alle `<style>`-Blöcke, auch die zur Laufzeit eingehängten) → ein eingeschleuster `<style>`-Block kann die Seite nicht mehr umgestalten. **`style-src-attr` behält `'unsafe-inline'`** (~1500 `style=`-Attribute, bewusst). `style-src` bleibt als Rückfall für Browser ohne `-elem`/`-attr`-Unterstützung. Notausstieg: `CSP_ALLOW_INLINE_SCRIPTS=true` stellt das alte Verhalten her (gilt für Skripte **und** Stile), ohne Deploy. |
| `hsts-policy.js` | **`Strict-Transport-Security`** — sagt dem Browser, die Seite künftig **nur** verschlüsselt aufzurufen. Der Shop leitet `http://` zwar schon per 301 um, aber diese Umleitung geht selbst unverschlüsselt über die Leitung und ist im offenen WLAN abfangbar. **Wird nur bei verschlüsselt eingegangenen Anfragen gesetzt** (`x-forwarded-proto`, weil Render die Verschlüsselung selbst beendet) — lokal fällt sie damit von selbst weg, sonst würde der eigene Browser `http://localhost` festnageln. **Standard bewusst 1 Tag, nicht 1 Jahr:** Die Kopfzeile lässt sich nicht zurückrufen; fällt HTTPS später aus, ist der Shop für wiederkehrende Besucher genau so lange tot. Erhöhen ohne Deploy über `HSTS_MAX_AGE` (>1 Jahr wird gekappt, Unsinn fällt auf den Standard, `0` schaltet ab). `includeSubDomains` nur per `HSTS_INCLUDE_SUBDOMAINS=true`; **`preload` gibt es bewusst gar nicht** (Rückweg dauert Monate). Tests: `test/hsts-policy.test.js`. |
| `csp-inline.js` | Berechnet **beim Start** je Seite die SHA-256-Hashes des erlaubten Inline-Codes (`<script>`-Blöcke, `onclick=`-Behandler in HTML **und** in JS-Vorlagen). Dadurch braucht `script-src` kein `'unsafe-inline'` mehr, **ohne** dass eine HTML-Datei umgebaut werden muss — die Liste pflegt sich selbst, wie bei `static-guard.js`. Zwei Fallen, die live nachgewiesen wurden: **(1)** Der HTML-Parser normalisiert `\r\n` → `\n`; ohne Normalisierung sind CRLF-Seiten (aktuell `gutscheine.html`, `infos/agb.html`) **still ohne Funktion** — kein Konsolenfehler. **(2)** Behandler mit eingesetzten Werten (`onclick="x(${id})"`) haben bei jedem Aufruf einen anderen Hash und sind grundsätzlich nicht hashbar; alle 25 solchen Stellen wurden auf `data-`Attribute umgestellt (`onclick="x(this.dataset.artikel)"`). Neue melden sich beim Start. |
| `google-feed.js` | Baut den Produktdatenfeed fürs **Google Merchant Center** (RSS 2.0 + `g:`-Namensraum), ausgeliefert unter `GET /google-feed.xml` (Route in `server.js`, **vor** `express.static`). Verfügbarkeit kommt aus `cj_stock_watch`. Produkte ohne Pflichtangabe werden ausgelassen statt geraten. Bild-/Seiten-URLs absolut + kodiert (Ordnernamen enthalten Leerzeichen/Umlaute). |
| `product-availability.js` | Sperrt die Kaufbuttons + Hinweis, wenn `inStock === false`, **und blendet die Vormerkung „Sag mir Bescheid" ein** (`POST /api/stock-notify`). Versand erfolgt aus `cj-stock-sync.js`, sobald der Bestand zurückkommt; Einträge (`stock_notifications`) werden danach **gelöscht** — bewusst keine Adresssammlung, deshalb auch **kein Double-Opt-In** (einmalige, selbst angeforderte Nachricht, kein Newsletter). Abmeldung: `GET /api/stock-notify/cancel?token=`. Quelle ist `GET /products.json` — **diese Route mischt in `server.js` den CJ-Bestandsstand aus der DB dazu** (`cj_stock_watch`), die Datei selbst bleibt unverändert. Verbindlich gesperrt wird serverseitig im Checkout (409), die Browser-Sperre ist nur die sichtbare Hälfte. |
| `cart-color-images-only.js` | Injiziert Warenkorb-Farb-Thumbnails (+ CSS). |
| `checkout-receipt.js` | Beleg-Anzeige im Checkout. |
| `gutschein-system.js` (34 KB) / `gutscheine.html/.css` | Gutschein-/Rabattsystem (localStorage). |
| `keyboard-shortcuts.js` | Tastenkürzel (Capture-Phase; nur **ein** `app.js`-Include erwartet). |
| `site-integrations.js` | Lädt Meta Pixel, GA4, TikTok Pixel und den Tawk.to-Live-Chat — nur bei gesetzter ENV-ID und erteilter Einwilligung. Auf allen Kundenseiten eingebunden. (Der frühere `ai-chat-integration.js` war dadurch abgelöst und wurde entfernt.) |
| `cookie-consent.js/.css` | DSGVO-Banner (Zwei-Stufen-Consent, `window.MaiosConsent`-API). Global eingebunden. |
| `view-tracker.js` | Consent-gated Aufrufe-/Verweildauer-Tracking → `/api/track/*`. |
| `widerruf-button.js` | Injiziert EU-Widerrufsbutton (Footer) auf allen Kundenseiten. |
| `newsletter-popup.js/.css` | Newsletter-Anmelde-Popup (Double-Opt-In). Selbst-ladende CSS, framework-frei, nur auf `index.html` eingebunden. Sendet an `/api/newsletter/subscribe`. |
| `wishlist.html/.css`, `success.html/.css`, `tracking.html` | Weitere Seiten. |
| `geolocation-tracker.js` | Ermittelt das Land des Besuchers (einwilligungspflichtig, `window.MaiosConsent`). **Einziger echter Abnehmer ist `view-tracker.js`**, das `localStorage.userCountry` ausliest. Die frühere Übersichtsseite `location-analytics-dashboard.html` ist **entfernt** — sie war öffentlich erreichbar, von nirgends verlinkt und zeigte nur die Daten des Browsers, der sie gerade öffnete. Mit ihr sind zwei Altlasten weg: die 50er-Standortliste im Browser (`locationStats`, hatte nach dem Wegfall keinen Leser mehr) und ein Versandbetrag in `localStorage`, der nie gelesen wurde und der echten Tabelle widersprach. **Die IP geht nicht mehr an Google Analytics** — sie hebelte das dort gesetzte `anonymize_ip` aus. Test: `test/geo-tracker.test.js`. |
| `styles.css` (219 KB) | Globale Styles (zusätzlich zu Tailwind/Bootstrap — viel Overlap). |
| `schriften/` | **Schriften und Icons, selbst ausgeliefert** (seit 20.10.). `schriften.css` definiert Inter, Outfit, Manrope und Marcellus (je `latin` + `latin-ext`, variable Schriften → eine Datei je Zeichensatz), seit 04.12. (Branch `rebrand`) dazu Besley (auch kursiv), Libre Franklin, Chivo, Chivo Mono, Gabarito und Figtree; benutzt werden seit „Packzettel“ nur **Chivo und Chivo Mono**; `OFL.txt` trägt Lizenztext und Copyright-Zeilen aller Familien. `bootstrap-icons/` ist Bootstrap Icons 1.11.3 unverändert. Vorher kamen beide von `fonts.googleapis.com` und jsdelivr: zwei fremde, render-blockierende Verbindungen, und Google sah die Adresse jedes Besuchers. Google ist seitdem auch aus der CSP raus. Bootstrap selbst und `chart.js` kommen weiter von jsdelivr. Herkunft und Neubau: `schriften/README.md`. |
| `produkte/<slug>.html` | 60 einzelne Produktseiten mit **sprechenden Slug-Dateinamen** (aus `products.json`). Jede trägt `<body data-product-id="NN">`. Nutzen **Bootstrap** + Kategorie-CSS (`elektronik.css`, `haushalt-kueche.css`, `beleuchtung.css`, `koerperpflege-wellness.css`). |
| `infos/` | Statische Seiten: AGB, Datenschutz, Impressum, Versand, Retouren, Kontakt, Kategorien, Cookies, **Widerruf**, **Gewährleistung**. |
| `a29715347575/` | Admin-Dashboards (orders, Gutscheine, **produkt-analyse**, **markt-insights** = Marktforschung, **newsletter** = Abonnenten + Werbe-Mail-Versand). Per **HTTP Basic Auth** geschützt (`requireAdminAuth` in `server.js`, ENV `ADMIN_USER`/`ADMIN_PASSWORD`). |
| `karten/` | Kartendaten/Assets für Geo-Dashboard. |

### Infrastruktur / Daten
| Pfad | Zweck |
|---|---|
| `render.yaml` | **Render-Blueprint** (Live-Hosting, Free): ein Node-Service bedient Frontend + API aus `server.js`. `healthCheckPath: /health`, `NODE_VERSION: 20.19.0`. |
| `site.webmanifest` + `images/icon-*.png` | PWA-Manifest („zum Startbildschirm hinzufügen") + Favicons. Icons per `sharp` aus `images/logo.jpg` (1024²) erzeugt: 192/512 + `logo.png`. Tab-Symbol (`favicon.svg`, `favicon-32.png`, `favicon.ico`) = nur das M aus demselben Logo, weiß auf Schwarz (seit 25.12.2026, vorher oranges M). **Favicon-Verweise root-relativ**, nicht absolut — über die Render-Ersatzadresse wäre `https://maiosshop.com/...` eine fremde Herkunft und würde von der CSP geblockt. Alle 61 Kundenseiten binden Favicon + Manifest ein. |
| `.github/workflows/keep-alive.yml` | GitHub-Actions-Workflow, hält Render-Free warm (jeder Lauf pingt ~13 Min alle 60 s `GET /health`). Best-effort — echte Garantie via externem Pinger/Paid. |
| `.github/workflows/pruefung.yml` | **Prüflauf bei jedem Push auf `main`** (und bei PRs): `npm ci` → Lint → Tests → Prüfung auf Ereignisbehandler mit eingesetzten Werten (die blockiert die CSP, siehe `csp-inline.js`) → **Startprüfung** (Server hochfahren, `/health` abfragen, beenden). Die Startprüfung ist der wertvollste Schritt: Lint und Tests sehen nicht, ob der Server überhaupt hochkommt. Läuft bewusst **ohne Zugangsdaten** — der Shop muss auch ohne starten. **Der Prüflauf ist die Deploy-Sperre:** `render.yaml` hat `autoDeploy: false`, Render rollt also **nicht** mehr von selbst aus. Das Ausrollen löst der letzte Workflow-Schritt über den Deploy-Hook aus (GitHub-Secret `RENDER_DEPLOY_HOOK`) — und nur, wenn alle Schritte grün sind. Ist der Lauf rot, bleibt der alte Stand live. Ohne Secret wäre der Schritt ein No-Op (Lauf bleibt grün), dann würde aber gar nicht mehr ausgerollt — Secret und `autoDeploy: false` gehören zusammen. **Von Hand ausrollen:** Render-Dashboard → „Manual Deploy". |
| `Marketing/` | **Der Marketing-Automat**, 10.442 Zeilen Python in 57 Dateien + 152 Prüfungen. `pipelines/` gliedert die Kette (`trends/`, `matcher.py`, `creative/`, `video/`, `publish/`, `analytics/`, `learning/`, `orchestrator/`), `config/marketing.config.json` hält Grenzen, Notaus, Budget und die **Einkaufspreise je Produkt-ID**, `run-local.js` ist der Dauerläufer für alles mit Browser/GPU, `api.js` bedient das Admin-Dashboard. Die frühere **eigene `products.json` ist weg** — sie hatte 17 statt 40 Produkte und 11 abweichende Preise, bei einem Produkt 17 € zu niedrig; gelesen wird jetzt die Wurzel-Liste (`pipelines/products.py`). |
| `maios-studio/` | **Windows-App „Maios Studio“** (Electron, seit 25.12.): das Stil-Menü als App, ohne Claude. Stil antippen, Produkt wählen, das Video entsteht auf dem Laptop, ohne Konto, Internet oder Tagesgrenze. Drin sind genau die 62 Stile aus `Marketing/cgi/stilmenue/`, auf Wunsch mit Stimme (Supertonic 3, offline). Seit 2.4.0 (28.12.) geht jeder Stil mit jedem Produkt, jedes Video ist anders, und ein Fenster „Anpassen“ zeigt das Video als Vorschau mit Wunschfeld und Texthelfer (Gemma 4, offline, einmal 4,2 GB). Benutzt die Vorlagen in `Marketing/cgi/spot/` mit: dort nur Zusätze, die ältere Konfigurationen nicht ändern. Eigenes `package.json`, eigene Tests (`npm test` dort), eigener Prüflauf auf echtem Windows mit 150 % Anzeigegröße (`.github/workflows/maios-studio.yml`, nur bei Änderungen an der App), gehört nicht zum Shop und wird nicht ausgeliefert. Alles Weitere: `maios-studio/README.md`. |
| `maios-werkstatt/` | **„Maios Werkstatt“**, Windows-App (Electron) und VS-Code-Erweiterung mit demselben Kern (`kern/`), seit 28.12.: programmieren und schreiben für Maios mit Gratis-Modellen, umschaltbar Cloud / Laptop (Gemma 4, offline) / Auto, ohne Claude. Schutzregeln fest in `kern/schutz.js` (`.env` zu, Kasse/Preise/Recht nur nach Ja, nie `main`). **Zieht eine Datei im Shop um oder kommt ein heikler Bereich dazu:** Landkarte in `kern/wissen.js` und Liste in `kern/schutz.js` anpassen. Eigenes `package.json`, eigene Tests (`npm test` dort), eigener Prüflauf auf echtem Windows (`.github/workflows/maios-werkstatt.yml`), gehört nicht zum Shop und wird nicht ausgeliefert. Alles Weitere: `maios-werkstatt/README.md`. |
| `bot/` | **TikTok-Rohmaterial als Recherche.** `tiktok-video-sync.js` (3.022 Zeilen) sucht fremdes Material zu den eigenen Produkten und lädt nur über der Trefferschwelle; `tiktok-video-sync.test.js` ist mit 3.042 Zeilen **länger als das Programm** (131 Prüfungen). `tiktok-quellen.json` hält Stichworte und Grenzen je Produkt, `TIKTOK-VIDEO-SYNC.md` ist das Handbuch (976 Zeilen). Wichtigster Fund: **yt-dlp kann bei TikTok gar nicht suchen** — der Hashtag-Extractor ist vom Projekt selbst als `CURRENTLY BROKEN` markiert; die Adressen kommen über eine Suchmaschine. Jeder Eintrag startet auf `rechte_geprueft: false`. |
| `excel/` | Produktlisten (CSV/XLSX, getrackt). **Achtung:** Hier lagen versehentlich Secrets (privater Key + Stripe-Code); Secret-Muster (`*.key`/`*.pem`/`*_private_key*`/`stripe_backup_code.txt`) sind gitignored — siehe `CLAUDE-CODE.md` §1. |
| `.env`, `Marketing/.env` | Secrets, **gitignored & nicht getrackt**. `.env.example` listet alle Schlüssel; Prod-Werte ins Render-Dashboard. |
| `*.md` | Betriebs-SOPs (CJ, Retouren, Versand, Kassenbon, Exchange) + die drei Kern-Docs (§11). |

---

## 4. Architektur & Datenflüsse

### Bestellfluss (gewünschter Soll-Zustand)
```
Kunde legt in Warenkorb (localStorage)
  → Checkout: POST /api/create-checkout-session  (Stripe-Session)
  → Stripe Checkout (Hosted)
  → Stripe-Webhook  POST /stripe-webhook
      → Postgres-Bestelldatensatz (database.js, Neon)
      → Bestellbestätigung an den Kunden (resend-service.js, Rechtstexte aus rechtstexte.js)
      → Rechnung über Stripe
      → Mail „Neue Bestellung“ an den Betrieb
      → CJ-Bestellung automatisch (cj-bestellung.js)
      → Tracking-Eintrag
```
Seit 14.12.2026 speichert der **Webhook** die Bestellung selbst (`orders` als `paid` + `order_items`), noch vor
Rechnung und CJ-Bestellung und mit derselben Bestell- und Rechnungsnummer wie auf der Stripe-Rechnung. Fällt die
Datenbank aus, laufen Rechnung und CJ weiter und die Bestelldaten kommen per Mail (`retteBezahlteBestellung`).
Bricht ein Lauf ab, macht die nächste Zustellung von Stripe unter denselben Nummern weiter.

### Production = `server.js` auf Render
- **`server.js`** = vollständiges Express-Backend (Webhook, DB, CJ, Mails, Retouren, Tracking,
  ~30 Routen). Läuft **live auf Render** (`npm start`) und lokal mit `npm run dev`. **Maßgeblich.**
- Der alte `netlify/`-Pfad ist **entfernt** — keine doppelte Checkout-Logik mehr.

### Frontend-State
Warenkorb & Wishlist liegen in `localStorage` (keine Session). Mehrwährung wird clientseitig
berechnet. **Quelle der Wahrheit für Beträge ist serverseitig:** `price-validator.js` prüft
den Warenkorb gegen `products.json`, bevor Stripe-Beträge gebildet werden.

### Produkt-URL- & Bild-Konvention (nicht brechen!)
- **URLs:** Produktseiten heißen `produkte/<slug>.html` (Slug aus `products.json`, root-relativ
  verlinkt: `/produkte/<slug>.html`). Alte ID-URLs `/produkte/produkt-NN.html` werden in
  `server.js` per **301** auf den Slug umgeleitet (Map aus `products.json`, vor `express.static`).
- **Produkt-ID zur Laufzeit:** kommt aus `<body data-product-id="NN">` (nicht mehr aus dem
  Dateinamen!). `product-gallery-complete.js`, `color-image-selection.js`, `bundle-images-final.js`
  lesen sie von dort (URL-Regex nur noch als Fallback). Interne Links über `productHref(id)`
  (app.js) bzw. `cartProductHref(id)` (cart.js) — beide lösen den Slug aus der Produktliste auf.
- **Bilder:** Galerien lesen aus `produkt bilder/<Name> bilder/<Name> <farbe>.jpg`. Ordnerstruktur
  muss 1:1 zu `products.json` passen (Name-basiert, **unabhängig vom Slug**), sonst brechen
  Galerie/Bundle/Farb-Bridge. SKUs mit `ALI`-Präfix werden außer auf direkten Produkt-URLs
  herausgefiltert (`app.js`). Produkt 21 nutzt „Modell" statt „Farbe".

---

## 5. Datenbank

**PostgreSQL** via `database.js` (`pg`-Pool, Verbindung über `DATABASE_URL`). Tabellen:
`orders` (inkl. Spalten `device` und **`utm_campaign`** — ohne die geht die Herkunft an der Kasse
verloren und der Automat kann keine Bestellung ihrem Beitrag zuordnen), `order_items`,
`receipts`, `order_tracking`, `page_views`, `user_consent_events`, `search_events`,
`newsletter_subscribers`, dazu die **17 `mkt_*`-Tabellen des Marketing-Automaten** (rein additiv
in derselben `SCHEMA`-Liste: `mkt_trends`, `mkt_trend_scores`, `mkt_matches`, `mkt_briefs`,
`mkt_videos`, `mkt_posts`, `mkt_metrics`, `mkt_attribution`, `mkt_jobs`, `mkt_job_events`,
`mkt_arms`, `mkt_rewards`, `mkt_experiments`, `mkt_assets`, `mkt_cost_ledger`,
`mkt_audit_log`, `mkt_config_overrides`) (+ Indizes, + Sequence
`receipt_seq`), werden beim Start
automatisch angelegt (`CREATE TABLE IF NOT EXISTS`; Spalten via `ALTER TABLE … ADD COLUMN IF NOT
EXISTS`). Empfohlen: **Neon** (kostenlos & dauerhaft). Lokal dieselbe `DATABASE_URL` in `.env`.
Ohne `DATABASE_URL` läuft der Shop, aber Bestell-/Beleg-/Tracking-Funktionen sind deaktiviert.
**Kein Migrationssystem** — Schemaänderungen idempotent als `IF NOT EXISTS` in die `SCHEMA`-Liste
in `database.js` hängen (laufen bei jedem Start). (Frühere SQLite-Dateien `*.db` sind Altlasten.)

---

## 6. Umgebungsvariablen

Alle Secrets in `.env` (Backend) und `Marketing/.env` (Marketing). Kategorien:
Stripe (`STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`),
CJ (`CJ_API_KEY`, `CJ_ACCESS_TOKEN`, `CJ_EMAIL`/`CJ_PASSWORD` (nur Rückfall), Warehouses,
`CJ_IOSS_TYPE`/`CJ_IOSS_NUMBER`, `CJ_WALLET_WARNUNG`), Resend (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`),
`EXCHANGE_RATE_API_KEY`, **`DATABASE_URL`** (Neon-Postgres), `ADMIN_USER`/`ADMIN_PASSWORD`
(Admin-Login), sowie `SESSION_SECRET`/`JWT_SECRET`/`ENCRYPTION_KEY`, Versand-/Shop-Defaults
und Analytics-IDs.

> **Secrets:** `.env` ist gitignored und nicht getrackt; `.env.example` listet alle Schlüssel.
> Niemals Secrets hart codieren; immer aus `process.env` lesen. Prod-Werte gehören ins
> **Render-Dashboard** (Render liest nicht `.env`).

---

## 7. Deployment

**Live auf Render** (Free-Plan): ein Node-Web-Service (`render.yaml`) bedient Frontend +
komplette API aus `server.js`. URL: **https://maiosshop.com** (Fallback
`https://maios-shop.onrender.com`). **Kein Auto-Deploy** — `autoDeploy: false`, ausgerollt wird
nur über den grünen Prüflauf (§0 und §3). Node-Version via `NODE_VERSION`/`.nvmrc` (**20.19.0**).

- **Datenbank:** Neon-Postgres über `DATABASE_URL` (im Render-Dashboard gesetzt).
- **Env-Vars:** alle Secrets im **Render-Dashboard → Environment** (Stripe, Resend, CJ,
  ExchangeRate, `DATABASE_URL`, `ADMIN_USER`/`ADMIN_PASSWORD`, Firmendaten/`RECEIPT_ARCHIVE_EMAIL`)
  — nicht aus `.env`.
- **Build/Start:** `npm install` → `npm start`. Bei Dependency-Änderungen vorher
  `npm install --package-lock-only`, sonst zieht Render eine veraltete Lock-Datei.
- **Free-Plan-Haken:** Service schläft nach 15 Min (erster Aufruf ~50 s). Daten bleiben (Neon).
  **Keep-Alive:** `.github/workflows/keep-alive.yml` (jeder Lauf pingt ~13 Min alle 60 s `GET /health`,
  gratis). GitHub-Cron ist „best effort" → für eine echte Garantie zusätzlich **cron-job.org**
  (gratis, 1-Min-Intervall, `https://maiosshop.com/health`) oder **Render Starter (7 $/Monat, kein Sleep)**.
- **Stripe-Webhook:** zeigt im Stripe-Dashboard auf `https://maiosshop.com/stripe-webhook`
  (erledigt — sonst landen Bestellungen nicht in der DB).

---

## 8. Konventionen & Stolperfallen

- **Deutsch** in UI, Logs, Kommentaren, Commits.
- Emojis in `console.log` sind projektweit Standard (✅/⚠️/❌). ~1000 Log-Statements — vor
  Produktion über ein Log-Level dämpfen (siehe Review), aber Stil beim Bearbeiten beibehalten.
- **Skript-Ladereihenfolge** zählt: `app.js` → `cart.js` → Feature-Skripte. Nur **ein**
  `app.js`-Include (sonst Shortcut-Konflikte).
- Preise sind in EUR in `products.json`; Umrechnung serverseitig. IDs immer numerisch vergleichen
  (`Number(p.id) === Number(id)`), wie im Bestandscode.
- **Produkt-URLs:** intern nie `produkt-NN.html` hart verlinken — `productHref(id)` (app.js) /
  `cartProductHref(id)` (cart.js) bzw. `p.slug` nutzen. Neue Produktseite: Slug in `products.json`
  setzen, Datei `produkte/<slug>.html` mit `<body data-product-id="NN">` anlegen. Bei umbenanntem
  Produkt 301-Redirect-Map in `server.js` greift automatisch (liest `slug` aus `products.json`).
- Zwei CSS-Frameworks im Einsatz (Tailwind auf `index.html`, Bootstrap auf Produkt-/Cart-Seiten)
  — beim Bearbeiten das jeweilige Framework der Seite verwenden.
- **Schriften und Icons nie wieder per Google-/CDN-Link einbinden**, sondern
  `<link rel="stylesheet" href="/schriften/schriften.css">` bzw.
  `/schriften/bootstrap-icons/bootstrap-icons.min.css`. Neue Schrift oder neues Gewicht: in
  `schriften/` ergänzen (`schriften/README.md`). `test/schriften-selbst.test.js` meldet Rückfälle.
- Retouren werden bewusst **manuell** genehmigt. Auto-Approve ist per Flag `RETURNS_AUTO_APPROVE`
  gesteuert (Standard: aus). Nur bei `RETURNS_AUTO_APPROVE=true` + Bestellung ≤14 Tage + Grund in
  der Liste greift die Automatik (Stripe-Refund + CJ-Retoure). Details: `RETOUREN-AUTOMATISIERUNG.md`.
- **`fetch` ist nativ** (Node 20): `cj-dropshipping-api.js` + `exchange-rate-service.js` nutzen
  `globalThis.fetch`, `node-fetch` ist entfernt. Node-Version daher **nicht** unter 20 senken
  (sonst fehlt globales `fetch`). `.nvmrc`/`render.yaml`/`package.json engines` sind auf 20 gepinnt.
- **DB ist Postgres** (`pg`), nicht mehr SQLite. Bei `package.json`-Änderungen
  `npm install --package-lock-only` laufen lassen, sonst zieht Render eine veraltete Lock-Datei.
- **Secrets nie committen** — `.env` ist gitignored. Prod-Werte ins Render-Dashboard.

---

## 9. Nützliche Skills (im Cowork/Claude-Umfeld)

**Videos/TikTok: vor jeder Video-Arbeit `Marketing/VIDEO-HANDBUCH.md` lesen** (Regeln, Formate, Ablauf, Werkzeuge, offene Punkte). Stile, Hooks, Bewegungsregeln und Kritiker aus MotionForge (seit 25.11.): `Marketing/cgi/motionforge/README.md`.

**Maßgeblich ist `SKILLS-MAIOS.md`** (wird hier mitgeladen): welcher Skill bei welcher Aufgabe
ohne Nachfrage geladen wird, auch für Videos/TikTok. Die Tabelle darunter ist der ältere Überblick.

@SKILLS-MAIOS.md

Beim Arbeiten an diesem Projekt sind diese Skills typischerweise relevant:

| Skill | Wofür hier |
|---|---|
| **obsidian-markdown** (+ `obsidian-bases`, `json-canvas`, `obsidian-cli`) | Notizen im Maios-Vault schreiben/verlinken (Wiki-Links, Callouts, Bases, Canvas). Nach jeder Sitzung mit Änderungen `notizen/Entscheidungen.md` ergänzen (§10). |
| **frontend-design** | Neue/überarbeitete UI-Komponenten, Produktseiten, Redesign (passt zum Designer-Review). |
| **frontend-slides** | Pitch-/Investoren- oder Marketing-Decks aus dem Shop-Content. |
| **pdf** | Belege/Rechnungen lesen, prüfen, neu generieren (ergänzt `receipt-generator.js`). |
| **xlsx** | Produkt-/Preis-/Bestelllisten als Excel (z. B. aus `excel/Maios Produkte.csv` oder DB-Export). |
| **docx** | Betriebs-Handbücher, AGB/Datenschutz-Entwürfe, Audit-Dokumente als Word. |
| **mcp-builder** | Falls eine CJ-/Stripe-/Resend-Integration als sauberer MCP-Server gekapselt werden soll. |
| **humanizer-deutsch** | Produkttexte/Mails entkitschen, KI-Sprachmuster im deutschen Copy entfernen. |
| **skill-creator** | Eigene wiederkehrende Workflows (z. B. „neue Produktseite anlegen") als Skill formalisieren. |
| **caveman** | Token-sparender Kommunikationsmodus für lange Sessions. |

Document-Skills (pdf/xlsx/docx/pptx) erst **nach** der Recherche laden — zuerst Fakten/Daten
sammeln, dann das Format-Skill für die Ausgabe.

---

## 10. Obsidian — Wissensablage (seit 16.11.2026, ersetzt Graphify)

Graphify stand hier seit dem Sommer als Empfehlung, wurde aber **nie ausgeführt** (kein
`graphify-out/`). Am 16.11. hat Nevio entschieden, stattdessen **Obsidian** zu nutzen.

- **Vault = der Maios-Ordner selbst.** In Obsidian „Ordner als Vault öffnen“ →
  `C:\Users\nevio\Documents\vscode\Maios`. Kein Plugin, kein Login nötig.
- `.obsidian/` (Einstellungen) ist gitignored. `.obsidian/app.json` blendet Bilder, Videos,
  `node_modules/`, Belege und Exporte aus, damit Suche und Graph nur die Doku zeigen.
- **Einstieg:** `notizen/Start.md`, Entscheidungs-Log `notizen/Entscheidungen.md`. Neue Notizen landen in `notizen/` (öffentliches Repo: keine
  Schlüssel, Kundendaten oder `.env`-Inhalte).
- **Quelle der Wahrheit bleiben die Dateien** (`CLAUDE.md`, `products.json`, …). Notizen verlinken
  darauf mit `[[…]]`, sie kopieren nichts heraus.
- **Immer aktuell halten (Pflicht für Claude, seit 16.11.2026):** Am Ende jeder Sitzung, in der
  etwas entschieden, eingebaut, entfernt oder umgestellt wurde, ergänzt Claude ohne Nachfrage:
  1. `notizen/Entscheidungen.md` – neuer Eintrag oben (Datum, was, Link auf die betroffene Datei),
  2. `notizen/Start.md` – Link nachtragen, wenn ein neues Kern-Dokument dazukam oder eins wegfiel,
  3. die betroffene Kern-Datei selbst (`CLAUDE.md` §0, `SKILLS-MAIOS.md`, …), damit Notiz und Datei
     nicht auseinanderlaufen.
  Reine Lese-/Fragesitzungen ohne Änderung brauchen keinen Eintrag. Kein Commit nur dafür: die
  Notizen gehen mit dem nächsten normalen Commit mit (`git add notizen/`).
- **Skills** (kepano/obsidian-skills, MIT, in `.claude/skills/`): `obsidian-markdown` (Wiki-Links,
  Callouts, Eigenschaften), `obsidian-bases` (Tabellen-/Kartenansichten aus Notizen), `json-canvas`
  (Canvas-Dateien), `obsidian-cli` (braucht die geöffnete Obsidian-App mit eingeschalteter CLI; ist seit 16.11. an, Befehl `obsidian` im PATH).
- **Nicht genommen:** das Community-Plugin „Copilot“ mit Claude-Login (Konto in Drittanbieter-Plugin)
  und Obsidian Sync/Publish (kostet).
- Für Code-Zusammenhänge gibt es keinen Graphen mehr: gezielt mit `grep`/Suche arbeiten, bei großen
  Umbauten über den Skill `grossumbau`.

---

## 11. Weitere Reviews / Dokumente in diesem Repo

**Die drei Kern-Dokumente:**
- `CLAUDE.md` — dieser Guide (Architektur, aktueller Stand, Setup, Deployment, Konventionen).
- `CLAUDE-CODE.md` — Backlog für Claude Code: Bug-/Review-Liste mit Status, Aufräumen
  (überflüssige Dateien/Duplikate/toter Code), Ausbau (Aufrufe-Tracking u.a.), Git-Workflow.
- `CLAUDE-DESIGN.md` — alles fürs Design: Design-System, UI/UX, Accessibility, SEO.

**Betriebs-SOPs (Domänen-Handbücher):** `CJ-AUTOMATISIERUNG.md`, `RETOUREN-AUTOMATISIERUNG.md`,
`VERSANDMETHODEN.md`, `KASSENBON-SYSTEM.md`, `EXCHANGE_RATE_SETUP.md`.
