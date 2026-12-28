// Schmale Brücke zwischen Oberfläche und Hauptprozess. Die Oberfläche hat sonst keinen Zugriff auf den Rechner.

const { contextBridge, ipcRenderer } = require('electron');

const befehl = (name) => async (...werte) => {
  const a = await ipcRenderer.invoke(name, ...werte);
  if (a.fehler) throw new Error(a.fehler);
  return a.ok;
};

contextBridge.exposeInMainWorld('maios', {
  info: befehl('info'),
  stile: befehl('stile'),
  produkte: befehl('produkte'),
  einstellungen: { lies: befehl('einstellungen:lies'), setze: befehl('einstellungen:setze') },
  ordner: { waehle: befehl('ordner:waehle'), oeffne: befehl('ordner:oeffne') },
  seite: befehl('seite'),
  kopiere: befehl('kopiere'),
  mache: befehl('mache'),
  entwurf: befehl('entwurf'),
  verstehe: befehl('verstehe'),
  texthelfer: Object.fromEntries(['stand', 'hole', 'halt', 'loesche', 'bereite', 'still', 'schreib'].map((n) => [n, befehl(`texthelfer:${n}`)])),
  brich: befehl('brich'),
  arbeit: befehl('arbeit'),
  sammlung: { liste: befehl('sammlung'), zeige: befehl('sammlung:zeige'), zieh: befehl('sammlung:zieh'), text: befehl('sammlung:text'), loesche: befehl('sammlung:loesche') },
  bei: (kanal, tu) => { if (['arbeit', 'produkte', 'texthelfer'].includes(kanal)) ipcRenderer.on(kanal, (_e, d) => tu(d)); }
});
