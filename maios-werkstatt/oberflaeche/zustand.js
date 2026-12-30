// Der ganze Zustand der Oberfläche und alles, was ihn ändert.
import { signal, computed, batch } from '@preact/signals';
import { rufe, beiEreignis, ort } from './bruecke.js';

export const stand = signal(null); // Antwort auf „stand“
export const einst = signal({}); // Einstellungen
export const projekt = signal(null);
export const git = signal({ da: false });
export const holt = signal(null); // der neueste Stand kommt gerade oder das Projekt zieht um: { teil, prozent }, ging nicht: { fehler }
export const auftraege = signal([]);
export const modelle = signal(null); // { anbieter, lokal, freeKey }
export const vorschau = signal(null);
export const seite = signal({ name: 'start' }); // start | auftrag | modelle | einstellungen
export const offen = signal(null); // der geöffnete Auftrag, wird an Ort und Stelle geändert
export const takt = signal(0); // zählt hoch, wenn sich im offenen Auftrag etwas geändert hat
export const meldungen = signal([]);
export const palette = signal(false);
export const ordnerwahl = signal(null); // Klappe oben links: 'liste' | 'neu'
export const leiste = signal(true);
export const bank = signal({ offen: false, reiter: 'vorschau', breite: 0 }); // rechte Seite
export const gewaehlt = signal(null); // in der Vorschau angetippte Stelle
export const waehlt = signal(false);
export const seitenPfad = signal('/'); // Seite in der Vorschau
export const seitenFehler = signal([]);
export const dateiAuf = signal(null); // { datei, zeile }
export const aenderungen = signal([]); // Unterschiede des offenen Auftrags
export const befehle = signal([]); // selbst eingetippte Befehle mit Ausgabe
export const entwurf = signal({ text: '', bilder: [], anhang: [], modell: null, karte: null, werte: {} });

// ── Meldungen am unteren Rand ────────────────────────────────────────────
let mNr = 0;
// Die Erweiterung in VS Code einbauen (nur in der App)
export async function bauInVscode() { const v = await tu('vscodeEinbauen'); if (v) { stand.value = { ...stand.value, vscode: v }; sag('Eingebaut. In VS Code findest du links das M von Maios.', 'ok'); } }

export function sag(text, art = 'info', knopf = null) {
  const id = ++mNr; meldungen.value = [...meldungen.value.slice(-2), { id, text, art, knopf }];
  setTimeout(() => { meldungen.value = meldungen.value.filter((m) => m.id !== id); }, knopf ? 20000 : art === 'fehler' ? 9000 : art === 'ok' ? 3500 : 5000);
}
export const wegMit = (id) => { meldungen.value = meldungen.value.filter((m) => m.id !== id); };
// Einen Befehl rufen; scheitert er, steht der Grund unten.
export async function tu(name, args) { try { return await rufe(name, args); } catch (e) { sag(e.message, 'fehler'); return undefined; } }

// ── Zeichnen höchstens einmal je Bild ────────────────────────────────────
let wartet = false;
export function neuZeichnen() { if (wartet) return; wartet = true; const f = () => { wartet = false; takt.value++; }; if (document.hidden) setTimeout(f, 200); else requestAnimationFrame(f); }

export const antwortVon = (a, id) => { for (let i = a.ansicht.length - 1; i >= 0; i--) if (a.ansicht[i].id === id) return a.ansicht[i]; return null; };

