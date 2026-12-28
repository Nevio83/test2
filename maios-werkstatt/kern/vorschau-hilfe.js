'use strict';

// Läuft in jeder Seite der Vorschau mit (vorschau.js legt es in den Kopf).
// Meldet Fehler der Seite an die Werkstatt und lässt den Nutzer ein Element
// antippen: „Das da soll anders werden.“ Gestaltet wird nur über element.style,
// denn eigene <style>-Blöcke verbietet die Sicherheitsrichtlinie des Shops.

function hilfe() {
  if (window.__maiosWerkstatt) return; window.__maiosWerkstatt = true;
  var oben = window.parent !== window ? window.parent : null;
  var bild = /[?&]__bild=1/.test(location.search);
  // Im Handy-Rahmen keine Rollleiste: Am Handy liegt sie über der Seite und nimmt keine Breite weg.
  function leiste(handy) { document.documentElement.style.setProperty('scrollbar-width', handy ? 'none' : ''); }
  if (oben) leiste(window.name === 'handy');
  function melde(n) { n.werkstatt = 1; if (oben) oben.postMessage(n, '*'); }

  // In der Vorschau und auf Bildern keine Fenster davor: Das Newsletter-Fenster
  // nähme sonst beim Schreiben den Cursor weg. Im Browser sieht man beides.
  if (bild || oben) {
    try {
      var jetzt = String(Date.now());
      if (!localStorage.getItem('maios_cookie_consent')) { localStorage.setItem('maios_cookie_consent', 'essential'); localStorage.setItem('maios_cookie_consent_ts', jetzt); }
      if (!localStorage.getItem('maios_newsletter')) { localStorage.setItem('maios_newsletter', 'dismissed'); localStorage.setItem('maios_newsletter_ts', jetzt); }
    } catch (e) { /* ohne Speicher */ }
  }

  // ── Fehler ────────────────────────────────────────────────────────────
  var gesehen = {}, zahl = 0; window.__maiosFehler = [];
  function fehler(text, datei, zeile) {
    text = String(text || '').slice(0, 500); datei = String(datei || '').replace(location.origin, '').replace(/\?.*$/, '');
    var k = text + datei + zeile; if (gesehen[k] || zahl > 20) return; gesehen[k] = 1; zahl++;
    var f = { text: text, datei: datei.replace(/^\//, ''), zeile: zeile || null }; window.__maiosFehler.push(f);
    melde({ art: 'fehler', fehler: f, seite: location.pathname });
  }
  window.addEventListener('error', function (e) {
    var z = e.target;
    if (z && z !== window && (z.src || z.href)) { var u = String(z.src || z.href); if (u.indexOf(location.origin) === 0) fehler('Lädt nicht: ' + u.replace(location.origin, ''), location.pathname, null); return; }
    fehler(e.message, e.filename, e.lineno);
  }, true);
  window.addEventListener('unhandledrejection', function (e) { var r = e.reason; fehler('Nicht abgefangen: ' + (r && r.message ? r.message : r), r && r.stack ? (/\((https?:[^)]+?):(\d+):\d+\)|(https?:\S+?):(\d+):\d+/.exec(r.stack) || [])[1] : '', null); });
  var ce = console.error; console.error = function () { try { fehler(Array.prototype.map.call(arguments, function (a) { return a && a.message ? a.message : typeof a === 'object' ? JSON.stringify(a) : String(a); }).join(' '), location.pathname, null); } catch (x) { /* nur melden */ } return ce.apply(console, arguments); };

  function sagSeite() { melde({ art: 'seite', pfad: location.pathname + location.search.replace(/[?&]__bild=1/, ''), titel: document.title }); }
  document.addEventListener('DOMContentLoaded', sagSeite); window.addEventListener('popstate', sagSeite);

  // ── Element antippen ──────────────────────────────────────────────────
  var an = false, rahmen = null, schild = null, gerade = null;
  function setze(el, s) { for (var k in s) el.style.setProperty(k, s[k], 'important'); }
  function baue() {
    if (rahmen) return;
    rahmen = document.createElement('div'); schild = document.createElement('div');
    rahmen.setAttribute('data-werkstatt', ''); schild.setAttribute('data-werkstatt', '');
    setze(rahmen, { position: 'fixed', 'z-index': '2147483646', 'pointer-events': 'none', border: '2px solid #B83A0B', background: 'rgba(184,58,11,.08)', 'box-sizing': 'border-box', display: 'none', transition: 'all 90ms ease-out' });
    setze(schild, { position: 'fixed', 'z-index': '2147483647', 'pointer-events': 'none', background: '#17191C', color: '#fff', font: '500 12px/1.4 ui-monospace,Consolas,monospace', padding: '4px 8px', display: 'none', 'max-width': '80vw', 'white-space': 'nowrap', overflow: 'hidden', 'text-overflow': 'ellipsis' });
    document.documentElement.appendChild(rahmen); document.documentElement.appendChild(schild);
  }
  var kurz = function (el) { var k = (el.getAttribute('class') || '').trim().split(/\s+/).filter(Boolean).slice(0, 3).join('.'); return el.tagName.toLowerCase() + (el.id ? '#' + el.id : '') + (k ? '.' + k : ''); };
  function zeige(el) {
    gerade = el; baue();
    if (!el) { rahmen.style.setProperty('display', 'none', 'important'); schild.style.setProperty('display', 'none', 'important'); return; }
    var r = el.getBoundingClientRect();
    setze(rahmen, { display: 'block', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
    schild.textContent = kurz(el) + '  ' + Math.round(r.width) + ' × ' + Math.round(r.height);
    setze(schild, { display: 'block', left: Math.max(4, Math.min(r.left, innerWidth - 220)) + 'px', top: (r.top > 30 ? r.top - 26 : Math.min(innerHeight - 28, r.bottom + 4)) + 'px' });
  }
  function ziel(e) { var el = e.target; while (el && el.nodeType !== 1) el = el.parentNode; if (!el || el === document.documentElement || el === document.body) return null; var s = el.closest('svg'); return s && s.parentElement ? s.parentElement : el; }
  function ruhe(e) { if (!an) return; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); }
  ['mousedown', 'mouseup', 'pointerdown', 'pointerup', 'touchstart', 'touchend', 'dblclick', 'contextmenu', 'submit'].forEach(function (n) { window.addEventListener(n, ruhe, { capture: true, passive: false }); });
  window.addEventListener('mousemove', function (e) { if (an) { var z = ziel(e); if (z !== gerade) zeige(z); } }, true);
  window.addEventListener('scroll', function () { if (an && gerade) zeige(gerade); }, true);
  window.addEventListener('click', function (e) { if (!an) return; ruhe(e); var z = ziel(e); if (!z) return; schalte(false); zeige(z); setTimeout(function () { zeige(null); }, 900); melde({ art: 'gewaehlt', stelle: beschreibe(z) }); }, true);
  window.addEventListener('keydown', function (e) { if (an && e.key === 'Escape') { ruhe(e); schalte(false); melde({ art: 'waehlen_aus' }); } }, true);
  function schalte(w) { an = w; baue(); if (!w) zeige(null); document.documentElement.style.setProperty('cursor', w ? 'crosshair' : '', w ? 'important' : ''); }

  function wahl(el) {
    var teile = [];
    for (var e = el; e && e.nodeType === 1 && e !== document.body && teile.length < 5; e = e.parentElement) {
      if (e.id) { teile.unshift('#' + CSS.escape(e.id)); break; }
      var t = e.tagName.toLowerCase(), k = (e.getAttribute('class') || '').trim().split(/\s+/).filter(function (x) { return x && !/^(is-|hat-|aktiv)/.test(x); }).slice(0, 2);
      if (k.length) t += '.' + k.map(function (x) { return CSS.escape(x); }).join('.');
      var g = e.parentElement ? Array.prototype.filter.call(e.parentElement.children, function (x) { return x.tagName === e.tagName; }) : [];
      if (g.length > 1 && !k.length) t += ':nth-of-type(' + (g.indexOf(e) + 1) + ')';
      teile.unshift(t);
    }
    return teile.join(' > ');
  }
  function regeln(el) {
    var aus = [];
    function lauf(liste, datei, media) {
      for (var i = 0; i < liste.length; i++) {
        var r = liste[i];
        if (r.type === 1) { var m = false; try { m = el.matches(r.selectorText); } catch (x) { /* unbekannte Schreibweise */ } if (m && r.style.length) aus.push({ datei: datei, wahl: r.selectorText.slice(0, 160), text: r.style.cssText.slice(0, 260), media: media || null }); if (r.cssRules && r.cssRules.length) lauf(r.cssRules, datei, media); } else if (r.cssRules) {
          var bed = r.conditionText || (r.media && r.media.mediaText) || '';
          if (r.type === 4 && !matchMedia(bed).matches) continue;
          lauf(r.cssRules, datei, (r.type === 4 ? '@media ' : r.type === 12 ? '@supports ' : '@container ') + bed);
        }
      }
    }
    for (var s = 0; s < document.styleSheets.length; s++) {
      var b = document.styleSheets[s]; try { lauf(b.cssRules, b.href ? b.href.replace(location.origin + '/', '').replace(/\?.*$/, '') : location.pathname.replace(/^\//, '') || 'index.html', null); } catch (x) { /* fremdes Stylesheet */ }
    }
    // Allgemeines wie "*" oder "button" hilft nicht weiter, das Letzte gewinnt.
    aus = aus.filter(function (r) { return !/:(hover|focus|active)/.test(r.wahl); });
    var genau = aus.filter(function (r) { return /[.#[]/.test(r.wahl); });
    return (genau.length ? genau : aus).slice(-9);
  }
  function beschreibe(el) {
    var r = el.getBoundingClientRect(), k = el.cloneNode(true);
    Array.prototype.forEach.call(k.querySelectorAll('script,style,svg,[data-werkstatt]'), function (x) { x.remove(); });
    var s = getComputedStyle(el), alt = el.getAttribute('aria-label') || el.getAttribute('alt') || '';
    return {
      seite: location.pathname, kurz: kurz(el), text: (el.innerText || el.value || alt || '').replace(/\s+/g, ' ').trim().slice(0, 140), pfad: wahl(el), html: k.outerHTML.replace(/\s+/g, ' ').slice(0, 700), regeln: regeln(el),
      kasten: { breite: Math.round(r.width), hoehe: Math.round(r.height), x: Math.round(r.left), y: Math.round(r.top) }, fenster: { breite: innerWidth, hoehe: innerHeight },
      wirkt: { color: s.color, background: s.backgroundColor, 'font-size': s.fontSize, padding: s.padding, margin: s.margin }
    };
  }

  // ── Befehle der Werkstatt ─────────────────────────────────────────────
  window.addEventListener('message', function (e) {
    var n = e.data; if (!n || n.werkstatt !== 1 || e.source !== oben) return;
    if (n.art === 'waehlen') schalte(Boolean(n.an));
    else if (n.art === 'geh') location.assign(n.pfad);
    else if (n.art === 'zurueck') history.back();
    else if (n.art === 'geraet') leiste(n.geraet === 'handy');
    else if (n.art === 'zeige') { var el = null; try { el = document.querySelector(n.wahl); } catch (x) { /* ungültig */ } if (el) { el.scrollIntoView({ block: 'center' }); zeige(el); setTimeout(function () { zeige(null); }, 1400); } } else if (n.art === 'neu') {
      // Nur Stylesheets getauscht: ohne Neuladen, offene Fenster bleiben offen.
      var css = (n.dateien || []).filter(function (d) { return /\.css$/.test(d); });
      if (css.length && css.length === (n.dateien || []).length) {
        Array.prototype.forEach.call(document.querySelectorAll('link[rel~="stylesheet"]'), function (l) { var u = new URL(l.href); if (u.origin === location.origin && css.indexOf(u.pathname.replace(/^\//, '')) !== -1) { u.searchParams.set('w', Date.now()); l.href = u.pathname + u.search; } });
      } else location.reload();
    }
  });
}

module.exports = { HILFE: `(${hilfe.toString()})();` };
