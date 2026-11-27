"""Maios Technik-Prüfung für ein fertiges Video (vor dem Liefer-Paket).
Nach den Prüfungen T1–T4 und A1 aus MotionForge qa-review (github.com/aykutucesai/motionforge, MIT, © 2026 motionforge
contributors), mit den Maios-Zielen aus Marketing/VIDEO-HANDBUCH.md §5. Braucht nur ffmpeg/ffprobe (kein Paket).

   py Marketing/cgi/pruefung/video_check.py Marketing/videos/geschnitten/<datei>.mp4 [--ohne-musik <datei>_ohne_musik.mp4] [--json bericht.json]

Prüft:
  T1 Datenstrom   H.264, yuv420p (nicht yuvj420p), 1080×1920, 30 fps, AAC 48 kHz; BT.709-Kennung (nur Warnung);
                  „faststart“ (moov vor mdat, sonst startet das Video im Browser später)
  T2 Dauer        Ton und Bild weichen höchstens 0,15 s ab
  T3 Schwarz/Halt keine ungewollten Schwarzbilder (≥ 0,1 s), Standbild > 3 s nur mit Grund (Warnung; Endkarte ist gewollt),
                  Stillstand ≥ 0,6 s vor den letzten 1,5 s (Warnung: Kamera soll nie ganz stehen)
  T4 Blitze       höchstens 3 große Helligkeitssprünge (> 20 % des Bereichs) pro Sekunde (Fotosensibilität)
  A1 Lautheit     −14 LUFS ±1, Spitze ≤ −1 dBTP (Maios-Ziel)
  M  Maios        Datei ≤ 10 MB, Länge 6–45 s; Fassung „ohne Musik“: gleiche Dauer und stumme Tonspur
Exit: 0 alles ok (Warnungen erlaubt), 1 mindestens ein Fehler, 2 Aufruf-/Lesefehler.
"""
import argparse, json, os, re, struct, subprocess, sys

ap = argparse.ArgumentParser()
ap.add_argument('video'); ap.add_argument('--ohne-musik'); ap.add_argument('--json')
a = ap.parse_args()
if not os.path.isfile(a.video):
    print('Datei fehlt:', a.video); sys.exit(2)

erg = []   # (id, stufe, text)
def ok(i, t): erg.append((i, 'OK', t))
def warn(i, t): erg.append((i, 'WARNUNG', t))
def fehler(i, t): erg.append((i, 'FEHLER', t))

def probe(f):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_streams', '-show_format', '-of', 'json', f], capture_output=True, text=True)
    if r.returncode: print('ffprobe kann die Datei nicht lesen:', r.stderr.strip()); sys.exit(2)
    return json.loads(r.stdout)

def faststart(f):
    """Reihenfolge der obersten MP4-Atome: moov vor mdat?"""
    with open(f, 'rb') as h:
        pos, ende = 0, os.path.getsize(f)
        while pos < ende:
            h.seek(pos); kopf = h.read(16)
            if len(kopf) < 8: break
            groesse, typ = struct.unpack('>I4s', kopf[:8]); typ = typ.decode('latin1')
            if groesse == 1: groesse = struct.unpack('>Q', kopf[8:16])[0]
            elif groesse == 0: groesse = ende - pos
            if typ in ('moov', 'mdat'): return typ == 'moov'
            if groesse < 8: break
            pos += groesse
    return None

def ffmpeg_log(args):
    return subprocess.run(['ffmpeg', '-hide_banner', '-nostats', *args], capture_output=True, text=True).stderr

P = probe(a.video)
v = next((s for s in P['streams'] if s['codec_type'] == 'video'), None)
au = next((s for s in P['streams'] if s['codec_type'] == 'audio'), None)
dauer = float(P['format']['duration'])

# --- T1 Datenstrom ---
if not v: fehler('T1', 'keine Bildspur'); v = {}
else:
    zae, nen = (v.get('avg_frame_rate') or '0/1').split('/'); fps = int(zae) / int(nen) if int(nen) else 0
    probl = []
    if v.get('codec_name') != 'h264': probl.append(f"Codec {v.get('codec_name')} statt h264")
    if v.get('pix_fmt') != 'yuv420p': probl.append(f"Pixelformat {v.get('pix_fmt')} statt yuv420p")
    if (v.get('width'), v.get('height')) != (1080, 1920): probl.append(f"{v.get('width')}×{v.get('height')} statt 1080×1920")
    if abs(fps - 30) > 0.05: probl.append(f'{fps:.2f} fps statt 30')
    (fehler if probl else ok)('T1', '; '.join(probl) or 'H.264, yuv420p, 1080×1920, 30 fps')
    if v.get('color_primaries') not in ('bt709',) and v.get('color_space') not in ('bt709',):
        warn('T1', f"keine BT.709-Kennung (color_space={v.get('color_space', '–')}); Farben können auf Handys leicht abweichen")
if not au: fehler('T1', 'keine Tonspur (Maios: immer Ton, „ohne Musik“ mit stummer Spur)')
else:
    probl = []
    if au.get('codec_name') != 'aac': probl.append(f"Ton {au.get('codec_name')} statt aac")
    if au.get('sample_rate') != '48000': probl.append(f"{au.get('sample_rate')} Hz statt 48000")
    (fehler if probl else ok)('T1', '; '.join(probl) or f"AAC 48 kHz, {int(au.get('bit_rate', 0)) // 1000} kbit/s")
fs = faststart(a.video)
if fs is False: warn('T1', 'kein faststart (moov hinter mdat) – mit ffmpeg -movflags +faststart neu schreiben')
elif fs: ok('T1', 'faststart')

