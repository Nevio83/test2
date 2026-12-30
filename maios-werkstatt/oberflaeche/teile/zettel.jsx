// Der Auftragszettel: hier schreibt man hinein, was gemacht werden soll. Als
// neuer Auftrag auf der Startseite und als Nachtrag unter einem Gespräch.
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { karten, imShop, einst, projekt, auftraege, entwurf, gewaehlt, modelle, offen, seite, bereit, setze, schicke, bereiteVor, haltAn, sag, geheZu, takt } from '../zustand.js';
import { rufe, bildPfad } from '../bruecke.js';
import { Symbol } from '../symbole.jsx';
import { Umschalter, Klappe, datum } from './bausteine.jsx';

// ── Bilder klein genug für die Modelle machen ────────────────────────────
async function bildAus(datei) {
  const b = await createImageBitmap(datei), auf = (max, q) => { const f = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = Math.round(b.width * f); c.height = Math.round(b.height * f); const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', q).split(',')[1]; };
  return { mime: 'image/jpeg', daten: auf(1400, 0.85), klein: auf(320, 0.75), name: datei.name || 'Bild' };
}
async function nimmDateien(liste) {
  for (const d of liste) {
    if (/^image\//.test(d.type)) { try { const b = await bildAus(d); entwurf.value = { ...entwurf.value, bilder: [...entwurf.value.bilder, b].slice(-4) }; } catch { sag('Dieses Bild lässt sich nicht lesen.', 'fehler'); } }
    else if (d.size < 400000) { const t = await d.text(); if (t.includes('\u0000')) sag(`${d.name} ist keine Textdatei.`, 'fehler'); else entwurf.value = { ...entwurf.value, anhang: [...entwurf.value.anhang, { datei: d.name, text: t }] }; } else sag(`${d.name} ist zu groß.`, 'fehler');
  }
}

// ── @ schlägt Dateien und Produkte vor ───────────────────────────────────
let dateiListe = null, dateiUm = 0;
async function vorschlaege(wort) {
  if (!dateiListe || Date.now() - dateiUm > 20000) { dateiListe = await rufe('dateien').catch(() => []); dateiUm = Date.now(); }
  const w = wort.toLowerCase(), p = wort.length > 1 ? (await rufe('produkte', { frage: wort }).catch(() => [])).slice(0, 4) : [];
  const punkte = (d) => { const n = d.split('/').pop().toLowerCase(); return n.startsWith(w) ? 3 : n.includes(w) ? 2 : d.toLowerCase().includes(w) ? 1 : 0; };
  const f = dateiListe.map((d) => [punkte(d) - (/^(test|bot|Marketing|notizen|maios-)/.test(d) ? 0.6 : 0) - d.length / 1000, d]).filter(([x]) => x > 0).sort((a, b) => b[0] - a[0]).slice(0, 7).map(([, d]) => ({ art: 'datei', name: d.split('/').pop(), dazu: d.includes('/') ? d.slice(0, d.lastIndexOf('/')) : '', wert: d }));
  return [...p.map((x) => ({ art: 'produkt', name: x.name, dazu: `Nr. ${x.id}, ${x.preis}`, wert: x })), ...f];
}

function Eingabe({ wert, setzeWert, platz, los, klein, erstes }) {
  const ref = useRef(null), [vor, setVor] = useState(null);
  useEffect(() => { const t = ref.current; if (!t) return; t.style.height = '0'; t.style.height = `${Math.min(klein ? 160 : 240, Math.max(klein ? 44 : 72, t.scrollHeight))}px`; }, [wert, klein]);
  const nr = useRef(0);
  const sucheVor = async (t) => { const m = /(^|\s)@([\w./-]*)$/.exec(t.value.slice(0, t.selectionStart)); if (!m || !projekt.value) { setVor(null); return; } const n = ++nr.current, l = await vorschlaege(m[2]); if (n === nr.current) setVor(l.length ? { l, i: 0, von: t.selectionStart - m[2].length - 1 } : null); };
  const nimm = (x) => {
    const t = ref.current, ende = t.selectionStart, ersatz = x.art === 'produkt' ? x.wert.name : ''; const neu = `${wert.slice(0, vor.von)}${ersatz}${wert.slice(ende)}`; setzeWert(neu); setVor(null);
    if (x.art === 'datei' && !entwurf.value.anhang.some((a) => a.datei === x.wert)) entwurf.value = { ...entwurf.value, anhang: [...entwurf.value.anhang, { datei: x.wert }] };
    setTimeout(() => { t.focus(); t.selectionStart = t.selectionEnd = vor.von + ersatz.length; }, 0);
  };
  const taste = (e) => {
    if (vor) { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); setVor({ ...vor, i: (vor.i + (e.key === 'ArrowDown' ? 1 : -1) + vor.l.length) % vor.l.length }); return; } if (e.key === 'Enter' || e.key === 'Tab') { e.preventDefault(); nimm(vor.l[vor.i]); return; } if (e.key === 'Escape') { e.stopPropagation(); setVor(null); return; } }
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); los(); }
  };
  return <div class="eingabe">
    <textarea ref={ref} value={wert} placeholder={platz} aria-label={platz} rows="1" spellcheck lang="de" data-erstes={erstes || undefined} onInput={(e) => { setzeWert(e.currentTarget.value); sucheVor(e.currentTarget); }} onKeyDown={taste} onBlur={() => setTimeout(() => setVor(null), 150)} onPaste={(e) => { const f = [...e.clipboardData.files]; if (f.length) { e.preventDefault(); nimmDateien(f); } }} />
    {vor && <ul class="vor" role="listbox">{vor.l.map((x, i) => <li key={i} role="option" aria-selected={i === vor.i} onMouseDown={(e) => { e.preventDefault(); nimm(x); }}><Symbol n={x.art === 'produkt' ? 'paket' : 'blatt'} g={14} /><span>{x.name}</span><small>{x.dazu}</small></li>)}</ul>}
  </div>;
}

