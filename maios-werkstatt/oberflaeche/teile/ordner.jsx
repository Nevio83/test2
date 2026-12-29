// Welcher Ordner? Einen nehmen, den es schon gibt, oder für etwas Neues einen anlegen.
import { useState } from 'preact/hooks';
import { stand, tu, neuesProjekt } from '../zustand.js';
import { Symbol } from '../symbole.jsx';

export function NeuesProjekt() {
  const [name, setName] = useState(''), [laeuft, setLaeuft] = useState(false);
  const los = async (e) => { e.preventDefault(); if (laeuft || !name.trim()) return; setLaeuft(true); if (!await neuesProjekt(name)) setLaeuft(false); };
  return <form class="neues-projekt" onSubmit={los}><label for="projekt-name">Wie soll es heißen?</label>
    <div class="feld-knopf"><input id="projekt-name" type="text" maxlength="60" placeholder="z. B. Snake" autocomplete="off" value={name} ref={(x) => { if (x && !x.dataset.da) { x.dataset.da = 1; x.focus(); } }} onInput={(e) => setName(e.currentTarget.value)} /><button class="knopf-tinte klein" disabled={laeuft || !name.trim()}>Anlegen</button></div>
    <small>Kommt in den Ordner <span class="mono">{stand.value.projekte}</span></small></form>;
}

export function Ordnerwahl() {
  const s = stand.value, [neu, setNeu] = useState(false), da = s.vorschlaege || [], weg = s.verloren;
  return <div class="hinweis-kasten">{weg ? <p title={weg}><b>„{weg.split(/[\\/]/).pop()}“ liegt nicht mehr da, wo es war.</b> Hast du den Ordner verschoben? Dann öffne ihn dort, wo er jetzt liegt. Deine Aufträge kommen mit.</p> : <p><b>Welcher Ordner?</b> Nimm den Ordner, in dem der Shop liegt, oder fang etwas Neues an. Die Werkstatt liest und ändert nur dort.</p>}
    {neu ? <NeuesProjekt /> : <div class="reihe">{da.slice(0, 3).map((o) => <button key={o} class="knopf-rand klein" title={o} onClick={() => tu('projekt', { ordner: o })}><Symbol n="ordner" g={14} />{o.split(/[\\/]/).slice(-2).join('/')}</button>)}<button class="knopf-rand klein" onClick={() => tu('waehleOrdner')}><Symbol n="ordner" g={14} />Ordner wählen</button><button class="knopf-rand klein" onClick={() => setNeu(true)}><Symbol n="plus" g={13} />Neues Projekt</button></div>}</div>;
}
