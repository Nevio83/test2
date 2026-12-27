// Sprecherstimme ohne Internet: Supertonic 3 (Supertone Inc., Modell unter OpenRAIL-M, Code MIT), gerechnet mit ONNX Runtime.
// Zehn Stimmen stecken im Modell, acht davon tragen die Namen aus dem Stil-Menü.

const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');

const RATE = 44100, STUECK = 512 * 6, TIEFE = 144;
const STIMMEN = { frau: 1, 'frau-frisch': 3, 'frau-klar': 2, 'frau-ruhig': 4, mann: 8, 'mann-locker': 5, 'mann-sanft': 9, 'mann-tief': 6 };

const EINER = ['null', 'eins', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn', 'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn'];
const ZEHNER = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];

/** Ganze Zahl als deutsches Wort, vor Hauptwörtern mit „ein“ statt „eins“. */
function zahlwort(n, allein = true) {
  if (n < 20) return n === 1 && !allein ? 'ein' : EINER[n];
  if (n < 100) return (n % 10 ? (n % 10 === 1 ? 'ein' : EINER[n % 10]) + 'und' : '') + ZEHNER[Math.floor(n / 10)];
  if (n < 1000) return (n < 200 ? 'ein' : EINER[Math.floor(n / 100)]) + 'hundert' + (n % 100 ? zahlwort(n % 100, allein) : '');
  if (n < 1e6) return zahlwort(Math.floor(n / 1000), false) + 'tausend' + (n % 1000 ? zahlwort(n % 1000, allein) : '');
  return String(n);
}

const EINHEITEN = { W: 'Watt', V: 'Volt', mAh: 'Milliamperestunden', cm: 'Zentimeter', mm: 'Millimeter', m: 'Meter', kg: 'Kilogramm', g: 'Gramm', ml: 'Milliliter', l: 'Liter', '°C': 'Grad', '°': 'Grad', '%': 'Prozent', bar: 'Bar', min: 'Minuten', s: 'Sekunden', h: 'Stunden' };

