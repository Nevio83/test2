// ============================================
// PRODUCT GALLERY COMPLETE - Kombinierte Galerie & Fullscreen
// Vereint product-image-gallery.js und product-image-fullscreen.js
// ============================================

// ── Bilder in Anzeigegroesse ────────────────────────────────────────────
// Gemessen an der Produktseite: die Vorschaubilder sind 56 px breit (Handy)
// bzw. 74 px (Rechner), die Quellen bis 800 px — geladen wurde also bis zum
// Vierzehnfachen der noetigen Bildpunkte. Der Server liefert unter ?w=<breite>
// eine passende Fassung (Liste in server.js: 160/320/480/640).
//
// WICHTIG: verkleinert wird nur, was ANGEZEIGT wird. this.images behaelt die
// vollen Adressen — Hauptbild und Vollbild-Ansicht haengen daran, und dort
// waere eine 160-px-Fassung sofort sichtbar unscharf.
const VORSCHAU_BREITE = 160;

function vorschauAdresse(pfad) {
    if (!pfad || /^data:|\?w=/.test(pfad)) return pfad;
    return pfad + (pfad.includes('?') ? '&' : '?') + 'w=' + VORSCHAU_BREITE;
}

/**
 * Zeigen zwei Adressen dieselbe Datei? Relativ ("../produkt bilder/…") und
 * absolut (img.src liefert immer absolut) werden gleich behandelt.
 * Bewusst nicht "gleicheAdresse" — so heisst schon eine globale Funktion in
 * color-image-selection.js, und eine zweite Deklaration wuerde sie ersetzen.
 */
function gleicheBildadresse(a, b) {
    try {
        return new URL(a, document.baseURI).href === new URL(b, document.baseURI).href;
    } catch (e) {
        return a === b;
    }
}

/** Nimmt die Groessenangabe wieder heraus — fuer Wege, die das Original brauchen. */
function volleAdresse(pfad) {
    return String(pfad || '').replace(/([?&])w=\d+(&|$)/, '$1').replace(/[?&]$/, '');
}

// ============================================
// TEIL 1: PRODUCT IMAGE GALLERY
// ============================================

class ProductImageGallery {
    constructor(productId, productName) {
        // Singleton Pattern für jede Produkt-ID
        if (window.galleryInstance && window.galleryInstance.productId === productId) {
            return window.galleryInstance;
        }
        
        this.productId = productId;
        this.productName = productName;
        this.currentImageIndex = 0;
        this.galleryContainer = null;
        this.mainImage = null;
        this.thumbnailsContainer = null;
        
        // Mapping der Produkte-IDs zu ihren Bildordnern
        const productImageFolders = {
            10: 'Elektrischer Wasserspender für Schreibtisch bilder',
            11: '350ml Elektrischer Mixer Entsafter bilder',
            17: 'Bluetooth Anti-Lost Finder Wassertropfen bilder',
            21: 'Led crystal lampe bilder',
            26: '4 In 1 Self Cleaning Hair Brush bilder',
            27: 'Volcanic Flame Aroma Essential Oil Diffuser bilder',
            32: 'Indoor Sensing Wall Lamp bilder',
            41: '2 in 1 öl sprayer Flasche bilder',
            42: 'Aroma Öl Diffusor bilder',
            43: 'Mini Thermal Drucker bilder',
            44: 'Smart Beamer bilder',
            45: 'Klimaanlage mit Displaybilder',
            47: 'Tumbler becher bilder',
            51: 'auto bildschirm bilder'
        };
        
        this.init();
        
        // Speichere Instanz global
        window.galleryInstance = this;
    }
    
    init() {
        // Mapping der Produkte-IDs zu ihren Bildordnern
        this.productImageFolders = {
            10: 'Elektrischer Wasserspender für Schreibtisch bilder',
            11: '350ml Elektrischer Mixer Entsafter bilder',
            17: 'Bluetooth Anti-Lost Finder Wassertropfen bilder',
            21: 'Led crystal lampe bilder',
            26: '4 In 1 Self Cleaning Hair Brush bilder',
            32: 'Indoor Sensing Wall Lamp bilder',
            33: 'Aromatherapy essential oil humidifier bilder',
            35: 'Thermische Massage bilder',
            38: 'Jade Stein bilder',
            40: 'Wärmender Untersetzter bilder',
            42: 'Aroma Öl Diffusor bilder',
            43: 'Mini Thermal Drucker bilder',
            44: 'Smart Beamer bilder',
            45: 'Klimaanlage mit Displaybilder',
            47: 'Tumbler becher bilder',
            48: 'Tumbler becher winter bilder',
            49: '40 Oz Tumbler With Handle Straw Insulated Halloween bilder',
            50: 'Krystall Ball Nachtlampe bilder',
            51: 'auto bildschirm bilder'
        };
        
        // Neue Produkte (seit 04.11.2026) bringen ihre Bilderliste selbst mit:
        // window.product.galerie = [{ src: 'produkt bilder/…', farbe: 'Schwarz' }].
        // Fuer sie muss hier keine Liste mehr gepflegt werden.
        const eigene = window.product && Number(window.product.id) === Number(this.productId) &&
            Array.isArray(window.product.galerie) ? window.product.galerie : null;
        if (eigene && eigene.length > 1) {
            this.images = eigene.map((b, i) => ({
                src: '../' + b.src,
                alt: `${this.productName} - Bild ${i + 1}`,
                color: b.farbe || 'Standard'
            }));
            this.createGalleryStructure();
            this.attachEventListeners();
            this.attachColorChangeListener();
        // Prüfe ob dieses Produkt einen Bildordner hat
        } else if (this.productImageFolders[this.productId]) {
            this.loadProductImages();
            this.createGalleryStructure();
            this.attachEventListeners();
            this.attachColorChangeListener();
        }
    }
    
