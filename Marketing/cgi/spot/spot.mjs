// Motion-Spot mit EINEM Befehl – ohne KI, ohne Claude. Nutzt die vorhandene Vorlage spot.html.
//
//   npm run spot -- neu 11                 legt ein Gerüst aus products.json an, jedes Mal eine andere Form
//   npm run spot -- neu 11 --regie         die KI entwirft den ganzen Ablauf selbst (eigene Dramaturgie + Texte)
//   npm run spot -- neu 11 --ki            Texte schreibt die lokale/kostenlose KI (FreeLLMAPI oder Ollama), mit Prüfung
//   npm run spot -- neu 11 --form duell    bestimmte Form: entdecken, vorkauf, gruende, duell, mischen, raetsel, suche
//                                          (Fotos, Name, Preis stehen schon drin, Hook + Texte füllst du aus)
//   npm run spot -- 11                     rendert die neueste Konfiguration für Produkt 11 (fertig mit Musik + Klängen)
//   npm run spot -- 11_mixer_mischen       rendert genau diese Datei (Name ohne .json oder voller Pfad)
//   npm run spot -- 11 --stills            nur Standbilder (schnell ansehen, bevor du das Video rendert)
//   npm run spot -- liste                  zeigt alle Konfigurationen
//   npm run spot -- formen                 zeigt alle Formen
//
// Ergebnis: Marketing/videos/geschnitten/<datei>_<JJJJMMTT>.mp4 und …_ohne_musik.mp4
// Vorher wird geprüft: Preis = products.json, alle Fotos vorhanden, keine Platzhalter mehr, Szenen ≤ 4 s.
// Braucht: Node ≥ 22, Chrome (oder Edge), ffmpeg, Python mit numpy (py / python3 / python).
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fuelle, regie } from './spot_ki.mjs';

const HIER = path.dirname(fileURLToPath(import.meta.url));
const STAMM = path.resolve(HIER, '../../..');
const MUSIK = path.join(STAMM, 'Marketing', 'musik');
const ZIEL = path.join(STAMM, 'Marketing', 'videos', 'geschnitten');
const PLATZHALTER = 'HIER_';

const arg = process.argv.slice(2);
const hat = (n) => arg.includes('--' + n);
const opt = (n, d) => { const i = arg.indexOf('--' + n); return i >= 0 ? arg[i + 1] : d; };
const raus = (msg) => { console.error('❌ ' + msg); process.exit(1); };

const produkte = () => {
  const d = JSON.parse(fs.readFileSync(path.join(STAMM, 'products.json'), 'utf8'));
  return Array.isArray(d) ? d : d.products;
};
const preisText = (p) => Number(p).toFixed(2).replace('.', ',') + ' €';
const ladeCfg = (f) => JSON.parse(fs.readFileSync(f, 'utf8').replace(/^﻿/, ''));

// ---------- Python finden (CLAUDE.md: "py" zuerst, "python" kann ohne numpy sein) ----------
function python() {
  for (const p of ['py', 'python3', 'python']) {
    const r = spawnSync(p, ['-c', 'import numpy'], { stdio: 'ignore', shell: false });
    if (r.status === 0) return p;
  }
  raus('Kein Python mit numpy gefunden (probiert: py, python3, python). Einmal: py -m pip install numpy');
}
function lauf(cmd, args, still = false) {
  const r = spawnSync(cmd, args, { cwd: STAMM, encoding: 'utf8', stdio: still ? ['ignore', 'pipe', 'pipe'] : 'inherit' });
  if (r.error) raus(`${cmd} nicht startbar: ${r.error.message}`);
  if (r.status !== 0) raus(`${cmd} ${args[0] || ''} ist gescheitert.${still ? '\n' + (r.stderr || r.stdout) : ''}`);
  return r.stdout || '';
}

