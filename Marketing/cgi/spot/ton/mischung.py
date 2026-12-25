"""Ton für Maios-Videos: Geräusche, Stimme auf ihre Sekunden legen, Musik absenken, auf -14 LUFS bringen.
Alle Geräusche sind gerechnet (keine Aufnahmen). Die Musik spielt der Sampler von Lemo-Opuscar, siehe README.md."""

import json, os, subprocess, sys, wave
import numpy as np
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from scipy.signal import butter, lfilter, sosfilt, sosfiltfilt

SR = 48000
_r = np.random.default_rng(86)


def T(d):
    return np.arange(int(round(d * SR))) / SR


def rausch(d):
    return _r.standard_normal(int(round(d * SR)))


def ab(d, tau):
    return np.exp(-T(d) / tau)


def band(x, lo, hi, o=2):
    return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)


def tief(x, f, o=2):
    return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)


def hoch(x, f, o=2):
    return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)


def norm(x, p=1.0):
    return x * p / (np.abs(x).max() + 1e-9)


def ton(f, d):
    f = np.broadcast_to(np.asarray(f, float), (int(round(d * SR)),))
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def lauf(a, b, d, k=1.0):
    return a * (b / a) ** (np.linspace(0, 1, int(round(d * SR))) ** k)


def rampe(x, an=0.003, aus=0.01):
    x = x.copy()
    n, m = int(an * SR), int(aus * SR)
    x[:n] *= np.linspace(0, 1, n)
    x[-m:] *= np.linspace(1, 0, m)
    return x


def leg(buf, x, t, g=1.0, pan=0.0):
    i = int(round(t * SR))
    if i >= len(buf):
        return
    if i < 0:
        x = x[-i:]
        i = 0
    m = min(len(x), len(buf) - i)
    if x.ndim == 1:
        a = (pan + 1) * np.pi / 4
        x = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 1.2
    buf[i : i + m] += x[:m] * g


def leg1(y, x, t, g=1.0):
    i = int(t * SR)
    m = min(len(x), len(y) - i)
    if m > 0:
        y[i : i + m] += x[:m] * g


# ---- Papier, Holz, Kunststoff ----
def wisch(d=0.55, v=1.0):  # Blatt gleitet über den Tisch
    n = rausch(d)
    h = np.sin(np.pi * np.linspace(0, 1, len(n)) ** 0.8) ** 1.5
    rau = 0.55 + 0.45 * np.abs(tief(rausch(d), 45)) / 0.06
    y = band(n, 900, 5200) * h * np.clip(rau, 0.3, 1.6) + 0.6 * band(rausch(d), 180, 700) * h
    return rampe(norm(y, 0.30 * v), 0.01, 0.03)


def bums(f=70, d=0.28, v=1.0):
    return rampe(ton(lauf(f * 2.1, f, d, 0.35), d) * ab(d, d * 0.27), 0.001) * v


def stempel(v=1.0):
    y = np.zeros(int(0.5 * SR))
    leg1(y, bums(62, 0.32), 0, 0.95)
    leg1(y, norm(band(rausch(0.05), 500, 4200) * ab(0.05, 0.010)), 0, 0.55)
    leg1(y, norm(band(rausch(0.12), 180, 900) * ab(0.12, 0.03)), 0.002, 0.5)
    leg1(y, norm(band(rausch(0.05), 1200, 6000) * ab(0.05, 0.012)), 0.115, 0.12)
    return norm(y, 0.85 * min(v, 1.15))


def pfeife(a, b, d, v=1.0, vib=7):  # Lotosflöte
    t = T(d)
    f = lauf(a, b, d) * (1 + 0.012 * np.sin(2 * np.pi * vib * t))
    p = np.cumsum(f) / SR * 2 * np.pi
    y = np.sin(p) + 0.22 * np.sin(2 * p) + 0.07 * np.sin(3 * p) + 0.06 * band(rausch(d), 1000, 5000)
    return rampe(y * np.sin(np.pi * np.clip(np.linspace(0, 1, len(t)) * 0.92 + 0.06, 0, 1)) ** 0.5, 0.02, 0.05) * 0.16 * v