    loadProductImages() {
        const folderName = this.productImageFolders[this.productId];
        
        // Definiere die Bilder basierend auf der Produkt-ID
        switch(this.productId) {
            case 10: // Elektrischer Wasserspender
                this.images = [
                    {
                        src: `../produkt bilder/Elektrischer Wasserspender für Schreibtisch.jpg`,
                        alt: 'Elektrischer Wasserspender für Schreibtisch - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Elektrischer Wasserspender für Schreibtisch schwarz.jpg`,
                        alt: 'Elektrischer Wasserspender für Schreibtisch - Schwarz',
                        color: 'Schwarz'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Elektrischer Wasserspender für Schreibtisch weiß.jpg`,
                        alt: 'Elektrischer Wasserspender für Schreibtisch - Weiß',
                        color: 'Weiß'
                    }
                ];
                break;

            case 51: // Auto Bildschirm
                this.images = [
                    {
                        src: `../produkt bilder/auto bildschirm.jpg`,
                        alt: 'Auto Bildschirm - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/auto bildschirm ansicht.jpg`,
                        alt: 'Auto Bildschirm - Ansicht',
                        color: 'Ansicht'
                    },
                    {
                        src: `../produkt bilder/${folderName}/auto bildschirm inhalt.jpg`,
                        alt: 'Auto Bildschirm - Inhalt',
                        color: 'Inhalt'
                    }
                ];
                break;
                
            case 11: // 350ml Elektrischer Mixer
                this.images = [
                    {
                        src: `../produkt bilder/350ml Elektrischer Mixer Entsafter.jpg`,
                        alt: '350ml Elektrischer Mixer Entsafter - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/350ml Elektrischer Mixer Entsafter Weiß.jpg`,
                        alt: '350ml Elektrischer Mixer Entsafter - Weiß',
                        color: 'Weiß'
                    },
                    {
                        src: `../produkt bilder/${folderName}/350ml Elektrischer Mixer Entsafter Rosa.png`,
                        alt: '350ml Elektrischer Mixer Entsafter - Rosa/Pink',
                        color: 'Pink'
                    },
                    {
                        src: `../produkt bilder/${folderName}/350ml Elektrischer Mixer Entsafter Blau.jpg`,
                        alt: '350ml Elektrischer Mixer Entsafter - Blau',
                        color: 'Blau'
                    }
                ];
                break;
                
            case 17: // Bluetooth Anti-Lost Finder
                this.images = [
                    {
                        src: `../produkt bilder/Bluetooth Anti-Lost Finder Wassertropfen.jpg`,
                        alt: 'Bluetooth Anti-Lost Finder - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Bluetooth Anti-Lost Finder Wassertropfen schwarz.png`,
                        alt: 'Bluetooth Anti-Lost Finder - Schwarz',
                        color: 'Schwarz'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Bluetooth Anti-Lost Finder Wassertropfen weiß.png`,
                        alt: 'Bluetooth Anti-Lost Finder - Weiß',
                        color: 'Weiß'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Bluetooth Anti-Lost Finder Wassertropfen grün.png`,
                        alt: 'Bluetooth Anti-Lost Finder - Grün',
                        color: 'Grün'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Bluetooth Anti-Lost Finder Wassertropfen pink.png`,
                        alt: 'Bluetooth Anti-Lost Finder - Pink',
                        color: 'Pink'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Bluetooth Anti-Lost Finder Wassertropfen gold.jpg`,
                        alt: 'Bluetooth Anti-Lost Finder - Gold',
                        color: 'Gold'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Bluetooth Anti-Lost Finder Wassertropfen Silber.jpg`,
                        alt: 'Bluetooth Anti-Lost Finder - Silber',
                        color: 'Silber'
                    }
                ];
                break;
                
            case 21: // Led crystal lampe
                this.images = [
                    {
                        src: `../produkt bilder/Led crystal lampe .jpg`,
                        alt: 'Led crystal lampe - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/Led crystal lampe  bilder/Led crystal Krone .png`,
                        alt: 'Led crystal lampe - Krone',
                        color: 'Krone'
                    },
                    {
                        src: `../produkt bilder/Led crystal lampe  bilder/Led Crystal Holz boden.png`,
                        alt: 'Led crystal lampe - Holz boden',
                        color: 'Holz boden'
                    },
                    {
                        src: `../produkt bilder/Led crystal lampe  bilder/Led crystal Krone anleitung.png`,
                        alt: 'Led crystal lampe - Krone Anleitung',
                        color: 'Krone Anleitung'
                    },
                    {
                        src: `../produkt bilder/Led crystal lampe  bilder/Led Crystal Holz boden anleitung.png`,
                        alt: 'Led crystal lampe - Holz boden Anleitung',
                        color: 'Holz boden Anleitung'
                    }
                ];
                break;
                
            case 26: // 4 In 1 Self Cleaning Hair Brush
                this.images = [
                    {
                        src: `../produkt bilder/4 In 1 Self Cleaning Hair Brush.jpg`,
                        alt: '4 In 1 Self Cleaning Hair Brush - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/4 In 1 Self Cleaning Hair Brush roland purple.jpg`,
                        alt: '4 In 1 Self Cleaning Hair Brush - Roland Purple',
                        color: 'Roland Purple'
                    },
                    {
                        src: `../produkt bilder/${folderName}/4 In 1 Self Cleaning Hair Brush lunar rock.jpg`,
                        alt: '4 In 1 Self Cleaning Hair Brush - Lunar Rock',
                        color: 'Lunar Rock'
                    }
                ];
                break;
                
            case 32: // Indoor Sensing Wall Lamp
                this.images = [
                    {
                        src: `../produkt bilder/Indoor Sensing Wall Lamp.jpg`,
                        alt: 'Indoor Sensing Wall Lamp - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Indoor Sensing Wall Lamp schwarz.jpg`,
                        alt: 'Indoor Sensing Wall Lamp - Schwarz',
                        color: 'Schwarz'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Indoor Sensing Wall Lamp weiß.jpg`,
                        alt: 'Indoor Sensing Wall Lamp - Weiß',
                        color: 'Weiß'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Indoor Sensing Wall Lamp anleitung.jpg`,
                        alt: 'Indoor Sensing Wall Lamp - Anleitung',
                        color: 'Anleitung'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Indoor Sensing Wall Lamp level.jpg`,
                        alt: 'Indoor Sensing Wall Lamp - Level',
                        color: 'Level'
                    }
                ];
                break;
                
            case 50: { // Krystall Ball Nachtlampe
                const folderName50 = 'Krystall Ball Nachtlampe bilder';
                this.images = [
                    {
                        src: `../produkt bilder/Krystall Ball Nachtlampe.jpg`,
                        alt: 'Krystall Ball Nachtlampe - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName50}/Krystall Ball Mond.jpg`,
                        alt: 'Krystall Ball Nachtlampe - Mond',
                        color: 'Mond'
                    },
                    {
                        src: `../produkt bilder/${folderName50}/Riesenrad.jpg`,
                        alt: 'Krystall Ball Nachtlampe - Riesenrad',
                        color: 'Riesenrad'
                    },
                    {
                        src: `../produkt bilder/${folderName50}/Wassermolch.jpg`,
                        alt: 'Krystall Ball Nachtlampe - Wassermolch',
                        color: 'Wassermolch'
                    },
                    {
                        src: `../produkt bilder/${folderName50}/Saturn.jpg`,
                        alt: 'Krystall Ball Nachtlampe - Saturn',
                        color: 'Saturn'
                    },
                    {
                        src: `../produkt bilder/${folderName50}/Segelboot.jpg`,
                        alt: 'Krystall Ball Nachtlampe - Segelboot',
                        color: 'Segelboot'
                    },
                    {
                        src: `../produkt bilder/${folderName50}/Schneemann.jpg`,
                        alt: 'Krystall Ball Nachtlampe - Schneemann',
                        color: 'Schneemann'
                    },
                    {
                        src: `../produkt bilder/${folderName50}/Sternenhimmel.jpg`,
                        alt: 'Krystall Ball Nachtlampe - Sternenhimmel',
                        color: 'Sternenhimmel'
                    }
                ];
                break;
            }

            case 33: // Aromatherapy Essential Oil Humidifier
                this.images = [
                    {
                        src: `../produkt bilder/Aromatherapy essential oil humidifier.jpg`,
                        alt: 'Aromatherapy Humidifier - Hauptansicht',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aromatherapy essential oil humidifier Cherry blossoms.jpg`,
                        alt: 'Aromatherapy Humidifier - Duftrichtung Kirschblüte',
                        color: 'Cherry Blossoms'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aromatherapy essential oil humidifier green tea.jpg`,
                        alt: 'Aromatherapy Humidifier - Duftrichtung Grüner Tee',
                        color: 'Green Tea'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aromatherapy essential oil humidifier jasmine.jpg`,
                        alt: 'Aromatherapy Humidifier - Duftrichtung Jasmin',
                        color: 'Jasmine'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aromatherapy essential oil humidifier lavender.jpg`,
                        alt: 'Aromatherapy Humidifier - Duftrichtung Lavendel',
                        color: 'Lavender'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aromatherapy essential oil humidifier lemon.jpg`,
                        alt: 'Aromatherapy Humidifier - Duftrichtung Zitrone',
                        color: 'Lemon'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aromatherapy essential oil humidifier lily.jpg`,
                        alt: 'Aromatherapy Humidifier - Duftrichtung Lilie',
                        color: 'Lily'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aromatherapy essential oil humidifier ocean.jpg`,
                        alt: 'Aromatherapy Humidifier - Duftrichtung Ozean',
                        color: 'Ocean'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aromatherapy essential oil humidifier rose.jpg`,
                        alt: 'Aromatherapy Humidifier - Duftrichtung Rose',
                        color: 'Rose'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aromatherapy essential oil humidifier sandalwood.jpg`,
                        alt: 'Aromatherapy Humidifier - Duftrichtung Sandelholz',
                        color: 'Sandalwood'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aromatherapy essential oil humidifier sweet.jpg`,
                        alt: 'Aromatherapy Humidifier - Süßlicher Duft',
                        color: 'Sweet'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aromatherapy essential oil humidifier vanilla.jpg`,
                        alt: 'Aromatherapy Humidifier - Duftrichtung Vanille',
                        color: 'Vanilla'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aromatherapy essential oil humidifier violet.jpg`,
                        alt: 'Aromatherapy Humidifier - Duftrichtung Veilchen',
                        color: 'Violet'
                    }
                ];
                break;

            case 35: // Thermische Massage
                this.images = [
                    {
                        src: `../produkt bilder/Thermische Massage.jpg`,
                        alt: 'Thermische Massage - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Thermische Massage schwarz.jpg`,
                        alt: 'Thermische Massage - Schwarz',
                        color: 'Schwarz'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Thermische Massage weiß.jpg`,
                        alt: 'Thermische Massage - Weiß',
                        color: 'Weiß'
                    }
                ];
                break;

            case 38: // Jade Stein
                this.images = [
                    {
                        src: `../produkt bilder/Jade Stein.jpg`,
                        alt: 'Jade Stein - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Jade Stein grün.jpg`,
                        alt: 'Jade Stein - Grün',
                        color: 'Grün'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Jade Stein weiß.jpg`,
                        alt: 'Jade Stein - Weiß',
                        color: 'Weiß'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Jade Stein pink.jpg`,
                        alt: 'Jade Stein - Pink',
                        color: 'Pink'
                    }
                ];
                break;

            case 40: // Wärmender Untersetzter
                this.images = [
                    {
                        src: `../produkt bilder/Wärmender Untersetzter.jpg`,
                        alt: 'Wärmender Untersetzter - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Wärmender Untersetzter pink.jpg`,
                        alt: 'Wärmender Untersetzter - Pink',
                        color: 'Pink'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Wärmender Untersetzter grün.jpg`,
                        alt: 'Wärmender Untersetzter - Grün',
                        color: 'Grün'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Wärmender Untersetzter weiß.jpg`,
                        alt: 'Wärmender Untersetzter - Weiß',
                        color: 'Weiß'
                    }
                ];
                break;

            case 41: // 2 in 1 öl sprayer Flasche
                this.images = [
                    {
                        src: `../produkt bilder/2 in 1 öl sprayer Flasche.jpg`,
                        alt: '2 in 1 öl sprayer Flasche - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/2 in 1 öl sprayer Flasche.jpg`,
                        alt: '2 in 1 öl sprayer Flasche - Detailansicht',
                        color: 'Detail'
                    },
                    {
                        src: `../produkt bilder/${folderName}/2 in 1 öl sprayer Flasche maße.jpg`,
                        alt: '2 in 1 öl sprayer Flasche - Maße',
                        color: 'Maße'
                    }
                ];
                break;

            case 42: // Aroma Öl Diffusor
                this.images = [
                    {
                        src: `../produkt bilder/Aroma Öl Diffusor.jpg`,
                        alt: 'Aroma Öl Diffusor - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aroma Öl Diffusor schwarz.jpg`,
                        alt: 'Aroma Öl Diffusor - Schwarz',
                        color: 'Schwarz'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aroma Öl Diffusor weiß.jpg`,
                        alt: 'Aroma Öl Diffusor - Weiß',
                        color: 'Weiß'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aroma Öl Diffusor schwarz an.jpg`,
                        alt: 'Aroma Öl Diffusor - Schwarz An',
                        color: 'Schwarz An'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aroma Öl Diffusor weiß an.jpg`,
                        alt: 'Aroma Öl Diffusor - Weiß An',
                        color: 'Weiß An'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Aroma Öl Diffusor ansicht.jpg`,
                        alt: 'Aroma Öl Diffusor - Ansicht',
                        color: 'Ansicht'
                    }
                ];
                break;
                
            case 43: // Mini Thermal Drucker
                this.images = [
                    {
                        src: `../produkt bilder/Mini Thermal Drucker.jpg`,
                        alt: 'Mini Thermal Drucker - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Mini Thermal Drucker grün.jpg`,
                        alt: 'Mini Thermal Drucker - Grün',
                        color: 'Grün'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Mini Thermal Drucker blau.jpg`,
                        alt: 'Mini Thermal Drucker - Blau',
                        color: 'Blau'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Mini Thermal Drucker pink.jpg`,
                        alt: 'Mini Thermal Drucker - Pink',
                        color: 'Pink'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Mini Thermal Drucker gelb.jpg`,
                        alt: 'Mini Thermal Drucker - Gelb',
                        color: 'Gelb'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Mini Thermal Drucker weiß.jpg`,
                        alt: 'Mini Thermal Drucker - Weiß',
                        color: 'Weiß'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Mini Thermal Drucker rollen A.jpg`,
                        alt: 'Mini Thermal Drucker - Style A Rollen',
                        color: 'Style A Rollen'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Mini Thermal Drucker rollen B.jpg`,
                        alt: 'Mini Thermal Drucker - Style B Rollen',
                        color: 'Style B Rollen'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Mini Thermal Drucker rollen C.jpg`,
                        alt: 'Mini Thermal Drucker - Style C Rollen',
                        color: 'Style C Rollen'
                    }
                ];
                break;
                
            case 44: // Smart Beamer
                this.images = [
                    {
                        src: `../produkt bilder/Smart Beamer.jpg`,
                        alt: 'Smart Beamer - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Smart Beamer weiß.jpg`,
                        alt: 'Smart Beamer - Weiß',
                        color: 'Weiß'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Smart Beamer silber.jpg`,
                        alt: 'Smart Beamer - Silber',
                        color: 'Silber'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Smart Beamer auflösung.jpg`,
                        alt: 'Smart Beamer - Auflösung',
                        color: 'Auflösung'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Smart Beamer anschlüsse.jpg`,
                        alt: 'Smart Beamer - Anschlüsse',
                        color: 'Anschlüsse'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Smart Beamer.jpg`,
                        alt: 'Smart Beamer - Detailansicht',
                        color: 'Detail'
                    }
                ];
                break;
                
            case 45: // Klimaanlage mit Display
                this.images = [
                    {
                        src: `../produkt bilder/Klimaanlage mit Display.jpg`,
                        alt: 'Klimaanlage mit Display - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Klimaanlage mit Display funktion.jpg`,
                        alt: 'Klimaanlage mit Display - Funktion',
                        color: 'Funktion'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Klimaanlage mit Display.jpg`,
                        alt: 'Klimaanlage mit Display - Detail',
                        color: 'Detail'
                    }
                ];
                break;
                
            case 47: // Tumbler Becher
                this.images = [
                    {
                        src: `../produkt bilder/Tumbler becher.jpg`,
                        alt: 'Tumbler Becher - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Tumbler becher schwarz.jpg`,
                        alt: '40 Oz Tumbler - Schwarz',
                        color: 'Schwarz'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Tumbler becher cream white.jpg`,
                        alt: '40 Oz Tumbler - Cream Weiß',
                        color: 'Cream Weiß'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Tumbler becher hell blau.jpg`,
                        alt: '40 Oz Tumbler - Hell Blau',
                        color: 'Hell Blau'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Tumbler becher bay leaves.jpg`,
                        alt: '40 Oz Tumbler - Bay Leaves',
                        color: 'Bay Leaves'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Tumbler becher red rust.jpg`,
                        alt: '40 Oz Tumbler - Red Rust',
                        color: 'Red Rust'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Tumbler becher pink love B.jpg`,
                        alt: '40 Oz Tumbler - Pink Love B',
                        color: 'Pink Love B'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Tumbler becher peony color.jpg`,
                        alt: '40 Oz Tumbler - Peony Color',
                        color: 'Peony Color'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Tumbler becher hell lila.jpg`,
                        alt: '40 Oz Tumbler - Hell Lila',
                        color: 'Hell Lila'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Tumbler becher storm sea.jpg`,
                        alt: '40 Oz Tumbler - Storm Sea',
                        color: 'Storm Sea'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Tumbler becher Strohalm.jpg`,
                        alt: '40 Oz Tumbler - Straw',
                        color: 'Strohalm'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Tumbler becher Thermal sublimation.jpg`,
                        alt: '40 Oz Tumbler - Thermal Sublimation',
                        color: 'Thermal Sublimation'
                    }
                ];
                break;
                
            case 48: // Tumbler Becher Winter
                this.images = [
                    {
                        src: `../produkt bilder/Tumbler becher Winter.jpg`,
                        alt: 'Tumbler Becher Winter - Hauptbild',
                        color: 'Standard'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Tumbler becher merry christmas.jpg`,
                        alt: 'Tumbler Becher Winter - Merry Christmas',
                        color: 'Merry Christmas'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Tumbler becher Weihnachtszauber.jpg`,
                        alt: 'Tumbler Becher Winter - Weihnachtszauber',
                        color: 'Weihnachtszauber'
                    },
                    {
                        src: `../produkt bilder/${folderName}/Tumbler becher winter Strohalm.jpg`,
                        alt: 'Tumbler Becher Winter - Strohalm',
                        color: 'Strohalm'
                    }
                ];
                break;
        }
    }
    
    createGalleryStructure() {
        // Finde das existierende Produktbild
        console.log('Suche nach existierendem Produktbild...');
        const existingImage = document.querySelector('.product-image, .main-product-image');
        console.log('Gefundenes Bild:', existingImage);
        console.log('Alle Bilder auf der Seite:', document.querySelectorAll('img'));
        if (!existingImage) {
            console.error('Kein existierendes Produktbild gefunden!');
            return;
        }
        
        const parentContainer = existingImage.parentElement;
        const platzNachBild = existingImage.nextSibling;
        // Erstelle Gallery Container
        this.galleryContainer = document.createElement('div');
        this.galleryContainer.className = 'product-gallery-container';
        
        // Erstelle Hauptbild Container
        const mainImageContainer = document.createElement('div');
        mainImageContainer.className = 'gallery-main-image';
        
        // Bildcounter
        const counter = document.createElement('div');
        counter.className = 'gallery-counter';
        counter.textContent = `Bild 1 von ${this.images.length}`;
        mainImageContainer.appendChild(counter);
        
        // Hauptbild
        //
        // DAS VORHANDENE BILD WIRD WEITERVERWENDET, wenn es dieselbe Datei zeigt
        // (bei allen zehn Galerie-Produkten der Fall). Vorher entstand hier ein
        // neues <img> — fuer den Browser ein neues Element, das erst nach dem
        // Aufbau der Galerie gezeichnet wird. Chrome meldete als "groesstes
        // Element" deshalb mal das alte, mal das neue Bild, und der Zeitpunkt
        // rutschte nach hinten (Punkt 60, gemessen am 07.10.).
        // Die Klassen werden UEBERSCHRIEBEN, nicht ergaenzt: pp-main-img wuerde
        // Rand und Hintergrund doppelt setzen.
        const bildWeiterverwenden = gleicheBildadresse(existingImage.src, this.images[0].src);
        this.mainImage = bildWeiterverwenden ? existingImage : document.createElement('img');
        if (!bildWeiterverwenden) this.mainImage.src = this.images[0].src;
        this.mainImage.alt = this.images[0].alt;
        this.mainImage.className = 'gallery-image main-product-image fade-in';
        mainImageContainer.appendChild(this.mainImage);
        
        // Vollbild-Knopf (tut dasselbe wie ein Klick aufs Bild, aber auch mit der Tastatur)
        const zoomHint = document.createElement('button');
        zoomHint.type = 'button';
        zoomHint.className = 'zoom-hint';
        zoomHint.ariaLabel = 'Bild groß anzeigen';
        zoomHint.innerHTML = '<i class="bi bi-arrows-fullscreen" aria-hidden="true"></i>';
        zoomHint.onclick = () => this.mainImage.click();
        mainImageContainer.appendChild(zoomHint);
        
        // Navigation Buttons
        if (this.images.length > 1) {
            const prevBtn = document.createElement('button');
            prevBtn.type = 'button';
            prevBtn.className = 'gallery-nav prev';
            prevBtn.ariaLabel = 'Vorheriges Bild';
            prevBtn.innerHTML = '<i class="bi bi-chevron-left" aria-hidden="true"></i>';
            prevBtn.onclick = () => this.previousImage();
            mainImageContainer.appendChild(prevBtn);
            
            const nextBtn = document.createElement('button');
            nextBtn.type = 'button';
            nextBtn.className = 'gallery-nav next';
            nextBtn.ariaLabel = 'Nächstes Bild';
            nextBtn.innerHTML = '<i class="bi bi-chevron-right" aria-hidden="true"></i>';
            nextBtn.onclick = () => this.nextImage();
            mainImageContainer.appendChild(nextBtn);
        }
        
        this.galleryContainer.appendChild(mainImageContainer);
        
        // Erstelle Thumbnails
        if (this.images.length > 1) {
            this.thumbnailsContainer = document.createElement('div');
            this.thumbnailsContainer.className = 'gallery-thumbnails';
            // Die Reihe ist am Handy breiter als der Bildschirm: Schieben soll nicht blättern
            this.thumbnailsContainer.ontouchstart = (e) => e.stopPropagation();
            this.thumbnailsContainer.ontouchend = (e) => e.stopPropagation();
            
            this.images.forEach((image, index) => {
                const thumbnail = document.createElement('button');
                thumbnail.type = 'button';
                thumbnail.className = 'gallery-thumbnail';
                thumbnail.ariaCurrent = String(index === 0);
                if (index === 0) thumbnail.classList.add('active');
                
                const thumbImg = document.createElement('img');
                thumbImg.src = vorschauAdresse(image.src);
                thumbImg.alt = image.alt;
                thumbImg.loading = 'lazy';
                thumbnail.appendChild(thumbImg);
                
                // Farblabel
                if (image.color && image.color !== 'Standard') {
                    const label = document.createElement('div');
                    label.className = 'thumbnail-color-label';
                    label.textContent = image.color;
                    thumbnail.appendChild(label);
                }
                
                thumbnail.onclick = () => {
                    this.selectImage(index);
                    this.waehleFarbe(image.color);
                };
                this.thumbnailsContainer.appendChild(thumbnail);
            });
            
            this.galleryContainer.appendChild(this.thumbnailsContainer);
        }
        
        // Die Galerie an die Stelle des alten Bildes setzen. Nicht mehr per
        // replaceChild: Wurde das Bild oben umgehaengt, steht es nicht mehr im
        // alten Eltern-Element, und replaceChild wuerde einen NotFoundError
        // werfen — keine Galerie, kein Vollbild.
        parentContainer.insertBefore(this.galleryContainer, platzNachBild);
        if (!bildWeiterverwenden) existingImage.remove();
        
        // Füge Fullscreen-Funktionalität hinzu
        this.attachFullscreenListener();
    }
    
    /**
     * Unter manchen Vorschaubildern steht eine Farbe. Wer darauf tippt, wählt sie damit:
     * Sonst zeigt das große Foto Weiß, und im Warenkorb liegt Rot.
     */
    waehleFarbe(name) {
        const kachel = [...document.querySelectorAll('.color-option')].find((k) => k.dataset.color === name);
        if (kachel && !kachel.classList.contains('selected')) kachel.click();
    }
    
    selectImage(index) {
        if (index < 0 || index >= this.images.length) return;
        
        this.currentImageIndex = index;
        
        // Update Hauptbild mit Fade-Effekt
        this.mainImage.classList.remove('fade-in');
        setTimeout(() => {
            this.mainImage.src = this.images[index].src;
            this.mainImage.alt = this.images[index].alt;
            this.mainImage.classList.add('fade-in');
        }, 50);
        
        // Update Counter
        const counter = this.galleryContainer.querySelector('.gallery-counter');
        if (counter) {
            counter.textContent = `Bild ${index + 1} von ${this.images.length}`;
        }
        
        // Update Thumbnails
        const thumbnails = this.thumbnailsContainer?.querySelectorAll('.gallery-thumbnail');
        thumbnails?.forEach((thumb, i) => {
            thumb.classList.toggle('active', i === index);
            thumb.ariaCurrent = String(i === index);
        });
        // Das gewählte Vorschaubild in die Mitte der Reihe holen, ohne die Seite zu bewegen
        if (thumbnails?.[index]) {
            this.thumbnailsContainer.scrollLeft = thumbnails[index].offsetLeft - (this.thumbnailsContainer.clientWidth - thumbnails[index].clientWidth) / 2;
        }
        
        // Update Navigation Buttons
        this.updateNavigationButtons();
    }
    
    nextImage() {
        const nextIndex = (this.currentImageIndex + 1) % this.images.length;
        this.selectImage(nextIndex);
    }
    
    previousImage() {
        const prevIndex = (this.currentImageIndex - 1 + this.images.length) % this.images.length;
        this.selectImage(prevIndex);
    }
    
    updateNavigationButtons() {
        const prevBtn = this.galleryContainer.querySelector('.gallery-nav.prev');
        const nextBtn = this.galleryContainer.querySelector('.gallery-nav.next');
        
        // Entferne die Begrenzung - Buttons sind immer aktiviert für endlose Navigation
        if (prevBtn) {
            prevBtn.disabled = false;
        }
        if (nextBtn) {
            nextBtn.disabled = false;
        }
    }
    
    attachEventListeners() {
        // Keyboard Navigation
        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowLeft') {
                this.previousImage();
            } else if (e.key === 'ArrowRight') {
                this.nextImage();
            }
        });
        
        // Touch/Swipe Support für Mobile
        //
        // Hier stand `this.handleSwipe()`, definiert war aber nur die lokale
        // Konstante darunter — jedes Loslassen nach dem Wischen warf einen
        // TypeError, und das Bild wechselte nie (gefunden am 15.10. beim Lesen
        // fuer Punkt 60). Ausgerechnet auf dem Handy, wo die Besucher aus den
        // Videos ankommen. Jetzt zuerst definiert, dann aufgerufen.
        let touchStartX = 0;
        let touchEndX = 0;

        const handleSwipe = () => {
            if (touchEndX < touchStartX - 50) {
                this.nextImage();
            }
            if (touchEndX > touchStartX + 50) {
                this.previousImage();
            }
        };

        this.galleryContainer?.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
        });

        this.galleryContainer?.addEventListener('touchend', (e) => {
            touchEndX = e.changedTouches[0].screenX;
            handleSwipe();
        });
    }
    
    attachFullscreenListener() {
        // Nutze die existierende Fullscreen-Funktionalität
        if (this.mainImage && window.ProductImageFullscreen) {
            this.mainImage.style.cursor = 'zoom-in';
            this.mainImage.onclick = () => {
                if (window.ProductImageFullscreen) {
                    const fullscreen = new window.ProductImageFullscreen();
                    fullscreen.openModal(this.mainImage);
                }
            };
        }
    }
    
    // Methode zum Wechseln des Bildes basierend auf der Farbauswahl
    switchToColorImage(colorData) {
        let colorName = colorData;
        
        // Wenn colorData ein Objekt ist (von getSelectedColor), extrahiere den Namen
        if (typeof colorData === 'object' && colorData !== null) {
            colorName = colorData.name || colorData.Name || '';
        }
        
        console.log('Gallery: Switching to color:', colorName);
        
        // Normalisiere den Farbnamen für besseren Vergleich
        const normalizedColorName = colorName.toLowerCase().trim();
        
        // Spezielle Mappings für unterschiedliche Namenskonventionen
        const colorMappings = {
            'lunar rock gray': 'lunar rock',
            'lunar rock grey': 'lunar rock',
            'roland purple': 'roland purple',
            'rosa': 'pink',
            'weiss': 'weiß',
            'gruen': 'grün',
            'schwarz': 'schwarz',
            'blau': 'blau'
        };
        
        const mappedColor = colorMappings[normalizedColorName] || normalizedColorName;
        
        // Finde das Bild mit der passenden Farbe
        const colorImageIndex = this.images.findIndex(img => {
            if (!img.color) return false;
            const imgColor = img.color.toLowerCase().trim();
            return imgColor === mappedColor || imgColor === normalizedColorName;
        });
        
        // Wenn ein passendes Bild gefunden wurde, wechsle dazu
        if (colorImageIndex !== -1) {
            console.log('Gallery: Found matching image at index:', colorImageIndex);
            this.selectImage(colorImageIndex);
        } else {
            console.log('Gallery: No matching image found for color:', colorName);
        }
    }
    
    // Listener für Farbänderungen hinzufügen
    attachColorChangeListener() {
        const self = this;
        
        // Warte kurz, bis die ColorSelection Klasse initialisiert ist
        setTimeout(() => {
            console.log('Gallery: Initializing color change listener');
            
            // Überwache die globale getSelectedColor Funktion
            if (typeof window.getSelectedColor === 'function') {
                let lastColor = window.getSelectedColor();
                console.log('Gallery: Initial color:', lastColor);
                
                // Überprüfe regelmäßig auf Farbänderungen
                setInterval(() => {
                    const currentColor = window.getSelectedColor();
                    if (currentColor && currentColor !== lastColor) {
                        console.log('Gallery: Color changed from', lastColor, 'to', currentColor);
                        lastColor = currentColor;
                        self.switchToColorImage(currentColor);
                    }
                }, 200);
            }
            
            // Alternative: Überwache Klicks auf Farb-Divs
            document.addEventListener('click', function(e) {
                // Prüfe ob ein Farbelement geklickt wurde
                const colorOption = e.target.closest('.color-option');
                if (colorOption) {
                    // Extrahiere Farbnamen aus dem Text
                    const colorText = colorOption.querySelector('.color-name')?.textContent || 
                                    colorOption.textContent.trim();
                    
                    console.log('Gallery: Color option clicked:', colorText);
                    
                    // Warte kurz bis die Auswahl verarbeitet wurde
                    setTimeout(() => {
                        if (window.getSelectedColor) {
                            const selectedColor = window.getSelectedColor();
                            console.log('Gallery: Selected color after click:', selectedColor);
                            self.switchToColorImage(selectedColor);
                        }
                    }, 100);
                }
                
                // Prüfe auch auf color-circle Klicks (für andere Produktseiten)
                const colorCircle = e.target.closest('.color-circle');
                if (colorCircle) {
                    // Hole Farbe aus onclick Attribut
                    const onclickStr = colorCircle.getAttribute('onclick') || '';
                    const match = onclickStr.match(/selectColor\([^,]*,\s*'([^']+)'/);
                    if (match) {
                        const colorName = match[1];
                        console.log('Gallery: Color circle clicked:', colorName);
                        
                        setTimeout(() => {
                            self.switchToColorImage(colorName);
                        }, 100);
                    }
                }
            });
            
            // Überwache auch Änderungen am ausgewählten Farb-Text
            const colorDisplay = document.querySelector('.selected-color-name');
            if (colorDisplay) {
                const observer = new MutationObserver((mutations) => {
                    mutations.forEach((mutation) => {
                        if (mutation.type === 'childList' || mutation.type === 'characterData') {
                            const colorName = colorDisplay.textContent.replace('Ausgewählte Farbe: ', '').trim();
                            if (colorName) {
                                console.log('Gallery: Color display changed to:', colorName);
                                self.switchToColorImage(colorName);
                            }
                        }
                    });
                });
                
                observer.observe(colorDisplay, { 
                    childList: true, 
                    characterData: true, 
                    subtree: true 
                });
            }
        }, 1000);
    }
}

