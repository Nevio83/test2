#!/usr/bin/env node
// Stimme für Maios-Videos aus der lokalen VoiceStudio-App (MOSS-TTS-Nano, Profil "Thorsten CC0").
// Läuft NUR auf Nevios PC: VoiceStudio muss offen sein (MCP-Server http://127.0.0.1:3900/mcp/).
// Keine Pakete nötig (Node >= 20, ffmpeg/ffprobe im PATH). Das WAV geht direkt auf die Platte,
// nicht durch Claude (die Antwort enthält wav_base64, das würde den Kontext fluten).
//
//   node Marketing/cgi/lib/stimme_vs.mjs pruefen                  VoiceStudio erreichbar? Werkzeuge + Felder anzeigen
//   node Marketing/cgi/lib/stimme_vs.mjs stimmen                  Profile anzeigen (list_voices)
//   node Marketing/cgi/lib/stimme_vs.mjs sprich "Satz." ziel.wav  einen Satz erzeugen
//   node Marketing/cgi/lib/stimme_vs.mjs text <text.txt> <videoname> [--tempo 1.06] [--pause 0.25]
//        ein Satz je Zeile -> Marketing/videos/rohmaterial/eigenes/stimme/<videoname>/s01.wav …,
//        dazu <videoname>.wav (alles zusammen) und <videoname>.woerter.json (Wortzeiten fürs "untertitel"-Feld)
//        --nur 3,5  nur diese Sätze neu erzeugen, die übrigen s0X.wav behalten (Text der Datei vorher anpassen)
//
// Optionen: --profil <id> (Standard 55f1d935 = Thorsten CC0) · --sprache de · --tempo 1.0 · --pause 0.25
//           --url http://127.0.0.1:3900/mcp/ · --zeit 600 (Sekunden je Satz; der erste Satz nach dem Start dauert ~3 min)

import { writeFileSync, readFileSync, mkdirSync, existsSync, renameSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, resolve } from 'node:path';

const arg = process.argv.slice(2);
const opt = (name, std) => { const i = arg.indexOf('--' + name); if (i < 0) return std; const v = arg[i + 1]; arg.splice(i, 2); return v; };
const URL_ = opt('url', 'http://127.0.0.1:3900/mcp/');
const PROFIL = opt('profil', '55f1d935');
const SPRACHE = opt('sprache', 'de');
const TEMPO = Number(opt('tempo', '1.0'));
const PAUSE = Number(opt('pause', '0.25'));
const ZEIT = Number(opt('zeit', '600')) * 1000;
const NUR = (opt('nur', '') || '').split(',').map(Number).filter(Boolean);   // nur diese Satznummern neu, Rest wiederverwenden
const VERBOTEN = /omnivoice/i;   // OmniVoice-Gewichte sind CC-BY-NC = nicht kommerziell. Nie benutzen.

// ---------- MCP über HTTP (JSON-RPC, Antwort als JSON oder als Server-Sent Events) ----------
let sitzung = null, nr = 0;
async function rpc(method, params, { benachrichtigung = false, zeit = 30000 } = {}) {
  const body = benachrichtigung ? { jsonrpc: '2.0', method, params } : { jsonrpc: '2.0', id: ++nr, method, params };
  const kopf = { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'X-OmniVoice-Client-Id': 'claude-code' };
  if (sitzung) kopf['mcp-session-id'] = sitzung;
  let r;
  try { r = await fetch(URL_, { method: 'POST', headers: kopf, body: JSON.stringify(body), signal: AbortSignal.timeout(zeit) }); }
  catch (e) {
    if (String(e).includes('Timeout') || e.name === 'TimeoutError') throw new Error(`Zeitüberschreitung bei ${method} nach ${zeit / 1000} s`);
    throw new Error(`VoiceStudio nicht erreichbar (${URL_}). App offen? Port 3900 kommt erst einige Sekunden nach dem Start. [${e.cause?.code || e.message}]`);
  }
  const s = r.headers.get('mcp-session-id'); if (s) sitzung = s;
  if (benachrichtigung) return null;
  const text = await r.text();
  if (!r.ok) throw new Error(`HTTP ${r.status} bei ${method}: ${text.slice(0, 300)}`);
  let msg = null;
  if ((r.headers.get('content-type') || '').includes('text/event-stream')) {
    for (const block of text.split(/\r?\n\r?\n/)) {
      const daten = block.split(/\r?\n/).filter(z => z.startsWith('data:')).map(z => z.slice(5).trimStart()).join('\n');
      if (!daten) continue;
      try { const m = JSON.parse(daten); if (m.id === body.id) msg = m; } catch { /* Keepalive o. Ä. */ }
    }
  } else msg = JSON.parse(text);
  if (!msg) throw new Error(`Keine Antwort auf ${method}: ${text.slice(0, 300)}`);
  if (msg.error) throw new Error(`${method}: ${msg.error.message || JSON.stringify(msg.error)}`);
  return msg.result;
}
async function verbinden() {
  await rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'maios-stimme', version: '1' } });
  await rpc('notifications/initialized', {}, { benachrichtigung: true });
  return (await rpc('tools/list', {})).tools || [];
}
// Inhalt einer Werkzeug-Antwort als Objekt: structuredContent, sonst JSON aus den Text-Teilen
function inhalt(res) {
  if (res.isError) throw new Error('VoiceStudio meldet Fehler: ' + (res.content || []).map(c => c.text).join(' ').slice(0, 400));
  if (res.structuredContent) return res.structuredContent;
  const t = (res.content || []).filter(c => c.type === 'text').map(c => c.text).join('');
  try { return JSON.parse(t); } catch { return { text: t, content: res.content }; }
}
function finde(o, schluessel) {   // Schlüssel irgendwo im Objekt suchen
  if (!o || typeof o !== 'object') return undefined;
  if (schluessel in o) return o[schluessel];
  for (const v of Object.values(o)) { const f = finde(v, schluessel); if (f !== undefined) return f; }
}

