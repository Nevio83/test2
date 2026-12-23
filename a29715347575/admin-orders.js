// Admin Orders Dashboard JavaScript

// Name, E-Mail, Telefon und Adresse tippt der Kunde in der Stripe-Kasse ein.
function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

class AdminOrdersDashboard {
  constructor() {
    this.orders = [];
    this.filteredOrders = [];
    this.currentPage = 1;
    this.ordersPerPage = 10;
    this.currentFilter = 'all';
    this.searchTerm = '';
    
    this.init();
  }

  async init() {
    // Lade Statistiken
    await this.loadStatistics();
    
    // Lade Bestellungen
    await this.loadOrders();
    
    // Initialisiere Event-Listener
    this.attachEventListeners();
  }

  async loadStatistics() {
    try {
      const response = await fetch('/api/receipt/statistics');
      if (!response.ok) throw new Error('Fehler beim Laden der Statistiken');
      
      const stats = await response.json();
      
      // Aktualisiere UI
      document.getElementById('total-orders').textContent = stats.totalOrders?.count || 0;
      document.getElementById('total-revenue').textContent = (stats.totalRevenue?.total || 0).toFixed(2);
      document.getElementById('today-orders').textContent = stats.todayOrders?.count || 0;
      document.getElementById('pending-orders').textContent = stats.pendingOrders?.count || 0;
      
    } catch (error) {
      console.error('Statistik-Fehler:', error);
    }
  }

  async loadOrders(limit = 50, offset = 0) {
    try {
      const response = await fetch(`/api/receipt/orders?limit=${limit}&offset=${offset}`);
      if (!response.ok) throw new Error('Fehler beim Laden der Bestellungen');
      
      this.orders = await response.json();
      this.filteredOrders = [...this.orders];
      
      this.applyFilters();
      this.renderOrders();
      
    } catch (error) {
      console.error('Bestellungen laden Fehler:', error);
      this.showError('Fehler beim Laden der Bestellungen');
    }
  }

  attachEventListeners() {
    // Suchfeld
    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      searchInput.addEventListener('input', (e) => {
        this.searchTerm = e.target.value.toLowerCase();
        this.applyFilters();
      });
    }

    // Filter-Badges
    document.querySelectorAll('.filter-badge').forEach(badge => {
      badge.addEventListener('click', (e) => {
        // Entferne active von allen
        document.querySelectorAll('.filter-badge').forEach(b => b.classList.remove('active'));
        // Setze active auf geklicktes
        e.target.classList.add('active');
        
        this.currentFilter = e.target.dataset.status;
        this.applyFilters();
      });
    });

