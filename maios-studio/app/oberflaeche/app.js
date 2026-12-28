// Stil-Menü, „Meine Videos“ und Titelleiste. Das Menü verhält sich wie Marketing/cgi/stilmenue/index.html, nur macht hier
// der Hauptknopf das Video, statt einen Auftrag zu kopieren.

import { $, h, m, symbol, melde, versuche, fenster, komma, wann, stimmwahl, produktbild } from './bau.js';
import * as werkstatt from './werkstatt.js';
import { waehleProdukt } from './produktwahl.js';
import { passeAn } from './anpassen.js';
import * as helfer from './texthelfer.js';

const ARTEN = [['', 'Alle'], ['zeigen', 'Produkt zeigen'], ['mitmachen', 'Mitmachen'], ['geschichte', 'Geschichte'], ['shop', 'Shop und Marke']];
const MAX = 3;
const kannApp = await m.stile(), einst = await m.einstellungen.lies();
let produkte = await m.produkte(), filme = [];

const fuerApp = (s, neu) => ({ ...s, neu, hoechstens: kannApp.mehrere[s.id] || 1, kann: kannApp.kann.includes(s.id), sek: s.sek || kannApp.sek[s.id], bild: `${neu ? '' : '/menue'}/vorschau/${s.id}` });
const STILE = window.STILE.map((s) => fuerApp(s, false)), NEU = window.NEUE.map((s) => fuerApp(s, true));
const stil = (id) => STILE.find((s) => s.id === id) || NEU.find((s) => s.id === id);
let art = '', neu = false, stimme = einst.stimme || '', sprecher = einst.sprecher || 'frau', fuerAlle = null;
/** Die gewählten Stile: { stil, produkte: [ids], wunsch, folge }. Ohne eigenes Produkt gilt das für alle, sonst sucht die App eins aus. Was zuletzt gewählt wurde, gilt. */
let wahl = [];
const gewaehlt = (id) => wahl.find((a) => a.stil === id), produkt = (id) => produkte.find((p) => p.id === id);
const produkteVon = (a) => (a && a.produkte.length ? a.produkte : fuerAlle ? [fuerAlle] : []);

$('filter').append(...ARTEN.map(([wert, name]) => {
  const b = h('button', { 'aria-pressed': String(wert === art), onclick: () => { art = wert; for (const x of $('filter').children) x.setAttribute('aria-pressed', x === b); zeige(); } }, name);
  return b;
}));
for (const b of $('teile').children) b.onclick = () => { neu = !!b.dataset.neu; zeige(); };

// Clips laufen nur, solange sie zu sehen sind. Während ein Video entsteht, stehen sie still und der Rechner hat die Hände frei.
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, sichtbar = new Set();
const haelt = () => ruhig || !!document.querySelector('dialog[open]') || !!werkstatt.laufend() || document.hidden;
function clips() { for (const v of sichtbar) if (haelt()) v.pause(); else v.play().catch(() => {}); }
const sicht = new IntersectionObserver((liste) => {
  for (const e of liste) if (e.isIntersecting) sichtbar.add(e.target); else { sichtbar.delete(e.target); e.target.pause(); }
  clips();
}, { root: $('rolle'), threshold: .25 });
document.addEventListener('visibilitychange', clips);
/** Unter der Maus oder mit der Tastatur läuft ein Clip auch sonst. */
const beimZeigen = (k, v) => { const an = () => { v.play().catch(() => {}); }, aus = () => { if (haelt()) v.pause(); }; k.addEventListener('pointerenter', an); k.addEventListener('focus', an); k.addEventListener('pointerleave', aus); k.addEventListener('blur', aus); };

