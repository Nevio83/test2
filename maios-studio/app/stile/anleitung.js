// Bedienungsanleitung: ein gedrucktes Blatt, die Kamera fährt von Feld zu Feld. Was in den Schritten passiert, steht in schritte.js.

const { spur, PROFIL, schlagVon, ende, freisteller, flach, aufSchlag, textBreite } = require('./hilfen.js');
const { zweizeiler } = require('./regie.js');
const { farbton } = require('./farben.js');
const { umrisse } = require('./zeichen.js');
const { schnitt } = require('./schnitte.js');
const { SCHRITTE } = require('./schritte.js');

const lang = (satz, sonst) => (satz ? satz.dauer : sonst);

/** Die Kaffeepresse hat ihr eigenes, von Hand gezeichnetes Blatt (Marketing/cgi/spot/anleitung.html). */
async function kaffeepresse({ p, sage }) {
  const s = []; for (const t of ['Diese Kaffeemaschine hat keinen Stecker.', 'Das ist kein Fehler.', 'Im Karton ist die Presse.', 'Kapseln, Wasser und Tasse hast du schon.', 'Eins: Kapsel einlegen.', 'Zwei: Wasser rein.', 'Drei: Drücken.', 'Mit der Hand.', 'Vier: Tasse festhalten.', 'Kollegen sind schnell.', 'Fertig.', 'Kein Strom, kein Akku.', PROFIL]) s.push(await sage(t));
  const d = s.map((x) => lang(x, 0)), z = {};
  z.kreuz = Math.max(1.75, d[0] - .7); z.fehler = Math.max(2.6, d[0] + .25); z.karton = z.fehler + Math.max(1, d[1] + .1); z.schon = z.karton + Math.max(1.4, d[2] + .1);
  z.s1 = z.schon + Math.max(2.8, d[3] + .35); z.s2 = z.s1 + Math.max(2.3, d[4] + .5); z.s3 = z.s2 + Math.max(2.8, d[5] + .5); z.hand = z.s3 + Math.max(1.4, d[6] + .1); z.s4 = z.s3 + Math.max(3, z.hand - z.s3 + d[7] + .35);
  z.koll = z.s4 + Math.max(1.85, d[8] + .1); z.uebersicht = z.koll + Math.max(2.45, d[9] + .6); z.stempel = z.uebersicht + .8; z.zurueck = z.stempel + 1.1; z.strom = z.zurueck + .2; z.foto = z.strom + 1.2; z.preis = z.foto + Math.max(.5, d[11] - 1.1); z.link = z.preis + .7;
  const ab = [.05, z.fehler + .05, z.karton + .05, z.schon + .05, z.s1 - .25, z.s2 - .25, z.s3 - .25, z.hand, z.s4 - .25, z.koll, z.stempel - .08, z.strom, z.link];
  return {
    vorlage: '/Marketing/cgi/spot/anleitung.html', musik: { stueck: 'neugier' }, titelbild: z.kreuz + .3, hook: 'Diese Kaffeemaschine hat keinen Stecker.',
    cfg: { produkt: p.id, wort: 'Kapsel-Kaffeepresse', dauer: Math.max(z.link + 2.55, z.link + d[12] + .5), zittern: true, beleg: ['Kapsel einlegen, Wasser rein, von Hand drücken', 'ohne Strom und Akku'], zeiten: z },
    sprache: spur(...s.map((satz, n) => [ab[n], satz]))
  };
}

/** Ein Schritt für den Maler: Zeichen und Stücke werden zu Umrissen. */
function bereit({ stueck, tut = [], ...s }, stuecke) {
  return {
    ...s, tut: tut.map(({ zeichen, ...a }) => (zeichen ? { ...a, zei: umrisse(zeichen) } : a)),
    ...(stueck && { stuecke: stueck.map((n) => { const [nr, o = {}] = [].concat(n), { form, mulde, weg } = stuecke[nr]; return { form, ...(mulde && { mulde }), von: weg.map((v) => Math.round(v * (o.weite || 210))), ...o }; }) })
  };
}

