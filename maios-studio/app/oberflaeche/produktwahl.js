// Fenster „Produkt wählen“: alles Lieferbare mit Bild und Suche. Ein Klick nimmt das Produkt, Stile mit mehreren Produkten sammeln einige davon.

import { h, symbol, fensterVon, produktbild } from './bau.js';

const GRUPPEN = { 'Haushalt und Küche': 'Haushalt und Küche', 'Technik/Gadgets': 'Technik', 'Körperpflege/Wellness': 'Körperpflege und Wellness', Beleuchtung: 'Beleuchtung' };
const klein = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/**
 * fuer: wofür gewählt wird, gewaehlt: Nummern der bisherigen Wahl, hoechstens: so viele zeigt der Stil.
 * Liefert die Nummern in der Reihenfolge der Wahl, [] heißt „die App sucht aus“, null heißt abgebrochen.
 */
export function waehleProdukt({ fuer, produkte, gewaehlt = [], hoechstens = 1 }) {
  return new Promise((antwort) => {
    let wahl = [...gewaehlt], ergebnis = null;
    const mehrere = hoechstens > 1, fertig = (ids) => { ergebnis = ids; d.close(); };
    const stand = h('p', { role: 'status' }), suche = h('input', { type: 'search', placeholder: 'Suchen, zum Beispiel Wasserkocher', 'aria-label': 'Produkt suchen', autofocus: true, oninput: filtere, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); const k = suche.value.trim() && [...treffer.children].find((x) => !x.disabled); if (k) k.click(); } } });

    const kacheln = produkte.map((p) => {
      const nummer = h('span.plus', { 'aria-hidden': 'true' });
      const k = h('button.kachel', { 'data-id': p.id, disabled: p.fehlt, title: p.fehlt ? 'Kommt erst mit dem neuen Look in den Shop' : null, onclick: () => tippe(p.id) }, h('span.bild', {}, produktbild(p.id), nummer),
        h('span', {}, p.name), p.fehlt ? h('span.info', {}, 'noch nicht im Shop') : p.farben.length > 1 && h('span.info', {}, `${p.farben.length} Farben`));
      return { p, k, nummer, wort: klein(p.wort), worte: klein(`${p.name} ${p.wort} ${p.suche}`).split(/[^a-z0-9]+/), alles: klein(`${p.name} ${p.wort} ${p.art} ${p.suche}`) };
    });
    const selbst = h('button.kachel.selbst', { onclick: () => fertig([]) }, h('span.bild', {}, symbol('mischen', 40)), h('span', {}, 'Die App sucht aus'), h('span.info', {}, 'was lange nicht dran war'));
    const gruppen = Object.entries(GRUPPEN).map(([art, name], i) => h('section', {}, h('h3', {}, name), h('div.kacheln', {}, i === 0 && selbst, kacheln.filter((x) => x.p.art === art).map((x) => x.k))));
    const treffer = h('div.kacheln', { hidden: true }), nichts = h('p', { hidden: true }, 'Kein Produkt heißt so. Versuch es mit einem kürzeren Wort.');

    function tippe(id) {
      if (!mehrere) { fertig([id]); return; }
      if (wahl.includes(id)) wahl = wahl.filter((x) => x !== id);
      else if (wahl.length < hoechstens) wahl.push(id);
      else { stand.textContent = `Höchstens ${hoechstens}. Tippe zuerst eins wieder ab.`; return; }
      male();
    }
    /** Beim Suchen steht vorn, was so heißt, dann was so ähnlich heißt oder damit zu tun hat. Enter nimmt den ersten Treffer. */
    function filtere() {
      const worte = klein(suche.value).split(/\s+/).filter(Boolean), rang = (x) => worte.reduce((n, w) => n + (x.wort.startsWith(w) ? 0 : x.worte.some((q) => q.startsWith(w)) ? 1 : 3), 0);
      for (const [i, art] of Object.keys(GRUPPEN).entries()) { gruppen[i].hidden = worte.length > 0; gruppen[i].lastChild.append(...kacheln.filter((x) => x.p.art === art).map((x) => x.k)); }
      if (worte.length) treffer.replaceChildren(...kacheln.filter((x) => worte.every((w) => x.alles.includes(w))).sort((a, b) => rang(a) - rang(b)).map((x) => x.k));
      treffer.hidden = !worte.length;
      nichts.hidden = !worte.length || treffer.children.length > 0;
    }
    function male() {
      for (const { p, k, nummer } of kacheln) {
        const nr = wahl.indexOf(p.id);
        k.setAttribute('aria-pressed', nr >= 0);
        nummer.hidden = nr < 0;
        nummer.replaceChildren(mehrere ? String(nr + 1) : symbol('haken'));
      }
      stand.textContent = !mehrere ? '' : !wahl.length ? `Bis zu ${hoechstens} Produkte, in der Reihenfolge, in der du sie antippst.` : `${wahl.length} von ${hoechstens} gewählt${wahl.length < hoechstens ? ', den Rest sucht die App dazu' : ''}.`;
    }
    const d = fensterVon('auswahl', `Produkt${mehrere ? 'e' : ''} für ${fuer}`, suche, h('div.liste', {}, gruppen, treffer, nichts),
      mehrere && h('div.fuss', {}, stand, h('div.gruppe', {}, h('button', { onclick: () => { wahl = []; male(); } }, 'Leeren'), h('button.haupt', { onclick: () => fertig(wahl) }, 'Fertig'))));
    d.addEventListener('close', () => antwort(ergebnis));
    male();
    const an = kacheln.find((x) => x.p.id === wahl[0]);
    if (an) an.k.scrollIntoView({ block: 'center' });
  });
}
