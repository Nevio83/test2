// Röntgenkörper aus dem echten Freisteller: Umriss und Tiefenkarte geben die Hülle, die Teile darin stehen in ../roentgen.js.
// Maße in Bildpunkten des Fotos (900 × 900), Nullpunkt in der Mitte, y nach oben. Die Durchstrahlung rechnet lib/roentgen.js.

import { loft, rohr, glatt, kreis, kasten, ecken, feder, zylinder, kugel, D } from '/Marketing/cgi/spot/lib/roentgen.js';
import { Stoff, weichzeichnen } from './bild.js';
import { clamp, wuerfel } from './film.js';

const S = 900, STOFF = { k: [.016, 0, 0], d: [.026, 0, 0], g: [0, .03, 0], m: [0, 0, .2], h: [.02, 0, 0] };
/** Hülle je Werkstoff: Wandstärke in Punkten und Dichte. */
const HUELLE = { k: [6, 1], d: [6, 1], g: [9, 1], m: [3.2, .5], h: [9, .9] };

/** Abstand jedes Punkts zum nächsten Randpunkt, zeilen- und spaltenweise genau gerechnet (Felzenszwalb und Huttenlocher). */
function abstand(feld, b, h) {
  const n = Math.max(b, h), f = new Float64Array(n), d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1), aus = Float64Array.from(feld);
  const reihe = (lang) => {
    let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity;
    for (let q = 1; q < lang; q++) { let s; do { const r = v[k]; s = (f[q] + q * q - f[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && k-- > 0); if (k < 0) k = 0; else k++; v[k] = q; z[k] = k ? s : -Infinity; z[k + 1] = Infinity; }
    k = 0; for (let q = 0; q < lang; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + f[v[k]]; }
  };
  for (let x = 0; x < b; x++) { for (let y = 0; y < h; y++) f[y] = aus[y * b + x]; reihe(h); for (let y = 0; y < h; y++) aus[y * b + x] = d[y]; }
  for (let y = 0; y < h; y++) { for (let x = 0; x < b; x++) f[x] = aus[y * b + x]; reihe(b); for (let x = 0; x < b; x++) aus[y * b + x] = d[x]; }
  return Float32Array.from(aus, Math.sqrt);
}

/** Geschlossener Körper über einem Umriss: rand(i) > 0 ist innen, hoch(i) die halbe Dicke an dieser Stelle des Gitters. */
function kissen(nx, ny, g, ox, oy, rand, hoch) {
  const p = [], i = [], knoten = new Int32Array((nx + 1) * (ny + 1)).fill(-1), W = nx + 1;
  const punkt = (x, y, h) => { p.push(ox + x * g, oy - y * g, h, ox + x * g, oy - y * g, -h); return p.length / 3 - 2; };
  const ecke = (x, y) => { const k = y * W + x; return knoten[k] < 0 ? knoten[k] = punkt(x, y, hoch(k)) : knoten[k]; };
  for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) {
    const e = [[x, y], [x, y + 1], [x + 1, y + 1], [x + 1, y]], r = e.map(([a, b]) => rand(b * W + a)), zahl = r.filter((q) => q > 0).length;
    if (!zahl) continue;
    const poly = [];
    for (let k = 0; k < 4; k++) {
      const a = e[k], b = e[(k + 1) % 4], u = r[k], v = r[(k + 1) % 4];
      if (u > 0) poly.push(ecke(...a));
      if (u > 0 !== v > 0) { const t = u / (u - v); poly.push(punkt(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, 0)); }
    }
    for (let k = 1; k < poly.length - 1; k++) { i.push(poly[0], poly[k], poly[k + 1], poly[0] + 1, poly[k + 1] + 1, poly[k] + 1); }
  }
  return { p: new Float32Array(p), i: new Uint32Array(i) };
}