// ============================================
// TEIL 2: PRODUCT IMAGE FULLSCREEN
// ============================================

class ProductImageFullscreen {
    constructor() {
        // Singleton Pattern - nur eine Instanz erlauben
        if (window.fullscreenInstance) {
            return window.fullscreenInstance;
        }
        
        this.modal = null;
        this.modalImg = null;
        this.captionText = null;
        this.galleryKeyHandler = null;
        this.init();
        
        // Speichere Instanz global
        window.fullscreenInstance = this;
    }

    init() {
        // Create modal structure
        this.createModal();

        // Add click listeners to all product images
        this.attachImageListeners();
        
        // Add keyboard navigation
        this.attachKeyboardListeners();
    }

    createModal() {
        // Check if modal already exists
        if (document.getElementById('imageFullscreenModal')) {
            this.modal = document.getElementById('imageFullscreenModal');
            this.modalImg = document.getElementById('fullscreenImage');
            this.captionText = document.getElementById('fullscreenCaption');
            return;
        }

        // Create modal HTML
        const modalHTML = `
            <dialog id="imageFullscreenModal" class="image-fullscreen-modal" aria-label="Produktbild groß">
                <div class="fullscreen-caption" id="fullscreenCaption"></div>
                <button type="button" class="fullscreen-close" aria-label="Schließen"><i class="bi bi-x-lg" aria-hidden="true"></i></button>
                <p class="image-loading" id="imageLoading" style="display: none;">Bild wird geladen …</p>
                <img class="fullscreen-image-content" id="fullscreenImage" alt="">
            </dialog>
        `;

        // Add modal to body
        document.body.insertAdjacentHTML('beforeend', modalHTML);

        // Get references
        this.modal = document.getElementById('imageFullscreenModal');
        this.modalImg = document.getElementById('fullscreenImage');
        this.captionText = document.getElementById('fullscreenCaption');

        // Add event listeners to modal controls
        this.attachModalControls();
    }

