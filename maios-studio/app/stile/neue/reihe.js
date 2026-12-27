// Neue Stile, die mehrere Produkte hintereinander zeigen.

const { film, ARTIKEL } = require('./geruest.js');
const { KANN, SETS } = require('../sets.js');
const { PROFIL, VERSAND, LINK, preis, freisteller } = require('../hilfen.js');

/** Endtafel ohne einzelnen Preis: die Preise standen schon bei den Produkten. */
const schluss = (name) => ({ name, versand: VERSAND, cta: LINK });
const lieferbar = ({ alle, inhalte }) => (id) => alle.has(id) && inhalte[id] && alle.get(id).inStock !== false;
const zahlwort = ['', 'Ein', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs'];

/** Roadtrip: vier Plakate, an jedem Ort hilft etwas anderes. */
const HALTE = { 61: 'stadt', 62: 'stadt', 63: 'berge', 105: 'winter', 93: 'kueste', 111: 'see', 78: 'nacht', 113: 'nacht' };
async function reiseplakat(x) {
  const { p, z, alle, inhalte } = x, orte = new Set(), da = z.mische(Object.keys(HALTE).map(Number).filter(lieferbar(x))), ids = (p && HALTE[p.id] ? [p.id, ...da.filter((id) => id !== p.id)] : da).filter((id) => !orte.has(HALTE[id]) && orte.add(HALTE[id])).slice(0, 4);
  const halte = ids.map((id) => ({ id, ort: HALTE[id], foto: freisteller(id), wort: inhalte[id].wort, preis: preis(alle.get(id)) }));
  const hook = `${zahlwort[ids.length]} Orte.|${zahlwort[ids.length]} Helfer.`;
  const plan = await film({ ...x, p: null }, 'silkscreen-poster', {
    stueck: 'house', titelbild: 5, hook: hook.replace('|', ' '), produkte: ids.map((id) => alle.get(id)),
    szenen: [['haken', hook, 2.2], ...ids.map((id, n) => [`halt${n}`, `${ARTIKEL[inhalte[id].der]} ${inhalte[id].wort} ${KANN[id]}.`, 2.9]), ['ende', PROFIL, 3.8]],
    cfg: { wort: 'Autozubehör', hook, halte, ende: schluss(`${zahlwort[ids.length]} Helfer fürs Auto`) }
  });
  return plan;
}
/** Linienplan: eine Bahnlinie durch den Tag, an jedem Halt hilft ein Produkt. Jedes Produkt steht in mindestens einer Linie. */
const LINIEN = [
  { hook: 'Nächster Halt:|dein Morgen', wort: 'Für morgens', ende: 'für deinen Morgen', netz: ['Snooze-Taste', 'Socke links', 'Socke rechts', 'Kalter Toast', 'Noch fünf Minuten', 'Schlüsselsuche', 'Regenschirm', 'Briefkasten'], halte: [['Bad', [57, 90, 84, 81, 60, 98, 99, 59]], ['Küche', [86, 92, 77]], ['Auto', [61, 62, 105]], ['Schreibtisch', [71, 118, 65, 95]]] },
  { hook: 'Nächster Halt:|Feierabend', wort: 'Für abends', ende: 'für den Feierabend', netz: ['Jogginghose', 'Fernbedienung', 'Noch eine Folge', 'Schokofach', 'Wäscheberg', 'Kuscheldecke', 'Pizzakarton', 'Katzenklappe'], halte: [['Küche', [76, 85, 77, 116]], ['Sofa', [58, 106, 112, 69, 80]], ['Bad', [84, 115, 99, 90]], ['Bett', [83, 97, 113]]] },
  { hook: 'Nächster Halt:|Wochenende', wort: 'Fürs Wochenende', ende: 'fürs Wochenende', netz: ['Ausschlafen', 'Baumarkt', 'Flohmarkt', 'Altglas', 'Grillanzünder', 'Nachbars Hecke', 'Regenpause', 'Zweites Frühstück'], halte: [['Küche', [120, 92, 76]], ['Einfahrt', [93, 63, 111]], ['Werkstatt', [110, 119, 78]], ['Hobbyraum', [107, 108, 114, 87]]] },
  { hook: 'Nächster Halt:|Hausputz', wort: 'Putzhelfer', ende: 'für den Hausputz', netz: ['Krümelecke', 'Unterm Sofa', 'Staubkante', 'Einzelne Socke', 'Altpapier', 'Spinnweben', 'Kabelsalat', 'Hinterm Schrank'], halte: [['Bad', [56, 91, 117]], ['Fenster', [100]], ['Sofa', [101]], ['Einfahrt', [93]]] },
  { hook: 'Nächster Halt:|Urlaub', wort: 'Für unterwegs', ende: 'für den Urlaub', netz: ['Packliste', 'Reisepass', 'Handgepäck', 'Raststätte', 'Fensterplatz', 'Ladekabel', 'Blumen gießen', 'Herd aus?'], halte: [['Koffer', [81, 86, 84]], ['Auto', [61, 62, 63]], ['Bahn', [96, 97, 103]], ['Hotel', [68, 60, 98]]] }
];
async function linienplan(x) {
  const { p, z, alle, inhalte, saat } = x, da = lieferbar(x), gut = LINIEN.map((l) => ({ ...l, halte: l.halte.map(([o, ids]) => [o, ids.filter(da)]).filter(([, ids]) => ids.length) })).filter((l) => l.halte.length > 3 && (!p || l.halte.some(([, ids]) => ids.includes(p.id)))), l = gut[(saat - 1) % gut.length];
  let frei = !p;
  const halte = l.halte.map(([ort, ids]) => { const mein = !frei && ids.includes(p.id); if (mein) frei = true; const id = mein ? p.id : z.aus(ids.filter((n) => !p || n !== p.id)) || ids[0]; return { id, ort, foto: freisteller(id), name: `${ARTIKEL[inhalte[id].der]} ${inhalte[id].wort}`, kann: `${KANN[id]}.`, preis: preis(alle.get(id)) }; });
  return film({ ...x, p: null }, 'transit-map', {
    stueck: 'house', titelbild: 5.6, hook: l.hook.replace('|', ' '), produkte: halte.map((h) => alle.get(h.id)),
    szenen: [['haken', `${l.hook}.`, 2.3], ...halte.map((h, n) => [`halt${n}`, `${['Erster', 'Zweiter', 'Dritter', 'Vierter'][n]} Halt: ${h.ort}. ${h.name} ${h.kann}`, 3.3]), ['ende', PROFIL, 3.8]],
    cfg: { wort: l.wort, hook: l.hook, halte, netz: l.netz, ende: schluss(`Vier Helfer ${l.ende}`) }
  });
}
/** Fünf-Sekunden-Spiele: Befehl und Spielart je Produkt. Wer hier fehlt, wird aus Puzzleteilen zusammengesetzt. */
const SPIELE = {
  76: ['Schneiden!', 'schneiden'], 77: ['Wiegen!', 'wiegen'], 85: ['Sprühen!', 'spruehen'], 86: ['Drücken!', 'kaffee'], 92: ['Kochen!', 'kochen'], 120: ['Drehen!', 'watte'],
  63: ['Pumpen!', 'pumpen'], 62: ['Fangen!', 'fangen'], 105: ['Abdecken!', 'abdecken'], 61: ['Einstecken!', 'stecken'], 93: ['Abspritzen!', 'waesche'], 111: ['Polieren!', 'waesche'],
  56: ['Dampfen!', 'dampf'], 119: ['Schrubben!', 'dampf'], 100: ['Putzen!', 'scheibe'], 101: ['Fleck weg!', 'polster'], 91: ['Baden!', 'bad'],
  57: ['Putzen!', 'zahnputz'], 90: ['Putzen!', 'zahnputz'], 84: ['Spülen!', 'zahnputz'], 60: ['Rasieren!', 'rasieren'], 98: ['Rasieren!', 'rasieren'], 81: ['Föhnen!', 'foehnen'],
  83: ['Licht an!', 'licht'], 87: ['Licht an!', 'licht'], 113: ['Licht an!', 'licht'], 78: ['Licht an!', 'licht'], 114: ['Licht an!', 'licht'], 95: ['Licht an!', 'licht'],
  96: ['Aufladen!', 'laden'], 97: ['Aufladen!', 'laden'], 65: ['Aufladen!', 'laden'], 68: ['Aufladen!', 'laden'], 110: ['Schrauben!', 'schrauben'], 58: ['Lockern!', 'lockern'], 112: ['Werfen!', 'katze']
};
async function minispiele(x) {
  const { p, z, alle, inhalte } = x, da = lieferbar(x), art = (id) => (SPIELE[id] || ['Puzzeln!', 'puzzle']);
  const waehle = (ids) => { const weg = new Set(), l = []; for (const id of [...(p ? [p.id] : []), ...z.mische(ids)]) if (!l.includes(id) && !weg.has(art(id)[1])) { weg.add(art(id)[1]); l.push(id); } return l; };
  const sets = z.mische(SETS).map((s) => ({ wort: s.wort, l: s.ids.filter(da) })).filter((s) => !p || s.l.includes(p.id)).map((s) => ({ ...s, l: waehle(s.l) })).filter((s) => s.l.length > 3);
  const s = sets[0] || { wort: 'Alltagshelfer', l: waehle([...alle.keys()].filter(da)) }, ids = z.mische(s.l.slice(0, 4));
  const spiele = ids.map((id) => ({ id, foto: freisteller(id), name: `${ARTIKEL[inhalte[id].der]} ${inhalte[id].wort}`, befehl: art(id)[0], art: art(id)[1], preis: preis(alle.get(id)) }));
  return film({ ...x, p: null }, 'microgame', {
    stueck: 'konsole', titelbild: 1, hook: 'Schaffst du alle vier Spiele?', produkte: ids.map((id) => alle.get(id)),
    szenen: [['haken', 'Schaffst du alle vier Spiele?', 2], ...spiele.map((q, n) => [`spiel${n}`, `${q.befehl} ${q.name} ${KANN[q.id]}.`, 3.4]), ['ende', PROFIL, 3.6]],
    cfg: { wort: s.wort, hook: ['Schaffst du', 'alle vier Spiele?'], spiele, ende: schluss('Vier von vier!') }
  });
}
/** Fabrik: ein Werkstück, vier Stationen. Je Station die Produkte, die dasselbe tun; `tut` verändert das Werkstück. */
const FABRIKEN = [
  { fabrik: 'kueche', wort: 'Küchenhelfer', hook: 'Vom Acker|bis auf den Tisch.', ergebnis: 'Guten Appetit.', ende: 'Vier Küchenhelfer', band: [['schneiden', [76], 'schnapp'], ['wiegen', [77], 'stellen'], ['oel', [85], 'dampf'], ['trinken', [86, 92, 120], 'giessen']] },
  { fabrik: 'mensch', wort: 'Fürs Bad', hook: 'Montagmorgen.|Ab aufs Band.', ergebnis: 'Bereit für Montag.', ende: 'Vier Helfer fürs Bad', band: [['zaehne', [84, 57, 90], 'surren'], ['bart', [60, 98], 'surren'], ['haar', [81], 'wind'], ['brille', [91], 'blubb'], ['waage', [59], 'stellen']] },
  { fabrik: 'auto', wort: 'Autozubehör', hook: 'Aus dreckig|wird Sonntagsauto.', ergebnis: 'Wie frisch gekauft.', ende: 'Vier Helfer fürs Auto', band: [['waschen', [93], 'platsch'], ['polieren', [111], 'surren'], ['pumpen', [63], 'luft'], ['verbinden', [61], 'klick'], ['halten', [62], 'schnapp'], ['abdecken', [105], 'fall']] }
];
async function fabrik(x) {
  const { p, z, alle, inhalte, saat } = x, da = lieferbar(x), gut = FABRIKEN.map((f) => ({ ...f, band: f.band.map(([tut, ids, klang]) => [tut, ids.filter(da), klang]).filter(([, ids]) => ids.length) })).filter((f) => f.band.length > 3 && (!p || f.band.some(([, ids]) => ids.includes(p.id)))), f = gut[(saat - 1) % gut.length];
  // Bei mehr als vier Stationen fällt weg, was nicht gewählt ist, von hinten gewürfelt
  const muss = p ? f.band.findIndex(([, ids]) => ids.includes(p.id)) : -1, weg = z.mische(f.band.map((_, i) => i).filter((i) => i !== muss && i !== 0)).slice(0, f.band.length - 4);
  const stationen = f.band.filter((_, i) => !weg.includes(i)).map(([tut, ids, klang]) => { const id = p && ids.includes(p.id) ? p.id : z.aus(ids); return { id, tut, klang, foto: freisteller(id), name: `${ARTIKEL[inhalte[id].der]} ${inhalte[id].wort}`, kann: `${KANN[id]}.`, preis: preis(alle.get(id)) }; });
  return film({ ...x, p: null }, 'assembly-line-diagram', {
    stueck: 'lofi', titelbild: 5, hook: f.hook.replace('|', ' '), produkte: stationen.map((s) => alle.get(s.id)),
    szenen: [['haken', f.hook, 2.1], ...stationen.map((s, n) => [`station${n}`, `${s.name} ${s.kann}`, 3]), ['fertig', f.ergebnis, 2], ['ende', PROFIL, 3.6]],
    cfg: { fabrik: f.fabrik, wort: f.wort, hook: f.hook, ergebnis: f.ergebnis, trinken: { 86: 'kaffee', 92: 'tee', 120: 'watte' }[stationen.at(-1).id] || 'kaffee', stationen, ende: schluss(f.ende) }
  });
}

module.exports = {
  STILE: { 'silkscreen-poster': reiseplakat, 'transit-map': linienplan, microgame: minispiele, 'assembly-line-diagram': fabrik },
  /** Welche Produkte mitmachen können, wenn es nicht alle sind. */
  NUR: { 'silkscreen-poster': Object.keys(HALTE).map(Number), 'assembly-line-diagram': FABRIKEN.flatMap((f) => f.band.flatMap(([, ids]) => ids)) }
};
