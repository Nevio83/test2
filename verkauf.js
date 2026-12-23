/**
 * verkauf.js — Bausteine, die mehrere Seiten rund ums Kaufen teilen (seit 23.12.2026)
 *
 *  1. kartenInfo(p), farbWahl(p): Merkmal ("kurz" aus products.json) und antippbare Farbpunkte einer Produktkarte.
 *     Benutzt von Startseite, Produktseiten und den Seiten mit stoebern.js. Neues Produkt: "kurz" mitpflegen.
 *     Die gewählte Farbe nimmt „In den Warenkorb“ auf der Startseite (gewaehlteFarbe) und die Produktseite mit
 *     (sessionStorage 'maios_farbe', gelesen in color-image-selection.js).
 *  2. oeffneKorb(): der Warenkorb, der an der Seite aufklappt, auf Startseite und Produktseiten. Ändert er den
 *     Warenkorb, meldet er das als Ereignis "maios:korb" am document; die Seite aktualisiert dann ihre Zahl.
 *  3. merkeArtikel, merkInKorb, merkZeile: Wunschliste und „Für später speichern“ im Warenkorb. Beide Seiten zeigen dieselbe
 *     Liste (localStorage 'wishlist'); vom Warenkorb kommen Farbe und Menge mit und beim Zurücklegen wieder heraus.
 *  4. wirfInTasche(): kleines Foto fliegt nach „In den Warenkorb“ in die Tasche im Kopf (Startseite).
 *
 * Aussehen: marke.css (.m-flug, .m-merk, .m-karte-kurz, .m-karte-farben, .drawer, .d-item). Tests: test/verkauf.test.js.
 */
