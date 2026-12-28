// Text zum Hochladen: erste Zeile zum Finden, dann Einstieg, Nutzen, Preis und eine Frage für die Kommentare.

const { preis, VERSAND } = require('./hilfen.js');

const wort = (t) => '#' + t.toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]/g, '');
const THEMA = { 'Haushalt und Küche': 'haushalt', 'Körperpflege/Wellness': 'pflege', 'Technik/Gadgets': 'gadgets', Beleuchtung: 'licht' };

// Gesprochen heißt es „vierhundertsiebzig Milliliter“, gelesen „470 Milliliter“.
const KLEIN = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const ZIG = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
const EINHEIT = /^ (bis [a-zäöüß]+ )?(Kilo|Gramm|Liter|Milliliter|Stunden|Minuten|Sekunden|Prozent|Grad|Meter|Zentimeter|Newtonmeter|Milliamperestunden|Watt|Volt|Bar|Jahre)/;

function zahl(w) {
  for (const [name, mal] of [['tausend', 1000], ['hundert', 100]]) {
    const i = w.indexOf(name);
    if (i < 0) continue;
    const vor = i ? zahl(w.slice(0, i)) : 1, nach = i + name.length < w.length ? zahl(w.slice(i + name.length)) : 0;
    return vor === null || nach === null ? null : vor * mal + nach;
  }
  if (KLEIN.includes(w)) return KLEIN.indexOf(w);
  const [, eins, zig] = w.match(/^(?:(.+)und)?(.+)$/) || [];
  if (ZIG.indexOf(zig) < 2 || (eins && !KLEIN.includes(eins))) return null;
  return ZIG.indexOf(zig) * 10 + (eins ? KLEIN.indexOf(eins) : 0);
}

const ziffern = (text) => text
  .replace(/([A-Za-zäöüß]+) Komma ([a-zäöüß]+)/g, (alles, a, b) => { const x = zahl(a.toLowerCase().replace(/^eins$/, 'ein')), y = zahl(b); return x === null || y === null ? alles : `${x},${y}`; })
  .replace(/[A-Za-zÄÖÜäöüß]+/g, (w, o, s) => { const n = zahl(w.toLowerCase()); return n === null || n < 2 || (n < 13 && !EINHEIT.test(s.slice(o + w.length))) ? w : n.toLocaleString('de-DE'); });

/** Frage an die Kommentare: am liebsten zwischen zwei Farben. */
function frage(p, i) {
  const f = (p.colors || []).map((c) => c.name).filter((n) => n && !/^standard$/i.test(n));
  if (f.length >= 2) return `${f[0]} oder ${f[1]}, was würdest du nehmen?`;
  if (i) return `${i.vier[1][0]} oder ${i.vier[2][0]}, was wäre bei dir zuerst dran?`;
  return 'Welches würdest du nehmen?';
}

function beitrag({ gezeigt, hook, i, stimme, quellen }) {
  if (!gezeigt.length) {
    return { text: `Praktisches für zuhause.\n\nVersandkostenfrei in Deutschland. Den Link findest du im Profil.`, tags: ['#werbung', '#zuhause', '#maiosshop'], frage: 'Was fehlt dir zuhause noch?', ki: stimme };
  }
  if (gezeigt.length > 1) {
    return {
      text: [`${hook || 'Schau mal, was dabei ist.'}`, gezeigt.map((p) => `${p.name}: ${preis(p)}`).join('\n'), `${VERSAND}. Den Link findest du im Profil.`].join('\n\n'),
      tags: ['#werbung', '#haushaltstipps', '#maiosshop'], frage: `Welches würdest du zuerst nehmen: 1 bis ${gezeigt.length}?`, ki: stimme
    };
  }
  const p = gezeigt[0], zusatz = p.id === 118 ? 'Die Bilder zeigen die schmalere Ausführung mit 60 cm.' : p.id === 103 ? 'Nicht für iPhone 15 und 16 mit USB-C.' : '';
  return {
    text: [p.name, [hook, i && ziffern(i.sagt.join(' ')), zusatz].filter(Boolean).join('\n'), `${preis(p)}, versandkostenfrei in Deutschland. Den Link findest du im Profil.`, frage(p, i), quellen && `Quellen: ${quellen.join(' · ')}`].filter(Boolean).join('\n\n'),
    tags: [...new Set(['#werbung', wort(i ? i.wort : p.name), wort(THEMA[p.category] || 'zuhause'), '#maiosshop'])], frage: frage(p, i), ki: stimme
  };
}

module.exports = { beitrag, ziffern };
