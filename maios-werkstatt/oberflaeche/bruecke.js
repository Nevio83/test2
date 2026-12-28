// Der Draht zum Programm: in der App über preload.js, in VS Code über
// postMessage. Der Rest der Oberfläche kennt nur rufe() und beiEreignis().
const hoerer = new Set();
export const beiEreignis = (f) => { hoerer.add(f); return () => hoerer.delete(f); };
const verteile = (e) => { for (const f of hoerer) f(e); };

let sende = null; // (name, args) => Promise
export let ort = 'app'; // 'app' | 'vscode'
export let bildPfad = (p) => p; // Produktfoto aus dem Projektordner

export function verbinde(b) { ort = b.ort; sende = b.rufe; if (b.bild) bildPfad = b.bild; b.ereignis(verteile); }

export async function rufe(name, args = {}) { return sende(name, args); }

// App (Electron): preload.js legt window.werkstatt an.
export function brueckeApp() {
  const w = window.werkstatt;
  return {
    ort: 'app', ereignis: (f) => w.ereignis(f), bild: (p) => (p ? `${w.bilder}${String(p).replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/')}` : ''),
    rufe: async (name, args) => { const a = await w.rufe(name, args); if (!a.ok) throw Object.assign(new Error(a.fehler), { art: a.art }); return a.wert; }
  };
}

// VS Code: Nachrichten mit Nummer hin, Antwort mit derselben Nummer zurück.
export function brueckeVscode() {
  const api = acquireVsCodeApi(), offen = new Map(), f = new Set(); let nr = 0;
  const wurzel = document.body.dataset.projekt || '';
  window.addEventListener('message', (m) => {
    const d = m.data; if (!d || typeof d !== 'object') return;
    if (d.nr) { const o = offen.get(d.nr); if (o) { offen.delete(d.nr); if (d.ok) o.ja(d.wert); else o.nein(Object.assign(new Error(d.fehler), { art: d.fehlerArt })); } } else if (d.ereignis) for (const g of f) g(d.ereignis);
  });
  return {
    ort: 'vscode', ereignis: (g) => { f.add(g); api.postMessage({ bereit: true }); }, bild: (p) => (wurzel && p ? `${wurzel}/${String(p).replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/')}` : ''),
    rufe: (name, args) => new Promise((ja, nein) => { offen.set(++nr, { ja, nein }); api.postMessage({ nr, name, args }); })
  };
}