// ── Felder der Auftragskarten ────────────────────────────────────────────
function ProduktFeld({ f, wert, setzeWert, mehrere }) {
  const [frage, setFrage] = useState(''), [liste, setListe] = useState([]), [auf, setAuf] = useState(false), ids = mehrere ? wert || [] : wert ? [wert] : [], [da, setDa] = useState({});
  useEffect(() => { let an = true; rufe('produkte', { frage }).then((l) => { if (!an) return; setListe(l); setDa((d) => ({ ...d, ...Object.fromEntries(l.map((x) => [x.id, x])) })); }).catch(() => {}); return () => { an = false; }; }, [frage]);
  const nimm = (p) => { if (mehrere) setzeWert(ids.includes(p.id) ? ids.filter((x) => x !== p.id) : [...ids, p.id].slice(-4)); else { setzeWert(p.id); setAuf(false); } setFrage(''); };
  return <div class="feld-produkt">
    {ids.map((i) => da[i] && <span key={i} class="produkt-da"><img src={bildPfad(da[i].bild)} alt="" /><span><b>{da[i].name}</b><small class="mono">Nr. {i}, {da[i].preis}{da[i].lieferbar ? '' : ', gesperrt'}</small></span><button type="button" class="knopf-rund" aria-label={`${da[i].name} entfernen`} onClick={() => setzeWert(mehrere ? ids.filter((x) => x !== i) : null)}><Symbol n="kreuz" g={12} /></button></span>)}
    {(mehrere ? ids.length < 4 : !ids.length) && <input type="text" data-erstes placeholder={mehrere && ids.length ? 'Noch eins dazu' : 'Name, Nummer oder Stichwort'} aria-label={f.name} value={frage} onFocus={() => setAuf(true)} onBlur={() => setTimeout(() => setAuf(false), 160)} onInput={(e) => { setFrage(e.currentTarget.value); setAuf(true); }} onKeyDown={(e) => { if (e.key === 'Enter' && liste[0]) { e.preventDefault(); nimm(liste[0]); } }} />}
    {auf && <ul class="produkte" role="listbox">{liste.slice(0, 40).map((p) => <li key={p.id} role="option" aria-selected={ids.includes(p.id)} onMouseDown={(e) => { e.preventDefault(); nimm(p); }}><img src={bildPfad(p.bild)} alt="" loading="lazy" /><span>{p.name}</span><small class="mono">{p.lieferbar ? p.preis : 'gesperrt'}</small></li>)}{!liste.length && <li class="leer">Kein Produkt gefunden</li>}</ul>}
  </div>;
}
function Formular({ k, werte, setzeWerte, los }) {
  const setzeFeld = (id, w) => setzeWerte({ ...werte, [id]: w });
  return <form class="formular" onSubmit={(e) => { e.preventDefault(); los(); }}>{k.felder.map((f, i) => <label key={f.id} class={`feld feld-${f.art}`}><span>{f.name}</span>
    {f.art === 'produkt' || f.art === 'produkte' ? <ProduktFeld f={f} wert={werte[f.id]} mehrere={f.art === 'produkte'} setzeWert={(w) => setzeFeld(f.id, w)} />
      : f.art === 'wahl' ? <select value={werte[f.id] || f.sonst} onChange={(e) => setzeFeld(f.id, e.currentTarget.value)}>{f.optionen.map((w) => <option key={w} value={w}>{w}</option>)}</select>
        : f.art === 'lang' ? <textarea rows={k.felder.length > 2 ? 2 : 4} value={werte[f.id] || ''} placeholder={f.platzhalter || ''} data-erstes={i === 0 || undefined} onInput={(e) => setzeFeld(f.id, e.currentTarget.value)} onKeyDown={(e) => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); los(); } }} />
          : <input type="text" value={werte[f.id] || ''} placeholder={f.platzhalter || ''} data-erstes={i === 0 || undefined} onInput={(e) => setzeFeld(f.id, e.currentTarget.value)} />}
  </label>)}<button type="submit" hidden /></form>;
}

