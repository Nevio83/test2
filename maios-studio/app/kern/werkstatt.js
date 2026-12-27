// Die Werkstatt arbeitet Aufträge der Reihe nach ab: startet je Video einen Meister, gibt seinen Stand weiter
// und legt das fertige Video in den Ordner des Nutzers.

const { spawn } = require('node:child_process');
const { StringDecoder } = require('node:string_decoder');
const fsp = require('node:fs/promises');
const path = require('node:path');
const ff = require('./ffmpeg.js');
const { neueId, verschiebe, weg } = require('./ablage.js');

const MEISTER = path.join(__dirname, 'meister.js');
/** Anteil am Ganzen, bei dem ein Schritt beginnt und endet. */
const SPANNE = { plan: [0, .02], stimme: [.02, .07], bilder: [.07, .93], ton: [.93, .985], pruefung: [.985, 1] };

/** Aus Fehlern des Systems Sätze machen, mit denen man etwas anfangen kann. */
function verstaendlich(f) {
  const t = `${f.code || ''} ${f.message || f}`;
  if (/ENOSPC|no space left/i.test(t)) return 'Auf der Festplatte ist kein Platz mehr. Mach etwas frei und versuch es noch einmal.';
  if (/EPERM|EACCES|EROFS/.test(t)) return 'Windows lässt die App hier nicht schreiben. Wähl oben rechts unter „Einstellungen“ einen anderen Ordner.';
  if (/EBUSY/.test(t)) return 'Eine Datei wird gerade von einem anderen Programm benutzt. Versuch es gleich noch einmal.';
  if (/ENOENT|ENOTDIR/.test(t)) return 'Eine Datei der App oder dein Ordner für die Videos ist nicht zu finden. Hilft ein neuer Versuch nicht, richte die App noch einmal ein.';
  if (/ENOMEM|out of memory|bad_alloc/i.test(t)) return 'Der Arbeitsspeicher reicht gerade nicht. Schließ andere Programme und versuch es noch einmal.';
  const s = String(f.message || f);
  // Eigene Meldungen sind ganze Sätze; alles andere kommt aus der Technik und bekommt einen davor
  return /^[A-ZÄÖÜ„].*[.!?]$/s.test(s) ? s : `Beim Rechnen ist etwas schiefgegangen. Versuch es noch einmal. Technisch hieß es: ${s.slice(0, 200)}`;
}

class Werkstatt {
  /** melde(auftrag) wird bei jeder Änderung gerufen; programm und meister tauscht nur der Test aus. */
  constructor({ ablage, shop, melde, umgebung = {}, programm = process.execPath, meister = MEISTER }) {
    Object.assign(this, { ablage, shop, melde, umgebung, programm, meister });
    this.auftraege = [];
    this.laeuft = null;
  }

  get offen() { return this.auftraege.filter((a) => a.stand === 'wartet' || a.stand === 'laeuft').length; }

  /** Neue Aufträge anstellen: [{ stil, stilName, produkte, name, stimme }] */
  mache(liste) {
    const neu = liste.map((a) => ({ stil: String(a.stil), stilName: String(a.stilName), produkte: (a.produkte || []).map(Number), name: String(a.name || a.stilName), stimme: a.stimme || null, id: neueId(), stand: 'wartet', schritt: null, anteil: 0 }));
    this.auftraege.push(...neu);
    for (const a of neu) this.melde(a);
    this.weiter();
    return neu;
  }

  brich(id) {
    const a = this.auftraege.find((x) => x.id === id);
    if (!a || !['wartet', 'laeuft'].includes(a.stand)) return;
    if (a.stand === 'laeuft') { a.halt = true; this.laeuft.stdin.end(); setTimeout(() => { if (a.stand === 'laeuft') this.laeuft.kill('SIGKILL'); }, 4000).unref(); return; }
    a.stand = 'abgebrochen';
    this.melde(a);
  }

  brichAlles() { for (const a of this.auftraege) this.brich(a.id); }

  async weiter() {
    if (this.laeuft) return;
    const a = this.auftraege.find((x) => x.stand === 'wartet');
    if (!a) return;
    a.stand = 'laeuft';
    a.beginn = Date.now();
    const ordner = this.ablage.zwischen(`auftrag-${a.id}`);
    try {
      a.ergebnis = await this.lege(a, await this.rechne(a, ordner));
      a.stand = 'fertig';
      a.anteil = 1;
    } catch (f) {
      if (!a.halt) console.error('Auftrag', a.stil, f.stapel || f);
      a.stand = a.halt ? 'abgebrochen' : 'fehler';
      a.fehler = a.halt ? null : verstaendlich(f);
    }
    this.laeuft = null;
    delete a.vorschau;
    await weg(ordner);
    this.melde(a);
    this.weiter();
  }

