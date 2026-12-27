"""
Die Musik der App. Alle Stücke sind selbst geschrieben. Schlagzeug und Synthesizer sind gerechnet, die übrigen Instrumente
spielt der Sampler von Lemo-Opuscar (Code MIT, benutzte Klänge CC0, Liste am Ende jedes Laufs).

    git clone --depth 1 https://github.com/lemomo-ai/lemo-opuscar <ordner>
    LEMO=<ordner> python musik.py [name …]

Schreibt app/oberflaeche/musik/<name>.m4a und index.json. Jedes Stück beginnt ohne Vorlauf auf Schlag 1 und bleibt
genau im Takt, damit die Schnitte im Werbespot auf der Musik sitzen. Braucht numpy, scipy, soundfile, soxr und ffmpeg.
"""
import json
import os
import re
import subprocess
import sys

import numpy as np
import soundfile as sf

from klaenge import SR, T, ab, band, hall, hoch, knacks, lauf, leg, n, rand, rausch, spitze, stereo, tief, ton, weit
import klaenge

sys.path.insert(0, os.environ['LEMO'])
from core.audio import sampler as S  # noqa: E402

ZIEL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'app', 'oberflaeche', 'musik')
NACH = 2.5  # Sekunden Ausklang, die ans Ende gehören
benutzt = set()
merker = {}


def einmal(tu):
    def mit(*a, **k):
        s = (tu.__name__, repr(a), repr(k))
        if s not in merker:
            merker[s] = tu(*a, **k)
        return merker[s]
    return mit


# ---------------------------------------------------------------- Schlagzeug
@einmal
def kick(f=47, tau=.15, klick=.35, hart=1.6):
    d = .5
    y = ton(lauf(f * 4.2, f, d, .20), d) * ab(d, tau)
    y[:n(.02)] += knacks(.02, 1200, 7000, .0022) * klick
    return rand(np.tanh(y * hart) / np.tanh(hart), .0004, .05)


@einmal
def snare(f=188, tau=.075, hell=7500, v=0):
    d = .4
    y = ton(lauf(f * 1.7, f, d, .3), d) * ab(d, .055) * .7 + band(rausch(d), 900, hell) * ab(d, tau) * .28 + hoch(rausch(d), 5000) * ab(d, .04) * .08
    return rand(np.tanh(y * 1.3), .0004)


@einmal
def klatsch(v=0):
    d = .42
    y = np.zeros(n(d))
    for t in (0, .011, .021, .031):
        x = band(rausch(.05), 900, 4200) * ab(.05, .007)
        y[n(t):n(t) + len(x)] += x * .7
    y[n(.034):] += band(rausch(d), 1000, 5200)[:n(d) - n(.034)] * ab(d, .062)[:n(d) - n(.034)] * .55
    return rand(y * .42, .0004)


@einmal
def hat(tau=.022, v=0):
    d = min(.45, tau * 9)
    m = sum(np.sign(ton(f, d, f)) for f in (3171, 4311, 5441, 6203, 7919, 8747)) / 6
    return rand(hoch(m * .8 + rausch(d) * .5, 7600, 3) * ab(d, tau) * .55, .0003, .004)


@einmal
def rassel(v=0):
    d = .09
    s = np.linspace(0, 1, n(d))
    return band(rausch(d), 4200, 12500) * np.sin(np.pi * s ** .55) ** 2 * .22


@einmal
def schnips(v=0):
    d = .16
    return rand((band(rausch(d), 1500, 3600) * ab(d, .011) + ton(2150, d) * ab(d, .009) * .5) * .75, .0003)


@einmal
def becken(d=2.4):
    return weit(lambda: hoch(rausch(d), 4300) * ab(d, .62)) * .16 * np.minimum(1, T(d) / .002)[:, None]


# ---------------------------------------------------------------- Synthesizer
def _saege(f, d, ph):
    dt = f / SR
    p = (ph + np.arange(n(d)) * dt) % 1
    y = 2 * p - 1
    a, b = p < dt, p > 1 - dt
    u = p[a] / dt
    y[a] -= u + u - u * u - 1
    u = (p[b] - 1) / dt
    y[b] -= u * u + u + u + 1
    return y


def saegen(p, d, stimmen=5, spreiz=.10, weite=.8):
    """Mehrere leicht verstimmte Sägezähne, über links und rechts verteilt"""
    f, y = S.hz(p), np.zeros((n(d), 2))
    for i in range(stimmen):
        x = (i / (stimmen - 1) * 2 - 1) if stimmen > 1 else 0
        y += stereo(_saege(f * 2 ** (x * spreiz / 12), d, klaenge.r.uniform()), x * weite * (1 if i % 2 else -1))
    return y / stimmen ** .5


def offen(x, kurve):
    """Tiefpass, dessen Grenze der Kurve (Hz je Abtastwert) folgt: überblendet zwischen festen Stufen"""
    stufen = 220 * 2 ** np.arange(0, 6.5, .5)
    lage = np.clip(np.log2(np.maximum(kurve, 220) / 220) * 2, 0, len(stufen) - 1.001)
    aus, unten = np.zeros_like(x), np.floor(lage).astype(int)
    for i in range(unten.min(), unten.max() + 2):
        g = np.clip(1 - np.abs(lage - i), 0, 1)
        if g.any():
            y = tief(x.T, stufen[i], 2).T if x.ndim == 2 else tief(x, stufen[i], 2)
            aus += y * (g[:, None] if x.ndim == 2 else g)
    return aus


@einmal
def zupf(p, d=.35, auf=4200, zu=420, tau=.09, stimmen=3):
    y = saegen(p, d, stimmen, .09, .7)
    return rand(offen(y, zu + (auf - zu) * ab(d, tau)) * ab(d, d * .42)[:, None], .0015, .02) * .5


@einmal
def flaeche(akkord, d, auf=1500, an=.35, spreiz=.13):
    y = sum(saegen(p, d + .6, 5, spreiz, 1) for p in akkord) / len(akkord) ** .5
    h = np.interp(T(d + .6), (0, an, d, d + .6), (0, 1, .9, 0))
    return tief(hoch(y.T, 140), auf, 2).T * h[:, None] * .5


@einmal
def epiano(p, d, v=.7):
    f, l = S.hz(p), d + .5
    t = T(l)
    y = np.sin(2 * np.pi * f * t + (1.5 * v * np.exp(-t / .55) + .22) * np.sin(2 * np.pi * f * t)) * np.exp(-t / 1.3)
    y += np.sin(2 * np.pi * f * t + .9 * v * np.exp(-t / .10) * np.sin(2 * np.pi * f * 13.98 * t)) * np.exp(-t / .45) * .22
    y *= np.interp(t, (0, .003, d, l), (0, 1, 1, 0))
    tremolo = .16 * np.sin(2 * np.pi * 4.6 * t)
    return np.stack([y * (1 + tremolo), y * (1 - tremolo)], 1) * .34 * v