    // Setze ersten Filter als aktiv
    document.querySelector('.filter-badge[data-status="all"]')?.classList.add('active');
  }

  applyFilters() {
    this.filteredOrders = this.orders.filter(order => {
      // Status-Filter
      if (this.currentFilter !== 'all' && order.order_status !== this.currentFilter) {
        return false;
      }
      
      // Suchfilter
      if (this.searchTerm) {
        const searchableText = `
          ${order.order_id} 
          ${order.receipt_number} 
          ${order.customer_name} 
          ${order.customer_email}
        `.toLowerCase();
        
        if (!searchableText.includes(this.searchTerm)) {
          return false;
        }
      }
      
      return true;
    });

    this.currentPage = 1;
    this.renderOrders();
    this.renderPagination();
  }

  renderOrders() {
    const tbody = document.getElementById('orders-tbody');
    if (!tbody) return;

    // Berechne Pagination
    const startIndex = (this.currentPage - 1) * this.ordersPerPage;
    const endIndex = startIndex + this.ordersPerPage;
    const pageOrders = this.filteredOrders.slice(startIndex, endIndex);

    if (pageOrders.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="text-center py-4">
            <i class="bi bi-inbox fs-1 text-muted"></i>
            <p class="text-muted">Keine Bestellungen gefunden</p>
          </td>
        </tr>
      `;
      return;
    }

    tbody.innerHTML = pageOrders.map(order => `
      <tr>
        <td>
          <strong>${order.order_id}</strong>
        </td>
        <td>
          <span class="text-muted">${order.receipt_number}</span>
        </td>
        <td>
          <div>${esc(order.customer_name)}</div>
          <small class="text-muted">${esc(order.customer_email)}</small>
        </td>
        <td>
          ${new Date(order.created_at).toLocaleDateString('de-DE')}<br>
          <small class="text-muted">${new Date(order.created_at).toLocaleTimeString('de-DE')}</small>
        </td>
        <td>
          <strong>€ ${order.total_amount.toFixed(2)}</strong>
        </td>
        <td>
          <span class="order-status status-${order.order_status}">
            ${this.getStatusText(order.order_status)}
          </span>
        </td>
        <td>
          <div class="action-buttons">
            <button class="btn btn-sm btn-primary" data-bestellung="${order.order_id}" onclick="adminDashboard.viewOrder(this.dataset.bestellung)" title="Details">
              <i class="bi bi-eye"></i>
            </button>
            <button class="btn btn-sm btn-success" data-beleg="${order.receipt_number}" onclick="adminDashboard.downloadReceipt(this.dataset.beleg)" title="Kassenbon">
              <i class="bi bi-receipt"></i>
            </button>
            <button class="btn btn-sm btn-warning" data-bestellung="${order.order_id}" onclick="adminDashboard.updateStatus(this.dataset.bestellung)" title="Status ändern">
              <i class="bi bi-pencil"></i>
            </button>
            <button class="btn btn-sm btn-info" data-bestellung="${order.order_id}" onclick="adminDashboard.markShipped(this.dataset.bestellung)" title="Als versendet markieren + Tracking">
              <i class="bi bi-truck"></i>
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  }

  renderPagination() {
    const pagination = document.getElementById('pagination');
    if (!pagination) return;

    const totalPages = Math.ceil(this.filteredOrders.length / this.ordersPerPage);
    
    if (totalPages <= 1) {
      pagination.innerHTML = '';
      return;
    }

    let paginationHTML = '';
    
    // Previous button
    paginationHTML += `
      <li class="page-item ${this.currentPage === 1 ? 'disabled' : ''}">
        <a class="page-link" href="#" data-seite="${this.currentPage - 1}" onclick="adminDashboard.goToPage(Number(this.dataset.seite))">
          <i class="bi bi-chevron-left"></i>
        </a>
      </li>
    `;

    // Page numbers
    for (let i = 1; i <= totalPages; i++) {
      if (i === 1 || i === totalPages || (i >= this.currentPage - 2 && i <= this.currentPage + 2)) {
        paginationHTML += `
          <li class="page-item ${i === this.currentPage ? 'active' : ''}">
            <a class="page-link" href="#" data-seite="${i}" onclick="adminDashboard.goToPage(Number(this.dataset.seite))">${i}</a>
          </li>
        `;
      } else if (i === this.currentPage - 3 || i === this.currentPage + 3) {
        paginationHTML += `
          <li class="page-item disabled">
            <span class="page-link">...</span>
          </li>
        `;
      }
    }

    // Next button
    paginationHTML += `
      <li class="page-item ${this.currentPage === totalPages ? 'disabled' : ''}">
        <a class="page-link" href="#" data-seite="${this.currentPage + 1}" onclick="adminDashboard.goToPage(Number(this.dataset.seite))">
          <i class="bi bi-chevron-right"></i>
        </a>
      </li>
    `;

    pagination.innerHTML = paginationHTML;
  }

  goToPage(page) {
    const totalPages = Math.ceil(this.filteredOrders.length / this.ordersPerPage);
    
    if (page < 1 || page > totalPages) return;
    
    this.currentPage = page;
    this.renderOrders();
    this.renderPagination();
    
    // Scrolle nach oben
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async viewOrder(orderId) {
    try {
      const response = await fetch(`/api/receipt/order/${orderId}`);
      if (!response.ok) throw new Error('Bestellung nicht gefunden');
      
      const order = await response.json();
      
      // Zeige Modal mit Details
      this.showOrderDetail(order);
      
    } catch (error) {
      console.error('Bestellung laden Fehler:', error);
      alert('Fehler beim Laden der Bestellung');
    }
  }

  showOrderDetail(order) {
    const modal = new bootstrap.Modal(document.getElementById('orderDetailModal'));
    const content = document.getElementById('order-detail-content');
    
    content.innerHTML = `
      <div class="row">
        <div class="col-md-6">
          <h6 class="text-muted">Bestellinformationen</h6>
          <div class="order-detail-item">
            <strong>Bestellnummer:</strong> ${order.order_id}
          </div>
          <div class="order-detail-item">
            <strong>Kassenbon-Nr:</strong> ${order.receipt_number}
          </div>
          <div class="order-detail-item">
            <strong>Datum:</strong> ${new Date(order.created_at).toLocaleString('de-DE')}
          </div>
          <div class="order-detail-item">
            <strong>Status:</strong> 
            <span class="order-status status-${order.order_status}">
              ${this.getStatusText(order.order_status)}
            </span>
          </div>
        </div>
        <div class="col-md-6">
          <h6 class="text-muted">Kundeninformationen</h6>
          <div class="order-detail-item">
            <strong>Name:</strong> ${esc(order.customer_name)}
          </div>
          <div class="order-detail-item">
            <strong>E-Mail:</strong> ${esc(order.customer_email)}
          </div>
          ${order.customer_phone ? `
            <div class="order-detail-item">
              <strong>Telefon:</strong> ${esc(order.customer_phone)}
            </div>
          ` : ''}
          ${order.shipping_address ? `
            <div class="order-detail-item">
              <strong>Lieferadresse:</strong><br>
              ${this.formatAddress(order.shipping_address)}
            </div>
          ` : ''}
        </div>
      </div>
      
      <hr>
      
      <h6 class="text-muted">Bestellte Artikel</h6>
      <table class="table table-sm">
        <thead>
          <tr>
            <th>Artikel</th>
            <th>Farbe</th>
            <th>Menge</th>
            <th>Einzelpreis</th>
            <th>Gesamt</th>
          </tr>
        </thead>
        <tbody>
          ${order.items.map(item => `
            <tr>
              <td>
                ${item.product_name}
                ${item.product_sku ? `<br><small class="text-muted">SKU: ${item.product_sku}</small>` : ''}
              </td>
              <td>${item.color || '-'}</td>
              <td>${item.quantity}</td>
              <td>€ ${item.unit_price.toFixed(2)}</td>
              <td>€ ${item.total_price.toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="4" class="text-end"><strong>Zwischensumme:</strong></td>
            <td><strong>€ ${order.subtotal.toFixed(2)}</strong></td>
          </tr>
          ${order.shipping_cost > 0 ? `
            <tr>
              <td colspan="4" class="text-end">Versandkosten:</td>
              <td>€ ${order.shipping_cost.toFixed(2)}</td>
            </tr>
          ` : ''}
          ${order.tax_amount > 0 ? `
          <tr>
            <td colspan="4" class="text-end">darin MwSt. (19%):</td>
            <td>€ ${order.tax_amount.toFixed(2)}</td>
          </tr>
          ` : ''}
          <tr class="table-active">
            <td colspan="4" class="text-end"><strong>Gesamtsumme:</strong></td>
            <td><strong>€ ${order.total_amount.toFixed(2)}</strong></td>
          </tr>
        </tfoot>
      </table>
    `;
    
    // Resend Receipt Button
    const resendBtn = document.getElementById('resend-receipt-btn');
    resendBtn.onclick = () => this.resendReceipt(order.order_id);
    
    modal.show();
  }

  formatAddress(addressJson) {
    try {
      // Stripe liefert line1/line2/postal_code, aeltere Eintraege street/zip.
      const addr = JSON.parse(addressJson);
      const strasse = [addr.line1 || addr.street, addr.line2].filter(Boolean).map(esc).join('<br>');
      return `${strasse}<br>${esc(addr.postal_code || addr.zip)} ${esc(addr.city)}<br>${esc(addr.country)}`;
    } catch {
      return esc(addressJson);
    }
  }

  async resendReceipt(orderId) {
    const email = prompt('E-Mail-Adresse für Kassenbon-Versand:');
    if (!email) return;
    
    try {
      const response = await fetch(`/api/receipt/resend/${orderId}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      });
      
      if (!response.ok) throw new Error('Fehler beim Versand');
      
      alert('Kassenbon wurde erfolgreich versendet!');
      
    } catch (error) {
      console.error('Kassenbon versenden Fehler:', error);
      alert('Fehler beim Versenden des Kassenbons');
    }
  }

  downloadReceipt(receiptNumber) {
    window.open(`/receipts/receipt_${receiptNumber}.pdf`, '_blank');
  }

  async updateStatus(orderId) {
    const statuses = [
      { value: 'pending', text: 'Ausstehend' },
      { value: 'processing', text: 'In Bearbeitung' },
      { value: 'shipped', text: 'Versendet' },
      { value: 'completed', text: 'Abgeschlossen' },
      { value: 'cancelled', text: 'Storniert' }
    ];
    
    const statusOptions = statuses.map(s => `<option value="${s.value}">${s.text}</option>`).join('');
    
    const newStatus = prompt('Neuer Status:\n\n' + statuses.map(s => `${s.value}: ${s.text}`).join('\n'));
    
    if (!newStatus) return;
    
    try {
      const response = await fetch(`/api/receipt/order/${orderId}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      
      if (!response.ok) throw new Error('Fehler beim Status-Update');
      
      alert('Status wurde erfolgreich aktualisiert!');
      this.loadOrders(); // Neu laden
      
    } catch (error) {
      console.error('Status-Update Fehler:', error);
      alert('Fehler beim Aktualisieren des Status');
    }
  }

  // Als versendet markieren: Tracking-Nr + Versanddienst erfassen, Status auf
  // 'shipped' setzen und den Kunden automatisch per E-Mail benachrichtigen.
  async markShipped(orderId) {
    const trackingNumber = prompt('Sendungs-/Tracking-Nummer eingeben:');
    if (trackingNumber === null) return; // Abbruch
    const carrier = prompt('Versanddienst (z.B. DHL, DPD, CJ Dropshipping):', 'DHL');
    if (carrier === null) return; // Abbruch

    try {
      const response = await fetch(`/api/receipt/order/${orderId}/tracking`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          trackingNumber: (trackingNumber || '').trim(),
          carrier: (carrier || '').trim(),
          status: 'shipped',
          description: 'Sendung wurde verschickt'
        })
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Fehler beim Versenden');

      alert(data.emailed
        ? 'Als versendet markiert + Kunde per E-Mail benachrichtigt ✅'
        : 'Als versendet markiert ✅ (keine Kunden-Mail — E-Mail-Adresse fehlt oder Versand fehlgeschlagen)');
      this.loadOrders();
    } catch (error) {
      console.error('Versenden-Fehler:', error);
      alert('Fehler: ' + error.message);
    }
  }

  getStatusText(status) {
    const statusTexts = {
      'pending': 'Ausstehend',
      'processing': 'In Bearbeitung',
      'shipped': 'Versendet',
      'completed': 'Abgeschlossen',
      'cancelled': 'Storniert'
    };
    return statusTexts[status] || status;
  }

  showError(message) {
    const tbody = document.getElementById('orders-tbody');
    if (tbody) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="text-center py-4">
            <div class="alert alert-danger">
              <i class="bi bi-exclamation-triangle"></i> ${message}
            </div>
          </td>
        </tr>
      `;
    }
  }
}

