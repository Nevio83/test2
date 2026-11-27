"""Schnitt-Analyse: zerlegt ein Video in Einstellungen und misst Tempo – für Vorbild-Videos (nur ansehen) und eigene Clips.

   py Marketing/cgi/pruefung/schnitt_analyse.py <video.mp4> [--schwelle 0.3] [--bogen bogen.jpg] [--json bericht.json]

Misst mit ffmpeg (Szenenerkennung, kein Zusatzpaket außer numpy + Pillow):
  - jede Einstellung mit Anfang, Ende, Länge und Bewegung (mittlere Bildänderung, 0 = steht, > 6 = viel los)
  - Ø Einstellungslänge, Schnitte pro Sekunde, erster Schnitt, längste Einstellung
  - Kontaktbogen: ein Bild aus der Mitte jeder Einstellung mit Zeit und Länge
und vergleicht mit den Maios-Regeln (Marketing/cgi/README.md „Regeln ab 28.10.2026“):
  eine Einstellung höchstens 2 s, Video 7–9 s (Loop) bzw. bis ~15 s, erster Wechsel in den ersten 2 s.

Wofür: Ein fremdes Vorbild-Video wird NUR vermessen (Tempo, Aufbau, Rhythmus), nie geschnitten oder
in einem Maios-Video verwendet. Die Erkenntnisse gehen in eigenen Worten nach Marketing/cgi/vorbilder.md.
Bei eigenen Renders zeigt das Werkzeug, ob der Rhythmus trägt (Kamerafahrten ohne harten Schnitt
zählen nicht als Schnitt – dafür ist die Bewegungsspalte da).
"""
import argparse, json, re, subprocess, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont

MAX_EINST = 2.0       # s, Maios-Regel
ERSTER_SCHNITT = 2.0  # s, spätestens hier soll etwas wechseln (Hook-Phase)


def dauer_von(v):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', v], capture_output=True, text=True)
    if not r.stdout.strip():
        sys.exit(f'Video nicht lesbar: {v}')
    return float(r.stdout.strip())


def schnitte(v, schwelle):
    """Zeitpunkte harter Schnitte (ffmpeg select=gt(scene,…))."""
    r = subprocess.run(['ffmpeg', '-nostdin', '-v', 'info', '-i', v, '-vf', f"scale=270:-2,select='gt(scene,{schwelle})',showinfo", '-an', '-f', 'null', '-'],
                       capture_output=True, text=True)
    return [float(m) for m in re.findall(r'pts_time:([0-9.]+)', r.stderr)]


def bewegung(v, fps=10, w=135, h=240):
    """Mittlere Änderung zwischen Nachbarbildern (Graustufen, 0–255), je Bild bei fps."""
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-i', v, '-vf', f'fps={fps},scale={w}:{h},format=gray', '-f', 'rawvideo', '-'],
                         capture_output=True).stdout
    a = np.frombuffer(raw, np.uint8).reshape(-1, h, w).astype(np.int16)
    d = np.abs(np.diff(a, axis=0)).mean(axis=(1, 2))
    return np.concatenate([[0.0], d]), fps


