/**
 * stoebern.js – gemeinsame Regeln für „Nach Anlass“, Geschenkefinder, Vergleich und „Aus dem Video“ (infos/*.html).
 *
 * Welches Produkt wohin gehört, steht von Hand gepflegt in products.json:
 *   anlaesse  – IDs aus ANLAESSE (nur die mit „text“, „Unter 20 €“ rechnet der Preis aus)
 *   geschenk  – IDs aus MAG und ART; ohne das Feld schlägt der Geschenkefinder das Produkt nie vor
 *   imVideo   – Datum (JJJJ-MM-TT) des letzten eigenen TikToks mit dem Produkt
 * Neues Produkt: Felder mitpflegen, test/stoebern.test.js prüft die Werte.
 */
(function (global) {
  'use strict';

  const ANLAESSE = [
    { id: 'unter-20', name: 'Unter 20 €', text: 'Alles, was höchstens 20 € kostet. Der Versand kommt nicht dazu.', bis: 20 },
    { id: 'auto', name: 'Fürs Auto', text: 'Laden, Luft, Musik und Pflege rund ums Auto.' },
    { id: 'unterwegs', name: 'Reise und unterwegs', text: 'Strom, Kaffee und Pflege für unterwegs.' },
    { id: 'kochen', name: 'Kochen und Kaffee', text: 'Schneiden, wiegen, Öl sprühen und Kaffee pressen.' },
    { id: 'putzen', name: 'Sauber machen', text: 'Für Fugen, Fenster, Polster und alles, was klein ist.' },
    { id: 'schreibtisch', name: 'Am Schreibtisch', text: 'Laden, Licht und Ordnung für den Arbeitsplatz.' },
    { id: 'abend', name: 'Gemütlicher Abend', text: 'Licht, Holzpuzzles und Zuckerwatte für zu Hause.' },
    { id: 'erholung', name: 'Sport und Erholung', text: 'Für das Training und die Zeit danach.' },
    { id: 'bad', name: 'Morgens im Bad', text: 'Zähne, Haare, Rasur und Platz in der Dusche.' },
    { id: 'werkstatt', name: 'Werkeln und Basteln', text: 'Werkzeug, gutes Licht und Bausätze.' },
    { id: 'draussen', name: 'Draußen und Garten', text: 'Für Haus, Hof und den Weg im Dunkeln.' }
  ];

  const MAG = [
    { id: 'kochen', name: 'Kochen und Kaffee' },
    { id: 'technik', name: 'Technik' },
    { id: 'auto', name: 'Auto und Rad' },
    { id: 'zuhause', name: 'Ein schönes Zuhause' },
    { id: 'basteln', name: 'Basteln und Werkeln' },
    { id: 'erholung', name: 'Sport und Entspannung' },
    { id: 'unterwegs', name: 'Reisen und draußen sein' },
    { id: 'katzen', name: 'Katzen' }
  ];
  const ART = [
    { id: 'praktisch', name: 'Etwas Praktisches für den Alltag' },
    { id: 'wohlfuehlen', name: 'Etwas zum Wohlfühlen' },
    { id: 'spass', name: 'Etwas, das Spaß macht' }
  ];
  const BUDGET = [20, 35, 50];

  const lieferbar = (p) => p.inStock !== false;

  /** Produkte zu einem Anlass, lieferbare zuerst, sonst nach Preis. */
  function zumAnlass(produkte, id) {
    const a = ANLAESSE.find((x) => x.id === id);
    if (!a) return [];
    return produkte
      .filter((p) => (a.bis ? p.price <= a.bis : (p.anlaesse || []).includes(id)))
      .sort((x, y) => lieferbar(y) - lieferbar(x) || x.price - y.price);
  }

  /**
   * Geschenkefinder: { mag, art, bis } – leer heißt „egal“. Budget und Lieferbarkeit gelten immer. „treffer“ passt zu
   * allen Antworten; gibt es davon weniger als vier, füllt „auch“ mit Produkten auf, die nur eine Antwort treffen.
   */
  function geschenke(produkte, { mag = '', art = '', bis = 0 } = {}) {
    const moeglich = produkte.filter((p) => lieferbar(p) && (p.geschenk || []).length && (!bis || p.price <= bis));
    const passt = (p, id) => !id || p.geschenk.includes(id);
    // Bei einem Budget das Größte zuerst, das noch hineinpasst; sonst das Günstigste
    const nachPreis = (x, y) => (bis ? y.price - x.price : x.price - y.price);
    const treffer = moeglich.filter((p) => passt(p, mag) && passt(p, art)).sort(nachPreis);
    const auch = moeglich.filter((p) => !treffer.includes(p) && ((mag && passt(p, mag)) || (art && passt(p, art))))
      .sort((x, y) => (mag ? passt(y, mag) - passt(x, mag) : 0) || nachPreis(x, y));
    return { treffer: treffer.slice(0, 8), auch: treffer.length < 4 ? auch.slice(0, 4) : [] };
  }

  /** Produkte aus eigenen Videos, das neueste zuerst. */
  function ausVideos(produkte) {
    return produkte.filter((p) => p.imVideo && lieferbar(p)).sort((x, y) => y.imVideo.localeCompare(x.imVideo));
  }

  // ── Vergleich: bis zu drei Produkt-IDs, nur im Browser gespeichert ──────────
  const SPEICHER = 'maios_vergleich';
  const HOECHSTENS = 3;
  function putzeIds(liste) {
    const ids = (Array.isArray(liste) ? liste : []).map(Number).filter((n) => Number.isInteger(n) && n > 0);
    return [...new Set(ids)].slice(0, HOECHSTENS);
  }
  function vergleich() {
    try { return putzeIds(JSON.parse(localStorage.getItem(SPEICHER))); } catch (e) { return []; }
  }
  function setzeVergleich(ids) {
    const neu = putzeIds(ids);
    try { localStorage.setItem(SPEICHER, JSON.stringify(neu)); } catch (e) { /* gesperrter Speicher: gilt nur für diese Seite */ }
    return neu;
  }

  // ── Browser ─────────────────────────────────────────────────────────────────
  const euro = (zahl) => zahl.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
  const lieferzeit = (p) => (lieferbar(p) ? String(p.shippingTime || '').replace('-', '–') : 'Zurzeit nicht lieferbar');
  const bild = (p, breite) => encodeURI('/' + p.image) + '?w=' + breite;

  function karte(p, ebene = 'h2') {
    return `
      <article class="m-karte">
        <a class="m-karte-link" href="/produkte/${p.slug}.html">
          <span class="m-karte-foto"><img src="${bild(p, 480)}" alt="" loading="lazy" onerror="this.hidden = true"></span>
          <span class="m-karte-nr">Nr. ${String(p.id).padStart(3, '0')}</span>
          <${ebene} class="m-karte-name">${p.name}</${ebene}>
          ${global.MaiosVerkauf ? global.MaiosVerkauf.kartenInfo(p) : ''}
        </a>
        ${global.MaiosVerkauf ? global.MaiosVerkauf.farbWahl(p) : ''}
        <p class="m-karte-fuss">
          <span class="m-preis">${euro(p.price)}</span>
          <span class="m-karte-lz">${lieferzeit(p)}</span>
        </p>
      </article>`;
  }

  /** Holt die Produktliste (gemeinsames Versprechen mit suche.js) und zeigt einen Fehler in „meldung“ an. */
  function lade(meldung, dann) {
    if (!global.__maiosProdukte) {
      global.__maiosProdukte = fetch('/products.json', { cache: 'no-cache' })
        .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .catch((e) => { global.__maiosProdukte = null; throw e; });
    }
    global.__maiosProdukte.then((liste) => { meldung.textContent = ''; dann(liste); }).catch(() => {
      // Der frei gehaltene Platz schob die Meldung sonst unter den Bildschirm
      document.querySelectorAll('.m-laedt').forEach((e) => e.classList.remove('m-laedt'));
      global.MaiosVerkauf.ladefehler(meldung, 'Die Produkte lassen sich gerade nicht laden.');
    });
  }

  const api = {
    ANLAESSE, MAG, ART, BUDGET, HOECHSTENS, zumAnlass, geschenke, ausVideos, putzeIds, vergleich, setzeVergleich,
    lieferbar, euro, lieferzeit, bild, karte, lade
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.MaiosStoebern = api;
})(typeof window !== 'undefined' ? window : globalThis);
