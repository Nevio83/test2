"""Form-Prüfung für Cutaway-Spots: deckt sich das zusammengesetzte 3D-Modell von vorn mit dem Shopfoto?
Nach der Regel „Measure, don't eyeball“ aus Cutaway (github.com/Nyxera0x/cutaway, MIT): Verhältnisse und Umriss werden
gemessen, nicht geschätzt. Rendert die Vorlage im Messmodus ("mess": true → reine Vorderansicht, fast parallel, magenta
Grund, Teile schwarz, keine Texte) und vergleicht den Umriss mit ganz.png aus den Assets.

   py Marketing/cgi/pruefung/form_check.py Marketing/cgi/spot/<id>_<slug>_cutaway.json [--seite Marketing/cgi/spot/cutaway.html] [--chrome <pfad>]

Ausgabe:
  IoU          Schnittmenge/Vereinigung der Umrisse nach Ausrichtung an der Umrandung (1,00 = deckungsgleich)
  Verhältnis   Höhe/Breite Modell gegen Foto
  Abweichung   Bild mit Foto-Umriss (grün) über Modell-Umriss (rot) → <cfg>_form.png im Scratch-Ordner
Grenzen: IoU ≥ 0,95 OK, 0,90–0,95 WARNUNG (Teil leicht versetzt?), < 0,90 FEHLER (Teil an falscher Stelle / fehlt).
Braucht Pillow + numpy, Node + Chrome (wie render_spot.mjs). Exit 0/1/2.
"""
import argparse, json, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image

HIER = os.path.dirname(os.path.abspath(__file__))
STAMM = os.path.abspath(os.path.join(HIER, '..', '..', '..'))
ap = argparse.ArgumentParser()
ap.add_argument('cfg'); ap.add_argument('--seite', default='Marketing/cgi/spot/cutaway.html'); ap.add_argument('--chrome')
a = ap.parse_args()
cfg = json.load(open(a.cfg, encoding='utf-8'))
ganz_pfad = os.path.join(STAMM, cfg['assets'].strip('/'), 'ganz.png')
if not os.path.isfile(ganz_pfad): print('ganz.png fehlt:', ganz_pfad); sys.exit(2)

with tempfile.TemporaryDirectory(dir=os.path.dirname(os.path.abspath(a.cfg))) as tmp:
    mcfg = dict(cfg, mess=True)
    mpfad = os.path.join(tmp, '_mess.json'); json.dump(mcfg, open(mpfad, 'w', encoding='utf-8'), ensure_ascii=False)
    befehl = ['node', os.path.join(STAMM, 'Marketing/cgi/spot/render_spot.mjs'), mpfad, '--seite', a.seite, '--stills', '0', '--dir', tmp]
    if a.chrome: befehl += ['--chrome', a.chrome]
    r = subprocess.run(befehl, cwd=STAMM, capture_output=True, text=True)
    still = os.path.join(tmp, 'still_0.00.jpg')
    if not os.path.isfile(still): print('Messbild nicht entstanden:', (r.stderr or r.stdout)[-400:]); sys.exit(2)
    bild = np.asarray(Image.open(still).convert('RGB')).astype(int)

# Modell-Umriss: alles, was nicht magenta ist
mag = (bild[..., 0] > 180) & (bild[..., 1] < 90) & (bild[..., 2] > 180)
modell = ~mag
foto = np.asarray(Image.open(ganz_pfad).convert('RGBA'))[..., 3] > 128

def zuschnitt(m):
    ys, xs = np.where(m)
    if not len(xs): return None
    return m[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
mz, fz = zuschnitt(modell), zuschnitt(foto)
if mz is None: print('FEHLER Modell im Messbild nicht zu sehen'); sys.exit(1)
v_m, v_f = mz.shape[0] / mz.shape[1], fz.shape[0] / fz.shape[1]
B = 400; Hh = round(B * fz.shape[0] / fz.shape[1])
m2 = np.asarray(Image.fromarray(mz.astype(np.uint8) * 255).resize((B, Hh), Image.NEAREST)) > 127
f2 = np.asarray(Image.fromarray(fz.astype(np.uint8) * 255).resize((B, Hh), Image.NEAREST)) > 127
iou = (m2 & f2).sum() / max(1, (m2 | f2).sum())
over = np.zeros((Hh, B, 3), np.uint8); over[m2] = (200, 40, 40); over[f2 & ~m2] = (40, 200, 60); over[f2 & m2] = (230, 230, 230)
ziel = os.path.splitext(os.path.abspath(a.cfg))[0] + '_form.png'
ziel = os.path.join(tempfile.gettempdir(), os.path.basename(ziel))
Image.fromarray(over).save(ziel)
stufe = 'OK' if iou >= 0.95 else ('WARNUNG' if iou >= 0.90 else 'FEHLER')
print(f'form_check: {a.cfg}')
print(f'  IoU         {iou:.3f}  ({stufe}; ≥ 0,95 = Teile sitzen wie auf dem Foto)')
print(f'  Verhältnis  Modell {v_m:.3f} · Foto {v_f:.3f} (Höhe/Breite, Abstand {abs(v_m - v_f):.3f})')
print(f'  Überlagerung {ziel}  (weiß = deckt sich, rot = nur Modell, grün = nur Foto)')
sys.exit(0 if stufe != 'FEHLER' else 1)
