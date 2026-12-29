'use strict';

// Die Schnittstelle, die fast alle anderen sprechen: Groq, OpenRouter, Z.ai,
// Cloudflare, FreeLLMAPI, Ollama, LM Studio und unser eigenes llama-server.
// Kleine Abweichungen stehen in "eigen" (siehe katalog.js).

const { AnbieterFehler, stroeme, fehlerAus } = require('./gemeinsam');
const { rette } = require('./rettung');

function nachrichtenFuer(system, nachrichten, { bilder: kannBilder = false } = {}) {
  const aus = system ? [{ role: 'system', content: system }] : [];
  const bildTeil = (b) => ({ type: 'image_url', image_url: { url: `data:${b.mime};base64,${b.daten}` } });
  for (const n of nachrichten) {
    if (n.rolle === 'nutzer') {
      const b = kannBilder ? (n.bilder || []) : [];
      aus.push({ role: 'user', content: b.length ? [{ type: 'text', text: n.text || '' }, ...b.map(bildTeil)] : n.text || '' });
    } else if (n.rolle === 'modell') {
      const m = { role: 'assistant', content: n.text || '' };
      if (n.aufrufe && n.aufrufe.length) m.tool_calls = n.aufrufe.map((a) => ({ id: a.id, type: 'function', function: { name: a.name, arguments: JSON.stringify(a.args || {}) } }));
      if (!m.content && !m.tool_calls) m.content = '…';
      aus.push(m);
    } else if (n.rolle === 'werkzeug') {
      const bilder = [];
      for (const e of n.ergebnisse) { aus.push({ role: 'tool', tool_call_id: e.id, content: `${e.text || '(empty)'}${e.bild && !kannBilder ? ' You cannot see pictures, so do not claim that you checked the look.' : ''}` }); if (e.bild) bilder.push(e.bild); }
      if (bilder.length && kannBilder) aus.push({ role: 'user', content: [{ type: 'text', text: 'Screenshot from look_at_page:' }, ...bilder.map(bildTeil)] });
    }
  }
  return aus;
}

function argumente(t) {
  if (t && typeof t === 'object') return t;
  const s = String(t || '').trim();
  if (!s) return {};
  try { return JSON.parse(s); } catch { /* weiter */ }
  const g = rette.json(s);
  return g && typeof g === 'object' ? g : { _kaputt: s.slice(0, 400) };
}

// Wie lang old_text in einem halb angekommenen Aufruf schon ist.
const altLaenge = (roh) => { const m = /"old_text"\s*:\s*"((?:[^"\\]|\\.)*)/s.exec(roh); return m ? m[1].length : 0; };

