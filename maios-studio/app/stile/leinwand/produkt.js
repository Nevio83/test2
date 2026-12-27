// Das Produkt eines Films: Foto, Umriss und alle Bearbeitungen, gerechnet in einer Auflösung, die auch für schmale Produkte reicht.

import { clamp } from './film.js';
import { Stoff, setze } from './bild.js';
import { schilder } from './schilder.js';

/** S.v = Höhe je Breite, S.passt(b, h) = größte Breite im Kasten, S.stell(b, h) dasselbe mit Neigung, S.zeig(x, y, breite, o) malt das Foto mittig. */
export async function produkt(F, adresse = F.cfg.foto) {
  const foto = await F.bild(adresse), v = foto.naturalHeight / foto.naturalWidth;
  const S = await Stoff.aus(F, adresse, Math.round(clamp(Math.sqrt(420000 * Math.max(v, 1 / v)), 640, 1900)));
  /** Beschriftungen ums ganze Produkt: teile = [{ x, y, name }] im Bild, lage = { x0, y0, b } des Produkts; Rest in schilder.js. */
  const hinweise = (teile, { x0, y0, b }, feld, mass) => schilder(teile, (px, py) => { const u = (px - x0) / b, q = (py - y0) / (b * v); return u > 0 && u < 1 && q > 0 && q < 1 && S.wert(S.a, u, q) > .2; }, feld, mass);
  /** Wie passt, aber sehr schmale oder flache Produkte liegen schräg im Kasten, damit man sie erkennt: { b, dreh }. */
  const stell = (b, h, schraeg = .8) => {
    let gut = { b: Math.min(b, h / v), dreh: 0 };
    if (v > 2.6 || v < .4) for (let d = .1; d <= schraeg; d += .05) { const k = Math.min(b / (Math.cos(d) + v * Math.sin(d)), h / (Math.sin(d) + v * Math.cos(d))); if (k > gut.b * 1.04) gut = { b: k, dreh: v > 1 ? d : -d }; }
    return gut;
  };
  return Object.assign(S, { v, hinweise, stell, passt: (b, h) => Math.min(b, h / v), zeig: (x, y, b, o = {}) => setze(o.ziel || F.g, foto, x, y, b, o) });
}
