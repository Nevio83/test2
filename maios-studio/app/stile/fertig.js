// Die fertigen Stile: Jeder macht aus Produkt und Texten die Einstellungen für seine Vorlage in Marketing/cgi/spot.

const { spur, PROFIL, schlagVon, ende, preis, freisteller, freistellerDatei, masse, flach, aufSchlag, textBreite, farbenVon, lieferzeit } = require('./hilfen.js');
const { farbwelt } = require('./farben.js');
const { zeichen } = require('./zeichen.js');
const { KANN, auswahl } = require('./sets.js');
const RAETSEL = require('./raetsel.js');

const spot = (n) => `/Marketing/cgi/spot/${n}.html`;
const SCHRIFT = '/studio/schriften/';
const HAND = { schriften: [['Hand', `${SCHRIFT}patrick-hand-400.woff2`], ['Maschine', `${SCHRIFT}courier-prime-700.woff2`]], handschrift: 'Hand', schreibmaschine: 'Maschine' };

/** Dauer eines gesprochenen Satzes, ohne Stimme der Ersatzwert. */
const lang = (satz, sonst) => (satz ? satz.dauer : sonst);

// ---------- Ausbruch ----------

const KLEBER = [
  [[86, 985, -6], [390, 1115, 4], [80, 1245, -3], [420, 1385, 5]], [[470, 975, 5], [70, 1110, -4], [430, 1250, 3], [90, 1385, -5]],
  [[70, 1000, -3], [300, 1130, 3], [500, 1262, -4], [240, 1395, 2]], [[480, 1005, -4], [270, 1130, 3], [70, 1262, -5], [330, 1390, 3]]
];
/** Aufkleber rund ums Produkt: Breite schätzen, damit nichts in die rechte Sperrzone ragt. */
function kleber(texte, platz) {
  return texte.map((text, n) => {
    const breite = textBreite(text, 42) + 56, [x, y, dreh] = platz[n];
    return { text, x: Math.round(Math.max(40, Math.min(x, 905 - breite))), y, dreh };
  });
}

async function ausbruch(x) {
  const { p, i, hook, sage } = x, stueck = x.stueck('druck', 'house', 'pop', 'neugier'), schlag = schlagVon(stueck), [b, h] = masse(freistellerDatei(p.id));
  const s1 = await sage(flach(hook)), s2 = await sage(i.sagt[0]), s3 = await sage(i.sagt[1]), s4 = await sage(PROFIL);
  const snap = aufSchlag(Math.max(2.9, s1 ? s1.dauer + .45 : 0), schlag), ab2 = snap + .4;
  const rede = s2 ? .4 + s2.dauer + .25 + s3.dauer + .2 : 0, abstand = Math.max(schlag * 1.5, (rede - .18 - 1.2 - 1.3) / 4);
  const T_ende = snap + .18 + 1.2 + 4 * abstand + 1.3;
  return {
    vorlage: spot('ausbruch'), musik: { stueck }, titelbild: snap + 1.1, crf: 17,
    cfg: {
      produkt: p.id, produktwort: i.wort, foto: freisteller(p.id), texte: { hook }, kleber: kleber(i.fakten, x.wahl('kleber', KLEBER)), ende: ende(p),
      produkt_breite: Math.round(Math.min(640, 800 * b / h)), zeiten: { snap, abstand, t_ende: T_ende }
    },
    sprache: s1 ? [{ ab: .1, satz: s1 }, { ab: ab2, satz: s2 }, { ab: ab2 + s2.dauer + .25, satz: s3 }, { ab: T_ende + .5, satz: s4 }] : []
  };
}

// ---------- Produktkarte, Zoom-Rätsel, Fallakte, Karten mischen (spot.html) ----------

/** Zahl aus den Inhalten für den Zähler: „40.000“, „17,5“ oder „IPX7“. */
function zaehler([zahl, einheit, wofuer]) {
  const label = einheit ? `${einheit === 'l' ? 'Liter' : einheit}|${wofuer}` : wofuer;
  if (!/^[\d.,]+$/.test(zahl)) return { wert: 1, text: zahl, label };
  const komma = zahl.split(',')[1];
  return { wert: Number(zahl.replace(/\./g, '').replace(',', '.')), stellen: komma ? komma.length : 0, label };
}
/** Angaben stehen wörtlich in products.json, auf dem Schirm beginnen sie groß. */
const gross = (t) => t[0].toUpperCase() + t.slice(1);
const begleiter = (id, platz, farbe) => ({ held: freisteller(id, farbe), held_pos: platz });
const schluss = (p, i, dauer, farbe) => ({ typ: 'ende', dauer, wort: p.name, preis: preis(p), versatz: 100, ...begleiter(p.id, [465, 805, 700, 500], farbe) });