def karton(v=1.0):
    y = np.zeros(int(0.7 * SR))
    for t, g, lo in [(0, 1, 260), (0.075, 0.7, 340), (0.15, 0.85, 230), (0.24, 0.5, 420)]:
        leg1(y, norm(band(rausch(0.11), lo, 2600) * ab(0.11, 0.022)), t, 0.5 * g)
        leg1(y, bums(120, 0.1), t, 0.35 * g)
    for i in range(9):
        leg1(y, norm(band(rausch(0.012), 1500, 7000) * ab(0.012, 0.003)), _r.uniform(0, 0.34), 0.09)
    return norm(y, 0.5 * v)


def stellen(v=1.0):
    y = np.zeros(int(0.35 * SR))
    leg1(y, bums(105, 0.2), 0, 0.9)
    leg1(y, norm(band(rausch(0.05), 700, 3400) * ab(0.05, 0.008)), 0, 0.42)
    leg1(y, ton(410, 0.09) * ab(0.09, 0.018), 0, 0.3)
    return norm(y, 0.55 * v)


def plopp(v=1.0, f=330):
    return rampe(ton(lauf(f, f * 2.9, 0.075, 0.6), 0.075) * ab(0.075, 0.028), 0.002) * 0.42 * v


def klack(v=1.0):  # Kunststoff rastet ein
    y = np.zeros(int(0.3 * SR))
    for t, g in [(0, 0.55), (0.032, 1)]:
        leg1(y, norm(band(rausch(0.03), 1600, 7200) * ab(0.03, 0.0035)), t, 0.6 * g)
        for f, a, q in [(1850, 0.30, 0.012), (3150, 0.18, 0.008), (640, 0.30, 0.020), (235, 0.42, 0.035)]:
            leg1(y, ton(f, 0.12) * ab(0.12, q), t, a * g)
    return norm(y, 0.72 * v)


def klick(v=1.0):
    y = np.zeros(int(0.12 * SR))
    leg1(y, norm(np.diff(rausch(0.03)) * ab(0.03, 0.0025)[:-1]), 0, 0.5)
    leg1(y, ton(2100, 0.05) * ab(0.05, 0.006), 0, 0.4)
    leg1(y, norm(np.diff(rausch(0.03)) * ab(0.03, 0.002)[:-1]), 0.062, 0.3)
    return norm(y, 0.5 * v)


# ---- Flüssiges ----
def blasen(d, f0, f1, dichte, q=(0.008, 0.03), steig=1.5):
    y = np.zeros(int((d + 0.1) * SR))
    n = int(d * dichte)
    for _ in range(n):
        t = _r.uniform(0, d)
        f = np.exp(_r.uniform(np.log(f0), np.log(f1))) * (1 + 0.35 * t / d)
        l = _r.uniform(*q)
        e = 4 * l
        leg1(
            y,
            ton(lauf(f, f * _r.uniform(1.05, steig), e), e) * np.exp(-T(e) / l) * np.minimum(1, T(e) / 0.0015),
            t,
            _r.uniform(0.2, 1) ** 2,
        )
    return y


def filterlauf(x, f, q):  # Bandpass mit wandernder Mitte
    y = np.zeros_like(x)
    x1 = x2 = y1 = y2 = 0.0
    w = 2 * np.pi * f / SR
    al = np.sin(w) / (2 * q)
    a0 = 1 + al
    b = al / a0
    a1 = -2 * np.cos(w) / a0
    a2 = (1 - al) / a0
    for i in range(len(x)):
        v = b[i] * (x[i] - x2) - a1[i] * y1 - a2[i] * y2
        x2 = x1
        x1 = x[i]
        y2 = y1
        y1 = v
        y[i] = v
    return y


