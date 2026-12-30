'use strict';

// Wo ein Projekt liegt. Windows kann „Dokumente“, „Bilder“ und den Desktop vor Programmen schützen,
// die es nicht kennt (Überwachter Ordnerzugriff). Lesen geht dort, beim Schreiben heißt es nur „No such
// file or directory“, auch für Git. Die Werkstatt lässt diesen Schutz in Ruhe: Sie merkt ihn und bringt
// das Projekt auf Knopfdruck in einen Ordner, der frei ist. Dort legt sie auch neue Projekte an.

const fs = require('fs');
const os = require('os');
const pfad = require('path');
const { istGeheim } = require('./schutz');

const PROJEKTE = pfad.join(os.homedir(), 'Projekte');
const PLATZ = 1.5e9; // so viel muss auf der Festplatte frei sein, bevor ein Projekt umzieht
const VOLL = /^(ENOSPC|EDQUOT)$/;
const UNFERTIG = '.werkstatt-unfertig'; // liegt im neuen Ordner, bis der Umzug fertig ist

// Rechte und Dateiangaben sehen in einem geschützten Ordner ganz normal aus, es hilft nur Ausprobieren.
function darfSchreiben(ordner) {
  const probe = pfad.join(ordner, `.werkstatt-probe-${process.pid}`);
  try { fs.writeFileSync(probe, ''); } catch (e) { return VOLL.test(e.code); }
  try { fs.rmSync(probe, { force: true }); } catch { /* gerade vom Virenschutz geöffnet */ }
  return true;
}
// Warum sie es nicht darf. Ist der Ordner weg, meldet Windows denselben Fehler wie bei einem geschützten.
const gesperrt = (ordner) => (fs.existsSync(ordner)
  ? Object.assign(new Error(`In diesem Ordner ${process.platform === 'win32' ? 'lässt Windows die Werkstatt nichts ändern' : 'darf die Werkstatt nichts ändern'}.`), { art: 'gesperrt' })
  : Object.assign(new Error(`Den Ordner „${pfad.basename(ordner)}“ gibt es hier nicht mehr. Wurde er verschoben? Dann öffne ihn dort, wo er jetzt liegt.`), { art: 'weg' }));

// Ein Name, den auch Windows als Ordner nimmt
function ordnerName(text) {
  const n = String(text || '').normalize('NFC').replace(/[^\p{L}\p{N} ._+&()-]+/gu, ' ').replace(/\s+/g, ' ').slice(0, 60).replace(/^[. ]+|[. ]+$/g, '');
  return /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n) ? `Projekt ${n}` : n;
}
const leer = (o) => { try { return !fs.readdirSync(o).length; } catch (e) { return e.code === 'ENOENT'; } };

// Beide nehmen wo, damit Tests nicht im echten Heimordner arbeiten.
function neuesProjekt(name, wo = PROJEKTE) {
  const n = ordnerName(name), o = pfad.join(wo, n); if (!n) throw new Error('Gib dem Projekt einen Namen.');
  if (!leer(o)) throw new Error(`„${n}“ gibt es in ${wo} schon. Nimm einen anderen Namen.`);
  fs.mkdirSync(o, { recursive: true }); return o;
}