// ── Welches Modell? ──────────────────────────────────────────────────────
function ModellWahl() {
  const [auf, setAuf] = useState(false), m = modelle.value, e = entwurf.value, q = einst.value.quelle;
  const liste = useMemo(() => (m ? m.anbieter.filter((a) => a.verbunden && (q === 'auto' || (q === 'laptop') === (a.ort === 'laptop'))).flatMap((a) => a.modelle.filter((x) => !x.aus && !x.kostet).map((x) => ({ ...x, wo: a.name, ort: a.ort }))).sort((a, b) => b.code - a.code) : []), [m, q]);
  const fest = e.modell && liste.find((x) => x.key === e.modell);
  return <div class="klapp-ort">
    <button class="knopf-text modell-wahl" onClick={() => setAuf(!auf)} aria-expanded={auf} title="Welches Modell den Auftrag bekommt"><Symbol n="chip" g={14} /><span>{fest ? fest.name : 'Modell automatisch'}</span><Symbol n="runter" g={10} /></button>
    <Klappe auf={auf} zu={() => setAuf(false)} oben={seite.value.name === 'auftrag'} breit={320} name="Modell wählen">
      <button class={`wahl ${e.modell ? '' : 'an'}`} onClick={() => { entwurf.value = { ...e, modell: null }; setAuf(false); }}><span><b>Automatisch</b><small>Nimmt das beste, das gerade frei ist, und wechselt von selbst</small></span></button>
      <div class="wahl-liste">{liste.map((x) => <button key={x.key} class={`wahl ${e.modell === x.key ? 'an' : ''}`} onClick={() => { entwurf.value = { ...e, modell: x.key }; setAuf(false); }}><Symbol n={x.ort === 'laptop' ? 'laptop' : 'cloud'} g={14} /><span><b>{x.name}</b><small>{x.wo}{x.sperre ? `, ${x.sperre.grund}` : x.ersteMs ? `, antwortet nach ${(x.ersteMs / 1000).toFixed(1).replace('.', ',')} s` : ''}</small></span></button>)}{!liste.length && <p class="leer">Noch kein Modell bereit.</p>}</div>
      <button class="wahl" onClick={() => { setAuf(false); geheZu('modelle'); }}><Symbol n="zahnrad" g={14} /><span>Alle Modelle ansehen</span></button>
    </Klappe>
  </div>;
}

const MODUS = [{ id: 'machen', name: 'Machen', titel: 'Darf Dateien im Projekt ändern. Alles lässt sich zurücknehmen.' }, { id: 'fragen', name: 'Fragen', titel: 'Liest nur und antwortet, ändert nichts.' }];

// im Shop, in einem anderen Ordner
const BEISPIEL = {
  machen: ['z. B. Auf den Produktkarten sollen die Knöpfe am Handy 48 Pixel hoch sein', 'z. B. Bau ein Snake-Spiel, das ich im Browser und am Handy spielen kann'],
  fragen: ['z. B. Woher weiß der Warenkorb, was der Versand kostet?', 'z. B. Was macht dieses Projekt, und wo fängt es an?']
};

