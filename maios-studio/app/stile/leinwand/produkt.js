// Das Produkt eines Films: Foto, Umriss und alle Bearbeitungen, gerechnet in einer Auflösung, die auch für schmale Produkte reicht.

import { clamp } from './film.js';
import { Stoff, setze } from './bild.js';

/** S.v = Höhe je Breite, S.passt(b, h) = größte Breite im Kasten, S.stell(b, h) dasselbe mit Neigung, S.zeig(x, y, breite, o) malt das Foto mittig. */
export async function produkt(F, adresse = F.cfg.foto) {
  const foto = await F.bild(adresse), v = foto.naturalHeight / foto.naturalWidth;
  const S = await Stoff.aus(F, adresse, Math.round(clamp(Math.sqrt(420000 * Math.max(v, 1 / v)), 640, 1900)));
  /**
   * Plätze für Beschriftungen: nie auf dem Produkt, nie übereinander, möglichst nah am Teil und ohne gekreuzte Linien.
   * teile = [{ x, y, name }] im Bild, lage = { x0, y0, b } des Produkts, feld = { l, r, o, u }, mass(name) → [Breite, Höhe]
   */
  const hinweise = (teile, { x0, y0, b }, feld, mass) => {
    const belegt = [], linien = [], frei = (x, y, w, h, streng) => {
      if (belegt.some((q) => x < q.x + q.w + 24 && x + w + 24 > q.x && y < q.y + q.h + 18 && y + h + 18 > q.y)) return false;
      if (streng) for (let i = 0; i <= 8; i++) for (let k = 0; k <= 3; k++) { const px = x - 12 + (w + 24) * i / 8, py = y - 8 + (h + 16) * k / 3; const u = (px - x0) / b, q = (py - y0) / (b * v); if (u > 0 && u < 1 && q > 0 && q < 1 && S.wert(S.a, u, q) > .2) return false; }
      return true;
    };
    const kreuzt = (a, c, d, e) => { const s = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return s(a, c, d) !== s(a, c, e) && s(d, e, a) !== s(d, e, c); };
    return teile.map((t) => {
      const [w, h] = mass(t.name); let gut = null;
      for (const streng of [true, false]) if (!gut) for (let y = feld.o; y <= feld.u - h; y += 22) for (let x = feld.l; x <= feld.r - w; x += 22) {
        const ex = clamp(t.x, x, x + w), nah = ex === t.x ? ex : ex, ey = t.y > y + h ? y + h : t.y < y ? y : y + h / 2, d = Math.hypot(nah - t.x, ey - t.y);
        let k = d + (d < 60 ? 160 - d : 0);
        if (gut && k >= gut.k) continue;
        for (const l of linien) if (kreuzt([t.x, t.y], [nah, ey], ...l)) k += 400;
        if (gut && k >= gut.k) continue;
        if (frei(x, y, w, h, streng)) gut = { k, x, y, ex: nah, ey };
      }
      gut ||= { x: clamp(t.x, feld.l, feld.r - w), y: feld.u - h, ex: t.x, ey: feld.u - h };
      belegt.push({ x: gut.x, y: gut.y, w, h }); linien.push([[t.x, t.y], [gut.ex, gut.ey]]);
      return { ...t, tx: gut.x, ty: gut.y, w, h, ex: gut.ex, ey: gut.ey };
    });
  };
  /** Wie passt, aber sehr schmale oder flache Produkte liegen schräg im Kasten, damit man sie erkennt: { b, dreh }. */
  const stell = (b, h, schraeg = .8) => {
    let gut = { b: Math.min(b, h / v), dreh: 0 };
    if (v > 2.6 || v < .4) for (let d = .1; d <= schraeg; d += .05) { const k = Math.min(b / (Math.cos(d) + v * Math.sin(d)), h / (Math.sin(d) + v * Math.cos(d))); if (k > gut.b * 1.04) gut = { b: k, dreh: v > 1 ? d : -d }; }
    return gut;
  };
  return Object.assign(S, { v, hinweise, stell, passt: (b, h) => Math.min(b, h / v), zeig: (x, y, b, o = {}) => setze(o.ziel || F.g, foto, x, y, b, o) });
}
