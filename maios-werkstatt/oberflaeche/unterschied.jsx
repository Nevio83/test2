// Vorher und nachher nebeneinander gelesen: Zeile für Zeile, und in jeder
// Zeile nur das hervorgehoben, was sich wirklich geändert hat. In marke.css
// sind Zeilen 400 Zeichen lang, darum wird Gleiches in der Mitte ausgelassen.
import { useMemo, useState } from 'preact/hooks';
import { vergleiche } from '../kern/diff.js';
import { zerlege, spracheVon } from './text.jsx';
import { Symbol } from './symbole.jsx';

const stuecke = (t) => t.match(/[\p{L}\p{N}_-]+|\s+|[^\p{L}\p{N}_\s-]/gu) || [];
// Bereiche [von, bis), die in alt bzw. neu anders sind
function inDerZeile(alt, neu) {
  if (alt.length > 6000 || neu.length > 6000) return null;
  const f = vergleiche(stuecke(alt).join('\n'), stuecke(neu).join('\n')), a = [], b = []; let i = 0, j = 0, gleich = 0;
  const dazu = (l, v, w) => { const z = l[l.length - 1]; if (z && v - z[1] <= 1) z[1] = w; else l.push([v, w]); };
  for (const [art, t] of f) { if (art === '=') { i += t.length; j += t.length; if (t.trim()) gleich += t.length; } else if (art === '-') { dazu(a, i, i + t.length); i += t.length; } else { dazu(b, j, j + t.length); j += t.length; } }
  return gleich < Math.min(alt.trim().length, neu.trim().length) * 0.35 ? null : { a, b };
}
const RAND = 46;
function ZeileMit({ text, bereiche, sprache, ganz }) {
  const teile = useMemo(() => {
    let p = 0; const roh = zerlege(text, sprache)[0] || [], aus = [];
    for (const [t, k] of roh) {
      let v = p; const e = p + t.length;
      while (v < e) { const r = (bereiche || []).find(([x, y]) => x <= v && v < y), n = r ? Math.min(e, r[1]) : Math.min(e, ...(bereiche || []).filter(([x]) => x > v).map(([x]) => x)); aus.push({ v, t: text.slice(v, n), k, an: Boolean(r) }); v = n; }
      p = e;
    }
    return aus;
  }, [text, sprache, bereiche]);
  if (ganz || text.length < 170 || !bereiche || !bereiche.length) return teile.map((x, i) => <span key={i} class={`${x.k}${x.an ? ' an' : ''}`}>{x.t}</span>);
  // Nur die Umgebung der Änderungen
  const sichtbar = (v) => bereiche.some(([x, y]) => v >= x - RAND && v < y + RAND) || v < 40; const aus = []; let luecke = false;
  for (const x of teile) {
    let s = ''; for (let i = 0; i <= x.t.length; i++) { const da = i < x.t.length && sichtbar(x.v + i); if (da) { if (luecke) { aus.push(<span class="luecke">…</span>); luecke = false; } s += x.t[i]; } else { if (s) aus.push(<span class={`${x.k}${x.an ? ' an' : ''}`}>{s}</span>); s = ''; if (i < x.t.length) luecke = true; } }
  }
  if (luecke) aus.push(<span class="luecke">…</span>);
  return aus;
}

export function Block({ b, datei, zurueck = null }) {
  const [ganz, setGanz] = useState(false), sprache = spracheVon(datei);
  const paare = useMemo(() => {
    const p = new Map(); let i = 0; const z = b.zeilen;
    while (i < z.length) {
      if (z[i].art !== '-') { i++; continue; } const a = i; while (i < z.length && z[i].art === '-') i++; const c = i; while (i < z.length && z[i].art === '+') i++;
      for (let k = 0; k < Math.min(c - a, i - c); k++) { const r = inDerZeile(z[a + k].text, z[c + k].text); if (r) { p.set(a + k, r.a); p.set(c + k, r.b); } }
    }
    return p;
  }, [b]);
  const lang = b.zeilen.some((x, i) => x.text.length > (x.art === '=' ? 90 : paare.has(i) ? 170 : Infinity));
  return <div class="block">
    <div class="block-kopf"><span class="mono">Zeile {b.neuAb}</span>{lang && <button class="knopf-text klein" onClick={() => setGanz(!ganz)}>{ganz ? 'kürzer' : 'ganze Zeilen'}</button>}{zurueck && <button class="knopf-text klein" onClick={zurueck}><Symbol n="zurueck" g={12} />Diese Stelle zurück</button>}</div>
    <div class={`block-zeilen ${ganz ? 'ganz' : ''}`} role="table">{b.zeilen.map((x, i) => <div key={i} class={`dz ${x.art === '+' ? 'plus' : x.art === '-' ? 'minus' : 'gleich'}`}><span class="dz-nr" aria-hidden="true">{x.art === '-' ? x.alt : x.neu}</span><span class="dz-art">{x.art === '=' ? '' : x.art === '+' ? '+' : '−'}</span><code><ZeileMit text={x.text} bereiche={paare.get(i)} sprache={sprache} ganz={ganz || !paare.has(i)} /></code></div>)}</div>
  </div>;
}
export const Zahl = ({ plus, minus }) => <span class="zahl mono">{plus > 0 && <span class="z-plus">+{plus}</span>}{minus > 0 && <span class="z-minus">−{minus}</span>}</span>;