/** Zahlen und Einheiten ausschreiben, damit die Stimme sie richtig liest. */
function sprechbar(text) {
  return text.normalize('NFC')
    .replace(/(\d)\.(\d{3})(?!\d)/g, '$1$2')
    .replace(/(\d+)\s*-in-\s*(\d+)/gi, (_m, a, b) => `${zahlwort(+a)} in ${zahlwort(+b)}`)
    .replace(/(\d+),(\d+)/g, (_m, a, b) => `${zahlwort(+a)} Komma ${[...b].map((z) => zahlwort(+z)).join(' ')}`)
    .replace(/(\d+|[a-zäöüß]+)\s?(mAh|cm|mm|ml|kg|°C|bar|min|[WVmglsh%°])(?![\p{L}\d])/gu, (m, a, e) => (/^\d+$/.test(a) ? `${zahlwort(+a, false)} ${EINHEITEN[e]}` : /(eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|null)$/.test(a) && /\s/.test(m) ? `${a} ${EINHEITEN[e]}` : m))
    .replace(/(\d+)-(fach|teilig|stufig)/g, (_m, a, b) => zahlwort(+a, false) + b)
    .replace(/\d+/g, (z) => zahlwort(+z, true))
    .replace(/USB-C/g, 'U S B C').replace(/\bUSB\b/g, 'U S B').replace(/\bLED\b/g, 'L E D').replace(/\bWLAN\b/g, 'W-Lan').replace(/\bKfz\b/g, 'K F Z')
    .replace(/&/g, 'und').replace(/[„“”"»«]/g, '').replace(/[–—]/g, ', ').replace(/\s+([,.!?])/g, '$1').replace(/\s+/g, ' ').trim();
}

/** Gleichmäßig verteilte Zufallszahlen mit festem Startwert, dadurch klingt derselbe Satz immer gleich. */
function zufall(saat) { let s = saat >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return (s + 1) / 4294967297; }; }

class Stimme {
  constructor(ordner) { this.ordner = ordner; }

  static da(ordner) { return ['duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder'].every((n) => fs.existsSync(path.join(ordner, `${n}.int8.onnx`))); }

  async oeffne() {
    if (this.netze) return;
    const ort = this.ort = require('onnxruntime-web');
    const ort_ = path.dirname(require.resolve('onnxruntime-web'));
    ort.env.wasm.numThreads = Math.max(1, Math.min(8, Math.floor(os.cpus().length * .75)));
    ort.env.wasm.wasmPaths = Object.fromEntries(['mjs', 'wasm'].map((e) => [e, pathToFileURL(path.join(ort_, `ort-wasm-simd-threaded.${e}`)).href]));
    this.netze = {};
    for (const n of ['duration_predictor', 'text_encoder', 'vector_estimator', 'vocoder']) {
      this.netze[n] = await ort.InferenceSession.create(path.join(this.ordner, `${n}.int8.onnx`), { executionProviders: ['wasm'] });
    }
    const zeichen = fs.readFileSync(path.join(this.ordner, 'unicode_indexer.bin')), v = fs.readFileSync(path.join(this.ordner, 'voice.bin'));
    this.zeichen = new Int32Array(zeichen.buffer.slice(zeichen.byteOffset, zeichen.byteOffset + zeichen.length));
    const roh = v.buffer.slice(v.byteOffset, v.byteOffset + v.length), [n, a, b, , c, d] = Array.from(new BigInt64Array(roh, 0, 6), Number), werte = new Float32Array(roh, 48);
    this.klang = (i) => ({ ttl: werte.slice(i * a * b, (i + 1) * a * b), dp: werte.slice(n * a * b + i * c * d, n * a * b + (i + 1) * c * d), a, b, c, d });
  }

  /** Ein Satz als Ton, Mono mit 44,1 kHz. tempo 1 = normal, größer = schneller. */
  async sprich(text, wer = 'frau', { tempo = 1.05, schritte = 8, saat = 7 } = {}) {
    await this.oeffne();
    const { ort, netze } = this, T = (art, d, form) => new ort.Tensor(art, d, form), erst = async (n, ein) => { const r = await netze[n].run(ein); return r[netze[n].outputNames[0]]; };
    let t = sprechbar(text);
    if (!/[.!?]$/.test(t)) t += '.';
    const nummern = [...`<de>${t.normalize('NFKD')}</de>`].map((z) => this.zeichen[z.codePointAt(0)]).filter((i) => i >= 0);
    const ids = T('int64', BigInt64Array.from(nummern, BigInt), [1, nummern.length]), maske = T('float32', new Float32Array(nummern.length).fill(1), [1, 1, nummern.length]);
    const k = this.klang(STIMMEN[wer] ?? STIMMEN.frau), ttl = T('float32', k.ttl, [1, k.a, k.b]);
    const dauer = (await erst('duration_predictor', { text_ids: ids, style_dp: T('float32', k.dp, [1, k.c, k.d]), text_mask: maske })).data[0] / tempo;
    const sinn = await erst('text_encoder', { text_ids: ids, style_ttl: ttl, text_mask: maske });
    const punkte = Math.floor(dauer * RATE), L = Math.ceil(punkte / STUECK), z = zufall(saat), rauschen = new Float32Array(TIEFE * L);
    for (let i = 0; i < rauschen.length; i += 2) { const r = Math.sqrt(-2 * Math.log(z())), w = 2 * Math.PI * z(); rauschen[i] = r * Math.cos(w); rauschen[i + 1] = r * Math.sin(w); }
    let bild = T('float32', rauschen, [1, TIEFE, L]);
    const lang = T('float32', new Float32Array(L).fill(1), [1, 1, L]), von = T('float32', new Float32Array([schritte]), [1]);
    for (let i = 0; i < schritte; i++) {
      const r = await erst('vector_estimator', { noisy_latent: bild, text_emb: sinn, style_ttl: ttl, text_mask: maske, latent_mask: lang, current_step: T('float32', new Float32Array([i]), [1]), total_step: von });
      bild = T('float32', new Float32Array(r.data), r.dims);
    }
    return beschneide(new Float32Array((await erst('vocoder', { latent: bild })).data).subarray(0, punkte));
  }
}

/** Stille am Anfang und Ende wegnehmen, damit Text und Bild zusammenpassen, und weich ein- und ausblenden. */
function beschneide(x) {
  const fenster = 441, laut = (i) => { let s = 0; for (let j = i; j < Math.min(x.length, i + fenster); j++) s += x[j] * x[j]; return Math.sqrt(s / fenster); };
  let a = 0, e = x.length - fenster;
  while (a < e && laut(a) < .006) a += fenster;
  while (e > a && laut(e) < .004) e -= fenster;
  const y = x.slice(Math.max(0, a - 2 * fenster), Math.min(x.length, e + 5 * fenster)), n = Math.min(fenster, y.length);
  for (let i = 0; i < n; i++) { y[i] *= i / n; y[y.length - 1 - i] *= i / n; }
  return y;
}

/** WAV mit 16 Bit aus einem oder zwei Kanälen. */
function wav(kanaele, rate = RATE) {
  const n = kanaele[0].length, k = kanaele.length, b = Buffer.alloc(44 + n * k * 2);
  b.write('RIFF', 0); b.writeUInt32LE(36 + n * k * 2, 4); b.write('WAVEfmt ', 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(k, 22);
  b.writeUInt32LE(rate, 24); b.writeUInt32LE(rate * k * 2, 28); b.writeUInt16LE(k * 2, 32); b.writeUInt16LE(16, 34); b.write('data', 36); b.writeUInt32LE(n * k * 2, 40);
  const z = new Int16Array(b.buffer, b.byteOffset + 44, n * k);
  for (let i = 0; i < n; i++) for (let c = 0; c < k; c++) z[i * k + c] = Math.max(-32768, Math.min(32767, Math.round(kanaele[c][i] * 32767)));
  return b;
}

module.exports = { Stimme, STIMMEN, RATE, sprechbar, zahlwort, wav };
