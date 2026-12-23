/**
 * verkauf.js — Bausteine, die mehrere Seiten rund ums Kaufen teilen (seit 23.12.2026)
 *
 *  1. kartenInfo(p): Merkmal ("kurz" aus products.json) und Farbpunkte unter dem Namen einer Produktkarte.
 *     Benutzt von Startseite, Produktseiten, Wunschliste und den Seiten mit stoebern.js. Neues Produkt: "kurz" mitpflegen.
 *  2. lieferFenster(text, jetzt): aus „3-8 Werktage“ wird ein geschätzter Zeitraum, etwa „29.12.–6.1.“.
 *  3. oeffneKorb(): der Warenkorb, der an der Seite aufklappt, auf Startseite und Produktseiten. Ändert er den
 *     Warenkorb, meldet er das als Ereignis "maios:korb" am document; die Seite aktualisiert dann ihre Zahl.
 *  4. merkeArtikel, merkInKorb, merkZeile: Wunschliste und „Für später speichern“ im Warenkorb. Beide Seiten zeigen dieselbe
 *     Liste (localStorage 'wishlist'); vom Warenkorb kommen Farbe und Menge mit und beim Zurücklegen wieder heraus.
 *
 * Aussehen: marke.css (.m-merk, .m-karte-kurz, .m-karte-farben, .drawer, .d-item). Tests: test/verkauf.test.js.
 */
