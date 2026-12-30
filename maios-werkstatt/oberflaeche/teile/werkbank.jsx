// Rechte Seite: Vorschau, Änderungen, Dateien, Befehle.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { stand, bank, vorschau, projekt, imShop, git, holt, eigene, offen, aenderungen, takt, gewaehlt, waehlt, seitenPfad, seitenFehler, dateiAuf, befehle, entwurf, seite, tu, sag, waehleStelle, nimmZurueck, zeigeBank, geheZu, neuZeichnen, oeffneDatei, starteBefehl } from '../zustand.js';
import { rufe, beiEreignis } from '../bruecke.js';
import { Symbol } from '../symbole.jsx';
import { Block, Zahl } from '../unterschied.jsx';
import { Umschalter, Sicher } from './bausteine.jsx';
import { NeuerStand } from './neuer-stand.jsx';

const REITER = [['vorschau', 'Vorschau', 'auge'], ['aenderungen', 'Änderungen', 'git'], ['dateien', 'Dateien', 'blatt'], ['befehle', 'Befehle', 'befehl']];

export function Werkbank() {
  const b = bank.value, zieh = (e) => {
    e.preventDefault(); const x = e.clientX, w = document.querySelector('.werkbank').offsetWidth, f = (m) => { bank.value = { ...bank.value, breite: Math.max(340, Math.min(window.innerWidth - 420, w + x - m.clientX)) }; }, ende = () => { window.removeEventListener('pointermove', f); window.removeEventListener('pointerup', ende); document.body.classList.remove('zieht'); };
    document.body.classList.add('zieht'); window.addEventListener('pointermove', f); window.addEventListener('pointerup', ende);
  };
  const n = git.value.da ? eigene.value.length : aenderungen.value.length;
  return <aside class="werkbank" style={b.breite ? { width: b.breite } : undefined} aria-label="Werkbank"><div class="griff" onPointerDown={zieh} role="separator" aria-orientation="vertical" />
    <header class="bank-kopf"><div role="tablist">{REITER.map(([id, name, s]) => <button key={id} role="tab" aria-selected={b.reiter === id} onClick={() => zeigeBank(id)}><Symbol n={s} g={14} />{name}{id === 'aenderungen' && n > 0 && <i class="anzahl mono">{n}</i>}</button>)}</div><button class="knopf-rund" aria-label="Werkbank schließen" onClick={() => { bank.value = { ...b, offen: false }; }}><Symbol n="kreuz" g={13} /></button></header>
    <div class="bank-innen">{b.reiter === 'vorschau' ? <Vorschau /> : b.reiter === 'aenderungen' ? <Aenderungen /> : b.reiter === 'dateien' ? <Dateien /> : <Befehle />}</div></aside>;
}

