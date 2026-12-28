// Fenster „Anpassen“: Links läuft das Video schon, rechts stehen Wunsch, Texte, Farben und Ton. Jede Änderung zeigt sich gleich in der Vorschau,
// und was hier läuft, wird später genau so gerechnet.

import { h, m, symbol, fensterVon, melde, stimmwahl, produktbild } from './bau.js';
import { vorschau } from './vorschau.js';

// Namen der Texte im Drehbuch (stile/regie.js), in der Reihenfolge, in der sie hier stehen
const NAMEN = {
  haken: 'Einstieg', frage: 'Frage', lage: 'Problem', akte: 'Geschichte', versuch: 'Versuch', gegner: 'Gegner', ausweg: 'Ausweg', tipp: 'Tipp', satz: 'Satz', schritt: 'Schritt', uebergang: 'Übergang',
  da: 'Auflösung', antwort: 'Antwort', jubel: 'Jubel', zeile: 'Zeile', fakt: 'Angabe', sagt: 'Stimme'
};
const REIHE = Object.keys(NAMEN), teile = (name) => /^([a-z]+?)(\d?)$/.exec(name).slice(1);
const platz = (name) => { const [art, nr] = teile(name); return REIHE.indexOf(art) * 10 + Number(nr); };
const flach = (t) => t.replace(/\|/g, '\n').replace(/\*/g, '');

/**
 * a = { stil, stilName, bild, produkte: [ids], wunsch, folge, stimme } wird beim Einstellen fortgeschrieben; fertig heißt, diese Fassung gibt es schon als Video.
 * kann: Farben und Musik aus stile/menue.js; produkte: Liste des Shops; waehle() öffnet das Produktfenster und schreibt a.produkte um; frei(folge, a) sorgt dafür, dass keine Fassung doppelt vergeben wird.
 * knopf: Aufschrift des Hauptknopfs. Liefert true, wenn das Video gemacht werden soll, sonst false.
 */
