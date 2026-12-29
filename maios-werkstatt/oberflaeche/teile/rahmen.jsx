// Der Rahmen: Titelleiste, Aufträge links, Werkbank rechts, Meldungen unten.
// In VS Code gibt es davon nur die Mitte, den Rest bringt VS Code mit.
import { useEffect } from 'preact/hooks';
import { stand, einst, projekt, git, auftraege, modelle, seite, offen, meldungen, palette, ordnerwahl, leiste, bank, cloudDa, laptopDa, geheZu, neuerAuftrag, oeffneAuftrag, haltAn, wegMit, zeigeBank, setze, tu, waehlt, starteVorschau, holeStand } from '../zustand.js';
import { ort } from '../bruecke.js';
import { Symbol, Marke } from '../symbole.jsx';
import { Umschalter, Klappe, tagesName, datum } from './bausteine.jsx';
import { Start } from './start.jsx';
import { AuftragSeite } from './auftrag.jsx';
import { Modelle } from './modelle.jsx';
import { Einstellungen } from './einstellungen.jsx';
import { Werkbank } from './werkbank.jsx';
import { Palette } from './palette.jsx';
import { NeuesProjekt } from './ordner.jsx';

function Quelle({ gross }) {
  const da = Boolean(modelle.value), punkt = (x) => (da && !x ? 'fehlt' : null);
  return <Umschalter gross={gross} name="Wo soll gedacht werden?" wert={einst.value.quelle} setze={(w) => setze('quelle', w)} wahl={[
    { id: 'auto', name: 'Auto', symbol: 'auto', titel: 'Nimmt die Cloud und springt auf den Laptop, wenn kein Internet da ist oder die Kontingente leer sind' },
    { id: 'cloud', name: 'Cloud', symbol: 'cloud', titel: cloudDa.value ? 'Schnell, braucht Internet' : 'Noch nicht eingerichtet', punkt: punkt(cloudDa.value) },
    { id: 'laptop', name: 'Laptop', symbol: 'laptop', titel: laptopDa.value ? 'Nichts verlässt diesen Rechner' : 'Noch nicht eingerichtet', punkt: punkt(laptopDa.value) }]} />;
}

function ProjektWahl() {
  const auf = ordnerwahl.value, p = projekt.value, g = git.value, z = (einst.value.zuletzt || []).filter((x) => !p || x !== p.ordner).slice(0, 4), zu = () => { ordnerwahl.value = null; }, los = (f) => () => { zu(); f(); };
  return <div class="klapp-ort projekt-wahl"><button aria-expanded={Boolean(auf)} onClick={() => { ordnerwahl.value = auf ? null : 'liste'; }} title={p ? p.ordner : 'Projektordner wählen'}><b>{p ? p.name : 'Kein Ordner offen'}</b>{g.da && g.zweig && <span class="mono">{g.zweig}</span>}<Symbol n="runter" g={10} /></button>
    <Klappe auf={Boolean(auf)} zu={zu} breit={340} name="Projektordner">{auf === 'neu' ? <NeuesProjekt /> : <>{p && <p class="klappe-pfad mono">{p.ordner}</p>}{g.fern && <button class="wahl" onClick={los(holeStand)}><Symbol n="holen" g={14} /><span><b>Neuesten Stand holen</b>{g.letzter && <small>Dein Ordner ist vom {datum(g.letzter.zeit)}</small>}</span></button>}{z.map((o) => <button key={o} class="wahl" title={o} onClick={los(() => tu('projekt', { ordner: o }))}><Symbol n="ordner" g={14} /><span><b>{o.split(/[\\/]/).pop()}</b><small>{o}</small></span></button>)}<button class="wahl" onClick={los(() => tu('waehleOrdner'))}><Symbol n="ordner" g={14} /><span>Anderen Ordner wählen</span></button><button class="wahl" onClick={() => { ordnerwahl.value = 'neu'; }}><Symbol n="plus" g={13} /><span>Neues Projekt</span></button></>}</Klappe></div>;
}

function Titelleiste() {
  const b = bank.value, l = leiste.value;
  return <header class="titelleiste"><div class="tl-links"><button class="knopf-rund" aria-label={l ? 'Aufträge einklappen' : 'Aufträge zeigen'} title="Aufträge (Strg+B)" onClick={() => { leiste.value = !l; }}><Symbol n="leiste" /></button><Marke g={22} /><ProjektWahl /></div>
    <Quelle gross />
    <div class="tl-rechts"><button class="knopf-text" title="Suchen und ausführen (Strg+K)" aria-label="Suchen und ausführen" onClick={() => { palette.value = true; }}><Symbol n="lupe" g={15} /></button><button class={`knopf-text ${b.offen ? 'an' : ''}`} aria-pressed={b.offen} title="Werkbank mit Vorschau, Änderungen, Dateien und Befehlen (Strg+J)" onClick={() => { if (b.offen) bank.value = { ...b, offen: false }; else zeigeBank(b.reiter); }}><Symbol n="werkbank" />Werkbank</button></div></header>;
}

