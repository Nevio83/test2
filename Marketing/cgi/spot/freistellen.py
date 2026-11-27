# Freisteller für den Zerlegt-Spot (Vorlage zerlegt.html) – gesteuert über den Abschnitt "freisteller" der Konfiguration.
# Quelle: nur Shopfotos aus "produkt bilder/" mit weißem Hintergrund. Kein KI-Werkzeug, nur Pillow + numpy:
# Hintergrund per Flutfüllung vom Rand, Teil per Flutfüllung von einem Punkt im Teil ("saat"), Kanten gegen Weiß
# entmischt (sonst heller Saum auf dunklem Grund), bunter Leuchtsaum aus Herstellerbildern entsättigt.
#
#   py Marketing/cgi/spot/freistellen.py Marketing/cgi/spot/<NN>_<slug>_zerlegt.json
#   py Marketing/cgi/spot/freistellen.py <cfg.json> --raster <foto> [--aus <bild.png>]   Foto mit Koordinatenraster
#                                                     ausgeben, um Boxen und Saatpunkte abzulesen (schreibt nichts in assets/)
#
# Ergebnis in <assets> (Feld "assets" der Konfiguration, z. B. /Marketing/cgi/spot/assets/58/):
#   ("glas": true im Abschnitt geraet macht leeres Glas teildurchsichtig, siehe glas_durchsichtig)
#   ganz.png      Gerät komplett       koerper.png  Gerät ohne abnehmbares Teil     teil.png  abnehmbares Teil
#   teil_rund.png fliegendes Teil mit ergänzter Kappe (nur bei "rund": true)       <name>.png je Zubehör/Ausschnitt
#   teile.json    Lage von koerper/teil in Pixeln von ganz.png (liest die Vorlage)
import argparse
import json
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

STAMM = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))


def freistellen(bild, box, saat, kante=230, schwelle=238, einziehen=1, boden=None):
    """Teil aus `box` (x0,y0,x1,y1) freistellen. `saat` = Punkt im Teil (Bildkoordinaten).
    kante: Helligkeitsabstand Produkt–Weiß am Rand. 230 für schwarze/dunkle Produkte (mit 44 galten graue Mischpixel
    als deckend -> heller Ring um das Gerät, Prüferfund 24.11.); bei farbigen Produkten etwa 252 minus kleinster
    Farbwert der Produktfläche. Weiße Produkte auf weißem Grund lassen sich so nicht freistellen."""
    im = bild.crop(box)
    rgb = np.asarray(im).astype(np.float32)
    mn = rgb.min(2)
    # 1) Vordergrund grob: alles, was nicht fast weiß ist
    fg = Image.fromarray(((mn < schwelle) * 255).astype(np.uint8), 'L')
    fg = fg.filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.MinFilter(3))   # kleine Löcher schließen
    # 2) nur das Teil, an dem die Saat hängt (Maßlinien, Schrift, Nachbarteile fallen weg)
    sx, sy = saat[0] - box[0], saat[1] - box[1]
    if not (0 <= sx < fg.width and 0 <= sy < fg.height) or fg.getpixel((sx, sy)) != 255:
        raise SystemExit(f'Saat {saat} liegt nicht im Teil (Box {box})')
    ImageDraw.floodfill(fg, (sx, sy), 128)
    teil = (np.asarray(fg) == 128)
    # Löcher im Teil füllen (helle Stellen innen, z. B. Lichtkante auf einem Metallring): Hintergrund = vom Rand erreichbar
    hg = Image.fromarray(((~teil) * 255).astype(np.uint8), 'L')
    w, h = hg.size
    rand = Image.new('L', (w + 2, h + 2), 255); rand.paste(hg, (1, 1))
    ImageDraw.floodfill(rand, (0, 0), 64)
    voll = ~(np.asarray(rand)[1:-1, 1:-1] == 64)
    # 3) weiche Kante: innen deckend, am Rand Alpha aus dem Abstand zu Weiß
    innen = np.asarray(Image.fromarray((voll * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(5))) > 0
    weit = np.asarray(Image.fromarray((voll * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))) > 0
    a_rand = np.clip((252.0 - mn) / kante, 0, 1)
    alpha = np.where(innen, 1.0, np.where(weit, a_rand, 0.0))
    if boden:   # Unterkante als Ellipsenbogen (Sockel/Ring): schneidet den Fotoschatten ab, der heller/dunkler als der Ring sein kann
        bcx, bcy, ba, bb = boden[0] - box[0], boden[1] - box[1], boden[2], boden[3]
        yy, xx = np.mgrid[0:alpha.shape[0], 0:alpha.shape[1]]
        d = np.sqrt(((xx - bcx) / ba) ** 2 + ((yy - bcy) / bb) ** 2)
        alpha = np.where(yy > bcy, alpha * np.clip((1 - d) * min(ba, bb) + 0.5, 0, 1), alpha)
    for _ in range(einziehen):   # Saum 1 px einziehen
        alpha = np.minimum(alpha, np.asarray(Image.fromarray((alpha * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3))).astype(np.float32) / 255)
    # 4) Kante entmischen: P = a*C + (1-a)*255  ->  C = (P - (1-a)*255) / a
    a3 = np.maximum(alpha, 1e-3)[..., None]
    farbe = np.clip(np.where(alpha[..., None] < 0.999, (rgb - (1 - a3) * 255.0) / a3, rgb), 0, 255)
    # 5) blauen Leuchtsaum (häufiger Herstellereffekt) am Rand entsättigen
    grau = farbe.mean(2, keepdims=True)
    blau = (farbe[..., 2:3] - farbe[..., 0:1]) > 18
    farbe = np.where(blau & (~innen)[..., None], grau * 0.55, farbe)
    o = Image.fromarray(np.dstack([farbe, alpha * 255]).astype(np.uint8), 'RGBA')
    return o.crop(o.getbbox())


def glas_durchsichtig(o, glas):
    """Leeres Glas auf weißem Fotogrund wirkt auf Dunkel milchig weiß. Fast weiße, ungesättigte Pixel innen werden
    teildurchsichtig, damit der dunkle Grund durchscheint (wie echtes Glas). Nur auf ausdrücklichen Wunsch der
    Konfiguration ("glas": true oder {"y": [y0, y1], "rest": 0.3} in Pixeln von ganz.png)."""
    g = glas if isinstance(glas, dict) else {}
    a = np.asarray(o).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3] / 255.0
    mn, mx = rgb.min(2), rgb.max(2)
    hell = np.clip((mn - 200.0) / 45.0, 0, 1) * (mx - mn < 18)          # 0 = dunkel/bunt, 1 = fast weiß und grau
    if 'y' in g:
        zeilen = np.zeros_like(hell); y0, y1 = g['y']; zeilen[y0:y1] = 1; hell = hell * zeilen
    rest = g.get('rest', 0.3)                                            # Deckkraft, die von reinem Weiß übrig bleibt
    al = al * (1 - hell * (1 - rest))
    rgb = np.where(hell[..., None] > 0, rgb * (1 - 0.25 * hell[..., None]), rgb)   # Glanz etwas zurücknehmen
    return Image.fromarray(np.dstack([rgb, al * 255]).astype(np.uint8), 'RGBA')


