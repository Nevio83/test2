// Kleine Bausteine: Elemente bauen, Symbole, Meldungen, Rückfragen.

export const m = window.maios;
export const $ = (id) => document.getElementById(id);

/** h('button.haupt', { onclick }, 'Text', kind …) */
export function h(was, eigen = {}, ...kinder) {
  const [name, ...klassen] = was.split('.'), e = document.createElement(name);
  if (klassen.length) e.className = klassen.join(' ');
  if (name === 'button') e.type = 'button';
  for (const [k, v] of Object.entries(eigen)) {
    if (v === undefined || v === null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'muted') e.muted = v;                           // als Merkmal gesetzt bleibt es ohne Wirkung
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kinder.flat().filter((x) => x !== null && x !== undefined && x !== false));
  return e;
}

const PFADE = {
  haken: 'M3 10.5l5 5 9-11', kreuz: 'M10 3v14M3 10h14', zu: 'M4 4l12 12M16 4L4 16', griff: 'M7 4v.01M13 4v.01M7 10v.01M13 10v.01M7 16v.01M13 16v.01', achtung: 'M10 3l8 14H2zM10 8v4M10 14.5v.01', hinaus: 'M8 4H4v12h12v-4M11 4h5v5M16 4l-8 8'
};
export function symbol(name, groesse = 20) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  for (const [k, v] of Object.entries({ class: name, width: groesse, height: groesse, viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', 'stroke-width': name === 'griff' ? 3 : 2, 'stroke-linecap': name === 'griff' ? 'round' : 'butt', 'aria-hidden': 'true' })) s.setAttribute(k, v);
  p.setAttribute('d', PFADE[name]);
  s.append(p);
  return s;
}

let uhr;
export function melde(text) {
  $('meldung').textContent = text;
  $('meldung').classList.add('da');
  clearTimeout(uhr);
  uhr = setTimeout(() => $('meldung').classList.remove('da'), 2500 + text.length * 45);
  // Offene Fenster liegen über allem, die Meldung muss mit hinein
  (document.querySelector('dialog[open]') || document.body).append($('meldung'));
}
/** Führt etwas aus und sagt Bescheid, wenn es nicht klappt. */
export const versuche = (tu) => async (...werte) => { try { return await tu(...werte); } catch (f) { melde(f.message); return undefined; } };

/** Kleines Fenster; löst sich beim Schließen auf. */
export function fenster(titel, ...inhalt) {
  const d = h('dialog.klein', { 'aria-label': titel, onclose: () => { document.body.append($('meldung')); d.remove(); }, onclick: (e) => { if (e.target === d) d.close(); } },
    h('button.zu', { 'aria-label': 'Schließen', onclick: () => d.close() }, symbol('zu')), h('h2', {}, titel), ...inhalt);
  document.body.append(d);
  d.showModal();
  return d;
}

/** Rückfrage, liefert true bei Ja. */
export const frage = (titel, text, ja) => new Promise((antwort) => {
  let wahl = false;
  const d = fenster(titel, h('p', {}, text), h('div.gruppe', { style: 'margin-top:20px' }, h('button', { onclick: () => { wahl = true; d.close(); } }, ja), h('button', { onclick: () => d.close() }, 'Abbrechen')));
  d.addEventListener('close', () => antwort(wahl));
});

export const komma = (n, stellen = 0) => n.toFixed(stellen).replace('.', ',');
export function wann(zeit) {
  const d = new Date(zeit), tag = (x) => x.toDateString(), uhrzeit = d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
  if (tag(d) === tag(new Date())) return `heute, ${uhrzeit}`;
  if (tag(d) === tag(new Date(Date.now() - 864e5))) return `gestern, ${uhrzeit}`;
  return d.toLocaleDateString('de-DE', { day: 'numeric', month: 'long' });
}