/** Was nach dem Einstieg kommt: Angaben zum Abhaken, eine Zahl, die hochläuft, oder eine Einzelheit ganz nah. */
const SZENE = {
  haken: ({ p, i }, dauer, farbe, ab = 0) => ({ typ: 'nutzen', dauer, zeilen: i.fakten.slice(ab, ab + 3).map(gross), takt: Math.min(1.1, (dauer - 1) / 3), oben_y: 380, abstand: 126, ...begleiter(p.id, [465, 1500, 800, 700], farbe) }),
  zahl: ({ p, i }, dauer, farbe) => ({ typ: 'zahl', dauer, ...zaehler(i.zahlen[0]), zaehl: 1.1, versatz: -230, ...begleiter(p.id, [465, 1505, 760, 440], farbe) }),
  nah: (x, dauer, farbe) => {
    const [u, v, was] = x.wahl('nah', x.i.teile, 'produkt');
    return { typ: 'raetsel', dauer, foto: freisteller(x.p.id, farbe), frei: true, fokus: [u, v], zoom: [2.6, 2.1], aufloesung: Math.min(1.1, dauer - 1.4), antwort: gross(was).replace(/(\S+)$/, '*$1*') };
  }
};

async function produktkarte(x) {
  const { p, i, hook, sage } = x;
  const w = farbwelt(x), stueck = x.stueck('pop', 'house', 'lofi', 'neugier'), schlag = schlagVon(stueck);
  const s1 = await sage(flach(hook)), s2 = await sage(i.sagt[0]), s3 = await sage(i.sagt[1]), s4 = await sage(PROFIL), [erst, dann] = x.wahl('ablauf', [['haken', 'zahl'], ['nah', 'haken'], ['zahl', 'haken'], ['nah', 'zahl']]);
  const a = aufSchlag(Math.max(3 * x.mal, lang(s1, 0) + .5), schlag), b = aufSchlag(Math.max(3 * x.mal, lang(s2, 0) + .35), schlag), c = aufSchlag(Math.max((dann === 'haken' ? 3 : 2.5) * x.mal, lang(s3, 0) + .3), schlag);
  return {
    vorlage: spot('spot'), musik: { stueck }, titelbild: 1.2,
    cfg: {
      wort: i.wort, oben: hook, oben_bis: a, farbe: w.akz, hintergrund: w.hell,
      szenen: [
        { typ: 'karte', dauer: a, foto: freisteller(p.id), frei: true, name: p.name, nutzen: gross(i.fakten[0]), sofort: true, tap: Math.min(1.5, a - 1.2) },
        SZENE[erst](x, b, 0, 1), SZENE[dann](x, c, 0, 1),
        schluss(p, i, Math.max(3, lang(s4, 0) + 1.1))
      ]
    },
    sprache: spur([.12, s1], [a + .1, s2], [a + b + .05, s3], [a + b + c + .45, s4])
  };
}

async function raetsel(x) {
  const { p, i, sage } = x, w = farbwelt(x), stueck = x.stueck('neugier', 'lofi', 'pop'), schlag = schlagVon(stueck);
  const [u, v, zoom, frage0, a1, a2, antwort0, geheim] = x.wahl('raetsel', [i.detail, RAETSEL[p.id]], 'produkt'), nach = x.wahl('ablauf', ['haken', 'zahl']);
  const frage = x.text('frage', frage0), f1 = x.text('tipp1', a1), f2 = x.text('tipp2', a2), antwort = x.text('antwort', antwort0);
  const s1 = await sage(frage), s2 = await sage(f1), s3 = await sage(f2), s4 = await sage(flach(antwort)), s5 = await sage(i.sagt[0]), s6 = await sage(PROFIL);
  const t1 = .12 + lang(s1, 1) + .2, t2 = t1 + lang(s2, .6) + .25, auf = aufSchlag(Math.max(3.1 * x.mal, t2 + lang(s3, .6) + .3), schlag);
  const a = aufSchlag(auf + Math.max(2 * x.mal, lang(s4, 0) + .9), schlag), b = aufSchlag(Math.max(3 * x.mal, lang(s5, 0) + .35), schlag);
  return {
    vorlage: spot('spot'), musik: { stueck }, titelbild: .5, hook: frage,
    cfg: {
      wort: i.wort, oben: frage, oben_bis: a, farbe: w.akz, hintergrund: w.hell, ...(geheim ? { wort_ab: auf + .2 } : {}), passe: [['.rant', 780], ['.oben', 800]],
      szenen: [
        { typ: 'raetsel', dauer: a, foto: freisteller(p.id), frei: true, fokus: [u, v], zoom: [zoom * 1.3, zoom * .95], aufloesung: auf, tipps: [[f1, t1, t1 + lang(s2, .6) + .02], [f2, t2, t2 + lang(s3, .6) + .02]], antwort },
        SZENE[nach](x, b),
        schluss(p, i, Math.max(3, lang(s6, 0) + 1.1))
      ]
    },
    sprache: spur([.12, s1], [t1, s2], [t2, s3], [auf + .25, s4], [a + .1, s5], [a + b + .45, s6])
  };
}

