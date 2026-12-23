/* ========================================================
   MAIOS PRODUKT PREMIUM — Shared Behaviour
   Kaufleiste · Hinweis · Cart ·
   Wishlist · Bundles · UI initialisierung

   WICHTIG: Cart/Wishlist nutzen dieselben localStorage-Keys
   wie der echte Shop ("cart" / "wishlist") und delegieren an
   window.addToCart (app.js) für korrektes Farb-/SKU-Handling.
   ======================================================== */

(function () {
  'use strict';

  /* --- Kurzer Hinweis unten (role="status", wird vorgelesen) --- */
  function showNotif(msg) {
    const el = document.getElementById('pp-notif');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 3200);
  }
  window.showNotif = showNotif;
  window.showNotification = showNotif;

  /* --- localStorage Helpers (SELBE Keys wie der echte Shop!) --- */
  function readCart() {
    try { return JSON.parse(localStorage.getItem('cart') || '[]'); }
    catch { return []; }
  }
  function cartCount() {
    return readCart().reduce((s, i) => s + (i.quantity || 1), 0);
  }
  function updateCartBadge() {
    const c = cartCount();
    document.querySelectorAll('.pp-cart-badge').forEach(b => {
      b.textContent = c;
      b.hidden = c === 0;
    });
  }
  window.updateCartBadge = updateCartBadge;

  function readWishlist() {
    try { return JSON.parse(localStorage.getItem('wishlist') || '[]'); }
    catch { return []; }
  }

  /* --- Produkte cachen, damit window.addToCart synchron läuft --- */
  function ensureProductsCached() {
    try {
      const ap = JSON.parse(localStorage.getItem('allProducts') || '[]');
      if (ap && ap.length) return Promise.resolve();
    } catch (e) { /* ignore */ }
    // Punkt 60: das gemeinsame Versprechen aus app.js, sonst wie bisher selbst holen.
    return (window.maiosProdukte ? window.maiosProdukte() : fetch('/products.json').then(r => r.json()))
      .then(p => { localStorage.setItem('allProducts', JSON.stringify(p)); })
      .catch(() => { /* offline → addToCart lädt selbst nach */ });
  }

  /* --- In den Warenkorb (delegiert an app.js, schreibt "cart") --- */
  function doAddToCart(qty) {
    const p = window.product;
    if (!p) return;
    const id = Number(p.id);

    if (typeof window.addProductToCart === 'function') {
      // addProductToCart(productsParam, productId) ist die kanonische app.js-Funktion:
      // sie liest die Farbe selbst via window.getSelectedColor() und schreibt in "cart".
      // (window.addToCart wird von color-cart-bridge.js überschrieben und erwartet ein
      //  Objekt — daher rufen wir die rohe Funktion direkt auf.)
      // Den Standard-Hinweis aus app.js unterdrücken — showNotif() unten meldet es.
      const origAlert = window.showAlert;
      window.showAlert = function () {};
      try {
        for (let i = 0; i < qty; i++) { window.addProductToCart([], id); }
      } finally {
        window.showAlert = origAlert;
      }
    } else {
      // Fallback: direkt in "cart" schreiben (ohne Farbe)
      const cart = readCart();
      const existing = cart.find(i => Number(i.id) === id && !i.selectedColor);
      if (existing) {
        existing.quantity = (existing.quantity || 1) + qty;
      } else {
        cart.push({
          id: p.id, name: p.name, price: p.price, image: p.image,
          slug: p.slug || '', quantity: qty, cartItemId: id + '-no-color'
        });
      }
      localStorage.setItem('cart', JSON.stringify(cart));
    }

    updateCartBadge();
    setTimeout(updateCartBadge, 150);
    setTimeout(updateCartBadge, 500);
    zeigeKorb('In den Warenkorb gelegt');
  }

  /* --- Warenkorb an der Seite (verkauf.js); kann der Browser das nicht, nur der kurze Hinweis --- */
  function zeigeKorb(hinweis) {
    const p = window.product;
    return ensureProductsCached().then(() => {
      let produkte = [];
      try { produkte = JSON.parse(localStorage.getItem('allProducts') || '[]'); } catch { /* ohne Vorschläge */ }
      const offen = window.MaiosVerkauf.oeffneKorb({ produkte, zuerst: p && p.id, hinweis });
      if (!offen && hinweis) showNotif(hinweis);
      return offen;
    });
  }
  window.zeigeKorb = zeigeKorb;

  function addToCartAction(qty) {
    qty = Math.max(1, qty || 1);
    ensureProductsCached().then(() => doAddToCart(qty));
  }
  window.addToCartAction = addToCartAction;

  /* --- Wunschliste (schreibt "wishlist", Shape wie app.js) --- */
  function syncWishlistBtn() {
    const p = window.product;
    if (!p) return;
    const btn = document.getElementById('wishlistBtn') || document.querySelector('.pp-wish-btn');
    if (!btn) return;
    const drin = readWishlist().some(i => Number(i.id) === Number(p.id));
    btn.innerHTML = `<i class="bi ${drin ? 'bi-heart-fill' : 'bi-heart'}" aria-hidden="true"></i>`;
    btn.setAttribute('aria-pressed', String(drin));
  }

  function toggleWishlistAction() {
    const p = window.product;
    if (!p) return;
    const w = readWishlist();
    const ohne = w.filter(i => Number(i.id) !== Number(p.id));   // vom Warenkorb können zwei Farben gespeichert sein
    if (ohne.length < w.length) {
      localStorage.setItem('wishlist', JSON.stringify(ohne));
      showNotif('Von der Wunschliste entfernt');
    } else {
      w.push({
        id: p.id, name: p.name, price: p.price,
        image: p.image, description: p.description || ''
      });
      localStorage.setItem('wishlist', JSON.stringify(w));
      showNotif('Auf der Wunschliste gespeichert');
    }
    syncWishlistBtn();
  }
  window.toggleWishlistAction = toggleWishlistAction;

  /* --- Mengen-Steuerung --- */
  function getQtyValue() {
    const input = document.getElementById('pp-qty') || document.querySelector('.pp-qty-input');
    return input ? Math.max(1, parseInt(input.value, 10) || 1) : 1;
  }

  function updatePriceDisplay(qty) {
    const p = window.product;
    if (!p) return;
    const q = qty || getQtyValue();
    const totalPrice = (p.price * q).toFixed(2).replace('.', ',') + ' €';
    document.querySelectorAll('.pp-price-current').forEach(el => { el.textContent = totalPrice; });
  }
  window.updatePriceDisplay = updatePriceDisplay;

  function initQty() {
    const input = document.getElementById('pp-qty') || document.querySelector('.pp-qty-input');
    const plus  = document.getElementById('pp-qty-plus');
    const minus = document.getElementById('pp-qty-minus');
    if (!input) return;
    if (plus)  plus.addEventListener('click',  () => { input.value = getQtyValue() + 1; updatePriceDisplay(); });
    if (minus) minus.addEventListener('click', () => { input.value = Math.max(1, getQtyValue() - 1); updatePriceDisplay(); });
    input.addEventListener('change', () => { if (getQtyValue() < 1) input.value = 1; updatePriceDisplay(); });
    input.addEventListener('input',  () => updatePriceDisplay());
  }

  /* --- Button-Bindung --- */
  function bindButtons() {
    const cartBtn = document.getElementById('cartBtn');
    if (cartBtn) cartBtn.addEventListener('click', () => addToCartAction(getQtyValue()));

    const wishBtn = document.getElementById('wishlistBtn') || document.querySelector('.pp-wish-btn');
    if (wishBtn) wishBtn.addEventListener('click', toggleWishlistAction);
  }

  /* --- Vergleichen und Teilen: eine Zeile unter dem Kaufknopf --- */
  function initMehr() {
    const p = window.product;
    const kauf = document.querySelector('.pp-ctas-row');
    if (!p || !kauf) return;
    kauf.insertAdjacentHTML('afterend', `
      <div class="pp-mehr">
        <button class="m-knopf m-knopf-text" id="vergleichBtn" type="button" aria-pressed="false"><i class="bi bi-layout-three-columns" aria-hidden="true"></i> <span>Vergleichen</span></button>
        <button class="m-knopf m-knopf-text" id="teilenBtn" type="button" aria-expanded="false" aria-controls="teilenWege"><i class="bi bi-share" aria-hidden="true"></i> Teilen</button>
        <a class="m-link pp-zum-vergleich" id="zumVergleich" href="/infos/vergleichen.html" hidden></a>
        <div class="m-knopf-reihe pp-teilen" id="teilenWege" hidden></div>
      </div>`);
    initVergleich(Number(p.id));
    initTeilen(p.name);
  }

  // Gleicher Speicher und gleiche Obergrenze wie stoebern.js (infos/vergleichen.html)
  function initVergleich(id) {
    const knopf = document.getElementById('vergleichBtn');
    const link = document.getElementById('zumVergleich');
    const lies = () => {
      try {
        const liste = JSON.parse(localStorage.getItem('maios_vergleich') || '[]');
        return Array.isArray(liste) ? liste.map(Number) : [];
      } catch { return []; }
    };
    function zeige() {
      const ids = lies();
      const drin = ids.includes(id);
      knopf.setAttribute('aria-pressed', String(drin));
      knopf.querySelector('span').textContent = drin ? 'Im Vergleich' : 'Vergleichen';
      link.hidden = !ids.length;
      link.textContent = `Zum Vergleich (${ids.length})`;
    }
    knopf.addEventListener('click', () => {
      const ids = lies();
      const drin = ids.includes(id);
      if (!drin && ids.length >= 3) { showNotif('Im Vergleich sind schon drei Produkte'); return; }
      try {
        localStorage.setItem('maios_vergleich', JSON.stringify(drin ? ids.filter((i) => i !== id) : [...ids, id]));
      } catch { showNotif('Dein Browser speichert die Auswahl nicht'); return; }
      zeige();
      showNotif(drin ? 'Aus dem Vergleich entfernt' : 'Zum Vergleich dazugenommen');
    });
    window.addEventListener('pageshow', zeige);   // auch nach „Zurück“ von der Vergleichsseite
    zeige();
  }

  // Am Handy das Teilen-Menü des Geräts, sonst drei einfache Wege. Geteilt wird die Adresse ohne Parameter.
  function initTeilen(name) {
    const knopf = document.getElementById('teilenBtn');
    const wege = document.getElementById('teilenWege');
    const url = location.origin + location.pathname;
    const text = encodeURIComponent(`${name} bei Maios: ${url}`);
    wege.innerHTML = `
      <a class="m-knopf m-knopf-rand" href="https://wa.me/?text=${text}" target="_blank" rel="noopener noreferrer"><i class="bi bi-whatsapp" aria-hidden="true"></i> WhatsApp</a>
      <a class="m-knopf m-knopf-rand" href="mailto:?subject=${encodeURIComponent(name)}&body=${text}"><i class="bi bi-envelope" aria-hidden="true"></i> E-Mail</a>
      <button class="m-knopf m-knopf-rand" type="button"><i class="bi bi-link-45deg" aria-hidden="true"></i> Link kopieren</button>`;
    wege.querySelector('button').addEventListener('click', () => {
      Promise.resolve().then(() => navigator.clipboard.writeText(url))
        .then(() => showNotif('Link kopiert'))
        .catch(() => showNotif('Kopieren geht hier nicht, nimm die Adresse oben im Browser'));
    });
    const klappen = () => {
      wege.hidden = !wege.hidden;
      knopf.setAttribute('aria-expanded', String(!wege.hidden));
    };
    knopf.addEventListener('click', () => {
      if (!navigator.share || !matchMedia('(pointer: coarse)').matches) { klappen(); return; }
      navigator.share({ title: name, url }).catch((e) => { if (e.name !== 'AbortError') klappen(); });
    });
  }

  /* --- Geschätzter Lieferzeitraum unter dem Preis --- */
  function initLieferweg() {
    const p = window.product;
    const preis = document.querySelector('.pp-price-hint');
    const wann = p && p.inStock !== false && window.MaiosVerkauf.lieferFenster(p.shippingTime);
    if (!preis || !wann) return;
    preis.insertAdjacentHTML('afterend', `
      <dl class="pp-lieferweg">
        <div><dt>Bestellt</dt><dd>Heute</dd></div>
        <div><dt>Ab Lager</dt><dd>Deutschland</dd></div>
        <div><dt>Geschätzt bei dir</dt><dd>${wann}</dd></div>
      </dl>`);
  }

  /* --- „Mehr aus …“: Merkmal und Farben auf die fest eingebauten Karten --- */
  function initKarten() {
    if (!window.__maiosProdukte) return;
    window.__maiosProdukte.then((produkte) => {
      document.querySelectorAll('.m-karten .m-karte-link').forEach((link) => {
        const p = produkte.find((x) => link.getAttribute('href') === `/produkte/${x.slug}.html`);
        const name = link.querySelector('.m-karte-name');
        if (p && name) name.insertAdjacentHTML('afterend', window.MaiosVerkauf.kartenInfo(p));
      });
    }).catch(() => { /* Karten bleiben ohne Zusatz */ });
  }

  /* --- „Schau genauer hin“: Punkte auf dem Foto (Feld „punkte“) und Größenvergleich (Feld „masse“) --- */
  // Übliche Maße zum Vergleichen, Breite × Höhe in cm. Je Produkt zwei davon, passend zu seiner Größe.
  const VERGLEICH = [
    { name: 'Bankkarte', b: 8.6, h: 5.4 },
    { name: 'Handy', b: 7.2, h: 14.7 },
    { name: 'Blatt A4', b: 21, h: 29.7 }
  ];

  function initGenauer() {
    if (!window.product || !window.__maiosProdukte) return;
    window.__maiosProdukte.then((produkte) => {
      const p = produkte.find((x) => Number(x.id) === Number(window.product.id));
      const vor = document.querySelector('.pp-details');
      if (!p || !vor || !(p.punkte || p.masse)) return;
      vor.insertAdjacentHTML('beforebegin', `
        <div class="m-abschnitt pp-genauer">
          ${p.punkte ? `<section aria-labelledby="genauer">
            <h2 class="m-titel" id="genauer">Schau genauer hin</h2>
            <p>Tippe auf einen Punkt.</p>
            <div class="pp-punkte"><img src="${encodeURI('/' + p.image)}?w=640" alt="${p.name}" loading="lazy">${p.punkte.map((q, i) =>
              `<button type="button" style="left:${q.x}%;top:${q.y}%" aria-label="Punkt ${i + 1}: ${q.titel}" aria-pressed="false"><span>${i + 1}</span></button>`).join('')}</div>
            <div class="pp-punkt-text" role="status"></div>
          </section>` : ''}
          ${p.masse ? `<section aria-labelledby="groesse">
            <h2 class="m-titel" id="groesse">So groß ist es wirklich</h2>
            <p>Im gleichen Maßstab gezeichnet.</p>
            <div class="m-chips" role="group" aria-label="Vergleichen mit"></div>
            <div class="pp-groesse"></div>
          </section>` : ''}
        </div>`);
      if (p.punkte) initPunkte(p.punkte);
      if (p.masse) initGroesse(p.masse);
    }).catch(() => { /* ohne Produktliste bleibt der Abschnitt weg */ });
  }

  function initPunkte(punkte) {
    const knoepfe = [...document.querySelectorAll('.pp-punkte button')];
    const text = document.querySelector('.pp-punkt-text');
    const zeige = (n) => {
      knoepfe.forEach((k, i) => k.setAttribute('aria-pressed', String(i === n)));
      text.innerHTML = `<span class="m-meta">Punkt ${n + 1}</span><h3>${punkte[n].titel}</h3><p>${punkte[n].text}</p>`;
    };
    knoepfe.forEach((k, i) => k.addEventListener('click', () => zeige(i)));
    zeige(0);
  }

  function initGroesse(m) {
    const auswahl = Math.max(m.b, m.h) < 20 ? VERGLEICH.slice(0, 2) : VERGLEICH.slice(1);
    const reihe = document.querySelector('.pp-genauer .m-chips');
    const bild = document.querySelector('.pp-groesse');
    const cm = (zahl) => String(zahl).replace('.', ',');
    const was = m.was || 'Produkt';
    const mass = m.form === 'kreis' ? `${cm(m.b)} cm Durchmesser` : `${cm(m.b)} × ${cm(m.h)} cm`;
    const zeige = (n) => {
      const v = auswahl[n];
      const s = Math.min(300 / (m.b + v.b), 240 / Math.max(m.h, v.h));   // Bildpunkte je cm
      const luft = 30;
      const breite = (m.b + v.b) * s + luft;
      const links = (380 - breite) / 2;
      const boden = Math.max(m.h, v.h) * s + 16;
      const x2 = links + m.b * s + luft;
      // Beschriftung mittig unter der Form, aber nie über den Rand und nie ineinander
      const t1 = Math.max(60, links + m.b * s / 2);
      const t2 = Math.min(320, Math.max(t1 + 130, x2 + v.b * s / 2));
      const ecke = (x, b, h, klasse) => `<rect class="${klasse}" x="${x}" y="${boden - h * s}" width="${b * s}" height="${h * s}" rx="4"/>`;
      bild.innerHTML = `<svg viewBox="0 0 380 ${boden + 46}" role="img" aria-label="${was}, ${mass}, neben ${v.name}, ${cm(v.b)} × ${cm(v.h)} cm">
        ${m.form === 'kreis' ? `<circle class="ist" cx="${links + m.b * s / 2}" cy="${boden - m.b * s / 2}" r="${m.b * s / 2}"/>` : ecke(links, m.b, m.h, 'ist')}
        ${ecke(x2, v.b, v.h, 'neben')}
        <text x="${t1}" y="${boden + 20}">${was}</text><text class="mass" x="${t1}" y="${boden + 38}">${cm(m.b)}${m.form === 'kreis' ? '' : ' × ' + cm(m.h)} cm</text>
        <text x="${t2}" y="${boden + 20}">${v.name}</text><text class="mass" x="${t2}" y="${boden + 38}">${cm(v.b)} × ${cm(v.h)} cm</text></svg>`;
      [...reihe.children].forEach((k, i) => k.setAttribute('aria-pressed', String(i === n)));
    };
    reihe.innerHTML = auswahl.map((v) => `<button class="m-chip" type="button">${v.name}</button>`).join('');
    [...reihe.children].forEach((k, i) => k.addEventListener('click', () => zeige(i)));
    zeige(0);
  }

  /* --- Tasche im Kopf klappt den Warenkorb auf; mit Strg/Umschalt oder ohne JavaScript bleibt sie ein Link --- */
  function initTasche() {
    const tasche = document.querySelector('.m-kopf a[href="/cart.html"]');
    if (!tasche) return;
    tasche.addEventListener('click', (e) => {
      if (e.button || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      zeigeKorb('').then((offen) => { if (!offen) location.href = tasche.href; });
    });
    document.addEventListener('maios:korb', updateCartBadge);
  }

  /* --- Kaufleiste am Handy: sichtbar, solange der Kaufknopf der Seite es nicht ist --- */
  function initStickyBar() {
    const bar = document.getElementById('pp-sticky');
    if (!bar) return;
    const anchor = document.getElementById('cartBtn');
    const stickyBtn = bar.querySelector('.pp-sticky-btn');
    if (stickyBtn) stickyBtn.addEventListener('click', () => addToCartAction(getQtyValue()));

    if (!anchor || !('IntersectionObserver' in window)) return;
    const obs = new IntersectionObserver(entries => {
      entries.forEach(e => bar.classList.toggle('pp-sticky-show', !e.isIntersecting));
    });
    obs.observe(anchor);
  }

  /* --- Bundles (Fallback, falls bundle-images-final.js nicht greift) --- */
  function renderBundles(bundles) {
    const section = document.getElementById('bundle-section');
    if (!section) return;
    if (!bundles || !bundles.length) { section.style.display = 'none'; return; }

    const p = window.product;
    const einzelpreis = p ? p.price : 0;

    const html = bundles.map((b, i) => {
      const totalPrice = (einzelpreis * b.quantity + (b.extraCost || 0)).toFixed(2);
      const saving = b.saving ? `${b.saving}` : '';
      return `
      <div class="bundle-card${i === 0 ? ' selected' : ''}" data-bundle="${i}" onclick="selectBundle(Number(this.dataset.bundle))">
        <input class="bundle-radio" type="radio" name="bundle" ${i === 0 ? 'checked' : ''}
               aria-label="${(b.title || b.quantity + 'x ' + (p ? p.name : '')).replace(/"/g, '&quot;')}">
        <div class="bundle-info">
          <div class="bundle-title">${b.title || b.quantity + 'x ' + (p ? p.name : '')}</div>
          <div class="bundle-prices">€${totalPrice}</div>
          ${saving ? `<div class="bundle-total bundle-savings">Du sparst ${saving}</div>` : ''}
        </div>
      </div>`;
    }).join('');

    section.innerHTML = `
      <div class="bundle-box">
        <div class="bundle-header">🎁 SPARANGEBOTE</div>
        ${html}
        <button class="bundle-add-btn" onclick="addBundleToCart()">
          <i class="bi bi-bag-plus-fill"></i> Bundle in den Warenkorb
        </button>
      </div>`;
    section.style.display = '';
  }
  window.renderBundles = renderBundles;

  window.selectBundle = function (idx) {
    document.querySelectorAll('.bundle-card').forEach((c, i) => {
      c.classList.toggle('selected', i === idx);
      const r = c.querySelector('.bundle-radio');
      if (r) r.checked = (i === idx);
    });
  };

  window.addBundleToCart = function () {
    const card = document.querySelector('.bundle-card.selected');
    if (!card) return;
    const price = card.querySelector('.bundle-prices')?.textContent?.replace('€', '').trim();
    const title = card.querySelector('.bundle-title')?.textContent?.trim();
    const p = window.product;
    if (!p) return;
    const cart = readCart();
    cart.push({
      id: p.id,
      name: title || p.name,
      price: parseFloat(price) || p.price,
      image: p.image,
      slug: p.slug || '',
      quantity: 1,
      isBundle: true,
      cartItemId: p.id + '-bundle-' + Date.now()
    });
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartBadge();
    showNotif('In den Warenkorb gelegt');
  };

  /* --- Init --- */
  initLieferweg();
  initMehr();   // sofort, das Skript steht am Seitenende: sonst rutscht der Paketschein beim Laden nach unten
  document.addEventListener('DOMContentLoaded', function () {
    initQty();
    bindButtons();
    initStickyBar();
    initTasche();
    initKarten();
    initGenauer();
    updateCartBadge();
    syncWishlistBtn();
    ensureProductsCached();      // Cache vorwärmen → schneller, synchroner Add
  });

})();