let werkzeuge = null, textFeld = 'text';
async function bereit() {
  if (werkzeuge) return;
  werkzeuge = await verbinden();
  const gs = werkzeuge.find(w => w.name === 'generate_speech');
  if (!gs) throw new Error('VoiceStudio bietet kein generate_speech an. Werkzeuge: ' + werkzeuge.map(w => w.name).join(', '));
  const props = gs.inputSchema?.properties || {};
  if (!('text' in props)) {   // Feldname für den Text aus dem Schema lesen
    const kand = Object.keys(props).filter(k => props[k].type === 'string' && !/profile|voice|lang|model|engine|format/i.test(k));
    if (kand.length) textFeld = kand[0];
  }
}
async function sprich(satz, ziel) {
  await bereit();
  const t0 = Date.now();
  const res = await rpc('tools/call', { name: 'generate_speech', arguments: { [textFeld]: satz, profile_id: PROFIL, language: SPRACHE } }, { zeit: ZEIT });
  const o = inhalt(res);
  const modell = JSON.stringify(finde(o, 'model') ?? finde(o, 'engine') ?? '');
  if (VERBOTEN.test(modell)) throw new Error(`VoiceStudio hat mit ${modell} erzeugt. OmniVoice ist nicht kommerziell erlaubt -> in der App MOSS-TTS-Nano als TTS-Engine einstellen. Datei NICHT gespeichert.`);
  let b64 = finde(o, 'wav_base64') ?? finde(o, 'audio_base64');
  if (!b64) { const a = (res.content || []).find(c => c.type === 'audio'); b64 = a?.data; }
  if (!b64) throw new Error('Antwort ohne wav_base64: ' + JSON.stringify(o).slice(0, 400));
  mkdirSync(dirname(resolve(ziel)), { recursive: true });
  writeFileSync(ziel, Buffer.from(String(b64).replace(/^data:[^,]+,/, ''), 'base64'));
  if (TEMPO !== 1) {   // Tempo ohne Tonhöhe ändern (Kaffeemühlen-Video: 1.06)
    const tmp = ziel + '.tmp.wav';
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', ziel, '-filter:a', `atempo=${TEMPO}`, tmp]);
    renameSync(tmp, ziel);
  }
  return { dauer: dauerVon(ziel), sek: (Date.now() - t0) / 1000 };
}
function dauerVon(f) {
  return Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).toString().trim());
}
// Wörter eines Satzes nach Silben auf seine Länge verteilen (grob; Whisper wäre genauer, ist nicht installiert)
function silben(w) { const m = w.toLowerCase().match(/[aeiouyäöü]+/g); return Math.max(1, m ? m.length : 1); }
function wortzeiten(satz, start, dauer) {
  const woerter = satz.trim().split(/\s+/).filter(Boolean);
  const vorlauf = Math.min(0.12, dauer * 0.05), nutz = dauer - vorlauf - Math.min(0.2, dauer * 0.08);
  const gesamt = woerter.reduce((s, w) => s + silben(w), 0);
  let t = start + vorlauf; const out = [];
  for (const w of woerter) { out.push([Math.round(t * 1000) / 1000, w]); t += nutz * silben(w) / gesamt; }
  return out;
}