export function passeAn(a, { kann, produkte, waehle, frei = (f) => f, knopf = 'Dieses Video machen' }) {
  return new Promise((antwort) => {
    const anfang = JSON.stringify([a.wunsch, a.folge, a.stimme, a.produkte]), felder = new Map(), film = vorschau({ bild: a.bild });
    let entwurf = null, nr = 0, erste = null, machen = false;
    a.wunsch = structuredClone(a.wunsch || {});
    const setze = (name, wert) => { if (wert === undefined || wert === null) delete a.wunsch[name]; else a.wunsch[name] = wert; };

    /** Neuer Entwurf; ab = Sekunde, an der die Vorschau weiterläuft. */
    async function zeichne(ab) {
      const ich = ++nr;
      male();
      try {
        const e = await m.entwurf({ stil: a.stil, produkte: a.produkte, folge: a.folge, wunsch: a.wunsch, stimme: !!a.stimme });
        if (ich !== nr) return;
        const f = a.folge ? e.folge : frei(e.folge, a);
        a.folge = f;
        erste ||= f;
        if (f !== e.folge) { zeichne(ab); return; }
        entwurf = e;
        film.lade(e, ab);
        male();
      } catch (f) { if (ich === nr) { console.error(f); film.fehler(); } }
    }
    let uhr;
    const bald = (ab) => { clearTimeout(uhr); uhr = setTimeout(() => zeichne(ab), 450); };

    // Texte: ein Feld je Satz, der im Film vorkommt. Leer heißt wieder der Vorschlag der App.
    const texte = h('ul.texte');
    function maleTexte() {
      const da = [...entwurf.texte].sort((x, y) => platz(x.name) - platz(y.name)), art = (x) => teile(x.name)[0];
      for (const [name, f] of felder) if (!da.some((t) => t.name === name)) { f.li.remove(); felder.delete(name); }
      for (const t of da) {
        let f = felder.get(t.name);
        if (!f) {
          const id = `text-${t.name}`, feld = h('textarea', { id, rows: 1, maxlength: 160, oninput: () => { merke(t.name, feld.value); bald(t.name === 'haken' ? 0 : undefined); }, onblur: () => { if (!feld.value.trim()) male(); } });
          const weg = h('button.symbol', { 'aria-label': 'Vorschlag der App nehmen', title: 'Vorschlag der App nehmen', onclick: () => { merke(t.name, ''); zeichne(); } }, symbol('zurueck', 16));
          f = { feld, weg, li: h('li', {}, h('label', { for: id }), h('span.feld', {}, feld, weg)) };
          felder.set(t.name, f);
        }
        const gleiche = da.filter((x) => art(x) === art(t));
        f.li.firstChild.textContent = `${NAMEN[art(t)]}${gleiche.length > 1 ? ` ${gleiche.indexOf(t) + 1}` : ''}`;
        f.vorgabe = flach(t.vorgabe);
        texte.append(f.li);
      }
    }
    const merke = (name, wert) => {
      const f = felder.get(name), alle = { ...a.wunsch.texte };
      if (!wert.trim() || (f && wert.trim() === f.vorgabe)) delete alle[name]; else alle[name] = wert;
      setze('texte', Object.keys(alle).length ? alle : null);
    };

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
    const wunsch = h('textarea', { rows: 2, maxlength: 500, 'aria-label': 'Dein Wunsch', placeholder: 'Zum Beispiel: Ruhiger, in Blau, und es soll um den ersten Kaffee am Morgen gehen', onkeydown: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); setzeUm(); } } }, a.wunsch.freitext || '');
    const umsetzen = h('button', { onclick: () => setzeUm() }, 'Umsetzen'), antwortZeile = h('p.antwort', { role: 'status' });
    async function setzeUm() {
      const text = wunsch.value.trim();
      if (!text) { antwortZeile.textContent = 'Schreib zuerst, was du dir vorstellst.'; return; }
      umsetzen.disabled = true;
      try {
        const w = await m.verstehe({ text, produkte: entwurf ? entwurf.produkte : a.produkte }), eigene = { ...a.wunsch.texte, ...w.wunsch.texte };
        Object.assign(a.wunsch, w.wunsch, { freitext: text }, Object.keys(eigene).length ? { texte: eigene } : {});
        if (w.stimme !== undefined) a.stimme = w.stimme;
        antwortZeile.textContent = [w.gesagt.length ? `Übernommen: ${w.gesagt.join(', ')}.` : '', w.rest ? `Dazu fällt der App noch nichts ein: „${w.rest}“. Ändere unten die Texte.` : ''].filter(Boolean).join(' ');
        await zeichne(0);
      } catch (f) { antwortZeile.textContent = f.message; }
      umsetzen.disabled = false;
    }

    // Fassungen: jede hat andere Texte, Farben und Szenen
    const fassung = h('span', { role: 'status' }), zurueck = h('button.symbol', { 'aria-label': 'Vorige Fassung', onclick: () => blaettere(-1) }, symbol('links'));
    const blaettere = (n) => { if (!a.folge) return; const { stil, produkt } = a.folge; if (stil + n < erste.stil || produkt + n < 1) return; a.folge = { stil: stil + n, produkt: produkt + n }; zeichne(0); };

    const was = h('button.waehle', { onclick: async () => { const vorher = String(a.produkte); await waehle(); if (String(a.produkte) === vorher) return; a.folge = null; erste = null; setze('texte'); setze('produktfarbe'); for (const f of felder.values()) f.li.remove(); felder.clear(); zeichne(0); } });
    const leeren = h('button.leise', { onclick: () => { a.wunsch = {}; wunsch.value = ''; antwortZeile.textContent = ''; zeichne(0); } }, 'Alles zurücksetzen');

    function male() {
      const w = a.wunsch, drueck = (g, wert) => { for (const b of g.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.wert === wert); };
      drueck(farben, w.farbe || ''); drueck(tempo, w.tempo || ''); drueck(klaenge, w.geraeusche === false ? 'aus' : '');
      musik.value = w.musik || '';
      stimme.value = a.stimme || '';
      leeren.hidden = !Object.keys(w).length;
      if (!entwurf) return;
      fassung.textContent = `Fassung ${a.folge ? a.folge.stil - erste.stil + 1 : ''}`;
      zurueck.disabled = !a.folge || a.folge.stil <= erste.stil;
      maleTexte();
      for (const [name, f] of felder) { const eigen = (w.texte || {})[name]; if (document.activeElement !== f.feld || (!eigen && !f.feld.value.trim())) f.feld.value = eigen ?? f.vorgabe; f.weg.hidden = !eigen; }
      maleProduktfarben();
      const da = (a.produkte.length ? a.produkte : entwurf.produkte).map((id) => produkte.find((p) => p.id === id)).filter(Boolean);
      was.replaceChildren(...da.slice(0, 5).map((p) => produktbild(p.id)), h('span', {}, da.length === 1 ? da[0].name : da.map((p) => p.wort).join(', ')));
    }

    const d = fensterVon('anpassen', a.stilName, was,
      h('div.buehne', {}, film.huelle, film.leiste, h('div.blaettern', {}, zurueck, fassung, h('button', { onclick: () => blaettere(1) }, 'Andere Fassung', symbol('rechts', 16)))),
      h('div.regler', {},
        h('section.prompt', {}, h('h3', {}, 'Was soll anders werden?'), h('div', {}, wunsch, umsetzen), antwortZeile),
        h('section.spalte', {}, h('h3', {}, 'Texte im Video'), texte, h('p.klein', {}, 'Was du über das Produkt schreibst, muss stimmen.')),
        h('div.spalte', {},
          h('section', {}, h('h3', {}, 'Farben im Video'), farben), produktfarben,
          h('section', {}, h('h3', {}, 'Tempo'), tempo), h('section', {}, h('h3', {}, 'Musik'), musik), h('section', {}, h('h3', {}, 'Stimme'), stimme), h('section', {}, h('h3', {}, 'Geräusche'), klaenge),
          h('p.klein', {}, 'Die Vorschau spielt nur die Musik. Stimme und Geräusche kommen dazu, wenn das Video gemacht wird.'))),
      h('div.fuss', {}, leeren, h('div.gruppe', {}, h('button', { onclick: () => d.close() }, 'Fertig'), h('button.haupt', { onclick: () => fertig() }, knopf))));
    function fertig() {
      if (a.fertig && JSON.stringify([a.wunsch, a.folge, a.stimme, a.produkte]) === anfang) { melde('So gibt es das Video schon. Ändere etwas oder nimm eine andere Fassung.'); return; }
      machen = true;
      d.close();
    }
    d.addEventListener('close', () => { clearTimeout(uhr); nr++; film.schliesse(); antwort(machen); });
    zeichne(0);
  });
}