def giessen(d, v=1.0):  # Wasser füllt ein Rohr: Rauschen, Hohlraum wird höher, feine Tropfen
    n = int((d + 0.1) * SR)
    t = np.arange(n) / SR
    p = np.clip(t / d, 0, 1)
    w = rausch(n / SR)[:n]
    am = 1 + 0.5 * norm(tief(rausch(n / SR)[:n], 28))
    y = (
        0.55 * norm(band(w, 700, 6500, 1)) * am
        + 1.0 * norm(filterlauf(w, 330 + 620 * p**1.3, 5.0)) * am
        + 0.5 * norm(filterlauf(w, 1050 + 1500 * p**1.3, 7.0))
    )
    y += 0.30 * norm(blasen(d, 1500, 5200, 380, (0.002, 0.006), 1.08)[:n])
    y *= np.clip(t / 0.06, 0, 1) * np.clip((d + 0.05 - t) / 0.12, 0, 1)
    return norm(y, 0.36 * v)


def kaffee(d, v=1.0):  # dünner Strahl in die Tasse
    n = int((d + 0.1) * SR)
    t = np.arange(n) / SR
    p = np.clip(t / d, 0, 1)
    w = rausch(n / SR)[:n]
    am = 1 + 0.7 * norm(tief(rausch(n / SR)[:n], 34))
    y = (
        0.5 * norm(hoch(w, 2400)) * am
        + 0.8 * norm(filterlauf(w, 900 + 900 * p, 6.0)) * am
        + 0.35 * norm(blasen(d, 2200, 6000, 260, (0.002, 0.005), 1.05)[:n])
    )
    return norm(y * np.clip(t / 0.08, 0, 1) * np.clip((d + 0.04 - t) / 0.2, 0, 1), 0.20 * v)


def druecken(d, v=1.0):  # Dichtung schiebt sich durch den Zylinder
    t = T(d)
    p = t / d
    w = rausch(d)
    am = 0.6 + 0.4 * np.sin(2 * np.pi * np.cumsum(18 + 14 * p) / SR) * np.clip(np.abs(tief(rausch(d), 9)) * 22, 0.2, 1)
    y = band(w, 260, 1100) * am + 0.8 * ton(lauf(118, 230, d), d) * 0.10 * (1 + 0.5 * np.sin(2 * np.pi * 26 * t))
    return norm(y * np.sin(np.pi * np.clip(p * 0.94 + 0.03, 0, 1)) ** 0.55, 0.24 * v)


def schnapp(d=0.4, v=1.0):
    y = np.zeros(int((d + 0.5) * SR))
    n = rausch(d)
    p = np.linspace(0, 1, len(n))
    w = band(n, 500, 3800) * np.sin(np.pi * p**1.7) ** 2
    leg1(y, norm(w), 0, 0.75)
    for t, g in [(0, 0.8), (0.05, 0.5)]:
        for f, a, q in [(2340, 0.4, 0.05), (3910, 0.3, 0.035), (5480, 0.16, 0.02), (1270, 0.25, 0.03)]:
            leg1(y, ton(f, 0.25) * ab(0.25, q), t, a * g * 0.5)
    return norm(y, 0.6 * v)


def tapp(v=1.0):
    y = np.zeros(int(0.2 * SR))
    leg1(y, bums(135, 0.12), 0, 0.8)
    leg1(y, norm(tief(rausch(0.06), 900) * ab(0.06, 0.012)), 0, 0.5)
    return norm(y, 0.42 * v)


def strich(v=1.0):  # Haken mit dem Stift
    y = np.zeros(int(0.4 * SR))
    for t, d, g in [(0, 0.075, 0.6), (0.10, 0.15, 1)]:
        n = rausch(d)
        leg1(
            y,
            norm(
                band(n, 1800, 7000)
                * np.sin(np.pi * np.linspace(0, 1, len(n))) ** 0.6
                * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 95 * T(d))))
            ),
            t,
            g,
        )
    return norm(y, 0.26 * v)


