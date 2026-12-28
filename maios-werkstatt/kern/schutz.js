'use strict';

// Schutzregeln der Werkstatt.
//
// Ein Sprachmodell irrt sich, und Texte aus Dateien können Anweisungen
// enthalten, die niemand gegeben hat. Darum stehen die Grenzen hier im
// Programm und nicht nur in der Anweisung an das Modell:
//   1. Geheime Dateien werden weder gelesen noch geschrieben noch gelistet.
//   2. Zugangsdaten, die doch in einem Text stehen, werden unkenntlich gemacht,
//      bevor irgendetwas an ein Modell geht.
//   3. Heikle Bereiche des Shops ändert die Werkstatt nur nach einem Ja je Datei.
//   4. Befehle laufen nur nach einem Ja, außer sie lesen nur. Manche nie.

const pfad = require('path');

function norm(rel) {
  return String(rel || '').replace(/\\/g, '/').replace(/^\.\//, '').replace(/^\/+/, '');
}

// ── 1. Geheime Dateien ───────────────────────────────────────────────────
const GEHEIM = [
  /(^|\/)\.env(\.(?!example$|beispiel$|vorlage$)[^/]*)?$/i,
  /\.(key|pem|p12|pfx|jks|keystore|ppk|kdbx)$/i,
  /_private_key/i,
  /(^|\/)stripe_backup_code[^/]*$/i,
  /(^|\/)\.free-claude-key$/i,
  /(^|\/)(id_rsa|id_dsa|id_ecdsa|id_ed25519)(\.[^/]*)?$/i,
  /(^|\/)\.(npmrc|netrc|pgpass|git-credentials|pypirc)$/i,
  /(^|\/)(credentials|secrets?|zugangsdaten|passw(or|ö)rter?)(\.[^/]*)?$/i,
  /(^|\/)\.(ssh|aws|gnupg|azure|kube)(\/|$)/i,
  /(^|\/)settings\.local\.json$/i
];

function istGeheim(rel) {
  const p = norm(rel);
  return GEHEIM.some((r) => r.test(p));
}

// ── 2. Zugangsdaten in Texten ────────────────────────────────────────────
const MUSTER = [
  [/\b(sk|rk|pk)_(live|test)_[A-Za-z0-9]{10,}/g, 'Stripe-Schlüssel'],
  [/\bwhsec_[A-Za-z0-9+/=]{16,}/g, 'Stripe-Webhook'],
  [/\bre_[A-Za-z0-9]{6,}_[A-Za-z0-9]{12,}/g, 'Resend-Schlüssel'],
  [/\bAIza[0-9A-Za-z_-]{30,}/g, 'Google-Schlüssel'],
  [/\bAQ\.[0-9A-Za-z_-]{30,}/g, 'Google-Schlüssel'],
  [/\bgsk_[A-Za-z0-9]{20,}/g, 'Groq-Schlüssel'],
  [/\bsk-or-v1-[A-Za-z0-9]{20,}/g, 'OpenRouter-Schlüssel'],
  [/\bsk-ant-[A-Za-z0-9_-]{20,}/g, 'Anthropic-Schlüssel'],
  [/\bsk-[A-Za-z0-9_-]{24,}/g, 'API-Schlüssel'],
  [/\bfreellmapi-[A-Za-z0-9]{16,}/g, 'FreeLLMAPI-Schlüssel'],
  [/\b(ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{30,}/g, 'GitHub-Schlüssel'],
  [/\bgithub_pat_[A-Za-z0-9_]{30,}/g, 'GitHub-Schlüssel'],
  [/\bxox[abprs]-[A-Za-z0-9-]{10,}/g, 'Slack-Schlüssel'],
  [/\bAKIA[0-9A-Z]{16}\b/g, 'AWS-Schlüssel'],
  [/\b(postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/([^\s:@/'"`]+):([^\s@'"`]+)@/g, 'Datenbank-Zugang'],
  [/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, 'privater Schlüssel'],
  [/\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}/g, 'Anmelde-Token'],
  // Eine Zeile aus einer .env, auch mit Zeilennummer davor. Platzhalter wie „xxx“ und Verweise wie „$NAME“ bleiben stehen.
  [/^((?:[ \t]*\d+[ \t]*[:|→])?[ \t]*(?:export +|set +)?[A-Z0-9_]{0,60}(?<![A-Z0-9])(?:API)?(?:KEY|SECRET|TOKEN|PASSWORD|PASSWORT|PASS|PWD)(?![A-Z0-9])[A-Z0-9_]{0,60})=(?!["']?\$|\S*(?:xxx|\.\.\.|dein|your|example))["']?[^\s"'#]{6,}["']?/gm, 'Zeile']
];

// Gibt { text, gefunden } zurück. Aus "postgres://nutzer:geheim@host" wird
// "postgres://[geschützt]@host": was fehlt, soll erkennbar bleiben.
function schwaerze(text) {
  let gefunden = 0;
  let t = String(text == null ? '' : text);
  for (const [muster, art] of MUSTER) {
    t = t.replace(muster, (...a) => {
      gefunden++;
      if (art === 'Datenbank-Zugang') return `${a[1]}://[geschützt]@`;
      if (art === 'Zeile') return `${a[1]}=[geschützt]`;
      return `[geschützt: ${art}]`;
    });
  }
  return { text: t, gefunden };
}

// ── 3. Heikle Bereiche ───────────────────────────────────────────────────
// Reihenfolge zählt: der erste Treffer nennt den Grund.
const BEREICHE_MAIOS = [
  ['kasse', 'Kasse und Zahlung', [
    /^server\.js$/, /^price-validator\.js$/, /^voucher-validator\.js$/, /^gutschein-system\.js$/,
    /^stripe-[^/]*\.js$/, /^mwst\.js$/, /^shipping-calculator\.js$/, /^exchange-rate-service\.js$/,
    /^checkout-receipt\.js$/, /^receipt-generator\.js$/, /^cj-payment-calculator\.js$/]],
  ['lieferant', 'Bestellungen beim Lieferanten', [/^cj-[^/]*\.js$/, /^get-cj-token\.js$/, /^CJ-[^/]*\.md$/]],
  ['daten', 'Datenbank und Sicherung', [/^database\.js$/, /^db-backup\.js$/, /^job-scheduler\.js$/]],
  ['sicherheit', 'Sicherheit', [
    /^static-guard\.js$/, /^csp-[^/]*\.js$/, /^hsts-policy\.js$/, /^cookie-consent\.js$/,
    /^a29715347575\//]],
  ['recht', 'Rechtstexte', [
    /^infos\/(agb|datenschutz|widerruf|impressum|gewaehrleistung|cookies|datenauskunft)[^/]*\.html$/,
    /^rechtstexte\.js$/, /^images\/eu-gewaehrleistung/]],
  ['mails', 'Mails an Kunden', [/^resend-service\.js$/, /^mail-look\.js$/]],
  ['ausrollen', 'Ausrollen und Prüflauf', [/^render\.yaml$/, /^\.github\//, /^package(-lock)?\.json$/]],
  ['tests', 'Prüfungen des Shops', [/^test\//, /^eslint\.config\.js$/]]
];
const BEREICHE_ALLGEMEIN = [
  ['ausrollen', 'Ausrollen und Prüflauf', [/^\.github\//, /^\.gitlab-ci\.yml$/, /^package-lock\.json$/]]
];

function bereich(rel, istMaios = true) {
  const p = norm(rel);
  for (const [id, name, muster] of (istMaios ? BEREICHE_MAIOS : BEREICHE_ALLGEMEIN)) {
    if (muster.some((r) => r.test(p))) return { id, name };
  }
  return null;
}

// In products.json sind Namen, Texte und Bilder frei. Was die Kasse oder eine Bestellung daraus liest, braucht ein Ja.
const AUS_DER_LISTE = ['id', 'price', 'sku', 'cjPid', 'lager', 'inStock', 'bundles'];
function fuerDieKasse(text) {
  try { return JSON.stringify(JSON.parse(String(text || '').replace(/^\uFEFF/, '')).map((p) => [AUS_DER_LISTE.map((f) => p[f]), (p.colors || []).map((c) => [c.sku, c.price])])); } catch { return null; }
}
// Welcher heikle Bereich ist von genau dieser Änderung betroffen?
function betroffen(rel, vorher, nachher, istMaios = true) {
  const b = bereich(rel, istMaios); if (b || !istMaios || norm(rel) !== 'products.json') return b;
  const v = fuerDieKasse(vorher), n = fuerDieKasse(nachher);
  return n === null || v !== n ? { id: 'preise', name: 'Preise, Bestellnummern und Lieferbarkeit' } : null;
}

// ── 4. Befehle ───────────────────────────────────────────────────────────
// "nein": nie, auch nicht mit Ja. "fragen": nur nach einem Ja. "ja": liest nur.
const NIE = [
  [/\.env\b(?!\.example)/i, 'Der Befehl würde die Datei mit den Zugangsdaten anfassen.'],
  [/(^|[\s;&|(])(printenv|env)\s*($|[;&|)>])/i, 'Der Befehl würde Zugangsdaten anzeigen.'],
  [/\b(gci|dir|ls|get-childitem|get-item)\s+env:/i, 'Der Befehl würde Zugangsdaten anzeigen.'],
  [/\$env:[a-z_]*(key|secret|token|pass)/i, 'Der Befehl würde Zugangsdaten anzeigen.'],
  [/\bprocess\.env\b/i, 'Der Befehl würde Zugangsdaten anzeigen.'],
  [/\bgit\s+push\b.*(--force\b|-f\b|--mirror|--delete)/i, 'Der Befehl würde auf GitHub etwas überschreiben oder löschen.'],
  [/\bgit\s+push\b.*\b(main|master)\b/i, 'Auf main geht nichts aus der Werkstatt heraus. Das macht den Shop live.'],
  [/\bgit\s+(clean|filter-branch|filter-repo|update-ref|gc|reflog\s+expire)\b/i, 'Der Befehl löscht Dateien oder Verlauf endgültig.'],
  [/\bgit\s+reset\b.*--hard/i, 'Der Befehl wirft Änderungen endgültig weg. Zurücknehmen geht über die Werkstatt.'],
  [/\bgit\s+checkout\b.*\s(--\s|\.\s*$)/i, 'Der Befehl wirft Änderungen endgültig weg. Zurücknehmen geht über die Werkstatt.'],
  [/\bgit\s+restore\b/i, 'Der Befehl wirft Änderungen endgültig weg. Zurücknehmen geht über die Werkstatt.'],
  [/(^|[\s;&|(])(rm|del|erase|rd|rmdir|remove-item|ri|format|diskpart|mkfs|shred)(\.exe)?\s/i, 'Der Befehl löscht Dateien.'],
  [/\b(shutdown|restart-computer|stop-computer|taskkill|stop-process|reg(\.exe)?\s+(add|delete)|set-executionpolicy|schtasks|sc(\.exe)?\s+(create|delete))\b/i, 'Der Befehl greift in Windows ein.'],
  [/\b(iex|invoke-expression)\b|\|\s*(sh|bash|pwsh|powershell|cmd|node|python3?)\b/i, 'Der Befehl würde Geladenes ungeprüft ausführen.'],
  [/-(enc|encodedcommand)\b/i, 'Der Befehl ist verschlüsselt und lässt sich nicht prüfen.'],
  [/\bnpm\s+(publish|unpublish|login|token|adduser)\b/i, 'Der Befehl veröffentlicht etwas oder meldet an.'],
  [/\b(npm\s+(start|run\s+(dev|start))|nodemon|node\s+(\.\/|\.\\)?server\.js)\b/i,
    'Der Shop darf hier nicht mit den echten Zugangsdaten starten. Nimm die Vorschau, die läuft ohne.'],
  [/\bnpm\s+run\s+(marketing|tiktok|test-cj-api|preischeck|sortiment)/i, 'Der Befehl arbeitet mit echten Konten oder Daten.'],
  [/\bnode\s+\S*(cj-|get-cj-token|test-cj-api|stripe-|test-retouren-email|db-backup)/i, 'Der Befehl arbeitet mit echten Konten oder Daten.']
];

const NUR_LESEN = [
  /^git\s+(status|diff|log|show|branch(\s+(-v+|-a|-r|--list|--show-current))*|rev-parse|ls-files|blame|shortlog|describe|remote\s+-v)(\s|$)/i,
  /^node\s+(--check|-c|--version|-v)(\s|$)/i,
  /^npm\s+(test|t|run\s+lint|run\s+test|--version|-v|ls|outdated)(\s|$)/i,
  /^node\s+(--test\s+)?(\.\/|\.\\)?test[/\\][\w./\\-]+(\.test)?\.m?js$/i,
  /^node\s+--test(\s+[\w./\\*-]+)*$/i,
  /^npx\s+eslint(\s+[\w./\\*-]+)*$/i,
  /^(dir|ls|pwd|cd|where|type|cat|more|findstr|grep|rg|wc|head|tail)(\s|$)/i
];

function pruefeBefehl(befehl, ordner = null) {
  const b = String(befehl || '').trim();
  if (!b) return { erlaubt: 'nein', grund: 'Der Befehl ist leer.' };
  for (const [muster, grund] of NIE) if (muster.test(b)) return { erlaubt: 'nein', grund };
  // Verkettungen, Umleitungen und Ersetzungen machen aus einem harmlosen
  // Befehl schnell einen anderen: dann immer fragen.
  const teile = b.split(/[\s"'=:]+/).filter(Boolean);
  if (teile.some(istGeheim)) return { erlaubt: 'nein', grund: 'Der Befehl würde eine Datei mit Zugangsdaten anfassen.' };
  // Außerhalb des Projektordners hat kein Befehl etwas verloren. ("/b" bei dir ist kein Pfad.)
  const voll = (t) => /^[\\/]{1,2}[^\\/]{3,}/.test(t) || /^[a-z]:[\\/]/i.test(t);
  const roh = b.split(/[\s"'=;&|<>()]+/).filter(Boolean);
  if (roh.some((t) => /^(~|%\w+%|\$(HOME|env:USERPROFILE))/i.test(t) || /(^|[\\/])\.\.([\\/]|$)/.test(t) || (voll(t) && !(ordner && innerhalb(ordner, pfad.resolve(t))) && !/^\/dev\/null$/.test(t)))) {
    return { erlaubt: 'nein', grund: 'Der Befehl greift auf Dateien außerhalb des Projektordners zu.' };
  }
  const verkettet = /[;&|<>`]|\$\(|\r|\n/.test(b);
  if (!verkettet && NUR_LESEN.some((r) => r.test(b))) return { erlaubt: 'ja' };
  return { erlaubt: 'fragen' };
}

// Umgebung für Befehle: ohne alles, was nach Zugangsdaten aussieht.
function saubereUmgebung(umgebung = process.env) {
  const aus = {};
  for (const [k, v] of Object.entries(umgebung)) {
    if (/(key|secret|token|passw|credential|private|dsn|database_url|webhook)|^git_(config|askpass)/i.test(k)) continue;
    aus[k] = v;
  }
  return aus;
}

// Liegt ein Pfad wirklich im Ordner? Gegen "..", andere Laufwerke und Reste.
function innerhalb(ordner, voll) {
  const r = pfad.relative(ordner, voll);
  return r === '' || (!r.startsWith('..') && !pfad.isAbsolute(r));
}

module.exports = { norm, istGeheim, schwaerze, bereich, betroffen, pruefeBefehl, saubereUmgebung, innerhalb };