/* ---------- Teile ---------- */
const teil = (netz, stoff, k = 1) => ({ netz, a: STOFF[stoff], k });
/** Um den Ursprung gebautes Netz drehen (w Grad im Bild, 'z' = zeigt zum Betrachter) und an seinen Platz setzen. */
function stell({ p, i }, [x, y, z], w = 0) {
  const q = new Float32Array(p.length), c = Math.cos(-w * D), s = Math.sin(-w * D);
  for (let k = 0; k < p.length; k += 3) { const [a, b, d] = [p[k], p[k + 1], p[k + 2]]; if (w === 'z') { q[k] = x - d; q[k + 1] = y + b; q[k + 2] = z + a; } else { q[k] = x + a * c - b * s; q[k + 1] = y + a * s + b * c; q[k + 2] = z + d; } }
  return { p: q, i };
}
const walze = (l, r, ab = 0) => zylinder([-l / 2 + ab, 0, 0], [l / 2 + ab, 0, 0], r, 32);
const BAU = {
  /** Akkuzelle oder Batterie */
  akku: ([l, r]) => { const q = 25 / r; return [teil(walze(l, r), 'm', .30 * q), teil(walze(l * .965, r * .88), 'm', -.24 * q), teil(walze(l * .88, r * .14), 'm', .8 * Math.min(1.4, q)), teil(walze(l * .035, r * .4, l * .52), 'm', .8)]; },
  motor: ([l, r]) => { const q = 27 / r; return [teil(walze(l, r), 'm', .34 * q), teil(walze(l * .9, r * .82), 'm', -.2 * q), teil(walze(l * .62, r * .5), 'm', .2 * q), teil(walze(l * .1, r * .6, -l * .38), 'm', .3 * q), teil(walze(l * 1.5, Math.max(1.6, r * .13), l * .3), 'm', .8)]; },
  platine: ([b, h], z) => {
    const o = [teil(kasten([0, 0, 0], [b, h, 7], 40), 'g', 1.5)], n = Math.round(clamp(b * h / 700, 5, 26));
    for (let k = 0; k < n; k++) { const w = clamp(b * z.von(.06, .2), 4, 30), v = clamp(h * z.von(.05, .16), 4, 26); o.push(teil(kasten([z.von(-.5, .5) * (b - w), z.von(-.5, .5) * (h - v), 6], [w, v, 6], 30), 'm', z.von(.2, .75))); }
    for (let k = 0; k < n * .7; k++) { const quer = z() < .5, l = (quer ? b : h) * z.von(.2, .6); o.push(teil(kasten([z.von(-.5, .5) * (quer ? b - l : b - 3), z.von(-.5, .5) * (quer ? h - 3 : h - l), 4.5], quer ? [l, 2, 2] : [2, l, 2], 10), 'm', .55)); }
    return o;
  },
  block: ([b, h, stoff = 'm', k = 1, t = 0]) => { const d = t || Math.min(b, h); return [teil(kasten([0, 0, 0], [b, h, d], 12), stoff, k * (stoff === 'm' ? 14 : 40) / Math.max(14, d))]; },
  /** Hohlraum, Behälter, Topf */
  tank: ([b, h, stoff = 'k', k = 1, t = 0]) => { const d = t || Math.min(b, h) * .8, w = stoff === 'm' ? 2.4 : 5; return [teil(kasten([0, 0, 0], [b, h, d], 3.4), stoff, k), teil(kasten([0, 0, 0], [b - 2 * w, h - 2 * w, d - 2 * w], 3.4), stoff, -k)]; },
  stab: ([l, r, stoff = 'm', k = 1]) => [teil(walze(l, r), stoff, k * (stoff === 'm' ? Math.min(1, 5 / r) : 1))],
  rohr: ([l, r, stoff = 'm', k = 1]) => { const w = stoff === 'm' ? 2 : 4.5; return [teil(walze(l, r), stoff, k), teil(walze(l + 1, r - w), stoff, -k)]; },
  ring: ([rx, ry, r, stoff = 'm', k = 1]) => [teil(rohr(kreis([0, 0, 0], 1, [rx, 0, 0], [0, ry, 0], 72), r, { rund: true, n: 12 }), stoff, k * (stoff === 'm' ? Math.min(1, 4 / r) : 1))],
  spule: ([rx, ry, n = 7, innen = .45]) => Array.from({ length: n }, (_, k) => { const q = 1 - (1 - innen) * k / (n - 1); return teil(rohr(kreis([0, 0, 0], 1, [rx * q, 0, 0], [0, ry * q, 0], 72), Math.max(1.4, rx * (1 - innen) / n * .3), { rund: true, n: 8 }), 'm', .8); }),
  feder: ([l, r, n = 6, d = 2]) => [teil(stell(feder([0, -l / 2, 0], r, l, n, d, 16), [0, 0, 0], 90), 'm', 1.1)],
  scheibe: ([rx, ry, t = 8, stoff = 'm', k = 1]) => [teil(loft([-t / 2, t / 2].map((z) => ({ c: [0, 0, z], u: [rx, 0, 0], v: [0, ry, 0] })), 56), stoff, k * (stoff === 'm' ? Math.min(1, 6 / t) : 1))],
  linse: ([rx, ry, t = 26]) => { const n = kugel([0, 0, 0], 1), p = n.p.map((v, i) => v * [rx, ry, t / 2][i % 3]); return [teil({ p, i: n.i }, 'g', 30 / t)]; },
  kugel: ([r, stoff = 'k', k = .4]) => [teil(kugel([0, 0, 0], r), stoff, k)],
  stecker: ([l, h]) => { const t = h * .5; return [teil(kasten([0, 0, 0], [l, h, t], 14), 'm', .6), teil(kasten([0, 0, 0], [l + 1, h - 4, t - 4], 14), 'm', -.6), teil(kasten([l * .06, 0, -t * .15], [l * .8, h * .7, t * .3], 14), 'd', 1.5), teil(kasten([l * .1, 0, t * .08], [l * .6, h * .1, 2.4], 10), 'm', 1), teil(kasten([l * .1, h * .24, t * .08], [l * .6, h * .1, 2.4], 10), 'm', 1), teil(kasten([l * .1, -h * .24, t * .08], [l * .6, h * .1, 2.4], 10), 'm', 1)]; },
  schraube: ([r = 1]) => [teil(walze(r * 7, r), 'm', .8), teil(walze(r * 1.4, r * 1.9, -r * 3.6), 'm', .5)]
};
const LANG = { akku: 2, motor: 2, platine: 2, block: 2, tank: 2, stab: 2, rohr: 2, ring: 3, spule: 2, feder: 2, scheibe: 3, linse: 3, kugel: 1, stecker: 2, schraube: 1 };       // so viele Maße stehen in Hundertsteln der langen Seite

