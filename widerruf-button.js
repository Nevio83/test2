/**
 * widerruf-button.js — EU-Widerrufsbutton
 *
 * Fügt auf jeder Seite einen gut sichtbaren, prominenten Button
 * „Vertrag widerrufen" in den Footer ein (absoluter Pfad → funktioniert aus
 * jeder Verzeichnistiefe). Erfüllt die EU-Vorgabe eines dauerhaft erreichbaren,
 * deutlich hervorgehobenen Widerruf-Zugangs.
 */
(function () {
  'use strict';

  // Nicht auf der Widerruf-Seite selbst oder im Admin-Bereich anzeigen
  var p = location.pathname;
  if (p.indexOf('widerruf.html') !== -1 || p.indexOf('a29715347575') !== -1) return;

  function build() {
    if (document.getElementById('eu-widerruf-link')) return;

    var a = document.createElement('a');
    a.id = 'eu-widerruf-link';
    a.href = '/infos/widerruf.html';
    a.setAttribute('aria-label', 'Vertrag widerrufen (gesetzliches Widerrufsrecht)');
    var symbol = document.createElement('i');
    symbol.className = 'bi bi-arrow-counterclockwise';
    symbol.setAttribute('aria-hidden', 'true');
    a.appendChild(symbol);
    a.appendChild(document.createTextNode('Vertrag widerrufen'));

    // Das Aussehen steht in marke.css (#eu-widerruf-link).
    var footer = document.querySelector('footer');
    if (footer) {
      var zeile = document.createElement('div');
      zeile.className = 'm-widerruf-zeile';
      zeile.appendChild(a);
      footer.appendChild(zeile);
    } else {
      // Seiten ohne Footer: fester Knopf unten links
      a.className = 'm-widerruf-fest';
      document.body.appendChild(a);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', build);
  } else {
    build();
  }
})();
