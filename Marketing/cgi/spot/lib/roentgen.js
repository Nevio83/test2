// Röntgenbild im Browser (roentgen.html): geschlossene Körper, je Material die durchstrahlte Dicke (Vorderseite minus Rückseite),
// additiv in eine Fließkomma-Fläche gemischt und danach wie durchscheinende Druckfarben eingefärbt. Kein three.js, nur WebGL2.
// Koordinaten in Foto-Pixeln: x rechts, y hoch, z zum Betrachter, Nullpunkt = Drehachse. Hohlräume sind Körper mit negativer Dichte.
const TAU = Math.PI * 2;
export const D = Math.PI / 180;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k], mal = (a, k) => [a[0] * k, a[1] * k, a[2] * k];
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.hypot(...a), eins = (a) => mal(a, 1 / (len(a) || 1));

/* ---------- Körper ---------- */
function fertig(p, i) {                                       // Umlaufsinn vereinheitlichen: Rauminhalt positiv
  let v = 0; for (let k = 0; k < i.length; k += 3) { const [a, b, c] = [i[k] * 3, i[k + 1] * 3, i[k + 2] * 3]; v += p[a] * (p[b + 1] * p[c + 2] - p[b + 2] * p[c + 1]) + p[a + 1] * (p[b + 2] * p[c] - p[b] * p[c + 2]) + p[a + 2] * (p[b] * p[c + 1] - p[b + 1] * p[c]); }
  if (v < 0) for (let k = 0; k < i.length; k += 3) [i[k + 1], i[k + 2]] = [i[k + 2], i[k + 1]];
  return { p: new Float32Array(p), i: new Uint32Array(i) };
}
// Ringe {c, u, v, e} der Reihe nach verbinden, Enden schließen (oder zum Kreis schließen: rund = true); e > 2 = kastiger Querschnitt
export function loft(ringe, n = 40, rund = false) {
  const p = [], i = [], m = ringe.length, pot = (x, e) => Math.sign(x) * Math.abs(x) ** (2 / e);
  for (const r of ringe) for (let k = 0; k < n; k++) { const w = TAU * k / n, c = pot(Math.cos(w), r.e || 2), s = pot(Math.sin(w), r.e || 2); p.push(...add(add(r.c, r.u, c), r.v, s)); }
  for (let j = 0; j < (rund ? m : m - 1); j++) for (let k = 0; k < n; k++) { const a = j * n + k, b = j * n + (k + 1) % n, c = ((j + 1) % m) * n + k, d = ((j + 1) % m) * n + (k + 1) % n; i.push(a, c, b, b, c, d); }
  if (!rund) { const a = p.length / 3; p.push(...ringe[0].c); const b = a + 1; p.push(...ringe[m - 1].c); for (let k = 0; k < n; k++) { i.push(a, k, (k + 1) % n); i.push(b, (m - 1) * n + (k + 1) % n, (m - 1) * n + k); } }
  return fertig(p, i);
}
export const drehkoerper = (prof, n = 72, c = [0, 0]) => loft(prof.map(([r, y]) => ({ c: [c[0], y, c[1]], u: [Math.max(r, .01), 0, 0], v: [0, 0, Math.max(r, .01)] })), n);
// Rohr entlang eines Wegs; r = Zahl, [rNormal, rSeite] oder Funktion(0…1)
export function rohr(weg, r, o = {}) {
  const m = weg.length, zu = !!o.rund, R = []; let nrm = null;
  for (let j = 0; j < m; j++) {
    const a = weg[zu ? (j - 1 + m) % m : Math.max(0, j - 1)], b = weg[zu ? (j + 1) % m : Math.min(m - 1, j + 1)], t = eins(add(b, a, -1));
    if (!nrm) nrm = eins(kreuz(t, Math.abs(t[2]) < .9 ? [0, 0, 1] : [0, 1, 0])); nrm = eins(add(nrm, t, -(nrm[0] * t[0] + nrm[1] * t[1] + nrm[2] * t[2])));
    const q = kreuz(t, nrm), w = typeof r === 'function' ? r(j / (m - 1)) : r, [ra, rb] = Array.isArray(w) ? w : [w, w]; R.push({ c: weg[j], u: mal(nrm, ra), v: mal(q, rb), e: o.e });
  }
  return loft(R, o.n || 20, zu);
}
export const glatt = (pts, je = 8, zu = false) => {            // weicher Weg durch die Punkte (Catmull-Rom)
  const o = [], m = pts.length, g = (i) => zu ? pts[(i + m) % m] : pts[Math.max(0, Math.min(m - 1, i))];
  for (let i = 0; i < (zu ? m : m - 1); i++) for (let k = 0; k < je; k++) { const t = k / je, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; o.push([0, 1, 2].map((q) => .5 * (2 * b[q] + (c[q] - a[q]) * t + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * t * t + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * t ** 3))); }
  if (!zu) o.push(pts[m - 1]); return o;
};
export const kreis = (c, r, u = [1, 0, 0], v = [0, 1, 0], n = 60, a = 0, e = TAU) => Array.from({ length: n }, (_, i) => { const w = a + (e - a) * i / (e - a >= TAU ? n : n - 1); return add(add(c, u, r * Math.cos(w)), v, r * Math.sin(w)); });
export const kasten = (c, [w, h, t], e = 60) => loft([{ c: add(c, [0, -h / 2, 0]), u: [w / 2, 0, 0], v: [0, 0, t / 2], e }, { c: add(c, [0, h / 2, 0]), u: [w / 2, 0, 0], v: [0, 0, t / 2], e }], 40);
export const ecken = (v) => fertig(v.flat(), [0, 1, 2, 0, 2, 3, 4, 6, 5, 4, 7, 6, 0, 4, 5, 0, 5, 1, 1, 5, 6, 1, 6, 2, 2, 6, 7, 2, 7, 3, 3, 7, 4, 3, 4, 0]);   // Quader aus acht Ecken (vorn 0–3, hinten 4–7)
export const feder = (c, r, h, wd, d, je = 18) => rohr(Array.from({ length: wd * je + 1 }, (_, i) => [c[0] + r * Math.cos(TAU * i / je), c[1] + h * i / (wd * je), c[2] + r * Math.sin(TAU * i / je)]), d, { n: 8 });
export const zylinder = (a, b, r, n = 28) => rohr([a, b], r, { n });
export const kugel = (c, r) => loft(Array.from({ length: 13 }, (_, i) => { const w = -Math.PI / 2 + Math.PI * i / 12, q = Math.max(.01, r * Math.cos(w)); return { c: add(c, [0, r * Math.sin(w), 0]), u: [q, 0, 0], v: [0, 0, q] }; }), 24);

