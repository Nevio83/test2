// Wissensvideo: Papier, der gesprochene Text läuft Wort für Wort mit, dazu eine große Karte mit dem Bild zum Satz.
// cfg.papier (Farbe, Muster), cfg.rahmen (rund, foto, klebe) und cfg.unten (Text unter der Karte) wechseln von Video zu Video.

import { clamp, lerp, E, seg, TAU, gemalt, mische, mitA, wuerfel } from '../film.js';
import { papier, koernung } from '../bild.js';
import { zeichen, ding } from '../dinge.js';
import { Kasten } from '../kasten.js';
import { BILDER as ALLGEMEIN, wagenVorn } from '../bilder.js';
import { BILDER as EINKAUF } from '../bilder-einkauf.js';

const { sin, cos, abs, PI } = Math, S = 908, M = S / 2, KX = 86, MITTE = 540, PX = 64, ZEILE = 74, BREIT = 772, BILDER = { ...ALLGEMEIN, ...EINKAUF };

const KOEPFE = {
  woog: { frisur: 'scheitel', haar: '#8A8580', brille: 1, kleid: 'weiss', kragen: 'kittel' },
  harald: { frisur: 'lang', haar: '#C98A3A', bart: 'lang', hut: 'krone', kleid: 'rot', kragen: 'pelz', zahn: 1 },
  sessler: { frisur: 'scheitel', haar: '#6B5B4B', brille: 1, kleid: 'nacht', kragen: 'krawatte' },
  dunlop: { frisur: 'scheitel', haar: '#C2BDB4', bart: 'lang', bartfarbe: '#DAD5CC', kleid: 'tinte', kragen: 'fliege' },
  bhatt: { haut: '#C68F63', frisur: 'kurz', haar: '#3A3230', brille: 1, kleid: 'blau' },
  faraday: { frisur: 'locken', haar: '#8A7A6A', kleid: 'tinte', kragen: 'tuch' },
  galvani: { frisur: 'peruecke', haar: '#E9E4DA', kleid: 'rot', kragen: 'tuch' },
  volta: { frisur: 'scheitel', haar: '#8F8A84', kleid: 'nacht', kragen: 'tuch' },
  engelbart: { frisur: 'scheitel', haar: '#C9C4BA', kleid: 'nacht', kragen: 'krawatte' },
  friedrich: { frisur: 'peruecke', haar: '#E4DED2', hut: 'dreispitz', kleid: 'blau', kragen: 'tuch' },
  polizist: { frisur: 'kurz', haar: 'holzd', bart: 'schnurr', hut: 'polizei', kleid: 'nacht' },
  franklin: { frisur: 'lang', haar: '#A79C90', brille: 1, kleid: 'braun', kragen: 'tuch' },
  goethe: { frisur: 'locken', haar: '#8A7F75', kleid: 'tinte', kragen: 'tuch', hut: 'schlapp', hutfarbe: '#D8CFBC' },
  runge: { frisur: 'kurz', haar: '#5A4030', kleid: 'gruen', kragen: 'fliege' },
  leeuwenhoek: { frisur: 'peruecke', haar: '#6B4A33', bart: 'schnurr', kleid: 'holzd', kragen: 'tuch' },
  booth: { frisur: 'scheitel', haar: '#4A3A30', bart: 'schnurr', kleid: 'tinte', kragen: 'krawatte' },
  guericke: { frisur: 'lang', haar: '#7A6A5C', bart: 'kinn', kleid: 'tinte', kragen: 'spitze' },
  alarich: { frisur: 'lang', haar: '#B9803F', bart: 'voll', hut: 'helm', kleid: 'gruen', kragen: 'pelz' },
  morrison: { frisur: 'scheitel', haar: '#4A3A30', bart: 'backen', kleid: 'weiss', kragen: 'kittel' },
  moyer: { frisur: 'kurz', haar: '#6B5B4B', brille: 1, kleid: 'weiss', kragen: 'kittel' },
  mattingly: { frisur: 'scheitel', haar: '#8A5A33', kleid: 'gruen', kragen: 'krawatte' },
  woodland: { frisur: 'kurz', haar: '#5B4636', kleid: 'himmel' },
  goldman: { frisur: 'scheitel', haar: '#3B322C', kleid: 'holzd', kragen: 'krawatte' },
  hara: { frisur: 'kurz', haar: '#23211F', kleid: 'blau', kragen: 'krawatte' }
};
/** Was in „zwei Dinge nebeneinander“ gezeichnet statt als Zeichen gezeigt wird: [Szene, Fassung] oder ein Ding. */
const RUND = { buerste: ['buerste', 0], strumpf: ['strumpf', 0], reifen: ['rad', 1], duese: ['strahl', 0], baer: ['baer', 0] };
const GRUENDE = [['#F4D9B4', '#FAECD6', '#C8452B'], ['#BFDCE0', '#E4F0EE', '#1F5F8B'], ['#CFE0BC', '#EBF2DD', '#3F7A4C'], ['#F2C4B4', '#FAE6DD', '#B23A22'], ['#D8CDE6', '#EFEAF4', '#5D4699']];
const zahl = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/** Einen Satz in Stücke von höchstens zwei Zeilen teilen, am liebsten hinter einem Satzzeichen. */
function stuecke(F, worte) {
  const o = { g: 800 }, leer = F.breite('a a', PX, o) - F.breite('aa', PX, o), b = worte.map(([w]) => F.breite(w, PX, o)), n = worte.length;
  const lang = (a, e) => b.slice(a, e).reduce((s, x) => s + x, 0) + leer * (e - a - 1);
  // Vor- und Nachname gehören zusammen
  const name = (k) => /^\p{Lu}\p{Ll}+$/u.test(worte[k - 1][0]) && /^\p{Lu}\p{Ll}/u.test(worte[k]?.[0] || '') && k > 1;
  const zeilen = (a, e) => { if (lang(a, e) <= BREIT) return [[a, e]]; let best = null, wert = 1e9; for (let k = a + 1; k < e; k++) { const x = lang(a, k), y = lang(k, e), w = Math.max(x, y) + (y > x ? 0 : 30) + (name(k) ? 160 : 0); if (Math.max(x, y) <= BREIT && w < wert) { wert = w; best = [[a, k], [k, e]]; } } return best; };
  const kosten = [0, ...Array(n).fill(1e9)], von = [];
  for (let e = 1; e <= n; e++) for (let a = Math.max(0, e - 14); a < e; a++) {
    const z = zeilen(a, e); if (!z) continue;
    const w = worte[e - 1][0], k = kosten[a] + 1 + (e === n || /[.:?!]$/.test(w) ? 0 : /,$/.test(w) ? .1 : .7) + (/^(der|die|das|ein|eine|einen|einem|einer|und|in|im|mit|von|zu|den|dem|des|für|auf|an|am|er|sie|es|so|nur|bei|nach|aus|sich)$/i.test(w) ? .7 : 0) + (e - a < 3 ? .8 : 0) + (e < n && name(e) ? 1.4 : 0);
    if (k < kosten[e]) { kosten[e] = k; von[e] = [a, z]; }
  }
  const l = [];
  for (let e = n; e > 0; e = von[e][0]) l.unshift({ zeilen: von[e][1].map(([a, z]) => { let x = MITTE - lang(a, z) / 2; return worte.slice(a, z).map(([w, t0, t1], i) => { const r = { w, t0, t1, x, zuletzt: false }; x += b[a + i] + leer; return r; }); }), ab: worte[von[e][0]][1] });
  return l;
}

