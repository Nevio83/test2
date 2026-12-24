/**
 * suche.js — Produktsuche für alle Kundenseiten
 *
 *  1. finde(produkte, eingabe): die eine Suchregel des Shops. Benutzt von der Startseite (home.js), der 404-Seite und
 *     dem Suchfeld im Kopf. Liest Name, Stichwörter, Kategorie, Beschreibung und Merkmale aus products.json.
 *     Früher zählten nur Name und Kategorie: „putzen“ oder „camping“ fanden nichts, obwohl es passende Produkte gibt.
 *  2. Das Suchfeld im Kopf der Unterseiten. Die Startseite und die 404-Seite haben ein eigenes.
 *
 * Aussehen: marke.css (.suche, .suche-liste, .search-hit).
 */
(function () {
  'use strict';

  var FUELLWOERTER = ['fur', 'furs', 'mit', 'und', 'oder', 'der', 'die', 'das', 'den', 'dem', 'ein', 'eine', 'einen', 'zum', 'zur', 'im', 'in', 'am', 'ohne', 'von'];

  // Umlaute und ihre Umschreibung gleich behandeln: „Föhn“, „foehn“ und „fohn“ finden dasselbe.
  function norm(s) {
    return String(s == null ? '' : s).toLowerCase()
      .replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/([aou])e/g, '$1');
  }
  // „Fön“ schreibt fast jeder ohne h, gemeint ist der Haartrockner und nicht das „Mikrofon“
  function woerter(s) { return norm(s).split(/[^a-z0-9]+/).filter(Boolean).map(function (w) { return w === 'fon' ? 'fohn' : w; }); }

  // Endungen für Mehrzahl und Beugung: „Lampen“ → „lamp“, „Rasierers“ → „rasierer“
  function stamm(w) {
    var s = w.replace(/(en|er|es|e|n|s)$/, '');
    return s.length >= 4 ? s : w;
  }

  function felder(p) {
    return {
      kern: woerter(p.name).concat(woerter((p.tags || []).join(' '))),
      name: woerter(p.name),
      kategorie: woerter(p.category),
      text: woerter([p.description].concat(p.features || []).join(' '))
    };
  }

  function beginnt(liste, w) { return liste.some(function (x) { return x.indexOf(w) === 0; }); }
  function enthaelt(liste, w) { return liste.some(function (x) { return x.indexOf(w) !== -1; }); }

  // Was Kunden sagen und wie es bei uns heißt. Zählt nur, wenn das Wort selbst nichts findet. Rechts steht immer ein Wort
  // aus products.json; welche Suchen leer ausgehen, zeigt markt-insights.html unter „Suchen ohne Treffer“.
  var ANDERS = {
    elektronik: 'technik', elektrogerate: 'technik', smartphone: 'handy', telefon: 'handy',
    computer: 'laptop', notebook: 'laptop', arbeitszimmer: 'schreibtisch', dekoration: 'deko', schlafzimmer: 'nachttisch',
    kosmetik: 'beauty', schonheit: 'beauty', outdoor: 'camping', zelten: 'camping', wandern: 'camping',
    klimaanlage: 'luftkuhler', staubsauger: 'polsterreiniger', ordnung: 'aufbewahrung', haustier: 'katzen', kater: 'katzen',
    klima: 'luftkuhler', klimagerat: 'luftkuhler', handstaubsauger: 'polsterreiniger', autowasche: 'hochdruckreiniger', zelt: 'camping',
    kaffeemaschine: 'kaffeepresse', espresso: 'kaffeepresse', ruhrgerat: 'mixer', hobel: 'gemuseschneider', zerkleinerer: 'gemuseschneider',
    brotdose: 'lunchbox', einschweissen: 'folienschweissgerat', zahnseide: 'munddusche', epilierer: 'haarentfernung', enthaarung: 'haarentfernung',
    haarschneidemaschine: 'haarschneider', entspannung: 'massage', abnehmen: 'korperfettwaage', tv: 'fernseher', kino: 'beamer', heimkino: 'beamer',
    boxen: 'lautsprecher', speaker: 'lautsprecher', funkmikrofon: 'mikrofon', handyhalterung: 'handyhalter', smartwatch: 'watch', uhren: 'uhr',
    leselampe: 'tischlampe', klemmbausteine: 'bausteine', bildschirmerhohung: 'monitorstander', monitorhalterung: 'monitorstander',
    kirmes: 'zuckerwatte', kindergeburtstag: 'geburtstag'
  };

  // Punkte für ein Suchwort, 0 = kommt nicht vor
  function punkte(f, w) {
    if (beginnt(f.name, w)) return 10;
    if (beginnt(f.kern, w)) return 8;
    if (w.length >= 3 && enthaelt(f.kern, w)) return 6;
    if (beginnt(f.kategorie, w)) return 4;
    // Im Fließtext nur das ganze Wort, sonst fände „auto“ jedes Gerät, das sich „automatisch“ abschaltet
    if (f.text.indexOf(w) !== -1) return 2;
    var s = stamm(w);
    if (s !== w && enthaelt(f.kern, s)) return 1;
    // Im Fließtext zählt auch die Mehrzahl: „Katze“ findet „für Katzen“, „Bohrer“ aber nicht „ohne Bohren“
    return f.text.some(function (x) {
      return x.length >= 4 && Math.abs(x.length - w.length) <= 2 && (x.indexOf(w) === 0 || w.indexOf(x) === 0);
    }) ? 1 : 0;
  }
  function punkteAnders(f, w) {
    return punkte(f, w) || (Object.prototype.hasOwnProperty.call(ANDERS, w) ? punkte(f, ANDERS[w]) : 0);
  }

  // Tippfehler: Zahl der Änderungen zwischen zwei Wörtern, vertauschte Nachbarn zählen einmal
  function abstand(a, b) {
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) {
      for (j = 1; j <= b.length; j++) {
        d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
    return d[a.length][b.length];
  }
  function punkteUngenau(f, w) {
    var genau = punkte(f, w);
    if (genau || w.length < 5) return genau;
    var erlaubt = w.length >= 8 ? 2 : 1;
    return f.kern.some(function (x) {
      // auch gegen den Wortanfang, damit „massge“ schon „massagepistole“ trifft
      return [x, x.slice(0, w.length), x.slice(0, w.length + 1)].some(function (y) {
        return Math.abs(y.length - w.length) <= erlaubt && abstand(w, y) <= erlaubt;
      });
    }) ? 1 : 0;
  }

  /** Alle Treffer, beste zuerst. Jedes Suchwort muss passen; Tippfehler zählen nur, wenn es sonst nichts gibt. */
  function finde(produkte, eingabe) {
    var alle = woerter(eingabe);
    var gesucht = alle.filter(function (w) { return FUELLWOERTER.indexOf(w) === -1; });
    if (!gesucht.length) gesucht = alle;
    if (!gesucht.length) return [];
    var liste = produkte.map(function (p) { return { p: p, f: felder(p) }; });

    function lauf(zaehle) {
      return liste.map(function (e, i) {
        var summe = 0;
        for (var k = 0; k < gesucht.length; k++) {
          var n = zaehle(e.f, gesucht[k]);
          if (!n) return null;
          summe += n;
        }
        return { p: e.p, n: summe, i: i };
      }).filter(Boolean).sort(function (a, b) {
        return (a.p.inStock === false ? 1 : 0) - (b.p.inStock === false ? 1 : 0) || b.n - a.n || a.i - b.i;
      }).map(function (t) { return t.p; });
    }
    var treffer = lauf(punkte);
    if (!treffer.length) treffer = lauf(punkteAnders);
    return treffer.length ? treffer : lauf(punkteUngenau);
  }

  // ── Such-Auswertung (anonym, nur nach Entscheidung im Cookie-Banner) ──
  var merkTimer = null;
  function merke(begriff, anzahl) {
    begriff = (begriff || '').trim();
    clearTimeout(merkTimer);
    if (begriff.length < 2) return;
    merkTimer = setTimeout(function () { sende(begriff, anzahl); }, 1200);
  }
  function sende(begriff, anzahl) {
    try {
      var level = null;
      if (window.MaiosConsent && typeof window.MaiosConsent.level === 'function') level = window.MaiosConsent.level();
      if (!level) level = localStorage.getItem('maios_cookie_consent');
      if (level !== 'all' && level !== 'essential') return;
      var sid = level === 'all' ? localStorage.getItem('maios_vid') : sessionStorage.getItem('maios_sid');
      fetch('/api/track/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        keepalive: true,
        body: JSON.stringify({ term: begriff.slice(0, 120), results_count: anzahl, consent_level: level, session_id: sid })
      }).catch(function () { /* Auswertung stört nie */ });
    } catch (e) { /* Auswertung stört nie */ }
  }

  // Feld noch leer: Regale und Abkürzungen statt nichts. Am Handy ist das auf Unterseiten zugleich das Menü.
  var STOEBERN = '<div class="suche-stoebern"><p class="m-meta">Oder stöbern</p><div class="m-chips">' +
    [['Haushalt & Küche', 'Haushalt und Küche'], ['Körperpflege & Wellness', 'Körperpflege/Wellness'], ['Technik & Gadgets', 'Technik/Gadgets'], ['Beleuchtung', 'Beleuchtung']]
      .map(function (r) { return '<a class="m-chip" href="/?category=' + encodeURIComponent(r[1]) + '#sortiment">' + r[0].replace('&', '&amp;') + '</a>'; }).join('') +
    '<a class="m-chip" href="/infos/anlaesse.html">Nach Anlass</a><a class="m-chip" href="/infos/geschenkefinder.html">Geschenkefinder</a></div></div>';

  if (typeof module !== 'undefined' && module.exports) { module.exports = { finde: finde, ANDERS: ANDERS, STOEBERN: STOEBERN }; return; }
  window.MaiosSuche = { finde: finde, merke: merke, STOEBERN: STOEBERN };

  // ── Suchfeld im Kopf der Unterseiten ──────────────────────
  var MAX = 8;

  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function preis(n) { return (Number(n) || 0).toFixed(2).replace('.', ',') + ' €'; }

  // Erst beim Benutzen laden; Produktseiten und Warenkorb haben die Liste schon (gemeinsames Versprechen)
  function holeProdukte() {
    if (window.maiosProdukte) return window.maiosProdukte();
    if (!window.__maiosProdukte) {
      window.__maiosProdukte = fetch('/products.json', { cache: 'no-cache' })
        .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
        .catch(function (e) { window.__maiosProdukte = null; throw e; });
    }
    return window.__maiosProdukte;
  }

  function trefferHTML(p) {
    return '<a class="search-hit" href="/produkte/' + esc(p.slug) + '.html">' +
      '<span class="thumb"><img class="m-foto" src="' + esc(encodeURI('/' + p.image)) + '?w=160" alt="" loading="lazy"></span>' +
      '<span><span class="name">' + esc(p.name) + '</span><span class="m-meta">' +
      (p.inStock === false ? 'Zurzeit nicht lieferbar' : esc(String(p.category).replace(/ und |\//, ' & '))) + '</span></span>' +
      '<span class="m-preis">' + preis(p.price) + '</span></a>';
  }

  function baue() {
    var kopf = document.querySelector('.m-kopf');
    var knoepfe = kopf && kopf.querySelector('.m-kopf-knoepfe');
    // Startseite (.suche) und 404-Seite (#searchForm) bringen ihr eigenes Feld mit
    if (!knoepfe || kopf.querySelector('.suche') || document.getElementById('searchForm')) return;

    var box = document.createElement('div');
    box.className = 'suche';
    box.id = 'kopfSuche';
    box.setAttribute('role', 'search');
    box.innerHTML = '<i class="bi bi-search" aria-hidden="true"></i>' +
      '<input class="m-feld" id="kopfSucheFeld" type="text" enterkeyhint="search" placeholder="Produkte suchen" aria-label="Produkte suchen" autocomplete="off">' +
      '<button class="m-symbol suche-leeren" type="button" aria-label="Suche leeren" hidden><i class="bi bi-x-lg" aria-hidden="true"></i></button>' +
      '<div class="suche-liste" hidden></div>' +
      '<span class="m-nur-vorlesen" role="status"></span>';
    kopf.insertBefore(box, knoepfe);

    var lupe = document.createElement('button');
    lupe.className = 'm-symbol kopf-lupe';
    lupe.type = 'button';
    lupe.setAttribute('aria-label', 'Produkte suchen');
    lupe.setAttribute('aria-expanded', 'false');
    lupe.setAttribute('aria-controls', 'kopfSuche');
    lupe.innerHTML = '<i class="bi bi-search" aria-hidden="true"></i>';
    knoepfe.insertBefore(lupe, knoepfe.firstChild);

    var feld = box.querySelector('input');
    var liste = box.querySelector('.suche-liste');
    var leeren = box.querySelector('.suche-leeren');
    var status = box.querySelector('[role="status"]');

    function auf(offen) {
      box.classList.toggle('offen', offen);
      lupe.setAttribute('aria-expanded', String(offen));
      if (!offen) liste.hidden = true;
    }
    // Alle Treffer stehen auf der Startseite im Sortiment (home.js liest ?suche=…)
    function alleAdresse(q) { return '/?suche=' + encodeURIComponent(q) + '#sortiment'; }
    function zeige() {
      var q = feld.value.trim();
      leeren.hidden = !q;
      if (!q) { liste.hidden = true; liste.innerHTML = ''; status.textContent = ''; merke('', 0); return; }
      holeProdukte().then(function (alle) {
        if (feld.value.trim() !== q) return;   // inzwischen weitergetippt
        var treffer = finde(alle.filter(function (p) { return String(p.sku || '').indexOf('ALI') !== 0; }), q);
        liste.innerHTML = treffer.length
          ? treffer.slice(0, MAX).map(trefferHTML).join('') + (treffer.length > MAX
            ? '<a class="search-alle" href="' + esc(alleAdresse(q)) + '">Alle ' + treffer.length + ' Treffer ansehen</a>' : '')
          : '<div class="search-empty">Keine Treffer. Versuch einen anderen Begriff oder <a href="/index.html#sortiment">sieh dir das Sortiment an</a>.</div>';
        status.textContent = treffer.length === 1 ? '1 Treffer' : treffer.length ? treffer.length + ' Treffer' : 'Keine Treffer';
        liste.hidden = false;
        merke(q, treffer.length);
      }).catch(function () {
        liste.innerHTML = '<div class="search-empty">Die Suche geht gerade nicht. Bitte versuch es gleich noch einmal.</div>';
        liste.hidden = false;
      });
    }

    // Nur auf Antippen: Wer mit Tab durch den Kopf geht, soll nicht sechs Ziele mehr überspringen müssen
    function stoebern() {
      if (feld.value.trim()) return;
      liste.innerHTML = STOEBERN;
      liste.hidden = false;
    }

    lupe.addEventListener('click', function () {
      var offen = !box.classList.contains('offen');
      auf(offen);
      if (offen) { feld.focus(); stoebern(); }
    });
    feld.addEventListener('click', stoebern);
    feld.addEventListener('input', zeige);
    feld.addEventListener('focus', function () { if (feld.value.trim() && liste.innerHTML) liste.hidden = false; });
    feld.addEventListener('keydown', function (e) {
      var q = feld.value.trim();
      if (e.key !== 'Enter' || e.isComposing || !q) return;
      // Ein einziger Treffer: gleich zum Produkt. Sonst entscheidet der Kunde in der Ergebnisliste.
      var hits = liste.hidden ? [] : liste.querySelectorAll('.search-hit');
      location.href = hits.length === 1 ? hits[0].href : alleAdresse(q);
    });
    leeren.addEventListener('click', function () { feld.value = ''; zeige(); feld.focus(); stoebern(); });
    box.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      var warOffen = box.classList.contains('offen');
      auf(false);
      if (warOffen) lupe.focus(); else feld.focus();
      liste.hidden = true;
    });
    box.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !box.contains(e.relatedTarget) && e.relatedTarget !== lupe) auf(false);
    });
    document.addEventListener('click', function (e) {
      if (!box.contains(e.target) && !lupe.contains(e.target)) auf(false);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', baue);
  else baue();
})();
