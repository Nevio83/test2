// Neue Stile, die mehrere Produkte hintereinander zeigen. Was der Nutzer wählt, ist immer dabei; was fehlt, wird passend dazugewürfelt.

const { film, ARTIKEL } = require('./geruest.js');
const { KANN, SETS } = require('../sets.js');
const { PROFIL, VERSAND, LINK, preis, freisteller, zeigbar } = require('../hilfen.js');
const { zweizeiler } = require('../regie.js');

/** So viele Produkte zeigt ein Film höchstens. */
const VIELE = 4;
/** Endtafel ohne einzelnen Preis: die Preise standen schon bei den Produkten. */
const schluss = (name) => ({ name, versand: VERSAND, cta: LINK });
const zahlwort = ['', 'Ein', 'Zwei', 'Drei', 'Vier', 'Fünf', 'Sechs'];
const der = (i) => `${ARTIKEL[i.der]} ${i.wort}`;

/** Verteilt die gewählten Produkte auf eine Reihe [[ort, ids, …], …], jedes auf einen eigenen Platz: Map(Platz → id), oder null, wenn es nicht aufgeht. */
function verteile(ids, reihe, belegt = new Map()) {
  if (!ids.length) return belegt;
  for (const [n, [, kann]] of reihe.entries()) if (!belegt.has(n) && kann.includes(ids[0])) { const rest = verteile(ids.slice(1), reihe, new Map([...belegt, [n, ids[0]]])); if (rest) return rest; }
  return null;
}
/** Besetzt die Reihe mit höchstens vier Produkten, jedes nur einmal. `fest` bleibt immer drin, was zu viel ist, fällt gewürfelt weg. */
function besetze({ z }, mein, reihe, fest) {
  const sitz = verteile(mein, reihe), weg = new Set(mein);
  const l = reihe.map(([ort, ids, klang], i) => { const id = sitz.get(i) || z.aus(ids.filter((n) => !weg.has(n))); weg.add(id); return { ort, id, klang, muss: sitz.has(i) || (ort === fest && mein.length < VIELE) }; }).filter((h) => h.id);
  const zuviel = z.mische(l.filter((h) => !h.muss)).slice(0, Math.max(0, l.length - VIELE));
  return l.filter((h) => !zuviel.includes(h));
}
/** Freie Runde: erst das Gewählte, dann gewürfelt dazu, möglichst jedes an einem anderen Ort. → [{ id, ort, wieder }], wieder = das wievielte Mal dieser Ort. */
function runde({ z, alle, inhalte, ps }, mein) {
  const da = zeigbar({ ps, alle, inhalte }), ort = (id) => inhalte[id].ort, ids = [...mein], orte = new Set(mein.map(ort)), rest = z.mische([...alle.keys()].filter((id) => da(id) && !mein.includes(id)));
  for (const id of [...rest.filter((n) => !orte.has(ort(n)) && orte.add(ort(n))), ...rest]) if (ids.length < VIELE && !ids.includes(id)) ids.push(id);
  const oft = {};
  return ids.map((id) => ({ id, ort: ort(id), wieder: (oft[ort(id)] = (oft[ort(id)] ?? -1) + 1) }));
}
const gewaehlt = ({ ps }) => ps.slice(0, VIELE).map((q) => q.id);