(function (global) {
  'use strict';

  const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const euro = (n) => (Number(n) || 0).toFixed(2).replace('.', ',') + ' €';
  const bild = (pfad, breite = 160) => '/' + encodeURI(String(pfad || '').replace(/^(\.\.\/|\/)+/, '')) + '?w=' + breite;
  const ruhig = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── 1. Produktkarte ───────────────────────────────────────
  function kartenInfo(p) {
    return p.kurz ? `<span class="m-karte-kurz">${esc(p.kurz)}</span>` : '';
  }

  /** Kleine Karte im Streifen „Kürzlich angesehen“ (localStorage 'maios_recent'), Startseite und Produktseiten. */
  function verlaufKarte(p) {
    return `<a class="recent-card" href="/produkte/${esc(p.slug)}.html"><span class="stage"><img class="m-foto" src="${esc(bild(p.image, 320))}" alt="" loading="lazy"></span>` +
      `<span class="body"><span class="m-meta">Nr. ${String(p.id).padStart(3, '0')}</span><span class="name">${esc(p.name)}</span><span class="m-preis">${euro(p.price)}</span></span></a>`;
  }

  /** Farbpunkte als Knöpfe. Gehören neben den Link der Karte, nicht hinein. */
  function farbWahl(p) {
    const farben = p.colors || [];
    if (farben.length < 2) return '';
    return `<div class="m-karte-farben" role="group" aria-label="Farbe: ${esc(p.name)}" data-id="${Number(p.id)}">${farben.map((f) =>
      `<button type="button" data-farbe="${esc(f.name)}" data-bild="${esc(bild(f.image || p.image, 480))}" aria-label="${esc(f.name)}" aria-pressed="false"><i style="background:${esc(f.code)}"></i></button>`
    ).join('')}<span role="status">${farben.length} Farben</span></div>`;
  }

  /** Auf der Karte angetippte Farbe, sonst null. */
  function gewaehlteFarbe(karte, p) {
    const knopf = karte && karte.querySelector('.m-karte-farben [aria-pressed="true"]');
    return (knopf && (p.colors || []).find((f) => f.name === knopf.dataset.farbe)) || null;
  }

  function waehleFarbe(knopf) {
    const gruppe = knopf.closest('.m-karte-farben');
    const foto = gruppe.closest('.m-karte').querySelector('.m-karte-foto img');
    gruppe.querySelectorAll('button').forEach((k) => k.setAttribute('aria-pressed', String(k === knopf)));
    gruppe.querySelector('span').textContent = knopf.dataset.farbe;
    try {
      sessionStorage.setItem('maios_farbe', JSON.stringify({ id: Number(gruppe.dataset.id), farbe: knopf.dataset.farbe }));
    } catch (e) { /* gesperrter Speicher: die Produktseite beginnt mit der ersten Farbe */ }

    // Erst laden, dann überblenden, sonst stünde die Karte kurz leer da
    const neu = new Image();
    neu.src = knopf.dataset.bild;
    neu.decode().catch(() => { /* Foto fehlt: die Karte zeigt es dann wie jedes andere fehlende Foto */ }).then(() => {
      if (knopf.getAttribute('aria-pressed') !== 'true') return;   // inzwischen eine andere Farbe angetippt
      const alt = foto.cloneNode();
      foto.removeAttribute('srcset');
      foto.src = knopf.dataset.bild;
      if (ruhig()) return;
      alt.className = 'm-foto-alt';
      foto.after(alt);
      alt.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, easing: 'ease-out' }).finished.then(() => alt.remove(), () => alt.remove());
    });
  }
  if (typeof document !== 'undefined') {
    document.addEventListener('click', (e) => {
      const knopf = e.target.closest('.m-karte-farben button');
      if (knopf) waehleFarbe(knopf);
    });
  }

  // ── 2. Warenkorb an der Seite ─────────────────────────────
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
    // Neu gezeichnet wird bei jedem Klick auf + und −: Scrollstand behalten und fertige Bilder weiterbenutzen, damit nichts springt oder blinkt
    const hoehe = fenster.open ? fenster.querySelector('.items').scrollTop : 0;
    const bilder = [...fenster.querySelectorAll('img')];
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
    fenster.querySelectorAll('img').forEach((neu) => {
      const i = bilder.findIndex((alt) => alt.src === neu.src);
      if (i >= 0) neu.replaceWith(bilder.splice(i, 1)[0]);
    });
    fenster.querySelector('.items').scrollTop = hoehe;
  }

  function klick(e) {
    if (e.target === fenster) { fenster.close(); return; }   // neben die Schublade getippt
    const knopf = e.target.closest('[data-tun]');
    if (!knopf) return;
    const { tun, nr } = knopf.dataset;
    if (tun === 'zu') { fenster.close(); return; }

    const korb = liesKorb();
    const artikel = korb[Number(nr)];
    if (tun === 'weg') stand.hinweis = '';   // bei + und − bleibt die Zeile stehen, sonst rutscht die Liste unter dem Finger weg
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
    (wieder || fenster.querySelector('[data-tun="zu"]')).focus({ preventScroll: true });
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

  // ── 3. Wunschliste und „Für später speichern“ ─────────────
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
    const foto = `<img class="m-foto" src="${esc(bild((farbe && farbe.image) || (p || e).image, 320))}" alt="" loading="lazy">`;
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

  // ── 4. Foto springt in die Tasche ─────────────────────────
  /**
   * Eine Kopie des Fotos fliegt zur Tasche, danach läuft fertig() (die Seite zählt dort hoch). Der Artikel muss vorher schon
   * gespeichert sein: Der Flug ist nur Anzeige. Gibt false zurück, wenn nichts fliegt; dann ruft die Seite fertig() selbst.
   */
  function wirfInTasche(foto, tasche, fertig) {
    if (!foto || !tasche || !foto.animate || ruhig()) return false;
    const von = foto.getBoundingClientRect();
    const nach = tasche.getBoundingClientRect();
    if (!von.width || !nach.width) return false;
    const flug = new Image();
    flug.src = foto.currentSrc || foto.src;
    flug.alt = '';
    flug.className = 'm-flug';
    flug.style.cssText = `left:${von.left}px;top:${von.top}px;width:${von.width}px;height:${von.height}px`;
    document.body.appendChild(flug);
    const x = nach.left + nach.width / 2 - von.left - von.width / 2;
    // Klappt der Kopf gerade erst auf, zählt der Platz, an dem die Tasche gleich steht
    const kopf = tasche.closest('.kopf-band');
    const eingeklappt = kopf ? Math.min(0, kopf.getBoundingClientRect().top) : 0;
    const y = nach.top - eingeklappt + nach.height / 2 - von.top - von.height / 2;
    const ende = () => {
      flug.remove();
      fertig();
      tasche.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.2)' }, { transform: 'scale(1)' }], { duration: 220, easing: 'ease-out' });
    };
    flug.animate([
      { transform: 'none' },
      { transform: `translate(${x * .45}px, ${y * .75 - 30}px) scale(.45)`, opacity: 1, offset: .55 },
      { transform: `translate(${x}px, ${y}px) scale(.08)`, opacity: .6 }
    ], { duration: 440, easing: 'cubic-bezier(.4, 0, .3, 1)' }).finished.then(ende, ende);
    return true;
  }

  /** Etwas lässt sich nicht laden: ein Satz und ein Knopf statt einer leeren Fläche. */
  function ladefehler(ort, satz) {
    ort.innerHTML = '<div class="m-ladefehler" role="alert"><p class="m-meldung m-meldung-fehler"><i class="bi bi-exclamation-circle" aria-hidden="true"></i>' +
      `<span>${esc(satz)}</span></p><button class="m-knopf m-knopf-rand" type="button">Neu laden</button></div>`;
    ort.querySelector('button').addEventListener('click', () => location.reload());
  }

  const api = { merkSchluessel, merkeArtikel, merkInKorb, merkZeile, kartenInfo, verlaufKarte, ladefehler, farbWahl, gewaehlteFarbe, passend, oeffneKorb, wirfInTasche };
  global.MaiosVerkauf = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
