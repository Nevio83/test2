'use strict';

// Gemeinsames für alle Schnittstellen zu Modellen: Fehlerarten und Datenstrom.

// art: schluessel | limit | tageslimit | ueberlastet | zu_gross | anfrage | netz | abbruch | zeit | leer
class AnbieterFehler extends Error {
  constructor(art, klartext, mehr = {}) { super(klartext); this.name = 'AnbieterFehler'; this.art = art; Object.assign(this, mehr); }
}

const sekunden = (t) => {
  if (t == null) return null;
  const s = String(t).trim();
  if (/^\d+(\.\d+)?$/.test(s)) return Number(s) * 1000;
  let ms = 0, ok = false;
  for (const [, z, e] of s.matchAll(/(\d+(?:\.\d+)?)\s*(ms|h|m|s)/g)) { ok = true; ms += Number(z) * { ms: 1, s: 1000, m: 60000, h: 3600000 }[e]; }
  return ok ? ms : null;
};

// Macht aus einer Fehlerantwort etwas, womit der Wechsler arbeiten kann.
function fehlerAus(status, rumpf, kopf = null) {
  let j = null; try { j = JSON.parse(rumpf); } catch { /* kein JSON */ }
  if (Array.isArray(j)) j = j[0];
  const e = (j && (j.error || j)) || {};
  const text = String((typeof e === 'string' ? e : e.message) || (j && j.message) || rumpf || '').slice(0, 600);
  const roh = `${text} ${e.code || ''} ${e.type || ''} ${e.status || ''} ${JSON.stringify(e.metadata || '')}`;
  const h = (n) => (kopf && kopf.get ? kopf.get(n) : null);
  let warteMs = sekunden(h('retry-after'));
  const details = Array.isArray(e.details) ? e.details : [];
  for (const d of details) if (d.retryDelay) warteMs = sekunden(d.retryDelay);
  const quoten = details.flatMap((d) => d.violations || []).map((v) => v.quotaId || '');
  const mehr = { status, warteMs, roh: text };
  if (status === 401 || status === 403) {
    if (/quota|limit|billing|region|location/i.test(roh) && !/key|auth|token|permission/i.test(roh)) return new AnbieterFehler('tageslimit', text, mehr);
    return new AnbieterFehler('schluessel', text, mehr);
  }
  if (status === 400 && /api[ _]?key (not valid|invalid|expired)|invalid api key|API_KEY_INVALID/i.test(roh)) return new AnbieterFehler('schluessel', text, mehr);
  if (status === 402) return new AnbieterFehler('tageslimit', text, { ...mehr, kostet: true });
  if (status === 429) {
    // "limit: 0" heißt bei Google: dieses Modell ist im Gratis-Zugang gar nicht dabei.
    if (/limit:\s*0\b/.test(text)) return new AnbieterFehler('tageslimit', text, { ...mehr, kostet: true });
    const minute = quoten.some((q) => /PerMinute/i.test(q)) || /per minute|\b(rpm|tpm)\b|requests\/min/i.test(roh);
    const tag = quoten.some((q) => /PerDay/i.test(q)) || /per day|\b(rpd|tpd)\b|daily|free-models-per-day/i.test(roh);
    if (tag && (!minute || (warteMs && warteMs > 600000))) return new AnbieterFehler('tageslimit', text, mehr);
    if (/request too large|reduce your message size/i.test(roh)) return new AnbieterFehler('zu_gross', text, mehr);
    return new AnbieterFehler('limit', text, mehr);
  }
  if (status === 413 || /context[_ ]length|maximum context|too many tokens|token count .*exceeds|exceeds the (available )?context|reduce the length|prompt is too long/i.test(roh)) return new AnbieterFehler('zu_gross', text, mehr);
  if (status === 404) return new AnbieterFehler('weg', text, mehr);
  if (status === 408 || status === 504) return new AnbieterFehler('zeit', text, mehr);
  if (status >= 500 || status === 498 || status === 529) return new AnbieterFehler('ueberlastet', text, mehr);
  return new AnbieterFehler('anfrage', text || `HTTP ${status}`, mehr);
}

