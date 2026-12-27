// Stil-Menü, „Meine Videos“ und Titelleiste. Das Menü verhält sich wie Marketing/cgi/stilmenue/index.html, nur macht hier
// der Hauptknopf das Video, statt einen Auftrag zu kopieren.

import { $, h, m, symbol, melde, versuche, fenster, komma, wann } from './bau.js';
import * as werkstatt from './werkstatt.js';

const ARTEN = [['', 'Alle'], ['zeigen', 'Produkt zeigen'], ['mitmachen', 'Mitmachen'], ['geschichte', 'Geschichte'], ['shop', 'Shop und Marke']];
const MAX = 3;
const kannApp = await m.stile(), einst = await m.einstellungen.lies();
let produkte = await m.produkte(), filme = [];

const fuerApp = (s, neu) => ({ ...s, neu, passt: kannApp.passt[s.id] || s.passt, nur: kannApp.nur[s.id], kann: kannApp.kann.includes(s.id), sek: s.sek || kannApp.sek[s.id], bild: `${neu ? '' : '/menue'}/vorschau/${s.id}` });
const STILE = window.STILE.map((s) => fuerApp(s, false)), NEU = window.NEUE.map((s) => fuerApp(s, true));
const stil = (id) => STILE.find((s) => s.id === id) || NEU.find((s) => s.id === id);
let art = '', wahl = [], stimme = einst.stimme || '', neu = false;
if (einst.sprecher) $('sprecher').value = einst.sprecher;

const produkt = () => produkte.find((p) => p.id === Number($('produkt').value));
/** Stile mit mehreren Produkten nehmen das gewählte mit hinein; nur die Marken-Videos kommen ohne aus. */
const passt = (s, p) => !p || s.passt === 'alle' || (s.passt === 'mehrere' && (!s.nur || s.nur.includes(p.id))) || (Array.isArray(s.passt) && s.passt.includes(p.id));
const offen = (s) => (s.passt === 'mehrere' ? 'mehrere Produkte' : s.passt === 'marke' ? 'ohne einzelnes Produkt' : '');

function fuelleProdukte() {
  const vorher = $('produkt').value;
  $('produkt').replaceChildren(new Option('Noch offen', ''), ...produkte.map((p) => { const o = new Option(p.fehlt ? `${p.name} (noch nicht im Shop)` : p.name, p.id); o.disabled = p.fehlt; return o; }));
  $('produkt').value = produkte.some((p) => String(p.id) === vorher && !p.fehlt) ? vorher : '';
}
fuelleProdukte();
$('filter').append(...ARTEN.map(([wert, name]) => {
  const b = h('button', { 'aria-pressed': String(wert === art), onclick: () => { art = wert; for (const x of $('filter').children) x.setAttribute('aria-pressed', x === b); zeige(); } }, name);
  return b;
}));
for (const b of $('teile').children) b.onclick = () => { neu = !!b.dataset.neu; zeige(); };

// Clips laufen nur, solange sie zu sehen sind. Während ein Video entsteht, stehen sie still und der Rechner hat die Hände frei.
const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches, sichtbar = new Set();
const haelt = () => ruhig || werkstatt.offen() || !!werkstatt.laufend() || document.hidden;
function clips() { for (const v of sichtbar) if (haelt()) v.pause(); else v.play().catch(() => {}); }
const sicht = new IntersectionObserver((liste) => {
  for (const e of liste) if (e.isIntersecting) sichtbar.add(e.target); else { sichtbar.delete(e.target); e.target.pause(); }
  clips();
}, { root: $('rolle'), threshold: .25 });
document.addEventListener('visibilitychange', clips);
/** Unter der Maus oder mit der Tastatur läuft ein Clip auch sonst. */
const beimZeigen = (k, v) => { const an = () => { v.play().catch(() => {}); }, aus = () => { if (haelt()) v.pause(); }; k.addEventListener('pointerenter', an); k.addEventListener('focus', an); k.addEventListener('pointerleave', aus); k.addEventListener('blur', aus); };

