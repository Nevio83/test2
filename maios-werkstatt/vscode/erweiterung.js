'use strict';

// Die Werkstatt in VS Code: dieselbe Oberfläche in der Seitenleiste, derselbe
// Kern dahinter. Was VS Code besser kann, macht VS Code: Dateien öffnen,
// Unterschiede zeigen, Fehler anzeigen. Ist die App auf dem Rechner, kommen
// Modelle und Schlüssel von dort. Sonst verwaltet die Erweiterung sie selbst.

const vscode = require('vscode');
const crypto = require('crypto');
const fs = require('fs');
const pfad = require('path');
const { FernWechsler, datenOrdner } = require('../kern/fern');
const { istGeheim, schwaerze } = require('../kern/schutz');
const { lese } = require('../kern/ablage');
const { PROJEKTE, neuesProjekt } = require('../kern/ort');
const { meldeModelleAn, imChat } = require('./sprachmodelle');

const SEITE = 'maiosWerkstatt.seite', VORHER = 'maios-vorher', GEOEFFNET = 'geoeffnet';
const QUELLEN = { auto: ['Auto', 'arrow-swap', 'Cloud zuerst, ohne Internet oder ohne Kontingent der Laptop'], cloud: ['Cloud', 'cloud', 'Schnell, braucht Internet'], laptop: ['Laptop', 'device-desktop', 'Nichts verlässt diesen Rechner'] };
// Diese Befehle beantwortet die App, wenn sie da ist: Dort liegen die Schlüssel und das Laptop-Modell.
const FERN = ['modelle', 'schluessel', 'schluesselWeg', 'freeKeyUebernehmen', 'lokalLade', 'lokalHalt', 'lokalWeg', 'lokalEnde'], FERN_EINST = ['aus', 'reihenfolge', 'lokalAn'];

class Zentrale {
  constructor(ctx) {
    this.ctx = ctx; this.offene = new Set(); this.seite = null; this.vorschau = null; this._w = null;
    this.fern = new FernWechsler(); this.mitApp = this.fern.vorhanden;
    this.oberflaeche = pfad.join(ctx.extensionPath, 'fertig');
    this.leiste = vscode.window.createStatusBarItem('maiosWerkstatt.quelle', vscode.StatusBarAlignment.Right, 90);
    this.leiste.name = 'Maios Werkstatt'; this.leiste.command = 'maiosWerkstatt.quelle'; ctx.subscriptions.push(this.leiste);
  }

  // Der offene Ordner; bei mehreren der mit dem Shop.
  get ordner() {
    const l = (vscode.workspace.workspaceFolders || []).filter((f) => f.uri.scheme === 'file').map((f) => f.uri.fsPath);
    return l.find((o) => fs.existsSync(pfad.join(o, 'products.json')) && fs.existsSync(pfad.join(o, 'price-validator.js'))) || l[0] || null;
  }

  // Pfad im Projekt; Zugangsdaten bekommt kein Modell zu sehen.
  relativ(uri) {
    const o = this.ordner; if (!o) throw new Error('Öffne zuerst den Projektordner.');
    const r = uri && uri.scheme === 'file' ? pfad.relative(o, uri.fsPath).replace(/\\/g, '/') : '..';
    if (!r || r.startsWith('..') || pfad.isAbsolute(r)) throw new Error('Diese Datei gehört nicht zum offenen Ordner.');
    if (istGeheim(r)) throw new Error('Diese Datei enthält Zugangsdaten. Die bekommt kein Modell zu sehen.');
    return r;
  }

  get daten() { return (this.ctx.storageUri || this.ctx.globalStorageUri).fsPath; }
  // Solange der Kern noch nicht läuft, steht die Wahl nur in seiner Datei.
  get quelle() { return this._w ? this._w.e.quelle : lese(pfad.join(this.daten, 'einstellungen.json'), {}).quelle; }