@einmal
def subbass(p, d, gleit=None, dreck=1.0):
    f = np.full(n(d), S.hz(p))
    if gleit:
        f = np.interp(T(d), (0, d * .55, d * .8, d), (S.hz(p), S.hz(p), S.hz(gleit), S.hz(gleit)))
    y = ton(f * (1 + 1.6 * np.exp(-T(d) / .012)), d) * np.interp(T(d), (0, .004, d * .75, d), (0, 1, .55, 0))
    return np.tanh(y * 1.5 * dreck) / 1.5


@einmal
def bassaege(p, d, auf=900, tau=.10):
    y = _saege(S.hz(p), d, 0) * .6 + ton(S.hz(p), d) * .55
    return rand(offen(y, 220 + auf * ab(d, tau)), .002, .015) * .8


@einmal
def _roh(i, p, d, v, wurf):
    return S.note(i, p, d, v) if p is not None else S.hit(i, None, v)


def note(i, p, d, v=.7):
    benutzt.add(i)
    return _roh(i, p, round(d, 3), round(v, 1), int(klaenge.r.integers(3)))


def hieb(i, var, v=.7):
    benutzt.add(i)
    s = ('hieb', i, var, round(v, 1), int(klaenge.r.integers(3)))
    if s not in merker:
        merker[s] = S.hit(i, var, v)
    return merker[s]


# ---------------------------------------------------------------- Mischpult
class Stueck:
    def __init__(self, bpm, takte):
        self.b, self.takte, self.dauer = 60 / bpm, takte, takte * 4 * 60 / bpm
        self.spuren, self.regler, self.kicks = {}, {}, []

    def spur(self, name, laut=1.0, raum=0.0, weg=0.0):
        """raum: Anteil Hall, weg: wie stark die Spur bei jedem Kick zurückgeht"""
        self.spuren[name] = np.zeros((n(self.dauer + NACH), 2))
        self.regler[name] = (laut, raum, weg)
        return name

    def leg(self, spur, x, schlag, g=1.0, pan=0.0):
        if schlag < self.takte * 4:
            leg(self.spuren[spur], x, max(0, schlag * self.b), g, pan)

    def kick(self, spur, x, schlag, g=1.0):
        self.kicks.append(schlag * self.b)
        self.leg(spur, x, schlag, g)

    def mische(self, rt=1.4, hell=6000, glanz=.75):
        duck = np.ones(n(self.dauer + NACH))
        form = 1 - np.interp(np.arange(n(.30)) / SR, (0, .012, .05, .30), (.0, 1, .9, 0))
        for t in self.kicks:
            i, m = n(t), min(len(form), len(duck) - n(t))
            duck[i:i + m] = np.minimum(duck[i:i + m], form[:m])
        trocken, raum = np.zeros((n(self.dauer + NACH), 2)), np.zeros((n(self.dauer + NACH), 2))
        for name, y in self.spuren.items():
            laut, r_, weg = self.regler[name]
            y = y * laut * (1 - weg * (1 - duck))[:, None]
            trocken += y
            raum += y * r_
        nass = hall(raum, rt, 1.0, hell, .018) - np.concatenate([raum, np.zeros((n(rt), 2))])
        y = trocken + hoch(nass[:len(trocken)].T, 180).T
        y = klangbild(hoch(y.T, 32).T, glanz)
        y /= np.percentile(np.abs(y), 99.7)
        return np.tanh(y * .85) / np.tanh(.85) * .8


# So verteilt sich die Energie einer ausgewogenen Popmischung auf die Oktaven (Mitte in Hz, Pegel in dB). Ohne die
# Angleichung läge fast alles unter 120 Hz, und davon gibt ein Handylautsprecher nichts wieder.
KURVE = ((42, -13), (85, -5.5), (175, -7), (350, -8), (700, -9.5), (1400, -12), (2800, -15), (5600, -19), (11000, -24))


def klangbild(y, staerke):
    F, f = np.fft.rfft(y, axis=0), np.fft.rfftfreq(len(y), 1 / SR)
    P = (np.abs(F) ** 2).sum(1)
    ist = np.array([10 * np.log10(P[(f >= m / 2 ** .5) & (f < m * 2 ** .5)].sum() / P.sum() + 1e-9) for m, _ in KURVE])
    db = np.clip([z for _, z in KURVE] - ist, -9, 12) * staerke
    g = np.interp(np.log2(np.maximum(f, 20)), np.log2([m for m, _ in KURVE]), db)
    return np.fft.irfft(F * 10 ** (g / 20)[:, None], len(y), axis=0)


def fuell(st, spur, schlag, anzahl=4, schritt=.25):
    for i in range(anzahl):
        st.leg(spur, snare(188, .05), schlag + i * schritt, .25 + .13 * i, -.2 + .1 * i)


# ---------------------------------------------------------------- Stücke
def house():
    st = Stueck(124, 24)
    st.spur('kick', 1.0), st.spur('drums', .62, .05), st.spur('bass', .62, 0, .75), st.spur('klavier', .85, .16, .35), st.spur('zupf', .30, .30, .5), st.spur('flaeche', .26, .2, .85), st.spur('luft', .4, .1)
    akkorde = [('A2', ['A3', 'C4', 'E4', 'G4']), ('F2', ['A3', 'C4', 'E4', 'F4']), ('C2', ['G3', 'C4', 'D4', 'E4']), ('G2', ['G3', 'B3', 'D4', 'A4'])]
    for t in range(24):
        q, (grund, ak) = t * 4, akkorde[t % 4]
        ruhe = t in (15,)
        for i in range(4):
            if not ruhe or i == 0:
                st.kick('kick', kick(), q + i)
            st.leg('drums', hat(.075), q + i + .5, .55, .15)
            if i % 2:
                st.leg('drums', klatsch(), q + i, .95)
            for k in range(4):
                st.leg('drums', rassel(k), q + i + k * .25, (.5, .3, .75, .35)[k], -.35)
        for i, l in ((.5, .3), (1.5, .3), (2.5, .3), (3.0, .2), (3.5, .3)):
            st.leg('bass', bassaege(grund, l * st.b * 1.4), q + i, .9)
        st.leg('bass', bassaege(S.midi(grund) + 12, .2 * st.b), q + 3.75, .6)
        for i, v in ((0, .85), (.75, .7), (1.5, .8), (2.5, .7), (3.25, .75)):
            for j, p in enumerate(ak):
                st.leg('klavier', note('upright', S.midi(p) + (12 if t % 8 >= 4 and j == 0 else 0), .42, v), q + i, .5, -.3 + .2 * j)
            st.leg('klavier', note('upright', S.midi(grund) + 12, .42, v), q + i, .4)
        st.leg('flaeche', flaeche(tuple(ak), 4 * st.b, 1900), q)
        if t >= 4:
            linie = [S.midi(p) + 12 for p in ak]
            for i, j in enumerate((0, 2, 3, 1, 2, 3, 0, 3)):
                st.leg('zupf', zupf(linie[j] + (12 if i in (2, 5) else 0), .3), q + i * .5 + (.25 if i % 2 else 0), .8, -.5 + i / 7)
        if t % 8 == 0:
            st.leg('drums', becken(), q, .9)
        if t % 4 == 3:
            fuell(st, 'drums', q + 3)
    return st.mische(1.1)