def nachbearbeiten(o, skal=1.0, scharf=False):
    if skal != 1.0:
        o = o.resize((round(o.width * skal), round(o.height * skal)), Image.LANCZOS)
    if scharf:   # nur sanft: stärker (110 %) ergab Treppenkanten an dünnen Teilen (Prüferfund 24.11.)
        r, g, b, a = o.split()
        rgb = Image.merge('RGB', (r, g, b)).filter(ImageFilter.UnsharpMask(radius=1.4, percent=80, threshold=3))
        o = Image.merge('RGBA', (*rgb.split(), a))
    return o


def kappe_ergaenzen(t, achse, seite):
    """Rundes Teil, dessen Kappe im Foto am Schnitt verdeckt ist: Kappe aus der Gegenseite spiegeln, kreisrund beschneiden."""
    d = t.height if achse == 'x' else t.width          # rund: Durchmesser = Ausdehnung quer zur Achse
    neu = Image.new('RGBA', (d, d), (0, 0, 0, 0))
    if achse == 'x':
        sp = t.transpose(Image.FLIP_LEFT_RIGHT)
        if seite == 'anfang': neu.paste(sp, (d - t.width, 0)); neu.alpha_composite(t, (0, 0))
        else: neu.paste(sp, (0, 0)); neu.alpha_composite(t, (d - t.width, 0))
    else:
        sp = t.transpose(Image.FLIP_TOP_BOTTOM)
        if seite == 'anfang': neu.paste(sp, (0, d - t.height)); neu.alpha_composite(t, (0, 0))
        else: neu.paste(sp, (0, 0)); neu.alpha_composite(t, (0, d - t.height))
    a = np.asarray(neu).copy()
    yy, xx = np.mgrid[0:d, 0:d]
    abst = np.hypot(xx - (d - 1) / 2, yy - (d - 1) / 2)
    a[..., 3] = (a[..., 3] * np.clip(d / 2 + 0.5 - abst, 0, 1)).astype(np.uint8)
    return Image.fromarray(a, 'RGBA')