export function Zettel() {
  takt.value;
  const e = entwurf.value, a = seite.value.name === 'auftrag' ? offen.value : null, laeuft = Boolean(a && a.laeuft), k = !a && e.karte ? karten.value.find((x) => x.id === e.karte) || null : null, datei = useRef(null);
  const [zieht, setZieht] = useState(false), nr = a ? null : (auftraege.value.reduce((n, x) => Math.max(n, x.nr || 0), 0) + 1);
  useEffect(() => { if (k || e.text) bereiteVor({ nurLaden: Boolean(k || (a && a.karte)), auftrag: a ? a.id : null }); }, [k && k.id, a && a.id, Boolean(e.text), e.modell, einst.value.modus, einst.value.quelle]);
  const los = async () => { if (laeuft) return; if (k) { await schicke({ text: '', vorlage: k.id, werte: e.werte }); return; } if (!e.text.trim() && !e.bilder.length) return; await schicke({ text: e.text.trim() }); };
  // Solange die Modelle noch geladen werden, darf man schon abschicken.
  const ohne = Boolean(modelle.value) && !bereit.value, leer = k ? false : !e.text.trim() && !e.bilder.length, schreibt = k ? k.art === 'text' : Boolean(a && a.karte);
  return <section class={`zettel ${a ? 'nachtrag' : ''} ${zieht ? 'zieht' : ''}`} aria-label={a ? 'Nachtrag' : 'Neuer Auftrag'} onDragOver={(ev) => { ev.preventDefault(); setZieht(true); }} onDragLeave={() => setZieht(false)} onDrop={(ev) => { ev.preventDefault(); setZieht(false); nimmDateien([...ev.dataTransfer.files]); }}>
    {!a && <header class={`zettel-kopf mono ${k ? '' : 'nummer'}`}>{k ? <><span class="zettel-karte"><Symbol n={k.symbol} karte g={14} />{k.titel}</span><button class="knopf-text klein" onClick={() => { entwurf.value = { ...e, karte: null, werte: {} }; }}><Symbol n="kreuz" g={12} />Karte weglegen</button></> : <><span>Auftrag Nr. {nr}</span><span>{datum(Date.now())}</span></>}</header>}
    {k ? <Formular k={k} werte={e.werte} setzeWerte={(w) => { entwurf.value = { ...entwurf.value, werte: w }; }} los={los} /> : <Eingabe klein={Boolean(a)} erstes={!a} wert={e.text} setzeWert={(t) => { entwurf.value = { ...entwurf.value, text: t }; }} los={los} platz={a ? (a.karte ? 'Was soll anders sein? z. B. kürzer, mehr zum Reinigen' : 'Nachtrag schreiben') : BEISPIEL[einst.value.modus][imShop.value ? 0 : 1]} />}
    {(gewaehlt.value || e.anhang.length > 0 || e.bilder.length > 0) && <div class="beigelegt">
      {gewaehlt.value && <Beilage symbol="ziel" weg={() => { gewaehlt.value = null; }} titel={gewaehlt.value.pfad}>{gewaehlt.value.text ? `„${gewaehlt.value.text.slice(0, 40)}“` : gewaehlt.value.kurz} <small>auf {gewaehlt.value.seite}</small></Beilage>}
      {e.anhang.map((x, i) => <Beilage key={i} symbol="blatt" titel={x.datei} weg={() => { entwurf.value = { ...e, anhang: e.anhang.filter((y) => y !== x) }; }}>{x.datei.split('/').pop()}{x.von ? <small> Zeile {x.von}–{x.bis}</small> : null}</Beilage>)}
      {e.bilder.map((x, i) => <span key={i} class="beilage-bild"><img src={`data:${x.mime};base64,${x.klein}`} alt={x.name} /><button class="knopf-rund" aria-label="Bild entfernen" onClick={() => { entwurf.value = { ...e, bilder: e.bilder.filter((y) => y !== x) }; }}><Symbol n="kreuz" g={11} /></button></span>)}
    </div>}
    <footer class="zettel-fuss">
      {!schreibt && <Umschalter name="Was darf die Werkstatt?" wert={k ? k.modus || 'fragen' : einst.value.modus} wahl={MODUS} setze={(w) => { if (k) return; setze('modus', w); }} />}
      <button class="knopf-text" title="Bild oder Textdatei beilegen. Geht auch mit Einfügen und Hineinziehen, Dateien aus dem Projekt mit @" onClick={() => datei.current.click()}><Symbol n="klammer" g={15} /><span class="nur-breit">Beilegen</span></button><input type="file" ref={datei} multiple hidden accept="image/*,.txt,.md,.json,.csv,.js,.css,.html,.log" onChange={(ev) => { nimmDateien([...ev.currentTarget.files]); ev.currentTarget.value = ''; }} />
      <ModellWahl />
      <span class="luft" />
      {laeuft ? <button class="knopf-rand" onClick={haltAn} title="Anhalten (Esc)"><Symbol n="stopp" g={15} /><span>Anhalten</span></button>
        : <button class="knopf-los" onClick={los} disabled={leer || ohne} title={ohne ? 'Richte zuerst ein Modell ein' : 'Abschicken (Eingabetaste)'}>{schreibt ? 'Schreiben' : 'Los'}<Symbol n="los" g={15} /></button>}
    </footer>
  </section>;
}
const Beilage = ({ symbol, titel, weg, children }) => <span class="beilage" title={titel}><Symbol n={symbol} g={13} /><span>{children}</span><button class="knopf-rund" aria-label="Entfernen" onClick={weg}><Symbol n="kreuz" g={11} /></button></span>;
