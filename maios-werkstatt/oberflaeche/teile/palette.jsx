// Strg+K: alles über die Tastatur erreichen. Seiten, Karten, Aufträge,
// Dateien und Produktseiten in einer Liste.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { palette, karten, ordnerwahl, auftraege, projekt, git, einst, setze, geheZu, neuerAuftrag, oeffneAuftrag, zeigeBank, oeffneDatei, starteVorschau, holeStand } from '../zustand.js';
import { rufe, ort } from '../bruecke.js';
import { Symbol } from '../symbole.jsx';

const glatt = (t) => String(t).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
function punkte(name, w) { const n = glatt(name); if (!w) return 1; if (n.startsWith(w)) return 4; if (n.split(/[\s/._-]+/).some((x) => x.startsWith(w))) return 3; return n.includes(w) ? 2 : w.split(/\s+/).every((x) => n.includes(x)) ? 1 : 0; }

export function Palette() {
  const [t, setT] = useState(''), [i, setI] = useState(0), [dateien, setDateien] = useState([]), [produkte, setProdukte] = useState([]), liste = useRef(null), zurueck = useRef(document.activeElement);
  const zu = () => { palette.value = false; if (zurueck.current && zurueck.current.focus) zurueck.current.focus(); };
  useEffect(() => { if (projekt.value) rufe('dateien').then(setDateien).catch(() => {}); }, []);
  useEffect(() => { let an = true; if (t.trim().length > 1 && projekt.value) rufe('produkte', { frage: t }).then((l) => { if (an) setProdukte(l.slice(0, 4)); }).catch(() => {}); else setProdukte([]); return () => { an = false; }; }, [t]);
  const w = glatt(t.trim()), app = ort !== 'vscode';
  const l = useMemo(() => {
    const q = einst.value.quelle, tun = [
      { n: 'Neuer Auftrag', k: 'Strg N', s: 'plus', f: () => neuerAuftrag() }, { n: 'Modelle', s: 'chip', f: () => geheZu('modelle') }, { n: 'Einstellungen', s: 'zahnrad', f: () => geheZu('einstellungen') }, ...(app ? [{ n: 'Neues Projekt', s: 'ordner', f: () => { ordnerwahl.value = 'neu'; } }] : []),
      ...(projekt.value ? [{ n: 'Vorschau öffnen', s: 'auge', f: () => starteVorschau() }, ...(git.value.fern ? [{ n: 'Neuesten Stand holen', s: 'holen', f: holeStand }] : []), ...(app ? [{ n: 'Änderungen ansehen', s: 'git', f: () => zeigeBank('aenderungen') }, { n: 'Dateien durchsuchen', s: 'blatt', f: () => { zeigeBank('dateien'); setTimeout(() => { const x = document.querySelector('[data-datei-suche]'); if (x) x.focus(); }, 60); } }, { n: 'Befehl ausführen', s: 'befehl', f: () => { zeigeBank('befehle'); setTimeout(() => { const x = document.querySelector('.befehl-eingabe input'); if (x) x.focus(); }, 60); } }] : [])] : []),
      ...[['auto', 'Automatisch wählen'], ['cloud', 'In der Cloud arbeiten'], ['laptop', 'Auf dem Laptop arbeiten']].filter(([x]) => x !== q).map(([x, n]) => ({ n, s: x, f: () => setze('quelle', x) }))
    ];
    const g = (name, liste2, max) => { const x = liste2.map((y) => [punkte(y.n, w), y]).filter(([p]) => p > 0).sort((a, b) => b[0] - a[0]).slice(0, max).map(([, y]) => y); return x.length ? [{ name, l: x }] : []; };
    return [...g('Aktionen', tun, w ? 5 : 6), ...g('Auftragskarten', karten.value.filter((k) => !k.braucht || projekt.value).map((k) => ({ n: k.titel, d: k.kurz, s: k.symbol, karte: true, f: () => neuerAuftrag(k.id) })), w ? 5 : 0), ...g('Aufträge', auftraege.value.map((a) => ({ n: a.titel, d: a.nr ? `Nr. ${a.nr}` : '', s: 'verlauf', f: () => oeffneAuftrag(a.id) })), w ? 6 : 4),
      ...(produkte.length ? [{ name: 'Produktseiten', l: produkte.map((p) => ({ n: p.name, d: `Nr. ${p.id}, ${p.preis}`, s: 'paket', f: () => starteVorschau(`/produkte/${p.slug}.html`) })) }] : []), ...(w.length > 1 ? g('Dateien', dateien.map((d) => ({ n: d.split('/').pop(), d: d.includes('/') ? d.slice(0, d.lastIndexOf('/')) : '', s: 'blatt', f: () => oeffneDatei(d) })), 7) : [])];
  }, [w, dateien, produkte]);
  const flach = l.flatMap((g) => g.l); useEffect(() => { setI(0); }, [w]);
  const los = (x) => { palette.value = false; x.f(); };
  const taste = (e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = (i + (e.key === 'ArrowDown' ? 1 : -1) + flach.length) % Math.max(1, flach.length); setI(n); const x = liste.current.querySelectorAll('[role=option]')[n]; if (x) x.scrollIntoView({ block: 'nearest' }); } else if (e.key === 'Enter') { e.preventDefault(); if (flach[i]) los(flach[i]); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zu(); } else if (e.key === 'Tab') e.preventDefault(); };
  let nr = -1;
  return <div class="palette-grund" onMouseDown={(e) => { if (e.target === e.currentTarget) zu(); }}><div class="palette" role="dialog" aria-label="Suchen und ausführen"><div class="palette-feld"><Symbol n="lupe" g={16} /><input type="text" placeholder="Suchen oder ausführen" aria-label="Suchen oder ausführen" value={t} ref={(x) => { if (x && !x.dataset.da) { x.dataset.da = 1; x.focus(); } }} onInput={(e) => setT(e.currentTarget.value)} onKeyDown={taste} /></div>
    <div class="palette-liste" role="listbox" ref={liste}>{l.map((g) => <section key={g.name}><h2>{g.name}</h2>{g.l.map((x) => { const n = ++nr; return <button key={`${x.n}${x.d || ''}`} role="option" tabIndex={-1} aria-selected={n === i} onMouseMove={() => i !== n && setI(n)} onClick={() => los(x)}><Symbol n={x.s} karte={x.karte} g={15} /><span>{x.n}</span>{x.d && <small>{x.d}</small>}{x.k && <kbd class="mono">{x.k}</kbd>}</button>; })}</section>)}{!flach.length && <p class="leer">Nichts gefunden</p>}</div></div></div>;
}