// ── Vorschau ─────────────────────────────────────────────────────────────
// In VS Code steht sie in einem eigenen Reiter. Was man dort antippt, geht an die Seitenleiste.
const ALLEIN = document.body.dataset.ansicht === 'vorschau';
if (ALLEIN && document.body.dataset.pfad) seitenPfad.value = document.body.dataset.pfad;
const starten = async () => { const s = await tu('vorschauStarte'); if (s) vorschau.value = s; };
const GERAETE = [{ id: 'handy', name: 'Handy', symbol: 'handy' }, { id: 'rechner', name: 'Computer', symbol: 'rechner' }];
function Vorschau() {
  const v = vorschau.value, rahmen = useRef(null), feld = useRef(null), [geraet, setGeraet] = useState('handy'), [platz, setPlatz] = useState({ b: 400, h: 500 }), [adresse, setAdresse] = useState(seitenPfad.value), [neu, setNeu] = useState(0), [da, setDa] = useState('');
  const start = useMemo(() => (v && v.laeuft ? v.adresse + seitenPfad.peek() : null), [v && v.adresse, v && v.laeuft, neu]);
  useEffect(() => { if (projekt.value && (!v || (!v.laeuft && !v.startet && !v.meldung))) starten(); }, [projekt.value && projekt.value.ordner]);
  useEffect(() => { const r = new ResizeObserver(([e]) => setPlatz({ b: e.contentRect.width, h: e.contentRect.height })); if (feld.current) r.observe(feld.current); return () => r.disconnect(); }, [Boolean(start)]);
  useEffect(() => {
    if (!v || !v.adresse) return undefined;
    const f = (e) => {
      if (e.origin !== v.adresse || !e.data || e.data.werkstatt !== 1) return; const d = e.data;
      if (d.art === 'seite') { seitenPfad.value = d.pfad; setAdresse(d.pfad); seitenFehler.value = []; if (waehlt.value) zu({ art: 'waehlen', an: true }); } else if (d.art === 'fehler') { if (seitenFehler.value.length < 6) seitenFehler.value = [...seitenFehler.value, { ...d.fehler, seite: d.seite }]; } else if (d.art === 'gewaehlt') { waehlt.value = false; if (ALLEIN) tu('gewaehlt', { stelle: d.stelle }); else waehleStelle(d.stelle); } else if (d.art === 'waehlen_aus') waehlt.value = false;
    };
    window.addEventListener('message', f); const ab = beiEreignis((e) => { if (e.art === 'vorschau_neu') zu({ art: 'neu', dateien: e.dateien }); else if (e.art === 'geh') gehe(e.pfad); });
    return () => { window.removeEventListener('message', f); ab(); };
  }, [v && v.adresse]);
  const zu = (m) => { const w = rahmen.current && rahmen.current.contentWindow; if (w && v && v.adresse) w.postMessage({ werkstatt: 1, ...m }, v.adresse); };
  const gehe = (p) => { let x = p.trim(); if (!x.startsWith('/')) x = `/${x}`; seitenPfad.value = x; setAdresse(x); if (rahmen.current) zu({ art: 'geh', pfad: x }); };
  if (!projekt.value) return <p class="bank-leer">Öffne zuerst den Projektordner.</p>;
  const w = geraet === 'handy' ? 390 : 1280, frei = platz.b - (geraet === 'handy' ? 24 : 0), f = Math.min(1, frei / w), h = Math.max(300, (platz.h - (geraet === 'handy' ? 24 : 0)) / f), hoehe = geraet === 'handy' ? Math.min(844, h) : h, kaputt = v && v.meldung && !v.laeuft;
  return <div class="vorschau">
    <div class="vorschau-leiste"><button class="knopf-rund" aria-label="Zurück" onClick={() => zu({ art: 'zurueck' })}><Symbol n="links" g={14} /></button><button class="knopf-rund" aria-label="Neu laden" onClick={() => setNeu(neu + 1)}><Symbol n="neu" g={14} /></button>
      <form onSubmit={(e) => { e.preventDefault(); gehe(adresse); }}><input type="text" class="mono" aria-label="Seite" spellcheck={false} value={adresse} onInput={(e) => setAdresse(e.currentTarget.value)} onFocus={(e) => e.currentTarget.select()} /></form>
      <button class={`knopf-rand klein ${waehlt.value ? 'an' : ''}`} aria-pressed={waehlt.value} title="Stelle antippen, die geändert werden soll" disabled={!start} onClick={() => { waehlt.value = !waehlt.value; zu({ art: 'waehlen', an: waehlt.value }); }}><Symbol n="ziel" g={14} />Antippen</button>
      <Umschalter name="Gerät" wert={geraet} wahl={GERAETE.map((g) => ({ ...g, titel: g.name, name: '' }))} setze={(g) => { setGeraet(g); zu({ art: 'geraet', geraet: g }); }} /><button class="knopf-rund" aria-label="Im Browser öffnen" disabled={!start} onClick={() => tu('oeffne', { adresse: v.adresse + seitenPfad.value })}><Symbol n="raus" g={14} /></button></div>
    {seitenFehler.value.length > 0 && <div class="vorschau-fehler"><p><Symbol n="achtung" g={14} />{seitenFehler.value.length === 1 ? 'Ein Fehler auf dieser Seite' : `${seitenFehler.value.length} Fehler auf dieser Seite`}<small class="mono" title={seitenFehler.value[0].text}>{seitenFehler.value[0].text}{seitenFehler.value[0].datei ? ` (${seitenFehler.value[0].datei}${seitenFehler.value[0].zeile ? `:${seitenFehler.value[0].zeile}` : ''})` : ''}</small></p><button class="knopf-rand klein" onClick={() => behebe(seitenFehler.value)}>Beheben lassen</button></div>}
    {start ? <div class={`vorschau-feld ${geraet}`} ref={feld}><div class="vorschau-rahmen" style={{ width: w * f, height: hoehe * f }}>{da !== `${start}${neu}` && <p class="vorschau-laedt">Seite lädt …</p>}<iframe key={`${start}${neu}`} class={da === `${start}${neu}` ? 'da' : ''} name={geraet} ref={rahmen} src={start} title="Vorschau" onLoad={() => setDa(`${start}${neu}`)} style={{ width: w, height: hoehe, transform: `scale(${f})` }} /></div></div>
      : kaputt ? <div class="bank-leer"><p><b>Die Vorschau startet nicht.</b></p><pre class="ausgabe mono">{v.meldung}</pre><div class="reihe"><button class="knopf-rand klein" onClick={() => tu('vorschauStarte')}><Symbol n="neu" g={14} />Noch einmal</button><button class="knopf-text klein" onClick={() => behebe([{ text: v.meldung }])}>Beheben lassen</button></div></div>
        : <div class="bank-leer"><p>{imShop.value ? 'Der Shop wird gestartet …' : 'Die Vorschau wird gestartet …'}</p>{imShop.value && <p class="klein-text">Beim ersten Mal kann das eine halbe Minute dauern.</p>}</div>}
    {v && v.laeuft && v.meldung && <p class="vorschau-notiz">{v.meldung}</p>}
  </div>;
}
function behebe(l) {
  const t = `Auf der Seite ${seitenPfad.value} gibt es ${l.length === 1 ? 'diesen Fehler' : 'diese Fehler'}. Finde die Ursache und behebe sie:\n${l.map((f) => `${f.text}${f.datei ? ` (${f.datei}${f.zeile ? `:${f.zeile}` : ''})` : ''}`).join('\n')}`;
  seitenFehler.value = []; if (ALLEIN) { tu('behebe', { text: t }); return; }
  if (seite.value.name !== 'auftrag') geheZu('start'); entwurf.value = { ...entwurf.value, text: t, karte: null }; setTimeout(() => { const f = document.querySelector('.zettel textarea'); if (f) f.focus(); }, 40);
}