async function* sende({ basis, modell, schluessel, system, nachrichten, werkzeuge, maxTokens, temperatur, denken, signal, holer, ersteMs, pauseMs, eigen = {}, bilder, aufrufMax = 0 }) {
  const rumpf = {
    model: modell, stream: true, messages: nachrichtenFuer(system, nachrichten, { bilder }),
    ...(maxTokens ? { [eigen.maxName || 'max_tokens']: maxTokens } : {}),
    ...(temperatur != null ? { temperature: temperatur } : {}),
    ...(eigen.ohneVerbrauch ? {} : { stream_options: { include_usage: true } }),
    ...(eigen.rumpf || {}), ...(eigen.denken ? eigen.denken(denken, modell) : {})
  };
  if (werkzeuge && werkzeuge.length) {
    rumpf.tools = werkzeuge.map((w) => ({ type: 'function', function: { name: w.name, description: w.description, parameters: w.parameters } }));
    rumpf.tool_choice = 'auto';
  }
  const rufe = new Map(); let ende = null, verbrauch = null, kopf = null, text = '', zeiten = null, echt = null, denkt = '';
  const filter = denkFilter();
  for await (const s of stroeme({ url: `${basis}/chat/completions`, kopf: { ...(schluessel ? { authorization: `Bearer ${schluessel}` } : {}), ...(eigen.kopf || {}) }, rumpf, signal, holer, ersteMs, pauseMs })) {
    if (s.kopf) { kopf = s.kopf; continue; }
    const d = s.daten;
    if (d.error) { const f = fehlerAus(Number(d.error.code) || 500, JSON.stringify(d), null); throw f; }
    if (d.usage) verbrauch = { ein: d.usage.prompt_tokens || 0, aus: d.usage.completion_tokens || 0 };
    if (d.x_groq && d.x_groq.usage) verbrauch = { ein: d.x_groq.usage.prompt_tokens || 0, aus: d.x_groq.usage.completion_tokens || 0 };
    if (d.timings) zeiten = d.timings;
    if (d.model) echt = d.model;
    // llama-server sagt, wie weit es mit dem Lesen ist. Auf dem Laptop dauert das am längsten.
    if (d.prompt_progress) yield { art: 'fortschritt', gelesen: d.prompt_progress.processed, gesamt: d.prompt_progress.total, schon: d.prompt_progress.cache || 0 };
    const w = d.choices && d.choices[0];
    if (!w) continue;
    const st = w.delta || w.message || {};
    const g = st.reasoning_content || st.reasoning || '';
    if (g) { denkt += g; yield { art: 'denken', text: String(g) }; }
    if (st.content) {
      const t = Array.isArray(st.content) ? st.content.map((c) => c.text || '').join('') : String(st.content);
      for (const [art, stueck] of filter.dazu(t)) { if (art === 'text') text += stueck; yield { art, text: stueck }; }
    }
    for (const c of st.tool_calls || []) {
      const i = c.index != null ? c.index : c.id ? `id:${c.id}` : rufe.size ? [...rufe.keys()].pop() : 0;
      if (!rufe.has(i)) rufe.set(i, { id: '', name: '', roh: '' });
      const r = rufe.get(i), f = c.function || {};
      if (c.id && !r.id) r.id = c.id;
      if (f.name && r.name !== f.name) r.name += f.name;
      if (f.arguments != null) r.roh = typeof f.arguments === 'string' ? r.roh + f.arguments : f.arguments;
      // Eine ganze Datei zu schreiben, dauert auf dem Laptop Minuten. So sieht man, dass es vorangeht.
      if (r.name === 'write_file' && r.roh.length - (r.gesagt || 0) > 200) { r.gesagt = r.roh.length; yield { art: 'entsteht', zeilen: r.roh.split('\\n').length }; }
      // Kleine Modelle schreiben manchmal minutenlang die halbe Datei in den
      // alten Text. Das trifft nie, also früh abbrechen und es ihnen sagen.
      if (aufrufMax && r.name === 'edit_file' && typeof r.roh === 'string' && r.roh.length > aufrufMax && altLaenge(r.roh) > aufrufMax * 0.5) {
        yield { art: 'aufruf', id: r.id || `ruf_${Date.now().toString(36)}`, name: r.name, args: { path: (/"path"\s*:\s*"([^"]+)"/.exec(r.roh) || [])[1] || '', _zuLang: true } };
        yield { art: 'ende', grund: 'fertig', verbrauch, kopf, zeiten, echt };
        return;
      }
    }
    if (w.finish_reason) ende = w.finish_reason;
  }
  for (const [art, stueck] of filter.rest()) { if (art === 'text') text += stueck; yield { art, text: stueck }; }
  let nr = 0; const letzter = [...rufe.values()].pop();
  for (const r of rufe.values()) {
    if (!r.name) continue;
    // Reicht der Platz nicht, hört ein Modell mitten im Aufruf auf. Was dann ankommt, ist nur ein Stück.
    yield { art: 'aufruf', id: r.id || `ruf_${Date.now().toString(36)}_${nr++}`, name: r.name, args: { ...argumente(r.roh), ...(ende === 'length' && r === letzter ? { _abgeschnitten: true } : {}) } };
  }
  // Manche Modelle schreiben den Aufruf in den Text, statt ihn aufzurufen.
  if (!rufe.size && werkzeuge && werkzeuge.length && text) {
    const g = rette.aufrufe(text, werkzeuge.map((w) => w.name));
    if (g.aufrufe.length) {
      yield { art: 'text_ersetzen', text: g.text };
      for (const a of g.aufrufe) yield { art: 'aufruf', id: `ruf_${Date.now().toString(36)}_${nr++}`, name: a.name, args: a.args, gerettet: true };
      rufe.set('gerettet', true); text = g.text;
    }
  }
  if (!text.trim() && !rufe.size) throw new AnbieterFehler('leer', ende === 'length' ? 'Das Modell hat nur nachgedacht und nichts geantwortet.' : 'Leere Antwort.', { gedacht: denkt.length });
  yield { art: 'ende', grund: ende === 'length' ? 'laenge' : 'fertig', verbrauch, kopf, zeiten, echt };
}

// Zieht <think>…</think> aus dem laufenden Text, auch wenn die Marke auf zwei
// Stücke verteilt ankommt.
function denkFilter() {
  let puffer = '', drin = false;
  const AUF = '<think>', ZU = '</think>';
  function* dazu(t) {
    puffer += t;
    for (;;) {
      const marke = drin ? ZU : AUF, i = puffer.indexOf(marke);
      if (i !== -1) {
        if (i) yield [drin ? 'denken' : 'text', puffer.slice(0, i)];
        puffer = puffer.slice(i + marke.length); drin = !drin;
        if (!drin) puffer = puffer.replace(/^\s+/, '');
        continue;
      }
      let halb = 0;
      for (let n = Math.min(marke.length - 1, puffer.length); n > 0; n--) if (marke.startsWith(puffer.slice(-n))) { halb = n; break; }
      const raus = puffer.slice(0, puffer.length - halb);
      if (raus) yield [drin ? 'denken' : 'text', raus];
      puffer = puffer.slice(puffer.length - halb);
      return;
    }
  }
  function* rest() { if (puffer) yield [drin ? 'denken' : 'text', puffer]; puffer = ''; }
  return { dazu, rest };
}

async function modelle({ basis, schluessel, holer = fetch, signal, eigen = {} }) {
  const a = await holer(`${basis}${eigen.modellPfad || '/models'}`, { headers: { ...(schluessel ? { authorization: `Bearer ${schluessel}` } : {}), ...(eigen.kopf || {}) }, signal });
  if (!a.ok) throw fehlerAus(a.status, await a.text(), a.headers);
  const d = await a.json();
  const l = Array.isArray(d) ? d : d.data || d.models || d.result || [];
  return l.map((m) => ({
    id: m.id || m.name || m.model, name: m.display_name || m.name || m.id,
    kontext: m.context_length || m.context_window || (m.top_provider && m.top_provider.context_length) || null,
    ausgabe: (m.top_provider && m.top_provider.max_completion_tokens) || m.max_completion_tokens || null,
    gratis: m.pricing ? Number(m.pricing.prompt) === 0 && Number(m.pricing.completion) === 0 : null,
    werkzeuge: Array.isArray(m.supported_parameters) ? m.supported_parameters.includes('tools') : null,
    bild: m.architecture && Array.isArray(m.architecture.input_modalities) ? m.architecture.input_modalities.includes('image') : null,
    text: m.architecture && Array.isArray(m.architecture.output_modalities) ? m.architecture.output_modalities.includes('text') : null,
    aktiv: m.active !== false, besitzer: m.owned_by || null
  })).filter((m) => m.id && m.aktiv);
}

module.exports = { sende, modelle, nachrichtenFuer, denkFilter };