const gemacht = (s) => filme.some((f) => f.stil === s.id);
const info = (s) => [s.sek && `${s.sek} s`, s.ok && 'von dir abgenommen', s.hoechstens > 1 && 'mehrere Produkte', s.stimme && 'immer mit Stimme', gemacht(s) ? 'schon gemacht' : s.neu && 'noch nie gebaut'].filter(Boolean).join(' · ');
function baue(ul, liste) {
  ul.replaceChildren(...liste.map((s) => {
    const v = h('video', { src: `${s.bild}.mp4`, poster: `${s.bild}.jpg`, muted: true, loop: true, playsinline: true, preload: 'none', 'aria-hidden': 'true' });
    const k = h(`button.karte${s.kann ? '' : '.bald'}`, { 'data-id': s.id, 'aria-pressed': s.kann ? 'false' : null, 'aria-disabled': s.kann ? null : 'true', onclick: () => tippe(s.id) },
      h('span.bild', {}, v, h('span.plus', s.kann ? { 'aria-hidden': 'true' } : {}, s.kann ? [symbol('kreuz'), symbol('haken')] : 'kommt noch')), h('span.name', {}, s.name), h('span.satz', {}, s.text), h('span.info', {}, info(s)));
    sicht.observe(v);
    beimZeigen(k, v);
    return h('li', {}, k, s.kann && h('button.waehle', { 'data-id': s.id, onclick: () => waehleFuer(s.id) }));
  }));
}
baue($('fertig'), STILE);
/** Knopf mit Bild und Name der Produkte, oder dem Hinweis, was sonst passiert. */
const zeigeProdukte = (knopf, ids, sonst) => knopf.replaceChildren(...(ids.length ? [...ids.slice(0, 5).map((id) => produktbild(id)), h('span', {}, ids.map((id) => produkt(id).wort).join(', '))] : [symbol('kreuz', 16), h('span', {}, sonst)]));

/** Stil auf die Liste nehmen; false, wenn dort schon drei stehen. */
function nimm(id) {
  if (gewaehlt(id)) return true;
  if (wahl.length === MAX) { hinweis = 'Höchstens drei auf einmal. Tippe zuerst einen gewählten Stil wieder ab.'; zeige(); return false; }
  wahl.push({ stil: id, produkte: [], wunsch: {}, folge: null });
  return true;
}
function tippe(id) {
  if (!stil(id).kann) { melde('Diesen Stil gibt es in der App noch nicht. Er kommt mit einer der nächsten Fassungen.'); return; }
  if (gewaehlt(id)) wahl = wahl.filter((a) => a.stil !== id); else if (!nimm(id)) return;
  zeige();
}
let hinweis = '';
/** Produktfenster; ändert sich das Produkt, gelten Texte und Fassung vom alten nicht mehr. */
const oeffneProdukte = versuche(async (a) => {
  const s = stil(a.stil), ids = await waehleProdukt({ fuer: `„${s.name}“`, produkte, gewaehlt: produkteVon(a), hoechstens: s.hoechstens });
  clips();
  if (!ids || String(ids) === String(a.produkte)) return;
  Object.assign(a, { produkte: ids, wunsch: fuerNeues(a.wunsch), folge: null });
});
const fuerNeues = ({ texte: _t, produktfarbe: _p, ...rest }) => rest;
async function waehleFuer(id) {
  const neuer = !gewaehlt(id);
  if (!nimm(id)) return;
  const a = gewaehlt(id), vorher = a.produkte;
  await oeffneProdukte(a);
  if (neuer && a.produkte === vorher && !fuerAlle) wahl = wahl.filter((x) => x !== a);   // abgebrochen
  zeige();
}
$('produkt').onclick = versuche(async () => {
  const ids = await waehleProdukt({ fuer: 'alle Stile', produkte, gewaehlt: fuerAlle ? [fuerAlle] : [] });
  clips();
  if (!ids) return;
  for (const a of wahl) if (String(produkteVon(a)) !== String(ids)) Object.assign(a, { wunsch: fuerNeues(a.wunsch), folge: null });
  fuerAlle = ids[0] || null;
  for (const a of wahl) a.produkte = [];
  zeige();
});