async function akte(x) {
  const { p, i, sage } = x, stueck = x.stueck('neugier', 'nacht', 'lofi', 'druck'), schlag = schlagVon(stueck), nr = String(p.id).padStart(3, '0'), [kopf0, ...vier0] = i.vier, vier = x.wahl('orte', [vier0, [2, 0, 3, 1].map((n) => vier0[n]), [1, 3, 0, 2].map((n) => vier0[n])]);
  const kopf = x.text('haken', x.wahl('haken', [kopf0, ...i.hooks.map(flach).filter((h) => h.length < 34)], 'produkt')), [u, v] = x.wahl('beweis', [i.detail, ...i.teile], 'produkt'), geloest = x.wahl('stempel', ['Fall gelöst', 'Überführt', 'Geklärt']);
  const s1 = await sage(flach(kopf)), s2 = await sage(i.sagt[0]), s3 = await sage(i.sagt[1]), s4 = await sage(`${geloest}.`), s5 = await sage(PROFIL);
  const A = aufSchlag(Math.max(2.6 * x.mal, lang(s1, 0) + .4), schlag), B = Math.max(4.2 * x.mal, lang(s2, 0) + .3), C = aufSchlag(A + B, schlag), D = aufSchlag(C + Math.max(2.1 * x.mal, lang(s3, 0) + .3), schlag), F = aufSchlag(D + 1.5, schlag);
  // Lupe auf die gleiche Stelle wie im Rätsel: Prozent des Freistellers in Prozent des Polaroids umrechnen
  const [b, h] = masse(freistellerDatei(p.id)), k = 86 / Math.max(b, h), lupe = [50 + (u - 50) * .8 / 100 * b * k, 50 + (v - 50) * .9 / 100 * h * k];
  const platz = x.wahl('zettel', [[[30, 1080, -4], [250, 1150, 3], [470, 1095, -2], [690, 1160, 4]], [[30, 1160, 3], [250, 1085, -3], [470, 1160, 4], [690, 1090, -2]]]), takt = (B - .9) / 4;
  return {
    vorlage: spot('spot'), musik: { stueck }, titelbild: C - .6, hook: flach(kopf),
    cfg: {
      ...HAND, wort: i.wort, oben: kopf, farbe: '#C8262B', hintergrund: ['#B07F4F', '#8E6238'], zeichen: Object.fromEntries(vier.map(([, z]) => [z, zeichen(z)])),
      passe: [['.ak-karte .ak-hand', 176], ['.ak-preis .nm', 430]],
      szenen: [{
        typ: 'akte', dauer: F + Math.max(3, lang(s5, 0) + 1.2), foto: freisteller(p.id), frei: true, fall: `FALL Nr. ${nr}`, schild: { x: 455, y: 372, w: 320, h: 66, rot: 4 },
        polaroid: { x: 235, y: 440, w: 460, h: 560, rot: -2.5, text: `Beweisstück ${x.wahl('stueck', ['A', 'B', 'C', 'D'])}` }, lupe, orte: vier.map(([n, z], j) => [n, z, ...platz[j]]),
        faden_ab: A + .2, faden_takt: takt, hinweise: [['HINWEIS 1', `${gross(i.fakten[0])}.`, 150, 2100, -2, C + .1], ['HINWEIS 2', `${gross(i.fakten[1])}.`, 230, 2290, 2, C + .1 + (D - C) * .42]], cps: 34,
        stempel: geloest, stempel_pos: { x: 470, y: 968, rot: -5 }, t_stempel: D + .3, akte_kopf: `AKTE ${nr} · GESCHLOSSEN`, akte_pos: { x: 1300, y: 560 }, t_akte: F + .1, name: p.name, preis: preis(p),
        kamera: [[0, 465, 720, 1.45, 1.36], [A, 465, 900, 1, 1.03], [A + .2 + takt * 1.1, 250, 1180, 1.42, 1.48], [A + .2 + takt * 2.9, 690, 1190, 1.42, 1.48], [C, 490, 2270, 1.24, 1.28], [D, 465, 905, 1.05, 1.08], [F, 1680, 920, 1, 1.02]]
      }]
    },
    sprache: spur([.12, s1], [A + .1, s2], [C + .1, s3], [D + .35, s4], [F + .5, s5])
  };
}