// ---------- Konfiguration finden ----------
function alleCfgs() {
  return fs.readdirSync(HIER).filter(f => /^\d+_.*\.json$/.test(f)).map(f => path.join(HIER, f));
}
function findeCfg(wer) {
  if (fs.existsSync(wer) && wer.endsWith('.json')) return path.resolve(wer);
  const direkt = path.join(HIER, wer.endsWith('.json') ? wer : wer + '.json');
  if (fs.existsSync(direkt)) return direkt;
  if (/^\d+$/.test(wer)) {
    const k = alleCfgs().filter(f => path.basename(f).split('_')[0] === wer)
      .sort((a, b) => fs.statSync(b).mtimeMs - fs.statSync(a).mtimeMs);
    if (!k.length) raus(`Keine Konfiguration für Produkt ${wer}. Anlegen mit: npm run spot -- neu ${wer}`);
    if (k.length > 1) console.log(`ℹ️  ${k.length} Konfigurationen für ${wer}, nehme die neueste: ${path.basename(k[0])}\n   (andere: ${k.slice(1).map(f => path.basename(f, '.json')).join(', ')})`);
    return k[0];
  }
  raus(`Nicht gefunden: ${wer}. Übersicht: npm run spot -- liste`);
}

// ---------- neu: Gerüst aus products.json, in wechselnden Formen ----------
// Damit nicht jedes Video gleich aussieht: 7 Formen, wechselnde Farben/Hintergründe, Musik passend zur Kategorie.
// Ohne --form wird die Form gewählt, die es für dieses Produkt noch nicht gibt (sonst die am längsten nicht genutzte).
const FORMEN = {
  entdecken: 'Karte (oder Fotowand ab 5 Fotos) → Zahl → Haken → Preis',
  vorkauf: '„3 Dinge vor dem Kauf.“ → nummerierte Haken → Preis (wird gespeichert)',
  gruende: 'Karte → „3 Gründe“ → Haken → Preis',
  duell: '„Dies oder das“: Farben/Motive treten gegeneinander an (ab 2 Fotos)',
  mischen: 'Hütchenspiel mit 3 Farben, wo ist die gesuchte? (ab 3 Fotos)',
  raetsel: 'Zoom-Rätsel: Nahaufnahme, falsche Tipps werden weggekreuzt, Auflösung',
  suche: 'Karte → Suchfeld tippt eine Frage → Antwort Wort für Wort → Preis'
};
const PALETTE = [
  ['#2F6FB0', '#F1F3F6', '#DCE4EE'], ['#C7862E', '#F6F2EC', '#E7DDCF'], ['#D65A82', '#F7F1F2', '#EBDDE2'],
  ['#3F8F6B', '#EFF5F1', '#D8E8DE'], ['#6B4FB5', '#F3F1F8', '#E0DAEE'], ['#A8653A', '#F6F1EB', '#E8DCCD'],
  ['#2E8C9A', '#EEF6F7', '#D5E8EB'], ['#C2483B', '#F8F0EE', '#EDDAD6']
];
const STIMMUNG_KAT = { 'Beleuchtung': 'ruhig', 'Haushalt und Küche': 'lebhaft', 'Elektronik': 'klar', 'Körperpflege und Wellness': 'warm' };
const HOOK_IDEEN = ['Behauptung, die neugierig macht („Das hier ersetzt X.“)', 'Alltagsproblem („Nachts nie mehr …“)',
  'Wette/Spiel („Du darfst nur einen behalten.“)', 'Detail-Frage als Aussage („Niemand sieht, wofür das ist.“)'];

