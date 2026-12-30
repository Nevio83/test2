'use strict';

// Kleine Modelle halten sich nicht immer an die Form: Der Werkzeug-Aufruf
// steht als JSON im Text, in <tool_call>-Marken, oder das JSON hat einen
// Zeilenumbruch in der Zeichenkette. Statt die Antwort wegzuwerfen, wird hier
// herausgelesen, was gemeint war. Nur Aufrufe von Werkzeugen, die es gibt.

// Repariert die häufigsten Schäden und gibt den Wert zurück oder null.
function json(text) {
  let t = String(text).trim().replace(/^```(?:json|tool_call|tool_code)?\s*/i, '').replace(/```\s*$/, '').trim();
  const v = (x) => { try { return JSON.parse(x); } catch { return undefined; } };
  let w = v(t); if (w !== undefined) return w;
  const a = t.search(/[{[]/); if (a === -1) return null;
  t = t.slice(a);
  // Rohe Umbrüche und Tabs in Zeichenketten, Kommas vor der Klammer, Namen ohne Anführungszeichen, fehlendes Ende.
  let aus = '', inText = false; const offen = [], wort = /[A-Za-z_][\w-]*/y, danach = /\s*[:=]/y;
  for (let i = 0; i < t.length; i++) {
    const z = t[i];
    if (inText) {
      if (z === '\\') {
        const n = t[i + 1];
        if (n && '"\\/bfnrtu'.includes(n)) { aus += z + n; i++; } else aus += '\\\\';
        continue;
      }
      if (z === '\n') { aus += '\\n'; continue; }
      if (z === '\r') continue;
      if (z === '\t') { aus += '\\t'; continue; }
      if (z === '"') inText = false;
      aus += z; continue;
    }
    if (z === '"') { inText = true; aus += z; continue; }
    wort.lastIndex = i; const n = wort.exec(t);
    if (n) { danach.lastIndex = wort.lastIndex; const d = danach.exec(t); aus += d ? `"${n[0]}":` : n[0]; i = (d ? danach : wort).lastIndex - 1; continue; }
    if (z === '{' || z === '[') offen.push(z === '{' ? '}' : ']');
    if (z === '}' || z === ']') { aus = aus.replace(/,\s*$/, ''); offen.pop(); aus += z; if (!offen.length) break; continue; }
    aus += z;
  }
  if (inText) aus += '"';
  aus = aus.replace(/,\s*$/, '') + offen.reverse().join('');
  w = v(aus);
  return w === undefined ? null : w;
}

// Zeichenketten wie in Python: 'so' oder """so""", auch über mehrere Zeilen. → [Ende, Inhalt als JSON]
function python(t, i) {
  const drei = t.slice(i, i + 3), art = /^("{3}|'{3})$/.test(drei) ? drei : t[i]; let j = i + art.length;
  while (j < t.length && !t.startsWith(art, j)) j += t[j] === '\\' ? 2 : 1;
  return [Math.min(t.length, j + art.length), `"${t.slice(i + art.length, j).replace(/\\'/g, "'").replace(/(\\.)|"/g, (x, m) => m || '\\"')}"`];
}
const gerade = (t) => { let aus = ''; for (let i = 0; i < t.length;) { if (/["']/.test(t[i])) { const [e, s] = python(t, i); aus += s; i = e; } else aus += t[i++]; } return aus; };

// Den passenden JSON-Block ab einer Stelle ausschneiden (Klammern zählen).
function block(text, ab, auf = '{', zu = '}') {
  let tiefe = 0, inText = false;
  for (let i = ab; i < text.length; i++) {
    const z = text[i];
    if (inText) { if (z === '\\') i++; else if (z === '"') inText = false; continue; }
    if (auf === '(' && /["']/.test(z)) { i = python(text, i)[0] - 1; continue; }
    if (z === '"') inText = true;
    else if (z === auf) tiefe++;
    else if (z === zu && --tiefe === 0) return text.slice(ab, i + 1);
  }
  return text.slice(ab);
}

function deute(w, namen) {
  if (!w || typeof w !== 'object') return null;
  if (w.function && typeof w.function === 'object') w = w.function;
  const name = w.name || w.tool || w.tool_name || (typeof w.function === 'string' ? w.function : null) || w.action || w.method;
  if (!namen.includes(name)) return null;
  let args = w.arguments || w.parameters || w.args || w.input || w.action_input;
  if (typeof args === 'string') args = json(args);
  if (!args) { args = { ...w }; for (const k of ['name', 'tool', 'tool_name', 'function', 'action', 'method', 'type', 'id']) delete args[k]; }
  return { name, args };
}

// { aufrufe: [{name, args}], text: was außer den Aufrufen dastand }
function aufrufe(roh, namen) {
  const text = roh.replace(/<\|"\|>/g, '"'), aus = []; let rest = text;
  const nimm = (stueck, a) => { aus.push(a); rest = rest.replace(stueck, ''); };
  // <tool_call>{...}</tool_call>, [TOOL_CALLS] [...], <function=name>{...}</function>
  for (const m of text.matchAll(/<(tool_call|function_call|tool)>\s*([\s\S]*?)(?:<\/\1>|$)/g)) {
    const w = json(m[2]); const l = (Array.isArray(w) ? w : [w]).map((x) => deute(x, namen)).filter(Boolean);
    if (l.length) { l.forEach((a, i) => (i ? aus.push(a) : nimm(m[0], a))); continue; }
    const f = /<function=([\w-]+)>([\s\S]*?)(?:<\/function>|$)/.exec(m[2]);
    if (f && namen.includes(f[1])) nimm(m[0], { name: f[1], args: parameter(f[2]) });
  }
  if (!aus.length) {
    for (const m of text.matchAll(/<function=([\w-]+)>([\s\S]*?)(?:<\/function>|$)/g)) if (namen.includes(m[1])) nimm(m[0], { name: m[1], args: parameter(m[2]) });
  }
  if (!aus.length) {
    // Auch als Liste: [{"file": "index.html", "method": "insert_lines", "args": {…}}]
    const re = /```(?:json|tool_call|tool_code)?\s*([{[][\s\S]*?)```|(?:^|\n)\s*(\{\s*"(?:name|tool|function|action|method)"[\s\S]*)/g;
    for (const m of text.matchAll(re)) {
      const b = m[1] || block(m[2], 0), w = json(b), l = (Array.isArray(w) ? w : [w]).map((x) => deute(x, namen)).filter(Boolean);
      l.forEach((a, i) => (i ? aus.push(a) : nimm(m[1] ? m[0] : b, a)));
    }
  }
  // search{query: "Knopf"}, search(query="Knopf") oder print(search(query='Knopf')): So stand es am 30.12.2026 bei Gemma als Antwort da, und nichts geschah.
  if (!aus.length) {
    for (const m of text.matchAll(new RegExp(`(?:^|\\n)[ \\t]*(print\\()?(?:call:)?(${namen.join('|')})[ \\t]*([{(])`, 'g'))) {
      const rund = m[3] === '(', ab = m.index + m[0].length - 1, b = block(text, ab, m[3], rund ? ')' : '}'), args = json(!rund ? b : /^\(\s*\{/.test(b) ? b.slice(1) : `{${gerade(b.replace(/^\(|\)$/g, ''))}}`);
      if (args && !Array.isArray(args) && typeof args === 'object' && Object.keys(args).length) nimm(m[0].trim().slice(0, -1) + b + (m[1] && text[ab + b.length] === ')' ? ')' : ''), { name: m[2], args });
    }
    if (aus.length) rest = rest.replace(/```\w*\s*```/g, '');
  }
  return { aufrufe: aus, text: rest.trim() };
}

// <parameter=path>cart.js</parameter> oder JSON
function parameter(t) {
  const p = {};
  for (const m of t.matchAll(/<parameter=([\w-]+)>\n?([\s\S]*?)\n?<\/parameter>/g)) p[m[1]] = /^(true|false|\d+)$/.test(m[2].trim()) ? JSON.parse(m[2].trim()) : m[2];
  return Object.keys(p).length ? p : json(t) || {};
}

module.exports = { rette: { json, aufrufe } };