# --- T2 Dauer ---
if v and au:
    dv, da = float(v.get('duration', dauer)), float(au.get('duration', dauer))
    (fehler if abs(dv - da) > 0.15 else ok)('T2', f'Bild {dv:.2f} s, Ton {da:.2f} s (Abstand {abs(dv - da):.2f} s)')

# --- T3 Schwarzbilder / Standbilder ---
log = ffmpeg_log(['-i', a.video, '-vf', 'blackdetect=d=0.1:pix_th=0.06,freezedetect=n=0.003:d=3', '-an', '-f', 'null', '-'])
schwarz = re.findall(r'black_start:([\d.]+) black_end:([\d.]+)', log)
halt = re.findall(r'freeze_start: ([\d.]+)', log)
if schwarz: fehler('T3', 'Schwarzbild bei ' + ', '.join(f'{float(s):.2f}–{float(e):.2f} s' for s, e in schwarz))
else: ok('T3', 'kein Schwarzbild ≥ 0,1 s')
if halt: warn('T3', 'Standbild > 3 s ab ' + ', '.join(f'{float(s):.2f} s' for s in halt) + ' (Endkarte? sonst kürzen)')
# Kamera nie ganz still (Marketing/cgi/pitch.md §4): Stillstand ≥ 0,6 s außerhalb der letzten 1,5 s
log = ffmpeg_log(['-i', a.video, '-vf', 'scale=270:480,freezedetect=n=0.0015:d=0.6', '-an', '-f', 'null', '-'])
still = [float(x) for x in re.findall(r'freeze_start: ([\d.]+)', log)]
still = [x for x in still if x < dauer - 1.5]
if still: warn('T3', 'Bild steht ≥ 0,6 s bei ' + ', '.join(f'{x:.2f} s' for x in still) + ' – leichte Kamera-Drift einbauen (pitch.md §4)')
else: ok('T3', 'kein Stillstand ≥ 0,6 s vor der Endkarte')

# --- T4 Blitze ---
log = ffmpeg_log(['-i', a.video, '-vf', 'scale=270:480,signalstats,metadata=print:key=lavfi.signalstats.YAVG', '-an', '-f', 'null', '-'])
werte = [float(x) for x in re.findall(r'lavfi\.signalstats\.YAVG=([\d.]+)', log)]
if werte:
    spruenge = [i for i in range(1, len(werte)) if abs(werte[i] - werte[i - 1]) > 0.2 * 219]
    je_s = {}
    for i in spruenge: je_s[i // 30] = je_s.get(i // 30, 0) + 1
    zu_viel = {s: n for s, n in je_s.items() if n > 3}
    if zu_viel: fehler('T4', 'mehr als 3 große Helligkeitssprünge pro Sekunde bei ' + ', '.join(f'{s} s ({n}×)' for s, n in zu_viel.items()))
    else: ok('T4', f'{len(spruenge)} große Helligkeitssprünge, nie mehr als 3 pro Sekunde')

# --- A1 Lautheit ---
if au:
    log = ffmpeg_log(['-i', a.video, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'])
    zus = log[log.rfind('Summary:'):]
    I = re.search(r'I:\s+(-?[\d.]+) LUFS', zus); TP = re.search(r'Peak:\s+(-?[\d.]+|-inf) dBFS', zus)
    if I:
        i_ = float(I.group(1)); tp = float(TP.group(1)) if TP and TP.group(1) != '-inf' else -99
        probl = []
        if abs(i_ + 14) > 1: probl.append(f'{i_:.1f} LUFS (Ziel −14 ±1)')
        if tp > -1: probl.append(f'Spitze {tp:.1f} dBTP (> −1)')
        (fehler if probl else ok)('A1', '; '.join(probl) or f'{i_:.1f} LUFS, Spitze {tp:.1f} dBTP')

# --- M Maios ---
mb = os.path.getsize(a.video) / 1e6
(fehler if mb > 10 else ok)('M', f'{mb:.2f} MB' + (' (> 10 MB: finish.py --maxrate 4200k)' if mb > 10 else ''))
(warn if not (6 <= dauer <= 45) else ok)('M', f'Länge {dauer:.2f} s' + ('' if 6 <= dauer <= 45 else ' (Maios: 6–13 s, Format W 30–45 s)'))
if a.ohne_musik:
    if not os.path.isfile(a.ohne_musik): fehler('M', 'Fassung ohne Musik fehlt: ' + a.ohne_musik)
    else:
        P2 = probe(a.ohne_musik); d2 = float(P2['format']['duration'])
        (fehler if abs(d2 - dauer) > 0.1 else ok)('M', f'ohne Musik: {d2:.2f} s')
        log = ffmpeg_log(['-i', a.ohne_musik, '-vn', '-af', 'volumedetect', '-f', 'null', '-'])
        mx = re.search(r'max_volume: (-?[\d.]+|-inf) dB', log)
        if not any(s['codec_type'] == 'audio' for s in P2['streams']): fehler('M', 'ohne Musik: keine Tonspur (stumme Spur per anullsrc nötig)')
        elif mx and mx.group(1) != '-inf' and float(mx.group(1)) > -60: fehler('M', f'ohne Musik ist nicht stumm (max {mx.group(1)} dB)')
        else: ok('M', 'ohne Musik: stumme Tonspur')

print(f'video_check: {a.video}')
for i, st, t in erg: print(f'  {st:8s}{i:3s} {t}')
n_f = sum(1 for e in erg if e[1] == 'FEHLER'); n_w = sum(1 for e in erg if e[1] == 'WARNUNG')
print(f"Ergebnis: {'FEHLER' if n_f else 'OK'} ({n_f} Fehler, {n_w} Warnungen)")
if a.json: json.dump([{'id': i, 'stufe': st, 'text': t} for i, st, t in erg], open(a.json, 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
sys.exit(1 if n_f else 0)
