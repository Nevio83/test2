// Der Texthelfer bei der Arbeit: ein eigener Prozess, damit die App dabei flüssig bleibt und der Speicher danach wieder frei ist.
// Das Sprachmodell läuft auf dem Prozessor, ohne Internet. Aufträge und Antworten gehen über Nachrichten, siehe kern/texthelfer.js.
//   node schreiber.js <Modell> <Zwischenstand>

const fs = require('node:fs');
const os = require('node:os');
const { SYSTEM, VORSPANN } = require('../stile/schreibauftrag.js');

const [, , MODELL, STAND] = process.argv;
/** Danach greift das Modell zu gern. Es schreibt in Wortstücken, gesperrt werden deshalb Stücke: „Perfekt“ besteht aus „ Perf“ und „ekt“. */
const UEBERDRUSS = ['Perf', ' Perf', ' perf', ' perfek', ' perfekt', ' perfekte', ' beste', ' besten', ' Beste', ' Besten', ' Chaos', ' Drama', ' Power', ' Alarm', ' Wunder', ' Held', ' Retter', ' Rettung', ' magisch'];
const sag = (m) => { if (process.connected) process.send(m); };

async function richteEin() {
  try { os.setPriority(os.constants.priority.PRIORITY_BELOW_NORMAL); } catch { /* dann eben gleichberechtigt */ }
  const { getLlama, LlamaChatSession, Gemma4ChatWrapper, LlamaGrammar, TokenBias } = await import('node-llama-cpp');
  const llama = await getLlama({ gpu: false, build: 'never', skipDownload: true, progressLogs: false, logLevel: 'error' });
  const modell = await llama.loadModel({ modelPath: MODELL });
  // Alle Kerne: Die Vorschau steht so lange still, und die Oberfläche geht vor (siehe oben)
  const folge = (await modell.createContext({ contextSize: 4096, batchSize: 256, threads: llama.cpuMathCores })).getSequence(), gesperrt = new TokenBias(modell.tokenizer);
  for (const w of UEBERDRUSS) { const t = modell.tokenize(w); if (t.length === 1) gesperrt.set(t, 'never'); }

  /** Neues Gespräch, das mit den ersten n Vorbildern anfängt. Was davon schon gerechnet ist, wird weiterbenutzt. */
  const gespraech = (n = VORSPANN.length) => {
    // Ohne das laute Nachdenken: Damit gerät dem kleinen Modell das Deutsch durcheinander
    const g = new LlamaChatSession({ contextSequence: folge, systemPrompt: SYSTEM, chatWrapper: new Gemma4ChatWrapper({ reasoning: false }) });
    g.setChatHistory([...g.getChatHistory(), ...VORSPANN.slice(0, n).flatMap(([frage, antwort]) => [{ type: 'user', text: frage }, { type: 'model', response: [antwort] }])]);
    return g;
  };
  // Die Vorbilder durchzurechnen dauert auf einem Laptop rund eine Minute. Das Ergebnis wird aufgehoben.
  const gelesen = fs.existsSync(STAND) && await folge.loadStateFromFile(STAND, { acceptRisk: true }).then(() => true, () => false);
  if (!gelesen) {
    for (let n = 1; n <= VORSPANN.length; n++) { const g = gespraech(n); await g.preloadPrompt(''); g.dispose({ disposeSequence: false }); sag({ einrichten: n / VORSPANN.length }); }
    await folge.saveStateToFile(STAND);
  }
  sag({ bereit: true });

  return async ({ nr, frage, anfang, form, waerme, saat }, signal) => {
    const g = gespraech();
    try {
      await g.prompt(frage, {
        responsePrefix: anfang, grammar: new LlamaGrammar(llama, { grammar: form }), tokenBias: gesperrt, temperature: waerme, topP: .95, topK: 64, minP: .05, repeatPenalty: false, seed: saat, maxTokens: 420,
        signal, stopOnAbortSignal: true, onTextChunk: (stueck) => { if (!signal.aborted) sag({ nr, stueck }); }
      });
      sag({ nr, fertig: true });
    } finally { g.dispose({ disposeSequence: false }); }
  };
}

const schreibe = richteEin();
schreibe.catch((f) => { console.error(f); sag({ fehler: String(f && f.message || f) }); process.exitCode = 1; process.disconnect?.(); });
let kette = schreibe.catch(() => {}), halt = null;
// Immer nur ein Auftrag: Ein neuer bricht den laufenden ab
process.on('message', (m) => {
  if (halt) halt.abort();
  if (!m.frage) return;
  const meiner = halt = new AbortController();
  kette = kette.then(async () => { if (!meiner.signal.aborted) await (await schreibe)(m, meiner.signal); }).catch((f) => { console.error(f); sag({ nr: m.nr, fehler: String(f && f.message || f) }); });
});
process.on('disconnect', () => process.exit());
