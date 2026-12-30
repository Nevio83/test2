'use strict';

// Was in einem eigenen Projekt liegt. Für den Shop gibt es die Landkarte in wissen.js, ein fremder Ordner
// ist für das Modell leer, bis es hineinsieht. Gemma sah am 30.12.2026 nicht hinein, sondern fragte bei
// „Mach den Knopf grün“ zurück, welchen, und es gab nur einen. Darum liegt beim ersten Auftrag bei, was da
// ist: ein kleines Projekt ganz, ein größeres als Verzeichnis mit Überschriften, Knöpfen und Funktionen.

const GANZ = { klein: 4500, gross: 12000 }, PLATZ = { klein: 1300, gross: 5000 }, DATEIEN = { klein: 25, gross: 70 };
const NEBENBEI = /(^|\/)(package-lock\.json|yarn\.lock|pnpm-lock\.yaml|LICENSE[^/]*|\.git[^/]*|\.editorconfig|\.nvmrc)$|\.(min\.(js|css)|map|svg|csv)$/i;
const FUNKTION = /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?(?:(function\s*\*?\s*[\w$]+|class\s+[\w$]+)|(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s*)?(?:function\b|\([^)]*\)\s*=>|[\w$]+\s*=>))/;
const { regelnIn } = require('./stellen');
const { nummeriert, amPlatz } = require('./aendern');
const { nurCode, nurSkript } = require('./ohne-wirkung');
const kurz = (t, n = 60) => { const x = t.replace(/\s+/g, ' ').trim(); return x.length > n ? `${x.slice(0, n - 1)}…` : x; };

// → ['14: <button id="los">Ausrechnen', '31: function rechne', …]
function stellen(rel, text) {
  if (/\.css$/i.test(rel)) return regeln(rel, text);
  const aus = [], seite = /\.(html?|vue|svelte)$/i.test(rel), py = /\.py$/i.test(rel), js = /\.([cm]?[jt]s|[jt]sx)$/i.test(rel); let wo = '';
  if (!seite && !py && !js) return aus;
  text.split(/\r?\n/).forEach((z, i) => {
    const sag = (was) => aus.push(`${i + 1}: ${kurz(was)}`);
    if (py) { const m = /^\s*(?:async\s+)?((?:def|class)\s+\w+)/.exec(z); if (m) sag(m[1]); return; }
    if (seite && !wo) {
      const auf = /<(style|script)\b(?![^>]*\bsrc=)[^>]*>(?![\s\S]*<\/\1>)/i.exec(z); if (auf) { wo = auf[1].toLowerCase(); sag(`<${wo}>`); return; }
      const m = /<(h[1-3]|button|form|dialog)\b[^>]*>[^<]*|<\w+[^>]*\sid="[^"]+"[^>]*>[^<]*/i.exec(z); if (m) sag(m[0]);
      return;
    }
    if (seite && new RegExp(`</${wo}>`, 'i').test(z)) { wo = ''; return; }
    if (wo === 'style') return;
    const m = FUNKTION.exec(z); if (m) sag(m[1] || `function ${m[2]}`);
  });
  return seite && /<style\b/i.test(text) ? [...aus, ...regeln(rel, text)] : aus;
}
const regeln = (rel, text) => regelnIn(rel, text).map((r) => `${r.zeile}: ${kurz(r.wahl, 40)}`);

// Die Seite mit Zeilen, das CSS nur als Verzeichnis: Für eine neue Funktion braucht es HTML und Skript, und CSS ist oft die Hälfte.
function gefaltet(rel, text) {
  const z = text.trimEnd().split(/\r?\n/); if (!/\.(html?|vue|svelte)$/i.test(rel) || z.length < 60) return nummeriert(z);
  const nr = nummeriert(z).split('\n'), aus = [], alle = regeln(rel, text); let von = -1;
  z.forEach((x, i) => {
    if (von === -1) { aus.push(nr[i]); if (/<style\b[^>]*>(?!.*<\/style>)/i.test(x)) von = i + 1; return; }
    if (!/<\/style>/i.test(x)) return;
    if (i > von) aus.push(`(CSS, lines ${von + 1}-${i}, begins at: ${alle.filter((r) => { const n = Number.parseInt(r, 10); return n > von && n <= i; }).map((r) => r.replace(': ', ' ')).join(', ')})`);
    aus.push(`${i + 1}: ${x}`); von = -1;
  });
  return aus.join('\n');
}