// Eine Anfrage mit Datenstrom. Gibt die JSON-Stücke hinter "data:" zurück.
// ersteMs: so lange darf es bis zum ersten Stück dauern, pauseMs: zwischen zwei.
async function* stroeme({ url, kopf, rumpf, signal, holer = fetch, ersteMs = 45000, pauseMs = 60000 }) {
  const ab = new AbortController(); let grund = null, uhr = null, verbunden = false;
  // Holt nach einem Abbruch niemand mehr etwas ab, läuft unten kein finally: Die Uhr muss schon hier stehen bleiben.
  const weiter = () => { grund = grund || 'nutzer'; clearTimeout(uhr); ab.abort(); };
  if (signal) { if (signal.aborted) throw abbruch(); signal.addEventListener('abort', weiter, { once: true }); }
  const stelle = (ms) => { clearTimeout(uhr); uhr = setTimeout(() => { grund = 'zeit'; ab.abort(); }, ms); };
  const deute = (e) => {
    if (grund === 'zeit') return new AnbieterFehler('zeit', 'Keine Antwort in der erwarteten Zeit.');
    if (grund === 'nutzer' || (signal && signal.aborted)) return abbruch();
    if (e instanceof AnbieterFehler) return e;
    const c = (e && e.cause && (e.cause.code || e.cause.message)) || e.message;
    // Mitten in der Antwort weg ist ein Problem dieses Modells, nicht des Internets.
    return verbunden || /RESET|UND_ERR_SOCKET|EPIPE|other side closed/.test(String(c)) ? new AnbieterFehler('abbruch', `Die Antwort brach ab (${c}).`) : new AnbieterFehler('netz', `Keine Verbindung (${c}).`);
  };
  try {
    stelle(ersteMs);
    let a;
    try { a = await holer(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'text/event-stream', ...kopf }, body: JSON.stringify(rumpf), signal: ab.signal }); } catch (e) { throw deute(e); }
    if (!a.ok) { const t = await a.text().catch(() => ''); throw fehlerAus(a.status, t, a.headers); }
    verbunden = true;
    yield { kopf: a.headers };
    const leser = a.body.getReader(), entziffern = new TextDecoder();
    let rest = '', ganz = '', gab = false;
    for (;;) {
      let s; try { s = await leser.read(); } catch (e) { throw deute(e); }
      if (s.done) break;
      const t = entziffern.decode(s.value, { stream: true });
      if (!gab && ganz.length < 20000) ganz += t;
      rest += t;
      let i;
      while ((i = rest.search(/\r?\n/)) !== -1) {
        const z = rest.slice(0, i); rest = rest.slice(rest[i] === '\r' ? i + 2 : i + 1);
        if (!z.startsWith('data:')) continue;
        const d = z.slice(5).trim();
        if (d === '[DONE]') return;
        let j; try { j = JSON.parse(d); } catch { continue; }
        gab = true; stelle(pauseMs);
        yield { daten: j };
      }
    }
    // Manche Anbieter antworten trotz stream:true am Stück.
    const letzte = rest.trim().replace(/^data:\s*/, '');
    if (letzte && letzte !== '[DONE]') { try { yield { daten: JSON.parse(letzte) }; gab = true; } catch { /* unvollständig */ } }
    if (!gab) { try { yield { daten: JSON.parse(ganz) }; } catch { /* leer */ } }
  } finally {
    clearTimeout(uhr);
    if (signal) signal.removeEventListener('abort', weiter);
    ab.abort();
  }
}

function abbruch() { const e = new Error('Abgebrochen'); e.name = 'AbortError'; return e; }

module.exports = { AnbieterFehler, fehlerAus, stroeme, abbruch, sekunden };
