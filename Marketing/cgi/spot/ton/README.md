# Ton für Videos mit eigener Musik (seit 25.12.2026)

Musik und Geräusche, die genau auf die Handlung eines Videos geschrieben sind. Läuft in der Cloud, ohne PC und kostenlos.

| Skript | Konfiguration | Klang |
|---|---|---|
| `anleitung.py` | `86_kapsel-kaffeepresse_anleitung.json` | gezupfte Streicher, Marimba, Papier, Wasser, Stempel |
| `roentgen.py` | `roentgen_paketraetsel.json` | Kontrabass, Vibraphon, Bläser, Scanner, Katze |
| `pixelspiel.py` | `113_stirnlampe_pixelspiel.json` | Spielkonsole, zur Schlusskarte echte Instrumente |
| `lichtwort.py` | `lichtwort_lampen.json` | Vibraphon, Harfe unter Wasser, Disco mit Streichern |

`mischung.py` hat die Geräusche, legt die Stimme auf ihre Sekunden, senkt die Musik ab und bringt alles auf −14 LUFS.
`konsole.py` macht den Klang der alten Spielkonsole. Die Skripte lesen ihre Zeiten aus der Konfiguration des Videos. Musiknoten
stehen dagegen auf festen Sekunden: Wer die Zeiten stark ändert, muss die Musik mitziehen.

## Aufruf

```bash
git clone --depth 1 https://github.com/lemomo-ai/lemo-opuscar ~/lemo        # Sampler, Code unter MIT-Lizenz
python3 -m venv ~/lemo/.venv && ~/lemo/.venv/bin/pip install numpy scipy soundfile soxr
LEMO=~/lemo ~/lemo/.venv/bin/python Marketing/cgi/spot/ton/anleitung.py stimme.flac ton.wav
python3 Marketing/cgi/lib/finish.py bild.mp4 ton.wav ziel.mp4 --titel 0
```

Beim ersten Lauf lädt der Sampler die benutzten Instrumente nach (rund 700 MB, nicht ins Repo legen). Das Skript druckt, wie
viel dB jeder Satz über Musik und Geräuschen liegt. Steht dort weniger als 5, den Satz anhören und die Musik stärker absenken.

## Stimme

`stimme.flac` ist die fertige Spur, jeder Satz schon auf seiner Sekunde. Die drei Spuren vom 25.12.2026 liegen bei den Videos im
Projektordner (`videos/<name>/stimme.flac`), die Sätze mit Zeiten in `../<konfiguration>.stimme.json`. Für eine neue Aufnahme
(`../../lib/stimme_google.py`, kostenlos) legt `mischung.stimme(aufnahme, schnitte, dauer)` die Sätze auf ihre Plätze.

## Rechte

Musik und Geräusche sind selbst geschrieben, beides darf in Werbung. Die Instrumente im Sampler stammen aus CC0-Sammlungen
(VSCO 2 CE, VCSL, Karoryfer). **Nicht benutzen:** `piano` und `drum_kit`, die stehen unter CC BY und verlangen eine
Namensnennung. Vor neuen Instrumenten `sampler.credits([...])` fragen, dort muss „CC0“ stehen.
