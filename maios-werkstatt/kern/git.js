'use strict';

// Speichern in Git, für Leute, die kein Git können. Die Werkstatt macht einen
// Stand („Speichern“) und lädt ihn auf Wunsch zu GitHub hoch. Auf main macht
// sie weder das eine noch das andere: main ist der Laden, der offen hat.
// Zugangsdaten und Dateien, die gerade in einer Zusammenführung stecken,
// fasst sie nicht an.

const { execFile } = require('child_process');
const { istGeheim, schwaerze } = require('./schutz');

const HAUPT = /^(main|master)$/;

class Git {
  constructor(ordner) { this.ordner = ordner; }

  _git(args, { grenze = 20000, eingabe = null, roh = false } = {}) {
    return new Promise((ja, nein) => {
      const k = execFile('git', ['-c', 'core.quotepath=off', '-c', 'color.ui=false', ...args], { cwd: this.ordner, maxBuffer: 64e6, windowsHide: true, timeout: grenze, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_OPTIONAL_LOCKS: args[0] === 'status' || args[0] === 'diff' ? '0' : '1', LC_ALL: 'C.UTF-8' } },
        (e, aus, err) => { if (e) { const f = new Error(String(err || e.message).trim().split('\n').slice(-3).join(' ')); f.code = e.code; f.fehlt = e.code === 'ENOENT'; nein(f); } else ja(roh ? aus : aus.replace(/\s+$/, '')); });
      if (eingabe != null) { k.stdin.end(eingabe); }
    });
  }

  // { da, zweig, aufMain, dateien: [{ datei, art }], voraus, zurueck, fern, letzter }
  async stand() {
    let zweig;
    try { zweig = await this._git(['symbolic-ref', '--short', '-q', 'HEAD']).catch(async () => { await this._git(['rev-parse', '--git-dir']); return null; }); } catch (e) { return { da: false, grund: e.fehlt ? 'Git ist nicht installiert.' : 'Der Ordner ist noch kein Git-Projekt.' }; }
    const roh = await this._git(['status', '--porcelain=v1', '-z', '--untracked-files=all'], { roh: true });
    const teile = roh.split('\0'), dateien = [];
    for (let i = 0; i < teile.length; i++) {
      const t = teile[i]; if (!t) continue;
      const xy = t.slice(0, 2), datei = t.slice(3); if (/[RC]/.test(xy)) i++;
      if (istGeheim(datei)) continue;
      dateien.push({ datei, art: /U|AA|DD/.test(xy) ? 'konflikt' : xy === '??' ? 'neu' : /D/.test(xy) ? 'weg' : /A/.test(xy) ? 'neu' : /R/.test(xy) ? 'umbenannt' : 'geaendert' });
    }
    let voraus = 0, zurueck = 0, fern = null;
    if (zweig) {
      fern = await this._git(['rev-parse', '--abbrev-ref', `${zweig}@{upstream}`]).catch(() => null);
      if (fern) { const z = (await this._git(['rev-list', '--left-right', '--count', `${fern}...HEAD`]).catch(() => '0\t0')).split(/\s+/); zurueck = Number(z[0]) || 0; voraus = Number(z[1]) || 0; }
    }
    const l = (await this._git(['log', '-1', '--format=%s%x09%ct']).catch(() => '')).split('\t');
    const adresse = await this._git(['remote', 'get-url', 'origin']).catch(() => null);
    return { da: true, zweig, aufMain: Boolean(zweig && HAUPT.test(zweig)), dateien, voraus, zurueck, fern, hatFern: Boolean(adresse), letzter: l[0] ? { text: l[0], zeit: Number(l[1]) * 1000 } : null };
  }

  // Was sich seit dem letzten Speichern geändert hat, für die Prüfung durch ein Modell.
  async unterschied(hoechstens = 24000, dateien = null) {
    const s = await this.stand(); if (!s.da) return '';
    const nur = dateien || s.dateien.map((d) => d.datei);
    if (!nur.length) return '';
    const kopf = await this._git(['rev-parse', '--verify', '-q', 'HEAD']).catch(() => null);
    let t = await this._git(['diff', '--no-ext-diff', '-U3', ...(kopf ? ['HEAD'] : ['--cached']), '--', ...nur.slice(0, 200)], { grenze: 40000 }).catch(() => '');
    const neu = s.dateien.filter((d) => d.art === 'neu' && nur.includes(d.datei)).map((d) => d.datei);
    if (neu.length) t += `\nNew files: ${neu.slice(0, 40).join(', ')}`;
    t = schwaerze(t).text;
    return t.length > hoechstens ? `${t.slice(0, hoechstens)}\n… (${t.length - hoechstens} characters left out)` : t;
  }

  // Einen Stand festhalten. Nur die genannten Dateien, nie „alles“.
  async speichere(dateien, text, { neuerZweig = null } = {}) {
    const s = await this.stand(); if (!s.da) throw new Error(s.grund);
    const nur = (dateien || []).filter((d) => s.dateien.some((x) => x.datei === d && x.art !== 'konflikt') && !istGeheim(d));
    if (!nur.length) throw new Error('Es ist nichts zum Speichern ausgewählt.');
    if (!String(text || '').trim()) throw new Error('Schreib noch kurz dazu, was du geändert hast.');
    if (s.dateien.some((x) => x.art === 'konflikt')) throw new Error('In Git steckt noch eine unfertige Zusammenführung. Die muss zuerst in VS Code gelöst werden.');
    let zweig = s.zweig;
    if (!zweig || s.aufMain || neuerZweig) {
      zweig = zweigName(neuerZweig || text);
      const gibt = await this._git(['rev-parse', '--verify', '-q', `refs/heads/${zweig}`]).then(() => true, () => false);
      if (gibt) zweig = `${zweig}-${Date.now().toString(36).slice(-4)}`;
      await this._git(['switch', '-c', zweig]);
    }
    await this._git(['add', '--', ...nur]);
    // --only: was sonst noch vorgemerkt ist, bleibt vorgemerkt und kommt nicht mit hinein.
    await this._git(['commit', '--only', '-F', '-', '--', ...nur], { eingabe: `${String(text).trim()}\n`, grenze: 120000 }).catch((e) => {
      if (/tell me who you are|user\.email/i.test(e.message)) throw new Error('Git kennt deinen Namen noch nicht. Trag ihn einmal in VS Code ein.');
      throw e;
    });
    return { zweig, neu: zweig !== s.zweig, kennung: await this._git(['rev-parse', '--short', 'HEAD']) };
  }

  async hochladen() {
    const s = await this.stand(); if (!s.da) throw new Error(s.grund);
    if (!s.zweig) throw new Error('Gerade ist kein Zweig offen.');
    if (s.aufMain) throw new Error('main lädt die Werkstatt nicht hoch. Das würde den Shop live ändern.');
    if (!s.hatFern) throw new Error('Das Projekt ist mit keinem GitHub-Speicher verbunden.');
    try { await this._git(['push', '-u', 'origin', `refs/heads/${s.zweig}:refs/heads/${s.zweig}`], { grenze: 120000 }); } catch (e) {
      if (/rejected|non-fast-forward|fetch first/i.test(e.message)) throw new Error('Auf GitHub liegt schon etwas Neueres. Hol es zuerst in VS Code ab, dann geht das Hochladen.');
      if (/could not read Username|Authentication|403|denied|terminal prompts disabled/i.test(e.message)) throw new Error('GitHub kennt diesen Rechner nicht. Lade einmal in VS Code hoch und melde dich dabei an, danach geht es auch hier.');
      if (/resolve host|unable to access|timed out/i.test(e.message)) throw new Error('GitHub ist gerade nicht erreichbar.');
      throw e;
    }
    return { zweig: s.zweig };
  }
}

function zweigName(text) {
  const t = String(text).split('\n')[0].toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').split('-').slice(0, 5).join('-').slice(0, 40).replace(/-+$/, '');
  return `werkstatt/${t || 'aenderung'}`;
}

module.exports = { Git, zweigName };
