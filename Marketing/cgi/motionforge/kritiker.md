# Unabhängiger Kritiker (aus MotionForge, für Maios)

**Stand 25.11.2026.** Quelle: MotionForge `skills/qa-review/references/critic.md` (MIT, Commit `a7e53df`). Ersetzt bzw.
schärft den „zweiten Prüfer“ aus `maios-video` (Ablauf Schritt 4) und VIDEO-HANDBUCH §6.

## Warum getrennt

Wer gebaut hat, liest seine Absicht in jedes Bild hinein. Ein Prüfer, der **nur die Bilder** bekommt, urteilt wie ein
Zuschauer – auch wie einer mit Ton aus. Darum läuft der Kritiker in einem **frischen Subagenten**: kein Code, keine
Konfiguration, keine Bau-Vorgeschichte, kein Stilname.

## Zwei Prüfer, zwei Aufgaben

| | Zweiter Prüfer (bisher) | Kritiker (neu, aus MotionForge) |
|---|---|---|
| bekommt | Standbilder, Konfiguration/Text, products.json-Auszug, Prüfliste | **nur** Kontaktbogen + Handybogen + 1 Zeile Rahmen |
| prüft | Fakten: Preis, Namen, Farben, Tabuwörter, erfundene Funktionen | Wirkung: Versteht man es ohne Ton? Wohin schaut das Auge? Sieht etwas generiert aus? |
| wann | nach den Standbildern | nach der eigenen Fehlerliste, **vor** dem fertigen Rendern |

Beide laufen. Der Kritiker ersetzt den Faktenprüfer nicht, weil er die Fakten absichtlich nicht kennt.

## Was der Kritiker bekommt

```
py Marketing/cgi/pruefung/kontaktbogen.py <ordner mit still_*.jpg>                 # Standbilder je Einstellung: Anfang, Mitte, Ende
py Marketing/cgi/pruefung/kontaktbogen.py <entwurf.mp4> --handy                    # 1 Bild pro Sekunde in 360 px
```
Dazu höchstens 4 Standbilder in voller Größe (nur Stellen, bei denen der Bauende unsicher ist) und diesen Rahmen:
Format 9:16, TikTok, Zielgruppe in einer Zeile, Sprache Deutsch. **Nichts sonst.**

Ohne Subagent (z. B. in einer Umgebung ohne Agent-Werkzeug): Kritiker auslassen und im Liefer-Paket sagen
„kein unabhängiger Kritiker möglich“. **Nicht selbst den Kritiker spielen.**

## Auftrag (Klammern füllen, sonst unverändert senden)

```
Du prüfst ein kurzes Video, das du noch nie gesehen hast. Du hast es nicht gemacht und hast keine weiteren
Informationen. Sieh dir diese Bilder an:
- <pfad>/kontaktbogen.jpg : je Einstellung erstes, mittleres und letztes Bild, in Reihenfolge, mit Zeitstempel.
- <pfad>/..._handy.jpg    : ein Bild pro Sekunde in Handygröße.
[- <pfad>/still_<t>.jpg   : einzelne Bilder in voller Größe, optional]

Format: 9:16. Plattform: TikTok. Zielgruppe: <eine Zeile>. Sprache der Bildtexte: Deutsch.
Hinweis: Oben links stehen immer „Werbung“ und ein Produktwort – das ist Pflicht, kein Fehler.

Antworte in dieser Reihenfolge, kurz:

A. Nur aus den Bildern, in drei Zeilen: Worum geht es, für wen ist es, und was soll der Zuschauer tun?

B. Bild 0: Wüsste jemand, der nur das erste Bild sieht, was das Video verspricht? ja/nein + warum.
   Ist in Bild 0 ein echtes Produkt zu sehen? ja/nein.

C. Für jedes Bild OK oder FIX mit einer Zeile. Achte auf:
   - Text, der abgeschnitten, überlappend, auf Handygröße zu klein oder zu kontrastarm ist;
   - Text oder wichtige Dinge dort, wo die App ihre Knöpfe und Beschriftungen hat (rechter Rand, unteres Fünftel, oberer Rand);
   - Text, der auf dem Produkt liegt;
   - eine Einstellung, deren erstes Bild nichts Lesbares zeigt;
   - zwei Dinge, die um Aufmerksamkeit kämpfen, oder nichts, das dem Auge sagt, wohin;
   - benachbarte Einstellungen mit gleichem Aufbau (gleiche Textstelle, gleiche Karte, gleicher Auftritt);
   - Farben, die nicht zum Rest passen; Lila-/Blau-Verläufe, Gitter-Hintergründe, Leuchteffekte, alles mittig, Emojis als Symbole;
   - Produkte, Logos oder Oberflächen, die gezeichnet oder unecht wirken, wo man ein echtes Foto erwartet;
   - Dinge, die in der Luft hängen, obwohl sie liegen oder gehalten werden müssten (schwebende Teile);
   - Bilder, in denen sich gar nichts bewegt (stehendes Bild mitten im Video);
   - Zeichen in einer anderen Schrift als ihre Nachbarn (fehlende Buchstaben, z. B. ä/ö/ü/ß/€);
   - Rabatt-Optik: Streichpreise, Countdown, „nur heute“, „Bestseller“;
   - ein letztes Bild, das den Gedanken nicht abschließt (Preis, Versand, „Link im Profil“ fehlen).

D. Die schwächste Einstellung und der eine Grund.

Kein Lob. Kein neues Konzept, kein Umschreiben des Videos. Nenne den Fehler und das Bild.
```

## Antwort verwenden

1. Teil A mit dem echten Vorhaben vergleichen. Konnte der Kritiker nicht sagen, worum es geht oder was man tun soll,
   funktioniert die Geschichte ohne Ton nicht → Bildtexte und Hauptbilder ändern, nicht die Bewegungskurven.
2. B „nein“ = Fehler (Hook muss in Bild 0 stehen, echtes Produkt in der ersten Sekunde).
3. Jedes FIX wird behoben **oder** in einer Zeile beantwortet (warum es kein Fehler ist). Keinen zweiten Kritiker starten,
   um eine andere Meinung zu bekommen.
4. Zweite Runde nur, wenn mehr als ein Drittel der Bilder FIX hatte oder eine Einstellung neu gebaut wurde.
5. Im Liefer-Paket: „Kritiker: ja/nein · FIX: n · behoben: n · beantwortet: n“.

---
© 2026 motionforge contributors, MIT (`LICENSE-motionforge.txt`). Maios-Fassung: Claude, 25.11.2026.
