'use strict';

// Google AI Studio über die eigene Schnittstelle (nicht die nachgebaute von
// OpenAI): nur hier kommen die Denk-Signaturen mit, ohne die neuere Modelle
// nach einem Werkzeug-Aufruf nicht weitermachen.

const { AnbieterFehler, stroeme } = require('./gemeinsam');

// Für Aufrufe, die ein anderes Modell gemacht hat. Von Google so vorgesehen.
const FREMDE_SIGNATUR = 'skip_thought_signature_validator';

function inhalte(nachrichten) {
  const aus = [];
  const dazu = (role, parts) => {
    if (!parts.length) return;
    const l = aus[aus.length - 1];
    if (l && l.role === role) l.parts.push(...parts); else aus.push({ role, parts });
  };
  for (const n of nachrichten) {
    if (n.rolle === 'nutzer') {
      dazu('user', [...(n.bilder || []).map((b) => ({ inlineData: { mimeType: b.mime, data: b.daten } })), ...(n.text ? [{ text: n.text }] : [])]);
    } else if (n.rolle === 'modell') {
      if (n.roh && n.roh.art === 'gemini') { dazu('model', n.roh.teile.map((t) => ({ ...t }))); continue; }
      const p = n.text ? [{ text: n.text }] : [];
      (n.aufrufe || []).forEach((a, i) => p.push({ functionCall: { id: a.id, name: a.name, args: a.args || {} }, ...(i === 0 ? { thoughtSignature: FREMDE_SIGNATUR } : {}) }));
      dazu('model', p);
    } else if (n.rolle === 'werkzeug') {
      const p = [], bilder = [];
      for (const e of n.ergebnisse) {
        p.push({ functionResponse: { id: e.id, name: e.name, response: { result: e.text } } });
        if (e.bild) bilder.push({ inlineData: { mimeType: e.bild.mime, data: e.bild.daten } });
      }
      dazu('user', [...p, ...bilder]);
    }
  }
  return aus;
}

function denkart(modell, denken) {
  if (/^gemma/.test(modell)) return null;
  if (/^gemini-2\.5/.test(modell)) return { thinkingConfig: { thinkingBudget: denken === 'viel' ? 8192 : denken === 'wenig' ? 512 : 2048, includeThoughts: true } };
  const stufe = { wenig: 'low', mittel: 'medium', viel: 'high' }[denken] || 'medium';
  return { thinkingConfig: { thinkingLevel: stufe, includeThoughts: true } };
}

async function* sende({ basis, modell, schluessel, system, nachrichten, werkzeuge, maxTokens, temperatur, denken, signal, holer, ersteMs, pauseMs }) {
  const url = `${basis}/models/${encodeURIComponent(modell)}:streamGenerateContent?alt=sse`;
  const rumpf = {
    ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
    contents: inhalte(nachrichten),
    generationConfig: { maxOutputTokens: maxTokens || 16384, ...(temperatur != null && !/^gemini-[3-9]/.test(modell) ? { temperature: temperatur } : {}), ...(denkart(modell, denken) || {}) }
  };
  // „parameters“ kennt nur einen Teil von JSON-Schema und lehnt die Werkzeuge aus dem Chat von VS Code ab ($comment, enumDescriptions).
  if (werkzeuge && werkzeuge.length) rumpf.tools = [{ functionDeclarations: werkzeuge.map((w) => ({ name: w.name, description: w.description, parametersJsonSchema: w.parameters })) }];
  const teile = []; let ende = null, verbrauch = null, etwas = false, nr = 0;
  for await (const s of stroeme({ url, kopf: { 'x-goog-api-key': schluessel }, rumpf, signal, holer, ersteMs, pauseMs })) {
    if (!s.daten) continue;
    const d = s.daten;
    if (d.error) throw new AnbieterFehler(d.error.code === 503 ? 'ueberlastet' : 'anfrage', d.error.message || 'Fehler');
    if (d.usageMetadata) verbrauch = { ein: d.usageMetadata.promptTokenCount || 0, aus: (d.usageMetadata.candidatesTokenCount || 0) + (d.usageMetadata.thoughtsTokenCount || 0) };
    if (d.promptFeedback && d.promptFeedback.blockReason) throw new AnbieterFehler('abgelehnt', `Google hat die Anfrage abgelehnt (${d.promptFeedback.blockReason}).`);
    const k = d.candidates && d.candidates[0];
    if (!k) continue;
    for (const p of (k.content && k.content.parts) || []) {
      if (p.thought) { if (p.text) yield { art: 'denken', text: p.text }; if (p.thoughtSignature) merke(teile, p); continue; }
      merke(teile, p);
      if (p.functionCall) {
        etwas = true;
        yield { art: 'aufruf', id: p.functionCall.id || `ruf_${Date.now().toString(36)}_${nr++}`, name: p.functionCall.name, args: p.functionCall.args || {} };
      } else if (p.text) { etwas = true; yield { art: 'text', text: p.text }; }
    }
    if (k.finishReason) ende = k.finishReason;
  }
  if (/MALFORMED|UNEXPECTED_TOOL|MISSING_THOUGHT|OTHER/.test(ende || '') && !etwas) throw new AnbieterFehler('leer', `Unbrauchbare Antwort (${ende}).`);
  if (/SAFETY|PROHIBITED|BLOCKLIST|SPII|RECITATION/.test(ende || '') && !etwas) throw new AnbieterFehler('abgelehnt', `Google hat die Antwort zurückgehalten (${ende}).`);
  yield { art: 'ende', grund: ende === 'MAX_TOKENS' ? 'laenge' : 'fertig', verbrauch, roh: { art: 'gemini', teile } };
}

// Aufeinanderfolgende Textstücke zusammenfassen, Signaturen behalten.
function merke(teile, p) {
  const l = teile[teile.length - 1];
  if (p.text != null && !p.functionCall && l && l.text != null && !l.functionCall && !l.thoughtSignature && Boolean(l.thought) === Boolean(p.thought)) {
    l.text += p.text; if (p.thoughtSignature) l.thoughtSignature = p.thoughtSignature;
    return;
  }
  teile.push({ ...p });
}

async function modelle({ basis, schluessel, holer = fetch, signal }) {
  const a = await holer(`${basis}/models?pageSize=200`, { headers: { 'x-goog-api-key': schluessel }, signal });
  if (!a.ok) { const { fehlerAus } = require('./gemeinsam'); throw fehlerAus(a.status, await a.text(), a.headers); }
  const d = await a.json();
  return (d.models || []).filter((m) => (m.supportedGenerationMethods || []).includes('generateContent'))
    .map((m) => ({ id: m.name.replace(/^models\//, ''), name: m.displayName, kontext: m.inputTokenLimit, ausgabe: m.outputTokenLimit }));
}

module.exports = { sende, modelle, inhalte };
