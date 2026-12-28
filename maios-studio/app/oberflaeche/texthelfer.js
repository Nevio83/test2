// Der Texthelfer in der Oberfläche: sein Stand, der Kasten zum Laden und das Schreiben selbst. Gerechnet wird in kern/texthelfer.js.

import { h, m, komma, versuche } from './bau.js';

const kaesten = new Map(), dran = new Map(), gb = (n) => komma(n / 1e9, 1);
let stand = await m.texthelfer.stand(), nr = 0;

m.bei('texthelfer', (d) => {
  if (!d.stand) { dran.get(d.nr)?.(d); return; }
  stand = d.stand;
  // Kästen in Fenstern, die inzwischen zu sind, fallen weg
  for (const [el, male] of kaesten) if (el.isConnected) male(); else kaesten.delete(el);
});

/** Das Modell ist da; ob es sich noch einrichten muss, merkt nur, wer auf den ersten Satz wartet. */
export const bereit = () => stand.art === 'bereit' || stand.art === 'richtet';

/** Lässt Texte schreiben, auftrag wie in kern/texthelfer.js. bei(teil) nach jedem fertigen Satz; liefert { idee, texte, einstiege } oder null, wenn etwas dazwischenkam. */
export async function schreib(auftrag, bei) {
  const ich = ++nr;
  dran.set(ich, bei);
  try { return await m.texthelfer.schreib({ ...auftrag, nr: ich }); } finally { dran.delete(ich); }
}

/** So viel Platz wird frei, wenn man ihn entfernt. */
export const groesse = () => `${gb(stand.gesamt)} GB`;

function restzeit(s) {
  if (s === undefined) return '';
  return s < 90 ? ', gleich fertig' : `, noch etwa ${Math.round(s / 60)} Minuten`;
}

/** Was im Kasten steht: { text, knopf: [Aufschrift, Befehl], anteil }. */
function inhalt() {
  const { art, geladen, gesamt, sekunden, anteil, fehler } = stand, von = `${gb(geladen)} von ${gb(gesamt)} GB`;
  if (art === 'laedt') return { text: `Der Texthelfer wird geladen: ${von}${restzeit(sekunden)}. Du kannst so lange weitermachen.`, knopf: ['Anhalten', m.texthelfer.halt], anteil: geladen / gesamt };
  if (art === 'richtet') return { text: 'Der Texthelfer liest sich ein, nur dieses eine Mal.', anteil };
  if (art === 'bereit') return { text: fehler };
  if (geladen) return { text: `${fehler || 'Angehalten.'} ${von} sind schon da.`, knopf: ['Weiterladen', m.texthelfer.hole], anteil: geladen / gesamt };
  return { text: fehler || `Neue Texte nach deinem Wunsch schreibt der Texthelfer. Er läuft auf deinem Computer, kostet nichts und braucht danach kein Internet. Einmal laden: ${gb(gesamt)} GB.`, knopf: ['Texthelfer laden', m.texthelfer.hole] };
}

/** Kasten, der sich selbst auf dem Laufenden hält; steht nichts an, ist er versteckt. bei(stand) nach jeder Änderung. */
export function kasten(bei = () => {}) {
  const text = h('p', { role: 'status' }), balken = h('span.balken', {}, h('i')), knopf = h('button'), el = h('div.helfer', {}, text, knopf, balken);
  let tut;
  knopf.onclick = versuche(() => tut());
  const male = () => {
    const i = inhalt();
    if (text.textContent !== (i.text || '')) text.textContent = i.text || '';
    el.hidden = !i.text;
    balken.hidden = i.anteil === undefined;
    balken.firstChild.style.transform = `scaleX(${i.anteil || 0})`;
    knopf.hidden = !i.knopf;
    if (i.knopf) [knopf.textContent, tut] = i.knopf;
  };
  kaesten.set(el, () => { male(); bei(stand); });
  male();
  return el;
}
