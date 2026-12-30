// Antworten der Modelle zeichnen. Eigener kleiner Leser für Markdown, der nur
// Elemente baut und nie HTML einsetzt: Was ein Modell schreibt, kann hier
// nichts auslösen.
import { useMemo, useState } from 'preact/hooks';
import { highlightCode, tagHighlighter, tags } from '@lezer/highlight';
import { javascriptLanguage, jsxLanguage, typescriptLanguage } from '@codemirror/lang-javascript';
import { cssLanguage } from '@codemirror/lang-css';
import { htmlLanguage } from '@codemirror/lang-html';
import { jsonLanguage } from '@codemirror/lang-json';
import { pythonLanguage } from '@codemirror/lang-python';
import { Symbol } from './symbole.jsx';
import { sag, oeffneDatei, tu } from './zustand.js';

// ── Farben für Code ──────────────────────────────────────────────────────
export const farben = tagHighlighter([
  { tag: tags.comment, class: 'c-k' }, { tag: [tags.string, tags.special(tags.string), tags.regexp, tags.attributeValue], class: 'c-t' }, { tag: [tags.keyword, tags.modifier, tags.operatorKeyword, tags.controlKeyword, tags.definitionKeyword], class: 'c-w' },
  { tag: [tags.number, tags.bool, tags.null, tags.unit, tags.color], class: 'c-z' }, { tag: [tags.propertyName, tags.attributeName], class: 'c-e' }, { tag: [tags.function(tags.variableName), tags.function(tags.propertyName)], class: 'c-f' },
  { tag: [tags.className, tags.typeName, tags.tagName, tags.labelName], class: 'c-n' }, { tag: [tags.punctuation, tags.bracket, tags.operator], class: 'c-p' }
]);
const SPRACHEN = { js: javascriptLanguage, mjs: javascriptLanguage, cjs: javascriptLanguage, javascript: javascriptLanguage, jsx: jsxLanguage, ts: typescriptLanguage, typescript: typescriptLanguage, css: cssLanguage, scss: cssLanguage, html: htmlLanguage, htm: htmlLanguage, xml: htmlLanguage, svg: htmlLanguage, json: jsonLanguage, py: pythonLanguage, python: pythonLanguage };
export const spracheVon = (datei) => SPRACHEN[String(datei || '').split('.').pop().toLowerCase()] || null;

// → je Zeile eine Liste aus [text, klasse]
export function zerlege(code, sprache) {
  const zeilen = [[]];
  if (!sprache || code.length > 60000) { return code.split('\n').map((z) => [[z, '']]); }
  try { highlightCode(code, sprache.parser.parse(code), farben, (t, k) => { zeilen[zeilen.length - 1].push([t, k]); }, () => { zeilen.push([]); }); } catch { return code.split('\n').map((z) => [[z, '']]); }
  return zeilen;
}
export const Zeile = ({ z }) => z.map(([t, k], i) => (k ? <span key={i} class={k}>{t}</span> : t));

export async function kopiere(t) { try { await navigator.clipboard.writeText(t); sag('Kopiert.'); } catch { tu('kopiere', { text: t }).then(() => sag('Kopiert.')); } }

export function Code({ code, art }) {
  const z = useMemo(() => zerlege(code, SPRACHEN[(art || '').toLowerCase()]), [code, art]);
  const [da, setDa] = useState(false), klartext = !art || art === 'text';
  return <div class={`code ${klartext ? 'code-text' : ''}`}>
    <button class="knopf-klein code-kopie" onClick={() => { kopiere(code); setDa(true); setTimeout(() => setDa(false), 1600); }}><Symbol n={da ? 'haken' : 'kopie'} g={13} />{da ? 'Kopiert' : 'Kopieren'}</button>
    <pre>{z.map((l, i) => <span key={i} class="cz"><Zeile z={l} />{'\n'}</span>)}</pre>
  </div>;
}