async function mischen(x) {
  const { p, i, sage, z, alle, inhalte } = x;
  const stueck = x.stueck('pop', 'neugier', 'house', 'lofi'), schlag = schlagVon(stueck), w = farbwelt(x), farben = farbenVon(p), nach = x.wahl('ablauf', ['haken', 'zahl', 'nah']), den = { der: 'den', die: 'die', das: 'das' }[i.der];
  let karten, ziel, name, oben, frage, danach;
  if (farben.length >= 3) {                                        // drei Farben desselben Produkts
    const drei = z.mische(farben).slice(0, 3);
    ziel = drei.findIndex((f) => !/schwarz|weiß/i.test(f.name));
    if (ziel < 0) ziel = 1;
    name = drei[ziel].name;
    karten = drei.map((f) => [f.name, freisteller(p.id, f.nr), [50, 50], 1]);
    const bei = name.toLowerCase().replace(/([^e])$/, '$1e'), welche = `${den} ${/rosa|pink|creme/i.test(name) ? name.toLowerCase() : i.der === 'der' ? `${bei}n` : bei}`;
    oben = x.wahl('blick', [`Behalt ${welche}|${i.wort} im Blick.`, `Folge ${name}.|Nicht blinzeln.`, `Wetten, du findest|${name} nicht?`]);
    frage = `Wo ist ${name}?`;
  } else {                                                         // drei Produkte, die zusammenpassen
    const andere = z.mische([...alle.values()].filter((q) => q.id !== p.id && inhalte[q.id] && q.category === p.category && inhalte[q.id].wort !== i.wort)).slice(0, 2);
    ziel = 1;
    const drei = [andere[0], p, andere[1]];
    karten = drei.map((q) => [inhalte[q.id].wort, freisteller(q.id), [50, 50], 1]);
    oben = x.wahl('blick', [`Behalt ${den} ${i.wort}|im Blick.`, `Nicht blinzeln.|Wohin geht ${i.der} ${i.wort}?`, `Wetten, du findest|${den} ${i.wort} nicht?`]);
    frage = `Wo ist ${i.der} ${i.wort}?`;
  }
  oben = x.text('haken', oben);
  frage = x.text('frage', frage);
  danach = `Hattest du ${i.der === 'das' && farben.length < 3 ? 'es' : i.der === 'der' ? 'ihn' : 'sie'}?`;
  const s1 = await sage(flach(oben)), s2 = await sage(frage), s3 = await sage(danach), s4 = await sage(i.sagt[0]), s5 = await sage(PROFIL);
  const farbe = farben.length >= 3 ? farben.find((f) => f.name === name).nr : 0, zu = Math.max(1.5 * x.mal, lang(s1, 0) + .15), ab = aufSchlag(zu + .4, schlag), paare = [[1, 2], [0, 1], [2, 0], [0, 1], [1, 2], [0, 2]], tausch = z.mische(paare).slice(0, 5), td = schlag - .04;
  // Zweimal hintereinander dasselbe Paar wäre kein Mischen
  for (let j = 1; j < tausch.length; j++) if (tausch[j].slice().sort().join() === tausch[j - 1].slice().sort().join()) tausch[j] = [(tausch[j - 1][0]), 3 - tausch[j - 1][0] - tausch[j - 1][1]];
  const fr = ab + 5 * schlag + .1, auf = fr + Math.max(1.4 * x.mal, lang(s2, 0) + .5), a = aufSchlag(auf + Math.max(1.8 * x.mal, lang(s3, 0) + 1.1), schlag), b = aufSchlag(Math.max(3 * x.mal, lang(s4, 0) + .35), schlag);
  return {
    vorlage: spot('spot'), musik: { stueck }, titelbild: fr + .6, hook: flach(oben), produkte: [p],
    cfg: {
      wort: i.wort, oben, oben_bis: a, farbe: w.akz, hintergrund: w.hell, passe: [['.mn', 268, true], ['.mfrage', 800]],
      szenen: [
        { typ: 'mischen', frei: true, dauer: a, karten, ziel, zu, tausch, tausch_ab: ab, tausch_dauer: td, auf, frage, danach, schnitte: [[0, 1, 0, 0], [ab + 2.5 * schlag, 1.08, 0, 10], [auf - .15, 1, 0, -15]] },
        SZENE[nach](x, b, farbe),
        schluss(p, i, Math.max(3, lang(s5, 0) + 1.1), farbe)
      ]
    },
    sprache: spur([.12, s1], [fr + .1, s2], [auf + .75, s3], [a + .1, s4], [a + b + .45, s5])
  };
}

// ---------- Shop: Lieferweg, Warenkorb-Knopf ----------

const Der = { der: 'Der', die: 'Die', das: 'Das' }, er = { der: 'er', die: 'sie', das: 'es' };

const STADT = [21, 7, 33, 12, 45, 58, 64, 90];

