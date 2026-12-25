"""Klang alter Spielkonsolen für das Pixel-Spiel: Rechteck mit Pulsbreite, Dreieck in 16 Stufen, Rauschen.
Gerechnet mit vierfacher Abtastrate und danach heruntergerechnet, damit nichts pfeift."""

import numpy as np
from scipy.signal import resample_poly, butter, sosfilt

SR = 48000
OS = 4
R = SR * OS
TON = {
    'C': 0,
    'C#': 1,
    'Db': 1,
    'D': 2,
    'D#': 3,
    'Eb': 3,
    'E': 4,
    'F': 5,
    'F#': 6,
    'G': 7,
    'G#': 8,
    'Ab': 8,
    'A': 9,
    'A#': 10,
    'Bb': 10,
    'B': 11,
}
_r = np.random.default_rng(113)
_RN = _r.uniform(-1, 1, 1 << 18)


def hz(p):
    if isinstance(p, (int, float)):
        return float(p)
    return 440.0 * 2 ** ((TON[p[:-1]] + 12 * (int(p[-1]) + 1) - 69) / 12)


class Spur:
    def __init__(self, dauer):
        self.y = np.zeros((int((dauer + 1.5) * R), 2), np.float32)

    def leg(self, x, t, v, pan):
        i = int(round(t * R))
        if i < 0:
            x = x[-i:]
            i = 0
        m = min(len(x), len(self.y) - i)
        a = (pan + 1) * np.pi / 4
        if m > 0:
            self.y[i : i + m, 0] += (x[:m] * v * np.cos(a) * 1.414).astype(np.float32)
            self.y[i : i + m, 1] += (x[:m] * v * np.sin(a) * 1.414).astype(np.float32)

    def raus(self, dauer):
        return resample_poly(self.y.astype(np.float64), 1, OS, axis=0)[: int(dauer * SR)]