    attachModalControls() {
        // Close button
        const closeBtn = this.modal.querySelector('.fullscreen-close');
        closeBtn.onclick = () => this.closeModal();
        // Läuft bei jedem Schließen, auch über die Zurück-Geste am Handy
        this.modal.onclose = () => this.aufraeumen();

        // Click outside image to close
        this.modal.onclick = (e) => {
            if (e.target === this.modal || e.target === this.modalImg) {
                this.closeModal();
            }
        };
    }

    attachImageListeners() {
        // Main product images
        const mainImages = document.querySelectorAll('.main-product-image, .product-image[style*="max-height: 500px"], .product-image[style*="max-height: 400px"], .product-image[style*="max-height: 350px"]');
        mainImages.forEach(img => {
            img.style.cursor = 'zoom-in';
            img.classList.add('main-product-image');
            img.onclick = () => this.openModal(img);
        });

        // Color variant images if they exist
        const colorImages = document.querySelectorAll('.color-image-preview');
        colorImages.forEach(img => {
            img.style.cursor = 'zoom-in';
            img.onclick = () => this.openModal(img);
        });
    }

    attachKeyboardListeners() {
        // Capture-Phase: keyboard-shortcuts.js fängt Escape sonst vorher ab
        document.addEventListener('keydown', (e) => {
            if (this.modal && this.modal.open) {
                if (e.key === 'Escape') {
                    this.closeModal();
                }
            }
        }, true);
    }