// ── Ereignisse ───────────────────────────────────────────────────────────
function vomAuftrag(e) {
  const a = offen.value; if (!a || a.id !== e.auftrag) return;
  if (e.art === 'runde') {
    a.titel = e.titel; a.laeuft = true; a.ansicht.push(e.nutzer, e.antwort); a.jetzt = { seit: Date.now(), art: 'fragt' }; neuZeichnen(); return;
  }
  if (e.art === 'absturz') { a.laeuft = false; sag(e.text, 'fehler'); neuZeichnen(); return; }
  const n = antwortVon(a, e.antwort); if (!n) return;
  const teil = (id) => n.teile.find((t) => t.id === id);
  switch (e.art) {
    case 'angefragt': a.jetzt = { ...a.jetzt, art: 'fragt', name: e.name, ort: e.ort, um: Date.now(), lesen: null, zeilen: 0 }; break;
    case 'warten': a.jetzt = { ...a.jetzt, art: 'wartet', grund: e.grund, bis: Date.now() + (e.ms || 0) }; break;
    case 'wechsel': a.jetzt = { ...a.jetzt, wechsel: { name: e.name, grund: e.grund } }; break;
    case 'modell': a.jetzt = { ...a.jetzt, art: 'schreibt', name: e.name, ort: e.ort }; if (!n.modelle.some((m) => m.key === e.key)) n.modelle.push({ key: e.key, name: e.name, ort: e.ort, anbieter: e.anbieterName }); break;
    case 'fortschritt': a.jetzt = e.was || e.gelesen < e.gesamt ? { ...a.jetzt, art: 'liest', lesen: { gelesen: e.gelesen, gesamt: e.gesamt, schon: e.schon, was: e.was } } : { ...a.jetzt, art: 'schreibt', lesen: null }; break;
    case 'entsteht': a.jetzt = { ...a.jetzt, art: 'schreibt', lesen: null, zeilen: e.zeilen }; break;
    case 'denken': a.jetzt = { ...a.jetzt, art: 'denkt', lesen: null }; break;
    case 'text': {
      const t = teil(e.id); if (t) { if (t.neu) t.text += e.stueck; else { t.text = e.stueck; t.neu = true; } } else n.teile.push({ typ: 'text', id: e.id, text: e.stueck, neu: true, ...(e.entwurf ? { entwurf: true } : {}) });
      a.jetzt = { ...a.jetzt, art: 'schreibt', lesen: null }; break;
    }
    case 'text_neu': { const t = teil(e.id); if (t) t.text = e.text; else n.teile.push({ typ: 'text', id: e.id, text: e.text, ergebnis: e.ergebnis }); break; }
    case 'text_weg': n.teile = n.teile.filter((t) => t.id !== e.id); break;
    case 'text_zwischen': { const t = teil(e.id); if (t) t.zwischen = true; break; }
    case 'schritt': { const i = n.teile.findIndex((t) => t.id === e.schritt.id), vor = e.vor ? n.teile.findIndex((t) => t.id === e.vor) : -1; if (i === -1) n.teile.splice(vor === -1 ? n.teile.length : vor, 0, e.schritt); else n.teile[i] = { ...n.teile[i], ...e.schritt }; a.jetzt = { ...a.jetzt, art: e.schritt.status === 'laeuft' ? 'arbeitet' : 'fragt', schritt: e.schritt.id, um: Date.now(), lesen: null }; break; }
    case 'ausgabe': { const s = n.teile.find((t) => t.id === (a.jetzt || {}).schritt); if (s) s.strom = ((s.strom || '') + e.text).slice(-6000); break; }
    case 'datei': ladeAenderungenBald(); break;
    case 'frage': a.fragen = [...(a.fragen || []), e.frage]; a.jetzt = { ...a.jetzt, art: 'frage' }; break;
    case 'frage_weg': a.fragen = (a.fragen || []).filter((f) => f.id !== e.id); a.jetzt = { ...a.jetzt, art: 'arbeitet' }; break;
    case 'hinweis': n.teile.push({ typ: 'hinweis', text: e.text }); break;
    case 'pruefung': n.teile.push({ typ: 'pruefung', funde: e.funde }); break;
    case 'ende': Object.assign(n, e.stand); a.laeuft = false; a.fragen = []; a.jetzt = null; ladeAenderungenBald(0); break;
    default: return;
  }
  neuZeichnen();
}

beiEreignis((e) => batch(() => {
  if (e.auftrag) return vomAuftrag(e);
  switch (e.art) {
    case 'auftraege': rufe('auftraege').then((l) => { auftraege.value = l; }); break;
    case 'modelle': ladeModelle(); break;
    case 'git': ladeGit(); break;
    case 'ort': projekt.value = e.projekt; break;
    case 'git_hole': if (holt.value && holt.value.teil) holt.value = { teil: e.teil, prozent: e.prozent }; break;
    case 'dateien': ladeAenderungenBald(); break;
    case 'projekt': projekt.value = e.projekt; stand.value = { ...stand.value, verloren: e.verloren, vorschlaege: e.vorschlaege }; git.value = { da: false }; einst.value = { ...einst.value, projekt: e.projekt && e.projekt.ordner, zuletzt: e.zuletzt }; vorschau.value = null; dateiAuf.value = null; seitenPfad.value = '/'; holt.value = null; geschaut = 0; schauNach(); break;
    case 'einstellung': einst.value = { ...einst.value, [e.name]: e.wert }; break;
    case 'vorschau': vorschau.value = e.stand; break;
    case 'lokal': if (offen.value && offen.value.laeuft && e.was === 'startet') { offen.value.jetzt = { ...offen.value.jetzt, art: 'laedt', name: e.name }; neuZeichnen(); } break;
    case 'meldung': sag(e.text, 'fehler'); break;
    case 'befehl_ausgabe': { const l = befehle.value.map((b) => (b.lauf === e.lauf ? { ...b, ausgabe: (b.ausgabe + e.text).slice(-200000) } : b)); befehle.value = l; break; }
    case 'zeige': zeige(e.ziel); break;
    case 'gewaehlt': waehleStelle(e.stelle); break;
    default:
  }
  return undefined;
}));