// Gegen Eintönigkeit: jede Woche der nächste neue Stil als Vorschlag, „Überrasch mich“ würfelt unter den übrigen. Schon gemachte kommen zuletzt wieder.
const passende = () => { const da = (l) => l.filter((s) => s.kann), n = da(NEU), alle = n.length > 2 ? n : [...n, ...da(STILE)], frisch = alle.filter((s) => !gemacht(s)); return frisch.length > 2 ? frisch : alle; };
let tipp, gesehen = [];
function schlageVor(s, was) {
  tipp = s;
  gesehen.push(s.id);
  $('tipp-was').textContent = was; $('tipp-name').textContent = s.name; $('tipp-text').textContent = s.text;
  $('tipp-clip').poster = `${s.bild}.jpg`; $('tipp-clip').src = `${s.bild}.mp4`;
  clips();
}
function dieseWoche() {
  const da = passende(), woche = Math.floor((Date.now() - Date.parse('2026-12-21')) / 6048e5), s = da[Math.max(0, woche) % da.length];
  schlageVor(s, s.neu ? 'Neu diese Woche' : 'Vorschlag der Woche');
}
$('nehmen').onclick = () => tippe(tipp.id);
$('ueberraschen').onclick = () => {
  let rest = passende().filter((s) => !gesehen.includes(s.id));
  if (!rest.length) { gesehen = []; rest = passende().filter((s) => s !== tipp); }
  schlageVor(rest[Math.floor(Math.random() * rest.length)], 'Wie wäre es damit?');
  zeige();
};

// Stimme: gilt für alle gewählten Videos. Hörprobe: alle Stimmen sprechen denselben Satz; hört auf, sobald die Wahl sich ändert.
const ton = new Audio(), probe = (an) => $('probe').replaceChildren(symbol(an ? 'halt' : 'ton')), still = () => { ton.pause(); probe(false); };
ton.onended = still;
const waehler = stimmwahl({ id: 'stimme', onchange: () => { still(); setzeStimme(waehler.value); } });
$('probe').before(waehler);
function setzeStimme(wert) {
  stimme = wert;
  if (wert) sprecher = wert;
  m.einstellungen.setze({ stimme, sprecher });
  zeige();
}
$('probe').onclick = () => {
  if (!ton.paused) { still(); return; }
  ton.src = `/stimme/${stimme || sprecher}.m4a`;
  ton.play().then(() => probe(true), () => melde('Die Hörprobe lässt sich nicht abspielen.'));
};

/** Ist kein Produkt gewählt, sucht die App eins aus, das lange nicht dran war. Stile mit mehreren Produkten suchen selbst. */
function sucheProdukt(s, vergeben) {
  if (s.hoechstens > 1) return [];
  const zuletzt = (p) => { const i = filme.findIndex((f) => f.produkte.includes(p.id)); return i < 0 ? 1e3 : i; };
  const da = produkte.filter((p) => !p.fehlt && !vergeben.includes(p.id)).map((p) => [zuletzt(p) + Math.random() * 8, p.id]).sort((a, b) => b[0] - a[0]);
  return da.length ? [da[0][1]] : [];
}
/** Fassungen vergibt die Werkstatt; steht dasselbe Produkt zweimal auf der Liste, bekommt das zweite Video hier die nächste Nummer. */
function freieFassung(folge, a) {
  const id = produkteVon(a)[0], belegt = wahl.filter((x) => x !== a && x.folge && id && produkteVon(x)[0] === id).map((x) => x.folge.produkt);
  while (belegt.includes(folge.produkt)) folge = { ...folge, produkt: folge.produkt + 1 };
  return folge;
}
/** Was die Werkstatt braucht, aus einem Eintrag { stil, produkte, wunsch, folge }. */
const auftrag = (a, spricht) => {
  const s = stil(a.stil);
  return { stil: s.id, stilName: s.name, produkte: a.produkte, name: a.produkte.length === 1 && s.hoechstens === 1 ? produkt(a.produkte[0]).name : s.name, wunsch: a.wunsch, folge: a.folge, stimme: spricht || (s.stimme ? sprecher : null) };
};
/** Spätestens jetzt steht das Produkt fest. */
const legeFest = (a) => { a.produkte = produkteVon(a); if (!a.produkte.length) a.produkte = sucheProdukt(stil(a.stil), wahl.flatMap(produkteVon)); return a; };
async function mache(liste) {
  still();
  const ids = await werkstatt.neu(liste.map(legeFest).map((a) => auftrag(a, stimme)));
  wahl = wahl.filter((a) => !liste.includes(a));
  zeige();
  werkstatt.zeigeArbeit(ids);
}
$('machen').onclick = versuche(() => mache(wahl));

