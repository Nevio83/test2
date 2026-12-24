// Passt gut dazu — Amazon-Style FBT Section. Die Auswahl ist von Hand gepflegt
// ("passtDazu" in products.json), nicht aus echten Bestellungen. Deshalb steht hier
// NICHT "Häufig zusammen gekauft": das wäre eine erfundene Angabe.
console.log('🎁 Bundle Images Final (FBT) geladen');

let bundleSystemInitialized = false;

// Wird von der Produktseite aufgerufen (setTimeout 400ms nach DOMContentLoaded)
window.renderBundlesWithImages = async function () {
  if (bundleSystemInitialized) return;
  bundleSystemInitialized = true;

  const section = document.getElementById('bundle-section');
  if (!section) return;

  const current = window.product;
  if (!current) return;

  // Produkte laden (aus Cache oder products.json)
  let all = [];
  try {
    // Punkt 60: das gemeinsame Versprechen aus app.js (die Seite hat die Liste schon geladen), sonst selbst holen.
    // Der Zwischenspeicher ist nur der Ersatz: Er kann von einem früheren Besuch stammen, ohne „passtDazu“.
    try {
      all = window.maiosProdukte
        ? await window.maiosProdukte()
        : await fetch('/products.json').then((r) => r.json());
      localStorage.setItem('allProducts', JSON.stringify(all));
    } catch (e) {
      all = JSON.parse(localStorage.getItem('allProducts') || '[]');
    }
  } catch (e) {
    console.warn('⚠️ FBT: products.json konnte nicht geladen werden', e);
    return;
  }

  // Kandidaten:
  // ALI-Produkte (werden im Shop gefiltert) und nicht lieferbare Produkte ausschließen
  const others  = all.filter(p => Number(p.id) !== Number(current.id) && !(p.sku && p.sku.startsWith('ALI')) && p.inStock !== false);
  // Zwei Vorschläge: erst "passtDazu" in seiner Reihenfolge, fehlt einer, aus derselben Kategorie auffüllen
  const eintrag = all.find(p => Number(p.id) === Number(current.id)) || {};
  const gewaehlt = (eintrag.passtDazu || []).map(id => others.find(p => Number(p.id) === Number(id))).filter(Boolean);
  const reserve = others.filter(p => p.category === current.category && !gewaehlt.includes(p));
  const picks = [current, ...gewaehlt.concat(reserve).slice(0, 2)];
  if (picks.length < 2) return;

  // Ist das Produkt dieser Seite selbst gerade nicht lieferbar, bleibt es aus dem Set
  if (all.some(p => Number(p.id) === Number(current.id) && p.inStock === false)) picks.shift();

  renderFBT(section, picks);
};

/**
 * Text fuer ein HTML-Attribut absichern. Produktnamen kommen aus
 * products.json und sind damit vertrauenswuerdig — ein Anfuehrungszeichen im
 * Namen wuerde das Attribut aber trotzdem zerreissen und die Kachel zerlegen.
 */
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

function imgPath(p) {
  if (!p.image) return '';
  // Produktseite liegt in /produkte/ → Bilder sind relativ zum Root
  const pfad = p.image.startsWith('../') ? p.image : '../' + p.image;
  // Diese Kacheln sind 89 px breit, die Quellen bis 800 — geladen wurde also
  // das Neunfache der noetigen Bildpunkte. 320 deckt 89 px auch auf feinen
  // Displays ab (Liste der erlaubten Breiten in server.js).
  return /^data:|\?w=/.test(pfad) ? pfad : pfad + (pfad.includes('?') ? '&' : '?') + 'w=320';
}

function eur(n) { return (Number(n) || 0).toFixed(2).replace('.', ',') + ' €'; }

function renderFBT(section, products) {
  const total = products.reduce((s, p) => s + (p.price || 0), 0);

  const itemsHtml = products.map((p, i) => `
    <li class="fbt-card">
      <label class="fbt-wahl">
        <input class="fbt-check" type="checkbox" checked data-id="${p.id}" data-price="${p.price || 0}"
               aria-label="${esc(p.name)} mitbestellen">
        <span aria-hidden="true">Nr. ${String(p.id).padStart(3, '0')}</span>
      </label>
      <a class="fbt-link" href="/produkte/${p.slug || ('#')}.html"${i === 0 ? ' aria-current="page"' : ''}>
        <img class="fbt-img" src="${imgPath(p)}" alt="" loading="lazy">
        <span class="fbt-name">${esc(p.name)}</span>
        <span class="m-preis fbt-price">${eur(p.price)}</span>
      </a>
    </li>
  `).join('');

  section.innerHTML = `
    <div class="m-abschnitt-kopf"><h2 class="m-titel">Passt gut dazu</h2></div>
    <div class="fbt-body">
      <ul class="m-liste fbt-items">${itemsHtml}</ul>
      <div class="fbt-summary">
        <p class="m-meta fbt-count" aria-live="polite">${products.length} Artikel ausgewählt</p>
        <p class="fbt-summe"><span>Zusammen</span> <span class="m-preis" id="fbt-total">${eur(total)}</span></p>
        <button class="m-knopf m-knopf-rand" id="fbt-add-all" type="button">
          <i class="bi bi-bag" aria-hidden="true"></i> Auswahl in den Warenkorb
        </button>
      </div>
    </div>
  `;

  // display:none entfernen
  section.style.display = '';
  injectFBTStyles();
  bindFBTEvents(section, products);
}