// Globale Instanz für onclick-Handler
let adminDashboard;

// Initialisiere beim Laden
document.addEventListener('DOMContentLoaded', () => {
  adminDashboard = new AdminOrdersDashboard();
});

// Export-Funktion
// Loest ein Datenbank-Backup manuell aus (unabhaengig vom Zeitplan-Flag) und
// verschickt es per Mail als gzip-JSON-Anhang. Nur als kurze Statusmeldung noetig.
async function runBackupNow() {
  const btn = document.getElementById('backupBtn');
  const original = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i class="bi bi-hourglass-split"></i> Sichere …';
  try {
    const res = await fetch('/a29715347575/api/backup/run', { method: 'POST' });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Backup fehlgeschlagen');
    const total = Object.values(data.counts || {}).reduce((s, n) => s + n, 0);
    alert(`Backup gesendet ✅\n${total} Zeilen, ${data.sizeKb} KB, per Mail archiviert.`);
  } catch (error) {
    alert('Backup fehlgeschlagen: ' + error.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = original;
  }
}

// Loest den CJ-Preis-Abgleich manuell aus. Aendert nie automatisch Preise —
// vergleicht nur CJ-Einkaufspreise gegen den letzten bekannten Stand und
// verschickt bei Abweichung eine Mail (siehe cj-price-sync.js).
async function runCjPriceSyncNow() {
  const btn = document.getElementById('cjSyncBtn');
  const original = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i class="bi bi-hourglass-split"></i> Prüfe …';
  try {
    const res = await fetch('/a29715347575/api/cj-price-sync/run', { method: 'POST' });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Preis-Abgleich fehlgeschlagen');
    let msg = `Preis-Abgleich fertig ✅\n${data.matched} Produkte zugeordnet, ${data.checked} geprüft.`;
    if (data.unavailable) msg += `\n${data.unavailable}x keine CJ-Antwort.`;
    if (data.changes && data.changes.length) {
      msg += `\n\n${data.changes.length} Preisänderung(en) erkannt — Warnmail wurde verschickt.`;
    } else {
      msg += `\nKeine relevante Preisänderung.`;
    }
    alert(msg);
  } catch (error) {
    alert('Preis-Abgleich fehlgeschlagen: ' + error.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = original;
  }
}

// Prueft, ob es zu jeder bezahlten Stripe-Zahlung der letzten Tage auch eine
// Bestellung im System gibt. Rein lesend — legt nie automatisch etwas an.
async function runReconcileNow() {
  const btn = document.getElementById('reconcileBtn');
  const original = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i class="bi bi-hourglass-split"></i> Prüfe …';
  try {
    const res = await fetch('/a29715347575/api/reconcile/run', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ days: 7 })
    });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Abgleich fehlgeschlagen');
    if (data.skipped) {
      alert('Abgleich übersprungen: ' + data.skipped);
      return;
    }
    let msg = `Abgleich der letzten ${data.days} Tage ✅\n` +
      `${data.checked} Zahlungen geprüft, ${data.matched} zugeordnet.`;
    if (data.tooRecent) msg += `\n${data.tooRecent} noch zu frisch (Webhook darf noch kommen).`;
    if (data.orphans && data.orphans.length) {
      const list = data.orphans
        .map(o => `• ${o.paidAt.slice(0, 10)} — ${o.amount.toFixed(2)} ${o.currency} — ${o.email || 'ohne E-Mail'}`)
        .join('\n');
      msg += `\n\n🚨 ${data.orphans.length} Zahlung(en) OHNE Bestellung:\n${list}\n\nWarnmail wurde verschickt.`;
    } else {
      msg += `\n\nKeine Zahlung ohne Bestellung — alles sauber.`;
    }
    alert(msg);
  } catch (error) {
    alert('Abgleich fehlgeschlagen: ' + error.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = original;
  }
}

