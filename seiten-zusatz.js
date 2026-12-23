/**
 * seiten-zusatz.js — Brotkrumen (sichtbar + Strukturdaten), Kontakt-Knopf,
 * die Warenkorb-Zahl im Kopf, „Nach oben“ und das Einblenden beim Scrollen
 *
 * Wird von allen Kundenseiten außer dem Warenkorb eingebunden.
 *  1. Brotkrumen „Start › Seitenname" unter der Kopfleiste, dazu ein
 *     BreadcrumbList-Block für Google. Der Seitenname kommt aus dem <title>
 *     bzw. der Überschrift der Seite — nichts ist eingetippt.
 *  2. Ein dauerhaft sichtbarer Knopf „Fragen? Schreib uns" zur Kontaktseite.
 *     Er verspricht bewusst KEINEN Live-Support rund um die Uhr, sondern nur,
 *     was stimmt: Das Formular ist jederzeit erreichbar, die Antwort kommt in
 *     der Regel innerhalb von 24 Stunden (steht so auch auf der Kontaktseite).
 *  3. Die Zahl am Warenkorb im Kopf ([data-korb-zahl]), gerechnet wie auf der
 *     Startseite: Summe der Mengen aus localStorage 'cart'.
 *  4. „Nach oben“: erscheint, sobald man eine Bildschirmhöhe gescrollt hat.
 *  5. Einblenden: Produktkarten und Abschnitte, die noch unter dem Bildschirm
 *     liegen, kommen beim Scrollen einmal sanft herein. Versteckt wird nur per
 *     Skript und nur, was der Besucher noch nicht sieht — ohne JavaScript oder
 *     mit „Bewegung reduzieren“ steht alles sofort da.
 *  6. Foto wächst mit: Beim Wechsel von einer Produktkarte zur Produktseite (und
 *     zurück) gleitet das Foto an seinen Platz. Den Übergang macht der Browser
 *     (@view-transition in marke.css); hier bekommt nur das angetippte Foto den
 *     Namen, den das große Foto auf der Produktseite schon trägt. Browser ohne
 *     diese Funktion wechseln die Seite wie immer.
 *
 * Das Aussehen steht in marke.css (#maios-brotkrumen, #maios-kontakt-knopf,
 * #maios-nach-oben, .m-wartet, .m-kommt).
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

  function ruhig() { return matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function nachOben() {
    var b = document.createElement('button');
    b.id = 'maios-nach-oben';
    b.type = 'button';
    b.setAttribute('aria-label', 'Nach oben');
    b.title = 'Nach oben';
    if (document.getElementById('pp-sticky')) b.className = 'm-ueber-leiste';
    b.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: ruhig() ? 'auto' : 'smooth' });
      // Der Knopf verschwindet gleich: Tastaturfokus oben weiterführen
      var oben = document.querySelector('.m-kopf a');
      if (oben) oben.focus({ preventScroll: true });
    });
    document.body.appendChild(b);

    function zeigen() { b.classList.toggle('m-da', window.pageYOffset > window.innerHeight); }
    window.addEventListener('scroll', zeigen, { passive: true });
    zeigen();

    // Am Handy steht am Seitenende der Kontaktknopf an derselben Stelle: darüber rücken
    var fuss = document.querySelector('.m-fuss');
    if (fuss && 'IntersectionObserver' in window) {
      new IntersectionObserver(function (e) {
        b.classList.toggle('m-am-ende', e[e.length - 1].isIntersecting);
      }).observe(fuss);
    }
  }

  function einblenden() {
    var haupt = document.querySelector('main');
    if (!haupt || ruhig() || !('IntersectionObserver' in window)) return;
    var bekannt = new WeakSet();

    // Nach oben offen: Was übersprungen wurde (Sprungmarke, Ende-Taste), gilt als gesehen
    var waechter = new IntersectionObserver(function (eintraege) {
      var reihe = 0;
      eintraege.forEach(function (e) {
        var el = e.target;
        if (!e.isIntersecting) {
          if (e.boundingClientRect.top >= window.innerHeight) el.classList.add('m-wartet');
          return;
        }
        waechter.unobserve(el);
        if (!el.classList.contains('m-wartet')) return;   // stand schon im Bild
        el.style.animationDelay = Math.min(reihe++, 3) * 60 + 'ms';
        el.classList.add('m-kommt');
        el.classList.remove('m-wartet');
      });
    }, { rootMargin: '100000px 0px -6% 0px' });

    haupt.addEventListener('animationend', function (e) {
      if (e.animationName !== 'm-kommt') return;
      e.target.classList.remove('m-kommt');
      e.target.style.animationDelay = '';
    });

    function suchen() {
      haupt.querySelectorAll('.m-karte, .m-abschnitt > *').forEach(function (el) {
        if (bekannt.has(el)) return;
        // Kartenraster nicht als Ganzes, sondern Karte für Karte; leere Raster füllen sich noch
        if (!el.classList.contains('m-karte') && (!el.childElementCount || el.querySelector('.m-karte'))) return;
        bekannt.add(el);
        waechter.observe(el);
      });
    }
    suchen();
    // Karten kommen auf vielen Seiten erst nach dem Laden der Produktliste
    new MutationObserver(suchen).observe(haupt, { childList: true, subtree: true });
  }

  function fotoWaechstMit() {
    if (!('onpageswap' in window)) return;
    var name = 'produktfoto';
    var zuletzt = null;   // angetippter Produktlink

    function fotoZu(link) {
      var rahmen = link && (link.querySelector('img') ? link : link.closest('.m-karte, .m-schein, .d-dazu, .m-merk'));
      return rahmen && rahmen.querySelector('img');
    }
    function benenne(foto, uebergang) {
      // Ein Name darf je Seite nur einmal vorkommen, sonst fällt der Übergang aus
      var gross = document.querySelector('.main-product-image');
      if (gross) gross.style.viewTransitionName = 'none';
      foto.style.viewTransitionName = name;
      function weg() {
        foto.style.viewTransitionName = '';
        if (gross) gross.style.viewTransitionName = '';
      }
      uebergang.finished.then(weg, weg);
      uebergang.ready.catch(function () {});   // abgebrochen heißt nur: ohne Bewegung
    }
    document.addEventListener('click', function (e) {
      zuletzt = e.target.closest && e.target.closest('a[href*="/produkte/"]');
      // Das große Foto schon anfordern, damit es beim Aufbau der Produktseite da ist
      var foto = fotoZu(zuletzt);
      if (foto) new Image().src = foto.src.split('?')[0];
    }, true);
    window.addEventListener('pageswap', function (e) {
      var ziel = e.activation && e.activation.entry && e.activation.entry.url;
      if (!e.viewTransition || !zuletzt || zuletzt.href !== ziel) return;
      var foto = fotoZu(zuletzt);
      if (foto) benenne(foto, e.viewTransition);
    });
    // Zurück aus dem Zwischenspeicher: Die Seite steht noch, wie man sie verlassen hat
    window.addEventListener('pagereveal', function (e) {
      var von = window.navigation && navigation.activation && navigation.activation.from;
      if (!e.viewTransition || !zuletzt || !von || von.url !== zuletzt.href) return;
      var foto = fotoZu(zuletzt);
      if (foto) benenne(foto, e.viewTransition);
    });
  }

  function los() { brotkrumen(); kontaktKnopf(); korbZahl(); nachOben(); einblenden(); fotoWaechstMit(); }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', los);
  } else {
    los();
  }
})();