async function route(x) {
  const { p, i, sage } = x, stueck = x.stueck('nacht', 'lofi', 'neugier', 'house');
  const hook = x.text('haken', x.wahl('haken', ['Dein Paket nimmt|die kurze Strecke.', 'Rate mal,|wo dein Paket losfährt.', 'So kurz ist|der Weg zu dir.', 'Keine Weltreise|für dein Paket.', `Hier wartet|${i.der} ${i.wort}.`, 'Einmal quer|durch die Stadt.']));
  const s1 = await sage(flach(hook)), s2 = await sage(`${Der[i.der]} ${i.wort} liegt schon in Deutschland im Lager.`), s3 = await sage(`Nach ${lieferzeit(p)} ist ${er[i.der]} bei dir. Versandkostenfrei.`), s4 = await sage(PROFIL);
  const schnell = Math.max(2.8 * x.mal, lang(s1, 0) + .5), fahrt = Math.max(3 * x.mal, lang(s2, 0) + .5), halt = Math.max(3 * x.mal, lang(s3, 0) + .6);
  return {
    vorlage: spot('route'), musik: { stueck }, titelbild: schnell + fahrt + 1.4, hook: flach(hook), klangDb: 2,
    cfg: {
      produkt: p.id, produktwort: i.wort, foto: freisteller(p.id), foto_hoehe: hoeheFuer(p.id, 420, 520), texte: { hook, zeile: 'Hier geht’s los.' }, fenster: true, stadt_seed: x.wahl('stadt', STADT),
      zeiten: { schnell, fahrt, halt }, ende: { ...ende(p), dauer: Math.max(3.1, lang(s4, 0) + 1.3) }
    },
    sprache: spur([.12, s1], [schnell + .25, s2], [schnell + fahrt + .3, s3], [schnell + fahrt + halt + .5, s4])
  };
}
/** Höhe, bei der ein Freisteller weder höher als h noch breiter als b wird. */
function hoeheFuer(id, h, b) { const [w0, h0] = masse(freistellerDatei(id)); return Math.round(Math.min(h, b * h0 / w0)); }

async function knopf(x) {
  const { p, i, sage, seite } = x, stueck = x.stueck('house', 'pop', 'neugier', 'druck'), [zahl, einheit, wofuer] = i.zahlen[0];
  const hook = x.text('haken', x.wahl('haken', ['Dieser Knopf|hat es in sich.', 'Was passiert,|wenn du tippst?', 'Hinter diesem Knopf|wartet etwas.', 'Trau dich.|Einmal tippen.', 'Nicht drücken.|Oder doch?', 'Ein Tipp,|und du weißt es.']));
  const foto = seite(p), s1 = await sage(flach(hook)), s2 = await sage(`${Der[i.der]} ${i.wort}.`), s3 = await sage(i.sagt[0]), s4 = await sage(PROFIL);
  const tipp = Math.max(2.6 * x.mal, lang(s1, 0) + 1), hoch = tipp + 2.2, halt = Math.max(1.8 * x.mal, lang(s2, 0) + lang(s3, 0) - .1);
  return {
    vorlage: spot('knopf'), musik: { stueck }, titelbild: .4, hook: flach(hook), klangDb: 2,
    cfg: {
      produkt: p.id, produktwort: i.wort, seite: await foto, texte: { hook, zeile: x.text('zeile', `Kleiner Tipp: ${[zahl, einheit, wofuer].filter(Boolean).join(' ')}.`) },
      zeiten: { tipp, halt }, ende: { ...ende(p), dauer: Math.max(3.1, lang(s4, 0) + 1.3) }
    },
    sprache: spur([.12, s1], [hoch - .5, s2], [hoch - .5 + lang(s2, 0) + .2, s3], [hoch + halt + .5, s4])
  };
}

// ---------- Edel ----------