// In VS Code steht die Vorschau in einem eigenen Reiter neben dem Code.
export const NurVorschau = () => <div class="rahmen in-vscode nur-vorschau">{stand.value && <Vorschau />}</div>;

// ── Änderungen ───────────────────────────────────────────────────────────
function Aenderungen() {
  takt.value;
  const a = offen.value && !offen.value.karte ? offen.value : null, l = aenderungen.value, [wo, setWo] = useState(bank.value.wo || (a && l.length ? 'auftrag' : 'git'));
  useEffect(() => { if (bank.value.wo) { setWo(bank.value.wo); bank.value = { ...bank.value, wo: null }; } }, [bank.value.um]);
  if (a && !git.value.da) return <div class="aenderungen"><ImAuftrag a={a} l={l} /></div>; // ein Ordner ohne Git, zum Beispiel ein neues Projekt
  return <div class="aenderungen"><div class="bank-leiste"><Umschalter name="Welche Änderungen" wert={a ? wo : 'git'} wahl={[...(a ? [{ id: 'auftrag', name: `Dieser Auftrag${l.length ? ` (${l.length})` : ''}` }] : []), { id: 'git', name: `Noch nicht gespeichert${eigene.value.length ? ` (${eigene.value.length})` : ''}` }]} setze={setWo} /></div>{a && wo === 'auftrag' ? <ImAuftrag a={a} l={l} /> : <InGit />}</div>;
}
function ImAuftrag({ a, l }) {
  const ref = useRef(null);
  useEffect(() => { const d = bank.value.datei; if (!d || !ref.current) return; const x = [...ref.current.querySelectorAll('[data-datei]')].find((y) => y.dataset.datei === d); if (x) { x.open = true; x.scrollIntoView({ block: 'start' }); } }, [bank.value.um, l]);
  if (!l.length) return <p class="bank-leer">{a.laeuft ? 'Hier erscheint jede Änderung, sobald sie gemacht ist.' : 'In diesem Auftrag wurde nichts geändert.'}</p>;
  return <div class="unterschiede" ref={ref}>{l.map((d) => <details key={d.datei} data-datei={d.datei} open><summary><Symbol n="weiter" g={11} /><span class="mono">{d.datei}</span>{d.fremd ? <small title="Zum Beispiel durch den neuesten Stand von GitHub. Damit davon nichts verloren geht, lässt sich hier nur Stelle für Stelle zurücknehmen.">auch woanders geändert</small> : d.art === 'neu' && <small>neu</small>}<Zahl plus={d.plus} minus={d.minus} /><button class="knopf-text klein" onClick={(e) => { e.preventDefault(); oeffneDatei(d.datei, d.bloecke && d.bloecke[0] ? d.bloecke[0].neuAb : null); }}>Öffnen</button>{!a.laeuft && !d.fremd && <Sicher class="knopf-text klein" tun={() => nimmZurueck({ datei: d.datei })}>Zurück</Sicher>}</summary>{(d.bloecke || []).slice(0, 60).map((b, i) => <Block key={i} b={b} datei={d.datei} zurueck={!a.laeuft && (d.fremd || d.bloecke.length > 1) ? () => nimmZurueck({ datei: d.datei, block: i }) : null} />)}</details>)}{!a.laeuft && <Sicher class="knopf-rand klein" frage="Wirklich alles zurücknehmen?" tun={() => nimmZurueck({})}><Symbol n="zurueck" g={14} />Alles aus diesem Auftrag zurücknehmen</Sicher>}</div>;
}
function InGit() {
  const g = git.value, [wahl, setWahl] = useState({}), [mehr, setMehr] = useState(null), [text, setText] = useState(''), [denkt, setDenkt] = useState(false), [laeuft, setLaeuft] = useState(null), [auf, setAuf] = useState({});
  // Aus einem Auftrag heraus: nur dessen Dateien ankreuzen, was sonst noch offen ist, gehört nicht dazu.
  useEffect(() => { const n = bank.value.nur; if (!n) return; setWahl(Object.fromEntries(g.dateien.map((d) => [d.datei, n.includes(d.datei)]))); bank.value = { ...bank.value, nur: null }; }, [bank.value.um]);
  if (!g.da) return <p class="bank-leer">{g.grund || 'Der Ordner ist noch kein Git-Projekt.'}</p>;
  // Von selbst angekreuzt ist nur, was in der Werkstatt geändert wurde. Alte Fotos oder Berichte, die sonst noch im Ordner liegen, kämen sonst mit auf GitHub.
  const dran = (d) => d.art !== 'konflikt' && (wahl[d.datei] ?? Boolean(d.eigen)), an = g.dateien.filter(dran).map((d) => d.datei), andere = g.dateien.filter((d) => !d.eigen), alle = mehr ?? (!eigene.value.length && andere.length <= 12);
  const zeile = (d) => <li key={d.datei}><div><input type="checkbox" aria-label={`${d.datei} speichern`} checked={dran(d)} disabled={d.art === 'konflikt'} onChange={() => setWahl({ ...wahl, [d.datei]: !dran(d) })} /><button onClick={() => zeige(d.datei)} aria-expanded={Boolean(auf[d.datei])}><span class="mono">{d.datei}</span><small>{{ neu: 'neu', weg: 'gelöscht', umbenannt: 'umbenannt', konflikt: 'Konflikt', geaendert: '' }[d.art]}</small></button></div>{auf[d.datei] && auf[d.datei].bloecke.slice(0, 40).map((b, i) => <Block key={i} b={b} datei={d.datei} />)}</li>;
  const zeige = async (d) => { if (auf[d]) { setAuf({ ...auf, [d]: null }); return; } const x = await tu('gitDiff', { datei: d }); if (x) setAuf((y) => ({ ...y, [d]: x })); };
  const speichere = async () => { setLaeuft('speichern'); const r = await tu('gitSpeichere', { dateien: an, text }); setLaeuft(null); if (r) { setText(''); setAuf({}); setWahl({}); sag('Gespeichert. Hochladen kannst du es darunter.', 'ok'); } };
  return <div class="git">
    {seite.value.name !== 'start' && <NeuerStand />}
    <div class="git-kopf mono"><Symbol n="git" g={13} /><span>{g.zweig || 'ohne Zweig'}</span>{g.letzter && <small title={g.letzter.text}>zuletzt: {g.letzter.text}</small>}</div>
    {g.aufMain && <p class="hinweis"><Symbol n="schloss" g={14} />Du bist auf „{g.zweig}“, dem Stand, der live ist. Hier speichert die Werkstatt nichts. Wechsle zuerst auf einen anderen Zweig.</p>}
    {eigene.value.length > 0 ? <ul class="git-liste">{eigene.value.map(zeile)}</ul> : <p class="bank-leer">{andere.length ? 'Alles aus der Werkstatt ist gespeichert.' : 'Alles gespeichert.'}</p>}
    {andere.length > 0 && <div class="git-andere"><button aria-expanded={alle} onClick={() => setMehr(!alle)}><Symbol n="weiter" g={11} />Andere Dateien<i class="anzahl mono">{andere.length}</i></button>{alle && <><p>Nicht in der Werkstatt geändert. Kreuz an, was trotzdem mit soll.</p><ul class="git-liste">{andere.slice(0, 500).map(zeile)}</ul></>}</div>}
    {(eigene.value.length > 0 || an.length > 0) && !g.aufMain && <div class="git-speichern"><div class="feld-knopf"><input type="text" maxlength="100" placeholder="Was ist jetzt anders?" aria-label="Beschreibung" value={text} onInput={(e) => setText(e.currentTarget.value)} /><button class="knopf-rand klein" disabled={denkt || !an.length} onClick={async () => { setDenkt(true); const t = await tu('gitVorschlag', { dateien: an }); if (t) setText(t); setDenkt(false); }}>{denkt ? 'Denkt …' : 'Vorschlag'}</button></div><button class="knopf-tinte" disabled={!an.length || !text.trim() || Boolean(laeuft)} onClick={speichere}>{laeuft === 'speichern' ? 'Speichert …' : `${an.length} ${an.length === 1 ? 'Datei' : 'Dateien'} speichern`}</button></div>}
    {g.hatFern && !g.aufMain && (g.voraus > 0 || !g.fern) && <div class="git-hoch"><p>{g.fern ? `${g.voraus} ${g.voraus === 1 ? 'Stand ist' : 'Stände sind'} noch nicht auf GitHub.` : 'Dieser Zweig ist noch nicht auf GitHub.'}{g.neues ? ' Hol zuerst den neuesten Stand, der dort liegt.' : ''}</p><Sicher class="knopf-rand klein" frage="Ja, zu GitHub hochladen" disabled={Boolean(laeuft) || g.neues || Boolean(holt.value && holt.value.teil)} tun={async () => { setLaeuft('hoch'); const r = await tu('gitHochladen'); setLaeuft(null); if (r) sag('Hochgeladen.', 'ok'); }}><Symbol n="hoch" g={14} />{laeuft === 'hoch' ? 'Lädt hoch …' : 'Hochladen'}</Sicher></div>}
  </div>;
}

