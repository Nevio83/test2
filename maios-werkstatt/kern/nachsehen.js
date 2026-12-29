'use strict';

// Selbst nachsehen, bevor „fertig“ da steht. Nach einer Änderung prüft die Werkstatt:
//   Start   Kommt der Shop noch hoch? Nur, wenn eine Datei des Servers dabei war.
//   Seite   Am Handy öffnen und messen: Ragt etwas über den Rand, stolpert ein Skript, ist nichts zu sehen?
//   Tests   Von den Prüfungen des Shops die laufen lassen, die eine geänderte Datei nennen.
// Was nicht stimmt, bekommt das Modell gesagt und richtet es (agent.js). Gezählt wird nur, was vor der
// Änderung noch in Ordnung war: Dafür läuft dieselbe Prüfung noch einmal mit dem alten Stand.
//
// Anlass, beides vom 29.12.2026: Ein Modell baute einen Einkaufszettel, dessen Knopf am Handy halb draußen
// lag, und meldete „für Smartphones optimiert“. Und nach einer größeren Schrift ließ eines alle Prüfungen des
// Shops laufen, zwei Minuten lang. Die passenden dauern Sekunden.

const fs = require('fs');
const os = require('os');
const pfad = require('path');
const crypto = require('crypto');
const { fuehreAus } = require('./werkzeuge');

const VORHER = 'MaiosVorher'; // steht am Ende des Browser-Namens, wenn die Vorschau den alten Stand zeigen soll
const SICHTBAR = /\.(html?|css|m?js|svg)$/i, HTML = /\.html?$/i;
const kurzer = (t, n) => (t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t);
const sicher = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// → [{ ziel, los(signal) → { kurz, maengel: [{ kurz (für Nevio), text (fürs Modell) }] } oder null: ließ sich nicht prüfen }]
// alt: Datei → Inhalt vor der Änderung, null: gab es noch nicht
async function pruefungen({ dateien, alt, stelle = null, projekt, vorschau, ansicht }) {
  const aus = [];
  if (vorschau.betrifftServer(dateien)) aus.push({ ziel: 'Start des Shops', los: () => startet({ alt, vorschau }) });
  if (ansicht) for (const seite of await seitenZu({ dateien, projekt, stelle })) aus.push({ ziel: `${nenne(seite)} am Handy`, los: () => blick({ seite, alt, vorschau, ansicht }) });
  const tests = await testsZu({ dateien, projekt });
  if (tests.length) aus.push({ ziel: 'Prüfungen des Shops', los: (signal) => teste({ tests, alt, projekt, signal }) });
  return aus;
}

// ── Start ────────────────────────────────────────────────────────────────
async function startet({ alt, vorschau }) {
  if (!await vorschau.bereit()) return null;
  if (vorschau.art === 'server') return { kurz: 'in Ordnung', maengel: [] };
  const grund = vorschau.meldung; let lief = false;
  try { await vorschau.neuStarten(alt); lief = vorschau.art === 'server'; } finally { await vorschau.neuStarten(); }
  return lief ? { kurz: 'startet nicht mehr', maengel: [{ kurz: 'Der Shop startet nicht mehr', text: `The shop does not start any more: ${grund}` }] } : null;
}

