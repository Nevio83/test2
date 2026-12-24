// Image Color Selection - Mobile Optimized Version
console.log('🎨 Image Color Selection wird geladen...');

// ── Bilder in Anzeigegroesse ────────────────────────────────────────────
// Die Farbkacheln sind 50-75 px breit, die Quellen bis 618 px — am Handy
// wurde also grob das Zwoelffache an Bildpunkten geladen. Der Server liefert
// unter ?w=<breite> eine passende Fassung (Liste in server.js: 160/320/480/640).
// 160 deckt 75 px auch auf feinen Displays mit Reserve ab.
const KACHEL_BREITE = 160;

function kachelAdresse(pfad) {
    if (!pfad || /^data:|\?w=/.test(pfad)) return pfad;
    return pfad + (pfad.includes('?') ? '&' : '?') + 'w=' + KACHEL_BREITE;
}

/**
 * Vergleicht zwei Bildadressen so, wie der Browser sie sieht.
 *
 * Anlass: hier stand `img.src !== correctImagePath`. Links liefert der Browser
 * die AUFGELOESTE Adresse ("http://…/produkt%20bilder/x.png"), rechts stand ein
 * relativer Pfad ("../produkt bilder/x.png"). Die beiden waren nie gleich, also
 * wurde das Bild bei JEDEM Durchlauf neu zugewiesen — und ein zweites Mal
 * geladen. Am Handy waren das 77 KB umsonst, pro Produktseite.
 */
function gleicheAdresse(a, b) {
    try {
        return new URL(a, document.baseURI).href === new URL(b, document.baseURI).href;
    } catch (e) {
        return a === b;
    }
}