/** Fenster „Anpassen“; e = { stil, produkte, wunsch, folge } wird fortgeschrieben. Liefert true, wenn das Video jetzt gemacht werden soll. */
async function oeffneAnpassen(e, spricht, mehr) {
  const s = stil(e.stil), a = Object.assign(e, { stilName: s.name, bild: s.bild, stimme: spricht || (s.stimme ? sprecher : '') });
  still();
  const waehle = async () => { const ids = await waehleProdukt({ fuer: `„${s.name}“`, produkte, gewaehlt: a.produkte, hoechstens: s.hoechstens }); if (ids) a.produkte = ids.length ? ids : sucheProdukt(s, a.produkte); };
  const los = await passeAn(a, { kann: kannApp, produkte, waehle, ...mehr });
  clips();
  return los;
}
/** Für einen Stil auf der Liste. */
async function passeEintragAn(a) {
  const vorher = stimme, los = await oeffneAnpassen(legeFest(a), stimme, { frei: freieFassung });
  if (a.stimme !== vorher && !(stil(a.stil).stimme && a.stimme === sprecher)) setzeStimme(a.stimme);
  if (los) await mache([a]); else zeige();
}
/** Für ein fertiges Video: dieselbe Fassung, nur mit dem, was man umstellt. */
async function aendere(film) {
  const s = stil(film.stil), ids = film.wahl || (s.hoechstens > 1 ? [] : film.produkte);
  if (ids.some((id) => !produkt(id) || produkt(id).fehlt)) throw new Error('Das Produkt gibt es gerade nicht zu kaufen.');
  const a = { stil: s.id, produkte: ids, wunsch: film.wunsch || {}, folge: film.folge || null, fertig: !!film.folge };
  if (await oeffneAnpassen(a, film.stimme, { knopf: 'Neues Video machen' })) werkstatt.zeigeArbeit(await werkstatt.neu([auftrag(a, a.stimme)]));
}