async function edel(x) {
  const { p, i, hook, sage } = x, stueck = x.stueck('edel', 'ruhig', 'nacht'), B = schlagVon(stueck), s1 = await sage(flach(hook)), s2 = await sage(i.sagt[0]), s3 = await sage(i.sagt[1]), s4 = await sage(PROFIL);
  const h = Math.max(4, Math.ceil((lang(s1, 0) + .6) / B)), m = Math.max(3, Math.ceil((lang(s2, 0) + .4) / 2 / B)), q = Math.max(3, Math.ceil((lang(s3, 0) + .3) / B)), t2 = h * B, t3 = t2 + 2 * m * B, t4 = t3 + q * B;
  const schild = (t) => { const [name, ...sub] = t.split(', '); return { name, sub: sub.join(', ') }; };
  // Zwei Einzelheiten, die weit genug auseinanderliegen, damit nicht zweimal dasselbe im Bild ist
  const a = x.wahl('nah', i.teile, 'produkt'), b = i.teile.filter((e) => e !== a).reduce((c, d) => (Math.hypot(d[0] - a[0], d[1] - a[1]) > Math.hypot(c[0] - a[0], c[1] - a[1]) ? d : c));
  return {
    vorlage: spot('edel'), musik: { stueck, db: s1 ? -6 : -3 }, titelbild: 1.8, klangDb: 3,
    cfg: {
      produkt: p.id, produktwort: i.wort, foto: freisteller(p.id), schlag: B, hook_schlaege: h, texte: { hook, zeile: '' }, produkt_hoehe: hoeheFuer(p.id, 900, 800),
      einstellungen: [a, b].map(([x, y, t], n) => ({ art: 'makro', fokus: [x, y], zoom: 2.3, nr: `0${n + 1}`, ...schild(t), schlaege: m })).concat({ art: 'platte', titel: gross(i.fakten[0]), sub: gross(i.fakten[1]), schlaege: q }),
      ende: { ...ende(p), dauer: Math.max(3.2, lang(s4, 0) + 1.4) }
    },
    sprache: spur([.15, s1], [t2 + .15, s2], [t3 + .1, s3], [t4 + .6, s4])
  };
}

// ---------- Dies oder das ----------

const hexRgb = (h) => [1, 3, 5].map((n) => parseInt(h.slice(n, n + 2), 16));
const mischeFarbe = (a, b, k) => { const x = hexRgb(a), y = hexRgb(b); return `#${x.map((v, n) => Math.round(v + (y[n] - v) * k).toString(16).padStart(2, '0')).join('')}`; };
/** Fläche hinter einer Farbvariante: Ton in Ton, aber so, dass sich das Produkt abhebt. */
function flaeche(code, akz) {
  const [r, g, b] = hexRgb(code), hell = (.2126 * r + .7152 * g + .0722 * b) / 255;
  return hell < .22 ? '#BCC3CB' : hell > .8 ? akz : mischeFarbe(code, '#FFFFFF', .58);
}

/** Paare, die zu jedem Produkt passen. */
const IMMER = [
  [['Behalten', 'bi-house-heart'], ['Verschenken', 'bi-gift']], [['Morgens', 'bi-sunrise'], ['Abends', 'bi-moon-stars']], [['Allein', 'bi-person'], ['Zu zweit', 'bi-people']],
  [['Heute', 'bi-lightning'], ['Am Wochenende', 'bi-calendar-heart']], [['Für dich', 'bi-person-heart'], ['Für Mama', 'bi-heart']]
];
const KLEIN = /^(Auf|Mit|Für|Hoch|Bis|Zu|Am|Abends|Morgens|Verschenken|Leise|Laut|Schnell|Heute|Stark|Sanft|Normal|Nass|Flach|Drinnen|Draußen|Sensitive)(?= |$)/;

async function duell(x) {
  const { p, i, sage, z } = x;
  const w = farbwelt(x), stueck = x.stueck('house', 'pop', 'druck', 'lofi'), B = schlagVon(stueck), farben = farbenVon(p), code = (f) => (p.colors[f.nr].code || '#888888');
  const [, v1, v2, v3, v4] = i.vier, seite = ([name, zei], farbe) => ({ name, farbe, zeichen: zeichen(zei) });
  const zeichenPaar = (a, b, n) => ({ l: seite(a, n % 2 ? '#F2E6CF' : w.tief), r: seite(b, n % 2 ? w.akz : w.hell[1]), frage: `${a[0]} oder ${b[0].replace(KLEIN, (n) => n.toLowerCase())}?` });
  const farbPaar = (a, b) => ({ l: { name: a.name, farbe: flaeche(code(a), w.akz), bild: freisteller(p.id, a.nr) }, r: { name: b.name, farbe: flaeche(code(b), flaeche(code(a), w.akz) === flaeche(code(b), w.akz) ? w.tief : w.akz), bild: freisteller(p.id, b.nr) }, frage: `${a.name} oder ${b.name}?` });
  const f = z.mische(farben), [A, C, D] = x.wahl('paare', [
    [[v1, v2], [v3, v4], IMMER[0]], [[v1, v3], IMMER[1], [v2, v4]], [[v2, v3], [v1, v4], IMMER[2]], [[v4, v1], IMMER[3], [v3, v2]], [[v3, v1], [v4, v2], IMMER[4]]
  ]);
  const runden = f.length >= 4 ? [farbPaar(f[0], f[1]), farbPaar(f[2], f[3]), zeichenPaar(...D, 1)] : f.length >= 2 ? [farbPaar(f[0], f[1]), zeichenPaar(...A, 1), zeichenPaar(...C, 0)] : [zeichenPaar(...A, 1), zeichenPaar(...C, 0), zeichenPaar(...D, 1)];
  const oben = x.text('haken', x.wahl('haken', ['Nicht nachdenken. Links oder rechts?', 'Drei Fragen. Links oder rechts?', 'Schnell: links oder rechts?', 'Bauchgefühl! Links oder rechts?'])), h = await sage('Links oder rechts?'), s = [];
  for (const r of runden) s.push(await sage(r.frage));
  const s4 = await sage(PROFIL), erst = lang(h, 0) + .1, R = aufSchlag(Math.max(4 * B, ...s.map((x, n) => (x ? x.dauer + .4 + (n ? 0 : erst) : 0))), B), auf = 3 * R;
  return {
    vorlage: spot('voll'), musik: { stueck }, titelbild: R * .3, hook: oben,
    cfg: {
      wort: i.wort, oben, oben_bis: auf - .3,
      szenen: [
        { typ: 'farbduell', dauer: auf, runde: R, tipp: [R * .52, R * .75], ausgang: true, mitte: freisteller(p.id), runden: runden.map(({ l, r }) => ({ l, r })) },
        { typ: 'ende', dauer: Math.max(3.1, lang(s4, 0) + 1.2), wort: p.name, preis: preis(p), versatz: p.name.length > 26 ? 74 : 0, foto: freisteller(p.id), frei: true, held: { x: 130, y: 960, w: 700, h: 530 } }
      ]
    },
    sprache: spur([.12, h], ...s.map((x, n) => [n * R + (n ? .16 : .12 + erst), x]), [auf + .4, s4])
  };
}