// Die eine Funktion, die nach jeder Änderung alles neu zeichnet. Eine Zahl, eine Suche, eine Reihenfolge gehören da hinein. Ohne diesen
// Satz setzte Gemma eine Zahl nur beim Laden, und seine Suche speicherte die gekürzte Liste: Die übrigen Einträge waren weg (30.12.2026).
function zeichner(rel, text) {
  const code = nurCode(/\.([cm]?[jt]s|[jt]sx)$/i.test(rel) ? text : nurSkript(text)), l = [];
  for (const m of code.matchAll(/(?<![\w$.])(?:function\s+([\w$]+)\s*(\([^)]*\))|(?:const|let|var)\s+([\w$]+)\s*=\s*(?:async\s*)?(?:function\s*(\([^)]*\))|(\([^)]*\)|[\w$]+)\s*=>))\s*\{/g)) {
    const name = m[1] || m[3]; let i = m.index + m[0].length, offen = 1; for (; i < code.length && offen; i++) offen += code[i] === '{' ? 1 : code[i] === '}' ? -1 : 0;
    const rumpf = code.slice(m.index + m[0].length, i), mal = code.split(new RegExp(`(?<![\\w$.])${name.replace(/\$/g, '\\$')}(?![\\w$])`)).length - 2;
    // Mit Angaben ist es eher ein Helfer, der ein einzelnes Stück baut.
    if (mal > 1 && (/^\(\s*\)$/.test(m[2] || m[4] || m[5]) || /zeichn|render|draw|update|aktualis|anzeig/i.test(name)) && /\.(innerHTML|textContent|innerText)\s*=[^=]|\.(append|appendChild|prepend|replaceChildren|insertAdjacentHTML)\s*\(/.test(rumpf)) l.push({ name, zeile: code.slice(0, m.index).split('\n').length, bis: code.slice(0, i).split('\n').length, reihe: /\.(forEach|map)\s*\(|\bfor\s*\(/.test(rumpf) });
  }
  const r = l.filter((x) => x.reihe), g = r.length ? r : l; return g.length === 1 ? g[0] : null;
}
const satz = (d, f) => (f ? `${f.name}() in ${d} (lines ${f.zeile}-${f.bis}) draws the page anew after every change. What depends on the data belongs in there: a number that must stay right, sorting, a search or filter (skip what does not match). Never change or save the data only to show it differently.` : '');

// → Zeilen für die Hinweise beim ersten Auftrag, oder nichts
async function umriss(projekt, klein = true) {
  const art = klein ? 'klein' : 'gross', alle = (await projekt.liste()).filter((d) => !NEBENBEI.test(d));
  if (!alle.length) return null;
  if (alle.length > DATEIEN[art]) {
    const m = new Map(); for (const d of alle) { const o = d.includes('/') ? `${d.split('/')[0]}/` : ''; if (o) m.set(o, (m.get(o) || 0) + 1); }
    return `The project has ${alle.length} files: ${[...[...m].map(([o, n]) => `${o} (${n})`), ...alle.filter((d) => !d.includes('/'))].slice(0, 30).join(', ')}`;
  }
  const l = []; for (const d of alle) { if (!projekt.istText(d)) { l.push({ d }); continue; } try { l.push({ d, t: projekt.leseGanz(d).text }); } catch { l.push({ d }); } }
  const mit = l.filter((x) => x.t);
  if (mit.length === l.length && mit.reduce((n, x) => n + x.t.length, 0) < 3 * GANZ[art]) {
    const t = mit.map((x) => `--- ${x.d}\n${gefaltet(x.d, x.t)}`).join('\n');
    const malt = mit.map((x) => satz(x.d, /\.(html?|vue|svelte|[cm]?[jt]s|[jt]sx)$/i.test(x.d) && zeichner(x.d, x.t))).filter(Boolean);
    if (t.length <= GANZ[art]) return `This is the whole project, no need to list, search or read it${/^\(CSS, lines/m.test(t) ? ' (only the CSS is shortened)' : ''}:\n${t}${malt.length === 1 ? `\n--- ${malt[0]}` : ''}`;
  }
  // Erst jede Datei, dann der Reihe nach, was in ihr steht, solange Platz ist: Seiten und Code zuerst.
  let platz = PLATZ[art] - l.reduce((n, x) => n + x.d.length + 16, 0);
  const rang = (d) => (/\.html?$/i.test(d) ? 0 : projekt.rang(d) > 4 ? 2 : 1);
  for (const x of [...mit].sort((a, b) => rang(a.d) - rang(b.d))) {
    const s = stellen(x.d, x.t); x.s = []; for (const y of s) { if ((platz -= y.length + 2) < 0) break; x.s.push(y); }
    const alle = x.s.length === s.length; x.s.sort((a, b) => Number.parseInt(a, 10) - Number.parseInt(b, 10)); if (!alle) x.s.push('…');
    if (platz < 0) break;
  }
  return `Files of the project${mit.some((x) => x.s && x.s.length) ? ', with the lines where something begins' : ''}:\n${l.map((x) => `--- ${x.d}${x.t ? ` (${x.t.trimEnd().split('\n').length} lines)` : ''}${x.s && x.s.length ? `\n${x.s.join('\n')}` : ''}`).join('\n')}`;
}

// Ein neuer Knopf sind zwei Handgriffe: das Element in die Seite, sein Code ins Skript. Ohne diesen Zettel baute Gemma ihn mitten in
// einer Schleife per JavaScript zusammen oder ließ den Code weg. → Text oder null, wenn unklar ist, welche Seite gemeint ist
// zeigen: nichts zum Drücken, sondern eine Zahl oder ein Satz, der immer stimmen soll.
async function rezept(projekt, seiten = [], zeigen = false) {
  const alle = seiten.length ? seiten : (await projekt.liste()).filter((d) => /\.html?$/i.test(d)); if (alle.length !== 1) return null;
  const [d] = alle, text = projekt.leseGanz(d).text, z = text.split(/\r?\n/), hier = amPlatz(z, 0, ['x();']);
  const wo = hier.verlegt ? { d, z: z.slice(0, hier.n), sag: `insert_lines in ${d} after line ${hier.n}, the end of the script,` } : null;
  const eigene = wo ? null : [...text.matchAll(/<script\b[^>]*\bsrc=["'](?!(?:https?:)?\/\/)\.?\/?([^"'?#]+)/gi)].map((m) => m[1]).filter((s) => projekt.gibtEs(s));
  if (!wo && eigene.length !== 1) return null;
  const f = wo || { d: eigene[0], z: projekt.leseGanz(eigene[0]).text.split(/\r?\n/), sag: `insert_lines or edit_file in ${eigene[0]}, next to the handlers that are there,` };
  if (zeigen) {
    const m = zeichner(f.d, f.d === d ? text : f.z.join('\n')); if (!m || m.bis - m.zeile < 2) return null;
    return `Something new to show takes two calls. First insert_lines in ${d}: an element with its own id, as HTML, next to the elements it belongs to. Then insert_lines in ${f.d} after line ${m.bis - 1}, the end of ${m.name}(): the JavaScript that fills it. The elements that are there stay as they are.`;
  }
  const kann = [...new Set(f.z.map((x) => FUNKTION.exec(x)).filter(Boolean).map((m) => (m[2] || m[1].replace(/^function\s*\*?\s*/, ''))).filter((n) => !n.startsWith('class')))].slice(0, 8);
  return `A new button or field takes two calls. First insert_lines in ${d}: the element, as HTML, next to the elements it belongs to. Then ${f.sag} for what it does${kann.length ? `, with the functions that exist: ${kann.map((n) => `${n}()`).join(', ')}` : ''}. The elements that are there stay, and as long as nobody uses the new one, everything works as before.`;
}

module.exports = { umriss, rezept, stellen, zeichner };
