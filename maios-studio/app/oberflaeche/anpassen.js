// Fenster „Anpassen“: Links läuft das Video schon, rechts stehen Wunsch, Texte, Farben und Ton. Jede Änderung zeigt sich gleich in der Vorschau,
// und was hier läuft, wird später genau so gerechnet. Neue Texte zu einem Wunsch schreibt der Texthelfer, so oft man will.

import { h, m, symbol, fensterVon, melde, versuche, stimmwahl, produktbild } from './bau.js';
import { vorschau } from './vorschau.js';
import * as helfer from './texthelfer.js';

// Namen der Texte im Drehbuch (stile/regie.js), in der Reihenfolge, in der sie hier stehen
const NAMEN = {
  haken: 'Einstieg', frage: 'Frage', lage: 'Problem', akte: 'Geschichte', versuch: 'Versuch', gegner: 'Gegner', ausweg: 'Ausweg', tipp: 'Tipp', satz: 'Satz', schritt: 'Schritt', uebergang: 'Übergang',
  da: 'Auflösung', antwort: 'Antwort', jubel: 'Jubel', zeile: 'Zeile', fakt: 'Angabe', sagt: 'Stimme'
};
const REIHE = Object.keys(NAMEN), teile = (name) => /^([a-z]+?)(\d?)$/.exec(name).slice(1);
const platz = (name) => { const [art, nr] = teile(name); return REIHE.indexOf(art) * 10 + Number(nr); };
const flach = (t) => t.replace(/\|/g, '\n').replace(/\*/g, '');
/** Vorschläge für das Wunschfeld; jedes Fenster zeigt ein paar davon. */
const BEISPIELE = ['Frecher', 'Wie ein Krimi', 'Als Fußballkommentar', 'Für Oma', 'In einer WG', 'Trockener Humor', 'Beim Camping', 'Mit Opa', 'Montagmorgen', 'Aus Sicht des Hundes', 'Gleich kommt Besuch', 'Wie im Märchen', 'Für Studenten', 'Kürzer und direkter'];

/**
 * a = { stil, stilName, bild, produkte: [ids], wunsch, folge, stimme } wird beim Einstellen fortgeschrieben; fertig heißt, diese Fassung gibt es schon als Video.
 * kann: Farben und Musik aus stile/menue.js; produkte: Liste des Shops; waehle() öffnet das Produktfenster und schreibt a.produkte um; frei(folge, a) sorgt dafür, dass keine Fassung doppelt vergeben wird.
 * knopf: Aufschrift des Hauptknopfs. Liefert true, wenn das Video gemacht werden soll, sonst false.
 */
