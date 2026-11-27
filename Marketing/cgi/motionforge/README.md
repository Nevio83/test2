# MotionForge – Maios-Fassung

**Stand 25.11.2026.** Eingebaut auf Nevios Wunsch („bau das für /maios-video ein, so gut und detailliert es geht“),
nachdem er ein TikTok über MotionForge geschickt hat (@jackroberts____, Sichtung in `Marketing/cgi/vorbilder.md`).

**Was MotionForge ist:** ein Open-Source-Werkzeugkasten (MIT) von Aykut Üçeş, mit dem ein Coding-Agent Motion-Design-Videos
in Code baut: Brief → Hook → Skript → Stimme → Stil → Szenen → Render → Prüfung → Lieferung. 100 Stile in 20 Kategorien,
16 Vorlagen, Prüfwerkzeuge, ein unabhängiger Kritiker. Standard-Motor HyperFrames (HTML + GSAP). Repo:
https://github.com/aykutucesai/motionforge, durchgesehen auf Commit `a7e53df` (03.11.2026).

**Was wir NICHT gemacht haben – und warum:**
- **Kein Plugin installiert, kein Code von dort ausgeführt.** Das Repo war bei der Durchsicht ganz neu (8 Sterne, 5 Commits).
  Seine Skills würden über unseren liegen und eigene Regeln mitbringen (z. B. Beispieldaten erlaubt, Stimme Standard).
- **Kein GSAP, kein HyperFrames, kein Playwright** (alle Vorlagen von MotionForge brauchen GSAP aus npm, die Prüfwerkzeuge
  Playwright). Neue Pakete nur mit Nevios Ja. Stattdessen läuft alles über unseren eigenen Weg: Vorlage mit
  `window.__frame(t)` + `render_spot.mjs` (installiertes Chrome + ffmpeg).
- **Nicht übernommen:** KI-Avatare/Lippensynchron (fal.ai, Wiro – kostenpflichtig, Gesichter), 3D-Figuren, Remotion,
  bezahlte Stimmen, Beispieldaten, Stile mit Personen, Rabatt-Optik oder verworfenen Looks (siehe `stile.md`).

## Was übernommen wurde

| Datei | Inhalt | aus MotionForge |
|---|---|---|
| `stile.md` | alle 100 Stile mit Urteil für Maios, Übersetzungsregeln auf Editorial Dark, Steckbriefe für 2 neue Vorlagen + 8 Kandidaten | `skills/style-library` |
| `hooks.md` | 8 Hook-Typen mit Maios-Beispielen, 8 Erzählformen → Maios-Formate, Behauptungsliste, **eine** Tabuliste (Maios + MotionForge-„KI-Sprech“), Schlusszeilen, Zahlen für die Stimme | `skills/script-and-hooks`, `references/story-formats.md`, `i18n/de.md` |
| `handwerk.md` | Zeit, Kurven, Bild, Lesezeit, Kontrast (nachgerechnet), „sieht generiert aus“-Liste, Determinismus, Klang | `references/motion-craft.md` |
| `kritiker.md` | unabhängiger Kritiker-Subagent: Auftrag auf Deutsch, Maios-Prüfpunkte, Umgang mit der Antwort | `skills/qa-review/references/critic.md` |
| `../pitch.md` (26.11.) | Pitch-Runde (3 Vorschläge vor jedem Video), Geschichten-Rezept, Kamera-Drift in allen Vorlagen | Story-Shorts-Sichtung, nicht MotionForge |
| `LICENSE-motionforge.txt` | MIT-Lizenztext (Pflicht bei Übernahme) | `LICENSE` |
| `../spot/edel.html` + `85_oel-spruehflasche-glas_edel.json` | neue Vorlage „Edel“ (Stil `luxury-product`) | Steckbrief, eigener Code |
| `../spot/katalog.html` + `katalog_wichteln.json` | neue Vorlage „Katalog“ (Stil `catalog-grid`) | Steckbrief, eigener Code |
| `../spot/freistellen.py` | neue Option `"glas"`: leeres Glas wird teildurchsichtig statt milchig weiß | eigener Code |
| `../pruefung/text_check.mjs` | Text-Prüfung: abgeschnitten, überlappend, Sperrzonen, Schriftgröße, Lesezeit, Hook in Bild 0 | nach `tools/textcheck.mjs` + `readcheck.mjs` |
| `../pruefung/video_check.py` | Technik-Prüfung: Datenstrom, Dauer, Schwarzbilder, Blitze, Lautheit, 10 MB, Fassung ohne Musik | nach `qa-review` T1–T4, A1 |
| `../pruefung/kontaktbogen.py` | Kontaktbogen mit Zeitstempeln, Sperrzonen, Handygröße, 3:4-Titelbildrahmen | nach `tools/contact_sheet.py` |

