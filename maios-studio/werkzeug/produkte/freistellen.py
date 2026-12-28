"""
Shop-Produkte für die App vorbereiten: Freisteller (WebP mit Deckung), Tiefe und Beschreibung.

    python freistellen.py --modelle <ordner> [--ziel <ordner>] [ids …]

Braucht die Modelle BiRefNet-general-bb_swin_v1_tiny (MIT) und Depth Anything V2 Small (Apache-2.0) als ONNX.
Angaben, die sich nicht messen lassen (Szene, Drehung, schwebt es?), stehen in angaben.json.
"""
import argparse
import json
import os

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

HIER = os.path.dirname(os.path.abspath(__file__))
WURZEL = os.path.abspath(os.path.join(HIER, '..', '..', '..'))
GROSS = 1000

ap = argparse.ArgumentParser()
ap.add_argument('--modelle', required=True)
ap.add_argument('--ziel', default=os.path.join(HIER, '..', '..', 'app', 'oberflaeche', 'produkte'))
ap.add_argument('ids', nargs='*', type=int)
a = ap.parse_args()

import onnxruntime as ort  # noqa: E402

so = ort.SessionOptions()
so.intra_op_num_threads = os.cpu_count()
so.enable_cpu_mem_arena = False


def laden(name):
    pf = os.path.join(a.modelle, name)
    return ort.InferenceSession(pf, so, providers=['CPUExecutionProvider'])


MITTEL, STREU = np.array((.485, .456, .406), np.float32), np.array((.229, .224, .225), np.float32)
schneider = laden('BiRefNet-general-bb_swin_v1_tiny-epoch_232.onnx')
tiefer = laden('depth_anything_v2_vits.onnx')


def deckung(im):
    x = np.asarray(im.resize((1024, 1024), Image.BILINEAR), np.float32) / 255
    x = ((x - MITTEL) / STREU).transpose(2, 0, 1)[None]
    o = schneider.run(None, {schneider.get_inputs()[0].name: x})[-1].squeeze()
    o = 1 / (1 + np.exp(-o))
    o = np.clip((o - .04) / .92, 0, 1)
    return Image.fromarray((o * 255).astype('uint8')).resize(im.size, Image.BICUBIC)


def gebiete(m):
    """Zusammenhängende Flächen einer kleinen Ja/Nein-Karte, größte zuerst."""
    h, b = m.shape
    frei, aus = m.copy(), []
    for y, x in zip(*np.where(m)):
        if not frei[y, x]:
            continue
        frei[y, x] = False
        stapel, teil = [(y, x)], []
        while stapel:
            j, i = stapel.pop()
            teil.append((j, i))
            for dj in (-1, 0, 1):
                for di in (-1, 0, 1):
                    v, u = j + dj, i + di
                    if 0 <= v < h and 0 <= u < b and frei[v, u]:
                        frei[v, u] = False
                        stapel.append((v, u))
        aus.append(np.array(teil))
    return sorted(aus, key=len, reverse=True)


def putze(al, klein=.03, fuellen=False):
    """Lose Reste (Maßlinien, Schrift, Spritzer) entfernen, auf Wunsch Löcher im Inneren schließen."""
    f = min(1, 320 / max(al.size))
    k = al.resize((max(8, round(al.width * f)), max(8, round(al.height * f))), Image.BOX)
    m = np.asarray(k)
    teile = gebiete(m > 40)
    a = np.asarray(al).astype(np.float32)

    def gross(karte):
        im = Image.fromarray((karte * 255).astype('uint8')).filter(ImageFilter.MaxFilter(3))
        return np.asarray(im.resize(al.size, Image.BILINEAR)).astype(np.float32) / 255
    weg = np.zeros(m.shape, bool)
    for t in teile[1:]:
        if len(t) < klein * len(teile[0]):
            weg[t[:, 0], t[:, 1]] = True
    if weg.any():
        a *= 1 - np.clip(gross(weg) * 2, 0, 1)
    if fuellen:
        rand = np.pad(m < 128, 1, constant_values=True)
        innen = np.zeros(rand.shape, bool)
        for t in gebiete(rand):
            if not ((t == 0).any() or (t[:, 0] == rand.shape[0] - 1).any() or (t[:, 1] == rand.shape[1] - 1).any()):
                innen[t[:, 0], t[:, 1]] = True
        a = np.maximum(a, np.clip(gross(innen[1:-1, 1:-1]) * 2, 0, 1) * 255)
    return Image.fromarray(a.astype('uint8'))


