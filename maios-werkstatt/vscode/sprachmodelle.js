'use strict';

// Dieselben Gratis-Modelle im Chat, den VS Code selbst mitbringt, ohne Konto
// bei GitHub. Dort gelten dessen Regeln und Werkzeuge, nicht die der Werkstatt.
// Nur Zugangsdaten macht der Wechsler auch in diesen Texten unkenntlich.

const vscode = require('vscode');

const MODELLE = [
  { id: 'auto', name: 'Maios Auto', detail: 'Gratis, wechselt von selbst', ein: 120000 },
  { id: 'cloud', name: 'Maios Cloud', detail: 'Gratis-Modelle im Internet', ein: 120000 },
  { id: 'laptop', name: 'Maios Laptop', detail: 'Bleibt auf diesem Rechner', ein: 11000 }
];

// Nachrichten von VS Code in das Format des Kerns
function nachrichtenAus(liste) {
  const system = [], aus = [], namen = new Map();
  for (const m of liste) {
    const text = [], bilder = [], aufrufe = [], ergebnisse = [];
    for (const t of m.content) {
      if (t instanceof vscode.LanguageModelTextPart) text.push(t.value);
      else if (t instanceof vscode.LanguageModelToolCallPart) { namen.set(t.callId, t.name); aufrufe.push({ id: t.callId, name: t.name, args: t.input || {} }); }
      else if (t instanceof vscode.LanguageModelToolResultPart) ergebnisse.push({ id: t.callId, name: namen.get(t.callId) || 'tool', text: t.content.map((x) => (x instanceof vscode.LanguageModelTextPart ? x.value : '')).filter(Boolean).join('\n') });
      else if (vscode.LanguageModelDataPart && t instanceof vscode.LanguageModelDataPart && /^image\//.test(t.mimeType)) bilder.push({ mime: t.mimeType, daten: Buffer.from(t.data).toString('base64') });
    }
    if (m.role === vscode.LanguageModelChatMessageRole.Assistant) aus.push({ rolle: 'modell', text: text.join('\n'), aufrufe });
    else if (m.role === vscode.LanguageModelChatMessageRole.User) { if (ergebnisse.length) aus.push({ rolle: 'werkzeug', ergebnisse }); if (text.length || bilder.length) aus.push({ rolle: 'nutzer', text: text.join('\n'), bilder }); }
    else system.push(text.join('\n'));
  }
  return { system: system.join('\n\n'), nachrichten: aus };
}

function meldeModelleAn(ctx, z) {
  if (!vscode.lm || typeof vscode.lm.registerLanguageModelChatProvider !== 'function') return;
  ctx.subscriptions.push(vscode.lm.registerLanguageModelChatProvider('maios', {
    provideLanguageModelChatInformation: async () => MODELLE.map((m) => ({ id: m.id, name: m.name, family: 'maios', version: '1', detail: m.detail, tooltip: `Maios Werkstatt: ${m.detail}`, maxInputTokens: m.ein, maxOutputTokens: m.id === 'laptop' ? 1800 : 16000, capabilities: { toolCalling: true, imageInput: m.id !== 'laptop' } })),
    async provideLanguageModelChatResponse(modell, liste, wahl, melde, halt) {
      const ab = new AbortController(), zu = halt.onCancellationRequested(() => ab.abort()), { system, nachrichten } = nachrichtenAus(liste);
      const werkzeuge = (wahl.tools || []).map((t) => ({ name: t.name, description: t.description || '', parameters: t.inputSchema || { type: 'object', properties: {} } }));
      let raus = false;
      try {
        for await (const s of z.w.wechsler.frage({ system, nachrichten, werkzeuge, signal: ab.signal }, { art: werkzeuge.length ? 'code' : 'text', quelle: modell.id, bild: nachrichten.some((n) => (n.bilder || []).length) })) {
          if (s.art === 'text') { raus = true; melde.report(new vscode.LanguageModelTextPart(s.text)); }
          else if (s.art === 'aufruf') { raus = true; melde.report(new vscode.LanguageModelToolCallPart(s.id, s.name, s.args || {})); }
          // Was schon dasteht, lässt sich hier nicht zurückholen.
          else if (s.art === 'verwerfen' && !s.leise && raus) throw new Error('Das Modell brach mitten in der Antwort ab. Frag noch einmal, dann nimmt die Werkstatt ein anderes.');
        }
      } catch (e) {
        if (e.name === 'AbortError') throw new vscode.CancellationError();
        const f = new Error(e.art === 'zu_gross' && modell.id === 'laptop' ? 'Dafür ist das Modell auf dem Laptop zu klein. Stell unten im Chat „Agent“ auf „Ask“ um oder nimm „Maios Auto“.' : e.message);
        f.stack = ''; throw f; // sonst zeigt VS Code auch noch, in welcher Zeile es war
      } finally { zu.dispose(); ab.abort(); }
    },
    provideTokenCount: async (_m, t) => Math.ceil((typeof t === 'string' ? t.length : t.content.reduce((n, x) => n + (x.value ? x.value.length : 200), 0)) / 3.6)
  }));
}

// Ein Klick, dann antworten sie im Chat von VS Code. Der verlangt sonst eine Anmeldung bei GitHub, und zwar so lange, bis zwei
// Dinge stimmen: In seiner Modellliste (chatLanguageModels.json) steht etwas Eigenes, und sein Chat-Teil ist an. Den lässt ein
// frisches VS Code aus, „Manage Language Models“ schaltet ihn ein. Unten im Chat steht danach „Local“ statt „Copilot“.
async function imChat() {
  const tu = (befehl, ...a) => vscode.commands.executeCommand(befehl, ...a).then(() => true, () => false); // manches davon kennt nicht jedes VS Code
  await tu('lm.addLanguageModelsProviderGroup', { vendor: 'maios', name: 'Maios Werkstatt' }); // steht er schon da, bleibt er so
  await tu('workbench.action.chat.manage'); await tu('workbench.action.closeModalEditor');
  await tu('workbench.action.chat.newLocalChat');
  if (!await tu('workbench.action.chat.open', { query: '', isPartialQuery: true, modelSelector: { vendor: 'maios', id: 'auto' } })) throw new Error('Dieses VS Code hat noch keinen passenden Chat. Bring es auf den neuesten Stand und versuch es noch einmal.');
}

module.exports = { meldeModelleAn, imChat, nachrichtenAus };
