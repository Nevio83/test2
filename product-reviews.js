/**
 * product-reviews.js — Produktbewertungen (Sterne + Text)
 *
 * Framework-frei, selbst-ladende CSS. Wird auf allen Produktseiten eingebunden
 * und liest die Produkt-ID aus <body data-product-id="NN">. Zeigt Aggregat
 * (Durchschnitt + Anzahl), die letzten Bewertungen und ein Formular zum Abgeben.
 *
 * Backend: GET /api/reviews/:productId  ·  POST /api/reviews
 * Faellt ohne Bewertungen/DB sauber auf einen leeren Zustand zurueck.
 */
(function () {
  'use strict';

  var productId = (document.body && document.body.dataset && document.body.dataset.productId) || '';
  productId = String(productId).replace(/[^0-9]/g, '');
  if (!productId) return; // keine Produktseite -> nichts tun

  // ── Selbst-ladende Styles (Werte aus marke.css) ──
  var css = ''
    + '.pr-agg{display:flex;align-items:center;gap:12px}'
    + '.pr-avg{font-size:34px;font-weight:500;line-height:1;font-variant-numeric:tabular-nums}'
    + '.pr-agg-meta{color:var(--m-text2)}'
    + '.pr-hinweis{margin:0 0 16px;color:var(--m-text2);font-size:14px}'
    + '.pr-stars{display:inline-flex;gap:2px}'
    + '.pr-stars svg{width:18px;height:18px;display:block}'
    + '.pr-star-full{fill:var(--m-text)}'
    + '.pr-star-empty{fill:none;stroke:var(--m-text3);stroke-width:1.5}'
    + '.pr-item{padding:16px 0;border-top:1px solid var(--m-rand)}'
    + '.pr-item-top{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;margin-bottom:4px}'
    + '.pr-author,.pr-item-title{font-weight:500}'
    + '.pr-item-body{max-width:65ch;margin:0;color:var(--m-text2);white-space:pre-wrap;overflow-wrap:anywhere}'
    + '.pr-empty{padding:0 0 16px;color:var(--m-text2)}'
    + '.pr-formwrap{border-top:1px solid var(--m-rand)}'
    + '.pr-formwrap form{max-width:640px;color:var(--m-text)}'
    + '.pr-field{margin:0 0 16px}'
    + '.pr-textarea{min-height:120px;resize:vertical}'
    + '.pr-ratepick{display:inline-flex;margin-left:-8px}'
    + '.pr-ratepick button{width:44px;height:44px;padding:8px;border:0;background:none;line-height:0}'
    + '.pr-hp{position:absolute;left:-9999px;width:1px;height:1px;overflow:hidden}'
    + '.pr-msg{display:none;margin-top:16px}'
    + '.pr-msg.ok,.pr-msg.err{display:flex}';
  var styleEl = document.createElement('style');
  styleEl.setAttribute('data-pr', '1');
  styleEl.textContent = css;
  document.head.appendChild(styleEl);

  // ── Helfer ────────────────────────────────────────────────────────
  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
  function starSvg(cls) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="' + cls + '" '
      + 'd="M12 2l2.9 6.26 6.1.53-4.6 4.04 1.36 6.09L12 15.9 6.24 18.5 7.6 12.4 3 8.36l6.1-.53z"/></svg>';
  }
  function starsRow(rating) {
    var out = '';
    for (var i = 1; i <= 5; i++) out += starSvg(i <= Math.round(rating) ? 'pr-star-full' : 'pr-star-empty');
    return '<span class="pr-stars" role="img" aria-label="' + rating + ' von 5 Sternen">' + out + '</span>';
  }
  function fmtDate(iso) {
    try {
      return new Date(iso).toLocaleDateString('de-DE', { year: 'numeric', month: 'long', day: 'numeric' });
    } catch (e) { return ''; }
  }

  // ── Grundgeruest einhaengen (letzter Abschnitt im Inhalt) ────────
  var wrap = document.createElement('section');
  wrap.className = 'm-abschnitt';
  wrap.id = 'produktbewertungen';
  wrap.innerHTML =
    '<div class="m-abschnitt-kopf">'
    + '<h2 class="m-titel">Kundenbewertungen</h2>'
    + '<div class="pr-agg" id="pr-agg"></div>'
    + '</div>'
    // § 5b Abs. 3 UWG: Wer Bewertungen zeigt, muss sagen, ob sie geprueft sind. Stimmt der Satz nicht mehr
    // (zum Beispiel, weil nur noch Kaeufer bewerten koennen), hier und in der Datenschutzerklaerung aendern.
    + '<p class="pr-hinweis">Bewerten kann hier jeder. Wir prüfen nicht, ob jemand das Produkt gekauft hat.</p>'
    + '<ul class="m-liste" id="pr-list"></ul>'
    + '<details class="m-frage pr-formwrap">'
    + '<summary>Bewertung schreiben <i class="bi bi-plus-lg" aria-hidden="true"></i></summary>'
    + '<form id="pr-form" novalidate>'
    + '<div class="pr-field" role="group" aria-labelledby="pr-sterne"><span class="m-label" id="pr-sterne">Deine Bewertung</span>'
    + '<div class="pr-ratepick" id="pr-ratepick"></div></div>'
    + '<div class="pr-field"><label class="m-label" for="pr-name">Name</label>'
    + '<input class="m-feld" id="pr-name" type="text" maxlength="60" autocomplete="name" required></div>'
    + '<div class="pr-field"><label class="m-label" for="pr-rtitle">Titel (optional)</label>'
    + '<input class="m-feld" id="pr-rtitle" type="text" maxlength="120"></div>'
    + '<div class="pr-field"><label class="m-label" for="pr-body">Deine Erfahrung</label>'
    + '<textarea class="m-feld pr-textarea" id="pr-body" maxlength="2000" required></textarea></div>'
    + '<div class="pr-hp"><label>Website (bitte leer lassen)'
    + '<input id="pr-website" type="text" tabindex="-1" autocomplete="off"></label></div>'
    + '<button class="m-knopf m-knopf-rand" id="pr-submit" type="submit">Bewertung absenden</button>'
    + '<div class="pr-msg" id="pr-msg" role="status" aria-live="polite"></div>'
    + '</form></details>';

  function mount() {
    (document.querySelector('main') || document.body).appendChild(wrap);
    initRatingPicker();
    loadReviews();
    document.getElementById('pr-form').addEventListener('submit', onSubmit);
  }

  // ── Sterne-Auswahl im Formular ────────────────────────────────────
  var chosenRating = 0;
  function initRatingPicker() {
    var box = document.getElementById('pr-ratepick');
    var html = '';
    for (var i = 1; i <= 5; i++) {
      html += '<button type="button" data-v="' + i + '" aria-label="' + i + (i === 1 ? ' Stern' : ' Sterne') + '" aria-pressed="false">' + starSvg('pr-star-empty') + '</button>';
    }
    box.innerHTML = html;
    var btns = box.querySelectorAll('button');
    function paint(v) {
      btns.forEach(function (b, idx) {
        var path = b.querySelector('path');
        path.setAttribute('class', (idx + 1) <= v ? 'pr-star-full' : 'pr-star-empty');
      });
    }
    btns.forEach(function (b) {
      b.addEventListener('mouseenter', function () { paint(Number(b.dataset.v)); });
      b.addEventListener('click', function () {
        chosenRating = Number(b.dataset.v);
        paint(chosenRating);
        btns.forEach(function (x) { x.setAttribute('aria-pressed', String(x === b)); });
      });
    });
    box.addEventListener('mouseleave', function () { paint(chosenRating); });
  }

  // ── Bewertungen laden + rendern ───────────────────────────────────
  function loadReviews() {
    fetch('/api/reviews/' + encodeURIComponent(productId), { headers: { Accept: 'application/json' } })
      .then(function (r) { return r.json(); })
      .then(render)
      .catch(function () { render({ average: 0, count: 0, reviews: [] }); });
  }

  /**
   * Traegt die Sterne in den Datenblock fuer Suchmaschinen nach.
   *
   * Warum hier und nicht fest in der Seite: die Seiten sind statische Dateien,
   * die Bewertungen stehen in der Datenbank. Ein fester Wert waere ab der
   * naechsten Bewertung falsch — und erfundene Werte sind bei Google ein Grund,
   * ALLE Auszeichnungen der Domain zu verwerfen. Also kommt der Wert von dort,
   * wo er wirklich steht.
   *
   * Geaendert wird der VORHANDENE Block, es wird keiner eingehaengt: ein neu
   * erzeugtes <script>-Element muesste an der Schutzregel (csp-policy.js)
   * vorbei, ein bereits vorhandenes nicht.
   */
  function strukturdatenSterne(count, avg) {
    if (!(count > 0)) return;   // ohne echte Bewertung bleibt der Block, wie er ist
    var block = document.querySelector('script[type="application/ld+json"]');
    if (!block) return;
    try {
      var daten = JSON.parse(block.textContent);
      if (!daten || daten['@type'] !== 'Product') return;
      daten.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: Number(avg.toFixed(1)),
        reviewCount: count,
        bestRating: 5,
        worstRating: 1
      };
      block.textContent = JSON.stringify(daten);
    } catch (e) {
      /* unlesbarer Block: lieber nichts als etwas Falsches */
    }
  }

  function render(data) {
    var agg = document.getElementById('pr-agg');
    var list = document.getElementById('pr-list');
    var count = data.count || 0;
    var avg = data.average || 0;
    strukturdatenSterne(count, avg);
    if (count > 0) {
      agg.innerHTML = '<span class="pr-avg">' + avg.toFixed(1).replace('.', ',') + '</span>'
        + '<span>' + starsRow(avg) + '<br><span class="pr-agg-meta">'
        + count + (count === 1 ? ' Bewertung' : ' Bewertungen') + '</span></span>';
    } else {
      agg.innerHTML = '<span class="pr-agg-meta">Noch keine Bewertungen</span>';
    }
    var reviews = data.reviews || [];
    if (!reviews.length) {
      list.innerHTML = '<li class="pr-empty">Du hast das Produkt schon? Dann schreib die erste Bewertung.</li>';
      return;
    }
    list.innerHTML = reviews.map(function (rv) {
      return '<li class="pr-item">'
        + '<div class="pr-item-top">' + starsRow(rv.rating)
        + '<span class="pr-author">' + esc(rv.author_name) + '</span>'
        + '<span class="m-meta">' + fmtDate(rv.created_at) + '</span></div>'
        + (rv.title ? '<div class="pr-item-title">' + esc(rv.title) + '</div>' : '')
        + '<p class="pr-item-body">' + esc(rv.body) + '</p></li>';
    }).join('');
  }

  // ── Absenden ──────────────────────────────────────────────────────
  function showMsg(kind, text) {
    var m = document.getElementById('pr-msg');
    m.className = 'm-meldung ' + (kind === 'ok' ? 'm-meldung-ok' : 'm-meldung-fehler') + ' pr-msg ' + kind;
    m.textContent = text;
  }
  function onSubmit(e) {
    e.preventDefault();
    var name = document.getElementById('pr-name').value.trim();
    var body = document.getElementById('pr-body').value.trim();
    var title = document.getElementById('pr-rtitle').value.trim();
    var website = document.getElementById('pr-website').value;
    if (!chosenRating) { showMsg('err', 'Bitte wähle eine Sternebewertung.'); return; }
    if (!name || body.length < 3) { showMsg('err', 'Bitte gib deinen Namen und einen kurzen Text an.'); return; }

    var btn = document.getElementById('pr-submit');
    btn.disabled = true;
    fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: productId, name: name, rating: chosenRating, title: title, body: body, website: website })
    })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        if (!res.ok || !res.j.ok) {
          showMsg('err', (res.j && res.j.error) || 'Bewertung konnte nicht gespeichert werden.');
          btn.disabled = false;
          return;
        }
        showMsg('ok', 'Danke, deine Bewertung ist veröffentlicht.');
        document.getElementById('pr-form').reset();
        chosenRating = 0;
        initRatingPicker();
        loadReviews();
        setTimeout(function () { btn.disabled = false; }, 1200);
      })
      .catch(function () { showMsg('err', 'Netzwerkfehler. Bitte später erneut versuchen.'); btn.disabled = false; });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount);
  else mount();
})();
