// Das unsichtbare Fenster, in dem Werkbank und Seitenfoto malen lassen. Sein Bild muss auf den Punkt so groß sein wie bestellt.
//
// Steht die Anzeige von Windows auf 125, 150 oder 175 %, rechnet Electron jede Fenstergröße in Bildschirmpunkte um und wieder
// zurück und rundet dabei auf. Auf einem Laptop mit 150 % wurden so aus 1920 Punkten 1928, und die Werkbank wartete
// vergeblich auf ihr Bild. Dagegen dreierlei, jedes hilft für sich:
//   OHNE_SKALIERUNG  Aufrufschalter für beide Prozesse: Die Vergrößerung des Bildschirms geht sie nichts an
//   passe            stellt das Fenster nach, bis die Größe stimmt
//   ausschnitt       nimmt aus einem zu großen Bild die linke obere Ecke

const OHNE_SKALIERUNG = '--force-device-scale-factor=1';

/** Stellt ein Fenster nach, bis es genau breite × hoehe groß ist. Geht das nicht auf, bleibt es lieber etwas zu groß. */
function passe(fenster, breite, hoehe) {
  const stelle = (b, h) => { fenster.setBounds({ x: 0, y: 0, width: b, height: h }); return fenster.getSize(); };
  let b = breite, h = hoehe;
  for (let i = 0; i < 6; i++) {
    const [w, v] = stelle(b, h);
    if (w === breite && v === hoehe) return true;
    b += breite - w;
    h += hoehe - v;
  }
  for (let mehr = 0; mehr < 12; mehr++) {
    const [w, v] = stelle(breite + mehr, hoehe + mehr);
    if (w >= breite && v >= hoehe) break;
  }
  return false;
}

/**
 * Öffnet eine unsichtbare Seite von breite × hoehe CSS-Punkten, jeder mit dpr × dpr Bildpunkten gemalt.
 * Das Fenster selbst ist um den Teiler kleiner und passt so auf jeden Bildschirm; breite und hoehe müssen durch ihn teilbar sein.
 */
function unsichtbar(breite, hoehe, { dpr = 1, teiler }) {
  const { BrowserWindow } = require('electron');
  const fenster = new BrowserWindow({
    show: false, x: 0, y: 0, width: breite / teiler, height: hoehe / teiler, frame: false, thickFrame: false, enableLargerThanScreen: true,
    webPreferences: { offscreen: { deviceScaleFactor: dpr * teiler }, zoomFactor: 1 / teiler, backgroundThrottling: false, sandbox: true, contextIsolation: true, spellcheck: false }
  });
  passe(fenster, breite / teiler, hoehe / teiler);
  return fenster;
}

/** Die linke obere Ecke eines gemalten Bildes, breite × hoehe Punkte als BGRA; null, wenn das Bild kleiner ist. */
function ausschnitt(bild, breite, hoehe) {
  const g = bild.getSize(1);
  if (g.width < breite || g.height < hoehe) return null;
  const roh = bild.toBitmap();
  if (g.width === breite) return roh.subarray(0, breite * hoehe * 4);
  const ecke = Buffer.allocUnsafe(breite * hoehe * 4);
  for (let y = 0; y < hoehe; y++) roh.copy(ecke, y * breite * 4, y * g.width * 4, (y * g.width + breite) * 4);
  return ecke;
}

/**
 * Die Farbmarke rechts unten beweist, dass ein gemaltes Bild den letzten Stand zeigt. Links trägt sie einen Streifen in der
 * Gegenfarbe: Eine einzelne Farbe kann auch das Motiv selbst haben, dann gälte ein altes Bild als neu.
 */
const markenStil = (breite, hoehe, kante) => `position:fixed;box-sizing:border-box;left:${breite - kante}px;top:${hoehe - kante}px;width:${kante}px;height:${kante}px;border:0 solid;border-left-width:1px;z-index:2147483647;pointer-events:none`;
const markenFarben = (farbe) => [farbe, farbe.map((x) => x ^ 128)].map((f) => `rgb(${f})`);

/** Trägt der Ausschnitt rechts unten die Marke in dieser Farbe [rot, grün, blau]? kante zählt in Bildpunkten. */
const zeigt = (roh, kante, farbe) => farbe.every((f, i) => { const o = roh.length - 2 - i; return Math.abs(roh[o] - f) < 4 && Math.abs(roh[o - (kante - 1) * 4] - (f ^ 128)) < 4; });

/** Überdeckt die Farbmarke (kante × kante Punkte rechts unten) mit dem Punkt schräg darüber. */
function verdecke(roh, breite, hoehe, kante) {
  const q = ((hoehe - kante - 1) * breite + breite - kante - 1) * 4;
  for (let y = hoehe - kante; y < hoehe; y++) for (let x = breite - kante; x < breite; x++) roh.copyWithin((y * breite + x) * 4, q, q + 4);
  return roh;
}

module.exports = { OHNE_SKALIERUNG, passe, unsichtbar, ausschnitt, markenStil, markenFarben, zeigt, verdecke };
