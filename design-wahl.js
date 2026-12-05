/**
 * design-wahl.js — Testansicht für die drei Design-Richtungen (Rebrand 12/2026)
 *
 * Wählt das Stylesheet, bevor die Seite zum ersten Mal gezeichnet wird:
 *   ?design=mischung | galerie | pinnwand
 * Mischung: Schaufenster und Feed als geteilte Seite. Galerie: nach Apple.
 * Pinnwand: nach Pinterest. Die Wahl gilt für diesen Tab (sessionStorage).
 * So lassen sich die Designs in mehreren Tabs nebeneinander vergleichen.
 * Ohne Wahl gilt Mischung.
 *
 * Warum document.write: Ein so geschriebenes <link> hält das Zeichnen an wie
 * ein <link> im HTML. Die Seite blitzt also nicht kurz im falschen Design auf.
 * Die Dateinamen stehen ausgeschrieben da, weil static-guard.js nur Dateien
 * freigibt, deren Namen es in einer Seite oder einem eingebundenen Skript findet.
 *
 * Die Umschalt-Leiste erscheint nur lokal oder nachdem ?design= benutzt wurde.
 */
(function () {
  'use strict';

  var DESIGNS = [
    { key: 'mischung', name: 'Mischung', datei: 'design-mischung.css', farbe: '#0c0d10' },
    { key: 'galerie', name: 'Galerie (nach Apple)', datei: 'design-galerie.css', farbe: '#f5f5f7' },
    { key: 'pinnwand', name: 'Pinnwand (nach Pinterest)', datei: 'design-pinnwand.css', farbe: '#ffffff' }
  ];
  var SPEICHER = 'maios-design';

  function finde(key) {
    for (var i = 0; i < DESIGNS.length; i++) if (DESIGNS[i].key === key) return DESIGNS[i];
    return null;
  }

  var ausAdresse = null;
  var gemerkt = null;
  try { ausAdresse = finde(new URLSearchParams(location.search).get('design')); } catch (e) { /* alter Browser */ }
  try { gemerkt = finde(sessionStorage.getItem(SPEICHER)); } catch (e) { /* Speicher gesperrt */ }
  var wahl = ausAdresse || gemerkt || DESIGNS[0];
  if (ausAdresse) {
    try { sessionStorage.setItem(SPEICHER, wahl.key); } catch (e) { /* Speicher gesperrt */ }
  }

  document.documentElement.setAttribute('data-design', wahl.key);
  document.write('<link rel="stylesheet" href="/' + wahl.datei + '">');
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', wahl.farbe);

  var lokal = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  if (!lokal && !ausAdresse && !gemerkt) return;

  function leiste() {
    var nav = document.createElement('nav');
    nav.className = 'design-wahl';
    nav.setAttribute('aria-label', 'Design wählen (Testansicht)');
    var auf = document.createElement('details');
    var titel = document.createElement('summary');
    // Im Knopf nur der Name, die Herkunft steht in der Liste. Mit „(nach Pinterest)“ war er 269 px breit und lag
    // bei 1920 px über der ersten Kategorie-Kachel.
    titel.textContent = 'Design: ' + wahl.name.split(' (')[0];
    auf.appendChild(titel);
    var liste = document.createElement('ul');
    DESIGNS.forEach(function (d) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = location.pathname + '?design=' + d.key;
      a.textContent = d.name;
      if (d.key === wahl.key) a.setAttribute('aria-current', 'true');
      li.appendChild(a);
      liste.appendChild(li);
    });
    auf.appendChild(liste);
    nav.appendChild(auf);
    document.body.appendChild(nav);

    // Am Handy steht dieselbe Auswahl im Menü, die schwebende Leiste ist dort ausgeblendet.
    // Ein div mit Rolle statt <nav>, damit die Menü-Regeln der Designs (.mobile-menu nav a) nicht greifen.
    var menue = document.querySelector('#mobileWrap .mobile-menu');
    if (menue) {
      var imMenue = document.createElement('div');
      imMenue.className = 'design-wahl-menue';
      imMenue.setAttribute('role', 'navigation');
      imMenue.setAttribute('aria-label', 'Design wählen (Testansicht)');
      var hinweis = document.createElement('p');
      hinweis.textContent = 'Design (Testansicht)';
      imMenue.appendChild(hinweis);
      imMenue.appendChild(liste.cloneNode(true));
      menue.insertBefore(imMenue, menue.querySelector('.foot'));
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', leiste);
  else leiste();
})();
