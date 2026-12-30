// Ein Auftrag: was gesagt wurde, der Laufzettel mit den Schritten und das Ergebnis.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { memo } from 'preact/compat';
import { offen, takt, auftraege, projekt, git, vorschau, holt, einst, tu, geheZu, nimmZurueck, stelleHer, oeffneDatei, zeigeAenderung, zeigeBank, starteVorschau, schicke, setze } from '../zustand.js';
import { rufe, ort } from '../bruecke.js';
import { Symbol } from '../symbole.jsx';
import { Text, kopiere } from '../text.jsx';
import { Block, Zahl } from '../unterschied.jsx';
import { Zettel } from './zettel.jsx';
import { NeuerStand } from './neuer-stand.jsx';
import { Uhr, dauer, uhrzeit, Balken, Klappe, Sicher } from './bausteine.jsx';

const NACHSEHEN = ['suchen', 'lesen', 'liste', 'produkte'];
const ZEICHEN = { ok: 'haken', fehler: 'kreuz', warnung: 'achtung', abgelehnt: 'gesperrt', gestoppt: 'stopp' };

function Schritt({ t }) {
  const [auf, setAuf] = useState(false), aus = t.ausgabe || t.strom, geht = t.datei && t.status !== 'fehler' ? () => zeigeAenderung(t.datei) : t.stelle ? () => oeffneDatei(t.stelle.datei, t.stelle.zeile) : aus ? () => setAuf(!auf) : null, H = geht ? 'button' : 'div';
  return <div class={`schritt ist-${t.status} art-${t.art}`}>
    <H class="schritt-zeile" onClick={geht || undefined} aria-expanded={aus && !t.datei ? auf : undefined}><span class="schritt-stand">{t.status === 'laeuft' ? <i class="laeuft-punkt" /> : <Symbol n={ZEICHEN[t.status] || 'haken'} g={13} />}</span><span class="schritt-name">{t.titel}</span><span class="schritt-ziel mono" title={t.ziel}>{t.ziel}</span><span class="schritt-kurz" title={t.dauer >= 1000 ? dauer(t.dauer) : undefined}>{t.status === 'laeuft' ? <Uhr seit={t.zeit || Date.now()} /> : <>{t.plus || t.minus ? <Zahl plus={t.plus} minus={t.minus} /> : null}<span>{t.kurz}</span></>}</span></H>
    {t.bild && <img class="schritt-bild" src={`data:image/jpeg;base64,${t.bild}`} alt={`Bildschirmfoto von ${t.ziel}`} />}
    {aus && (auf || t.status === 'laeuft') && <pre class="ausgabe mono">{aus.trim().split('\n').slice(t.status === 'laeuft' ? -8 : -200).join('\n')}</pre>}
  </div>;
}
// Lesen und Suchen zu einer Zeile zusammenfassen, sobald es vorbei ist.
function Nachgesehen({ l, laeuft }) {
  const [auf, setAuf] = useState(false), offenLassen = laeuft || l.length < 3;
  if (offenLassen) return l.map((t) => <Schritt key={t.id} t={t} />);
  const orte = [...new Set(l.filter((t) => t.stelle).map((t) => t.stelle.datei.split('/').pop()))], n = l.length;
  return <div class="nachgesehen"><button class="schritt-zeile" aria-expanded={auf} onClick={() => setAuf(!auf)}><span class="schritt-stand"><Symbol n={auf ? 'runter' : 'weiter'} g={11} /></span><span class="schritt-name">Nachgesehen</span><span class="schritt-ziel mono">{orte.length ? `${orte.slice(0, 3).join(', ')}${orte.length > 3 ? ` und ${orte.length - 3} weitere` : ''}` : 'im Projekt'}</span><span class="schritt-kurz">{n} Schritte</span></button>{auf && l.map((t) => <Schritt key={t.id} t={t} />)}</div>;
}