Alle Werkzeuge laufen **ohne neue Pakete** (Node ≥ 22, Chrome, ffmpeg, Python mit Pillow – alles auf Nevios Laptop).

## Prüfablauf (ergänzt `maios-video` Schritt 4)

```
# 1. Text im Entwurf prüfen (vor dem fertigen Rendern, ~1–3 min)
node Marketing/cgi/pruefung/text_check.mjs Marketing/cgi/spot/<cfg>.json --seite Marketing/cgi/spot/<vorlage>.html

# 2. Standbilder + Kontaktbogen ansehen
node Marketing/cgi/spot/render_spot.mjs <cfg>.json --seite <vorlage>.html --stills 0,0.5,1.5,3,<je Einstellung>,<Ende> --dir <scratch>
py Marketing/cgi/pruefung/kontaktbogen.py <scratch> --sperrzonen

# 3. Zweiter Prüfer (Fakten) + Kritiker (Wirkung, kritiker.md) – beide als frische Subagenten

# 4. Fertiges Video technisch prüfen
py Marketing/cgi/pruefung/video_check.py Marketing/videos/geschnitten/<datei>.mp4 --ohne-musik Marketing/videos/geschnitten/<datei>_ohne_musik.mp4
py Marketing/cgi/pruefung/kontaktbogen.py Marketing/videos/geschnitten/<datei>.mp4 --handy
```

`text_check` meldet FEHLER (muss weg) und WARNUNG (bewusst entscheiden). Lesezeit ist nur Warnung, weil Maios-Einstellungen
≤ 2 s sind – Antwort darauf ist kürzerer Text, nicht längere Einstellungen.

## Getestet am 25.11.2026 (im Cloud-Container, Chrome 1080×1920)

| Prüfung | Ergebnis |
|---|---|
| `edel.html` + 85 | rendert (353 Bilder, 0,2 s/Bild), `text_check` 0 Fehler, `video_check` 0 Fehler (−14,4 LUFS, −2,8 dBTP, 3,7 MB) |
| `katalog.html` + 4 Produkte | rendert (367 Bilder), `text_check` 0 Fehler, `video_check` 0 Fehler (−14,3 LUFS, 6,4 MB) |
| `text_check` an `zerlegt.html` + 58 (von Nevio abgenommen) | findet echte Kleinigkeiten: kein großer Hook-Text in Bild 0 (Titel blendet erst ein), Versandhinweis 27 px (< 28). **Nicht geändert** – abgenommenes Video, Entscheidung bei Nevio. |
| `video_check` allgemein | alle Maios-Renders tragen die Farbkennung BT.601 (`bt470bg`) statt BT.709, weil `render_spot.mjs` JPEG-Bilder an ffmpeg gibt. Nur Warnung; Vorschlag: in `render_spot.mjs` `-vf scale=out_color_matrix=bt709 -colorspace bt709 -color_primaries bt709 -color_trc bt709` ergänzen (nicht umgesetzt, betrifft alle Vorlagen). |

Testvideos (nicht im Repo, Zwischenstand für Nevio): `85_oel-spruehflasche-glas_edel_TEST.mp4`, `katalog_wichteln_TEST.mp4`.
Beide **noch nicht von Nevio abgenommen**. Hooks selbst geschrieben: OmniRoute (localhost:20128) war nicht erreichbar (laut Entscheidungen.md seit 25.11. durch FreeLLMAPI ersetzt).

## Lizenz

MotionForge © 2026 motionforge contributors, MIT. Übernommene Texte sind übersetzt und angepasst, übernommene Prüflogik
neu geschrieben; jede Datei nennt die Quelle. Die MIT-Lizenz verlangt, den Lizenztext beizulegen: `LICENSE-motionforge.txt`.
GSAP, HyperFrames, Remotion, three.js werden **nicht** mitgeliefert.