async function anleitung(x) {
  const { p, i, sage, saat } = x;
  if (p.id === 86 && x.wahl('art', ['handarbeit', 'blatt', 'blatt'], 'produkt') === 'handarbeit' && x.original) return kaffeepresse(x);
  const stueck = x.stueck('neugier', 'lofi', 'pop', 'ruhig'), schlag = schlagVon(stueck), hook = x.hook, [z1, z2 = ''] = zweizeiler(hook), ganz = `${i.der[0].toUpperCase()}${i.der.slice(1)} ${i.wort}`;
  const saetze = i.schritte.map((s, n) => x.text(`schritt${n + 1}`, s)), stempel = x.wahl('stempel', ['Fertig.', 'Läuft.', 'Das war’s.', 'Kann jeder.', 'So einfach.']);
  const s0 = await sage(flach(hook)), s1 = await sage(`Im Karton: ${i.der} ${i.wort}.`), S = []; for (const [n, s] of saetze.entries()) S.push(await sage(`${['Eins', 'Zwei', 'Drei'][n]}: ${s.replace(/[.!]$/, '')}.`));
  const s5 = await sage(i.sagt[0]), s6 = await sage(stempel), s7 = await sage(PROFIL);
  // Wohin die Kamera nach dem Titel fährt, wechselt; das Blatt bleibt gleich
  const Z = { teile: Math.max(1.1, lang(s0, 0) * .55), schritte: [], takt: Math.max(.42, Math.min(.8, (lang(s5, 0) - .4) / 4)) }, sprache = [];
  let t = aufSchlag(Math.max(3.3 * x.mal, lang(s0, 0) + .6), schlag);
  for (const halt of x.wahl('weg', ['karton schritte vier', 'vier karton schritte', 'schritte vier karton', 'karton schritte vier']).split(' ')) {
    if (halt === 'karton') { Z.karton = t; Z.gut = t + Math.max(1.55 * x.mal, lang(s1, 0) + .1); sprache.push([t + .05, s1]); t = aufSchlag(Z.gut + 1.9 * x.mal, schlag); }
    if (halt === 'schritte') for (const s of S) { Z.schritte.push(t); sprache.push([t, s]); t = aufSchlag(t + Math.max(2.55 * x.mal, lang(s, 0) + 1), schlag); }
    if (halt === 'vier') { Z.vier = t; sprache.push([t + .1, s5]); t = aufSchlag(t + Math.max((1.2 + 4 * Z.takt) * x.mal, lang(s5, 0) + .45), schlag); }
  }
  Z.uebersicht = t; Z.stempel = t + .85; Z.zurueck = aufSchlag(Z.stempel + 1.05, schlag); Z.foto = Z.zurueck + 1.05; Z.preis = Z.foto + .5; Z.link = Z.preis + .6;
  const dauer = Math.max(Z.link + 1.9, Z.link + lang(s7, 0) + .5), w = (s) => textBreite(s, 1), ton = farbton('anleitung', x);
  const zweizeilig = (s, breite, px) => { if (w(s) * px <= breite) return [s]; const v = s.split(' '); let gut = [s], best = 1e9; for (let k = 1; k < v.length; k++) { const a = [v.slice(0, k).join(' '), v.slice(k).join(' ')], m = Math.max(...a.map(w)); if (m < best) { best = m; gut = a; } } return gut; };
  const name = zweizeilig(p.name.replace(/, /, ', '), 830, 81), px = (z, breite, hoechst) => Math.min(hoechst, Math.floor(breite / Math.max(...z.map(w))));
  const { stuecke } = schnitt(p.id, i.teile), schritte = SCHRITTE[p.id], teile = x.wahl('nummern', i.teile.map((_, n) => [...i.teile.slice(n), ...i.teile.slice(0, n)]), 'produkt').slice(0, 3);
  return {
    vorlage: '/studio/leinwand.html', musik: { stueck }, titelbild: Z.teile + 1.4, hook: flach(hook),
    cfg: {
      stil: 'anleitung', produkt: p.id, wort: i.wort, ganz, foto: freisteller(p.id), dauer, schlag, saat, z: Z, stempel, ...(ton && { ton }),
      hook: [z1, z2].filter(Boolean), hookPx: px([z1, z2], 830, 86), name, namePx: px(name, 830, 81), ende: ende(p),
      teile, fakten: i.fakten.slice(0, 2).map((s) => s[0].toUpperCase() + s.slice(1)),
      schritte: schritte.map((s, n) => { const zeilen = zweizeilig(/[.!?]$/.test(saetze[n]) ? saetze[n] : `${saetze[n]}.`, 670, 74); return { ...bereit(s, stuecke), zeilen, px: px(zeilen, 670, 74) }; }),
      vier: [i.vier[0], ...i.vier.slice(1).map(([n, z]) => [n, umrisse(z)])], vierPx: 81
    },
    sprache: spur([.1, s0], ...sprache, [Z.stempel - .1, s6], [Z.link, s7])
  };
}

module.exports = { anleitung };
