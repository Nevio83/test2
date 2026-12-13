// ===== NEUES EINFACHES GUTSCHEIN-SYSTEM =====
(function() {
    console.log('🎫 Gutschein-System NEU geladen');

    // ===== GUTSCHEIN-DATEN =====
    // ⚠️ NUR FUER DIE ANZEIGE. Massgeblich fuer Rabatthoehe, Mindestbestellwert
    // und Mindestmenge ist voucher-validator.js auf dem Server — der Checkout
    // ignoriert den hier berechneten Prozentsatz komplett. Wer hier Werte
    // aendert, muss sie dort mitziehen, sonst zeigt der Shop einen anderen
    // Rabatt an als er an der Kasse tatsaechlich gewaehrt.
    const availableVouchers = [
        {
            id: 1,
            code: 'SAVE10',
            title: '10% Rabatt',
            description: 'Spare 10% bei Bestellungen ab 50€',
            discount: 0.10,
            minOrder: 50,
            type: 'percentage',
            image: 'infos/Gutschein.jpg'
        },
        {
            id: 2,
            code: 'SAVE15',
            title: '15% Rabatt',
            description: 'Spare 15% bei Bestellungen ab 100€',
            discount: 0.15,
            minOrder: 100,
            type: 'percentage',
            image: 'infos/Gutschein.jpg'
        },
        {
            id: 3,
            code: 'SAVE20',
            title: '20% Rabatt',
            description: 'Spare 20% bei Bestellungen ab 150€',
            discount: 0.20,
            minOrder: 150,
            type: 'percentage',
            image: 'infos/Gutschein.jpg'
        },
        {
            id: 4,
            code: 'FREESHIP',
            title: 'Gratis Versand',
            description: 'Kostenloser Versand für deine Bestellung',
            discount: 0,
            minOrder: 0,
            type: 'shipping',
            image: 'infos/Gutschein.jpg'
        },
        {
            id: 7,
            code: 'WILLKOMMEN10',
            title: '10% Willkommensrabatt',
            description: 'Dankeschön für die Newsletter-Anmeldung',
            discount: 0.10,
            minOrder: 0,
            type: 'percentage',
            // frei: darf ohne vorheriges Sammeln auf gutscheine.html eingegeben
            // werden — der Code steht nur auf der Newsletter-Bestaetigungsseite.
            frei: true,
            image: 'infos/Gutschein.jpg'
        }
    ];

    // ===== HELPER FUNKTIONEN =====
    
    // Hole gesammelte Gutscheine aus localStorage
    function getMyVouchers() {
        const vouchers = localStorage.getItem('myVouchers');
        return vouchers ? JSON.parse(vouchers) : [];
    }

    // Speichere gesammelte Gutscheine
    function saveMyVouchers(vouchers) {
        localStorage.setItem('myVouchers', JSON.stringify(vouchers));
        updateGutscheineCounter();
    }

    // Hole Gutschein-Daten anhand ID
    function getVoucherById(id) {
        return availableVouchers.find(v => v.id === parseInt(id));
    }

    // Hole Gutschein-Daten anhand Code
    function getVoucherByCode(code) {
        return availableVouchers.find(v => v.code === code.toUpperCase());
    }

    // ===== GUTSCHEIN HINZUFÜGEN (für index.html) =====
    window.addVoucherToUser = function(voucherId) {
        const myVouchers = getMyVouchers();
        const id = parseInt(voucherId);
        
        // Erlaube mehrfache Gutscheine - entferne die Duplikat-Prüfung
        myVouchers.push(id);
        saveMyVouchers(myVouchers);
        console.log('✅ Gutschein hinzugefügt:', id, '(Gesamt:', myVouchers.length, ')');
        return true;
    };

    // ===== COUNTER UPDATE (für index.html) =====
    function updateGutscheineCounter() {
        const counter = document.getElementById('gutscheineCounter');
        if (counter) {
            const count = getMyVouchers().length;
            // Zeige "99+" wenn mehr als 99 Gutscheine
            counter.textContent = count > 99 ? '99+' : count;
            counter.style.display = count > 0 ? 'block' : 'none';
        }
    }

    // ===== GUTSCHEINE-SEITE (gutscheine.html) =====
    if (window.location.pathname.includes('gutscheine.html')) {
        console.log('📄 Gutscheine-Seite erkannt');
        
        // Warte auf DOM
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initGutscheinePage);
        } else {
            initGutscheinePage();
        }
    }

    function initGutscheinePage() {
        renderGutscheine();
        
        // Event Delegation für Buttons
        document.addEventListener('click', function(e) {
            // Copy Code Button
            if (e.target.closest('.copy-code-btn')) {
                const btn = e.target.closest('.copy-code-btn');
                const code = btn.dataset.code;
                copyCode(code, btn);
            }
            
            // Apply Voucher Button
            if (e.target.closest('.apply-voucher-btn')) {
                const btn = e.target.closest('.apply-voucher-btn');
                const code = btn.dataset.code;
                applyVoucher(code);
            }
        });
    }

    function renderGutscheine() {
        const container = document.getElementById('vouchersContainer');
        if (!container) return;

        const myVoucherIds = getMyVouchers();
        
        if (myVoucherIds.length === 0) {
            container.innerHTML = `
                <div style="text-align: center; padding: 60px 20px; color: #666;">
                    <i class="bi bi-ticket-perforated" style="font-size: 64px; color: #ddd; margin-bottom: 20px;"></i>
                    <h3 style="color: #333; margin-bottom: 10px;">Keine Gutscheine gesammelt</h3>
                    <p>Du hast noch keine Gutscheine. Schau regelmäßig vorbei!</p>
                </div>
            `;
            return;
        }

        // Zähle wie oft jeder Gutschein vorhanden ist
        const voucherCounts = {};
        myVoucherIds.forEach(id => {
            voucherCounts[id] = (voucherCounts[id] || 0) + 1;
        });

        // Erstelle Array mit einzigartigen Gutscheinen und deren Anzahl
        const uniqueVoucherIds = [...new Set(myVoucherIds)];
        const myVouchers = uniqueVoucherIds
            .map(id => {
                const voucher = getVoucherById(id);
                if (voucher) {
                    return { ...voucher, count: voucherCounts[id] };
                }
                return null;
            })
            .filter(v => v !== null);

        container.innerHTML = myVouchers.map(voucher => `
            <div class="voucher-card">
                <div class="voucher-image" style="position: relative;">
                    <img src="${voucher.image}" alt="${voucher.title}">
                    ${voucher.count > 1 ? `<div style="position: absolute; top: 10px; right: 10px; background: #667eea; color: white; padding: 5px 12px; border-radius: 20px; font-weight: 700; font-size: 14px; z-index: 10; box-shadow: 0 2px 8px rgba(102, 126, 234, 0.4);">x${voucher.count}</div>` : ''}
                </div>
                <div class="voucher-content">
                    <h3 class="voucher-title">${voucher.title} ${voucher.count > 1 ? `<span style="color: #667eea; font-size: 0.9em;">(${voucher.count}x)</span>` : ''}</h3>
                    <p class="voucher-description">${voucher.description}</p>
                    <div class="voucher-code">
                        <span class="code-text">${voucher.code}</span>
                        <button class="copy-code-btn" data-code="${voucher.code}">
                            <i class="bi bi-clipboard"></i> Kopieren
                        </button>
                    </div>
                    <button class="apply-voucher-btn" data-code="${voucher.code}">
                        Jetzt einlösen
                    </button>
                </div>
            </div>
        `).join('');
    }

    function copyCode(code, button) {
        navigator.clipboard.writeText(code).then(() => {
            const originalText = button.innerHTML;
            button.innerHTML = '<i class="bi bi-check"></i> Kopiert!';
            button.style.background = '#10b981';
            
            setTimeout(() => {
                button.innerHTML = originalText;
                button.style.background = '';
            }, 2000);
        });
    }

    function applyVoucher(code) {
        localStorage.setItem('appliedVoucher', code);
        
        // Zeige Notification
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: #10b981;
            color: white;
            padding: 15px 25px;
            border-radius: 8px;
            box-shadow: 0 4px 12px rgba(0,0,0,0.15);
            z-index: 10000;
            font-weight: 600;
        `;
        notification.textContent = `Gutschein "${code}" wird angewendet!`;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
            window.location.href = 'cart.html';
        }, 1500);
    }

    // ===== WARENKORB-SEITE (cart.html) =====
    if (window.location.pathname.includes('cart.html') && !JSON.parse(localStorage.getItem('cart') || '[]').length) {
        // Leerer Warenkorb: ein früher eingelöster Gutschein gilt nicht weiter
        localStorage.removeItem('appliedVoucher');
    }

    // Das Feld bleibt über jedes Neuzeichnen dasselbe Element, mit Eingabe und Meldung
    let gutscheinFeld = null;

    // cart.js ruft das nach jedem Zeichnen auf: Feld einsetzen, Rabatt sofort einrechnen
    window.gutscheinEinsetzen = function() {
        gutscheinFeld = gutscheinFeld || createVoucherSection();
        document.getElementById('gutscheinPlatz').append(gutscheinFeld);
        updateCartSummary();
    };

    function createVoucherSection() {
        const kasten = document.createElement('div');
        kasten.id = 'voucherSection';
        kasten.innerHTML = `
            <style>
                .gutschein-zeile { display: flex; gap: 8px; }
                .gutschein-zeile .m-feld { min-width: 0; text-transform: uppercase; }
                .gutschein-aktiv { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 4px; }
                .gutschein-aktiv p { display: flex; gap: 8px; margin: 0; color: var(--m-ok); font-size: 15px; }
                .gutschein-aktiv .m-knopf { margin-right: -12px; font-size: 15px; }
            </style>
            <label class="m-label" for="voucherInput">Gutscheincode</label>
            <div class="gutschein-zeile">
                <input type="text" id="voucherInput" class="m-feld" autocomplete="off" spellcheck="false" aria-describedby="voucherMessage">
                <button type="button" id="applyVoucherBtn" class="m-knopf m-knopf-rand">Einlösen</button>
            </div>
            <p id="voucherMessage" class="m-feld-fehler" role="alert"></p>
            <div id="appliedVoucherDisplay" class="gutschein-aktiv" role="status">
                <p id="voucherDetails"></p>
                <button type="button" id="removeVoucherBtn" class="m-knopf m-knopf-text">Entfernen<span class="m-nur-vorlesen"> (Gutschein)</span></button>
            </div>
        `;
        kasten.querySelector('#applyVoucherBtn').addEventListener('click', applyCartVoucher);
        kasten.querySelector('#removeVoucherBtn').addEventListener('click', removeCartVoucher);
        kasten.querySelector('#voucherInput').addEventListener('keydown', function(e) {
            if (e.key === 'Enter') applyCartVoucher();
        });
        return kasten;
    }

    function applyCartVoucher() {
        const input = document.getElementById('voucherInput');
        const code = input.value.trim().toUpperCase();
        
        if (!code) {
            showVoucherMessage('Bitte gib einen Gutscheincode ein.');
            return;
        }

        const voucher = getVoucherByCode(code);
        
        if (!voucher) {
            showVoucherMessage('Diesen Gutscheincode gibt es nicht.');
            return;
        }

        // Prüfe ob Nutzer den Gutschein besitzt
        const myVouchers = JSON.parse(localStorage.getItem('myVouchers') || '[]');
        const hasVoucher = myVouchers.includes(voucher.id);
        
        if (!hasVoucher && !voucher.frei) {
            showVoucherMessage('Du besitzt diesen Gutschein nicht.');
            return;
        }

        // Prüfe Bedingungen
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

        if (voucher.minOrder > 0 && subtotal < voucher.minOrder) {
            showVoucherMessage(`Dieser Gutschein gilt ab ${geld(voucher.minOrder)}. Deine Zwischensumme ist ${geld(subtotal)}.`);
            return;
        }

        if (voucher.minItems && itemCount < voucher.minItems) {
            showVoucherMessage(`Dieser Gutschein gilt ab ${voucher.minItems} Artikeln. In deinem Warenkorb: ${itemCount}.`);
            return;
        }

        // Gutschein anwenden
        localStorage.setItem('appliedVoucher', code);
        showVoucherMessage('');
        input.value = '';
        
        // Aktualisiere Zusammenfassung
        updateCartSummary();
        
        console.log('✅ Gutschein angewendet:', code);
    }

    function removeCartVoucher() {
        localStorage.removeItem('appliedVoucher');
        updateCartSummary();
        // Der Knopf ist jetzt weg, der Fokus soll nicht mit ihm verschwinden
        document.getElementById('voucherInput').focus();
        console.log('🗑️ Gutschein entfernt');
    }

    function showVoucherMessage(message) {
        document.getElementById('voucherInput').setAttribute('aria-invalid', message ? 'true' : 'false');
        document.getElementById('voucherMessage').innerHTML = message && '<i class="bi bi-exclamation-circle" aria-hidden="true"></i>' + message;
    }

    // ===== WARENKORB-ZUSAMMENFASSUNG MIT RABATT =====
    function updateCartSummary() {
        const cart = JSON.parse(localStorage.getItem('cart') || '[]');
        const appliedCode = localStorage.getItem('appliedVoucher');
        const voucher = appliedCode && getVoucherByCode(appliedCode);
        
        // Berechne Zwischensumme MIT Währungsumrechnung
        const subtotal = cart.reduce((sum, item) => {
            // Konvertiere jeden Preis in die Zielwährung
            const priceInCurrency = convertPrice(item.price, currentCurrency.code);
            return sum + (priceInCurrency * item.quantity);
        }, 0);
        
        let discount = 0;
        // Versandkosten des gewählten Landes, umgerechnet (Land und Währung hält cart.js)
        let shippingCost = convertPrice(getShippingCost(currentCountry), currentCurrency.code);
        let discountInfo = '';
        
        // Gutschein anwenden - NACH der Währungsumrechnung!
        if (voucher) {
            if (voucher.type === 'percentage') {
                // Berechne Rabatt auf die bereits umgerechnete Zwischensumme
                discount = subtotal * voucher.discount;
                discountInfo = `${Math.round(voucher.discount * 100)} % Rabatt`;
            } else if (voucher.type === 'shipping') {
                shippingCost = 0;
                discountInfo = 'Kostenloser Versand';
            }
        }
        
        const total = subtotal - discount + shippingCost;
        
        // Speichere Werte global für Checkout
        window.cartTotals = {
            subtotal: subtotal,
            discount: discount,
            shipping: shippingCost,
            total: total,
            discountInfo: discountInfo
        };
        
        document.getElementById('appliedVoucherDisplay').hidden = !voucher;
        document.getElementById('voucherDetails').innerHTML = voucher
            ? `<i class="bi bi-check-lg" aria-hidden="true"></i>${voucher.code} eingelöst` : '';

        const rabattZeile = document.getElementById('voucherDiscountRow');
        rabattZeile.hidden = !discount;
        rabattZeile.firstElementChild.textContent = discountInfo;
        rabattZeile.lastElementChild.textContent = '−' + geld(discount);
        document.getElementById('versandKosten').textContent = shippingCost === 0 ? 'Kostenlos' : geld(shippingCost);
        document.querySelectorAll('.checkout-total').forEach(element => {
            element.textContent = geld(total);
        });
    }

    // Mache Funktionen global verfügbar
    window.updateCartSummary = updateCartSummary;
    window.getCartTotals = function() {
        return window.cartTotals || {
            subtotal: 0,
            discount: 0,
            shipping: 0,
            total: 0,
            discountInfo: ''
        };
    };

    // ===== INITIALISIERUNG =====
    
    // Update Counter beim Laden
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', updateGutscheineCounter);
    } else {
        updateGutscheineCounter();
    }

    // Willkommens-Gutschein DEAKTIVIERT
    // Um manuell Gutscheine hinzuzufügen, öffne die Browser-Konsole (F12) und gib ein:
    // addVoucherToUser(1)  // Für SAVE10 (10% ab 50€)
    // addVoucherToUser(2)  // Für SAVE15 (15% ab 100€)
    // addVoucherToUser(3)  // Für SAVE20 (20% ab 150€)
    // addVoucherToUser(4)  // Für FREESHIP (Gratis Versand)

    console.log('✅ Gutschein-System initialisiert');
    console.log('💡 Gutscheine manuell hinzufügen: addVoucherToUser(1-4) in der Konsole eingeben');
})();
