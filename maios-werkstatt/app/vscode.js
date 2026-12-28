'use strict';

// VS Code auf diesem Rechner finden und die mitgelieferte Erweiterung einbauen.

const fs = require('fs');
const os = require('os');
const pfad = require('path');
const { spawn } = require('child_process');
const { lese } = require('../kern/ablage');

const ID = 'maios.maios-werkstatt';
const WINDOWS = process.platform === 'win32';
const da = (d) => { try { return fs.statSync(d).isFile(); } catch { return false; } };

// → { befehl, daten } oder null. daten: Ordner, in dem VS Code seine Erweiterungen hat
function finde(u = process.env, heim = os.homedir()) {
  const arten = [['Microsoft VS Code', 'code', '.vscode'], ['Microsoft VS Code Insiders', 'code-insiders', '.vscode-insiders']];
  for (const [ordner, name, daten] of arten) {
    const datei = WINDOWS ? `${name}.cmd` : name;
    const orte = [...(WINDOWS ? [u.LOCALAPPDATA && pfad.join(u.LOCALAPPDATA, 'Programs', ordner, 'bin'), u.ProgramFiles && pfad.join(u.ProgramFiles, ordner, 'bin'), u['ProgramFiles(x86)'] && pfad.join(u['ProgramFiles(x86)'], ordner, 'bin')] : []), ...String(u.PATH || u.Path || '').split(pfad.delimiter)];
    for (const o of orte) if (o && da(pfad.join(o, datei))) return { befehl: pfad.join(o, datei), daten: pfad.join(heim, daten) };
  }
  return null;
}

function eingebaut(v) {
  const l = lese(pfad.join(v.daten, 'extensions', 'extensions.json'), []);
  const e = (Array.isArray(l) ? l : []).find((x) => x && x.identifier && String(x.identifier.id).toLowerCase() === ID);
  return e ? e.version : null;
}

function stand({ version, paket }) {
  const v = finde();
  return { da: Boolean(v), eingebaut: v ? eingebaut(v) : null, neu: da(paket) ? version : null };
}

function einbauen({ version, paket }) {
  const v = finde();
  if (!v) throw new Error('VS Code ist auf diesem Rechner nicht installiert.');
  if (!da(paket)) throw new Error('Die Erweiterung fehlt in dieser Fassung der Werkstatt.');
  const env = { ...process.env }; for (const k of Object.keys(env)) if (/^(ELECTRON_|VSCODE_|NODE_OPTIONS$)/.test(k)) delete env[k];
  return new Promise((ja, nein) => {
    // code.cmd ist eine Stapeldatei, die startet Windows nur über cmd.
    const k = WINDOWS ? spawn(env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', `""${v.befehl}" --install-extension "${paket}" --force"`], { env, windowsHide: true, windowsVerbatimArguments: true })
      : spawn(v.befehl, ['--install-extension', paket, '--force'], { env });
    let aus = ''; const uhr = setTimeout(() => k.kill(), 180000);
    k.stdout.on('data', (d) => { aus += d; }); k.stderr.on('data', (d) => { aus += d; });
    k.on('error', (e) => { clearTimeout(uhr); nein(new Error(`VS Code ließ sich nicht starten: ${e.message}`)); });
    k.on('close', (c) => {
      clearTimeout(uhr); const s = stand({ version, paket });
      if (c === 0) ja({ ...s, eingebaut: s.eingebaut || version }); else nein(new Error(`VS Code hat die Erweiterung nicht angenommen. ${aus.trim().split('\n').slice(-2).join(' ').slice(0, 300)}`));
    });
  });
}

module.exports = { finde, eingebaut, stand, einbauen, ID };
