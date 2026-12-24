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

  /* --- „Mehr aus …“: Die Karten stehen fest im HTML und wissen nichts von einer Sperre. Erst gesperrte Produkte gegen
         lieferbare derselben Kategorie tauschen, dann Merkmal und Farben dazu --- */
  /** undefined = Karte bleibt, ein Produkt = kommt an ihre Stelle, null = Karte entfällt */
  function kartenAuswahl(slugs, produkte, eigeneId) {
    let frei = produkte.filter((x) => x.inStock !== false && Number(x.id) !== eigeneId && !slugs.includes(x.slug));
    return slugs.map((slug) => {
      const p = produkte.find((x) => x.slug === slug);
      if (!p || p.inStock !== false) return undefined;
      const passend = frei.filter((x) => x.category === p.category);
      const neu = passend[eigeneId % passend.length] || null;   // je Seite ein anderer Anfang
      frei = frei.filter((x) => x !== neu);
      return neu;
    });
  }

  function tauscheKarten(produkte) {
    const links = [...document.querySelectorAll('.m-karten .m-karte-link')];
    const slugs = links.map((link) => link.getAttribute('href').replace(/^\/produkte\/|\.html$/g, ''));
    kartenAuswahl(slugs, produkte, Number(document.body.dataset.productId)).forEach((neu, i) => {
      if (neu === undefined) return;
      if (!neu) { links[i].parentNode.remove(); return; }
      links[i].href = `/produkte/${neu.slug}.html`;
      links[i].querySelector('img').src = `${encodeURI(`/${neu.image}`)}?w=320`;
      links[i].querySelector('.m-karte-nr').textContent = `Nr. ${String(neu.id).padStart(3, '0')}`;
      links[i].querySelector('.m-karte-name').textContent = neu.name;
      links[i].querySelector('.m-preis').textContent = `${Number(neu.price).toFixed(2).replace('.', ',')} €`;
    });
  }

  function initKarten() {
    if (!window.__maiosProdukte) return;
    window.__maiosProdukte.then((produkte) => {
      tauscheKarten(produkte);
      document.querySelectorAll('.m-karten .m-karte-link').forEach((link) => {
        const p = produkte.find((x) => link.getAttribute('href') === `/produkte/${x.slug}.html`);
        const name = link.querySelector('.m-karte-name');
        if (!p || !name) return;
        name.insertAdjacentHTML('afterend', window.MaiosVerkauf.kartenInfo(p));
        const farben = window.MaiosVerkauf.farbWahl(p);
        if (!farben) return;
        link.insertAdjacentHTML('afterend', farben);
        link.parentNode.append(link.querySelector('.m-karte-fuss'));   // Preis wieder unter die Farben
      });
    }).catch(() => { /* Karten bleiben ohne Zusatz */ });
  }

  /* --- „Kürzlich angesehen“: gemerkt wird nur mit „Alle akzeptieren“ im Cookie-Banner, gezeigt, was schon da ist.
         Dieselbe Liste wie auf der Startseite (home.js) --- */
  function initZuletzt() {
    if (!window.product || !window.__maiosProdukte) return;
    const id = Number(window.product.id);
    let ids = [];
    try { ids = JSON.parse(localStorage.getItem('maios_recent') || '[]'); } catch { /* unlesbar: leer anfangen */ }
    ids = (Array.isArray(ids) ? ids : []).filter((x) => typeof x === 'number' && x !== id);
    if (window.MaiosConsent && window.MaiosConsent.allowsTracking()) {
      try { localStorage.setItem('maios_recent', JSON.stringify([id, ...ids].slice(0, 12))); } catch { /* voll oder gesperrt */ }
    }
    const vor = document.querySelector('[aria-labelledby="aehnlich"]');
    if (!vor || !ids.length) return;
    window.__maiosProdukte.then((produkte) => {
      const karten = ids.map((x) => produkte.find((p) => Number(p.id) === x)).filter(Boolean).slice(0, 10);
      if (!karten.length) return;
      vor.insertAdjacentHTML('afterend', `
        <section class="m-abschnitt" aria-labelledby="zuletzt">
          <div class="m-abschnitt-kopf"><h2 class="m-titel" id="zuletzt">Kürzlich angesehen</h2></div>
          <div class="verlauf">${karten.map(window.MaiosVerkauf.verlaufKarte).join('')}</div>
        </section>`);
    }).catch(() => { /* ohne Produktliste kein Streifen */ });
  }

  /* --- „Licht aus“: Lampen mit einem Foto im Dunkeln (Feld „nacht“). Alles außer dem Abschnitt wird dunkel --- */
  function initNacht() {
    if (!window.product || !window.__maiosProdukte) return;
    window.__maiosProdukte.then((produkte) => {
      const p = produkte.find((x) => Number(x.id) === Number(window.product.id));
      const vor = document.querySelector('.pp-details');
      if (!p || !vor || !p.nacht) return;
      vor.insertAdjacentHTML('beforebegin', `
        <div class="pp-schleier"></div>
        <section class="m-abschnitt pp-nacht" aria-labelledby="nacht">
          <div class="pp-nacht-foto"><img class="pp-nacht-schein" src="/${encodeURI(p.nacht)}" alt="" loading="lazy"><img src="/${encodeURI(p.nacht)}" alt="${p.name} im Dunkeln" width="720" height="720" loading="lazy"></div>
          <div>
            <h2 class="m-titel" id="nacht">So wirkt es im Dunkeln</h2>
            <p>Mach das Licht im Raum aus.</p>
            <button class="m-knopf m-knopf-rand" type="button">Licht im Raum aus</button>
          </div>
        </section>`);
      const teil = document.querySelector('.pp-nacht');
      const knopf = teil.querySelector('button');
      const dunkel = (an) => {
        document.documentElement.classList.toggle('pp-dunkel', an);
        knopf.textContent = an ? 'Licht im Raum an' : 'Licht im Raum aus';
      };
      const hell = () => { if (document.documentElement.classList.contains('pp-dunkel')) dunkel(false); };
      knopf.addEventListener('click', () => dunkel(!document.documentElement.classList.contains('pp-dunkel')));
      // Niemand soll im Dunkeln stehen bleiben: daneben tippen, Escape, wegscrollen oder mit Tab weitergehen macht hell
      document.querySelector('.pp-schleier').addEventListener('click', hell);
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') hell(); }, true);   // Capture: keyboard-shortcuts.js fängt Escape sonst ab
      document.addEventListener('focusin', (e) => { if (!teil.contains(e.target)) hell(); });
      new IntersectionObserver((e) => { if (e[e.length - 1].intersectionRatio < .3) hell(); }, { threshold: .3 }).observe(teil);
    }).catch(() => { /* ohne Produktliste bleibt der Abschnitt weg */ });
  }

  /* --- „Schau genauer hin“: Punkte auf dem Foto (Feld „punkte“) --- */
  function initGenauer() {
    if (!window.product || !window.__maiosProdukte) return;
    window.__maiosProdukte.then((produkte) => {
      const p = produkte.find((x) => Number(x.id) === Number(window.product.id));
      const vor = document.querySelector('.pp-details');
      if (!p || !vor || !p.punkte) return;
      if (document.body.classList.contains('pp-neu')) { zeigePlan(p); return; }
      vor.insertAdjacentHTML('beforebegin', `
        <section class="m-abschnitt pp-genauer" aria-labelledby="genauer">
          <h2 class="m-titel" id="genauer">Schau genauer hin</h2>
          <p>Tippe auf einen Punkt.</p>
          <div class="pp-genauer-innen">
            <div class="pp-punkte"><img src="${encodeURI('/' + p.image)}?w=640" alt="${p.name}" loading="lazy">${p.punkte.map((q, i) =>
              `<button type="button" style="left:${q.x}%;top:${q.y}%" aria-label="Punkt ${i + 1}: ${q.titel}" aria-pressed="false"><span>${i + 1}</span></button>`).join('')}</div>
            <div class="pp-punkt-text" role="status"></div>
          </div>
        </section>`);
      initPunkte(p.punkte);
    }).catch(() => { /* ohne Produktliste bleibt der Abschnitt weg */ });
  }

  /* --- Neue Produktseite (Probe, body.pp-neu): Foto in der Mitte, alle Erklärungen stehen daneben, eine Linie führt zum
         Punkt. Ersetzt „Auf einen Blick“. Gestaltung: produkt-neu.css --- */
  /** Verteilt die Punkte auf links und rechts: genug Abstand untereinander, beide Seiten gleich voll, dann kurze Linien */
  function planSeiten(punkte) {
    let beste = null;
    for (let bits = 0; bits < 2 ** punkte.length; bits++) {
      const seiten = punkte.map((_, i) => (bits >> i & 1 ? 'rechts' : 'links'));
      let abstand = 100;
      punkte.forEach((a, i) => punkte.forEach((b, j) => {
        if (i < j && seiten[i] === seiten[j]) abstand = Math.min(abstand, Math.abs(a.y - b.y));
      }));
      const linien = punkte.reduce((summe, q, i) => summe + (seiten[i] === 'links' ? q.x : 100 - q.x), 0);
      const schief = Math.abs(seiten.filter((s) => s === 'links').length * 2 - punkte.length);
      const wert = Math.min(abstand, 20) * 1000 - schief * 200 - linien;   // ab 20 % Abstand passt jeder Text
      if (!beste || wert > beste.wert) beste = { wert, seiten };
    }
    return beste.seiten;
  }

  function zeigePlan(p) {
    const blick = document.querySelector('[aria-labelledby="blick"]');
    if (!blick) return;
    const seiten = planSeiten(p.punkte);
    const bild = encodeURI('/' + p.image);
    blick.querySelector('.pp-blick').outerHTML = `
      <div class="pp-plan"><div class="pp-plan-innen">
        <div class="pp-plan-foto"><img src="${bild}?w=640" srcset="${bild}?w=640 1x, ${bild} 2x" alt="${p.name}" loading="lazy">${p.punkte.map((q, i) =>
          `<button type="button" style="left:${q.x}%;top:${q.y}%" aria-label="Punkt ${i + 1}: ${q.titel}" aria-pressed="false"><span>${i + 1}</span></button>`).join('')}</div>
        <ol class="m-liste">${p.punkte.map((q, i) =>
          `<li class="pp-plan-${seiten[i]}" style="--x:${q.x};--y:${q.y}"><span class="pp-plan-nr" aria-hidden="true">${i + 1}</span><h3>${q.titel}</h3><p>${q.text}</p></li>`).join('')}</ol>
      </div></div>`;
    const knoepfe = [...document.querySelectorAll('.pp-plan button')];
    const texte = [...document.querySelectorAll('.pp-plan li')];
    knoepfe.forEach((k, n) => k.addEventListener('click', () => {
      knoepfe.forEach((x, i) => x.setAttribute('aria-pressed', String(i === n)));
      texte.forEach((x, i) => x.classList.toggle('gewaehlt', i === n));
    }));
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
  initMehr();   // sofort, das Skript steht am Seitenende: sonst rutscht der Paketschein beim Laden nach unten
  document.addEventListener('DOMContentLoaded', function () {
    initQty();
    bindButtons();
    initStickyBar();
    initTasche();
    initKarten();
    initNacht();
    initGenauer();
    initZuletzt();
    updateCartBadge();
    syncWishlistBtn();
    ensureProductsCached();      // Cache vorwärmen → schneller, synchroner Add
  });

})();