export async function baue(F) {
  const { cfg, g } = F, K = new Kasten(F);
  await F.schriften({ Chivo: ['/schriften/chivo-latin.woff2', '400 800'] });
  const foto = await F.bild(cfg.foto), akz = cfg.farbe.akz, blatt = cfg.papier, dunkel = !!blatt.dunkel, KY = cfg.unten ? 316 : 540, TEXT = cfg.unten ? [1330, 1368] : [356, 394], [WAR, KOMMT] = dunkel ? ['#FFF9EE', '#A9A6AE'] : ['#241E1A', '#857B70'];
  const grund = gemalt(1080, 1920, (c) => {
    c.drawImage(papier(blatt.grund, { saat: cfg.saat, staerke: .9 }), 0, 0);
    if (blatt.muster) {
      c.save(); c.globalAlpha = dunkel ? .2 : .16; c.fillStyle = c.strokeStyle = blatt.akz; c.lineWidth = 3;
      if (blatt.muster === 'punkte') for (let y = 27; y < 1920; y += 54) for (let x = 27; x < 1080; x += 54) { c.beginPath(); c.arc(x, y, 4, 0, TAU); c.fill(); }
      else { for (let y = 28; y < 1920; y += blatt.muster === 'karo' ? 54 : 74) { c.beginPath(); c.moveTo(0, y); c.lineTo(1080, y); c.stroke(); } if (blatt.muster === 'karo') for (let x = 27; x < 1080; x += 54) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 1920); c.stroke(); } }
      c.restore();
    }
    const v = c.createLinearGradient(0, 0, 0, 1920);
    if (dunkel) { v.addColorStop(0, 'rgba(255,255,255,.07)'); v.addColorStop(1, 'rgba(0,0,0,.34)'); } else { v.addColorStop(0, 'rgba(255,253,248,.55)'); v.addColorStop(.45, 'rgba(255,250,240,0)'); v.addColorStop(1, mitA(mische(blatt.grund, '#7A5A3C', .45), .38)); }
    c.fillStyle = v; c.fillRect(0, 0, 1080, 1920);
  });
  const korn = gemalt(S, S, (c) => koernung(c, S, S, .07, cfg.saat + 4));
  // Der Rahmen um das Bild: runde Ecken, ein Foto mit weißem Rand oder ein aufgeklebtes Blatt
  const RAHMEN = { rund: { ecke: 36, rand: 0, fuss: 0 }, foto: { ecke: 6, rand: 30, fuss: 34 }, klebe: { ecke: 4, rand: 0, fuss: 0 } }[cfg.rahmen], innen = S - 2 * RAHMEN.rand;
  const schatten = gemalt(1108, 1168, (c) => { c.shadowColor = dunkel ? 'rgba(0,0,0,.6)' : 'rgba(70,40,20,.42)'; c.shadowBlur = 56; c.shadowOffsetY = 26; c.fillStyle = RAHMEN.rand ? '#FFFDF8' : '#7A5A3C'; c.beginPath(); c.roundRect(100, 90, S, S + RAHMEN.fuss, RAHMEN.ecke); c.fill(); });
  const streifen = (x, y, dreh) => { g.save(); g.translate(x, y); g.rotate(dreh); g.fillStyle = 'rgba(255,240,190,.72)'; g.shadowColor = 'rgba(60,30,10,.22)'; g.shadowBlur = 8; g.shadowOffsetY = 3; g.fillRect(-92, -27, 184, 54); g.restore(); };

  const text = cfg.saetze.flatMap((s, i) => stuecke(F, s.worte).map((x, k, l) => ({ ...x, ab: k ? x.ab - .05 : i ? s.ab - .12 : -1, letzter: i === cfg.saetze.length - 1 && k === l.length - 1 }))), bilder = [];
  // Dasselbe Bild läuft einfach weiter, dieselbe Szene in anderem Zustand blendet über, alles andere kommt als neue Karte
  for (const b of cfg.saetze.flatMap((s) => s.bilder)) { const v = bilder.at(-1), E2 = v && b.b[0] === 'E' && v.b[0] === 'E' && v.b[1] === b.b[1]; if (E2 && v.b[2] === b.b[2]) continue; bilder.push({ ...b, blende: !!E2, nah: !!v && b.b[0] === 'F' && !b.b[1] && v.b[0] === 'F' && !v.nah }); }
  bilder.forEach((b, i) => { b.bis = bilder[i + 1]?.ab ?? cfg.dauer; b.nr = i; });
  bilder[0].ab = -.6;
  for (const b of bilder.slice(1)) if (!b.blende) F.klang(b.ab + .02, ['wisch', 'karton', 'wisch', 'papier'][b.nr % 4], .32);
  for (const b of bilder) { const [art] = b.b, t = Math.max(.1, b.ab); if (art === 'X') F.klang(t + .55, 'stift', .5); if (art === 'Z' && typeof b.b[1] === 'number') F.klang(t + .95, 'pop', .4); if (art === 'J') { for (let i = 0; i < 6; i++) F.klang(t + .2 + i * .11, 'tick', .22); F.klang(t + .95, 'klack', .45); } if (art === 'V') { F.klang(t + .2, 'pop', .3); F.klang(t + .45, 'pop', .3); } if (art === 'W') F.klang(t + .6, 'schimmer', .3); if (b.b[1] === 'link') F.klang(t + .55, 'pop', .5); }

  const [ga, gb] = [mische('#FFFFFF', akz, .3), mische('#FFFFFF', akz, .1)];
  const farben = (nr) => GRUENDE[(nr + cfg.saat) % GRUENDE.length];
  const rund = (x, y, r, tu) => { g.save(); g.shadowColor = 'rgba(60,30,20,.25)'; g.shadowBlur = 30; g.shadowOffsetY = 12; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r + 12, 0, TAU); g.fill(); g.restore(); g.save(); g.beginPath(); g.arc(x, y, r, 0, TAU); g.clip(); g.translate(x, y); tu(); g.restore(); };

  /** Zweites Produktbild: nah heran, die Kamera fährt am Produkt entlang. */
  const nah = (u, d, nr) => {
    K.grund(ga, gb); g.fillStyle = mitA(akz, .2); g.fillRect(0, 0, S, S); const p = E.beide(clamp(u / Math.max(1.6, d))), breit = foto.width > foto.height, k = breit ? Math.max(1.5 * S / foto.width, S * .92 / foto.height) : Math.max(1.5 * S / foto.height, S * .74 / foto.width), b = foto.width * k, h = foto.height * k, wx = Math.max(0, b - S * .8) / 2, wy = Math.max(0, h - S * .8) / 2;
    g.save(); g.translate(M + (breit ? lerp(wx, -wx, p) : 0), M + (breit ? 0 : lerp(wy, -wy, p))); g.rotate((nr % 2 ? 1 : -1) * .05); g.shadowColor = 'rgba(40,20,10,.35)'; g.shadowBlur = 40; g.shadowOffsetY = 24; g.imageSmoothingQuality = 'high'; g.drawImage(foto, -b / 2, -h / 2, b, h); g.restore();
  };

  const ARTEN = {
    F(u, d, [, link], nr) {
      if (bilder[nr].nah) return nah(u, d, nr);
      K.grund(ga, gb); const z = wuerfel(nr + 5), w = nr % 2 ? -1 : 1;
      g.save(); g.fillStyle = mitA(akz, .2); g.beginPath(); g.arc(M + sin(u * .5) * 24, 440, 356, 0, TAU); g.fill(); g.strokeStyle = mitA(akz, .5); g.lineWidth = 5; g.setLineDash([3, 26]); g.lineCap = 'round'; g.lineDashOffset = -u * 22; g.beginPath(); g.arc(M, 440, 404, 0, TAU); g.stroke(); g.restore();
      const kante = foto.width / foto.height, auf = E.rueck(clamp(u / .55 + (nr ? 0 : 1))), hoch = link ? 560 : 660, k = Math.min(730 / foto.width, hoch / foto.height) * (.86 + .14 * auf) * (1 + .035 * u / Math.max(1, d)), b = foto.width * k, h = foto.height * k, y = link ? 386 : 448;
      K.boden(M, Math.min(y + h / 2 + 8, 806), Math.max(150, b * .5), kante > 1.6 ? 30 : 40, .3);
      g.save(); g.translate(M, y + sin(u * 1.3) * 5); g.rotate(w * (.035 - .02 * u / Math.max(1, d))); g.imageSmoothingQuality = 'high'; g.drawImage(foto, -b / 2, -h / 2, b, h); g.restore();
      for (let i = 0; i < 3; i++) K.funke(130 + z() * 640, 90 + z() * 330, 34 * Math.max(0, sin(u * 2.3 + i * 2.1)) ** 2, 'weiss', u * .2);
      if (link) K.bei(M - 40, 786, () => { g.save(); g.shadowColor = 'rgba(80,30,10,.3)'; g.shadowBlur = 22; g.shadowOffsetY = 10; g.fillStyle = '#B83A0B'; g.beginPath(); g.roundRect(-280, -58, 560, 116, 12); g.fill(); g.restore(); K.wort('Link im Profil', 0, 23, 64, 'weiss'); }, { mass: E.rueck(seg(u, .5, .95)) * (1 + .025 * sin(u * 5)) });
    },
    J(u, d, [, jahr, wort]) {
      K.grund('#20273A', '#3A4562'); const s = String(jahr), b = 172, x0 = M - 30 - (s.length * b + (s.length - 1) * 16) / 2;
      for (let i = 0; i < 26; i++) K.linie([[M + cos(i / 26 * TAU + u * .06) * 430, 420 + sin(i / 26 * TAU + u * .06) * 430], [M + cos(i / 26 * TAU + u * .06) * 620, 420 + sin(i / 26 * TAU + u * .06) * 620]], 'rgba(255,240,210,.08)', 24);
      [...s].forEach((c, i) => { const x = x0 + i * (b + 16), p = E.aus(seg(u, .05 + i * .1, .62 + i * .12)), stand = lerp(Number(c) - 7 - i, Number(c), p); K.kasten(x, 280, b, 270, 18, 'creme', { weite: 14 }); g.save(); g.beginPath(); g.roundRect(x, 280, b, 270, 18); g.clip(); for (let n = Math.floor(stand); n <= Math.floor(stand) + 1; n++) F.text(String(((n % 10) + 10) % 10), x + b / 2, 502 + (n - stand) * 270, 236, { an: 'm', g: 800, f: '#1D2026', deko: abs(n - stand) > .02 }); g.fillStyle = 'rgba(30,20,20,.1)'; g.fillRect(x, 411, b, 8); g.restore(); });
      const px = F.passend(wort, 66, 740, { g: 700 }); F.text(wort, M - 30, 680, px, { an: 'm', g: 700, f: '#F0B63F', a: seg(u, .7, 1) });
    },
    Z(u, d, [, n, einheit, wort], nr) {
      const [a, b, f] = farben(nr); K.grund(a, b); const p = typeof n === 'number' ? E.aus(seg(u, .1, 1)) : 1, s = typeof n === 'number' ? zahl(n * p) : n, ganz = typeof n === 'number' ? zahl(n) : n, px = F.passend(ganz, 330, 730, { g: 800 }), plus = 1 + .06 * sin(PI * seg(u, 1, 1.25));
      for (let i = 0; i < 7; i++) { g.save(); g.strokeStyle = mitA(f, .1); g.lineWidth = 26; g.beginPath(); g.arc(M - 30, 400, 130 + i * 92 + (u * 22) % 92, 0, TAU); g.stroke(); g.restore(); }
      K.bei(M - 30, 400, () => F.text(s, 0, px * .36, px, { an: 'm', g: 800, f }), { mass: (typeof n === 'number' ? 1 : E.rueck(seg(u, 0, .4))) * plus });
      F.text(einheit, M - 30, 400 + px * .36 + 116, F.passend(einheit, 104, 700, { g: 800 }), { an: 'm', g: 800, f: '#1D2026' }); if (wort) F.text(wort, M - 30, 400 + px * .36 + 206, F.passend(wort, 58, 730, { g: 600 }), { an: 'm', g: 600, f: '#474B52', a: seg(u, .4, .7) });
    },
    P(u, d, [, wer, name, wort], nr) {
      const [a, b, f] = farben(nr); K.grund(a, b); for (let i = 0; i < 18; i++) { const w = i / 18 * TAU + u * .07; K.vieleck([[M, 370], [M + cos(w - .08) * 900, 370 + sin(w - .08) * 900], [M + cos(w + .08) * 900, 370 + sin(w + .08) * 900]], 'rgba(255,255,255,.28)', { flach: true }); }
      K.kreis(M, 372, 318, 'gold', { weite: 18 }).kreis(M, 372, 290, mische('#FFFFFF', f, .28), { flach: true });
      g.save(); g.beginPath(); g.arc(M, 372, 290, 0, TAU); g.rect(M - 400, -200, 800, 500); g.clip(); K.bei(M, 408 + (1 - E.aus(clamp(u / .5 + (nr ? 0 : 1)))) * 120, () => K.kopf(KOEPFE[wer], u), { mass: 1.16, dreh: sin(u * 1.1) * .02 }); g.restore();
      const px = F.passend(name, 74, 660, { g: 800 }), bn = F.breite(name, px, { g: 800 }) + 80; K.bei(M - 20, 736, () => { K.kasten(-bn / 2, -62, bn, 116, 12, 'creme', { weite: 8 }); F.text(name, 0, px * .3, px, { an: 'm', g: 800, f: '#1D2026' }); }, { mx: E.rueck(seg(u, .2, .6)), my: 1 }); F.text(wort, M - 20, 850, F.passend(wort, 50, 700, { g: 600 }), { an: 'm', g: 600, f: '#3B3E46', a: seg(u, .5, .75) });
    },
    W(u, d, [, von, nach, wort]) {
      K.grund('#F3E4C6', '#FAF3E4'); const px = Math.min(F.passend(von, 150, 720, { g: 800 }), F.passend(nach, 150, 720, { g: 800 })), p = E.beide(seg(u, .5, .95)), x = M - 30;
      F.text(von, x, lerp(480, 330, p), px, { an: 'm', g: 800, f: mische('#1D2026', '#9A8F80', p) });
      if (p > 0) { K.g.save(); K.g.globalAlpha *= p; K.pfeil(x, 390, x, 390 + 100 * p, 'rot', 17); K.g.restore(); K.bei(x, 660, () => F.text(nach, 0, 0, px * 1.06, { an: 'm', g: 800, f: '#B83A0B' }), { mass: E.rueck(seg(u, .6, 1)) }); }
      if (wort) F.text(wort, x, 800, 50, { an: 'm', g: 600, f: '#474B52' });
    },
    X(u, d, [, wort]) {
      K.grund('#F2D3C7', '#FAECE5'); const px = F.passend(wort, 170, 700, { g: 800 }), b = F.breite(wort, px, { g: 800 }), p = E.beide(seg(u, .4, .75)), x = M - 30;
      K.bei(x, M, () => { F.text(wort, 0, px * .35, px, { an: 'm', g: 800, f: mische('#1D2026', '#8C817A', p) }); if (p > 0) { K.linie([[-b / 2 - 34, 26], [lerp(-b / 2 - 34, b / 2 + 34, p), lerp(26, -24, p)]], '#C8452B', 26); } }, { dreh: -.05, mass: E.rueck(clamp(u / .35 + .4)) });
    },
    V(u, d, [, a, b, mitte], nr) {
      const [c1, c2, f] = farben(nr); K.grund(c1, c2); [a, b].forEach(([was, wort], i) => {
        const x = i ? 640 : 236, m = E.rueck(seg(u, .05 + i * .22, .45 + i * .22)); K.bei(x, 380, () => { rund(0, 0, 168, () => { if (was === 'auto') { K.grund('#A9CFE2', '#E7F0E8'); g.fillStyle = '#A9CFE2'; g.fillRect(-200, -200, 400, 400); K.bei(0, 24, () => wagenVorn(K, 'rot'), { mass: .56 }); } else if (RUND[was]) { g.scale(.38, .38); g.translate(-M, -M); BILDER[RUND[was][0]](K, u, RUND[was][1]); } else if (typeof was === 'string') { g.fillStyle = '#F7E6C4'; g.fillRect(-200, -200, 400, 400); if (was === 'pommes') for (let k = 0; k < 7; k++) ding(g, 'pommes', -84 + k * 28, 10 + (k % 3) * 14, 210, { a: '#F0B63F', l: '#A8741A', lw: 4 }, { dreh: (k - 3) * .09 }); else for (let k = 0; k < 5; k++) ding(g, was, [-70, 60, -10, -84, 82][k], [-50, -40, 30, 74, 78][k], 130, { a: ['#D9A75E', '#E3B874'][k % 2], l: '#8A5A33', lw: 4 }, { dreh: k }); } else { g.fillStyle = f; g.fillRect(-200, -200, 400, 400); zeichen(F, was, 0, 0, 176, '#FFFFFF'); } }); }, { mass: m });
        F.text(wort, x, 660, F.passend(wort, 58, 340, { g: 800 }), { an: 'm', g: 800, f: '#1D2026', a: seg(u, .3 + i * .22, .5 + i * .22) });
      });
      K.bei(438, 380, () => { K.kreis(0, 0, 66, 'creme', { weite: 8 }); F.text(mitte, 0, mitte.length > 2 ? 13 : 30, mitte.length > 2 ? 42 : 84, { an: 'm', g: 800, f: '#B83A0B' }); }, { mass: E.rueck(seg(u, .5, .85)) });
    },
    S(u, d, [, z, wort], nr) {
      const [a, b, f] = farben(nr); K.grund(a, b); const m = E.rueck(clamp(u / .45 + .15)); for (let i = 0; i < 2; i++) { const p = (u * .5 + i / 2) % 1; g.save(); g.strokeStyle = mitA(f, .5 * (1 - p)); g.lineWidth = 10; g.beginPath(); g.arc(M - 20, 390, 236 + p * 150, 0, TAU); g.stroke(); g.restore(); }
      K.bei(M - 20, 390, () => { K.kreis(0, 0, 236, f, { weite: 26 }); zeichen(F, z, 0, 0, 262, '#FFFFFF', { lw: 16 }); }, { mass: m, dreh: sin(u * 2) * .03 });
      if (wort) F.text(wort, M - 20, 766, F.passend(wort, 84, 720, { g: 800 }), { an: 'm', g: 800, f: '#1D2026', a: seg(u, .15, .35) });
    },
    E(u, d, [, name, v]) { BILDER[name](K, u, v || 0); }
  };

  const karte = (b, t, lage) => {
    const u = Math.max(0, t - b.ab), d = b.bis - b.ab, zoom = 1 + .045 * clamp(u / Math.max(2, d));
    g.save(); g.translate(KX + M + lage.x, KY + M + lage.y); g.rotate(lage.dreh); g.scale(lage.mass, lage.mass); g.translate(-M, -M);
    g.drawImage(schatten, -100, -90); g.save(); if (RAHMEN.rand) { g.translate(RAHMEN.rand, RAHMEN.rand); g.scale(innen / S, innen / S); }
    g.beginPath(); g.roundRect(0, 0, S, S, RAHMEN.ecke); g.clip();
    g.save(); g.translate(M, M); if ('EF'.includes(b.b[0])) g.scale(zoom, zoom); g.translate(-M, -M); ARTEN[b.b[0]](u, d, b.b, b.nr); g.restore();
    g.globalCompositeOperation = 'overlay'; g.drawImage(korn, 0, 0); g.globalCompositeOperation = 'source-over'; if (cfg.rahmen === 'rund') { g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 5; g.beginPath(); g.roundRect(2.5, 2.5, S - 5, S - 5, 34); g.stroke(); }
    g.restore(); if (cfg.rahmen === 'klebe') { streifen(74, 14, -.6); streifen(S - 74, 14, .6); } g.restore();
  };

  return (t) => {
    g.drawImage(grund, 0, 0);
    const i = Math.max(0, bilder.findLastIndex((b) => t >= b.ab)), b = bilder[i], p = i ? (b.blende ? E.sanft(seg(t, b.ab, b.ab + .28)) : E.aus(seg(t, b.ab, b.ab + .38))) : 1, ruhe = { x: 0, y: 0, dreh: 0, mass: 1 };
    if (p < 1 && b.blende) { const alt = F.tx.length; karte(bilder[i - 1], t, ruhe); F.tx.length = alt; g.save(); g.globalAlpha = p; karte(b, t, ruhe); g.restore(); if (p < .9) F.tx.length = alt; } else if (p < 1) { const alt = F.tx.length; karte(bilder[i - 1], t, { x: 0, y: 0, dreh: -.012 * p, mass: 1 - .05 * p }); F.tx.length = alt; const q = 1 - p, [rx, ry] = [[1100, 60], [0, cfg.unten ? -1400 : 1500], [-1100, 60]][i % 3]; karte(b, t, { x: rx * q, y: ry * q, dreh: (rx ? Math.sign(rx) : .5) * .09 * q, mass: 1 }); if (q > .04) F.tx.length = alt; } else karte(b, t, ruhe);
    F.kennung({ y: 200, x: 50, ...(dunkel && { voll: ['#FFF9EE', '#17191C'], leer: [null, '#FFF9EE', '#FFF9EE'] }) });
    const s = text.findLast((x) => t >= x.ab) || text[0], zwei = s.zeilen.length > 1;
    s.zeilen.forEach((z, k) => z.forEach(({ w, t0, t1, x }) => { const jetzt = t >= t0 - .03 && t < t1, war = t >= t1; F.text(w, x, TEXT[zwei ? 0 : 1] + k * ZEILE, PX, { an: 'l', g: 800, f: jetzt ? blatt.akz : war ? WAR : KOMMT }); }));
  };
}
