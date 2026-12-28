// Seite „Modelle“: was gerade denkt, was es heute gekostet hat (nichts), und
// wie man einen neuen Anbieter oder ein Laptop-Modell dazuholt.
import { useState } from 'preact/hooks';
import { modelle, einst, setze, tu, sag, stand } from '../zustand.js';
import { rufe, ort } from '../bruecke.js';
import { Symbol } from '../symbole.jsx';
import { kopiere } from '../text.jsx';
import { Balken, Schalter, Sicher, gb, zahl, uhrzeit, dauer } from './bausteine.jsx';

const bisWann = (b) => { const d = b - Date.now(); if (d < 90000) return 'gleich wieder'; if (d < 5400000) return `in ${Math.round(d / 60000)} Minuten`; const m = new Date(b); return `${m.toDateString() === new Date().toDateString() ? 'um' : 'morgen um'} ${uhrzeit(b)}`; };

// Drei Schritte und ein Feld: so kommt ein kostenloser Schlüssel hinein.
export function Schluesselfeld({ a, fertig = () => {} }) {
  const [s, setS] = useState(''), [konto, setKonto] = useState(''), [basis, setBasis] = useState(''), [laeuft, setLaeuft] = useState(false), [fehler, setFehler] = useState('');
  if (!a) return null;
  const los = async (e) => { e.preventDefault(); setLaeuft(true); setFehler(''); try { const r = await rufe('schluessel', { anbieter: a.id, schluessel: s, konto, basis }); setS(''); sag(`${a.name} ist verbunden, ${r.modelle === 1 ? 'ein Modell' : `${r.modelle} Modelle`} bereit.`, 'ok'); fertig(); } catch (f) { setFehler(f.message); } setLaeuft(false); };
  return <form class="schluesselfeld" onSubmit={los}>
    {a.schritte && <ol>{a.schritte.map((x, i) => <li key={i}>{x}</li>)}</ol>}
    {a.seite && <button type="button" class="knopf-rand klein" onClick={() => tu('oeffne', { adresse: a.seite })}>{a.dienst ? 'FreeLLMAPI öffnen' : 'Seite öffnen'}<Symbol n="raus" g={13} /></button>}
    {a.freieAdresse && <input type="url" placeholder="Adresse, z. B. https://…/v1" aria-label="Adresse" value={basis} onInput={(e) => setBasis(e.currentTarget.value)} />}
    {a.konto && <input type="text" placeholder="Konto-Nummer (32 Zeichen)" aria-label="Konto-Nummer" value={konto} onInput={(e) => setKonto(e.currentTarget.value)} />}
    <div class="feld-knopf"><input type="password" autocomplete="off" spellcheck={false} placeholder={a.freieAdresse ? 'Schlüssel, falls nötig' : 'Schlüssel hier einfügen'} aria-label={`Schlüssel für ${a.name}`} value={s} onInput={(e) => setS(e.currentTarget.value)} /><button class="knopf-tinte" disabled={laeuft || (!s.trim() && !a.freieAdresse)}>{laeuft ? 'Prüft …' : 'Eintragen'}</button></div>
    {fehler && <p class="feld-fehler" role="alert">{fehler}</p>}
    <p class="klein-text">{a.daten} Der Schlüssel bleibt verschlüsselt auf diesem Rechner.</p>
  </form>;
}

