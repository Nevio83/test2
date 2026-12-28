// Läuft neben der Vorlage auf der Bühne im Fenster „Anpassen“ (kern/entwurf.js): stellt ihre Uhr und spricht mit der App.
// Zur App: { dauer } wenn alles geladen ist, { t } beim Laufen, { fehler }. Von der App: { spiele: Sekunde } oder { zeige: Sekunde }.

const APP = 'maios://app', sage = (d) => parent.postMessage(d, APP);
let lauf = 0, fehler = false;

async function male(t) {
  try { await window.__frame(t); } catch (f) { if (!fehler) sage({ fehler: String(f) }); fehler = true; }
}

/** Ab Sekunde t in echter Zeit; kommt der Rechner nicht mit, fallen Bilder aus, die Geschwindigkeit stimmt trotzdem. */
async function spiele(t) {
  const ich = ++lauf, ab = performance.now() - t * 1000;
  let gemeldet = 0;
  while (ich === lauf && !fehler) {
    const jetzt = await new Promise(requestAnimationFrame), bei = Math.max(0, (jetzt - ab) / 1000);
    if (ich !== lauf) return;
    const ende = bei >= window.__dauer;
    if (!ende) await male(bei);
    if (ende || jetzt - gemeldet > 90) { gemeldet = jetzt; sage({ t: Math.min(bei, window.__dauer), ende }); }
    if (ende) return;
  }
}

addEventListener('message', ({ origin, data }) => {
  if (origin !== APP) return;
  if (data.spiele !== undefined) spiele(data.spiele);
  if (data.zeige !== undefined) { lauf++; male(Math.min(data.zeige, window.__dauer - .02)); }
});

(function warte(n = 0) {
  if (window.__fehler || n > 600) sage({ fehler: String(window.__fehler || 'wird nicht fertig') });
  else if (window.__ready === true) sage({ dauer: window.__dauer });
  else setTimeout(warte, 50, n + 1);
})();
