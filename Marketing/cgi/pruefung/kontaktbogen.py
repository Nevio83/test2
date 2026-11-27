"""Kontaktbogen: viele Bilder eines Videos auf einem Blatt, jedes mit Zeitstempel – für Bauenden, zweiten Prüfer und Kritiker.
Nach contact_sheet.py aus MotionForge (github.com/aykutucesai/motionforge, MIT, © 2026 motionforge contributors), mit
den Maios-Sperrzonen. Braucht Pillow + ffmpeg/ffprobe (beides auf Nevios Laptop installiert).

   py Marketing/cgi/pruefung/kontaktbogen.py <video.mp4> [--alle 0.5 | --n 12] [--spalten 6] [--breite 300]
                                              [--sperrzonen] [--titelbild 3:4] [--aus bogen.jpg]
   py Marketing/cgi/pruefung/kontaktbogen.py <video.mp4> --handy        ein Bild pro Sekunde in Handygröße (360 px):
                                                                         ist jedes wichtige Wort dort lesbar?
   py Marketing/cgi/pruefung/kontaktbogen.py <ordner mit still_*.jpg>    Standbilder von render_spot.mjs --stills kacheln

  --sperrzonen    Maios-Sperrzonen rot einfärben: oben bis y 192, unten ab y 1536, rechts ab x 930 (bei 1080×1920)
  --titelbild 3:4 Ausschnitt einzeichnen, den das Profilraster zeigt (3:4 bzw. 1:1): Titelbild-Text muss darin liegen
"""
import argparse, glob, os, re, subprocess, sys, tempfile
from PIL import Image, ImageDraw, ImageFont

ap = argparse.ArgumentParser()
ap.add_argument('quelle'); ap.add_argument('--alle', type=float); ap.add_argument('--n', type=int, default=12)
ap.add_argument('--spalten', type=int, default=6); ap.add_argument('--breite', type=int, default=300)
ap.add_argument('--sperrzonen', action='store_true'); ap.add_argument('--titelbild'); ap.add_argument('--handy', action='store_true')
ap.add_argument('--aus')
a = ap.parse_args()
if a.handy: a.alle, a.breite, a.spalten = 1.0, 360, 5

def schrift(gr):
    for f in ['C:/Windows/Fonts/segoeuib.ttf', 'C:/Windows/Fonts/arialbd.ttf', '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf']:
        if os.path.exists(f): return ImageFont.truetype(f, gr)
    return ImageFont.load_default()

bilder = []   # (zeit, Image)
if os.path.isdir(a.quelle):
    for f in glob.glob(os.path.join(a.quelle, 'still_*.jpg')):
        m = re.search(r'still_([\d.]+)\.jpg$', f)
        if m: bilder.append((float(m.group(1)), Image.open(f).convert('RGB')))
    bilder.sort(key=lambda x: x[0])
    ziel = a.aus or os.path.join(a.quelle, 'kontaktbogen.jpg')
else:
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', a.quelle], capture_output=True, text=True)
    if out.returncode: print('Video nicht lesbar:', a.quelle); sys.exit(2)
    d = float(out.stdout.strip())
    zeiten = [round(i * a.alle, 3) for i in range(int(d / a.alle) + 1) if i * a.alle < d - 0.05] if a.alle else \
             [0.25 + (d - 0.5) * i / max(1, a.n - 1) for i in range(a.n)]
    if 0.0 not in zeiten and not a.alle: zeiten = [0.0] + zeiten   # Bild 0 immer dabei (Hook!)
    with tempfile.TemporaryDirectory() as tmp:
        for i, t in enumerate(zeiten):
            f = os.path.join(tmp, f'{i:04d}.jpg')
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{t:.3f}', '-i', a.quelle, '-frames:v', '1', f], check=True)
            bilder.append((t, Image.open(f).convert('RGB')))
    ziel = a.aus or os.path.splitext(a.quelle)[0] + ('_handy' if a.handy else '_bogen') + '.jpg'

if not bilder: print('keine Bilder gefunden'); sys.exit(2)
W0, H0 = bilder[0][1].size
B = a.breite; H = round(B * H0 / W0); K = 34
sp = min(a.spalten, len(bilder)); zeilen = (len(bilder) + sp - 1) // sp
bogen = Image.new('RGB', (sp * B + (sp + 1) * 8, zeilen * (H + K) + (zeilen + 1) * 8), (24, 22, 20))
f = schrift(20)
for n, (t, im) in enumerate(bilder):
    k = im.resize((B, H), Image.LANCZOS).convert('RGBA')
    sx, sy = B / W0, H / H0
    if a.sperrzonen:
        ov = Image.new('RGBA', k.size, (0, 0, 0, 0)); d = ImageDraw.Draw(ov)
        rot = (220, 40, 40, 45)
        d.rectangle([0, 0, B, 192 * H0 / 1920 * sy], fill=rot)
        d.rectangle([0, 1536 * H0 / 1920 * sy, B, H], fill=rot)
        d.rectangle([930 * W0 / 1080 * sx, 192 * H0 / 1920 * sy, B, 1536 * H0 / 1920 * sy], fill=rot)
        k = Image.alpha_composite(k, ov)
    if a.titelbild:
        q = [float(x) for x in a.titelbild.split(':')]; hh = B * q[1] / q[0]; y0 = (H - hh) / 2
        ImageDraw.Draw(k).rectangle([1, y0, B - 2, y0 + hh], outline=(80, 200, 255, 255), width=2)
    x = 8 + (n % sp) * (B + 8); y = 8 + (n // sp) * (H + K + 8)
    bogen.paste(k.convert('RGB'), (x, y + K))
    ImageDraw.Draw(bogen).text((x + 4, y + 6), f'{t:.2f} s', fill=(240, 230, 210), font=f)
bogen.save(ziel, quality=90)
print(ziel, f'({len(bilder)} Bilder)')