def pop():
    st = Stueck(120, 24)
    st.spur('kick', .85), st.spur('drums', .6, .10), st.spur('bass', .8, 0, .4), st.spur('uke', 1.05, .10), st.spur('holz', .75, .16), st.spur('glocke', .34, .30), st.spur('flaeche', .13, .2, .4)
    akkorde = [('G1', ['G4', 'B4', 'D5', 'G3']), ('D2', ['F#4', 'A4', 'D5', 'A3']), ('E2', ['G4', 'B4', 'E5', 'B3']), ('C2', ['G4', 'C5', 'E5', 'C4'])]
    melodie = [[(0, 'B4'), (.5, 'D5'), (1, 'G5'), (2, 'D5'), (2.5, 'E5'), (3, 'D5')], [(0, 'A4'), (.5, 'D5'), (1, 'F#5'), (2, 'E5'), (2.5, 'D5'), (3, 'A4')],
               [(0, 'B4'), (.5, 'E5'), (1, 'G5'), (2, 'F#5'), (2.5, 'E5'), (3, 'B4')], [(0, 'C5'), (.5, 'E5'), (1, 'G5'), (1.5, 'A5'), (2, 'G5'), (3, 'E5')]]
    for t in range(24):
        q, (grund, ak) = t * 4, akkorde[t % 4]
        for i, g in ((0, 1), (1.5, .6), (2, .9), (3.5, .45)):
            st.kick('kick', kick(52, .11, .3, 1.3), q + i, g)
        for i in (1, 3):
            st.leg('drums', klatsch(), q + i, .75, -.1), st.leg('drums', schnips(), q + i, .7, .2)
            for v in range(2):
                st.leg('drums', hieb('claps', 'group', .8), q + i + .004 * v, .35, -.4 + .8 * v)
        for i in range(8):
            st.leg('drums', rassel(i % 3), q + i * .5, .7 if i % 2 else .45, .3)
        for i, l, v in ((0, .9, .85), (1.5, .4, .7), (2, .9, .8), (3.5, .4, .7)):
            st.leg('bass', note('electric_bass', S.midi(grund) + (12 if S.midi(grund) < 28 else 0), l * st.b, v), q + i, .9)
        for i, v, hin in ((0, .85, 1), (1, .7, 1), (1.5, .6, 0), (2.5, .65, 0), (3, .75, 1), (3.5, .6, 0)):
            for j, p in enumerate(ak if hin else ak[::-1]):
                st.leg('uke', note('ukulele', p, .5, v), q + i + j * .018 / st.b, .55, -.25)
        if t >= 4 and t % 8 < 6 or t < 2:
            for i, p in melodie[t % 4]:
                st.leg('holz', note('marimba', p, .5, .75), q + i, .85, .22)
                if t >= 8 or t < 2:
                    st.leg('glocke', note('glockenspiel', S.midi(p) + 12, .9, .55), q + i, .8, .4)
        else:
            for i, p in enumerate((ak[0], ak[1], ak[2], ak[1]) * 2):
                st.leg('holz', note('marimba', p, .3, .55), q + i * .5, .6, .22)
        if t >= 8:
            st.leg('flaeche', flaeche(tuple(ak[:3]), 4 * st.b, 2200), q)
        if t % 8 == 0:
            st.leg('drums', becken(), q, .6)
        if t % 4 == 3:
            for i in range(3):
                st.leg('drums', klatsch(i), q + 3 + (i + 1) * .25, .3 + .15 * i, .2)
    return st.mische(.9, 7500)


def neugier():
    st = Stueck(112, 24)
    st.spur('bass', .95, .10), st.spur('zupf', .95, .16), st.spur('fagott', .72, .16), st.spur('glocke', .36, .35), st.spur('holz', .55, .15), st.spur('schlag', .7, .10), st.spur('streicher', .5, .3)
    akkorde = [('C2', ['Eb4', 'G4', 'C5']), ('Ab1', ['Eb4', 'Ab4', 'C5']), ('F1', ['F4', 'Ab4', 'C5']), ('G1', ['F4', 'G4', 'B4'])]
    motiv = [[(0, 'C3'), (.5, 'Eb3'), (1, 'G3'), (2, 'F#3'), (2.5, 'G3')], [(0, 'Ab2'), (.5, 'C3'), (1, 'Eb3'), (2, 'D3'), (2.5, 'Eb3')], [(0, 'F2'), (.5, 'Ab2'), (1, 'C3'), (2, 'B2'), (2.5, 'C3')], [(0, 'G2'), (.5, 'B2'), (1, 'D3'), (2, 'F3'), (3, 'G2')]]
    oben = [[(0, 'C5'), (1.5, 'Eb5'), (2, 'D5'), (3, 'G4')], [(0, 'C5'), (1.5, 'Eb5'), (2, 'Ab5'), (3, 'G5')], [(0, 'F5'), (1.5, 'Eb5'), (2, 'C5'), (3, 'Ab4')], [(0, 'G4'), (.5, 'B4'), (1, 'D5'), (1.5, 'F5'), (2, 'G5')]]
    for t in range(24):
        q, (grund, ak) = t * 4, akkorde[t % 4]
        for i, p in ((0, grund), (2, S.midi(grund) + 7)):
            st.leg('bass', note('contrabass_pizz', S.midi(p) + (12 if S.midi(p) < 28 else 0), .5, .8), q + i, 1), st.leg('bass', note('cellos_pizz', S.midi(p) + 12, .4, .6), q + i, .5, .15)
        for i in range(4):
            for j, p in enumerate(ak):
                st.leg('zupf', note('violas_pizz' if j < 2 else 'violins_pizz', p, .22, .6 if i % 2 else .5), q + i + .5, .7, -.4 + .35 * j)
            st.leg('holz', hieb('woodblock', 'ab'[i % 2], .55), q + i, .55, -.3), st.leg('holz', hieb('woodblock', 'b', .3), q + i + .5, .25, .3)
        if t % 8 < 4 or t >= 16:
            for i, p in motiv[t % 4]:
                st.leg('fagott', note('bassoon_stac', p, .3, .75), q + i, .9, -.12), st.leg('fagott', note('clarinet_stac', S.midi(p) + 24, .25, .6), q + i, .45, .25)
        if t >= 4:
            for i, p in oben[t % 4]:
                st.leg('glocke', note('glockenspiel', S.midi(p) + 12, .8, .5), q + i, .8, .4), st.leg('zupf', note('violins_pizz', p, .25, .7), q + i, .7, .3)
        if t >= 8:
            for i in (0, 2.5):
                st.leg('schlag', kick(55, .13, .1, 1.1), q + i, .8)
            st.leg('schlag', schnips(), q + 1, .6, .2), st.leg('schlag', schnips(), q + 3, .7, .2)
        if t % 4 == 3:
            for j, p in enumerate(ak):
                st.leg('streicher', note('violins_trem', p, 2 * st.b, .5) * np.linspace(.1, 1, len(note('violins_trem', p, 2 * st.b, .5))) ** 1.5, q + 2, .5, -.3 + .3 * j)
        if t % 8 == 0:
            st.leg('glocke', note('harp', 'C6', 1.5, .5), q, .8), st.leg('schlag', hieb('triangle', 'open', .5), q, .18, .5)
    return st.mische(1.2, 6500)