/** Siebdruck-Plakate: ein Roadtrip mit Autozubehör oder eine Runde durchs Haus, bei der eine Katze vorneweg läuft. */
const HALTE = { 61: 'stadt', 62: 'stadt', 63: 'berge', 105: 'winter', 93: 'kueste', 111: 'see', 78: 'nacht', 113: 'nacht' };
const PLAKAT = { bad: 'Bad', kueche: 'Küche', wohnen: 'Wohnzimmer', schlafen: 'Bett', garten: 'Garten', garage: 'Garage', auto: 'Garage', schreibtisch: 'Büro', unterwegs: 'Bahnhof', sport: 'Turnhalle' }, WIEDER = ['', 'Nochmal ', 'Wieder ', 'Immer noch '];
async function reiseplakat(x) {
  const { z, alle, inhalte } = x, mein = gewaehlt(x), trip = z.mische(Object.keys(HALTE).map(Number).filter((id) => zeigbar(x)(id) && !mein.includes(id)));
  const strecke = () => { const orte = new Set(mein.map((id) => HALTE[id])); return [...mein, ...trip.filter((id) => !orte.has(HALTE[id]) && orte.add(HALTE[id]))].slice(0, VIELE); };
  const passt = mein.every((id) => HALTE[id]) && new Set(mein.map((id) => HALTE[id])).size === mein.length && strecke().length > 2;
  const auto = passt && x.wahl('serie', [true, false, false]);
  // Zweimal hintereinander derselbe Raum ist kein Fehler, sondern ein Witz: „Nochmal Bad“
  const halte = auto ? strecke().map((id) => ({ id, ort: HALTE[id] })) : runde(x, mein).map(({ id, ort, wieder }) => ({ id, ort: ort === 'auto' ? 'garage' : ort, name: `${WIEDER[wieder]}${PLAKAT[ort]}`.toUpperCase(), wieder }));
  const n = zahlwort[halte.length], hook = x.text('haken', auto ? x.wahl('haken', [`${n} Orte.|${n} Helfer.`, 'Kurzer Stopp.|Überall Hilfe.', 'Ein Kofferraum,|der alles kann.']) : x.wahl('haken', ['Folg mal|der Katze.', `${n} Plakate.|Eine Katze.`, 'Sie kennt|jede Ecke.', 'Einmal durchs|ganze Haus.']));
  return film({ ...x, p: null }, 'silkscreen-poster', {
    stueck: ['house', 'pop', 'neugier'], titelbild: 5, hook: hook.replace('|', ' '), produkte: halte.map((h) => alle.get(h.id)),
    szenen: [['haken', hook, 2.2], ...halte.map((h, i) => [`halt${i}`, `${der(inhalte[h.id])} ${KANN[h.id]}.`, 2.9]), ['ende', PROFIL, 3.8]],
    cfg: {
      wort: auto ? 'Autozubehör' : 'Alltagshelfer', hook, laeufer: auto ? 'auto' : 'katze', halte: halte.map((h) => ({ ...h, foto: freisteller(h.id), wort: inhalte[h.id].wort, preis: preis(alle.get(h.id)) })),
      ende: schluss(`${n} Helfer fürs ${auto ? 'Auto' : 'Haus'}`)
    }
  });
}
/** Linienplan: eine Bahnlinie durch den Tag, an jedem Halt hilft ein Produkt. Jedes Produkt steht in mindestens einer Linie. */
const LINIEN = [
  { hooks: ['Nächster Halt:|dein Morgen', 'Einsteigen bitte:|Montag, sieben Uhr', 'Bitte aufwachen,|die Bahn fährt ab'], wort: 'Für morgens', ende: 'für deinen Morgen', netz: ['Snooze-Taste', 'Socke links', 'Socke rechts', 'Kalter Toast', 'Noch fünf Minuten', 'Schlüsselsuche', 'Regenschirm', 'Briefkasten'], halte: [['Bad', [57, 90, 84, 81, 60, 98, 99, 59]], ['Küche', [86, 92, 77]], ['Auto', [61, 62, 105]], ['Schreibtisch', [71, 118, 65, 95]]] },
  { hooks: ['Nächster Halt:|Feierabend', 'Endlich Feierabend:|bitte einsteigen', 'Diese Linie fährt|direkt aufs Sofa'], wort: 'Für abends', ende: 'für den Feierabend', netz: ['Jogginghose', 'Fernbedienung', 'Noch eine Folge', 'Schokofach', 'Wäscheberg', 'Kuscheldecke', 'Pizzakarton', 'Katzenklappe'], halte: [['Küche', [76, 85, 77, 116]], ['Sofa', [58, 106, 112, 69, 80]], ['Bad', [84, 115, 99, 90]], ['Bett', [83, 97, 113]]] },
  { hooks: ['Nächster Halt:|Wochenende', 'Sonderzug:|nur am Samstag', 'Diese Linie fährt|nur am Wochenende'], wort: 'Fürs Wochenende', ende: 'fürs Wochenende', netz: ['Ausschlafen', 'Baumarkt', 'Flohmarkt', 'Altglas', 'Grillanzünder', 'Nachbars Hecke', 'Regenpause', 'Zweites Frühstück'], halte: [['Küche', [120, 92, 76]], ['Einfahrt', [93, 63, 111]], ['Werkstatt', [110, 119, 78]], ['Hobbyraum', [107, 108, 114, 87]]] },
  { hooks: ['Nächster Halt:|Hausputz', 'Achtung, Staub|im Gleisbereich', 'Bitte zurückbleiben:|frisch gewischt'], wort: 'Putzhelfer', ende: 'für den Hausputz', netz: ['Krümelecke', 'Unterm Sofa', 'Staubkante', 'Einzelne Socke', 'Altpapier', 'Spinnweben', 'Kabelsalat', 'Hinterm Schrank'], halte: [['Bad', [56, 91, 117]], ['Fenster', [100]], ['Küche', [116]], ['Sofa', [101]], ['Keller', [119]], ['Einfahrt', [93]]] },
  { hooks: ['Nächster Halt:|Urlaub', 'Bitte Koffer|gut festhalten', 'Einsteigen, bitte:|Es geht los'], wort: 'Für unterwegs', ende: 'für den Urlaub', netz: ['Packliste', 'Reisepass', 'Handgepäck', 'Raststätte', 'Fensterplatz', 'Ladekabel', 'Blumen gießen', 'Herd aus?'], halte: [['Koffer', [81, 86, 84]], ['Auto', [61, 62, 63]], ['Bahn', [96, 97, 103]], ['Hotel', [68, 60, 98]]] }
];
/** Frei gewählte Produkte bekommen ihre eigene Linie; mehrere am selben Ort heißen wie auf jedem Netzplan Nord und Süd. */
const RUNDE = { hooks: ['Nächster Halt:|dein Alltag', 'Eine Linie,|vier Helfer', 'Bitte einsteigen:|Rundfahrt daheim', 'Umsteigen lohnt|sich nicht'], wort: 'Alltagshelfer', ende: 'für deinen Alltag', netz: LINIEN.flatMap((l) => l.netz.slice(0, 2)).slice(0, 8) };
const HALT = { bad: 'Bad', kueche: 'Küche', wohnen: 'Wohnzimmer', schlafen: 'Bett', garten: 'Garten', garage: 'Garage', auto: 'Auto', schreibtisch: 'Büro', unterwegs: 'Bahnhof', sport: 'Sport' }, SEITE = [' Nord', ' Süd', ' West', ' Ost'];
async function linienplan(x) {
  const { alle, inhalte } = x, mein = gewaehlt(x), da = zeigbar(x), offen = (l) => ({ ...l, halte: l.halte.map(([ort, ids]) => [ort, ids.filter(da)]).filter(([, ids]) => ids.length) });
  const gut = LINIEN.map(offen).filter((l) => l.halte.length > 3 && verteile(mein, l.halte)), l = gut.length ? x.wahl('linie', gut) : RUNDE, frei = gut.length ? [] : runde(x, mein);
  const mehrfach = new Set(frei.filter((h) => h.wieder).map((h) => h.ort)), plaetze = gut.length ? besetze(x, mein, l.halte) : frei.map((h) => ({ id: h.id, ort: HALT[h.ort] + (mehrfach.has(h.ort) ? SEITE[h.wieder] : '') }));
  const halte = plaetze.map(({ ort, id }, n) => ({ id, ort, foto: freisteller(id), name: der(inhalte[id]), kann: x.text(`satz${n + 1}`, `${KANN[id]}.`), preis: preis(alle.get(id)) })), hook = x.text('haken', x.wahl('haken', l.hooks));
  return film({ ...x, p: null }, 'transit-map', {
    stueck: ['house', 'neugier', 'pop'], titelbild: 5.6, hook: hook.replace('|', ' '), produkte: halte.map((h) => alle.get(h.id)),
    szenen: [['haken', `${hook}.`, 2.3], ...halte.map((h, n) => [`halt${n}`, `${['Erster', 'Zweiter', 'Dritter', 'Vierter'][n]} Halt: ${h.ort}. ${h.name} ${h.kann}`, 3.3]), ['ende', PROFIL, 3.8]],
    cfg: { wort: l.wort, hook, halte, netz: x.z.mische(l.netz), ende: schluss(`${zahlwort[halte.length]} Helfer ${l.ende}`) }
  });
}
/** Fünf-Sekunden-Spiele: Befehl und Spielart je Produkt. Die drei freien Spiele gehen mit allem. */
const SPIELE = {
  76: ['Schneiden!', 'schneiden'], 77: ['Wiegen!', 'wiegen'], 85: ['Sprühen!', 'spruehen'], 86: ['Drücken!', 'kaffee'], 92: ['Kochen!', 'kochen'], 120: ['Drehen!', 'watte'],
  63: ['Pumpen!', 'pumpen'], 62: ['Fangen!', 'fangen'], 105: ['Abdecken!', 'abdecken'], 61: ['Einstecken!', 'stecken'], 93: ['Abspritzen!', 'waesche'], 111: ['Polieren!', 'waesche'],
  56: ['Dampfen!', 'dampf'], 119: ['Schrubben!', 'dampf'], 100: ['Putzen!', 'scheibe'], 101: ['Fleck weg!', 'polster'], 91: ['Baden!', 'bad'],
  57: ['Putzen!', 'zahnputz'], 90: ['Putzen!', 'zahnputz'], 84: ['Spülen!', 'zahnputz'], 60: ['Rasieren!', 'rasieren'], 98: ['Rasieren!', 'rasieren'], 81: ['Föhnen!', 'foehnen'],
  83: ['Licht an!', 'licht'], 87: ['Licht an!', 'licht'], 113: ['Licht an!', 'licht'], 78: ['Licht an!', 'licht'], 114: ['Licht an!', 'licht'], 95: ['Licht an!', 'licht'],
  96: ['Aufladen!', 'laden'], 97: ['Aufladen!', 'laden'], 65: ['Aufladen!', 'laden'], 68: ['Aufladen!', 'laden'], 110: ['Schrauben!', 'schrauben'], 58: ['Lockern!', 'lockern'], 112: ['Werfen!', 'katze']
};
const FREIE_SPIELE = [['Puzzeln!', 'puzzle'], ['Auspacken!', 'paket'], ['Merken!', 'karten']];
async function minispiele(x) {
  const { z, alle, inhalte } = x, mein = gewaehlt(x), da = zeigbar(x);
  // Meistens das Spiel des Produkts, ab und zu ein freies; in einem Film keins doppelt
  const besetzt = (ids) => { const weg = new Set(), l = []; for (const id of ids) { if (l.length === VIELE) break; const frei = z.mische(FREIE_SPIELE), art = (SPIELE[id] && (z() < .8 || weg.size > 1) ? [SPIELE[id], ...frei] : [...frei, SPIELE[id]]).filter(Boolean).find(([, a]) => !weg.has(a)); if (art) { weg.add(art[1]); l.push({ id, befehl: art[0], art: art[1] }); } } return l; };
  const sets = SETS.map((s) => ({ wort: s.wort, l: s.ids.filter(da) })).filter((s) => s.l.length >= VIELE && mein.every((id) => s.l.includes(id))), s = sets.length ? x.wahl('set', sets) : { wort: 'Alltagshelfer', l: [...alle.keys()].filter(da) };
  const spiele = besetzt([...mein, ...z.mische(s.l.filter((id) => !mein.includes(id)))]).map((q) => ({ ...q, foto: freisteller(q.id), name: der(inhalte[q.id]), preis: preis(alle.get(q.id)) })), folge = mein.length > 1 ? spiele : z.mische(spiele);
  const hook = x.text('haken', x.wahl('haken', ['Schaffst du|alle vier Spiele?', 'Vier Spiele.|Machst du mit?', 'Wie schnell|bist du?', 'Runde eins.|Bist du bereit?', 'Nicht blinzeln.|Es geht los!']));
  return film({ ...x, p: null }, 'microgame', {
    stueck: ['konsole', 'druck', 'pop'], titelbild: 1, hook: hook.replace('|', ' '), produkte: folge.map((q) => alle.get(q.id)),
    szenen: [['haken', hook, 2], ...folge.map((q, n) => [`spiel${n}`, `${q.befehl} ${q.name} ${KANN[q.id]}.`, 3.4]), ['ende', PROFIL, 3.6]],
    cfg: { wort: s.wort, hook: hook.includes('|') ? zweizeiler(hook) : ['Aufgepasst!', hook], spiele: folge, ende: schluss('Vier von vier!') }
  });
}
/** Fabrik: ein Werkstück, vier Stationen. Je Station die Produkte, die dasselbe tun; `tut` verändert das Werkstück. */
const FABRIKEN = [
  { fabrik: 'kueche', wort: 'Küchenhelfer', hooks: ['Vom Acker|bis auf den Tisch.', 'Hier entsteht|ein Abendessen.', 'Kochen,|aber am Fließband.'], ergebnis: 'Guten Appetit.', ende: 'Küchenhelfer', band: [['schneiden', [76], 'schnapp'], ['wiegen', [77], 'stellen'], ['oel', [85], 'dampf'], ['trinken', [86, 92, 120], 'giessen']] },
  { fabrik: 'mensch', wort: 'Fürs Bad', hooks: ['Montagmorgen.|Ab aufs Band.', 'So wird man|morgens fertig.', 'Einmal wach machen,|bitte.'], ergebnis: 'Bereit für Montag.', ende: 'Helfer fürs Bad', band: [['zaehne', [84, 57, 90], 'surren'], ['bart', [60, 98], 'surren'], ['haar', [81], 'wind'], ['brille', [91], 'blubb'], ['waage', [59], 'stellen']] },
  { fabrik: 'auto', wort: 'Autozubehör', hooks: ['Aus dreckig|wird Sonntagsauto.', 'Einmal alles|fürs Auto, bitte.', 'Rein dreckig,|raus glänzend.'], ergebnis: 'Wie frisch gekauft.', ende: 'Helfer fürs Auto', band: [['waschen', [93], 'platsch'], ['polieren', [111], 'surren'], ['pumpen', [63], 'luft'], ['verbinden', [61], 'klick'], ['halten', [62], 'schnapp'], ['abdecken', [105], 'fall']] }
];
/** Packstraße: geht mit allem. Das Werkstück ist ein leerer Karton, jede Station legt ein Produkt hinein. */
const PACKEN = { fabrik: 'paket', wort: 'Alltagshelfer', hooks: ['Passt das alles|in einen Karton?', 'Ein Karton.|Vier Wünsche.', 'Wer packt hier|für wen?', 'Leerer Karton.|Noch.'], ergebnis: 'Passt. Deckel zu.', ende: 'Helfer für zuhause' };
async function fabrik(x) {
  const { alle, inhalte } = x, mein = gewaehlt(x), da = zeigbar(x);
  const offen = FABRIKEN.map((f) => ({ ...f, band: f.band.map(([tut, ids, klang]) => [tut, ids.filter(da), klang]).filter(([, ids]) => ids.length) })).filter((f) => f.band.length > 2 && verteile(mein, f.band));
  const f = x.wahl('fabrik', offen.length ? [...offen, PACKEN] : [PACKEN]);
  const plaetze = f.band ? besetze(x, mein, f.band, f.band[0][0]) : runde(x, mein).map(({ id }) => ({ id, ort: 'packen', klang: 'karton' }));
  const stationen = plaetze.map(({ ort: tut, id, klang }, n) => ({ id, tut, klang, foto: freisteller(id), name: der(inhalte[id]), kann: x.text(`satz${n + 1}`, `${KANN[id]}.`), preis: preis(alle.get(id)) })), hook = x.text('haken', x.wahl('haken', f.hooks)), ergebnis = x.text('da', f.ergebnis);
  return film({ ...x, p: null }, 'assembly-line-diagram', {
    stueck: ['lofi', 'pop', 'neugier'], titelbild: 5, hook: hook.replace('|', ' '), produkte: stationen.map((s) => alle.get(s.id)),
    szenen: [['haken', hook, 2.1], ...stationen.map((s, n) => [`station${n}`, `${s.name} ${s.kann}`, 3]), ['fertig', ergebnis, 2], ['ende', PROFIL, 3.6]],
    cfg: { fabrik: f.fabrik, wort: f.wort, hook, ergebnis, trinken: { 86: 'kaffee', 92: 'tee', 120: 'watte' }[stationen.at(-1).id] || 'kaffee', stationen, ende: schluss(`${zahlwort[stationen.length]} ${f.ende}`) }
  });
}

module.exports = { VIELE, STILE: { 'silkscreen-poster': reiseplakat, 'transit-map': linienplan, microgame: minispiele, 'assembly-line-diagram': fabrik } };