    openModal(img) {
        // Show loading spinner
        const loadingDiv = document.getElementById('imageLoading');
        if (loadingDiv) {
            loadingDiv.style.display = 'block';
        }

        // Show modal
        if (!this.modal.open) this.modal.showModal();
        
        // Create new image to load
        const tempImg = new Image();
        tempImg.onload = () => {
            // Hide loading spinner
            if (loadingDiv) {
                loadingDiv.style.display = 'none';
            }
            
            // Set image source
            this.modalImg.src = tempImg.src;
            
            // Set caption
            // Die Bildnummer steht unten im Zähler
            this.captionText.textContent = (img.alt || 'Produktbild').replace(/ - Bild \d+$/, '');
            
            // Add animation class
            this.modalImg.classList.add('fullscreen-image-content');
            
            // Setup gallery navigation if available
            this.setupGalleryNavigation(img);
        };
        
        // Handle high resolution images
        const highResSrc = img.getAttribute('data-highres') || img.src;
        tempImg.src = highResSrc;

        // Prevent body scroll when modal is open
        document.body.style.overflow = 'hidden';
    }
    
    setupGalleryNavigation(currentImg) {
        // WICHTIG: Erst alle alten Navigations-Elemente entfernen
        const existingNavs = document.querySelectorAll('.fullscreen-nav-btn, .fullscreen-counter');
        existingNavs.forEach(el => el.remove());
        
        // Check if ProductImageGallery exists
        // Produkt-ID bevorzugt aus <body data-product-id>, sonst aus alter ID-URL
        const bodyId = document.body && document.body.dataset ? document.body.dataset.productId : null;
        const match = bodyId ? [null, bodyId] : window.location.pathname.match(/produkt-(\d+)\.html/);
        if (!match) return;

        const productId = parseInt(match[1]);
        
        // Get gallery images if available
        let galleryImages = [];
        
        // Try to get images from existing ProductImageGallery instance
        if (window.galleryInstance && window.galleryInstance.images) {
            galleryImages = window.galleryInstance.images;
        } else if (window.ProductImageGallery) {
            // Fallback: Lade Bilder direkt ohne neue Instanz zu erstellen
            const tempGallery = Object.create(ProductImageGallery.prototype);
            tempGallery.productId = productId;
            tempGallery.images = [];
            tempGallery.productImageFolders = {
                10: 'Elektrischer Wasserspender für Schreibtisch bilder',
                11: '350ml Elektrischer Mixer Entsafter bilder',
                17: 'Bluetooth Anti-Lost Finder Wassertropfen bilder',
                21: 'Led crystal lampe bilder',
                26: '4 In 1 Self Cleaning Hair Brush bilder',
                32: 'Indoor Sensing Wall Lamp bilder',
                42: 'Aroma Öl Diffusor bilder',
                47: 'Tumbler Becher bilder',
                48: 'Tumbler becher winter bilder',
                49: '40 Oz Tumbler With Handle Straw Insulated Halloween bilder'
            };
            
            if (tempGallery.productImageFolders[productId]) {
                tempGallery.loadProductImages();
                galleryImages = tempGallery.images;
            }
        }
        
        // If no gallery images, try to find all product images on page
        if (galleryImages.length === 0) {
            const allImages = document.querySelectorAll('.gallery-image, .main-product-image, .gallery-thumbnail img');
            if (allImages.length > 1) {
                galleryImages = Array.from(allImages).map(img => ({
                    // Hier stehen auch Vorschaubilder drin. Ohne volleAdresse()
                    // wuerde die Vollbild-Ansicht eine 160-px-Fassung gross
                    // ziehen — unscharf, und niemand kaeme auf den Grund.
                    src: volleAdresse(img.src),
                    alt: img.alt || 'Produktbild'
                }));
            }
        }
        
        if (galleryImages.length <= 1) return; // No navigation needed
        
        // Find current image index. Verglichen wird der Dateiname: die Galerie führt den Pfad
        // mit Leerzeichen, der Browser liefert ihn mit %20 — sonst begann das Vollbild immer bei Bild 1.
        const dateiname = (src) => decodeURIComponent(src.split('/').pop().split('?')[0]);
        let currentIndex = galleryImages.findIndex(img => dateiname(img.src) === dateiname(currentImg.src));
        
        if (currentIndex === -1) currentIndex = 0;
        
        // Create navigation buttons
        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'fullscreen-nav-btn fullscreen-nav-prev';
        prevBtn.innerHTML = '<i class="bi bi-chevron-left" aria-hidden="true"></i>';
        prevBtn.setAttribute('aria-label', 'Vorheriges Bild');
        
        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'fullscreen-nav-btn fullscreen-nav-next';
        nextBtn.innerHTML = '<i class="bi bi-chevron-right" aria-hidden="true"></i>';
        nextBtn.setAttribute('aria-label', 'Nächstes Bild');
        
        // Create counter
        const counter = document.createElement('div');
        counter.className = 'fullscreen-counter';
        counter.textContent = `Bild ${currentIndex + 1} von ${galleryImages.length}`;
        
        // Navigation function
        const navigateImage = (direction) => {
            if (direction === 'next') {
                currentIndex = (currentIndex + 1) % galleryImages.length;
            } else {
                currentIndex = (currentIndex - 1 + galleryImages.length) % galleryImages.length;
            }
            
            this.modalImg.src = galleryImages[currentIndex].src;
            counter.textContent = `Bild ${currentIndex + 1} von ${galleryImages.length}`;
        };
        
        // Add event listeners
        prevBtn.onclick = () => navigateImage('prev');
        nextBtn.onclick = () => navigateImage('next');
        
        // Add keyboard navigation
        const keyHandler = (e) => {
            if (!this.modal.open) return;
            if (e.key === 'ArrowLeft') navigateImage('prev');
            if (e.key === 'ArrowRight') navigateImage('next');
        };
        
        // Remove old handler if exists
        if (this.galleryKeyHandler) {
            document.removeEventListener('keydown', this.galleryKeyHandler);
        }
        this.galleryKeyHandler = keyHandler;
        document.addEventListener('keydown', keyHandler);
        
        this.modal.append(prevBtn, counter, nextBtn);
    }

