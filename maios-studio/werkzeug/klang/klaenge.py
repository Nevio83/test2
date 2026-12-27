"""
Alle Geräusche der App, gerechnet statt aufgenommen. Schreibt app/oberflaeche/klaenge/<name>.ogg (48 kHz, stereo).

    python klaenge.py [name …]

Braucht numpy, scipy und soundfile. Die Namen stehen in motor/effekte.js und werk/spieler.js.
"""
import os
import sys

import numpy as np
import soundfile as sf
from scipy.signal import butter, fftconvolve, sosfilt

SR = 48000
ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'app', 'oberflaeche', 'klaenge')
r = np.random.default_rng(7)

n = lambda d: int(round(d * SR))  # noqa: E731
T = lambda d: np.arange(n(d)) / SR  # noqa: E731
ab = lambda d, tau: np.exp(-T(d) / tau)  # noqa: E731


def rausch(d, farbe=0.0):
    """Rauschen; farbe 1 = rosa, 2 = braun"""
    x = np.fft.rfft(r.standard_normal(n(d)))
    f = np.maximum(np.fft.rfftfreq(n(d), 1 / SR), 20)
    y = np.fft.irfft(x * f ** (-farbe / 2), n(d))
    return y / (np.std(y) + 1e-9)


def filt(x, art, f, o=2):
    return sosfilt(butter(o, np.clip(f, 15, SR * .49), art, fs=SR, output='sos'), x)


tief = lambda x, f, o=2: filt(x, 'low', f, o)  # noqa: E731
hoch = lambda x, f, o=2: filt(x, 'high', f, o)  # noqa: E731
band = lambda x, a, b, o=2: filt(x, 'band', [a, b], o)  # noqa: E731


def wander(x, f, q=1.6):
    """Bandpass, dessen Mitte f (je Abtastwert) wandert: in Stücken gefiltert und weich überblendet."""
    aus, s = np.zeros(len(x)), 1024
    fenster = np.hanning(2 * s)
    y = np.pad(x, (s, 2 * s))
    f = np.pad(np.broadcast_to(f, len(x)), (s, 2 * s), mode='edge')
    ziel = np.zeros(len(y))
    for i in range(0, len(y) - 2 * s, s):
        m = f[i + s]
        teil = np.fft.rfft(y[i:i + 2 * s] * fenster)
        fr = np.fft.rfftfreq(2 * s, 1 / SR) + 1
        teil *= 1 / np.sqrt(1 + q * q * 4 * np.log2(fr / m) ** 2) ** 2
        ziel[i:i + 2 * s] += np.fft.irfft(teil, 2 * s)
    aus = ziel[s:s + len(x)]
    return aus / (np.std(aus) + 1e-9)


def ton(f, d, phase=0.0):
    f = np.broadcast_to(np.asarray(f, float), (n(d),))
    return np.sin(2 * np.pi * np.cumsum(f) / SR + phase)


lauf = lambda a, b, d, k=1.0: a * (b / a) ** (np.linspace(0, 1, n(d)) ** k)  # noqa: E731


def huelle(d, *punkte):
    """Lautstärkeverlauf aus Stützpunkten (Zeit, Wert), weich verbunden"""
    t, w = zip(*punkte)
    return np.interp(T(d), t, w)


