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
  haken: 'M3 10.5l5 5 9-11', kreuz: 'M10 3v14M3 10h14', zu: 'M4 4l12 12M16 4L4 16', spiel: 'M6 3.5v13l10-6.5z', halt: 'M7 4v12M13 4v12', links: 'M12.5 4l-6 6 6 6', rechts: 'M7.5 4l6 6-6 6',
  ton: 'M3 8v4h3l4 3.5v-11L6 8zM13 7.2c1.5 1.6 1.5 4 0 5.6M15.5 5c2.6 2.8 2.6 7.2 0 10', stumm: 'M3 8v4h3l4 3.5v-11L6 8zM13.5 8l4 4M17.5 8l-4 4', zurueck: 'M7.5 3.5L4 7l3.5 3.5M4 7h7a4.5 4.5 0 0 1 0 9H7',
  mischen: 'M2.5 6H6l7 8h4M2.5 14H6l2-2.3M11 8.3L13 6h4M14.5 3.5L17 6l-2.5 2.5M14.5 11.5L17 14l-2.5 2.5'
};
export function symbol(name, groesse = 20) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  for (const [k, v] of Object.entries({ class: name, width: groesse, height: groesse, viewBox: '0 0 20 20', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'aria-hidden': 'true' })) s.setAttribute(k, v);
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

/** Fenster mit Überschrift; löst sich beim Schließen auf. art 'klein' ist ein Kasten mit Text. */
export const fenster = (titel, ...inhalt) => fensterVon('klein', titel, ...inhalt);
export function fensterVon(art, titel, ...inhalt) {
  const d = h(`dialog.${art}`, { 'aria-label': titel, onclose: () => { document.body.append($('meldung')); d.remove(); }, onclick: (e) => { if (e.target === d) d.close(); } },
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

const STIMMEN = {
  Frau: { frau: 'Frau, lebhaft', 'frau-frisch': 'Frau, jung und frisch', 'frau-klar': 'Frau, klar', 'frau-ruhig': 'Frau, ruhig' },
  Mann: { mann: 'Mann, ruhig', 'mann-locker': 'Mann, locker', 'mann-sanft': 'Mann, sanft', 'mann-tief': 'Mann, tief' }
};
/** Auswahl der Stimme, der erste Punkt ist „ohne“. */
export const stimmwahl = (eigen) => h('select', { 'aria-label': 'Stimme', ...eigen }, new Option('Ohne Stimme', ''), Object.entries(STIMMEN).map(([gruppe, l]) => h('optgroup', { label: gruppe }, Object.entries(l).map(([wert, name]) => new Option(name, wert)))));
/** Kleines Bild eines Produkts. */
export const produktbild = (id, farbe = 0) => h('img', { src: `/produkte/klein/${id}${farbe ? `-${farbe}` : ''}.webp`, alt: '', loading: 'lazy', width: 240, height: 240 });
