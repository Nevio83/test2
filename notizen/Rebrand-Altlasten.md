# Altlasten nach dem Rebrand „Packzettel“

Stand 14.12.2026, Branch `rebrand`. Nichts davon ist gelöscht, das entscheidet Nevio. Geprüft mit
`node .claude/rebrand-werkzeug/altlasten.mjs` und `totercode.mjs` (beide lesen nur). Gesucht wurde ab den 81
Kundenseiten: Was sie nicht laden und was auch kein Skript nachlädt, steht hier. Maßgeblich für den Look ist [[DESIGN]].

## 1. Dateien, die keine Seite mehr lädt

Kein Test und kein Skript hängt daran, sie können zusammen weg:

| Datei | Größe |
|---|---|
| `design-basis.css`, `design-buehne.css`, `design-datenblatt.css`, `design-feed.css`, `design-galerie.css`, `design-kariert.css`, `design-katalog.css`, `design-mischung.css`, `design-pinnwand.css`, `design-schaufenster.css`, `design-wahl.js` | 412 KB |
| `wishlist.css` | 15 KB |
| `infos/angebote.css`, `infos/kategorien.css`, `infos/kontakt.css`, `infos/neue-produkte.css`, `infos/retouren.css`, `infos/versand.css` | 3 KB |
| `images/pay-paypal.jpg`, `images/pay-paypal.webp`, `images/logo.jpg` (altes Logo) | 63 KB |
| Ordner `design_handoff_warenkorb/` (Vorlage für den alten Warenkorb, 18 Dateien) | 828 KB |
| `infos/nummernprodukte.html` (nur lokal, nicht im Repo, Preise veraltet) | – |

## 2. Dateien, an denen noch ein Test hängt

Erst den Test anpassen, sonst wird der Prüflauf rot und der Deploy bleibt stehen.

| Datei | Größe | Test |
|---|---|---|
| `styles.css` | 51 KB | `static-guard.test.js` verlangt, dass `/styles.css` abrufbar ist. Deshalb steht in `infos/datenschutz.html` ein Kommentar mit dem Dateinamen. `styles-css-gueltig.test.js` prüft die Datei selbst. Beide Tests und der Kommentar gehen mit. |
| Schriften Inter, Outfit, Manrope, Marcellus, Besley, Libre Franklin, Gabarito, Figtree in `schriften/` samt ihren Blöcken in `schriften.css` | 478 KB | `schriften-selbst.test.js`. Besucher laden diese Dateien nicht, weil keine Seite die Familien benutzt. Gebraucht werden nur Chivo und Chivo Mono. |
| Bootstrap-Skript von jsDelivr in `cart.html` und `infos/datenschutz.html` | – | `rechtstexte-kasse.test.js` hält Skript und Datenschutztext zusammen. Beide Seiten brauchen Bootstrap nicht mehr. Fällt es weg, muss auch der Absatz zu jsDelivr aus der Datenschutzerklärung. |

## 3. Toter Code in Dateien, die bleiben

Zeilenangaben vom 14.12.2026. Geprüft nach Namen: Kein Aufruf aus einer Seite, einem Skript oder einer Vorlage.

| Datei | Was | Zeilen |
|---|---|---|
| `app.js` | `testProduct1Button`, `testCartDropdown`, `testEmptyCart`, `testAddProduct17`, `testLiveUpdates`, `testClearCartButton`, `testClearCartSimple`, `getDiscountInfo` | 328 |
| `cart.js` | `getCartItemImage`, `renderCart`, Adressvorschläge (`searchAddresses` bis `getCountryCodeFromName`, `setupPostcodeAutocomplete`), `selectCard`, `handleRedirectCheckout`, `mountStripeElements` | 557 |
| `keyboard-shortcuts.js` | `goHome`, `showHelpModal`, `generateHelpModalContent` und die Kürzel für die alte Vollbildsuche | 130 |
| `geolocation-tracker.js` | `getCountryFlag`, `getLocation`, `getLanguage`, `isEuropean`, `clearCache` und die drei Kurzformen am Ende | 26 |
| `product-gallery-complete.js` | Bildordner-Tabelle mit 43 Einträgen, alle zu Produkten, die es nicht mehr gibt. Die heutigen Produkte liefern ihre Bilder selbst. | – |
| `produkte/produkt-premium.js` | `renderBundles`, `selectBundle`, `addBundleToCart`: Kein Produkt hat noch ein Set, und „Sparangebote“ darf es nach den Regeln nicht geben. | – |
| `home.js` | `pinnwand()`: Der Aufruf bleibt ohne Wirkung, das Design gibt es nicht mehr. | – |
| `gutschein-system.js` | Teile für die alte Gutschein-Liste (`vouchersContainer`, `gutscheineCounter`) | – |
| `checkout-receipt.js` | Ganze Datei ohne Wirkung: Sie hängt im Warenkorb an keinem Knopf mehr, ihre Kästen im alten Blau sind nie zu sehen (am 14.12. im Browser geprüft). Erst entscheiden, wenn die Arbeit an der Beleg-Route übernommen ist, sie ändert diese Datei. | – |
| `infos/versand.html` | Umrechnungstabelle für 10 Währungen. Geliefert wird nur in Euro-Länder. | – |

Achtung bei `app.js`: `konsolen-laerm.test.js` verlangt genau 171 `console`-Aufrufe in der Datei. Die Zahl muss beim
Aufräumen mit angepasst werden. `addProductToCart` und der `loadProducts()`-Aufruf beim Start bleiben, die
Produktseiten brauchen beide.

## 4. Bewusst nicht im neuen Look

- Admin-Seiten unter `a29715347575/` (laut Auftrag nur nach Rückfrage).
- Seiten und Mails, die `server.js` selbst baut: Statusseite des Newsletters, Datenauskunft, Retouren-Anfrage an den
  Shop. `server.js` stand auf der Stopp-Liste.