  /** Jedes Mal eine andere Fassung: Der Zähler je Stil und Produkt bestimmt Hook, Farben und Reihenfolge. */
  async saat(a) {
    const zaehler = this.ablage.lies().zaehler || {}, k = `${a.stil}:${a.produkte.join('+') || '-'}`;
    zaehler[k] = (zaehler[k] || 0) + 1;
    await this.ablage.schreib({ zaehler });
    return zaehler[k];
  }

  async rechne(a, ordner) {
    this.laeuft = { stdin: { end: () => {} }, kill: () => {} };    // auch in diesem Augenblick darf abgebrochen werden
    this.melde(a);
    await fsp.mkdir(ordner, { recursive: true });
    a.saat = await this.saat(a);
    const liste = path.join(ordner, 'products.json'), datei = path.join(ordner, 'auftrag.json');
    await fsp.writeFile(liste, JSON.stringify(this.shop.liste()));
    await fsp.writeFile(datei, JSON.stringify({ stil: a.stil, produkte: a.produkte, saat: a.saat, stimme: a.stimme || 'ohne', liste, grafik: !this.ablage.lies().ohneGrafik }));
    if (a.halt) throw new Error('abgebrochen');
    const k = this.laeuft = spawn(this.programm, [this.meister, datei], {
      stdio: ['pipe', 'pipe', 'pipe'], windowsHide: true, env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', MAIOS_FFMPEG: ff.pfad(), ...this.umgebung }
    });
    k.stdin.on('error', () => {});
    let rest = '', laerm = '', ergebnis = null, fehler = null;
    const text = new StringDecoder('utf8');
    k.stderr.on('data', (d) => { laerm = (laerm + d).slice(-4000); });
    k.stdout.on('data', (d) => {
      const zeilen = (rest + text.write(d)).split('\n');
      rest = zeilen.pop();
      for (const z of zeilen) {
        if (!z.startsWith('@@')) continue;
        const m = JSON.parse(z.slice(2));
        if (m.fertig) ergebnis = m.fertig;
        else if (m.fehler) fehler = Object.assign(new Error(m.fehler), { stapel: m.stapel });
        else this.stand(a, m);
      }
    });
    const code = await new Promise((ja, nein) => { k.on('error', nein); k.on('close', ja); });
    if (a.halt) throw new Error('abgebrochen');
    if (code === 0 && ergebnis) return ergebnis;
    throw fehler || new Error(`Das Video ist unerwartet stehen geblieben (${code}). ${laerm.trim().split('\n').slice(-1)[0].slice(0, 200)}`);
  }

  stand(a, m) {
    if (m.hinweis) { console.log(`${a.stil}: ${m.hinweis}`); return; }
    if (m.satz) a.satz = m.satz;
    if (m.vorschau) a.vorschau = m.vorschau;
    if (m.schritt) {
      if (m.schritt === 'bilder' && (a.schritt !== 'bilder' || !m.anteil)) a.bilderAb = Date.now();
      a.schritt = m.schritt;
      const [von, bis] = SPANNE[m.schritt], vorher = a.anteil;
      a.anteil = von + (bis - von) * (m.anteil || 0);
      if (m.schritt === 'stimme') a.anteil = Math.min(bis, Math.max(von, vorher + .008));
      // Restzeit erst nennen, wenn sie etwas taugt
      const vergangen = (Date.now() - a.bilderAb) / 1000;
      a.rest = m.schritt === 'bilder' && m.anteil > .04 && vergangen > 6 ? Math.round(vergangen / m.anteil * (1 - m.anteil) + 12) : null;
    }
    this.melde(a);
  }

  /** Fertige Dateien in den Ordner des Nutzers, dazu ein Eintrag in der Sammlung. */
  async lege(a, f) {
    if (f.grafik === false && !this.ablage.lies().ohneGrafik) await this.ablage.schreib({ ohneGrafik: true });
    const name = [...new Set([a.stilName, f.titel])].join(', '), datei = await this.ablage.neuerPfad(name, 'mp4');
    await verschiebe(f.film, datei);
    let ohneMusik = null;
    if (f.ohneMusik) {
      ohneMusik = await this.ablage.neuerPfad(`${path.parse(datei).name} ohne Musik`, 'mp4', 'Ohne Musik');
      await verschiebe(f.ohneMusik, ohneMusik);
    }
    const plakat = `${a.id}.jpg`;
    await verschiebe(f.plakat, path.join(this.ablage.daten, 'plakate', plakat));
    return this.ablage.merke({
      art: 'film', stil: a.stil, stilName: a.stilName, name: f.titel, produkte: f.produkte, saat: a.saat, wahl: a.produkte, stimme: f.stimme, dauer: f.dauer,
      datei, ohneMusik, plakat, beitrag: f.beitrag, pruefung: f.pruefung, sekunden: Math.round((Date.now() - a.beginn) / 1000)
    });
  }
}

module.exports = { Werkstatt, verstaendlich };
