// Startseite: der leere Auftragszettel und darunter die Auftragskarten. Ist
// noch kein Modell da, steht stattdessen, wie man in einer Minute zu einem kommt.
import { useState } from 'preact/hooks';
import { stand, projekt, entwurf, modelle, einst, bereit, cloudDa, laptopDa, setze, tu, geheZu, neuerAuftrag, auftraege, oeffneAuftrag, bauInVscode } from '../zustand.js';
import { ort } from '../bruecke.js';
import { Symbol } from '../symbole.jsx';
import { Zettel } from './zettel.jsx';
import { Schluesselfeld, LaptopModell } from './modelle.jsx';
import { NeuerStand } from './neuer-stand.jsx';

export function Start() {
  const s = stand.value, k = entwurf.value.karte, m = modelle.value, nurLaptop = m && einst.value.quelle === 'auto' && laptopDa.value && !cloudDa.value;
  return <div class="seite start">
    <h1>{k ? s.karten.find((x) => x.id === k).kurz : 'Was soll gemacht werden?'}</h1>
    {!projekt.value && !k && <Ordnerwahl />}
    <NeuerStand />
    <Zettel />
    {m && !bereit.value ? <Einrichten /> : !k && <>{nurLaptop && !einst.value.cloudAus ? <MitCloud /> : <InVscode />}<Karten /></>}
  </div>;
}

// Findet die Werkstatt ein Modell auf dem Laptop, kann es sofort losgehen. Dass es mit der Cloud
// viel schneller geht, merkt man dann aber nicht.
function MitCloud() {
  const [auf, setAuf] = useState(false);
  if (auf) return <section class="weg mit-cloud"><h2><Symbol n="cloud" />Google-Schlüssel eintragen</h2><CloudWeg /></section>;
  return <div class="angebot"><Symbol n="cloud" g={16} /><span>Gerade denkt nur dein Laptop. Die Cloud ist viel schneller, programmiert besser und kostet auch nichts.</span><button class="knopf-rand klein" onClick={() => setAuf(true)}>Einrichten</button><button class="knopf-rund" aria-label="Nicht mehr anbieten" onClick={() => setze('cloudAus', true)}><Symbol n="kreuz" g={12} /></button></div>;
}

// Einmal anbieten, was sonst nur in den Einstellungen steht.
function InVscode() {
  const v = stand.value.vscode, [laeuft, setLaeuft] = useState(false);
  if (!v || !v.da || v.eingebaut || einst.value.vscodeAus) return null;
  return <div class="angebot"><Symbol n="code" g={16} /><span>Die Werkstatt gibt es auch als Seitenleiste in VS Code.</span><button class="knopf-rand klein" disabled={laeuft} onClick={async () => { setLaeuft(true); await bauInVscode(); setLaeuft(false); }}>{laeuft ? 'Baut ein …' : 'Dort einbauen'}</button><button class="knopf-rund" aria-label="Nicht mehr anbieten" onClick={() => setze('vscodeAus', true)}><Symbol n="kreuz" g={12} /></button></div>;
}

export function Ordnerwahl() {
  const s = stand.value, da = (s.vorschlaege || []).concat((einst.value.zuletzt || []).filter((x) => !(s.vorschlaege || []).includes(x)));
  return <div class="hinweis-kasten"><p><b>Welcher Ordner?</b> Nimm den Ordner, in dem der Shop liegt. Die Werkstatt liest und ändert nur dort.</p><div class="reihe">{da.slice(0, 3).map((o) => <button key={o} class="knopf-rand klein" title={o} onClick={() => tu('projekt', { ordner: o })}><Symbol n="ordner" g={14} />{o.split(/[\\/]/).slice(-2).join('/')}</button>)}<button class="knopf-rand klein" onClick={() => tu('waehleOrdner')}><Symbol n="plus" g={13} />Ordner wählen</button></div></div>;
}

function Karten() {
  const s = stand.value, letzte = auftraege.value.slice(0, 3);
  return <div class="karten">{s.gruppen.map(([g, name]) => <section key={g} class={`kartengruppe g-${g}`}><h2>{name}</h2><div>{s.karten.filter((k) => k.gruppe === g).map((k) => { const zu = k.braucht && !projekt.value; return <button key={k.id} class="karte" disabled={zu} title={zu ? 'Öffne zuerst den Projektordner' : k.kurz} onClick={() => neuerAuftrag(k.id)}><Symbol n={k.symbol} karte g={17} /><span><b>{k.titel}</b><small>{k.kurz}</small></span></button>; })}</div></section>)}
    {ort === 'vscode' && letzte.length > 0 && <section class="kartengruppe"><h2>Zuletzt</h2><div>{letzte.map((a) => <button key={a.id} class="karte" onClick={() => oeffneAuftrag(a.id)}><Symbol n="verlauf" g={16} /><span><b>{a.titel}</b></span></button>)}</div></section>}</div>;
}

// Google mit eigenem Schlüssel. Liegt FreeLLMAPI auf dem Rechner, reicht dafür ein Klick.
function CloudWeg() {
  const m = modelle.value, [fk, setFk] = useState(false);
  return <><Schluesselfeld a={m.anbieter.find((x) => x.id === 'google')} />{m.freeKey && <button class="knopf-text" disabled={fk} onClick={async () => { setFk(true); await tu('freeKeyUebernehmen'); setFk(false); }}><Symbol n="schluessel" g={14} />FreeLLMAPI auf diesem PC benutzen</button>}</>;
}

// Zwei Wege zum ersten Modell. Was schon da ist, steht zuerst.
function Einrichten() {
  const q = einst.value.quelle, m = modelle.value, lokal = m.lokal && m.lokal.verfuegbar ? m.lokal.modelle[0] : null;
  if (q === 'cloud' && laptopDa.value) return <div class="einrichten"><p class="einrichten-satz">Für die Cloud fehlt noch ein kostenloser Schlüssel. Auf dem Laptop kannst du sofort loslegen.</p><button class="knopf-rand" onClick={() => setze('quelle', 'laptop')}><Symbol n="laptop" />Auf dem Laptop arbeiten</button><section class="weg"><h2>Google-Schlüssel eintragen</h2><CloudWeg /></section></div>;
  if (q === 'laptop' && cloudDa.value) return <div class="einrichten"><p class="einrichten-satz">Auf diesem Laptop liegt noch kein Modell. In der Cloud kannst du sofort loslegen.</p><button class="knopf-rand" onClick={() => setze('quelle', 'cloud')}><Symbol n="cloud" />In der Cloud arbeiten</button>{lokal && <section class="weg"><h2>Modell laden</h2><LaptopModell m={lokal} /></section>}</div>;
  return <div class="einrichten">
    <p class="einrichten-satz">Zuerst braucht die Werkstatt ein Modell, das für sie denkt. {lokal ? 'Beides kostet nichts, und du kannst auch beides einrichten.' : 'Das kostet nichts.'}</p>
    <div class="wege">
      <section class="weg"><h2><Symbol n="cloud" />Cloud</h2><p>Schnell und gut im Programmieren. Dauert eine Minute, braucht Internet.</p><CloudWeg /></section>
      {lokal && <section class="weg"><h2><Symbol n="laptop" />Laptop</h2><p>Läuft ohne Internet, nichts verlässt den Rechner. Langsamer, gut für Texte, Fragen und kleine Änderungen.</p><LaptopModell m={lokal} /></section>}
    </div>
    <button class="knopf-text" onClick={() => geheZu('modelle')}>Alle Anbieter ansehen<Symbol n="weiter" g={11} /></button>
  </div>;
}