(function (global) {
  'use strict';

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const euro = (n) => (Number(n) || 0).toFixed(2).replace('.', ',') + ' €';
  const bild = (pfad) => '/' + encodeURI(String(pfad || '').replace(/^(\.\.\/|\/)+/, '')) + '?w=160';

  // ── 1. Produktkarte ───────────────────────────────────────
  function kartenInfo(p) {
    const farben = p.colors || [];
    return (p.kurz ? `<span class="m-karte-kurz">${esc(p.kurz)}</span>` : '') +
      (farben.length > 1
        ? `<span class="m-karte-farben">${farben.map((f) => `<i style="background:${esc(f.code)}" aria-hidden="true"></i>`).join('')} ${farben.length} Farben</span>`
        : '');
  }

  // ── 2. Geschätzter Lieferzeitraum ─────────────────────────
  const TAG = 24 * 60 * 60 * 1000;

  function ostersonntag(jahr) {   // Gaußsche Osterformel (Fassung von Meeus/Butcher)
    const a = jahr % 19, b = Math.floor(jahr / 100), c = jahr % 100;
    const h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30;
    const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
    const m = Math.floor((a + 11 * h + 22 * l) / 451);
    const n = h + l - 7 * m + 114;
    return Date.UTC(jahr, Math.floor(n / 31) - 1, (n % 31) + 1);
  }

  // Feiertage, die in ganz Deutschland gelten
  function istFeiertag(zeit) {
    const d = new Date(zeit);
    const fest = ['1-1', '5-1', '10-3', '12-25', '12-26'];
    if (fest.includes(`${d.getUTCMonth() + 1}-${d.getUTCDate()}`)) return true;
    return [-2, 1, 39, 50].includes(Math.round((zeit - ostersonntag(d.getUTCFullYear())) / TAG));
  }

  /** Gezählt wird ab morgen, nur Montag bis Freitag ohne Feiertage. Ohne lesbare Spanne: null. */
  function lieferFenster(text, jetzt) {
    const spanne = /(\d+)\s*[-–]\s*(\d+)/.exec(text || '');
    if (!spanne) return null;
    const [jahr, monat, tag] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Berlin', year: 'numeric', month: '2-digit', day: '2-digit' })
      .format(jetzt || new Date()).split('-').map(Number);
    const nach = (werktage) => {
      let zeit = Date.UTC(jahr, monat - 1, tag);
      for (let n = 0; n < werktage;) {
        zeit += TAG;
        const wochentag = new Date(zeit).getUTCDay();
        if (wochentag !== 0 && wochentag !== 6 && !istFeiertag(zeit)) n++;
      }
      const d = new Date(zeit);
      return `${d.getUTCDate()}.${d.getUTCMonth() + 1}.`;
    };
    return `${nach(Number(spanne[1]))}–${nach(Number(spanne[2]))}`;
  }

  // ── 3. Warenkorb an der Seite ─────────────────────────────
  function liesKorb() {
    try {
      const korb = JSON.parse(localStorage.getItem('cart') || '[]');
      return Array.isArray(korb) ? korb : [];
    } catch (e) { return []; }
  }
  const menge = (artikel) => Math.max(1, Number(artikel.quantity) || 1);

  /** Höchstens zwei Vorschläge aus "passtDazu": zuerst zum gerade gewählten Produkt, dann zum übrigen Warenkorb. */
  function passend(produkte, korb, zuerst) {
    const drin = korb.map((a) => Number(a.id));
    const finde = (id) => produkte.find((p) => Number(p.id) === Number(id));
    const ids = [Number(zuerst), ...drin].flatMap((id) => (finde(id) || {}).passtDazu || []);
    return [...new Set(ids)].filter((id) => !drin.includes(Number(id))).map(finde)
      .filter((p) => p && p.inStock !== false).slice(0, 2);
  }

  let fenster = null;
  let stand = { produkte: [], zuerst: null, hinweis: '' };

  function zeile(artikel, i) {
    const name = esc(artikel.name);
    const produkt = stand.produkte.find((p) => Number(p.id) === Number(artikel.id));
    const farbe = produkt && (produkt.colors || []).find((f) => f.name === artikel.selectedColor);
    return `
      <li class="d-item">
        <div class="thumb"><img class="m-foto" src="${esc(bild((farbe && farbe.image) || artikel.image))}" alt=""></div>
        <div>
          <div class="name">${name}</div>
          <div class="qtyrow">
            <div class="m-menge">
              <button type="button" data-tun="weniger" data-nr="${i}" aria-label="Weniger: ${name}"><i class="bi bi-dash" aria-hidden="true"></i></button>
              <span>${menge(artikel)}</span>
              <button type="button" data-tun="mehr" data-nr="${i}" aria-label="Mehr: ${name}"><i class="bi bi-plus" aria-hidden="true"></i></button>
            </div>
            <span class="m-preis">${euro((Number(artikel.price) || 0) * menge(artikel))}</span>
          </div>
        </div>
        <button class="m-symbol" type="button" data-tun="weg" data-nr="${i}" aria-label="Entfernen: ${name}"><i class="bi bi-trash3" aria-hidden="true"></i></button>
      </li>`;
  }

  function vorschlag(p) {
    // Mit Farben muss man erst wählen, sonst wüsste die Bestellung nicht, welche gemeint ist
    const knopf = (p.colors || []).length > 1
      ? `<a class="m-knopf m-knopf-rand" href="/produkte/${esc(p.slug)}.html">Ansehen<span class="m-nur-vorlesen">: ${esc(p.name)}</span></a>`
      : `<button class="m-knopf m-knopf-rand" type="button" data-tun="dazu" data-nr="${Number(p.id)}">Dazu<span class="m-nur-vorlesen">: ${esc(p.name)}</span></button>`;
    return `
      <li class="d-dazu">
        <img class="m-foto" src="${esc(bild(p.image))}" alt="">
        <a href="/produkte/${esc(p.slug)}.html">${esc(p.name)}<span class="m-preis">${euro(p.price)}</span></a>
        ${knopf}
      </li>`;
  }

  function zeichne() {
    const korb = liesKorb();
    const anzahl = korb.reduce((s, a) => s + menge(a), 0);
    const summe = korb.reduce((s, a) => s + (Number(a.price) || 0) * menge(a), 0);
    const dazu = korb.length ? passend(stand.produkte, korb, stand.zuerst) : [];
    fenster.innerHTML = `
      <div class="fenster-kopf">
        <h2 id="korbTitel">Warenkorb (${anzahl})</h2>
        <button class="m-symbol" type="button" data-tun="zu" aria-label="Schließen"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
      </div>
      <div class="items">
        <p class="d-hinweis" id="korbHinweis" role="status">${stand.hinweis ? `<i class="bi bi-check2" aria-hidden="true"></i> ${esc(stand.hinweis)}` : ''}</p>
        ${korb.length ? `<ul class="m-liste">${korb.map(zeile).join('')}</ul>` : '<p class="empty">Dein Warenkorb ist noch leer.</p>'}
        ${dazu.length ? `<h3 class="d-dazu-titel">Passt gut dazu</h3><ul class="m-liste">${dazu.map(vorschlag).join('')}</ul>` : ''}
      </div>
      <div class="drawer-fuss">
        <div class="subrow"><span>Zwischensumme</span><span class="m-preis">${euro(summe)}</span></div>
        <p class="m-meta">Endpreis inkl. MwSt.<br>Versandkostenfrei nach DE, FR, IT, ES, IE</p>
        ${korb.length ? '<a class="m-knopf m-knopf-kauf" href="/cart.html">Zur Kasse</a>' : ''}
        <button class="m-knopf m-knopf-text" type="button" data-tun="zu">Weiter einkaufen</button>
      </div>`;
  }

  function klick(e) {
    if (e.target === fenster) { fenster.close(); return; }   // neben die Schublade getippt
    const knopf = e.target.closest('[data-tun]');
    if (!knopf) return;
    const { tun, nr } = knopf.dataset;
    if (tun === 'zu') { fenster.close(); return; }

    const korb = liesKorb();
    const artikel = korb[Number(nr)];
    stand.hinweis = '';
    if (tun === 'dazu') {
      const p = stand.produkte.find((x) => Number(x.id) === Number(nr));
      if (!p) return;
      korb.push({ ...p, quantity: 1, cartItemId: p.id + '-no-color' });
      stand.hinweis = p.name + ' dazugelegt';
    } else if (!artikel) {
      return;
    } else if (tun === 'mehr') {
      artikel.quantity = menge(artikel) + 1;
    } else if (tun === 'weniger' && menge(artikel) > 1) {
      artikel.quantity = menge(artikel) - 1;
    } else {
      korb.splice(Number(nr), 1);
    }
    localStorage.setItem('cart', JSON.stringify(korb));
    zeichne();
    // Das Neuzeichnen ersetzt die Knöpfe: Fokus auf denselben, sonst auf „Schließen“
    const wieder = tun !== 'dazu' && tun !== 'weg' && fenster.querySelector(`[data-tun="${tun}"][data-nr="${nr}"]`);
    (wieder || fenster.querySelector('[data-tun="zu"]')).focus();
    document.dispatchEvent(new CustomEvent('maios:korb'));
  }

  /** Klappt den Warenkorb auf. Gibt false zurück, wenn der Browser das nicht kann (dann meldet die Seite es selbst). */
  function oeffneKorb({ produkte = [], zuerst = null, hinweis = '' } = {}) {
    if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return false;
    if (!fenster) {
      fenster = document.createElement('dialog');
      fenster.className = 'drawer';
      fenster.setAttribute('aria-labelledby', 'korbTitel');
      fenster.setAttribute('aria-describedby', 'korbHinweis');
      fenster.addEventListener('click', klick);
      document.body.appendChild(fenster);
    }
    stand = { produkte, zuerst, hinweis };
    zeichne();
    if (!fenster.open) fenster.showModal();
    return true;
  }

  // ── 4. Wunschliste und „Für später speichern“ ─────────────
  const merkSchluessel = (e) => `${Number(e.id)}~${e.farbe || ''}`;
  const farbeVon = (e, p) => (e.farbe && (p.colors || []).find((f) => f.name === e.farbe)) || null;

  /** Artikel aus dem Warenkorb auf die Liste. Ein Eintrag vom Herz (ohne Farbe) geht darin auf. */
  function merkeArtikel(liste, artikel, p) {
    const neu = { id: p.id, name: p.name, price: p.price, image: p.image, description: p.description, menge: menge(artikel) };
    if (artikel.selectedColor) neu.farbe = artikel.selectedColor;
    return liste.filter((e) => Number(e.id) !== Number(p.id) || (e.farbe && e.farbe !== neu.farbe)).concat(neu);
  }

  /** Eintrag von der Liste in den Warenkorb, mit Preis und Daten aus products.json. */
  function merkInKorb(korb, e, p) {
    const farbe = farbeVon(e, p);
    const drin = korb.find((a) => a.isBundle !== true && Number(a.id) === Number(p.id) && (!farbe || a.selectedColor === farbe.name));
    if (drin) {
      drin.quantity = menge(drin) + menge({ quantity: e.menge });
      return korb;
    }
    const artikel = { ...p, quantity: menge({ quantity: e.menge }), cartItemId: `${p.id}-no-color` };
    if (farbe) {
      Object.assign(artikel, {
        name: `${p.name} (${farbe.name})`, selectedColor: farbe.name, selectedColorCode: farbe.code, selectedColorSku: farbe.sku,
        price: farbe.price || p.price, cartItemId: `${p.id}-${farbe.name.replace(/\s+/g, '-').toLowerCase()}`
      });
    }
    return korb.concat(artikel);
  }

  /** Eine Zeile der Liste. p fehlt, wenn das Produkt nicht mehr angeboten wird; preis ist der fertige Text. */
  function merkZeile(e, p, preis, ebene = 'h2') {
    const farbe = p && farbeVon(e, p);
    const name = esc((p || e).name);
    const da = p && p.inStock !== false;
    const link = p ? `/produkte/${esc(p.slug)}.html` : '';
    const zusatz = [farbe && `Farbe: ${esc(farbe.name)}`, e.menge > 1 && `Menge: ${Number(e.menge)}`].filter(Boolean).join(' · ');
    const foto = `<img class="m-foto" src="${esc(bild((farbe && farbe.image) || (p || e).image)).replace('?w=160', '?w=320')}" alt="" loading="lazy">`;
    const schluessel = esc(merkSchluessel(e));
    return `
      <li class="m-merk">
        ${p ? `<a class="m-merk-foto" href="${link}" tabindex="-1" aria-hidden="true">${foto}</a>` : `<span class="m-merk-foto">${foto}</span>`}
        <div class="m-merk-text">
          <${ebene} class="m-merk-name">${p ? `<a href="${link}">${name}</a>` : name}</${ebene}>
          ${zusatz ? `<p>${zusatz}</p>` : ''}
          ${p ? `<p class="m-preis">${preis}</p>` : ''}
          <p class="m-meta">${!p ? 'Wird nicht mehr angeboten' : da ? `Lieferzeit ${esc(p.shippingTime).replace('-', '–')}` : 'Zurzeit nicht lieferbar'}</p>
        </div>
        <div class="m-merk-knoepfe">
          ${da ? `<button type="button" class="m-knopf m-knopf-rand" data-merk="korb" data-eintrag="${schluessel}">In den Warenkorb<span class="m-nur-vorlesen">: ${name}</span></button>`
            : p ? `<a class="m-knopf m-knopf-rand" href="${link}">Benachrichtigen<span class="m-nur-vorlesen">: ${name}</span></a>` : ''}
          <button type="button" class="m-knopf m-knopf-text" data-merk="weg" data-eintrag="${schluessel}">Entfernen<span class="m-nur-vorlesen">: ${name}</span></button>
        </div>
      </li>`;
  }

  const api = { merkSchluessel, merkeArtikel, merkInKorb, merkZeile, kartenInfo, lieferFenster, passend, oeffneKorb };
  global.MaiosVerkauf = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
