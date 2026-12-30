// Seite „Einstellungen“: wenig, und nur was man wirklich braucht.
import { useEffect, useState } from 'preact/hooks';
import { stand, einst, projekt, git, setze, tu, bauInVscode } from '../zustand.js';
import { rufe, ort } from '../bruecke.js';
import { Symbol, Marke } from '../symbole.jsx';
import { Umschalter } from './bausteine.jsx';
import { Ordnerwahl } from './ordner.jsx';

const FARBEN = [{ id: 'hell', name: 'Hell' }, { id: 'dunkel', name: 'Dunkel' }, { id: 'windows', name: 'Wie Windows' }];

export function Einstellungen() {
  const p = projekt.value, s = stand.value, g = git.value;
  return <div class="seite einstellungen">
    <h1>Einstellungen</h1>
    <section class="einst"><div><h2>Projektordner</h2><p>Nur hier liest und ändert die Werkstatt.</p></div><div>
      {p ? <p class="mono ordner-pfad">{p.ordner}{g.da && g.zweig ? <small>Zweig {g.zweig}</small> : null}</p> : null}{p ? <button class="knopf-rand klein" onClick={() => tu('waehleOrdner')}><Symbol n="ordner" g={14} />Anderen Ordner wählen</button> : <Ordnerwahl />}</div></section>
    {ort !== 'vscode' && <section class="einst"><div><h2>Farben</h2></div><div><Umschalter name="Farben" wert={einst.value.farben} wahl={FARBEN} setze={(w) => setze('farben', w)} /></div></section>}
    {ort !== 'vscode' && <VsCode />}
    <section class="einst"><div><h2>Sicherheit</h2><p>Das ist fest eingebaut und lässt sich nicht abschalten.</p></div><ul class="fest">
      <li><Symbol n="schloss" g={14} />Zugangsdaten wie die .env liest kein Modell.</li><li><Symbol n="schloss" g={14} />Kasse, Preise, Gutscheine, Anmeldung und Rechtstexte ändert die Werkstatt nur, wenn du die Änderung gesehen und erlaubt hast.</li><li><Symbol n="schloss" g={14} />Auf „main“ wird nichts gespeichert und nichts hochgeladen, live gehen kann von hier aus nichts.</li><li><Symbol n="schloss" g={14} />Vor jeder Änderung wird der alte Stand gemerkt.</li></ul></section>
    <section class="einst"><div><h2>Über</h2></div><div class="ueber"><Marke g={40} /><p><b>Maios Werkstatt {s.version}</b><span class="reihe">{ort !== 'vscode' && <button class="knopf-text klein" onClick={() => tu('oeffneDaten')}>Ordner mit den Daten</button>}<button class="knopf-text klein" onClick={() => tu('lizenzen')}>Lizenzen</button></span></p></div></section>
  </div>;
}

function VsCode() {
  const v = stand.value.vscode, [laeuft, setLaeuft] = useState(false);
  useEffect(() => { rufe('vscodeStand').then((n) => { stand.value = { ...stand.value, vscode: n }; }).catch(() => {}); }, []); // vielleicht hat er VS Code gerade erst installiert
  const ein = async () => { setLaeuft(true); await bauInVscode(); setLaeuft(false); };
  return <section class="einst"><div><h2>VS Code</h2><p>Dieselbe Werkstatt als Seitenleiste in VS Code, mit denselben Modellen und Schlüsseln.</p></div><div>
    {!v.da ? <><p>VS Code ist auf diesem Rechner nicht installiert.</p><button class="knopf-rand klein" onClick={() => tu('oeffne', { adresse: 'https://code.visualstudio.com/' })}>VS Code holen<Symbol n="raus" g={13} /></button></>
      : v.eingebaut === v.neu ? <p class="gut"><Symbol n="haken" g={14} />Eingebaut, Fassung {v.eingebaut}</p> : <button class="knopf-tinte" disabled={laeuft} onClick={ein}>{laeuft ? 'Baut ein …' : v.eingebaut ? `Auf Fassung ${v.neu} bringen` : 'In VS Code einbauen'}</button>}</div></section>;
}
