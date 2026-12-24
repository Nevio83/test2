// Geraetetyp aus dem User-Agent (rein informativ fuer die Geraete-Conversion).
function detectDeviceType() {
    try {
        const ua = navigator.userAgent || '';
        if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua))) return 'Tablet';
        if (/Mobi|iPhone|Android.*Mobile|Windows Phone/i.test(ua)) return 'Mobil';
        return 'Desktop';
    } catch (e) {
        return null;
    }
}

// Liefert die SEO-Slug-URL einer Produktseite (root-relativ). Sucht den Slug im
// localStorage-Cache 'allProducts'; Fallback = alte ID-URL.
function cartProductHref(id) {
    let list = [];
    try { list = JSON.parse(localStorage.getItem('allProducts')) || []; } catch (e) { list = []; }
    const p = list.find(x => Number(x.id) === Number(id));
    return p && p.slug ? `/produkte/${p.slug}.html` : `/produkte/produkt-${id}.html`;
}

// Währungseinstellungen nach Land
const currencyByCountry = {
    'DE': { symbol: '€', code: 'EUR', name: 'Deutschland' },
    'US': { symbol: '$', code: 'USD', name: 'Vereinigte Staaten' },
    'GB': { symbol: '£', code: 'GBP', name: 'Vereinigtes Königreich' },
    'FR': { symbol: '€', code: 'EUR', name: 'Frankreich' },
    'IT': { symbol: '€', code: 'EUR', name: 'Italien' },
    'ES': { symbol: '€', code: 'EUR', name: 'Spanien' },
    'IE': { symbol: '€', code: 'EUR', name: 'Irland' },
    'AT': { symbol: '€', code: 'EUR', name: 'Österreich' },
    'CH': { symbol: 'CHF', code: 'CHF', name: 'Schweiz' },
    'NL': { symbol: '€', code: 'EUR', name: 'Niederlande' },
    'BE': { symbol: '€', code: 'EUR', name: 'Belgien' },
    'CA': { symbol: 'CAD$', code: 'CAD', name: 'Kanada' },
    'AU': { symbol: 'AUD$', code: 'AUD', name: 'Australien' },
    'JP': { symbol: '¥', code: 'JPY', name: 'Japan' },
    'BR': { symbol: 'R$', code: 'BRL', name: 'Brasilien' },
    'MX': { symbol: 'MX$', code: 'MXN', name: 'Mexiko' }
};

// Verwende currencyByCountry als COUNTRIES für Konsistenz
const COUNTRIES = currencyByCountry;

let currentCountry = 'DE';
let currentCurrency = currencyByCountry['DE']; // Initialisiere currentCurrency mit Deutschland als Standard

// Mache Währung global verfügbar für Gutschein-System
window.currentCurrency = currentCurrency;

// GLOBALE Funktion zum Abrufen des farbspezifischen Bildes
async function getCartItemImage(item) {
    console.log('🖼️ GLOBALER getCartItemImage für:', item.name, 'ID:', item.id);
    
    // Extrahiere Farbe aus dem Namen - suche nach dem letzten Klammerpaar
    let colorMatch = item.name.match(/\(([^)]+)\)(?!.*\([^)]*\))/);
    let color = null;
    
    if (colorMatch) {
        color = colorMatch[1];
        console.log('🎨 Extrahierte Farbe:', color);
        
        // Zusätzliches Debugging für Bundle-Namen
        if (item.name.includes('Sets')) {
            console.log('⚠️ Bundle-Produkt erkannt, Name:', item.name);
            // Bei Bundles die erste Farbe extrahieren (nicht "Sets")
            const allMatches = [...item.name.matchAll(/\(([^)]+)\)/g)];
            console.log('🔍 Alle gefundenen Klammern:', allMatches.map(m => m[1]));
            
            for (const match of allMatches) {
                if (!match[1].includes('Sets') && !match[1].includes('Set')) {
                    color = match[1];
                    console.log('🎨 Bundle Farbe gewählt:', color);
                    break;
                }
            }
        }
    }
    
    if (color) {
        try {
            // GLOBALER ANSATZ: Lade Produktdaten aus products.json
            const response = await fetch('products.json');
            const products = await response.json();
            const product = products.find(p => p.id == item.id);
            
            if (product && product.colors && Array.isArray(product.colors)) {
                const colorData = product.colors.find(c => c.name === color);
                if (colorData && colorData.image) {
                    console.log('✅ GLOBALES Farbbild gefunden:', colorData.image);
                    return colorData.image;
                }
            }
        } catch (error) {
            console.error('❌ Fehler beim Laden der Produktdaten:', error);
        }
    } else {
        console.log('❌ Keine Farbe im Namen gefunden:', item.name);
    }
    
    console.log('⚠️ Verwende Standard-Bild:', item.image);
    return item.image;
}

// Funktion für Bildladen-Fehlerbehandlung
function handleImageError(imgElement, itemName, attemptedPath) {
    console.error('❌ Bild konnte nicht geladen werden:', attemptedPath, 'für Produkt:', itemName);
    
    // Fallback zu Standard-Bild
    const fallbackPath = 'produkt bilder/ware.png';
    console.log('🔄 Verwende Fallback-Bild:', fallbackPath);
    
    if (imgElement.src !== fallbackPath) {
        imgElement.src = fallbackPath;
        imgElement.alt = itemName + ' (Bild nicht verfügbar)';
    }
}

// Globale Funktion für HTML-Template
window.handleImageError = handleImageError;

// Funktion zum Abrufen des Warenkorbs
function getCart() {
    try {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        return cart;
    } catch (e) {
        console.error("Fehler beim Laden des Warenkorbs:", e);
        return [];
    }
}

// ── Warenkorb-Abbrecher-Erinnerung (Opt-in) ──────────────────────────
// Speichert E-Mail + Warenkorb NUR wenn der Kunde die Checkbox aktiv ankreuzt
// und eine gueltige E-Mail eingetragen hat (DSGVO/UWG §7). Backend versendet
// zusaetzlich nur bei aktivem ENV-Flag.
function cartApiBase() {
    const isLocalStatic = ['localhost', '127.0.0.1'].includes(window.location.hostname)
        && window.location.port !== '3000';
    return isLocalStatic ? 'http://localhost:3000' : '';
}

function maybeCaptureCart() {
    try {
        const cb = document.getElementById('cartRemindCheckbox');
        const emailEl = document.getElementById('email');
        if (!cb || !cb.checked || !emailEl) return;
        const email = (emailEl.value || '').trim();
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return;
        const cart = getCart();
        if (!cart || !cart.length) return;
        const items = cart.map(i => ({
            id: i.id, name: i.name, price: i.price, image: i.image, quantity: i.quantity
        }));
        const currency = (window.currentCurrency && window.currentCurrency.code) || 'EUR';
        fetch(cartApiBase() + '/api/cart/remind-optin', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, cart: items, consent: true, currency })
        }).catch(() => {});
    } catch (e) { /* still */ }
}

function cartRemindOptout() {
    try {
        const emailEl = document.getElementById('email');
        const email = (emailEl && emailEl.value || '').trim();
        if (!email) return;
        fetch(cartApiBase() + '/api/cart/remind-optout', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email })
        }).catch(() => {});
    } catch (e) { /* still */ }
}

function onCartRemindToggle() {
    const cb = document.getElementById('cartRemindCheckbox');
    if (cb && cb.checked) maybeCaptureCart();
    else cartRemindOptout();
}
window.maybeCaptureCart = maybeCaptureCart;
window.onCartRemindToggle = onCartRemindToggle;

// Funktion zum Rendern des Warenkorbs
function renderCart() {
    updateCartPage();
}

// Funktion zum Speichern des Warenkorbs mit Farbauswahl
function saveCartWithColor(cart) {
    // Stelle sicher, dass Farben korrekt gespeichert werden
    const processedCart = cart.map(item => {
        // Wenn selectedColor vorhanden ist, stelle sicher dass der Name die Farbe enthält
        if (item.selectedColor && !item.name.includes(`(${item.selectedColor})`)) {
            item.name = item.name.replace(/\s*\([^)]*\)$/, '') + ` (${item.selectedColor})`;
        }
        return item;
    });
    localStorage.setItem('cart', JSON.stringify(processedCart));
    console.log('🛒 Warenkorb mit Farbauswahl gespeichert:', processedCart);
}

const currencyConversion = {
    'EUR': 1,
    'USD': 1.08,
    'GBP': 0.85,
    'CHF': 0.95,
    'CAD': 1.45,
    'AUD': 1.65,
    'JPY': 170,
    'BRL': 5.5,
    'MXN': 19.5
};