def bild_bei(v, t, w=216, h=384):
    raw = subprocess.run(['ffmpeg', '-nostdin', '-v', 'error', '-ss', f'{t:.3f}', '-i', v, '-frames:v', '1', '-vf', f'scale={w}:{h}:force_original_aspect_ratio=decrease,pad={w}:{h}:(ow-iw)/2:(oh-ih)/2', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
                         capture_output=True).stdout
    if len(raw) < w * h * 3:
        return Image.new('RGB', (w, h), (30, 30, 30))
    return Image.frombytes('RGB', (w, h), raw[:w * h * 3])


def bogen(v, einst, ziel):
    w, h, sp = 216, 384, 6
    n = len(einst)
    cols = min(n, 8)
    rows = (n + cols - 1) // cols
    B = Image.new('RGB', (cols * (w + sp) + sp, rows * (h + 44 + sp) + sp), (13, 12, 11))
    dr = ImageDraw.Draw(B)
    try:
        f = ImageFont.truetype('DejaVuSans-Bold.ttf', 18)
    except OSError:
        f = ImageFont.load_default()
    for i, e in enumerate(einst):
        x, y = sp + (i % cols) * (w + sp), sp + (i // cols) * (h + 44 + sp)
        B.paste(bild_bei(v, (e['von'] + e['bis']) / 2), (x, y))
        farbe = (230, 90, 70) if e['laenge'] > MAX_EINST else (216, 181, 108)
        dr.text((x + 4, y + h + 4), f"{i + 1:02d}  {e['von']:.2f}s", fill=(245, 240, 230), font=f)
        unten = f"Teil einer {e['laenge']:.1f}s-Einst." if e.get('teil') else f"{e['laenge']:.2f}s · Bew. {e['bewegung']:.1f}"
        dr.text((x + 4, y + h + 24), unten, fill=farbe, font=f)
    B.save(ziel, quality=85)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('video')
    ap.add_argument('--schwelle', type=float, default=0.3, help='Szenen-Schwelle 0–1 (kleiner = mehr Schnitte; 0,3 passt meist, bei weichen Blenden 0,2)')
    ap.add_argument('--bogen', default=None)
    ap.add_argument('--json', default=None)
    a = ap.parse_args()

    D = dauer_von(a.video)
    cuts = [t for t in schnitte(a.video, a.schwelle) if 0.15 < t < D - 0.1]
    grenzen = [0.0] + cuts + [D]
    bew, fps = bewegung(a.video)
    einst = []
    for von, bis in zip(grenzen, grenzen[1:]):
        if bis - von < 0.08:
            continue
        i0, i1 = int(von * fps) + 1, max(int(von * fps) + 2, int(bis * fps))
        m = float(bew[i0:i1].mean()) if i1 > i0 and i0 < len(bew) else 0.0
        einst.append({'von': round(von, 2), 'bis': round(bis, 2), 'laenge': round(bis - von, 2), 'bewegung': round(m, 2)})

    # Taktpunkte: Bewegungsspitzen (auch ohne harten Schnitt – Kamerafahrt, Teil springt ab, Text kommt)
    sw = max(float(np.median(bew)) * 2.0, 1.0)
    takt = []
    for i in range(1, len(bew) - 1):
        if bew[i] >= sw and bew[i] >= bew[i - 1] and bew[i] >= bew[i + 1]:
            t = round(i / fps, 2)
            if takt and t - takt[-1] < 0.4:
                if bew[i] > bew[int(takt[-1] * fps)]:
                    takt[-1] = t
                continue
            takt.append(t)
    L = [e['laenge'] for e in einst]
    bericht = {
        'video': a.video, 'dauer': round(D, 2), 'einstellungen': len(einst), 'schnitte': len(einst) - 1,
        'schnitte_pro_s': round((len(einst) - 1) / D, 2), 'ø_laenge': round(float(np.mean(L)), 2),
        'median_laenge': round(float(np.median(L)), 2), 'laengste': round(max(L), 2),
        'erster_schnitt': round(einst[1]['von'], 2) if len(einst) > 1 else None,
        'ø_bewegung': round(float(bew.mean()), 2), 'taktpunkte': takt, 'liste': einst,
    }

    print(f"{a.video}\n  Dauer {D:.2f} s · {len(einst)} Einstellungen · {bericht['schnitte_pro_s']} Schnitte/s · "
          f"Ø {bericht['ø_laenge']} s (Median {bericht['median_laenge']} s) · Bewegung Ø {bericht['ø_bewegung']}")
    print('  Nr   von      bis    Länge  Bewegung')
    for i, e in enumerate(einst):
        mark = '  ← über 2 s' if e['laenge'] > MAX_EINST else ''
        print(f"  {i + 1:02d}  {e['von']:6.2f}  {e['bis']:6.2f}  {e['laenge']:5.2f}  {e['bewegung']:6.2f}{mark}")

    abst = np.diff([0.0] + takt) if takt else []
    print(f"  Taktpunkte (Bewegungsspitzen): {len(takt)} · " + ' '.join(f'{t:.1f}' for t in takt))
    if len(abst):
        print(f"  größte Lücke ohne Taktpunkt: {max(abst):.2f} s (ab {([0.0] + takt)[int(np.argmax(abst))]:.2f} s)")
    print('Maios-Regeln:')
    lang = [e for e in einst if e['laenge'] > MAX_EINST]
    for e in lang:
        art = 'Kamera bewegt sich (zählt als lebendig)' if e['bewegung'] >= 1.0 else 'steht fast – schneiden oder Kamera bewegen'
        print(f"  HINWEIS Einstellung {e['von']:.2f}–{e['bis']:.2f} s ist {e['laenge']:.2f} s lang: {art}")
    if not lang:
        print('  OK      keine Einstellung über 2 s')
    es = bericht['erster_schnitt']
    erst = min([x for x in [es, takt[0] if takt else None] if x is not None], default=None)
    if erst is not None and erst <= ERSTER_SCHNITT:
        print(f'  OK      erster Wechsel bei {erst:.2f} s' + ('' if es == erst else ' (Bewegungsspitze, kein harter Schnitt)'))
    else:
        print('  HINWEIS in den ersten 2 s weder Schnitt noch deutliche Bewegungsspitze – der Hook braucht einen sichtbaren Wechsel')
    print(('  OK      Länge %.1f s' % D) if D <= 15.5 else f'  HINWEIS {D:.1f} s – für Maios-Loops 7–9 s, sonst bis ~15 s')

    if a.bogen:
        # lange Einstellungen (Plansequenz) zusätzlich je Sekunde zeigen, sonst sagt der Bogen nichts
        bild = []
        for e in einst:
            if e['laenge'] <= MAX_EINST:
                bild.append(e); continue
            t = e['von']
            while t < e['bis'] - 0.05:
                b = min(t + 1.0, e['bis']); bild.append({**e, 'von': round(t, 2), 'bis': round(b, 2), 'teil': True}); t = b
        bogen(a.video, bild, a.bogen)
        print('Kontaktbogen:', a.bogen)
    if a.json:
        json.dump(bericht, open(a.json, 'w'), ensure_ascii=False, indent=1)
        print('Bericht:', a.json)


if __name__ == '__main__':
    sys.exit(main())
