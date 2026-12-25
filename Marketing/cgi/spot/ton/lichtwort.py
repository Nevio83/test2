"""Ton für lichtwort_lampen.json: Vibraphon im Dunkeln, Lichtschalter, unter Wasser Harfe, Disco mit Streichern, helles Ende in Dur.
LEMO=<Ordner von lemo-opuscar> python3 Marketing/cgi/spot/ton/lichtwort.py <stimme.flac> <ton.wav>"""

import numpy as np
import mischung as K

S, CFG, STIMME, ZIEL = K.start('lichtwort_lampen.json')
S.seed(25)
SR, D, B = K.SR, CFG['dauer'], CFG['schlag']
Z = {k: v * B for k, v in CFG['szenen'].items()}
WASSER = Z['tauch'] - 0.6 * B
E = []


def n(t, inst, p, d=0.25, v=0.6, pan=0.0, g=1.0):
    E.append((t, inst, p, d, v, pan, g))


def akkord(t, inst, ps, d, v, g, roll=0.0, b=0.3):
    for i, p in enumerate(ps):
        n(t + i * roll, inst, p, d, v, -b + 2 * b * i / max(1, len(ps) - 1), g)


def bass(t, p, v=0.7, d=0.3):
    n(t, 'jazz_bass', p, d, v, 0, 1.15)


def hut(t, v=0.3, offen=0):
    n(t, 'hihat', 'open' if offen else 'closed', 0.2, v, 0.3, 0.34)


# ---- Oh? Jede Lampenfarbe hat ihren Ton ----
akkord(0, 'vibraphone', ['D4', 'A4', 'C5'], 2.4, 0.5, 0.7)
for i, p in enumerate(['A5', 'C6', 'E6', 'F6']):
    n(i * B, 'glockenspiel', p, 1.0, 0.5, -0.2 + 0.13 * i, 0.32)
    n(i * B, 'vibraphone', p.replace('6', '5').replace('A5', 'A4'), 1.4, 0.55, 0.2, 0.6)
    bass(i * B, ['D2', 'D2', 'C2', 'A#1'][i], 0.75)
    hut((i + 0.5) * B, 0.24)
akkord(2 * B, 'vibraphone', ['D4', 'F4', 'A4'], 1.2, 0.36, 0.55)
n(3 * B, 'violins_trem', 'D5', 1.1, 0.4, 0, 0.26)
# ---- Klick: still, bis das Licht angeht ----
T0 = Z['klick']
n(T0, 'contrabass', 'D2', 1.1, 0.4, 0, 0.45)
AN = T0 + 2 * B
for i, (ak, u) in enumerate([(['A3', 'C4', 'E4', 'G4'], 'F2'), (['G3', 'B3', 'D4', 'F#4'], 'G2'), (['A3', 'C#4', 'E4', 'B4'], 'A2'), (['A3', 'C4', 'E4', 'G4'], 'F2')]):
    t = AN + i * B
    akkord(t, 'vibraphone', ak, 0.9, 0.5, 0.62, 0.008)
    akkord(t, 'violas_pizz', ak[1:], 0.3, 0.5, 0.5)
    n(t, 'glockenspiel', ['E6', 'F#6', 'B5', 'G6'][i], 0.9, 0.42, 0.3, 0.26)
    bass(t, u, 0.8)
    bass(t + B / 2, u, 0.45, 0.15)
    n(t, 'cajon', 'bass', 0.3, 0.55, 0, 0.8)
    hut(t + B / 2, 0.3)
# ---- Tauch ab: Harfe steigt wie Blasen ----
for i in range(20):
    t = WASSER + 0.35 + i * B / 4
    if t < Z['disco'] - 0.2:
        n(t, 'harp', ['D3', 'A3', 'D4', 'F4', 'A4', 'C5', 'E5', 'A5', 'F5', 'C5'][i % 10], 1.2, 0.42 + 0.1 * (i % 5 == 0), -0.5 + 0.1 * (i % 10), 0.72)
akkord(WASSER + 0.2, 'glass', ['D4', 'A4', 'E5'], 3.0, 0.45, 0.42)
for p in ('D3', 'A3'):
    n(WASSER + 0.2, 'cellos', p, 2.9, 0.4, -0.2, 0.42)
for k in (0.6, 2.6, 4.6):
    bass(Z['tauch'] - 0.6 * B + k * B, 'D2', 0.6, 0.6)
# ---- Disco ----
T0 = Z['disco']
for i in range(4):
    t = T0 + i * B
    u = ['D2', 'D2', 'G2', 'A2'][i]
    for k in range(4):
        n(t + k * B / 4, 'electric_bass', u if k % 2 == 0 else u.replace('2', '3'), 0.12, 0.75 - 0.15 * (k % 2), 0, 0.95)
    hut(t + B / 2, 0.5, 1)
    hut(t + B / 4, 0.24)
    hut(t + 3 * B / 4, 0.24)
    if i % 2:
        n(t, 'claps', 'group', 0.3, 0.7, 0.1, 0.6)
    akkord(t + B / 2, 'electric_guitar', [['F4', 'A4', 'C5'], ['F4', 'A4', 'C5'], ['F4', 'B4', 'D5'], ['G4', 'C#5', 'E5']][i], 0.1, 0.6, 0.42)
for k, p in enumerate(['D5', 'F5', 'A5', 'C6', 'A5', 'F5', 'G5', 'A5', 'B5', 'D6', 'B5', 'G5', 'A5', 'C#6', 'E6', 'A6']):
    n(T0 + k * B / 4, 'violins_spic', p, 0.12, 0.62 + 0.12 * (k % 4 == 0), 0.2, 0.52)