  // Der Kern startet erst, wenn man ihn braucht: VS Code bleibt schnell.
  get w() {
    if (this._w) return this._w;
    const { Werkstatt } = require('../kern/werkstatt');
    const g = this.ctx.secrets; fs.mkdirSync(this.daten, { recursive: true });
    this._w = new Werkstatt({
      daten: this.daten, gemeinsam: datenOrdner(), version: this.ctx.extension.packageJSON.version, projekt: this.ordner,
      tresor: { lies: async (i) => (await g.get(`schluessel.${i}`)) || null, setze: (i, v) => g.store(`schluessel.${i}`, v), weg: (i) => g.delete(`schluessel.${i}`) },
      wechsler: this.mitApp ? this.fern : null, ansicht: this.mitApp ? (a) => this.fern.ruf('ansicht', a) : null, oeffne: (a) => { vscode.env.openExternal(vscode.Uri.parse(a)); }
    });
    this._w.on('ereignis', (e) => this.vomKern(e)); this.zeigeStand();
    return this._w;
  }

  // ── Ereignisse ─────────────────────────────────────────────────────────
  sende(e, nur = null) { for (const o of this.offene) if (!nur || o === nur) o.gib({ ereignis: e }); }
  vomKern(e) {
    this.sende(e);
    if (['runde', 'ende', 'absturz'].includes(e.art) || (e.art === 'einstellung' && e.name === 'quelle')) this.zeigeStand();
    // Liegt die Seitenleiste zu, erfährt man es trotzdem.
    if (this.seite && this.seite.sicht.visible) return;
    if (e.art === 'frage') this.ruf(e.frage.art === 'befehl' ? `Die Werkstatt möchte einen Befehl ausführen: ${e.frage.befehl}` : `Die Werkstatt möchte ${e.frage.datei} ändern (${e.frage.bereich}).`, e.auftrag);
    if (e.art === 'ende' && e.stand && e.stand.status !== 'gestoppt') { const a = this._w.verzeichnis.wert.liste.find((x) => x.id === e.auftrag); this.ruf(e.stand.status === 'fehler' ? 'Der Auftrag hat nicht geklappt.' : `Fertig: ${a ? a.titel : 'Auftrag'}`, e.auftrag); }
  }
  async ruf(text, auftrag) { if (await vscode.window.showInformationMessage(text, 'Ansehen') === 'Ansehen') this.zeige({ auftrag }); }
  zeigeStand() {
    const q = QUELLEN[this.quelle] || QUELLEN.auto, an = this._w && [...this._w.offen.values()].some((a) => a.laeuft);
    this.leiste.text = an ? '$(loading~spin) Maios arbeitet' : `$(${q[1]}) Maios ${q[0]}`; this.leiste.tooltip = `Maios Werkstatt: ${q[0]}. ${q[2]}.`; this.leiste.show();
  }