function convertPrice(eurPrice, currencyCode) {
    const factor = currencyConversion[currencyCode] || 1;
    return eurPrice * factor;
}

// Mache convertPrice global verfügbar
window.convertPrice = convertPrice;

// Versandkosten nach Land
function getShippingCost(countryCode) {
    // Pauschale Versandkosten pro Land (gleich wie shipping-calculator.js)
    const shippingCosts = {
        'DE': 0, 'AT': 0, 'CH': 0, 'FR': 0, 'IT': 0, 'ES': 0, 'IE': 0, 'NL': 0, 'BE': 0, 'GB': 0, 'PL': 0,
        'US': 12.00, 'CA': 12.00, 'MX': 15.00,
        'JP': 15.00, 'CN': 15.00, 'KR': 15.00, 'SG': 15.00,
        'AU': 20.00, 'NZ': 20.00,
        'BR': 18.00, 'AR': 18.00
    };
    
    // Verwende hasOwnProperty um 0 korrekt zu behandeln
    return Object.prototype.hasOwnProperty.call(shippingCosts, countryCode) ? shippingCosts[countryCode] : 15.00;
}

// Mache getShippingCost global verfügbar
window.getShippingCost = getShippingCost;

// Nominatim OpenStreetMap API für Adressvorschläge
let addressTimeout;

