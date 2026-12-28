// Symbole aus Bootstrap Icons, derselbe Satz wie im Shop. Der Bau holt nur die
// Pfade (werkzeug/oberflaeche.mjs), hier steht, wie sie in der Werkstatt heißen.
import plus from 'symbol:plus-lg';
import los from 'symbol:arrow-return-left';
import stopp from 'symbol:stop-fill';
import haken from 'symbol:check-lg';
import kreuz from 'symbol:x-lg';
import lupe from 'symbol:search';
import blatt from 'symbol:file-earmark-text';
import stift from 'symbol:pencil';
import befehl from 'symbol:terminal';
import auge from 'symbol:eye';
import paket from 'symbol:box-seam';
import zahnrad from 'symbol:gear';
import cloud from 'symbol:cloud';
import laptop from 'symbol:laptop';
import auto from 'symbol:shuffle';
import runter from 'symbol:chevron-down';
import weiter from 'symbol:chevron-right';
import klammer from 'symbol:paperclip';
import handy from 'symbol:phone';
import rechner from 'symbol:display';
import neu from 'symbol:arrow-clockwise';
import zurueck from 'symbol:arrow-counterclockwise';
import links from 'symbol:arrow-left';
import raus from 'symbol:box-arrow-up-right';
import code from 'symbol:code-slash';
import kopie from 'symbol:copy';
import ordner from 'symbol:folder2';
import git from 'symbol:diagram-2';
import leiste from 'symbol:layout-sidebar';
import werkbank from 'symbol:layout-sidebar-reverse';
import kaefer from 'symbol:bug';
import frage from 'symbol:question-circle';
import hakenfeld from 'symbol:check2-square';
import film from 'symbol:film';
import schild from 'symbol:tag';
import brief from 'symbol:envelope';
import zeitung from 'symbol:newspaper';
import text from 'symbol:type';
import globus from 'symbol:translate';
import sprechblase from 'symbol:chat-text';
import ziel from 'symbol:crosshair';
import achtung from 'symbol:exclamation-triangle';
import gesperrt from 'symbol:slash-circle';
import schluessel from 'symbol:key';
import laden from 'symbol:download';
import muell from 'symbol:trash3';
import pause from 'symbol:pause';
import mehr from 'symbol:three-dots';
import liste from 'symbol:list-ul';
import schloss from 'symbol:lock';
import hoch from 'symbol:cloud-upload';
import holen from 'symbol:cloud-download';
import chip from 'symbol:cpu';
import verlauf from 'symbol:clock-history';
import haus from 'symbol:house';
import maios from 'symbol:maios';

const ALLE = { plus, los, stopp, haken, kreuz, lupe, blatt, stift, befehl, auge, paket, zahnrad, cloud, laptop, auto, runter, weiter, klammer, handy, rechner, neu, zurueck, links, raus, code, kopie, ordner, git, leiste, werkbank, kaefer, frage, hakenfeld, film, schild, brief, zeitung, text, globus, sprechblase, ziel, achtung, gesperrt, schluessel, laden, muell, pause, mehr, liste, schloss, hoch, holen, chip, verlauf, haus };
// Die Auftragskarten nennen ihr Symbol selbst (kern/vorlagen.js).
const KARTEN = { haken: 'hakenfeld' };

export function Symbol({ n, g = 16, karte = false }) {
  const t = ALLE[(karte && KARTEN[n]) || n] || ALLE.blatt;
  return <svg class="s" width={g} height={g} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">{t.map(([T, a], i) => <T key={i} {...a} />)}</svg>;
}
export const symbolNamen = Object.keys(ALLE);

// Das M aus dem Logo von Maios (images/favicon.svg).
export const Marke = ({ g = 22 }) => <svg class="marke" width={g} height={g} viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="6" fill="var(--marke-grund)" />{maios.filter(([T]) => T === 'path').map(([T, a], i) => <T key={i} d={a.d} fill="var(--marke-zeichen)" />)}</svg>;
