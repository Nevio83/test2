'use strict';

// Findet den Maios-Ordner, damit beim ersten Start niemand suchen muss.
// Geschaut wird nur, wie Ordner heißen und ob die drei Dateien da sind, an
// denen man den Shop erkennt. Gelesen wird nichts.

const fs = require('fs');
const os = require('os');
const pfad = require('path');
const { Projekt } = require('../kern/projekt');

const BASIS = ['.', 'Documents', 'Dokumente', 'Desktop', 'OneDrive', 'OneDrive/Documents', 'OneDrive/Dokumente', 'OneDrive/Desktop', 'source/repos', 'Projekte', 'Projects'];
const SAMMLUNG = /^(vs ?code|code|coding|git(hub)?|repos?|projekte?|projects?|programmieren|dev)$/i;

function unter(o) {
  try { return fs.readdirSync(o, { withFileTypes: true }).filter((e) => e.isDirectory() && !/^(\.|node_modules$|AppData$)/.test(e.name)).map((e) => pfad.join(o, e.name)); } catch { return []; }
}
// Der Ordner, in dem zuletzt gearbeitet wurde, zuerst. Kopien zum Ansehen zuletzt.
function rang(o) {
  let um = 0; try { um = fs.statSync(pfad.join(o, '.git', 'index')).mtimeMs; } catch { /* ohne Git */ }
  return [/ansicht|kopie|copy|backup|sicherung|\balt\b/i.test(pfad.basename(o)) ? 0 : 1, um];
}

function projektOrte({ heim = os.homedir(), extra = [] } = {}) {
  const orte = new Set();
  for (const b of [...extra, ...BASIS.map((x) => pfad.join(heim, x))]) for (const o of unter(b)) { orte.add(o); if (SAMMLUNG.test(pfad.basename(o))) for (const u of unter(o)) orte.add(u); }
  return [...orte].filter((o) => new Projekt(o).istMaios).map((o) => ({ o, r: rang(o) })).sort((a, b) => b.r[0] - a.r[0] || b.r[1] - a.r[1]).map((x) => x.o);
}

module.exports = { projektOrte };
