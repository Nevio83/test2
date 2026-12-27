// Marken-Filme: Ring-Spot und Marken-Video. Die Fotos sind von Hand ausgesucht (keine fremde Schrift im Bild). Wer Produkte wählt, sieht sie
// an den großen Stellen, als Freisteller auf hellem Grund.

const { spur, schlagVon, zeigbar, freisteller, freistellerDatei, masse, PROFIL } = require('./hilfen.js');

const spot = (n) => `/Marketing/cgi/spot/${n}.html`, lang = (satz, sonst) => (satz ? satz.dauer : sonst);
const ordner = (name, nr) => `produkt bilder/${name} bilder/${name} ${nr}.jpg`;
const UHR = ordner('3D-Holzpuzzle Tischuhr', '05'), KOCHER = ordner('Retro-Wasserkocher 1,7 l mit Thermometer', '01');

const LINSE = [
  [{ produkt: 107, src: UHR, zoom: 2.3, fx: .49, fy: .51, schlaege: 2 }, { produkt: 65, src: ordner('Kabelloses Ladepad', '06'), zoom: 1.22, schlaege: 1 }, { produkt: 106, zoom: 1.5, fx: .5, fy: .38, schlaege: 1 }],
  [{ produkt: 113, zoom: 2.7, fx: .41, fy: .62, schlaege: 2 }, { produkt: 92, zoom: 3.4, fx: .43, fy: .56, schlaege: 1 }, { produkt: 120, zoom: 1.9, fx: .52, fy: .3, schlaege: 1 }],
  [{ produkt: 92, zoom: 3.4, fx: .43, fy: .56, schlaege: 2 }, { produkt: 107, src: UHR, zoom: 2.3, fx: .49, fy: .51, schlaege: 1 }, { produkt: 65, src: ordner('Kabelloses Ladepad', '06'), zoom: 1.22, schlaege: 1 }]
];
const THEMEN = [
  [{ wort: 'Küche', produkt: 92, src: KOCHER, zoom: 1.1, fx: .45, fy: .5 }, { wort: 'Basteln', produkt: 107, src: UHR, zoom: 1.1, fx: .5, fy: .5 }, { wort: 'Licht', produkt: 83, src: 'images/nacht-83.jpg', zoom: 1.05, fx: .5, fy: .35 }],
  [{ wort: 'Büro', produkt: 118, zoom: 1.1, fx: .5, fy: .5 }, { wort: 'Küche', produkt: 116, zoom: 1.1, fx: .5, fy: .5 }, { wort: 'Party', produkt: 114, src: 'images/nacht-114.jpg', zoom: 1.05, fx: .5, fy: .45 }],
  [{ wort: 'Basteln', produkt: 108, zoom: 1.15, fx: .5, fy: .52 }, { wort: 'Bad', produkt: 117, zoom: 1.1, fx: .48, fy: .5 }, { wort: 'Licht', produkt: 83, src: 'images/nacht-83.jpg', zoom: 1.05, fx: .5, fy: .35 }]
];
const WAND = [85, 56, 86, 110, 107, 71, 65, 114, 63, 106, 84, 108, 113, 95, 103, 92, 96, 101, 116, 117, 118, 120, 76, 97];

/** Freisteller als Foto (lib/studio.js), ganz oder nah an der Einzelheit aus dem Rätsel. */
function studiofoto(id, i, nah) {
  const [w, h] = masse(freistellerDatei(id)), k = .8 / Math.max(w, h), [u, v] = i.detail;
  return { produkt: id, src: freisteller(id), frei: true, ...(nah ? { zoom: 2.1, fx: .5 + (u / 100 - .5) * w * k, fy: .5 + (v / 100 - .5) * h * k } : { zoom: 1.02, fx: .5, fy: .5 }) };
}
const ORTE = {
  bad: ['Bad', 'Pflege'], sport: ['Auszeit', 'Sport'], auto: ['Auto', 'Fahrt'], garage: ['Werkstatt', 'Garage'], schreibtisch: ['Büro', 'Technik'], wohnen: ['Wohnen', 'Alltag'], kueche: ['Küche', 'Kochen'],
  schlafen: ['Abend', 'Licht'], garten: ['Garten', 'Draußen'], unterwegs: ['Unterwegs', 'Reise']
};

/** Drei Bilder: erst das Gewählte, dann die der Gruppe n. Was gerade nicht zu kaufen ist, macht einem Bild aus den anderen Gruppen Platz. */
function dreier(gruppen, n, da, eigene = []) {
  const topf = [...gruppen.slice(n), ...gruppen.slice(0, n)].flat(), l = eigene.slice(0, 3);
  for (const x of [...topf.filter((q) => da(q.produkt)), ...topf]) if (l.length < 3 && !l.some((q) => q.produkt === x.produkt || (x.wort && q.wort === x.wort))) l.push(x);
  return l.map((x, i) => (gruppen[n][i].schlaege ? { ...x, schlaege: gruppen[n][i].schlaege } : x));
}