// ── Zeichen in einer Zeile ───────────────────────────────────────────────
const DATEI = /^\/?((?:[\w@.-]+\/)*[\w@.-]+\.(?:js|mjs|cjs|jsx|ts|tsx|css|html?|json|md|py|ya?ml|txt|csv|svg))(?::(\d+))?(?:-\d+)?$/i;
function CodeKurz({ t }) {
  const m = DATEI.exec(t.trim());
  if (m && /[a-z]/i.test(t)) return <button class="ort" onClick={() => oeffneDatei(m[1], m[2] ? Number(m[2]) : null)} title="Datei öffnen">{t.trim().replace(/^\//, '')}</button>;
  return <code>{t}</code>;
}
const WEB = /^https:\/\/[^\s"'<>]+$/;
// Wie in Markdown üblich: Im Fließtext wird aus „Versand &amp; Rückgabe“ das, was auf der Seite steht. In Code bleibt es.
const ZEICHEN = { amp: '&', lt: '<', gt: '>', quot: '"', nbsp: '\u00a0' }, klar = (t) => t.replace(/&(amp|lt|gt|quot|nbsp);/g, (_, n) => ZEICHEN[n]);
export function inline(text) {
  const aus = []; let rest = String(text), i = 0;
  const muster = /(`+)([\s\S]*?[^`])\1(?!`)|\*\*([^\n]+?)\*\*(?!\*)|(?<![\w*])\*(?!\s)([^*\n]+?)(?<!\s)\*(?!\w)|(?<!\w)_(?!\s)([^_\n]+?)(?<!\s)_(?!\w)|\[([^\]\n]+)\]\(([^)\s]+)\)|(https:\/\/[^\s<>"'`)\]]+[^\s<>"'`)\].,;:!?])|(?<![\w/.@:-])(\/?(?:[\w@-][\w@.-]*\/)+[\w@.-]+\.(?:js|mjs|jsx|css|html?|json|md|py)\b(?::\d+)?)/;
  while (rest) {
    const m = muster.exec(rest); if (!m) { aus.push(klar(rest)); break; }
    if (m.index) aus.push(klar(rest.slice(0, m.index)));
    if (m[1]) aus.push(<CodeKurz key={i++} t={m[2]} />);
    else if (m[3]) aus.push(<strong key={i++}>{inline(m[3])}</strong>);
    else if (m[4] || m[5]) aus.push(<em key={i++}>{inline(m[4] || m[5])}</em>);
    else if (m[6]) aus.push(WEB.test(m[7]) ? <Verweis key={i++} a={m[7]}>{m[6]}</Verweis> : DATEI.test(m[7].replace(/^\.?\//, '').replace(/#L(\d+)$/, ':$1')) ? <CodeKurz key={i++} t={m[7].replace(/^\.?\//, '').replace(/#L(\d+)$/, ':$1')} /> : m[6]);
    else if (m[8]) aus.push(<Verweis key={i++} a={m[8]}>{m[8].replace(/^https:\/\//, '')}</Verweis>);
    else if (m[9]) aus.push(/^[\w-]+\.(com|de|org|net|io)\//.test(m[9]) ? m[9] : <CodeKurz key={i++} t={m[9]} />);
    rest = rest.slice(m.index + m[0].length);
  }
  return aus;
}
export const Verweis = ({ a, children }) => <a href={a} onClick={(e) => { e.preventDefault(); tu('oeffne', { adresse: a }); }}>{children}</a>;

// ── Absätze, Listen, Tabellen ────────────────────────────────────────────
function lies(text) {
  const z = String(text || '').replace(/\r\n?/g, '\n').split('\n'), aus = []; let i = 0;
  const LISTE = /^(\s*)([-*•]|\d+[.)])\s+(.*)$/;
  while (i < z.length) {
    const l = z[i]; let m;
    if ((m = /^\s*(```+|~~~+)\s*([\w+-]*)/.exec(l))) { const e = m[1], k = []; i++; while (i < z.length && !z[i].trim().startsWith(e)) k.push(z[i++]); i++; aus.push({ a: 'code', art: m[2], t: k.join('\n') }); continue; }
    if (!l.trim()) { i++; continue; }
    if ((m = /^(#{1,6})\s+(.*?)\s*#*$/.exec(l))) { aus.push({ a: 'h', g: m[1].length, t: m[2] }); i++; continue; }
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(l)) { aus.push({ a: 'hr' }); i++; continue; }
    if (/^\s*\|.*\|\s*$/.test(l) && /^\s*\|?[\s:|-]+\|?\s*$/.test(z[i + 1] || '') && (z[i + 1] || '').includes('-')) {
      const zellen = (x) => x.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((y) => y.trim()); const kopf = zellen(l), r = []; i += 2; while (i < z.length && /\|/.test(z[i]) && z[i].trim()) r.push(zellen(z[i++])); aus.push({ a: 'tab', kopf, r }); continue;
    }
    if (/^\s*>/.test(l)) { const k = []; while (i < z.length && /^\s*>/.test(z[i])) k.push(z[i++].replace(/^\s*>\s?/, '')); aus.push({ a: 'zitat', t: k.join('\n') }); continue; }
    if (LISTE.test(l)) {
      const p = [];
      while (i < z.length && (LISTE.test(z[i]) || (z[i].trim() && /^\s{2,}/.test(z[i])) || (!z[i].trim() && LISTE.test(z[i + 1] || '')))) {
        const x = LISTE.exec(z[i]); if (x) p.push({ tief: x[1].length, nr: /\d/.test(x[2]) ? parseInt(x[2], 10) : 0, t: x[3] }); else if (z[i].trim() && p.length) p[p.length - 1].t += `\n${z[i].trim()}`; i++;
      }
      aus.push({ a: 'liste', p }); continue;
    }
    const k = [l]; i++; while (i < z.length && z[i].trim() && !/^\s*(```|~~~|#{1,6}\s|>|\|)/.test(z[i]) && !LISTE.test(z[i])) k.push(z[i++]);
    aus.push({ a: 'p', t: k.join('\n') });
  }
  return aus;
}
function Liste({ p }) {
  // Einrückung in Verschachtelung übersetzen
  const baue = (von, tief) => { const l = []; let i = von; while (i < p.length && p[i].tief >= tief) { if (p[i].tief > tief + 1 && l.length) { const [u, n] = baue(i, p[i].tief); l[l.length - 1].unter = u; i = n; } else { l.push({ ...p[i] }); i++; } } return [l, i]; };
  const zeige = (l) => { const O = l[0] && l[0].nr ? 'ol' : 'ul'; return <O start={l[0] && l[0].nr > 1 ? l[0].nr : undefined}>{l.map((x, i) => <li key={i}>{inline(x.t.replace(/^\[( |x)\]\s*/i, (y) => (/x/i.test(y) ? '✓ ' : '')))}{x.unter ? zeige(x.unter) : null}</li>)}</O>; };
  return zeige(baue(0, p[0] ? p[0].tief : 0)[0]);
}
const Umbruch = ({ t }) => t.split('\n').flatMap((x, i) => (i ? [<br key={`b${i}`} />, ...inline(x)] : inline(x)));

export function Text({ t }) {
  const b = useMemo(() => lies(t), [t]);
  return <div class="md">{b.map((x, i) => {
    switch (x.a) {
      case 'code': return <Code key={i} code={x.t} art={x.art} />;
      case 'h': { const H = `h${Math.min(6, x.g + 1)}`; return <H key={i} class={`md-h${Math.min(3, x.g)}`}>{inline(x.t)}</H>; }
      case 'hr': return <hr key={i} />;
      case 'zitat': return <blockquote key={i}><Umbruch t={x.t} /></blockquote>;
      case 'liste': return <Liste key={i} p={x.p} />;
      case 'tab': return <div key={i} class="tab"><table><thead><tr>{x.kopf.map((k, j) => <th key={j}>{inline(k)}</th>)}</tr></thead><tbody>{x.r.map((r, j) => <tr key={j}>{r.map((c, k) => <td key={k}>{inline(c)}</td>)}</tr>)}</tbody></table></div>;
      default: return <p key={i}><Umbruch t={x.t} /></p>;
    }
  })}</div>;
}