// ---------- Befehle ----------
const [befehl, ...rest] = arg;
try {
  if (befehl === 'pruefen') {
    const ws = await verbinden();
    console.log(`✅ VoiceStudio erreichbar (${URL_}), ${ws.length} Werkzeuge:`);
    for (const w of ws) console.log(`  • ${w.name}: ${Object.keys(w.inputSchema?.properties || {}).join(', ')}${w.inputSchema?.required ? '  (Pflicht: ' + w.inputSchema.required.join(', ') + ')' : ''}`);
  } else if (befehl === 'stimmen') {
    await bereit();
    console.log(JSON.stringify(inhalt(await rpc('tools/call', { name: 'list_voices', arguments: {} })), null, 2).slice(0, 4000));
  } else if (befehl === 'sprich') {
    const [satz, ziel] = rest; if (!satz || !ziel) throw new Error('Aufruf: sprich "Satz." ziel.wav');
    const r = await sprich(satz, ziel);
    console.log(`✅ ${ziel}  ${r.dauer.toFixed(2)} s Sprache, ${r.sek.toFixed(0)} s Rechenzeit`);
  } else if (befehl === 'text') {
    const [datei, name] = rest; if (!datei || !name) throw new Error('Aufruf: text <text.txt> <videoname>');
    const saetze = readFileSync(datei, 'utf8').split(/\r?\n/).map(z => z.trim()).filter(z => z && !z.startsWith('#'));
    if (!saetze.length) throw new Error('Keine Sätze in ' + datei);
    const ordner = join('Marketing', 'videos', 'rohmaterial', 'eigenes', 'stimme', name);
    mkdirSync(ordner, { recursive: true });
    const teile = [], untertitel = []; let t = 0;
    for (const [i, satz] of saetze.entries()) {
      const f = join(ordner, `s${String(i + 1).padStart(2, '0')}.wav`);
      let r;
      if (NUR.length && !NUR.includes(i + 1) && existsSync(f)) r = { dauer: dauerVon(f), sek: 0 };   // vorhandene Fassung behalten
      else { if (existsSync(f)) rmSync(f); r = await sprich(satz, f); }
      untertitel.push(wortzeiten(satz, t, r.dauer));
      teile.push({ datei: f, start: Math.round(t * 1000) / 1000, dauer: r.dauer, satz });
      console.log(`✅ ${i + 1}/${saetze.length}  ${r.dauer.toFixed(2)} s  „${satz}“`);
      t += r.dauer + PAUSE;
    }
    // zusammensetzen: Satz, Pause, Satz … (48 kHz mono)
    const liste = join(ordner, '_liste.txt'), stille = join(ordner, '_pause.wav');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', String(PAUSE), stille]);
    const zeilen = []; teile.forEach((p, i) => { zeilen.push(`file '${resolve(p.datei).replace(/\\/g, '/')}'`); if (i < teile.length - 1) zeilen.push(`file '${resolve(stille).replace(/\\/g, '/')}'`); });
    writeFileSync(liste, zeilen.join('\n'));
    const gesamt = join(ordner, `${name}.wav`);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', liste, '-ar', '48000', '-ac', '1', gesamt]);
    rmSync(liste); rmSync(stille);
    writeFileSync(join(ordner, `${name}.woerter.json`), JSON.stringify({ _hinweis: `Stimme VoiceStudio MOSS-TTS-Nano, Profil ${PROFIL}, Tempo ${TEMPO}. Wortzeiten nach Silben geschätzt, Satzanfänge gemessen. KI-Stimme -> KI-Kennzeichnung ja.`, dauer: dauerVon(gesamt), saetze: teile, untertitel }, null, 1));
    console.log(`\n✅ ${gesamt}  (${dauerVon(gesamt).toFixed(2)} s)\n✅ ${join(ordner, name + '.woerter.json')}  -> "untertitel" in die Spot-Konfiguration`);
  } else {
    console.log(readFileSync(new URL(import.meta.url), 'utf8').split('\n').slice(1, 16).join('\n').replace(/^\/\/ ?/gm, ''));
  }
} catch (e) { console.error('❌ ' + e.message); process.exit(1); }