export function passeAn(a, { kann, produkte, waehle, frei = (f) => f, knopf = 'Dieses Video machen' }) {
  return new Promise((antwort) => {
    const anfang = JSON.stringify([a.wunsch, a.folge, a.stimme, a.produkte]), felder = new Map(), film = vorschau({ bild: a.bild });
    let entwurf = null, nr = 0, erste = null, machen = false;
    // Texthelfer: was er gerade schreibt, sein letzter Wunsch, die Einstiege zur Auswahl, seine Idee dahinter und die Texte davor
    let schreibt = null, wartet = null, letzter = null, nochmal = 0, einstiege = [], idee = '';
    let erklaert = false;
    const vorige = [], gezeigt = new Map();
    a.wunsch = structuredClone(a.wunsch || {});
    const setze = (name, wert) => { if (wert === undefined || wert === null) delete a.wunsch[name]; else a.wunsch[name] = wert; };

    /** Neuer Entwurf; ab = Sekunde, an der die Vorschau weiterläuft. ohneFilm: Gleich kommen neue Texte, bis dahin bleibt die Vorschau, wie sie ist. */
    async function zeichne(ab, ohneFilm) {
      const ich = ++nr;
      male();
      try {
        const e = await m.entwurf({ stil: a.stil, produkte: a.produkte, folge: a.folge, wunsch: a.wunsch, stimme: !!a.stimme });
        if (ich !== nr) return;
        const f = a.folge ? e.folge : frei(e.folge, a);
        a.folge = f;
        erste ||= f;
        if (f !== e.folge) { await zeichne(ab, ohneFilm); return; }
        entwurf = e;
        if (!ohneFilm) film.lade(e, ab);
        male();
      } catch (f) { if (ich === nr) { console.error(f); film.fehler(); } }
    }
    let uhr;
    const bald = (ab) => { clearTimeout(uhr); uhr = setTimeout(() => zeichne(ab), 450); };

    // Texte: ein Feld je Satz, der im Film vorkommt. Leer heißt wieder der Vorschlag der App.
    const texte = h('ul.texte'), vorschlaege = h('div.vorschlaege', { role: 'group', 'aria-label': 'Andere Einstiege' });
    const maleVorschlaege = () => {
      const andere = einstiege.filter((t) => eineZeile(t) !== wert('haken'));
      vorschlaege.replaceChildren(...andere.map((t) => h('button', { disabled: !!schreibt, onclick: () => { merke('haken', t); zeichne(0); } }, t)));
      vorschlaege.hidden = !andere.length;
    };
    function maleTexte() {
      const da = [...entwurf.texte].sort((x, y) => platz(x.name) - platz(y.name)), art = (x) => teile(x.name)[0];
      for (const [name, f] of felder) if (!da.some((t) => t.name === name)) { f.li.remove(); felder.delete(name); }
      for (const t of da) {
        let f = felder.get(t.name);
        if (!f) {
          const id = `text-${t.name}`, feld = h('textarea', { id, rows: 1, maxlength: 160, oninput: () => { merke(t.name, feld.value); bald(t.name === 'haken' ? 0 : undefined); }, onblur: () => { if (!feld.value.trim()) male(); } });
          const weg = h('button.symbol', { 'aria-label': 'Vorschlag der App nehmen', title: 'Vorschlag der App nehmen', onclick: () => { merke(t.name, ''); zeichne(); } }, symbol('zurueck', 16));
          const anders = h('button.symbol', { 'aria-label': 'Anderen Satz schreiben', title: 'Anderer Satz', onclick: versuche(() => schreibe({ nur: t.name })) }, symbol('mischen', 16));
          f = { feld, weg, anders, li: h('li', {}, h('label', { for: id }), h('span.feld', {}, feld, h('span.werkzeug', {}, anders, weg)), t.name === 'haken' && vorschlaege) };
          felder.set(t.name, f);
        }
        const gleiche = da.filter((x) => art(x) === art(t));
        f.li.firstChild.textContent = `${NAMEN[art(t)]}${gleiche.length > 1 ? ` ${gleiche.indexOf(t) + 1}` : ''}`;
        f.vorgabe = flach(t.vorgabe);
        texte.append(f.li);
      }
    }
    const merke = (name, text) => {
      const f = felder.get(name), alle = { ...a.wunsch.texte };
      if (!text.trim() || (f && text.trim() === f.vorgabe)) delete alle[name]; else alle[name] = text;
      setze('texte', Object.keys(alle).length ? alle : null);
    };
    const eineZeile = (t) => t.replace(/\s+/g, ' ').trim(), wert = (name) => { const f = felder.get(name); return eineZeile((a.wunsch.texte || {})[name] ?? (f ? f.vorgabe : '')); };

    // Farben, Ton und Tempo
    const knoepfe = (werte, nimm) => werte.map(([wert, text, eigen = {}]) => h('button', { ...eigen, 'data-wert': String(wert), onclick: () => { nimm(wert); zeichne(); } }, text));
    const wahl = (name, werte, nimm) => h('div.gruppe', { role: 'group', 'aria-label': name }, knoepfe(werte, nimm)), nimmFarbe = (w) => setze('farbe', w || null);
    const farben = h('div', { role: 'group', 'aria-label': 'Farben im Video' }, h('div.gruppe', {}, knoepfe([['', 'Wechselt'], ['original', 'Wie im Menü']], nimmFarbe)),
      h('div.flecken', {}, knoepfe(Object.entries(kann.farben).map(([k, f]) => [k, '', { 'aria-label': f.name, title: f.name, class: 'fleck', style: `--feld:${f.feld}` }]), nimmFarbe)));
    const tempo = wahl('Tempo', [['ruhig', 'Ruhig'], ['', 'Normal'], ['flott', 'Flott']], (w) => setze('tempo', w || null));
    const klaenge = wahl('Geräusche', [['', 'An'], ['aus', 'Aus']], (w) => setze('geraeusche', w ? false : null));
    const musik = h('select', { 'aria-label': 'Musik', onchange: () => { setze('musik', musik.value || null); zeichne(); } }, new Option('Wechselt', ''), kann.musik.map((s) => new Option(`${s.name}: ${s.text}`, s.id)), new Option('Ohne Musik', 'ohne'));
    const stimme = stimmwahl({ onchange: () => { a.stimme = stimme.value; zeichne(); } }), produktfarben = h('div');
    function maleProduktfarben() {
      produktfarben.replaceChildren(...entwurf.gefaerbt.map((id) => {
        const p = produkte.find((x) => x.id === id), jetzt = (a.wunsch.produktfarbe || {})[id];
        return h('section', {}, h('h3', {}, entwurf.gefaerbt.length > 1 ? `Farbe: ${p.wort}` : 'Farbe des Produkts'), h('div.gruppe', { role: 'group' }, [[undefined, 'Wechselt'], ...p.farben.map((f) => [f.nr, f.name])].map(([wert, name]) => h('button', {
          class: wert === undefined ? null : 'produktfarbe', 'aria-pressed': jetzt === wert, 'aria-label': name, title: name,
          onclick: () => { const alle = { ...a.wunsch.produktfarbe }; if (wert === undefined) delete alle[id]; else alle[id] = wert; setze('produktfarbe', Object.keys(alle).length ? alle : null); zeichne(); }
        }, wert === undefined ? name : produktbild(id, wert)))));
      }));
    }

    // Wunschfeld
    const wunsch = h('textarea', {
      rows: 2, maxlength: 500, 'aria-label': 'Dein Wunsch', placeholder: 'Zum Beispiel: Ruhiger, in Blau, und es soll um den ersten Kaffee am Morgen gehen',
      onfocus: () => { if (helfer.bereit()) m.texthelfer.bereite(); },
      onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); if (!schreibt) setzeUm(); } }
    }, a.wunsch.freitext || '');
    const umsetzen = h('button', { onclick: () => (schreibt ? haltAn() : setzeUm()) }), antwortZeile = h('p.antwort', { role: 'status' }), ideeText = h('span'), ideeZeile = h('p.idee', {}, h('b', {}, 'Idee'), ideeText);
    const beispiele = h('div.gruppe', { role: 'group', 'aria-label': 'Ideen für deinen Wunsch' }, BEISPIELE.map((t) => [Math.random(), t]).sort((x, y) => x[0] - y[0]).slice(0, 5).map(([, t]) => h('button', { onclick: () => {
      const da = wunsch.value.trim();
      wunsch.value = !da || BEISPIELE.includes(da) ? t : `${da.replace(/[,.]$/, '')}, ${t[0].toLowerCase()}${t.slice(1)}`;
      setzeUm();
    } }, t)));
    let gesagt = '';
    const sag = (text = '') => { antwortZeile.textContent = [gesagt, text].filter(Boolean).join(' '); };

    /** Wunsch umsetzen: Farben, Ton und Tempo stellt die App selbst ein, was übrig bleibt, wird zu neuen Texten. neu heißt: auf jeden Fall neue Texte. */
    const setzeUm = versuche(async (neu) => {
      const text = wunsch.value.trim();
      gesagt = '';
      if (!text && !neu) { sag('Schreib zuerst, was du dir vorstellst.'); return; }
      const w = await m.verstehe({ text, produkte: entwurf ? entwurf.produkte : a.produkte }), schreiben = neu || !!w.rest;
      // Beim zweiten Mal gilt weiter, was man seitdem von Hand umgestellt hat
      if (text !== (a.wunsch.freitext || '')) {
        const eigene = { ...a.wunsch.texte, ...w.wunsch.texte };
        Object.assign(a.wunsch, w.wunsch, Object.keys(eigene).length ? { texte: eigene } : {});
        setze('freitext', text || null);
        if (w.stimme !== undefined) a.stimme = w.stimme;
        if (w.gesagt.length) gesagt = `Übernommen: ${w.gesagt.join(', ')}.`;
        await zeichne(0, schreiben && helfer.bereit());
      }
      sag();
      if (schreiben) await schreibe({ wunsch: w.rest, fest: Object.keys(w.wunsch.texte || {}) });
    });

    /** Neue Texte: alle, die der Texthelfer in diesem Stil schreiben darf, oder nur einen. fest: Texte, die der Wunsch wörtlich vorgibt. */
    async function schreibe({ wunsch: w = letzter || '', nur, fest = [] }) {
      if (!entwurf || schreibt) return;
      if (!entwurf.schreibbar.length) { sag('In diesem Stil ist jeder Satz eine geprüfte Angabe, deshalb schreibt der Texthelfer hier nichts um. Unten kannst du jeden Text selbst ändern.'); return; }
      if (!helfer.bereit()) { wartet = { wunsch: w, nur, fest }; sag('Für neue Texte braucht die App den Texthelfer. Ist er geladen, schreibt er sofort los.'); laden.scrollIntoView({ block: 'nearest' }); return; }
      const ich = schreibt = { nur, namen: nur ? [nur] : entwurf.schreibbar.filter((n) => !fest.includes(n)), da: {} };
      if (!nur) { nochmal = w === letzter ? nochmal + 1 : 0; letzter = w; }
      for (const n of ich.namen) gezeigt.set(n, new Set([...(gezeigt.get(n) || []), wert(n)]));
      film.pause();
      sag('Der Texthelfer schreibt …');
      male();
      let e = null;
      try {
        e = await helfer.schreib({ stil: a.stil, produkte: entwurf.produkte, bild: entwurf.bild, erzaehlt: entwurf.erzaehlt, wunsch: w, namen: entwurf.schreibbar, jetzt: Object.fromEntries(entwurf.texte.map(({ name }) => [name, wert(name)])), idee, nur, nochmal, nicht: nur ? [...gezeigt.get(nur)] : [] },
          (teil) => { if (schreibt === ich) { ich.da = teil.texte; ich.idee = teil.idee; male(); } });
      } catch (f) { if (schreibt === ich) sag(f.message); ich.fehler = true; }
      if (schreibt !== ich) return;                                 // angehalten oder Fenster zu
      schreibt = null;
      const neue = Object.entries(e ? e.texte : {}).filter(([n]) => ich.namen.includes(n));
      if (neue.length) {
        vorige.push({ texte: a.wunsch.texte, einstiege, idee });
        if (e.einstiege.length) einstiege = e.einstiege;
        idee = e.idee;
        setze('texte', { ...a.wunsch.texte, ...Object.fromEntries(neue) });
        for (const [n, t] of neue) gezeigt.get(n).add(eineZeile(t));
        sag(nur || erklaert ? '' : 'Neue Texte stehen da. Mit dem Zeichen neben einem Satz holst du dir einen anderen.');
        erklaert ||= !nur;
      } else if (!ich.fehler) sag('Dazu ist dem Texthelfer nichts Brauchbares eingefallen. Versuch es noch einmal oder sag es anders.');
      await zeichne(!nur || nur === 'haken' ? 0 : undefined);
    }
    function haltAn() { schreibt = null; m.texthelfer.still(); sag('Angehalten.'); zeichne(); }

    const laden = helfer.kasten(() => { male(); if (wartet && helfer.bereit()) { const w = wartet; wartet = null; schreibe(w); } });
    const neuSchreiben = h('button', { onclick: () => setzeUm(true) }, symbol('mischen', 16), 'Neu schreiben'), zurueckTexte = h('button.leise', { onclick: () => { const v = vorige.pop(); ({ einstiege, idee } = v); setze('texte', v.texte); sag(); zeichne(0); } }, 'Vorige Texte');

    // Fassungen: jede hat andere Texte, Farben und Szenen
    const fassung = h('span', { role: 'status' }), zurueck = h('button.symbol', { 'aria-label': 'Vorige Fassung', onclick: () => blaettere(-1) }, symbol('links'));
    const blaettere = (n) => { if (!a.folge) return; const { stil, produkt } = a.folge; if (stil + n < erste.stil || produkt + n < 1) return; a.folge = { stil: stil + n, produkt: produkt + n }; zeichne(0); };

    const original = h('div.helfer', { hidden: true }, h('p', {}, 'Das ist das Original aus dem Stil-Menü, seine Texte stehen fest. Willst du sie ändern, baut die App die Geschichte nach.'), h('button', { onclick: () => { setze('aenderbar', true); zeichne(0); } }, 'Texte ändern'));
    const vergiss = () => { vorige.length = 0; einstiege = []; idee = ''; gezeigt.clear(); letzter = null; wartet = null; };
    const was = h('button.waehle', { onclick: async () => {
      const vorher = String(a.produkte);
      await waehle();
      if (String(a.produkte) === vorher) return;
      Object.assign(a, { folge: null }); erste = null; setze('texte'); setze('produktfarbe'); vergiss();
      for (const f of felder.values()) f.li.remove();
      felder.clear();
      zeichne(0);
    } });
    const leeren = h('button.leise', { onclick: () => { a.wunsch = {}; wunsch.value = ''; gesagt = ''; sag(); vergiss(); zeichne(0); } }, 'Alles zurücksetzen');
    const los = h('button.haupt', { onclick: () => fertig() }, knopf);

    function male() {
      const w = a.wunsch, drueck = (g, wert) => { for (const b of g.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.wert === wert); };
      drueck(farben, w.farbe || ''); drueck(tempo, w.tempo || ''); drueck(klaenge, w.geraeusche === false ? 'aus' : '');
      musik.value = w.musik || '';
      stimme.value = a.stimme || '';
      leeren.hidden = !Object.keys(w).length;
      umsetzen.textContent = schreibt ? 'Anhalten' : 'Umsetzen';
      for (const b of [neuSchreiben, zurueckTexte, leeren, los, was]) b.disabled = !!schreibt;
      zurueckTexte.hidden = !vorige.length;
      beispiele.hidden = !helfer.bereit();
      ideeText.textContent = schreibt && !schreibt.nur ? schreibt.idee || '' : idee;
      ideeZeile.hidden = !ideeText.textContent;
      if (!entwurf) return;
      fassung.textContent = `Fassung ${a.folge ? a.folge.stil - erste.stil + 1 : ''}`;
      zurueck.disabled = !a.folge || a.folge.stil <= erste.stil;
      maleTexte();
      original.hidden = entwurf.texte.length > 0; neuSchreiben.hidden = !entwurf.schreibbar.length;
      for (const [name, f] of felder) {
        const eigen = (w.texte || {})[name], dran = !!schreibt && schreibt.namen.includes(name), neu = dran && schreibt.da[name];
        if (neu) f.feld.value = neu;
        else if (!dran && (document.activeElement !== f.feld || (!eigen && !f.feld.value.trim()))) f.feld.value = eigen ?? f.vorgabe;
        f.li.classList.toggle('wartet', dran && !neu);
        f.feld.readOnly = dran;
        f.weg.hidden = !eigen || !!schreibt;
        f.anders.hidden = !helfer.bereit() || !entwurf.schreibbar.includes(name);
        f.anders.disabled = !!schreibt;
      }
      maleVorschlaege();
      maleProduktfarben();
      const da = (a.produkte.length ? a.produkte : entwurf.produkte).map((id) => produkte.find((p) => p.id === id)).filter(Boolean);
      was.replaceChildren(...da.slice(0, 5).map((p) => produktbild(p.id)), h('span', {}, da.length === 1 ? da[0].name : da.map((p) => p.wort).join(', ')));
    }

    const d = fensterVon('anpassen', a.stilName, was,
      h('div.buehne', {}, film.huelle, film.leiste, h('div.blaettern', {}, zurueck, fassung, h('button', { onclick: () => blaettere(1) }, 'Andere Fassung', symbol('rechts', 16)))),
      h('div.regler', {},
        h('section.prompt', {}, h('h3', {}, 'Was soll anders werden?'), h('div.zeile', {}, wunsch, umsetzen), beispiele, laden, antwortZeile, ideeZeile),
        h('section.spalte', {}, h('div.titelzeile', {}, h('h3', {}, 'Texte im Video'), zurueckTexte, neuSchreiben), texte, original, h('p.klein', {}, 'Was du über das Produkt schreibst, muss stimmen.')),
        h('div.spalte', {},
          h('section', {}, h('h3', {}, 'Farben im Video'), farben), produktfarben,
          h('section', {}, h('h3', {}, 'Tempo'), tempo), h('section', {}, h('h3', {}, 'Musik'), musik), h('section', {}, h('h3', {}, 'Stimme'), stimme), h('section', {}, h('h3', {}, 'Geräusche'), klaenge),
          h('p.klein', {}, 'Die Vorschau spielt nur die Musik. Stimme und Geräusche kommen dazu, wenn das Video gemacht wird.'))),
      h('div.fuss', {}, leeren, h('div.gruppe', {}, h('button', { onclick: () => d.close() }, 'Fertig'), los)));
    function fertig() {
      if (a.fertig && JSON.stringify([a.wunsch, a.folge, a.stimme, a.produkte]) === anfang) { melde('So gibt es das Video schon. Ändere etwas oder nimm eine andere Fassung.'); return; }
      machen = true;
      d.close();
    }
    d.addEventListener('close', () => { clearTimeout(uhr); nr++; if (schreibt) { schreibt = null; m.texthelfer.still(); } wartet = null; film.schliesse(); antwort(machen); });
    zeichne(0);
  });
}