def rand(x, an=.004, aus=.02):
    x = x.copy()
    a, b = (min(len(x) // 3, max(1, n(t))) for t in (an, aus))
    f1, f2 = np.linspace(0, 1, a), np.linspace(1, 0, b)
    if x.ndim == 2:
        f1, f2 = f1[:, None], f2[:, None]
    x[:a] *= f1
    x[-b:] *= f2
    return x


def spitze(x, p=1.0):
    return x * p / (np.abs(x).max() + 1e-9)


def stereo(x, pan=0.0):
    a = (np.asarray(pan) + 1) * np.pi / 4
    return np.stack([x * np.cos(a), x * np.sin(a)], 1) * np.sqrt(2)


def weit(bau):
    """Zweimal gerechnet mit anderem Zufall: links und rechts klingen verwandt, nicht gleich"""
    a, b = bau(), bau()
    return np.stack([a * .85 + b * .15, b * .85 + a * .15], 1)


def leg(buf, x, t, g=1.0, pan=0.0):
    if x.ndim == 1:
        x = stereo(x, pan)
    i = n(t)
    m = min(len(x), len(buf) - i)
    if m > 0:
        buf[i:i + m] += x[:m] * g


leer = lambda d: np.zeros((n(d), 2))  # noqa: E731


def hall(x, rt=.8, anteil=.18, hell=5200, vor=.012):
    """Kleiner bis großer Raum aus abklingendem Rauschen"""
    d = rt * 1.25
    ir = np.stack([tief(rausch(d), hell, 1) * np.exp(-6.9 * T(d) / rt) for _ in range(2)], 1)
    ir = np.concatenate([np.zeros((n(vor), 2)), ir])
    ir /= np.sqrt((ir ** 2).sum(0))
    y = np.concatenate([x, np.zeros((n(rt), 2))])
    nass = np.stack([fftconvolve(y[:, k], ir[:, k])[:len(y)] for k in range(2)], 1)
    return y + nass * anteil


def bums(f=52, d=.5, start=3.2, tau=.13):
    return ton(lauf(f * start, f, d, .32), d) * ab(d, tau)


def knacks(d=.05, lo=900, hi=7000, tau=.006):
    return spitze(band(rausch(d), lo, hi) * ab(d, tau))


# ------------------------------------------------------------------ Luft und Bewegung
def luft():
    d = 2.6
    f = 260 * 2 ** (1.5 * np.sin(np.pi * np.linspace(0, 1, n(d)) ** .9))
    y = weit(lambda: wander(rausch(d, .6), f, 1.1)) * huelle(d, (0, 0), (1.1, 1), (2.6, 0))[:, None] ** 1.4
    return hall(y, .6, .15) * .15


def wisch():
    d = .55
    s = np.linspace(0, 1, n(d))
    f = 380 * 2 ** (3.1 * np.sin(np.pi * s ** .72))
    h = np.sin(np.pi * s ** .62) ** 2.2
    y = np.stack([wander(rausch(d, .4), f, 1.5) * h * np.cos(s * np.pi / 2) ** .5, wander(rausch(d, .4), f, 1.5) * h * np.sin(s * np.pi / 2) ** .5], 1)
    return hall(spitze(y), .5, .14) * .72


def zug():
    d = 1.0
    s = np.linspace(0, 1, n(d))
    h = np.where(s < .72, (s / .72) ** 2.6, np.exp(-(s - .72) * 17))
    f = 210 * 2 ** (3.3 * s ** 1.5)
    y = weit(lambda: wander(rausch(d, .5), f, 1.7)) * h[:, None]
    t = stereo(ton(lauf(58, 132, d, 1.6), d) * h * .35)
    return hall(spitze(y * .28 + t), .6, .16) * .8


def steigt():
    d = 2.0
    s = np.linspace(0, 1, n(d))
    h = s ** 2.4 * np.minimum(1, (1 - s) * 40)
    y = weit(lambda: wander(rausch(d, .35), 420 * 2 ** (4.2 * s ** 1.3), .9)) * .26
    y *= (.72 + .28 * np.sin(2 * np.pi * np.cumsum(lauf(5, 26, d, 1.4)) / SR))[:, None]
    b = stereo(tief(ton(lauf(49, 98, d, 1.8), d) + .5 * ton(lauf(73.4, 147, d, 1.8), d), 320)) * .34
    return hall((y + b) * h[:, None], 1.2, .30) * .85


def faellt():
    d = .62
    s = np.linspace(0, 1, n(d))
    y = weit(lambda: wander(rausch(d, .4), 2400 * 2 ** (-2.6 * s), 2.2)) * (s ** 1.4)[:, None] * .25
    p = ton(lauf(880, 210, d, 1.2), d) * s ** 1.2 * .10
    return rand(spitze(y + stereo(p)), .02, .015) * .55


def wind():
    d = 6.0
    boe = lambda: np.interp(T(d), np.linspace(0, d, 13), r.uniform(.35, 1, 13))  # noqa: E731
    y = weit(lambda: wander(rausch(d, 1.0), 240 + 420 * boe(), 1.3) * boe())
    p = weit(lambda: wander(rausch(d), 900 + 700 * boe(), 7) * boe() ** 2)
    return rand(y * .8 + p * .14, .5, .8) * .20


def surren():
    d = 5.0
    f = 96 + 1.2 * np.sin(2 * np.pi * .7 * T(d))
    m = sum(ton(f * k, d, r.uniform(0, 6)) / k ** 1.25 for k in (1, 2, 3, 4, 6, 8, 12))
    y = stereo(m * .30) + weit(lambda: band(rausch(d, .5), 300, 3800)) * .22
    return rand(y, .25, .5) * .20


# ------------------------------------------------------------------ Schläge
def schlag():
    y = leer(1.3)
    leg(y, bums(47, .9, 3.4, .20), 0, 1.0)
    leg(y, spitze(tief(rausch(.4, .6), 420) * ab(.4, .055)), 0, .6)
    leg(y, knacks(.06, 700, 6500, .007), 0, .32)
    return np.tanh(hall(y, .9, .22, 2600) * 1.5) * .72


def knall():
    y = leer(2.0)
    leg(y, bums(38, 1.4, 4.2, .33), 0, 1.0)
    leg(y, weit(lambda: spitze(tief(rausch(1.2, .5), 1500) * ab(1.2, .15))), 0, .7)
    leg(y, knacks(.12, 500, 9000, .014), 0, .5)
    for t in (.09, .16, .27, .39):
        leg(y, knacks(.05, 900, 6000, .008), t, .16, r.uniform(-.7, .7))
    return np.tanh(hall(y, 1.6, .35, 3000) * 1.7) * .78


def aufprall():
    # etwas Schweres kommt auf einer Holzplatte auf und wackelt einmal nach
    y = leer(.9)
    for t, g in ((0, 1), (.094, .20), (.150, .07)):
        leg(y, bums(61, .35, 1.9, .060), t, .80 * g)
        for f, a, q in ((118, .50, .060), (187, .42, .046), (263, .34, .034), (402, .24, .024), (566, .18, .017), (798, .12, .012), (1120, .08, .008)):
            leg(y, ton(f * r.uniform(.99, 1.01), .3, r.uniform(0, 6)) * ab(.3, q), t, a * g, r.uniform(-.25, .25))
        leg(y, spitze(band(rausch(.08, .5), 300, 3800) * ab(.08, .008)), t, .38 * g)
    return hall(np.tanh(y * 1.15), .5, .15, 3400) * .8


def platsch():
    d = 1.9
    y = leer(d)
    leg(y, bums(88, .35, 2.2, .06), 0, .55)
    leg(y, weit(lambda: wander(rausch(d, .2), lauf(3400, 900, d, .5), 1.0) * huelle(d, (0, 0), (.012, 1), (.10, .72), (.45, .26), (1.9, 0)) ** 1.25) * .30, 0)
    for _ in range(46):
        t = .05 + r.gamma(1.6, .22)
        if t < d - .15:
            leg(y, _tropfen(r.uniform(700, 2600)), t, r.uniform(.03, .14) * np.exp(-t), r.uniform(-.9, .9))
    return hall(y, .7, .18) * .85


def _tropfen(f, d=.07):
    return rand(ton(lauf(f, f * r.uniform(1.25, 1.9), d, .7), d) * ab(d, d * .28), .001, .01)


# ------------------------------------------------------------------ Kleine Klänge
def klick():
    # kleiner Druckschalter: Knopf runter, Feder schnappt
    y = leer(.2)
    for t, g, k in ((0, .5, .9), (.028, 1, 1)):
        leg(y, knacks(.03, 1300, 6500, .0024), t, .45 * g)
        for f, a, q in ((1480, .22, .009), (2350, .13, .006), (760, .24, .014), (260, .26, .020)):
            leg(y, ton(f * k, .1, r.uniform(0, 6)) * ab(.1, q), t, a * g)
    return hall(y, .28, .10, 6500) * .75


def schalter():
    y = leer(.3)
    for t, g, k in ((0, .5, 1.12), (.045, 1, 1)):
        leg(y, knacks(.04, 1100, 6200, .0045), t, .6 * g)
        for f, a, q in ((1420, .32, .012), (2650, .16, .007), (310, .42, .024), (165, .30, .030)):
            leg(y, ton(f * k, .15) * ab(.15, q), t, a * g)
    return hall(y, .32, .12) * .85


def kamera():
    y = leer(.42)
    for t, g, lo in ((0, .9, 1500), (.018, .6, 2600), (.085, .8, 1200), (.103, .45, 2200)):
        leg(y, knacks(.035, lo, 9000, .0045), t, .5 * g, r.uniform(-.2, .2))
        leg(y, ton(240, .06) * ab(.06, .010), t, .25 * g)
    leg(y, spitze(band(rausch(.10), 2500, 9000) * np.hanning(n(.10))), .02, .10)
    return hall(y, .3, .12) * .85


def plopp():
    y = leer(.4)
    d = .13
    leg(y, rand(ton(lauf(190, 640, d, .5), d) * ab(d, .042), .0015), 0, .85)
    leg(y, rand(ton(lauf(380, 1250, d, .5), d) * ab(d, .020), .0015), 0, .22)
    leg(y, spitze(band(rausch(.02), 500, 3500) * ab(.02, .003)), 0, .16)
    return hall(y, .35, .16) * .8


def gloeckchen():
    y = leer(2.6)
    for i, (t, f) in enumerate(((0, 2093), (.09, 2637), (.18, 3136), (.30, 4186))):
        for k, a, q in ((1, 1, .9), (2.76, .36, .42), (5.4, .16, .18)):
            if f * k < 19000:
                leg(y, rand(ton(f * k, 2.2) * ab(2.2, q * .62), .001), t, .15 * a * (1 - i * .08), -.5 + i * .33)
    return hall(y, 1.6, .35, 9000) * .9


def schimmer():
    d = 3.0
    y = leer(d)
    for i in range(34):
        t, f = r.uniform(0, 1.9), 2 ** (r.choice([0, 2, 4, 7, 9, 12, 14, 16, 19]) / 12) * 1318.5
        leg(y, rand(ton(f, .9) * ab(.9, r.uniform(.10, .30)), .004), t, .055 * np.sin(np.pi * min(1, t / 1.9 + .12)), r.uniform(-.9, .9))
    y += weit(lambda: band(rausch(d), 6000, 13000)) * (huelle(d, (0, 0), (1.0, 1), (3.0, 0)) ** 2)[:, None] * .012
    return hall(y, 1.8, .5, 9000) * .9


def ticken():
    y = leer(4.2)
    for i in range(8):
        t, g = i * .5, (.9 if i % 2 == 0 else .65)
        leg(y, knacks(.02, 2200, 7500, .0022), t + .01, .5 * g)
        for f, a, q in ((2350 if i % 2 == 0 else 2050, .34, .010), (4100, .14, .005), (870, .14, .013)):
            leg(y, ton(f, .08) * ab(.08, q), t + .01, a * g)
    return hall(y, .35, .13) * .62


def stoerung():
    y, t = leer(.62), 0.0
    while t < .5:
        d = r.uniform(.018, .075)
        art = r.integers(3)
        if art == 0:
            x = np.sign(ton(r.uniform(90, 1500), d)) * .4
        elif art == 1:
            k = int(r.integers(6, 40))
            x = np.repeat(r.uniform(-1, 1, n(d) // k + 1), k)[:n(d)] * .6
        else:
            x = band(rausch(d), 1200, 9000) * .3
        leg(y, rand(x, .0008, .0015), t, r.uniform(.4, .9), r.uniform(-.8, .8))
        t += d + r.choice([0, 0, .02, .045])
    return hall(y, .25, .08) * .55


def stift():
    d = 2.4
    y, t = leer(d), 0.0
    while t < d - .3:
        l = r.uniform(.08, .26)
        zug_ = np.sin(np.pi * np.linspace(0, 1, n(l)) ** r.uniform(.7, 1.2)) ** .8
        korn = .45 + .55 * np.clip(np.abs(band(rausch(l), 30, 260)), 0, 2)
        leg(y, band(rausch(l, .35), 1100, 7600, 1) * zug_ * korn, t, .14, r.uniform(-.15, .15))
        leg(y, tief(rausch(l, 1), 380) * zug_, t, .05)
        t += l + r.uniform(.005, .05)
    return hall(y, .3, .07) * .9


# ------------------------------------------------------------------ Orte und Wetter
def raum():
    d = 6.0
    return rand(weit(lambda: tief(rausch(d, 1.6), 900) * .8 + band(rausch(d, .5), 1500, 6000) * .05), .5, .8) * .10


def morgen():
    d = 6.0
    y = weit(lambda: tief(rausch(d, 1.2), 1600)) * .035

    def vogel(t, f, g, pan, art):
        for i in range(art[0]):
            l, s = art[1], np.linspace(0, 1, n(art[1]))
            p = f * 2 ** ((art[2] * np.sin(2 * np.pi * art[3] * s) + art[4] * s) / 12) * (1 + r.uniform(-.015, .015))
            leg(y, ton(p, l) * np.sin(np.pi * s) ** 1.2, t + i * (l + art[5]), g * r.uniform(.7, 1), pan)
    for t, f, g, p, a in ((.35, 3900, .10, -.6, (4, .075, 2.5, 1, -3, .055)), (1.55, 2900, .075, .55, (2, .17, 1.2, 2, 4, .06)), (2.5, 4600, .06, .1, (6, .045, 3, 1, 0, .035)),
                          (3.5, 3700, .09, -.5, (3, .085, 2.5, 1, -4, .06)), (4.5, 3000, .07, .6, (2, .16, 1.2, 2, 3, .07))):
        vogel(t, f, g, p, a)
    return rand(hall(y, 1.5, .55, 7000)[:n(d)], .4, .8) * .95


def regen():
    d = 6.0
    y = weit(lambda: band(rausch(d, .5), 500, 9500)) * .10 + weit(lambda: tief(rausch(d, 1.2), 500)) * .05
    for _ in range(420):
        f = r.uniform(1400, 5200)
        leg(y, _tropfen(f, r.uniform(.008, .03)), r.uniform(0, d - .1), r.uniform(.01, .09) ** 1.1, r.uniform(-1, 1))
    return rand(hall(y, .5, .12)[:n(d)], .4, .7) * .75


def feuer():
    d = 5.0
    y = weit(lambda: tief(rausch(d, 1.3), 420)) * .085 * (.7 + .3 * np.interp(T(d), np.linspace(0, d, 22), r.uniform(0, 1, 22)))[:, None]
    y += weit(lambda: band(rausch(d, .6), 700, 5000)) * .018
    t = 0.0
    while t < d - .1:
        g = r.pareto(2.2) * .05 + .02
        leg(y, knacks(.02, r.uniform(900, 2600), 9000, r.uniform(.0012, .005)), t, min(.5, g), r.uniform(-.7, .7))
        t += r.exponential(.045)
    return rand(hall(y, .4, .10)[:n(d)], .25, .6) * .9


def dampf():
    d = 4.0
    y = weit(lambda: band(rausch(d, .15), 2600, 12000)) * (huelle(d, (0, 0), (.7, 1), (2.4, .7), (4, 0)) * (.85 + .15 * np.interp(T(d), np.linspace(0, d, 30), r.uniform(0, 1, 30))))[:, None]
    y += weit(lambda: band(rausch(d, .8), 300, 1400)) * huelle(d, (0, 0), (.9, .35), (4, 0))[:, None]
    return hall(y, .4, .10)[:n(d)] * .085


def blubb():
    d = 3.2
    y, t = leer(d), .02
    while t < d - .25:
        f, l = r.uniform(170, 620), r.uniform(.05, .13)
        leg(y, rand(ton(lauf(f, f * r.uniform(1.5, 2.4), l, 1.4), l) * np.sin(np.pi * np.linspace(0, 1, n(l)) ** .6), .003, .008), t, r.uniform(.12, .42), r.uniform(-.6, .6))
        t += r.exponential(.10) + .02
    return hall(y, .4, .16, 3000)[:n(d)] * .75


def eis():
    d = 3.2
    y, t = leer(d), .05
    while t < 2.6:
        g = r.uniform(.06, .30) * (1 - t / 4)
        for f, a, q in ((r.uniform(2400, 5200), .5, r.uniform(.008, .04)), (r.uniform(5200, 9000), .35, .008)):
            leg(y, rand(ton(f, .12) * ab(.12, q), .0006), t, g * a, r.uniform(-.8, .8))
        leg(y, knacks(.03, 1800, 11000, r.uniform(.002, .008)), t, g * .8, r.uniform(-.8, .8))
        t += r.exponential(.055) * (1.2 if t < 1.6 else 2.4)
    y += weit(lambda: band(rausch(d), 5000, 14000)) * huelle(d, (0, 0), (1.0, 1), (3.2, 0))[:, None] * .010
    return hall(y, 1.2, .30, 9000) * .95


def tiefton():
    d = 3.6
    h = huelle(d, (0, 0), (.25, 1), (1.6, .8), (3.6, 0)) ** 1.3
    b = ton(43.65 * (1 + .002 * np.sin(2 * np.pi * .5 * T(d))), d) + .42 * ton(87.3, d, 1) + .18 * ton(131, d, 2)
    y = stereo(b * h * .42) + weit(lambda: tief(rausch(d, 1.6), 190)) * h[:, None] * .10
    return np.tanh(y * 1.2) * .72


ALLE = dict(luft=luft, zug=zug, wisch=wisch, schlag=schlag, steigt=steigt, raum=raum, klick=klick, schalter=schalter, surren=surren, morgen=morgen, schimmer=schimmer, tief=tiefton, kamera=kamera,
            dampf=dampf, wind=wind, gloeckchen=gloeckchen, feuer=feuer, blubb=blubb, regen=regen, knall=knall, eis=eis, faellt=faellt, aufprall=aufprall, ticken=ticken, plopp=plopp, stoerung=stoerung,
            stift=stift, platsch=platsch)

if __name__ == '__main__':
    os.makedirs(ZIEL, exist_ok=True)
    for name in sys.argv[1:] or ALLE:
        r = np.random.default_rng(sum(map(ord, name)))
        y = ALLE[name]()
        y = hoch(y.T, 28).T
        p = np.abs(y).max()
        if p > .95:
            y *= .95 / p
        y = rand(y, .0005, .03).astype(np.float32)
        sf.write(os.path.join(ZIEL, name + '.ogg'), y, SR, format='OGG', subtype='VORBIS')
        print(f'{name:11s} {len(y) / SR:4.1f} s  Spitze {p:.2f}  Mittel {20 * np.log10(np.sqrt((y ** 2).mean()) + 1e-9):6.1f} dB')
