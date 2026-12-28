// Das große Fenster: zeigt, wie ein Video entsteht, und danach das fertige Video mit allem, was TikTok braucht.

import { $, h, m, symbol, melde, versuche, frage, komma } from './bau.js';

const SCHRITTE = [['plan', 'Geschichte und Texte'], ['stimme', 'Stimme sprechen'], ['bilder', 'Bilder zeichnen'], ['ton', 'Musik und Geräusche'], ['pruefung', 'Prüfung für TikTok']];
/** Alle Aufträge dieser Sitzung, neueste zuletzt, und die fertigen Videos. */
export const auftraege = new Map();
let filme = [], gruppe = [], gezeigt = null, beiAenderung = () => {}, aendere = () => {};

const blatt = h('dialog', { id: 'blatt', 'aria-label': 'Video', onclose: () => { document.body.append($('meldung')); blatt.replaceChildren(); gezeigt = null; beiAenderung(); }, onclick: (e) => { if (e.target === blatt) blatt.close(); } });
document.body.append(blatt);
export const offen = () => blatt.open;

const laeuft = (a) => a.stand === 'laeuft' || a.stand === 'wartet';
export const laufend = () => [...auftraege.values()].find((a) => a.stand === 'laeuft') || [...auftraege.values()].find((a) => a.stand === 'wartet');

function restzeit(a) {
  if (a.stand === 'wartet') return 'Wartet, bis das vorige Video fertig ist';
  if (!a.rest) return a.schritt === 'ton' || a.schritt === 'pruefung' ? 'Gleich fertig' : 'Das dauert ein paar Minuten';
  return a.rest < 45 ? 'Noch unter einer Minute' : a.rest < 100 ? 'Noch etwa eine Minute' : `Noch etwa ${Math.round(a.rest / 60)} Minuten`;
}

/** Fenster öffnen: mehrere Aufträge als Stapel, der erste wird gezeigt. */
export function zeigeArbeit(ids) {
  gruppe = ids;
  oeffne(ids.find((id) => auftraege.has(id) && laeuft(auftraege.get(id))) || ids[0]);
}
export function zeigeFilm(id) { gruppe = []; oeffne(id); }

function oeffne(id) {
  gezeigt = id;
  male();
  if (!blatt.open) blatt.showModal();
  beiAenderung();
}

const zu = () => h('button.zu', { 'aria-label': 'Schließen', onclick: () => blatt.close() }, symbol('zu'));

function stapel() {
  if (gruppe.length < 2) return null;
  return h('div.stapel', { role: 'group', 'aria-label': 'Deine Videos' }, gruppe.map((id) => {
    const a = auftraege.get(id), e = a.ergebnis && filme.find((f) => f.id === a.ergebnis), bild = h('span.mini');
    bild.style.backgroundImage = `url("${e ? `/plakat/${e.plakat}` : `${a.bild}.jpg`}")`;
    return h('button', { 'aria-pressed': String(id === gezeigt), 'data-id': id, onclick: () => oeffne(id) }, bild, h('span', {}, h('b', {}, a.stilName), h('span.mono', {}, kurz(a))));
  }));
}
const kurz = (a) => ({ wartet: 'wartet', laeuft: `${Math.floor(a.anteil * 100)} %`, fertig: 'fertig', fehler: 'nicht geklappt', abgebrochen: 'abgebrochen' })[a.stand];

function male() {
  const a = auftraege.get(gezeigt), e = filme.find((f) => f.id === (a ? a.ergebnis : gezeigt));
  if (e) maleFilm(e, a);
  else if (a) maleLauf(a);
  else blatt.close();
}

