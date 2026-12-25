"""Ton für roentgen_paketraetsel.json: Detektiv-Gang mit Kontrabass, 3-2-1 mit Pauke, Auflösung mit Bläsern, dazu Band, Scanner, Katze, Stimme.
LEMO=<Ordner von lemo-opuscar> python3 Marketing/cgi/spot/ton/roentgen.py <stimme.flac> <ton.wav>"""

import numpy as np
import mischung as K

S, CFG, STIMME, ZIEL = K.start('roentgen_paketraetsel.json')
S.seed(11)
SR = K.SR
D = CFG['dauer']
R = [r['zeiten'] for r in CFG['runden']]
Z = CFG['zeiten']
E = []


def n(t, inst, p, d=0.25, v=0.6, pan=0.0, g=1.0):
    E.append((t, inst, p, d, v, pan, g))


def bass(t, p, v=0.7, d=0.24):
    n(t, 'jazz_bass', p, d, v, -0.05, 1.15)


def hh(t, v=0.32, o=0):
    n(t, 'hihat', 'open' if o else 'closed', 0.2, v, 0.35, 0.34)


def klatsch(t, v=0.5):
    n(t, 'claps', 'group', 0.3, v, 0.1, 0.42)


def kick(t, v=0.6):
    n(t, 'cajon', 'bass', 0.3, v, 0, 0.95)


def vib(t, ps, v=0.42, d=0.9, g=0.62):
    [n(t + i * 0.006, 'vibraphone', p, d, v, -0.25 + 0.16 * i, g) for i, p in enumerate(ps)]


def tromp(t, p, d=0.2, v=0.5, g=0.5):
    n(t, 'trumpet_mute', p, d, v, 0.22, g)


def holz(t, v=0.5, i='a', g=0.55):
    n(t, 'woodblock', i, 0.2, v, -0.3, g)


def gl(t, p, v=0.45, g=0.3):
    n(t, 'glockenspiel', p, 1.0, v, 0.35, g)


RIFF = ['E2', 'E2', 'G2', 'E2', 'A#2', 'A2', 'G2', 'D#2']  # Detektiv: Gang mit Tritonus


def gang(a, e, v=1.0, akk=True):  # Achtel ab a bis e (Achtelraster .25)
    i = 0
    t = a
    while t < e - 0.01:
        k = int(round((t - G0) / 0.25)) % 8
        bass(t, RIFF[k], (0.78 if k % 2 == 0 else 0.55) * v)
        hh(t, (0.36 if k % 2 == 0 else 0.22) * v)
        if k in (0, 5):
            kick(t, 0.62 * v)
        if k in (2, 6):
            klatsch(t, 0.46 * v)
        if akk and k == 0:
            vib(t, ['G4', 'B4', 'C#5', 'E5'], 0.40 * v)
        if akk and k == 5:
            vib(t, ['F#4', 'A#4', 'C#5'], 0.30 * v, 0.5)
        t += 0.25
        i += 1


