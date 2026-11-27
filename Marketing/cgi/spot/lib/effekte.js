// Maios-Effekte für die Spot-Vorlagen (ES-Modul, keine Pakete). Alles hängt nur von t ab: gleiches t = gleiches Bild,
// damit render_spot.mjs jedes Bild einzeln und in beliebiger Reihenfolge rendern kann.
//
// Herkunft der Ideen, jeweils eigene Umsetzung:
//  - Wahrnehmungs-Skala, Stoß-Kurve, Lichtfleck an Schnitten, gezeichnete Markierung: Remotion Agent Skills
//    (github.com/remotion-dev/skills; Repo ohne Lizenzdatei, deshalb nichts kopiert, nur die Gedanken)
//  - Goldstaub und Funken: Partikel wie in regl (github.com/regl-project/regl, MIT), hier mit three.js
//  - Goldfluss: Flussfeld mit Startwert nach Anthropics Skill „algorithmic-art“ (Apache-2.0), ohne p5.js
//  - Glanz über Schrift, Aufklappen aus der Mitte: Lemo-Opuscar „Art Deco“ / „Glass Product“ (Texte CC BY-NC, nicht kopiert)
//
// Einbinden:  import * as FX from './lib/effekte.js';

// ---------------------------------------------------------------- Zufall mit Startwert, Rauschen
export function zufall(seed = 1) {            // mulberry32: gleicher Startwert = gleiche Folge
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export function rauschen(seed = 1) {          // glattes 2D-Wertrauschen 0..1
  const r = zufall(seed), P = new Float32Array(512);
  for (let i = 0; i < 512; i++) P[i] = r();
  const h = (x, y) => P[((x * 73856093) ^ (y * 19349663)) & 511];
  const s = x => x * x * (3 - 2 * x);
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), u = s(x - xi), v = s(y - yi);
    const a = h(xi, yi), b = h(xi + 1, yi), c = h(xi, yi + 1), d = h(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}

// ---------------------------------------------------------------- Kurven
// Kubische Bézier-Kurve wie in CSS. STOSS = schnell los, weich aus, ohne Federn. RASTER = präzises Einschnappen (Swiss).
export function bezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx, cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const X = t => ((ax * t + bx) * t + cx) * t, Y = t => ((ay * t + by) * t + cy) * t, dX = t => (3 * ax * t + 2 * bx) * t + cx;
  return x => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const d = dX(t); if (Math.abs(d) < 1e-6) break; t -= (X(t) - x) / d; }
    t = Math.min(1, Math.max(0, t));
    return Y(t);
  };
}
export const STOSS = bezier(0.16, 1, 0.3, 1);
export const RASTER = bezier(0.7, 0, 0.2, 1);

// Größe/Zoom/Kameraabstand wahrnehmungsgleich: linear von 1 auf 4 wirkt hinten zu langsam, weil jeder Schritt
// relativ kleiner wird. Deshalb im Logarithmus mischen: a · (b/a)^u.
export const skala = (a, b, u) => a * Math.pow(b / a, u);

// ---------------------------------------------------------------- Goldstaub (three.js)
function punktTextur(THREE) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,240,205,1)'); r.addColorStop(0.25, 'rgba(232,196,120,0.55)'); r.addColorStop(1, 'rgba(216,181,108,0)');
  g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Licht addieren, ohne den Alphakanal zu ändern: bei transparentem WebGL-Canvas (alpha: true) würde normales
// Additiv dort, wo nur Hintergrund ist, Deckkraft schreiben – dann sieht man einen dunklen Fleck statt Licht.
function lichtAddieren(THREE, m) {
  m.blending = THREE.CustomBlending; m.blendEquation = THREE.AddEquation;
  m.blendSrc = THREE.SrcAlphaFactor; m.blendDst = THREE.OneFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor;
  return m;
}
// Schwebende Lichtpunkte um das Produkt. Position = f(t), keine Simulation.
// opt: { anzahl 70, bereich [x,y,z] Halbachsen, groesse 7, deckkraft 0.5, seed 7 }
export function goldStaub(THREE, eltern, opt = {}) {
  const n = opt.anzahl ?? 70, [bx, by, bz] = opt.bereich ?? [700, 900, 400], r = zufall(opt.seed ?? 7);
  const basis = [], pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) basis.push({ x: (r() * 2 - 1) * bx, y: (r() * 2 - 1) * by, z: (r() * 2 - 1) * bz, f: 0.05 + r() * 0.08, ph: r() * 6.283, a: 18 + r() * 40, v: 6 + r() * 14 });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: punktTextur(THREE), size: opt.groesse ?? 7, sizeAttenuation: true, transparent: true, opacity: opt.deckkraft ?? 0.5,
    depthWrite: false, color: 0xffffff }); lichtAddieren(THREE, mat);
  const pts = new THREE.Points(geo, mat); pts.renderOrder = 5; eltern.add(pts);
  return {
    obj: pts,
    update(t, staerke = 1) {
      for (let i = 0; i < n; i++) {
        const b = basis[i], w = 6.283 * b.f * t + b.ph;
        let y = b.y + b.v * t; y = ((y + by) % (2 * by) + 2 * by) % (2 * by) - by;   // steigt langsam, oben wieder unten
        pos[i * 3] = b.x + Math.sin(w) * b.a; pos[i * 3 + 1] = y; pos[i * 3 + 2] = b.z + Math.cos(w * 0.7) * b.a * 0.5;
      }
      geo.attributes.position.needsUpdate = true; mat.opacity = (opt.deckkraft ?? 0.5) * staerke;
    },
  };
}