// ---------- Mehrere Produkte: Katalog, Zähl-Liste ----------

const ZAHLWORT = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs'], anfang = (t) => t[0].toUpperCase() + t.slice(1);

async function katalog(x) {
  const { sage } = x, set = auswahl(x, 4), stueck = x.stueck('neugier', 'house', 'pop', 'lofi'), B = schlagVon(stueck);
  const hook = x.text('haken', x.wahl('haken', [`4 ${set.hook}`, 'Nur eins davon|darf mit nach Hause.', '4 Dinge.|Ein Favorit.', `${set.hook}|Welches ist deins?`])), zeile = x.text('frage', 'Welches nimmst du?');
  const s0 = await sage(`${flach(hook).replace(/^4\b/, 'Vier')} ${/\?$/.test(hook) ? '' : zeile}`.trim()), namen = [];
  for (const p of set.ps) namen.push(await sage(`${Der[x.inhalte[p.id].der]} ${x.inhalte[p.id].wort}.`));
  const s1 = await sage(`Alle vier sind im Shop. ${PROFIL}`);
  const h = Math.max(6, Math.ceil((lang(s0, 0) + .35) / B)), je = Math.max(3, Math.ceil((Math.max(...namen.map((s) => lang(s, 0))) + .35) / B)), T = (h + 4 * je) * B;
  return {
    vorlage: spot('katalog'), musik: { stueck }, titelbild: 1.4, hook: flach(hook), produkte: set.ps, titel: `Katalog ${set.wort}`,
    cfg: {
      produktwort: set.wort, schlag: B, hook_schlaege: h, schlaege_je_produkt: je, texte: { hook, zeile }, wand: { spalten: 2, kachel: 460, abstand: 40 },
      produkte: set.ps.map((p) => ({ id: p.id, foto: freisteller(p.id), frei: true })), ende: { titel: 'Alle 4 im Shop', versand: 'Versandkostenfrei in Deutschland', cta: 'Link im Profil', dauer: Math.max(3, lang(s1, 0) + .9) }
    },
    sprache: spur([.12, s0], ...namen.map((s, n) => [(h + n * je) * B + .3, s]), [T + .4, s1])
  };
}

/** Ausschnitt für die Zähl-Liste: Der Freisteller steht mit Rand ganz im Kasten b × h, unten bleibt „unten“ frei. */
function imKasten(id, b, h, unten = 0, farbe = 0) {
  const [w0, h0] = masse(freistellerDatei(id, farbe)), k = Math.min(b * .84 / w0, (h - unten) * .86 / h0), w = w0 * k, hoch = h0 * k;
  return { x: .5 - b / w / 2, y: .5 + (unten / 2 - h / 2) / hoch, b: b / w };
}
const OHNE = { 86: [['Strom', 'Batterie'], 'Nur deine Hand'], 103: [['Kabel', 'App'], 'Einfach reden'], 117: [['Bohren', 'Dübel'], 'Nur drehen'], 107: [['Kleber', 'Batterie'], 'Nur Holz'] };
delete OHNE[107];                                                  // ob das Uhrwerk eine Batterie braucht, steht nicht in products.json