function bindFBTEvents(section, products) {
  // Checkboxen → Gesamtpreis aktualisieren
  section.querySelectorAll('.fbt-check').forEach(cb => {
    cb.addEventListener('change', () => updateFBTTotal(section));
  });

  // "Auswahl in den Warenkorb"
  const btn = section.querySelector('#fbt-add-all');
  if (btn) btn.addEventListener('click', () => addFBTToCart(section, products));
}

function updateFBTTotal(section) {
  let total = 0;
  let count = 0;
  section.querySelectorAll('.fbt-check:checked').forEach(cb => {
    total += parseFloat(cb.dataset.price || 0);
    count++;
  });
  const el = section.querySelector('#fbt-total');
  if (el) el.textContent = eur(total);
  const countEl = section.querySelector('.fbt-count');
  if (countEl) countEl.textContent = count + ' Artikel ausgewählt';
}

function addFBTToCart(section, products) {
  const checked = [...section.querySelectorAll('.fbt-check:checked')].map(cb => Number(cb.dataset.id));
  if (!checked.length) {
    if (window.showNotif) window.showNotif('Bitte mindestens ein Produkt auswählen');
    return;
  }
  const toAdd = products.filter(p => checked.includes(Number(p.id)));

  // Schreibe direkt in "cart" (gleiche Keys wie der echte Shop)
  let cart = [];
  try { cart = JSON.parse(localStorage.getItem('cart') || '[]'); } catch (e) { cart = []; }

  // Mit Farben: beim Produkt dieser Seite die gewählte, bei den anderen die erste (die vom Foto).
  // Ohne Farbe setzt der Warenkorb die erste ein, auch wenn hier eine andere gewählt war.
  const gewaehlt = window.getSelectedColor && window.getSelectedColor();
  toAdd.forEach(p => {
    const farbe = (Number(p.id) === Number(window.product.id) && gewaehlt) || (p.colors || [])[0];
    cart = MaiosVerkauf.merkInKorb(cart, { farbe: farbe && farbe.name },
      { id: p.id, name: p.name, price: p.price, image: p.image || '', slug: p.slug || '', colors: p.colors });
  });

  localStorage.setItem('cart', JSON.stringify(cart));
  if (window.updateCartBadge) window.updateCartBadge();
  if (window.zeigeKorb) window.zeigeKorb(toAdd.length + ' Artikel in den Warenkorb gelegt');
}

function injectFBTStyles() {
  if (document.getElementById('fbt-styles')) return;
  const s = document.createElement('style');
  s.id = 'fbt-styles';
  s.textContent = `
    .fbt-body { display: grid; gap: 24px; }
    .fbt-items { display: grid; grid-template-columns: minmax(0, 1fr); gap: 8px; }
    .fbt-card { display: grid; grid-template-columns: 44px minmax(0, 1fr); align-items: center; padding: 8px 12px 8px 4px; border: 1px solid var(--m-rand); border-radius: var(--m-radius); background: var(--m-flaeche); }
    .fbt-wahl { display: grid; place-items: center; width: 44px; height: 44px; cursor: pointer; }
    .fbt-wahl span { display: none; }
    .fbt-check { width: 20px; height: 20px; margin: 0; accent-color: var(--m-text); cursor: pointer; }
    .fbt-link { display: grid; grid-template-columns: 64px minmax(0, 1fr); align-content: center; gap: 4px 12px; color: inherit; text-decoration: none; }
    .fbt-img { grid-row: span 2; display: block; width: 100%; aspect-ratio: 1; object-fit: contain; clip-path: inset(.8%); }
    .fbt-name { align-self: end; font-size: clamp(14px, 4.2vw, 15px); font-weight: 500; line-height: 1.35; overflow-wrap: break-word; text-wrap: balance; }
    .fbt-summary { display: grid; align-content: center; gap: 8px; }
    .fbt-summary p { margin: 0; }
    .fbt-summe { display: flex; align-items: baseline; justify-content: space-between; gap: 16px; margin-bottom: 8px; }
    .fbt-summe .m-preis { font-size: 24px; }
    @media (hover: hover) { .fbt-link:hover .fbt-name { text-decoration: underline; text-underline-offset: 4px; } }
    @media (min-width: 900px) {
      .fbt-body { grid-template-columns: minmax(0, 3fr) minmax(0, 1fr); gap: 32px; }
      .fbt-items { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px; }
      .fbt-card { grid-template-columns: minmax(0, 1fr); align-content: start; padding: 0; }
      .fbt-wahl { display: flex; align-items: center; gap: 10px; width: auto; padding: 0 12px; border-bottom: 1px solid var(--m-rand); font: 400 12px/1.4 var(--m-mono); color: var(--m-text3); }
      .fbt-wahl span { display: inline; }
      .fbt-link { grid-template-columns: minmax(0, 1fr); gap: 0; }
      .fbt-img { grid-row: auto; width: calc(100% - 32px); margin: 16px; }
      .fbt-name { padding: 12px 12px 0; border-top: 1px solid var(--m-rand); }
      .fbt-price { padding: 8px 12px 12px; }
    }
  `;
  document.head.appendChild(s);
}

// Fallback: falls renderBundlesWithImages nicht direkt aufgerufen wird
window.updateBundlePricesWithNewPrice = function () {};