def huelle(d, halt, tau, sockel, aus=0.02, an=0.002):  # Lautstärke in 15 Stufen wie auf der Konsole
    n = int((d + aus) * R)
    t = np.arange(0, n, R // 240) / R
    h = sockel + (1 - sockel) * np.exp(-np.maximum(0, t - halt) / tau)
    h = np.ceil(h * 15) / 15
    h = np.repeat(h, R // 240)[:n]
    k = int(aus * R)
    h[-k:] *= np.linspace(1, 0, k)
    a = int(an * R)
    h[:a] *= np.linspace(0, 1, a)
    return h


def puls(f, breite=0.25):  # f = Kurve in Hz (Länge = Töne)
    ph = np.cumsum(f) / R % 1
    b = breite
    return np.where(ph < b, 1 - b, -b) / np.sqrt(b * (1 - b)) * 0.5


def dreieck(f):
    q = np.floor((np.cumsum(f) / R % 1) * 32)
    q = np.where(q < 16, q, 31 - q)
    return (q - 7.5) / 7.5


def rausch(d, rate, metall=False):
    i = (np.arange(int(d * R)) * (rate / R)).astype(np.int64)
    return np.sign(_RN[i % 93 if metall else (i + _r.integers(1 << 17)) % (1 << 18)])


def kurve(p, d, aus, nach=None, gleit=0.0, vib=0.0, ab=0.12, rate=6.0):  # Tonhöhe mit Gleiten und Vibrato
    n = int((d + aus) * R)
    t = np.arange(n) / R
    f = np.full(n, hz(p))
    if nach is not None:
        g = gleit or d
        f = hz(p) * (hz(nach) / hz(p)) ** np.clip(t / g, 0, 1)
    if vib:
        f = f * 2 ** (vib / 12 * np.sin(2 * np.pi * rate * np.maximum(0, t - ab)) * np.clip((t - ab) / 0.1, 0, 1))
    return f


def ton(sp, t, p, d, v=0.5, breite=0.25, pan=0.0, halt=0.03, tau=0.12, sockel=0.55, vib=0.22, nach=None, gleit=0.0, aus=0.03):
    sp.leg(puls(kurve(p, d, aus, nach, gleit, vib), breite) * huelle(d, halt, tau, sockel, aus), t, v, pan)


def kurz(sp, t, p, v=0.4, breite=0.125, pan=0.0, d=0.07, tau=0.035):
    ton(sp, t, p, d, v, breite, pan, 0.005, tau, 0.0, 0)


def akkord(
    sp, t, ps, d, v=0.35, breite=0.125, pan=0.0, takt=50, halt=0.04, tau=0.18, sockel=0.4, aus=0.03
):  # Akkord als schneller Wechsel der Töne
    n = int((d + aus) * R)
    i = (np.arange(n) * takt / R).astype(int) % len(ps)
    f = np.array([hz(p) for p in ps])[i]
    sp.leg(puls(f, breite) * huelle(d, halt, tau, sockel, aus), t, v, pan)


def bass(sp, t, p, d, v=0.7, nach=None, gleit=0.0, pan=0.0):  # Dreieck, dazu leises Rechteck, damit das Handy ihn hört
    f = kurve(p, d, 0.02, nach, gleit)
    h = huelle(d, 0.05, 0.5, 0.7, 0.02)
    sp.leg((dreieck(f) * 0.85 + puls(f, 0.5) * 0.26) * h, t, v, pan)


def bumm(sp, t, v=0.9, f0=230, f1=46, d=0.16):
    n = int(d * R)
    x = np.arange(n) / R
    f = f1 + (f0 - f1) * np.exp(-x / 0.022)
    y = np.sin(2 * np.pi * np.cumsum(f) / R) * np.exp(-x / (d * 0.42))
    y[: int(0.002 * R)] += rausch(0.002, 14000)[: int(0.002 * R)] * 0.5
    sp.leg(y * np.minimum(1, (n - np.arange(n)) / (0.01 * R)), t, v, 0)


def patsch(sp, t, v=0.5, d=0.13, pan=0.06):
    n = int(d * R)
    x = np.arange(n) / R
    y = (
        rausch(d, 11000)[:n] * np.ceil(np.exp(-x / (d * 0.32)) * 15) / 15 * 0.7
        + np.sin(2 * np.pi * np.cumsum(190 + 120 * np.exp(-x / 0.012)) / R) * np.exp(-x / 0.035) * 0.6
    )
    sp.leg(y * np.minimum(1, (n - np.arange(n)) / (0.01 * R)), t, v, pan)


def zisch(sp, t, v=0.2, d=0.035, pan=0.3, rate=22000):
    n = int(d * R)
    x = np.arange(n) / R
    sp.leg(rausch(d, rate)[:n] * np.exp(-x / (d * 0.4)), t, v, pan)


def scheppern(sp, t, v=0.3, d=0.7, rate=17000, pan=-0.1):
    n = int(d * R)
    x = np.arange(n) / R
    sp.leg(rausch(d, rate)[:n] * np.ceil(np.exp(-x / (d * 0.28)) * 15) / 15, t, v, pan)


def trommel(sp, t, f=150, v=0.6, d=0.2, pan=0.0):
    n = int(d * R)
    x = np.arange(n) / R
    sp.leg(
        (
            np.sin(2 * np.pi * np.cumsum(f * (0.55 + 0.6 * np.exp(-x / 0.04))) / R) * 0.9
            + rausch(d, 5000)[:n] * 0.15 * np.exp(-x / 0.02)
        )
        * np.exp(-x / (d * 0.4))
        * np.minimum(1, (n - np.arange(n)) / (0.01 * R)),
        t,
        v,
        pan,
    )


def melodie(sp, t, s, je=0.1, fn=ton, kurz_=0.88, **kw):  # "E5:2 .:1 G5:1", Länge in Sechzehnteln
    for q in s.split():
        p, l = q.split(':')
        l = float(l) * je
        if p != '.':
            fn(sp, t, p, l * kurz_, **kw)
        t += l
    return t


def filter_lp(x, f, o=2):
    return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x, axis=0)


def filter_hp(x, f, o=2):
    return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x, axis=0)


def echo(x, dt=0.3, g=0.32, n=3, f=4200):  # wechselt zwischen links und rechts, wird dumpfer
    y = x.copy()
    q = x
    for i in range(n):
        k = int(dt * SR)
        q = np.concatenate([np.zeros((k, 2)), q[:-k]])[:, ::-1] * (g if i == 0 else g * 1.25)
        q = filter_lp(q, f, 1)
        y = y + q
    return y