// ── Laden ────────────────────────────────────────────────────────────────
export async function starte() {
  const s = await rufe('stand');
  batch(() => {
    stand.value = s; einst.value = s.einstellungen; projekt.value = s.projekt; git.value = s.git; auftraege.value = s.auftraege; vorschau.value = s.vorschau;
    entwurf.value = { ...entwurf.value };
  });
  ladeModelle(); schauNach(); window.addEventListener('focus', schauNach);
}
// Ein Fehler beim Holen gilt nur so lange, bis sich im Ordner etwas getan hat.
const ordnerStand = (g) => JSON.stringify([g.zweig, g.letzter, g.dateien]);
const ladeGit = () => rufe('git').then((g) => batch(() => { if (holt.value && holt.value.fehler && ordnerStand(g) !== ordnerStand(git.value)) holt.value = null; git.value = g; })).catch(() => {});
// Beim Start, bei einem anderen Ordner und wenn man ins Fenster zurückkommt: Vielleicht hat VS Code
// inzwischen gespeichert, oder auf GitHub liegt etwas Neues.
let geschaut = 0;
function schauNach() { if (!projekt.value || Date.now() - geschaut < 5000) return; geschaut = Date.now(); ladeGit(); rufe('gitNeues').catch(() => {}); }
let laeuftM = false, nochmalM = false;
export async function ladeModelle(frisch = false) {
  if (laeuftM) { nochmalM = true; return; } laeuftM = true;
  try { const m = await rufe('modelle', { frisch }); batch(() => { modelle.value = m; if (m.einstellungen) einst.value = { ...einst.value, ...m.einstellungen }; }); } catch { /* beim nächsten Mal */ } finally { laeuftM = false; if (nochmalM) { nochmalM = false; ladeModelle(); } }
}
let aUhr = null;
function ladeAenderungenBald(ms = 250) { clearTimeout(aUhr); aUhr = setTimeout(ladeAenderungen, ms); }
export async function ladeAenderungen() {
  const a = offen.value; if (!a || a.karte) { aenderungen.value = []; return; }
  try { const l = await rufe('aenderungen', { id: a.id }); if (offen.value === a) aenderungen.value = l; } catch { /* Auftrag gelöscht */ }
}

// ── Handgriffe ───────────────────────────────────────────────────────────
export function setze(name, wert) { einst.value = { ...einst.value, [name]: wert }; return tu('einstellung', { name, wert }); }
export function geheZu(name) { batch(() => { seite.value = { name }; if (name === 'start') { offen.value = null; aenderungen.value = []; } }); if (name === 'modelle') ladeModelle(); }
export function neuerAuftrag(karte = null, werte = {}) { batch(() => { geheZu('start'); entwurf.value = { ...entwurf.value, karte, werte }; }); setTimeout(() => { const f = document.querySelector('[data-erstes]') || document.querySelector('.zettel textarea'); if (f) f.focus(); }, 30); }
export async function oeffneAuftrag(id) {
  const a = await tu('auftrag', { id }); if (!a) return;
  batch(() => { offen.value = a; seite.value = { name: 'auftrag', id }; if (a.laeuft) a.jetzt = { art: 'arbeitet', seit: Date.now() }; }); ladeAenderungen(); neuZeichnen();
}