// ── Seite ────────────────────────────────────────────────────────────────
const alsSeite = (d) => `/${d.replace(/(^|\/)index\.html$/, '$1')}`;
const alsDatei = (adresse) => { let p; try { p = decodeURIComponent(String(adresse).split(/[?#]/)[0]); } catch { return null; } p = p.replace(/^\/+/, ''); return !p || p.endsWith('/') ? `${p}index.html` : p; };
const nenne = (seite) => (seite === '/' ? 'Startseite' : seite.split('/').filter(Boolean).pop());

// Welche Seiten zeigen, was sich geändert hat? Höchstens zwei, die angetippte zuerst.
async function seitenZu({ dateien, projekt, stelle = null }) {
  const l = dateien.filter((d) => SICHTBAR.test(d)), aus = [], dazu = (s) => { if (s && !aus.includes(s)) aus.push(s); };
  if (!l.length) return [];
  if (stelle && stelle.seite) dazu(String(stelle.seite).split(/[?#]/)[0]);
  for (const d of l) if (HTML.test(d)) dazu(alsSeite(d));
  // Zu allem anderen die erste Seite, die es lädt: die Startseite vor den Unterseiten.
  const tiefe = (d) => d.split('/').length, lies = (d) => { try { return projekt.leseGanz(d).text; } catch { return ''; } };
  const seiten = (await projekt.liste()).filter((d) => HTML.test(d) && projekt.rang(d) <= 3).sort((a, b) => (b === 'index.html') - (a === 'index.html') || tiefe(a) - tiefe(b));
  for (const d of l.filter((x) => !HTML.test(x))) {
    const laedt = new RegExp(`(?:src|href)\\s*=\\s*["'](?:[^"']*/)?${sicher(d.split('/').pop())}(?:[?#][^"']*)?["']`, 'i');
    // Zeigt es schon eine Seite aus der Liste, reicht das. Nur die Startseite kommt dazu: Dort sieht man fast alles, was mehrere Seiten teilen.
    const zeigt = (s) => laedt.test(lies(alsDatei(s))); if (aus.some(zeigt) && (stelle || !zeigt('/'))) continue;
    const s = seiten.find((x) => laedt.test(lies(x))); if (s) dazu(alsSeite(s));
  }
  if (!aus.length && !projekt.istMaios && seiten[0] === 'index.html') dazu('/');
  return aus.slice(0, 2);
}

async function blick({ seite, alt, vorschau, ansicht }) {
  if (!await vorschau.bereit() || vorschau.art === 'kaputt') return null;
  const schau = async (kennung) => { const r = await ansicht({ adresse: vorschau.adresse, seite, geraet: 'handy', nurMessen: true, kennung }); return (r && r.maengel) || null; };
  let m = await schau(); if (!m || m.some((x) => /^status 50[23]$/.test(x.was))) return null; // Der Shop startet gerade neu
  if (m.length && alt.get(alsDatei(seite)) !== null) { const v = await vorschau.mitAltem(alt, () => schau(VORHER)); if (!v) return null; m = neue(m, v); }
  return { kurz: m.length ? m[0].kurz : 'in Ordnung', maengel: m.map((x) => ({ kurz: `${nenne(seite)} am Handy: ${x.kurz}`, text: `${seite} on a phone (390 px wide): ${x.text}${x.px && !x.text.includes('Tested on') ? ' Common causes: a flex or grid child without min-width: 0, a fixed width, too many things in one row.' : ''}` })) };
}
// Ein Mangel, den es vorher schon gab, zählt nur, wenn er größer geworden ist.
const neue = (jetzt, vorher) => jetzt.filter((m) => !vorher.some((v) => v.was === m.was && (m.px || 0) <= (v.px || 0) + 2));

// ── Tests ────────────────────────────────────────────────────────────────
// Eine Testdatei passt, wenn sie eine geänderte Datei beim Namen nennt, ihren Ordner, oder alle Dateien dieser Art durchgeht.
async function testsZu({ dateien, projekt }) {
  if (!projekt.istMaios) return [];
  const muster = dateien.map((d) => { const t = d.split('/'), name = t.pop(); return new RegExp([`\\b${sicher(name)}\\b`, ...(t.length ? [`['"\`/]${sicher(t[0])}['"\`/]`] : []), ...(/\.(html?|css)$/.test(name) ? [`readdir[\\s\\S]*\\.${name.split('.').pop()}\\b`] : [])].join('|')); });
  const passt = (d) => { try { const t = projekt.leseGanz(d).text; return muster.some((m) => m.test(t)); } catch { return false; } };
  return (await projekt.liste()).filter((d) => /^test\/[\w.-]+\.test\.js$/.test(d) && !dateien.includes(d) && passt(d));
}

async function teste({ tests, alt, projekt, signal }) {
  const r = await laufe({ tests, projekt, signal, zusammen: true }); if (!r) return null;
  let rot = r.rot; const noch = async (a) => { const v = await laufe({ tests: [...new Set(rot.map((x) => x.datei))], projekt, signal, alt: a }); return v && rot.map((x) => v.rot.some((y) => y.datei === x.datei && y.name === x.name)); };
  if (rot.length) { const v = await noch(alt); if (!v) return null; rot = rot.filter((x, i) => !v[i]); }
  const schon = r.rot.length - rot.length;
  // Noch einmal mit dem neuen Stand: Was nur an einem langsamen Rechner lag, ist jetzt in Ordnung.
  if (rot.length) { const v = await noch(null); if (!v) return null; rot = rot.filter((x, i) => v[i]); }
  return {
    kurz: rot.length ? `„${kurzer(rot[0].name, 60)}“${rot.length > 1 ? ` und ${rot.length - 1} mehr` : ''}` : `${r.gut} in Ordnung${schon ? `, ${schon} ${schon === 1 ? 'war es' : 'waren es'} schon vorher nicht` : ''}`,
    maengel: rot.slice(0, 5).map((x) => ({ kurz: `Die Prüfung „${kurzer(x.name, 90)}“ stimmt nicht mehr`, text: `The shop's own check "${x.name}" (${x.datei}${x.zeile ? `:${x.zeile}` : ''}) passed before your change and fails now: ${x.grund || 'see the file.'}\n  Details: node --test ${x.datei}. Never change the check itself.` }))
  };
}

// zusammen: alle Testdateien in einem Prozess. Unter Windows kostet jeder Start eines Programms Zeit, und zu einer Seite
// passen fast dreißig. Was dabei scheitert, prüft teste() ohnehin noch einmal einzeln.
async function laufe({ tests, projekt, signal, alt = null, zusammen = false }) {
  const zettel = alt && notiere(alt, projekt.ordner);
  try {
    // Mit dem Node, das in der App steckt: Auf dem Rechner muss keines eingerichtet sein.
    const { ausgabe, zeitlimit } = await fuehreAus([process.execPath, '--test', '--test-reporter=tap', ...(zusammen ? ['--test-isolation=none'] : []), ...tests], projekt.ordner, { signal, grenzeMs: 90000, mehr: { ELECTRON_RUN_AS_NODE: '1', ...(zettel ? { WERKSTATT_ALT: zettel } : {}) } });
    const gut = /^# pass (\d+)/m.exec(ausgabe); if (gut) return { gut: Number(gut[1]), rot: rote(ausgabe, tests) };
    return zusammen && !zeitlimit && !(signal && signal.aborted) ? laufe({ tests, projekt, signal, alt }) : null; // eine Datei hat alle mitgerissen
  } finally { if (zettel) fs.rmSync(zettel, { force: true }); }
}
// Der alte Stand auf einem Zettel für ohne-zugang.js: Der Prozess, der ihn bekommt, liest die Dateien so, wie sie waren.
function notiere(alt, ordner) {
  const zettel = pfad.join(os.tmpdir(), `maios-werkstatt-${crypto.randomBytes(6).toString('hex')}.json`);
  fs.writeFileSync(zettel, JSON.stringify([...alt].map(([d, t]) => [pfad.join(ordner, d), t]))); return zettel;
}

// Was in der Ausgabe von „node --test“ (TAP) nicht stimmt. Ein Bündel, in dem etwas scheitert, zählt nicht extra.
function rote(tap, tests) {
  const z = tap.split(/\r?\n/), aus = [];
  for (let i = 0; i < z.length; i++) {
    const m = /^\s*not ok \d+ - (.*)$/.exec(z[i]); if (!m || !/^\s*---$/.test(z[i + 1] || '')) continue;
    const ende = z.indexOf(z[i + 1].replace('---', '...'), i + 2), block = z.slice(i + 2, ende === -1 ? i + 60 : ende);
    if (feld(block, 'failureType') === 'subtestsFailed') continue;
    // Stürzt eine ganze Datei ab, heißt die Prüfung wie die Datei.
    const ort = /([\w.-]+\.test\.js)(?::(\d+))?/.exec(feld(block, 'location')) || /([\w.-]+\.test\.js)$/.exec(m[1]) || [];
    aus.push({ datei: tests.find((t) => t.endsWith(`/${ort[1]}`)) || tests[0], zeile: Number(ort[2]) || null, name: m[1].endsWith(ort[1]) ? ort[1] : m[1].replace(/\\(?=[#\\])/g, ''), grund: kurzer(feld(block, 'error'), 500) });
  }
  return aus;
}
// Ein Feld aus dem Block unter „not ok“, auch eines über mehrere Zeilen
function feld(block, name) {
  const i = block.findIndex((s) => s.trim().startsWith(`${name}:`)); if (i === -1) return '';
  const wert = block[i].trim().slice(name.length + 1).trim(), tief = block[i].search(/\S/);
  if (!/^[|>]-?$/.test(wert)) return wert.replace(/^'(.*)'$/, '$1');
  let bis = i + 1; while (bis < block.length && (!block[bis].trim() || block[bis].search(/\S/) > tief)) bis++;
  return block.slice(i + 1, bis).map((s) => s.trim()).filter(Boolean).join('\n');
}

module.exports = { VORHER, SICHTBAR, pruefungen, notiere, seitenZu, testsZu, neue, rote, alsDatei, nenne };
