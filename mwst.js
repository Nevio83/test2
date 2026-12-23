/**
 * Mehrwertsteuer: Alle Shop-Preise sind Bruttopreise und enthalten sie schon.
 *
 * Ein Satz fuer alle Lieferlaender: Bis 10.000 € Fernverkauf im Jahr in andere
 * EU-Laender gilt die deutsche Steuer, darueber die des Ziellandes (OSS).
 */
const SATZ = 19;

/** Die im Bruttobetrag enthaltene Steuer, auf Cent gerundet. */
const enthalteneMwst = (brutto) => Math.round((brutto * 100 * SATZ) / (100 + SATZ)) / 100;

/** Nummer des Steuersatzes im Stripe-Konto; fehlt er, wird er einmal angelegt. */
async function stripeSteuersatz(stripe) {
  const { data } = await stripe.taxRates.list({ active: true, inclusive: true, limit: 100 });
  const vorhanden = data.find((r) => r.country === 'DE' && r.percentage === SATZ);
  return (vorhanden || await stripe.taxRates.create({
    display_name: 'MwSt.', percentage: SATZ, inclusive: true, country: 'DE'
  })).id;
}

module.exports = { SATZ, enthalteneMwst, stripeSteuersatz };