function Anbieter({ a }) {
  const [auf, setAuf] = useState(false), aus = einst.value.aus || [], ganzAus = aus.includes(a.id), da = a.verbunden, dran = a.modelle.filter((m) => !m.aus && !m.kostet && !m.sperre);
  const n = a.modelle.reduce((s, m) => s + ((m.heute && m.heute.n) || 0), 0), grenze = a.grenzen && a.grenzen.rpd ? (a.gemeinsam ? a.grenzen.rpd : a.grenzen.rpd * Math.max(1, a.modelle.filter((m) => !m.kostet).length)) : 0;
  const art = !da ? 'fehlt' : a.fehler ? 'fehler' : ganzAus ? 'aus' : a.sperre ? 'pause' : dran.length ? 'ok' : 'pause';
  const satz = { fehlt: a.kurz, fehler: a.fehler && (a.fehler.art === 'schluessel' ? 'Der Schlüssel gilt nicht mehr' : 'Gerade nicht erreichbar'), aus: 'Ausgeschaltet', pause: a.sperre ? `Pause, geht ${bisWann(a.sperre.bis)} weiter` : 'Alle Modelle machen gerade Pause', ok: `${dran.length} ${dran.length === 1 ? 'Modell' : 'Modelle'} bereit${n ? `, heute ${zahl(n)} ${n === 1 ? 'Anfrage' : 'Anfragen'}` : ''}` }[art];
  const setzeAus = (id, an) => setze('aus', an ? aus.filter((x) => x !== id) : [...new Set([...aus, id])]).then(() => setTimeout(() => rufe('modelle').then((m) => { modelle.value = m; }), 50));
  return <section class={`anbieter ist-${art}`}>
    <div class="anbieter-zeile"><button class="anbieter-name" aria-expanded={auf} onClick={() => setAuf(!auf)}><Symbol n={auf ? 'runter' : 'weiter'} g={12} /><b>{a.name}</b><span>{satz}</span></button>{grenze > 0 && da && <span class="anbieter-verbrauch mono">{n}/{grenze}<Balken anteil={n / grenze} name="Heute verbraucht" /></span>}{da ? <Schalter an={!ganzAus} setze={(an) => setzeAus(a.id, an)} name={`${a.name} benutzen`} /> : <button class="knopf-rand klein" onClick={() => setAuf(true)}>Einrichten</button>}</div>
    {auf && <div class="anbieter-mehr">
      {!da && a.dienst && a.id !== 'freellmapi' ? <p class="klein-text">Starte {a.name} auf diesem Rechner, dann erscheint es hier von selbst.</p> : !da ? <Schluesselfeld a={a} /> : <>
        <ul class="modell-liste">{a.modelle.map((m) => <li key={m.key} class={m.kostet || m.aus ? 'blass' : ''}><span><b>{m.name}</b><small>{m.kostet ? 'nur gegen Bezahlung, wird nie benutzt' : m.sperre ? `${m.sperre.grund}, ${bisWann(m.sperre.bis)}` : [m.ersteMs ? `erste Wörter nach ${(m.ersteMs / 1000).toFixed(1).replace('.', ',')} s` : null, m.heute && m.heute.n ? `heute ${m.heute.n}` : null, m.bild ? 'sieht Bilder' : null].filter(Boolean).join(', ')}</small></span>{!m.kostet && <Schalter an={!m.aus} setze={(an) => setzeAus(m.key, an)} name={`${m.name} benutzen`} />}</li>)}</ul>
        <p class="klein-text">{a.daten}</p>
        {!a.dienst || a.id === 'freellmapi' ? <Sicher class="knopf-text klein" frage="Schlüssel wirklich entfernen?" tun={() => tu('schluesselWeg', { anbieter: a.id })}><Symbol n="muell" g={13} />Schlüssel entfernen</Sicher> : null}</>}
    </div>}
  </section>;
}

export function LaptopModell({ m }) {
  const l = m.laedt;
  return <div class={`laptop-modell ${m.da ? 'da' : ''}`}>
    <div><b>{m.name}</b><small>{m.firma}, {gb(m.groesse)}</small></div><p>{m.kurz}</p>
    {l ? <div class="laedt"><Balken anteil={l.geladen / l.gesamt} name="Geladen" /><span class="mono">{gb(l.geladen)} von {gb(l.gesamt)}{l.sekunden ? `, noch ${dauer(l.sekunden * 1000)}` : ''}</span><button class="knopf-text klein" onClick={() => tu('lokalHalt')}><Symbol n="pause" g={13} />Anhalten</button></div>
      : m.da ? <p class="laptop-da"><Symbol n="haken" g={14} />{m.ausStudio ? 'Liegt schon da, von Maios Studio' : 'Bereit'}{!m.ausStudio && !m.eigen && <Sicher class="knopf-text klein" frage={`${gb(m.groesse)} wirklich löschen?`} tun={() => tu('lokalWeg', { id: m.id })}>Löschen</Sicher>}</p>
        : <div class="reihe"><button class="knopf-rand klein" disabled={!m.passt} onClick={() => tu('lokalLade', { id: m.id })}><Symbol n="laden" g={14} />{m.teil ? `Weiter laden, noch ${gb(m.groesse - m.teil)}` : `Laden, ${gb(m.groesse)}`}</button>{m.passt ? m.danach != null && <small>Danach sind noch {gb(m.danach)} frei</small> : <small class="feld-fehler">Zu wenig Platz auf der Festplatte</small>}</div>}
    {m.fehler && <p class="feld-fehler">{m.fehler}</p>}{!m.genugRam && !m.da && <p class="klein-text">Dieser Rechner hat dafür eher zu wenig Arbeitsspeicher.</p>}
  </div>;
}