/** Vieleck in Hundertsteln als Feld aus 0 und 1. */
function maske(ecken, b, h) {
  const k = document.createElement('canvas'); k.width = b; k.height = h; const g = k.getContext('2d', { willReadFrequently: true });
  g.beginPath(); ecken.forEach(([x, y]) => g.lineTo(x / 100 * b, y / 100 * h)); g.fill();
  const d = g.getImageData(0, 0, b, h).data; return Uint8Array.from({ length: b * h }, (_, i) => (d[i * 4 + 3] > 127 ? 1 : 0));
}

/**
 * bauplan = { stoff, dick, zonen: [[x0, y0, x1, y1, stoff, Dichte]], voll, teile: [[Art, x %, y %, …Maße, …Rest, { w, z }]] }
 * maske = Vieleck in Hundertsteln: Nur was darin liegt, ist im Paket (Deko auf dem Foto bleibt draußen). leer = nur die Teile, keine Hülle.
 * Rückgabe wie die Modelle in roentgen_teile.js, dazu das quadratische Foto auf Weiß.
 */
export async function relief(adresse, bauplan, saat = 1) {
  const lade = async (a) => { const i = new Image(); i.src = a; await i.decode(); return i; };
  const img = await lade(adresse), tiefe = await lade(adresse.replace('.webp', '-tiefe.webp')).catch(() => null);
  const q = Math.min(850 / img.naturalWidth, 770 / img.naturalHeight), lang = Math.max(img.naturalWidth, img.naturalHeight) * q, stoff = new Stoff(img, tiefe, Math.round(lang)), { b, h, a } = stoff;
  const drin = bauplan.maske && maske(bauplan.maske, b, h);
  // Abstand zum Rand auf einem etwas größeren Feld, damit der Umriss nirgends am Bildrand klebt
  const R = 8, B = b + 2 * R, H = h + 2 * R, innen = new Float32Array(B * H).fill(0), aussen = new Float32Array(B * H).fill(1e9), al = new Float32Array(B * H);
  for (let y = 0; y < h; y++) for (let x = 0; x < b; x++) { const k = (y + R) * B + x + R; al[k] = drin && !drin[y * b + x] ? 0 : a[y * b + x]; if (al[k] > .5) { innen[k] = 1e9; aussen[k] = 0; } }
  const di = abstand(innen, B, H), da = abstand(aussen, B, H), f = weichzeichnen(Float32Array.from(di, (v, k) => (al[k] > .02 && al[k] < .98 ? al[k] - .5 : v > 0 ? v - .5 : .5 - da[k])), B, H, 1.3);
  let lo = 1, hi = 0; if (stoff.d) for (let k = 0; k < b * h; k++) if (a[k] > .9) { lo = Math.min(lo, stoff.d[k]); hi = Math.max(hi, stoff.d[k]); }
  const g = lang > 500 && b * h > 90000 ? 4 : 3, nx = Math.ceil((B - 1) / g), ny = Math.ceil((H - 1) / g), ab = (k) => { const x = k % (nx + 1), y = Math.floor(k / (nx + 1)); return [Math.min(B - 1, x * g), Math.min(H - 1, y * g)]; };
  const n = (nx + 1) * (ny + 1), F = new Float32Array(n), T = new Float32Array(n), dick = clamp(.5 * Math.min(b, h) * (bauplan.dick ?? .8), 8, 170);
  for (let k = 0; k < n; k++) { const [x, y] = ab(k); F[k] = f[y * B + x]; const u = clamp(x - R, 0, b - 1), v = clamp(y - R, 0, h - 1); T[k] = stoff.d ? .6 + .4 * clamp((stoff.d[v * b + u] - lo) / Math.max(.05, hi - lo)) : 1; }
  const wurzel = (e, r) => { const x = clamp(e, 0, r); return Math.sqrt(x * (2 * r - x)); };
  const teile = [], zonen = bauplan.leer ? [] : bauplan.zonen || [[0, 0, 100, 100, bauplan.stoff || 'k', 1]];
  for (const [x0, y0, x1, y1, st, dichte = 1, voll = bauplan.voll] of zonen) {
    const naht = (k) => { const [x, y] = ab(k), px = (x - R) / b * 100, py = (y - R) / h * 100; return Math.min(x0 > 0 ? (px - x0) * b / 100 : 1e6, x1 < 100 ? (x1 - px) * b / 100 : 1e6, y0 > 0 ? (py - y0) * h / 100 : 1e6, y1 < 100 ? (y1 - py) * h / 100 : 1e6); };
    const N = Float32Array.from({ length: n }, (_, k) => naht(k)), [wand, k0] = HUELLE[st];
    const huelle = (w) => kissen(nx, ny, g, -B / 2 + .5, H / 2 - .5, (k) => Math.min(F[k], N[k]) - w, (k) => wurzel(F[k] - w, dick) * T[k] * (1 - w / dick) * wurzel(N[k] - w, 10) / 10);
    if (voll) teile.push({ netz: huelle(0), a: STOFF[st], k: dichte * 12 / dick });
    else teile.push({ netz: huelle(0), a: STOFF[st], k: k0 * dichte }, { netz: huelle(Math.min(wand, dick * .45)), a: STOFF[st], k: -k0 * dichte });
  }
  // Kanten aus dem Foto liegen als feine Stege auf der Vorderseite, so bleiben Knöpfe, Nähte und Verzierungen erkennbar
  const metall = (x, y) => zonen.some(([x0, y0, x1, y1, st]) => st === 'm' && x >= x0 && x <= x1 && y >= y0 && y <= y1), steg = { sigma: 1.7, viel: .5, min: 22, ...bauplan.kanten };
  for (const zug of bauplan.leer ? [] : stoff.zuege(steg).slice(0, 160)) {
    const weg = zug.p.map(([x, y]) => [x * b, y * b]).filter(([x, y]) => !drin || drin[clamp(Math.round(y), 0, h - 1) * b + clamp(Math.round(x), 0, b - 1)]).filter((_, i, l) => i % 2 === 0 || i === l.length - 1).map(([x, y]) => { const k = clamp(Math.round(y + R), 0, H - 1) * B + clamp(Math.round(x + R), 0, B - 1); return [x - b / 2, h / 2 - y, wurzel(f[k], dick) * T[clamp(Math.round((y + R) / g), 0, ny) * (nx + 1) + clamp(Math.round((x + R) / g), 0, nx)]]; });
    if (weg.length < 3) continue;
    const st = metall(weg[1][0] / b * 100 + 50, 50 - weg[1][1] / h * 100) ? 'm' : zonen[0][4] === 'g' ? 'g' : 'k';
    teile.push(teil(rohr(weg, st === 'm' ? 1.3 : 2, { n: 6 }), st, (st === 'm' ? .5 : st === 'g' ? 2.2 : 4) * (bauplan.steg ?? 1)));
  }
  const z = wuerfel(saat), X = (x) => (x / 100 - .5) * b, Y = (y) => (.5 - y / 100) * h, s = lang / 100;
  for (const eintrag of bauplan.teile || []) {
    const o = typeof eintrag.at(-1) === 'object' && !Array.isArray(eintrag.at(-1)) ? eintrag.at(-1) : {}, [art, x, y, ...rest] = o === eintrag.at(-1) ? eintrag.slice(0, -1) : eintrag;
    if (art === 'flaeche') {                                            // ['flaeche', [vier Ecken [x, y, z]], Dicke, Stoff, Dichte]: Platte im Raum
      const e = x.map(([u, v, t = 0]) => [X(u), Y(v), t * s]), [a, c] = [1, 3].map((n) => e[n].map((v, i) => v - e[0][i])), [st = 'm', k = 1] = rest;
      const m = [a[1] * c[2] - a[2] * c[1], a[2] * c[0] - a[0] * c[2], a[0] * c[1] - a[1] * c[0]], halb = (y || 1) * s / 2 / Math.hypot(...m);
      teile.push(teil(ecken([1, -1].flatMap((r) => e.map((p) => p.map((v, i) => v + r * halb * m[i])))), st, k));
      continue;
    }
    if (art === 'kabel') {                                              // ['kabel', [[x, y, z]…], Dicke, blank?]
      const weg = glatt(x.map(([u, v, t = 0]) => [X(u), Y(v), t * s]), 6), r = (y || .45) * s;
      if (!o.blank) teile.push(teil(rohr(weg, r, { n: 12 }), 'k', 1.5));
      teile.push(teil(rohr(weg, o.blank ? r : r * .5, { n: 10 }), 'm', o.blank ? .6 : .9));
      continue;
    }
    const maass = rest.map((v, i) => (i < LANG[art] && typeof v === 'number' ? v * s : v));
    for (const t of BAU[art](maass, z)) teile.push({ ...t, netz: stell(t.netz, [X(x), Y(y), (o.z || 0) * s], o.w || 0) });
  }
  // Foto auf Weiß, damit Röntgenbild und Foto Punkt auf Punkt liegen
  const foto = document.createElement('canvas'), K = 1.6; foto.width = foto.height = S * K; const c = foto.getContext('2d'); c.fillStyle = '#fff'; c.fillRect(0, 0, S * K, S * K); c.imageSmoothingQuality = 'high'; c.drawImage(img, (S - b) / 2 * K, (S - h) / 2 * K, b * K, h * K);
  return { modell: { teile, x0: S / 2, y0: S / 2, al: 0, groesse: S }, foto, b, h };
}
