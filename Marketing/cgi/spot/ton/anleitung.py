"""Ton für 86_kapsel-kaffeepresse_anleitung.json: gezupfte Streicher und Marimba, Papier- und Küchengeräusche, Stimme.
LEMO=<Ordner von lemo-opuscar> python3 Marketing/cgi/spot/ton/anleitung.py <stimme.flac> <ton.wav>"""

import numpy as np
import mischung as K

S, CFG, STIMME, ZIEL = K.start('86_kapsel-kaffeepresse_anleitung.json')
S.seed(5)
SR = K.SR
D = CFG['dauer']
Z = CFG['zeiten']
b = 0.5  # ein Viertel in Sekunden
E = []


def n(t, inst, p, d=0.25, v=0.6, pan=0.0, g=1.0):
    E.append((t, inst, p, d, v, pan, g))


def bass(t, p, v=0.62, d=0.4):
    n(t, 'contrabass_pizz', p, d, v, -0.08, 1.0)
    n(t, 'cellos_pizz', p, d, v * 0.7, 0.1, 0.55)


def schlag(t, ps, v=0.45, g=0.62):
    [n(t + i * 0.008, 'violas_pizz' if i < 2 else 'violins_pizz', p, 0.2, v, -0.35 + 0.3 * i, g) for i, p in enumerate(ps)]


def mar(t, p, v=0.5, g=0.8):
    n(t, 'marimba', p, 0.4, v, 0.22, g)


def gl(t, p, v=0.4, g=0.34):
    n(t, 'glockenspiel', p, 0.8, v, 0.4, g)


def holz(t, v=0.35, i=None, g=0.35):
    n(t, 'woodblock', i, 0.2, v, -0.4, g)


C, F, G7, Am, Dm = (
    ['E4', 'G4', 'C5'],
    ['F4', 'A4', 'C5'],
    ['F4', 'G4', 'B4'],
    ['E4', 'A4', 'C5'],
    ['F4', 'A4', 'D5'],
)
CE, Cdim = ['G4', 'C5', 'E5'], ['F#4', 'A4', 'C5']


def takt(t, h1, b1, b2, h2=None, b3=None, b4=None, v=1.0):  # ein Takt: Bass auf 1 2 3 4, Akkorde dazwischen
    h2 = h2 or h1
    b3 = b3 or b1
    b4 = b4 or b2
    for i, (p, h) in enumerate([(b1, h1), (b2, h1), (b3, h2), (b4, h2)]):
        bass(t + i * b, p, 0.62 * v if i % 2 == 0 else 0.5 * v)
        schlag(t + i * b + 0.25, h, 0.42 * v)


# 0-2 Frage
bass(0, 'C2', 0.85)
schlag(0, ['G4', 'C5', 'E5'], 0.75, 0.8)
gl(0, 'C6', 0.6, 0.4)
mar(0, 'C5', 0.8)
for t, p in [(0.5, 'G4'), (0.75, 'A4'), (1.0, 'G4'), (1.25, 'E4'), (1.5, 'F4')]:
    mar(t, p, 0.46)
for t, p in [(0.5, 'E2'), (1.0, 'G2'), (1.5, 'G2')]:
    bass(t, p, 0.5)
for t in (0.75, 1.25):
    schlag(t, C, 0.36)
# 2 Stempel, Pause; Stecker fällt; kleiner Nachsatz
n(2.49, 'bassoon_stac', 'C2', 0.3, 0.7, -0.1, 0.9)
n(2.49, 'tuba_stac', 'C2', 0.3, 0.5, 0, 0.5)
for t, p in [(3.0, 'G4'), (3.25, 'A4'), (3.5, 'B4')]:
    mar(t, p, 0.5)
    n(t, 'violins_pizz', p, 0.2, 0.45, 0.2, 0.6)
# 4-8 Karton
for i, p in enumerate(['F3', 'A3', 'C4', 'F4', 'A4', 'C5', 'F5', 'A5']):
    n(4.0 + i * 0.07, 'harp', p, 1.2, 0.5, -0.3 + 0.08 * i, 0.8)
takt(4, F, 'F2', 'C2', CE, 'E2', 'C2', 0.85)
takt(6, Dm, 'D2', 'A2', G7, 'G2', 'D2', 0.85)
for t, p in [(4.75, 'C5'), (5.1, 'A4'), (5.72, 'B4'), (6.3, 'D5')]:
    gl(t, p.replace('5', '6').replace('4', '5'), 0.42)
for t, p in [(7.25, 'G4'), (7.375, 'A4'), (7.5, 'B4'), (7.75, 'D5')]:
    mar(t, p, 0.42)
# 8-10 Schritt 1
takt(8, C, 'C2', 'G2', CE, 'E2', 'G2', 0.9)
for i in range(8):
    holz(8 + i * 0.25, 0.5 if i % 2 == 0 else 0.3)
for t, p in [(9.0, 'E5'), (9.25, 'G5'), (9.5, 'C6'), (9.75, 'G5')]:
    mar(t, p, 0.55)
    gl(t, p, 0.3, 0.22)