// Gleicht den Lagerbestand mit CJ ab. Markiert ein Produkt nur dann als nicht
// lieferbar, wenn CJ eindeutig Bestand 0 meldet — nie auf Verdacht.
async function runStockSyncNow() {
  const btn = document.getElementById('stockSyncBtn');
  const original = btn.innerHTML;
  btn.disabled = true;
  btn.innerHTML = '<i class="bi bi-hourglass-split"></i> Prüfe …';
  try {
    const res = await fetch('/a29715347575/api/cj-stock-sync/run', { method: 'POST' });
    const data = await res.json();
    if (!data.ok) throw new Error(data.error || 'Bestandsabgleich fehlgeschlagen');
    let msg = `Bestandsabgleich fertig ✅\n${data.matched} Produkte zugeordnet, ${data.checked} geprüft.`;
    if (data.unavailable) {
      msg += `\n${data.unavailable}× keine belastbare CJ-Antwort — Verfügbarkeit dort unverändert gelassen.`;
    }
    if (data.nowUnavailable && data.nowUnavailable.length) {
      msg += `\n\n🚫 Neu ausverkauft (im Shop gesperrt):\n` +
        data.nowUnavailable.map(p => `• ${p.name}`).join('\n');
    }
    if (data.backInStock && data.backInStock.length) {
      msg += `\n\n✅ Wieder lieferbar (im Shop freigegeben):\n` +
        data.backInStock.map(p => `• ${p.name}`).join('\n');
    }
    if (!data.nowUnavailable?.length && !data.backInStock?.length) {
      msg += `\n\nKeine Änderung der Verfügbarkeit.`;
    }
    if (data.notified) {
      msg += `\n\n🔔 ${data.notified} vorgemerkte(r) Kunde(n) benachrichtigt.`;
    }
    // Offene Vormerkungen anzeigen — viele auf einem Artikel = belegte Nachfrage.
    try {
      const v = await (await fetch('/a29715347575/api/stock-notifications')).json();
      if (v.ok && v.rows.length) {
        msg += `\n\nOffene Vormerkungen:\n` +
          v.rows.map(r => `• ${r.name}: ${r.anzahl} Kunde(n)`).join('\n');
      }
    } catch (e) { /* Nebeninfo — Hauptmeldung steht auch ohne */ }
    alert(msg);
  } catch (error) {
    alert('Bestandsabgleich fehlgeschlagen: ' + error.message);
  } finally {
    btn.disabled = false;
    btn.innerHTML = original;
  }
}

function exportOrders() {
  // Erstelle CSV
  let csv = 'Bestellnr,Kassenbon,Kunde,E-Mail,Datum,Betrag,Status\n';
  
  adminDashboard.filteredOrders.forEach(order => {
    csv += `"${order.order_id}","${order.receipt_number}","${order.customer_name}","${order.customer_email}","${new Date(order.created_at).toLocaleString('de-DE')}","€ ${order.total_amount.toFixed(2)}","${adminDashboard.getStatusText(order.order_status)}"\n`;
  });
  
  // Download CSV
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `bestellungen_${new Date().toISOString().split('T')[0]}.csv`;
  link.click();
}
