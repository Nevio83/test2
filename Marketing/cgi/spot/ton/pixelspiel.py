"""Ton für 113_stirnlampe_pixelspiel.json: Konsolenmusik, zur Karte mit dem echten Foto kommen echte Instrumente dazu, Geräusche, Stimme.
LEMO=<Ordner von lemo-opuscar> python3 Marketing/cgi/spot/ton/pixelspiel.py <stimme.flac> <ton.wav>"""

import numpy as np
import konsole as C
import mischung as K

S, CFG, STIMME, ZIEL = K.start('113_stirnlampe_pixelspiel.json')
S.seed(13)
SR = K.SR
D = CFG['dauer']
Z = CFG['zeiten']
s = CFG['saetze']
LE, AK, BA, SC, FX, BL = [C.Spur(D) for _ in range(6)]
lead = lambda t, s, v=0.42, b=0.25, **k: C.melodie(LE, t, s, v=v, breite=b, pan=k.pop('pan', 0.12), **k)
ak = lambda t, p, d, v=0.26, b=0.125, **k: C.akkord(AK, t, p.split(), d, v, b, k.pop('pan', -0.28), **k)
stich = lambda t, p, v=0.24, b=0.25: [C.kurz(AK, t, q, v, b, -0.3 + 0.3 * i, 0.08, 0.04) for i, q in enumerate(p.split())]
ba = lambda t, p, d=0.16, v=0.62, **k: C.bass(BA, t, p, d, v, **k)
kick = lambda t, v=0.8: C.bumm(SC, t, v)
snare = lambda t, v=0.42: C.patsch(SC, t, v)
hat = lambda t, v=0.13, d=0.03: C.zisch(SC, t, v, d)
tom = lambda t, f=150, v=0.55, pan=0.0: C.trommel(SC, t, f, v, 0.2, pan)

# ===== Musik (Viertel = .4 s, Sechzehntel = .1 s) =====
# 0,0 Zuhause: heller Auftakt, dann geht die Konsole aus
ak(0, 'C4 E4 G4', Z['aus'] - 0.02, 0.30)
lead(0, 'G5:1 E5:1 G5:1 C6:2', 0.44)
ba(0, 'C3', 0.18)
ba(0.2, 'G2', 0.12)
ba(0.3, 'C3', 0.18)
kick(0)
hat(0.1)
snare(0.2, 0.34)
hat(0.3)
hat(0.4)
a = Z['aus']
C.ton(LE, a, 'C6', 0.62, 0.40, 0.25, 0.1, 0.05, 0.5, 0.2, 1.2, 'C3', 0.6)
C.akkord(AK, a, [C.hz('G4') * 0.97, C.hz('E4') * 0.94], 0.4, 0.18, 0.125, -0.2, 22, 0.02, 0.16, 0)
C.bass(BA, a, 'C3', 0.6, 0.7, 25.0, 0.55)
# 1,2 Dunkel: schleichen in a-Moll
for t, p, v in (
    (1.2, 'A2', 0.62),
    (1.6, 'E3', 0.5),
    (2.0, 'A2', 0.6),
    (2.2, 'C3', 0.42),
    (2.4, 'E3', 0.5),
    (2.6, 'D#3', 0.5),
    (2.8, 'E3', 0.46),
):
    ba(t, p, 0.09, v)
for t, p in ((1.4, 'C5 E5'), (1.8, 'C5 E5'), (2.2, 'C5 E5'), (2.6, 'C5 D#5')):
    stich(t, p, 0.15, 0.125)
for i in range(9):
    hat(1.2 + 0.2 * i, 0.10 if i % 2 else 0.05, 0.02)
# 3,0 Fahrt in den Keller: Treppe abwärts, unten tiefer Ton und Tropfen
for i, p in enumerate('A5 G5 F5 E5 D5 C5 B4 A4 G4 F4'.split()):
    C.kurz(LE, 3.0 + i * 0.095, p, 0.30, 0.25, 0.25 - 0.05 * i, 0.08, 0.05)