// Woran man dasselbe Projekt erkennt: an seiner Adresse bei GitHub.
function adresse(ordner) {
  try { const m = /\[remote "origin"\][^[]*?\n\s*url\s*=\s*(\S+)/.exec(fs.readFileSync(pfad.join(ordner, '.git', 'config'), 'utf8')); return m ? m[1].toLowerCase().replace(/^\w+:\/\/([^/@]*@)?/, '').replace(/(\.git)?\/*$/, '') : null; } catch { return null; }
}
// Der Platz für dieses Projekt außerhalb der geschützten Ordner → { ordner, da }. da: Dort liegt es schon.
function freierOrt(ordner, wo = PROJEKTE) {
  const name = pfad.basename(ordner), von = adresse(ordner);
  for (let i = 1; ; i++) {
    const o = pfad.join(wo, i === 1 ? name : `${name} ${i}`); if (o === ordner) continue;
    if (leer(o) || fs.existsSync(pfad.join(o, UNFERTIG))) return { ordner: o, da: false };
    if (von && adresse(o) === von) return { ordner: o, da: true };
  }
}

// Kopiert, was in einem Ordner liegt, mehreres zugleich, und meldet nach jedem Eintrag, wie weit es ist.
async function kopiere(von, nach, melde, filter = () => true) {
  const l = await fs.promises.readdir(von); let n = 0, fertig = 0, fehler = null;
  await fs.promises.mkdir(nach, { recursive: true });
  const los = async () => {
    while (n < l.length && !fehler) { const e = l[n++]; try { await fs.promises.cp(pfad.join(von, e), pfad.join(nach, e), { recursive: true, verbatimSymlinks: true, filter }); melde(Math.round(++fertig / l.length * 100)); } catch (f) { fehler = f; } }
  };
  await Promise.all(Array.from({ length: 8 }, los)); if (fehler) throw fehler;
}

// Räumt einen halben Umzug weg, den Vermerk zuletzt: Klemmt es dabei, gilt der Rest beim nächsten Mal weiter als unfertig.
// Git legt einiges schreibgeschützt hin. Unter Windows löscht das nur fs.promises.rm, fs.rmSync scheitert daran.
const weg = (p) => fs.promises.rm(p, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
async function raeume(ordner) {
  for (const e of await fs.promises.readdir(ordner).catch(() => [])) if (e !== UNFERTIG) await weg(pfad.join(ordner, e));
  await weg(ordner);
}

// Das Projekt nach ziel bringen. Der alte Ordner wird nur gelesen und bleibt, wie er ist.
// Mit Git kommt der zuletzt gespeicherte Stand des offenen Zweigs mit, dazu offene (Dateien, die in der Werkstatt
// geändert, aber noch nicht gespeichert sind) und die Bausteine für die Vorschau. Ohne Git kommt alles mit,
// nur keine Dateien mit Zugangsdaten.
async function zieheUm({ git, ziel, offene = [], melde = () => {} }) {
  const von = git.ordner, wo = pfad.dirname(ziel);
  fs.mkdirSync(wo, { recursive: true });
  const s = fs.statfsSync(wo), frei = s.bavail * s.bsize; if (frei < PLATZ) throw new Error(`Auf der Festplatte ist zu wenig Platz. Zum Umziehen sollten 1,5 GB frei sein, es sind noch ${(frei / 1e9).toFixed(1).replace('.', ',')} GB.`);
  try {
    await raeume(ziel); fs.mkdirSync(ziel); fs.writeFileSync(pfad.join(ziel, UNFERTIG), ''); melde({ teil: 'kopieren', prozent: 0 });
    if (await git.nimmMit(ziel, (prozent) => melde({ teil: 'kopieren', prozent }))) {
      for (const d of offene) { const a = pfad.join(von, d), b = pfad.join(ziel, d); if (fs.existsSync(a)) { fs.mkdirSync(pfad.dirname(b), { recursive: true }); fs.copyFileSync(a, b); } else fs.rmSync(b, { force: true }); }
      if (fs.existsSync(pfad.join(von, 'node_modules'))) await kopiere(pfad.join(von, 'node_modules'), pfad.join(ziel, 'node_modules'), (prozent) => melde({ teil: 'bausteine', prozent }));
    } else await kopiere(von, ziel, (prozent) => melde({ teil: 'kopieren', prozent }), (q) => { const r = pfad.relative(von, q); return /(^|[\\/])node_modules([\\/]|$)/.test(r) || !istGeheim(r); });
    await weg(pfad.join(ziel, UNFERTIG));
  } catch (e) {
    await raeume(ziel).catch(() => {}); // nichts Halbes liegen lassen, aber sagen, woran es wirklich lag
    throw VOLL.test(e.code) ? new Error('Die Festplatte ist voll. Mach etwas Platz, dann geht das Umziehen.') : e;
  }
}

module.exports = { PROJEKTE, darfSchreiben, gesperrt, ordnerName, neuesProjekt, freierOrt, zieheUm };
