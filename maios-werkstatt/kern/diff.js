'use strict';

// Zeilenvergleich für die Anzeige der Änderungen und fürs Zurücknehmen
// einzelner Stellen. Myers-Verfahren auf dem Teil, der sich wirklich
// unterscheidet; bei sehr großen Umbauten ein Block "alles neu", damit nichts
// hängt.

function zeilen(text) {
  const t = String(text == null ? '' : text).replace(/\r\n?/g, '\n');
  return t === '' ? [] : t.split('\n');
}

// Kürzeste Folge von Änderungen zwischen zwei Zeilenlisten.
function myers(a, b) {
  const n = a.length, m = b.length, max = n + m;
  if (max === 0) return [];
  const v = new Int32Array(2 * max + 2);
  const spuren = [];
  let gefunden = -1;
  for (let d = 0; d <= max; d++) {
    spuren.push(v.slice(max - d, max + d + 2));
    for (let k = -d; k <= d; k += 2) {
      let x = (k === -d || (k !== d && v[max + k - 1] < v[max + k + 1])) ? v[max + k + 1] : v[max + k - 1] + 1;
      let y = x - k;
      while (x < n && y < m && a[x] === b[y]) { x++; y++; }
      v[max + k] = x;
      if (x >= n && y >= m) { gefunden = d; break; }
    }
    if (gefunden >= 0) break;
    if (d > 1500) return null; // zu verschieden, der Aufrufer nimmt den groben Weg
  }
  const aus = [];
  let x = n, y = m;
  for (let d = gefunden; d > 0; d--) {
    const s = spuren[d], mitte = d; // s[i] entspricht k = i - d
    const k = x - y;
    const w = (kk) => s[mitte + kk];
    const vorK = (k === -d || (k !== d && w(k - 1) < w(k + 1))) ? k + 1 : k - 1;
    const vx = w(vorK), vy = vx - vorK;
    while (x > vx && y > vy) { aus.push(['=', a[x - 1]]); x--; y--; }
    if (x === vx) { aus.push(['+', b[y - 1]]); y--; } else { aus.push(['-', a[x - 1]]); x--; }
  }
  while (x > 0 && y > 0) { aus.push(['=', a[x - 1]]); x--; y--; }
  return aus.reverse();
}

// Liste aus ['=', zeile] | ['-', zeile] | ['+', zeile]
function vergleiche(alt, neu) {
  const a = zeilen(alt), b = zeilen(neu);
  let vorn = 0;
  while (vorn < a.length && vorn < b.length && a[vorn] === b[vorn]) vorn++;
  let hinten = 0;
  while (hinten < a.length - vorn && hinten < b.length - vorn && a[a.length - 1 - hinten] === b[b.length - 1 - hinten]) hinten++;
  const ma = a.slice(vorn, a.length - hinten), mb = b.slice(vorn, b.length - hinten);
  let mitte = (ma.length && mb.length) ? myers(ma, mb) : null;
  if (!mitte) mitte = [...ma.map((z) => ['-', z]), ...mb.map((z) => ['+', z])];
  return [...a.slice(0, vorn).map((z) => ['=', z]), ...mitte, ...a.slice(a.length - hinten).map((z) => ['=', z])];
}

function zaehle(folge) {
  let plus = 0, minus = 0;
  for (const [art] of folge) { if (art === '+') plus++; else if (art === '-') minus++; }
  return { plus, minus };
}

// Blöcke mit etwas Umgebung, so wie man sie lesen will.
// { altAb, neuAb, zeilen: [{ art, alt, neu, text }] }
function bloecke(alt, neu, umgebung = 3) {
  const folge = vergleiche(alt, neu);
  const zahl = zaehle(folge);
  const wichtig = [];
  folge.forEach(([art], i) => { if (art !== '=') wichtig.push(i); });
  const aus = [];
  if (!wichtig.length) return { bloecke: aus, ...zahl };
  const nr = []; let na = 1, nb = 1;
  for (const [art] of folge) {
    nr.push([na, nb]);
    if (art !== '+') na++;
    if (art !== '-') nb++;
  }
  let von = Math.max(0, wichtig[0] - umgebung), bis = Math.min(folge.length - 1, wichtig[0] + umgebung);
  const schreibe = () => {
    const z = [];
    for (let i = von; i <= bis; i++) {
      const [art, text] = folge[i];
      z.push({ art, alt: art === '+' ? null : nr[i][0], neu: art === '-' ? null : nr[i][1], text });
    }
    aus.push({ altAb: nr[von][0], neuAb: nr[von][1], zeilen: z });
  };
  for (const i of wichtig.slice(1)) {
    if (i - umgebung <= bis + 1) bis = Math.min(folge.length - 1, i + umgebung);
    else { schreibe(); von = i - umgebung; bis = Math.min(folge.length - 1, i + umgebung); }
  }
  schreibe();
  return { bloecke: aus, ...zahl };
}

// Nimmt genau einen Block zurück: im neuen Text steht an dieser Stelle danach
// wieder das Alte. Gibt den ganzen Text zurück (Zeilenenden LF).
function blockZurueck(alt, neu, nummer, umgebung = 3) {
  const b = bloecke(alt, neu, umgebung).bloecke[nummer];
  if (!b) return null;
  const z = zeilen(neu);
  const laenge = b.zeilen.filter((x) => x.art !== '-').length;
  const ersatz = b.zeilen.filter((x) => x.art !== '+').map((x) => x.text);
  z.splice(b.neuAb - 1, laenge, ...ersatz);
  return z.join('\n');
}

// Als Text für ein Modell oder zum Kopieren (unified diff).
function alsText(datei, alt, neu, umgebung = 3) {
  const { bloecke: bl } = bloecke(alt, neu, umgebung);
  if (!bl.length) return '';
  const kopf = `--- a/${datei}\n+++ b/${datei}\n`;
  return kopf + bl.map((b) => {
    const an = b.zeilen.filter((x) => x.art !== '+').length, bn = b.zeilen.filter((x) => x.art !== '-').length;
    return `@@ -${b.altAb},${an} +${b.neuAb},${bn} @@\n` + b.zeilen.map((x) => (x.art === '=' ? ' ' : x.art) + x.text).join('\n');
  }).join('\n') + '\n';
}

module.exports = { zeilen, vergleiche, zaehle, bloecke, blockZurueck, alsText };