export function Modelle() {
  const m = modelle.value; if (!m) return <div class="seite"><h1>Modelle</h1></div>;
  const cloud = m.anbieter.filter((a) => a.ort === 'cloud'), dienste = m.anbieter.filter((a) => a.ort === 'laptop' && !a.eingebaut && a.modelle.length), summe = (l) => l.reduce((s, a) => s + a.modelle.reduce((x, y) => x + ((y.heute && y.heute.n) || 0), 0), 0), c = summe(cloud), l = summe(m.anbieter.filter((a) => a.ort === 'laptop'));
  const eigen = cloud.filter((a) => a.id !== 'eigen').sort((a, b) => b.verbunden - a.verbunden);
  return <div class="seite modelle-seite">
    <h1>Modelle</h1>
    <p class="vorspann">{c + l ? <>Heute {zahl(c + l)} {c + l === 1 ? 'Anfrage' : 'Anfragen'}, davon {zahl(l)} auf dem Laptop. </> : 'Heute noch keine Anfrage. '}Alles hier ist kostenlos. Ist ein Kontingent leer, nimmt die Werkstatt von selbst das nächste Modell.</p>
    <h2><Symbol n="cloud" />Cloud</h2>
    <div class="kasten">{eigen.map((a) => <Anbieter key={a.id} a={a} />)}{cloud.filter((a) => a.id === 'eigen').map((a) => <Anbieter key={a.id} a={a} />)}</div>
    <h2><Symbol n="laptop" />Auf diesem Laptop</h2>
    {m.lokal && m.lokal.verfuegbar ? <><p class="klein-text">Arbeitsspeicher {gb(m.lokal.speicher.gesamt)}, davon frei {gb(m.lokal.speicher.frei)}. {m.lokal.laeuft ? <>Ein Modell ist gestartet und hält Arbeitsspeicher belegt. <button class="knopf-text klein" onClick={() => tu('lokalEnde')}>Jetzt freigeben</button></> : 'Das Modell startet erst, wenn es gebraucht wird.'}</p><div class="kasten laptop-liste">{m.lokal.modelle.map((x) => <LaptopModell key={x.id} m={x} />)}</div></> : <p class="klein-text">{ort === 'vscode' ? 'Laptop-Modelle bringt die App „Maios Werkstatt“ mit. Ist sie installiert, benutzt VS Code sie von selbst.' : 'Auf diesem Rechner nicht verfügbar.'}</p>}
    {dienste.length > 0 ? <div class="kasten">{dienste.map((a) => <Anbieter key={a.id} a={a} />)}</div> : ort !== 'vscode' && <p class="klein-text">Ollama und LM Studio werden erkannt, sobald sie laufen.</p>}
    {ort === 'vscode' ? <ImChat /> : <Andere />}
  </div>;
}

const ImChat = () => <><h2><Symbol n="code" />Im Chat von VS Code</h2><p class="klein-text">VS Code bringt einen eigenen Chat mit. Auch dort antworten diese Modelle, ohne Anmeldung bei GitHub. Er schickt bei jedem Schritt viel mehr Text mit als die Werkstatt, das Kontingent ist also schneller leer. Und es gelten seine Regeln: Vor Kasse, Preisen und Rechtstexten fragt er nicht eigens nach.</p><button class="knopf-rand klein" onClick={() => tu('imChat')}>Chat mit diesen Modellen öffnen</button></>;

function Andere() {
  const s = stand.value.schnittstelle; if (!s) return null;
  return <><h2><Symbol n="schluessel" />Für andere Programme</h2><div class="kasten andere"><div class="andere-kopf"><p>Cline, Continue, Open WebUI und jedes Programm mit OpenAI-Anschluss können dieselben Modelle benutzen, solange die Werkstatt läuft. VS Code verbindet sich von selbst.</p><Schalter an={einst.value.schnittstelle} setze={(an) => setze('schnittstelle', an)} name="Anschluss für andere Programme" /></div>
    {einst.value.schnittstelle && <dl><dt>Adresse</dt><dd class="mono">{s.adresse}<button class="knopf-text klein" onClick={() => kopiere(s.adresse)}><Symbol n="kopie" g={13} />Kopieren</button></dd><dt>Schlüssel</dt><dd class="mono">{'•'.repeat(18)}<button class="knopf-text klein" onClick={() => tu('kopiereSchnittstelle').then((r) => r !== undefined && sag('Schlüssel kopiert.'))}><Symbol n="kopie" g={13} />Kopieren</button></dd><dt>Modell</dt><dd class="mono">maios-auto</dd></dl>}</div></>;
}
