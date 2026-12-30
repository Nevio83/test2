'use strict';

// Speichern in Git, für Leute, die kein Git können. Die Werkstatt macht einen
// Stand („Speichern“), lädt ihn auf Wunsch zu GitHub hoch und holt von dort,
// was andere inzwischen geändert haben. Auf main speichert sie nichts und lädt
// nichts hoch: main ist der Laden, der offen hat. Zugangsdaten und Dateien, die
// gerade in einer Zusammenführung stecken, fasst sie nicht an.

const fs = require('fs');
const pfad = require('path');
const { pathToFileURL } = require('url');
const { execFile } = require('child_process');
const { istGeheim, schwaerze } = require('./schutz');

const HAUPT = /^(main|master)$/;
const UNFERTIG = 'In Git steckt noch eine unfertige Zusammenführung. Die muss zuerst in VS Code gelöst werden.';
// Was Git auf Englisch meldet, so gesagt, dass man weiß, was zu tun ist. Der erste Treffer gilt.
const DEUTSCH = [
  // Ein von Windows geschützter Ordner sieht für Git so aus, als gäbe es ihn nicht, siehe ort.js.
  [/(?:\.git[\\/][^'"\n]*|\.lock|config file [^\n:]*)['"]?: (?:No such file or directory|Permission denied|Read-only file system)|insufficient permission for adding an object/i, 'In diesem Ordner darf Git nichts ändern.', 'gesperrt'],
  [/No space left on device|not enough space/i, 'Die Festplatte ist voll. Mach etwas Platz und versuch es noch einmal.'],
  [/could not read Username|Authentication failed|returned error: 40[13]|Permission to \S+ denied|Permission denied \(|terminal prompts disabled/i, 'GitHub kennt diesen Rechner nicht. Lade einmal in VS Code hoch und melde dich dabei an, danach geht es auch hier.'],
  [/couldn't find remote ref/i, 'Diesen Zweig gibt es auf GitHub nicht mehr.'],
  [/resolve host|unable to access|timed out|could not connect/i, 'GitHub ist gerade nicht erreichbar.'],
  [/index\.lock|another git process/i, 'Git ist gerade in einem anderen Programm beschäftigt. Versuch es gleich noch einmal.'],
  [/tell me who you are|user\.email/i, 'Git kennt deinen Namen noch nicht. Trag ihn einmal in VS Code ein.'],
  [/not concluded|unmerged/i, UNFERTIG]
];
// Derselbe Fehler auf Deutsch. Kennt die Liste ihn nicht, gilt sonst, oder es bleibt bei dem, was Git sagt.
function deutsch(e, sonst = null) { const d = DEUTSCH.find(([m]) => m.test(e.ganz || e.message)); return Object.assign(new Error(d ? d[1] : sonst || e.message), d && d[2] ? { art: d[2] } : {}); }
// Die letzten Zeilen von dem, was Git meldet. Wie weit es war, steht dort auch, hilft aber niemandem.
const knapp = (t) => t.split(/[\r\n]+/).map((z) => z.trim()).filter((z) => z && !/^(remote: *)?(Enumerating|Counting|Compressing|Receiving|Resolving|Writing|Updating|Total|Delta compression)\b|^hint:/i.test(z)).slice(-3).join(' ').slice(0, 300);
const klein = (d) => (process.platform === 'win32' ? d.toLowerCase() : d); // Windows unterscheidet Groß und Klein nicht
const zaehle = (l) => (l.length <= 3 ? l.join(', ') : `${l.slice(0, 3).join(', ')} und ${l.length - 3} weitere`);
// Ohne Fragen, ohne Farben, ohne lange Aufräumpausen, auch mit tiefen Ordnern unter Windows.
const IMMER = ['core.quotepath=off', 'color.ui=false', 'core.longpaths=true', 'gc.auto=0', 'merge.autoStash=false'].flatMap((x) => ['-c', x]);

class Git {
  constructor(ordner) { this.ordner = ordner; this.oben = null; }

  // still: ohne Anmeldefenster, für Fragen, die niemand angestoßen hat. nebenbei bekommt, was Git währenddessen meldet.
  _git(args, { grenze = 20000, eingabe = null, roh = false, still = false, nebenbei = null } = {}) {
    return new Promise((ja, nein) => {
      const k = execFile('git', [...IMMER, ...args], { cwd: this.ordner, maxBuffer: 64e6, windowsHide: true, timeout: grenze, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LITERAL_PATHSPECS: '1', GIT_OPTIONAL_LOCKS: args[0] === 'status' || args[0] === 'diff' ? '0' : '1', LC_ALL: 'C.UTF-8', ...(still ? { GCM_INTERACTIVE: 'never' } : {}) } },
        (e, aus, err) => { if (e) { const f = new Error(e.killed ? 'Git hat zu lange gebraucht und wurde angehalten.' : knapp(String(err || '')) || knapp(e.message)); f.code = e.code; f.fehlt = e.code === 'ENOENT'; f.ganz = String(err || ''); f.aus = String(aus || ''); nein(f); } else ja(roh ? aus : aus.replace(/\s+$/, '')); });
      if (eingabe != null) { k.stdin.end(eingabe); }
      if (nebenbei) k.stderr.on('data', (t) => nebenbei(String(t)));
    });
  }

  // { da, zweig, aufMain, dateien: [{ datei, art }], voraus, zurueck, fern, neues, letzter }
  // neues: Auf GitHub liegt etwas, das hier noch fehlt.
  async stand() {
    let zweig;
    try { zweig = await this._git(['symbolic-ref', '--short', '-q', 'HEAD']).catch(async () => { await this._git(['rev-parse', '--git-dir']); return null; }); } catch (e) { return { da: false, grund: e.fehlt ? 'Git ist nicht installiert.' : 'Der Ordner ist noch kein Git-Projekt.' }; }
    const dateien = await this.offene();
    let voraus = 0, zurueck = 0, fern = null;
    if (zweig) {
      fern = await this._git(['rev-parse', '--abbrev-ref', `${zweig}@{upstream}`]).catch(() => null);
      if (fern) { const z = (await this._git(['rev-list', '--left-right', '--count', `${fern}...HEAD`]).catch(() => '0\t0')).split(/\s+/); zurueck = Number(z[0]) || 0; voraus = Number(z[1]) || 0; }
    }
    const neues = zurueck > 0 || Boolean(fern && this.oben && this.oben.fern === fern && !(await this._git(['merge-base', '--is-ancestor', this.oben.kennung, 'HEAD']).then(() => true, () => false)));
    const l = (await this._git(['log', '-1', '--format=%s%x09%ct']).catch(() => '')).split('\t');
    const adresse = await this._git(['remote', 'get-url', 'origin']).catch(() => null);
    return { da: true, zweig, aufMain: Boolean(zweig && HAUPT.test(zweig)), dateien, voraus, zurueck, fern, neues, hatFern: Boolean(adresse), letzter: l[0] ? { text: l[0], zeit: Number(l[1]) * 1000 } : null };
  }

  // Was noch nicht gespeichert ist: [{ datei, art }]. Dateien mit Zugangsdaten kommen nicht vor.
  async offene() {
    const teile = (await this._git(['status', '--porcelain=v1', '-z', '--untracked-files=all'], { roh: true })).split('\0'), aus = [];
    for (let i = 0; i < teile.length; i++) {
      const t = teile[i]; if (!t) continue;
      const xy = t.slice(0, 2), datei = t.slice(3); if (/[RC]/.test(xy)) i++;
      if (istGeheim(datei)) continue;
      aus.push({ datei, art: /U|AA|DD/.test(xy) ? 'konflikt' : xy === '??' ? 'neu' : /D/.test(xy) ? 'weg' : /A/.test(xy) ? 'neu' : /R/.test(xy) ? 'umbenannt' : 'geaendert' });
    }
    return aus;
  }

  // Wohin gehört der offene Zweig auf GitHub? → { wo: 'origin', ref: 'refs/heads/rebrand', fern: 'origin/rebrand' } oder null
  async _oben() {
    const zweig = await this._git(['symbolic-ref', '-q', 'HEAD']).catch(() => ''); if (!zweig) return null;
    const [wo, ref, fern] = (await this._git(['for-each-ref', '--format=%(upstream:remotename)%09%(upstream:remoteref)%09%(upstream:short)', zweig]).catch(() => '')).split('\t');
    return wo && wo !== '.' && ref && fern ? { wo, ref, fern } : null;
  }

  // Nachsehen, ob es oben etwas Neueres gibt. Lädt nichts herunter; ohne Netz bleibt alles, wie es war.
  // → ob eine Antwort kam
  async siehNach() {
    const o = await this._oben(); if (!o) return false;
    const m = /^([0-9a-f]{40,64})\t/.exec(await this._git(['ls-remote', o.wo, o.ref], { still: true }).catch(() => ''));
    if (m) this.oben = { fern: o.fern, kennung: m[1] };
    return Boolean(m);
  }

  // Den neuesten Stand von GitHub in den Ordner holen. Was hier noch nicht gespeichert ist, bleibt liegen.
  // Geht es nicht, ist der Ordner danach so wie vorher, und der Fehler sagt, woran es lag.
  // → { neu: Anzahl der Stände, dateien: was sich dadurch geändert hat }
  async hole(melde = () => {}) {
    const s = await this.stand(); if (!s.da) throw new Error(s.grund);
    if (!s.zweig) throw new Error('Gerade ist kein Zweig offen.');
    const o = await this._oben(); if (!o) throw new Error('Dieser Zweig liegt nicht auf GitHub, da gibt es nichts zu holen.');
    if (s.dateien.some((x) => x.art === 'konflikt') || await this._git(['rev-parse', '-q', '--verify', 'MERGE_HEAD']).then(() => true, () => false)) throw new Error(UNFERTIG);
    const ziel = `refs/remotes/${o.fern}`, alt = await this._git(['rev-parse', 'HEAD']);
    const prozent = (teil, muster) => (t) => { const m = [...t.matchAll(muster)].pop(); if (m) melde({ teil, prozent: Number(m[1]) }); };
    melde({ teil: 'laden', prozent: 0 });
    await this._git(['fetch', '--progress', '--no-tags', o.wo, `+${o.ref}:${ziel}`], { grenze: 1800000, nebenbei: prozent('laden', /Receiving objects:\s+(\d+)%/g) }).catch((e) => { throw deutsch(e); });
    this.oben = { fern: o.fern, kennung: await this._git(['rev-parse', ziel]) };
    const neu = Number(await this._git(['rev-list', '--count', `HEAD..${ziel}`])); if (!neu) return { neu, dateien: [] };
    melde({ teil: 'einbauen', prozent: 0 });
    const da = await this._liegtSchon(ziel); if (da.length) throw new Error(`${zaehle(da)} ${da.length === 1 ? 'liegt' : 'liegen'} hier schon, auf GitHub aber mit anderem Inhalt. Benenne ${da.length === 1 ? 'die Datei' : 'die Dateien'} um, dann geht das Holen.`);
    const dahin = await this._zusammen(s, ziel), baueEin = () => this._git(['merge', '--ff-only', '--progress', dahin], { grenze: 900000, nebenbei: prozent('einbauen', /Updating files:\s+(\d+)%/g) });
    try { await baueEin(); } catch (e) {
      // Liegt hier schon genau das, was von GitHub kommt, oder sind nur die Zeilenenden anders, ist es nicht im Weg.
      const w = imWeg(e), leer = new Set(w.length ? [...await this._wieDort(w, dahin), ...await this._nurZeilenenden(w)] : []);
      if (!w.length || w.some((d) => !leer.has(d))) throw await this._nichtGeholt(e, s, dahin);
      // Eine Datei mit gemischten Zeilenenden hält Git auch frisch hingelegt für geändert. Fehlt sie, legt es sie neu an.
      await this._verwirf(w); for (const d of w) fs.rmSync(pfad.join(this.ordner, d), { force: true });
      await baueEin().catch(async (f) => { const g = await this._nichtGeholt(f, s, dahin); await this._verwirf(w).catch(() => {}); throw g; });
    }
    return { neu, dateien: (await this._git(['diff', '--name-only', '--no-renames', '-z', alt, 'HEAD'], { roh: true })).split('\0').filter(Boolean) };
  }

  // Der Stand, auf dem der Ordner landen soll. Liegt hier und dort Eigenes, entsteht er aus beidem, und zwar neben dem
  // Ordner: Scheitert „git merge“ darin, setzt es ihn hart zurück und verliert dabei manchmal, was noch nicht gespeichert
  // war (so geschehen bei einer Datei mit gemischten Zeilenenden).
  async _zusammen(s, ziel) {
    if (await this._git(['merge-base', '--is-ancestor', 'HEAD', ziel]).then(() => true, () => false)) return ziel;
    // Auf main nie etwas Eigenes entstehen lassen, auch keine Zusammenführung.
    if (s.aufMain) throw new Error(`Auf „${s.zweig}“ liegen hier eigene Stände, die GitHub nicht kennt. Das muss in VS Code gelöst werden.`);
    const baum = await this._git(['merge-tree', '--write-tree', '--name-only', '--no-messages', '-z', 'HEAD', ziel], { roh: true, grenze: 300000 }).catch((e) => {
      if (e.code === 129) throw new Error('Zum Zusammenführen ist das Git auf diesem Rechner zu alt, es braucht 2.38 oder neuer. Die neue Fassung gibt es auf git-scm.com.');
      if (e.code !== 1) throw deutsch(e);
      const beide = e.aus.split('\0').slice(1).filter(Boolean); throw new Error(`In ${zaehle(beide)} ist hier und auf GitHub dieselbe Stelle geändert. Das lässt sich nicht von selbst zusammenführen, das geht nur in VS Code. Dein Ordner ist so geblieben, wie er war.`);
    });
    return this._git(['commit-tree', baum.split('\0')[0], '-p', 'HEAD', '-p', ziel, '-m', 'Neuesten Stand von GitHub geholt']).catch((e) => { throw deutsch(e); });
  }

  // Das Holen ist gescheitert: den Ordner wieder so hinstellen, wie er war (vorher = stand() von davor), und sagen, warum.
  async _nichtGeholt(e, vorher, ziel) {
    const w = imWeg(e);
    if (w.length) return new Error(`${zaehle(w)} ${w.length === 1 ? 'ist' : 'sind'} hier und auf GitHub geändert. Speichere zuerst deinen Stand in Git oder nimm ihn zurück, dann geht das Holen.`);
    // Mittendrin stehen geblieben: Was schon ausgetauscht ist, kommt wieder zurück.
    const war = new Set(vorher.dateien.map((x) => x.datei)), danach = await this.offene(), offen = (/unable to (?:unlink old|create file|write file) '?([^\n]+?)'?(?::|\n|$)/i.exec(e.ganz) || [])[1];
    await this._verwirf(await this._wieDort(danach.map((x) => x.datei).filter((d) => !war.has(d)), ziel));
    if (offen) return new Error(`Git konnte ${offen} nicht austauschen, wahrscheinlich ist die Datei in einem anderen Programm offen. Schließ es und hol den Stand noch einmal. Bis dahin bleibt alles, wie es war.`);
    return deutsch(e, `Das Holen hat nicht geklappt, dein Ordner ist so geblieben, wie er war. Git meldet: ${e.message}`);
  }

  // Neue Dateien von GitHub, die hier schon mit anderem Inhalt liegen, ohne dass Git sie kennt.
  // Was in .gitignore steht, würde Git sonst ohne ein Wort überschreiben.
  async _liegtSchon(stand) {
    const liste = async (...a) => (await this._git(a, { roh: true })).split('\0').filter(Boolean), ist = (d) => { try { return fs.statSync(pfad.join(this.ordner, d)).isFile(); } catch { return false; } };
    const bekannt = new Set((await liste('ls-files', '-z')).map(klein)), l = (await liste('diff', '--name-only', '--no-renames', '--diff-filter=A', '-z', `HEAD...${stand}`)).filter((d) => !bekannt.has(klein(d)) && ist(d));
    const gleich = new Set(await this._wieDort(l, stand)); return l.filter((d) => !gleich.has(d));
  }

  // Welche dieser Dateien sind hier schon so, wie sie in diesem Stand liegen?
  async _wieDort(dateien, stand) {
    if (!dateien.length) return [];
    const dort = new Map((await this._git(['ls-tree', '-r', '-z', stand], { roh: true })).split('\0').filter(Boolean).map((z) => [z.slice(z.indexOf('\t') + 1), z.split(/\s/)[2]]));
    const da = (d) => fs.existsSync(pfad.join(this.ordner, d)), beide = dateien.filter((d) => dort.has(d) && da(d));
    const hier = beide.length ? (await this._git(['hash-object', '--stdin-paths'], { eingabe: `${beide.join('\n')}\n` })).split(/\r?\n/) : [];
    return [...beide.filter((d, i) => hier[i] === dort.get(d)), ...dateien.filter((d) => !dort.has(d) && !da(d))];
  }

  // Welche dieser Dateien unterscheiden sich vom letzten Stand nur in den Zeilenenden? Etwas Eigenes steht da nicht drin.
  async _nurZeilenenden(dateien) {
    const eigene = new Set((await this._git(['ls-tree', '-r', '-z', '--name-only', 'HEAD'], { roh: true })).split('\0')), aus = [];
    for (const d of dateien) if (eigene.has(d) && await this._git(['diff', '--quiet', '--no-ext-diff', '--ignore-cr-at-eol', 'HEAD', '--', d]).then(() => true, () => false)) aus.push(d);
    return aus;
  }

  // Diese Dateien wieder auf den letzten eigenen Stand bringen. Nur für solche, in denen nichts Eigenes steht.
  async _verwirf(dateien) {
    if (!dateien.length) return;
    const eigene = new Set((await this._git(['ls-tree', '-r', '-z', '--name-only', 'HEAD'], { roh: true })).split('\0')), alt = dateien.filter((d) => eigene.has(d));
    if (alt.length) await this._git(['checkout', '-q', 'HEAD', '--pathspec-from-file=-', '--pathspec-file-nul'], { eingabe: alt.join('\0'), grenze: 300000 });
    for (const d of dateien) if (!eigene.has(d)) fs.rmSync(pfad.join(this.ordner, d), { force: true });
  }

  // Den zuletzt gespeicherten Stand des offenen Zweigs, samt allem davor, in einen leeren Ordner bringen und dort
  // alles so einrichten wie hier. Dieser Ordner wird dabei nur gelesen. → false: Hier gibt es noch keinen Stand.
  async nimmMit(ziel, melde = () => {}) {
    const zweig = await this._git(['symbolic-ref', '--short', '-q', 'HEAD']).catch(() => null);
    if (!zweig || !(await this._git(['rev-parse', '-q', '--verify', 'HEAD']).catch(() => null))) return false;
    const o = await this._oben(), dort = new Git(ziel), da = o && await this._git(['rev-parse', '-q', '--verify', `refs/remotes/${o.fern}`]).catch(() => null);
    await dort._git(['init', '-q', '-b', zweig]);
    // Adresse bei GitHub, Zweig, Name und Zeilenenden. Anderes, etwa Anmeldungen, holt sich Git wieder selbst.
    const mit = (k) => /^(remote\..+\.(url|pushurl|fetch)|user\.(name|email)|core\.(autocrlf|eol|longpaths))$/.test(k) || k === `branch.${zweig}.remote` || k === `branch.${zweig}.merge`;
    for (const z of (await this._git(['config', '--local', '--list', '-z'], { roh: true })).split('\0')) { const i = z.indexOf('\n'), k = z.slice(0, i); if (mit(k)) await dort._git(['config', '--add', k, z.slice(i + 1)]); }
    const lang = (args, muster, ab, bis) => dort._git(args, { grenze: 1800000, nebenbei: (t) => { const m = [...t.matchAll(muster)].pop(); if (m) melde(Math.round(ab + (bis - ab) * Number(m[1]) / 100)); } }).catch((e) => { throw deutsch(e, `Das hat nicht geklappt, dein alter Ordner ist so geblieben, wie er war. Git meldet: ${e.message}`); });
    // --update-shallow: Kennt dieser Ordner nur die letzten Stände („git clone --depth“), ließe Git sonst den Zweig weg.
    await lang(['fetch', '--progress', '--no-tags', '--update-shallow', '--update-head-ok', pathToFileURL(this.ordner).href, ...[`refs/heads/${zweig}`, ...(da ? [`refs/remotes/${o.fern}`] : [])].map((r) => `+${r}:${r}`)], /Receiving objects:\s+(\d+)%/g, 0, 60);
    await lang(['checkout', '-f', '--progress'], /Updating files:\s+(\d+)%/g, 60, 100);
    return true;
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
    if (s.dateien.some((x) => x.art === 'konflikt')) throw new Error(UNFERTIG);
    let zweig = s.zweig;
    if (!zweig || s.aufMain || neuerZweig) {
      zweig = zweigName(neuerZweig || text);
      const gibt = await this._git(['rev-parse', '--verify', '-q', `refs/heads/${zweig}`]).then(() => true, () => false);
      if (gibt) zweig = `${zweig}-${Date.now().toString(36).slice(-4)}`;
      await this._git(['switch', '-c', zweig]);
    }
    // Die Namen gehen über die Eingabe: Windows nimmt nur kurze Befehlszeilen. --only: Was sonst
    // noch vorgemerkt ist, bleibt vorgemerkt und kommt nicht mit hinein.
    const liste = { eingabe: nur.join('\0'), grenze: 120000 }, namen = ['--pathspec-from-file=-', '--pathspec-file-nul'];
    try { await this._git(['add', ...namen], liste); await this._git(['commit', '--only', '-m', String(text).trim(), ...namen], liste); } catch (e) { throw deutsch(e); }
    return { zweig, neu: zweig !== s.zweig, kennung: await this._git(['rev-parse', '--short', 'HEAD']) };
  }

  async hochladen() {
    const s = await this.stand(); if (!s.da) throw new Error(s.grund);
    if (!s.zweig) throw new Error('Gerade ist kein Zweig offen.');
    if (s.aufMain) throw new Error('main lädt die Werkstatt nicht hoch. Das würde den Shop live ändern.');
    if (!s.hatFern) throw new Error('Das Projekt ist mit keinem GitHub-Speicher verbunden.');
    try { await this._git(['push', '-u', 'origin', `refs/heads/${s.zweig}:refs/heads/${s.zweig}`], { grenze: 120000 }); } catch (e) {
      if (/\[rejected\]|non-fast-forward|fetch first/i.test(e.ganz)) { await this.siehNach(); throw new Error('Auf GitHub liegt schon etwas Neueres. Hol zuerst den neuesten Stand, dann geht das Hochladen.'); }
      throw deutsch(e);
    }
    return { zweig: s.zweig };
  }
}

// Dateien, die Git nicht überschreiben wollte
const imWeg = (e) => [...String(e.ganz || '').matchAll(/would (?:be (?:overwritten|removed) by merge|lose untracked files in them):\n((?:(?:\t| {2}).*\n?)+)/g)].flatMap((m) => m[1].split('\n').map((x) => x.trim()).filter(Boolean));

function zweigName(text) {
  const t = String(text).split('\n')[0].toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').split('-').slice(0, 5).join('-').slice(0, 40).replace(/-+$/, '');
  return `werkstatt/${t || 'aenderung'}`;
}

module.exports = { Git, zweigName };
