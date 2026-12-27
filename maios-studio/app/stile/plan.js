// Aus einem Antippen wird ein Drehplan: Der Stil bestimmt die Vorlage, das Produkt Texte und Bilder, die Stimme die Zeiten.

const inhalte = require('./inhalte.js');
const { beitrag } = require('./beitrag.js');
const { wuerfel, flach } = require('./hilfen.js');

const STILE = { ...require('./fertig.js'), ...require('./marke.js') };
for (const name of ['zerlegt', 'cutaway']) STILE[name] = require('./zerlegt.js')[name];
STILE.anleitung = require('./anleitung.js').anleitung;
STILE.roentgen = require('./roentgen.js').roentgen;
STILE.pixelspiel = require('./pixelspiel.js').pixelspiel;
STILE.wissen = require('./wissen.js').wissen;
for (const name of ['haus3d', 'wasweare']) STILE[name] = require('./geschichte.js')[name];
Object.assign(STILE, require('./neue/zeichnung.js'), require('./neue/reihe.js').STILE);

/**
 * plane({ stil, produkte: [ids], saat, stimme, sage, liste })
 * sage(text) spricht einen Satz und liefert { text, ton, rate, dauer }, ohne Stimme null; seite(p) liefert die Adresse eines Fotos der Produktseite.
 * Rückgabe: { vorlage, cfg, sprache: [{ab, satz}], musik: {stueck, db, ab}, klangDb, ereignisse, titel, titelbild, produkte, beitrag }
 */
async function plane({ stil, produkte = [], saat = 1, stimme = false, sage, liste, seite }) {
  const macher = STILE[stil];
  if (!macher) throw new Error(`Diesen Stil gibt es nicht: ${stil}`);
  const alle = new Map(liste.map((p) => [Number(p.id), p])), z = wuerfel(saat);
  const ps = produkte.map((id) => alle.get(Number(id))).filter(Boolean);
  const x = { ps, p: ps[0], i: ps[0] && inhalte[ps[0].id], z, saat, stimme, sage, alle, inhalte, seite };
  if (x.i) x.hook = x.i.hooks[(saat - 1 + stil.length) % x.i.hooks.length];
  const plan = await macher(x);
  const gezeigt = plan.produkte || ps;
  let frei = 0;
  // Kein Satz beginnt, bevor der vorige zu Ende ist.
  const sprache = (plan.sprache || []).map((s) => { const ab = Math.max(s.ab, frei); frei = ab + s.satz.dauer + .05; return { ...s, ab }; });
  return {
    titelbild: 1, klangDb: 0, ...plan, sprache,
    produkte: gezeigt.map((p) => p.id),
    titel: plan.titel || (gezeigt.length === 1 ? gezeigt[0].name : 'Maios Shop'),
    beitrag: plan.beitrag || beitrag({ gezeigt, hook: plan.hook || (x.hook && flach(x.hook)), i: gezeigt.length === 1 ? inhalte[gezeigt[0].id] : null, stimme })
  };
}

module.exports = { plane, STILE };