# 10-12 Schritt 2
takt(10, F, 'F2', 'A2', Cdim, 'F#2', 'A2', 0.9)
for i in range(8):
    holz(10 + i * 0.25, 0.5 if i % 2 == 0 else 0.3)
for t, p in [(10.5, 'A4'), (11.25, 'C5'), (11.5, 'D5'), (11.75, 'D#5')]:
    mar(t, p, 0.5)
# 12-16 Schritt 3: es steigt
takt(12, CE, 'G2', 'D2', G7, 'G2', 'D2', 0.9)
for i in range(6):
    holz(12 + i * 0.25, 0.5 if i % 2 == 0 else 0.3)
for t, p in [(12.0, 'E5'), (12.25, 'D5'), (12.5, 'B4')]:
    mar(t, p, 0.5)
for i in range(16):  # Drücken: Halbtöne aufwärts, 13,5-15,5
    t = 13.5 + i * 0.125
    m = 55 + i * 0.75
    v = 0.26 + 0.022 * i
    n(t, 'violas_pizz', int(round(m)), 0.14, v, -0.25, 0.75)
    n(t, 'cellos_pizz', int(round(m)) - 12, 0.14, v, 0.1, 0.75)
    if i % 2 == 0:
        n(t, 'marimba', int(round(m)) + 12, 0.2, v, 0.3, 0.5)
bass(14.0, 'G2', 0.5)
bass(14.5, 'G#2', 0.5)
bass(15.0, 'A2', 0.55)
bass(15.25, 'B2', 0.55)
bass(15.5, 'C2', 0.85)
schlag(15.5, CE, 0.7, 0.8)
gl(15.5, 'C6', 0.55, 0.4)
gl(15.62, 'E6', 0.5, 0.36)
gl(15.74, 'G6', 0.5, 0.36)
mar(15.5, 'C5', 0.7)
# 16-18 Schritt 4: Tasse festhalten, dann schleicht jemand
for t, p in [(16.0, 'A2'), (16.5, 'E2'), (17.0, 'A2'), (17.5, 'G#2')]:
    bass(t, p, 0.55)
for t in (16.25, 16.75):
    schlag(t, Am, 0.4)
gl(16.75, 'E6', 0.5, 0.36)
gl(16.87, 'A6', 0.5, 0.36)
for t, p in [(17.0, 'A3'), (17.25, 'C4'), (17.5, 'B3'), (17.75, 'G#3'), (18.0, 'E3')]:
    n(t, 'bassoon_stac', p, 0.16, 0.5, -0.15, 0.8)
    holz(t, 0.3)
# 18 weg ist sie
for i, m in enumerate([64, 66, 68, 70, 72, 74, 76, 78, 80]):
    n(18.25 + i * 0.04, 'xylophone', m, 0.1, 0.5, -0.3 + 0.09 * i, 0.45)
    n(18.25 + i * 0.04, 'violins_pizz', m, 0.1, 0.5, -0.3 + 0.09 * i, 0.6)
n(19.02, 'bassoon_stac', 'D#3', 0.2, 0.6, -0.1, 0.9)
n(19.02, 'tuba_stac', 'D#2', 0.2, 0.45, 0, 0.5)
n(19.27, 'bassoon_stac', 'D3', 0.3, 0.6, -0.1, 0.9)
n(19.27, 'tuba_stac', 'D2', 0.35, 0.45, 0, 0.5)
holz(18.0, 0.3)
for t, p, v in [(19.5, 'G2', 0.4), (19.75, 'G2', 0.3), (20.0, 'G2', 0.45)]:
    bass(t, p, v)
for t, p in [
    (20.0, 'G3'),
    (20.125, 'A3'),
    (20.25, 'B3'),
    (20.375, 'C4'),
    (20.5, 'D4'),
    (20.625, 'E4'),
    (20.75, 'F4'),
    (20.875, 'B4'),
]:
    n(t, 'cellos_pizz', p, 0.2, 0.42, -0.1, 0.8)
    mar(t, p, 0.4)
# 20.5 Fertig
for i, (inst, p, g) in enumerate(
    [
        ('contrabass_pizz', 'C2', 1.1),
        ('cellos_pizz', 'G2', 0.9),
        ('violas_pizz', 'E4', 0.8),
        ('violins_pizz', 'C5', 0.8),
        ('violins_pizz', 'G5', 0.8),
        ('marimba', 'C5', 0.9),
    ]
):
    n(21.0, inst, p, 0.6, 0.9, -0.4 + 0.16 * i, g)
n(21.0, 'timpani', 'C2', 1.0, 0.55, 0, 0.45)
gl(21.0, 'C7', 0.5, 0.3)
bass(21.5, 'G2', 0.45)
bass(22.0, 'G2', 0.5)
schlag(22.25, G7, 0.4)
for i, p in enumerate(['G3', 'B3', 'D4', 'F4', 'G4', 'B4', 'D5', 'F5', 'G5', 'B5']):
    n(22.1 + i * 0.09, 'harp', p, 1.0, 0.45, -0.35 + 0.08 * i, 0.8)