function maleLauf(a) {
  const ende = !laeuft(a), titel = a.stand === 'fehler' ? 'Das hat nicht geklappt' : a.stand === 'abgebrochen' ? 'Abgebrochen' : a.stilName;
  blatt.replaceChildren(...[
    h('div.film', {}, h('img.matt', { src: `${a.bild}.jpg`, alt: '' }), h('img', { id: 'live', alt: '', hidden: true })),
    h('div.daneben', {},
      h('div.kopfteil', {}, h('h2', {}, titel), h('p', {}, [a.name !== a.stilName && a.name, a.stimme ? 'mit Stimme' : 'ohne Stimme'].filter(Boolean).join(', '))),
      !ende && h('div.lauf', {}, h('span.balken', {}, h('i')), h('div.zahl', {}, h('span', { id: 'rest' }), h('span', { id: 'prozent' }))),
      !ende && h('ul.schritte', {}, SCHRITTE.filter(([k]) => k !== 'stimme' || a.stimme).map(([k, name]) => h('li', { 'data-schritt': k }, h('span'), name))),
      a.stand === 'fehler' && h('div.kasten.schlecht', { role: 'alert' }, a.fehler),
      !ende && h('p', { style: 'color:var(--text2)' }, 'Du kannst weiter stöbern oder etwas anderes machen. Den Stand siehst du oben in der Leiste.'),
      h('div.gruppe.unten', {}, ende ? h('button.haupt', { onclick: () => nochmal(a, a.wunsch, a.folge) }, 'Noch einmal versuchen') : h('button', { onclick: () => blatt.close() }, 'Weiter stöbern'),
        !ende && h('button', { onclick: versuche(() => m.brich(a.id)) }, 'Abbrechen'))),
    stapel(), zu()].filter(Boolean));
  if (!ende) stand(a);
}

/** Nur das ändern, was sich ändert, damit der Balken ruhig läuft. */
function stand(a) {
  const nr = SCHRITTE.findIndex(([k]) => k === a.schritt);
  blatt.querySelector('.lauf .balken i').style.transform = `scaleX(${a.anteil})`;
  $('rest').textContent = restzeit(a);
  $('prozent').textContent = `${Math.floor(a.anteil * 100)} %`;
  for (const li of blatt.querySelectorAll('.schritte li')) {
    const i = SCHRITTE.findIndex(([k]) => k === li.dataset.schritt), art = i < nr ? 'ab' : i === nr ? 'jetzt' : '';
    if (li.className !== art || !li.dataset.da) { li.className = art; li.dataset.da = '1'; li.firstChild.replaceChildren(art === 'ab' ? symbol('haken', 16) : h('span.punkt')); }
  }
  if (a.vorschau) { $('live').src = `data:image/jpeg;base64,${a.vorschau}`; $('live').hidden = false; }
}

const beitragstext = (e) => (e.beitrag ? e.beitrag.eigen || `${e.beitrag.text}\n\n${e.beitrag.tags.join(' ')}` : e.name);

function maleFilm(e, a) {
  const kopiere = (text) => versuche(async () => { await m.kopiere(text()); melde('Kopiert.'); });
  const text = h('textarea', { 'aria-label': 'Text für deinen Beitrag', onchange: versuche(() => { e.beitrag = { ...e.beitrag, eigen: text.value }; return m.sammlung.text(e.id, text.value); }) });
  text.value = beitragstext(e);
  const schlecht = (e.pruefung || []).filter((p) => !p.ok);
  const film = h('video', { src: `/datei/${e.id}`, poster: `/plakat/${e.plakat}`, controls: true, controlslist: 'nodownload noplaybackrate nofullscreen noremoteplayback', disablepictureinpicture: true, loop: true, playsinline: true });
  blatt.replaceChildren(...[
    h('div.film', {}, film),
    h('div.daneben', {},
      h('div.kopfteil', {}, h('h2', {}, e.name), h('p', {}, [e.stilName !== e.name && e.stilName, `${komma(e.dauer)} s`, e.stimme ? 'mit Stimme' : 'ohne Stimme'].filter(Boolean).join(', '))),
      schlecht.length > 0 && h('div.kasten.schlecht', {}, `Die Prüfung meldet: ${schlecht.map((p) => p.text).join('; ')}. Mach das Video am besten noch einmal.`),
      h('ol.weg', {},
        h('li', {}, h('div', {}, h('h3', {}, 'Text kopieren'), text, h('button', { onclick: kopiere(() => text.value) }, 'Text kopieren'))),
        h('li', {}, h('div', {}, h('h3', {}, 'Hochladen'), h('div.gruppe', {},
          h('button.haupt', { onclick: versuche(() => m.seite('tiktok')) }, 'TikTok Studio öffnen'),
          h('button.griff', { draggable: 'true', title: 'Mit der Maus greifen und in das Fenster von TikTok ziehen', ondragstart: (ev) => { ev.preventDefault(); m.sammlung.zieh(e.id); }, onclick: () => melde('Greif den Knopf mit der Maus und zieh ihn in das Fenster von TikTok.') }, 'Video hinüberziehen'),
          h('button', { onclick: versuche(() => m.sammlung.zeige(e.id)) }, 'Datei zeigen')))),
        e.beitrag && h('li', {}, h('div', {}, h('h3', {}, 'Als ersten Kommentar anpinnen'), h('p', { style: 'margin-bottom:8px;color:var(--text2)' }, e.beitrag.frage), h('button', { onclick: kopiere(() => e.beitrag.frage) }, 'Kommentar kopieren')))),
      e.stimme && h('div.kasten', {}, 'Es spricht eine Computerstimme. Schalte beim Hochladen unter „Mehr anzeigen“ den Punkt „KI-generierter Inhalt“ ein.'),
      e.ohneMusik && h('p', { style: 'font-size:14px;color:var(--text2)' }, 'Im Ordner „Ohne Musik“ liegt dieselbe Fassung ohne Musik, falls du bei TikTok einen Sound dazulegst.'),
      h('div.gruppe.unten', {}, h('button', { onclick: versuche(() => aendere(e)) }, 'Ändern'), h('button', { onclick: () => nochmal(e, ohneTexte(e.wunsch)) }, 'Noch einmal anders'), h('button', { onclick: versuche(() => loesche(e)) }, 'Löschen'))),
    a && stapel(), zu()].filter(Boolean));
  film.play().catch(() => {});
}

