// Die Werkstatt arbeitet Aufträge der Reihe nach ab: startet je Video einen Meister, gibt seinen Stand weiter
// und legt das fertige Video in den Ordner des Nutzers.

const { spawn } = require('node:child_process');
const { StringDecoder } = require('node:string_decoder');
const fsp = require('node:fs/promises');
const path = require('node:path');
const ff = require('./ffmpeg.js');
const { neueId, verschiebe, weg } = require('./ablage.js');
const { saeubere } = require('../stile/wunsch.js');

const MEISTER = path.join(__dirname, 'meister.js');
/** Anteil am Ganzen, bei dem ein Schritt beginnt und endet. */
const SPANNE = { plan: [0, .02], stimme: [.02, .07], bilder: [.07, .93], ton: [.93, .985], pruefung: [.985, 1] };

/** Aus Fehlern des Systems Sätze machen, mit denen man etwas anfangen kann. */
function verstaendlich(f) {
  if (f.klartext) return f.klartext;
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

/** Eine ausgesuchte Fassung, wie sie aus der Oberfläche kommt. */
const fassung = (f) => { const n = f && [f.stil, f.produkt].map(Number); return n && n.every((x) => Number.isInteger(x) && x > 0 && x < 1e6) ? { stil: n[0], produkt: n[1] } : null; };

class Werkstatt {
  /** melde(auftrag) wird bei jeder Änderung gerufen; programm und meister tauscht nur der Test aus. */
  constructor({ ablage, shop, melde, umgebung = {}, programm = process.execPath, meister = MEISTER }) {
    Object.assign(this, { ablage, shop, melde, umgebung, programm, meister });
    this.auftraege = [];
    this.laeuft = null;
  }

  get offen() { return this.auftraege.filter((a) => a.stand === 'wartet' || a.stand === 'laeuft').length; }

  /** Neue Aufträge anstellen: [{ stil, stilName, produkte, name, stimme, wunsch, folge }]; folge nur, wenn sich jemand schon eine Fassung ausgesucht hat. */
  async mache(liste) {
    const neu = liste.map((a) => ({
      stil: String(a.stil), stilName: String(a.stilName), produkte: (a.produkte || []).map(Number), name: String(a.name || a.stilName), stimme: a.stimme || null, wunsch: saeubere(a.wunsch), folge: fassung(a.folge),
      id: neueId(), stand: 'wartet', schritt: null, anteil: 0
    }));
    await this.zaehle(neu);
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

  /** Wie viele Videos es von diesem Stil („s:edel“) oder mit diesem Produkt („p:92“) schon gab. Bis Fassung 2.3 wurde nur beides zusammen gezählt („edel:92“). */
  bisher(k) {
    const zaehler = this.ablage.lies().zaehler || {}, [art, was] = k.split(':');
    return zaehler[k] ?? Object.entries(zaehler).reduce((n, [alt, zahl]) => { const [stil, ids] = alt.split(':'); return n + (stil.length > 1 && (art === 's' ? stil === was : ids.split('+').includes(was)) ? zahl : 0); }, 0);
  }

  /** Die nächste Fassung, die es noch nicht gab: { stil, produkt }, das wievielte Video dieses Stils und dieses Produkts es wird. */
  naechste(stil, produkte) {
    const n = this.bisher(`s:${stil}`) + 1;
    return { stil: n, produkt: produkte.length ? this.bisher(`p:${produkte[0]}`) + 1 : n };
  }

  /**
   * Nie zweimal dasselbe: Jeder Auftrag bekommt seine eigene Nummer je Stil und je Produkt, davon hängen Texte, Farben, Musik und Szenen ab
   * (stile/regie.js). Wer im Fenster „Anpassen“ schon eine Fassung ausgesucht hat, behält sie, die anderen bekommen die nächsten freien.
   */
  async zaehle(liste) {
    const belegt = new Set(), hoch = {};
    const merke = (k, n) => { belegt.add(`${k} ${n}`); hoch[k] = Math.max(hoch[k] ?? this.bisher(k), n); };
    const nimm = (k) => { let n = this.bisher(k) + 1; while (belegt.has(`${k} ${n}`)) n++; merke(k, n); return n; };
    const offen = liste.filter((a) => !a.folge), mit = (a) => a.produkte.length > 0;
    for (const a of liste.filter((x) => x.folge)) { merke(`s:${a.stil}`, a.folge.stil); if (mit(a)) merke(`p:${a.produkte[0]}`, a.folge.produkt); }
    for (const a of offen) { const stil = nimm(`s:${a.stil}`); a.folge = { stil, produkt: mit(a) ? nimm(`p:${a.produkte[0]}`) : stil }; }
    await this.ablage.schreib({ zaehler: { ...this.ablage.lies().zaehler, ...hoch } });
  }

  async rechne(a, ordner) {
    this.laeuft = { stdin: { end: () => {} }, kill: () => {} };    // auch in diesem Augenblick darf abgebrochen werden
    this.melde(a);
    await fsp.mkdir(ordner, { recursive: true });
    const liste = path.join(ordner, 'products.json'), datei = path.join(ordner, 'auftrag.json');
    await fsp.writeFile(liste, JSON.stringify(this.shop.liste()));
    await fsp.writeFile(datei, JSON.stringify({ stil: a.stil, produkte: a.produkte, folge: a.folge, wunsch: a.wunsch, stimme: a.stimme || 'ohne', liste, grafik: !this.ablage.lies().ohneGrafik }));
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
      art: 'film', stil: a.stil, stilName: a.stilName, name: f.titel, produkte: f.produkte, folge: a.folge, wunsch: a.wunsch, wahl: a.produkte, stimme: f.stimme, dauer: f.dauer,
      datei, ohneMusik, plakat, beitrag: f.beitrag, pruefung: f.pruefung, sekunden: Math.round((Date.now() - a.beginn) / 1000)
    });
  }
}

module.exports = { Werkstatt, verstaendlich, fassung };