ba(3.0, 'A3', 0.95, 0.55, nach='A1', gleit=0.92)
tom(3.96, 95, 0.8)
C.scheppern(SC, 3.96, 0.10, 0.8, 7000)
C.bass(BA, 4.0, 'A2', 1.0, 0.30)
C.bass(BA, 4.0, 'E3', 1.0, 0.18)
[C.kurz(LE, t, p, 0.16, 0.125, q, 0.06, 0.05) for t, p, q in ((4.4, 'E6', 0.5), (4.8, 'B5', -0.5), (5.0, 'E6', 0.3))]
# 5,2 Auswahl: gemütlicher Menü-Takt
for i, (p, q) in enumerate((('C3', 'G2'), ('E3', 'G2'), ('A2', 'E3'), ('A2', 'E3'), ('D3', 'A2'), ('G2', 'D3'))):
    t = 5.2 + 0.4 * i
    ba(t, p, 0.15, 0.56)
    ba(t + 0.2, q, 0.1, 0.42)
    kick(t, 0.5)
    hat(t + 0.2, 0.13)
    hat(t + 0.1, 0.05)
    hat(t + 0.3, 0.05)
    stich(t + 0.2, ['E4 G4 B4', 'E4 G4 C5', 'E4 G4 C5', 'E4 A4 C5', 'F4 A4 C5', 'F4 G4 B4'][i], 0.15)
    if i % 2:
        snare(t, 0.20)
lead(5.2, 'G5:1 .:1 E5:1 .:1 G5:1 A5:1 G5:2', 0.22, 0.125)
lead(6.4, 'E5:1 D5:1 C5:1 A4:1 .:1 C5:1 D5:2', 0.20, 0.125)
# 7,8 Kerze: Spieluhr, dann aus
for t, p, v in ((7.7, 'E5', 0.16), (7.8, 'G5', 0.18), (7.9, 'C6', 0.2), (8.0, 'E6', 0.22), (8.1, 'G6', 0.2)):
    C.kurz(LE, t, p, v, 0.125, 0.2, 0.1, 0.08)
ba(7.8, 'C3', 0.3, 0.4)
C.ton(LE, 8.32, 'D#4', 0.12, 0.24, 0.5, 0, 0.02, 0.08, 0.3)
C.ton(LE, 8.45, 'D4', 0.13, 0.24, 0.5, 0, 0.03, 0.1, 0.3, 1.0)
for i, p in enumerate('G4 B4 D5 F5 G5 B5 D6 F6'.split()):
    C.kurz(LE, 8.8 + i * 0.05, p, 0.24 + 0.02 * i, 0.25, 0.1, 0.05, 0.06)
for i in range(8):
    snare(8.8 + i * 0.05, 0.06 + 0.028 * i)
ba(8.8, 'G2', 0.36, 0.55)
# 9,2 Fund: Fanfare
F = Z['fund']
lead(F, 'C5:1 E5:1 G5:1 C6:1', 0.44, 0.5)
lead(F, 'G4:1 C5:1 E5:1 G5:1', 0.30, 0.25, pan=-0.2)
C.ton(LE, 9.6, 'E6', 0.62, 0.44, 0.5, 0.12, 0.1, 0.5, 0.7, 0.35)
C.ton(LE, 9.6, 'C6', 0.62, 0.30, 0.25, -0.2, 0.1, 0.5, 0.7, 0.35)
ak(9.6, 'C4 E4 G4 C5', 0.66, 0.26)
ba(9.2, 'C3', 0.1)
ba(9.3, 'C3', 0.08)
ba(9.4, 'C3', 0.08)
ba(9.6, 'C3', 0.6, 0.66)
for t in (9.2, 9.3, 9.4, 9.5):
    snare(t, 0.24)
kick(9.6, 0.9)
C.scheppern(SC, 9.6, 0.22, 0.9)
for t, p, l, m in ((10.4, 'G#4 C5 D#5', 'C6', 'G#5'), (10.8, 'A#4 D5 F5', 'D6', 'A#5'), (11.2, 'C5 E5 G5', 'E6', 'C6')):
    ak(t, p, 0.32, 0.25)
    C.ton(LE, t, l, 0.32, 0.42, 0.5, 0.12, 0.08, 0.3, 0.6, 0.3)
    C.ton(LE, t, m, 0.32, 0.28, 0.25, -0.2, 0.08, 0.3, 0.6, 0.3)
    ba(t, p.split()[0].replace('4', '2').replace('5', '3'), 0.3, 0.62)
    kick(t, 0.8)
    snare(t + 0.2, 0.3)
    snare(t + 0.3, 0.2)
C.scheppern(SC, 11.2, 0.18, 0.7)
# 11,6 freie Hände
for i, (p, q) in enumerate((('C3', 'G3'), ('F3', 'C3'), ('G3', 'G2'))):
    t = 11.6 + 0.4 * i
    ba(t, p, 0.15, 0.6)
    ba(t + 0.2, q, 0.1, 0.45)
    kick(t, 0.7)
    snare(t + 0.2, 0.3)
    hat(t + 0.1, 0.12)
    hat(t + 0.3, 0.12)
    stich(t + 0.2, ['E4 G4 C5', 'F4 A4 C5', 'F4 B4 D5'][i], 0.2)