async function loesche(e) {
  if (!await frage('Video löschen?', `„${e.stilName}, ${e.name}“ kommt in den Papierkorb.`, 'Löschen')) return;
  await m.sammlung.loesche(e.id);
  blatt.close();
  await frische();
}

/** Für die nächste Fassung: Farbe, Musik und Tempo bleiben gewünscht, die Texte wechseln wieder. */
const ohneTexte = ({ texte: _t, ...rest } = {}) => rest;
/** Derselbe Stil mit demselben Produkt. Ohne folge nimmt die Werkstatt die nächste Fassung, die es noch nicht gab. */
const nochmal = versuche(async (x, wunsch, folge) => {
  zeigeArbeit(await neu([{ stil: x.stil, stilName: x.stilName, bild: x.bild, produkte: x.wahl || x.produkte, name: x.name, stimme: x.stimme, wunsch, folge }]));
});

const bilder = new Map();
/** Aufträge anlegen. bild = Vorschaubild des Stils, bis das erste eigene Bild da ist. */
export async function neu(liste) {
  for (const a of liste) if (a.bild) bilder.set(a.stil, a.bild);
  const da = await m.mache(liste.map(({ bild: _b, ...a }) => a));
  for (const a of da) if (!auftraege.has(a.id)) auftraege.set(a.id, { ...a, bild: bilder.get(a.stil) || a.stil });
  return da.map((a) => a.id);
}

export async function frische() {
  filme = await m.sammlung.liste();
  beiAenderung(filme);
  return filme;
}

/** tu(filme) läuft bei jeder Änderung, tuAendere(film) öffnet „Anpassen“ für ein fertiges Video. */
export async function richteEin(tu, tuAendere) {
  beiAenderung = tu;
  aendere = tuAendere;
  const nimm = async (a) => {
    const vorher = auftraege.get(a.id);
    auftraege.set(a.id, { ...a, bild: bilder.get(a.stil) || a.stil });
    if (a.stand === 'fertig') await frische(); else beiAenderung();
    if (!blatt.open) { if (a.stand === 'fertig') melde(`Fertig: ${a.stilName}, ${a.name}. Du findest es unter „Meine Videos“.`); if (a.stand === 'fehler') melde(`${a.stilName}: ${a.fehler}`); return; }
    const k = blatt.querySelector(`.stapel [data-id="${a.id}"] .mono`);
    if (k) k.textContent = kurz(a);
    if (a.id === gezeigt) { if (vorher && vorher.stand === a.stand && a.stand === 'laeuft') stand(a); else male(); return; }
    // Wer nur wartet, sieht von selbst das Video, an dem gerade gearbeitet wird
    const da = auftraege.get(gezeigt);
    if (a.stand === 'laeuft' && (!vorher || vorher.stand === 'wartet') && da && da.stand === 'wartet' && gruppe.includes(a.id)) oeffne(a.id);
  };
  m.bei('arbeit', nimm);
  for (const a of await m.arbeit()) await nimm(a);
  await frische();
}
