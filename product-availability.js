/**
 * product-availability.js — Verfuegbarkeit auf der Produktseite.
 *
 * Bisher gab es im Shop gar keine Verfuegbarkeitsanzeige: das Feld inStock lag
 * zwar in den Produktdaten, wurde aber nirgends ausgewertet — ein bei CJ
 * ausverkauftes Produkt liess sich ganz normal kaufen.
 *
 * Dieses Skript liest die Verfuegbarkeit aus /products.json (dort mischt der
 * Server den aktuellen CJ-Bestandsstand dazu) und sperrt bei "nicht lieferbar"
 * die Kaufbuttons samt Hinweis.
 *
 * Das ist bewusst nur die sichtbare Haelfte. Verbindlich gesperrt wird im
 * Checkout auf dem Server (server.js, /api/create-checkout-session) — der
 * Warenkorb kommt aus localStorage und ist manipulierbar, eine reine
 * Browser-Sperre waere Deko.
 */
(function () {
  'use strict';

  var pid = Number(document.body && document.body.dataset && document.body.dataset.productId);
  if (!Number.isFinite(pid)) return; // keine Produktseite

  function injectStyles() {
    if (document.getElementById('pa-styles')) return;
    var s = document.createElement('style');
    s.id = 'pa-styles';
    s.textContent =
      '.pa-notice,.pa-notify{flex:1 0 100%}' +
      '.pa-notice{display:flex;gap:10px;margin:0 0 8px}' +
      '.pa-notice i{flex:none;font-size:18px;line-height:24px}' +
      '.pa-notice strong{font-weight:500}' +
      '.pa-notice small{display:block;color:var(--m-text2);font-size:14px}' +
      '.pa-ersatz{display:grid;flex:1 0 100%;grid-template-columns:64px minmax(0,1fr) auto;align-items:center;gap:12px;margin:0 0 16px;padding:8px 12px 8px 8px;border:1.5px solid var(--m-text);border-radius:var(--m-radius);background:var(--m-flaeche);color:inherit;text-decoration:none}' +
      '.pa-ersatz .m-foto{height:64px}.pa-ersatz strong,.pa-ersatz .m-meta{display:block}.pa-ersatz strong{font-weight:500;overflow-wrap:anywhere}' +
      '@media (hover:hover){.pa-ersatz:hover strong{text-decoration:underline;text-underline-offset:4px}}' +
      // Vormerkung
      '.pa-notify{margin:0 0 16px}' +
      '.pa-notify-row{display:flex;flex-wrap:wrap;gap:8px}' +
      '.pa-notify-row .m-feld{flex:1 1 180px;width:auto}' +
      '.pa-notify-msg{display:flex;gap:6px;margin:8px 0 0;font-size:14px}' +
      '.pa-notify-msg.ok{color:var(--m-ok)}.pa-notify-msg.err{color:var(--m-fehler)}' +
      '.pa-notify-hint{margin:8px 0 0;color:var(--m-text2);font-size:14px}';
    document.head.appendChild(s);
  }

  /** Sperrt einen Button hart: Klicks kommen gar nicht erst durch. */
  function disableButton(btn) {
    if (!btn) return;
    btn.setAttribute('disabled', 'disabled');
    btn.setAttribute('aria-disabled', 'true');
    // Capture-Phase: die Kauf-Handler von produkt-premium.js haengen am Button
    // selbst und wuerden sonst trotz disabled-Attribut noch feuern.
    btn.addEventListener('click', function (e) {
      e.preventDefault();
      e.stopPropagation();
    }, true);
  }

  /**
   * Das ähnlichste lieferbare Produkt: gleiche Kategorie, mindestens zwei gemeinsame Stichwörter (tags in products.json).
   * Mit nur einem gemeinsamen Wort wäre „ähnlich“ geraten, dann steht hier nichts.
   */
  function ersatz(p, prods) {
    var gleich = function (x) { return (x.tags || []).filter(function (t) { return (p.tags || []).indexOf(t) !== -1; }).length; };
    return prods.filter(function (x) {
      return x.inStock !== false && x.id !== p.id && x.category === p.category && gleich(x) >= 2;
    }).sort(function (a, b) { return gleich(b) - gleich(a) || Math.abs(a.price - p.price) - Math.abs(b.price - p.price); })[0];
  }

  function baueErsatz(x) {
    var a = document.createElement('a');
    a.className = 'pa-ersatz';
    a.href = '/produkte/' + x.slug + '.html';
    var img = document.createElement('img');
    img.className = 'm-foto';
    img.src = encodeURI('/' + x.image) + '?w=160';
    img.alt = '';
    var text = document.createElement('span');
    var zeile = document.createElement('span');
    zeile.className = 'm-meta';
    zeile.textContent = 'Ähnlich und lieferbar';
    var name = document.createElement('strong');
    name.textContent = x.name;
    text.append(zeile, name);
    var preis = document.createElement('span');
    preis.className = 'm-preis';
    preis.textContent = Number(x.price).toFixed(2).replace('.', ',') + ' €';
    a.append(img, text, preis);
    return a;
  }

  function markUnavailable(anderes) {
    injectStyles();

    var notice = document.createElement('div');
    notice.className = 'pa-notice';
    notice.setAttribute('role', 'status');
    notice.innerHTML =
      '<i class="bi bi-box-seam" aria-hidden="true"></i>' +
      '<span><strong>Zurzeit nicht lieferbar</strong>' +
      '<small>Der Artikel ist beim Lieferanten ausverkauft. Schau in ein paar Tagen wieder vorbei.</small></span>';

    var vormerkung = buildNotifyForm();

    var cartBtn = document.getElementById('cartBtn');
    if (cartBtn && cartBtn.parentElement) {
      cartBtn.parentElement.insertBefore(notice, cartBtn);
      if (anderes) cartBtn.parentElement.insertBefore(baueErsatz(anderes), cartBtn);
      cartBtn.parentElement.insertBefore(vormerkung, cartBtn);
    } else {
      var box = document.querySelector('.pp-buybox');
      if (box) { box.appendChild(notice); box.appendChild(vormerkung); }
    }

    // Ohne Lieferung kein Lieferzeitraum
    var lieferweg = document.querySelector('.pp-lieferweg');
    if (lieferweg) lieferweg.hidden = true;

    disableButton(cartBtn);
    // Die Kaufleiste am Handy hätte nichts mehr anzubieten
    var leiste = document.getElementById('pp-sticky');
    if (leiste) leiste.hidden = true;
  }

  /**
   * „Sag mir Bescheid, wenn es wieder da ist" — faengt genau die Kunden auf,
   * die schon kaufen wollten. Ohne das ist der Besuch verloren.
   */
  function buildNotifyForm() {
    var wrap = document.createElement('div');
    wrap.className = 'pa-notify';

    var label = document.createElement('label');
    label.className = 'm-label';
    label.setAttribute('for', 'pa-notify-mail');
    label.textContent = 'Sag mir Bescheid, wenn es wieder da ist';
    wrap.appendChild(label);

    var form = document.createElement('form');
    form.className = 'pa-notify-row';
    form.setAttribute('novalidate', '');

    var input = document.createElement('input');
    input.className = 'm-feld';
    input.type = 'email';
    input.id = 'pa-notify-mail';
    input.autocomplete = 'email';
    input.required = true;
    input.setAttribute('aria-describedby', 'pa-notify-msg');

    var btn = document.createElement('button');
    btn.className = 'm-knopf m-knopf-kauf';
    btn.type = 'submit';
    btn.textContent = 'Benachrichtigen';

    form.appendChild(input);
    form.appendChild(btn);
    wrap.appendChild(form);

    var msg = document.createElement('p');
    msg.className = 'pa-notify-msg';
    msg.id = 'pa-notify-msg';
    msg.setAttribute('role', 'status');
    msg.hidden = true;
    wrap.appendChild(msg);

    var hint = document.createElement('p');
    hint.className = 'pa-notify-hint';
    hint.textContent = 'Eine einzige E-Mail, sobald der Artikel wieder lieferbar ist. Keine Werbung.';
    wrap.appendChild(hint);

    function zeige(text, artOk) {
      msg.textContent = text;
      msg.className = 'pa-notify-msg ' + (artOk ? 'ok' : 'err');
      msg.hidden = false;
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var mail = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)) {
        input.setAttribute('aria-invalid', 'true');
        zeige('Bitte eine gültige E-Mail-Adresse eingeben.', false);
        input.focus();
        return;
      }
      input.removeAttribute('aria-invalid');
      btn.disabled = true;
      var vorher = btn.textContent;
      btn.textContent = 'Moment …';

      fetch('/api/stock-notify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: mail, productId: pid })
      })
        .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
        .then(function (res) {
          if (res.ok && res.d.ok) {
            form.hidden = true;
            hint.hidden = true;
            zeige('Eingetragen. Wir melden uns, sobald der Artikel wieder da ist.', true);
          } else {
            zeige(res.d.error || 'Das hat gerade nicht geklappt. Bitte später erneut versuchen.', false);
          }
        })
        .catch(function () {
          zeige('Verbindung fehlgeschlagen. Bitte später erneut versuchen.', false);
        })
        .finally(function () {
          btn.disabled = false;
          btn.textContent = vorher;
        });
    });

    return wrap;
  }

  function whenReady(cb) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () { setTimeout(cb, 0); });
    } else {
      setTimeout(cb, 0);
    }
  }

  // Punkt 60: das gemeinsame Versprechen der Seite (Inline-Skript bzw. app.js),
  // sonst wie bisher selbst holen. Der Bestand darin ist frisch: Das
  // Versprechen fragt mit cache:'no-cache' beim Server nach (ETag), und der
  // Server mischt den Lieferantenbestand bei jeder Antwort dazu.
  (window.__maiosProdukte || (window.maiosProdukte && window.maiosProdukte()) ||
    fetch('/products.json').then(function (r) { return r.json(); }))
    .then(function (prods) {
      var p = prods.find(function (x) { return Number(x.id) === pid; });
      // Nur bei ausdruecklichem false sperren. Fehlt das Feld, bleibt alles wie bisher.
      if (!p || p.inStock !== false) return;
      whenReady(function () { markUnavailable(ersatz(p, prods)); });
    })
    .catch(function () { /* im Zweifel nicht sperren — Server blockt ohnehin */ });
})();
