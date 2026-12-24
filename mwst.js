/**
 * Mehrwertsteuer: Alle Shop-Preise sind Bruttopreise und enthalten sie schon.
 *
 * Ein Satz fuer alle Lieferlaender: Bis 10.000 € Fernverkauf im Jahr in andere
 * EU-Laender gilt die deutsche Steuer, darueber die des Ziellandes (OSS).
 */
const { betrag } = require('./mail-look');

const SATZ = 19;

// Seit dem 23.12.2026 ist Maios eine GbR. Aeltere Rechnungen hat noch das
// Einzelunternehmen ausgestellt und behalten beim erneuten Senden dessen Angaben.
const GBR_SEIT = new Date('2026-12-23T00:00:00+01:00');

/** Die im Bruttobetrag enthaltene Steuer, auf Cent gerundet. */
const enthalteneMwst = (brutto) => Math.round((brutto * 100 * SATZ) / (100 + SATZ)) / 100;

/** Steuerzeile fuer Beleg und Bestellbestaetigung. Das Einzelunternehmen war Kleinunternehmer. */
function steuerHinweis({ created_at, total_amount }) {
  if (new Date(created_at) < GBR_SEIT) return 'Gemäß § 19 UStG wird keine Umsatzsteuer berechnet.';
  const steuer = enthalteneMwst(total_amount);
  return `Enthält ${SATZ} % MwSt.: ${betrag(steuer)} (netto ${betrag(total_amount - steuer)})`;
}

/** Nummer des Steuersatzes im Stripe-Konto; fehlt er, wird er einmal angelegt. */
async function stripeSteuersatz(stripe) {
  const { data } = await stripe.taxRates.list({ active: true, inclusive: true, limit: 100 });
  const vorhanden = data.find((r) => r.country === 'DE' && r.percentage === SATZ);
  return (vorhanden || await stripe.taxRates.create({
    display_name: 'MwSt.', percentage: SATZ, inclusive: true, country: 'DE'
  })).id;
}

module.exports = { SATZ, GBR_SEIT, enthalteneMwst, steuerHinweis, stripeSteuersatz };
