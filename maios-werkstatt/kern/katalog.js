'use strict';

// Welche Anbieter es gibt und wie gut ihre Modelle wofür taugen.
//
// Die Listen der Anbieter ändern sich alle paar Wochen, darum fragt die
// Werkstatt sie ab (anbieter/*.js, modelle()) und legt die Punkte hier nur als
// Muster darüber. Ein Modell, das kein Muster trifft, bekommt vorsichtige
// Werte und rutscht nach hinten, statt zu fehlen.
//
// code/text/tempo: 0 bis 100. Stand 28.12.2026, gemessen und nachgelesen,
// siehe README „Modelle“. Tempo heißt: wie schnell die ersten Wörter kommen,
// auch zu Stoßzeiten. Im Betrieb zählt zusätzlich, was gerade antwortet.

const ANBIETER = [
  {
    id: 'google', name: 'Google AI Studio', art: 'gemini', ort: 'cloud', basis: 'https://generativelanguage.googleapis.com/v1beta',
    kurz: 'Die stärksten Gratis-Modelle. Damit anfangen.', seite: 'https://aistudio.google.com/apikey', muster: /^(AIza[\w-]{30,}|AQ\.[\w-]{30,})$/,
    schritte: ['Mit dem Google-Konto anmelden', '„API-Schlüssel erstellen“ drücken', 'Schlüssel kopieren und hier einfügen'],
    daten: 'Für Nutzer in der EU trainiert Google laut Bedingungen nicht mit den Eingaben.', tag: 'pazifik'
  },
  {
    id: 'groq', name: 'Groq', art: 'openai', ort: 'cloud', basis: 'https://api.groq.com/openai/v1',
    kurz: 'Sehr schnell, aber kleine Portionen. Gut für Texte und kurze Fragen.', seite: 'https://console.groq.com/keys', muster: /^gsk_\w{20,}$/,
    schritte: ['Kostenlos anmelden', '„Create API Key“ drücken', 'Schlüssel kopieren und hier einfügen'],
    daten: 'Trainiert laut Anbieter nicht mit den Eingaben.', grenzen: { rpm: 10, rpd: 100, tpm: 8000, tpd: 200000 }, tag: 'rollend',
    eigen: { maxName: 'max_completion_tokens', denken: (d, m) => (/gpt-oss/.test(m) ? { reasoning_effort: d === 'viel' ? 'high' : d === 'wenig' ? 'low' : 'medium' } : {}) }
  },
  {
    id: 'openrouter', name: 'OpenRouter', art: 'openai', ort: 'cloud', basis: 'https://openrouter.ai/api/v1',
    kurz: 'Viele große Modelle, zusammen 50 Fragen am Tag.', seite: 'https://openrouter.ai/keys', muster: /^sk-or-v1-\w{20,}$/,
    schritte: ['Kostenlos anmelden', '„Create Key“ drücken, kein Guthaben nötig', 'Schlüssel kopieren und hier einfügen'],
    daten: 'Gratis-Modelle dürfen mitlesen und lernen. Nichts Vertrauliches.', liestMit: true, grenzen: { rpm: 20, rpd: 50 }, gemeinsam: true, tag: 'utc', nurGratis: true
  },
  {
    id: 'zai', name: 'Z.ai (GLM)', art: 'openai', ort: 'cloud', basis: 'https://api.z.ai/api/paas/v4',
    kurz: 'GLM Flash ohne festes Tageslimit, eine Anfrage nach der anderen.', seite: 'https://z.ai/manage-apikey/apikey-list', muster: /^[0-9a-f]{16,}\.\w{8,}$|^\w{24,}$/,
    schritte: ['Kostenlos anmelden', '„Create a new API key“ drücken', 'Schlüssel kopieren und hier einfügen'],
    daten: 'Anbieter aus China. Nichts Vertrauliches.', liestMit: true, grenzen: { rpm: 30 }, einzeln: true, tag: 'utc',
    modelle: ['glm-4.7-flash', 'glm-4.6v-flash', 'glm-4.5-flash'], eigen: { denken: (d) => ({ thinking: { type: d === 'wenig' ? 'disabled' : 'enabled' } }) }
  },
  {
    id: 'cloudflare', name: 'Cloudflare', art: 'openai', ort: 'cloud', basis: 'https://api.cloudflare.com/client/v4/accounts/{konto}/ai/v1',
    kurz: 'Reserve mit kleinem Tagesguthaben. Braucht Konto-Nummer und Schlüssel.', seite: 'https://dash.cloudflare.com/?to=/:account/ai/workers-ai', muster: /^[\w-]{30,}$/, konto: true,
    schritte: ['Kostenlos anmelden, Workers AI öffnen', '„Use REST API“: Konto-Nummer kopieren und Token erstellen', 'Beides hier einfügen'],
    daten: 'Trainiert laut Anbieter nicht mit den Eingaben.', tag: 'utc', gemeinsam: true,
    modelle: ['@cf/openai/gpt-oss-120b', '@cf/qwen/qwen3.8-27b', '@cf/zai-org/glm-4.7-flash', '@cf/google/gemma-4-26b-a4b-it', '@cf/openai/gpt-oss-20b']
  },
  {
    id: 'freellmapi', name: 'FreeLLMAPI', art: 'openai', ort: 'cloud', basis: 'http://127.0.0.1:31415/v1', dienst: true,
    kurz: 'Läuft FreeLLMAPI auf diesem PC, nimmt die Werkstatt dessen Schlüssel mit.', seite: 'http://127.0.0.1:31415', muster: /^freellmapi-\w{8,}$|^\S{12,}$/,
    daten: 'Reicht an die dort eingetragenen Anbieter weiter.', liestMit: true, tag: 'utc', modelle: ['auto:smart', 'auto', 'auto:fast'], kontext: 131072 // sucht selbst ein Modell, in das die Anfrage passt
  },
  { id: 'laptop', name: 'Auf diesem Laptop', art: 'openai', ort: 'laptop', eingebaut: true, kurz: 'Läuft ohne Internet, nichts verlässt den Rechner.', daten: 'Bleibt vollständig auf dem Rechner.' },
  { id: 'ollama', name: 'Ollama', art: 'openai', ort: 'laptop', basis: 'http://127.0.0.1:11434/v1', dienst: true, kurz: 'Modelle, die in Ollama liegen.', daten: 'Bleibt auf dem Rechner.' },
  { id: 'lmstudio', name: 'LM Studio', art: 'openai', ort: 'laptop', basis: 'http://127.0.0.1:1234/v1', dienst: true, kurz: 'Modelle, die in LM Studio geladen sind.', daten: 'Bleibt auf dem Rechner.' },
  { id: 'eigen', name: 'Eigene Adresse', art: 'openai', ort: 'cloud', kurz: 'Jeder Dienst mit OpenAI-Schnittstelle.', daten: 'Hängt vom Dienst ab.', liestMit: true, freieAdresse: true, muster: /^\S+$/ }
];
const anbieterVon = (id) => ANBIETER.find((a) => a.id === id) || null;