def raster(foto, aus):
    im = Image.open(foto).convert('RGB')
    f = max(1, round(1600 / max(im.size)))
    g = im.resize((im.width * f, im.height * f))
    d = ImageDraw.Draw(g)
    schritt = 50 if max(im.size) <= 1000 else 100
    for x in range(0, im.width, schritt):
        d.line([(x * f, 0), (x * f, g.height)], fill=(255, 0, 0)); d.text((x * f + 2, 2), str(x), fill=(255, 0, 0))
    for y in range(0, im.height, schritt):
        d.line([(0, y * f), (g.width, y * f)], fill=(0, 140, 255)); d.text((2, y * f + 2), str(y), fill=(0, 110, 255))
    g.save(aus, quality=90)
    print('Raster:', aus, f'(Faktor {f}, Linien alle {schritt} px in Foto-Pixeln)')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cfg'); ap.add_argument('--raster'); ap.add_argument('--aus')
    a = ap.parse_args()
    cfg = json.load(open(a.cfg, encoding='utf-8'))
    if a.raster:
        foto = a.raster if os.path.isabs(a.raster) else os.path.join(STAMM, a.raster)
        raster(foto, a.aus or os.path.splitext(os.path.basename(foto))[0] + '_raster.jpg')
        return
    F = cfg['freisteller']
    ziel = os.path.join(STAMM, cfg['assets'].strip('/'))
    os.makedirs(ziel, exist_ok=True)
    kante = F.get('kante', 230)
    schwelle = F.get('schwelle', 238)   # höher (z. B. 250), wenn das Produkt weiße Teile hat und der Grund reinweiß ist
    fotos = {}
    def lade(p):
        if p not in fotos: fotos[p] = Image.open(os.path.join(STAMM, p)).convert('RGB')
        return fotos[p]
    def speichern(o, name):
        o.save(os.path.join(ziel, name), optimize=True); print(f'{name:18s} {o.width}x{o.height}')

    # --- Gerät, optional mit abnehmbarem Teil ------------------------------------------------------------------
    G = F['geraet']
    ganz = freistellen(lade(G['foto']), G['box'], G['saat'], G.get('kante', kante), G.get('schwelle', schwelle))
    if G.get('glas'):
        ganz = glas_durchsichtig(ganz, G['glas'])
    speichern(ganz, 'ganz.png')
    teile = {'ganz': list(ganz.size), 'koerper': [0, 0, ganz.width, ganz.height]}
    T = G.get('teil')
    if T:
        achse, seite = T.get('achse', 'x'), T.get('seite', 'anfang')
        al = np.asarray(ganz)[..., 3] > 128
        profil = al.sum(0) if achse == 'x' else al.sum(1)
        b0, b1 = T['bereich']
        # Schnitt an der schmalsten Stelle zwischen Teil und Gerät: der Hals bleibt am Gerät (runder Stummel).
        # Am Gerätebeginn schneiden zerteilt die Front – Prüferfund 24.11.: Nase gerade abgeschnitten.
        schnitt = int(np.argmin(profil[b0:b1])) + b0
        print(f'Schnitt bei {achse} = {schnitt} (Breite dort {profil[schnitt]} px)')
        arr = np.asarray(ganz)
        tl, ko = arr.copy(), arr.copy()
        vorne = (slice(None), slice(None, schnitt)) if achse == 'x' else (slice(None, schnitt), slice(None))
        hinten = (slice(None), slice(schnitt, None)) if achse == 'x' else (slice(schnitt, None), slice(None))
        if seite == 'anfang':      # Teil links bzw. oben
            tl[hinten + (3,)] = 0; ko[vorne + (3,)] = 0
        else:                      # Teil rechts bzw. unten
            tl[vorne + (3,)] = 0; ko[hinten + (3,)] = 0
        ti, ki = Image.fromarray(tl, 'RGBA'), Image.fromarray(ko, 'RGBA')
        tb, kb = ti.getbbox(), ki.getbbox()
        speichern(ti.crop(tb), 'teil.png'); speichern(ki.crop(kb), 'koerper.png')
        teile.update({'koerper': list(kb), 'teil': list(tb), 'achse': achse, 'seite': seite})
        if T.get('rund'):
            speichern(kappe_ergaenzen(ti.crop(tb), achse, seite), 'teil_rund.png'); teile['teil_rund'] = True
    else:
        speichern(ganz, 'koerper.png')
    json.dump({**teile, 'hinweis': 'Boxen in Pixeln von ganz.png (x0,y0,x1,y1), erzeugt von freistellen.py'},
              open(os.path.join(ziel, 'teile.json'), 'w'), indent=1)

    # --- Zubehör (eigene Freisteller, oft aus einem anderen Foto und hochgerechnet) ------------------------------
    for z in F.get('teile', []):
        o = freistellen(lade(z['foto']), z['box'], z['saat'], z.get('kante', kante), z.get('schwelle', schwelle), boden=z.get('boden'))
        speichern(nachbearbeiten(o, z.get('skal', 1.0), z.get('schaerfen', z.get('skal', 1.0) > 1)), z['name'] + '.png')
    # --- Ausschnitte (z. B. rundes Detailbild aus dem Herstellerfoto, wird als Rundbild gezeigt) -------------------
    for z in F.get('ausschnitte', []):
        c = lade(z['foto']).crop(z['box']).convert('RGBA')
        if z.get('form', 'kreis') == 'kreis':
            r = z.get('rand', 6)
            m = Image.new('L', c.size, 0)
            ImageDraw.Draw(m).ellipse((r, r, c.width - r - 1, c.height - r - 1), fill=255)
            c.putalpha(m.filter(ImageFilter.GaussianBlur(1.2)))
            c = c.crop(c.getbbox())
        speichern(c, z['name'] + '.png')


if __name__ == '__main__':
    main()