async function neu(id) {
  const p = produkte().find(x => Number(x.id) === Number(id));
  if (!p) raus(`Produkt ${id} gibt es nicht in products.json`);
  if (p.inStock === false) console.log('⚠️  Produkt steht auf inStock: false – trotzdem Gerüst angelegt.');
  const fotos = (p.colors || []).filter(c => c.image && fs.existsSync(path.join(STAMM, c.image))).map(c => [c.name, c.image]);
  const haupt = fotos[0]?.[1] || p.image;
  if (!haupt || !fs.existsSync(path.join(STAMM, haupt))) raus(`Kein vorhandenes Foto für Produkt ${id} gefunden.`);

  // Welche Formen gehen mit diesen Fotos?
  const moeglich = Object.keys(FORMEN).filter(f => (f !== 'duell' || fotos.length >= 2) && (f !== 'mischen' || fotos.length >= 3));
  let form = opt('form', null);
  if (form && !FORMEN[form]) raus(`Form "${form}" gibt es nicht. Möglich: ${Object.keys(FORMEN).join(', ')}`);
  if (form && !moeglich.includes(form)) raus(`Form "${form}" braucht mehr Fotos (Produkt ${id} hat ${fotos.length} Farbfotos).`);
  const vorhanden = alleCfgs().filter(f => path.basename(f).split('_')[0] === String(id))
    .map(f => { try { return [ladeCfg(f).form || path.basename(f, '.json').split('_').pop(), fs.statSync(f).mtimeMs]; } catch { return null; } })
    .filter(Boolean);
  if (!form) {
    const neuGenutzt = moeglich.filter(f => !vorhanden.some(([v]) => v === f));
    const pool = neuGenutzt.length ? neuGenutzt : moeglich.sort((a, b) =>
      Math.max(0, ...vorhanden.filter(([v]) => v === a).map(([, t]) => t)) - Math.max(0, ...vorhanden.filter(([v]) => v === b).map(([, t]) => t))).slice(0, 2);
    form = pool[Math.floor(Math.random() * pool.length)];
  }

  const kurz = p.slug.split('-').slice(0, 3).join('-');
  let datei = path.join(HIER, `${id}_${kurz}_${form}.json`);
  for (let n = 2; fs.existsSync(datei) && !hat('ueberschreiben'); n++) datei = path.join(HIER, `${id}_${kurz}_${form}${n}.json`);

  const kurzName = p.name.length > 34 ? p.name.split(' ').slice(0, 4).join(' ') : p.name;
  const H = PLATZHALTER;
  const karte = (sofort = true, dauer = 3.2) => ({ typ: 'karte', dauer, ...(sofort ? { sofort: true } : {}), foto: haupt, name: kurzName,
    nutzen: H + 'kurzer Satz aus der Beschreibung', tap: sofort ? 1.6 : 0.9 });
  const ende = { typ: 'ende', dauer: 2.6, wort: p.name, preis: preisText(p.price) };
  const farbZahl = fotos.length >= 2 ? [{ typ: 'zahl', dauer: 1.6, wert: fotos.length, label: `Farben|${fotos.map(f => f[0]).join(' · ').slice(0, 40)}`, zaehl: 0.9 }] : [];
  let oben = H + 'Hook: Aussage mit offener Frage, max 6 Wörter, ohne Preis';
  let szenen;

  if (form === 'entdecken') {
    szenen = [...(fotos.length >= 5 ? [{ typ: 'galerie', dauer: 3.0, held: 0, held_ab: 1.9, fotos: fotos.slice(0, 9) }, karte(false, 2.0)] : [karte()]),
      ...farbZahl, { typ: 'nutzen', dauer: 2.0, zeilen: [H + 'Punkt 1 (max 30 Zeichen)', H + 'Punkt 2'] }, ende];
  } else if (form === 'vorkauf') {
    oben = '3 Dinge vor dem Kauf.';
    szenen = [karte(), { typ: 'nutzen', dauer: 2.2, takt: 0.38, zeilen: ['1. ' + H + 'ehrliche Angabe', '2. ' + H + 'ehrliche Angabe', '3. ' + H + 'auch Einschränkungen, falls in products.json'] }, ende];
  } else if (form === 'gruende') {
    szenen = [karte(), { typ: 'zahl', dauer: 1.6, wert: 3, label: 'Gründe', zaehl: 0.7 },
      { typ: 'nutzen', dauer: 2.2, takt: 0.38, zeilen: [H + 'Grund 1', H + 'Grund 2', H + 'Grund 3'] }, ende];
  } else if (form === 'duell') {
    oben = 'Du darfst nur eine Farbe behalten.';
    const runden = [];
    for (let i = 0; i + 1 < fotos.length && runden.length < 3; i += 2)
      runden.push({ typ: 'duell', dauer: 2.0, links: fotos[i], rechts: fotos[i + 1], frage: `Runde ${runden.length + 1}` });
    if (runden.length === 1 && fotos.length === 3) runden.push({ typ: 'duell', dauer: 2.0, links: fotos[2], rechts: fotos[0], frage: 'Runde 2' });
    // nur eine Runde (2 Fotos) wäre zu kurz → Haken-Zeilen dazu
    szenen = [...runden, ...farbZahl, ...(runden.length < 2 ? [{ typ: 'nutzen', dauer: 2.0, zeilen: [H + 'Punkt 1', H + 'Punkt 2'] }] : []), ende];
  } else if (form === 'mischen') {
    const z = Math.floor(Math.random() * 3);
    oben = `Behalt ${fotos[z][0]} im Blick.`;
    szenen = [{ typ: 'mischen', dauer: 6.6, karten: fotos.slice(0, 3).map(f => [f[0], f[1], [50, 48], 1.2]), ziel: z, zu: 1.3,
      tausch: [[1, 2], [0, 1], [2, 0], [0, 1], [1, 2]], tausch_ab: 1.75, tausch_dauer: 0.42,
      frage: `Wo ist ${fotos[z][0]}?`, danach: 'Hattest du es?', schnitte: [[0, 1.0, 0, 0], [3.11, 1.1, 0, 10], [4.75, 1.0, 0, -15]] },
      { typ: 'nutzen', dauer: 2.1, takt: 0.38, zeilen: [H + 'Punkt 1', H + 'Punkt 2'] }, ende];
  } else if (form === 'raetsel') {
    szenen = [{ typ: 'raetsel', dauer: 4.0, foto: haupt, fokus: [50, 45], zoom: [3.2, 2.2], aufloesung: 3.0,
      tipps: [[H + 'eindeutig falscher Tipp?', 0.75, 1.3], [H + 'zweiter falscher Tipp?', 1.55, 2.15]],
      antwort: H + '*Antwort* (Akzent mit Sternchen)' },
      { typ: 'nutzen', dauer: 2.1, takt: 0.38, zeilen: [H + 'Punkt 1', H + 'Punkt 2'] }, ende];
    oben = H + 'Rätselfrage zu einem Detail, z. B. „Wofür ist dieser Knopf?“';
  } else if (form === 'suche') {
    szenen = [karte(true, 2.4), { typ: 'suche', dauer: 2.0, text: H + 'suchbegriff klein', platzhalter: 'Suchen', status: H + 'kurze Frage?', cps: 14 },
      { typ: 'typo', dauer: 1.8, text: H + 'Antwort Zeile 1|Zeile 2 mit *Akzent*', klein: true, takt: 0.16 },
      { typ: 'nutzen', dauer: 2.0, zeilen: [H + 'Punkt 1', H + 'Punkt 2'] }, ende];
  }

  const [farbe, hg1, hg2] = PALETTE[Math.floor(Math.random() * PALETTE.length)];
  const cfg = {
    _hinweis: `Form "${form}" (${FORMEN[form]}). Gerüst aus products.json (${new Date().toISOString().slice(0, 10)}). Beschreibung: ${p.description || '-'}` +
      (p.features ? ` | Merkmale: ${p.features.join('; ')}` : '') + ` – Texte NUR daraus, nichts erfinden. Hook-Ideen: ${HOOK_IDEEN.join(' / ')}.` +
      (form === 'raetsel' ? ' fokus = [x%, y%] des Details im Foto, mit --stills prüfen.' : ''),
    form,
    wort: (() => { const w = p.name.split(' '); const i = w.findIndex(x => /^(mit|für|und|aus)$/i.test(x)); return i > 0 ? w[i - 1] : w[w.length - 1]; })(),
    oben,
    farbe,
    hintergrund: [hg1, hg2],
    stimmung: form === 'duell' || form === 'mischen' ? 'lebhaft' : (STIMMUNG_KAT[p.category] || 'klar'),
    szenen
  };
  let kiInfo = null;
  if (hat('regie')) {
    console.log('🎬 KI entwirft einen eigenen Ablauf (Bausteine, Reihenfolge, Texte)…');
    const r = await regie(p, fotos, haupt);
    if (r.fehler) {
      console.log(`⚠️  Regie-Entwurf nicht brauchbar (${r.fehler}). Nehme Form "${form}" und lasse nur die Texte schreiben.`);
    } else {
      form = 'regie';
      datei = path.join(HIER, `${id}_${kurz}_regie.json`);
      for (let n = 2; fs.existsSync(datei); n++) datei = path.join(HIER, `${id}_${kurz}_regie${n}.json`);
      cfg.form = 'regie'; cfg.oben = r.oben; cfg.szenen = [...r.szenen, ende]; cfg.stimmung = ['lebhaft', 'klar', cfg.stimmung][Math.floor(Math.random() * 3)];
      cfg._hinweis = `Regie-Entwurf der KI (${r.von}): ${r.idee} | Fakten: ${p.description || '-'}${p.features ? ' | ' + p.features.join('; ') : ''}`;
      console.log(`🎬 ${r.szenen.map(x => x.typ).join(' → ')} → ende   (${r.von})`);
      if (r.idee) console.log(`   Idee: ${r.idee}`);
    }
  }
  if (hat('ki') || (hat('regie') && JSON.stringify(cfg).includes(H))) {
    // für mehr Abwechslung auch feste Hooks (Duell, Mischen) von der KI neu schreiben lassen, „3 Dinge vor dem Kauf.“ bleibt
    if (form !== 'vorkauf' && form !== 'regie') cfg.oben = H + 'Hook: Aussage mit offener Frage, max 6 Wörter, ohne Preis';
    console.log('🤖 KI schreibt die Texte (FreeLLMAPI oder Ollama, bis ~1 Min.)…');
    kiInfo = await fuelle(cfg, p, H);
    cfg._hinweis += ` | Texte: KI-Entwurf (${kiInfo.von || 'keine Antwort'}), vor dem Rendern lesen.`;
  }
  fs.writeFileSync(datei, JSON.stringify(cfg, null, 2) + '\n', 'utf8');
  const name = path.basename(datei, '.json');
  if (kiInfo) {
    console.log(`🤖 ${kiInfo.gefuellt} Texte gefüllt${kiInfo.von ? ' von ' + kiInfo.von : ''}.`);
    if (kiInfo.offen.length) console.log(`⚠️  ${kiInfo.offen.length} Stellen offen (KI-Text fiel durch die Prüfung${kiInfo.fehler ? ': ' + kiInfo.fehler : ''}) → selbst ausfüllen oder nochmal mit --ki.`);
    console.log(`   Hook: ${cfg.oben}`);
  }
  console.log(`✅ angelegt: ${path.relative(STAMM, datei)}   Form: ${form} – ${FORMEN[form] || 'eigener Ablauf der KI'}`);
  console.log(`   Andere Form: npm run spot -- neu ${id} --form <${moeglich.join('|')}>`);
  console.log(`   ${JSON.stringify(cfg).includes(H) ? `Jetzt öffnen und alles mit "${H}" ersetzen.` : 'Texte einmal lesen (Fakten stimmen?).'} Dann: npm run spot -- ${name} --stills   ·   npm run spot -- ${name}`);
}