async function ring(x) {
  const { ps, z, sage, inhalte } = x, stueck = x.stueck('neugier', 'house', 'pop', 'lofi'), B = schlagVon(stueck), da = zeigbar(x), mein = ps.slice(0, 3), worte = new Set();
  const wort = ({ id }) => { const w = [...ORTE[inhalte[id].ort], 'Zuhause'].find((q) => !worte.has(q)); worte.add(w); return w; };
  const themen = dreier(THEMEN, x.wahl('themen', [0, 1, 2]), da, mein.map((p) => ({ wort: wort(p), ...studiofoto(p.id, inhalte[p.id]) })));
  // Der Ring sitzt im einzigen O der Überschrift
  const passt = (t) => { const l = t.toUpperCase().split('|'); return l.length <= 3 && l.some((q) => /O/.test(q)) && l.every((q) => q.length < 15 && (q.match(/O/g) || []).length < 2); };
  const vorgabe = x.wahl('haken', ['Was|fehlt|noch?', 'Womit|fängst|du an?', 'Schon|gesehen?', 'Was soll|es sein?']), eigen = x.text('haken', vorgabe), hook = passt(eigen) ? eigen : vorgabe;
  const wandText = x.text('zeile', 'Such dir was aus.'), satz = x.text('da', 'Praktisches für zuhause.');
  const s = [await sage(hook.replace(/\|/g, ' ')), await sage(wandText)], reden = [];
  for (const t of themen) reden.push(await sage(`${t.wort}.`));
  const s3 = await sage('Kommt zu dir.'), s4 = await sage('In drei bis acht Werktagen.'), s5 = await sage(`${satz} ${PROFIL}`), ende = 18 * B;
  // Die Lupe hält über den Kacheln 0, 8 und 9
  const wand = z.mische(WAND.filter((id) => da(id) && !mein.some((p) => p.id === id))).slice(0, 15).map((produkt) => ({ produkt }));
  mein.forEach((p, n) => { wand[[0, 8, 9][n]] = studiofoto(p.id, inhalte[p.id]); });
  return {
    vorlage: spot('ring'), musik: { stueck }, titelbild: .8, hook: hook.replace(/\|/g, ' '), titel: 'Ring-Spot', produkte: mein,
    cfg: {
      schlag: B, wort: 'Maios Shop', hook: hook.toUpperCase().split('|'), hook_fotos: dreier(LINSE, x.wahl('linse', [0, 1, 2]), da, mein.map((p) => studiofoto(p.id, inhalte[p.id], true))), wand_text: wandText, wand, wand_ziele: [0, 8, 9], themen, paket_text: ['KOMMT', 'ZU DIR.'],
      zeit: { von: 3, bis: 8, wort: 'Werktage', zeile: 'ab Lager Deutschland' }, ende: { satz, knopf: 'maiosshop.com', zeile1: 'Link im Profil', zeile2: 'Versandkostenfrei in Deutschland' }
    },
    sprache: spur([.12, s[0]], [4 * B + .1, s[1]], ...reden.map((w, k) => [(8 + 2 * k) * B + .1, w]), [ende + .05, s3], [ende + 4 * B + .1, s4], [ende + 8 * B + .5, s5])
  };
}

// Räume: Schild, Zeichen, gesprochener Satz und Fotos aus WAND
const RAEUME = {
  licht: ['LICHT IM HAUS', 'lampe', 'Licht im Haus.', [['images/nacht-83.jpg', 83], ['studio', 95], [null, 113], ['images/nacht-114.jpg', 114]]], kueche: ['IN DER KÜCHE', 'tasse', 'In der Küche.', [[KOCHER, 92], [null, 116], [null, 85], [null, 86], ['studio', 76], [null, 120]]],
  bad: ['IM BAD', 'funkeln', 'Im Bad.', [[null, 117], [null, 84], [null, 56]]], unterwegs: ['UNTERWEGS', 'pin', 'Und unterwegs.', [[null, 97], [null, 63], ['studio', 96], ['studio', 103]]],
  schreibtisch: ['AM SCHREIBTISCH', 'lampe', 'Am Schreibtisch.', [[null, 118], ['studio', 71], ['studio', 95], [null, 108]]], garage: ['IN DER WERKSTATT', 'funkeln', 'In der Werkstatt.', [['studio', 110], ['studio', 78]]],
  wohnen: ['IM WOHNZIMMER', 'lampe', 'Im Wohnzimmer.', [['studio', 101], ['images/nacht-114.jpg', 114], [null, 107]]], garten: ['IM GARTEN', 'funkeln', 'Im Garten.', [[null, 86], ['studio', 93]]],
  sport: ['ZEIT FÜR DICH', 'funkeln', 'Zeit für dich.', [['studio', 58], ['studio', 106]]], auto: ['IM AUTO', 'pin', 'Im Auto.', [['studio', 63], ['studio', 105]]]
};
const RUNDGANG = [['licht', 'kueche', 'bad', 'unterwegs'], ['kueche', 'schreibtisch', 'garage', 'sport'], ['wohnen', 'licht', 'garten', 'bad'], ['schreibtisch', 'kueche', 'sport', 'unterwegs'], ['licht', 'wohnen', 'garage', 'garten']];
const ANFANG = [
  ['Jeder hat ein Zuhause.', 'Draußen wird es dunkel.', 17], ['Kurz vor fünf.', 'Die Lichter gehen an.', 17], ['Der Schlüssel dreht sich.', 'Endlich zuhause.', 18], ['Die Schuhe sind aus.', 'Der Abend gehört dir.', 19],
  ['Das Handy ist stumm.', 'Jetzt wird es gemütlich.', 20]
];
const VIELE = 4;

