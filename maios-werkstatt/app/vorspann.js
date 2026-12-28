'use strict';

// Schmale Brücke zwischen Oberfläche und Programm. Mehr als einen Befehl beim
// Namen rufen und Ereignisse hören kann die Oberfläche nicht.

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('werkstatt', {
  bilder: 'werkstatt://projekt/',
  rufe: (name, args) => ipcRenderer.invoke('rufe', String(name), args),
  ereignis: (f) => { ipcRenderer.on('ereignis', (_e, d) => f(d)); }
});