async function liste(x) {
  const { sage, inhalte } = x, set = auswahl(x, 5), stueck = x.stueck('house', 'pop', 'druck', 'neugier'), B = schlagVon(stueck), zahl = {};
  const punkte = set.ps.map((p) => {
    const i = inhalte[p.id], farben = farbenVon(p), z0 = i.zahlen.find(([n]) => /^[\d.,]+$/.test(n) && n !== '0'), kann = [];
    if (farben.length === 2) kann.push('farben');
    if (OHNE[p.id]) kann.push('ohne');
    if (z0) kann.push('zaehler');
    kann.push('haken');
    const bau = kann.reduce((a, b) => ((zahl[b] || 0) < (zahl[a] || 0) ? b : a));
    zahl[bau] = (zahl[bau] || 0) + 1;
    const [b, h] = { haken: [788, 628], zaehler: [788, 498], ohne: [398, 838], farben: [788, 628] }[bau], betont = (t) => gross(t).replace(/(\S+)$/, '*$1*');
    const punkt = {
      produkt: p.id, kurz: gross(i.wort), bau, src: freisteller(p.id), fotos: [imKasten(p.id, 788, 458), imKasten(p.id, b, h, bau === 'farben' ? 94 : 0)], kachel: imKasten(p.id, 100, 100),
      satz1: betont(i.fakten[0]), satz2: betont(i.fakten[1]), beleg: i.fakten.slice(0, 2)
    };
    if (bau === 'haken') punkt.haken = i.vier.slice(1, 4).map(([t]) => t);
    if (bau === 'zaehler') Object.assign(punkt, { frei: true, zahl: Number(z0[0].replace(/\./g, '').replace(',', '.')), einheit: /^[A-Z%×-]|^[a-zäöü]{1,3}$/.test(z0[1]) && z0[1].length < 7 ? z0[1] : '', zusatz: /^[A-Z%×-]|^[a-zäöü]{1,3}$/.test(z0[1]) && z0[1].length < 7 ? z0[2] : `${z0[1]} ${z0[2]}`.trim() });
    if (bau === 'ohne') Object.assign(punkt, { ohne: OHNE[p.id][0], statt: OHNE[p.id][1] });
    if (bau === 'farben') Object.assign(punkt, { farbbilder: farben.map((f) => freisteller(p.id, f.nr)), leiste: gross(i.fakten[2]), marke: { x: i.detail[0] / 100, y: i.detail[1] / 100, r: .5 / i.detail[2] } });
    return punkt;
  });
  const nr = x.wahl('nummer', [3, 4, 2, 5]), held = set.ps[nr - 1], kann = KANN[held.id];
  // Drei Zeilen Überschrift, die letzte in Farbe; einen eigenen Text verteilt die App selbst
  let kopf = x.text('haken', set.kopf.join('|')).replace(/^(5|fünf)\s+/i, '').split('|').filter(Boolean);
  if (kopf.length !== 3) { const w = kopf.join(' ').split(' '); kopf = [w[0], w.slice(1, -1).join(' '), w.length > 1 ? w.at(-1) : '']; }
  const s0 = await sage(`Fünf ${kopf.join(' ')}. Nummer ${ZAHLWORT[nr]} ${kann}.`), rede = [];
  for (const [n, p] of set.ps.entries()) rede.push(await sage(`${anfang(ZAHLWORT[n + 1])}. ${Der[inhalte[p.id].der]} ${inhalte[p.id].wort} ${KANN[p.id]}.`));
  const s1 = await sage('Speicher dir die Liste. Den Link findest du im Profil.');
  const NH = Math.max(5, Math.ceil((lang(s0, 0) + .3) / B)), NP = Math.max(7, Math.ceil((Math.max(...rede.map((s) => lang(s, 0))) + .4) / B)), NE = Math.max(10, Math.ceil((lang(s1, 0) + 1) / B));
  const w = kann.split(' '), hookSatz = `Nr. ${nr} ${w.slice(0, -1).join(' ')} *${w[w.length - 1]}*`;
  return {
    vorlage: spot('liste'), musik: { stueck, db: s0 ? -6 : 0 }, titelbild: 1.2, hook: `5 ${kopf.join(' ')}`, produkte: set.ps, titel: `Zähl-Liste ${set.wort}`,
    cfg: {
      schlag: B, schlaege: [NH, NP, NE], wort: set.wort, hook: { zeile1: kopf[0], zeile2: kopf[1], betont: kopf[2], satz: hookSatz, heben: nr }, punkte,
      ende: { titel: 'Speicher dir die Liste', versand: 'Versandkostenfrei in Deutschland', knopf: 'Link im Profil' }
    },
    sprache: spur([.1, s0], ...rede.map((s, n) => [(NH + n * NP) * B + .12, s]), [(NH + 5 * NP) * B + .5, s1])
  };
}

module.exports = { ausbruch, spot: produktkarte, raetsel, akte, mischen, route, knopf, edel, duell, katalog, liste };