// Funken beim Einrasten: kurzer Stoß von Punkten ab Zeitpunkt t0 an einem Ort, mit Schwerkraft, ~0,6 s.
// opt: { anzahl 26, tempo 520, schwere 900, dauer 0.6, groesse 9, seed 3, blitz false }
export function funken(THREE, eltern, ort, t0, opt = {}) {
  const n = opt.anzahl ?? 26, r = zufall(opt.seed ?? 3), D = opt.dauer ?? 0.6, g = opt.schwere ?? 900, v0 = opt.tempo ?? 520;
  const dir = [], pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const th = r() * 6.283, ph = Math.acos(2 * r() - 1), s = v0 * (0.45 + r() * 0.55);
    dir.push([Math.sin(ph) * Math.cos(th) * s, Math.abs(Math.cos(ph)) * s * 0.9 + 80, Math.sin(ph) * Math.sin(th) * s, 0.6 + r() * 0.4]);
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.PointsMaterial({ map: punktTextur(THREE), size: opt.groesse ?? 9, sizeAttenuation: true, transparent: true, opacity: 0,
    depthWrite: false }); lichtAddieren(THREE, mat);
  const pts = new THREE.Points(geo, mat); pts.renderOrder = 6; pts.visible = false; eltern.add(pts);
  // kurzer Lichtblitz am Ort des Einrastens (0,15 s) – nur mit opt.blitz: Glow-Look ist bei Maios verworfen (handwerk.md)
  const blitz = new THREE.Sprite(lichtAddieren(THREE, new THREE.SpriteMaterial({ map: mat.map, transparent: true, depthWrite: false, opacity: 0 })));
  blitz.position.copy(ort); blitz.renderOrder = 6; eltern.add(blitz);
  return {
    obj: pts,
    update(t) {
      const a = t - t0, bk = a >= 0 && a < 0.15 ? 1 - a / 0.15 : 0;
      blitz.visible = !!opt.blitz && bk > 0; blitz.material.opacity = 0.9 * bk; blitz.scale.setScalar((opt.groesse ?? 9) * (2.5 + 3 * (1 - bk)));
      pts.visible = a >= 0 && a <= D; if (!pts.visible) return;
      for (let i = 0; i < n; i++) {
        const [vx, vy, vz, l] = dir[i], tt = a * l;                      // langsamere Funken leben kürzer
        pos[i * 3] = ort.x + vx * tt; pos[i * 3 + 1] = ort.y + vy * tt - 0.5 * g * tt * tt; pos[i * 3 + 2] = ort.z + vz * tt;
      }
      geo.attributes.position.needsUpdate = true;
      mat.opacity = Math.pow(1 - a / D, 1.6); mat.size = (opt.groesse ?? 9) * (1 - 0.5 * a / D);
    },
  };
}