# 22,5 Schluss: Thema
X = 23.0
k0 = len(E)
takt(X, F, 'F2', 'C2', CE, 'E2', 'G2', 1.0)
takt(X + 2, Dm, 'D2', 'G2', G7, 'G2', 'G2', 1.0)
E[k0:] = [e for e in E[k0:] if e[0] < X + 2.99]
for t, p in [
    (0, 'A4'),
    (0.25, 'C5'),
    (0.5, 'F5'),
    (0.75, 'E5'),
    (1.0, 'G5'),
    (1.5, 'E5'),
    (1.75, 'C5'),
    (2.0, 'D5'),
    (2.25, 'F5'),
    (2.5, 'B4'),
    (2.75, 'D5'),
]:
    mar(X + t, p, 0.55)
    gl(X + t, p, 0.34, 0.24)
for i, p in enumerate(['C6', 'E6', 'G6', 'C7']):
    gl(X + 0.5 + i * 0.06, p, 0.42, 0.26)
    n(X + 0.5 + i * 0.06, 'harp', p, 1.2, 0.5, 0.2, 0.6)
for i, (inst, p, g) in enumerate(
    [
        ('contrabass_pizz', 'C2', 1.0),
        ('cellos_pizz', 'C3', 0.8),
        ('violas_pizz', 'E4', 0.8),
        ('violins_pizz', 'G4', 0.8),
        ('violins_pizz', 'C5', 0.8),
        ('marimba', 'C5', 0.9),
        ('harp', 'C4', 0.9),
        ('harp', 'G4', 0.8),
    ]
):
    n(X + 3, inst, p, 0.9, 0.8, -0.4 + 0.12 * i, g)
gl(X + 3, 'C6', 0.55, 0.4)
gl(X + 3.12, 'G6', 0.45, 0.3)
gl(X + 3.24, 'C7', 0.45, 0.3)
mu = S.render(E, dur=D, master=False).astype(np.float64)
mu = S.room(mu, 0.28, 0.20).astype(np.float64)

# Geräusche
g = np.zeros((int(D * SR), 2))
L = lambda x, t, v=1.0, p=0.0: K.leg(g, x, t, v, p)
for t in (Z['karton'] - 0.44, Z['s1'] - 0.52, Z['s2'] - 0.52, Z['s3'] - 0.52, Z['s4'] - 0.52):
    L(K.wisch(0.52), t, 0.8)
L(K.wisch(0.85), Z['uebersicht'] - 0.02, 0.95)
L(K.wisch(0.8), Z['zurueck'] - 0.02, 0.9)
L(K.stempel(1.0), Z['kreuz'], 0.9, 0.25)
L(K.pfeife(1500, 380, 0.5), Z['kreuz'] + 0.24, 0.9, 0.25)
L(K.stellen(1.0), Z['kreuz'] + 0.74, 0.8, 0.2)
L(K.karton(), Z['karton'] + 0.15, 0.95, 0.15)
L(K.pfeife(420, 980, 0.42), Z['karton'] + 0.52, 0.75, 0.1)
L(K.stellen(), Z['karton'] + 1.6, 0.95, -0.3)
for d, f in ((0.1, 300), (0.72, 350), (1.3, 400)):
    L(K.plopp(1, f), Z['schon'] + d + 0.03, 0.85, -0.3 + d / 2)
L(K.pfeife(900, 430, 0.5), Z['s1'] + 0.62, 0.55)
L(K.klack(), Z['s1'] + 1.2, 0.9)
L(K.klack(0.9), Z['s2'] + 0.4, 0.9)
L(K.giessen(1.25), Z['s2'] + 1.0, 1.0, 0.1)
L(K.tapp(1.1), Z['s3'] + 0.46, 0.9)
L(K.druecken(2.0), Z['s3'] + 0.6, 0.95)
L(K.kaffee(1.8), Z['s3'] + 0.88, 0.9, -0.05)
L(K.strich(), Z['s4'] + 0.85, 1.0, 0.3)
L(K.schnapp(0.36), Z['koll'] + 0.45, 0.95, -0.35)
L(K.tapp(1.0), Z['koll'] + 1.03, 0.8, 0.1)
L(K.stempel(0.8), Z['koll'] + 1.27, 0.5, 0.35)
L(K.stempel(1.15), Z['stempel'], 1.15)
L(K.bums(46, 0.55), Z['stempel'], 0.9)
L(K.plopp(1.1, 300), Z['preis'] + 0.02, 0.9, -0.2)
L(K.plopp(1.0, 380), Z['link'] + 0.02, 0.7, 0.2)
L(K.klick(), Z['link'] + 0.78, 0.9, 0.2)
g = S.room(g, 0.12, 0.10).astype(np.float64)

# Stimme
v = K.norm(STIMME, 0.7)
v = K.presse(v, 0.16, 2.6)
v = K.norm(v, 0.62)
vs = S.room(v, 0.06, 0.07).astype(np.float64)
vs *= 0.60 / np.abs(vs).max()
d = K.senke(v, 8.5)[:, None]
d2 = K.senke(v, 3.0)[:, None]
mu *= 0.50 / np.abs(mu).max()
K.fertig(ZIEL, vs, mu * d + g * 0.55 * d2)
