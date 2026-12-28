// Auf GitHub liegt etwas, das in diesem Ordner noch fehlt: sagen und auf
// Knopfdruck holen. Steht auf der Startseite und bei den Änderungen.
import { git, holt, holeStand } from '../zustand.js';
import { Symbol } from '../symbole.jsx';
import { Balken, datum } from './bausteine.jsx';

export function NeuerStand() {
  const g = git.value, h = holt.value;
  if (!h && !g.neues) return null;
  if (h && h.teil) return <div class="angebot neuer-stand laedt"><Symbol n="holen" /><span>{h.teil === 'laden' ? 'Lädt den neuesten Stand' : 'Tauscht die Dateien aus'}</span><small class="mono">{h.prozent} %</small><Balken key={h.teil} anteil={h.prozent / 100} name="Neuester Stand" /></div>;
  if (h) return <div class="angebot neuer-stand klemmt" role="alert"><Symbol n="achtung" /><span>{h.fehler}</span><button class="knopf-rund" aria-label="Schließen" onClick={() => { holt.value = null; }}><Symbol n="kreuz" g={12} /></button><button class="knopf-rand klein" onClick={holeStand}>Noch einmal</button></div>;
  return <div class="angebot neuer-stand"><Symbol n="holen" /><span>{g.voraus || !g.letzter ? 'Auf GitHub liegt etwas Neues, das in deinem Ordner noch fehlt.' : `Dein Ordner ist vom ${datum(g.letzter.zeit)}. Auf GitHub liegt ein neuerer Stand.`}</span><button class="knopf-rand klein" onClick={holeStand}>Holen</button></div>;
}
