// Prüft das unsichtbare Fenster, in dem die Bilder entstehen.
//
// Vorfall vom 27.12.2026: Auf einem Laptop mit 150 % Anzeigegröße brach jedes Video ab („Kein neues Bild vom Grafiksystem
// (1080x1928)“). Windows hatte das Fenster von 480 auf 482 Punkte aufgerundet, gewartet wurde auf genau 1080 × 1920.

const { test } = require('node:test');
const assert = require('node:assert/strict');
const { passe, ausschnitt, zeigt, verdecke } = require('../app/kern/fenster.js');

/**
 * Rechnet Fenstermaße wie Electron 45 unter Windows: Jedes Fenster ohne Rahmen bekommt links, rechts und unten einen
 * unsichtbaren Rand, wird in Bildschirmpunkte umgerechnet und beim Nachfragen wieder zurück, beide Male aufgerundet.
 */
class Windows {
  constructor(skala, rand) { Object.assign(this, { skala, rand, px: [0, 0] }); }

  setBounds({ x, y, width, height }) {
    const s = this.skala, r = this.rand;
    this.px = [Math.ceil((x + width + r) * s) - Math.floor((x - r) * s), Math.ceil((y + height + r) * s) - Math.floor(y * s)];
  }

  getSize() { return [Math.ceil(this.px[0] / this.skala) - 2 * this.rand, Math.ceil(this.px[1] / this.skala) - this.rand]; }

  /** So öffnet Electron ein Fenster ohne feste Stelle: erst die Größe setzen, dann in die Mitte der Arbeitsfläche rücken. */
  oeffne(width, height, breit, hoch) {
    this.setBounds({ x: this.rand, y: 0, width, height });
    const [w, h] = this.getSize();
    this.setBounds({ x: Math.floor((breit - w) / 2), y: Math.floor((hoch - h) / 2), width: w, height: h });
    return this.getSize();
  }
}

test('Fenster: Ohne Nachstellen kommt bei 150 % genau die Größe vom Laptop heraus', () => {
  assert.deepEqual(new Windows(1.5, 7).oeffne(270, 480, 1280, 672), [270, 482]);
  assert.deepEqual(new Windows(1, 8).oeffne(270, 480, 1920, 1032), [270, 480], 'bei 100 % fällt der Fehler nicht auf');
});

test('Fenster: Nachgestellt stimmt die Größe bei jeder Anzeigegröße', () => {
  for (const skala of [1, 1.1, 1.2, 1.25, 1.3, 1.4, 1.5, 1.6, 1.75, 1.8, 2, 2.25, 2.5, 3]) for (const rand of [0, 5, 6, 7, 8, 11]) for (const [b, h] of [[270, 480], [130, 434], [130, 529]]) {
    const f = new Windows(skala, rand);
    f.oeffne(b, h, Math.floor(1920 / skala), Math.floor(1032 / skala));
    const genau = passe(f, b, h), [w, v] = f.getSize();
    // Bei manchen Skalierungen gibt es die Größe nicht, dann bleibt das Fenster etwas größer und der Ausschnitt richtet es
    if (genau) assert.deepEqual([w, v], [b, h]);
    else assert.ok(w >= b && v >= h && w < b + 4 && v < h + 4, `${skala} ${rand}: ${w}x${v} statt ${b}x${h}`);
    if (rand === 0 && b === 270) assert.ok(genau, `Die Werkbank bekommt bei ${skala} kein passendes Fenster`);
  }
});

/** Bild, wie Electron es meldet; der Punkt x|y trägt die Farbe [x, y, 7]. */
const bild = (breite, hoehe) => {
  const roh = Buffer.alloc(breite * hoehe * 4, 255);
  for (let y = 0; y < hoehe; y++) for (let x = 0; x < breite; x++) roh.set([7, y, x], (y * breite + x) * 4);
  return { getSize: () => ({ width: breite, height: hoehe }), toBitmap: () => roh };
};

test('Ausschnitt: Aus einem zu großen Bild wird die linke obere Ecke, ein zu kleines zählt nicht', () => {
  const soll = bild(20, 30).toBitmap();
  for (const [b, h] of [[20, 30], [20, 38], [24, 30], [23, 31]]) assert.ok(ausschnitt(bild(b, h), 20, 30).equals(soll), `${b}x${h}`);
  assert.equal(ausschnitt(bild(20, 29), 20, 30), null);
  assert.equal(ausschnitt(bild(19, 30), 20, 30), null);
});

test('Marke: Nur das neue Bild gilt, eine dunkle Ecke im Motiv nicht', () => {
  const b = 20, h = 30, kante = 4, farbe = [8, 23, 38];
  const male = (rechts, links) => {
    const roh = Buffer.alloc(b * h * 4, 9);
    for (let y = h - kante; y < h; y++) for (let x = b - kante; x < b; x++) { const f = x === b - kante ? links : rechts; roh.set([f[2], f[1], f[0], 255], (y * b + x) * 4); }
    return roh;
  };
  const gegen = farbe.map((x) => x ^ 128);
  assert.ok(zeigt(male(farbe, gegen), kante, farbe));
  assert.ok(zeigt(male([9, 22, 39], gegen), kante, farbe), 'eine Stufe Unterschied ist erlaubt');
  assert.ok(!zeigt(male([23, 23, 38], [151, 151, 166]), kante, farbe), 'Marke vom Bild davor');
  assert.ok(!zeigt(Buffer.alloc(b * h * 4, 9), kante, [8, 8, 8]), 'dunkles Motiv ohne Marke');
  const sauber = verdecke(male(farbe, gegen), b, h, kante);
  assert.ok(sauber.every((x) => x === 9), 'von der Marke bleibt nichts im Film');
});
