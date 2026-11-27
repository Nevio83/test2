---
name: stimme
description: Maios: Sprecherstimme für ein Video mit der lokalen VoiceStudio-App auf Nevios PC erzeugen (MOSS-TTS-Nano, Profil Thorsten CC0). Nutzen bei Stimme, Voiceover, Sprecher, Erzähler, vertonen, Text einsprechen. Läuft nur am PC.
---

# stimme – Sprecherstimme aus VoiceStudio (nur am PC)

Erzeugt die Stimme für Maios-Videos (vor allem Format W, Skill `maios-wissen`) mit der lokalen App **VoiceStudio** auf Nevios Laptop. Kostenlos, kommerziell erlaubt, nicht Nevios eigene Stimme. Gemeinsame Videoregeln: Skill `maios-video`.

## 0. Nur am PC – zuerst prüfen
Der Skill braucht eine Shell **auf Nevios PC** (Claude Code / Desktop-App lokal auf dem Laptop, oder ein funktionierendes `device_bash`). VoiceStudio hört nur auf `127.0.0.1:3900`, eine Cloud-Sitzung kommt da nicht ran.
- Keine Shell auf dem PC? **Abbrechen**, ein Satz an Nevio: „Stimme geht nur am PC: öffne VoiceStudio und starte das in Claude Code auf dem Laptop.“ Text und Satzliste darfst du trotzdem schon vorbereiten.
- **Kein Ersatz** ohne Nevios Ja: keine Cloud-TTS, keine TikTok-Sprachausgabe, keine alte Piper-Stimme (`lib/stimme.py`).

## 1. Fest eingestellt
- App: VoiceStudio v0.5.8 (AGPL), Engine **MOSS-TTS-Nano** (Apache-2.0, „Kommerziell OK“), Profil **„Thorsten CC0“**, `profile_id` **55f1d935**, Sprache `de`.
- **OmniVoice nie** (CC-BY-NC, nicht kommerziell) – auch nicht die App-Seite „Designen“. Das Skript bricht ab, wenn die Antwort OmniVoice meldet.
- **Nie `clone_voice` oder `design_voice`**, keine echten Personen nachklonen, nicht Nevios Stimme.
- Werkzeug: `node Marketing/cgi/lib/stimme_vs.mjs` (Node ≥ 20, ffmpeg, keine Pakete). Es spricht direkt mit VoiceStudios MCP-Server und schreibt die WAVs selbst. **Nicht** die MCP-Werkzeuge `generate_speech` direkt aufrufen: deren Antwort enthält `wav_base64` und flutet den Kontext.

## 2. Ablauf
1. **VoiceStudio läuft?** `node Marketing/cgi/lib/stimme_vs.mjs pruefen`
   - „nicht erreichbar“ → Nevio bitten, VoiceStudio zu öffnen, ~10 s warten, nochmal.
   - Zeigt die Werkzeuge und ihre Felder. Ist `generate_speech` anders aufgebaut als erwartet (kein Textfeld, kein `profile_id`), Ausgabe an Nevio und das Skript anpassen, nicht raten.
   - Profil unsicher? `… stimmen` zeigt die Profile, `--profil <id>` setzt ein anderes.
2. **Sprechertext** in eine Datei, **ein Satz je Zeile** (`#` = Kommentar), z. B. `<scratch>/<videoname>.txt`:
   - Inhalt nur aus `products.json`, Regeln aus `Marketing/config/brand_voice.md` und `compliance_rules.json` (kein Heilversprechen, keine Superlative, keine vorgetäuschte Knappheit). Bei Massagepistole und Körperfettwaage nichts zu Schmerz/Heilung/Gesundheit.
   - **Keine Preise sprechen.** Zahlen, Einheiten und Abkürzungen ausschreiben („dreihundertfünfzig Milliliter“, „zum Beispiel“), Fremdwörter nach Gehör schreiben, wenn die Aussprache sonst kippt.
   - Kurze Sätze (≤ 15 Wörter), W-Video 75–110 Wörter gesamt.