function zeige() {
  const da = (s) => !art || s.art === art;
  if (neu && !$('neue').children.length) baue($('neue'), NEU);
  $('fertig').hidden = neu;
  $('neue').hidden = !neu;
  for (const k of document.querySelectorAll('#menue .karte')) {
    const id = k.dataset.id, a = gewaehlt(id);
    k.parentElement.hidden = !da(stil(id));
    if (k.hasAttribute('aria-pressed')) k.setAttribute('aria-pressed', !!a);
    k.querySelector('.info').textContent = info(stil(id));
    if (k.nextElementSibling) zeigeProdukte(k.nextElementSibling, produkteVon(a), 'Produkt wählen');
  }
  for (const b of $('teile').children) {
    b.setAttribute('aria-pressed', !!b.dataset.neu === neu);
    b.lastElementChild.textContent = (b.dataset.neu ? NEU : STILE).filter(da).length;
  }
  $('nehmen').setAttribute('aria-pressed', !!gewaehlt(tipp.id));
  $('nehmen').textContent = gewaehlt(tipp.id) ? 'Ausgewählt' : 'Diesen nehmen';
  zeigeProdukte($('produkt'), fuerAlle ? [fuerAlle] : [], 'Noch offen');
  if (fuerAlle) $('produkt').lastChild.textContent = produkt(fuerAlle).name;
  const n = (neu ? NEU : STILE).filter(da).length;
  $('anzahl').textContent = `${n} ${neu ? (n === 1 ? 'neuer Stil' : 'neue Stile') : (n === 1 ? 'fertiger Stil' : 'fertige Stile')}`;
  $('leiste').hidden = !wahl.length;
  if (!wahl.length) { still(); hinweis = ''; return; }
  $('gewaehlt').replaceChildren(...wahl.map((a) => {
    const s = stil(a.stil), was = h('button.waehle', { onclick: async () => { await oeffneProdukte(a); zeige(); } }), mini = h('span.mini');
    mini.style.backgroundImage = `url("${s.bild}.jpg")`;
    zeigeProdukte(was, produkteVon(a), 'App sucht aus');
    return h('li', { 'data-id': s.id }, h('div.zettel', {}, mini, h('b', {}, s.name), h('button.weg', { 'aria-label': `${s.name} abwählen`, onclick: () => tippe(s.id) }, symbol('zu', 14)),
      h('div', {}, was, h('button.anpassen', { onclick: versuche(() => passeEintragAn(a)) }, Object.keys(a.wunsch).length || a.folge ? 'Angepasst' : 'Anpassen'))));
  }));
  const immer = wahl.map((a) => stil(a.stil)).filter((s) => s.stimme);
  waehler.value = stimme;
  $('probe').hidden = !stimme && !immer.length;
  $('hinweis').textContent = hinweis || (!stimme && immer.length ? `„${immer[0].name}“ gibt es nur mit Stimme.` : '');
  $('hinweis').hidden = !$('hinweis').textContent;
  hinweis = '';
  $('machen').textContent = wahl.length > 1 ? `${wahl.length} Videos machen` : 'Video machen';
}

// Meine Videos
function maleSammlung() {
  $('wieviele').textContent = filme.length || '';
  $('leer').hidden = filme.length > 0;
  $('sammlung').replaceChildren(...filme.map((e) => {
    const v = h('video', { muted: true, loop: true, playsinline: true, preload: 'none', 'aria-hidden': 'true', hidden: true });
    return h('li', {}, h('button.karte', { onclick: () => werkstatt.zeigeFilm(e.id),
      onpointerenter: () => { if (!v.src) v.src = `/datei/${e.id}`; v.play().then(() => { v.hidden = false; }).catch(() => {}); }, onpointerleave: () => { v.pause(); v.hidden = true; } },
    h('span.bild', {}, h('img', { src: `/plakat/${e.plakat}`, alt: '', loading: 'lazy' }), v), h('span.name', {}, e.name), h('span.satz', {}, e.stilName),
    h('span.info', {}, [`${komma(e.dauer)} s`, e.stimme && 'mit Stimme', wann(e.erstellt)].filter(Boolean).join(' · '))));
  }));
}
$('ordner').onclick = versuche(() => m.ordner.oeffne());

let platz = 0;
function geheZu(ort) {
  const videos = ort === 'videos';
  if (videos && !$('menue').hidden) platz = $('rolle').scrollTop;
  $('menue').hidden = videos;
  $('videos').hidden = !videos;
  for (const b of document.querySelectorAll('#kopf nav button')) if (b.dataset.ort === ort) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
  $('rolle').scrollTop = videos ? 0 : platz;
}
for (const b of document.querySelectorAll('#kopf nav button')) b.onclick = () => geheZu(b.dataset.ort);
for (const b of document.querySelectorAll('[data-seite]')) b.onclick = versuche(() => m.seite(b.dataset.seite));