def hell(a, takte, v=1.0):  # nach der Auflösung: Dur, locker
    L = [('G2', 'D3'), ('C3', 'G2')]
    for b in range(int(round(takte / 0.5))):
        t = a + b * 0.5
        u, q = L[(b // 2) % 2]
        bass(t, u if b % 2 == 0 else q, 0.66 * v)
        bass(t + 0.375, q, 0.4 * v, 0.12)
        hh(t, 0.3 * v)
        hh(t + 0.25, 0.24 * v)
        (kick if b % 2 == 0 else klatsch)(t, 0.5 * v)
        vib(t + 0.25, [['B3', 'D4', 'G4'], ['C4', 'E4', 'G4']][(b // 2) % 2], 0.34 * v, 0.3, 0.55)


def zaehlen(t0):  # 3-2-1: Uhr, Pauke, Streicher steigen
    for i in range(3):
        t = t0 + i * 0.5
        n(t, 'timpani', ['E2', 'E2', 'B2'][i], 0.8, 0.62 + 0.1 * i, 0, 0.62)
        holz(t, 0.8, 'a', 0.8)
        holz(t + 0.25, 0.45, 'b', 0.6)
        n(t, 'cellos_spic', ['E3', 'F3', 'F#3'][i], 0.2, 0.7, -0.2, 0.8)
        n(t, 'violas_pizz', ['B3', 'C4', 'C#4'][i], 0.2, 0.7, 0.2, 0.8)
    for i in range(4):
        holz(t0 + 1.0 + i * 0.125, 0.4 + 0.1 * i, 'b', 0.6)
    for p, g in ((['B4', 'F5'], 0.34), (['E5', 'A#5'], 0.30)):
        [n(t0 + 0.5, 'violins_trem', q, 1.32, 0.5, 0.1, g) for q in p]
    n(t0 + 1.0, 'snare', None, 0.2, 0.25, 0, 0.3)


def tadaa(t, gross=1.0):  # Auflösung in Dur
    for q, g in ((t - 0.125, 0.55), (t, 1.0)):
        for inst, p in (
            ('trumpet_stac', 'D5'),
            ('trumpet_stac', 'G5'),
            ('trombone_stac', 'B3'),
            ('trombone_stac', 'D4'),
            ('horn_stac', 'G4'),
            ('tuba_stac', 'G2'),
        ):
            n(q, inst, p, 0.3, 0.85 * g, {'trumpet_stac': 0.25, 'trombone_stac': -0.25}.get(inst, 0), 0.5 * gross)
    n(t, 'timpani', 'G2', 1.0, 0.8, 0, 0.7)
    n(t, 'clash', 'short', 0.8, 0.6, 0.1, 0.32 * gross)
    kick(t, 0.9)
    bass(t, 'G2', 0.9, 0.5)
    for i, p in enumerate(['G5', 'B5', 'D6', 'G6', 'B6']):
        gl(t + 0.06 + i * 0.06, p, 0.5, 0.34)
        n(t + 0.06 + i * 0.06, 'vibraphone', p.replace('6', '5') if i > 1 else p.replace('5', '4'), 1.2, 0.5, -0.2 + 0.1 * i, 0.6)


# ---- Ablauf (120 Schläge, Achtel = .25 s) ----
G0 = 0.0
n(0, 'vibraphone', 'E4', 1.5, 0.7, -0.2, 0.8)
n(0, 'vibraphone', 'A#4', 1.5, 0.6, 0.2, 0.7)
n(0, 'timpani', 'E2', 1.0, 0.7, 0, 0.6)
gang(0, 3.0)
for t, p, d in ((0.5, 'B4', 0.12), (0.75, 'C5', 0.12), (1.0, 'B4', 0.3), (2.5, 'E5', 0.12), (2.75, 'D#5', 0.2)):
    tromp(t, p, d)
gang(3.0, 4.75, 0.55, False)
zaehlen(3.0)
tadaa(5.0)
hell(5.5, 1.5, 0.8)
G0 = 7.0
gang(7.0, 9.0, 0.95)
for t, p, d in ((7.5, 'E5', 0.12), (7.75, 'F5', 0.12), (8.0, 'E5', 0.3)):
    tromp(t, p, d)
gang(9.0, 10.75, 0.55, False)
zaehlen(9.0)
tadaa(11.0)
hell(11.5, 1.5, 0.8)
G0 = 13.0
gang(13.0, 16.0, 1.0)  # Runde 3: länger, einen Ton höher unheimlich
for t, p, d in (
    (13.5, 'B4', 0.12),
    (13.75, 'C5', 0.12),
    (14.0, 'F#5', 0.4),
    (15.0, 'F5', 0.12),
    (15.25, 'E5', 0.12),
    (15.5, 'A#4', 0.35),
):
    tromp(t, p, d)
for t in (14.75, 15.25, 15.75):
    n(t, 'bassoon_stac', 'E2', 0.2, 0.6, -0.2, 0.7)
gang(16.0, 17.75, 0.6, False)
zaehlen(16.0)
for i in range(4):
    holz(17.5 + i * 0.125, 0.5, 'b', 0.5)
for i, p in enumerate(['E4', 'F#4', 'G4', 'A4', 'B4', 'C#5', 'D5', 'E5', 'F#5', 'G5']):
    n(16.62 + i * 0.075, 'xylophone', p, 0.2, 0.5, -0.4 + 0.08 * i, 0.42)
    n(16.62 + i * 0.075, 'marimba', p, 0.3, 0.5, -0.4 + 0.08 * i, 0.6)
n(17.0, 'violins_trem', 'B5', 0.85, 0.55, 0.1, 0.34)
tadaa(18.0, 1.15)
hell(18.5, 1.0, 0.8)
for t, p, d in ((20.0, 'D#4', 0.16), (20.25, 'D4', 0.16), (20.5, 'C#4', 0.5)):
    n(t, 'trumpet_mute', p, d, 0.62, 0.15, 0.7)
    n(t, 'bassoon_stac', p.replace('4', '3'), 0.2, 0.6, -0.2, 0.7)
bass(19.5, 'G2', 0.5)
bass(20.0, 'D#2', 0.6)
bass(20.25, 'D2', 0.6)
bass(20.5, 'C#2', 0.7, 0.5)
# Schluss: fröhlicher Gang
G0 = 21.5
for b in range(9):
    t = 21.5 + b * 0.5
    A = [('G2', 'B2'), ('C3', 'E3'), ('D3', 'F#3'), ('G2', 'D3')][(b // 2) % 4]
    bass(t, A[b % 2], 0.7)
    bass(t + 0.25, A[b % 2], 0.4, 0.12)
    hh(t, 0.34)
    hh(t + 0.25, 0.24)
    (kick if b % 2 == 0 else klatsch)(t, 0.56)
    vib(t + 0.25, [['B3', 'D4', 'G4'], ['C4', 'E4', 'G4'], ['A3', 'D4', 'F#4'], ['B3', 'D4', 'G4']][(b // 2) % 4], 0.38, 0.3)
for t, p, d in (
    (22.0, 'D5', 0.12),
    (22.25, 'E5', 0.12),
    (22.5, 'G5', 0.25),
    (23.25, 'E5', 0.12),
    (23.5, 'D5', 0.25),
    (24.25, 'F#5', 0.12),
    (24.5, 'A5', 0.12),
    (25.0, 'B5', 0.3),
):
    tromp(t, p, d, 0.5, 0.42)
for i, p in enumerate(['D4', 'E4', 'F#4', 'A4', 'B4', 'D5']):
    n(25.62 + i * 0.06, 'marimba', p, 0.3, 0.5, -0.2 + 0.08 * i, 0.7)
tadaa(26.0, 1.0)
n(26.0, 'vibraphone', 'G4', 2.0, 0.6, 0, 0.8)
n(26.0, 'vibraphone', 'A4', 2.0, 0.5, 0.2, 0.7)
bass(26.5, 'G2', 0.6, 0.8)
mu = S.render(E, dur=D, master=False).astype(np.float64)
mu = S.room(mu, 0.24, 0.16).astype(np.float64)
mu = mu[: int(D * SR)]

# ---- Geräusche ----
T = K.T


def brumm(d, v=1.0):  # Förderband: Motor, Rollen
    t = T(d)
    y = (
        0.5 * np.sin(2 * np.pi * 58 * t)
        + 0.3 * np.sin(2 * np.pi * 116 * t + 0.4)
        + 0.8 * K.norm(K.band(K.rausch(d), 90, 700)) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 9 * t)) * 0.5)
    )
    return K.rampe(K.norm(y), 0.05, 0.3) * 0.24 * v


def strahl(d, a=900, b=5200, v=1.0):  # Scan: surrender Strich
    n_ = int(d * SR)
    p = np.linspace(0, 1, n_)
    w = K.rausch(d)
    y = K.filterlauf(w, a * (b / a) ** p, 4.0)
    s = np.sign(np.sin(2 * np.pi * np.cumsum(120 + 40 * p) / SR))
    q = K.band(s, 300, 4500) * 0.35
    return K.rampe(K.norm(K.norm(y) + q) * np.sin(np.pi * np.clip(p * 0.94 + 0.04, 0, 1)) ** 0.6, 0.01, 0.03) * 0.30 * v


def piep(f=1318, d=0.09, v=1.0):
    t = T(d)
    return K.rampe(np.sin(2 * np.pi * f * t) + 0.25 * np.sin(4 * np.pi * f * t), 0.004, 0.02) * 0.20 * v


def surren(d, v=1.0):  # Propellerscheiben fliegen aus
    p = np.linspace(0, 1, int(d * SR))
    f = 34 + 38 * np.sin(np.pi * p)
    a = 0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR)
    y = K.band(K.rausch(d), 500, 5200) * a**2
    return K.rampe(K.norm(y) * np.sin(np.pi * p) ** 0.8, 0.02, 0.05) * 0.30 * v


g = np.zeros((int(D * SR), 2))
L = lambda x, t, v=1.0, p=0.0: K.leg(g, x, t, v, p)
for i, z in enumerate(R):
    a = max(0, z['an'])
    L(brumm(z['scan'] - a + 0.25), a, 0.9 if i else 0.8, -0.2)
    L(K.tief(strahl(0.55 if i else 0.6, 500, 2600), 4200), z['scan'] - 0.62, 0.55, 0)
    L(piep(988), z['scan'] - 0.02, 0.7)
    L(piep(1318, 0.12), z['scan'] + 0.09, 0.7)
    if i:
        L(K.wisch(0.5), z['an'] - 0.05, 0.7, 0.4)
    L(K.wisch(0.6), z['scan'] + 0.1, 0.55)
    for k in range(3):
        L(K.bums(58, 0.3), z['zahl'] + k * 0.5, 0.75)
    L(K.tief(strahl(0.52, 700, 3600), 5200), z['loes'], 0.62, 0)
    L(piep(1318, 0.06), z['loes'] + 0.02, 0.35)
L(surren(1.05), R[2]['streu'], 1.0, 0)
for i in range(10):
    L(K.plopp(0.7, 300 + 34 * i), 17.05 + i * 0.045, 0.42, -0.5 + 0.1 * i)
for t, v, q in ((5.35, 0.5, 0.3), (6.25, 0.3, 0), (11.35, 0.5, -0.3), (12.2, 0.35, 0), (18.4, 0.5, -0.4), (19.5, 0.7, 0.2)):
    L(K.wisch(0.42), t, v, q)
for t, q in ((5.8, 0.3), (6.25, 0), (6.7, 0), (11.85, -0.1), (12.6, 0.1), (18.8, -0.4), (19.2, -0.4)):
    L(piep(1568, 0.05), t, 0.32, q)
L(K.plopp(1.2, 190), 19.97, 0.9, 0.3)
L(K.plopp(1.0, 420), 20.86, 0.7, 0.3)
L(K.stempel(0.8), Z['katze'] + 0.06, 0.7, 0.3)
L(K.miau(), 20.90, 1.25, 0.35)
L(K.wisch(0.6), Z['zettel'] - 0.02, 1.0)
for i in range(3):
    L(K.plopp(1, 300 + 50 * i), Z['zeilen'] + i * 0.16 + 0.03, 0.8, -0.3)
    L(K.strich(), Z['haken'] + i * 0.25, 1.1, 0.3)
L(K.plopp(1.1, 360), Z['link'] + 0.02, 0.9, -0.1)
L(K.klick(), Z['link'] + 0.72, 0.9, -0.1)
g = S.room(g, 0.12, 0.09).astype(np.float64)[: int(D * SR)]

# ---- Stimme ----
v = K.norm(STIMME, 0.7)
v = K.presse(v, 0.16, 2.6)
v = K.norm(v, 0.62)
vs = S.room(v, 0.06, 0.07).astype(np.float64)[: int(D * SR)]
vs *= 0.60 / np.abs(vs).max()
d = K.senke(v, 8.0)[:, None]
d2 = K.senke(v, 3.5)[:, None]
mu *= 0.46 / np.percentile(np.abs(mu), 99.97)
K.fertig(ZIEL, vs, mu * d + g * 0.55 * d2)