async function vision(x) {
  const { ps, sage, alle, inhalte } = x, mein = ps.slice(0, VIELE), da = zeigbar(x), offen = (fotos) => { const l = fotos.filter(([, id]) => da(id)); return l.length ? l : fotos; };
  const bild = (f) => (!Array.isArray(f) ? f : f[0] === 'studio' ? studiofoto(f[1], inhalte[f[1]]) : { src: f[0] || alle.get(f[1]).image, produkt: f[1] }), stueck = x.stueck('house', 'pop', 'neugier', 'druck'), B = schlagVon(stueck), T = 4 * B, v = x.wahl('fotos', [0, 1, 2]);
  /** Verteilt die Schläge auf die Fotos, die ersten stehen länger. */
  const verteilt = (fotos, schlaege) => fotos.map((f, n) => ({ ...bild(f), schlaege: Math.floor(schlaege / fotos.length) + (n < schlaege % fotos.length ? 1 : 0) }));
  const [a, b, stunde] = x.wahl('haken', ANFANG), eins = x.text('haken', a).replace(/\|/g, ' '), zwei = x.text('lage', b), satz = x.text('da', 'Für jedes Zuhause.');
  // Die Räume der gewählten Produkte zuerst, dann der Rundgang
  const raum = (id) => ({ schlafen: 'licht' }[inhalte[id].ort] || inhalte[id].ort), raeume = [...new Set([...mein.map((p) => raum(p.id)), ...x.wahl('rundgang', RUNDGANG)])].slice(0, 4);
  const s1 = await sage(eins), s2 = await sage(zwei), s3 = await sage('Jedes Zuhause ein Stück besser.'), r = [];
  for (const n of raeume) r.push(await sage(RAEUME[n][2]));
  const s4 = await sage(`${satz} ${PROFIL}`), schlaege = Math.max(6, Math.ceil((lang(s4, 0) + 1) / B));
  const kategorien = raeume.map((n, k) => {
    const [name, icon, , fotos] = RAEUME[n], eigene = mein.filter((p) => raum(p.id) === n).map((p) => studiofoto(p.id, inhalte[p.id])), andere = offen(fotos).filter(([, id]) => !mein.some((p) => p.id === id)), ab = v % Math.max(1, andere.length);
    const viele = k === 0 ? 4 : k === 1 ? 2 : 1;                    // so viele Fotos passen in die Schläge des Raums
    return { name, icon, fotos: verteilt([...eigene, ...andere.slice(ab), ...andere.slice(0, ab)].slice(0, viele), k < 2 ? 4 : 2) };
  });
  return {
    vorlage: spot('vision'), musik: { stueck }, titelbild: 3 * T + .6, hook: eins, titel: 'Marken-Video', produkte: mein,
    cfg: {
      schlag: B, wort: 'Maios Shop', hook: [eins, zwei].map((t) => t.toUpperCase()), uhr: { klein: 'HEUTE', zeiten: [`${stunde - 1}:58`, `${stunde - 1}:59`, `${stunde}:00`] }, vision: ['UNSERE VISION', 'JEDES ZUHAUSE', 'EIN STÜCK BESSER.'], kategorien,
      ende: { satz: satz.toUpperCase(), marke: 'MAIOS', zeile1: 'maiosshop.com · Link im Profil', zeile2: 'Versandkostenfrei in Deutschland', schlaege }
    },
    sprache: spur([.1, s1], [T + .1, s2], [2 * T + .15, s3], [3 * T + .1, r[0]], [4 * T + .1, r[1]], [5 * T + .05, r[2]], [5.5 * T + .05, r[3]], [6 * T + .3, s4])
  };
}

module.exports = { ring, vision };