$('einstellen').onclick = versuche(async () => {
  const i = await m.info(), pfad = h('p.pfad', {}, i.ordner);
  const texthelfer = h('div', { hidden: !helfer.bereit() }, h('p', {}, 'Er schreibt neue Texte nach deinem Wunsch, auf deinem Computer und ohne Internet. Dahinter steckt Gemma 4 von Google. Lies jeden Satz, bevor du das Video machst: Er kann sich irren.'),
    h('div.gruppe', {}, h('button', { onclick: versuche(() => m.texthelfer.loesche()) }, `Entfernen und ${helfer.groesse()} frei machen`)));
  fenster('Einstellungen',
    h('section', {}, h('h3', {}, 'Ordner für deine Videos'), pfad, h('div.gruppe', {}, h('button', { onclick: versuche(() => m.ordner.oeffne()) }, 'Ordner öffnen'), h('button', { onclick: versuche(async () => { pfad.textContent = await m.ordner.waehle(); }) }, 'Anderen wählen'))),
    h('section', {}, h('h3', {}, 'Stimme'), h('p', {}, 'Die Stimmen rechnet dein Computer selbst, ohne Internet und ohne Grenze. Sie kommen aus Supertonic 3 von Supertone. Du darfst sie für deine Videos nehmen, aber niemanden damit täuschen oder nachahmen. Beim Hochladen gehört „KI-generierter Inhalt“ eingeschaltet.')),
    h('section', {}, h('h3', {}, 'Texthelfer'), helfer.kasten(() => { texthelfer.hidden = !helfer.bereit(); }), texthelfer),
    h('section', {}, h('h3', {}, 'Woraus die App besteht'), h('p', {}, 'Bilder sind deine echten Produktfotos, Musik und Geräusche sind eigene Aufnahmen. Alle Lizenzen stehen in der Datei LIZENZEN.txt im Programmordner.'), h('p.pfad', {}, `Maios Studio ${i.version}`)));
});

/** Leiste oben: woran gerade gearbeitet wird. */
function maleArbeit() {
  const a = werkstatt.laufend(), knopf = $('arbeit'), alle = [...werkstatt.auftraege.values()].filter((x) => x.stand === 'laeuft' || x.stand === 'wartet');
  knopf.hidden = !a || werkstatt.offen();
  if (!a) return;
  knopf.querySelector('.was').textContent = alle.length > 1 ? `${a.stilName} und ${alle.length - 1} weitere` : a.stilName;
  knopf.querySelector('i').style.transform = `scaleX(${a.anteil})`;
  knopf.querySelector('.mono').textContent = `${Math.floor(a.anteil * 100)} %`;
  knopf.onclick = () => werkstatt.zeigeArbeit(alle.map((x) => x.id));
}

m.bei('produkte', (l) => {
  produkte = l;
  // Was es nicht mehr zu kaufen gibt, fliegt aus der Auswahl
  const da = (id) => produkt(id) && !produkt(id).fehlt;
  if (fuerAlle && !da(fuerAlle)) fuerAlle = null;
  for (const a of wahl) if (!a.produkte.every(da)) Object.assign(a, { produkte: a.produkte.filter(da), folge: null });
  zeige();
});
// Dateien, die auf das Fenster fallen, soll die Seite nicht öffnen
for (const n of ['dragover', 'drop']) addEventListener(n, (e) => e.preventDefault());
addEventListener('unhandledrejection', (e) => melde(e.reason.message || String(e.reason)));

dieseWoche();
sicht.observe($('tipp-clip'));
zeige();
geheZu('menue');
let hielt = haelt();
await werkstatt.richteEin((neueFilme) => {
  if (neueFilme) { filme = neueFilme; maleSammlung(); if (gemacht(tipp)) dieseWoche(); zeige(); }
  maleArbeit();
  if (hielt !== haelt()) { hielt = haelt(); clips(); }
}, aendere, (id) => stil(id).bild);
document.body.dataset.bereit = '1';
