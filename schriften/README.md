# Schriften und Icons, selbst ausgeliefert

Seit dem 20.10.2026 (Punkt 60 in `Marketing/VideosVerbessern.html`). Vorher kamen
beide von fremden Servern:

| was | vorher | jetzt |
|---|---|---|
| Inter, Outfit, Manrope, Marcellus | `fonts.googleapis.com` + `fonts.gstatic.com` | `schriften/schriften.css` + 8 × `.woff2` |
| Bootstrap Icons 1.11.3 | `cdn.jsdelivr.net` | `schriften/bootstrap-icons/` |

Seit dem 04.12.2026 (Rebrand, Branch `rebrand`) kommen sechs Familien für die
Startseiten-Designs dazu, gleich von hier statt von Google: **Besley** (auch
kursiv) und **Libre Franklin** für *Katalog*, **Chivo** und **Chivo Mono** für
*Datenblatt*, **Gabarito** und **Figtree** für *Kariert* — 14 × `.woff2`,
zusammen 345 KB. Der Browser lädt davon nur, was das gewählte Design benutzt.

**Warum:** Auf dem Handy hielten genau diese beiden fremden Stylesheets die
Darstellung auf (eigene Verbindung je Server, das eigene CSS war nach 0,6 s da,
die fremden nach 1,7 und 2,0 s). Und Google Fonts übertrug bei jedem
Seitenaufruf die Adresse des Besuchers an Google — ohne Einwilligung und ohne
Erwähnung in der Datenschutzerklärung.

Bootstrap selbst (`bootstrap.min.css`, `bootstrap.bundle.min.js`) und `chart.js`
im Admin-Bereich kommen weiter von jsdelivr — sie waren nicht Teil dieser
Umstellung.

## Was hier liegt

- `schriften.css` — eine `@font-face`-Regel je Familie, Stil und Zeichensatz.
  Nur **latin** und **latin-ext**; Deutsch braucht nichts anderes. Alle
  Familien außer Marcellus sind **variable Schriften**: eine Datei je
  Zeichensatz deckt alle Gewichte ab, deshalb steht ein Bereich
  (`font-weight: 400 800`) statt einer Regel je Gewicht. Kursiv gibt es nur
  bei Besley (eigene Dateien `besley-italic-…`). Der Browser lädt eine Datei
  erst, wenn die Seite die Familie benutzt **und** ein Zeichen aus ihrem
  Bereich vorkommt.
- `OFL.txt` — Lizenztext der SIL Open Font License 1.1 mit den
  Copyright-Zeilen aller zehn Familien.
- `bootstrap-icons/` — `bootstrap-icons.min.css` unverändert aus dem Paket,
  daneben `fonts/` mit `.woff2` und `.woff` (die relativen Verweise im CSS
  zeigen dorthin).

- `bootstrap-icons/fonts/shop-symbole.woff2` (seit 23.12.2026): nur die 48 Symbole, die auf Kundenseiten vorkommen,
  4 KB statt 130 KB. Eingebunden in `marke.css` mit `unicode-range`; für jedes andere Symbol holt der Browser von
  selbst die ganze Datei. Neu bauen, wenn ein Symbol dazukommt (einmalig, nichts davon gehört ins Projekt):
  `pip install fonttools brotli`, dann im Ordner `bootstrap-icons/fonts/`
  `pyftsubset bootstrap-icons.woff2 --unicodes=<Liste aus marke.css + neues Symbol> --flavor=woff2 --no-hinting --desubroutinize --output-file=shop-symbole.woff2`
  und die Liste in `marke.css` ergänzen.

## Lizenzen

- Alle zehn Familien: **SIL Open Font License 1.1**. In den Metadaten jeder
  `.woff2`-Datei stehen Copyright und Lizenz-Adresse, aber nicht der
  Lizenztext; den verlangt die Lizenz beim Weitergeben, deshalb liegt er mit
  allen Copyright-Zeilen in `OFL.txt` (die Datei wird mit ausgeliefert).
- Bootstrap Icons: **MIT**, Lizenztext in `bootstrap-icons/LICENSE`, Hinweis
  im Kopf von `bootstrap-icons.min.css`.

## Neu bauen

Die Google-CSS mit Browser-Kennung abrufen (ohne sie liefert Google kein WOFF2):

```
https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&family=Manrope:wght@300;400;500;600;700;800&family=Marcellus&family=Outfit:wght@400;500;600;700;800;900&display=swap
https://fonts.googleapis.com/css2?family=Besley:ital,wght@0,400..800;1,400..800&family=Chivo:wght@400..800&family=Chivo+Mono:wght@400..800&family=Figtree:wght@400..800&family=Gabarito:wght@400..800&family=Libre+Franklin:wght@400..800&display=swap
```

Daraus je Familie die Blöcke `/* latin */` und `/* latin-ext */` nehmen; alle
Gewichte einer Familie zeigen auf **dieselbe** Datei. Die Dateien heißen hier
`<familie>[-italic]-<zeichensatz>.woff2`. Den Lizenztext für `OFL.txt` gibt es
je Familie im Repository `google/fonts` (`ofl/<familie>/OFL.txt`). Bootstrap Icons:
`https://cdn.jsdelivr.net/npm/bootstrap-icons@1.11.3/font/` (CSS + `fonts/`).

Wer eine neue Schrift oder ein neues Gewicht einbaut: hier eintragen, nicht
wieder einen Google-Link in eine Seite setzen — `test/schriften-selbst.test.js`
meldet das.