// ── Dateien ──────────────────────────────────────────────────────────────
function Dateien() {
  const d = dateiAuf.value, [frage, setFrage] = useState(''), [alle, setAlle] = useState([]), [treffer, setTreffer] = useState(null), [auf, setAuf] = useState(!d);
  useEffect(() => { if (projekt.value) rufe('dateien').then(setAlle).catch(() => {}); }, [projekt.value && projekt.value.ordner, auf]);
  useEffect(() => { if (d) setAuf(false); }, [d && d.um]);
  useEffect(() => { if (frage.trim().length < 3) { setTreffer(null); return undefined; } const u = setTimeout(() => rufe('suche', { text: frage.trim() }).then(setTreffer).catch(() => setTreffer(null)), 280); return () => clearTimeout(u); }, [frage]);
  const w = frage.trim().toLowerCase(), namen = useMemo(() => (w ? alle.filter((x) => x.toLowerCase().includes(w)).sort((a, b) => a.length - b.length).slice(0, 30) : alle.filter((x) => !x.includes('/')).slice(0, 200)), [alle, w]);
  if (!projekt.value) return <p class="bank-leer">Öffne zuerst den Projektordner.</p>;
  return <div class="dateien">{(auf || !d) ? <><div class="bank-leiste"><input type="search" data-datei-suche placeholder="Dateiname oder Text im Projekt" aria-label="Dateien durchsuchen" value={frage} onInput={(e) => setFrage(e.currentTarget.value)} />{d && <button class="knopf-text klein" onClick={() => setAuf(false)}>Zurück zu {d.datei.split('/').pop()}</button>}</div>
    <ul class="datei-liste">{namen.map((x) => <li key={x}><button onClick={() => { dateiAuf.value = { datei: x, zeile: null, um: Date.now() }; }}><Symbol n="blatt" g={13} /><span class="mono">{x.split('/').pop()}</span>{x.includes('/') && <small>{x.slice(0, x.lastIndexOf('/'))}</small>}</button></li>)}{treffer && treffer.treffer.map((t) => <li key={`t${t.datei}`} class="treffer"><span class="mono">{t.datei}</span>{t.zeilen.map((z) => <button key={z.zeile} onClick={() => { dateiAuf.value = { datei: t.datei, zeile: z.zeile, um: Date.now() }; }}><i class="mono">{z.zeile}</i><code>{z.text.trim()}</code></button>)}</li>)}{w && !namen.length && treffer && !treffer.gesamt && <li class="leer">Nichts gefunden</li>}</ul></>
    : <DateiAuf d={d} liste={() => setAuf(true)} />}</div>;
}
function DateiAuf({ d, liste }) {
  const ort = useRef(null), ed = useRef(null), [s, setS] = useState({ laedt: true }), [geaendert, setG] = useState(false);
  const speichere = async () => { const e = ed.current; if (!e || !e.geaendert()) return; const t = e.text(); try { const r = await rufe('speichereDatei', { pfad: d.datei, text: t, vorher: e.vorher }); e.vorher = t; setG(false); if (r.fehler.length) sag(`Gespeichert, aber Zeile ${r.fehler[0].zeile} hat einen Fehler: ${r.fehler[0].text}`, 'fehler'); else sag('Gespeichert.', 'ok'); neuZeichnen(); } catch (f) { sag(f.message, 'fehler'); } };
  useEffect(() => {
    let an = true; setS({ laedt: true }); setG(false);
    (async () => { try { const [f, { baueEditor }] = await Promise.all([rufe('datei', { pfad: d.datei }), import('../editor.js')]); if (!an) return; setS(f); setTimeout(() => { if (!an || !ort.current) return; if (ed.current) ed.current.weg(); ed.current = baueEditor(ort.current, { text: f.text, datei: f.datei, fest: f.gesperrt, geaendert: setG, speichere }); if (d.zeile) ed.current.geheZu(d.zeile); }, 0); } catch (e) { if (an) setS({ fehler: e.message }); } })();
    return () => { an = false; if (ed.current) { ed.current.weg(); ed.current = null; } };
  }, [d.datei, d.um]);
  useEffect(() => beiEreignis(async (e) => { if (e.art === 'dateien' && e.dateien.includes(d.datei) && ed.current && !ed.current.geaendert()) { const f = await rufe('datei', { pfad: d.datei }).catch(() => null); if (f && ed.current && f.text !== ed.current.text()) ed.current.ersetze(f.text); } }), [d.datei]);
  return <div class="datei-auf"><div class="bank-leiste"><button class="knopf-text klein" onClick={liste}><Symbol n="links" g={13} />Dateien</button><span class="mono datei-name" title={d.datei}>{d.datei}</span>{geaendert && <button class="knopf-tinte klein" title="Strg+S" onClick={speichere}>Speichern</button>}<button class="knopf-text klein" title="Dem Auftrag beilegen" onClick={() => { const sel = ed.current && ed.current.auswahl(); entwurf.value = { ...entwurf.value, karte: null, anhang: [...entwurf.value.anhang.filter((x) => x.datei !== d.datei), { datei: d.datei, ...(sel || {}) }] }; sag(sel ? `Zeile ${sel.von} bis ${sel.bis} beigelegt.` : 'Datei beigelegt.'); }}><Symbol n="klammer" g={13} />Beilegen</button></div>
    {s.bereich && <p class="hinweis"><Symbol n="schloss" g={14} />Gehört zu: {s.bereich.name}. Ändere hier nur, was du sicher weißt.</p>}{s.gesperrt && <p class="hinweis"><Symbol n="schloss" g={14} />Enthält Zugangsdaten, darum nur zum Lesen und an den Stellen geschwärzt.</p>}
    {s.fehler ? <p class="bank-leer">{s.fehler}</p> : <div class="editor" ref={ort} />}</div>;
}