const gemacht = (s) => filme.some((f) => f.stil === s.id);
const info = (s) => [s.sek && `${s.sek} s`, s.ok && 'von dir abgenommen', offen(s), s.stimme && 'immer mit Stimme', gemacht(s) ? 'schon gemacht' : s.neu && 'noch nie gebaut'].filter(Boolean).join(' · ');
function baue(ul, liste) {
  ul.replaceChildren(...liste.map((s) => {
    const v = h('video', { src: `${s.bild}.mp4`, poster: `${s.bild}.jpg`, muted: true, loop: true, playsinline: true, preload: 'none', 'aria-hidden': 'true' });
    const k = h(`button.karte${s.kann ? '' : '.bald'}`, { 'data-id': s.id, 'aria-pressed': s.kann ? 'false' : null, 'aria-disabled': s.kann ? null : 'true', onclick: () => tippe(s.id) },
      h('span.bild', {}, v, h('span.plus', s.kann ? { 'aria-hidden': 'true' } : {}, s.kann ? [symbol('kreuz'), symbol('haken')] : 'kommt noch')), h('span.name', {}, s.name), h('span.satz', {}, s.text), h('span.info', {}, info(s)));
    sicht.observe(v);
    beimZeigen(k, v);
    return h('li', {}, k);
  }));
}
baue($('fertig'), STILE);

function tippe(id) {
  if (!stil(id).kann) { melde('Diesen Stil gibt es in der App noch nicht. Er kommt mit einer der nächsten Fassungen.'); return; }
  if (wahl.includes(id)) wahl = wahl.filter((x) => x !== id);
  else if (wahl.length < MAX) wahl.push(id);
  else { $('hinweis').textContent = 'Höchstens drei. Tippe zuerst einen gewählten Stil wieder ab.'; return; }
  zeige();
}

// Gegen Eintönigkeit: jede Woche der nächste neue Stil als Vorschlag, „Überrasch mich“ würfelt unter den übrigen. Schon gemachte kommen zuletzt wieder.
const passende = () => { const da = (l) => l.filter((s) => s.kann && passt(s, produkt())), n = da(NEU), alle = n.length > 2 ? n : [...n, ...da(STILE)], frisch = alle.filter((s) => !gemacht(s)); return frisch.length > 2 ? frisch : alle; };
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
$('produkt').onchange = () => { if (!passt(tipp, produkt())) dieseWoche(); zeige(); };

// Hörprobe: alle Stimmen sprechen denselben Satz; hört auf, sobald die Wahl sich ändert.
const ton = new Audio();
const still = () => { ton.pause(); $('probe').textContent = 'Anhören'; };
ton.onended = still;
const merkeStimme = () => m.einstellungen.setze({ stimme, sprecher: $('sprecher').value });
for (const b of $('stimme').children) b.onclick = () => { still(); stimme = b.dataset.wert && $('sprecher').value; merkeStimme(); zeige(); };
$('sprecher').onchange = () => { still(); if (stimme) stimme = $('sprecher').value; merkeStimme(); zeige(); };
$('probe').onclick = () => {
  if (!ton.paused) { still(); return; }
  ton.src = `/stimme/${$('sprecher').value}.m4a`;
  ton.play().then(() => { $('probe').textContent = 'Stopp'; }, () => { $('hinweis').textContent = 'Die Hörprobe lässt sich nicht abspielen.'; });
};

/** Ist kein Produkt gewählt, sucht die App eins aus, das zum Stil passt und lange nicht dran war. */
function sucheProdukt(s, vergeben) {
  if (s.passt === 'mehrere' || s.passt === 'marke') return null;
  const zuletzt = (p) => { const i = filme.findIndex((f) => f.produkte.includes(p.id)); return i < 0 ? 1e3 : i; };
  const da = produkte.filter((p) => !p.fehlt && passt(s, p) && !vergeben.includes(p.id)).map((p) => [zuletzt(p) + Math.random() * 8, p]).sort((a, b) => b[0] - a[0]);
  return da.length ? da[0][1] : null;
}

