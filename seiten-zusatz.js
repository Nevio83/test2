/**
 * seiten-zusatz.js — Brotkrumen (sichtbar + Strukturdaten), Kontakt-Knopf und
 * die Warenkorb-Zahl im Kopf
 *
 * Wird von allen Kundenseiten außer Kasse und 404 eingebunden.
 *  1. Brotkrumen „Start › Seitenname" unter der Kopfleiste, dazu ein
 *     BreadcrumbList-Block für Google. Der Seitenname kommt aus dem <title>
 *     bzw. der Überschrift der Seite — nichts ist eingetippt.
 *  2. Ein dauerhaft sichtbarer Knopf „Fragen? Schreib uns" zur Kontaktseite.
 *     Er verspricht bewusst KEINEN Live-Support rund um die Uhr, sondern nur,
 *     was stimmt: Das Formular ist jederzeit erreichbar, die Antwort kommt in
 *     der Regel innerhalb von 24 Stunden (steht so auch auf der Kontaktseite).
 *  3. Die Zahl am Warenkorb im Kopf ([data-korb-zahl]), gerechnet wie auf der
 *     Startseite: Summe der Mengen aus localStorage 'cart'.
 *
 * Das Aussehen steht in marke.css (#maios-brotkrumen, #maios-kontakt-knopf).
 */
(function () {
  'use strict';

  var pfad = location.pathname;
  if (pfad.indexOf('a29715347575') !== -1) return;          // Admin
  var istStart = pfad === '/' || /\/index\.html$/.test(pfad);

  function seitenname() {
    var t = (document.title || '').split(/\s[—–|-]\s/)[0].trim();
    if (!t) {
      var h = document.querySelector('h1');
      t = h ? h.textContent.trim() : '';
    }
    return t;
  }

  // Produktseiten haben schon eine eigene Pfadzeile (.pp-breadcrumb, mit
  // Kategorie). Dort nur die Strukturdaten aus ihr ableiten, nicht doppelt anzeigen.
  function strukturdatenAusVorhandener(nav) {
    var punkte = [];
    nav.querySelectorAll('a, .pp-bc-current').forEach(function (el) {
      var name = el.textContent.trim();
      if (!name) return;
      var href = el.getAttribute('href');
      var eintrag = { '@type': 'ListItem', position: punkte.length + 1, name: name };
      eintrag.item = location.origin + (href && el.tagName === 'A' ? href : pfad);
      punkte.push(eintrag);
    });
    if (!punkte.length) return;
    var ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: punkte
    });
    document.head.appendChild(ld);
  }

  function brotkrumen() {
    if (istStart || document.getElementById('maios-brotkrumen')) return;
    var vorhanden = document.querySelector('.pp-breadcrumb');
    if (vorhanden) { strukturdatenAusVorhandener(vorhanden); return; }
    var name = seitenname();
    if (!name) return;

    var nav = document.createElement('nav');
    nav.id = 'maios-brotkrumen';
    nav.setAttribute('aria-label', 'Brotkrumen');

    var start = document.createElement('a');
    start.href = '/';
    start.textContent = 'Start';

    var trenner = document.createElement('span');
    trenner.textContent = ' › ';
    trenner.setAttribute('aria-hidden', 'true');

    var aktuell = document.createElement('span');
    aktuell.textContent = name;
    aktuell.setAttribute('aria-current', 'page');

    nav.appendChild(start);
    nav.appendChild(trenner);
    nav.appendChild(aktuell);

    // Produktseiten: unter der Kopfleiste; Infoseiten: vor der Überschrift
    var ziel = document.querySelector('.pp-nav');
    if (ziel && ziel.parentNode) {
      ziel.parentNode.insertBefore(nav, ziel.nextSibling);
    } else {
      var haupt = document.querySelector('main') || document.querySelector('.container') || document.body;
      haupt.insertBefore(nav, haupt.firstChild);
    }

    var ld = document.createElement('script');
    ld.type = 'application/ld+json';
    ld.textContent = JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Start', item: location.origin + '/' },
        { '@type': 'ListItem', position: 2, name: name, item: location.origin + pfad }
      ]
    });
    document.head.appendChild(ld);
  }

  function kontaktKnopf() {
    if (pfad.indexOf('/infos/kontakt.html') !== -1) return;  // dort ist das Formular selbst
    if (document.getElementById('maios-kontakt-knopf')) return;

    var a = document.createElement('a');
    a.id = 'maios-kontakt-knopf';
    a.href = '/infos/kontakt.html';
    a.textContent = 'Fragen? Schreib uns';
    a.title = 'Kontaktformular – Antwort in der Regel innerhalb von 24 Stunden';
    a.setAttribute('aria-label', 'Fragen? Zum Kontaktformular – Antwort in der Regel innerhalb von 24 Stunden');
    // Produktseiten haben unten eine Kaufleiste (#pp-sticky, blendet sich beim
    // Scrollen ein) — der Knopf sitzt dann darüber.
    if (document.getElementById('pp-sticky')) a.className = 'm-ueber-leiste';
    document.body.appendChild(a);
  }

  function korbZahl() {
    var ziel = document.querySelector('[data-korb-zahl]');
    if (!ziel) return;
    var n = 0;
    try {
      JSON.parse(localStorage.getItem('cart') || '[]').forEach(function (i) { n += Number(i.quantity) || 1; });
    } catch (e) { /* leerer oder kaputter Warenkorb: keine Zahl */ }
    ziel.textContent = n;
    ziel.hidden = n === 0;
  }

  function los() { brotkrumen(); kontaktKnopf(); korbZahl(); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', los);
  } else {
    los();
  }
})();
