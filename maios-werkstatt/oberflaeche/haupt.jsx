// Einstieg für App und VS Code.
import './stil.css';
import { render } from 'preact';
import { effect } from '@preact/signals';
import { verbinde, brueckeApp, brueckeVscode, ort } from './bruecke.js';
import { einst, starte, sag } from './zustand.js';
import { Rahmen } from './teile/rahmen.jsx';
import { NurVorschau } from './teile/werkbank.jsx';

const inVscode = typeof acquireVsCodeApi === 'function';
verbinde(inVscode ? brueckeVscode() : brueckeApp());
document.documentElement.dataset.ort = ort;

if (!inVscode) {
  const dunkel = window.matchMedia('(prefers-color-scheme: dark)');
  const farben = () => { const f = einst.value.farben; document.documentElement.dataset.farben = f === 'dunkel' || (f === 'windows' && dunkel.matches) ? 'dunkel' : 'hell'; };
  effect(farben); dunkel.addEventListener('change', farben);
}
window.addEventListener('unhandledrejection', (e) => { if (e.reason && e.reason.message) sag(e.reason.message, 'fehler'); });
// Hineingezogene Dateien nie im Fenster öffnen, nur der Auftragszettel nimmt sie an.
for (const n of ['dragover', 'drop']) window.addEventListener(n, (e) => { if (!e.defaultPrevented) e.preventDefault(); });

render(document.body.dataset.ansicht === 'vorschau' ? <NurVorschau /> : <Rahmen />, document.getElementById('werkstatt'));
starte().catch((e) => sag(e.message, 'fehler'));