def edel():
    st = Stueck(76, 16)
    st.spur('streicher', .78, .42), st.spur('harfe', .85, .35), st.spur('klavier', .55, .40), st.spur('bass', .55, .05), st.spur('puls', .55, .12), st.spur('schimmer', .20, .5)
    akkorde = [('D2', ['D4', 'F#4', 'A4', 'E5']), ('B1', ['D4', 'F#4', 'B4', 'C#5']), ('G1', ['D4', 'G4', 'B4', 'A4']), ('A1', ['C#4', 'E4', 'A4', 'B4'])]
    lied = [(0, 'F#5', 3), (3, 'E5', 1), (4, 'D5', 3), (7, 'C#5', 1), (8, 'B4', 2), (10, 'D5', 2), (12, 'C#5', 3.6), (16, 'A5', 3), (19, 'F#5', 1), (20, 'F#5', 2.5), (22.5, 'E5', 1.5), (24, 'D5', 2), (26, 'B4', 2), (28, 'E5', 3.6)]
    for t in range(16):
        q, (grund, ak) = t * 4, akkorde[t % 4]
        v = .5 if t < 4 else .65
        for j, p in enumerate(ak[:3]):
            i = ('cellos', 'violas', 'violins')[j]
            st.leg('streicher', note(i, p, 4 * st.b + .25, v), max(0, q - .12), .55, (-.4, .1, .45)[j])
        st.leg('streicher', note('cellos', S.midi(grund) + 12, 4 * st.b + .2, v), max(0, q - .1), .6, -.1)
        st.leg('bass', subbass(grund if S.midi(grund) > 30 else S.midi(grund) + 12, 3.8 * st.b, None, .7), q, .55)
        folge = [S.midi(grund) + 12] + [S.midi(p) for p in ak[:3]] + [S.midi(ak[0]) + 12, S.midi(ak[3]) + (12 if S.midi(ak[3]) < 72 else 0), S.midi(ak[1]) + 12, S.midi(ak[2])]
        for i, p in enumerate(folge):
            st.leg('harfe', note('harp', p, 1.6, .62 if i % 4 == 0 else .48), q + i * .5, .85, -.5 + i / 8)
        if t >= 2:
            for i in range(4):
                st.leg('puls', kick(44, .20, .04, 1.0), q + i, .55 if i % 2 else .8)
        if t >= 8:
            for i in range(8):
                st.leg('puls', rassel(i % 3), q + i * .5, .30 if i % 2 else .16, .3)
        if t % 4 == 0:
            st.leg('schimmer', becken(2.8)[::-1] * .9, q + 3 * 4 + 4 - 2.8 / st.b, .7) if t + 3 < 16 else None
            st.leg('schimmer', becken(), q, .6)
    for runde in range(2):
        for i, p, l in lied:
            st.leg('klavier', note('upright', p, l * st.b + .4, .62), runde * 32 + i, .9, .1), st.leg('klavier', note('upright', S.midi(p) - 12, l * st.b + .4, .45), runde * 32 + i, .5, -.1)
            if runde:
                st.leg('streicher', note('violins', p, l * st.b + .15, .7), 32 + i - .08, .6, .4)
    return st.mische(2.6, 5200)


def ruhig():
    st = Stueck(88, 16)
    st.spur('kalimba', 1.0, .22), st.spur('gitarre', .85, .18), st.spur('bass', .6, .04), st.spur('flaeche', .20, .3), st.spur('drums', .5, .10), st.spur('vibra', .45, .35)
    akkorde = [('F1', ['A3', 'C4', 'E4', 'G4']), ('C2', ['G3', 'C4', 'E4', 'G4']), ('D2', ['A3', 'D4', 'F4', 'C5']), ('Bb1', ['Bb3', 'D4', 'F4', 'A4'])]
    muster = (0, 2, 3, 1, 2, 3, 1, 2)
    for t in range(16):
        q, (grund, ak) = t * 4, akkorde[t % 4]
        for i, j in enumerate(muster):
            st.leg('kalimba', note('kalimba', ak[j], 1.2, .75 if i in (0, 3, 6) else .55), q + i * .5, .9, -.3 + .2 * j)
        for i, p in enumerate((S.midi(grund) + 12, S.midi(ak[0]), S.midi(ak[1]), S.midi(ak[2]), S.midi(ak[1]), S.midi(ak[3]))):
            st.leg('gitarre', note('guitar_nylon', p, 1.4, .55), q + (0, .75, 1.5, 2, 2.75, 3.5)[i], .8, .3)
        g = S.midi(grund) + (12 if S.midi(grund) < 34 else 0)
        st.leg('bass', subbass(g, 1.7 * st.b, None, .8), q, .8), st.leg('bass', subbass(g + 7, 1.2 * st.b, None, .8), q + 2.5, .55)
        st.leg('flaeche', flaeche(tuple(ak), 4 * st.b, 1100, .8), q)
        if t >= 2:
            st.leg('drums', kick(50, .13, .08, 1.1), q, .9), st.leg('drums', kick(50, .13, .08, 1.1), q + 2.5, .7)
            st.leg('drums', schnips(), q + 1, .5, .15), st.leg('drums', schnips(), q + 3, .55, .15)
            for i in range(8):
                st.leg('drums', rassel(i % 3), q + i * .5 + (.06 if i % 2 else 0), .55 if i % 2 else .3, -.3)
        if t >= 4 and t % 4 in (0, 1, 3):
            for i, p in (((0, 'C5'), (1.5, 'A4'), (2, 'G4')), ((0, 'E5'), (1.5, 'D5'), (3, 'C5')), (), ((.5, 'D5'), (1.5, 'F5'), (2.5, 'E5')))[t % 4]:
                st.leg('vibra', note('vibraphone', p, 1.8, .6), q + i, .8, .25)
    return st.mische(1.7, 4800)


