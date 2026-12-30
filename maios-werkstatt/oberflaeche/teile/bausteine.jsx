// Kleine Teile, die überall vorkommen.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Symbol } from '../symbole.jsx';

export function Umschalter({ name, wert, wahl, setze, gross = false }) {
  const ref = useRef(null);
  const taste = (e) => { const i = wahl.findIndex((w) => w.id === wert), d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d) return; e.preventDefault(); const n = wahl[(i + d + wahl.length) % wahl.length]; setze(n.id); setTimeout(() => { const b = ref.current && ref.current.querySelector('[aria-checked="true"]'); if (b) b.focus(); }, 0); };
  return <div class={`umschalter ${gross ? 'gross' : ''}`} role="radiogroup" aria-label={name} ref={ref} onKeyDown={taste}>{wahl.map((w) => <button key={w.id} role="radio" aria-checked={w.id === wert} tabIndex={w.id === wert ? 0 : -1} title={w.titel} onClick={() => setze(w.id)}>{w.symbol && <Symbol n={w.symbol} g={14} />}<span>{w.name}</span>{w.punkt && <i class={`punkt ${w.punkt}`} />}</button>)}</div>;
}

// Aufklappendes Feld unter oder über einem Knopf; schließt bei Klick daneben und bei Esc.
export function Klappe({ auf, zu, children, oben = false, rechts = false, breit = 300, name }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!auf) return undefined;
    const klick = (e) => { if (ref.current && !ref.current.parentElement.contains(e.target)) zu(); }, taste = (e) => { if (e.key === 'Escape') { e.stopPropagation(); zu(); } };
    document.addEventListener('mousedown', klick); document.addEventListener('keydown', taste, true); const f = ref.current && ref.current.querySelector('input,button'); if (f) f.focus();
    return () => { document.removeEventListener('mousedown', klick); document.removeEventListener('keydown', taste, true); };
  }, [auf]);
  return auf ? <div class={`klappe ${oben ? 'oben' : ''} ${rechts ? 'rechts' : ''}`} style={{ width: breit }} role="dialog" aria-label={name} ref={ref}>{children}</div> : null;
}

export function Uhr({ seit, bis = null }) {
  const [, n] = useState(0); useEffect(() => { const u = setInterval(() => n((x) => x + 1), 1000); return () => clearInterval(u); }, []);
  const s = Math.max(0, Math.round((bis ? bis - Date.now() : Date.now() - seit) / 1000)); return <span class="mono">{bis ? 'in ' : ''}{dauer(s * 1000)}</span>;
}
export const dauer = (ms) => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')} s`; };
export const gb = (n) => `${(n / 1e9).toFixed(1).replace('.', ',')} GB`;
export const zahl = (n) => Number(n || 0).toLocaleString('de-DE');
export const uhrzeit = (t) => new Date(t).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' });
export const datum = (t) => new Date(t).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
export const tagesName = (t) => { const h = new Date(); h.setHours(0, 0, 0, 0); const d = Math.floor((h - new Date(t).setHours(0, 0, 0, 0)) / 864e5); return d <= 0 ? 'Heute' : d === 1 ? 'Gestern' : d < 7 ? 'Diese Woche' : d < 31 ? 'Dieser Monat' : 'Älter'; };

export const Balken = ({ anteil, name }) => <span class="balken" role="progressbar" aria-label={name} aria-valuemin="0" aria-valuemax="100" aria-valuenow={Math.round(anteil * 100)}><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, anteil))})` }} /></span>;
export const Schalter = ({ an, setze, name }) => <button class="schalter" role="switch" aria-checked={an} aria-label={name} onClick={() => setze(!an)}><i /></button>;

// Zweimal drücken statt Rückfragefenster.
export function Sicher({ tun, frage = 'Wirklich?', class: k = 'knopf-text', children, ...mehr }) {
  const [f, setF] = useState(false); useEffect(() => { if (!f) return undefined; const u = setTimeout(() => setF(false), 3500); return () => clearTimeout(u); }, [f]);
  return <button {...mehr} class={`${k} ${f ? 'sicher' : ''}`} onClick={(e) => { e.stopPropagation(); if (f) { setF(false); tun(); } else setF(true); }}>{f ? frage : children}</button>;
}
