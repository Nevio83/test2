// Marken-Filme ohne einzelnes Produkt: Ring-Spot und Marken-Video. Die Fotos sind von Hand ausgesucht (keine fremde Schrift im Bild).

const { spur, schlagVon, zeigbar, PROFIL } = require('./hilfen.js');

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

/** Die drei Bilder der Gruppe n. Was gerade nicht zu kaufen ist, macht einem Bild aus den anderen Gruppen Platz. */
function dreier(gruppen, n, da) {
  const topf = [...gruppen.slice(n), ...gruppen.slice(0, n)].flat(), l = [];
  for (const x of [...topf.filter((q) => da(q.produkt)), ...topf]) if (l.length < 3 && !l.some((q) => q.produkt === x.produkt || (x.wort && q.wort === x.wort))) l.push(x);
  return l.map((x, i) => (x.schlaege ? { ...x, schlaege: gruppen[n][i].schlaege } : x));
}

async function ring({ saat, z, sage, alle, inhalte }) {
  const n = (saat - 1) % 3, B = schlagVon('neugier'), da = zeigbar({ alle, inhalte }), themen = dreier(THEMEN, n, da);
  const s = [await sage('Was fehlt noch?'), await sage('Such dir was aus.')], worte = [];
  for (const t of themen) worte.push(await sage(`${t.wort}.`));
  const s3 = await sage('Kommt zu dir.'), s4 = await sage('In drei bis acht Werktagen.'), s5 = await sage(`Praktisches für zuhause. ${PROFIL}`);
  const wand = z.mische(WAND.filter(da)).slice(0, 15).map((produkt) => ({ produkt })), wort = 14 * B + 4 * B;
  return {
    vorlage: spot('ring'), musik: { stueck: 'neugier' }, titelbild: .8, hook: 'Was fehlt noch?', titel: 'Ring-Spot', produkte: [],
    cfg: {
      schlag: B, wort: 'Maios Shop', hook: ['WAS', 'FEHLT', 'NOCH?'], hook_fotos: dreier(LINSE, n, da), wand_text: 'Such dir was aus.', wand, wand_ziele: [0, 8, 9], themen, paket_text: ['KOMMT', 'ZU DIR.'],
      zeit: { von: 3, bis: 8, wort: 'Werktage', zeile: 'ab Lager Deutschland' }, ende: { satz: 'Praktisches für zuhause.', knopf: 'maiosshop.com', zeile1: 'Link im Profil', zeile2: 'Versandkostenfrei in Deutschland' }
    },
    sprache: spur([.12, s[0]], [4 * B + .1, s[1]], ...worte.map((w, k) => [(8 + 2 * k) * B + .1, w]), [wort + .05, s3], [wort + 4 * B + .1, s4], [wort + 8 * B + .5, s5])
  };
}

const RAEUME = [
  ['LICHT IM HAUS', 'lampe', 'Licht im Haus.', [['images/nacht-83.jpg', 83], [null, 95], [null, 113], ['images/nacht-114.jpg', 114]]],
  ['IN DER KÜCHE', 'tasse', 'In der Küche.', [[KOCHER, 92], [null, 116], [null, 85], [null, 86]]],
  ['IM BAD', 'funkeln', 'Im Bad.', [[null, 117], [null, 84]]],
  ['UNTERWEGS', 'pin', 'Und unterwegs.', [[null, 97], [null, 63]]]
];
async function vision({ saat, sage, alle, inhalte }) {
  const da = zeigbar({ alle, inhalte }), offen = (fotos) => { const l = fotos.filter(([, id]) => da(id)); return l.length ? l : fotos; }, abFoto = (fotos, n) => offen([...fotos.slice(n), ...fotos.slice(0, n)]);
  /** Verteilt die Schläge auf die Fotos, die ersten stehen länger. */
  const verteilt = (fotos, schlaege) => fotos.map((f, n) => ({ ...bild(f), schlaege: Math.floor(schlaege / fotos.length) + (n < schlaege % fotos.length ? 1 : 0) }));
  const B = schlagVon('house'), T = 4 * B, v = (saat - 1) % 2, bild = ([src, id]) => ({ src: src || alle.get(id).image, produkt: id });
  const hook = [['JEDER HAT EIN ZUHAUSE.', 'DRAUSSEN WIRD ES DUNKEL.', 'Jeder hat ein Zuhause.', 'Draußen wird es dunkel.'], ['SECHZEHN UHR ACHTUNDFÜNFZIG.', 'DIE LICHTER GEHEN AN.', 'Sechzehn Uhr achtundfünfzig.', 'Die Lichter gehen an.']][v];
  const s1 = await sage(hook[2]), s2 = await sage(hook[3]), s3 = await sage('Jedes Zuhause ein Stück besser.'), r = [];
  for (const [, , satz] of RAEUME) r.push(await sage(satz));
  const s4 = await sage(`Für jedes Zuhause. ${PROFIL}`), schlaege = Math.max(6, Math.ceil((lang(s4, 0) + 1) / B));
  const kategorien = RAEUME.map(([name, icon, , fotos], k) => {
    const nimm = k === 0 ? verteilt(offen(fotos), 4) : k === 1 ? verteilt(abFoto(fotos, 2 * v).slice(0, 2), 4) : verteilt(abFoto(fotos, v).slice(0, 1), 2);
    return { name, icon, fotos: nimm };
  });
  return {
    vorlage: spot('vision'), musik: { stueck: 'house' }, titelbild: 3 * T + .6, hook: hook[2], titel: 'Marken-Video', produkte: [],
    cfg: {
      schlag: B, wort: 'Maios Shop', hook: hook.slice(0, 2), uhr: { klein: 'HEUTE', zeiten: ['16:58', '16:59', '17:00'] }, vision: ['UNSERE VISION', 'JEDES ZUHAUSE', 'EIN STÜCK BESSER.'], kategorien,
      ende: { satz: 'FÜR JEDES ZUHAUSE.', marke: 'MAIOS', zeile1: 'maiosshop.com · Link im Profil', zeile2: 'Versandkostenfrei in Deutschland', schlaege }
    },
    sprache: spur([.1, s1], [T + .1, s2], [2 * T + .15, s3], [3 * T + .1, r[0]], [4 * T + .1, r[1]], [5 * T + .05, r[2]], [5.5 * T + .05, r[3]], [6 * T + .3, s4])
  };
}

module.exports = { ring, vision };
