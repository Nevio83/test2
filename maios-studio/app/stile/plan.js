// Aus einem Antippen wird ein Drehplan: Der Stil bestimmt die Vorlage, das Produkt Texte und Bilder, die Stimme die Zeiten.

const inhalte = require('./inhalte.js');
const { beitrag } = require('./beitrag.js');
const { wuerfel, flach } = require('./hilfen.js');
const { regie } = require('./regie.js');
const { farbton } = require('./farben.js');
const { faerbeCfg } = require('../kern/farbton.js');

const STILE = { ...require('./fertig.js'), ...require('./marke.js') };
for (const name of ['zerlegt', 'cutaway']) STILE[name] = require('./zerlegt.js')[name];
STILE.anleitung = require('./anleitung.js').anleitung;
STILE.roentgen = require('./roentgen.js').roentgen;
STILE.pixelspiel = require('./pixelspiel.js').pixelspiel;
STILE.wissen = require('./wissen.js').wissen;
for (const name of ['haus3d', 'wasweare']) STILE[name] = require('./geschichte.js')[name];
Object.assign(STILE, require('./neue/zeichnung.js'), require('./neue/reihe.js').STILE);

/**
 * plane({ stil, produkte: [ids], saat, folge, stimme, sage, liste, wunsch })
 * sage(text) spricht einen Satz und liefert { text, ton, rate, dauer }, ohne Stimme null; seite(p) liefert die Adresse eines Fotos der Produktseite.
 * folge = { stil, produkt } zählt die Videos und sorgt für Abwechslung, wunsch enthält eigene Texte, Farbe, Musik … (beides in regie.js).
 * Rückgabe: { vorlage, cfg, sprache: [{ab, satz}], musik: {stueck, db, ab}, klangDb, ereignisse, titel, titelbild, produkte, beitrag, texte }
 */
async function plane({ stil, produkte = [], saat = 1, folge = { stil: saat, produkt: saat }, stimme = false, sage, liste, seite, wunsch }) {
  const macher = STILE[stil];
  if (!macher) throw new Error(`Diesen Stil gibt es nicht: ${stil}`);
  const alle = new Map(liste.map((p) => [Number(p.id), p])), z = wuerfel(saat);
  const ps = produkte.map((id) => alle.get(Number(id))).filter(Boolean);
  const r = regie({ stil, p: ps[0], i: ps[0] && inhalte[ps[0].id], folge, wunsch });
  const x = { ps, p: ps[0], i: r.inhalt, z, saat, stimme, sage, alle, inhalte, seite, wunsch: wunsch || {}, wahl: r.wahl, text: r.text, stueck: r.stueck };
  // Erst beim Lesen gezogen: Stile mit eigenem Einstieg lassen den des Produkts liegen
  Object.defineProperty(x, 'hook', { get: r.haken });
  const plan = await macher(x), ton = plan.vorlage.endsWith('/leinwand.html') ? null : farbton(stil, x);
  // Die Leinwand färbt ihren Maler selbst um, bei den anderen Vorlagen sind es Vorlage und Angaben
  if (Object.keys((wunsch && wunsch.texte) || {}).length) plan.cfg.eigen = true;
  if (ton) Object.assign(plan, { vorlage: `${plan.vorlage}?ton=${encodeURIComponent(JSON.stringify(ton))}`, cfg: faerbeCfg(plan.cfg, ton) });
  const gezeigt = plan.produkte || ps;
  let frei = 0;
  // Kein Satz beginnt, bevor der vorige zu Ende ist.
  const sprache = (plan.sprache || []).map((s) => { const ab = Math.max(s.ab, frei); frei = ab + s.satz.dauer + .05; return { ...s, ab }; });
  const einstieg = plan.hook || (r.texte.has('haken') && r.texte.get('haken').text);
  return {
    titelbild: 1, klangDb: 0, ...plan, sprache,
    produkte: gezeigt.map((p) => p.id),
    titel: plan.titel || (gezeigt.length === 1 ? gezeigt[0].name : 'Maios Shop'),
    beitrag: plan.beitrag || beitrag({ gezeigt, hook: einstieg && flach(einstieg), i: gezeigt.length === 1 ? (gezeigt[0] === ps[0] && r.inhalt) || inhalte[gezeigt[0].id] : null, stimme }),
    texte: [...r.texte].filter(([name]) => stimme || !name.startsWith('sagt')).map(([name, t]) => ({ name, ...t }))
  };
}

module.exports = { plane, STILE };
