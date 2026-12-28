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
    const stand = h('p', { role: 'status' }), suche = h('input', { type: 'search', placeholder: 'Suchen, zum Beispiel Wasserkocher', 'aria-label': 'Produkt suchen', autofocus: true, oninput: filtere, onkeydown: (e) => { if (e.key === 'Enter') { e.preventDefault(); const k = kacheln.find((x) => !x.k.disabled && !x.k.hidden); if (k) k.k.click(); } } });

    const kacheln = produkte.map((p) => {
      const nummer = h('span.plus', { 'aria-hidden': 'true' });
      const k = h('button.kachel', { 'data-id': p.id, disabled: p.fehlt, title: p.fehlt ? 'Kommt erst mit dem neuen Look in den Shop' : null, onclick: () => tippe(p.id) }, h('span.bild', {}, produktbild(p.id), nummer),
        h('span', {}, p.name), p.fehlt ? h('span.info', {}, 'noch nicht im Shop') : p.farben.length > 1 && h('span.info', {}, `${p.farben.length} Farben`));
      return { p, k, nummer, wort: klein(`${p.name} ${p.wort} ${p.art}`) };
    });
    const selbst = h('button.kachel.selbst', { onclick: () => fertig([]) }, h('span.bild', {}, symbol('mischen', 40)), h('span', {}, 'Die App sucht aus'), h('span.info', {}, 'was lange nicht dran war'));
    const gruppen = Object.entries(GRUPPEN).map(([art, name], i) => h('section', {}, h('h3', {}, name), h('div.kacheln', {}, i === 0 && selbst, kacheln.filter((x) => x.p.art === art).map((x) => x.k))));
    const nichts = h('p', { hidden: true }, 'Kein Produkt heißt so. Versuch es mit einem kürzeren Wort.');

    function tippe(id) {
      if (!mehrere) { fertig([id]); return; }
      if (wahl.includes(id)) wahl = wahl.filter((x) => x !== id);
      else if (wahl.length < hoechstens) wahl.push(id);
      else { stand.textContent = `Höchstens ${hoechstens}. Tippe zuerst eins wieder ab.`; return; }
      male();
    }
    function filtere() {
      const worte = klein(suche.value).split(/\s+/).filter(Boolean);
      for (const x of kacheln) x.k.hidden = !worte.every((w) => x.wort.includes(w));
      selbst.hidden = worte.length > 0;
      for (const g of gruppen) g.hidden = [...g.lastChild.children].every((k) => k.hidden);
      nichts.hidden = gruppen.some((g) => !g.hidden);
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
    const d = fensterVon('auswahl', `Produkt für ${fuer}`, suche, h('div.liste', {}, gruppen, nichts),
      mehrere && h('div.fuss', {}, stand, h('div.gruppe', {}, h('button', { onclick: () => { wahl = []; male(); } }, 'Leeren'), h('button.haupt', { onclick: () => fertig(wahl) }, 'Fertig'))));
    d.addEventListener('close', () => antwort(ergebnis));
    male();
    const an = kacheln.find((x) => x.p.id === wahl[0]);
    if (an) an.k.scrollIntoView({ block: 'center' });
  });
}