lead(11.6, 'G5:1 .:1 E5:1 G5:1 A5:1 .:1 C6:1 A5:1 B5:1 .:1 D6:1 .:1', 0.30, 0.25)
for i in range(4):
    tom(12.4 + i * 0.1, 230 - 40 * i, 0.34 + 0.05 * i, 0.3 - 0.2 * i)


# 12,8 Treppe: Kellergroove in a-Moll
def groove(t0, sechz, v=1.0, akk=True):
    R1 = {0: 'A2', 3: 'A2', 4: 'C3', 6: 'D3', 8: 'E3', 11: 'E3', 12: 'G3', 13: 'E3', 14: 'D3', 15: 'C3'}
    for i in range(sechz):
        t = t0 + i * 0.1
        k = i % 16
        if k in R1:
            ba(t, R1[k], 0.15 if k in (0, 4, 6, 8) else 0.08, 0.62 * v)
        if k in (0, 6, 10):
            kick(t, 0.72 * v)
        if k in (4, 12):
            snare(t, 0.36 * v)
        hat(t, (0.14 if k % 4 == 2 else 0.08 if k % 2 == 0 else 0.04) * v)
        if akk and k in (2, 10):
            stich(t, 'A4 C5 E5' if k == 2 else 'G4 B4 E5', 0.17 * v)


groove(12.8, 24)
lead(12.8, 'E6:1 .:1 C6:1 A5:1 .:2', 0.32, 0.25)
lead(13.4, '.:1 A4:1 C5:1 E5:1 D5:2 C5:1 .:1', 0.20, 0.5)
C.ton(LE, 15.2, 'A5', 0.32, 0.28, 0.25, 0.1, 0.05, 0.4, 0.6, 0.1, 'E5', 0.3)
groove(15.2, 7, 0.9, False)
# Halt vor dem Klotz, nur Bass, dann Sprung und Landung auf dem Schlag
for i in range(3):
    ba(16.0 + 0.1 * i, ['A2', 'A#2', 'B2'][i], 0.06, 0.40 + 0.04 * i)
    hat(16.0 + 0.1 * i, 0.07)
C.ton(LE, 16.3, 'A4', 0.34, 0.30, 0.25, 0, 0.1, 0.3, 0.7, 0, 'A5', 0.3)
kick(16.8, 0.9)
snare(16.8, 0.36)
C.scheppern(SC, 16.8, 0.12, 0.4)
for t, p in ((16.8, 'A2'), (17.0, 'A2'), (17.1, 'C3'), (17.2, 'D3'), (17.4, 'E3')):
    ba(t, p, 0.12, 0.58)
for i in range(8):
    hat(16.8 + 0.1 * i, 0.11 if i % 2 == 0 else 0.04)