$('machen').onclick = versuche(async () => {
  const vergeben = [], liste = wahl.map((id) => {
    const s = stil(id), p = s.passt === 'marke' ? null : produkt() || sucheProdukt(s, vergeben);
    if (p) vergeben.push(p.id);
    return { stil: id, stilName: s.name, bild: s.bild, produkte: p ? [p.id] : [], name: p ? p.name : s.name, stimme: stimme || (s.stimme ? $('sprecher').value : null) };
  });
  still();
  const ids = await werkstatt.neu(liste);
  wahl = [];
  zeige();
  werkstatt.zeigeArbeit(ids);
});

function zeige() {
  const p = produkt(), da = (s) => (!art || s.art === art) && passt(s, p);
  // Was nicht mehr zum Produkt passt, fliegt aus der Auswahl; der Zweck-Filter blendet nur aus.
  wahl = wahl.filter((id) => passt(stil(id), p));
  if (neu && !$('neue').children.length) baue($('neue'), NEU);
  $('fertig').hidden = neu;
  $('neue').hidden = !neu;
  for (const k of document.querySelectorAll('#menue .karte')) {
    k.parentElement.hidden = !da(stil(k.dataset.id));
    if (k.hasAttribute('aria-pressed')) k.setAttribute('aria-pressed', wahl.includes(k.dataset.id));
    k.querySelector('.info').textContent = info(stil(k.dataset.id));
  }
  for (const b of $('teile').children) {
    b.setAttribute('aria-pressed', !!b.dataset.neu === neu);
    b.lastElementChild.textContent = (b.dataset.neu ? NEU : STILE).filter(da).length;
  }
  $('nehmen').setAttribute('aria-pressed', wahl.includes(tipp.id));
  $('nehmen').textContent = wahl.includes(tipp.id) ? 'Ausgewählt' : 'Diesen nehmen';
  const n = (neu ? NEU : STILE).filter(da).length;
  $('anzahl').textContent = n === 0 ? 'Kein Stil passt zu dieser Auswahl.' : `${n} ${neu ? (n === 1 ? 'neuer Stil' : 'neue Stile') : (n === 1 ? 'fertiger Stil' : 'fertige Stile')}${p ? ` für ${p.name}` : ''}`;
  $('leiste').hidden = !wahl.length;
  if (!wahl.length) { still(); return; }
  const immer = wahl.map(stil).filter((s) => s.stimme);
  for (const b of $('stimme').children) b.setAttribute('aria-pressed', !!b.dataset.wert === !!stimme);
  $('wer').hidden = !stimme && !immer.length;
  $('hinweis').textContent = [p ? p.name : 'Noch kein Produkt gewählt, die App sucht dann eins aus.', !stimme && immer.length ? `„${immer[0].name}“ gibt es nur mit Stimme.` : ''].filter(Boolean).join(' ');
  $('gewaehlt').textContent = wahl.map((id) => stil(id).name).join(', ');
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
  fenster('Einstellungen',
    h('section', {}, h('h3', {}, 'Ordner für deine Videos'), pfad, h('div.gruppe', {}, h('button', { onclick: versuche(() => m.ordner.oeffne()) }, 'Ordner öffnen'), h('button', { onclick: versuche(async () => { pfad.textContent = await m.ordner.waehle(); }) }, 'Anderen wählen'))),
    h('section', {}, h('h3', {}, 'Stimme'), h('p', {}, 'Die Stimmen rechnet dein Computer selbst, ohne Internet und ohne Grenze. Sie kommen aus Supertonic 3 von Supertone. Du darfst sie für deine Videos nehmen, aber niemanden damit täuschen oder nachahmen. Beim Hochladen gehört „KI-generierter Inhalt“ eingeschaltet.')),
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

m.bei('produkte', (l) => { produkte = l; fuelleProdukte(); zeige(); });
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
});
document.body.dataset.bereit = '1';