  // ── Oberfläche ─────────────────────────────────────────────────────────
  wurzeln() { const o = this.ordner; return [this.oberflaeche, ...(o ? ['images', 'produkt bilder'].map((x) => pfad.join(o, x)) : [])].map((x) => vscode.Uri.file(x)); }
  html(web, { ansicht = '', start = '' } = {}) {
    const einmal = crypto.randomBytes(16).toString('hex'), uri = (d) => web.asWebviewUri(vscode.Uri.file(pfad.join(this.oberflaeche, d))), q = web.cspSource, o = this.ordner;
    const h = (t) => String(t).replace(/[&<>"]/g, (z) => `&#${z.charCodeAt(0)};`);
    return `<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'nonce-${einmal}'; style-src ${q} 'nonce-${einmal}'; font-src ${q}; img-src ${q} data: blob:; frame-src http://127.0.0.1:*">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="nonce" content="${einmal}">
<title>Maios Werkstatt</title>
<link rel="stylesheet" href="${uri('werkstatt.css')}">
</head>
<body data-projekt="${o ? h(web.asWebviewUri(vscode.Uri.file(o))) : ''}" data-ansicht="${h(ansicht)}" data-pfad="${h(start)}">
<div id="werkstatt"></div>
<script nonce="${einmal}" src="${uri('werkstatt.js')}"></script>
</body>
</html>`;
  }
  // Verbindet eine Webansicht mit dem Kern. sicht: WebviewView oder WebviewPanel
  binde(sicht, wahl) {
    const web = sicht.webview; let bereit = false; const wartet = [];
    const o = { sicht, gib: (n) => { if (bereit) web.postMessage(n); else wartet.push(n); } };
    web.options = { enableScripts: true, localResourceRoots: this.wurzeln() };
    web.onDidReceiveMessage(async (m) => {
      if (m.bereit) { bereit = true; for (const n of wartet.splice(0)) web.postMessage(n); return; }
      try { const wert = await this.rufe(m.name, m.args || {}); web.postMessage({ nr: m.nr, ok: true, wert: wert === undefined ? null : wert }); } catch (e) { web.postMessage({ nr: m.nr, ok: false, fehler: e.message, fehlerArt: e.art || null }); }
    });
    web.html = this.html(web, wahl); this.offene.add(o);
    sicht.onDidDispose(() => { this.offene.delete(o); if (this.seite === o) this.seite = null; if (this.vorschau === o) { this.vorschau = null; this.w.rufe('vorschauEnde').catch(() => {}); } });
    return o;
  }
  resolveWebviewView(sicht) { this.seite = this.binde(sicht); }

  // Seitenleiste nach vorn holen und dort etwas zeigen
  async zeige(ziel = null) {
    await vscode.commands.executeCommand(`${SEITE}.focus`);
    for (let i = 0; i < 40 && !this.seite; i++) await new Promise((r) => { setTimeout(r, 50); });
    if (ziel && this.seite) this.seite.gib({ ereignis: { art: 'zeige', ziel } });
  }

  // ── Befehle der Oberfläche ─────────────────────────────────────────────
  async rufe(name, args) {
    if (Object.hasOwn(GAST, name)) return GAST[name].call(this, args);
    if (this.mitApp && (FERN.includes(name) || (name === 'einstellung' && FERN_EINST.includes(args.name)))) {
      const r = await this.fern.ruf(name, args);
      if (name !== 'modelle') this.sende({ art: 'modelle' });
      // Solange die App ein Modell lädt, immer wieder nachsehen, wie weit sie ist.
      else if (r.lokal && r.lokal.modelle.some((m) => m.laedt)) { clearTimeout(this._nach); this._nach = setTimeout(() => this.sende({ art: 'modelle' }), 1200); }
      return r;
    }
    // Der Auftrag liest von der Platte: Ungespeichertes käme sonst nicht vor.
    if (['sende', 'gitHole', 'umziehen'].includes(name)) await vscode.workspace.saveAll(false);
    return this.w.rufe(name, args);
  }

  // Der Ordner hat gewechselt
  async neuerOrdner() {
    if (!this._w) return;
    const o = this.ordner; if (o) await this._w.rufe('projekt', { ordner: o }).catch(() => {});
    for (const a of this.offene) a.sicht.webview.options = { enableScripts: true, localResourceRoots: this.wurzeln() };
  }

  async beende() { if (this._w) await this._w.beende(); }
}

// Was VS Code selbst übernimmt
const GAST = {
  waehleOrdner() { return vscode.commands.executeCommand('workbench.action.files.openFolder'); },
  // Mit dem anderen Ordner lädt VS Code das Fenster neu, siehe weiter().
  async projekt({ ordner }) { const u = vscode.Uri.file(ordner); await this.ctx.globalState.update(GEOEFFNET, { ordner: u.fsPath, um: Date.now() }); return vscode.commands.executeCommand('vscode.openFolder', u); },
  async kopiere({ text }) { await vscode.env.clipboard.writeText(String(text)); return true; },
  async zeigeDatei({ datei, zeile }) {
    const d = await vscode.workspace.openTextDocument(vscode.Uri.file(this.w.projekt.aufloesen(datei).voll)), e = await vscode.window.showTextDocument(d, { preview: true, viewColumn: vscode.ViewColumn.One });
    if (zeile) { const p = new vscode.Position(Math.max(0, Math.min(d.lineCount, zeile) - 1), 0); e.selection = new vscode.Selection(p, p); e.revealRange(new vscode.Range(p, p), vscode.TextEditorRevealType.InCenter); }
  },
  zeigeUnterschied({ id, datei }) {
    const links = vscode.Uri.from({ scheme: VORHER, path: `/${datei}`, query: JSON.stringify({ id, datei }) });
    return vscode.commands.executeCommand('vscode.diff', links, vscode.Uri.file(this.w.projekt.aufloesen(datei).voll), `${pfad.basename(datei)} (vor dem Auftrag ↔ jetzt)`, { preview: true, viewColumn: vscode.ViewColumn.One });
  },
  zeigeVorschau({ pfad: p = '/' }) {
    if (this.vorschau) { this.vorschau.sicht.reveal(undefined, true); this.vorschau.gib({ ereignis: { art: 'geh', pfad: p } }); return; }
    const f = vscode.window.createWebviewPanel('maiosWerkstatt.vorschau', 'Vorschau', { viewColumn: vscode.ViewColumn.Beside, preserveFocus: true }, { enableScripts: true, retainContextWhenHidden: true, localResourceRoots: this.wurzeln() });
    f.iconPath = vscode.Uri.file(pfad.join(this.ctx.extensionPath, 'symbol.png')); this.vorschau = this.binde(f, { ansicht: 'vorschau', start: p });
  },
  async gewaehlt({ stelle }) { await this.zeige(); if (this.seite) this.seite.gib({ ereignis: { art: 'gewaehlt', stelle } }); },
  behebe({ text }) { return this.zeige({ text }); },
  imChat,
  async lizenzen() { await vscode.window.showTextDocument(vscode.Uri.file(pfad.join(this.oberflaeche, 'LIZENZEN.txt'))); }
};

// ── Aus dem Editor heraus ────────────────────────────────────────────────
// Markierte Zeilen, ohne Markierung die Zeilen um den Cursor
function stelle(z, bereich = null) {
  const e = vscode.window.activeTextEditor; if (!e) throw new Error('Öffne zuerst eine Datei.');
  const d = e.document, datei = z.relativ(d.uri), s = d.validateRange(bereich || e.selection);
  let von = s.start.line, bis = s.end.line;
  if (s.isEmpty) { von = Math.max(0, von - 20); bis = Math.min(d.lineCount - 1, bis + 20); } else if (!s.end.character && bis > von) bis--;
  return { datei, von: von + 1, bis: bis + 1, text: schwaerze(d.getText(new vscode.Range(von, 0, bis, d.lineAt(bis).text.length))).text };
}
async function gleich(z, o) { const { id } = await z.rufe('sende', o); await z.zeige({ auftrag: id }); }

// Glühbirne an rot unterstrichenen Stellen
class Beheben {
  constructor(z) { this.z = z; }
  provideCodeActions(d, _b, k) {
    if (!this.z.ordner || !k.diagnostics.length) return [];
    const a = new vscode.CodeAction('Von Maios beheben lassen', vscode.CodeActionKind.QuickFix), f = k.diagnostics[0];
    a.diagnostics = [...k.diagnostics]; a.command = { command: 'maiosWerkstatt.beheben', title: a.title, arguments: [{ zeile: f.range.start.line, bis: f.range.end.line, text: k.diagnostics.slice(0, 4).map((x) => `Zeile ${x.range.start.line + 1}: ${x.message}`).join('\n') }] };
    return [a];
  }
}

// ── Beschreibung für Git ─────────────────────────────────────────────────
async function beschreibe(z, ziel) {
  if (!z.ordner) throw new Error('Öffne zuerst den Projektordner.');
  const g = vscode.extensions.getExtension('vscode.git'); if (!g) throw new Error('Git ist in VS Code ausgeschaltet.');
  const l = (g.isActive ? g.exports : await g.activate()).getAPI(1).repositories, gleicher = (r) => ziel && ziel.rootUri && r.rootUri.toString() === ziel.rootUri.toString();
  const r = l.find(gleicher) || l.find((x) => x.rootUri.fsPath === z.ordner) || l[0]; if (!r) throw new Error('Hier gibt es kein Git-Projekt.');
  const was = r.state.indexChanges.length ? r.state.indexChanges : [...r.state.workingTreeChanges, ...(r.state.untrackedChanges || [])];
  if (!was.length) throw new Error('Es ist nichts geändert.');
  const dateien = was.map((c) => pfad.relative(z.ordner, c.uri.fsPath).replace(/\\/g, '/')).filter((x) => !x.startsWith('..'));
  const t = await vscode.window.withProgress({ location: vscode.ProgressLocation.SourceControl, title: 'Maios schreibt eine Beschreibung' }, () => z.w.rufe('gitVorschlag', { dateien }));
  if (t) r.inputBox.value = t; else throw new Error('Dazu ist kein Vorschlag gekommen. Versuch es noch einmal.');
}

async function waehleQuelle(z) {
  const jetzt = z.w.e.quelle, w = await vscode.window.showQuickPick([
    ...Object.entries(QUELLEN).map(([id, [name, symbol, was]]) => ({ id, label: `$(${symbol}) ${name}`, description: id === jetzt ? 'an' : '', detail: was })),
    { kind: vscode.QuickPickItemKind.Separator, label: '' }, { id: 'modelle', label: '$(gear) Modelle und Schlüssel' }
  ], { title: 'Wo soll gedacht werden?' });
  if (!w) return; if (w.id === 'modelle') await z.zeige({ seite: 'modelle' }); else await z.rufe('einstellung', { name: 'quelle', wert: w.id });
}

let zentrale = null;
function activate(ctx) {
  if (vscode.workspace.isTrusted) return starte(ctx);
  // Gilt der Ordner in VS Code noch als fremd, passiert hier nichts. Jeder Befehl führt zu der Stelle, an der man ihn freigibt.
  const nur = ctx.extension.packageJSON.contributes.commands.map((b) => vscode.commands.registerCommand(b.command, () => vscode.commands.executeCommand('workbench.view.extension.maiosWerkstatt')));
  const hinweis = vscode.window.createTreeView('maiosWerkstatt.vertrauen', { treeDataProvider: { getChildren: () => [], getTreeItem: (x) => x } }); nur.push(hinweis); weiter(ctx, () => hinweis.visible);
  ctx.subscriptions.push({ dispose: () => { for (const x of nur.splice(0)) x.dispose(); } }, vscode.workspace.onDidGrantWorkspaceTrust(() => { for (const x of nur.splice(0)) x.dispose(); starte(ctx); }));
}
function starte(ctx) {
  const z = zentrale = new Zentrale(ctx);
  const befehl = (name, f) => ctx.subscriptions.push(vscode.commands.registerCommand(`maiosWerkstatt.${name}`, async (...a) => { try { await f(...a); } catch (e) { vscode.window.showWarningMessage(e.message); } }));
  ctx.subscriptions.push(
    vscode.window.registerWebviewViewProvider(SEITE, z, { webviewOptions: { retainContextWhenHidden: true } }),
    vscode.workspace.registerTextDocumentContentProvider(VORHER, { provideTextDocumentContent: async (u) => (await z.w.rufe('vorher', JSON.parse(u.query))).text }),
    vscode.languages.registerCodeActionsProvider({ scheme: 'file' }, new Beheben(z), { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }),
    vscode.workspace.onDidChangeWorkspaceFolders(() => { z.neuerOrdner(); })
  );
  befehl('oeffnen', () => z.zeige());
  befehl('neu', () => z.zeige({ seite: 'start' }));
  befehl('modelle', () => z.zeige({ seite: 'modelle' }));
  befehl('einstellungen', () => z.zeige({ seite: 'einstellungen' }));
  befehl('quelle', () => waehleQuelle(z));
  befehl('vorschau', () => GAST.zeigeVorschau.call(z, {}));
  befehl('neuesProjekt', async () => { const n = await vscode.window.showInputBox({ title: 'Neues Projekt', prompt: `Kommt in den Ordner ${PROJEKTE}`, placeHolder: 'Wie soll es heißen? z. B. Snake' }); if (n) await GAST.projekt.call(z, { ordner: neuesProjekt(n) }); });
  const name = (s) => pfad.basename(s.datei);
  befehl('erklaeren', () => { const s = stelle(z); return gleich(z, { titel: `${name(s)} ab Zeile ${s.von} erklären`, text: 'Erklär mir diese Stelle in einfachen Worten: Was macht sie, und worauf muss ich achten, wenn ich sie ändere?', anhang: [s], modus: 'fragen' }); });
  befehl('fehlerSuchen', () => { const s = stelle(z); return gleich(z, { titel: `Fehler suchen in ${name(s)} ab Zeile ${s.von}`, text: 'Such in dieser Stelle nach Fehlern. Nenn nur echte, mit Zeile und Grund. Findest du keinen, sag das.', anhang: [s], modus: 'fragen' }); });
  befehl('aendern', () => z.zeige({ anhang: [stelle(z)] }));
  befehl('beilegen', (u) => z.zeige({ anhang: [{ datei: z.relativ(u || (vscode.window.activeTextEditor || { document: {} }).document.uri) }] }));
  befehl('beheben', (f) => { const a = stelle(z, new vscode.Range(Math.max(0, f.zeile - 15), 0, f.bis + 15, 0)); return gleich(z, { titel: `Fehler in ${name(a)}, Zeile ${f.zeile + 1} beheben`, text: `Behebe das in ${a.datei}:\n${f.text}`, anhang: [a], modus: 'machen' }); });
  befehl('beschreibung', (ziel) => beschreibe(z, ziel));
  befehl('chat', imChat);
  befehl('app', async () => { if (!z.mitApp) throw new Error('Die App „Maios Werkstatt“ ist auf diesem Rechner nicht eingerichtet.'); await z.fern.ruf('zeige', {}); });
  vscode.commands.executeCommand('setContext', 'maiosWerkstatt.mitApp', z.mitApp);
  meldeModelleAn(ctx, z);
  z.zeigeStand(); weiter(ctx, () => z.seite && z.seite.sicht.visible);
  return { zentrale: z }; // für die Prüfungen
}
// Hat die Werkstatt diesen Ordner eben selbst geöffnet (umgezogen oder neu angelegt), geht es gleich in ihr weiter,
// nicht erst nach einem Klick auf ihr Symbol. Kurz nach dem Start stellt VS Code noch seine eigene Leiste hin, darum mehrmals.
async function weiter(ctx, daSchon) {
  const g = ctx.globalState.get(GEOEFFNET); if (!g || !(vscode.workspace.workspaceFolders || []).some((f) => f.uri.fsPath === g.ordner)) return;
  ctx.globalState.update(GEOEFFNET, undefined); if (Date.now() - g.um > 120000) return;
  for (let i = 0; i < 20 && !daSchon(); i++) { vscode.commands.executeCommand('workbench.view.extension.maiosWerkstatt'); await new Promise((r) => { setTimeout(r, 500); }); }
}
async function deactivate() { if (zentrale) await zentrale.beende(); }

module.exports = { activate, deactivate };