function Auftraege() {
  const l = auftraege.value, s = seite.value, tage = []; for (const a of l) { const t = tagesName(a.geaendert); let g = tage.find((x) => x.t === t); if (!g) tage.push(g = { t, l: [] }); g.l.push(a); }
  return <nav class="leiste" aria-label="Aufträge"><button class="knopf-rand neu-knopf" onClick={() => neuerAuftrag()} title="Strg+N"><Symbol n="plus" g={15} /><span>Neuer Auftrag</span></button>
    <div class="leiste-liste">{tage.map((g) => <section key={g.t}><h2>{g.t}</h2>{g.l.map((a) => <button key={a.id} class="leiste-auftrag" aria-current={s.name === 'auftrag' && offen.value && offen.value.id === a.id ? 'page' : undefined} title={a.titel} onClick={() => oeffneAuftrag(a.id)}><span class="mono">{a.nr || '–'}</span><span>{a.titel}</span>{a.status === 'laeuft' ? <i class="laeuft-punkt" aria-label="läuft" /> : a.status === 'fehler' ? <Symbol n="achtung" g={12} /> : null}</button>)}</section>)}{!l.length && <p class="leer">Deine Aufträge stehen später hier.</p>}</div>
    <div class="leiste-fuss"><button aria-current={s.name === 'modelle' ? 'page' : undefined} title="Modelle" onClick={() => geheZu('modelle')}><Symbol n="chip" /><span>Modelle</span></button><button aria-current={s.name === 'einstellungen' ? 'page' : undefined} title="Einstellungen" onClick={() => geheZu('einstellungen')}><Symbol n="zahnrad" /><span>Einstellungen</span></button></div></nav>;
}

const Meldungen = () => <div class="meldungen" role="status" aria-live="polite">{meldungen.value.map((m) => <div key={m.id} class={`meldung ist-${m.art}`}><Symbol n={m.art === 'fehler' ? 'achtung' : 'haken'} g={15} /><span>{m.text}</span>{m.knopf && <button class="knopf-text klein" onClick={m.knopf.tun}>{m.knopf.name}</button>}<button class="knopf-rund" aria-label="Schließen" onClick={() => wegMit(m.id)}><Symbol n="kreuz" g={11} /></button></div>)}</div>;

// Kurzer Kopf in VS Code: wo gedacht wird und der Weg zurück.
const KopfVscode = () => <header class="kopf-vscode">{seite.value.name !== 'start' && <button class="knopf-rund" aria-label="Zurück zur Startseite" onClick={() => geheZu('start')}><Symbol n="links" g={15} /></button>}<Quelle /><span class="luft" /><button class="knopf-rund" aria-label="Vorschau" title="Vorschau" onClick={() => starteVorschau()}><Symbol n="auge" g={15} /></button><button class="knopf-rund" aria-label="Modelle" title="Modelle" onClick={() => geheZu('modelle')}><Symbol n="chip" g={15} /></button></header>;

export function Rahmen() {
  const s = seite.value, vs = ort === 'vscode';
  useEffect(() => {
    const taste = (e) => {
      const m = e.ctrlKey || e.metaKey, k = e.key.toLowerCase();
      if (e.key === 'Escape') { if (palette.value) return; if (waehlt.value) { waehlt.value = false; return; } if (offen.value && offen.value.laeuft && !e.defaultPrevented) haltAn(); return; }
      if (!m || e.altKey || e.shiftKey || vs) return;
      if (k === 'k') { e.preventDefault(); palette.value = !palette.value; } else if (k === 'n') { e.preventDefault(); neuerAuftrag(); } else if (k === 'b') { e.preventDefault(); leiste.value = !leiste.value; } else if (k === 'j') { e.preventDefault(); if (bank.value.offen) bank.value = { ...bank.value, offen: false }; else zeigeBank(bank.value.reiter); } else if (k === ',') { e.preventDefault(); geheZu('einstellungen'); }
    };
    window.addEventListener('keydown', taste); return () => window.removeEventListener('keydown', taste);
  }, []);
  useEffect(() => { document.title = s.name === 'auftrag' && offen.value ? `${offen.value.titel} – Maios Werkstatt` : 'Maios Werkstatt'; });
  if (!stand.value) return <div class="warten" />;
  const mitte = s.name === 'auftrag' ? <AuftragSeite /> : s.name === 'modelle' ? <Modelle /> : s.name === 'einstellungen' ? <Einstellungen /> : <Start />;
  return <div class={`rahmen ${vs ? 'in-vscode' : ''} ${leiste.value ? '' : 'leiste-zu'}`}>{vs ? <KopfVscode /> : <Titelleiste />}<div class="rahmen-innen">{!vs && <Auftraege />}<main class="mitte">{mitte}</main>{!vs && bank.value.offen && <Werkbank />}</div><Meldungen />{palette.value && <Palette />}</div>;
}