def lofi():
    st = Stueck(84, 16)
    st.spur('piano', .95, .14), st.spur('bass', .75, .03, .2), st.spur('drums', .78, .06), st.spur('vibra', .50, .30), st.spur('platte', .5)
    akkorde = [('F1', ['A3', 'C4', 'E4', 'G4']), ('E1', ['G3', 'B3', 'D4', 'G4']), ('D2', ['F3', 'A3', 'C4', 'E4']), ('G1', ['F3', 'A3', 'B3', 'E4'])]
    schwung = .085
    for t in range(16):
        q, (grund, ak) = t * 4, akkorde[t % 4]
        for i, l, v in ((0, 1.6, .8), (1.75, .5, .5), (2.5 + schwung, 1.3, .7)):
            for j, p in enumerate(ak):
                st.leg('piano', epiano(p, l * st.b, v), q + i + j * .012, .8, 0)
        g = S.midi(grund) + 12
        for i, p, l in ((0, g, 1.2), (1.5 + schwung, g + 7, .5), (2.5 + schwung, g, .8), (3.5 + schwung, g + 5 if t % 4 != 3 else g - 2, .4)):
            st.leg('bass', note('jazz_bass', p, l * st.b, .75), q + i, .9)
        for i, v in ((0, 1), (1.5 + schwung, .55), (2.5 + schwung, .8)):
            st.kick('drums', tief(kick(54, .11, .22, 1.8), 5000), q + i, v)
        for i in (1, 3):
            st.leg('drums', tief(snare(176, .07, 5200), 6500), q + i + .015, .75)
        for i in range(8):
            st.leg('drums', hat(.018 if i % 4 != 3 else .05), q + i * .5 + (schwung if i % 2 else 0), .32 if i % 2 else .22, .25)
        if t % 4 in (1, 3) and t >= 3 or t == 1:
            for i, p in (((1, 'D5'), (1.5 + schwung, 'E5'), (2, 'G5'), (3, 'E5')), ((.5 + schwung, 'B4'), (1, 'D5'), (2, 'C5'), (2.5 + schwung, 'A4')))[t // 2 % 2]:
                st.leg('vibra', note('vibraphone', p, 1.6, .55), q + i, .85, -.25)
    d = st.dauer
    knist = np.zeros((n(d + NACH), 2))
    for _ in range(int(d * 9)):
        leg(knist, knacks(.004, 1500, 9000, .0008), klaenge.r.uniform(0, d), klaenge.r.pareto(3) * .035 + .008, klaenge.r.uniform(-.7, .7))
    st.spuren['platte'] += knist
    st.spuren['platte'][:n(d)] += weit(lambda: band(rausch(d, .8), 200, 4500)) * .006
    y = st.mische(1.0, 4200, .5)
    # leichte Schwankung und gedämpfte Höhen wie von einer alten Platte
    i = np.arange(len(y)) + 26 * np.sin(2 * np.pi * .55 * np.arange(len(y)) / SR) + 5 * np.sin(2 * np.pi * 5.1 * np.arange(len(y)) / SR)
    y = np.stack([np.interp(np.clip(i, 0, len(y) - 1), np.arange(len(y)), y[:, k]) for k in range(2)], 1)
    return tief(y.T, 8200, 2).T


def nacht():
    st = Stueck(100, 20)
    st.spur('kick', .95), st.spur('snare', .60, .35), st.spur('drums', .40, .06), st.spur('bass', .62, 0, .45), st.spur('flaeche', .42, .25, .35), st.spur('arp', .26, .30), st.spur('lied', .34, .40)
    akkorde = [('A1', ['A3', 'C4', 'E4']), ('F1', ['A3', 'C4', 'F4']), ('C2', ['G3', 'C4', 'E4']), ('G1', ['G3', 'B3', 'D4'])]
    lied = [(0, 'E5', 1.5), (1.5, 'A5', 1.5), (3, 'G5', 1), (4, 'F5', 2.5), (6.5, 'E5', .5), (7, 'C5', 1), (8, 'G5', 1.5), (9.5, 'E5', 1.5), (11, 'C5', 1), (12, 'D5', 3), (15, 'B4', 1)]
    for t in range(20):
        q, (grund, ak) = t * 4, akkorde[t % 4]
        for i in range(4):
            if i % 2 == 0:
                st.kick('kick', kick(48, .16, .25, 1.8), q + i)
            else:
                st.leg('snare', snare(172, .13, 6500), q + i, .95), st.leg('snare', klatsch(), q + i, .4)
            for k in range(4):
                st.leg('drums', hat(.018 if k != 2 else .05, k), q + i + k * .25, (.4, .25, .7, .25)[k], .2)
        for i in range(16):
            p = S.midi(grund) + 12 + (12 if i % 8 in (3, 6) else 0)
            st.leg('bass', bassaege(p - (12 if S.midi(grund) > 34 else 0), .23 * st.b, 1500 if i % 4 == 0 else 1000, .07), q + i * .25, .85 if i % 4 == 0 else .65)
        st.leg('flaeche', flaeche(tuple(ak), 4 * st.b, 1700 + 60 * t, .1), q)
        folge = [S.midi(ak[k % 3]) + 12 * (1 + k // 3) for k in (0, 1, 2, 3, 4, 3, 2, 1)]
        for i in range(16):
            x = zupf(folge[i % 8], .22, 5200, 700, .07, 3)
            st.leg('arp', x, q + i * .25, .75, .5 if i % 2 else -.5), st.leg('arp', x, q + i * .25 + .75, .26, -.6 if i % 2 else .6)
        if t % 8 == 0:
            st.leg('drums', becken(), q, 1.6)
        if t % 4 == 3:
            for i in range(4):
                st.leg('snare', snare(172 - 22 * i, .09, 5200), q + 3 + i * .25, .5, -.5 + .33 * i)
    for runde in (1, 2, 4):
        for i, p, l in lied:
            d = l * st.b
            x = offen(saegen(p, d + .12, 5, .14, .7), np.full(n(d + .12), 3000.)) * np.interp(T(d + .12), (0, .02, d, d + .12), (0, 1, .7, 0))[:, None]
            st.leg('lied', x, runde * 16 + i, .7), st.leg('lied', x, runde * 16 + i + .75, .22, .5)
    return st.mische(1.9, 6500)


def druck():
    st = Stueck(140, 24)
    st.spur('kick', .95), st.spur('acht', .85, 0, .55), st.spur('snare', .72, .20), st.spur('hats', .42, .04), st.spur('blech', .80, .28), st.spur('streicher', .62, .16), st.spur('tiefe', .6, .2)
    grund = ['E1', 'E1', 'C2', 'D2']
    lauf_ = [['E4', 'E4', 'G4', 'E4', 'B4', 'E4', 'A4', 'G4'], ['E4', 'E4', 'G4', 'E4', 'C5', 'B4', 'A4', 'G4'], ['E4', 'E4', 'G4', 'E4', 'C5', 'E4', 'B4', 'G4'], ['D4', 'D4', 'F#4', 'D4', 'B4', 'A4', 'F#4', 'D4']]
    for t in range(24):
        q, g = t * 4, S.midi(grund[t % 4]) + (12 if S.midi(grund[t % 4]) < 34 else 0)
        for i, l in ((0, 1.4), (1.75, .7), (2.5 if t % 2 else 3.25, .7)):
            st.kick('kick', kick(46, .12, .5, 2.2), q + i, .95)
            st.leg('acht', subbass(g, l * st.b * 1.15, g + (3 if t % 4 == 3 and i > 2 else 0) or None, 1.5), q + i, .9)
        st.leg('snare', snare(196, .10, 8500), q + 2, 1), st.leg('snare', klatsch(), q + 2, .8)
        for i in range(8):
            st.leg('hats', hat(.016), q + i * .5, .75 if i % 2 == 0 else .5, .1)
        rolle = {1: (1.5, 6), 3: (3, 8), 5: (.5, 6), 7: (3, 12)}.get(t % 8)
        if rolle:
            for i in range(rolle[1]):
                st.leg('hats', hat(.012, i % 4), q + rolle[0] + i / rolle[1] * 1.0, .35 + .4 * i / rolle[1], -.4 + .8 * i / rolle[1])
        for i, p in enumerate(lauf_[t % 4]):
            st.leg('streicher', note('violins_spic', p, .16, .75 if i in (0, 3, 6) else .55), q + i * .5, .8, .3), st.leg('streicher', note('cellos_spic', S.midi(p) - 12, .16, .75 if i in (0, 3, 6) else .55), q + i * .5, .85, -.3)
        if t % 4 == 0 or t % 4 == 2 or t >= 8:
            for i, v in ((0, .9), (.75, .7), (1.5, .85)):
                for j, (inst, p) in enumerate((('tuba_stac', g + 12), ('trombone_stac', g + 19), ('trombone_stac', g + 24), ('horn_stac', g + 27 if t % 4 < 2 else g + 28))):
                    st.leg('blech', note(inst, p, .3, v), q + i, .62, -.4 + .27 * j)
        if t % 8 == 0:
            st.leg('hats', becken(), q, 2.2), st.leg('tiefe', klaenge.schlag(), q, .8)
        if t % 4 == 3:
            fuell(st, 'snare', q + 3, 4)
    return st.mische(1.3, 5600)


# ---------------------------------------------------------------- Altes Klavier und Spielkonsole, beides gerechnet
@einmal
def klavier(p, d, v=.7):
    """Ein leicht verstimmtes Klavier: drei Saiten je Ton, gestreckte Obertöne, Filzhammer, Dämpfer nach d Sekunden"""
    p = S.midi(p) if isinstance(p, str) else p
    f0, t = 440 * 2 ** ((p - 69) / 12), T(d + .4)
    y = np.zeros(len(t))
    for cent, laut in ((0, 1), (7, .8), (-6, .7)):
        f = f0 * 2 ** (cent / 1200)
        for k in range(1, min(16, int(9000 / f)) + 1):
            tau = 1.5 * (220 / f0) ** .45 / (1 + .38 * k)
            y += laut * abs(np.sin(np.pi * k / 7.4)) / k ** (1.4 - .5 * v) * np.sin(2 * np.pi * f * k * (1 + .0005 * k * k) ** .5 * t + k * cent) * (.75 * np.exp(-t / tau) + .25 * np.exp(-t / (tau * 3)))
    y += band(rausch(d + .4), 900, 3200)[:len(t)] * np.exp(-t / .009) * .5
    return y * np.minimum(1, t / .002) * np.where(t > d, np.exp(-(t - d) / .045), 1) * v * .3


def stummfilm():
    """Ragtime für den Stummfilm: die linke Hand springt zwischen Bass und Akkord, die rechte zieht die Betonung vor"""
    st = Stueck(132, 24)
    st.spur('links', .8, .10), st.spur('rechts', 1.0, .12), st.spur('platte', .5)
    ak = {'C': ('C', 'G', 'E4 G4 C5'), 'A7': ('A', 'E', 'E4 G4 C#5'), 'D7': ('D', 'A', 'F#4 A4 C5'), 'G7': ('G', 'D', 'F4 G4 B4'), 'C7': ('C', 'G', 'E4 G4 Bb4'), 'F': ('F', 'C', 'F4 A4 C5'), 'Fm': ('F', 'C', 'F4 Ab4 C5')}
    lied = [('C', 'E5 G5 E5 C6 G5 E5'), ('A7', 'C#6 A5 G5 E5 G5 A5'), ('D7', 'F#5 A5 F#5 D6 C6 A5'), ('G7', 'B5 G5 F5 D5 F5 F#5'), ('C', 'G5 C6 G5 E6 C6 G5'), ('A7', 'E6 C#6 A5 G5 A5 C#6'), ('D7', 'D6 A5 F#5 A5 C6 B5'), ('G7', 'G5 B5 D6 G6 D6 B5'),
            ('C', 'E6 C6 G5 E5 G5 C6'), ('C7', 'Bb5 G5 E5 C5 E5 G5'), ('F', 'A5 C6 A5 F6 C6 A5'), ('Fm', 'Ab5 C6 Ab5 F6 D6 C6'), ('C', 'G5 C6 G5 E6 C6 G5'), ('A7', 'A5 C#6 E6 G6 E6 C#6'), ('D7', 'D6 A5 F#5 A5 C6 D6'), ('G7', 'B5 D6 B5 G5 A5 B5')]
    hand = lambda: klaenge.r.normal(0, .014)  # noqa: E731 – niemand spielt auf die Millisekunde genau
    kraft = lambda v: round(v + float(klaenge.r.choice((-.1, 0, 0, .1))), 1)  # noqa: E731
    lied += lied[:6] + [('D7', 'D6 A5 F#5 G5 B5 D6'), ('C', 'C6 G5 E5 C5 - -')]
    for t, (name, melodie) in enumerate(lied):
        q, (grund, quinte, griff) = t * 4, ak[name]
        for s, p in ((0, grund), (2, quinte if t % 2 else grund)):
            st.leg('links', klavier(S.midi(p + '2'), .42, kraft(.8)), q + s + hand(), 1, -.25), st.leg('links', klavier(S.midi(p + '3'), .42, .5), q + s + hand(), .7, -.2)
        for s in (1, 3):
            for p in griff.split():
                st.leg('links', klavier(p, .22, kraft(.5)), q + s + hand(), .62, -.05)
        for (s, lang), p in zip(((0, .5), (.5, 1), (1.5, .5), (2, .5), (2.5, 1), (3.5, .5)), melodie.split()):
            if p == '-':
                continue
            st.leg('rechts', klavier(p, lang * st.b * .92, kraft(.8)), q + s + hand(), 1, .2)
            if s in (.5, 2.5):
                st.leg('rechts', klavier(S.midi(p) + 12 if S.midi(p) < 84 else S.midi(p) - 12, lang * st.b * .9, .5), q + s + hand(), .6, .3)
    for i in range(int(st.dauer * 9)):
        st.leg('platte', knacks(.03, 1200, 6000, .002), klaenge.r.random() * st.takte * 4, .04 + .14 * klaenge.r.random() ** 4, klaenge.r.random() - .5)
    y = st.mische(.9, 4200, .35)
    return band(y.T, 150, 5600).T  # so klingt ein altes Grammofon


@einmal
def puls(p, d, breite=.25, v=.7, zittern=0.0):
    """Rechteckwelle einer alten Konsole, Lautstärke in groben Stufen"""
    p = S.midi(p) if isinstance(p, str) else p
    f, t = 440 * 2 ** ((p - 69) / 12), T(d)
    ph = 2 * np.pi * f * t + zittern * np.sin(2 * np.pi * 6 * t) * np.clip((t - .12) * 6, 0, 1)
    y = sum(np.sin(k * ph) * np.sin(np.pi * k * breite) / k for k in range(1, min(40, int(11000 / f)) + 1))
    return y * np.ceil(np.exp(-t / (d * .9)) * 15) / 15 * np.minimum(1, (d - t) / .004) * v * .5


@einmal
def dreieck(p, d):
    f, t = 440 * 2 ** (((S.midi(p) if isinstance(p, str) else p) - 69) / 12), T(d)
    return sum((-1) ** (k // 2) * np.sin(2 * np.pi * f * k * t) / k ** 2 for k in range(1, 16, 2)) * np.minimum(1, (d - t) / .006) * .8


@einmal
def zisch(d, tau, grob=5, v=0):
    x = np.repeat(rausch(d + v * .0001)[::grob], grob)[:n(d)]
    return np.pad(x, (0, n(d) - len(x))) * np.exp(-T(d) / tau)


def konsole():
    """Musik wie aus einer Spielkonsole: zwei Rechteckwellen, ein Dreieck, ein Rauschen"""
    st = Stueck(150, 28)
    st.spur('lied', .9, .03), st.spur('perlen', .34, .05), st.spur('bass', .8), st.spur('drums', .6)
    ak = {'C': (48, 'C5 E5 G5'), 'G': (43, 'B4 D5 G5'), 'Am': (45, 'A4 C5 E5'), 'F': (41, 'A4 C5 F5'), 'Em': (40, 'B4 E5 G5'), 'D': (50, 'A4 D5 F#5')}
    a = [('C', 'E5 - G5 - C6 - G5 E5'), ('G', 'D5 - G5 - B5 - G5 D5'), ('Am', 'C5 - E5 - A5 - B5 C6'), ('F', 'A5 - G5 - F5 - E5 F5'), ('C', 'G5 - E5 G5 C6 - D6 E6'), ('G', 'D6 - B5 G5 B5 - D6 -'), ('F', 'C6 - A5 F5 A5 - C6 A5'), ('G', 'B5 - D6 - G6 - - -')]
    b = [('Am', 'A5 A5 - A5 - C6 B5 A5'), ('Em', 'G5 G5 - G5 - B5 A5 G5'), ('F', 'F5 - A5 - C6 - F6 -'), ('C', 'E6 - D6 - C6 - G5 -'), ('Am', 'A5 A5 - A5 - C6 D6 E6'), ('D', 'F#6 - D6 - A5 - D6 -'), ('F', 'C6 - A5 - F5 - A5 C6'), ('G', 'D6 B5 G5 B5 D6 - G6 -')]
    for t, (name, melodie) in enumerate(a + b + a + a[4:]):
        q, (grund, griff) = t * 4, ak[name]
        toene, i = melodie.split(), 0
        while i < 8:
            lang = 1
            while i + lang < 8 and toene[i + lang] == '-':
                lang += 1
            if toene[i] != '-':
                st.leg('lied', puls(toene[i], lang * .5 * st.b * .94, .5 if 8 <= t < 16 else .25, .8, .5), q + i * .5, 1, .08)
            i += lang
        g3 = [S.midi(p) for p in griff.split()]
        for i in range(16):
            st.leg('perlen', puls(g3[i % 3] + (12 if i % 6 > 2 else 0), .25 * st.b * .8, .125, .7), q + i * .25, 1, -.3 if i % 2 else .3)
        for i in range(8):
            st.leg('bass', dreieck(grund + (12 if i % 2 else 0), .5 * st.b * .85), q + i * .5)
            st.leg('drums', zisch(.06, .012, 2, i), q + i * .5, .4)
        for s in (0, 2.5 if t % 2 else 2):
            st.kick('drums', kick(62, .07, .1, 1.3), q + s, .9)
        for s in (1, 3, *((3.5, 3.75) if t % 4 == 3 else ())):
            st.leg('drums', zisch(.16, .05, 6), q + s, .9)
    return st.mische(.6, 9000, .6)


def mittelalter():
    """Laute, Blockflöte und Rahmentrommel: ein Tanz in d-dorisch, darunter ein liegender Ton wie von der Drehleier."""
    st = Stueck(104, 16)
    st.spur('laute', 1.0, .20), st.spur('harfe', .55, .30), st.spur('floete', .95, .30), st.spur('leier', .16, .25), st.spur('trommel', .85, .14), st.spur('schellen', .5, .12), st.spur('bass', .5, .06)
    grund = ['D3', 'D3', 'C3', 'D3', 'F3', 'C3', 'G3', 'A3']
    akkord = {'D3': ('A3', 'D4', 'F4'), 'C3': ('G3', 'C4', 'E4'), 'F3': ('A3', 'C4', 'F4'), 'G3': ('B3', 'D4', 'G4'), 'A3': ('A3', 'C4', 'E4')}
    # Melodie in Vierteln: (Schlag, Ton, Länge), acht Takte, danach verziert noch einmal
    lied = [(0, 'A4', 1), (1, 'D5', 1.5), (2.5, 'E5', .5), (3, 'F5', 1), (4, 'E5', .75), (4.75, 'D5', .25), (5, 'C5', 1), (6, 'D5', 2),
            (8, 'E5', 1), (9, 'C5', 1), (10, 'G4', 1.5), (11.5, 'A4', .5), (12, 'A4', 1), (13, 'D5', 3),
            (16, 'F5', 1.5), (17.5, 'G5', .5), (18, 'A5', 1), (19, 'F5', 1), (20, 'E5', 1), (21, 'G5', .5), (21.5, 'F5', .5), (22, 'E5', 2),
            (24, 'D5', 1), (25, 'B4', .5), (25.5, 'C5', .5), (26, 'D5', 1), (27, 'E5', 1), (28, 'C5', .75), (28.75, 'B4', .25), (29, 'A4', 1), (30, 'E5', 2)]
    for t in range(16):
        q, g = t * 4, grund[t % 8]
        ak = akkord[g]
        for i, p in enumerate((g, ak[1], ak[2], ak[0], g, ak[2], ak[1], ak[0])):
            st.leg('laute', note('guitar_nylon' if i in (0, 4) else 'strumstick', p, 1.1, .78 if i in (0, 4) else .56), q + i * .5, .95 if i in (0, 4) else .75, -.25 + .07 * i)
        st.leg('bass', note('contrabass_pizz', S.midi(g) - 12, 1.4, .6), q, .9), st.leg('bass', note('contrabass_pizz', S.midi(g) - 5, 1.0, .5), q + 2.5, .7)
        if t % 4 == 0:
            st.leg('leier', flaeche((50, 57, 62), 16.2 * st.b, 2200, .25), q)
        for s_, laut in ((0, 1), (1.5, .55), (2, .8), (3, .5), (3.5, .6)):
            st.leg('trommel', hieb('frame_drum', 'large' if s_ in (0, 2) else 'small', .5 + .4 * laut), q + s_, laut, -.1)
        for i in range(8):
            st.leg('schellen', hieb('tambourine', None, .6 if i % 4 == 2 else .35), q + i * .5, .6 if i % 4 == 2 else .28, .3)
    for runde in (0, 1):
        for s_, p, l in lied:
            q = runde * 32 + s_
            st.leg('floete', note('recorder', p, l * st.b * .96, .72), q, .9, .12)
            if runde:
                st.leg('harfe', note('harp', S.midi(p) - 12, 1.6, .6), q, .9, -.3)
                if l >= 1.5:
                    st.leg('harfe', note('harp', S.midi(p) + 7 - 12, 1.2, .45), q + .5, .7, -.1), st.leg('harfe', note('harp', S.midi(p), 1.2, .5), q + 1, .8, .1)
    return st.mische(1.6, 5600)


STUECKE = {
    'house': (house, 124, 'House', 'Treibend und klar, für schnelle Schnitte'),
    'pop': (pop, 120, 'Gute Laune', 'Ukulele, Klatschen und Glockenspiel'),
    'druck': (druck, 140, 'Druck', 'Bläser und tiefer Bass, für Werkzeug und Technik'),
    'nacht': (nacht, 100, 'Nachtfahrt', 'Synthesizer wie aus den Achtzigern'),
    'neugier': (neugier, 112, 'Neugierig', 'Gezupfte Streicher, passt zu Rätseln'),
    'edel': (edel, 76, 'Edel', 'Harfe und Streicher, ruhig und festlich'),
    'ruhig': (ruhig, 88, 'Zuhause', 'Kalimba und Gitarre, warm und gemütlich'),
    'lofi': (lofi, 84, 'Lo-Fi', 'Weiches E-Piano mit Plattenknistern'),
    'stummfilm': (stummfilm, 132, 'Stummfilm', 'Altes Klavier, spielt Ragtime'),
    'konsole': (konsole, 150, 'Konsole', 'Piepst wie ein altes Videospiel'),
    'mittelalter': (mittelalter, 104, 'Mittelalter', 'Laute, Flöte und Trommel wie auf dem Markt')
}


def pegel(datei):
    t = subprocess.run(['ffmpeg', '-hide_banner', '-i', datei, '-af', 'ebur128=peak=true:framelog=quiet', '-f', 'null', '-'], capture_output=True, text=True).stderr
    t = t[t.rindex('Summary:'):]
    return float(re.search(r'I:\s+(-?[\d.]+)', t)[1]), float(re.search(r'Peak:\s+(-?[\d.]+)', t)[1])


if __name__ == '__main__':
    os.makedirs(ZIEL, exist_ok=True)
    for name in sys.argv[1:] or STUECKE:
        klaenge.r = np.random.default_rng(sum(map(ord, name)))
        S.seed(11)
        y = STUECKE[name][0]()
        roh, ziel = os.path.join('/tmp', name + '.wav'), os.path.join(ZIEL, name + '.m4a')
        sf.write(roh, rand(y, .0004, 1.0).astype(np.float32), SR, subtype='FLOAT')
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', roh, '-af', f'volume={-15 - pegel(roh)[0]:.2f}dB,aresample=192000,alimiter=limit=0.84:level=disabled:attack=2:release=60,aresample=48000', '-c:a', 'aac', '-b:a', '160k', '-movflags', '+faststart', ziel], check=True)
        print(f'{name:8s} {len(y) / SR:5.1f} s  {pegel(ziel)}', flush=True)
    print(S.credits(sorted(benutzt)))
    json.dump([dict(id=k, name=v[2], bpm=v[1], text=v[3]) for k, v in STUECKE.items() if os.path.exists(os.path.join(ZIEL, k + '.m4a'))], open(os.path.join(ZIEL, 'index.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