// ---------- Prüfen vor dem Rendern ----------
function pruefe(datei, cfg) {
  const fehler = [];
  const txt = JSON.stringify(cfg);
  if (txt.includes(PLATZHALTER)) fehler.push(`Es stehen noch Platzhalter "${PLATZHALTER}…" drin.`);
  const id = Number(path.basename(datei).split('_')[0]);
  const p = produkte().find(x => Number(x.id) === id);
  if (!p) fehler.push(`Produkt ${id} (aus dem Dateinamen) gibt es nicht in products.json.`);
  const sz = cfg.szenen || [];
  if (!sz.length) fehler.push('Keine Szenen.');
  for (const s of sz) {
    if (s.typ === 'ende' && p && s.preis && s.preis !== preisText(p.price))
      fehler.push(`Preis in der Endkarte "${s.preis}" ≠ products.json "${preisText(p.price)}".`);
    const fotos = [s.foto, s.links?.[1], s.rechts?.[1], ...(s.fotos || []).map(f => f[1]), ...(s.karten || []).map(k => k[1])].filter(Boolean);
    for (const f of fotos) if (!fs.existsSync(path.join(STAMM, f))) fehler.push(`Foto fehlt: ${f}`);
    if (!s.schnitte && !s.kamera && s.dauer > 4.01) fehler.push(`Szene "${s.typ}" ist ${s.dauer} s lang (Regel: höchstens 4 s ohne Schnitt).`);
  }
  if (p && p.inStock === false) console.log('⚠️  Produkt steht auf inStock: false (nicht lieferbar). Video nicht posten.');
  const t = sz.reduce((a, s) => a + (s.dauer || 0), 0);
  if (t > 15) console.log(`⚠️  Gesamtlänge ${t.toFixed(1)} s – Spots sind sonst 10–13 s.`);
  if (fehler.length) raus('Konfiguration nicht bereit:\n   - ' + fehler.join('\n   - '));
  return { id, dauer: t };
}

