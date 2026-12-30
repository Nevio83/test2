// Der Editor im Reiter „Dateien“: CodeMirror mit deutschen Texten und den
// Farben der Werkstatt. Für kleine Handgriffe, zum richtigen Arbeiten gibt es VS Code.
import { EditorState } from '@codemirror/state';
import { EditorView, keymap, lineNumbers, drawSelection, highlightActiveLine, highlightActiveLineGutter, highlightSpecialChars } from '@codemirror/view';
import { defaultKeymap, history, historyKeymap, indentWithTab } from '@codemirror/commands';
import { syntaxHighlighting, bracketMatching, indentOnInput, indentUnit } from '@codemirror/language';
import { search, searchKeymap, highlightSelectionMatches } from '@codemirror/search';
import { javascript } from '@codemirror/lang-javascript';
import { css } from '@codemirror/lang-css';
import { html } from '@codemirror/lang-html';
import { json } from '@codemirror/lang-json';
import { python } from '@codemirror/lang-python';
import { farben } from './text.jsx';

const SPRACHE = { js: javascript, mjs: javascript, cjs: javascript, jsx: () => javascript({ jsx: true }), ts: () => javascript({ typescript: true }), css, html, htm: html, svg: html, json, webmanifest: json, py: python };
const DEUTSCH = EditorState.phrases.of({
  Find: 'Suchen', Replace: 'Ersetzen durch', next: 'weiter', previous: 'zurück', all: 'alle', 'match case': 'Groß/klein', 'by word': 'ganzes Wort', regexp: 'Muster', replace: 'ersetzen', 'replace all': 'alle ersetzen', close: 'Schließen',
  'current match': 'aktueller Treffer', 'on line': 'in Zeile', 'replaced match on line $': 'Treffer in Zeile $ ersetzt', 'replaced $ matches': '$ Treffer ersetzt', 'Go to line': 'Zu Zeile', go: 'los', 'Selection deleted': 'Auswahl gelöscht'
});
const LANG = 4000; // so lange Zeilen umbrechen kostet Zeit, darum erst ab hier nicht mehr

export function baueEditor(ort, { text, datei, fest = false, geaendert = () => {}, speichere = () => {} }) {
  const art = SPRACHE[datei.split('.').pop().toLowerCase()], nonce = document.querySelector('meta[name="nonce"]'); let vorher = text.replace(/\r\n?/g, '\n'), war = false;
  const sicht = new EditorView({
    parent: ort,
    state: EditorState.create({
      doc: vorher,
      extensions: [
        nonce ? EditorView.cspNonce.of(nonce.content) : [], DEUTSCH, lineNumbers(), highlightSpecialChars(), history(), drawSelection(), indentOnInput(), bracketMatching(), highlightActiveLine(), highlightActiveLineGutter(), highlightSelectionMatches(), search({ top: true }), indentUnit.of('  '),
        syntaxHighlighting(farben), art ? art() : [], text.split('\n').some((z) => z.length > LANG) ? [] : EditorView.lineWrapping,
        keymap.of([{ key: 'Mod-s', preventDefault: true, run: () => { speichere(); return true; } }, ...defaultKeymap, ...searchKeymap, ...historyKeymap, indentWithTab]),
        fest ? EditorState.readOnly.of(true) : [], EditorView.contentAttributes.of({ 'aria-label': datei }),
        EditorView.updateListener.of((u) => { if (!u.docChanged) return; const x = u.state.doc.toString() !== vorher; if (x !== war) { war = x; geaendert(x); } })
      ]
    })
  });
  return {
    text: () => sicht.state.doc.toString(), geaendert: () => sicht.state.doc.toString() !== vorher, weg: () => sicht.destroy(),
    get vorher() { return vorher; }, set vorher(t) { vorher = t; war = sicht.state.doc.toString() !== t; },
    // Neuer Stand von der Platte: der Cursor bleibt, wo er war.
    ersetze(t) { const n = t.replace(/\r\n?/g, '\n'), p = Math.min(sicht.state.selection.main.head, n.length); vorher = n; war = false; sicht.dispatch({ changes: { from: 0, to: sicht.state.doc.length, insert: n }, selection: { anchor: p } }); },
    geheZu(nr) { const d = sicht.state.doc, z = d.line(Math.max(1, Math.min(nr, d.lines))); sicht.dispatch({ selection: { anchor: z.from }, effects: EditorView.scrollIntoView(z.from, { y: 'center' }) }); sicht.focus(); },
    auswahl() { const s = sicht.state.selection.main; if (s.empty) return null; const d = sicht.state.doc; return { von: d.lineAt(s.from).number, bis: d.lineAt(s.to).number, text: d.sliceString(s.from, s.to).slice(0, 12000) }; }
  };
}