function searchAddresses(query) {
    if (query.length < 2) {
        document.getElementById('address-suggestions').style.display = 'none';
        return;
    }
    
    clearTimeout(addressTimeout);
    addressTimeout = setTimeout(async () => {
        try {
            const selectedCountry = document.getElementById('country').value;
            let searchQuery = query;
            
            // Wenn ein Land ausgewählt ist, nur in diesem Land suchen
            if (selectedCountry && selectedCountry !== '') {
                const countryName = currencyByCountry[selectedCountry]?.name || selectedCountry;
                searchQuery += `, ${countryName}`;
            }
            
            const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=50&q=${encodeURIComponent(searchQuery)}`);
            const data = await response.json();
            showAddressSuggestions(data);
        } catch (error) {
            console.error('Fehler beim Laden der Adressvorschläge:', error);
        }
    }, 100);
}

function showAddressSuggestions(addresses) {
    const suggestionsDiv = document.getElementById('address-suggestions');
    if (!suggestionsDiv) return;
    if (addresses.length === 0) {
        suggestionsDiv.style.display = 'none';
        return;
    }
    suggestionsDiv.innerHTML = addresses.map(addr => `
        <div class="address-suggestion" data-address="${addr.display_name.replace(/"/g, '&quot;')}">
            ${addr.display_name}
        </div>
    `).join('');
    suggestionsDiv.style.display = 'block';
    // Event-Delegation für Klicks auf Vorschläge
    suggestionsDiv.querySelectorAll('.address-suggestion').forEach(el => {
        el.onclick = function() {
            window.selectAddress(this.getAttribute('data-address'));
        };
    });
}

window.showAddressSuggestions = showAddressSuggestions;

function selectAddress(address) {
    document.getElementById('address').value = address;
    document.getElementById('address-suggestions').style.display = 'none';
    
    // Stadt aus Adresse extrahieren (normalerweise vor dem letzten Komma)
    const addressParts = address.split(',');
    if (addressParts.length >= 2) {
        const cityPart = addressParts[addressParts.length - 2].trim();
        const cityInput = document.getElementById('city');
        if (cityInput && cityPart) {
            // Entferne Postleitzahlen aus dem Stadtname falls vorhanden
            const cleanCity = cityPart.replace(/^\d{4,5}\s*/, '');
            cityInput.value = cleanCity;
        }
    }
    
    // Land aus Adresse extrahieren und automatisch im Dropdown setzen
    const countryMatch = address.match(/,\s*([A-Za-z\s]+)$/);
    if (countryMatch) {
        const country = countryMatch[1].trim();
        const countryCode = getCountryCodeFromName(country);
        if (countryCode && currencyByCountry[countryCode]) {
            const countrySelect = document.getElementById('country');
            if (countrySelect) {
                countrySelect.value = countryCode;
            }
            currentCountry = countryCode;
            currentCurrency = currencyByCountry[countryCode];
            window.currentCurrency = currentCurrency; // Update global
            updateCartPage();
        }
    }
    showHouseNumberHint();
}
window.selectAddress = selectAddress;

function showHouseNumberHint() {
    const hintDiv = document.getElementById('house-number-hint');
    
    if (hintDiv) {
        hintDiv.style.display = 'block';
        hintDiv.innerHTML = '<div class="alert alert-info mt-2"><i class="bi bi-info-circle"></i> Bitte Hausnummer eingeben</div>';
        setTimeout(() => {
            hintDiv.style.display = 'none';
        }, 5000);
    }
}

function getCountryCodeFromName(countryName) {
    const countryMap = {
        'Deutschland': 'DE',
        'Germany': 'DE',
        'United States': 'US',
        'USA': 'US',
        'United Kingdom': 'GB',
        'UK': 'GB',
        'Schweiz': 'CH',
        'Switzerland': 'CH',
        'Österreich': 'AT',
        'Austria': 'AT',
        'Frankreich': 'FR',
        'France': 'FR',
        'Italien': 'IT',
        'Italy': 'IT',
        'Spanien': 'ES',
        'Spain': 'ES',
        'Irland': 'IE',
        'Ireland': 'IE',
        'Niederlande': 'NL',
        'Netherlands': 'NL',
        'Belgien': 'BE',
        'Belgium': 'BE',
        'Canada': 'CA',
        'Kanada': 'CA',
        'Australia': 'AU',
        'Australien': 'AU',
        'Japan': 'JP',
        'Brasil': 'BR',
        'Brazil': 'BR',
        'Brasilien': 'BR',
        'Mexico': 'MX',
        'Mexiko': 'MX'
    };
    return countryMap[countryName];
}

function onCountryChange() {
    const selectedCountry = document.getElementById('country').value;
    if (selectedCountry && currencyByCountry[selectedCountry]) {
        currentCountry = selectedCountry;
        currentCurrency = currencyByCountry[selectedCountry];
        window.currentCurrency = currentCurrency; // Update global
        updateCartPage();
        
        // Adressfeld leeren wenn Land geändert wird
        document.getElementById('address').value = '';
    }
}

// Karten-Dropdown Funktionalität mit Touch-Unterstützung
function toggleCardDropdown() {
    const dropdown = document.getElementById('card-dropdown');
    const isVisible = dropdown.style.display === 'block';
    dropdown.style.display = isVisible ? 'none' : 'block';
    
    // Touch-Optimierung für mobile Geräte
    if (isVisible) {
        document.addEventListener('touchstart', handleOutsideClick, { passive: true, capture: true });
    } else {
        document.removeEventListener('touchstart', handleOutsideClick, { passive: true, capture: true });
    }
}

function handleOutsideClick(e) {
    const dropdown = document.getElementById('card-dropdown');
    const button = document.querySelector('[onclick="toggleCardDropdown()"]');
    
    if (!dropdown.contains(e.target) && !button.contains(e.target)) {
        dropdown.style.display = 'none';
        document.removeEventListener('touchstart', handleOutsideClick, { passive: true, capture: true });
    }
}

function selectCard(cardType) {
    const cardInput = document.getElementById('card-number');
    cardInput.placeholder = `${cardType} Kartennummer eingeben`;
    document.getElementById('card-dropdown').style.display = 'none';
}

// „95,96 €“, in der Währung des gewählten Landes
function geld(betrag) {
    return Number(betrag).toLocaleString('de-DE', { style: 'currency', currency: currentCurrency.code });
}

// „3-8 Werktage“ aus products.json mit langem Strich
function lieferzeit(produkt) {
    return String(produkt.shippingTime || '').replace(/(\d)-(\d)/, '$1–$2');
}

// Einmal je Seitenaufruf gewürfelt, sonst wechselten die Vorschläge bei jedem Klick auf „+“
const losnummern = {};
function losnummer(produkt) {
    losnummern[produkt.id] = losnummern[produkt.id] || Math.random();
    return losnummern[produkt.id];
}

let schonGezeichnet = false;

function updateCartPage() {
    const cartContent = document.getElementById('cartContent');
    let allProducts = [];
    try {
        allProducts = JSON.parse(localStorage.getItem('allProducts')) || [];
    } catch (e) { allProducts = []; }
    if (!allProducts.length) return;   // ladeWarenkorb() holt die Liste und zeichnet dann

    const cartItems = getCart();
    if (ergaenzeFarben(cartItems, allProducts)) {
        localStorage.setItem('cart', JSON.stringify(cartItems));
    }
    updateCartCounter();

    // Eingaben und Fokus überleben das Neuzeichnen (Menge, Entfernen, Farbe, Land)
    const eingaben = [...cartContent.querySelectorAll('#stripe-form input:not([type="hidden"])')]
        .map(feld => [feld.id, feld.type === 'checkbox' ? 'checked' : 'value', feld.type === 'checkbox' ? feld.checked : feld.value]);
    const fokusId = cartContent.contains(document.activeElement) ? document.activeElement.id : '';

    // Vorschläge nur, was lieferbar ist und noch nicht im Warenkorb liegt
    const cartIds = cartItems.map(item => Number(item.id));
    const frei = allProducts
        .filter(p => p.showInSlider !== false && p.inStock !== false && !cartIds.includes(Number(p.id)))
        .sort((a, b) => losnummer(a) - losnummer(b));

    const anzahl = cartItems.reduce((summe, item) => summe + item.quantity, 0);
    const bilder = [...cartContent.querySelectorAll('img')];
    cartContent.innerHTML = cartItems.length
        ? vollerWarenkorb(cartItems, allProducts, frei, anzahl)
        : leererWarenkorb(frei.slice(0, 4), allProducts);

    if (cartItems.length) {
        addColorSelectorsToCart(cartItems, allProducts);
        gutscheinEinsetzen();
        eingaben.forEach(([id, art, wert]) => {
            const feld = document.getElementById(id);
            if (feld) feld[art] = wert;
        });
    }
    // Fertige Bilder weiterbenutzen, sonst blinken sie bei jedem Klick auf + und −
    cartContent.querySelectorAll('img').forEach(neu => {
        const i = bilder.findIndex(alt => alt.src === neu.src && alt.className === neu.className);
        if (i >= 0) neu.replaceWith(bilder.splice(i, 1)[0]);
    });
    if (fokusId) (document.getElementById(fokusId) || document.querySelector('h1')).focus({ preventScroll: true });
    zeichneLeiste();
    if (schonGezeichnet) {
        document.getElementById('korbStatus').textContent = cartItems.length ? `${anzahl} Artikel im Warenkorb` : 'Der Warenkorb ist leer';
    }
    schonGezeichnet = true;
}

// Am Handy steht die Bestellung unter allen Artikeln. Bis sie im Bild ist, zeigt eine Leiste unten Summe und Weg dorthin.
let bestellungImBlick = null;
function zeichneLeiste() {
    const leiste = document.getElementById('pp-sticky');
    const bestellung = document.getElementById('bestellung');
    if (bestellungImBlick) bestellungImBlick.disconnect();
    if (!leiste || !('IntersectionObserver' in window)) return;
    if (!bestellung) { leiste.classList.remove('pp-sticky-show'); return; }
    leiste.querySelector('.checkout-total').textContent = bestellung.querySelector('.checkout-total').textContent;
    leiste.querySelector('button').onclick = () => {
        bestellung.scrollIntoView({ block: 'start' });
        bestellung.focus({ preventScroll: true });   // Tastatur und Vorleseprogramm gehen dort weiter
    };
    bestellungImBlick = new IntersectionObserver(sicht => {
        leiste.classList.toggle('pp-sticky-show', !sicht[sicht.length - 1].isIntersecting);
    }, { rootMargin: '0px 0px -80px 0px' });   // 80 px: so hoch ist die Leiste selbst
    bestellungImBlick.observe(bestellung);
}

// Sofort aus dem Zwischenspeicher zeichnen, dann noch einmal, falls Preise, Bestand oder Sortiment neuer sind
async function ladeWarenkorb() {
    updateCartPage();
    const vorher = localStorage.getItem('allProducts');
    await loadProducts();
    if (localStorage.getItem('allProducts') !== vorher) updateCartPage();
    if (!schonGezeichnet) {
        window.MaiosVerkauf.ladefehler(document.getElementById('cartContent'), 'Der Warenkorb lässt sich gerade nicht laden.');
    }
}

function leererWarenkorb(vorschlaege, allProducts) {
    return `
        <div class="m-leer">
            <p>Dein Warenkorb ist leer.</p>
            <div class="m-knopf-reihe">
                <a class="m-knopf m-knopf-kauf" href="/index.html#sortiment">Weiter einkaufen</a>
                ${geleert ? '<button type="button" class="m-knopf m-knopf-text" onclick="korbZurueck()">Rückgängig machen</button>' : ''}
            </div>
        </div>
        ${gespeichertes(allProducts)}
        <section class="korb-sortiment" aria-labelledby="sortimentTitel">
            <h2 class="m-titel" id="sortimentTitel">Aus dem Sortiment</h2>
            <div class="m-karten">
                ${vorschlaege.map(product => `
                    <article class="m-karte">
                        <a class="m-karte-link" href="${cartProductHref(product.id)}">
                            <span class="m-karte-foto"><img src="${product.image}?w=480" alt="" onerror="this.src='produkt bilder/ware.png'"></span>
                            <span class="m-karte-nr">Nr. ${String(product.id).padStart(3, '0')}</span>
                            <h3 class="m-karte-name">${product.name}</h3>
                        </a>
                        <p class="m-karte-fuss"><span class="m-preis">${geld(convertPrice(product.price, currentCurrency.code))}</span><span class="m-karte-lz">${lieferzeit(product)}</span></p>
                        <div class="m-karte-knoepfe">
                            <button type="button" class="addon-btn" id="dazu-${product.id}" data-artikel="${product.id}" onclick="addAddonToCart(Number(this.dataset.artikel))">In den Warenkorb<span class="m-nur-vorlesen">: ${product.name}</span></button>
                        </div>
                    </article>
                `).join('')}
            </div>
        </section>
    `;
}

// Hinweis der EU zur Gewährleistung, Pflicht vor dem Kauf (Verordnung (EU) 2025/1960). Er muss ganz und ohne Klick zu sehen
// sein. Er steht deshalb zweimal im Warenkorb, zu sehen ist immer einer: am Handy vor dem Kaufknopf, am Computer in der
// breiten linken Spalte, denn neben der Bestellung wäre er dort zu klein zum Lesen.
const GEWAEHR_TITEL = 'Deine gesetzlichen Gewährleistungsrechte';
const GEWAEHR_HINWEIS = `
    <a class="gewaehr-bild" href="infos/gewaehrleistung.html" target="_blank">
        <img src="images/eu-gewaehrleistung-de.jpg" width="880" height="1199" loading="lazy" alt="Hinweis der EU: mindestens zwei Jahre gesetzliche Gewährleistung.">
        Größer ansehen und als Text lesen
    </a>
    <p class="kasse-hinweis">Mehr dazu: <a class="gewaehr-link" href="https://europa.eu/youreurope/garantien" target="_blank" rel="noopener">europa.eu/youreurope/garantien</a></p>`;

function vollerWarenkorb(cartItems, allProducts, frei, anzahl) {
    // Höchstens zwei Vorschläge: je Artikel der erste freie aus "passtDazu" (products.json), sonst einer je Kategorie
    const passend = cartItems.map(item => {
        const produkt = allProducts.find(p => Number(p.id) === Number(item.id));
        return (produkt && produkt.passtDazu || []).map(id => frei.find(p => Number(p.id) === Number(id))).find(Boolean);
    });
    const ausKategorie = cartItems.map(item => frei.find(p => p.category === item.category));
    const addonProducts = [...new Set((passend.some(Boolean) ? passend : ausKategorie).filter(Boolean))].slice(0, 2);

    // Preise umrechnen für Anzeige
    const subtotal = cartItems.reduce((sum, item) => sum + (convertPrice(item.price, currentCurrency.code) * item.quantity), 0);
    const shipping = convertPrice(getShippingCost(currentCountry), currentCurrency.code);

    return `
        <div class="cart-layout">
            <section class="korb-kasten cart-items-section" aria-labelledby="artikelTitel">
                <div class="korb-kopf">
                    <h2 id="artikelTitel">${anzahl} Artikel</h2>
                    <button type="button" id="korb-leeren" class="m-knopf m-knopf-text clear-cart-btn" onclick="clearCart()">Warenkorb leeren</button>
                </div>
                <ul class="m-liste" id="cartItemsList">
                    ${cartItems.map((item, zeile) => {
                        const produkt = allProducts.find(p => Number(p.id) === Number(item.id));
                        const farbe = produkt && (produkt.colors || []).find(f => f.name === item.selectedColor);
                        const bild = (farbe && farbe.image) || item.image;
                        const preis = convertPrice(item.price, currentCurrency.code);
                        const weg = !produkt ? 'Wird nicht mehr angeboten, bitte entfernen'
                            : produkt.inStock === false ? 'Zurzeit nicht lieferbar, bitte entfernen' : '';
                        return `
                        <li class="cart-item" data-id="${item.id}">
                            <a class="cart-item-foto" href="${cartProductHref(item.id)}" tabindex="-1" aria-hidden="true"><img src="${bild}?w=320" alt="" class="m-foto cart-item-image" data-fehler-name="${item.name}" data-fehler-bild="${bild}" onerror="handleImageError(this, this.dataset.fehlerName, this.dataset.fehlerBild)"></a>
                            <div class="cart-item-details">
                                <h3 class="cart-item-name"><a href="${cartProductHref(item.id)}">${item.name}</a></h3>
                                ${produkt && !weg ? `<p class="korb-text">${produkt.description}</p>` : ''}
                                ${weg
                                    ? `<p class="korb-weg">${WARNZEICHEN}${weg}</p>`
                                    : `<p class="m-meta">${item.isBundle === true ? 'Set · ' : ''}Lieferzeit <span class="m-zeitraum">${lieferzeit(produkt)}</span></p>`}
                            </div>
                            <div class="quantity-controls">
                                <div class="m-menge" role="group" aria-label="Menge">
                                    <button type="button" class="quantity-btn" id="weniger-${zeile}" data-artikel="${item.id}" data-zeile="${zeile}" onclick="changeQuantity(Number(this.dataset.artikel), -1, Number(this.dataset.zeile))" aria-label="Eins weniger: ${item.name}"><i class="bi bi-dash" aria-hidden="true"></i></button>
                                    <span class="quantity-display">${item.quantity}</span>
                                    <button type="button" class="quantity-btn" id="mehr-${zeile}" data-artikel="${item.id}" data-zeile="${zeile}" onclick="changeQuantity(Number(this.dataset.artikel), 1, Number(this.dataset.zeile))" aria-label="Eins mehr: ${item.name}"><i class="bi bi-plus" aria-hidden="true"></i></button>
                                </div>
                                <button type="button" class="m-symbol remove-btn" id="weg-${zeile}" data-artikel="${item.id}" data-zeile="${zeile}" onclick="removeFromCart(Number(this.dataset.artikel), Number(this.dataset.zeile))" aria-label="Entfernen: ${item.name}"><i class="bi bi-trash3" aria-hidden="true"></i></button>
                                <p class="cart-item-price">${item.quantity > 1 ? `<span class="m-meta">${item.quantity} × ${geld(preis)}</span> ` : ''}<span class="m-preis">${geld(preis * item.quantity)}</span></p>
                            </div>
                            ${produkt && item.isBundle !== true ? `<button type="button" class="m-knopf m-knopf-text korb-spaeter" id="spaeter-${zeile}" data-artikel="${item.id}" data-zeile="${zeile}" onclick="fuerSpaeter(Number(this.dataset.artikel), Number(this.dataset.zeile))">Für später speichern<span class="m-nur-vorlesen">: ${item.name}</span></button>` : ''}
                        </li>
                    `;}).join('')}
                </ul>
            </section>

            <section class="korb-kasten checkout-section" id="bestellung" tabindex="-1" aria-labelledby="bestellungTitel">
                <div class="korb-kopf"><h2 id="bestellungTitel">Bestellung</h2></div>

                <div class="kasse-teil" id="gutscheinPlatz"></div>

                <div class="kasse-teil order-summary">
                    <div class="summary-row"><span>Zwischensumme</span><span class="m-preis">${geld(subtotal)}</span></div>
                    <div class="summary-row" id="voucherDiscountRow" hidden><span></span><span class="m-preis"></span></div>
                    <div class="summary-row"><span>Versand</span><span class="m-preis" id="versandKosten">${shipping === 0 ? 'Kostenlos' : geld(shipping)}</span></div>
                    <div class="summary-row total"><span>Gesamt</span><span class="m-preis checkout-total">${geld(subtotal + shipping)}</span></div>
                    <p class="m-meta">Endpreis inkl. MwSt.</p>
                </div>

                <!-- Enter im E-Mail-Feld bestellt nicht, es führt nur zum Knopf -->
                <form id="stripe-form" class="payment-form" novalidate onsubmit="if (pruefeKasse()) document.getElementById('submit-button').focus(); return false">
                    <div class="kasse-teil">
                        <div class="form-group">
                            <label for="email" class="m-label">E-Mail-Adresse</label>
                            <input type="email" id="email" class="m-feld" required autocomplete="email" spellcheck="false" placeholder="name@beispiel.de" aria-describedby="email-fehler" onblur="maybeCaptureCart()">
                            <p class="m-feld-fehler" id="email-fehler"></p>
                            <div class="agb-check">
                                <input type="checkbox" id="cartRemindCheckbox" onchange="onCartRemindToggle()">
                                <label for="cartRemindCheckbox">
                                    Erinnere mich per E-Mail an meinen Warenkorb, falls ich die Bestellung nicht sofort abschließe.
                                    <a href="infos/datenschutz.html" target="_blank">Datenschutz</a>
                                </label>
                            </div>
                        </div>

                        <div class="form-group">
                            <label for="country" class="m-label">Land</label>
                            <select id="country" class="m-feld" onchange="onCountryChange()" required autocomplete="country" aria-describedby="country-fehler country-hinweis">
                                <option value="">Land auswählen</option>
                                <option value="DE" ${currentCountry === 'DE' ? 'selected' : ''}>Deutschland</option>
                                <option value="FR" ${currentCountry === 'FR' ? 'selected' : ''}>Frankreich</option>
                                <option value="IT" ${currentCountry === 'IT' ? 'selected' : ''}>Italien</option>
                                <option value="ES" ${currentCountry === 'ES' ? 'selected' : ''}>Spanien</option>
                                <option value="IE" ${currentCountry === 'IE' ? 'selected' : ''}>Irland</option>
                            </select>
                            <p class="m-feld-fehler" id="country-fehler"></p>
                            <p class="kasse-hinweis" id="country-hinweis">Versand in alle Lieferländer kostenlos</p>
                        </div>

                        <!-- Versteckte Felder für Validierung -->
                        <input type="hidden" id="firstname" value="Kunde">
                        <input type="hidden" id="lastname" value="Stripe">
                        <input type="hidden" id="city" value="Stadt">
                        <input type="hidden" id="address" value="Adresse">
                        <input type="hidden" id="postcode" value="12345">
                    </div>

                    <div class="kasse-teil gewaehr-schmal">
                        <h3>${GEWAEHR_TITEL}</h3>
                        ${GEWAEHR_HINWEIS}
                    </div>

                    <fieldset class="kasse-teil agb-section">
                        <legend>Rechtliche Vereinbarungen</legend>
                        <div class="agb-check">
                            <input type="checkbox" id="agbCheckbox" required aria-describedby="agbCheckbox-fehler">
                            <label for="agbCheckbox">
                                Ich stimme den <a href="infos/agb.html" target="_blank">Allgemeinen Geschäftsbedingungen</a> zu.
                            </label>
                        </div>
                        <p class="m-feld-fehler" id="agbCheckbox-fehler"></p>
                        <p class="kasse-hinweis">
                            Zum Nachlesen:
                            <a href="infos/widerruf.html#belehrung" target="_blank">Widerrufsbelehrung</a> ·
                            <a href="infos/datenschutz.html" target="_blank">Datenschutzerklärung</a>
                        </p>
                    </fieldset>

                    <div class="kasse-teil">
                        <p id="card-errors" class="m-meldung m-meldung-fehler" role="alert"></p>
                        <!-- § 312j BGB: Gesamtpreis direkt über dem Knopf, auf dem Knopf nur dieser Wortlaut. AGB § 2 nennt ihn auch. -->
                        <p class="kasse-summe" id="kasse-summe"><span>Gesamt <span class="m-meta">inkl. MwSt. und Versand</span></span><span class="m-preis checkout-total">${geld(subtotal + shipping)}</span></p>
                        <button type="button" id="submit-button" class="m-knopf m-knopf-kauf m-knopf-breit checkout-btn" onclick="handleCheckout()" aria-describedby="kasse-summe"><span class="button-text">Zahlungspflichtig bestellen</span></button>
                        <p class="kasse-hinweis" id="kasse-status" role="status"></p>
                        <p class="kasse-hinweis">Im nächsten Schritt bezahlst du bei Stripe: mit Karte, Klarna, Google Pay oder Apple Pay. 30 Tage Rückgabe.</p>
                    </div>
                </form>
            </section>

            <section class="korb-kasten gewaehr-breit" aria-labelledby="gewaehrTitel">
                <div class="korb-kopf"><h2 id="gewaehrTitel">${GEWAEHR_TITEL}</h2></div>
                <div class="kasse-teil">${GEWAEHR_HINWEIS}</div>
            </section>

            ${addonProducts.length ? `
            <section class="korb-kasten addon-section" aria-labelledby="dazuTitel">
                <div class="korb-kopf"><h2 id="dazuTitel">Noch etwas dazu?</h2></div>
                <ul class="m-liste">
                    ${addonProducts.map(addon => `
                        <li class="addon-card">
                            <a class="addon-card-info" href="${cartProductHref(addon.id)}">
                                <span class="cart-item-foto"><img src="${addon.image}?w=160" class="m-foto addon-card-img" alt="" onerror="this.src='produkt bilder/ware.png'"></span>
                                <span><span class="addon-card-title">${addon.name}</span> <span class="m-preis">${geld(convertPrice(addon.price, currentCurrency.code))}</span></span>
                            </a>
                            <button type="button" class="m-knopf m-knopf-rand addon-btn" id="dazu-${addon.id}" data-artikel="${addon.id}" onclick="addAddonToCart(Number(this.dataset.artikel))">Hinzufügen<span class="m-nur-vorlesen">: ${addon.name}</span></button>
                        </li>
                    `).join('')}
                </ul>
            </section>
            ` : ''}

            ${gespeichertes(allProducts)}
        </div>
    `;
}

// „Für später“: dieselbe Liste wie auf wishlist.html, hier die fünf neuesten
function gespeichertes(allProducts) {
    const liste = liesMerkliste();
    if (!liste.length) return '';
    return `
        <section class="korb-kasten spaeter-section" aria-labelledby="spaeterTitel">
            <div class="korb-kopf"><h2 id="spaeterTitel">Für später (${liste.length})</h2><a class="m-knopf m-knopf-text" href="/wishlist.html">Alle zeigen</a></div>
            <ul class="m-liste">
                ${[...liste].reverse().slice(0, 5).map(eintrag => {
                    const produkt = allProducts.find(p => Number(p.id) === Number(eintrag.id));
                    return MaiosVerkauf.merkZeile(eintrag, produkt, produkt && geld(convertPrice(produkt.price, currentCurrency.code)), 'h3');
                }).join('')}
            </ul>
        </section>`;
}

// ── Kasse: Fehler stehen im Textfluss, mit Symbol und Satz ───────────
const WARNZEICHEN = '<i class="bi bi-exclamation-circle" aria-hidden="true"></i>';

function pruefeKasse() {
    const email = document.getElementById('email').value.trim();
    const maengel = {
        email: !email ? 'Bitte gib deine E-Mail-Adresse ein.'
            : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? 'Diese E-Mail-Adresse ist unvollständig. So sieht sie aus: name@beispiel.de' : '',
        country: document.getElementById('country').value ? '' : 'Bitte wähle ein Land aus.',
        agbCheckbox: document.getElementById('agbCheckbox').checked ? '' : 'Bitte stimme den Allgemeinen Geschäftsbedingungen zu.'
    };
    Object.entries(maengel).forEach(([id, satz]) => {
        document.getElementById(id).setAttribute('aria-invalid', satz ? 'true' : 'false');
        document.getElementById(`${id}-fehler`).innerHTML = satz && WARNZEICHEN + satz;
    });
    const erster = Object.keys(maengel).find(id => maengel[id]);
    if (erster) document.getElementById(erster).focus();
    return !erster;
}

// Wer den Fehler behebt, wird die Meldung sofort los (gilt auch für das Gutscheinfeld)
function fehlerBehoben(event) {
    const feld = event.target;
    if (feld.getAttribute('aria-invalid') !== 'true') return;
    feld.setAttribute('aria-invalid', 'false');
    document.getElementById(feld.getAttribute('aria-describedby').split(' ')[0]).textContent = '';
}

function zeigeKassenfehler(satz) {
    const meldung = document.getElementById('card-errors');
    meldung.innerHTML = satz && WARNZEICHEN;
    meldung.append(satz);
}

function kasseLaedt(laedt) {
    document.getElementById('submit-button').setAttribute('aria-busy', laedt);
    document.getElementById('kasse-status').textContent = laedt ? 'Zahlungsseite wird geladen …' : '';
}

// Globale Checkout-Funktion
window.handleCheckout = async function() {
    console.log('🛒 handleCheckout aufgerufen');
    const submitButton = document.getElementById('submit-button');
    if (!submitButton || submitButton.getAttribute('aria-busy') === 'true' || !pruefeKasse()) return;
    
    // Hole Werte (versteckte Felder haben Standardwerte)
    const email = document.getElementById('email').value.trim();
    const firstname = document.getElementById('firstname').value.trim();
    const lastname = document.getElementById('lastname').value.trim();
    const country = document.getElementById('country').value;
    const city = document.getElementById('city').value.trim();
    const address = document.getElementById('address').value.trim();
    const postcode = document.getElementById('postcode').value.trim();
    
    console.log('✅ Validierung erfolgreich, starte Checkout...');
    zeigeKassenfehler('');
    kasseLaedt(true);
    
    // Hole Warenkorb
    const cart = JSON.parse(localStorage.getItem('cart')) || [];
    
    if (cart.length === 0) {
        kasseLaedt(false);
        zeigeKassenfehler('Dein Warenkorb ist leer.');
        return;
    }
    
    console.log('💳 Erstelle Stripe Checkout Session...');
    
    // Hole Rabatt-Informationen
    const appliedVoucher = localStorage.getItem('appliedVoucher');
    let discountData = null;
    
    if (appliedVoucher && window.getCartTotals) {
        const totals = window.getCartTotals();
        if (totals.discount > 0) {
            // Berechne Rabatt-Prozentsatz
            const discountPercent = Math.round((totals.discount / totals.subtotal) * 100);
            discountData = {
                code: appliedVoucher,
                percent: discountPercent
            };
            console.log('🎟 Rabatt wird angewendet:', discountData);
        }
    }
    
    // Sammle Kundendaten
    const customerInfo = {
        email: email,
        name: `${firstname} ${lastname}`,
        address: {
            line1: address,
            city: city,
            postal_code: postcode,
            country: country
        }
    };
    
    console.log('🏰 Sende Land an Server:', country);
    console.log('💱 Aktuelle Währung:', window.currentCurrency);
    
    try {
        console.log('📦 Zahlungsseite wird geladen...');
        
        // Express Checkout Metadata hinzufügen (für Apple Pay und Google Pay)
        if (!customerInfo.metadata) customerInfo.metadata = {};
        customerInfo.metadata.allow_express_checkout = 'true';
        
        // Konfiguriere die richtige API-URL für verschiedene Umgebungen.
        // Live + npm run dev (Port 3000): same-origin, relative URL.
        // Statische Dev-Server (z.B. VS-Code Live Server auf :5500) haben KEIN
        // Backend (POST → 405) → dort aufs lokale Node-Backend :3000 zeigen
        // (muss parallel laufen: npm run dev). CORS erlaubt 5500 serverseitig.
        const isLocalStatic = ['localhost', '127.0.0.1'].includes(window.location.hostname)
            && window.location.port !== '3000';
        const apiUrl = (isLocalStatic ? 'http://localhost:3000' : '') + '/api/create-checkout-session';
            
        console.log('🌐 API URL:', apiUrl);
        const response = await fetch(apiUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                cart,
                country,
                discount: discountData,
                customerInfo: customerInfo,
                device: detectDeviceType(), // rein informativ (Geraete-Conversion)
                // Kampagnen-Kennung des Marketing-Automaten, beim Ankommen
                // von view-tracker.js gemerkt. Rein informativ: Sie
                // beeinflusst weder Preis noch Versand, sondern beantwortet
                // nur die Frage, welches Video diese Bestellung gebracht hat.
                utm_campaign: (function () {
                    try { return sessionStorage.getItem('mkt_campaign') || localStorage.getItem('mkt_campaign') || null; }
                    catch (e) { return null; }
                })()
            })
        });
        
        if (!response.ok) {
            // Was der Kunde hier sieht, sieht er im teuersten Moment: direkt
            // nach dem Klick auf "Zahlungspflichtig bestellen".
            //
            // Frueher standen hier drei verschachtelte alert()-Fenster mit
            // Fehlernummer und rohem JSON. Zwei davon gingen sogar gleichzeitig
            // auf: Das throw stand INNERHALB des try und wurde vom eigenen
            // catch gefangen — die zweite Meldung behauptete dann "Kein JSON in
            // Antwort", obwohl das JSON gerade gelesen worden war, und ersetzte
            // die echte Server-Auskunft durch einen Allgemeinplatz.
            //
            // Jetzt: Rohdaten in die Konsole, ein verstaendlicher Satz vor den
            // Kunden. Verwendet wird ausschliesslich "message" — das ist das
            // Feld, das der Server bewusst fuer Menschen formuliert. "error"
            // ist eine technische Kennung ("Warenkorb veraltet") und bleibt
            // draussen.
            let rohtext = '';
            let daten = null;
            try {
                rohtext = await response.text();
                daten = JSON.parse(rohtext);
            } catch (e) {
                /* keine oder unlesbare Antwort — dann greift der Standardsatz */
            }
            console.error('Checkout abgelehnt:', response.status, rohtext.slice(0, 400));

            const fuerKunden = daten && typeof daten.message === 'string' && daten.message.trim()
                ? daten.message.trim()
                : 'Die Bestellung konnte gerade nicht gestartet werden. Bitte versuche es in einem Moment noch einmal.';
            throw new Error(fuerKunden);
        }
        
        const { url, error } = await response.json();
        
        if (error) {
            throw new Error(error);
        }
        
        if (!url) {
            throw new Error('Keine Checkout-URL erhalten');
        }
        
        console.log('✅ Checkout Session erstellt, leite weiter...');
        
        // Weiterleitung zu Stripe Checkout
        window.location.href = url;
        
    } catch (error) {
        console.error('❌ Zahlungsfehler:', error);
        
        // Ein TypeError von fetch heißt: keine Verbindung. Seine Meldung ist englisch und hilft niemandem.
        kasseLaedt(false);
        zeigeKassenfehler(error instanceof TypeError
            ? 'Keine Verbindung zum Shop. Bitte prüfe deine Internetverbindung und versuche es noch einmal.'
            : error.message);
    }
};


async function handleRedirectCheckout(methodName) {
    const form = document.getElementById('stripe-form');
    if (!form.checkValidity()) {
        form.reportValidity();
        return;
    }

    const checkoutSection = document.querySelector('.checkout-section');
    if (checkoutSection) {
        checkoutSection.innerHTML = `
            <div class="text-center p-5">
                <div class="spinner-border text-primary" role="status"></div>
                <h4 class="mt-3">Du wirst zu ${methodName} weitergeleitet …</h4>
            </div>`;
    }
    
    setTimeout(() => {
        localStorage.removeItem('cart');
        window.location.href = 'success.html';
    }, 2000);
}

// Zwei Farben eines Produkts sind zwei Zeilen mit derselben ID, deshalb zählt die Zeile.
// Passt sie nicht mehr (Warenkorb in einem anderen Tab geändert), wird nur neu gezeichnet.
function changeQuantity(productId, change, zeile) {
    const cart = getCart();
    if (cart[zeile] && Number(cart[zeile].id) === productId) {
        cart[zeile].quantity += change;
        if (cart[zeile].quantity <= 0) cart.splice(zeile, 1);
        localStorage.setItem('cart', JSON.stringify(cart));
    }
    updateCartPage();
}

function removeFromCart(productId, zeile) {
    const menge = (getCart()[zeile] || {}).quantity;
    changeQuantity(productId, -menge, zeile);
}

function liesMerkliste() {
    try {
        const liste = JSON.parse(localStorage.getItem('wishlist'));
        return Array.isArray(liste) ? liste : [];
    } catch (e) { return []; }
}

// Vom Warenkorb auf die Wunschliste, samt Farbe und Menge
function fuerSpaeter(productId, zeile) {
    const cart = getCart();
    const produkt = JSON.parse(localStorage.getItem('allProducts')).find(p => Number(p.id) === productId);
    if (produkt && cart[zeile] && Number(cart[zeile].id) === productId) {
        localStorage.setItem('wishlist', JSON.stringify(MaiosVerkauf.merkeArtikel(liesMerkliste(), cart[zeile], produkt)));
        cart.splice(zeile, 1);
        localStorage.setItem('cart', JSON.stringify(cart));
    }
    updateCartPage();
}

document.getElementById('cartContent').addEventListener('click', event => {
    const knopf = event.target.closest('[data-merk]');
    if (!knopf) return;
    const dieser = eintrag => MaiosVerkauf.merkSchluessel(eintrag) === knopf.dataset.eintrag;
    const liste = liesMerkliste();
    const eintrag = liste.find(dieser);
    const produkt = eintrag && JSON.parse(localStorage.getItem('allProducts')).find(p => Number(p.id) === Number(eintrag.id));
    if (knopf.dataset.merk === 'korb' && produkt) {
        localStorage.setItem('cart', JSON.stringify(MaiosVerkauf.merkInKorb(getCart(), eintrag, produkt)));
    }
    localStorage.setItem('wishlist', JSON.stringify(liste.filter(e => !dieser(e))));
    updateCartPage();
    document.querySelector('h1').focus({ preventScroll: true });
});

// Stand vor „Warenkorb leeren“, für „Rückgängig machen“
let geleert = null;

function clearCart() {
    geleert = localStorage.getItem('cart');
    localStorage.removeItem('cart');
    updateCartPage();
}

function korbZurueck() {
    localStorage.setItem('cart', geleert);
    geleert = null;
    updateCartPage();
}

// Add-on zum Warenkorb hinzufügen
function addAddonToCart(productId) {
    let allProducts = [];
    try {
        allProducts = JSON.parse(localStorage.getItem('allProducts')) || [];
    } catch (e) { 
        allProducts = []; 
    }
    
    const product = allProducts.find(p => Number(p.id) === Number(productId));
    if (!product) return;
    
    // Lade den aktuellen Warenkorb aus dem localStorage
    let cart = JSON.parse(localStorage.getItem('cart')) || [];
    const existing = cart.find(item => Number(item.id) === Number(productId));
    
    if (existing) {
        existing.quantity += 1;
    } else {
        cart.push({ ...product, quantity: 1 });
    }
    
    // Speichere den aktualisierten Warenkorb
    localStorage.setItem('cart', JSON.stringify(cart));
    
    // Aktualisiere die Anzeige
    updateCartPage();
}

// Stripe initialisieren - mit Fehlerbehandlung
let stripe, elements, cardNumber, cardExpiry, cardCvc;
let stripeInitialized = false;

// Stripe sicher initialisieren
function initializeStripe() {
  try {
    if (typeof Stripe !== 'undefined') {
      stripe = Stripe('pk_live_51SND1XFTodqoWLSI2s7ojW9E9Hm3nZqNZ2xkkG4OmUYOvV2AvfkzJIsrEvRUSgQAMbPAtEP7cLwsXklJnh1zMyAY00ptZs6E08');
      elements = stripe.elements({
        appearance: {
          theme: 'stripe',
          variables: {
            colorPrimary: '#667eea',
            colorBackground: '#ffffff',
            colorText: '#30313d',
            colorDanger: '#df1b41',
            fontFamily: 'system-ui, sans-serif'
          }
        }
      });
      console.log('✅ Stripe Elements erfolgreich initialisiert');
      return;
    }

    // Stripe-Skript laden und initialisieren
    const script = document.createElement('script');
    script.src = 'https://js.stripe.com/v3/';
    script.async = true;
    script.onload = function() {
      // Stripe ist geladen und initialisiert
      console.log('✅ Stripe Elements erfolgreich initialisiert');
      stripeInitialized = true;
      
      // Stripe-Objekt initialisieren
      if (window.Stripe) {
        stripe = Stripe('pk_live_51SND1XFTodqoWLSI2s7ojW9E9Hm3nZqNZ2xkkG4OmUYOvV2AvfkzJIsrEvRUSgQAMbPAtEP7cLwsXklJnh1zMyAY00ptZs6E08');
        elements = stripe.elements({
          appearance: {
            theme: 'stripe',
            variables: {
              colorPrimary: '#667eea',
              colorBackground: '#ffffff',
              colorText: '#30313d',
              colorDanger: '#df1b41',
              fontFamily: 'system-ui, sans-serif'
            }
          }
        });
      }
    };
    
    document.head.appendChild(script);
  } catch (error) {
    console.warn('Stripe initialization failed:', error);
    return false;
  }
}

// Stripe Elements mounten
function mountStripeElements() {
    if (!stripe || !elements) {
        console.error('Stripe nicht initialisiert');
        return;
    }
    
    // Card Number Element
    const cardNumberElement = document.getElementById('card-number-element');
    if (cardNumberElement && !cardNumber) {
        cardNumber = elements.create('cardNumber', {
            placeholder: 'Kartennummer',
            showIcon: true
        });
        cardNumber.mount('#card-number-element');
        
        cardNumber.on('change', function(event) {
            const displayError = document.getElementById('card-errors');
            if (event.error) {
                displayError.textContent = event.error.message;
            } else {
                displayError.textContent = '';
            }
        });
    }
    
    // Card Expiry Element
    const cardExpiryElement = document.getElementById('card-expiry-element');
    if (cardExpiryElement && !cardExpiry) {
        cardExpiry = elements.create('cardExpiry', {
            placeholder: 'MM/JJ'
        });
        cardExpiry.mount('#card-expiry-element');
    }
    
    // Card CVC Element
    const cardCvcElement = document.getElementById('card-cvc-element');
    if (cardCvcElement && !cardCvc) {
        cardCvc = elements.create('cardCvc', {
            placeholder: 'CVC'
        });
        cardCvc.mount('#card-cvc-element');
    }
}

// Stripe Form Setup
function setupStripeForm() {
    const form = document.getElementById('stripe-form');
    if (!form) return;
    
    // Entferne bestehende Event Listener
    const newForm = form.cloneNode(true);
    form.parentNode.replaceChild(newForm, form);
    
    newForm.addEventListener('submit', async function(event) {
        event.preventDefault();
        
        if (!stripe || !cardNumber) {
            zeigeKassenfehler('Zahlungssystem wird geladen, bitte warte einen Moment.');
            return;
        }
        
        const submitButton = document.getElementById('submit-button');
        const spinner = submitButton.querySelector('.spinner-border');
        const buttonText = submitButton.querySelector('.button-text');
        
        // Button deaktivieren und Spinner anzeigen
        submitButton.disabled = true;
        spinner.style.display = 'inline-block';
        buttonText.innerHTML = '<i class="bi bi-hourglass-split"></i> Verarbeitung...';
        
        // Formulardaten sammeln
        const formData = new FormData(newForm);
        const billingDetails = {
            name: `${formData.get('firstname') || ''} ${formData.get('lastname') || ''}`.trim(),
            email: formData.get('email'),
            address: {
                line1: formData.get('address'),
                city: formData.get('city'),
                postal_code: formData.get('postcode'),
                country: formData.get('country')
            }
        };
        
        try {
            // Payment Method erstellen
            const {error, paymentMethod} = await stripe.createPaymentMethod({
                type: 'card',
                card: cardNumber,
                billing_details: billingDetails
            });
            
            if (error) {
                throw error;
            }
            
            // Hier würdest du normalerweise eine Server-Anfrage machen
            // Für Demo-Zwecke simulieren wir eine erfolgreiche Zahlung
            console.log('Payment Method erstellt:', paymentMethod);
            
            // Warenkorb leeren und zur Erfolgsseite weiterleiten
            localStorage.removeItem('cart');
            window.location.href = 'success.html';
            
        } catch (error) {
            console.error('Zahlungsfehler:', error);
            const errorElement = document.getElementById('card-errors');
            if (errorElement) {
                errorElement.textContent = error.message || 'Ein Fehler ist aufgetreten. Bitte versuch es noch einmal.';
            }
            
            // Button wieder aktivieren
            submitButton.disabled = false;
            spinner.style.display = 'none';
            buttonText.textContent = 'Zahlungspflichtig bestellen';
        }
    });
}

document.addEventListener('DOMContentLoaded', function() {
    ladeWarenkorb();
    document.getElementById('cartContent').addEventListener('input', fehlerBehoben);
    // Warenkorb oder Gutschein in einem anderen Tab geändert
    window.addEventListener('storage', event => {
        if (event.key === 'cart' || event.key === 'appliedVoucher') updateCartPage();
    });
    // Mit „Zurück“ von Stripe: ohne Neuzeichnen drehte sich der Knopf weiter
    window.addEventListener('pageshow', event => { if (event.persisted) updateCartPage(); });
    
    // Stripe sicher initialisieren
    if (initializeStripe()) {
        setupStripeForm();
    }
    
    document.addEventListener('click', function(event) {
        const dropdown = document.getElementById('card-dropdown');
        const button = event.target.closest('button');
        if (dropdown && !button?.onclick?.toString().includes('toggleCardDropdown')) {
            dropdown.style.display = 'none';
        }
        
        const suggestions = document.getElementById('address-suggestions');
        if (suggestions && !event.target.closest('#address') && !event.target.closest('#address-suggestions')) {
            suggestions.style.display = 'none';
        }
    });

    // Prevent clicks on interactive elements from causing unwanted behavior
    document.addEventListener('click', function(event) {
        // Check if the clicked element is an interactive element that should not trigger default behaviors
        const interactiveElements = [
            '.quantity-btn',
            '.remove-btn', 
            '.addon-btn',
            '.cart-item',
            '.quantity-controls',
            '.quantity-display',
            'button[onclick*="changeQuantity"]',
            'button[onclick*="removeFromCart"]',
            'button[onclick*="addAddonToCart"]',
            'button[onclick*="clearCart"]'
        ];
        
        // If the clicked element or its parent matches any interactive element, prevent unwanted propagation
        const isInteractiveElement = interactiveElements.some(selector => 
            event.target.matches(selector) || event.target.closest(selector)
        );
        
        if (isInteractiveElement) {
            // Allow the click to proceed normally but prevent unwanted side effects
            event.stopPropagation();
        }
    });
});


// --- NEUE ADRESSVORSCHLAG-LOGIK ---
function setupPostcodeAutocomplete() {
    const postcodeInput = document.getElementById('postcode');
    const cityInput = document.getElementById('city');
    const addressInput = document.getElementById('address');
    const suggestionsDiv = document.getElementById('address-suggestions');
    if (!postcodeInput || !suggestionsDiv) return;

    let lastQuery = '';
    let debounceTimeout;

    // Setup for postcode field
    postcodeInput.addEventListener('input', function() {
        const value = postcodeInput.value.trim();
        const country = document.getElementById('country')?.value || '';
        if (value.length < 2) {
            suggestionsDiv.style.display = 'none';
            return;
        }
        clearTimeout(debounceTimeout);
        debounceTimeout = setTimeout(async () => {
            lastQuery = value;
            try {
                let query = value;
                let url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=100&q=${encodeURIComponent(query)}`;
                if (country) {
                    url += `&countrycodes=${country.toLowerCase()}`;
                }
                const response = await fetch(url);
                const data = await response.json();
                if (postcodeInput.value.trim() !== lastQuery) return;
                // Filter: Zeige alle Vorschläge, die die Eingabe irgendwo in PLZ oder Ort enthalten
                const filtered = data.filter(addr => {
                    if (!addr.address) return false;
                    const plz = (addr.address.postcode || '').toLowerCase();
                    const ort = (addr.address.city || addr.address.town || addr.address.village || addr.address.hamlet || '').toLowerCase();
                    const val = value.toLowerCase();
                    // Filtere nach Land
                    if (country && addr.address.country_code && addr.address.country_code.toLowerCase() !== country.toLowerCase()) return false;
                    return plz.includes(val) || ort.includes(val);
                });
                if (!Array.isArray(filtered) || filtered.length === 0) {
                    suggestionsDiv.style.display = 'none';
                    return;
                }
                suggestionsDiv.innerHTML = await Promise.all(filtered.map(async addr => {
                    let plz = addr.address.postcode || '';
                    const ort = addr.address.city || addr.address.town || addr.address.village || addr.address.hamlet || '';
                    const land = addr.address.country || '';
                    const countryCode = addr.address.country_code ? addr.address.country_code.toUpperCase() : '';
                    // Wenn keine PLZ vorhanden, versuche alle PLZ für die Stadt zu finden
                    if (!plz && ort && land) {
                        try {
                            let url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=50&q=${encodeURIComponent(ort + ' ' + land)}`;
                            if (country) {
                                url += `&countrycodes=${country.toLowerCase()}`;
                            }
                            const resp = await fetch(url);
                            const res = await resp.json();
                            const plzSet = new Set();
                            res.forEach(r => {
                                if (r.address && r.address.postcode) plzSet.add(r.address.postcode);
                            });
                            if (plzSet.size > 0) {
                                plz = Array.from(plzSet).join(', ');
                            } else {
                                plz = '';
                            }
                        } catch (e) {
                            plz = '';
                        }
                    }
                    // Immer einen Vorschlag anzeigen, auch wenn keine PLZ gefunden wurde
                    if (plz) {
                        // Wenn mehrere PLZ vorhanden sind, nimm die erste für data-plz
                        const firstPlz = plz.split(',')[0].trim();
                        return `<div class="address-suggestion" tabindex="0" data-plz="${firstPlz}" data-country="${countryCode}">${plz} ${ort}, ${land}</div>`;
                    } else {
                        return `<div class="address-suggestion" tabindex="0" data-plz="" data-country="${countryCode}">${ort}, ${land} (PLZ nicht gefunden)</div>`;
                    }
                })).then(htmlArr => htmlArr.join(''));
                const rect = postcodeInput.getBoundingClientRect();
                suggestionsDiv.style.position = 'absolute';
                suggestionsDiv.style.top = (postcodeInput.offsetTop + postcodeInput.offsetHeight) + 'px';
                suggestionsDiv.style.left = postcodeInput.offsetLeft + 'px';
                suggestionsDiv.style.width = postcodeInput.offsetWidth + 'px';
                suggestionsDiv.style.display = 'block';
            } catch (e) {
                suggestionsDiv.style.display = 'none';
            }
        }, 50);
    });

    // Setup for city field
    if (cityInput) {
        cityInput.addEventListener('input', function() {
            const value = cityInput.value.trim();
            const country = document.getElementById('country')?.value || '';
            const postcode = postcodeInput.value.trim();
            
            if (value.length < 2) {
                suggestionsDiv.style.display = 'none';
                return;
            }
            
            clearTimeout(debounceTimeout);
            debounceTimeout = setTimeout(async () => {
                try {
                    let query = value;
                    if (postcode) query = `${postcode} ${value}`;
                    
                    let url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=50&q=${encodeURIComponent(query)}`;
                    if (country) {
                        url += `&countrycodes=${country.toLowerCase()}`;
                    }
                    
                    const response = await fetch(url);
                    const data = await response.json();
                    
                    const filtered = data.filter(addr => {
                        if (!addr.address) return false;
                        const city = (addr.address.city || addr.address.town || addr.address.village || '').toLowerCase();
                        return city.includes(value.toLowerCase());
                    });
                    
                    if (filtered.length === 0) {
                        suggestionsDiv.style.display = 'none';
                        return;
                    }
                    
                    suggestionsDiv.innerHTML = filtered.map(addr => {
                        const plz = addr.address.postcode || '';
                        const city = addr.address.city || addr.address.town || addr.address.village || '';
                        const country = addr.address.country || '';
                        return `<div class="address-suggestion" data-type="city" data-plz="${plz}" data-city="${city}">${plz} ${city}, ${country}</div>`;
                    }).join('');
                    
                    positionSuggestions(cityInput);
                    suggestionsDiv.style.display = 'block';
                } catch (e) {
                    suggestionsDiv.style.display = 'none';
                }
            }, 50);
        });
    }
    
    // Setup for address/street field
    if (addressInput) {
        addressInput.addEventListener('input', function() {
            const value = addressInput.value.trim();
            const country = document.getElementById('country')?.value || '';
            const postcode = postcodeInput.value.trim();
            const city = cityInput.value.trim();
            
            if (value.length < 3) {
                suggestionsDiv.style.display = 'none';
                return;
            }
            
            clearTimeout(debounceTimeout);
            debounceTimeout = setTimeout(async () => {
                try {
                    let query = value;
                    if (city) query = `${value}, ${city}`;
                    if (postcode) query = `${value}, ${postcode} ${city}`;
                    
                    let url = `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=30&q=${encodeURIComponent(query)}`;
                    if (country) {
                        url += `&countrycodes=${country.toLowerCase()}`;
                    }
                    
                    const response = await fetch(url);
                    const data = await response.json();
                    
                    const filtered = data.filter(addr => {
                        if (!addr.address) return false;
                        const street = (addr.address.road || addr.address.pedestrian || '').toLowerCase();
                        const houseNumber = addr.address.house_number || '';
                        return street.includes(value.toLowerCase()) || 
                               (street + ' ' + houseNumber).toLowerCase().includes(value.toLowerCase());
                    });
                    
                    if (filtered.length === 0) {
                        suggestionsDiv.style.display = 'none';
                        return;
                    }
                    
                    suggestionsDiv.innerHTML = filtered.map(addr => {
                        const street = addr.address.road || addr.address.pedestrian || '';
                        const houseNumber = addr.address.house_number || '';
                        const plz = addr.address.postcode || '';
                        const city = addr.address.city || addr.address.town || addr.address.village || '';
                        const fullAddress = `${street}${houseNumber ? ' ' + houseNumber : ''}`;
                        return `<div class="address-suggestion" data-type="street" data-street="${fullAddress}" data-plz="${plz}" data-city="${city}">${fullAddress}, ${plz} ${city}</div>`;
                    }).join('');
                    
                    positionSuggestions(addressInput);
                    suggestionsDiv.style.display = 'block';
                } catch (e) {
                    suggestionsDiv.style.display = 'none';
                }
            }, 50);
        });
    }
    
    function positionSuggestions(inputElement) {
        suggestionsDiv.style.position = 'absolute';
        suggestionsDiv.style.top = (inputElement.offsetTop + inputElement.offsetHeight) + 'px';
        suggestionsDiv.style.left = inputElement.offsetLeft + 'px';
        suggestionsDiv.style.width = inputElement.offsetWidth + 'px';
    }

    suggestionsDiv.onclick = function(e) {
        const el = e.target.closest('.address-suggestion');
        if (el) {
            const type = el.getAttribute('data-type');
            
            if (type === 'city') {
                const city = el.getAttribute('data-city');
                if (city) cityInput.value = city;
            } else if (type === 'street') {
                const street = el.getAttribute('data-street');
                const plz = el.getAttribute('data-plz');
                const city = el.getAttribute('data-city');
                if (street) addressInput.value = street;
                if (plz) postcodeInput.value = plz;
                if (city) cityInput.value = city;
            } else {
                // Original postcode logic
                const plz = el.getAttribute('data-plz');
                if (plz) {
                    postcodeInput.value = plz;
                } else {
                    // Fallback: extract postcode from text content
                    const suggestionText = el.textContent;
                    const plzMatch = suggestionText.match(/^(\d{4,5})/);
                    if (plzMatch) {
                        postcodeInput.value = plzMatch[1];
                    }
                }
                
                // Stadt aus dem Vorschlagstext extrahieren und setzen
                const suggestionText = el.textContent;
                const cityMatch = suggestionText.match(/^\d*\s*([^,]+)/);
                if (cityMatch && cityInput) {
                    cityInput.value = cityMatch[1].trim();
                }
            }
            
            // Land setzen, falls noch nicht gewählt
            const countrySelect = document.getElementById('country');
            const countryCode = el.getAttribute('data-country');
            if (countrySelect && countryCode && (!countrySelect.value || countrySelect.value !== countryCode)) {
                countrySelect.value = countryCode;
            }
            suggestionsDiv.style.display = 'none';
            postcodeInput.focus();
        }
    };
    suggestionsDiv.onkeydown = function(e) {
        if (e.key === 'Enter' && document.activeElement.classList.contains('address-suggestion')) {
            postcodeInput.value = document.activeElement.textContent;
            suggestionsDiv.style.display = 'none';
            postcodeInput.focus();
            e.preventDefault();
        }
    };
    let suggestionsHasFocus = false;
    suggestionsDiv.addEventListener('mouseenter', function() { suggestionsHasFocus = true; });
    suggestionsDiv.addEventListener('mouseleave', function() { suggestionsHasFocus = false; });
    // Add blur event listeners for all input fields with longer delay
    [postcodeInput, cityInput, addressInput].forEach(input => {
        if (input) {
            input.addEventListener('blur', function() {
                setTimeout(function() {
                    if (!suggestionsHasFocus && 
                        document.activeElement !== postcodeInput && 
                        document.activeElement !== cityInput && 
                        document.activeElement !== addressInput) {
                        suggestionsDiv.style.display = 'none';
                    }
                }, 800);
            });
        }
    });
    suggestionsDiv.addEventListener('blur', function() {
        setTimeout(function() {
            if (!postcodeInput.matches(':focus') && 
                !cityInput.matches(':focus') && 
                !addressInput.matches(':focus')) {
                suggestionsDiv.style.display = 'none';
            }
        }, 800);
    }, true);
    // Only hide suggestions when clicking far outside the form area
    document.addEventListener('click', function(e) {
        const formArea = document.querySelector('.payment-form') || document.querySelector('form');
        if (!suggestionsDiv.contains(e.target) && 
            e.target !== postcodeInput && 
            e.target !== cityInput && 
            e.target !== addressInput &&
            (!formArea || !formArea.contains(e.target))) {
            suggestionsDiv.style.display = 'none';
        }
    });
}
