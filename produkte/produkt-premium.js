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
    showNotif('In den Warenkorb gelegt');
  }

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
    const idx = w.findIndex(i => Number(i.id) === Number(p.id));
    if (idx >= 0) {
      w.splice(idx, 1);
      localStorage.setItem('wishlist', JSON.stringify(w));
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
  document.addEventListener('DOMContentLoaded', function () {
    initQty();
    bindButtons();
    initStickyBar();
    updateCartBadge();
    syncWishlistBtn();
    ensureProductsCached();      // Cache vorwärmen → schneller, synchroner Add
  });

})();