function Teile({ n, laeuft, form }) {
  const g = []; let zuletzt = null;
  for (const t of n.teile) { if (t.typ === 'schritt' && NACHSEHEN.includes(t.art) && t.status !== 'abgelehnt') { if (zuletzt) zuletzt.l.push(t); else g.push(zuletzt = { nach: true, l: [t] }); } else { if (!(t.typ === 'text' && t.zwischen && !t.text.trim())) g.push({ t }); zuletzt = null; } }
  return g.map(({ nach, l, t }, i) => {
    if (nach) return <Nachgesehen key={l[0].id} l={l} laeuft={laeuft && i === g.length - 1} />;
    if (t.typ === 'schritt') return <Schritt key={t.id} t={t} />;
    if (t.typ === 'hinweis') return <p key={i} class="hinweis"><Symbol n="achtung" g={14} />{t.text}</p>;
    if (t.typ === 'pruefung') return <Pruefliste key={i} funde={t.funde} />;
    if (t.entwurf && !t.ergebnis && laeuft) return <pre key={t.id} class="entwurf">{t.text}</pre>;
    if (t.ergebnis || form) return <Ergebnis key={t.id} t={t} fertig={!laeuft} />;
    return <div key={t.id} class={t.zwischen ? 'zwischen' : 'sagt'}><Text t={t.text} /></div>;
  });
}
const ohneZeichen = (t) => t.replace(/```\w*\n?/g, '').replace(/^#{1,6}\s+/gm, '').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/(^|\s)\*\(([^)]+)\)\*/g, '$1($2)').trim();
const Ergebnis = ({ t, fertig }) => <div class="ergebnis"><Text t={t.text} />{fertig && <div class="reihe"><button class="knopf-rand klein" onClick={() => kopiere(ohneZeichen(t.text))}><Symbol n="kopie" g={14} />Alles kopieren</button></div>}</div>;
const Pruefliste = ({ funde }) => <div class="pruefliste"><h4>Bitte ansehen, bevor du es benutzt</h4><ul>{funde.map((f, i) => <li key={i}><b>„{f.stelle}“</b> {f.grund}</li>)}</ul></div>;

// ── Was gerade passiert ──────────────────────────────────────────────────
const WARUM = { ueberlastet: 'war überlastet', limit: 'macht Pause', tageslimit: 'ist für heute aufgebraucht', netz: 'war nicht erreichbar', zeit: 'antwortete nicht', langsam: 'brauchte zu lange', wirr: 'hat sich verhakt', abbruch: 'brach ab', leer: 'antwortete leer', schluessel: 'nimmt den Schlüssel nicht an', zu_gross: 'ist für diesen Auftrag zu klein', weg: 'gibt es nicht mehr' };
function Jetzt({ j }) {
  if (!j || j.art === 'arbeitet' || j.art === 'frage') return null;
  const l = j.lesen, anteil = l && l.gesamt ? Math.max(0, (l.gelesen - (l.schon || 0)) / Math.max(1, l.gesamt - (l.schon || 0))) : 0, wer = j.name || 'das Modell';
  const satz = { fragt: `Fragt ${wer}`, laedt: `${wer} wird gestartet`, liest: `${wer} liest ${l && l.was === 'anweisung' ? 'einmal die Anweisung' : 'den Auftrag'}, ${Math.round(anteil * 100)} %`, denkt: `${wer} denkt nach`, schreibt: `${wer} schreibt${j.zeilen ? `, ${j.zeilen} Zeilen` : ''}`, wartet: j.grund === 'kurze Pause' ? 'Das Gratis-Limit verlangt eine kurze Pause, weiter' : 'Gerade sind alle Modelle überlastet, nächster Versuch' }[j.art] || 'Arbeitet';
  return <div class="jetzt" role="status"><span class="schritt-stand"><i class="laeuft-punkt" /></span><span>{satz}</span>{l && l.gesamt ? <Balken anteil={anteil} name="Gelesen" /> : null}{j.art === 'wartet' ? <Uhr bis={j.bis} /> : <Uhr seit={j.um || j.seit} />}{j.wechsel && <small>{j.wechsel.name} {WARUM[j.wechsel.grund] || 'ging nicht'}</small>}</div>;
}

function Rueckfrage({ f }) {
  const [hin, setHin] = useState(''), [immer, setImmer] = useState(false), [d, setD] = useState(null), antworte = (ja) => rufe('antworte', { frage: f.id, ja, immer: ja && immer, hinweis: ja ? '' : hin });
  useEffect(() => { if (f.art === 'datei') import('../../kern/diff.js').then((m) => setD(m.bloecke(f.vorher || '', f.nachher || ''))); }, [f.id]);
  return <div class="rueckfrage" role="alertdialog" aria-label="Rückfrage">
    <h3>{f.art === 'befehl' ? 'Darf dieser Befehl laufen?' : <>Darf <span class="mono">{f.datei}</span> geändert werden?</>}</h3>
    {f.art === 'befehl' ? <pre class="befehl-zeile mono">{f.befehl}</pre> : <p>Das betrifft: {f.bereich}. Lies kurz, was sich ändert.</p>}
    {d && <div class="rueckfrage-diff">{d.bloecke.slice(0, 6).map((b, i) => <Block key={i} b={b} datei={f.datei} />)}</div>}
    <div class="reihe"><button class="knopf-los" onClick={() => antworte(true)}>Erlauben</button><button class="knopf-rand" onClick={() => antworte(false)}>Ablehnen</button><label class="haekchen"><input type="checkbox" checked={immer} onChange={(e) => setImmer(e.currentTarget.checked)} />In diesem Auftrag nicht mehr fragen</label></div>
    <input type="text" class="rueckfrage-hinweis" placeholder="Beim Ablehnen: Was soll stattdessen passieren? (freiwillig)" value={hin} onInput={(e) => setHin(e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter' && hin.trim()) antworte(false); }} />
  </div>;
}

function Fehler({ n, letzte }) {
  const f = n.fehler; if (!f) return null;
  const v = [...new Set((f.versuche || []).map((x) => (WARUM[x.art] ? `${x.name || x.key} ${WARUM[x.art]}` : `${x.name || x.key}: ${x.text || x.grund}`)))].slice(0, 6), nochmal = () => schicke({ text: 'Mach bitte dort weiter, wo du aufgehört hast.' });
  return <div class="fehler"><p><Symbol n="achtung" g={15} />{f.text}</p>{v.length > 0 && <details><summary>Was versucht wurde</summary><ul>{v.map((x) => <li key={x}>{x}</li>)}</ul></details>}
    {letzte && !(projekt.value && projekt.value.gesperrt) && <div class="reihe"><button class="knopf-rand klein" onClick={nochmal}><Symbol n="neu" g={14} />Noch einmal versuchen</button>{!['programm', 'gesperrt'].includes(f.art) && <button class="knopf-text klein" onClick={() => geheZu('modelle')}>Modelle ansehen</button>}{einst.value.quelle === 'cloud' && <button class="knopf-text klein" onClick={() => { setze('quelle', 'auto'); nochmal(); }}>Auf Auto stellen</button>}</div>}</div>;
}

// weg kommt als eigene Eigenschaft: An a allein sähe der Baustein nicht, dass sich etwas geändert hat.
function Schluss({ n, weg, letzte }) {
  if (n.status === 'laeuft') return null;
  const m = n.modelle[n.modelle.length - 1], g = n.geaendert || [], p = projekt.value, seite = g.find((x) => x.art !== 'weg' && (p && p.istMaios ? /^(produkte|infos)\/.*\.html$|^[\w-]+\.html$/ : /\.html$/).test(x.datei));
  // Im Shop ist jede dieser Dateien irgendwo zu sehen, in einem anderen Ordner nur, wenn eine Seite dabei ist oder die Vorschau schon läuft.
  const web = seite || (p && (p.istMaios || (vorschau.value && vorschau.value.laeuft)) && g.some((x) => /\.(html?|css|js)$/.test(x.datei) && !/^(test|bot|Marketing)\//.test(x.datei)));
  const alle = weg.length === g.length;
  return <div class="schluss">
    {g.length > 0 && <div class="geaendert">{g.map((x) => { const z = weg.includes(x.datei); return <button key={x.datei} class={`datei-zeile${z ? ' ist-weg' : ''}`} onClick={() => zeigeAenderung(x.datei)}><Symbol n={x.art === 'neu' ? 'plus' : x.art === 'weg' ? 'muell' : 'stift'} g={13} /><span class="mono">{x.datei}</span>{z ? <small>zurückgenommen</small> : <Zahl plus={x.plus} minus={x.minus} />}</button>; })}
      {letzte && <div class="reihe">
        {web && !alle && <button class="knopf-rand klein" onClick={() => starteVorschau(seite ? `/${seite.datei}` : null)}><Symbol n="auge" g={14} />Ansehen</button>}
        {!alle && <Sicher class="knopf-rand klein" frage="Wirklich zurücknehmen?" tun={() => nimmZurueck({ runde: n.runde })}><Symbol n="zurueck" g={14} />Zurücknehmen</Sicher>}
        {weg.length > 0 && <button class="knopf-rand klein" onClick={stelleHer}><Symbol n="neu" g={14} />Wiederherstellen</button>}
        {ort !== 'vscode' && git.value.da && !alle && <button class="knopf-text klein" onClick={() => zeigeBank('aenderungen', { wo: 'git', nur: g.map((x) => x.datei), um: Date.now() })}><Symbol n="git" g={14} />In Git speichern</button>}
      </div>}</div>}
    <p class="schluss-zeile mono">{n.status === 'gestoppt' ? 'Angehalten, ' : ''}{dauer(n.dauer || 0)}{m ? `, ${m.name}${m.ort === 'laptop' ? ' auf dem Laptop' : ''}` : ''}{n.anfragen > 1 ? `, ${n.anfragen} Anfragen` : ''}</p>
  </div>;
}

const Nutzer = memo(({ n, erste, nr }) => <article class="gesagt"><header class="mono"><span>{erste ? `Auftrag Nr. ${nr || '–'}` : 'Nachtrag'}</span><span>{uhrzeit(n.zeit)}</span></header><div class="gesagt-text">{n.text}</div>{(n.stelle || (n.anhang || []).length || (n.bilder || []).length) ? <div class="beigelegt">{n.stelle && <span class="beilage"><Symbol n="ziel" g={13} /><span>{n.stelle.text ? `„${n.stelle.text.slice(0, 40)}“` : n.stelle.kurz}</span></span>}{(n.anhang || []).map((x, i) => <span key={i} class="beilage" title={x.datei}><Symbol n="blatt" g={13} /><span>{x.datei.split('/').pop()}{x.von ? <small> Zeile {x.von}–{x.bis}</small> : null}</span></span>)}{(n.bilder || []).map((b, i) => <span key={i} class="beilage-bild"><img src={`data:${b.mime};base64,${b.daten}`} alt="Beigelegtes Bild" /></span>)}</div> : null}</article>, (x, y) => x.n === y.n && x.nr === y.nr);

const KEINE = [];
export function AuftragSeite() {
  const t = takt.value, a = offen.value, ref = useRef(null), unten = useRef(true), stand = useRef(0), [menue, setMenue] = useState(false), [titel, setTitel] = useState(null);
  // Unten bleiben, solange niemand hochgerollt hat. Der Beobachter fängt ab, was erst nach dem Zeichnen wächst (Farben im Code, Bilder, Unterschiede).
  const folge = () => { const r = ref.current; if (r && unten.current) r.scrollTop = r.scrollHeight; };
  useLayoutEffect(folge, [t, a && a.id, a && (a.fragen || []).length]);
  useEffect(() => { unten.current = true; const r = ref.current; if (!r) return undefined; const w = new ResizeObserver(folge); w.observe(r); w.observe(r.firstElementChild); return () => w.disconnect(); }, [a && a.id]);
  const gerollt = (e) => { const r = e.currentTarget, nah = r.scrollHeight - r.scrollTop - r.clientHeight < 60; if (nah) unten.current = true; else if (r.scrollTop < stand.current) unten.current = false; stand.current = r.scrollTop; };
  if (!a) return null;
  // Eine Frage danach nimmt der letzten Änderung ihre Knöpfe nicht weg.
  const mit = a.laeuft ? -1 : a.ansicht.findLastIndex((n) => (n.geaendert || []).length > 0);
  const z = auftraege.value.find((x) => x.id === a.id), nr = a.nr || (z && z.nr), fremd = projekt.value && a.ordner && a.ordner !== projekt.value.ordner && !a.karte;
  const benenne = () => { if (titel != null && titel.trim() && titel !== a.titel) { a.titel = titel.trim(); tu('umbenennen', { id: a.id, titel: a.titel }); } setTitel(null); };
  return <div class="auftrag">
    <header class="auftrag-kopf"><div>{titel != null ? <input value={titel} aria-label="Titel" ref={(x) => { if (x && document.activeElement !== x) { x.focus(); x.select(); } }} onInput={(e) => setTitel(e.currentTarget.value)} onBlur={benenne} onKeyDown={(e) => { if (e.key === 'Enter') benenne(); if (e.key === 'Escape') { e.stopPropagation(); setTitel(null); } }} /> : <h1 title={a.titel}>{a.titel}</h1>}</div>
      <div class="klapp-ort"><button class="knopf-rund" aria-label="Mehr" aria-expanded={menue} onClick={() => setMenue(!menue)}><Symbol n="mehr" /></button><Klappe auf={menue} zu={() => setMenue(false)} rechts breit={220} name="Mehr"><button class="wahl" onClick={() => { setMenue(false); setTitel(a.titel); }}><Symbol n="stift" g={14} /><span>Umbenennen</span></button><Sicher class="wahl" frage="Wirklich löschen?" tun={() => { setMenue(false); tu('loesche', { id: a.id }); geheZu('start'); }}><Symbol n="muell" g={14} /><span>Auftrag löschen</span></Sicher></Klappe></div></header>
    <div class="verlauf" ref={ref} onScroll={gerollt}><div class="verlauf-innen">
      {a.ansicht.map((n, i) => (n.typ === 'nutzer' ? <Nutzer key={n.id} n={n} erste={i === 0} nr={nr} /> : <article key={n.id} class="antwort"><Teile n={n} laeuft={n.status === 'laeuft'} form={Boolean(a.karte)} />{n.status === 'laeuft' && i === a.ansicht.length - 1 && <>{(a.fragen || []).map((f) => <Rueckfrage key={f.id} f={f} />)}<Jetzt j={a.jetzt} /></>}<Fehler n={n} letzte={i === a.ansicht.length - 1} /><Schluss n={n} weg={(a.zurueck && a.zurueck[n.id]) || KEINE} letzte={i === mit} /></article>))}
    </div></div>
    <div class="auftrag-fuss">{fremd ? <p class="hinweis">Dieser Auftrag gehört zum Ordner {a.ordner}. <button class="knopf-text klein" onClick={() => tu('projekt', { ordner: a.ordner })}>Dorthin wechseln</button></p> : !a.karte && (holt.value || (projekt.value && (projekt.value.gesperrt || projekt.value.umgezogen))) ? <NeuerStand /> : null}<Zettel /></div>
  </div>;
}