/* ---------- Matrizen (spaltenweise) ---------- */
export const M = {
  eins: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mal: (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  hin: (x, y, z = 0) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  gross: (s) => [s, 0, 0, 0, 0, s, 0, 0, 0, 0, s, 0, 0, 0, 0, 1],
  dx: (w) => { const c = Math.cos(w), s = Math.sin(w); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  dy: (w) => { const c = Math.cos(w), s = Math.sin(w); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  dz: (w) => { const c = Math.cos(w), s = Math.sin(w); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  kette: (...m) => m.reduce((a, b) => M.mal(a, b)),
};

/* ---------- Bildgeber ---------- */
const VS = `#version 300 es
in vec3 p; uniform mat4 m; uniform vec2 g; out float t; void main(){ vec4 q = m * vec4(p, 1.); t = q.z; gl_Position = vec4(q.x / g.x * 2. - 1., 1. - q.y / g.y * 2., 0., 1.); }`;
const FS = `#version 300 es
precision highp float; in float t; uniform vec3 a; uniform float sg; out vec4 o; void main(){ o = vec4(a * (gl_FrontFacing ? -t : t) * sg, 0.); }`;
const VQ = `#version 300 es
in vec3 p; void main(){ gl_Position = vec4(p.xy, 0., 1.); }`;
const FQ = `#version 300 es
precision highp float; uniform sampler2D s; uniform vec3 k, c, e; uniform vec4 f; uniform vec2 g; out vec4 o;
vec3 d(ivec2 q){ return max(texelFetch(s, clamp(q, ivec2(0), ivec2(g) - 1), 0).rgb, 0.); }
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main(){
  ivec2 q = ivec2(gl_FragCoord.xy); vec3 x = d(q); int r = int(f.x); vec3 m = vec3(0.);
  m += d(q + ivec2(r, 0)) + d(q - ivec2(r, 0)) + d(q + ivec2(0, r)) + d(q - ivec2(0, r)); int b = int(f.x * .7071 + .5); m += d(q + ivec2(b, b)) + d(q - ivec2(b, b)) + d(q + ivec2(b, -b)) + d(q - ivec2(b, -b)); m /= 8.;
  x = max(vec3(0.), x + f.y * (x - m));                                     // Kanten wie am Prüfgerät angehoben
  x = f.z * log(1. + x / f.z);                                              // dicke Stellen laufen nicht zu
  x *= 1. + f.w * (h(floor(gl_FragCoord.xy / 2.)) - .5);
  o = vec4(exp(x.r * log(k) + x.g * log(c) + x.b * log(e)), 1.);
}`;
export class Roentgen {
  constructor(w, h) {
    const c = this.c = document.createElement('canvas'); c.width = w; c.height = h; const g = this.g = c.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true });
    if (!g || !g.getExtension('EXT_color_buffer_float') || !g.getExtension('EXT_float_blend')) throw new Error('WebGL2 mit Fließkomma-Mischung fehlt');
    const prog = (v, f) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const q = g.createShader(t); g.shaderSource(q, s); g.compileShader(q); if (!g.getShaderParameter(q, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(q)); g.attachShader(p, q); } g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p)); return p; };
    this.pk = prog(VS, FS); this.pb = prog(VQ, FQ); this.u = (p, n) => g.getUniformLocation(p, n);
    this.rb = g.createRenderbuffer(); g.bindRenderbuffer(g.RENDERBUFFER, this.rb); g.renderbufferStorageMultisample(g.RENDERBUFFER, 4, g.RGBA32F, w, h);
    this.fm = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.fm); g.framebufferRenderbuffer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.RENDERBUFFER, this.rb);
    this.tx = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.tx); g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA32F, w, h); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST);
    this.ft = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, this.ft); g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, this.tx, 0);
    this.quad = this.lade({ p: new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), i: new Uint32Array([0, 1, 2]) });
  }
  lade(n) { const g = this.g, v = g.createVertexArray(); g.bindVertexArray(v); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, n.p, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 3, g.FLOAT, false, 0, 0); const e = g.createBuffer(); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, e); g.bufferData(g.ELEMENT_ARRAY_BUFFER, n.i, g.STATIC_DRAW); return { v, n: n.i.length }; }
  /* teile = [{netz, a: [Kunststoff, Glas, Metall] je Pixel, m?: Matrix}], m = Kamera (Körper → Bildpixel, y nach unten) */
  bild(teile, m, o = {}) {
    const g = this.g, w = this.c.width, h = this.c.height; g.bindFramebuffer(g.FRAMEBUFFER, this.fm); g.viewport(0, 0, w, h); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.disable(g.CULL_FACE); g.disable(g.DEPTH_TEST); g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE);
    g.useProgram(this.pk); g.uniform2f(this.u(this.pk, 'g'), w, h); g.uniform1f(this.u(this.pk, 'sg'), -1);
    for (const t of teile) { t.vao ||= this.lade(t.netz); g.uniformMatrix4fv(this.u(this.pk, 'm'), false, t.m ? M.mal(m, t.m) : m); const k = t.k ?? 1; g.uniform3f(this.u(this.pk, 'a'), t.a[0] * k, t.a[1] * k, t.a[2] * k); g.bindVertexArray(t.vao.v); g.drawElements(g.TRIANGLES, t.vao.n, g.UNSIGNED_INT, 0); }
    g.disable(g.BLEND); g.bindFramebuffer(g.READ_FRAMEBUFFER, this.fm); g.bindFramebuffer(g.DRAW_FRAMEBUFFER, this.ft); g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT, g.NEAREST);
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.useProgram(this.pb); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D, this.tx); g.uniform1i(this.u(this.pb, 's'), 0); g.uniform2f(this.u(this.pb, 'g'), w, h);
    const F = o.farben || FARBEN; g.uniform3fv(this.u(this.pb, 'k'), F.kunststoff); g.uniform3fv(this.u(this.pb, 'c'), F.glas); g.uniform3fv(this.u(this.pb, 'e'), F.metall); g.uniform4f(this.u(this.pb, 'f'), o.kante ?? 5, o.staerke ?? .9, o.decke ?? 2.6, o.korn ?? .05); g.bindVertexArray(this.quad.v); g.drawElements(g.TRIANGLES, 3, g.UNSIGNED_INT, 0);
    return this.c;
  }
}
export const FARBEN = { kunststoff: [.955, .60, .13], glas: [.20, .66, .36], metall: [.10, .33, .72] };