class ImageColorSelection {
    constructor() {
        this.productId = null;
        this.productData = null;
        this.selectedColor = null;
        this.productImages = {};
        
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', () => this.initialize());
        } else {
            setTimeout(() => this.initialize(), 100);
        }
    }
    
    async initialize() {
        try {
            // Extrahiere Produkt-ID aus URL
            this.productId = this.extractProductIdFromUrl();
            if (!this.productId) {
                console.error('Keine Produkt-ID gefunden');
                return;
            }
            
            // Lade Produktdaten
            await this.loadProductData();
            
            // Rendere die Farbauswahl UI und markiere erste Farbe (aber behalte Hauptbild)
            if (this.productData.colors && this.productData.colors.length > 0) {
                this.renderColorSelection();
                // Markiere erste Farbe visuell, aber OHNE Bildwechsel
                setTimeout(() => {
                    this.markFirstColorAsSelected();
                }, 100);
            }
            
        } catch (error) {
            console.error('Fehler bei der Initialisierung:', error);
        }
    }
    
    extractProductIdFromUrl() {
        // Bevorzugt <body data-product-id> (Slug-URLs), sonst alte ID-URL
        const bodyId = document.body && document.body.dataset ? document.body.dataset.productId : null;
        if (bodyId) return parseInt(bodyId);
        const match = window.location.pathname.match(/produkt-?(\d+)/i);
        return match ? parseInt(match[1]) : null;
    }
    
    async loadProductData() {
        try {
            // Punkt 60: das gemeinsame Versprechen aus app.js, sonst wie bisher selbst holen.
            const products = window.maiosProdukte
                ? await window.maiosProdukte()
                : await fetch('/products.json').then(r => r.json());
            this.productData = products.find(p => p.id === this.productId);
            
            if (!this.productData) {
                throw new Error(`Produkt mit ID ${this.productId} nicht gefunden`);
            }
            
            console.log('✅ Produktdaten geladen:', this.productData);
            
            // Lade farbspezifische Bilder
            this.loadColorImages();
            
            // Aktualisiere Farbauswahl-Bilder nach dem Laden
            setTimeout(() => {
                this.updateColorSelectionImages();
            }, 200);
        } catch (error) {
            console.error('Fehler beim Laden der Produktdaten:', error);
            throw error;
        }
    }
    
    loadColorImages() {
        if (!this.productData.colors) return;
        
        this.productData.colors.forEach(color => {
            let colorImagePath;
            
            if (color.image) {
                // Verwende das spezifische Farbbild
                colorImagePath = color.image;
                // Stelle sicher, dass der Pfad mit ../ beginnt für Produktseiten
                if (!colorImagePath.startsWith('../') && !colorImagePath.startsWith('http')) {
                    colorImagePath = '../' + colorImagePath;
                }
            } else {
                // Fallback auf Hauptbild
                colorImagePath = this.productData.image;
                if (!colorImagePath.startsWith('../') && !colorImagePath.startsWith('http')) {
                    colorImagePath = '../' + colorImagePath;
                }
            }
            
            // Speichere den Bildpfad für diese Farbe
            this.productImages[color.name] = colorImagePath;
            console.log(`📸 Bild für ${color.name}: ${colorImagePath}`);
        });
    }
    
    getColorSpecificImage(colorName) {
        const imagePath = this.productImages[colorName];
        if (imagePath) {
            console.log(`🎨 Lade Bild für ${colorName}: ${imagePath}`);
            return imagePath;
        }
        
        // Fallback auf Hauptbild
        let fallbackPath = this.productData.image;
        if (!fallbackPath.startsWith('../') && !fallbackPath.startsWith('http')) {
            fallbackPath = '../' + fallbackPath;
        }
        console.log(`🎨 Fallback Bild für ${colorName}: ${fallbackPath}`);
        return fallbackPath;
    }
    
    renderColorSelection() {
        // Finde oder erstelle Container
        let container = document.getElementById('colorSelection');
        
        if (!container) {
            container = this.createColorSelectionContainer();
        }
        
        if (!container) {
            console.warn('⚠️ Kein Container für Farbauswahl gefunden');
            return;
        }
        
        console.log('🎨 Rendere Farbauswahl für:', this.productData.colors.map(c => c.name));
        // Knöpfe statt Radiofelder: die Pfeiltasten blättern in der Galerie
        const colorOptionsHtml = this.productData.colors.map(color => {
            const imageUrl = this.getColorSpecificImage(color.name);
            return `
                <button type="button" class="color-option" data-color="${color.name}" aria-pressed="false">
                    <span class="color-image-container"><img src="${kachelAdresse(imageUrl)}" alt="" class="color-option-image"></span>
                    <span class="color-name">${color.name}</span>
                </button>
            `;
        }).join('');
        
        const html = `
            <style>
                .color-selection-wrapper { margin-bottom: 16px; padding-top: 16px; border-top: 1px solid var(--m-rand); }
                .selected-color-text { margin: 0 0 8px; font-weight: 500; }
                .color-options { display: grid; grid-template-columns: repeat(auto-fit, minmax(116px, 1fr)); gap: 8px; }
                .color-option { display: grid; grid-template-columns: 40px minmax(0, 1fr); align-items: center; gap: 4px; padding: 3px; border: 1px solid var(--m-feld-rand); border-radius: var(--m-radius); background: var(--m-flaeche); font-size: 15px; font-weight: 500; text-align: left; transition: background-color var(--m-t-schnell) var(--m-kurve); }
                .color-image-container { display: block; width: 40px; height: 40px; margin: 2px 0; }
                .color-option-image { display: block; width: 100%; height: 100%; object-fit: contain; }
                .color-option.selected { border-color: var(--m-text); box-shadow: inset 0 0 0 1px var(--m-text); }
                .color-option:active { background: var(--m-flaeche2); }
                @media (hover: hover) { .color-option:hover { border-color: var(--m-text); } }
            </style>
            <div class="color-selection-wrapper" role="group" aria-labelledby="farbwahl">
                <p class="selected-color-text" id="farbwahl">${this.auswahlText(this.productData.colors[0])}</p>
                <div class="color-options">
                    ${colorOptionsHtml}
                </div>
            </div>
        `;
        
        container.innerHTML = html;
        
        // Event Listener hinzufügen
        this.attachColorEventListeners();
        
        console.log('✅ Farbauswahl gerendert');
    }
    
    // Produkt 21 wählt ein Modell statt einer Farbe
    auswahlText(color) {
        return `${this.productId === 21 ? 'Modell' : 'Farbe'}: ${color.name}`;
    }
    
    // Zeigt, welche Kachel gewählt ist: Text darüber, Rahmen und aria-pressed
    markiereAuswahl(color) {
        const selectedColorText = document.querySelector('.selected-color-text');
        if (selectedColorText) selectedColorText.textContent = this.auswahlText(color);
        document.querySelectorAll('.color-option').forEach(opt => {
            const gewaehlt = opt.getAttribute('data-color') === color.name;
            opt.classList.toggle('selected', gewaehlt);
            opt.setAttribute('aria-pressed', String(gewaehlt));
        });
    }
    
    createColorSelectionContainer() {
        // Suche nach dem Hero-Bereich mit den Produktinfos
        const heroSection = document.querySelector('.product-hero .col-lg-6:first-child');
        
        if (heroSection) {
            const container = document.createElement('div');
            container.id = 'colorSelection';
            
            // Finde die Stelle nach dem Lead-Text und vor den Buttons
            const leadText = heroSection.querySelector('.lead');
            const buttonsContainer = heroSection.querySelector('.d-flex.align-items-center.gap-3');
            
            if (leadText && buttonsContainer) {
                // Füge zwischen Lead-Text und Buttons ein
                leadText.parentNode.insertBefore(container, buttonsContainer);
            } else if (buttonsContainer) {
                // Füge vor den Buttons ein
                heroSection.insertBefore(container, buttonsContainer);
            } else {
                // Füge am Ende des Hero-Bereichs ein
                heroSection.appendChild(container);
            }
            
            return container;
        }
        
        // Fallback auf alte Methode
        const parent = document.querySelector('.product-hero .container .row .col-lg-6') || 
                      document.querySelector('main') || 
                      document.body;
        
        if (parent) {
            const container = document.createElement('div');
            container.id = 'colorSelection';
            parent.appendChild(container);
            return container;
        }
        
        return null;
    }
    
    updateColorSelectionImages() {
        // Aktualisiere alle Farbauswahl-Bilder mit den korrekten Pfaden
        const colorOptions = document.querySelectorAll('.color-option');
        colorOptions.forEach(option => {
            const colorName = option.getAttribute('data-color');
            const img = option.querySelector('.color-option-image');
            if (img && colorName) {
                const correctImagePath = kachelAdresse(this.getColorSpecificImage(colorName));
                if (!gleicheAdresse(img.src, correctImagePath)) {
                    console.log(`🔄 Aktualisiere Bild für ${colorName}: ${correctImagePath}`);
                    img.src = correctImagePath;
                }
            }
        });
    }
    
    markFirstColorAsSelected() {
        // Markiere erste Farbe visuell OHNE Bildwechsel
        this.selectedColor = this.productData.colors[0];
        this.markiereAuswahl(this.selectedColor);

        // Auf der Produktkarte schon eine Farbe angetippt (verkauf.js)? Dann damit weitermachen
        let gewaehlt = null;
        try { gewaehlt = JSON.parse(sessionStorage.getItem('maios_farbe')); } catch (e) { /* gesperrter Speicher */ }
        if (!gewaehlt || gewaehlt.id !== this.productId) return;
        const farbe = this.productData.colors.find(c => c.name === gewaehlt.farbe);
        if (farbe) this.selectColor(farbe);
    }
    
    attachColorEventListeners() {
        document.querySelectorAll('.color-option').forEach(option => {
            option.addEventListener('click', (e) => {
                const colorName = e.currentTarget.getAttribute('data-color');
                const color = this.productData.colors.find(c => c.name === colorName);
                if (color) {
                    this.selectColor(color);
                }
            });
        });
    }
    
    selectColor(color) {
        this.selectedColor = color;
        this.markiereAuswahl(color);
        
        // Update Hauptbild
        this.updateMainImage(color);
        
        // Update Preis
        this.updatePrice(color);
    }
    
    updateMainImage(color) {
        // Nur das Hauptproduktbild ändern, nicht alle Bilder
        const mainProductImage = document.querySelector('.product-gallery img, .hero-image img, .main-product-image');
        const newImageUrl = this.getColorSpecificImage(color.name);
        
        if (mainProductImage) {
            mainProductImage.src = newImageUrl;
        } else {
            // Fallback: Suche nach dem ersten großen Bild
            const allImages = document.querySelectorAll('img');
            allImages.forEach(img => {
                // Nur Bilder ändern die größer als 200px sind (Hauptbilder)
                if (img.naturalWidth > 200 && (img.src.includes('350ml') || img.src.includes('Mixer'))) {
                    img.src = newImageUrl;
                }
            });
        }
    }
    
    updatePrice(color) {
        // Update Hero Section Preise
        const priceElements = document.querySelectorAll('.price-tag, .product-price');
        priceElements.forEach(el => {
            el.textContent = `€${color.price.toFixed(2)}`;
        });
        
        // Update durchgestrichenen Preis (originalPrice)
        const originalPriceElements = document.querySelectorAll('.text-decoration-line-through');
        originalPriceElements.forEach(el => {
            if (color.originalPrice) {
                el.textContent = `€${color.originalPrice.toFixed(2)}`;
            }
        });
        
        // Update Quick Order Preise (current-price)
        const currentPriceElements = document.querySelectorAll('.current-price');
        currentPriceElements.forEach(el => {
            el.textContent = `€${color.price.toFixed(2)}`;
        });
        
        // Update Total Preise
        const totalPriceElements = document.querySelectorAll('#totalPrice, #totalPrice-mobile');
        totalPriceElements.forEach(el => {
            const quantity = parseInt(document.getElementById('quantity')?.value || document.getElementById('quantity-mobile')?.value || 1);
            el.textContent = `€${(color.price * quantity).toFixed(2)}`;
        });
        
        console.log(`Preis aktualisiert auf: €${color.price.toFixed(2)} (Original: €${color.originalPrice?.toFixed(2) || 'N/A'})`);
        
        // WICHTIG: Erst window.product.price aktualisieren, DANN Bundles neu rendern
        if (window.product) {
            const oldPrice = window.product.price;
            window.product.price = color.price;
            console.log(`✅ window.product.price aktualisiert: ${oldPrice} → ${color.price}`);
        }
        
        // Update Bundle-Preise wenn Bundle-System vorhanden
        this.updateBundlePrices(color.price);
    }
    
    updateBundlePrices(newPrice) {
        console.log('🔄 updateBundlePrices aufgerufen mit:', newPrice);
        console.log('📦 window.product.price ist jetzt:', window.product?.price);
        console.log('🔍 Verfügbare Funktionen:', {
            renderBundlesWithImages: typeof window.renderBundlesWithImages,
            updateBundlePricesWithNewPrice: typeof window.updateBundlePricesWithNewPrice
        });
        
        // Versuche renderBundlesWithImages direkt aufzurufen
        if (typeof window.renderBundlesWithImages === 'function') {
            console.log('✅ Rufe renderBundlesWithImages auf mit window.product.price:', window.product.price);
            window.renderBundlesWithImages();
            console.log('✅ renderBundlesWithImages abgeschlossen');
            return;
        }
        
        // Fallback: Verwende updateBundlePricesWithNewPrice
        if (typeof window.updateBundlePricesWithNewPrice === 'function') {
            console.log('✅ Rufe updateBundlePricesWithNewPrice auf');
            window.updateBundlePricesWithNewPrice(newPrice);
            return;
        }
        
        console.log('⚠️ Keine Bundle-Update-Funktion verfügbar, verwende Fallback');
        
        // Fallback: Manuelle Aktualisierung
        const bundleOptions = document.querySelectorAll('.bundle-option');
        if (bundleOptions.length === 0) {
            console.log('⚠️ Keine .bundle-option Elemente gefunden');
        }
        
        bundleOptions.forEach((option) => {
            const qtyMatch = option.textContent.match(/(\d+)\s*Set/);
            if (!qtyMatch) return;
            
            const qty = parseInt(qtyMatch[1]);
            let discount = 0;
            if (qty === 2) discount = 0.15;
            if (qty === 3) discount = 0.20;
            
            const pricePerSet = newPrice * (1 - discount);
            const totalPrice = pricePerSet * qty;
            const savings = (newPrice - pricePerSet) * qty;
            
            // Update Hauptpreis
            const priceEl = option.querySelector('.price');
            if (priceEl) {
                priceEl.textContent = `€${totalPrice.toFixed(2)}`;
            }
            
            // Update Original-Preis
            const originalEl = option.querySelector('.original');
            if (originalEl && discount > 0) {
                originalEl.textContent = `€${(newPrice * qty).toFixed(2)}`;
            }
            
            // Update Savings
            const savingsEl = option.querySelector('.savings-text');
            if (savingsEl && savings > 0) {
                savingsEl.textContent = `Spare €${savings.toFixed(2)}`;
            }
        });
        
        console.log(`✅ Bundle-Preise manuell aktualisiert auf: €${newPrice.toFixed(2)}`);
    }
}

// Globale Funktionen
window.getSelectedColor = function() {
    return window.imageColorSelection ? window.imageColorSelection.selectedColor : null;
};

// Initialisiere die Farbauswahl
window.imageColorSelection = new ImageColorSelection();

console.log('✅ Image Color Selection geladen');
