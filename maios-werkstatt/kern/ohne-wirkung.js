'use strict';

// Ein neuer Knopf, auf den kein Code hört, sieht fertig aus und tut nichts. „Bau einen Knopf ein, der alles abhakt“:
// Gemma lieferte am 30.12.2026 in zwei von drei Versuchen nur den Knopf und meldete Vollzug. Dafür braucht es kein
// zweites Modell: Nennt kein Skript seine id, Klasse oder sein data-Attribut, kann nichts passieren. Genauso ein alter
// Knopf, dessen Code gerade überschrieben wurde. Und umgekehrt: Sucht der Code ein Element, das es nicht mehr gibt,
// steht das ganze Skript.

const TAG = /<(button|input|select|textarea)\b((?:"[^"]*"|'[^']*'|[^'">])*)>\s*([^<\n]*)/gi;
const SKRIPT = /\.([cm]?[jt]s|[jt]sx|vue|svelte)$/i;
const wert = (t, n) => ((new RegExp(`(?:^|\\s)${n}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`, 'i').exec(t) || []).slice(1).find(Boolean) || '');
const esc = (t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Die Knöpfe und Felder in einem Text, die ohne Code nichts tun.
function braucheCode(text) {
  const l = [];
  for (const m of text.matchAll(TAG)) {
    const [ganz, was, a, dahinter] = m, art = wert(a, 'type').toLowerCase(), davor = text.slice(0, m.index).toLowerCase();
    if (/\son[a-z]+\s*=|\s(popovertarget|commandfor|formaction|disabled|hidden)\b/i.test(a) || /^(submit|reset|hidden)$/.test(art)) continue;
    // Im Formular schickt ein Knopf ohne Art ab, und Felder gehen mit.
    if ((was.toLowerCase() !== 'button' || !art) && davor.lastIndexOf('<form') > davor.lastIndexOf('</form')) continue;
    const gut = (n) => n && !n.includes('$'), namen = [wert(a, 'id'), ...[...a.matchAll(/\s(data-[\w-]+)/gi)].map((x) => x[1])].filter(gut), klassen = wert(a, 'class').split(/\s+/).filter(gut);
    l.push({ ganz: ganz.trim(), was: was.toLowerCase(), namen, klassen, name: namen[0] || klassen[0] || '', text: (dahinter || wert(a, 'aria-label') || wert(a, 'placeholder')).trim().slice(0, 40) });
  }
  return l;
}
// Hört dieser Code auf den Knopf?
function hoert(code, x) {
  const kommtVor = (n) => new RegExp(`(^|[^\\w-])${esc(n)}(?![\\w-])`).test(code) || (n.startsWith('data-') && new RegExp(`dataset\\.${n.slice(5).replace(/-(\w)/g, (_, y) => y.toUpperCase())}\\b`).test(code));
  // Eine Klasse zählt nur, wenn jemand nach ihr sucht. „m-knopf“ steht für das Aussehen in vielen Skripten.
  const gesucht = (k) => new RegExp(`\\.${esc(k)}(?![\\w-])|(getElementsByClassName|contains)\\(\\s*['"\`]${esc(k)}['"\`]`).test(code);
  // querySelector('button') meint alle, auch den neuen.
  return x.namen.some(kommtVor) || x.klassen.some(gesucht) || new RegExp(`(querySelector(All)?|getElementsByTagName|closest|matches)\\(\\s*['"\`][^'"\`]*\\b${x.was}\\b`).test(code);
}

// alt: Text vor dem Auftrag, null bei einer neuen Datei. vorher: der alte Stand der anderen geänderten Dateien.
// → [{ was: 'button', name: 'alle-abhaken', text: 'Alle abhaken', ging: false }], ging: vor der Änderung tat er noch etwas
async function ohneWirkung(projekt, datei, alt, neu, vorher = new Map()) {
  let seite = datei, da = alt || '', jetzt = neu;
  if (!/\.html?$/i.test(datei)) {
    if (!SKRIPT.test(datei)) return [];
    if (alt && !/<(button|input|select|textarea)\b/i.test(neu)) { // Der Code hat sich geändert: Tut die Seite noch alles, die ihn lädt?
      seite = await seiteMit(projekt, datei); if (!seite) return [];
      jetzt = projekt.leseGanz(seite).text; da = vorher.has(seite) ? vorher.get(seite) || '' : jetzt;
    }
  }
  const l = braucheCode(jetzt); if (!l.length) return [];
  const eigene = /\.html?$/i.test(seite), andere = (await projekt.liste()).filter((d) => d !== seite && SKRIPT.test(d) && projekt.rang(d) <= 4);
  const code = (text, stand) => [...text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map((m) => m[1]).concat(eigene ? [] : text, andere.map((d) => { try { return stand(d); } catch { return ''; /* zu groß */ } })).join('\n').replace(TAG, ' ');
  const heute = code(jetzt, (d) => projekt.leseGanz(d).text), tot = l.filter((x) => !hoert(heute, x)); if (!tot.length) return [];
  const alte = braucheCode(da), kennt = (x) => alte.find((y) => y.ganz === x.ganz) || alte.find((y) => (x.namen[0] ? y.namen[0] === x.namen[0] : x.text && y.text === x.text));
  let damals = null; const ging = (y) => hoert(damals === null ? (damals = code(da, (d) => (d === datei ? alt : vorher.has(d) ? vorher.get(d) : projekt.leseGanz(d).text) || '')) : damals, y);
  return tot.map((x) => ({ x, y: kennt(x) })).filter(({ y }) => !y || ging(y)).map(({ x: { was, name, text }, y }) => ({ was, name, text, ging: Boolean(y) }));
}
// Die erste Seite, die dieses Skript lädt.
const seiteMit = async (projekt, datei) => (await seitenMit(projekt, datei, 1))[0];
async function seitenMit(projekt, datei, viele = 400) {
  const name = new RegExp(`<script\\b[^>]*\\bsrc=["'][^"']*\\b${esc(datei.split('/').pop())}(["'?#])`, 'i'), l = [];
  for (const d of await projekt.liste()) { if (l.length >= viele) break; if (!/\.html?$/i.test(d) || projekt.rang(d) > 4) continue; try { if (name.test(projekt.leseGanz(d).text)) l.push(d); } catch { /* zu groß */ } }
  return l;
}

// Elemente, die es nicht mehr gibt, obwohl der Code dieser Seite sie über ihre id holt und nicht damit rechnet, dass sie fehlen.
// → [{ id: 'leeren', tag: '<button …>…', wo: 'index.html line 155' }]
function verwaist(projekt, datei, alt, neu) {
  if (!/\.(html?|vue|svelte)$/i.test(datei) || !alt) return [];
  const ids = (t) => [...t.matchAll(/<\w[^>]*?\sid\s*=\s*["']([^"'$]+)["'][^>]*>[^<\n]*/gi)].map((m) => [m[1], m[0].trim()]), da = new Set(ids(neu).map(([i]) => i)), weg = ids(alt).filter(([i]) => !da.has(i));
  if (!weg.length) return [];
  const texte = [[datei, nurSkript(neu)], ...gelesen(projekt, skripte(projekt, datei, neu))];
  return weg.map(([id, tag]) => ({ id, tag: tag.slice(0, 120), wo: holt(texte, id) })).filter((x) => x.wo);
}
const gelesen = (projekt, dateien) => dateien.flatMap((d) => { try { return [[d, projekt.leseGanz(d).text]]; } catch { return []; /* zu groß */ } });
// Wo der Code ein Element über seine id holt und nicht damit rechnet, dass es fehlt.
function holt(texte, id) {
  const suche = new RegExp(`(?:(?:const|let|var)\\s+([\\w$]+)\\s*=\\s*)?[\\w$.]*(?:getElementById\\(\\s*['"\`]${esc(id)}|querySelector\\(\\s*['"\`]#${esc(id)})['"\`]\\s*\\)(\\.)?`, 'g');
  for (const [d, t] of texte) for (const m of t.matchAll(suche)) {
    const n = m[1] && esc(m[1]), bricht = m[2] || (n && new RegExp(`(^|[^\\w$.])${n}\\.`).test(t) && !new RegExp(`!${n}\\b|\\(\\s*${n}\\s*\\)|(^|[^\\w$.])${n}\\s*(&&|\\?)`).test(t));
    if (bricht) return `${d} line ${t.slice(0, m.index).split('\n').length}`;
  }
  return null;
}

// Und der dritte Fall: Der neue Code holt ein Element, das noch niemand gebaut hat. Gemma schrieb am 30.12.2026 eine Zahl in „gesamt“,
// das gab es nicht, und beim ersten Zeichnen blieb die ganze Seite stehen. → [{ id: 'gesamt', wo: 'index.html line 147' }]
async function ohneElement(projekt, datei, alt, neu) {
  const seite = /\.(html?|vue|svelte)$/i.test(datei); if (!seite && !SKRIPT.test(datei)) return [];
  const ids = (t) => [...new Set([...(seite ? nurSkript(t) : t).matchAll(/(?:getElementById\(\s*['"`]|querySelector\(\s*['"`]#)([\w-]+)['"`]\s*\)/g)].map((m) => m[1]))], alte = ids(alt || ''), neue = ids(neu).filter((i) => !alte.includes(i)); if (!neue.length) return [];
  const seiten = seite ? [[datei, neu]] : gelesen(projekt, await seitenMit(projekt, datei)); if (!seiten.length) return [];
  const alles = [neu, ...seiten.flatMap(([d, t]) => [t, ...gelesen(projekt, skripte(projekt, d, t)).map(([, x]) => x)])].join('\n');
  // Baut der Code seine ids zusammen, lässt es sich nicht sagen.
  if (/\bid\s*=\s*\\?["'`]?[^"'`<>\s]*\$\{|\.id\s*=(?!=)\s*(?!['"`][\w-]+['"`]\s*[;,)\n])/.test(alles)) return [];
  const sonst = alles.replace(/(getElementById|querySelector(All)?|closest|matches)\([^()]*\)/g, ' ');
  return neue.filter((i) => !new RegExp(`["'\`\\s=]${esc(i)}\\\\?["'\`\\s>]`).test(sonst)).map((id) => ({ id, wo: holt([[datei, seite ? nurSkript(neu) : neu]], id) })).filter((x) => x.wo);
}

// Die eigenen Skripte, die eine Seite lädt.
const skripte = (projekt, datei, text) => [...text.matchAll(/<script\b[^>]*\bsrc=["']([^"']+)["']/gi)].map((m) => m[1]).filter((s) => !/^(https?:)?\/\//.test(s)).map((s) => { const d = s.replace(/[?#].*$/, '').replace(/^\//, ''), n = datei.includes('/') && !s.startsWith('/') ? `${datei.slice(0, datei.lastIndexOf('/'))}/${d}` : d; return projekt.gibtEs(n) ? n : null; }).filter(Boolean);

// Wo der Code dieser Seite steht. Ohne den Ort schrieb Gemma ein zweites Skript daneben, das von den Daten der Seite nichts wusste.
function skriptVon(projekt, datei, text) {
  if (!/\.html?$/i.test(datei)) return null;
  const drin = [...text.matchAll(/<script\b(?![^>]*\bsrc=)(?![^>]*\btype=["']?(?!module|text\/javascript))[^>]*>([\s\S]*?)<\/script>/gi)].sort((a, b) => b[1].length - a[1].length)[0], z = (i) => text.slice(0, i).split('\n').length;
  if (drin && drin[1].trim().length > 60) return `${datei}, lines ${z(drin.index)}-${z(drin.index + drin[0].length)}`;
  const l = skripte(projekt, datei, text);
  return l.length && l.length < 4 ? l.join(' or ') : null;
}

// Code ohne Kommentare, Zeichenketten und Suchmuster, Zeile für Zeile gleich lang. In `Vorlagen ${so}` bleibt nur, was in der Klammer steht.
function nurCode(t) {
  let aus = '', letztes = ''; const tiefe = []; // je offener Vorlage: wie viele { darin offen sind
  const leer = (bis) => { aus += t.slice(aus.length, bis).replace(/[^\n]/g, ' '); };
  const vorlage = (ab) => { let j = ab; while (j < t.length && t[j] !== '`' && !(t[j] === '$' && t[j + 1] === '{')) j += t[j] === '\\' ? 2 : 1; if (t[j] === '$') { leer(j + 2); tiefe.push(0); } else leer(Math.min(t.length, j + 1)); };
  while (aus.length < t.length) {
    const i = aus.length, z = t[i];
    if (z === '/' && t[i + 1] === '/') { const e = t.indexOf('\n', i); leer(e === -1 ? t.length : e); }
    else if (z === '/' && t[i + 1] === '*') { const e = t.indexOf('*/', i + 2); leer(e === -1 ? t.length : e + 2); }
    else if (z === '"' || z === "'" || (z === '/' && /[(,=:[!&|?{};\n]|^$/.test(letztes))) { let j = i + 1; while (j < t.length && t[j] !== z && t[j] !== '\n') j += t[j] === '\\' ? 2 : 1; if (t[j] === z) j++; if (z === '/') while (/[a-z]/.test(t[j] || '')) j++; leer(Math.min(t.length, j)); letztes = '"'; }
    else if (z === '`') vorlage(i + 1);
    else if (z === '}' && tiefe.length && !tiefe[tiefe.length - 1]) { tiefe.pop(); vorlage(i + 1); }
    else { if (tiefe.length && z === '{') tiefe[tiefe.length - 1]++; else if (tiefe.length && z === '}') tiefe[tiefe.length - 1]--; if (!/[ \t\r]/.test(z)) letztes = z; aus += z; }
  }
  return aus;
}
// Namen, die der Code noch benutzt, deren Zeile aber gerade verschwunden ist: Gemma ersetzte „const li = …“ durch etwas anderes. So eine Seite
// lädt und bricht erst, wenn jemand etwas einträgt. → [{ name: 'li', zeile: 120, weg: "const li = document.createElement('li');" }]
const GIBT_ES = /^(alert|confirm|prompt|name|status|event|location|history|open|close|print|find|stop|focus|blur|top|self|parent|screen|origin|length|scroll|fetch|navigator|document|window|console|performance|crypto|URL|Image|Option|Event|Map|Set|Date|JSON|Math)$/; // hat der Browser auch ohne eigene Zeile
async function vermisst(projekt, datei, alt, neu) {
  const seite = /\.html?$/i.test(datei); if (!alt || !(seite || /\.([cm]?js|jsx|tsx?)$/i.test(datei))) return [];
  const teil = (t) => nurCode(seite ? nurSkript(t) : t), a = teil(alt), n = teil(neu), l = [];
  const da = (code, x) => new RegExp(`\\b(const|let|var|function\\s*\\*?|class|import)\\b[^;=()]*?(^|[^\\w$.])${x}(?![\\w$])|(^|[^\\w$.])${x}\\s*=>|(?<!\\b(?:if|while|for|switch)\\s*)\\([^()]*(^|[^\\w$.])${x}(?![\\w$])[^()]*\\)\\s*(=>|\\{)|,\\s*${x}\\s*=[^=]`, 'm').test(code);
  for (const m of a.matchAll(/\b(?:const|let|var|function\s*\*?|class)\s+([\w$]+)/g)) {
    const x = esc(m[1]), benutzt = new RegExp(`(^|[^\\w$.])${x}(?![\\w$]|\\s*:(?!:))`, 'm').exec(n);
    if (!benutzt || GIBT_ES.test(m[1]) || da(n, x) || l.some((y) => y.name === m[1])) continue;
    l.push({ name: m[1], zeile: n.slice(0, benutzt.index + benutzt[1].length).split('\n').length, weg: alt.split('\n')[a.slice(0, m.index).split('\n').length - 1].trim().slice(0, 140) });
  }
  if (!l.length) return l;
  // Umgezogen in eine andere Datei des Projekts?
  const andere = []; for (const d of await projekt.liste()) if (d !== datei && SKRIPT.test(d) && projekt.rang(d) <= 4) try { andere.push(nurCode(projekt.leseGanz(d).text)); } catch { /* zu groß */ }
  return l.filter((y) => !andere.some((c) => da(c, esc(y.name))));
}
// Eine Seite, in der nur der Code übrig ist, an seinen Zeilen.
const nurSkript = (t) => { let drin = false, ab = 0, aus = ''; const leer = (x) => x.replace(/[^\n]/g, ' '); for (const m of t.matchAll(/<script\b[^>]*>|<\/script>/gi)) { const zu = m[0][1] === '/'; if (zu !== drin) continue; aus += drin ? t.slice(ab, m.index) : leer(t.slice(ab, m.index)); aus += leer(m[0]); ab = m.index + m[0].length; drin = !zu; } return aus + (drin ? t.slice(ab) : leer(t.slice(ab))); };

// Programmcode, der nicht im Skript steht, sondern in der Seite: Besucher lesen ihn als Text. → { von, bis } oder null
function codeAlsText(datei, alt, neu) {
  if (!/\.html?$/i.test(datei)) return null;
  const war = new Set(String(alt || '').split('\n').map((x) => x.trim())), l = []; let drin = '';
  neu.split('\n').forEach((x, i) => {
    if (!drin && !x.includes('<') && !war.has(x.trim()) && /^\s*((document|window)\.\w|(const|let|var)\s+[\w$]+\s*=|function\s+\w+\s*\()|=>\s*\{\s*$|\.addEventListener\(/.test(x)) l.push(i + 1);
    for (const m of x.matchAll(/<(\/?)(script|style|pre|code|textarea|template)\b/gi)) if (!drin && !m[1]) drin = m[2].toLowerCase(); else if (m[1] && m[2].toLowerCase() === drin) drin = ''; // im Skript steht manchmal „</textarea>“
  });
  return l.length ? { von: l[0], bis: l[l.length - 1] } : null;
}

const nenne = (x) => `${x.text ? `"${x.text}"` : x.name || `<${x.was}>`}`;

module.exports = { ohneWirkung, verwaist, ohneElement, vermisst, codeAlsText, skriptVon, nenne, nurCode, nurSkript };