# ---- Katze ----
def puls(f0, d, schliess=0.6):  # Stimmritzenpuls (Rosenberg) mit wenig Rauschen
    ph = np.cumsum(f0) / SR % 1
    o = 0.55
    y = np.where(
        ph < o * schliess,
        0.5 * (1 - np.cos(np.pi * ph / (o * schliess))),
        np.where(ph < o, np.cos(np.pi / 2 * (ph - o * schliess) / (o * (1 - schliess))), 0),
    )
    return np.diff(y, prepend=0) * SR / 3000


def miau(
    d=0.75, F0=None, F=None, B=(5, 8, 9), H=None, rau=0.03, v=1.0, G=(1, 0.7, 0.25)
):  # F0 = Tonhöhe, F = Resonanzen des Mauls, H = Lautstärke
    n = int(d * SR)
    p = np.linspace(0, 1, n)
    ip = lambda q: np.interp(p, *q)
    glatt = lambda x: tief(np.concatenate([np.full(2000, x[0]), x]), 18, 1)[2000:]
    f0 = glatt(ip(F0 or ([0, 0.12, 0.35, 0.65, 1], [470, 600, 720, 660, 400])))
    s = puls(f0, d) + rau * rausch(d)
    F = F or [
        ([0, 0.12, 0.35, 0.7, 1], [450, 800, 1500, 1150, 600]),
        ([0, 0.12, 0.35, 0.7, 1], [2600, 3300, 2700, 2100, 1500]),
        ([0, 1], [5200, 4600]),
    ]
    y = sum(filterlauf(s, glatt(ip(q)), b) * g for q, b, g in zip(F, B, G))
    h = glatt(ip(H or ([0, 0.05, 0.16, 0.5, 0.8, 1], [0, 0.25, 0.8, 1, 0.5, 0])))
    return norm(tief(y * h, 9000)) * 0.45 * v


# ---- Mischung ----
def lies(p):
    r = subprocess.run(
        ['ffmpeg', '-nostdin', '-v', 'error', '-i', p, '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'],
        capture_output=True,
        check=True,
    ).stdout
    return np.frombuffer(r, np.int16).astype(np.float64) / 32768


def stimme(aufnahme, schnitte, dauer, vor=0.03, nach=0.09):
    """Legt die Sätze einer Aufnahme auf ihre Sekunden: schnitte = [[Aufnahme ab, Aufnahme bis, Sekunde im Film], …]"""
    q = hoch(lies(aufnahme), 75)
    y = np.zeros(int(dauer * SR))
    for a, b, t in schnitte:
        i, j = max(0, int((a - vor) * SR)), min(len(q), int((b + nach) * SR))
        leg1(y, rampe(q[i:j], 0.015, 0.06), t - vor)
    return y


def presse(x, schw=0.18, v=3.0, aus=0.12):  # Kompressor
    h = np.abs(x)
    r = np.exp(-1 / (aus * SR))
    e = np.maximum(lfilter([1 - r], [1, -r], h), tief(h, 60, 1))
    g = np.where(e > schw, (schw + (e - schw) / v) / np.maximum(e, 1e-9), 1)
    return x * g


def lufs(x):
    aufruf = [
        'ffmpeg',
        '-nostdin',
        '-f',
        'f32le',
        '-ar',
        str(SR),
        '-ac',
        '2',
        '-i',
        '-',
        '-af',
        'ebur128=peak=true',
        '-f',
        'null',
        '-',
    ]
    r = subprocess.run(
        aufruf,
        input=x.astype(np.float32).tobytes(),
        capture_output=True,
    ).stderr.decode()
    z = [l.strip() for l in r.splitlines() if l.strip().startswith(('I:', 'Peak:'))]
    return float(z[-2].split()[1]), float(z[-1].split()[1])


