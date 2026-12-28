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
  // Rohe Umbrüche und Tabs in Zeichenketten, Kommas vor der Klammer, fehlendes Ende.
  let aus = '', inText = false; const offen = [];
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
    if (z === '{' || z === '[') offen.push(z === '{' ? '}' : ']');
    if (z === '}' || z === ']') { aus = aus.replace(/,\s*$/, ''); offen.pop(); aus += z; if (!offen.length) break; continue; }
    aus += z;
  }
  if (inText) aus += '"';
  aus = aus.replace(/,\s*$/, '') + offen.reverse().join('');
  w = v(aus);
  return w === undefined ? null : w;
}

// Den passenden JSON-Block ab einer Stelle ausschneiden (Klammern zählen).
function block(text, ab) {
  let tiefe = 0, inText = false;
  for (let i = ab; i < text.length; i++) {
    const z = text[i];
    if (inText) { if (z === '\\') i++; else if (z === '"') inText = false; continue; }
    if (z === '"') inText = true;
    else if (z === '{') tiefe++;
    else if (z === '}' && --tiefe === 0) return text.slice(ab, i + 1);
  }
  return text.slice(ab);
}

function deute(w, namen) {
  if (!w || typeof w !== 'object') return null;
  if (w.function && typeof w.function === 'object') w = w.function;
  const name = w.name || w.tool || w.tool_name || (typeof w.function === 'string' ? w.function : null) || w.action;
  if (!namen.includes(name)) return null;
  let args = w.arguments || w.parameters || w.args || w.input || w.action_input;
  if (typeof args === 'string') args = json(args);
  if (!args) { args = { ...w }; for (const k of ['name', 'tool', 'tool_name', 'function', 'action', 'type', 'id']) delete args[k]; }
  return { name, args };
}

// { aufrufe: [{name, args}], text: was außer den Aufrufen dastand }
function aufrufe(text, namen) {
  const aus = []; let rest = text;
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
    const re = /```(?:json|tool_call|tool_code)?\s*(\{[\s\S]*?)```|(?:^|\n)\s*(\{\s*"(?:name|tool|function|action)"[\s\S]*)/g;
    for (const m of text.matchAll(re)) {
      const roh = m[1] || m[2], b = block(roh, 0), a = deute(json(b), namen);
      if (a) nimm(m[1] ? m[0] : b, a);
    }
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
