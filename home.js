/**
 * home.js — Logik der Startseite. Das Aussehen steht in marke.css und
 * startseite.css (Regeln: DESIGN.md).
 *
 * Eigenständig (kein app.js auf dieser Seite). Integration mit dem Bestand:
 *  - Warenkorb:  localStorage 'cart' im app.js-/cart.js-Format
 *                (Produkt-Spread + quantity + cartItemId, Varianten via selectedColor*).
 *  - Wunschliste: localStorage 'wishlist' [{id,name,price,image,description}].
 *  - Produktcache: localStorage 'allProducts' (cart.js löst darüber Slug-URLs auf).
 *  - Suche: anonymes Tracking → POST /api/track/search (consent-gated, wie app.js).
 *  - Newsletter: echte Double-Opt-In-API → POST /api/newsletter/subscribe.
 *  - Produktlinks: /produkte/<slug>.html (SEO-Slugs aus products.json).
 */
(function () {
  'use strict';

  // ── Konfiguration ─────────────────────────────────────────
  // Auf den großen Plätzen stehen nur Produkte, deren Hauptfoto auf Weiß steht (DESIGN.md, Fotogeometrie).
  // Die letzten Einträge sind Reserve: gezeigt werden 5 bzw. 8, und nur, was lieferbar ist (nurLieferbare).
  var REEL_IDS = [92, 109, 110, 89, 101, 114, 84];
  var BEST_ORDER = [58, 87, 52, 96, 80, 85, 93, 61, 100, 63, 60];
  var DEAL_POOL = [56, 92, 89, 110, 101, 93, 84, 96, 91, 114];
  // 7 s je Produkt: Name, Beschreibung und Preis wollen gelesen werden (Baymard: langsam drehen, 5–7 s).
  var REEL_SECS = 7;

  // Die vier Regale: Anzeigename und drei Fotos für die Kachel
  var CAT_META = {
    'Haushalt und Küche':    { label: 'Haushalt & Küche',        fotos: [92, 85, 101] },
    'Körperpflege/Wellness': { label: 'Körperpflege & Wellness', fotos: [84, 58, 60] },
    'Technik/Gadgets':       { label: 'Technik & Gadgets',       fotos: [96, 80, 63] },
    'Beleuchtung':           { label: 'Beleuchtung',             fotos: [113, 78, 114] }
  };

  var COLOR_WORDS = ['schwarz','weiß','weiss','white','black','blau','blue','navy','marine','hellblau','dunkelblau','grün','gruen','green','mint','oliv','rot','red','gelb','yellow','lila','violett','violet','purple','grau','gray','grey','anthrazit','braun','brown','orange','beige','sand','khaki','gold','golden','silber','silver','rosa','pink','türkis','tuerkis','turquoise','cyan','magenta','creme','cream','champagner','champagne','bronze','kupfer','copper','natur','transparent','klar','clear','elfenbein','ivory','roségold','rosegold'];

  // ── Tipp des Tages: Auswahl ───────────────────────────────
  // Ein Produkt pro Kalendertag (Ortszeit des Besuchers), Wechsel um
  // Mitternacht. Kein Countdown und kein "Deal": der Preis ist der normale
  // Verkaufspreis, ein Ablauf-Zaehler wuerde Dringlichkeit vortaeuschen.
  // Tage seit 1970 nach Ortszeit (Date.now() allein zählt UTC-Tage und
  // würde in Deutschland erst um 1 bzw. 2 Uhr nachts wechseln).
  function dealDay() {
    var now = new Date();
    return Math.floor((now.getTime() - now.getTimezoneOffset() * 60000) / 86400000);
  }

  // ── State ─────────────────────────────────────────────────
  var products = [];      // ohne ALI-Produkte

  /**
   * Vorausgewaehlte Kategorie aus der Adresse (?category=…).
   *
   * Die Angebote-Seite verlinkt so auf die Startseite. Frueher las das die
   * alte Startseiten-Logik aus; seit dem Umbau auf diese Datei wertete den
   * Parameter niemand mehr aus — der Knopf landete auf "Alle". Unbekannte
   * Werte fallen bewusst auf "alle" zurueck statt eine leere Liste zu zeigen.
   */
  function kategorieAusAdresse() {
    try {
      var wunsch = new URLSearchParams(location.search).get('category');
      return wunsch && CAT_META[wunsch] ? wunsch : 'alle';
    } catch (e) {
      return 'alle';
    }
  }

  var currentCat = kategorieAusAdresse();

  // Sortiment in Schritten: Alle Karten am Stück machten die Startseite am Handy 22.000 px lang, die Fragen, den
  // Newsletter und den Fuß erreichte kaum jemand. Erst zwölf (Computer: 16), dann je 24 mehr.
  var SCHRITT = window.matchMedia && window.matchMedia('(min-width: 900px)').matches ? 16 : 12;
  var gezeigt = SCHRITT;
  // Suche als Ergebnisliste (Eingabetaste, „Alle Treffer ansehen“ oder ?suche=… von einer anderen Seite)
  var suchwort = sucheAusAdresse();
  function sucheAusAdresse() {
    try { return (new URLSearchParams(location.search).get('suche') || '').trim().slice(0, 80); } catch (e) { return ''; }
  }

  /**
   * Springt nach dem Aufbau noch einmal zur Sprungmarke aus der Adresse.
   *
   * Noetig, weil fast alles auf dieser Seite erst per JavaScript entsteht:
   * Der Browser springt beim Laden zur Marke, danach wachsen Showreel,
   * Bestseller und Kacheln darueber ein — und schieben das Ziel weit nach
   * unten. Ohne diesen zweiten Sprung landet ein Besucher von "Alle Produkte
   * ansehen" trotz richtiger Adresse oben auf der Seite.
   *
   * Nur, wenn der Besucher noch gar nicht selbst gescrollt hat — sonst wuerde
   * ihm die Seite unter den Fingern wegspringen.
   */
  function springeZurSprungmarke() {
    // Eine Adresse mit Suchwort meint immer die Treffer, auch wenn beim Weiterschicken das „#sortiment“ verloren ging
    var marke = (location.hash || (suchwort ? '#sortiment' : '')).slice(1);
    if (!marke || window.scrollY > 40) return false;
    var ziel = document.getElementById(marke);
    if (!ziel) return false;
    // Ausdruecklich ohne Animation: die Seite setzt scroll-behavior:smooth,
    // und ein 5000 Pixel langer Weichzeichner beim Seitenaufbau sieht nicht
    // nach Ankommen aus, sondern nach Fehler — und laesst sich unterwegs
    // durch jede Nutzereingabe abbrechen.
    ziel.scrollIntoView({ behavior: 'auto', block: 'start' });
    return true;
  }
  var currentSort = 'empfohlen';
  var scene = 0;
  var reelTimer = null;
  var qvState = null;     // { product, qty, colorIdx }
  // Schaufenster: steht still bei reduzierter Bewegung, bei Zeiger oder Fokus
  // darin und nach Klick auf "Anhalten" (WCAG 2.2.2).
  var reelPaused = ruhig();
  var reelHover = false;
  var reelFokus = false;
  var reelRest = REEL_SECS * 1000; // Restzeit der laufenden Szene
  var reelStart = 0;
  // Wer ein Fenster geöffnet hat, bekommt beim Schließen den Fokus zurück.
  var qvVon = null;

  // ── Helpers ───────────────────────────────────────────────
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function eur(n) { return (Number(n) || 0).toFixed(2).replace('.', ',') + ' €'; }
  // API-Basis: live/npm run dev same-origin; statische Dev-Server (z.B. Live
  // Server :5500) haben kein Backend → aufs lokale Node-Backend :3000 zeigen.
  function apiUrl(path) {
    var isLocalStatic = ['localhost', '127.0.0.1'].indexOf(location.hostname) !== -1 && location.port !== '3000';
    return (isLocalStatic ? 'http://localhost:3000' : '') + path;
  }
  function el(id) { return document.getElementById(id); }
  function ruhig() { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  // Fokus zurückgeben, wenn das Element noch da und sichtbar ist
  function fokusZurueck(x) {
    if (x && x.focus && document.contains(x) && x.getClientRects().length) x.focus();
  }
  // Tab bleibt im offenen Fenster (Schnellansicht, Menü)
  function fokusFalle(box, e) {
    var f = Array.prototype.filter.call(
      box.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'),
      function (x) { return x.getClientRects().length > 0; });
    if (!f.length) return;
    var erst = f[0];
    var letzt = f[f.length - 1];
    if (!box.contains(document.activeElement)) { e.preventDefault(); erst.focus(); }
    else if (e.shiftKey && document.activeElement === erst) { e.preventDefault(); letzt.focus(); }
    else if (!e.shiftKey && document.activeElement === letzt) { e.preventDefault(); erst.focus(); }
  }
  function katName(cat) { return CAT_META[cat] ? CAT_META[cat].label : String(cat || ''); }
  // Lagernummer = Produkt-ID, dreistellig: „Nr. 058“
  function lagerNr(p) { return 'Nr. ' + String(p.id).padStart(3, '0'); }
  // „3-8 Werktage“ aus products.json mit langem Strich
  function lieferzeit(p) { return esc(String(p.shippingTime || '').replace(/(\d)-(\d)/, '$1–$2')); }
  function imgUrl(p) { return encodeURI('/' + String(p).replace(/^\//, '')); }

  // ── Bilder in Anzeigegroesse ausliefern ──────────────────────────────
  // Gemessen: die Kartenbilder werden mit 130 bis 270 px angezeigt, die Quellen
  // sind aber bis 1200 px breit — ohne diese Angaben laedt das Handy grob das
  // Neunfache an Bildpunkten. Der Server liefert unter ?w=<breite> eine
  // passend verkleinerte Fassung (siehe server.js). Die Breiten muessen zur
  // Liste dort passen; unbekannte Werte liefert der Server unveraendert aus.
  var BILD_BREITEN = [320, 480, 640];
  // Anzeigegroesse: zwei Karten nebeneinander am Handy, vier ab 700 px.
  var BILD_SIZES = '(max-width: 699px) 42vw, (max-width: 899px) 20vw, 270px';
  // Paketschein und Schaufenster: ein großes Foto
  var BILD_SIZES_GROSS = '(max-width: 899px) 82vw, 400px';

  function imgSrcset(p) {
    var basis = imgUrl(p);
    return BILD_BREITEN.map(function (b) { return basis + '?w=' + b + ' ' + b + 'w'; }).join(', ');
  }

  /** Fertige Attribute fuer ein Kachelbild — Original bleibt als Rueckfallebene in src. */
  function imgAttrs(p, sizes) {
    return 'src="' + imgUrl(p) + '" srcset="' + imgSrcset(p) + '" sizes="' + (sizes || BILD_SIZES) + '"';
  }

  /**
   * Feste kleine Breite fuer Vorschaubilder. Hier braucht es kein srcset: die
   * Anzeigegroesse steht fest. Gemessen wurden 38-56 px — 160 deckt selbst
   * feine Displays mit Reserve ab. Vorher lief hier die volle Quelle durch
   * (im Showreel-Streifen 1500 px fuer 38 px Anzeige).
   */
  function thumbUrl(p) { return imgUrl(p) + '?w=160'; }
  function productHref(p) { return p && p.slug ? '/produkte/' + p.slug + '.html' : '/produkte/produkt-' + p.id + '.html'; }
  function byId(id) { return products.find(function (p) { return Number(p.id) === Number(id); }); }

  // Bewusst KEINE Sterne, Bewertungszahlen, "heute gekauft" oder "Nur noch X
  // Stueck" auf der Startseite: Das waren Pseudo-Werte aus der Produkt-ID
  // (4.2 + ((id*7)%8)/10 usw.), keine Daten. Erfundene Bewertungen und
  // Verkaufszahlen sind irrefuehrend (UWG) — echte Bewertungen stehen auf
  // der Produktseite und kommen aus der Datenbank (product-reviews.js).
  // Nicht lieferbar? Kommt aus products.json — der Server mischt dort den
  // aktuellen CJ-Bestandsstand dazu (siehe server.js / cj-stock-sync.js).
  function soldOut(p) { return !!p && p.inStock === false; }
  // Groß gezeigt wird nur, was man auch kaufen kann. Sonst landet ein gesperrtes Produkt im
  // Showreel oder als „Tipp des Tages“, und Vorfreude endet an der Kasse.
  function nurLieferbare(ids) {
    return ids.filter(function (id) { var p = byId(id); return !!p && !soldOut(p); });
  }

  function isColorName(name) {
    if (!name) return false;
    var words = String(name).toLowerCase().replace(/[^a-zäöüß ]/g, ' ').split(/\s+/).filter(Boolean);
    return words.some(function (w) { return COLOR_WORDS.indexOf(w) !== -1; });
  }

  // ── Warenkorb (app.js-/cart.js-kompatibles Format) ────────
  function getCart() {
    try { return JSON.parse(localStorage.getItem('cart')) || []; } catch (e) { return []; }
  }
  // foto: von dort fliegt eine Kopie in die Tasche, gezählt wird erst bei der Landung (verkauf.js)
  function saveCart(cart, foto) {
    localStorage.setItem('cart', JSON.stringify(cart));
    // Am Handy in die Tasche der unteren Leiste. Am Computer klappt der Kopf dafür auf, falls er beim Scrollen weg ist
    var tasche = el('stickyCartBtn');
    if (!tasche.getBoundingClientRect().width) {
      tasche = el('cartBtn');
      el('mainNav').classList.remove('nav-hidden');
    }
    if (!window.MaiosVerkauf.wirfInTasche(foto, tasche, updateCartUI)) updateCartUI();
  }
  function cartCount() {
    return getCart().reduce(function (a, c) { return a + (Number(c.quantity) || 1); }, 0);
  }
  function cartSubtotal() {
    return getCart().reduce(function (a, c) { return a + (Number(c.price) || 0) * (Number(c.quantity) || 1); }, 0);
  }

  function addToCart(product, qty, variant, foto) {
    qty = Math.max(1, Number(qty) || 1);
    var cart = getCart();
    var existing;
    if (variant && variant.name) {
      existing = cart.find(function (i) {
        return i.isBundle !== true && Number(i.id) === Number(product.id) && i.selectedColor === variant.name;
      });
    } else {
      existing = cart.find(function (i) {
        return i.isBundle !== true && Number(i.id) === Number(product.id) && !i.selectedColor;
      });
    }
    var displayName = product.name;
    if (existing) {
      existing.quantity = (Number(existing.quantity) || 1) + qty;
      displayName = existing.name;
    } else {
      var item = Object.assign({}, product, { quantity: qty });
      if (variant && variant.name) {
        var cleanName = product.name.replace(/\s*\([^)]*\)$/, '');
        item.name = cleanName + ' (' + variant.name + ')';
        item.selectedColor = variant.name;
        item.selectedColorCode = variant.code || '#000000';
        item.selectedColorSku = variant.sku || 'default';
        item.price = variant.price != null ? variant.price : product.price;
        if (variant.image) item.image = variant.image;
        item.cartItemId = product.id + '-' + variant.name.replace(/\s+/g, '-').toLowerCase();
        displayName = item.name;
      } else {
        item.cartItemId = product.id + '-no-color';
      }
      cart.push(item);
    }
    saveCart(cart, foto);
    showToast(displayName + ' wurde zum Warenkorb hinzugefügt');
  }

  // Direkt-Add ohne Variantenwahl (Quick-Add, Karte, Reel, Deal):
  // bei Produkten mit Farben/Modellen wird automatisch die ERSTE Variante gewählt,
  // damit die Warenkorb-Zeile eine konkrete Variante (Preis/SKU/Bild) hat.
  // Ausnahme: Auf der Karte ist schon eine Farbe angetippt.
  function quickAdd(p, qty, foto, farbe) {
    var first = p.colors && p.colors.length ? p.colors[0] : null;
    addToCart(p, qty || 1, farbe || first, foto);
  }

  // ── Wunschliste (app.js-Format) ───────────────────────────
  function getWishlist() {
    try { return JSON.parse(localStorage.getItem('wishlist')) || []; } catch (e) { return []; }
  }
  function isWished(id) {
    return getWishlist().some(function (i) { return Number(i.id) === Number(id); });
  }
  function toggleWish(product) {
    var list = getWishlist();
    if (isWished(product.id)) {
      list = list.filter(function (i) { return Number(i.id) !== Number(product.id); });
      showToast('Von der Wunschliste entfernt');
    } else {
      list.push({ id: product.id, name: product.name, price: product.price, image: product.image, description: product.description });
      showToast('Zur Wunschliste hinzugefügt');
    }
    localStorage.setItem('wishlist', JSON.stringify(list));
    updateWishUI();
  }

  // ── Kürzlich angesehen ────────────────────────────────────
  function getRecent() {
    try {
      var r = JSON.parse(localStorage.getItem('maios_recent') || '[]');
      return Array.isArray(r) ? r.filter(function (x) { return typeof x === 'number'; }) : [];
    } catch (e) { return []; }
  }
  function recordRecent(id) {
    // Gemerkt wird nur mit „Alle akzeptieren“, wie auf den Produktseiten (produkte/produkt-premium.js)
    if (!window.MaiosConsent || !window.MaiosConsent.allowsTracking()) return;
    var r = [id].concat(getRecent().filter(function (x) { return x !== id; })).slice(0, 12);
    try { localStorage.setItem('maios_recent', JSON.stringify(r)); } catch (e) { /* voll/blockiert */ }
    renderRecent();
  }

  // ── UI: Badges / Toast ────────────────────────────────────
  function updateCartUI() {
    var n = cartCount();
    el('cartCount').textContent = n;
    el('cartCount').style.display = n > 0 ? 'flex' : 'none';
    var mob = el('mobileCartCount'); if (mob) mob.textContent = n;
    var sticky = el('stickyCartCount');
    if (sticky) { sticky.textContent = n; sticky.style.display = n > 0 ? 'flex' : 'none'; }
    renderMiniCart();
  }
  function updateWishUI() {
    var n = getWishlist().length;
    var b = el('wishBadge');
    b.textContent = n;
    b.style.display = n > 0 ? 'flex' : 'none';
    document.querySelectorAll('.m-karte .m-merken').forEach(function (btn) {
      var id = Number(btn.getAttribute('data-id'));
      var on = isWished(id);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
      var ic = btn.querySelector('i');
      if (ic) ic.className = 'bi ' + (on ? 'bi-heart-fill' : 'bi-heart');
    });
  }
  var toastTimer = null;
  function showToast(msg) {
    el('toastMsg').textContent = msg;
    el('toast').classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el('toast').classList.remove('show'); }, 2400);
  }

  // ── Produktkarte ──────────────────────────────────────────
  function cardHTML(p) {
    var href = productHref(p);
    var wished = isWished(p.id);
    var weg = soldOut(p);
    return '<article class="m-karte">' +
        '<a class="m-karte-link" href="' + href + '">' +
          '<span class="m-karte-foto"><img ' + imgAttrs(p.image) + ' alt="" loading="lazy"></span>' +
          '<span class="m-karte-nr">' + lagerNr(p) + '</span>' +
          '<h3 class="m-karte-name">' + esc(p.name) + '</h3>' +
          window.MaiosVerkauf.kartenInfo(p) +
        '</a>' +
        window.MaiosVerkauf.farbWahl(p) +
        '<p class="m-karte-fuss"><span class="m-preis">' + eur(p.price) + '</span>' +
          '<span class="m-karte-lz">' + (weg ? 'Zurzeit nicht lieferbar' : lieferzeit(p)) + '</span></p>' +
        '<div class="m-karte-knoepfe">' +
          (weg
            ? '<a href="' + href + '">Benach&shy;richtigen lassen<span class="m-nur-vorlesen">: ' + esc(p.name) + '</span></a>'
            : '<button type="button" data-id="' + p.id + '" data-action="add">In den Warenkorb<span class="m-nur-vorlesen">: ' + esc(p.name) + '</span></button>') +
          '<button class="m-karte-schnell" type="button" data-id="' + p.id + '" data-action="qv" aria-label="Schnellansicht: ' + esc(p.name) + '"><i class="bi bi-eye" aria-hidden="true"></i></button>' +
        '</div>' +
        '<button class="m-symbol m-merken" type="button" data-id="' + p.id + '" data-action="wish" aria-pressed="' + wished + '" aria-label="' + esc(p.name) + ' merken"><i class="bi ' + (wished ? 'bi-heart-fill' : 'bi-heart') + '" aria-hidden="true"></i></button>' +
      '</article>';
  }

  // Klick-Delegation für Karten-Buttons (add / qv / wish)
  function attachGridActions(container) {
    container.addEventListener('click', function (e) {
      var btn = e.target.closest('button[data-action]');
      if (!btn) return;
      e.preventDefault();
      var p = byId(btn.getAttribute('data-id'));
      if (!p) return;
      var action = btn.getAttribute('data-action');
      // Letzte Absicherung: falls die Kachel aus einem alten Zwischenspeicher
      // stammt, landet Ausverkauftes trotzdem nicht im Warenkorb.
      if (action === 'add' && soldOut(p)) return;
      var karte = btn.closest('.m-karte');
      var farbe = window.MaiosVerkauf.gewaehlteFarbe(karte, p);
      if (action === 'add') quickAdd(p, 1, karte.querySelector('.m-karte-foto img'), farbe);
      else if (action === 'qv') openQv(p.id, farbe);
      else if (action === 'wish') toggleWish(p);
    });
  }

  // ── Schaufenster (Karussell) ──────────────────────────────
  // Zurück, Anhalten und Weiter stehen fest im HTML, die Vorschaubilder
  // werden einmal gebaut: So verliert beim Blättern niemand den Fokus.
  // Steht still bei Zeiger oder Fokus darin, nach "Anhalten" und bei
  // reduzierter Bewegung. Die Restzeit einer Szene bleibt dabei erhalten,
  // damit Fortschrittsbalken (CSS) und Wechsel zusammenpassen.
  function reelIds() { return REEL_IDS.filter(function (id) { return byId(id); }); }
  function renderReelThumbs() {
    var box = el('reelThumbs');
    box.innerHTML = reelIds().map(function (id, i) {
      var tp = byId(id);
      return '<button class="reel-thumb" type="button" data-scene="' + i + '" aria-label="' + esc(tp.name) + '">' +
        '<img class="m-foto" src="' + thumbUrl(tp.image) + '" alt="" loading="lazy"><span class="bar" aria-hidden="true"></span></button>';
    }).join('');
    box.querySelectorAll('[data-scene]').forEach(function (b) {
      b.addEventListener('click', function () { selbstGeblaettert(Number(b.getAttribute('data-scene'))); });
    });
  }
  function renderReel() {
    var ids = reelIds();
    if (!ids.length) return;
    var idx = scene % ids.length;
    var p = byId(ids[idx]);
    var href = productHref(p);
    var weg = soldOut(p);
    el('reelCounter').textContent = (idx + 1) + ' von ' + ids.length;
    el('reelBody').innerHTML =
      '<div class="reel-slide" role="group" aria-roledescription="Folie" aria-label="' + (idx + 1) + ' von ' + ids.length + '">' +
        '<div class="reel-stage"><img class="m-foto" ' + imgAttrs(p.image, BILD_SIZES_GROSS) + ' alt="' + esc(p.name) + '" loading="lazy"></div>' +
        '<div class="reel-text">' +
          '<p class="m-meta">' + lagerNr(p) + ' · ' + esc(katName(p.category)) + '</p>' +
          '<h3 class="reel-name"><a href="' + href + '">' + esc(p.name) + '</a></h3>' +
          '<p class="reel-desc">' + esc(p.description || '') + '</p>' +
          '<p class="reel-werte"><span class="m-preis">' + eur(p.price) + '</span> <span class="m-meta">' + (weg ? 'Zurzeit nicht lieferbar' : 'Lieferzeit ' + lieferzeit(p)) + '</span></p>' +
          '<div class="knopf-reihe">' +
            (weg
              ? '<a class="m-knopf m-knopf-rand" href="' + href + '">Benachrichtigen lassen</a>'
              : '<button class="m-knopf m-knopf-kauf" id="reelAdd" type="button">In den Warenkorb</button>') +
            '<a class="m-knopf m-knopf-text" href="' + href + '" aria-label="Details zu ' + esc(p.name) + '">Details</a>' +
          '</div>' +
        '</div>' +
      '</div>';
    var add = el('reelAdd');
    if (add) add.addEventListener('click', function () { quickAdd(p, 1, el('reelBody').querySelector('img')); });
    var thumbs = el('reelThumbs').querySelectorAll('[data-scene]');
    thumbs.forEach(function (b) { b.classList.remove('active'); });
    void el('reelThumbs').offsetWidth; // Fortschrittsbalken neu starten
    thumbs.forEach(function (b, i) {
      b.classList.toggle('active', i === idx);
      b.classList.toggle('done', i < idx);
      if (i === idx) b.setAttribute('aria-current', 'true');
      else b.removeAttribute('aria-current');
    });
  }
  function goScene(i) {
    var n = reelIds().length;
    if (!n) return;
    scene = ((i % n) + n) % n;
    reelStop();
    reelRest = REEL_SECS * 1000;
    renderReel();
    reelStatus();
  }
  // Wer selbst blättert, behält die Kontrolle: Danach dreht das Karussell nicht mehr von selbst weiter
  // (Baymard: Auto-Rotation nach jedem Eingriff dauerhaft beenden). „Abspielen“ startet es wieder.
  function selbstGeblaettert(i) {
    reelPaused = true;
    goScene(i);
  }
  function reelStop() {
    if (!reelTimer) return;
    clearTimeout(reelTimer);
    reelTimer = null;
    reelRest = Math.max(0, reelRest - (Date.now() - reelStart));
  }
  function reelStatus() {
    var steht = reelPaused || reelHover || reelFokus;
    el('reel').classList.toggle('paused', steht);
    el('reelPause').setAttribute('aria-label', reelPaused ? 'Abspielen' : 'Anhalten');
    el('reelPause').firstElementChild.className = 'bi ' + (reelPaused ? 'bi-play' : 'bi-pause');
    // Vorleseprogramme melden den Wechsel nur, wenn er nicht von selbst kommt
    el('reelBody').setAttribute('aria-live', steht ? 'polite' : 'off');
    if (steht) { reelStop(); return; }
    if (reelTimer || !reelIds().length) return;
    reelStart = Date.now();
    reelTimer = setTimeout(function () { reelTimer = null; goScene(scene + 1); }, reelRest);
  }
  function bindReel() {
    var r = el('reel');
    r.style.setProperty('--reel-secs', REEL_SECS + 's');
    el('reelPrev').addEventListener('click', function () { selbstGeblaettert(scene - 1); });
    el('reelNext').addEventListener('click', function () { selbstGeblaettert(scene + 1); });
    el('reelPause').addEventListener('click', function () { reelPaused = !reelPaused; reelStatus(); });
    r.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { reelHover = true; reelStatus(); } });
    r.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { reelHover = false; reelStatus(); } });
    // Fokus auf "Anhalten" selbst hält nicht an: Sonst wirkte "Abspielen"
    // erst, wenn der Fokus das Karussell verlässt.
    r.addEventListener('focusin', function (e) { reelFokus = e.target !== el('reelPause'); reelStatus(); });
    r.addEventListener('focusout', function (e) {
      if (!r.contains(e.relatedTarget)) { reelFokus = false; reelStatus(); }
    });
    reelStatus();
  }

  // ── Kategorie-Kacheln ─────────────────────────────────────
  function renderCatTiles() {
    el('catGrid').innerHTML = Object.keys(CAT_META).map(function (key, i) {
      var m = CAT_META[key];
      var items = products.filter(function (p) { return p.category === key; });
      return '<button class="m-regal" type="button" data-cat="' + esc(key) + '">' +
        '<span class="m-regal-text">' +
          '<span class="m-meta">Regal 0' + (i + 1) + '</span>' +
          '<span class="m-regal-name">' + esc(m.label) + '</span>' +
          '<span class="m-meta">' + items.length + ' Produkte</span>' +
        '</span>' +
        '<span class="m-regal-fotos">' + m.fotos.map(byId).filter(Boolean).map(function (p) {
          return '<span><img class="m-foto" src="' + imgUrl(p.image) + '?w=320" alt="" loading="lazy"></span>';
        }).join('') + '</span>' +
      '</button>';
    }).join('');
    el('catGrid').querySelectorAll('.m-regal').forEach(function (t) {
      t.addEventListener('click', function () {
        waehleRegal(t.getAttribute('data-cat'));
        var s = el('sortiment');
        window.scrollTo({ top: s.getBoundingClientRect().top + window.pageYOffset - 20, behavior: ruhig() ? 'auto' : 'smooth' });
        // Tastatur: weiter im gefilterten Sortiment statt oben bei den Kacheln
        var chip = el('catChips').querySelector('.chip.active');
        if (chip) chip.focus({ preventScroll: true });
      });
    });
  }

  // ── Tipp des Tages ────────────────────────────────────────
  var lastDay = null;
  function renderDeal() {
    var pool = DEAL_POOL.filter(function (id) { return byId(id); });
    if (!pool.length) return;
    lastDay = dealDay();
    var p = byId(pool[lastDay % pool.length]);
    var href = productHref(p);
    var weg = soldOut(p);
    var panel = el('dealPanel');
    panel.removeAttribute('aria-label');
    panel.setAttribute('aria-labelledby', 'dealName');
    panel.innerHTML =
      '<div class="m-schein-kopf"><span>Tipp des Tages</span><span>' + lagerNr(p) + '</span></div>' +
      '<a class="schein-foto" href="' + href + '" tabindex="-1" aria-hidden="true"><img class="m-foto" ' + imgAttrs(p.image, BILD_SIZES_GROSS) + ' alt="" loading="lazy"></a>' +
      '<div class="schein-text">' +
        '<h2 id="dealName"><a href="' + href + '">' + esc(p.name) + '</a></h2>' +
        '<dl class="schein-werte">' +
          '<div><dt>Preis</dt><dd>' + eur(p.price) + '</dd></div>' +
          '<div><dt>Lieferzeit</dt><dd>' + lieferzeit(p) + '</dd></div>' +
          '<div><dt>Versand</dt><dd>0,00 €</dd></div>' +
        '</dl>' +
      '</div>' +
      '<div class="m-perfo" aria-hidden="true"></div>' +
      '<div class="schein-aktion">' +
        (weg
          ? '<a class="m-knopf m-knopf-rand m-knopf-breit" href="' + href + '">Benachrichtigen lassen</a>'
          : '<button class="m-knopf m-knopf-kauf m-knopf-breit" id="dealAdd" type="button">In den Warenkorb</button>') +
        '<button class="m-knopf m-knopf-rand schein-quadrat" id="dealQv" type="button" aria-label="Schnellansicht: ' + esc(p.name) + '"><i class="bi bi-eye" aria-hidden="true"></i></button>' +
      '</div>';
    var add = el('dealAdd');
    if (add) add.addEventListener('click', function () { quickAdd(p, 1, panel.querySelector('.schein-foto img')); });
    el('dealQv').addEventListener('click', function () { openQv(p.id); });
  }
  // Springt der Tag um, kommt ohne Neuladen das nächste Produkt.
  function pruefeTag() {
    if (lastDay !== null && dealDay() !== lastDay) renderDeal();
  }

  // ── Pinnwand: versetzte Kacheln (Masonry) ─────────────────
  // Nur im Design „Pinnwand“. Dessen Raster hat 4 px hohe Zeilen
  // (design-pinnwand.css), jede Karte belegt so viele, wie sie hoch ist, plus
  // 16 px Abstand. Die Reihenfolge im Quelltext bleibt die der Sortierung,
  // Tab und Vorleseprogramm gehen sie Zeile für Zeile durch. Ohne
  // ResizeObserver bleibt es ein gleichmäßiges Raster.
  var pinnBeobachter = document.documentElement.getAttribute('data-design') === 'pinnwand' && 'ResizeObserver' in window
    ? new ResizeObserver(function (eintraege) {
      eintraege.forEach(function (e) { e.target.style.gridRowEnd = 'span ' + Math.ceil((e.target.offsetHeight + 16) / 4); });
    })
    : null;
  function pinnwand() {
    if (!pinnBeobachter) return;
    pinnBeobachter.disconnect(); // neu gezeichnete Raster: die alten Karten nicht weiter beobachten
    ['bestGrid', 'allGrid'].forEach(function (id) {
      Array.prototype.forEach.call(el(id).children, function (k) { pinnBeobachter.observe(k); });
    });
  }

  // ── Bestseller + Sortiment ────────────────────────────────
  function renderBestsellers() {
    var list = BEST_ORDER.map(byId).filter(Boolean);
    el('bestGrid').innerHTML = list.map(cardHTML).join('');
    updateWishUI();
    pinnwand();
  }

  var SORTS = [
    // "Empfohlen" = die eigene Auswahl (BEST_ORDER) zuerst, danach die Reihenfolge
    // aus products.json. Vorher "Beliebt" — sortiert nach einer erfundenen
    // Bewertungszahl, die es nicht gibt.
    { key: 'empfohlen', label: 'Empfohlen', fn: function (a, b) { return auswahlPlatz(a) - auswahlPlatz(b); } },
    { key: 'preis-auf', label: 'Preis <span aria-hidden="true">↑</span><span class="m-nur-vorlesen">aufsteigend</span>', fn: function (a, b) { return a.price - b.price; } },
    { key: 'preis-ab', label: 'Preis <span aria-hidden="true">↓</span><span class="m-nur-vorlesen">absteigend</span>', fn: function (a, b) { return b.price - a.price; } }
  ];
  function auswahlPlatz(p) { var i = BEST_ORDER.indexOf(Number(p.id)); return i < 0 ? BEST_ORDER.length : i; }
  // Im ganzen Sortiment reihum aus jedem Regal eins. Was direkt darüber unter „Highlights“ steht, kommt zuletzt:
  // Sonst begann die Liste mit denselben acht Karten noch einmal.
  function reihum(alle) {
    var regale = Object.keys(CAT_META).map(function (k) {
      return alle.filter(function (p) { return p.category === k && auswahlPlatz(p) === BEST_ORDER.length; });
    });
    var folge = [];
    for (var i = 0; regale.some(function (r) { return r.length > i; }); i++) {
      regale.forEach(function (r) { if (r[i]) folge.push(r[i]); });
    }
    return folge.concat(alle.filter(function (p) { return folge.indexOf(p) < 0; }));
  }

  function renderChips() {
    var cats = [{ key: 'alle', label: 'Alle' }]
      .concat(Object.keys(CAT_META).map(function (k) { return { key: k, label: CAT_META[k].label }; }));
    el('catChips').innerHTML = cats.map(function (c) {
      var count = c.key === 'alle' ? products.length : products.filter(function (p) { return p.category === c.key; }).length;
      return '<button class="chip" type="button" data-cat="' + esc(c.key) + '" aria-pressed="false">' +
        esc(c.label) + ' <span class="n">' + count + '<span class="m-nur-vorlesen"> Produkte</span></span></button>';
    }).join('');
    el('sortPills').innerHTML = SORTS.map(function (o) {
      return '<button class="sort-pill" type="button" data-sort="' + o.key + '" aria-pressed="false">' + o.label + '</button>';
    }).join('');
    el('catChips').querySelectorAll('.chip').forEach(function (c) {
      c.addEventListener('click', function () { mitBewegung(function () { waehleRegal(c.getAttribute('data-cat')); }); });
    });
    el('sortPills').querySelectorAll('.sort-pill').forEach(function (b) {
      b.addEventListener('click', function () {
        currentSort = b.getAttribute('data-sort');
        mitBewegung(neueListe);
      });
    });
    markiereFilter();
  }
  // Nur den Zustand umschalten statt neu zeichnen: So bleibt der Fokus stehen.
  function markiereFilter() {
    el('catChips').querySelectorAll('.chip').forEach(function (c) {
      var an = !suchwort && c.getAttribute('data-cat') === currentCat;
      c.classList.toggle('active', an);
      c.setAttribute('aria-pressed', an ? 'true' : 'false');
    });
    el('sortPills').querySelectorAll('.sort-pill').forEach(function (b) {
      var an = b.getAttribute('data-sort') === currentSort;
      b.classList.toggle('active', an);
      b.setAttribute('aria-pressed', an ? 'true' : 'false');
    });
  }

  /**
   * Filtern und Sortieren: Karten, die bleiben, gleiten an ihren neuen Platz, die anderen blenden über. Das macht der
   * Browser (View Transitions). Kann er es nicht oder ist „Bewegung reduzieren“ an, steht die neue Liste sofort da.
   */
  var letzterLauf = null;
  function mitBewegung(aendern) {
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { aendern(); return; }
    // Kopf und Leisten bekommen eigene Namen, sonst glitten die Karten darüber hinweg
    var fest = Array.prototype.filter.call(document.body.children, function (e) { return /fixed|sticky/.test(getComputedStyle(e).position); });
    function benenne(an) {
      fest.forEach(function (e, i) { e.style.viewTransitionName = an ? 'fest-' + i : ''; });
      document.querySelectorAll('#allGrid .m-karte').forEach(function (k) {
        var r = k.getBoundingClientRect();
        k.style.viewTransitionName = an && r.bottom > 0 && r.top < innerHeight ? 'karte-' + k.querySelector('.m-merken').getAttribute('data-id') : '';
      });
    }
    benenne(true);
    var lauf = letzterLauf = document.startViewTransition(function () { aendern(); benenne(true); });
    // Zweimal schnell getippt: Der abgebrochene Lauf nimmt dem neuen die Namen nicht weg
    function fertig() { if (letzterLauf === lauf) benenne(false); }
    lauf.finished.then(fertig, fertig);
  }

  function waehleRegal(cat) {
    currentCat = cat;
    suchwort = '';
    neueListe();
  }
  // Andere Auswahl: wieder von vorn, die Adresse zieht mit (zum Teilen, Neuladen und für „Zurück“)
  function neueListe() {
    gezeigt = SCHRITT;
    markiereFilter();
    renderAllGrid();
    var u = new URL(location.href);
    u.searchParams.delete('category');
    u.searchParams.delete('suche');
    if (suchwort) u.searchParams.set('suche', suchwort);
    else if (currentCat !== 'alle') u.searchParams.set('category', currentCat);
    u.hash = u.search ? 'sortiment' : '';
    history.replaceState(history.state, '', u.pathname + u.search + u.hash);
  }

  function auswahl() {
    var list = suchwort ? window.MaiosSuche.finde(products, suchwort)   // beste Treffer zuerst
      : currentCat === 'alle' ? products.slice()
        : products.filter(function (p) { return p.category === currentCat; });
    if (currentSort !== 'empfohlen' || (!suchwort && currentCat !== 'alle')) {
      list.sort((SORTS.find(function (s) { return s.key === currentSort; }) || SORTS[0]).fn);
    } else if (!suchwort) {
      list = reihum(list);
    }
    // Ausverkauftes ans Ende — innerhalb beider Gruppen bleibt die gewaehlte
    // Sortierung erhalten. Kunden sollen zuerst sehen, was sie kaufen koennen.
    return list.sort(function (a, b) { return (soldOut(a) ? 1 : 0) - (soldOut(b) ? 1 : 0); });
  }

  function renderAllGrid(mehr) {
    var list = auswahl();
    var grid = el('allGrid');
    var schonDa = mehr ? grid.children.length : 0;
    if (list.length - gezeigt <= SCHRITT / 2) gezeigt = list.length;   // für eine Handvoll lohnt kein Knopf
    var karten = list.slice(schonDa, gezeigt).map(cardHTML).join('');
    // Angehängt statt neu gezeichnet: Die stehenden Karten behalten gewählte Farbe und Foto
    if (mehr) grid.insertAdjacentHTML('beforeend', karten);
    else grid.innerHTML = list.length ? karten : nichtsGefunden();

    var offen = list.length > gezeigt;
    var was = suchwort ? ' Treffer' : list.length === 1 ? ' Produkt' : ' Produkte';
    el('sortTitel').textContent = suchwort ? 'Treffer für „' + suchwort + '“' : 'Das ganze Sortiment';
    el('sucheWeg').hidden = !suchwort;
    el('gridCount').textContent = offen ? gezeigt + ' von ' + list.length + (suchwort ? was : ' Produkten') : list.length + was;
    el('gridMehr').hidden = !offen;
    if (offen) {
      el('mehrStand').textContent = gezeigt + ' von ' + list.length + (suchwort ? was : ' Produkten');
      el('mehrBtn').textContent = Math.min(24, list.length - gezeigt) + ' weitere anzeigen';
    }
    updateWishUI();
    pinnwand();
    return grid.children[schonDa];
  }

  function nichtsGefunden() {
    return '<div class="m-leer"><p>Dazu haben wir nichts gefunden. Versuch ein kürzeres Wort oder stöbere hier weiter:</p>' +
      '<div class="m-chips"><button class="m-chip" type="button" data-alle>Alle Produkte</button>' +
      '<a class="m-chip" href="/infos/anlaesse.html">Nach Anlass</a>' +
      '<a class="m-chip" href="/infos/geschenkefinder.html">Geschenkefinder</a></div></div>';
  }

  function zeigeSuche(q) {
    q = String(q || '').trim();
    if (!q) return;
    suchwort = q.slice(0, 80);
    currentCat = 'alle';
    currentSort = 'empfohlen';
    neueListe();
    closeMobileMenu();
    ['searchInputDesk', 'searchInputMobile'].forEach(function (id) { el(id).value = ''; });
    el('searchDrop').style.display = 'none';
    el('mobileResults').innerHTML = '';
    el('searchClear').style.display = 'none';
    el('sortiment').scrollIntoView({ behavior: 'auto', block: 'start' });
    el('sortTitel').focus({ preventScroll: true });
  }

  function bindSortiment() {
    el('mehrBtn').addEventListener('click', function () {
      gezeigt += 24;
      var erste = renderAllGrid(true);
      // Tastatur und Vorleseprogramm gehen bei der ersten neuen Karte weiter
      var link = erste && erste.querySelector('a');
      if (link) link.focus({ preventScroll: true });
    });
    el('sucheWeg').addEventListener('click', function () { waehleRegal('alle'); el('sortTitel').focus({ preventScroll: true }); });
    el('allGrid').addEventListener('click', function (e) { if (e.target.closest('[data-alle]')) waehleRegal('alle'); });
    window.addEventListener('pagehide', function () {
      try {
        // Stelle vom Sortiment aus gemessen: Was darüber steht, kann beim nächsten Laden etwas höher oder niedriger sein
        sessionStorage.setItem('maios_sortiment', JSON.stringify({ sort: currentSort, gezeigt: gezeigt, ab: Math.round(-el('sortiment').getBoundingClientRect().top) }));
      } catch (e) { /* gesperrter Speicher: „Zurück“ beginnt dann oben */ }
    });
  }

  /**
   * „Zurück“ von einer Produktseite: gleiche Sortierung, gleich viele Karten, gleiche Stelle. Meist hält der Browser
   * die Seite selbst bereit, dann läuft das hier gar nicht. Regal und Suche stehen in der Adresse.
   */
  function vonVorhin() {
    var weg = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (!weg || weg.type !== 'back_forward') return null;
    try {
      var m = JSON.parse(sessionStorage.getItem('maios_sortiment'));
      if (!m || typeof m.ab !== 'number') return null;
      if (SORTS.some(function (s) { return s.key === m.sort; })) currentSort = m.sort;
      gezeigt = Math.max(SCHRITT, Number(m.gezeigt) || 0);
      return m;
    } catch (e) { return null; }
  }

  // ── Suche ─────────────────────────────────────────────────
  function searchHitHTML(p) {
    return '<button class="search-hit" type="button" data-id="' + p.id + '">' +
      '<span class="thumb"><img class="m-foto" src="' + thumbUrl(p.image) + '" alt="" loading="lazy"></span>' +
      '<span><span class="name">' + esc(p.name) + '</span><span class="m-meta">' + esc(katName(p.category)) + '</span></span>' +
      '<span class="m-preis">' + eur(p.price) + '</span></button>';
  }
  function bindSearch(inputId, dropEl, clearBtn) {
    var input = el(inputId);
    if (!input) return;
    input.addEventListener('input', function () {
      var q = input.value;
      var treffer = window.MaiosSuche.finde(products, q);   // suche.js
      var hits = treffer.slice(0, 8);
      if (clearBtn) clearBtn.style.display = q.trim() ? 'flex' : 'none';
      if (!q.trim()) { dropEl.style.display = 'none'; dropEl.innerHTML = ''; return; }
      dropEl.style.display = 'block';
      dropEl.innerHTML = hits.length
        ? hits.map(searchHitHTML).join('') + (treffer.length > hits.length
          ? '<button class="search-alle" type="button">Alle ' + treffer.length + ' Treffer ansehen</button>' : '')
        : '<div class="search-empty">Keine Treffer. Versuch einen anderen Begriff.</div>';
      var alle = dropEl.querySelector('.search-alle');
      if (alle) alle.addEventListener('click', function () { zeigeSuche(q); });
      dropEl.querySelectorAll('.search-hit').forEach(function (h) {
        h.addEventListener('click', function () {
          input.value = '';
          dropEl.style.display = 'none';
          if (clearBtn) clearBtn.style.display = 'none';
          closeMobileMenu();
          openQv(Number(h.getAttribute('data-id')));
        });
      });
      window.MaiosSuche.merke(q, treffer.length);
    });
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.isComposing) zeigeSuche(input.value);
    });
    // Mit Tab aus der Suche heraus: Liste zu, sonst liegt sie über dem Nächsten. Zurück im Feld geht sie wieder auf.
    var suche = input.closest('.nav-search');
    if (!suche) return;
    // Angetippt und noch leer: Regale und Abkürzungen (suche.js). Im Handy-Menü stehen sie schon darunter.
    input.addEventListener('click', function () {
      if (input.value.trim()) return;
      dropEl.innerHTML = window.MaiosSuche.STOEBERN;
      dropEl.style.display = 'block';
    });
    dropEl.addEventListener('click', function (e) {
      var regal = e.target.closest('a[href^="/?category="]');
      if (!regal || e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();   // wir sind schon auf der Startseite
      dropEl.style.display = 'none';
      waehleRegal(new URL(regal.href).searchParams.get('category'));
      el('sortiment').scrollIntoView({ behavior: 'auto', block: 'start' });
      el('sortTitel').focus({ preventScroll: true });
    });
    suche.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !suche.contains(e.relatedTarget)) dropEl.style.display = 'none';
    });
    input.addEventListener('focus', function () {
      if (input.value.trim() && dropEl.innerHTML) dropEl.style.display = 'block';
    });
  }

  // ── Warenkorb an der Seite (verkauf.js) + Mini-Cart ───────
  function openDrawer() {
    if (!window.MaiosVerkauf.oeffneKorb({ produkte: products })) location.href = '/cart.html';
  }
  function renderMiniCart() {
    var box = el('miniCart');
    if (!box) return;
    var cart = getCart();
    if (!cart.length) {
      box.innerHTML = '<p class="empty">Noch nichts im Warenkorb.</p>';
      return;
    }
    var rows = cart.slice(0, 3).map(function (c) {
      return '<div class="mini-row">' +
        '<div class="thumb"><img class="m-foto" src="' + thumbUrl(c.image || '') + '" alt="" loading="lazy"></div>' +
        '<div><div class="name">' + esc(c.name) + '</div>' +
        '<div class="m-meta">' + (Number(c.quantity) || 1) + '× · ' + eur((Number(c.price) || 0) * (Number(c.quantity) || 1)) + '</div></div>' +
      '</div>';
    }).join('');
    var more = cart.length > 3 ? '<div class="mini-more m-meta">+' + (cart.length - 3) + ' weitere Artikel</div>' : '';
    box.innerHTML = rows + more +
      '<div class="mini-total"><span>Zwischensumme</span><span class="m-preis">' + eur(cartSubtotal()) + '</span></div>' +
      '<a class="m-knopf m-knopf-rand m-knopf-breit" href="/cart.html">Warenkorb ansehen</a>';
  }

  // ── Schnellansicht ────────────────────────────────────────
  function openQv(id, farbe) {
    var p = byId(id);
    if (!p) return;
    recordRecent(Number(id));
    if (!qvState) qvVon = document.activeElement;
    qvState = { product: p, qty: 1, colorIdx: Math.max(0, (p.colors || []).indexOf(farbe)) };
    el('qvWrap').style.display = 'block';
    renderQv();
    el('qvClose').focus();
  }
  function closeQv() {
    if (!qvState) return;
    el('qvWrap').style.display = 'none';
    el('qvWrap').innerHTML = '';
    qvState = null;
    fokusZurueck(qvVon);
    qvVon = null;
  }
  function renderQv() {
    if (!qvState) return;
    var wrap = el('qvWrap');
    var p = qvState.product;
    var colors = p.colors || [];
    var anyMotif = colors.some(function (c) { return !!c.image && !isColorName(c.name); });
    var allMotif = colors.length > 0 && colors.every(function (c) { return !!c.image && !isColorName(c.name); });
    var varLabel = allMotif ? 'Motiv' : anyMotif ? 'Variante' : 'Farbe';
    var weg = soldOut(p);
    // Einheitliche Darstellung pro Produkt: haben ALLE Varianten ein Bild,
    // werden alle als Bild-Thumbnails gezeigt — sonst alle als Farbkreise.
    // (Nie gemischt, unabhängig davon, ob der Name ein Farbwort ist.)
    var allHaveImg = colors.length > 0 && colors.every(function (c) { return !!c.image; });
    var swatches = colors.map(function (c, i) {
      var auswahl = ' type="button" data-cidx="' + i + '" title="' + esc(c.name) + '" aria-label="' + esc(c.name) + '"';
      if (allHaveImg) {
        return '<button' + auswahl + '><img class="m-foto" src="' + thumbUrl(c.image) + '" alt="" loading="lazy"></button>';
      }
      return '<button' + auswahl + '><span class="qv-farbe" style="background:' + esc(c.code || '#444') + ';"></span></button>';
    }).join('');
    wrap.innerHTML =
      '<div class="qv-overlay" id="qvOverlay">' +
        '<div class="qv" role="dialog" aria-modal="true" aria-labelledby="qvTitel">' +
          '<button class="m-symbol qv-zu" id="qvClose" type="button" aria-label="Schließen"><i class="bi bi-x-lg" aria-hidden="true"></i></button>' +
          '<div class="qv-foto"><img class="m-foto" id="qvFoto" alt=""></div>' +
          '<div class="qv-info">' +
            '<p class="m-meta">' + lagerNr(p) + ' · ' + esc(katName(p.category)) + '</p>' +
            '<h2 id="qvTitel">' + esc(p.name) + '</h2>' +
            '<p class="qv-preis m-preis" id="qvPreis"></p>' +
            '<p>' + esc(p.description || '') + '</p>' +
            (colors.length
              ? '<div><p id="qvVarLbl">' + varLabel + ': <span id="qvVarName"></span></p>' +
                '<div class="qv-wahl" role="group" aria-labelledby="qvVarLbl">' + swatches + '</div></div>'
              : '') +
            '<p class="m-meta">' + (weg ? 'Zurzeit nicht lieferbar' : 'Lieferzeit ' + lieferzeit(p)) + '</p>' +
            '<div class="qv-kauf">' +
              '<div class="m-menge" role="group" aria-label="Menge">' +
                '<button id="qvDec" type="button" aria-label="Weniger">−</button><span id="qvQty"></span><button id="qvInc" type="button" aria-label="Mehr">+</button>' +
              '</div>' +
              (weg
                ? '<a class="m-knopf m-knopf-rand" href="' + productHref(p) + '">Benachrichtigen lassen</a>'
                : '<button class="m-knopf m-knopf-kauf" id="qvAdd" type="button"></button>') +
            '</div>' +
            '<a class="m-link" href="' + productHref(p) + '">Zur Produktseite mit allen Details</a>' +
            '<p class="qv-fakten m-meta"><span>Versandkostenfrei</span><span>30 Tage Rückgabe</span><span>Karte oder Klarna</span></p>' +
          '</div>' +
        '</div>' +
      '</div>';
    el('qvOverlay').addEventListener('click', function (e) { if (e.target === el('qvOverlay')) closeQv(); });
    el('qvClose').addEventListener('click', closeQv);
    el('qvInc').addEventListener('click', function () { qvState.qty++; zeigeQvWahl(); });
    el('qvDec').addEventListener('click', function () { qvState.qty = Math.max(1, qvState.qty - 1); zeigeQvWahl(); });
    // Bei ausverkaufter Ware gibt es diesen Knopf nicht — dann auch nichts binden.
    var qvAddBtn = el('qvAdd');
    if (qvAddBtn) {
      qvAddBtn.addEventListener('click', function () {
        addToCart(p, qvState.qty, colors[qvState.colorIdx], el('qvFoto'));
        closeQv();
      });
    }
    wrap.querySelectorAll('[data-cidx]').forEach(function (b) {
      b.addEventListener('click', function () { qvState.colorIdx = Number(b.getAttribute('data-cidx')); zeigeQvWahl(); });
    });
    zeigeQvWahl();
  }
  // Menge und Variante ändern nur diese Stellen. Das ganze Fenster neu zu zeichnen ließ es bei jedem Klick auf + und − neu aufgehen.
  function zeigeQvWahl() {
    var p = qvState.product;
    var sel = (p.colors || [])[qvState.colorIdx];
    var preis = sel && sel.price != null ? sel.price : p.price;
    var foto = el('qvFoto');
    var src = imgUrl(sel && sel.image ? sel.image : p.image);
    if (foto.getAttribute('src') !== src) foto.src = src;
    foto.alt = p.name + (sel && sel.name ? ', ' + sel.name : '');
    el('qvPreis').textContent = eur(preis);
    el('qvQty').textContent = qvState.qty;
    if (el('qvVarName')) el('qvVarName').textContent = sel ? sel.name : '';
    if (el('qvAdd')) el('qvAdd').textContent = 'In den Warenkorb · ' + eur(preis * qvState.qty);
    el('qvWrap').querySelectorAll('[data-cidx]').forEach(function (b) {
      b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-cidx')) === qvState.colorIdx));
    });
  }

  // ── Kürzlich angesehen ────────────────────────────────────
  // Gemerkt wird hier in der Schnellansicht und auf den Produktseiten (produkt-premium.js, initZuletzt)
  function renderRecent() {
    var items = getRecent().map(byId).filter(Boolean).slice(0, 10);
    var sec = el('recentSec');
    if (!items.length) { sec.style.display = 'none'; return; }
    sec.style.display = 'block';
    el('recentStrip').innerHTML = items.map(window.MaiosVerkauf.verlaufKarte).join('');
  }

  // ── Newsletter (echte Double-Opt-In-API) ──────────────────
  function bindNewsletter() {
    var form = el('nlForm');
    var msg = el('nlMsg');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var email = el('nlEmail').value.trim();
      var gueltig = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      el('nlEmail').setAttribute('aria-invalid', String(!gueltig));
      if (!gueltig) {
        el('nlEmail').focus();
        msg.className = 'nl-msg err';
        msg.textContent = 'Bitte gib eine gültige E-Mail-Adresse ein.';
        return;
      }
      var btn = el('nlSubmit');
      btn.disabled = true;
      msg.className = 'nl-msg';
      msg.textContent = 'Einen Moment …';
      fetch(apiUrl('/api/newsletter/subscribe'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email, source: 'startseite' })
      }).then(function (res) { return res.json().then(function (d) { return { ok: res.ok, d: d }; }); })
        .then(function (r) {
          btn.disabled = false;
          if (r.ok && r.d && r.d.success) {
            msg.className = 'nl-msg ok';
            msg.textContent = r.d.message || 'Fast geschafft! Bitte bestätige den Link in deiner E-Mail.';
            el('nlEmail').value = '';
          } else {
            msg.className = 'nl-msg err';
            msg.textContent = (r.d && r.d.error) || 'Anmeldung gerade nicht möglich. Bitte später erneut versuchen.';
          }
        })
        .catch(function () {
          btn.disabled = false;
          msg.className = 'nl-msg err';
          msg.textContent = 'Verbindung fehlgeschlagen. Bitte später erneut versuchen.';
        });
    });
  }

  // ── Kopfleiste / Fakten ───────────────────────────────────
  function bindHeader() {
    var nav = el('mainNav');
    var lastY = window.pageYOffset || 0;
    var hidden = false;
    window.addEventListener('scroll', function () {
      var y = window.pageYOffset || 0;
      if (y < 120) hidden = false;
      else if (y > lastY && y - lastY > 4) hidden = true;
      else if (y < lastY && lastY - y > 4) hidden = false;
      // Mit Fokus in der Leiste (z. B. beim Suchen) bleibt sie sichtbar
      if (nav.contains(document.activeElement)) hidden = false;
      nav.classList.toggle('nav-hidden', hidden);
      lastY = y;
    }, { passive: true });
  }
  // Lieferzeit-Spanne über alle Produkte aus products.json, z. B. "3–8"
  function lieferSpanne() {
    var von = Infinity;
    var bis = 0;
    products.forEach(function (p) {
      var m = /(\d+)\s*[-–]\s*(\d+)/.exec(p.shippingTime || '');
      if (m) { von = Math.min(von, Number(m[1])); bis = Math.max(bis, Number(m[2])); }
    });
    return bis ? von + '–' + bis : '';
  }
  // Lieferzeit und Anzahl aus products.json an jede Stelle, die sie nennt
  function wandPreise() {
    document.querySelectorAll('[data-wand]').forEach(function (a) {
      var p = byId(a.getAttribute('data-wand'));
      if (p) a.querySelector('.m-preis').textContent = soldOut(p) ? 'Nicht lieferbar' : eur(p.price);
    });
  }
  function startStats() {
    wandPreise();
    var lz = lieferSpanne();
    if (lz) document.querySelectorAll('[data-stat="lieferzeit"]').forEach(function (x) { x.textContent = lz; });
    document.querySelectorAll('[data-stat="anzahl"]').forEach(function (x) { x.textContent = products.length; });
  }

  // ── Menü am Handy / Tastatur ──────────────────────────────
  function openMobileMenu() {
    el('mobileWrap').style.display = 'block';
    el('hambBtn').setAttribute('aria-expanded', 'true');
    el('mobileClose').focus();
  }
  // zurueck === true: Fokus wieder auf den Menü-Knopf (nicht nach Sprunglinks)
  function closeMobileMenu(zurueck) {
    if (el('mobileWrap').style.display === 'none') return;
    el('mobileWrap').style.display = 'none';
    el('hambBtn').setAttribute('aria-expanded', 'false');
    if (zurueck === true) el('hambBtn').focus();
  }
  function bindChrome() {
    el('hambBtn').addEventListener('click', openMobileMenu);
    el('lupeBtn').addEventListener('click', function () { openMobileMenu(); el('searchInputMobile').focus(); });
    el('mobileOverlay').addEventListener('click', function () { closeMobileMenu(true); });
    el('mobileClose').addEventListener('click', function () { closeMobileMenu(true); });
    el('mobileWrap').querySelectorAll('nav a').forEach(function (a) {
      a.addEventListener('click', function () { closeMobileMenu(); });
    });
    el('cartBtn').addEventListener('click', openDrawer);
    el('stickyCartBtn').addEventListener('click', openDrawer);
    document.addEventListener('maios:korb', updateCartUI);
    document.addEventListener('keydown', function (e) {
      var menuAuf = el('mobileWrap').style.display !== 'none';
      if (e.key === 'Escape') {
        if (qvState) closeQv();
        else if (menuAuf) closeMobileMenu(true);
        return;
      }
      if (e.key !== 'Tab') return;
      var box = qvState ? el('qvWrap').querySelector('.qv')
        : menuAuf ? el('mobileWrap').querySelector('.mobile-menu')
        : null;
      if (box) fokusFalle(box, e);
    });
    // Mini-Cart bei Hover (nur Desktop sinnvoll)
    var wrap = el('cartWrap');
    var hideT = null;
    wrap.addEventListener('mouseenter', function () {
      if (window.innerWidth < 900) return;
      clearTimeout(hideT);
      renderMiniCart();
      el('miniCart').style.display = 'block';
    });
    wrap.addEventListener('mouseleave', function () {
      hideT = setTimeout(function () { el('miniCart').style.display = 'none'; }, 200);
    });
    // Such-Dropdown schließen bei Klick außerhalb
    document.addEventListener('click', function (e) {
      if (!e.target.closest('.nav-search')) {
        var d = el('searchDrop');
        if (d) d.style.display = 'none';
      }
    });
    var clearBtn = el('searchClear');
    clearBtn.addEventListener('click', function () {
      el('searchInputDesk').value = '';
      el('searchDrop').style.display = 'none';
      clearBtn.style.display = 'none';
      el('searchInputDesk').focus();
    });
  }

  // ── Init ──────────────────────────────────────────────────
  function init() {
    bindHeader();
    bindReel();
    bindChrome();
    bindNewsletter();
    updateCartUI();
    updateWishUI();
    attachGridActions(el('bestGrid'));
    attachGridActions(el('allGrid'));
    bindSortiment();
    setInterval(pruefeTag, 60000);

    // Ohne ?v=<Zeit> (Punkt 60): Das haengte jeden Besuch an einen vollen
    // Download, obwohl die Route per ETag ein 304 liefern kann. cache:'no-cache'
    // fragt trotzdem jedes Mal beim Server nach — der Bestand bleibt frisch.
    fetch('/products.json', { cache: 'no-cache' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (all) {
        // Cache für cart.js (Slug-Auflösung, Add-ons) — VOLLSTÄNDIGE Liste
        try { localStorage.setItem('allProducts', JSON.stringify(all)); } catch (e) { /* voll */ }
        // ALI-Produkte auf der Startseite ausblenden (wie app.js)
        products = all.filter(function (p) { return !p.sku || String(p.sku).indexOf('ALI') !== 0; });
        REEL_IDS = nurLieferbare(REEL_IDS).slice(0, 5);
        BEST_ORDER = nurLieferbare(BEST_ORDER).slice(0, 8);
        DEAL_POOL = nurLieferbare(DEAL_POOL);
        renderReelThumbs();
        goScene(0);
        renderCatTiles();
        renderDeal();
        renderBestsellers();
        var vorhin = vonVorhin();
        renderChips();
        renderAllGrid();
        renderRecent();
        startStats();
        if (vorhin) window.scrollBy(0, el('sortiment').getBoundingClientRect().top + vorhin.ab);
        else springeZurSprungmarke();
      })
      .catch(function (e) {
        console.error('❌ products.json laden fehlgeschlagen:', e);
        window.MaiosVerkauf.ladefehler(el('bestGrid'), 'Die Produkte lassen sich gerade nicht laden.');
        el('allGrid').innerHTML = '';
        el('sortiment').hidden = true;
        ['deal', 'regale', 'reel'].forEach(function (id) { el(id).hidden = true; });
      });

    bindSearch('searchInputDesk', el('searchDrop'), el('searchClear'));
    bindSearch('searchInputMobile', el('mobileResults'), null);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