// [Muster, code, text, tempo, mehr]. Der erste Treffer gilt.
const PUNKTE = [
  // Google
  [/^gemini-4-(neon|argon|carbon)/, 95, 93, 40, { kostet: true }],
  [/^gemini-(4-)?helium/, 90, 90, 45],
  [/^gemini-4-hydrogen/, 88, 90, 30],
  [/^gemini-(3\.1-pro|3-pro|2\.5-pro|pro-latest)/, 92, 92, 40, { kostet: true }],
  [/^gemini-3\.[89]-flash(?!-lite)/, 86, 88, 30],
  [/^gemini-3\.7-flash(?!-lite)/, 84, 87, 30],
  [/^gemini-(3\.6-flash|flash-latest)(?!-lite)/, 82, 86, 40],
  [/^gemini-3\.5-flash(?!-lite)/, 80, 85, 60],
  [/^gemini-3-flash/, 76, 84, 88],
  [/^gemini-(3\.[5-9]-flash-lite|flash-lite-latest)/, 70, 82, 96],
  [/^gemini-3\.1-flash-lite/, 62, 78, 94],
  [/^gemini-2\.5-flash(?!-lite)/, 58, 74, 70],
  [/^gemini-2\.5-flash-lite/, 40, 64, 90],
  [/gemma-4-31b/, 60, 78, 45, { bild: true }],
  [/gemma-4-26b/, 55, 74, 60, { bild: true }],
  // OpenRouter, Groq, Z.ai, Cloudflare
  [/glm-5\.\d/, 88, 80, 35],
  [/nemotron-3-ultra/, 82, 74, 25],
  [/intellect-4/, 80, 72, 30],
  [/kimi-k[23]/, 84, 80, 25],
  [/flint-v1/, 78, 60, 40],
  [/particle-1/, 74, 55, 40],
  [/qwen-?3\.8-27b|qwen3-coder/, 74, 72, 85],
  [/nemotron-3\.5-super/, 72, 70, 40],
  [/gpt-oss-120b/, 70, 72, 90],
  [/glm-4\.7-flash/, 66, 70, 55],
  [/nemotron-3\.5-lightning|nemotron-3-(super|120b)/, 64, 66, 45],
  [/llama-4-scout/, 48, 68, 88],
  [/glm-4\.6v-flash/, 58, 66, 55, { bild: true }],
  [/gpt-oss-20b/, 55, 60, 95],
  [/glm-4\.5-(flash|air)/, 54, 64, 55],
  [/llama-3\.3-70b/, 46, 68, 85],
  [/north-mini-code|qwen3-(30b|32b|next)/, 58, 58, 50],
  // FreeLLMAPI verteilt selbst
  [/^auto:smart$/, 78, 82, 55], [/^auto$/, 72, 80, 65], [/^auto:fast$/, 58, 74, 90],
  // Auf dem Laptop, eigene Messung
  [/minicpm5-15b/i, 56, 62, 22], [/qwen4-35b/i, 66, 70, 14], [/granite-4\.2-8b/i, 46, 46, 14], [/ornith-1\.5-9b/i, 48, 50, 12],
  [/ling-3\.0-tiny/i, 38, 48, 45], [/gemma-4-e4b/i, 36, 60, 28], [/qwen3\.5-4b/i, 34, 48, 26]
];
// Kein Textmodell für uns: Bild, Ton, Suche, Filter, Roboter, Forschung.
const UNBRAUCHBAR = /(embed|tts|transcri|image|banana|audio|lyria|robotics|computer-use|deep-research|antigravity|omni|guard|safeguard|whisper|moderation|rerank|orpheus|allam|veo|imagen|aqa|live|learnlm|bge-|flux|stable-diffusion|m2m100|translate|safety|prompt-guard|compound|-lora|content-safety|parse|ocr)/i;

