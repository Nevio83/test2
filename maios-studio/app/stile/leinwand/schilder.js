// Plätze für Beschriftungen: nie auf dem Produkt, nie übereinander, möglichst nah am Teil und ohne gekreuzte Linien.

const seite = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]));
const kreuzt = (a, c, d, e) => seite(a, c, d) !== seite(a, c, e) && seite(d, e, a) !== seite(d, e, c);

/**
 * teile = [{ x, y, name }] im Bild, dicht(x, y) sagt, ob dort das Produkt ist, feld = { l, r, o, u }, mass(name) → [Breite, Höhe].
 * Zurück kommt je Teil die Ecke des Schilds (tx, ty), das Ende der Linie (ex, ey), ihre Länge und eng, wenn nur ein Platz auf dem Produkt frei war.
 */
export function schilder(teile, dicht, feld, mass) {
  const belegt = [], linien = [];
  const frei = (x, y, w, h, streng) => {
    if (belegt.some((q) => x < q.x + q.w + 24 && x + w + 24 > q.x && y < q.y + q.h + 18 && y + h + 18 > q.y)) return false;
    if (streng) for (let i = 0; i <= 8; i++) for (let k = 0; k <= 3; k++) if (dicht(x - 12 + (w + 24) * i / 8, y - 8 + (h + 16) * k / 3)) return false;
    return true;
  };
  return teile.map((t) => {
    const [w, h] = mass(t.name);
    let gut = null;
    for (const streng of [true, false]) if (!gut) for (let y = feld.o; y <= feld.u - h; y += 22) for (let x = feld.l; x <= feld.r - w; x += 22) {
      const ex = Math.max(x, Math.min(x + w, t.x)), ey = t.y > y + h ? y + h : t.y < y ? y : y + h / 2, d = Math.hypot(ex - t.x, ey - t.y);
      let k = d + (d < 60 ? 160 - d : 0);
      if (gut && k >= gut.k) continue;
      for (const l of linien) if (kreuzt([t.x, t.y], [ex, ey], ...l)) k += 400;
      if (gut && k >= gut.k) continue;
      if (frei(x, y, w, h, streng)) gut = { k, x, y, ex, ey, eng: !streng };
    }
    gut ||= { x: Math.max(feld.l, Math.min(feld.r - w, t.x)), y: feld.u - h, ex: t.x, ey: feld.u - h, eng: true };
    belegt.push({ x: gut.x, y: gut.y, w, h }); linien.push([[t.x, t.y], [gut.ex, gut.ey]]);
    return { ...t, tx: gut.x, ty: gut.y, w, h, ex: gut.ex, ey: gut.ey, lang: Math.hypot(gut.ex - t.x, gut.ey - t.y), eng: gut.eng };
  });
}