3. **Erzeugen:** `node Marketing/cgi/lib/stimme_vs.mjs text <text.txt> <videoname> --tempo 1.06`
   - Ergebnis in `Marketing/videos/rohmaterial/eigenes/stimme/<videoname>/`: `s01.wav …` (je Satz), `<videoname>.wav` (alles, 0,25 s Pause dazwischen, `--pause`), `<videoname>.woerter.json` (Satzstarts gemessen, Wortzeiten nach Silben geschätzt; Feld `untertitel` passt direkt ins `untertitel` der Spot-Konfiguration).
   - `--tempo 1.06` war beim Kaffeemühlen-Video gut. Rechenzeit ~3 s je 1 s Sprache auf der CPU; **der erste Satz nach dem App-Start dauert ~3 min** (Modell lädt). Standardgrenze 600 s je Satz (`--zeit`).
   - Einzelne Sätze neu (Nevio sagt „Satz 3 klingt komisch“): Zeile in der Textdatei anpassen, dann derselbe Befehl mit `--nur 3` (mehrere: `--nur 3,5`). Die übrigen `s0X.wav` bleiben, Gesamt-WAV und Wortzeiten werden neu gebaut.
4. **Messen:** `py Marketing/cgi/spot/ton_check.py <videoname>.wav` (Lautheit, Spitzen, Stille, Wellenform als Bild). Auffällig: Geräusch am Satzende, abgeschnittene Wörter, Satz deutlich länger als erwartet (Modell hängt).
5. **Nevio anhören lassen – Pflicht vor dem Einbau.** Claude kann Aussprache und Klang nicht beurteilen. Pfad der Gesamt-WAV nennen und fragen: „Passt die Stimme? Welche Sätze neu?“ Erst nach seinem Ja weiter.
6. **Ins Video:** Szenen auf die Satzstarts aus `woerter.json` legen, dann
   `py Marketing/cgi/spot/spot_ton.py <x>.events.json Marketing/musik/cinematic_soft_96bpm.mp3 <scratch>/ton.wav --spur <videoname>.wav --spur-ab 0.3 --musik-db -10 --ducking 12 --sfx-db -6`
   → `py Marketing/cgi/lib/finish.py <bild>.mp4 <scratch>/ton.wav <ziel>.mp4 --titel <s> --maxrate 1700k`. Musik nur aus `Marketing/musik/` mit `gewerblich_erlaubt: true`.
7. **Kennzeichnung:** KI-Stimme → beim Upload **„KI-generiert“** setzen. Nevio das im Liefer-Paket ausdrücklich sagen. Stimme und Profil im `_hinweis` der Spot-Konfiguration notieren.

## 3. Ohne Skript (Rückfall)
Klappt der MCP-Weg nicht: Nevio erzeugt die Sätze in VoiceStudio selbst (Profil „Thorsten CC0“, Engine MOSS-TTS-Nano). „Speichern unter“ ist kaputt – die Dateien liegen automatisch in `%APPDATA%\OmniVoice\outputs\<id>.wav`. Von dort nach `Marketing/videos/rohmaterial/eigenes/stimme/<videoname>/` kopieren, Länge mit `ffprobe` messen.

## 4. Fallen (Details: `Marketing/UEBERGABE-CLAUDE-CODE.md` §8)
- **Ladefehler `'set' + 'list'`**: Claudes Patch in `…\AppData\Local\Programs\voicestudio\resources\backend\engines\moss_tts_nano_subprocess\main.py` (Sicherung `main.py.bak_claude`). **Ein VoiceStudio-Update überschreibt ihn.** Update nur mit Nevios Ja.
- Nach einem Patch VoiceStudio **ganz beenden und neu starten**.
- Synthese-Knopf hängt auf „Laden…“ → **Strg+R** in der App, 1–2 min warten.
- Fragt die App nach OmniVoice: nicht herunterladen. Bei Lizenzdialogen nur „Schließen“, nie „Annahme zurückziehen“.
- `transcribe` (Whisper Tiny, 0,1 GB) ist nicht installiert – genauere Wortzeiten nur nach Nevios Ja.

## 5. Nicht ohne Nevios Ja
VoiceStudio updaten, Modelle herunterladen (Whisper Tiny, CosyVoice), Build Tools installieren, ein anderes Profil oder eine andere Engine nehmen, Stimme ohne sein Anhören verbauen.