stich(17.0, 'A4 C5 E5', 0.16)
snare(17.2, 0.32)
lead(16.8, 'C5:1 E5:1 A5:2', 0.22, 0.25)
[tom(17.4 + 0.05 * i, 220 - 30 * i, 0.30 + 0.06 * i, 0.3 - 0.2 * i) for i in range(4)]
# 17,6 Kellermonster
M = Z['monster']
for i in range(14):
    C.kurz(
        LE,
        M + i * 0.024,
        1500 * 2 ** (-(i // 2) * 2.0 / 12) * (1 if i % 2 else 1.0595),
        0.26,
        0.125,
        (-1) ** i * 0.4,
        0.024,
        0.05,
    )
kick(M, 1.0)
ba(M, 'E2', 0.28, 0.9)
C.ton(AK, M, 'E3', 0.26, 0.30, 0.5, -0.2, 0.05, 0.12, 0.3, 0)
C.ton(AK, M, 'A#3', 0.26, 0.26, 0.5, 0.2, 0.05, 0.12, 0.3, 0)
C.scheppern(SC, M, 0.16, 0.3, 9000)
ba(M + 0.34, 'E2', 0.5, 0.7)
C.ton(AK, M + 0.34, 'E3', 1.5, 0.20, 0.5, -0.2, 0.2, 2.0, 0.8, 0.2)
C.ton(AK, M + 0.34, 'F3', 1.5, 0.16, 0.5, 0.2, 0.2, 2.0, 0.8, 0.2)
kick(M + 0.34, 1.0)
C.scheppern(SC, M + 0.34, 0.16, 0.9, 6000)
for i, p in enumerate(('E3', 'E3', 'F3', 'E3', 'E3', 'E3', 'G3', 'F#3')):
    t = 18.0 + 0.2 * i
    t <= 19.42 and (ba(t, p, 0.13, 0.6), hat(t, 0.05), hat(t + 0.1, 0.03))
for t in (18.0, 18.12, 18.8, 18.92):
    kick(t, 0.7)
for i in range(16):
    C.akkord(AK, 17.94 + i * 0.1, ['E4', 'G4', 'A#4', 'C#5'], 0.08, 0.05 + 0.010 * i, 0.125, 0.3 * (-1) ** i, 60, 0.02, 0.1, 0.3)
for i in range(8):
    snare(19.1 + i * 0.05, 0.04 + 0.03 * i)
# 19,6 Stille im Keller: leiser Grundton, damit es nicht abreißt
C.bass(BA, 19.62, 'C3', 1.1, 0.16)
C.ton(AK, 19.62, 'G3', 1.1, 0.035, 0.5, 0.2, 0.6, 0.6, 0.5, 0.3)
FX.leg(C.rausch(1.2, 700) * C.huelle(1.18, 1.2, 1, 1, 0.02), 19.6, 0.030, 0)
# 20,8 Nur die Katze: hüpfende kleine Weise
for i, p in enumerate(('C3', 'G2', 'C3', 'E3', 'F3', 'C3', 'G2', 'B2')):
    ba(20.8 + 0.2 * i, p, 0.09, 0.5)
for i in range(8):
    hat(20.8 + 0.2 * i, 0.08)
    i % 2 and stich(20.8 + 0.2 * i, ['E4 G4', 'E4 G4', 'F4 A4', 'F4 B4'][i // 2], 0.14)
lead(20.8, 'E5:1 .:1 G5:1 .:1 E5:1 F5:1 F#5:1 G5:1 A5:1 .:1 G5:1 .:1 F5:1 D5:1 B4:1 .:1', 0.22, 0.25)
# 22,4 Kasten: es steigt, Klack, Strom an
KA = Z['kasten']
KL = Z['klack']
LI = Z['licht']
for i in range(5):
    C.akkord(AK, KA + 0.1 * i, [C.hz(p) * 2 ** (i / 12) for p in ('G4', 'B4', 'D5')], 0.08, 0.12 + 0.02 * i, 0.25, 0, 60)
    ba(KA + 0.1 * i, C.hz('G2') * 2 ** (i / 12), 0.08, 0.5)
    hat(KA + 0.1 * i, 0.07 + 0.01 * i)
for i, p in enumerate('C4 E4 G4 C5 E5 G5 C6'.split()):
    C.kurz(LE, KL + 0.05 + i * 0.036, p, 0.20 + 0.02 * i, 0.25, -0.3 + 0.1 * i, 0.06, 0.06)


# 23,2 Strom da: Thema in C-Dur
def takt(t, p, q, a, v=1.0, voll=True):  # zwei Viertel: Bass, Schlagzeug, Akkorde
    for i in range(4):
        ba(t + 0.2 * i, [p, q, p, q][i], 0.15 if i % 2 == 0 else 0.1, (0.62 if i % 2 == 0 else 0.46) * v)
        hat(t + 0.2 * i + 0.1, 0.11 * v, 0.04)
    kick(t, 0.85 * v)
    snare(t + 0.4, 0.40 * v)
    kick(t + 0.3, 0.5 * v) if voll else None
    for i in (1, 3):
        stich(t + 0.2 * i, a, 0.17 * v)
    ak(t, a, 0.72, 0.10 * v, 0.25)


W = [
    (LI, 'C3', 'G3', 'E4 G4 C5'),
    (LI + 0.8, 'F3', 'C3', 'F4 A4 C5'),
    (LI + 1.6, 'C3', 'G3', 'E4 G4 C5'),
    (LI + 2.4, 'A2', 'E3', 'E4 A4 C5'),
    (LI + 3.2, 'F2', 'C3', 'F4 A4 C5'),
    (LI + 4.0, 'G2', 'D3', 'F4 G4 B4'),
]
for i, w in enumerate(W):
    takt(*w, 1.0 if i < 2 else 0.75)
C.scheppern(SC, LI, 0.18, 0.8, 12000)
C.scheppern(SC, LI + 1.6, 0.12, 0.8, 12000)
TH = 'E5:3 D5:1 C5:2 G4:2 A4:2 C5:1 A4:1 G4:2 E4:2 F4:1 A4:1 C5:2 A4:1 C5:1 F5:2 E5:2 D5:2 B4:2 D5:2 G5:1 F5:1 D5:1 B4:1'
lead(LI, 'C5:1 .:1 G4:1 C5:1 E5:3 D5:1 C5:2 A4:2 B4:2 D5:2', 0.42, 0.25)
lead(LI, 'C6:1 .:1 G5:1 C6:1 E6:3 D6:1 C6:2 A5:2 B5:2 D6:2', 0.16, 0.5, pan=-0.25)
lead(LI + 1.6, TH, 0.34, 0.25)
EN = LI + 5.2
ba(EN - 0.4, 'G2', 0.15, 0.6)
ba(EN - 0.2, 'G2', 0.1, 0.5)
kick(EN - 0.4, 0.8)
[snare(EN - 0.4 + 0.1 * i, 0.16 + 0.06 * i) for i in range(4)]
C.ton(LE, EN, 'C5', 0.55, 0.40, 0.25, 0.1, 0.12, 0.3, 0.35, 0.3, aus=0.2)
C.ton(LE, EN, 'E5', 0.55, 0.30, 0.25, -0.2, 0.12, 0.3, 0.35, 0.3, aus=0.2)
ak(EN, 'C4 E4 G4 C5', 0.55, 0.18, 0.25, aus=0.2)
C.bass(BA, EN, 'C3', 0.6, 0.62)
C.bass(BA, EN, 'C2', 0.6, 0.5)
kick(EN, 1.0)
C.scheppern(SC, EN, 0.18, 0.8, 12000)

# ===== Echte Instrumente ab der Karte („gibt es wirklich“) =====
E = []
n = lambda t, inst, p, d=0.25, v=0.6, pan=0.0, g=1.0: E.append((t, inst, p, d, v, pan, g))
for t, p, q, a in W[2:]:
    for i in range(4):
        n(t + 0.2 * i, 'jazz_bass', [p, q, p, q][i], 0.2, 0.62 if i % 2 == 0 else 0.45, 0, 1.0)
    n(t, 'cajon', 'bass', 0.3, 0.7, 0, 0.9)
    n(t + 0.4, 'claps', 'group', 0.3, 0.6, 0.1, 0.5)
    for i in range(8):
        n(t + 0.1 * i, 'hihat', 'closed', 0.1, 0.3 if i % 2 == 0 else 0.18, 0.35, 0.34)
    for k in (0.2, 0.6):
        [n(t + k, 'vibraphone', x, 0.3, 0.42, -0.2 + 0.15 * j, 0.6) for j, x in enumerate(a.split())]


def echt(t, s, inst, v, pan, g, okt=0):
    for q in s.split():
        p, l = q.split(':')
        l = float(l) * 0.1
        if p != '.':
            n(t, inst, p[:-1] + str(int(p[-1]) + okt), max(0.12, l * 0.9), v, pan, g)
        t += l


echt(LI + 1.6, TH, 'glockenspiel', 0.42, 0.3, 0.28, 1)
echt(LI + 1.6, TH, 'vibraphone', 0.55, -0.1, 0.70)
for t, ps in ((LI + 1.6, 'C5 E5 G4'), (LI + 3.2, 'C5 F5 A4'), (EN - 0.4, 'B4 D5 G4'), (EN, 'C5 E5 G4')):
    for inst, p, pan in zip(('trumpet_stac', 'trumpet_stac', 'horn_stac'), ps.split(), (0.25, 0.1, -0.2)):
        n(t, inst, p, 0.3, 0.62, pan, 0.42)
n(EN, 'timpani', 'C3', 0.9, 0.7, 0, 0.6)
n(EN, 'jazz_bass', 'C3', 0.7, 0.8, 0, 1.1)
n(EN, 'cajon', 'bass', 0.3, 0.9, 0, 1.0)
n(EN, 'clash', 'short', 0.7, 0.5, 0.1, 0.24)
n(EN, 'tuba_stac', 'C2', 0.4, 0.6, 0, 0.5)
for i, p in enumerate(('C6', 'E6', 'G6', 'C7')):
    n(EN + 0.05 * i, 'glockenspiel', p, 0.8, 0.5, -0.2 + 0.15 * i, 0.30)
    n(EN + 0.05 * i, 'vibraphone', p[:-1] + str(int(p[-1]) - 1), 0.8, 0.5, -0.2 + 0.15 * i, 0.7)
ec = S.render(E, dur=D, master=False).astype(np.float64)
ec = S.room(ec, 0.34, 0.19).astype(np.float64)[: int(D * SR)]

le = C.echo(C.filter_hp(C.filter_lp(C.filter_lp(LE.raus(D), 9000, 1), 12000, 2), 160, 1), 0.3, 0.24, 3, 3000)
akk = C.echo(C.filter_hp(C.filter_lp(AK.raus(D), 6800, 1), 260, 1), 0.2, 0.14, 2, 3000)
bs = BA.raus(D)
sc = C.filter_lp(SC.raus(D), 13000, 1)
mu = le * 0.95 + akk * 1.05 + bs * 0.56 + sc * 0.95


def zwischen(a, e, r=0.04):
    t = np.arange(len(mu)) / SR
    return (np.clip((t - a) / r, 0, 1) * np.clip((e - t) / r, 0, 1))[:, None]


g_ = zwischen(Z['handy'], 7.72)
mu = mu * (1 - g_) + C.filter_lp(mu, 620, 2) * 1.35 * g_  # Handy im Mund: Musik klingt dumpf
mu = S.room(mu, 0.26, 0.12).astype(np.float64)[: int(D * SR)]

# ===== Geräusche =====
fk = lambda t, p, v=0.34, b=0.25, pan=0.0, d=0.07, tau=0.05: C.kurz(FX, t, p, v, b, pan, d, tau)
fg = lambda t, a_, b_, d, v=0.3, br=0.25, pan=0.0, vib=0.0: C.ton(FX, t, a_, d, v, br, pan, d * 0.5, d * 0.4, 0.4, vib, b_, d)
r = lambda t, d, rate, v=0.3, pan=0.0, tau=None: FX.leg(
    C.rausch(d, rate) * np.ceil(np.exp(-np.arange(int(d * C.R)) / C.R / (tau or d * 0.35)) * 15) / 15, t, v, pan
)


def tippe(t, text, tempo, f=560):  # Schreibmaschine des Textfensters
    for i, c in enumerate(text):
        if i % 2 == 0 and c not in ' .!?':
            C.kurz(BL, t + i / tempo, f * (1 + 0.06 * ((i * 7) % 3 - 1)), 0.30, 0.5, 0, 0.022, 0.02)


for t, d in ((0.14, 0.08), (0.36, 0.06)):
    r(t, d, 3200, 0.20)
FX.leg(C.puls(C.kurve(118.0, 0.5, 0), 0.06) * 0.5 * C.huelle(0.48, 0.5, 1, 1, 0.02), 0, 0.12, 0.5)
r(0.5, 0.09, 15000, 0.6)
fg(0.5, 2600.0, 90.0, 0.16, 0.5, 0.125)
fg(0.52, 3400.0, 700.0, 0.34, 0.16, 0.5, 0.3)  # Zack, Fernseher aus
tippe(Z['satz2'], ''.join(s['kasten']) if isinstance(s['kasten'], list) else s['kasten'], 30)
tippe(Z['satz3'], s['keller'], 30)
r(3.0, 0.95, 5200, 0.10, 0, 0.7)
fk(4.15, 'D#6', 0.22, 0.125, 0.2, 0.09)
fk(4.24, 'A5', 0.22, 0.125, 0.2, 0.16, 0.12)
fk(4.62, 'D#6', 0.16, 0.125, 0.2, 0.05)
for t, p in ((5.2, 'E5'), (5.25, 'A5'), (5.30, 'E6')):
    fk(t, p, 0.26)
for i in range(3):
    fk(5.45 + 0.15 * i, ['C5', 'D5', 'E5'][i], 0.22, 0.5)
fk(5.9, 'B5', 0.26, 0.5)
fk(6.2, 'E5', 0.32, 0.5)
fk(6.25, 'E5', 0.24, 0.5)
for i, (t, f) in enumerate(((6.56, 190), (6.70, 165), (6.84, 178), (6.98, 150))):
    C.ton(FX, t, float(f), 0.10, 0.42, 0.5, 0.1, 0.06, 0.1, 0.6, 1.4, float(f * 0.86), 0.1)  # Mmpf
fk(7.8, 'B5', 0.26, 0.5)
r(7.8, 0.16, 5200, 0.16, 0.5)
r(8.15, 0.30, 6000, 0.34, 0.4, 0.10)
fg(8.15, 700.0, 180.0, 0.16, 0.20, 0.5, 0.4)  # Kerze aus
fk(8.6, 'B5', 0.28, 0.5)
fk(8.8, 'E5', 0.34, 0.5, 0, 0.06)
fk(8.87, 'B5', 0.34, 0.5, 0, 0.12, 0.1)
fk(8.95, 'E5', 0.2, 0.5)
fk(9.05, 'B5', 0.2, 0.5)
for i, t in enumerate((0, 0.1, 0.2, 0.32, 0.45, 0.55)):
    fk(Z['fund'] + t, C.hz('C5') * 2 ** (i * 2 / 12), 0.18, 0.125, -0.3 + 0.1 * i, 0.05)
tippe(Z['fund'] - 0.1, 'Du erhältst: ' + s['lampe'], 26, 620)
for i, (t, p) in enumerate(((10.0, 'G6'), (10.12, 'C7'), (10.62, 'E7'), (10.9, 'C7'), (11.15, 'G6'))):
    fk(t, p, 0.12, 0.125, 0.5 * (-1) ** i, 0.08, 0.07)
r(11.6, 0.22, 9000, 0.24, 0, 0.08)
fg(11.6, 300.0, 1200.0, 0.16, 0.24, 0.25)
for t, q in ((11.95, -0.5), (12.12, 0.5)):
    fk(t, 'E6', 0.30, 0.5, q, 0.06)
    C.ton(FX, t + 0.06, 'A6', 0.22, 0.30, 0.5, q, 0.02, 0.09, 0.1, 0)
kl = lambda t, v=0.4: (
    r(t, 0.012, 20000, v),
    r(t + 0.03, 0.02, 9000, v * 0.7),
    fk(t, 1900.0, v * 0.4, 0.5, 0, 0.012, 0.01),
)  # Schalter an der Lampe
kl(Z['hell'])
fk(Z['hell'] + 0.02, 'E7', 0.16, 0.125, -0.3, 0.2, 0.12)
kl(Z['gedimmt'])
fk(Z['gedimmt'] + 0.02, 'E6', 0.12, 0.5, -0.3, 0.2, 0.12)
kl(Z['sos'] - 0.03)
for i in range(3):
    C.ton(FX, Z['sos'] + 0.36 * i, 'E6', 0.17, 0.24, 0.5, -0.2, 0.17, 1, 1, 0)


def schritt(t, v=0.3, f=95):
    C.bumm(FX, t, v, f * 2, f * 0.8, 0.06)
    r(t, 0.03, 4500, v * 0.5)


for i in range(4):
    schritt(15.02 + 0.19 * i, 0.34, 100 + 12 * (i % 2))
for i in range(6):
    r(15.2 + 0.055 * i, 0.012, 12000, 0.26, -0.1)
    fk(15.2 + 0.055 * i, 1300.0 - 110 * i, 0.10, 0.5, 0, 0.012, 0.01)  # Kopf rastet nach unten
fk(15.95, 'A5', 0.4, 0.25, 0, 0.08)
fk(16.03, 'E6', 0.42, 0.25, 0, 0.22, 0.16)  # !
fg(Z['sprung'], 260.0, 980.0, 0.24, 0.34, 0.5)
schritt(16.8, 0.7, 80)
[schritt(17.02 + 0.19 * i, 0.28, 100 + 12 * (i % 2)) for i in range(3)]
C.ton(FX, 17.98, 62.0, 0.62, 0.40, 0.5, 0, 0.3, 0.3, 0.6, 2.2, 48.0, 0.6)
r(17.95, 0.7, 420, 0.20, 0, 0.4)
fk(17.92, 'B6', 0.2, 0.125, 0, 0.16, 0.12)  # Knurren, Augen auf
tippe(M + 0.15, ' '.join(s['erscheint']), 30, 330)
fk(19.16, 'E5', 0.24, 0.5)
fk(19.44, 'E5', 0.34, 0.5, 0, 0.06)
fk(19.5, 'B5', 0.34, 0.5, 0, 0.10, 0.08)
C.ton(FX, 19.52, 240.0, 0.50, 0.12, 0.25, 0, 0.4, 0.4, 0.8, 0.3, 2600.0, 0.48)
kl(19.62, 0.5)
fk(20.02, 'C7', 0.26, 0.125, 0.1, 0.2, 0.12)  # Zoom
tippe(Z['nur'] - 0.05, s['nurKatze'], 30)
tippe(Z['socke'] - 0.05, s['socke'], 30, 620)
r(KA, 0.14, 9000, 0.20, 0, 0.06)
fg(KA + 0.05, 330.0, 700.0, 0.36, 0.12, 0.5)
tippe(KA, s['jetzt'], 40)
C.bumm(FX, KL - 0.02, 1.0, 160, 48, 0.22)
r(KL - 0.02, 0.03, 16000, 0.7)
r(KL + 0.03, 0.05, 8000, 0.5)
for t, p in ((LI + 0.30, 0.0), (LI + 0.50, -0.3), (LI + 0.72, 0.3)):
    C.bumm(FX, t, 0.5, 210, 80, 0.08)
    r(t, 0.02, 15000, 0.4, p)
    fk(t + 0.02, 'C6', 0.10, 0.25, p, 0.1, 0.08)  # Lampen springen an
tippe(LI - 0.1, s['wieder'], 34, 620)
KT = Z['karte']
for i in range(10):
    r(KT + 0.05 * i, 0.026, 5200, 0.16 + 0.008 * i, -0.1, 0.012)
    fk(KT + 0.05 * i, 240.0 + 14 * i, 0.06, 0.5, -0.1, 0.02, 0.015)  # Packzettel ruckt herunter wie aus dem Drucker
C.bumm(FX, KT + 0.5, 0.7, 130, 60, 0.14)
fk(KT + 1.52, 'G6', 0.14, 0.25, 0, 0.1, 0.08)
fk(KT + 1.60, 'C7', 0.14, 0.25, 0.1, 0.24, 0.16)
fk(Z['link'] + 0.16, 'C7', 0.10, 0.25, 0.1, 0.2, 0.14)
tippe(Z['frage'], ''.join(s['frage2']), 32, 620)
fk(Z['link'] - 0.06, 'E5', 0.24, 0.5, 0, 0.06)
fk(Z['link'] + 0.01, 'B5', 0.24, 0.5, 0, 0.10, 0.08)
[fk(Z['link'] + 0.62 + 0.083 * i, 'B5' if i % 2 else 'E5', 0.16, 0.5) for i in range(4)]
fx = C.filter_hp(C.filter_lp(FX.raus(D), 10500, 1), 45, 1)
fx = C.echo(fx, 0.15, 0.12, 2)
fx = S.room(fx, 0.30, 0.14).astype(np.float64)[: int(D * SR)]
bl = C.filter_lp(BL.raus(D), 5200, 1)
g = np.zeros((int(D * SR), 2))
L = lambda x, t, v=1.0, p=0.0: K.leg(g, x, t, v, p)
q_ = K.miau(0.62, ([0, 0.14, 0.4, 0.7, 1], [430, 560, 640, 700, 860]))
L(K.tief(q_, 5200), Z['miau'], 2.0, 0.1)  # fragendes Miau, geht hoch
T_ = Z['karte']
L(K.wisch(0.6), T_ - 0.15, 0.5)
L(K.wisch(0.75), T_ + 0.82, 0.5, -0.1)
[L(K.plopp(1, 320 + 60 * i), T_ + 1.29 + 0.16 * i, 0.85, 0.3) for i in range(3)]
for i in range(3):
    L(K.tapp(), Z['preis'] - 0.70 + 0.25 * i, 0.5, 0.4)
L(K.klick(), Z['preis'] - 0.02, 0.9, 0.3)
L(K.plopp(1.1, 250), Z['preis'] + 0.02, 1.0, -0.2)
g = S.room(g, 0.12, 0.08).astype(np.float64)[: int(D * SR)]

# ===== Stimme =====
v = K.entzischen(K.norm(STIMME, 0.7), 4200, 0.030, 6.0)
v = K.presse(v, 0.16, 2.8)
v = K.norm(v, 0.62)
v = K.entzischen(v, 4200, 0.055, 6.0)
vs = S.room(v, 0.10, 0.08).astype(np.float64)[: int(D * SR)]
vs *= 0.66 / np.abs(vs).max()
d = K.senke(v, 12.5)[:, None]
d2 = K.senke(v, 10.0)[:, None]
mu *= 0.40 / np.percentile(np.abs(mu), 99.9)
ec *= 0.29 / np.percentile(np.abs(ec[int(W[2][0] * SR) :]), 99.9)
fx *= 0.40 / np.percentile(np.abs(fx), 99.95)
bl *= 0.07 / max(1e-6, np.abs(bl).max())
g *= 0.55
t_ = np.arange(len(mu))[:, None] / SR
mu *= np.where(t_ > W[2][0], 0.72, 1.0)
K.fertig(ZIEL, vs, (mu + ec) * d + (fx + g) * d2 + bl * d2)