// Schickt den Entwurf ab: als neuen Auftrag oder als Nachtrag zum offenen.
// Sobald jemand schreibt, darf sich das Modell auf dem Laptop schon bereit machen.
// Karten haben einen anderen Anfang, da hilft nur das Laden (nurLaden).
let vorbereitet = '', vorbereitetUm = 0;
export function bereiteVor(o0) {
  const o = { modus: einst.value.modus, quelle: einst.value.quelle, modell: entwurf.value.modell, ...o0 }, k = JSON.stringify(o);
  if (o.quelle === 'cloud' || (k === vorbereitet && Date.now() - vorbereitetUm < 120000)) return;
  vorbereitet = k; vorbereitetUm = Date.now(); rufe('vorbereiten', o).catch(() => {});
}
export async function schicke({ text, ...mehr }) {
  const e = entwurf.value, a = seite.value.name === 'auftrag' ? offen.value : null;
  const o = { text, bilder: e.bilder, anhang: e.anhang, modell: e.modell, stelle: gewaehlt.value, quelle: einst.value.quelle, modus: einst.value.modus, ...(a ? { auftrag: a.id } : {}), ...mehr };
  const r = await tu('sende', o); if (!r) return false;
  batch(() => { entwurf.value = { text: '', bilder: [], anhang: [], modell: e.modell, karte: null, werte: {} }; gewaehlt.value = null; seitenFehler.value = []; });
  if (!a) await oeffneAuftrag(r.id);
  return true;
}
// In der Vorschau angetippt: liegt dem nächsten Auftrag bei
export function waehleStelle(stelle) { batch(() => { if (!['start', 'auftrag'].includes(seite.value.name)) geheZu('start'); gewaehlt.value = stelle; }); setTimeout(() => { const t = document.querySelector('.zettel textarea'); if (t) t.focus(); }, 30); }
export function haltAn() { if (offen.value && offen.value.laeuft) tu('stopp', { id: offen.value.id }); }
export async function nimmZurueck(o) {
  const a = offen.value; if (!a) return; const f = await tu('zurueck', { id: a.id, ...o }); if (!f) { ladeAenderungen(); return; }
  if (!f.length) sag('Da war nichts mehr zurückzunehmen.'); await dateienNeu(a);
}
export async function stelleHer() {
  const a = offen.value, f = a && await tu('stelleHer', { id: a.id }); if (!f) return;
  if (!f.length) sag('Die Datei hat sich inzwischen geändert, das geht nicht mehr.'); await dateienNeu(a);
}
async function dateienNeu(a) { const x = await tu('auftrag', { id: a.id }); if (x) a.zurueck = x.zurueck; await ladeAenderungen(); neuZeichnen(); }

// Den neuesten Stand von GitHub in den Ordner holen. Wie weit es ist, steht in der Leiste NeuerStand.
export async function holeStand() {
  if (holt.value && holt.value.teil) return;
  if (!document.querySelector('.neuer-stand')) geheZu('start');
  holt.value = { teil: 'laden', prozent: 0 };
  try {
    const r = await rufe('gitHole'); await ladeGit(); holt.value = null;
    if (r.pakete) sag('Der neueste Stand ist da. Die Vorschau braucht dafür noch neue Bausteine.', 'ok', { name: 'Laden', tun: ladeBausteine });
    else sag(r.neu ? `Der neueste Stand ist da. ${r.dateien === 1 ? 'Eine Datei ist' : `${r.dateien.toLocaleString('de-DE')} Dateien sind`} neu oder geändert.` : 'Dein Ordner ist schon auf dem neuesten Stand.', 'ok');
  } catch (e) { await ladeGit(); holt.value = e.art === 'gesperrt' ? null : { fehler: e.message }; } // gesperrt: Dann steht dort der Umzug
}
// Aus einem Ordner, den Windows schützt, in einen freien umziehen. Danach geht es dort weiter, auch mit dem offenen Auftrag.
export async function zieheUm() {
  if (holt.value && holt.value.teil) return;
  const a = offen.value; meldungen.value = []; holt.value = { teil: 'kopieren', prozent: 0 };
  try {
    const r = await rufe('umziehen'); await rufe('projekt', { ordner: r.ordner }); if (a && offen.value === a) await oeffneAuftrag(a.id);
    holt.value = r.fehler ? { fehler: `Der neue Ordner ist fertig. Nur der neueste Stand fehlt noch: ${r.fehler}` } : null;
    if (r.pakete) sag('Fertig, hier kannst du alles ändern. Die Vorschau braucht noch neue Bausteine.', 'ok', { name: 'Laden', tun: ladeBausteine });
    else if (!r.fehler) sag(r.neu ? 'Fertig. Hier kannst du alles ändern, und der neueste Stand ist auch da.' : 'Fertig. Hier kannst du alles ändern.', 'ok');
  } catch (e) { holt.value = { fehler: e.message }; }
}
// Ein leerer Ordner für etwas ganz Neues → true, wenn er offen ist
export async function neuesProjekt(name) {
  const r = await tu('neuesProjekt', { name }); if (!r || await tu('projekt', { ordner: r.ordner }) === undefined) return false;
  ordnerwahl.value = null; geheZu('start'); return true;
}
async function ladeBausteine() {
  if (ort === 'vscode') sag('Lädt die Bausteine. Das dauert ungefähr eine Minute.'); else zeigeBank('befehle');
  const r = await starteBefehl('npm install'); if (!r) return;
  if (r.code !== 0) { sag('Die Bausteine ließen sich nicht laden. Versuch es später noch einmal mit dem Befehl „npm install“.', 'fehler'); return; }
  sag('Die Bausteine sind da.', 'ok'); if (vorschau.value && vorschau.value.laeuft) tu('vorschauNeu');
}

