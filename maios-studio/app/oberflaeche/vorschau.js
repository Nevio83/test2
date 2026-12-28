// Laufende Vorschau im Fenster „Anpassen“: Die Vorlage des Stils spielt auf ihrer eigenen Bühne (maios://buehne, stile/buehne.js),
// hier kommen Musik, Zeitleiste und Knöpfe dazu. Ein neuer Entwurf lädt im Hintergrund und löst den alten erst ab, wenn er fertig ist.

import { h, symbol } from './bau.js';

const BUEHNE = 'maios://buehne', zeit = (s) => `0:${String(Math.floor(s)).padStart(2, '0')}`;
let leise = false;                                                 // gilt für die ganze Sitzung

/** bild: Vorschaubild des Stils, bis der erste Entwurf läuft. */
export function vorschau({ bild }) {
  const ton = new Audio(), sagt = h('p', { role: 'status' }, 'Vorschau lädt');
  const huelle = h('div.film', { onclick: () => (laeuft ? halte() : spiele(t)) }, h('img.matt', { src: `${bild}.jpg`, alt: '' }), sagt);
  const knopf = h('button.symbol', { 'aria-label': 'Abspielen', onclick: () => (laeuft ? halte() : spiele(t)) }), stumm = h('button.symbol', { onclick: () => { leise = !leise; male(); } });
  const leiste = h('input', { type: 'range', min: 0, max: 1, step: .05, value: 0, 'aria-label': 'Stelle im Video', oninput: () => { lief ||= laeuft; halte(); zeige(Number(leiste.value)); }, onchange: () => { if (lief) spiele(t); lief = false; } }), uhr = h('span.mono');
  // Die Vorlagen sind 1080 Punkte breit, hier ist weniger Platz
  const passt = new ResizeObserver(() => huelle.style.setProperty('--k', huelle.clientWidth / 1080));
  passt.observe(huelle);
  let da = null, neu = null, ab = 0, dauer = 0, t = 0, laeuft = true, lief = false, wieder = false;
  ton.loop = true;

  const sende = (d) => { if (da) da.contentWindow.postMessage(d, BUEHNE); };
  function spiele(von) {
    if (!da) return;
    laeuft = true;
    t = von >= dauer - .1 ? 0 : von;
    sende({ spiele: t });
    if (ton.src) { ton.currentTime = ton.duration ? t % ton.duration : t; ton.play().catch(() => {}); }
    male();
  }
  function halte() { laeuft = false; ton.pause(); sende({ zeige: t }); male(); }
  function zeige(s) { t = s; sende({ zeige: t }); male(); }
  function male() {
    knopf.replaceChildren(symbol(laeuft ? 'halt' : 'spiel'));
    knopf.setAttribute('aria-label', laeuft ? 'Anhalten' : 'Abspielen');
    stumm.replaceChildren(symbol(leise ? 'stumm' : 'ton'));
    stumm.setAttribute('aria-label', leise ? 'Musik einschalten' : 'Musik ausschalten');
    ton.muted = leise;
    if (document.activeElement !== leiste || !lief) leiste.value = t;
    uhr.textContent = dauer ? `${zeit(t)} / ${zeit(dauer)}` : '';
  }
  const klappt = (ok) => { huelle.classList.toggle('laedt', false); sagt.textContent = ok ? '' : 'Die Vorschau klappt hier gerade nicht. Das Video wird trotzdem gemacht.'; };

  function hoere({ origin, source, data }) {
    if (origin !== BUEHNE) return;
    if (neu && source === neu.contentWindow) {
      if (data.fehler) { console.error('Vorschau:', data.fehler); neu.remove(); neu = null; klappt(false); return; }
      // Der Neue ist fertig: nach vorn holen, den Alten erst wegnehmen, wenn das erste Bild steht
      const alt = da;
      da = neu; neu = null; dauer = data.dauer;
      leiste.max = dauer;
      da.classList.add('vorn');
      setTimeout(() => alt && alt.remove(), 160);
      klappt(true);
      if (laeuft) spiele(ab); else zeige(Math.min(ab, dauer - .1));
      return;
    }
    if (!da || source !== da.contentWindow) return;
    if (data.fehler) { console.error('Vorschau:', data.fehler); klappt(false); } else if (laeuft && data.ende) spiele(0); else if (laeuft && data.t !== undefined) { t = data.t; male(); }
  }
  const verborgen = () => { if (document.hidden && laeuft) halte(); };
  addEventListener('message', hoere);
  document.addEventListener('visibilitychange', verborgen);
  male();

  return {
    huelle, leiste: h('div.spieler', {}, knopf, leiste, uhr, stumm),
    /** Neuer Entwurf ab Sekunde von, sonst dort, wo der alte gerade steht. */
    lade({ adresse, stueck, musik }, von) {
      if (neu) neu.remove();
      ab = von ?? t;
      if (wieder) { wieder = false; laeuft = true; }
      huelle.classList.add('laedt');
      neu = h('iframe', { src: adresse, tabindex: -1, 'aria-hidden': 'true' });
      huelle.append(neu);
      const quelle = musik ? `/musik/${stueck}.m4a` : '';
      if (ton.getAttribute('src') !== quelle) { ton.pause(); if (quelle) ton.src = quelle; else ton.removeAttribute('src'); }
    },
    /** Stillstehen, bis der nächste Entwurf kommt. */
    pause() { wieder ||= laeuft; halte(); },
    fehler: () => klappt(false),
    schliesse() { removeEventListener('message', hoere); document.removeEventListener('visibilitychange', verborgen); passt.disconnect(); ton.pause(); ton.removeAttribute('src'); huelle.replaceChildren(); }
  };
}
