'use strict';

// Sofortprüfung nach jeder Änderung: Lässt sich die Datei noch lesen?
// Fängt die Fehler ab, die im Shop lautlos wirken: eine fehlende } im CSS
// schaltet alle Regeln danach ab, ein </div> zu viel verschiebt die halbe
// Seite, ein Tippfehler im Skript legt es ganz still. Gemeldet wird nur, was
// durch die Änderung NEU kaputt ist. Alte Fehler einer Datei gehen niemanden
// an, der gerade etwas anderes ändert.

const vm = require('vm');
const fs = require('fs');
const os = require('os');
const pfad = require('path');
const { execFile } = require('child_process');

const zeileAn = (text, stelle) => text.slice(0, Math.max(0, stelle)).split('\n').length;

function endung(p) { return (String(p).match(/\.([a-z0-9]+)$/i) || ['', ''])[1].toLowerCase(); }

// ── JavaScript ───────────────────────────────────────────────────────────
const MODUL = /^\s*(import\s*[\w{*"']|export\s+(default|const|let|var|function|class|async|\{|\*))/m;

function pruefeSkript(code, zeileVersatz = 0) {
  const text = code.replace(/^#!/, '//');
  try {
    // Eingehüllt wie Node es selbst tut, damit "return" auf oberster Ebene gilt.
    new vm.Script(`(function(exports,require,module,__filename,__dirname){${text}\n})`, { filename: 'datei.js' });
    return [];
  } catch (e) {
    let f = e;
    // Ohne Hülle ist die Meldung genauer ("Unexpected end of input" statt "Unexpected token ')'").
    try { new vm.Script(text, { filename: 'datei.js' }); } catch (g) { if (!/Illegal return/.test(g.message)) f = g; }
    const m = /datei\.js:(\d+)/.exec(f.stack || '');
    const t = /Unexpected end of input/.test(f.message) ? `${f.message} (es fehlt eine schließende Klammer)` : f.message;
    return [{ zeile: (m ? Number(m[1]) : 1) + zeileVersatz, text: `JavaScript: ${t}` }];
  }
}

// Module kann vm ohne Schalter nicht prüfen, das macht ein kurzer Node-Lauf.
function pruefeModul(code, zeileVersatz = 0) {
  return new Promise((fertig) => {
    const ordner = fs.mkdtempSync(pfad.join(os.tmpdir(), 'werkstatt-'));
    const datei = pfad.join(ordner, 'datei.mjs');
    fs.writeFileSync(datei, code);
    execFile(process.execPath, ['--check', datei], {
      env: { ...process.env, ELECTRON_RUN_AS_NODE: '1', NODE_OPTIONS: '' }, timeout: 15000, windowsHide: true
    }, (e, _aus, fehler) => {
      fs.rm(ordner, { recursive: true, force: true }, () => {});
      if (!e) return fertig([]);
      const z = /datei\.mjs:(\d+)/.exec(fehler || ''), t = /(SyntaxError: .+)/.exec(fehler || '');
      if (!t) return fertig([]); // Prüfung selbst ging nicht: lieber nichts behaupten
      fertig([{ zeile: (z ? Number(z[1]) : 1) + zeileVersatz, text: `JavaScript: ${t[1].replace('SyntaxError: ', '')}` }]);
    });
  });
}

// ── JSON ─────────────────────────────────────────────────────────────────
function pruefeJson(text, zeileVersatz = 0) {
  try { JSON.parse(text.replace(/^\uFEFF/, '')); return []; } catch (e) {
    const p = /position (\d+)/.exec(e.message), z = /line (\d+)/.exec(e.message);
    const zeile = z ? Number(z[1]) : p ? zeileAn(text, Number(p[1])) : 1;
    return [{ zeile: zeile + zeileVersatz, text: `JSON: ${e.message.split('\n')[0]}` }];
  }
}

function pruefeProduktliste(text) {
  let liste;
  try { liste = JSON.parse(text.replace(/^\uFEFF/, '')); } catch { return []; }
  if (!Array.isArray(liste)) return [{ zeile: 1, text: 'products.json: muss eine Liste sein' }];
  const aus = [], ids = new Set(), slugs = new Set();
  for (const p of liste) {
    const wer = `Produkt ${p && p.id}`;
    if (!p || !Number.isInteger(p.id)) { aus.push({ zeile: 1, text: `${wer}: id fehlt oder ist keine Zahl` }); continue; }
    if (ids.has(p.id)) aus.push({ zeile: 1, text: `${wer}: diese id gibt es doppelt` });
    ids.add(p.id);
    if (!p.name) aus.push({ zeile: 1, text: `${wer}: name fehlt` });
    if (!(Number(p.price) > 0)) aus.push({ zeile: 1, text: `${wer}: price fehlt oder ist nicht größer als 0` });
    if (!p.slug) aus.push({ zeile: 1, text: `${wer}: slug fehlt` });
    else if (slugs.has(p.slug)) aus.push({ zeile: 1, text: `${wer}: den slug „${p.slug}“ gibt es doppelt` });
    slugs.add(p.slug);
  }
  return aus;
}

// ── CSS ──────────────────────────────────────────────────────────────────
function pruefeCss(text, zeileVersatz = 0) {
  const offen = []; const aus = [];
  let zeile = 1;
  for (let i = 0; i < text.length; i++) {
    const z = text[i];
    if (z === '\n') { zeile++; continue; }
    if (z === '/' && text[i + 1] === '*') {
      const e = text.indexOf('*/', i + 2);
      if (e === -1) { aus.push({ zeile: zeile + zeileVersatz, text: 'CSS: Kommentar /* ohne */' }); return aus; }
      zeile += text.slice(i, e).split('\n').length - 1; i = e + 1; continue;
    }
    if (z === '"' || z === "'") {
      let j = i + 1;
      while (j < text.length && text[j] !== z && text[j] !== '\n') { if (text[j] === '\\') { if (text[j + 1] === '\n') zeile++; j++; } j++; }
      if (text[j] !== z) { aus.push({ zeile: zeile + zeileVersatz, text: `CSS: Anführungszeichen ${z} ohne Ende` }); i = j - 1; } else i = j;
      continue;
    }
    if (z === 'u' && /^url\(\s*[^"'\s)]/.test(text.slice(i, i + 12))) { const e = text.indexOf(')', i); if (e !== -1) i = e; continue; }
    if (z === '{') offen.push(zeile);
    else if (z === '}') { if (offen.length) offen.pop(); else aus.push({ zeile: zeile + zeileVersatz, text: 'CSS: } ohne passende {' }); }
  }
  for (const z of offen) aus.push({ zeile: z + zeileVersatz, text: 'CSS: { ohne passende }' });
  return aus;
}

// ── HTML ─────────────────────────────────────────────────────────────────
const LEER = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr']);
const DARF_OFFEN = new Set(['html', 'head', 'body', 'p', 'li', 'dt', 'dd', 'option', 'optgroup', 'thead', 'tbody', 'tfoot', 'tr', 'td', 'th', 'colgroup', 'rt', 'rp']);
const SVGLEER = new Set(['path', 'circle', 'rect', 'line', 'polyline', 'polygon', 'ellipse', 'use', 'stop', 'image']);

async function pruefeHtml(text) {
  const aus = []; const stapel = []; const teile = [];
  const re = /<!--[\s\S]*?(?:-->|$)|<!doctype[^>]*>|<(\/?)([a-zA-Z][\w:-]*)((?:"[^"]*"|'[^']*'|[^"'>])*)>/gi;
  let m;
  while ((m = re.exec(text))) {
    if (!m[2]) continue;
    const name = m[2].toLowerCase(), zu = m[1] === '/', selbst = /\/\s*$/.test(m[3]);
    if (!zu && (name === 'script' || name === 'style' || name === 'textarea' || name === 'title')) {
      const e = new RegExp(`</${name}\\s*>`, 'gi'); e.lastIndex = re.lastIndex;
      const ende = e.exec(text);
      if (!ende) { aus.push({ zeile: zeileAn(text, m.index), text: `HTML: <${name}> ohne </${name}>` }); break; }
      const inhalt = text.slice(re.lastIndex, ende.index);
      if (name === 'script' || name === 'style') teile.push({ name, attr: m[3], inhalt, versatz: zeileAn(text, re.lastIndex) - 1 });
      re.lastIndex = ende.index + ende[0].length;
      continue;
    }
    if (!zu) {
      if (LEER.has(name) || selbst || SVGLEER.has(name)) { if (SVGLEER.has(name) && !selbst) stapel.push([name, m.index]); continue; }
      stapel.push([name, m.index]);
      continue;
    }
    if (LEER.has(name)) continue;
    let i = stapel.length - 1;
    while (i >= 0 && stapel[i][0] !== name && (DARF_OFFEN.has(stapel[i][0]) || SVGLEER.has(stapel[i][0]))) i--;
    if (i >= 0 && stapel[i][0] === name) { stapel.length = i; continue; }
    // Nichts Passendes direkt darüber: entweder zu viel oder falsch verschachtelt.
    const tief = stapel.map((s) => s[0]).lastIndexOf(name);
    if (tief === -1) aus.push({ zeile: zeileAn(text, m.index), text: `HTML: </${name}> zu viel, es ist kein <${name}> offen` });
    else {
      const [wer, wo] = stapel[stapel.length - 1];
      aus.push({ zeile: zeileAn(text, wo), text: `HTML: <${wer}> ist nicht geschlossen` });
      stapel.length = tief;
    }
  }
  for (const [name, wo] of stapel) {
    if (!DARF_OFFEN.has(name) && !SVGLEER.has(name)) aus.push({ zeile: zeileAn(text, wo), text: `HTML: <${name}> ist nicht geschlossen` });
  }
  for (const t of teile) {
    if (t.name === 'style') { aus.push(...pruefeCss(t.inhalt, t.versatz)); continue; }
    if (/\ssrc\s*=/i.test(t.attr) || !t.inhalt.trim()) continue;
    const typ = (/\stype\s*=\s*["']?([^"'\s>]+)/i.exec(t.attr) || ['', ''])[1].toLowerCase();
    if (/json|importmap|speculationrules/.test(typ)) aus.push(...pruefeJson(t.inhalt, t.versatz));
    else if (typ === 'module') aus.push(...await pruefeModul(t.inhalt, t.versatz));
    else if (!typ || /javascript|ecmascript/.test(typ)) aus.push(...pruefeSkript(t.inhalt, t.versatz));
  }
  return aus;
}

// ── Alles zusammen ───────────────────────────────────────────────────────
async function pruefe(datei, inhalt) {
  const text = String(inhalt).replace(/\r\n?/g, '\n');
  const e = endung(datei);
  if (e === 'json') {
    const f = pruefeJson(text);
    return f.length || !/(^|\/)products\.json$/.test(datei.replace(/\\/g, '/')) ? f : pruefeProduktliste(text);
  }
  if (e === 'mjs') return pruefeModul(text);
  if (e === 'js' || e === 'cjs') return e === 'js' && MODUL.test(text) ? pruefeModul(text) : pruefeSkript(text);
  if (e === 'css') return pruefeCss(text);
  if (e === 'html' || e === 'htm') return pruefeHtml(text);
  return null; // Für diese Art gibt es keine Prüfung.
}

// Nur das, was vorher noch nicht da war. null = nicht prüfbar.
async function neueFehler(datei, vorher, nachher) {
  const jetzt = await pruefe(datei, nachher);
  if (!jetzt || !jetzt.length) return jetzt;
  if (vorher == null) return jetzt;
  const alt = (await pruefe(datei, vorher) || []).map((f) => f.text);
  return jetzt.filter((f) => { const i = alt.indexOf(f.text); if (i === -1) return true; alt.splice(i, 1); return false; });
}

module.exports = { pruefe, neueFehler, pruefeCss, pruefeHtml, pruefeSkript, pruefeJson };
