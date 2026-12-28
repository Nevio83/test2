// Aus einem Antippen wird ein Drehplan: Der Stil bestimmt die Vorlage, das Produkt Texte und Bilder, die Stimme die Zeiten.

const inhalte = require('./inhalte.js');
const { beitrag } = require('./beitrag.js');
const { wuerfel, flach, farbenVon } = require('./hilfen.js');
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

/** Wunsch nach Tempo: wie viel länger oder kürzer eine Szene steht, wo sie nicht am Takt oder an der Stimme hängt. */
const MAL = { ruhig: 1.2, flott: .86 };

/**
 * Gibt es ein Produkt in mehreren Farben, wechselt auch die von Video zu Video, oder es gilt die gewünschte (wunsch.produktfarbe = { id: nr }).
 * Zeigt der Film ohnehin mehrere Farben oder die echte Produktseite, bleibt es bei der ersten. Rückgabe: { cfg, gefaerbt: Produkte, bei denen man wählen kann }.
 */
function produktfarben(cfg, ps, { wahl, wunsch }) {
  const gefaerbt = [];
  let roh = JSON.stringify(cfg);
  if (/"seite":"\//.test(roh)) return { cfg, gefaerbt };
  for (const p of ps) {
    const farben = farbenVon(p), bild = `/freisteller/${p.id}`;
    if (farben.length < 2 || !roh.includes(`${bild}.webp`) || new RegExp(`${bild}-\\d`).test(roh)) continue;
    gefaerbt.push(p.id);
    const nr = farben.find((f) => f.nr === (wunsch.produktfarbe || {})[p.id])?.nr ?? wahl(`produktfarbe${p.id}`, farben).nr;
    if (nr) for (const e of ['.webp', '-tiefe.webp']) roh = roh.replaceAll(bild + e, `${bild}-${nr}${e}`);
  }
  return { cfg: JSON.parse(roh), gefaerbt };
}

/**
 * plane({ stil, produkte: [ids], folge, stimme, sage, liste, wunsch })
 * sage(text) spricht einen Satz und liefert { text, ton, rate, dauer }, ohne Stimme null; seite(p) liefert die Adresse eines Fotos der Produktseite.
 * folge = { stil, produkt } zählt die Videos und sorgt für Abwechslung (regie.js): Dieselben Zahlen ergeben denselben Film. Statt beider reicht eine: saat.
 * wunsch enthält eigene Texte, Farbe, Musik … (wunsch.js).
 * Rückgabe: { vorlage, cfg, sprache: [{ab, satz}], musik: {stueck, db, ab} | null, stueck, stumm, klangDb, ereignisse, titel, titelbild, produkte, gefaerbt, beitrag, texte };
 * stueck ist das Musikstück, nach dem geschnitten wurde, stumm heißt ohne Geräusche.
 */
async function plane({ stil, produkte = [], saat: nr = 1, folge = { stil: nr, produkt: nr }, stimme = false, sage, liste, seite, wunsch = {} }) {
  const macher = STILE[stil];
  if (!macher) throw new Error(`Diesen Stil gibt es nicht: ${stil}`);
  const alle = new Map(liste.map((p) => [Number(p.id), p])), saat = 97 * (folge.stil - 1) + folge.produkt, z = wuerfel(saat);
  const ps = produkte.map((id) => alle.get(Number(id))).filter(Boolean);
  const r = regie({ stil, p: ps[0], i: ps[0] && inhalte[ps[0].id], folge, wunsch });
  // Zwei Stile haben ein Original, das von Hand gebaut ist und an dem sich nichts einstellen lässt. Es kommt, solange niemand etwas daran ändern will.
  const original = !['aenderbar', 'texte', 'freitext', 'tempo'].some((n) => wunsch[n]) && (wunsch.farbe || 'original') === 'original';
  const x = { ps, p: ps[0], i: r.inhalt, z, saat, stimme, sage, alle, inhalte, seite, wunsch, original, mal: MAL[wunsch.tempo] || 1, wahl: r.wahl, text: r.text, stueck: r.stueck };
  // Erst beim Lesen gezogen: Stile mit eigenem Einstieg lassen den des Produkts liegen
  Object.defineProperty(x, 'hook', { get: r.haken });
  const plan = await macher(x), ton = plan.vorlage.endsWith('/leinwand.html') ? null : farbton(stil, x);
  // Die Leinwand färbt ihren Maler selbst um, bei den anderen Vorlagen sind es Vorlage und Angaben
  if (Object.keys(wunsch.texte || {}).length) plan.cfg.eigen = true;
  if (ton) Object.assign(plan, { vorlage: `${plan.vorlage}?ton=${encodeURIComponent(JSON.stringify(ton))}`, cfg: faerbeCfg(plan.cfg, ton) });
  const gezeigt = plan.produkte || ps;
  const farben = produktfarben(plan.cfg, gezeigt, { wahl: r.wahl, wunsch });
  let frei = 0;
  // Kein Satz beginnt, bevor der vorige zu Ende ist.
  const sprache = (plan.sprache || []).map((s) => { const ab = Math.max(s.ab, frei); frei = ab + s.satz.dauer + .05; return { ...s, ab }; });
  const einstieg = plan.hook || (r.texte.has('haken') && r.texte.get('haken').text);
  // Vor dem Beitragstext: Der liest auch Sätze, die im Film nicht vorkommen
  const texte = [...r.texte].filter(([name]) => stimme || !name.startsWith('sagt')).map(([name, t]) => ({ name, ...t }));
  return {
    titelbild: 1, klangDb: 0, ...plan, cfg: farben.cfg, gefaerbt: farben.gefaerbt, sprache, stueck: plan.musik.stueck, musik: wunsch.musik === 'ohne' ? null : plan.musik, stumm: wunsch.geraeusche === false,
    produkte: gezeigt.map((p) => p.id),
    titel: plan.titel || (gezeigt.length === 1 ? gezeigt[0].name : 'Maios Shop'),
    beitrag: beitrag({ gezeigt, hook: einstieg && flach(einstieg), i: gezeigt.length === 1 ? (gezeigt[0] === ps[0] && r.inhalt) || inhalte[gezeigt[0].id] : null, stimme, quellen: plan.quellen }),
    texte
  };
}

module.exports = { plane, STILE };