// Ein selbst gewählter Befehl; was er ausgibt, steht in der Werkbank unter „Befehle“.
export async function starteBefehl(text) {
  if (!text.trim() || befehle.value.some((b) => b.laeuft)) return null;
  const lauf = `b${Date.now()}`; befehle.value = [...befehle.value.slice(-15), { lauf, text, ausgabe: '', laeuft: true, seit: Date.now() }];
  const r = await tu('befehl', { text, lauf });
  befehle.value = befehle.value.map((b) => (b.lauf === lauf ? { ...b, laeuft: false, code: r ? r.code : 1, ausgabe: r && r.gesperrt ? r.ausgabe : b.ausgabe, dauer: Date.now() - b.seit } : b)); return r;
}

export function zeigeBank(reiter, mehr = {}) { bank.value = { ...bank.value, offen: true, reiter, ...mehr }; }
// „marke.css:217“ in einer Antwort oder einem Schritt
export function oeffneDatei(datei, zeile = null) {
  if (ort === 'vscode') { tu('zeigeDatei', { datei, zeile }); return; }
  batch(() => { dateiAuf.value = { datei, zeile, um: Date.now() }; zeigeBank('dateien'); });
}
export function zeigeAenderung(datei) {
  if (ort === 'vscode') { tu('zeigeUnterschied', { id: offen.value && offen.value.id, datei }); return; }
  zeigeBank('aenderungen', { datei, wo: 'auftrag', um: Date.now() });
}
export async function starteVorschau(pfad = null) {
  if (pfad) seitenPfad.value = pfad;
  if (ort === 'vscode') { tu('zeigeVorschau', { pfad: seitenPfad.value }); return; }
  zeigeBank('vorschau'); if (!vorschau.value || !vorschau.value.laeuft) { const s = await tu('vorschauStarte'); if (s) vorschau.value = s; }
}
function zeige(z) { if (!z) return; if (z.auftrag) oeffneAuftrag(z.auftrag); else if (z.karte) neuerAuftrag(z.karte, z.werte || {}); else if (z.seite) geheZu(z.seite); else if (z.anhang || z.text) { batch(() => { geheZu('start'); entwurf.value = { ...entwurf.value, text: z.text || entwurf.value.text, anhang: [...entwurf.value.anhang, ...(z.anhang || [])], karte: null }; }); setTimeout(() => { const f = document.querySelector('.zettel textarea'); if (f) f.focus(); }, 30); } }

// ── Abgeleitet ───────────────────────────────────────────────────────────
// Ist ein anderer Ordner offen als der Shop, gibt es nur die Karten, die dort etwas nützen.
export const imShop = computed(() => !projekt.value || projekt.value.istMaios);
export const karten = computed(() => stand.value.karten.filter((k) => imShop.value || !(k.nurMaios || (k.braucht === 'git' && !git.value.da))).map((k) => {
  const a = !imShop.value && k.anders; return a ? { ...k, titel: a.titel || k.titel, kurz: a.kurz || k.kurz, felder: k.felder.map((f) => (a[f.id] ? { ...f, platzhalter: a[f.id] } : f)) } : k;
}));
export const eigene = computed(() => (git.value.da ? git.value.dateien.filter((d) => d.eigen) : [])); // in der Werkstatt geändert, noch nicht gespeichert
export const cloudDa = computed(() => Boolean(modelle.value && modelle.value.anbieter.some((a) => a.ort === 'cloud' && a.verbunden && a.modelle.some((m) => !m.aus && !m.kostet))));
export const laptopDa = computed(() => Boolean(modelle.value && modelle.value.anbieter.some((a) => a.ort === 'laptop' && a.verbunden && a.modelle.some((m) => !m.aus))));
export const bereit = computed(() => { const q = einst.value.quelle; return q === 'cloud' ? cloudDa.value : q === 'laptop' ? laptopDa.value : cloudDa.value || laptopDa.value; });
