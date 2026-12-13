// Farbauswahl im Warenkorb: Kacheln je Zeile, im Aufbau wie auf den Produktseiten (color-image-selection.js).
// cart.js ruft beide Funktionen bei jedem Zeichnen auf.

// Welche Farbe eine Zeile hat, steht in selectedColor (danach richtet sich der Server) und im Namen.
// Ohne Farbe hineingelegte Produkte („Noch etwas dazu?“) bekommen die erste. Meldet, ob sich etwas geändert hat.
function ergaenzeFarben(cartItems, produkte) {
    let geaendert = false;
    cartItems.forEach(item => {
        const produkt = produkte.find(p => Number(p.id) === Number(item.id));
        if (item.isBundle === true || !produkt || !(produkt.colors || []).length) return;
        const imNamen = (item.name.match(/\(([^)]+)\)$/) || [])[1];
        const farbe = produkt.colors.find(f => f.name === item.selectedColor)
            || produkt.colors.find(f => f.name === imNamen)
            || produkt.colors[0];
        const name = `${produkt.name} (${farbe.name})`;
        if (item.selectedColor === farbe.name && item.name === name) return;
        item.selectedColor = farbe.name;
        item.name = name;
        geaendert = true;
    });
    return geaendert;
}

const farbStil = document.createElement('style');
farbStil.textContent = `
    .cart-color-options { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; }
    .cart-color-option { width: 48px; height: 48px; padding: 4px; border: 1px solid var(--m-rand); border-radius: var(--m-radius); background: var(--m-flaeche); }
    .cart-color-option[aria-pressed="true"] { border-color: var(--m-text); box-shadow: inset 0 0 0 1px var(--m-text); }
    @media (hover: hover) { .cart-color-option:hover { border-color: var(--m-text); } }
`;
document.head.append(farbStil);

function addColorSelectorsToCart(cartItems, produkte) {
    document.querySelectorAll('.cart-item').forEach((element, zeile) => {
        const item = cartItems[zeile];
        const produkt = produkte.find(p => Number(p.id) === Number(item.id));
        // Bundles haben feste Farben
        if (item.isBundle === true || !produkt || !(produkt.colors || []).length) return;

        element.querySelector('.cart-item-details').insertAdjacentHTML('beforeend', `
            <div class="cart-color-options" role="group" aria-label="Farbe">
                ${produkt.colors.map((farbe, i) => `
                    <button type="button" class="cart-color-option" id="farbe-${zeile}-${i}" aria-pressed="${farbe.name === item.selectedColor}" aria-label="${farbe.name}" title="${farbe.name}"><img src="${farbe.image || produkt.image}?w=160" alt="" class="m-foto"></button>
                `).join('')}
            </div>
        `);

        element.querySelectorAll('.cart-color-option').forEach((knopf, i) => knopf.addEventListener('click', () => {
            const farbe = produkt.colors[i];
            item.selectedColor = farbe.name;
            item.name = `${produkt.name} (${farbe.name})`;
            if (farbe.price) item.price = farbe.price;
            localStorage.setItem('cart', JSON.stringify(cartItems));
            updateCartPage();
        }));
    });
}
