// Lokale/kostenlose KI füllt die Texte eines Spot-Gerüsts (Hook, Nutzen-Zeilen, Rätsel-Tipps, Suchtext …).
// Wird von spot.mjs bei "npm run spot -- neu <ID> --ki" benutzt.
//
// Woher die KI kommt (der Reihe nach, das erste, das antwortet):
//   1. FreeLLMAPI-App auf http://127.0.0.1:31415 (Gratis-Modelle von Groq, Z.ai, OpenRouter, Google, Cloudflare;
//      Schlüssel aus FREELLMAPI_KEY oder ~/.free-claude-key, Reihenfolge aus free-claude/ranking.json)
//   2. Ollama auf http://localhost:11434 (lokales Modell)
//   Festlegen: SPOT_KI=freellmapi|ollama, SPOT_KI_MODELL=<modellname>
//
// Die KI liefert nur Rohtext. Alles wird danach hart geprüft (Länge, keine Zahlen, die nicht in products.json
// stehen, kein Preis im Hook, keine Werbe-/Gesundheitsversprechen). Was durchfällt, bleibt als HIER_-Platzhalter.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FREE = (process.env.FREELLMAPI_URL || 'http://127.0.0.1:31415/v1').replace(/\/$/, '');
const FREE_KEY = process.env.FREELLMAPI_KEY || (() => { try { return fs.readFileSync(path.join(os.homedir(), '.free-claude-key'), 'utf8').trim(); } catch { return ''; } })();
// Modellreihenfolge aus free-claude/ranking.json (klügste zuerst), sonst feste Liste
const FREE_MODELLE = (() => {
  try {
    const r = JSON.parse(fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../free-claude/ranking.json'), 'utf8'));
    return [...r.chain.filter(m => m.score >= 0.45).sort((a, b) => b.smart - a.smart || b.score - a.score).slice(0, 5).map(m => m.model), 'auto'];
  } catch { return ['gpt-oss-120b', 'meta-llama/llama-4-scout-17b-16e-instruct', 'glm-4.7-flash', 'auto']; }
})();
const OLLAMA = process.env.OLLAMA_URL || 'http://localhost:11434';
const VERBOTEN = /\b(perfekt|beste[nrs]?|garantiert|gesund|heil(t|en|ung)|schmerz|wunder|revolution\w*|unglaublich|sensationell|gratis|kostenlos|rabatt|sale|angebot|nur heute|bestseller|einzigartig)\b/i;

// ---------- Platzhalter finden ----------
export function sammle(cfg, P) {
  const felder = [];
  const lauf = (obj, pfad) => {
    for (const [k, v] of Object.entries(obj)) {
      const p = [...pfad, k];
      if (typeof v === 'string' && v.includes(P)) felder.push({ pfad: p, vorne: v.slice(0, v.indexOf(P)), hinweis: v.slice(v.indexOf(P) + P.length) });
      else if (v && typeof v === 'object') lauf(v, p);
    }
  };
  lauf(cfg, []);
  return felder;
}
const sammleWerte = (o) => Object.values(o).flatMap(v => typeof v === 'string' ? [v] : v && typeof v === 'object' ? sammleWerte(v) : []);
const setze = (obj, pfad, wert) => { let o = obj; for (const k of pfad.slice(0, -1)) o = o[k]; o[pfad[pfad.length - 1]] = wert; };

// ---------- Regeln je Feld ----------
function regel(f) {
  const p = f.pfad.join('.');
  if (p === 'oben') return { max: 42, woerter: 6, art: 'hook' };
  if (/zeilen/.test(p)) return { max: f.vorne ? 30 - f.vorne.length : 30, art: 'zeile' };
  if (/\.nutzen$/.test(p)) return { max: 34, art: 'satz' };
  if (/tipps/.test(p)) return { max: 18, art: 'tipp' };
  if (/antwort|typo|\.text$/.test(p)) return { max: 44, art: 'satz' };
  if (/status/.test(p)) return { max: 30, art: 'satz' };
  return { max: 40, art: 'satz' };
}

// Zahlen, die im Text vorkommen dürfen = die in den Produktdaten stehen (plus 1–3 für Aufzählungen)
function erlaubteZahlen(p) {
  const quelle = [p.name, p.description, ...(p.features || [])].join(' ');
  return new Set([...(quelle.match(/\d+([.,]\d+)?/g) || []), '1', '2', '3']);
}

export function pruefeText(text, f, p) {
  const r = regel(f);
  const t = String(text || '').trim().replace(/^["„“']|["“”']$/g, '');
  if (!t) return [null, 'leer'];
  if (t.includes('HIER_')) return [null, 'Platzhalter übernommen'];
  if (t.length > r.max) return [null, `zu lang (${t.length}/${r.max})`];
  if (r.woerter && t.split(/\s+/).length > r.woerter) return [null, 'Hook zu viele Wörter'];
  if (r.art === 'hook' && /\?\s*$/.test(t)) return [null, 'Hook als Frage (soll Aussage sein)'];
  if (VERBOTEN.test(t)) return [null, `verbotenes Wort (${t.match(VERBOTEN)[0]})`];
  if (/€|euro/i.test(t)) return [null, 'Preis im Text'];
  if (/!/.test(t)) return [null, 'Ausrufezeichen'];
  // Haken-Zeilen und Kartentext müssen sich auf die Fakten stützen: mindestens ein Inhaltswort (Wortstamm, 5 Buchstaben) aus products.json
  if (['zeile', 'satz'].includes(r.art) && !/tipps|antwort|status|typo|label|\.text$/.test(f.pfad.join('.'))) {
    const stamm = (w) => w.toLowerCase().replace(/[^a-zäöüß0-9]/g, '').slice(0, 5);
    const quelle = new Set([p.name, p.description, ...(p.features || []), ...(p.colors || []).map(c => c.name)].join(' ').split(/\s+/).map(stamm).filter(w => w.length >= 4));
    const inhalt = t.split(/\s+/).map(stamm).filter(w => w.length >= 4 && !/^(nicht|immer|einfa|schne|dein|deine|mehr|ohne|damit|überall)/.test(w));
    if (!inhalt.some(w => quelle.has(w))) return [null, 'steht so nicht in products.json'];
  }
  const ok = erlaubteZahlen(p);
  const fremd = (t.match(/\d+([.,]\d+)?/g) || []).filter(z => !ok.has(z));
  if (fremd.length) return [null, `Zahl nicht in products.json (${fremd.join(', ')})`];
  // vorgegebene Nummerierung „1. “ bei Vor-dem-Kauf-Zeilen beibehalten
  return [t, null];
}

// ---------- KI ansprechen ----------
async function frageFree(prompt, modell) {
  const r = await fetch(`${FREE}/chat/completions`, { method: 'POST', signal: AbortSignal.timeout(Number(process.env.FREE_TIMEOUT_MS) || 40000),
    headers: { 'content-type': 'application/json', authorization: 'Bearer ' + FREE_KEY },
    body: JSON.stringify({ model: modell, max_tokens: 4000, temperature: 0.9, messages: [{ role: 'user', content: prompt }] }) });
  const j = await r.json().catch(() => ({}));
  const t = (j.choices?.[0]?.message?.content || '').trim();
  if (!r.ok || !t) throw new Error(`HTTP ${r.status}${r.ok ? ' ohne Text' : ''}`);
  return { text: t, via: r.headers.get('x-routed-via') || '' };
}
async function ollamaModell() {
  if (process.env.SPOT_KI_MODELL) return process.env.SPOT_KI_MODELL;
  const r = await fetch(`${OLLAMA}/api/tags`, { signal: AbortSignal.timeout(3000) });
  const m = (await r.json()).models || [];
  if (!m.length) throw new Error('kein Modell installiert (ollama pull qwen2.5:7b)');
  // Größe aus dem Namen (z. B. qwen2.5:7b) – unter 7B wird das Deutsch schlecht, Bild-Modelle (vl) sind fürs Texten schwächer
  const groesse = (n) => +(n.match(/(\d+(?:\.\d+)?)b\b/i)?.[1] || (n.match(/:latest$/) ? 7 : 0));
  const sortiert = m.map(x => x.name).sort((a, b) => (/vl|vision|embed/i.test(a) - /vl|vision|embed/i.test(b)) || groesse(b) - groesse(a));
  const best = sortiert.find(n => !/embed/i.test(n)) || sortiert[0];
  if (groesse(best) && groesse(best) < 7) console.log(`⚠️  Ollama-Modell ${best} ist klein, die Texte werden schwach. Besser: ollama pull qwen2.5:7b`);
  return best;
}
async function frageOllama(prompt, modell) {
  const r = await fetch(`${OLLAMA}/api/chat`, { method: 'POST', signal: AbortSignal.timeout(180000),
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model: modell, stream: false, format: 'json', options: { temperature: 0.9 },
      messages: [{ role: 'user', content: prompt }] }) });
  const j = await r.json();
  if (!r.ok || !j.message?.content) throw new Error(`HTTP ${r.status} ${j.error || ''}`);
  return j.message.content;
}

async function frage(prompt) {
  const wahl = (process.env.SPOT_KI || '').toLowerCase();
  const fehler = [];
  if (!wahl || wahl === 'freellmapi') {
    if (!FREE_KEY) fehler.push('FreeLLMAPI: kein Schlüssel (~/.free-claude-key)');
    else for (const m of process.env.SPOT_KI_MODELL && wahl === 'freellmapi' ? [process.env.SPOT_KI_MODELL] : FREE_MODELLE) {
      try { const r = await frageFree(prompt, m); return { text: r.text, von: `FreeLLMAPI ${m}${r.via ? ' via ' + r.via : ''}` }; }
      catch (e) { fehler.push(`FreeLLMAPI ${m}: ${String(e.message).slice(0, 60)}`); if (/fetch failed|ECONNREFUSED/i.test(e.message)) break; }
    }
  }
  if (!wahl || wahl === 'ollama') {
    if (fehler.length) console.log(`   (FreeLLMAPI nicht erreichbar: ${fehler.slice(0, 2).join(' | ')} – nehme Ollama)`);
    try { const m = await ollamaModell(); return { text: await frageOllama(prompt, m), von: `Ollama ${m}` }; }
    catch (e) { fehler.push(`Ollama: ${String(e.message).slice(0, 80)}`); }
  }
  throw new Error(fehler.join(' | '));
}

function jsonAus(text) {
  const a = text.indexOf('{'), b = text.lastIndexOf('}');
  if (a < 0 || b < a) throw new Error('keine JSON-Antwort');
  return JSON.parse(text.slice(a, b + 1));
}

// ---------- Hauptfunktion ----------
export async function fuelle(cfg, p, P, { versuche = 3 } = {}) {
  const felder = sammle(cfg, P);
  if (!felder.length) return { gefuellt: 0, offen: [] };
  const fakten = [`Produkt: ${p.name}`, `Kategorie: ${p.category || '-'}`, `Beschreibung: ${p.description || '-'}`,
    ...(p.features || []).map(x => `Merkmal: ${x}`), ...(p.colors || []).length ? [`Farben: ${p.colors.map(c => c.name).join(', ')}`] : []].join('\n');
  const liste = felder.map((f, i) => `f${i + 1} (${f.pfad.join('.')}, max ${regel(f).max} Zeichen${regel(f).woerter ? ', max 6 Wörter' : ''}): ${f.hinweis}`).join('\n');
  const prompt = `Du schreibst kurze deutsche Texte für ein 10-Sekunden-TikTok-Werbevideo eines Online-Shops.
Natürliches, korrektes, lockeres Deutsch, kein Werbe-Kitsch, keine Ausrufezeichen, keine Emojis, keine erfundenen Wörter.
Jede Haken-Zeile gibt ein Merkmal aus den Fakten wieder (umformuliert), nichts dazuerfinden (z. B. nicht 'langlebig', wenn es nicht dasteht).
Nur Angaben verwenden, die in den Fakten stehen. Keine Zahlen erfinden. Kein Preis. Keine Wörter wie perfekt, beste, garantiert, gesund.
Der Hook (oben) ist eine Aussage, die neugierig macht und eine Frage im Kopf öffnet, höchstens 6 Wörter. Gib für Felder mit "oben" 3 verschiedene Varianten als Liste.
Bei "eindeutig falscher Tipp" etwas, das offensichtlich NICHT stimmt, mit Fragezeichen. *Wort* = Akzentfarbe. | = Zeilenumbruch.

FAKTEN:
${fakten}

FELDER:
${liste}

Antworte NUR mit JSON, z. B. {"f1": ["Hook A", "Hook B", "Hook C"], "f2": "Text"}.`;

  let antwort, von, letzter = '';
  const offen = new Map(felder.map((f, i) => [`f${i + 1}`, f]));
  for (let v = 1; v <= versuche && offen.size; v++) {
    try {
      const r = await frage(prompt + (letzter ? `\n\nBeim letzten Versuch abgelehnt: ${letzter}. Halte die Regeln ein.` : ''));
      antwort = jsonAus(r.text); von = r.von;
    } catch (e) { letzter = e.message; if (v === versuche) return { gefuellt: felder.length - offen.size, offen: [...offen.values()], fehler: e.message }; continue; }
    const grund = [];
    const norm = (x) => x.replace(/^\d+\.\s*/, '').toLowerCase();
    const benutzt = new Set(sammleWerte(cfg).map(norm));
    for (const [id, f] of [...offen]) {
      let wert = antwort[id];
      const kandidaten = (Array.isArray(wert) ? wert : [wert]).filter(Boolean).sort(() => Math.random() - 0.5);
      let gut = null;
      for (const k of kandidaten) { const [t, g0] = pruefeText(k, f, p); const g = t && benutzt.has(norm(t)) ? 'doppelt' : g0; if (t && !g) { gut = t; benutzt.add(norm(t)); break; } grund.push(`${f.pfad.join('.')}: ${g}`); }
      if (gut) { setze(cfg, f.pfad, (f.vorne && !gut.startsWith(f.vorne.trim()) ? f.vorne : '') + gut); offen.delete(id); }
    }
    letzter = grund.slice(0, 4).join('; ');
  }
  return { gefuellt: felder.length - offen.size, offen: [...offen.values()], von };
}


// ---------- Regie: die KI entwirft den ganzen Ablauf selbst (Reihenfolge, Bausteine, Texte) ----------
// Sie kann keine neuen Animationen programmieren, aber aus den vorhandenen Bausteinen jedes Mal eine andere
// Dramaturgie bauen. Fotos, Preis, Dauern und Regeln setzt der Code, die KI liefert nur Plan + Texte.
const DAUER = { karte: 2.6, galerie: 3.0, zahl: 1.6, nutzen: 2.1, typo: 1.8, suche: 2.0, duell: 2.0, mischen: 6.6 };
export async function regie(p, fotos, haupt, { versuche = 3, palette = [] } = {}) {
  const farben = fotos.map(f => f[0]);
  const bausteine = [
    'karte {"nutzen": Satz ≤34 Zeichen} – Produktkarte mit Foto, Herz wird angetippt',
    ...(fotos.length >= 5 ? ['galerie {} – Fotowand aller Farben'] : []),
    'zahl {"wert": Zahl NUR aus den Fakten oder Anzahl Farben, "label": ≤14 Zeichen, "unter": ≤34 Zeichen} – Zahl zählt hoch',
    'nutzen {"zeilen": [2-3 Zeilen ≤30 Zeichen]} – Haken-Liste',
    'typo {"text": ≤44 Zeichen, | = Zeilenumbruch, *wort* = Akzent} – Wörter erscheinen nacheinander (nie als erste Szene)',
    'suche {"text": Suchbegriff klein ≤26 Zeichen, "status": Frage ≤30 Zeichen} – Suchfeld tippt (nie als erste Szene)',
    ...(fotos.length >= 2 ? [`duell {"links": Farbe, "rechts": Farbe, "frage": ≤26 Zeichen} – zwei Farben gegeneinander (Farben: ${farben.join(', ')})`] : []),
    ...(fotos.length >= 3 ? [`mischen {"ziel": Farbe, "danach": ≤20 Zeichen} – Hütchenspiel mit 3 Farben (dauert 6,6 s, dann höchstens 2 weitere Szenen)`] : [])
  ];
  const fakten = [`Produkt: ${p.name}`, `Beschreibung: ${p.description || '-'}`, ...(p.features || []).map(x => `Merkmal: ${x}`), ...(farben.length ? [`Farben: ${farben.join(', ')}`] : [])].join('\n');
  const prompt = `Du bist Regisseur für ein 9-12-Sekunden-TikTok-Werbevideo (Motion-Design aus echten Produktfotos) eines deutschen Online-Shops.
Entwirf einen EIGENEN, ungewöhnlichen Ablauf aus 3-5 Szenen. Die Preis-Endkarte wird automatisch angehängt, plane sie nicht ein.
Regeln: Die erste Szene zeigt das Produkt (karte, galerie, duell oder mischen). Nur Fakten verwenden, keine Zahlen erfinden, kein Preis,
keine Wörter wie perfekt, beste, garantiert, gesund. Natürliches, korrektes, lockeres Deutsch, keine Ausrufezeichen, keine Emojis.
"oben" = Hook: Aussage (keine Frage), höchstens 6 Wörter, macht neugierig. Gib 3 Hook-Varianten.

BAUSTEINE:
${bausteine.join('\n')}

FAKTEN:
${fakten}

Antworte NUR mit JSON: {"oben": ["Hook A","Hook B","Hook C"], "idee": "ein Satz, was das Video besonders macht", "szenen": [{"typ": "...", ...}]}`;
  let letzter = '';
  for (let v = 1; v <= versuche; v++) {
    let plan, von;
    try { const r = await frage(prompt + (letzter ? `\n\nLetzter Entwurf abgelehnt: ${letzter}` : '')); plan = jsonAus(r.text); von = r.von; }
    catch (e) { letzter = e.message; continue; }
    const fehler = [];
    const pr = (txt, pfad) => { const [t, g] = pruefeText(txt, { pfad }, p); if (!t) fehler.push(`${pfad.join('.')}: ${g}`); return t; };
    const hooks = (Array.isArray(plan.oben) ? plan.oben : [plan.oben]).map(h => pruefeText(h, { pfad: ['oben'] }, p)[0]).filter(Boolean);
    if (!hooks.length) fehler.push('kein gültiger Hook');
    const foto = (name) => fotos.find(f => f[0].toLowerCase() === String(name || '').toLowerCase());
    const zahlen = new Set([...erlaubteZahlen(p)].map(Number).concat(fotos.length));
    const sz = [];
    for (const [i, s] of (plan.szenen || []).slice(0, 5).entries()) {
      const pf = ['szenen', String(i)];
      if (s.typ === 'karte') sz.push({ typ: 'karte', dauer: i === 0 ? 3.0 : DAUER.karte, ...(i === 0 ? { sofort: true } : {}), foto: haupt,
        name: p.name.length > 34 ? p.name.split(' ').slice(0, 4).join(' ') : p.name, nutzen: pr(s.nutzen, [...pf, 'nutzen']), tap: i === 0 ? 1.5 : 0.9 });
      else if (s.typ === 'galerie' && fotos.length >= 5) sz.push({ typ: 'galerie', dauer: DAUER.galerie, held: 0, held_ab: 1.9, fotos: fotos.slice(0, 9) });
      else if (s.typ === 'zahl') {
        const w = Number(String(s.wert).replace(',', '.'));
        if (!zahlen.has(w)) fehler.push(`zahl ${s.wert} steht nicht in den Fakten`);
        const label = pr(s.label, [...pf, 'label']), unter = s.unter ? pr(s.unter, [...pf, 'zeilen']) : '';
        sz.push({ typ: 'zahl', dauer: DAUER.zahl, wert: w, label: unter ? `${label}|${unter}` : label, zaehl: 0.9 });
      } else if (s.typ === 'nutzen') {
        const z = (s.zeilen || []).slice(0, 3).map((t, k) => pr(t, [...pf, 'zeilen', String(k)]));
        if (z.length < 2) fehler.push('nutzen braucht 2-3 Zeilen');
        if (new Set(z.map(x => String(x).toLowerCase())).size < z.length) fehler.push('nutzen doppelt');
        sz.push({ typ: 'nutzen', dauer: DAUER.nutzen, takt: 0.38, zeilen: z });
      } else if (s.typ === 'typo') sz.push({ typ: 'typo', dauer: DAUER.typo, text: pr(s.text, [...pf, 'text']), klein: true, takt: 0.16 });
      else if (s.typ === 'suche') sz.push({ typ: 'suche', dauer: DAUER.suche, text: pr(String(s.text || '').toLowerCase(), [...pf, 'text']), platzhalter: 'Suchen', status: pr(s.status, [...pf, 'status']), cps: 14 });
      else if (s.typ === 'duell' && fotos.length >= 2) {
        const l = foto(s.links) || fotos[0], r = foto(s.rechts) && foto(s.rechts) !== l ? foto(s.rechts) : fotos.find(f => f !== l);
        sz.push({ typ: 'duell', dauer: DAUER.duell, links: l, rechts: r, frage: pr(s.frage, [...pf, 'text']) });
      } else if (s.typ === 'mischen' && fotos.length >= 3) {
        const z = Math.max(0, fotos.slice(0, 3).findIndex(f => f[0].toLowerCase() === String(s.ziel || '').toLowerCase()));
        sz.push({ typ: 'mischen', dauer: DAUER.mischen, karten: fotos.slice(0, 3).map(f => [f[0], f[1], [50, 48], 1.2]), ziel: z, zu: 1.3,
          tausch: [[1, 2], [0, 1], [2, 0], [0, 1], [1, 2]], tausch_ab: 1.75, tausch_dauer: 0.42, frage: `Wo ist ${fotos[z][0]}?`,
          danach: pr(s.danach || 'Hattest du es?', [...pf, 'status']), schnitte: [[0, 1.0, 0, 0], [3.11, 1.1, 0, 10], [4.75, 1.0, 0, -15]] });
      } else fehler.push(`Baustein "${s.typ}" geht hier nicht`);
    }
    if (!sz.length || !['karte', 'galerie', 'duell', 'mischen'].includes(sz[0].typ)) fehler.push('erste Szene zeigt kein Produkt');
    const dauer = sz.reduce((a, x) => a + x.dauer, 0);
    if (dauer < 6 || dauer > 10.5) fehler.push(`Länge ${dauer.toFixed(1)} s ohne Endkarte (soll 6-10,5 s)`);
    if (fehler.length) { letzter = fehler.slice(0, 5).join('; '); console.log(`   Entwurf ${v} abgelehnt: ${letzter}`); continue; }
    return { oben: hooks[Math.floor(Math.random() * hooks.length)], idee: String(plan.idee || '').slice(0, 160), szenen: sz, von };
  }
  return { fehler: letzter || 'keine Antwort' };
}