def nicht_weiss(im, al):
    """Vor reinem Weiß zählt alles mit, was nicht mit dem weißen Rand verbunden ist (helle Beutel, Papier)."""
    x = np.asarray(im).min(2)
    f = min(1, 480 / max(im.size))
    k = np.asarray(Image.fromarray(x).resize((round(im.width * f), round(im.height * f)), Image.BOX)) >= 249
    aussen = np.zeros(k.shape, bool)
    for t in gebiete(k):
        if (t == 0).any() or (t[:, 0] == k.shape[0] - 1).any() or (t[:, 1] == k.shape[1] - 1).any():
            aussen[t[:, 0], t[:, 1]] = True
    nah = Image.fromarray((aussen * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).resize(im.size, Image.BILINEAR)
    frei = (np.asarray(nah) > 100) & (x >= 236)
    ding = Image.fromarray(((~frei) * 255).astype('uint8')).filter(ImageFilter.MinFilter(5)).filter(ImageFilter.GaussianBlur(.9))
    return Image.fromarray(np.maximum(np.asarray(al), np.asarray(ding)))


def tiefe(im):
    x = np.asarray(im.resize((518, 518), Image.BICUBIC), np.float32) / 255
    x = ((x - MITTEL) / STREU).transpose(2, 0, 1)[None]
    o = tiefer.run(None, {tiefer.get_inputs()[0].name: x})[0].squeeze()
    return (o - o.min()) / (o.max() - o.min() + 1e-6)


produkte = {p['id']: p for p in json.load(open(os.path.join(WURZEL, 'products.json'), encoding='utf-8'))}
angaben = json.load(open(os.path.join(HIER, 'angaben.json'), encoding='utf-8'))
os.makedirs(os.path.join(a.ziel, 'klein'), exist_ok=True)


def vorbereiten(pfad, ausschnitt=None, ohne=None, kissen=.04):
    """Bild laden, fremde Schrift und Zubehör übermalen, zuschneiden und mit etwas Rand versehen. Dazu: was frei bleiben muss, Lage."""
    im = Image.open(os.path.join(WURZEL, pfad))
    if im.mode == 'RGBA':  # schon freigestellt
        weiss = Image.new('RGB', im.size, 'white')
        weiss.paste(im, (0, 0), im)
        im = weiss
    im = im.convert('RGB')
    b, h = im.size
    rand = np.asarray(im)[[0, 0, -1, -1], [0, -1, 0, -1]].astype(float)
    grund = tuple(int(v) for v in np.median(rand, axis=0))
    frei = Image.new('L', im.size, 255)
    for f in ohne or []:  # Rechteck [x0, y0, x1, y1] oder Vieleck [[x, y], …]
        ecken = f if isinstance(f[0], list) else [(f[0], f[1]), (f[2], f[1]), (f[2], f[3]), (f[0], f[3])]
        for z, farbe in ((im, grund), (frei, 0)):
            ImageDraw.Draw(z).polygon([(x * b, y * h) for x, y in ecken], fill=farbe)
    x0, y0, x1, y1 = ausschnitt or (0, 0, 1, 1)
    feld = (round(x0 * b), round(y0 * h), round(x1 * b), round(y1 * h))
    im = im.crop(feld)
    k = round(max(im.size) * kissen)
    aus = Image.new('RGB', (im.width + 2 * k, im.height + 2 * k), grund)
    aus.paste(im, (k, k))
    karte = Image.new('L', aus.size, 255)
    karte.paste(frei.crop(feld).filter(ImageFilter.GaussianBlur(.7)), (k, k))
    return aus, karte, (feld[0] - k, feld[1] - k)


for pid in a.ids or sorted(produkte):
    ang = angaben.get(str(pid), {})
    if ang.get('auslassen'):
        continue
    haupt = dict(bild=ang.get('bild') or produkte[pid]['image'], ausschnitt=ang.get('ausschnitt'), ohne=ang.get('ohne'))
    for k, w in enumerate([haupt] + ang.get('weitere', [])):
        name = f'{pid}' + (f'-{k}' if k else '')
        im, frei, (links, oben) = vorbereiten(w['bild'], w.get('ausschnitt'), w.get('ohne'))
        al = deckung(im)
        for zweiter in ang.get('dazu', []):  # was erst in einem anderen Ausschnitt erkannt wird
            im2, _, (x, y) = vorbereiten(w['bild'], zweiter, w.get('ohne'))
            mehr = Image.new('L', im.size, 0)
            mehr.paste(deckung(im2), (x - links, y - oben))
            al = ImageChops.lighter(al, mehr)
        if ang.get('weiss'):
            al = nicht_weiss(im, al)
        al = ImageChops.darker(putze(al, ang.get('klein', .03), ang.get('fuellen', False)), frei)
        m = np.asarray(al)
        ys, xs = np.where(m > 40)
        x0, x1, y0, y1 = max(0, xs.min() - 1), min(im.width, xs.max() + 2), max(0, ys.min() - 1), min(im.height, ys.max() + 2)
        t = Image.fromarray((tiefe(im) * 255).astype('uint8')).resize(im.size, Image.BICUBIC).crop((x0, y0, x1, y1))
        aus = im.copy()
        aus.putalpha(al)
        aus = aus.crop((x0, y0, x1, y1))
        f = min(1, GROSS / max(aus.size))
        if f < 1:
            aus = aus.resize((round(aus.width * f), round(aus.height * f)), Image.LANCZOS)
        aus.save(os.path.join(a.ziel, name + '.webp'), quality=90, method=6, exact=True)
        klein = aus.copy()  # für das Auswahlfenster der App
        klein.thumbnail((224, 224), Image.LANCZOS)
        kachel = Image.new('RGBA', (240, 240), (0, 0, 0, 0))
        kachel.paste(klein, ((240 - klein.width) // 2, (240 - klein.height) // 2))
        kachel.save(os.path.join(a.ziel, 'klein', name + '.webp'), quality=82, method=6)
        t.thumbnail((256, 256), Image.LANCZOS)
        t.save(os.path.join(a.ziel, name + '-tiefe.webp'), quality=80, method=6)
        print(name, aus.size, flush=True)
