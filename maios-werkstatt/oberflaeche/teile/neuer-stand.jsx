// Alles, was man über den Ordner selbst wissen muss: Auf GitHub liegt etwas Neueres, Windows lässt hier nichts
// ändern, oder das Projekt liegt inzwischen woanders. Steht auf der Startseite und bei den Änderungen.
import { git, projekt, holt, holeStand, zieheUm, tu } from '../zustand.js';
import { Symbol } from '../symbole.jsx';
import { Balken, datum } from './bausteine.jsx';

const TEILE = { laden: 'Lädt den neuesten Stand', einbauen: 'Tauscht die Dateien aus', kopieren: 'Legt den neuen Ordner an', bausteine: 'Kopiert die Bausteine für die Vorschau' };

export function NeuerStand() {
  const g = git.value, h = holt.value, p = projekt.value;
  if (h && h.teil) return <div class="angebot neuer-stand laedt"><Symbol n="holen" /><span>{TEILE[h.teil]}</span><small class="mono">{h.prozent} %</small><Balken key={h.teil} anteil={h.prozent / 100} name={TEILE[h.teil]} /></div>;
  if (h) return <div class="angebot neuer-stand klemmt" role="alert"><Symbol n="achtung" /><span>{h.fehler}</span><button class="knopf-rund" aria-label="Schließen" onClick={() => { holt.value = null; }}><Symbol n="kreuz" g={12} /></button><button class="knopf-rand klein" onClick={p && p.gesperrt ? zieheUm : holeStand}>Noch einmal</button></div>;
  if (p && p.umgezogen) return <div class="angebot neuer-stand"><Symbol n="ordner" /><span>{p.istMaios ? 'Der Shop' : 'Dieses Projekt'} liegt jetzt in <span class="mono">{p.umgezogen}</span>. Hier ist noch der alte Ordner.</span><button class="knopf-rand klein" onClick={() => tu('projekt', { ordner: p.umgezogen })}>Dorthin wechseln</button></div>;
  if (p && p.gesperrt) return <Umzug p={p} />;
  if (!g.neues) return null;
  return <div class="angebot neuer-stand"><Symbol n="holen" /><span>{g.voraus || !g.letzter ? 'Auf GitHub liegt etwas Neues, das in deinem Ordner noch fehlt.' : `Dein Ordner ist vom ${datum(g.letzter.zeit)}. Auf GitHub liegt ein neuerer Stand.`}</span><button class="knopf-rand klein" onClick={holeStand}>Holen</button></div>;
}

const Umzug = ({ p }) => <section class="neuer-stand umzug"><Symbol n="schloss" /><div><h2>Windows schützt diesen Ordner</h2>
    <p>{p.nurGit ? 'Git darf hier nichts ändern. Darum klappen das Holen von GitHub und das Speichern nicht.' : `Die Werkstatt darf hier lesen, aber nichts ändern.${git.value.fern ? ' Darum klappt auch das Holen von GitHub nicht.' : ''}`} Mit einem Klick bringt sie {p.istMaios ? 'den Shop' : 'das Projekt'} in einen freien Ordner{git.value.fern ? ' und holt dort gleich den neuesten Stand' : ''}:</p>
    <p class="mono">{p.gesperrt}</p>
    <button class="knopf-tinte" onClick={zieheUm}>In den neuen Ordner bringen</button>
    <small>Der alte Ordner bleibt, wie er ist. Zugangsdaten (.env) kommen nicht mit.</small></div></section>;