// ---------- Rendern ----------
function rendern(datei) {
  const cfg = ladeCfg(datei);
  const { dauer } = pruefe(datei, cfg);
  const name = path.basename(datei, '.json');
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), `maios-spot-${name}-`));
  const render = path.join(HIER, 'render_spot.mjs');
  const [maj] = process.versions.node.split('.').map(Number);
  if (maj < 22) raus(`Node ${process.version} ist zu alt fürs Rendern (braucht ≥ 22, eingebautes WebSocket).`);

  if (hat('stills')) {
    const ts = [0, 0.5, 1.5]; let a = 0;
    for (const s of cfg.szenen) { ts.push(+(a + s.dauer * 0.6).toFixed(2)); a += s.dauer; }
    ts.push(+(a - 0.1).toFixed(2));
    lauf(process.execPath, [render, datei, '--stills', [...new Set(ts)].join(','), '--dir', tmp]);
    // Übersicht: alle Standbilder nebeneinander (ohne -pattern_type glob, das kann ffmpeg unter Windows nicht)
    const bogen = path.join(tmp, 'bogen.jpg');
    const bilder = fs.readdirSync(tmp).filter(f => /^still_.*\.jpg$/.test(f)).sort((a, b) => parseFloat(a.slice(6)) - parseFloat(b.slice(6)));
    const ein = bilder.flatMap(f => ['-i', path.join(tmp, f)]);
    const filt = bilder.map((_, i) => `[${i}:v]scale=270:-2[s${i}]`).join(';') + ';' + bilder.map((_, i) => `[s${i}]`).join('') + `hstack=inputs=${bilder.length}`;
    if (bilder.length > 1) spawnSync('ffmpeg', ['-v', 'error', '-y', ...ein, '-filter_complex', filt, '-frames:v', '1', bogen], { stdio: 'ignore' });
    console.log(`\n✅ Standbilder: ${tmp}${fs.existsSync(bogen) ? `\n   Übersicht:   ${bogen}` : ''}`);
    return;
  }

  const py = python();
  console.log(`\n▶ 1/4 Bild rendern (${dauer.toFixed(1)} s Video, dauert etwa ${Math.ceil(dauer * 3)} s)…`);
  const bild = path.join(tmp, 'x_bild.mp4');
  lauf(process.execPath, [render, datei, '--out', bild]);
  const events = bild.replace(/\.mp4$/, '.events.json');
  const echteDauer = JSON.parse(fs.readFileSync(events, 'utf8')).dauer;

  const datum = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  fs.mkdirSync(ZIEL, { recursive: true });
  const fertig = path.join(ZIEL, `${name}_${datum}.mp4`);
  const stumm = fertig.replace(/\.mp4$/, '_ohne_musik.mp4');

  if (hat('ohne-ton')) {
    lauf('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', bild, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest',
      '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', stumm]);
    console.log(`\n✅ fertig (ohne Ton): ${path.relative(STAMM, stumm)}`);
    return;
  }

  console.log('▶ 2/4 Musik wählen…');
  if (!fs.existsSync(path.join(MUSIK, 'analyse.json'))) {
    console.log('   (einmalig: Musik vermessen, ~1 Min.)');
    lauf(py, [path.join(HIER, 'musik.py'), 'analyse']);
  }
  const stimmung = opt('stimmung', cfg.stimmung || 'klar');
  // Abwechslung: je Stimmung zwei passende Stücke, zufällig eins davon (mit --stueck festlegbar)
  const STUECKE = { lebhaft: ['bright_pop_128bpm.mp3', 'upbeat_house_124bpm.mp3'], klar: ['clean_minimal_112bpm.mp3', 'bright_pop_128bpm.mp3'],
    ruhig: ['lofi_chill_88bpm.mp3', 'cinematic_soft_96bpm.mp3'], warm: ['cinematic_soft_96bpm.mp3', 'lofi_chill_88bpm.mp3'],
    filmisch: ['upbeat_house_124bpm.mp3', 'cinematic_soft_96bpm.mp3'] };
  const wahl = (STUECKE[stimmung] || []).filter(f => fs.existsSync(path.join(MUSIK, f)));
  const stueck = opt('stueck', wahl.length ? wahl[Math.floor(Math.random() * wahl.length)] : null);
  const w = JSON.parse(lauf(py, [path.join(HIER, 'musik.py'), 'wahl', '--dauer', String(echteDauer), '--stimmung', stimmung, ...(stueck ? ['--stueck', stueck] : [])], true));
  console.log(`   ${w.stueck} ab ${w.musik_ab_s} s (${stimmung})`);

  console.log('▶ 3/4 Ton bauen (Musik + Klicks auf die Animation)…');
  const ton = path.join(tmp, 'x_ton.wav');
  lauf(py, [path.join(HIER, 'spot_ton.py'), events, path.join(MUSIK, w.stueck), ton, '--musik-ab', String(w.musik_ab_s), '--musik-db', String(w.musik_db)]);

  console.log('▶ 4/4 Zusammenfügen + prüfen…');
  lauf(py, [path.join(STAMM, 'Marketing', 'cgi', 'lib', 'finish.py'), bild, ton, fertig, '--titel', '0.8']);
  lauf('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', bild, '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-shortest',
    '-c:v', 'libx264', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', stumm]);
  const check = path.join(tmp, 'check');
  spawnSync(py, [path.join(HIER, 'ton_check.py'), fertig, check, '--events', events], { cwd: STAMM, stdio: 'inherit' });

  const mb = fs.statSync(fertig).size / 1048576;
  console.log(`\n✅ fertig: ${path.relative(STAMM, fertig)}  (${mb.toFixed(1)} MB${mb > 10 ? ' ⚠️ über 10 MB' : ''})`);
  console.log(`   ohne Musik: ${path.relative(STAMM, stumm)}`);
  console.log(`   Arbeitsdateien: ${tmp}`);
  console.log('   Vor dem Posten: Video einmal ansehen, Caption mit "Werbung", Preis gegen products.json.');
}

// ---------- Start ----------
const [was, wer] = arg.filter((a, i) => !a.startsWith('--') && !['--stimmung', '--form', '--stueck'].includes(arg[i - 1]));
if (!was) {
  console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(0, 17).map(z => z.replace(/^\/\/ ?/, '')).join('\n'));
  process.exit(0);
}
if (was === 'formen') {
  for (const [f, t] of Object.entries(FORMEN)) console.log(`${f.padEnd(10)} ${t}`);
} else if (was === 'liste') {
  for (const f of alleCfgs().sort()) {
    let o = ''; try { o = ladeCfg(f).oben || ''; } catch { o = '(kaputtes JSON)'; }
    console.log(`${path.basename(f, '.json').padEnd(40)} ${o}`);
  }
} else if (was === 'neu') {
  if (!wer) raus('Welche Produkt-ID? z. B.: npm run spot -- neu 11');
  await neu(wer);
} else {
  rendern(findeCfg(was));
}
