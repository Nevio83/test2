// Neue Stile, die mehrere Produkte hintereinander zeigen.

const { film, ARTIKEL } = require('./geruest.js');
const { KANN, SETS } = require('../sets.js');
const { PROFIL, VERSAND, LINK, preis, freisteller, zeigbar } = require('../hilfen.js');

/** Endtafel ohne einzelnen Preis: die Preise standen schon bei den Produkten. */
const schluss = (name) => ({ name, versand: VERSAND, cta: LINK });
const zahlwort = ['', 'Ein', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs'];
/**
 * Besetzt eine Reihe [[ort, ids, …], …] mit höchstens vier Produkten, jedes nur einmal. Das gewählte ist dabei, `fest` bleibt immer drin, was zu viel ist, fällt gewürfelt weg.
 */
function besetze({ p, z }, reihe, fest) {
  const weg = new Set(p ? [p.id] : []), mein = p ? reihe.findIndex(([, ids]) => ids.includes(p.id)) : -1;
  const l = reihe.map(([ort, ids, klang], i) => { const id = i === mein ? p.id : z.aus(ids.filter((n) => !weg.has(n))); weg.add(id); return { ort, id, klang, muss: i === mein || ort === fest }; }).filter((h) => h.id);
  const zuviel = z.mische(l.filter((h) => !h.muss)).slice(0, Math.max(0, l.length - 4));
  return l.filter((h) => !zuviel.includes(h));
}

/** Roadtrip: vier Plakate, an jedem Ort hilft etwas anderes. */
const HALTE = { 61: 'stadt', 62: 'stadt', 63: 'berge', 105: 'winter', 93: 'kueste', 111: 'see', 78: 'nacht', 113: 'nacht' };
async function reiseplakat(x) {
  const { p, z, alle, inhalte } = x, orte = new Set(), da = z.mische(Object.keys(HALTE).map(Number).filter(zeigbar(x))), ids = (p && HALTE[p.id] ? [p.id, ...da.filter((id) => id !== p.id)] : da).filter((id) => !orte.has(HALTE[id]) && orte.add(HALTE[id])).slice(0, 4);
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
  { hook: 'Nächster Halt:|Hausputz', wort: 'Putzhelfer', ende: 'für den Hausputz', netz: ['Krümelecke', 'Unterm Sofa', 'Staubkante', 'Einzelne Socke', 'Altpapier', 'Spinnweben', 'Kabelsalat', 'Hinterm Schrank'], halte: [['Bad', [56, 91, 117]], ['Fenster', [100]], ['Küche', [116]], ['Sofa', [101]], ['Keller', [119]], ['Einfahrt', [93]]] },
  { hook: 'Nächster Halt:|Urlaub', wort: 'Für unterwegs', ende: 'für den Urlaub', netz: ['Packliste', 'Reisepass', 'Handgepäck', 'Raststätte', 'Fensterplatz', 'Ladekabel', 'Blumen gießen', 'Herd aus?'], halte: [['Koffer', [81, 86, 84]], ['Auto', [61, 62, 63]], ['Bahn', [96, 97, 103]], ['Hotel', [68, 60, 98]]] }
];
/** Springt ein, wenn in allen passenden Linien zu viele Halte ausfallen: die Orte aller Linien zusammen. */
const orte = [...new Set(LINIEN.flatMap((l) => l.halte.map(([ort]) => ort)))], amOrt = (ort) => [...new Set(LINIEN.flatMap((l) => l.halte.filter(([o]) => o === ort).flatMap(([, ids]) => ids)))];
const RUNDE = { hook: 'Nächster Halt:|dein Alltag', wort: 'Alltagshelfer', ende: 'für deinen Alltag', netz: LINIEN.flatMap((l) => l.netz.slice(0, 2)).slice(0, 8), halte: orte.map((ort) => [ort, amOrt(ort)]) };
async function linienplan(x) {
  const { p, alle, inhalte, saat } = x, da = zeigbar(x), offen = (l) => ({ ...l, halte: l.halte.map(([ort, ids]) => [ort, ids.filter(da)]).filter(([, ids]) => ids.length) });
  const gut = LINIEN.map(offen).filter((l) => l.halte.length > 3 && (!p || l.halte.some(([, ids]) => ids.includes(p.id)))), l = gut[(saat - 1) % gut.length] || offen(RUNDE);
  const halte = besetze(x, l.halte).map(({ ort, id }) => ({ id, ort, foto: freisteller(id), name: `${ARTIKEL[inhalte[id].der]} ${inhalte[id].wort}`, kann: `${KANN[id]}.`, preis: preis(alle.get(id)) }));
  return film({ ...x, p: null }, 'transit-map', {
    stueck: 'house', titelbild: 5.6, hook: l.hook.replace('|', ' '), produkte: halte.map((h) => alle.get(h.id)),
    szenen: [['haken', `${l.hook}.`, 2.3], ...halte.map((h, n) => [`halt${n}`, `${['Erster', 'Zweiter', 'Dritter', 'Vierter'][n]} Halt: ${h.ort}. ${h.name} ${h.kann}`, 3.3]), ['ende', PROFIL, 3.8]],
    cfg: { wort: l.wort, hook: l.hook, halte, netz: l.netz, ende: schluss(`${zahlwort[halte.length]} Helfer ${l.ende}`) }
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
  const { p, z, alle, inhalte } = x, da = zeigbar(x), art = (id) => (SPIELE[id] || ['Puzzeln!', 'puzzle']);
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
  { fabrik: 'kueche', wort: 'Küchenhelfer', hook: 'Vom Acker|bis auf den Tisch.', ergebnis: 'Guten Appetit.', ende: 'Küchenhelfer', band: [['schneiden', [76], 'schnapp'], ['wiegen', [77], 'stellen'], ['oel', [85], 'dampf'], ['trinken', [86, 92, 120], 'giessen']] },
  { fabrik: 'mensch', wort: 'Fürs Bad', hook: 'Montagmorgen.|Ab aufs Band.', ergebnis: 'Bereit für Montag.', ende: 'Helfer fürs Bad', band: [['zaehne', [84, 57, 90], 'surren'], ['bart', [60, 98], 'surren'], ['haar', [81], 'wind'], ['brille', [91], 'blubb'], ['waage', [59], 'stellen']] },
  { fabrik: 'auto', wort: 'Autozubehör', hook: 'Aus dreckig|wird Sonntagsauto.', ergebnis: 'Wie frisch gekauft.', ende: 'Helfer fürs Auto', band: [['waschen', [93], 'platsch'], ['polieren', [111], 'surren'], ['pumpen', [63], 'luft'], ['verbinden', [61], 'klick'], ['halten', [62], 'schnapp'], ['abdecken', [105], 'fall']] }
];
async function fabrik(x) {
  const { p, alle, inhalte, saat } = x, da = zeigbar(x);
  const offen = FABRIKEN.map((f) => ({ ...f, band: f.band.map(([tut, ids, klang]) => [tut, ids.filter(da), klang]).filter(([, ids]) => ids.length) })).filter((f) => !p || f.band.some(([, ids]) => ids.includes(p.id)));
  // Vier Stationen; fällt in der Fabrik des gewählten Produkts eine aus, läuft sie mit dreien
  const voll = Math.min(4, Math.max(...offen.map((f) => f.band.length))), gut = offen.filter((f) => f.band.length >= voll), f = gut[(saat - 1) % gut.length];
  const stationen = besetze(x, f.band, f.band[0][0]).map(({ ort: tut, id, klang }) => ({ id, tut, klang, foto: freisteller(id), name: `${ARTIKEL[inhalte[id].der]} ${inhalte[id].wort}`, kann: `${KANN[id]}.`, preis: preis(alle.get(id)) }));
  return film({ ...x, p: null }, 'assembly-line-diagram', {
    stueck: 'lofi', titelbild: 5, hook: f.hook.replace('|', ' '), produkte: stationen.map((s) => alle.get(s.id)),
    szenen: [['haken', f.hook, 2.1], ...stationen.map((s, n) => [`station${n}`, `${s.name} ${s.kann}`, 3]), ['fertig', f.ergebnis, 2], ['ende', PROFIL, 3.6]],
    cfg: { fabrik: f.fabrik, wort: f.wort, hook: f.hook, ergebnis: f.ergebnis, trinken: { 86: 'kaffee', 92: 'tee', 120: 'watte' }[stationen.at(-1).id] || 'kaffee', stationen, ende: schluss(`${zahlwort[stationen.length]} ${f.ende}`) }
  });
}

module.exports = {
  STILE: { 'silkscreen-poster': reiseplakat, 'transit-map': linienplan, microgame: minispiele, 'assembly-line-diagram': fabrik },
  /** Welche Produkte mitmachen können, wenn es nicht alle sind. */
  NUR: { 'silkscreen-poster': Object.keys(HALTE).map(Number), 'assembly-line-diagram': FABRIKEN.flatMap((f) => f.band.flatMap(([, ids]) => ids)) }
};
