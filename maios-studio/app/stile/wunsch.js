// Was der Nutzer sich für ein Video wünscht. Alles ist freiwillig; was fehlt, bestimmt die App:
//   texte { haken: '…', sagt1: '…' }   eigene Texte, die Namen kommen aus dem Drehbuch (plan.texte)
//   farbe 'blau' | 'original'   tempo 'ruhig' | 'flott'   musik 'lofi' | 'ohne'   geraeusche false   produktfarbe { 96: 2 }
//   aenderbar true              nicht das von Hand gebaute Original (plan.js), sondern dieselbe Geschichte mit änderbaren Texten
//   freitext                    der Satz aus dem Wunschfeld, für den Texthelfer und zum Nachlesen

const { WUNSCH } = require('./farben.js');
const { TEMPO } = require('./hilfen.js');

const LANG = 160;                                                  // Zeichen je Text; mehr passt in keine Szene

/** Lässt nur durch, was es gibt. Leere und unbekannte Angaben fallen weg. */
function saeubere(roh) {
  const w = roh && typeof roh === 'object' ? roh : {}, gut = {}, eintraege = (o) => (o && typeof o === 'object' ? Object.entries(o) : []);
  const texte = eintraege(w.texte).slice(0, 60)
    .map(([k, v]) => [k, String(v ?? '').replace(/[\x00-\x09\x0b-\x1f\x7f]/g, ' ').replace(/ +/g, ' ').trim().slice(0, LANG)]).filter(([k, v]) => /^[a-z]{2,14}\d?$/.test(k) && v); // eslint-disable-line no-control-regex
  if (texte.length) gut.texte = Object.fromEntries(texte);
  if (w.farbe === 'original' || Object.hasOwn(WUNSCH, w.farbe)) gut.farbe = w.farbe;
  if (w.musik === 'ohne' || Object.hasOwn(TEMPO, w.musik)) gut.musik = w.musik;
  if (w.tempo === 'ruhig' || w.tempo === 'flott') gut.tempo = w.tempo;
  if (w.geraeusche === false) gut.geraeusche = false;
  if (w.aenderbar === true) gut.aenderbar = true;
  const farben = eintraege(w.produktfarbe).map(([id, nr]) => [Number(id), Number(nr)]).filter((p) => p.every((n) => Number.isInteger(n) && n >= 0 && n < 1000)).slice(0, 8);
  if (farben.length) gut.produktfarbe = Object.fromEntries(farben);
  const frei = String(w.freitext ?? '').trim().slice(0, 500);
  if (frei) gut.freitext = frei;
  return gut;
}

module.exports = { saeubere, LANG };