// ---------------------------------------------------------------- 2D-Überlagerungen (Canvas)
// Warmer Lichtfleck über einem Schnitt: p 0→1, die erste Hälfte blüht er auf, die zweite zieht er sich zurück.
// Auf ein eigenes Canvas über dem Bild legen (mix-blend-mode: screen). Farbe Standard = Maios-Gold.
export function lichtfleck(ctx, w, h, p, seed = 1, farbe = [232, 190, 110]) {
  ctx.clearRect(0, 0, w, h);
  if (p <= 0 || p >= 1) return;
  const r = zufall(seed), k = Math.sin(Math.PI * p);
  for (let i = 0; i < 4; i++) {
    const x0 = r() * w, y0 = r() * h, x1 = r() * w, y1 = r() * h, rad = (0.35 + r() * 0.45) * h;
    const x = x0 + (x1 - x0) * p, y = y0 + (y1 - y0) * p, a = (0.25 + r() * 0.3) * k;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad * (0.6 + 0.4 * k));
    g.addColorStop(0, `rgba(${farbe[0] + 20},${farbe[1] + 30},${farbe[2] + 40},${a})`);
    g.addColorStop(0.4, `rgba(${farbe[0]},${farbe[1]},${farbe[2]},${a * 0.45})`);
    g.addColorStop(1, `rgba(${farbe[0]},${farbe[1] - 60},${farbe[2] - 80},0)`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
}

// Goldfluss: feine Linien entlang eines Flussfelds, einmal berechnet; zeichne(ctx, t) lässt sie langsam „fließen“
// (Strichmuster wandert). Als Hintergrund hinter dem Produkt, sehr leise (Deckkraft 0,06–0,12).
// opt: { linien 260, schritte 90, massstab 0.0016, seed 11, farbe 'rgba(216,181,108,A)', deckkraft 0.09, breite 1.4 }
export function goldfluss(w, h, opt = {}) {
  const N = rauschen(opt.seed ?? 11), r = zufall((opt.seed ?? 11) + 1), M = opt.massstab ?? 0.0016, L = [];
  for (let i = 0; i < (opt.linien ?? 260); i++) {
    let x = r() * w, y = r() * h; const pts = [[x, y]];
    for (let s = 0; s < (opt.schritte ?? 90); s++) {
      const a = N(x * M, y * M) * Math.PI * 4;            // Winkel aus dem Rauschen
      x += Math.cos(a) * 6; y += Math.sin(a) * 6;
      if (x < -20 || x > w + 20 || y < -20 || y > h + 20) break;
      pts.push([x, y]);
    }
    if (pts.length > 8) L.push({ pts, ph: r() * 200, len: pts.length * 6 });
  }
  const A = opt.deckkraft ?? 0.09, B = opt.breite ?? 1.4;
  return {
    zeichne(ctx, t, staerke = 1) {
      ctx.clearRect(0, 0, w, h); ctx.lineWidth = B; ctx.lineCap = 'round';
      ctx.strokeStyle = `rgba(216,181,108,${A * staerke})`;
      for (const l of L) {
        ctx.setLineDash([l.len * 0.35, l.len * 0.65]); ctx.lineDashOffset = -(l.ph + t * 40);
        ctx.beginPath(); ctx.moveTo(l.pts[0][0], l.pts[0][1]);
        for (let i = 1; i < l.pts.length; i++) ctx.lineTo(l.pts[i][0], l.pts[i][1]);
        ctx.stroke();
      }
      ctx.setLineDash([]);
    },
  };
}

// ---------------------------------------------------------------- Schrift
// Von Hand gezogene Markierung unter oder um ein Wort (SVG-Pfad mit leichtem Zittern aus dem Startwert).
// art: 'strich' (Unterstrich, zwei Züge) oder 'kreis'. p 0→1 zeichnet sie. Rückgabe: Pfad-Element (einmal anlegen, dann update).
export function markierung(svg, art = 'strich', seed = 5) {
  const NS = 'http://www.w3.org/2000/svg', el = document.createElementNS(NS, 'path'), r = zufall(seed);
  el.setAttribute('fill', 'none'); el.setAttribute('stroke', '#D8B56C'); el.setAttribute('stroke-width', '6');
  el.setAttribute('stroke-linecap', 'round'); el.setAttribute('stroke-linejoin', 'round'); svg.appendChild(el);
  const j = Array.from({ length: 12 }, () => r() * 2 - 1);
  return {
    el,
    update(box, p) {               // box = { x, y, w, h } des Worts in SVG-Koordinaten
      if (p <= 0) { el.style.opacity = 0; return; }
      let d;
      if (art === 'kreis') {
        const cx = box.x + box.w / 2, cy = box.y + box.h / 2, rx = box.w / 2 + 22, ry = box.h / 2 + 14;
        d = ''; for (let i = 0; i <= 40; i++) { const a = -2.2 + i / 40 * 6.283 * 1.08, q = 1 + 0.04 * j[i % 12];
          d += (i ? 'L' : 'M') + (cx + Math.cos(a) * rx * q).toFixed(1) + ',' + (cy + Math.sin(a) * ry * q).toFixed(1); }
      } else {
        const y = box.y + box.h + 8, x0 = box.x - 6, x1 = box.x + box.w + 8;
        d = `M${x0},${y + 3 * j[0]} Q${(x0 + x1) / 2},${y - 6 + 3 * j[1]} ${x1},${y + 2 * j[2]} M${x0 + 30},${y + 12 + 2 * j[3]} Q${(x0 + x1) / 2},${y + 7 + 3 * j[4]} ${x1 - 20},${y + 13 + 2 * j[5]}`;
      }
      el.setAttribute('d', d);
      const L = el.getTotalLength(); el.style.strokeDasharray = L; el.style.strokeDashoffset = L * (1 - Math.min(1, p)); el.style.opacity = 1;
    },
  };
}

// Glanz, der über Schrift wandert (Gold als Metall-Verlauf mit beweglichem Lichtband). p 0→1 = einmal von links nach rechts.
export function glanz(el, p, grund = '#D8B56C') {
  const x = -60 + p * 220;
  el.style.backgroundImage = `linear-gradient(105deg, ${grund} ${x - 18}%, #FFF3D6 ${x}%, ${grund} ${x + 18}%)`;
  el.style.webkitBackgroundClip = el.style.backgroundClip = 'text';
  el.style.color = 'transparent';
}