function punkteFuer(id) {
  const k = String(id).split('/').pop().replace(/:free$/, '');
  for (const [m, code, text, tempo, mehr] of PUNKTE) if (m.test(id) || m.test(k)) return { code, text, tempo, bekannt: true, ...(mehr || {}) };
  const gross = /(\d+(?:\.\d+)?)b\b/i.exec(k), b = gross ? Number(gross[1]) : 20;
  const g = Math.max(12, Math.min(60, 18 + 9 * Math.log2(Math.max(1, b / 3))));
  return { code: Math.round(g), text: Math.round(g + 4), tempo: 45, bekannt: false };
}

const schoen = (id) => String(id).split('/').pop().replace(/:free$/, '').replace(/[-_]/g, ' ').replace(/\b([a-z])/g, (m) => m.toUpperCase())
  .replace(/\bGpt Oss\b/, 'GPT-OSS').replace(/\bGlm\b/, 'GLM').replace(/(\d+)b\b/gi, '$1B').replace(/\bIt\b/, '').replace(/Flash Lite/, 'Flash-Lite').replace(/\s+/g, ' ').trim();

// Aus der Liste eines Anbieters die brauchbaren Modelle mit Punkten.
function ordne(anbieter, liste) {
  const a = anbieterVon(anbieter); const aus = [];
  for (const m of liste) {
    if (UNBRAUCHBAR.test(m.id) || m.text === false) continue;
    if (a && a.nurGratis && !(m.gratis || /:free$/.test(m.id)) && m.id !== 'openrouter/free') continue;
    const p = punkteFuer(m.id);
    if (a && a.art === 'gemini' && !/^(gemini|gemma)/.test(m.id)) continue;
    aus.push({
      anbieter, id: m.id, name: m.name && m.name.length < 44 && !/^@|\//.test(m.name) ? m.name.replace(/\s*\(free\)$/i, '').replace(/^[^:]{2,20}:\s+/, '') : schoen(m.id),
      code: p.code, text: p.text, tempo: p.tempo, bekannt: p.bekannt, kostet: Boolean(p.kostet),
      kontext: m.kontext || (a && (a.kontext || (a.grenzen && a.grenzen.tpm && 131072))) || 32768, ausgabe: m.ausgabe || 8192,
      werkzeuge: m.werkzeuge !== false, bild: m.bild != null ? m.bild : Boolean(p.bild) || /^(google\/)?gemini-/.test(m.id) // die sehen alle, auch über FreeLLMAPI
    });
  }
  // "latest" zeigt auf ein Modell, das ohnehin in der Liste steht.
  return aus.filter((m) => !(m.anbieter === 'google' && /-latest$/.test(m.id))).sort((x, y) => y.code - x.code);
}

// Welches Modell antwortet, steht erst fest, wenn der Wechsler eins gefunden hat. Die Anweisung
// lässt dafür diesen Platz frei, sonst wüsste auf „Welches Modell bist du?“ keins die Antwort.
const WER = '{{wer}}';
function vorstellung(m) {
  const a = anbieterVon(m.anbieter);
  if (a.eingebaut) return `"${m.name}", offline on this laptop`;
  if (a.ort === 'laptop') return `"${m.name}", in ${a.name} on this laptop`;
  if (a.id === 'freellmapi' && /^auto/.test(m.id)) return 'a free model that FreeLLMAPI picks for every question, you cannot see which';
  return `"${m.name}" from ${a.freieAdresse ? 'a service the user added' : a.name}, over the internet`;
}

module.exports = { ANBIETER, anbieterVon, punkteFuer, ordne, schoen, WER, vorstellung };
