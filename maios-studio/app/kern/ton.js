// Ton eines Films: Klänge genau auf die Ereignisse der Animation, dazu Stimme und Musik.
// Die kurzen Bedienklänge entstehen hier rechnerisch, die übrigen liegen als Dateien in oberflaeche/klaenge.

const fs = require('node:fs');
const path = require('node:path');
const ff = require('./ffmpeg.js');
const { wav } = require('./stimme.js');

const SR = 48000, OBERFLAECHE = path.join(__dirname, '..', 'oberflaeche');
const TAU = 2 * Math.PI;

/** Zufall mit festem Startwert, damit derselbe Film immer gleich klingt. */
function wuerfel(saat) { let s = saat >>> 0 || 1; return () => { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
const normal = (z) => Math.sqrt(-2 * Math.log(z() + 1e-9)) * Math.cos(TAU * z());
const baue = (sek, f) => { const n = Math.round(sek * SR), x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = f(i / SR, i / n); return x; };
const ab = (t, tau) => Math.exp(-t / tau);
/** Rauschen, dessen Helligkeit über die Dauer wandert (0 dunkel … 1 hell). */
function rauschen(sek, z, hell) {
  const n = Math.round(sek * SR), x = new Float32Array(n);
  let a = 0, b = 0, spitze = 1e-9;
  for (let i = 0; i < n; i++) { a += hell(i / n) * (normal(z) - a); b += .01 * (a - b); x[i] = a - b; spitze = Math.max(spitze, Math.abs(x[i])); }
  return x.map((v) => v / spitze);
}

const GERECHNET = {
  klick: (z) => { let vor = normal(z); return baue(.03, (t) => { const r = normal(z), d = r - vor; vor = r; return .5 * d * ab(t, .0025) + .35 * Math.sin(TAU * 2100 * t) * ab(t, .006); }); },
  tipp: (z) => { const f = 1300 + 600 * z(); let vor = normal(z); return baue(.025, (t) => { const r = normal(z), d = r - vor; vor = r; return .22 * Math.sin(TAU * f * t) * ab(t, .004) + .12 * d * ab(t, .0015); }); },
  tick: (z) => { let vor = normal(z); return baue(.06, (t) => { const r = normal(z), d = r - vor; vor = r; return .5 * Math.sin(TAU * 1250 * t) * ab(t, .012) + .2 * d * ab(t, .002); }); },
  whoosh: (z) => { const r = rauschen(.45, z, (p) => .02 + .25 * Math.sin(Math.PI * p) ** 2); return r.map((v, i) => .9 * v * Math.sin(Math.PI * i / r.length) ** 1.6); },
  pop: () => { let phase = 0; return baue(.09, (t) => { phase += TAU * (950 * Math.exp(-t * 30) + 260) / SR; return .45 * Math.sin(phase) * ab(t, .025); }); },
  ting: () => baue(.7, (t) => (.22 * Math.sin(TAU * 2349 * t) + .09 * Math.sin(TAU * 3524 * t)) * ab(t, .18) * (1 - ab(t, .001))),
  kling: () => baue(1.3, (t) => (.2 * Math.sin(TAU * 1568 * t) + .13 * Math.sin(TAU * 2349 * t) + .06 * Math.sin(TAU * 3136 * t)) * ab(t, .32) * (1 - ab(t, .002))),
  stempel: (z) => { let a = 0; return baue(.22, (t) => { a += .12 * (normal(z) - a); return .75 * Math.sin(TAU * (95 - 160 * t) * t) * ab(t, .05) + .8 * a * ab(t, .02); }); },
  klack: (z) => { let vor = 0; return baue(.09, (t) => { const r = normal(z), d = r - vor; vor = r; return .5 * d * ab(t, .003) + .4 * Math.sin(TAU * 620 * t) * ab(t, .014) + .25 * Math.sin(TAU * 1480 * t) * ab(t, .008); }); },
  pieps: () => baue(.12, (t) => .16 * Math.sign(Math.sin(TAU * 1320 * t)) * Math.min(1, t * 400) * Math.min(1, (.12 - t) * 120)),
  pixel: () => baue(.16, (t) => .15 * Math.sign(Math.sin(TAU * (t < .06 ? 660 : 990) * t)) * ab(t, .09)),
  muenze: () => baue(.42, (t) => .15 * Math.sign(Math.sin(TAU * (t < .07 ? 988 : 1319) * t)) * ab(Math.max(0, t - .07), .13)),
  fehler: () => baue(.34, (t) => .16 * Math.sign(Math.sin(TAU * (t < .15 ? 196 : 147) * t)) * Math.min(1, (.34 - t) * 30)),
  kratz: (z) => { const r = rauschen(.2, z, () => .5); return r.map((v, i) => .4 * v * Math.sin(Math.PI * i / r.length) * (.6 + .4 * Math.sin(i * .06))); },
  papier: (z) => { const r = rauschen(.3, z, (p) => .3 + .3 * Math.sin(p * 40)); return r.map((v, i) => .5 * v * Math.sin(Math.PI * i / r.length) ** 1.2 * (z() < .985 ? 1 : 1.6)); }
};
// Namen aus den Vorlagen, die auf eine Klangdatei zeigen: [Datei, Lautstärke]
const DATEI = {
  wisch: ['wisch', .8], karton: ['wisch', .6], hoch: ['wisch', .5], fall: ['faellt', .6], stellen: ['aufprall', .5], plopp: ['plopp', .9], giessen: ['blubb', .8], druecken: ['luft', .5],
  kaffee: ['blubb', .7], haken: ['stift', .6], schnapp: ['wisch', .7], greifen: ['plopp', .5], glanz: ['schimmer', .7], aufprall: ['aufprall', .9], blubb: ['blubb', .8], dampf: ['dampf', .7],
  eis: ['eis', .7], faellt: ['faellt', .7], feuer: ['feuer', .6], gloeckchen: ['gloeckchen', .8], kamera: ['kamera', .8], knall: ['knall', .8], luft: ['luft', .6], morgen: ['morgen', .6],
  platsch: ['platsch', .8], raum: ['raum', .5], regen: ['regen', .5], schalter: ['schalter', .9], schimmer: ['schimmer', .7], schlag: ['schlag', .8], steigt: ['steigt', .6], stift: ['stift', .7],
  stoerung: ['stoerung', .6], surren: ['surren', .5], ticken: ['ticken', .7], tief: ['tief', .7], wind: ['wind', .6], zug: ['zug', .8]
};

/** Datei als Stereo mit 48 kHz. */
async function lade(datei, vonSekunde = 0, sekunden = 0) {
  const { aus } = await ff.lauf([...(vonSekunde ? ['-ss', String(vonSekunde)] : []), '-i', datei, ...(sekunden ? ['-t', String(sekunden)] : []), '-map', '0:a:0', '-f', 'f32le', '-ac', '2', '-ar', String(SR), 'pipe:1']);
  const n = aus.length >> 3, roh = new Float32Array(aus.buffer.slice(aus.byteOffset, aus.byteOffset + n * 8)), l = new Float32Array(n), r = new Float32Array(n);
  for (let i = 0; i < n; i++) { l[i] = roh[2 * i]; r[i] = roh[2 * i + 1]; }
  return [l, r];
}

const musikDatei = (name) => path.join(OBERFLAECHE, 'musik', `${path.basename(name)}.m4a`);
const db = (x) => 10 ** (x / 20);

/**
 * Mischt einen Film. plan: { dauer, ereignisse: [{t, typ, staerke, d}], klangDb, sprache: [{ab, ton, rate}], musik: {datei, db, ab} }
 * Rückgabe: zwei Mischungen, mit und ohne Musik, je [links, rechts].
 */
async function mische({ dauer, ereignisse = [], klangDb = 0, sprache = [], musik = null, absenken = 11 }) {
  const n = Math.round(dauer * SR), L = new Float32Array(n), R = new Float32Array(n), z = wuerfel(7), vorrat = new Map(), g = db(klangDb);
  for (const e of ereignisse) {
    let ton, laut = Number(e.staerke ?? 1) * g;
    if (GERECHNET[e.typ]) { const x = GERECHNET[e.typ](z); ton = [x, x]; } else if (DATEI[e.typ]) {
      const [name, k] = DATEI[e.typ], datei = path.join(OBERFLAECHE, 'klaenge', name + '.ogg');
      if (!vorrat.has(name)) vorrat.set(name, fs.existsSync(datei) ? await lade(datei) : null);
      ton = vorrat.get(name);
      laut *= k;
    }
    if (!ton) continue;
    const i0 = Math.max(0, Math.round(e.t * SR)), lang = Math.min(ton[0].length, n - i0, e.d ? Math.round((e.d + .15) * SR) : Infinity), aus = e.d ? Math.round(.15 * SR) : 0;
    for (let i = 0; i < lang; i++) { const v = laut * (aus && i > lang - aus ? (lang - i) / aus : 1); L[i0 + i] += ton[0][i] * v; R[i0 + i] += ton[1][i] * v; }
  }
  const huelle = new Float32Array(n);
  for (const s of sprache) {
    // 44,1 auf 48 kHz mit weicher Zwischenrechnung; alle Stimmen auf dieselbe Lautheit
    const x = s.ton, f = (s.rate || 44100) / SR, lang = Math.floor(x.length / f) - 2, i0 = Math.round(s.ab * SR);
    let e = 0;
    for (let i = 0; i < x.length; i++) e += x[i] * x[i];
    const v = .14 / Math.sqrt(e / x.length + 1e-9);
    for (let i = 0; i < lang && i0 + i < n; i++) {
      const p = i * f, k = Math.floor(p), u = p - k, a = x[k - 1] || 0, b = x[k], c = x[k + 1] || 0, d = x[k + 2] || 0;
      const y = v * (b + .5 * u * (c - a + u * (2 * a - 5 * b + 4 * c - d + u * (3 * (b - c) + d - a))));
      if (i0 + i < 0) continue;
      L[i0 + i] += y; R[i0 + i] += y;
      huelle[i0 + i] = 1;
    }
  }
  const ohne = [L, R];
  if (!musik) return { mit: ohne, ohne };
  let [ml, mr] = await lade(musik.datei, musik.ab || 0, dauer + 2);
  // Kürzer als der Film: aneinanderhängen
  if (ml.length < n) { const [gl, gr] = await lade(musik.datei), w = (q, ganz) => { const y = new Float32Array(n); y.set(q); for (let o = q.length; o < n; o += ganz.length) y.set(ganz.subarray(0, Math.min(ganz.length, n - o)), o); return y; }; ml = w(ml, gl); mr = w(mr, gr); }
  // Die Musik geht unter der Stimme zurück, mit weichem Übergang
  const M = [new Float32Array(L), new Float32Array(R)], laut = db(musik.db ?? -6), tief = db(-absenken), schritt = 1 / (.18 * SR), voraus = Math.round(.15 * SR);
  let d = 1;
  for (let i = 0; i < n; i++) {
    const soll = huelle[Math.min(n - 1, i + voraus)] || huelle[i] ? tief : 1;
    d += Math.max(-schritt, Math.min(schritt * .5, soll - d));
    const v = laut * d * Math.min(1, i / (.12 * SR)) * Math.min(1, (n - i) / (.9 * SR));
    M[0][i] += ml[i] * v; M[1][i] += mr[i] * v;
  }
  return { mit: M, ohne };
}

/** Mischung als WAV; Übersteuerung wird vorher abgefangen, die Lautheit regelt danach pegle(). */
function schreibeWav(datei, [l, r]) {
  let spitze = 0;
  for (let i = 0; i < l.length; i++) spitze = Math.max(spitze, Math.abs(l[i]), Math.abs(r[i]));
  const k = spitze > .98 ? .98 / spitze : 1;
  return fs.promises.writeFile(datei, wav(k === 1 ? [l, r] : [l.map((v) => v * k), r.map((v) => v * k)], SR));
}

const KLAENGE = [...Object.keys(GERECHNET), ...Object.keys(DATEI)];

module.exports = { mische, musikDatei, schreibeWav, lade, KLAENGE, SR };