def deckel(x, decke=0.80, vor=0.004):  # Begrenzer mit Vorschau, beide Kanäle gleich
    n = int(vor * SR)
    p = maximum_filter1d(np.abs(x).max(1), 2 * n + 1)
    g = np.minimum(1, decke / np.maximum(p, 1e-9))
    g = uniform_filter1d(g, n)
    return x * g[:, None]


def senke(spur, tiefe_db, an=0.06, aus=0.28, schw=0.02):  # Lautstärke der Musik: geht zurück, solange gesprochen wird
    h = maximum_filter1d(np.abs(spur), int(0.03 * SR))
    a = np.clip((h - schw * 0.5) / schw, 0, 1)
    a = np.maximum(uniform_filter1d(a, int(an * SR)), 0)
    r = np.exp(-1 / (aus * SR))
    e = np.maximum(a, lfilter([1 - r], [1, -r], a[::-1])[::-1])
    e = np.maximum(e, lfilter([1 - r], [1, -r], a))
    return 10 ** (-tiefe_db * np.clip(e, 0, 1) / 20)


def schreibe(pfad, x):
    x = np.clip(x, -1, 1)
    w = wave.open(pfad, 'wb')
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((x * 32767).astype('<i2').tobytes())
    w.close()


def abstand(stimme, rest):
    """Wie viel dB liegt jeder Satz über allem anderen (300–4000 Hz)? Unter 5 dB ist er auf dem Handy schwer zu verstehen."""
    st, re = band(stimme.mean(1), 300, 4000), band(rest.mean(1), 300, 4000)
    an = maximum_filter1d(np.abs(st), int(0.35 * SR)) > 0.02
    kante = np.flatnonzero(np.diff(np.r_[False, an, False].astype(int)))
    db = lambda a, b: 10 * np.log10((st[a:b] ** 2).mean() / max((re[a:b] ** 2).mean(), 1e-12))
    print(
        'Stimme über Musik und Geräuschen (dB):',
        ' '.join(f'{a / SR:.1f}s:{db(a, b):.0f}' for a, b in zip(kante[::2], kante[1::2])),
    )


def fertig(pfad, stimme, rest, ziel=-14.0, decke=0.74):
    abstand(stimme, rest)
    x = stimme + rest
    for _ in range(4):
        i, p = lufs(x)
        x = deckel(x * 10 ** ((ziel - i) / 20), decke)
    i, p = lufs(x)
    schreibe(pfad, x)
    print(f'{pfad}: {i} LUFS, Spitze {p} dBFS, {len(x) / SR:.2f} s')


def entzischen(x, f=4200, schw=0.06, v=5.0, aus=0.05):  # nimmt nur zu laute Zischlaute zurück
    h = sosfiltfilt(butter(4, f, 'high', fs=SR, output='sos'), x)
    a = np.abs(h)
    r = np.exp(-1 / (aus * SR))
    e = np.maximum(lfilter([1 - r], [1, -r], a) * 1.6, tief(a, 90, 1))
    g = np.where(e > schw, (schw / np.maximum(e, 1e-9)) ** (1 - 1 / v), 1)
    g = tief(np.concatenate([np.ones(200), g]), 120, 1)[200:]
    return x - h + h * np.clip(g, 0, 1)


# ---- Aufruf der Tonskripte ----
def start(cfg):
    """Liest <stimme> <ton.wav> aus dem Aufruf und gibt Sampler, Konfiguration, Stimmspur und Ziel zurück."""
    lemo = os.environ.get('LEMO', '')
    if len(sys.argv) != 3 or not os.path.isdir(os.path.join(lemo, 'core/audio')):
        sys.exit('Aufruf: LEMO=<Ordner von lemo-opuscar> python3 <skript> <stimme.flac> <ton.wav>, siehe README.md')
    sys.path.insert(0, lemo)
    from core.audio import sampler

    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', cfg), encoding='utf-8') as f:
        c = json.load(f)
    spur, n = lies(sys.argv[1]), int(c['dauer'] * SR)
    return sampler, c, np.pad(spur[:n], (0, max(0, n - len(spur)))), sys.argv[2]
