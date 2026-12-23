/**
 * seitenwechsel.js — beim Wechsel von einer Produktkarte zur Produktseite (und
 * zurück) wächst das Foto an seinen Platz.
 *
 * Den Übergang macht der Browser (@view-transition im Kopf der Seite). Hier
 * bekommt das angetippte Foto den Namen, den das große Foto der Produktseite
 * schon trägt (.main-product-image in produkt-premium.css). Browser ohne diese
 * Funktion wechseln die Seite wie immer.
 *
 * Steht im <head> aller Seiten mit Produktfotos, nicht bei den übrigen Skripten
 * am Seitenende: "pagereveal" kommt vor dem ersten Bild der neuen Seite, dort
 * wäre es längst vorbei. Deshalb klein halten, nichts hier darf die Seite aufhalten.
 */
(function () {
  'use strict';
  if (!('onpageswap' in window)) return;
  var NAME = 'produktfoto';
  var zuletzt = null;   // angetippter Produktlink

  function fotoZu(link) {
    var rahmen = link && (link.querySelector('img') ? link : link.closest('.m-karte, .m-schein, .d-dazu, .m-merk'));
    return rahmen && rahmen.querySelector('img');
  }

  function benenne(foto, uebergang) {
    // Ein Name darf je Seite nur einmal vorkommen, sonst fällt der Übergang aus
    var gross = document.querySelector('.main-product-image');
    if (gross) gross.style.viewTransitionName = 'none';
    foto.style.viewTransitionName = NAME;
    function weg() {
      foto.style.viewTransitionName = '';
      if (gross) gross.style.viewTransitionName = '';
    }
    uebergang.finished.then(weg, weg);
  }

  // Der Browser lässt Breite und Höhe wachsen und rechnet dafür jedes Bild neu, genau während die Produktseite ihre
  // Skripte startet: Das ruckelt. Dieselbe Bewegung nur mit transform läuft auf der Grafikkarte weiter.
  function fluessig() {
    var wurzel = document.documentElement;
    document.getAnimations().forEach(function (a) {
      var gruppe = a.effect && a.effect.pseudoElement;
      if (gruppe !== '::view-transition-group(' + NAME + ')') return;
      var von = a.effect.getKeyframes()[0];
      var jetzt = a.currentTime;
      a.currentTime = a.effect.getComputedTiming().endTime;
      var stil = getComputedStyle(wurzel, gruppe);
      var nach = stil.transform;
      var x = parseFloat(von.width) / parseFloat(stil.width);
      var y = parseFloat(von.height) / parseFloat(stil.height);
      if (x > 0 && y > 0) {
        a.effect.setKeyframes([
          { transform: von.transform + ' scale(' + x + ', ' + y + ')', easing: von.easing },
          { transform: nach }
        ]);
      }
      a.currentTime = jetzt;
    });
  }

  // Das große Foto schon beim Drücken holen, damit es da ist, wenn die Produktseite erscheint
  function vorladen(e) {
    var foto = fotoZu(e.target.closest && e.target.closest('a[href*="/produkte/"]'));
    if (!foto) return;
    // Entschlüsselt wie im HTML der Produktseite, sonst lädt der Browser dieselbe Datei zweimal ("%2C" und ",")
    try { new Image().src = decodeURIComponent(foto.src.split('?')[0]); } catch (err) { /* dann lädt es die Produktseite */ }
  }
  document.addEventListener('pointerdown', vorladen, { capture: true, passive: true });
  document.addEventListener('click', function (e) {
    zuletzt = e.target.closest && e.target.closest('a[href*="/produkte/"]');
  }, true);

  window.addEventListener('pageswap', function (e) {
    var ziel = e.activation && e.activation.entry && e.activation.entry.url;
    if (!e.viewTransition || !zuletzt || zuletzt.href !== ziel) return;
    var foto = fotoZu(zuletzt);
    if (foto) benenne(foto, e.viewTransition);
  });
  window.addEventListener('pagereveal', function (e) {
    if (!e.viewTransition) return;
    // Zurück aus dem Zwischenspeicher: Die Seite steht noch, wie man sie verlassen hat
    var von = window.navigation && navigation.activation && navigation.activation.from;
    var foto = zuletzt && von && von.url === zuletzt.href && fotoZu(zuletzt);
    if (foto) benenne(foto, e.viewTransition);
    e.viewTransition.ready.then(fluessig).catch(function () { /* abgebrochen heißt nur: ohne Bewegung */ });
  });
})();
