"""Kostenlose Sprecherstimme von Google (Gemini TTS) auf ein fertiges Video legen. Läuft in der Cloud und am PC.

   python3 Marketing/cgi/lib/stimme_google.py <plan.json> <video.mp4> <ziel.mp4> [--stimme frau|mann|frau-frisch|…|<Google-Name>]

   plan.json: [[startsekunde, "Satz"], ...]   Beispiel: Marketing/cgi/spot/liste_kueche.stimme.json
   Der ganze Text geht in EINER Anfrage raus (Gratis-Stufe: nur rund 10 Anfragen am Tag) und wird an den
   längsten Pausen geteilt. Die rohe Aufnahme bleibt als <ziel>.<stimme>.wav liegen und wird wiederverwendet;
   nach einer Textänderung diese Datei löschen. Sätze, die nicht in ihr Zeitfenster passen, werden bis 15 % schneller
   gesprochen, darüber bricht das Skript ab: Text kürzen.
   Schlüssel: in der Cloud-Umgebung als Netzwerk-Secret (Header x-goog-api-key), am PC aus GEMINI_API_KEY.
   Nur die Gratis-Stufe nutzen, keine Abrechnung einschalten. Keine Preise sprechen. Beim Hochladen „KI-generiert“ setzen.
"""
import argparse, base64, json, os, re, subprocess, sys, tempfile, urllib.error, urllib.request

# Aus rund 120 Stimmen ausgesucht (25.12.2026). Dieselben Namen stehen im Stil-Menü, je mit Hörprobe in stilmenue/stimme/.
STIMMEN = {
    'frau': 'Sulafat', 'frau-frisch': 'Achernar', 'frau-klar': 'de-de-techagent-4', 'frau-ruhig': 'de-de-storyteller-6',
    'mann': 'Achird', 'mann-locker': 'de-de-tutor-12', 'mann-sanft': 'de-de-training-4', 'mann-tief': 'de-de-techagent-11',
}
STIL = ('Native German speaker, standard High German. Friendly, relaxed and natural, like showing a friend something '
        'useful. Lively pace for a short video, no announcer tone.')
URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash-tts:generateContent'
RAND = 'silenceremove=start_periods=1:start_threshold=-45dB,areverse'


def ff(*a):
    return subprocess.run(['ffmpeg', '-nostdin', '-y', *a], capture_output=True, text=True, check=True).stderr


def dauer(p):
    return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]))


def sprich(saetze, stimme, ziel):
    koerper = {'contents': [{'role': 'user', 'parts': [{'text': ' <long pause> '.join(saetze), 'speech_metadata': {'style': STIL}}]}],
               'generationConfig': {'responseModalities': ['AUDIO'], 'speechConfig': {'voiceConfig': {'voice': stimme}}}}
    kopf = {'Content-Type': 'application/json'}
    if os.environ.get('GEMINI_API_KEY'):
        kopf['x-goog-api-key'] = os.environ['GEMINI_API_KEY']
    try:
        with urllib.request.urlopen(urllib.request.Request(URL, json.dumps(koerper).encode(), kopf), timeout=110) as r:
            antwort = json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f'❌ Google antwortet mit {e.code}: {e.read().decode()[:400]}')
    with open(ziel, 'wb') as f:
        f.write(base64.b64decode(antwort['candidates'][0]['content']['parts'][0]['inlineData']['data']))


def teile(wav, anzahl, ordner):
    log = ff('-i', wav, '-af', 'silencedetect=n=-40dB:d=0.12', '-f', 'null', '-')
    pausen = [(float(d), float(e)) for e, d in re.findall(r'silence_end: ([\d.]+) \| silence_duration: ([\d.]+)', log)]
    # Stille am Anfang oder Ende trennt keine Sätze
    ende = dauer(wav)
    pausen = [(d, e) for d, e in pausen if e - d > .05 and e < ende - .05]
    if len(pausen) < anzahl - 1:
        sys.exit('❌ Zu wenige Pausen in der Aufnahme gefunden, bitte neu erzeugen.')
    schnitte = [0, *sorted(e - d / 2 for d, e in sorted(pausen, reverse=True)[:anzahl - 1]), ende]
    out = []
    for i in range(anzahl):
        p = os.path.join(ordner, f's{i}.wav')
        ff('-ss', str(schnitte[i]), '-t', str(schnitte[i + 1] - schnitte[i]), '-i', wav, '-af', f'{RAND},{RAND}', '-ar', '48000', p)
        out.append(p)
    return out


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('plan'); ap.add_argument('video'); ap.add_argument('ziel'); ap.add_argument('--stimme', default='frau')
    a = ap.parse_args()
    with open(a.plan, encoding='utf-8') as f:
        plan = json.load(f)
    roh = f'{os.path.splitext(a.ziel)[0]}.{a.stimme}.wav'
    if not os.path.exists(roh):
        sprich([s for _, s in plan], STIMMEN.get(a.stimme, a.stimme), roh)
    D = dauer(a.video)
    with tempfile.TemporaryDirectory() as tmp:
        clips = teile(roh, len(plan), tmp)
        filt, ein = [], []
        for i, ((start, satz), clip) in enumerate(zip(plan, clips)):
            platz = (plan[i + 1][0] if i + 1 < len(plan) else D) - .12 - start
            tempo = max(1, dauer(clip) / platz)
            print(f'{start:6.2f} s  Tempo {tempo:.2f}  {satz}')
            if tempo > 1.15:
                sys.exit('❌ Der Satz ist zu lang für seine Szene, bitte kürzen.')
            ein += ['-i', clip]
            filt.append(f'[{i + 1}]atempo={tempo:.4f},adelay={int(start * 1000)}[a{i}]')
        n = len(plan)
        filt.append(''.join(f'[a{i}]' for i in range(n)) + f'amix={n}:normalize=0,apad,atrim=0:{D},loudnorm=I=-15:TP=-2,'
                    'aresample=48000,aformat=channel_layouts=stereo,asplit[s][k]')
        filt.append('[0:a]volume=-5dB[m0];[m0][k]sidechaincompress=threshold=0.02:ratio=6:attack=60:release=300[m]')
        filt.append('[m][s]amix=2:normalize=0,loudnorm=I=-14:TP=-1.5,aresample=48000[o]')
        ff('-i', a.video, *ein, '-filter_complex', ';'.join(filt), '-map', '0:v', '-map', '[o]', '-c:v', 'copy',
           '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', a.ziel)
    print('✅ ' + a.ziel)


if __name__ == '__main__':
    main()