# ---- Licht an: Dur ----
T0 = Z['an']
akkord(T0, 'harp', ['D3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5', 'D6'], 2.0, 0.6, 0.7, 0.035)
akkord(T0, 'violins', ['F#4', 'A4', 'D5'], 1.9, 0.45, 0.3)
n(T0, 'glockenspiel', 'D6', 1.4, 0.6, 0.3, 0.4)
for i in range(6):
    t = T0 + i * B
    u, ak = [('D2', ['F#4', 'A4', 'D5']), ('A2', ['F#4', 'A4', 'E5']), ('G2', ['G4', 'B4', 'D5']), ('A2', ['G4', 'A4', 'C#5']), ('D2', ['F#4', 'A4', 'D5']), ('A2', ['G4', 'A4', 'C#5'])][i]
    bass(t, u, 0.75)
    if i:
        akkord(t + B / 2, 'vibraphone', ak, 0.4, 0.45, 0.55)
    n(t, 'cajon', 'bass', 0.3, 0.5, 0, 0.7) if i % 2 == 0 else n(t, 'claps', 'group', 0.3, 0.42, 0.1, 0.36)
    hut(t + B / 2, 0.28)
T1 = T0 + 6 * B
akkord(T1, 'harp', ['D3', 'A3', 'F#4', 'A4', 'D5', 'A5'], 1.0, 0.6, 0.7, 0.02)
akkord(T1, 'vibraphone', ['D4', 'F#4', 'A4'], 1.0, 0.55, 0.6)
n(T1, 'glockenspiel', 'D6', 1.0, 0.55, 0.3, 0.4)
bass(T1, 'D2', 0.8, 0.7)

mu = S.room(S.render(E, dur=D, master=False).astype(np.float64), 0.22, 0.16).astype(np.float64)[: int(D * SR)]
t = K.T(D)[: len(mu)]
# Unter Wasser klingt alles dumpf, im Dunkeln vor „Licht an“ ist es still
nass = np.clip((t - WASSER) / 0.4, 0, 1) * np.clip((Z['disco'] - t) / 0.12, 0, 1)
dumpf = np.stack([K.tief(mu[:, k], 1500) for k in (0, 1)], 1)
mu = mu * (1 - 0.8 * nass[:, None]) + dumpf * 0.95 * nass[:, None]
mu *= (1 - np.clip((t - Z['aus']) / 0.05, 0, 1) * np.clip((Z['an'] - t) / 0.003, 0, 1))[:, None]
mu *= np.clip((D - t) / 0.5, 0, 1)[:, None]

# ---- Geräusche ----
g = np.zeros((int(D * SR), 2))
L = lambda x, t, v=1.0, p=0.0: K.leg(g, x, t, v, p)
schalter = lambda t, v=1.0: (L(K.klack(), t - 0.03, v), L(K.klick(), t, 0.9 * v))
rausch = lambda d, a, b, v=1.0: K.rampe(K.norm(K.filterlauf(K.rausch(d), K.lauf(a, b, d), 2.2)) * np.linspace(0, 1, int(round(d * SR))) ** 2, 0.02, 0.04) * 0.4 * v
L(rausch(0.62, 2600, 260)[::-1], 0, 0.7)
for i in range(1, 4):
    L(K.klick(), i * B, 0.6, -0.2)
L(rausch(0.62, 300, 1800), 4 * B - 0.05, 0.9)
L(K.klack(), Z['klick'] - 0.04, 0.8)
L(rausch(0.42, 1800, 500), Z['klick'] + 0.16, 0.6, -0.2)
L(K.stellen(), Z['klick'] + B, 1.1, -0.2)
schalter(AN, 1.4)
for i in range(1, 3):
    L(K.tapp(), AN + i * B, 0.8, -0.2)
L(K.giessen(0.62), WASSER, 0.6)
L(K.tief(K.rausch(3.0), 260) * np.hanning(3 * SR) * 0.9, WASSER + 0.1, 0.35)
L(K.norm(K.blasen(1.5, 260, 900, 16), 0.3), WASSER + 1.75, 0.6, 0.25)
L(K.norm(K.blasen(1.0, 380, 1300, 9), 0.25), WASSER + 2.2, 0.5, -0.3)
for i in range(4):
    L(K.bums(48, 0.34), Z['disco'] + i * B, 1.25)
L(rausch(0.3, 500, 3500), Z['disco'] - 0.3, 0.8)
L(K.klack(), Z['aus'], 1.1)
schalter(Z['an'], 1.6)
for i in range(3):
    L(K.wisch(0.4), Z['an'] + 0.28 + i * 0.16, 0.5, 0.3)
    L(K.plopp(1, 300 + 60 * i), Z['an'] + 0.42 + i * 0.16, 0.6, -0.3)
L(K.klick(), Z['an'] + 2.6, 1.1)
g = S.room(g, 0.12, 0.09).astype(np.float64)[: int(D * SR)]

# ---- Stimme ----
v = K.norm(K.presse(K.norm(STIMME, 0.7), 0.16, 2.6), 0.62)
vs = S.room(v, 0.1, 0.1).astype(np.float64)[: int(D * SR)]
vs *= 0.60 / np.abs(vs).max()
mu *= 0.46 / np.percentile(np.abs(mu), 99.97)
K.fertig(ZIEL, vs, mu * K.senke(v, 9.0)[:, None] + g * 0.6 * K.senke(v, 4.5)[:, None])