// ── Befehle ──────────────────────────────────────────────────────────────
const VORSCHLAG = [['npm test', 'Alle Prüfungen'], ['npm run lint', 'Schreibweise prüfen'], ['npm run seo', 'Google-Angaben neu schreiben'], ['git status', 'Was ist geändert?']];
function Befehle() {
  const [t, setT] = useState(''), l = befehle.value, unten = useRef(null), laeuft = l.find((b) => b.laeuft);
  useEffect(() => { if (unten.current) unten.current.scrollTop = unten.current.scrollHeight; }, [l]);
  const los = (text) => { if (!text.trim() || laeuft) return; setT(''); starteBefehl(text); };
  if (!projekt.value) return <p class="bank-leer">Öffne zuerst den Projektordner.</p>;
  return <div class="befehle"><div class="befehl-liste" ref={unten}>{!l.length && <div class="bank-leer"><p>Befehle laufen im Projektordner, ohne Zugriff auf Zugangsdaten.</p><div class="reihe">{VORSCHLAG.map(([b, n]) => <button key={b} class="knopf-rand klein" title={b} onClick={() => los(b)}>{n}</button>)}</div></div>}{l.map((b) => <div key={b.lauf} class="befehl"><header class="mono"><span>{b.text}</span><small>{b.laeuft ? 'läuft' : b.code === 0 ? 'fertig' : b.code == null ? 'gesperrt' : `Fehler ${b.code}`}</small></header><pre class="mono">{b.ausgabe.replace(/\s+$/, '')}</pre>{!b.laeuft && b.code !== 0 && b.code != null && <button class="knopf-text klein" onClick={() => { if (seite.value.name !== 'auftrag') geheZu('start'); entwurf.value = { ...entwurf.value, karte: null, text: `Der Befehl „${b.text}“ meldet einen Fehler. Finde die Ursache und behebe sie.\n${b.ausgabe.slice(-1800).trim()}` }; }}>Beheben lassen</button>}</div>)}</div>
    <form class="befehl-eingabe" onSubmit={(e) => { e.preventDefault(); los(t); }}><span class="mono">&gt;</span><input class="mono" aria-label="Befehl" placeholder="Befehl" spellcheck={false} value={t} onInput={(e) => setT(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'ArrowUp' && !t && l.length) { e.preventDefault(); setT(l[l.length - 1].text); } }} />{laeuft ? <button type="button" class="knopf-rand klein" onClick={() => tu('befehlStopp', { lauf: laeuft.lauf })}><Symbol n="stopp" g={13} />Anhalten</button> : <button class="knopf-rand klein" disabled={!t.trim()}>Ausführen</button>}</form></div>;
}