    closeModal() {
        this.modal.close();
    }

    aufraeumen() {
        // Entferne alle Navigations-Elemente beim Schließen
        const navElements = document.querySelectorAll('.fullscreen-nav-btn, .fullscreen-counter');
        navElements.forEach(el => el.remove());
        
        // Entferne Event-Handler
        if (this.galleryKeyHandler) {
            document.removeEventListener('keydown', this.galleryKeyHandler);
            this.galleryKeyHandler = null;
        }
        
        document.body.style.overflow = '';
    }
}

// ============================================
// INITIALISIERUNG
// ============================================

// Initialisiere Gallery wenn DOM bereit ist
document.addEventListener('DOMContentLoaded', function() {
    // Extrahiere Produkt-ID bevorzugt aus <body data-product-id>, sonst aus alter ID-URL
    const bodyId = document.body && document.body.dataset ? document.body.dataset.productId : null;
    const match = bodyId ? [null, bodyId] : window.location.pathname.match(/produkt-(\d+)\.html/);

    if (match) {
        const productId = parseInt(match[1]);
        
        const productName = document.querySelector('h1')?.textContent || 
                          document.querySelector('.product-title')?.textContent || 
                          'Produkt';
        
        // Initialisiere Gallery nur für Produkte mit Bildordnern — oder mit
        // eigener Bilderliste auf der Seite (window.product.galerie)
        const eigeneGalerie = window.product && Array.isArray(window.product.galerie) && window.product.galerie.length > 1;
        if (eigeneGalerie || [10, 11, 17, 21, 26, 32, 33, 43, 50, 51].includes(productId)) {
            new ProductImageGallery(productId, productName);
        }
    }
    
    // Initialisiere Fullscreen immer
    new ProductImageFullscreen();
});

// Export für andere Scripts
window.ProductImageGallery = ProductImageGallery;
window.ProductImageFullscreen = ProductImageFullscreen;

console.log('✅ Product Gallery Complete geladen');
