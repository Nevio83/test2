require('dotenv').config();
const express = require('express');
const path = require('path');
const cjBestellung = require('./cj-bestellung');
const fs = require('fs');
const compression = require('compression');

// ── Log-Level ────────────────────────────────────────────────────
// Der Shop nutzt projektweit ~1000 console.log-Ausgaben. Damit die vor mehr
// Traffic gedaempft werden koennen, OHNE alle Aufrufe umschreiben zu muessen,
// laesst sich das Log-Level per ENV steuern. Opt-in: ist LOG_LEVEL nicht gesetzt,
// bleibt alles wie bisher (keine Regression). Setze in Render z.B. LOG_LEVEL=quiet.
//   quiet | error | warn -> console.log/info/debug werden stummgeschaltet
//   silent               -> zusaetzlich console.warn stumm (nur noch console.error)
(() => {
  const lvl = (process.env.LOG_LEVEL || '').trim().toLowerCase();
  if (['quiet', 'error', 'warn', 'silent'].includes(lvl)) {
    const noop = () => {};
    console.log = noop;
    console.info = noop;
    console.debug = noop;
    if (lvl === 'silent') console.warn = noop;
  }
})();

// sharp fuer automatische WebP-Konvertierung (siehe WebP-Middleware unten). Falls das
// native Modul auf einer Plattform je nicht laedt, darf das den Server NIE crashen —
// die Middleware faellt dann einfach auf die Original-Bilder zurueck.
let sharp = null;
try {
  sharp = require('sharp');
} catch (e) {
  console.warn('⚠️ sharp nicht verfuegbar — automatische WebP-Konvertierung fuer neue Bilder deaktiviert:', e.message);
}

// Initialize Stripe only if API key is available
let stripe = null;
if (process.env.STRIPE_SECRET_KEY && process.env.STRIPE_SECRET_KEY !== 'your_stripe_secret_key_here') {
  stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
  console.log('✅ Stripe initialized');
} else {
  console.warn('⚠️  Stripe not initialized - STRIPE_SECRET_KEY missing');
}

// Initialize CJ Dropshipping API (has its own fallback system)
const CJDropshippingAPI = require('./cj-dropshipping-api');
const cjAPI = new CJDropshippingAPI();

// Aus shipping-calculator.js wird hier nur die Laenderliste gebraucht: sie
// steuert die Auswahl in der Stripe-Kasse und muss mit den Versandangaben in
// den Strukturdaten uebereinstimmen (seo-strukturdaten.js liest dieselbe Liste).
// Versandkosten selbst rechnet die Kasse nicht auf — Versand nach DE/EU ist
// laut shipping-calculator.js kostenlos, und der Google-Feed weist das so aus.
const { LIEFERLAENDER } = require('./shipping-calculator');

// Welche festen Seiten in den Suchindex gehoeren, steht an einer Stelle:
// dieselbe Liste erzeugt die Sitemap hier und die kanonische Adresse in den
// Seiten selbst (seo-strukturdaten.js).
const { FESTE_SEITEN, BASIS: SEO_BASIS } = require('./seo-strukturdaten');

// Initialize Exchange Rate Service
const ExchangeRateService = require('./exchange-rate-service');
const exchangeRateService = new ExchangeRateService();

// Währungs-Mapping basierend auf Land
function getCurrencyByCountry(countryCode) {
  const currencyMap = {
    // Eurozone
    'DE': 'EUR', 'AT': 'EUR', 'BE': 'EUR', 'ES': 'EUR', 'FR': 'EUR',
    'IT': 'EUR', 'NL': 'EUR', 'PT': 'EUR', 'GR': 'EUR', 'IE': 'EUR',
    'FI': 'EUR', 'LU': 'EUR', 'SK': 'EUR', 'SI': 'EUR', 'EE': 'EUR',
    'LV': 'EUR', 'LT': 'EUR', 'CY': 'EUR', 'MT': 'EUR',
    // Andere europäische Länder
    'CH': 'CHF', // Schweiz
    'GB': 'GBP', // UK
    'PL': 'PLN', // Polen
    'CZ': 'CZK', // Tschechien
    'DK': 'DKK', // Dänemark
    'SE': 'SEK', // Schweden
    'NO': 'NOK', // Norwegen
    'HU': 'HUF', // Ungarn
    'RO': 'RON', // Rumänien
    // Nordamerika
    'US': 'USD', 'CA': 'CAD',
    // Asien
    'JP': 'JPY', 'CN': 'CNY', 'IN': 'INR', 'KR': 'KRW',
    // Ozeanien
    'AU': 'AUD', 'NZ': 'NZD',
    // Andere
    'BR': 'BRL', 'MX': 'MXN', 'TR': 'TRY', 'RU': 'RUB'
  };
  
  return currencyMap[countryCode?.toUpperCase()] || 'EUR'; // Standard: EUR
}

// Wrapper-Funktionen für Exchange Rate Service (async)
async function convertPrice(priceInEUR, targetCurrency) {
  return await exchangeRateService.convertPrice(priceInEUR, targetCurrency);
}

// Initialize Receipt System
const { dbOperations } = require('./database');
const ReceiptGenerator = require('./receipt-generator');
const { enthalteneMwst, stripeSteuersatz } = require('./mwst');
const emailService = require('./resend-service'); // Resend E-Mail Service
const { escHtml, felder, betrag, artikelName } = require('./mail-look');
const { v4: uuidv4 } = require('uuid');
const { runDatabaseBackup } = require('./db-backup');
const { runCjPriceSync } = require('./cj-price-sync');
const { runStripeReconcile } = require('./stripe-reconcile');
// Zeitgesteuerte Ablaeufe: Faelligkeit haengt am letzten Lauf in der Datenbank,
// nicht an der Laufzeit des Prozesses — sonst setzt jeder Neustart alles zurueck.
const { createScheduler } = require('./job-scheduler');
const { runCjStockSync } = require('./cj-stock-sync');

const receiptGenerator = new ReceiptGenerator();

const app = express();

// Eigene Herkuenfte des Shops. Eine Liste fuer beides — CORS und den
// CSRF-Schutz der Admin-Aktionen weiter unten. Frueher lag sie nur in der
// CORS-Pruefung; zwei getrennte Listen wuerden zwangslaeufig auseinanderlaufen.
const allowedOrigins = [
  'https://maiosshop.com',
  'https://www.maiosshop.com',
  'http://localhost:3000',
  'http://localhost:5000',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:5000',
  // VS-Code Live Server (statisches Frontend in Dev, API laeuft auf :3000)
  'http://localhost:5500',
  'http://127.0.0.1:5500'
];

// CORS-Konfiguration für maiosshop.com und lokale Entwicklung
app.use((req, res, next) => {
  // Erlaubte Domains
  const origin = req.headers.origin;

  if (allowedOrigins.includes(origin)) {
    res.header('Access-Control-Allow-Origin', origin);
  }
  // Kein Fallback auf '*' — Same-Origin-Requests brauchen keinen ACAO-Header
  
  res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  
  // Options-Anfragen für CORS Preflight
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  
  next();
});

// 🔒 WICHTIG: Stripe-Webhook braucht den ROHEN Body für die Signaturprüfung.
// Deshalb den Raw-Parser für /stripe-webhook VOR express.json() registrieren –
// sonst konsumiert express.json() den Body und stripe.webhooks.constructEvent
// schlägt mit "No signatures found matching..." fehl.
app.use('/stripe-webhook', express.raw({ type: 'application/json' }));

app.use(express.json());

// Enable gzip compression
app.use(compression({
  filter: (req, res) => {
    if (req.headers['x-no-compression']) {
      return false;
    }
    return compression.filter(req, res);
  },
  level: 6,
  threshold: 1024
}));

// (express.json() ist bereits oben registriert – Duplikat entfernt)

// Health-Check / Keep-Alive: leichtgewichtige Antwort zum Wachhalten des Render-
// Free-Service (schläft sonst nach 15 Min). Wird vom GitHub-Actions-Cron
// (.github/workflows/keep-alive.yml) alle paar Minuten gepingt. Öffentlich, kein Body-Overhead.
app.get(['/health', '/healthz'], (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.status(200).json({ status: 'ok', ts: new Date().toISOString(), uptime: process.uptime() });
});

// Oeffentliche Site-Konfiguration fuer Front-End-Integrationen (Meta Pixel, GA4,
// Tawk.to Live-Chat). Diese IDs sind ohnehin oeffentlich (stehen im Seitenquelltext).
// Ohne gesetzte ENV-Variablen sind die Werte leer -> site-integrations.js laedt nichts.
app.get('/api/site-config', (req, res) => {
  res.set('Cache-Control', 'public, max-age=300');
  res.json({
    metaPixelId: (process.env.META_PIXEL_ID || '').trim(),
    ga4Id: (process.env.GA4_MEASUREMENT_ID || '').trim(),
    tiktokPixelId: (process.env.TIKTOK_PIXEL_ID || '').trim(),
    tawkPropertyId: (process.env.TAWK_PROPERTY_ID || '').trim(),
    tawkWidgetId: (process.env.TAWK_WIDGET_ID || 'default').trim()
  });
});

// ── Rate-Limiting fuer oeffentliche Schreib-Endpoints ────────────────
// Leichtgewichtiger In-Memory-Limiter (kein neues npm-Paket): pro IP + Route ein
// Fixed-Window-Zaehler. Schuetzt Bewertungen/Newsletter/Warenkorb-Opt-in/Kontakt
// vor Bot-Spam, sobald mehr Traffic kommt. Ergaenzt den bereits bestehenden
// IP-Spam-Schutz bei Bewertungen (countRecentReviewsByIp) als schnellen Vorfilter.
// In-Memory ist bei einem einzelnen Render-Prozess ausreichend; kein Redis noetig.
const __rateLimitBuckets = new Map();
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of __rateLimitBuckets) {
    if (now - bucket.windowStart > 30 * 60 * 1000) __rateLimitBuckets.delete(key);
  }
}, 10 * 60 * 1000).unref();

// Adresse des Besuchers. Der Shop steht hinter Cloudflare, das sie in cf-connecting-ip mitschickt.
const besucherIp = (req) => (req.headers['cf-connecting-ip'] || req.headers['x-forwarded-for'] || req.ip || '')
  .toString().split(',')[0].trim().slice(0, 64);

function rateLimit(routeKey, { windowMs, max }) {
  return (req, res, next) => {
    const key = `${routeKey}:${besucherIp(req) || 'unknown'}`;
    const now = Date.now();
    let bucket = __rateLimitBuckets.get(key);
    if (!bucket || now - bucket.windowStart > windowMs) {
      bucket = { windowStart: now, count: 0 };
      __rateLimitBuckets.set(key, bucket);
    }
    bucket.count++;
    if (bucket.count > max) {
      const retryAfterSec = Math.ceil((bucket.windowStart + windowMs - now) / 1000);
      res.set('Retry-After', String(Math.max(1, retryAfterSec)));
      return res.status(429).json({ error: 'Zu viele Anfragen. Bitte in ein paar Minuten erneut versuchen.' });
    }
    next();
  };
}

// Sicherheits-Header
const { CSP_VALUE, buildCsp, isEnforcing, headerName } = require('./csp-policy');
// Hashes des auf jeder Seite erlaubten Inline-Codes. Einmal beim Start aus den
// Dateien berechnet — dadurch kann 'unsafe-inline' aus script-src verschwinden,
// ohne dass eine einzige HTML-Seite umgebaut werden muss.
const { createInlineHashes } = require('./csp-inline');
const inlineHashes = createInlineHashes(__dirname);
// Fertige Kopfzeilen zwischenspeichern: der Wert haengt nur am Pfad, nicht am
// Aufruf. Ohne das wuerde die Richtlinie bei jedem Bildaufruf neu gebaut.
const cspCache = new Map();

// Verstoss-Meldungen des Browsers. Ringpuffer im Speicher statt Datenbank:
// die Meldungen sind Diagnose-Material fuer die Einfuehrungsphase, kein
// Geschaeftsdatensatz — und ein Bot koennte den Endpunkt sonst zumuellen.
const CSP_REPORT_MAX = 200;
const __cspReports = [];
let __cspReportCount = 0;

function recordCspReport(body, ip) {
  const r = (body && (body['csp-report'] || body.body || body)) || {};
  const blocked = r['blocked-uri'] || r.blockedURL || '(unbekannt)';
  const directive = r['violated-directive'] || r.effectiveDirective || '(unbekannt)';
  const doc = r['document-uri'] || r.documentURL || '';
  __cspReportCount++;

  // Gleiche Kombination nur einmal fuehren, mit Zaehler — sonst ist der
  // Puffer nach einem einzigen Seitenaufruf voll mit Duplikaten.
  const vorhanden = __cspReports.find((x) => x.blocked === blocked && x.directive === directive);
  if (vorhanden) {
    vorhanden.count++;
    vorhanden.lastAt = new Date().toISOString();
    return;
  }
  __cspReports.unshift({
    blocked, directive, document: doc, count: 1,
    firstAt: new Date().toISOString(), lastAt: new Date().toISOString(), ip
  });
  if (__cspReports.length > CSP_REPORT_MAX) __cspReports.length = CSP_REPORT_MAX;
  console.warn(`🛡️ CSP-Verstoss (${isEnforcing() ? 'blockiert' : 'nur gemeldet'}): ${directive} → ${blocked}`);
}

const { hstsWert } = require('./hsts-policy');

app.use((req, res, next) => {
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  // Nur bei verschluesselt eingegangenen Anfragen — siehe hsts-policy.js.
  // Lokal (http://localhost) faellt sie damit von selbst weg; sonst wuerde
  // der eigene Browser die Entwicklungsumgebung auf https festnageln.
  const hsts = hstsWert(req);
  if (hsts) res.setHeader('Strict-Transport-Security', hsts);
  // Der Shop braucht weder Kamera noch Mikrofon noch Standort-Abfrage.
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(self "https://checkout.stripe.com")');
  // Nur auf Seiten-Antworten. Schnittstellen liefern JSON, das der Browser
  // nicht als Markup ausfuehrt — dort waere die Kopfzeile wirkungslos.
  // Die Admin-Seiten bekommen sie bewusst mit: dort liegen die Bestelldaten.
  if (!req.path.startsWith('/api/')) {
    res.setHeader(headerName(), cspFuerPfad(req.path));
  }
  next();
});

/**
 * Richtlinie fuer einen Pfad. Kennt csp-inline.js die Seite, bekommt sie ihre
 * eigenen Hashes und damit eine Richtlinie OHNE 'unsafe-inline'.
 *
 * Ist der Pfad keine bekannte Seite, gilt die Grundfassung mit 'unsafe-inline'.
 * Das betrifft zwei Faelle: (a) Antworten, die gar kein Markup sind — Bilder,
 * Skripte, JSON; dort wertet der Browser die Kopfzeile ohnehin nicht aus.
 * (b) die 404-Seite, die unter beliebigen Pfaden ausgeliefert wird. Bewusst
 * so herum: eine unbekannte Seite lieber zu lasch schuetzen als sie stillegen.
 */
function cspFuerPfad(reqPfad) {
  const zwischengespeichert = cspCache.get(reqPfad);
  if (zwischengespeichert) return zwischengespeichert;

  const hashes = inlineHashes.fuerPfad(reqPfad);
  const stile = inlineHashes.stileFuerPfad(reqPfad);
  const wert = (hashes ? buildCsp(hashes, stile) : CSP_VALUE) + '; report-uri /api/csp-report';

  // Der Zwischenspeicher darf nicht unbegrenzt wachsen: die Pfade kommen von
  // aussen, jemand koennte mit erfundenen Adressen den Speicher vollaufen
  // lassen. Bekannte Seiten sind endlich, alles andere teilt sich ohnehin
  // dieselbe Grundfassung — deshalb nur die bekannten merken.
  if (hashes) cspCache.set(reqPfad, wert);
  return wert;
}

// Browser senden Verstossmeldungen mit eigenen Inhaltstypen, die express.json()
// nicht annimmt — daher ein eigener Parser genau fuer diesen Pfad.
app.post('/api/csp-report',
  express.json({ type: ['application/csp-report', 'application/reports+json', 'application/json'], limit: '32kb' }),
  rateLimit('csp-report', { windowMs: 60 * 1000, max: 60 }),
  (req, res) => {
    try {
      const payload = Array.isArray(req.body) ? req.body : [req.body];
      payload.forEach((entry) => recordCspReport(entry, req.ip));
    } catch (e) {
      console.warn('⚠️ CSP-Meldung nicht lesbar:', e.message);
    }
    res.status(204).end(); // Browser erwartet keine Antwort
  });

// ── Fehler-Alarm bei gehaeuften Server-Fehlern ───────────────────────
// Zaehlt Antworten mit Status >=500 in einem gleitenden Zeitfenster. Ab einer
// Schwelle geht EINMALIG eine Alarm-Mail raus (mit Cooldown, damit ein
// anhaltendes Problem das Postfach nicht flutet) — damit ein Ausfall auffaellt,
// bevor ihn ein Kunde meldet (oder gar nicht meldet und einfach wegklickt).
const ERROR_ALERT_THRESHOLD = 10;
const ERROR_ALERT_WINDOW_MS = 15 * 60 * 1000;
const ERROR_ALERT_COOLDOWN_MS = 60 * 60 * 1000;
let __errorWindowStart = Date.now();
let __errorCount = 0;
let __lastErrorAlertAt = 0;
const __recentErrorSamples = [];

app.use((req, res, next) => {
  res.on('finish', () => {
    if (res.statusCode < 500) return;
    const now = Date.now();
    if (now - __errorWindowStart > ERROR_ALERT_WINDOW_MS) { __errorWindowStart = now; __errorCount = 0; }
    __errorCount++;
    __recentErrorSamples.push(`${new Date(now).toISOString()} — ${req.method} ${req.originalUrl} → ${res.statusCode}`);
    if (__recentErrorSamples.length > 10) __recentErrorSamples.shift();

    if (__errorCount >= ERROR_ALERT_THRESHOLD && now - __lastErrorAlertAt > ERROR_ALERT_COOLDOWN_MS) {
      __lastErrorAlertAt = now;
      const rows = __recentErrorSamples.map((s) => `<li>${s}</li>`).join('');
      sendOpsAlert(
        `🚨 ${__errorCount} Serverfehler in 15 Minuten — Maios Shop`,
        `<h2>Erhöhte Fehlerrate</h2><p>${__errorCount} Server-Fehler (5xx) in den letzten 15 Minuten auf maiosshop.com.</p>` +
        `<p>Letzte Beispiele:</p><ul>${rows}</ul>`
      );
    }
  });
  next();
});

// Ein Weg fuer alle Betriebs-Warnungen. Frueher stand der Mailversand direkt im
// Fehlerzaehler; jetzt nutzen ihn auch die Absturz-Handler unten, damit es nicht
// zwei Stellen mit je eigenem Postfach und eigener Sperre gibt.
// Liefert true, wenn die Mail wirklich raus ist.
//
// Frueher gab diese Funktion im Fehlerfall `undefined` zurueck und im
// Erfolgsfall irgendetwas Wahres — wer sie abfragte, konnte beides nicht
// unterscheiden. Beim Notausgang unten fiel das auf: Er meldete "Mail: ja",
// obwohl ohne RESEND_API_KEY gar keine rausgehen konnte. Eine Rettung, die
// faelschlich Erfolg meldet, ist schlimmer als gar keine — man verlaesst sich
// darauf.
/**
 * Lager je Shop-Produkt fuer die CJ-Bestellung: "lager" aus products.json
 * (seit 04.11.2026 "DE" fuer Ware aus dem deutschen CJ-Lager), gefunden ueber
 * die Produkt-ID oder die SKU einer Farbe. Ohne Angabe: China (Standard).
 * Bei jedem Aufruf frisch gelesen — ein Deploy mit neuen Produkten wirkt sofort.
 */
function lagerNachProdukt() {
  let liste = [];
  try { liste = JSON.parse(fs.readFileSync(path.join(__dirname, 'products.json'), 'utf8')); } catch (_) { /* ohne Katalog: China */ }
  const nachId = new Map();
  const nachSku = new Map();
  for (const p of Array.isArray(liste) ? liste : []) {
    if (!p || !p.lager) continue;
    nachId.set(String(p.id), p.lager);
    if (p.sku) nachSku.set(p.sku, p.lager);
    for (const c of p.colors || []) if (c && c.sku) nachSku.set(c.sku, p.lager);
  }
  return (item) => nachId.get(String(item.product_id)) || nachSku.get(item.product_sku) || cjBestellung.HERKUNFT;
}

/** Warenwert eines Teils (EUR), wenn alle Preise bekannt sind — sonst der Gesamtwert. */
function warenwertTeil(gruppe, gesamt) {
  const summe = gruppe.positionen.reduce((s, p) => s + (Number.isFinite(p.preisEur) ? p.preisEur * (Number(p.quantity) || 1) : NaN), 0);
  return Number.isFinite(summe) && summe > 0 ? summe : gesamt;
}

function sendOpsAlert(subject, html) {
  const to = process.env.ERROR_ALERT_EMAIL || process.env.RECEIPT_ARCHIVE_EMAIL || 'maioscorporation@gmail.com';
  return emailService.sendEmail({ to, subject, html })
    .then((ergebnis) => {
      // resend-service.js wertet das { data, error }-Resultat aus und liefert
      // ein Objekt mit success. Fehlt das Feld, gilt der Versand als geglueckt,
      // solange kein Fehler geworfen wurde.
      if (ergebnis && typeof ergebnis === 'object' && 'success' in ergebnis) {
        if (!ergebnis.success) console.warn('⚠️ Betriebs-Warnmail abgelehnt:', ergebnis.error || '(ohne Grund)');
        return Boolean(ergebnis.success);
      }
      return true;
    })
    .catch((e) => {
      console.warn('⚠️ Betriebs-Warnmail fehlgeschlagen:', e.message);
      return false;
    });
}

// ── Notausgang fuer bezahlte Bestellungen ────────────────────────────
//
// WARUM ES DAS BRAUCHT
// Gespeichert wird die Bestellung vom Stripe-Webhook (seit dem 14.12.2026) und
// von `/api/receipt/create`, falls der Browser des Kunden die Route nach der
// Rueckleitung von Stripe aufruft (checkout-receipt.js). Einen zweiten Versuch
// gibt es bei beiden nicht: Auch der Webhook laeuft nach einem Datenbankfehler
// weiter bis zur CJ-Bestellung, und die Zahlung gilt danach als verarbeitet.
// Ohne diese Funktion waere das Geld kassiert, aber die Bestellung staende
// nirgends.
//
// Genau das ist am 22.09. eingetreten: Die Neon-Datenbank war am Kontingent
// und verweigerte jede Verbindung. Die Route protokollierte den Fehler und
// warf die Nutzdaten weg — also Warenkorb, Kundenadresse und Zahlungsbezug
// einer bezahlten Bestellung.
//
// Diese Funktion faengt genau das ab. Sie ist bewusst schlicht: Sie schickt
// die vollstaendigen Daten per Mail an den Betrieb. Eine Datei allein reicht
// nicht — Renders Dateisystem ist fluechtig, dieselbe Ueberlegung wie beim
// GoBD-Belegarchiv.
//
// SIE DARF NIEMALS WERFEN. Sie laeuft innerhalb eines catch; eine Ausnahme
// hier wuerde den urspruenglichen Fehler ersetzen und die Rettung waere genau
// dann kaputt, wenn sie gebraucht wird.
async function retteBezahlteBestellung(nutzdaten, urspruenglicherFehler) {
  const zeit = new Date().toISOString();
  let perMail = false;
  let alsDatei = null;

  try {
    const roh = JSON.stringify(nutzdaten ?? null, null, 2);

    // 1. Datei — hilft lokal und auf einem eigenen Server sofort weiter.
    try {
      const ordner = path.join(__dirname, 'receipts', 'notfall');
      fs.mkdirSync(ordner, { recursive: true });
      alsDatei = path.join(ordner, `bezahlt-${zeit.replace(/[:.]/g, '-')}.json`);
      fs.writeFileSync(alsDatei, roh, 'utf8');
    } catch (e) {
      console.warn('⚠️ Notfall-Datei nicht schreibbar:', e.message);
      alsDatei = null;
    }

    // 2. Mail — der dauerhafte Weg, weil Renders Dateisystem fluechtig ist.
    const email = nutzdaten?.bestellung?.customer_email || '(unbekannt)';
    const flucht = (s) => String(s).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
    const versandt = await sendOpsAlert(
      `🛟 BEZAHLT, aber nicht gespeichert — ${email}`,
      `<h2>Eine bezahlte Bestellung konnte nicht gespeichert werden</h2>` +
      `<p>Das Geld ist bei Stripe eingegangen, die Bestellung steht aber <b>nicht</b> in der Datenbank. ` +
      `Bitte von Hand anlegen und den Kunden benachrichtigen.</p>` +
      `<p><b>Zeit:</b> ${zeit}<br><b>Kunde:</b> ${flucht(email)}<br>` +
      `<b>Ursache:</b> ${flucht(urspruenglicherFehler?.message || urspruenglicherFehler)}</p>` +
      `<p><b>Vollstaendige Bestelldaten:</b></p>` +
      `<pre style="white-space:pre-wrap;font-size:12px;background:#f4f4f4;padding:10px;border-radius:6px">${flucht(roh)}</pre>`
    );
    // NICHT blind auf true setzen: sendOpsAlert meldet jetzt, ob die Mail
    // wirklich raus ist. Beim ersten Testlauf stand hier `perMail = true`, und
    // die Rettung meldete "Mail: ja", obwohl ohne RESEND_API_KEY keine
    // rausgehen konnte.
    perMail = Boolean(versandt);
  } catch (e) {
    // Auch hier nicht werfen — nur laut sein.
    console.error('💥 Rettung der bezahlten Bestellung fehlgeschlagen:', e.message);
  }

  console.error(`🛟 Bezahlte Bestellung gerettet — Mail: ${perMail ? 'ja' : 'NEIN'}, Datei: ${alsDatei || 'nein'}`);
  return { perMail, alsDatei };
}

// ── Absturzschutz ────────────────────────────────────────────────────
// Ohne diese Handler beendet EIN unbehandelter Fehler in einem asynchronen
// Ablauf den gesamten Node-Prozess — der Shop ist dann offline. Genau so ist
// es beim vergessenen Zahlungs-Endpunkt passiert: eine leere Anfrage genuegte.
// Die Ursache dort ist entfernt, aber die Bauart blieb: jeder kuenftige Fehler
// dieser Art haette dieselbe Wirkung.
//
// Verhalten: protokollieren, einmalig warnen (mit Sperre gegen Mail-Flut) und
// weiterlaufen. Haeufen sich echte Ausnahmen jedoch, wird bewusst beendet —
// dann ist der Prozess vermutlich in einem kaputten Zustand, und ein sauberer
// Neustart durch die Plattform ist besser, als beschaedigte Antworten
// auszuliefern.
const CRASH_ALERT_COOLDOWN_MS = 15 * 60 * 1000;
const CRASH_EXIT_THRESHOLD = 5;             // Ausnahmen …
const CRASH_EXIT_WINDOW_MS = 60 * 1000;     // … in dieser Zeitspanne -> Neustart
let __lastCrashAlertAt = 0;
let __crashWindowStart = Date.now();
let __crashCount = 0;

function meldeAbsturz(art, fehler) {
  const text = (fehler && (fehler.stack || fehler.message)) || String(fehler);
  console.error(`💥 ${art} abgefangen — Shop laeuft weiter:\n`, text);

  const jetzt = Date.now();
  if (jetzt - __lastCrashAlertAt > CRASH_ALERT_COOLDOWN_MS) {
    __lastCrashAlertAt = jetzt;
    sendOpsAlert(
      `💥 Unbehandelter Fehler im Shop (${art})`,
      `<h2>Unbehandelter Fehler abgefangen</h2>` +
      `<p>Der Shop läuft weiter — früher hätte dieser Fehler den Server beendet und die Seite offline genommen.</p>` +
      `<pre style="white-space:pre-wrap;font-size:12px;background:#f4f4f4;padding:10px;border-radius:6px">${
        String(text).slice(0, 1500).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]))}</pre>` +
      `<p style="color:#777;font-size:13px">Bitte weitergeben — die Stelle sollte behoben werden, der Auffang ist nur das Netz.</p>`
    );
  }
  return jetzt;
}

process.on('unhandledRejection', (grund) => {
  meldeAbsturz('nicht behandeltes Promise', grund);
});

/**
 * Huelle fuer asynchrone Routen ohne eigenes try/catch.
 *
 * Express 4 faengt Fehler aus async-Funktionen NICHT selbst ab: die Anfrage
 * bleibt unbeantwortet haengen und der Fehler landet als unbehandeltes Promise
 * beim Prozess. Damit gibt es keine saubere Antwort und im schlimmsten Fall
 * keinen Server mehr. Mit dieser Huelle geht der Fehler an die zentrale
 * Fehlerbehandlung am Ende der Datei -> der Aufrufer bekommt einen klaren 500.
 */
const asyncSafe = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

process.on('uncaughtException', (fehler) => {
  const jetzt = meldeAbsturz('unerwartete Ausnahme', fehler);
  if (jetzt - __crashWindowStart > CRASH_EXIT_WINDOW_MS) { __crashWindowStart = jetzt; __crashCount = 0; }
  __crashCount++;
  if (__crashCount >= CRASH_EXIT_THRESHOLD) {
    console.error(`💥 ${__crashCount} Ausnahmen in kurzer Folge — beende fuer einen sauberen Neustart.`);
    process.exit(1);
  }
});

// ── Admin-Authentifizierung (HTTP Basic Auth) ───────────────────────
// Schützt Admin-Dashboards und sensible API-Routen. Login via Browser-Dialog;
// Zugangsdaten aus ENV: ADMIN_USER (Default 'admin') + ADMIN_PASSWORD.
const crypto = require('crypto');

// Eindeutige Bestell-ID — kryptographisch zufällig (kollisionssicher, nicht vorhersagbar)
function generateOrderId() {
  return `ORD-${Date.now()}-${crypto.randomUUID().split('-')[0].toUpperCase()}`;
}

// Fortlaufende, lueckenlose Rechnungsnummer (§ 14 UStG) aus der DB-Sequence.
// Faellt nur bei DB-Ausfall auf eine Timestamp-Nummer zurueck, damit der
// Beleg trotzdem erzeugt wird (statt den Checkout zu blockieren).
async function nextReceiptNumber() {
  try {
    return await dbOperations.getNextReceiptNumber();
  } catch (e) {
    console.error('⚠️ Rechnungsnummer-Sequence nicht verfuegbar, nutze Fallback:', e.message);
    return `RE-${new Date().getFullYear()}${String(Date.now()).slice(-6)}`;
  }
}

function safeEqual(a, b) {
  const ba = Buffer.from(String(a));
  const bb = Buffer.from(String(b));
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}
// Brute-Force-Schutz: nur FEHLversuche zaehlen, richtige Zugangsdaten funktionieren
// IMMER (auch waehrend eine IP gerade gesperrt ist) — sonst koennte jemand ueber
// einen gefaelschten X-Forwarded-For-Header gezielt die IP des echten Admins
// "sperren" und ihn selbst aussperren. Zugangsdaten werden deshalb zuerst
// geprueft; erst bei falschem Passwort greift der Lockout (429 statt 401).
const ADMIN_LOGIN_MAX_FAILURES = 8;
const ADMIN_LOGIN_WINDOW_MS = 15 * 60 * 1000;

function requireAdminAuth(req, res, next) {
  const USER = process.env.ADMIN_USER || 'admin';
  const PASS = process.env.ADMIN_PASSWORD;
  if (!PASS) {
    return res.status(503).json({ error: 'Admin-Zugang nicht konfiguriert (ADMIN_PASSWORD fehlt)' });
  }

  const ip = besucherIp(req) || 'unknown';
  const failKey = `admin-fail:${ip}`;
  const now = Date.now();

  const header = req.headers.authorization || '';
  const [scheme, encoded] = header.split(' ');
  if (scheme === 'Basic' && encoded) {
    const decoded = Buffer.from(encoded, 'base64').toString('utf8');
    const idx = decoded.indexOf(':');
    const user = decoded.slice(0, idx);
    const pass = decoded.slice(idx + 1);
    if (safeEqual(user, USER) && safeEqual(pass, PASS)) {
      __rateLimitBuckets.delete(failKey); // erfolgreicher Login -> Zaehler zuruecksetzen
      req.adminUser = user;
      return next();
    }
  }

  // Ab hier: falsche oder fehlende Zugangsdaten.
  let failBucket = __rateLimitBuckets.get(failKey);
  if (failBucket && now - failBucket.windowStart > ADMIN_LOGIN_WINDOW_MS) failBucket = null;
  if (!failBucket) { failBucket = { windowStart: now, count: 0 }; __rateLimitBuckets.set(failKey, failBucket); }
  failBucket.count++;

  if (failBucket.count >= ADMIN_LOGIN_MAX_FAILURES) {
    if (failBucket.count === ADMIN_LOGIN_MAX_FAILURES) {
      logAdminAction(req, 'admin_login_blocked', `Zu viele fehlgeschlagene Login-Versuche von IP ${ip} — 15 Min gedrosselt`);
    }
    const retryAfterSec = Math.ceil((failBucket.windowStart + ADMIN_LOGIN_WINDOW_MS - now) / 1000);
    res.set('Retry-After', String(Math.max(1, retryAfterSec)));
    return res.status(429).json({ error: 'Zu viele fehlgeschlagene Anmeldeversuche. Bitte später erneut versuchen.' });
  }

  res.set('WWW-Authenticate', 'Basic realm="Maios Admin", charset="UTF-8"');
  return res.status(401).json({ error: 'Authentifizierung erforderlich' });
}

// Admin-Audit-Log: haelt fest, wer im Panel welche Aktion mit welcher Wirkung
// ausgefuehrt hat (Retoure genehmigt/abgelehnt, Bestellstatus geaendert, Newsletter
// versendet). "Best effort" -> ein Logging-Fehler darf die eigentliche Aktion nie
// verhindern, deshalb wird der Fehler nur geloggt statt geworfen.
async function logAdminAction(req, action, details) {
  try {
    const actor = (req && req.adminUser) || 'unknown';
    const ip = req ? besucherIp(req) : '';
    await dbOperations.addAdminAuditLog({ actor, action, details: details || null, ip });
  } catch (e) {
    console.warn('⚠️ Admin-Audit-Log nicht gespeichert:', e.message);
  }
}

// ── CSRF-Schutz fuer schreibende Admin-Aktionen ──────────────────
// Problem: Der Admin-Bereich haengt an HTTP-Basic-Auth. Der Browser merkt sich
// diese Zugangsdaten pro Herkunft und schickt sie AUCH mit, wenn eine fremde
// Webseite im Hintergrund eine Anfrage dorthin ausloest — anders als bei
// Sitzungs-Cookies greift hier kein SameSite-Schutz. Waehrend du im Admin
// eingeloggt bist, koennte eine untergeschobene Seite damit echte Aktionen
// ausloesen: Werbe-Mail an alle Abonnenten, Retoure genehmigen (loest eine
// Rueckerstattung aus), Abonnenten loeschen.
//
// Gegenmittel: Bei aendernden Anfragen pruefen, ob sie von der eigenen Seite
// kommen. Der Browser setzt bei fremder Herkunft zwingend einen abweichenden
// Origin-Header und laesst ihn nicht faelschen.
//
// Verglichen wird gegen den HOST DER ANFRAGE, nicht gegen eine feste Liste —
// so funktioniert es auf jeder Domain und jedem Port ohne Pflege.
// Fehlen Origin UND Referer, wird durchgelassen: das sind Aufrufe ausserhalb
// eines Browsers (curl, Skripte), und die haben keine gespeicherten
// Zugangsdaten, die sich unterschieben liessen.
const SCHREIBEND = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

function hostVon(urlOderOrigin) {
  try {
    return new URL(urlOderOrigin).host;
  } catch (e) {
    return null;
  }
}

function requireSameOrigin(req, res, next) {
  if (!SCHREIBEND.has(req.method)) return next();

  const herkunft = req.headers.origin
    ? hostVon(req.headers.origin)
    : (req.headers.referer ? hostVon(req.headers.referer) : null);

  if (!herkunft) return next(); // kein Browser-Aufruf -> kein CSRF-Weg

  const eigene = new Set([req.headers.host]);
  allowedOrigins.forEach((o) => { const h = hostVon(o); if (h) eigene.add(h); });

  if (eigene.has(herkunft)) return next();

  console.warn(`🚫 Admin-Aktion von fremder Herkunft abgewiesen: ${herkunft} → ${req.method} ${req.path}`);
  return res.status(403).json({
    error: 'Anfrage von fremder Herkunft abgelehnt',
    hinweis: 'Diese Aktion lässt sich nur direkt aus dem Admin-Bereich auslösen.'
  });
}

// Reihenfolge: erst Herkunft, dann Zugangsdaten. Ein untergeschobener Aufruf
// wird so abgewiesen, ohne dass ueberhaupt Zugangsdaten geprueft werden.
app.use('/a29715347575', requireSameOrigin);
app.use('/api/cj', requireSameOrigin);

// Admin-Dashboard-Ordner schützen (VOR express.static)
app.use('/a29715347575', requireAdminAuth);
// Alle CJ-Routen sind admin-intern (kein oeffentlicher Aufruf)
app.use('/api/cj', requireAdminAuth);
// Admin-Analytics liegen unter /a29715347575/api/views/* und sind dadurch bereits
// von der Admin-Auth oben (app.use('/a29715347575', requireAdminAuth)) geschuetzt.
// /api/receipt: alles nur fuer den Admin, ausser dem Anlegen nach der Kasse.
// Kunden fragen ihren Status ueber /api/order-status ab (Bestellnr + E-Mail).
app.use('/api/receipt', (req, res, next) => {
  const path0 = (req.originalUrl || '').split('?')[0];
  const isPublic = req.method === 'POST' && /^\/api\/receipt\/create\/?$/.test(path0);
  if (isPublic) return next();
  return requireAdminAuth(req, res, next);
});

// 301-Weiterleitungen: alte ID-URLs (/produkte/produkt-NN.html) auf neue
// SEO-Slug-URLs. Erhaelt Rankings/Bookmarks/externe Links. Slug-Map kommt aus
// products.json (Feld "slug"). MUSS vor express.static stehen.
const productSlugRedirects = (() => {
  try {
    const list = require('./products.json');
    const map = {};
    list.forEach((p) => { if (p && p.slug) map[String(p.id)] = p.slug; });
    console.log(`✅ ${Object.keys(map).length} Produkt-Slug-Weiterleitungen geladen`);
    return map;
  } catch (e) {
    console.warn('⚠️ products.json fuer Slug-Redirects nicht ladbar:', e.message);
    return {};
  }
})();
app.use((req, res, next) => {
  const m = req.path.match(/^\/produkte\/produkt-(\d+)\.html$/);
  if (m) {
    const slug = productSlugRedirects[m[1]];
    if (slug) return res.redirect(301, `/produkte/${slug}.html`);
  }
  next();
});

// Aus dem Shop genommene Produkte: am 04.11.2026 die bei CJ ausgelaufenen,
// am 25.11.2026 alle Produkte aus China (Sortiment nur noch aus dem DE-Lager). Ihre alten Adressen (auch die produkt-<id>.html-Form) leiten auf das
// naechstverwandte Produkt weiter statt ins 404 — Google, alte Links in
// Videos und Merkzettel landen so auf einer lieferbaren Seite.
const ENTFERNTE_PRODUKTE = {
  gesichtssauna: 'wachs-set-wachswaermer',
  'elektronischer-premium-jade-stein': 'wachs-set-wachswaermer',
  'nordic-crystal-lamp': 'akku-tischlampe-stoffschirm',
  'mini-muskel-massage-pistole': 'mini-massagepistole',
  'elektrischer-wasserspender-fuer-schreibtisch': 'retro-wasserkocher-thermometer',
  '350ml-elektrischer-mixer-entsafter': 'handmixer-staender-schuessel',
  'multifunktions-gemueseschneider': 'gemueseschneider-handschutz',
  'luft-wasser-flasche-mit-pumpe': 'retro-wasserkocher-thermometer',
  '10-1-stueck-aroma-pads': 'retro-wasserkocher-thermometer',
  'drahtlose-elektrische-tragbare-espressomaschine': 'kapsel-kaffeepresse-manuell',
  'elektrische-kuechenwaage-digital': 'kuechenwaage-digital-10kg',
  'bluetooth-anti-lost-finder-wassertropfen': 'mini-powerbank-5000mah-iphone',
  'home-electronic-clock-digitale-uhr': '3d-holzpuzzle-tischuhr',
  'elektronisches-distanzmessgeraet-digital': 'akku-schlagbohrschrauber-21v',
  'zigbee-smart-diy-motorisierte-rollos': 'fensterputzroboter-spruehfunktion',
  'led-crystal-lampe': 'akku-tischlampe-stoffschirm',
  'waterproof-rgb-led-solar-light': 'solar-wandleuchte-bewegungsmelder',
  'led-motion-sensor-licht-drahtlose': 'solar-wandleuchte-bewegungsmelder',
  'cobled-arbeitsleuchte': 'led-arbeitsleuchte-magnetisch-2er',
  'nachtlichter-mit-bewegungsmelder': 'led-flaschenlampe-2er',
  '4-in-1-self-cleaning-hair-brush': 'haartrockner-faltbar-ionen',
  'volcanic-flame-aroma-essential-oil-diffuser': 'mini-luftkuehler-spruehnebel',
  'haaroel-applikator-kopfhaut-massager': 'wachs-set-wachswaermer',
  'elektrischer-kopfhaut-massagekamm': 'wachs-set-wachswaermer',
  'indoor-sensing-wall-lamp': 'led-flaschenlampe-2er',
  'aromatherapy-essential-oil-humidifier': 'mini-luftkuehler-spruehnebel',
  'thermische-massage': 'nackenmassagegeraet-waerme',
  'mitesserentferner-geraet': 'wachs-set-wachswaermer',
  'professioneller-5-in-1-haar-trockner': 'haartrockner-faltbar-ionen',
  'jade-stein': 'wachs-set-wachswaermer',
  'waermender-untersetzer': 'retro-wasserkocher-thermometer',
  '2-in-1-oel-sprayer-flasche': 'oel-spruehflasche-glas',
  'aroma-oel-diffusor': 'mini-luftkuehler-spruehnebel',
  'mini-thermal-drucker': 'bluetooth-audio-adapter-2in1',
  'smart-beamer': 'mini-beamer-handy',
  'klimaanlage-mit-display': 'mini-luftkuehler-spruehnebel',
  'tumbler-becher': 'retro-wasserkocher-thermometer',
  'tumbler-becher-winter': 'retro-wasserkocher-thermometer',
  'krystall-ball-nachtlampe': 'pilzlampe-wasserwellen',
  'auto-bildschirm': 'carplay-android-auto-adapter',
  'mini-schlafkopfhoerer-bluetooth': 'bluetooth-audio-adapter-2in1',
  'elektrische-salz-pfeffermuehle': 'kaffee-gewuerzmuehle-elektrisch',
  'thermobecher-temperaturanzeige': 'retro-wasserkocher-thermometer',
  'akku-munddusche': 'munddusche-akku-tragbar',
  'astronaut-sternenhimmel-projektor': 'pilzlampe-wasserwellen'
};
const ENTFERNTE_IDS = {
  10: 'elektrischer-wasserspender-fuer-schreibtisch',
  11: '350ml-elektrischer-mixer-entsafter',
  12: 'multifunktions-gemueseschneider',
  13: 'luft-wasser-flasche-mit-pumpe',
  14: '10-1-stueck-aroma-pads',
  15: 'drahtlose-elektrische-tragbare-espressomaschine',
  16: 'elektrische-kuechenwaage-digital',
  17: 'bluetooth-anti-lost-finder-wassertropfen',
  18: 'home-electronic-clock-digitale-uhr',
  19: 'elektronisches-distanzmessgeraet-digital',
  20: 'zigbee-smart-diy-motorisierte-rollos',
  21: 'led-crystal-lampe',
  22: 'waterproof-rgb-led-solar-light',
  23: 'led-motion-sensor-licht-drahtlose',
  24: 'cobled-arbeitsleuchte',
  25: 'nachtlichter-mit-bewegungsmelder',
  26: '4-in-1-self-cleaning-hair-brush',
  27: 'volcanic-flame-aroma-essential-oil-diffuser',
  28: 'mini-muskel-massage-pistole',
  29: 'haaroel-applikator-kopfhaut-massager',
  31: 'elektrischer-kopfhaut-massagekamm',
  32: 'indoor-sensing-wall-lamp',
  33: 'aromatherapy-essential-oil-humidifier',
  34: 'gesichtssauna',
  35: 'thermische-massage',
  36: 'mitesserentferner-geraet',
  37: 'professioneller-5-in-1-haar-trockner',
  38: 'jade-stein',
  39: 'elektronischer-premium-jade-stein',
  40: 'waermender-untersetzer',
  41: '2-in-1-oel-sprayer-flasche',
  42: 'aroma-oel-diffusor',
  43: 'mini-thermal-drucker',
  44: 'smart-beamer',
  45: 'klimaanlage-mit-display',
  46: 'nordic-crystal-lamp',
  47: 'tumbler-becher',
  48: 'tumbler-becher-winter',
  50: 'krystall-ball-nachtlampe',
  51: 'auto-bildschirm',
  67: 'mini-schlafkopfhoerer-bluetooth',
  72: 'elektrische-salz-pfeffermuehle',
  73: 'thermobecher-temperaturanzeige',
  74: 'akku-munddusche',
  75: 'astronaut-sternenhimmel-projektor'
};
app.use((req, res, next) => {
  const m = req.path.match(/^\/produkte\/(?:produkt-(\d+)|([a-z0-9-]+))\.html$/);
  const alt = m && (m[1] ? ENTFERNTE_IDS[m[1]] : m[2]);
  if (alt && ENTFERNTE_PRODUKTE[alt]) return res.redirect(301, `/produkte/${ENTFERNTE_PRODUKTE[alt]}.html`);
  next();
});

// ── products.json mit aktueller Verfuegbarkeit ausliefern ────────
// Der CJ-Bestandsabgleich schreibt "nicht lieferbar" in die Datenbank, nicht in
// die Datei — Renders Dateisystem ist fluechtig und wird bei jedem Deploy aus
// Git neu befuellt. Diese Route mischt den DB-Stand beim Ausliefern dazu, damit
// der komplette Shop (Startseite, Suche, Warenkorb) ohne eigene Aenderung die
// richtige Verfuegbarkeit sieht. MUSS vor express.static stehen.
let __stockOverrideCache = { at: 0, ids: new Set() };
const STOCK_CACHE_MS = 60 * 1000;

// Von Hand gesperrt: "inStock": false in products.json (z. B. bei CJ ausgelistet).
// Gilt zusaetzlich zum CJ-Abgleich und auch ohne Datenbank - vorher sperrte die
// Kasse nur, was in cj_stock_watch stand, und die Datei-Angabe war wirkungslos.
function dateiGesperrteIds() {
  return new Set(require('./products.json').filter((p) => p.inStock === false).map((p) => Number(p.id)));
}

async function getUnavailableIds() {
  if (Date.now() - __stockOverrideCache.at < STOCK_CACHE_MS) return __stockOverrideCache.ids;
  if (!process.env.DATABASE_URL) return dateiGesperrteIds();
  try {
    const ids = new Set([...dateiGesperrteIds(), ...(await dbOperations.getUnavailableProductIds())]);
    __stockOverrideCache = { at: Date.now(), ids };
    return ids;
  } catch (e) {
    // Datenbank kurz weg -> lieber den letzten bekannten Stand als gar keine Produkte.
    console.warn('⚠️ Verfuegbarkeits-Overrides nicht ladbar:', e.message);
    return new Set([...dateiGesperrteIds(), ...__stockOverrideCache.ids]);
  }
}

app.get('/products.json', async (req, res) => {
  try {
    const base = require('./products.json');
    const unavailable = await getUnavailableIds();
    if (!unavailable.size) return res.json(base);
    // Kopieren ist Pflicht: require() cached das Objekt, und price-validator.js
    // arbeitet mit derselben Instanz — direktes Mutieren wuerde die
    // Preisvalidierung verfaelschen.
    const merged = base.map((p) =>
      unavailable.has(Number(p.id)) ? { ...p, inStock: false } : p);
    res.json(merged);
  } catch (e) {
    console.error('❌ products.json konnte nicht ausgeliefert werden:', e.message);
    res.status(500).json({ error: 'Produktliste nicht verfügbar' });
  }
});

// ── Produktdatenfeed fuers Google Merchant Center ────────────────
// Einmalig im Merchant Center als geplanter Abruf eintragen
// (https://maiosshop.com/google-feed.xml, taeglich) — danach haelt er sich
// selbst aktuell. Verfuegbarkeit kommt aus dem CJ-Bestandsabgleich, damit im
// Feed nichts als lieferbar steht, was der Shop gar nicht verkauft.
// MUSS vor express.static stehen.
app.get('/google-feed.xml', async (req, res) => {
  try {
    const { buildGoogleFeed } = require('./google-feed');
    const products = require('./products.json');
    const unavailableIds = await getUnavailableIds();
    const base = (process.env.REPL_URL || 'https://maiosshop.com').replace(/\/+$/, '');
    const { xml, included, skipped } = buildGoogleFeed({ products, unavailableIds, baseUrl: base });
    if (skipped.length) {
      console.warn(`⚠️ Google-Feed: ${skipped.length} Produkt(e) ausgelassen —`,
        skipped.map((s) => `${s.id}: ${s.grund}`).join(' | '));
    }
    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.set('Cache-Control', 'public, max-age=3600');
    res.set('X-Feed-Items', String(included));
    res.send(xml);
  } catch (e) {
    console.error('❌ Google-Feed konnte nicht erzeugt werden:', e.message);
    res.status(500).send('Feed nicht verfügbar');
  }
});

// Serve static files with no cache for development
// ── XML-Sitemap fuer Suchmaschinen ───────────────────────────────
// Dynamisch aus products.json (Slug-URLs) + statischen Seiten. In der Google
// Search Console als https://maiosshop.com/sitemap.xml einreichen. MUSS vor
// express.static stehen (es gibt keine statische sitemap.xml-Datei).
app.get('/sitemap.xml', (req, res) => {
  try {
    const base = SEO_BASIS;
    const products = require('./products.json');
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    // Echtes Aenderungsdatum der Datei (kein erfundenes Datum) -> aktualisiert sich
    // automatisch, sobald eine Seite tatsaechlich geaendert wird.
    const lastmodOf = (relPath) => {
      try {
        return fs.statSync(path.join(__dirname, relPath)).mtime.toISOString().slice(0, 10);
      } catch (e) {
        return null;
      }
    };
    const rows = [];
    FESTE_SEITEN.forEach(({ pfad, datei, gewicht, takt }) => {
      const lastmod = lastmodOf(datei);
      rows.push(`  <url><loc>${base}${pfad}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<changefreq>${takt}</changefreq><priority>${gewicht}</priority></url>`);
    });
    products.forEach((p) => {
      if (p && p.slug) {
        const lastmod = lastmodOf(`produkte/${p.slug}.html`);
        rows.push(`  <url><loc>${esc(`${base}/produkte/${p.slug}.html`)}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}<changefreq>weekly</changefreq><priority>0.8</priority></url>`);
      }
    });
    const xml = `<?xml version="1.0" encoding="UTF-8"?>\n` +
      `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
      rows.join('\n') + `\n</urlset>\n`;
    res.set('Content-Type', 'application/xml; charset=utf-8');
    res.set('Cache-Control', 'public, max-age=3600');
    res.send(xml);
  } catch (e) {
    console.error('❌ Sitemap-Erzeugung fehlgeschlagen:', e.message);
    res.status(500).send('sitemap error');
  }
});

// Automatische WebP-Konvertierung fuer NEUE Produktbilder: wird eine .webp-Datei
// angefragt, die noch nicht existiert, aber die Quelle (JPG/PNG) schon, wird sie
// on-demand erzeugt und auf Platte zwischengespeichert (danach normaler schneller
// Datei-Zugriff, kein erneutes Konvertieren). Ein In-Flight-Lock verhindert, dass
// mehrere gleichzeitige Requests dieselbe Datei doppelt konvertieren. Faellt bei
// jedem Fehler (sharp fehlt, defektes Bild, o.ae.) sauber auf "nichts tun" zurueck.
// Erlaubte Breiten fuer ?w=. Bewusst eine feste Liste: sonst koennte jemand
// beliebige Groessen anfragen und den Server mit Umrechnungen beschaeftigen.
// Die Werte stammen aus Messungen der echten Anzeigegroessen:
//   160  Vorschaubilder (Showreel-Streifen zeigt 38 px — Quelle war 1500 px!)
//   320  Produktkachel auf normalen Bildschirmen (angezeigt 286-301 px)
//   480/640  dieselbe Kachel auf feinen Displays (2x)
const BILD_BREITEN = [160, 320, 480, 640];

const __variantInFlight = new Map();

/**
 * Erzeugt bei Bedarf eine Bildvariante (kleiner und/oder als WebP) und legt sie
 * neben dem Original ab. Danach laeuft der Abruf ueber den schnellen
 * Datei-Zugriff. Ein Lock verhindert doppelte Umrechnung bei gleichzeitigen
 * Anfragen. Faellt bei jedem Fehler auf "nichts tun" zurueck -> Original.
 *
 * @param {number|null} breite  Zielbreite; null = nur Format wechseln
 */
function ensureImageVariant(srcAbs, zielAbs, breite) {
  if (!sharp) return Promise.resolve(false);
  if (fs.existsSync(zielAbs)) return Promise.resolve(true);
  if (__variantInFlight.has(zielAbs)) return __variantInFlight.get(zielAbs);

  let pipeline = sharp(srcAbs);
  // withoutEnlargement: kleine Originale werden nicht hochgerechnet — das
  // wuerde nur Bytes kosten und die Qualitaet nicht verbessern.
  if (breite) pipeline = pipeline.resize({ width: breite, withoutEnlargement: true });
  if (/\.webp$/i.test(zielAbs)) pipeline = pipeline.webp({ quality: 80 });

  const p = pipeline.toFile(zielAbs)
    .then(() => true)
    .catch((e) => {
      console.warn('⚠️ Bildvariante fehlgeschlagen fuer', srcAbs, '-', e.message);
      return false;
    })
    .finally(() => __variantInFlight.delete(zielAbs));
  __variantInFlight.set(zielAbs, p);
  return p;
}

// Bild-Auslieferung in passender Groesse und Format:
//   ?w=320|480|640  -> auf diese Breite verkleinert (nie hochgerechnet)
//   Accept: webp    -> zusaetzlich als WebP (~70 % kleiner)
// Beides ist optional und kombinierbar. Ohne beides bleibt alles wie vorher.
// Warum: die Produktbilder sind bis 1200 px breit, angezeigt werden sie mit rund
// 300 px — ohne Verkleinerung laedt das Handy grob das Neunfache an Bildpunkten.
// MUSS vor express.static stehen.
app.get(/\.(jpe?g|png)$/i, async (req, res, next) => {
  try {
    // Die Vorlage der EU darf nur so gezeigt werden, wie sie ist: weder kleiner gerechnet noch als WebP
    if (req.path === '/images/eu-gewaehrleistung-de.jpg') return next();
    const willWebp = (req.headers.accept || '').includes('image/webp');
    // Streng auf reine Ziffern pruefen: parseInt wuerde aus "320px" eine 320
    // machen. Das waere zwar harmlos, erzeugt aber zwei Adressen fuer denselben
    // Inhalt und belastet damit unnoetig die Zwischenspeicher.
    const wRoh = /^\d+$/.test(String(req.query.w || '')) ? Number(req.query.w) : NaN;
    const breite = BILD_BREITEN.includes(wRoh) ? wRoh : null;
    if (!willWebp && !breite) return next(); // nichts zu tun -> Original

    const rel = decodeURIComponent(req.path).replace(/^\/+/, '');
    const srcAbs = path.join(__dirname, rel);
    if (!fs.existsSync(srcAbs)) return next(); // Quelle fehlt -> regulaeres 404 ueber static
    const endung = willWebp ? '.webp' : path.extname(rel).toLowerCase();

    /** Liefert den Pfad der Fassung, wenn sie da ist oder erzeugt werden kann. */
    const fassung = async (b) => {
      const ziel = srcAbs.replace(/\.(jpe?g|png)$/i, (b ? `-${b}` : '') + endung);
      if (!ziel.startsWith(__dirname)) return null;
      if (fs.existsSync(ziel)) return ziel;
      await ensureImageVariant(srcAbs, ziel, b);
      return fs.existsSync(ziel) ? ziel : null;
    };

    // Erst die Wunschfassung. Klappt die nicht, NICHT gleich auf das Original
    // zurueckfallen: bei einem PNG waere das dramatisch schlechter als nichts
    // zu tun (gemessen 489 KB statt 36 KB als WebP), weil dabei auch die
    // Formatumwandlung mit verloren geht. Also erst die volle Groesse im
    // besseren Format versuchen — die liegt meist ohnehin schon da.
    let ziel = await fassung(breite);
    if (!ziel && breite && willWebp) ziel = await fassung(null);
    if (!ziel) return next();

    if (willWebp) res.set('Content-Type', 'image/webp');
    res.set('Vary', 'Accept');
    res.set('Cache-Control', 'public, max-age=86400');
    return res.sendFile(ziel);
  } catch (e) {
    return next();
  }
});

// 🔒 Datei-Freigabe: express.static wuerde sonst das GESAMTE Projekt
// ausliefern — inklusive Backend-Code, Gutscheinliste, interner Doku und
// erzeugter Beleg-PDFs. Details und Begruendung in static-guard.js.
// MUSS direkt vor express.static stehen.
const { createStaticGuard } = require('./static-guard');
app.use(createStaticGuard(__dirname));

// ── Zwischenspeicherung ─────────────────────────────────────────────────
// Vorher stand hier fuer JEDE Datei "no-store" mit dem Kommentar "for
// development" — im Betrieb hiess das: der Browser darf nichts behalten. Am
// Handy wurden dadurch bei jedem Seitenaufruf saemtliche Bilder erneut
// uebertragen, gemessen 290 KB pro Produktseite, auch beim zweiten Besuch.
//
// Jetzt drei Stufen:
//   Bilder/Video/Schriften  einen Tag behalten (wie die ?w=-Route oben schon
//                           macht) — Inhalte, die sich unter demselben Namen
//                           praktisch nie aendern.
//   Seiten mit Bezug zu     weiterhin "no-store": Warenkorb, Merkzettel,
//   einer Bestellung        Bestellbestaetigung, Sendungsverfolgung,
//                           Auskunftsformular. Auf einem geteilten Rechner
//                           soll davon nichts zurueckbleiben.
//   alles Uebrige           "no-cache" — behalten erlaubt, aber vor jeder
//                           Nutzung rueckfragen. Mit ETag antwortet der Server
//                           dann mit 304 statt der ganzen Datei. Ein Deploy
//                           wirkt weiterhin sofort, weil sich das ETag aendert.
const EIN_TAG = 24 * 60 * 60;
const LANGLEBIG = /\.(jpe?g|png|webp|gif|svg|ico|mp4|webm|woff2?|ttf|otf)$/i;
const NICHT_ABLEGEN = new Set(
  require('./seo-strukturdaten').NICHT_INDEXIEREN.map((p) => '/' + p)
);

app.use(express.static(path.join(__dirname), {
  etag: true,
  lastModified: true,
  setHeaders: (res, dateipfad) => {
    const rel = '/' + path.relative(__dirname, dateipfad).split(path.sep).join('/');
    if (LANGLEBIG.test(rel)) {
      // Vary: Accept auch hier — nicht nur auf dem Weg darueber, der die
      // verkleinerte Fassung ausliefert. Sonst legt ein Abruf ohne WebP-Kennung
      // das Original unter derselben Adresse ab, und der Browser reicht es
      // einen Tag lang auch an Anfragen weiter, die WebP koennen. Solange
      // nichts zwischengespeichert wurde, war das folgenlos.
      res.setHeader('Vary', 'Accept');
      res.setHeader('Cache-Control', `public, max-age=${EIN_TAG}`);
      return;
    }
    if (NICHT_ABLEGEN.has(rel)) {
      res.setHeader('Cache-Control', 'no-store');
      return;
    }
    res.setHeader('Cache-Control', 'no-cache');
  }
}));

// Hilfsfunktion: Erstelle oder hole Stripe Coupon
async function createOrGetCoupon(percent, code) {
  if (!stripe) {
    throw new Error('Stripe not initialized');
  }
  
  // Validiere Eingaben
  if (!percent || !code) {
    throw new Error('Percent and code are required');
  }
  
  const percentNum = parseInt(percent);
  if (percentNum < 1 || percentNum > 100) {
    throw new Error('Percent must be between 1 and 100');
  }

  // Coupon-ID enthaelt den Prozentsatz. Sonst koennte ein bereits vorhandener
  // Stripe-Coupon mit gleichem Namen, aber abweichendem Satz (z.B. aus der Zeit
  // vor der serverseitigen Pruefung) ungeprueft weiterverwendet werden — die
  // Rabatthoehe haenge dann an einem Altbestand statt an voucher-validator.js.
  const couponId = `${code}-${percentNum}`;

  try {
    // Versuche existierenden Coupon zu holen
    const existingCoupon = await stripe.coupons.retrieve(couponId);
    if (existingCoupon.percent_off !== percentNum) {
      // Sollte durch die ID nicht vorkommen — lieber hart abbrechen als falsch rabattieren.
      throw new Error(
        `Coupon ${couponId} hat ${existingCoupon.percent_off}% statt erwarteter ${percentNum}%`);
    }
    console.log('✅ Existierender Coupon gefunden:', couponId);
    return existingCoupon.id;
  } catch (error) {
    if (error.code === 'resource_missing') {
      // Coupon existiert nicht, erstelle neuen
      console.log('🆕 Erstelle neuen Coupon:', couponId);
      const coupon = await stripe.coupons.create({
        id: couponId,
        percent_off: percentNum,
        duration: 'once',
        name: `${percentNum}% Rabatt`
      });
      console.log('✅ Neuer Coupon erstellt:', coupon.id);
      return coupon.id;
    } else {
      // Anderer Fehler
      console.error('❌ Stripe Coupon Fehler:', error.message);
      throw error;
    }
  }
}

// WICHTIG: Für PayPal-Integration musst du im Stripe Dashboard folgende Schritte durchführen:
// 1. Gehe zu https://dashboard.stripe.com/settings/payment_methods
// 2. Aktiviere PayPal unter "Payment methods"
// 3. Verbinde dein PayPal-Konto mit Stripe

/**
 * Was der Webhook spaeter braucht, um bei CJ die RICHTIGE Variante zu bestellen.
 *
 * Bis zum 23.09. bekam Stripe je Position nur den Namen. Der Webhook las zwar
 * `item.price.metadata.sku` und `.color` — beides war aber nie gesetzt, also
 * immer leer. Die erste echte Bestellung (Krystall Ball Nachtlampe, "Mond")
 * kam deshalb ohne Produkt, ohne Farbe und ohne SKU beim Webhook an.
 *
 * Die Werte stammen aus validateCart, also aus dem Katalog — nicht aus dem
 * Browser. Stripe verlangt Zeichenketten; leere Felder werden weggelassen.
 */
function cjMetadaten(item) {
  const m = {};
  if (item && item.id !== undefined && item.id !== null) m.product_id = String(item.id);
  if (item && item.farbe) m.farbe = String(item.farbe).slice(0, 200);
  if (item && item.sku) m.sku = String(item.sku).slice(0, 200);
  return m;
}

/**
 * Lieferadresse aus einer Checkout-Session.
 *
 * Stripe legt die Lieferadresse inzwischen unter
 * `collected_information.shipping_details` ab. Der Webhook suchte sie nur
 * unter `shipping_details` — bei der ersten echten Bestellung war das leer,
 * CJ haette also nicht einmal eine Adresse bekommen. Beide Orte werden
 * geprueft, der neue zuerst; zuletzt die Rechnungsadresse, die bei
 * `billing_address_collection: 'required'` immer da ist.
 */
function lieferadresseAusSession(s) {
  return (s && s.collected_information && s.collected_information.shipping_details
      && s.collected_information.shipping_details.address)
    || (s && s.shipping_details && s.shipping_details.address)
    || (s && s.customer_details && s.customer_details.address)
    || {};
}

/** Name fuer die Lieferung — kann vom Namen des Zahlenden abweichen. */
function lieferNameAusSession(s) {
  return (s && s.collected_information && s.collected_information.shipping_details
      && s.collected_information.shipping_details.name)
    || (s && s.shipping_details && s.shipping_details.name)
    || (s && s.customer_details && s.customer_details.name)
    || null;
}

app.post('/api/create-checkout-session', async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: 'Payment system not configured. Please set up Stripe API key.' });
  }
  
  const { cart, country, discount, customerInfo, device, utm_campaign } = req.body;
  // Geraet rein informativ (fuer Geraete-Conversion). Beeinflusst Zahlung/Betrag nicht.
  const deviceTag = typeof device === 'string' ? device.slice(0, 16) : null;
  // Kampagnen-Kennung des Marketing-Automaten (z.B. "mkt_42"), ebenfalls rein
  // informativ. Streng begrenzt und gefiltert, weil der Wert aus dem Browser
  // kommt: nur Buchstaben, Ziffern, Unterstrich und Bindestrich, hoechstens
  // 40 Zeichen. Er beeinflusst weder Preis noch Versand.
  const utmTag = typeof utm_campaign === 'string'
    ? (utm_campaign.replace(/[^\w-]/g, '').slice(0, 40) || null)
    : null;
  
  // Validiere Eingaben
  if (!cart || !Array.isArray(cart) || cart.length === 0) {
    // "message" ist das Feld, das der Warenkorb unveraendert anzeigt —
    // deshalb hier ein deutscher Satz und keine technische Kennung.
    return res.status(400).json({
      error: 'Cart is required and must contain items',
      message: 'Dein Warenkorb ist leer. Bitte lege zuerst einen Artikel hinein.',
      code: 'warenkorb_leer'
    });
  }
  
  console.log('🛒 Checkout-Session Request:', {
    cartItems: cart.length,
    country: country || 'DE',
    hasDiscount: !!discount,
    discountCode: discount?.code,
    discountPercent: discount?.percent
  });
  
  console.log('📍 Empfangenes Land:', country);
  const currency = getCurrencyByCountry(country);
  console.log('💱 Verwendete Währung:', currency);
  
  let line_items;
  let split;
  
  try {
    // Berechne CJ-Kosten für automatische Aufteilung
    const { calculateCJCost, calculatePaymentSplit } = require('./cj-payment-calculator');
    // 🔒 Preise serverseitig gegen products.json validieren (Manipulationsschutz)
    const { validateCart } = require('./price-validator');
    var validatedCart;
    try {
      validatedCart = validateCart(cart);
    } catch (warenkorbFehler) {
      // KEIN Serverfehler, auch wenn es frueher als 500 rausging: Der Warenkorb
      // liegt im Browser des Kunden und laeuft nie ab. Faellt ein Produkt aus
      // dem Sortiment, passt sein Warenkorb irgendwann nicht mehr dazu — das
      // ist eine veraltete Angabe des Browsers, kein Defekt hier. Ein 500 waere
      // sachlich falsch und wuerde jede spaetere Fehlerstatistik verzerren.
      const unbekannt = /Unbekanntes Produkt im Warenkorb: (\S+)/.exec(warenkorbFehler.message);
      console.warn('🛒 Checkout abgelehnt, Warenkorb passt nicht zum Sortiment:', warenkorbFehler.message);
      return res.status(400).json({
        error: 'Warenkorb veraltet',
        // Dieser Satz landet unveraendert vor dem Kunden — deshalb ohne
        // Fehlernummern, ohne Produkt-IDs, mit einem naechsten Schritt darin.
        message: unbekannt
          ? 'Ein Artikel in deinem Warenkorb wird nicht mehr angeboten. Bitte entferne ihn und versuche es noch einmal.'
          : 'Dein Warenkorb ist leer oder unvollständig. Bitte lege die Artikel erneut hinein.',
        code: unbekannt ? 'produkt_unbekannt' : 'warenkorb_ungueltig',
        productId: unbekannt ? unbekannt[1] : undefined
      });
    }

    // 📦 Nicht lieferbare Produkte gar nicht erst verkaufen. Quelle ist der
    // CJ-Bestandsabgleich (cj-stock-sync.js); eine Sperre nur im Browser waere
    // wirkungslos, weil der Warenkorb aus localStorage kommt.
    const unavailableIds = await getUnavailableIds();
    if (unavailableIds.size) {
      const blocked = validatedCart.filter((i) => unavailableIds.has(Number(i.id)));
      if (blocked.length) {
        console.warn('🚫 Checkout abgelehnt, nicht lieferbar:', blocked.map((b) => `${b.id} ${b.name}`).join(', '));
        return res.status(409).json({
          error: 'Nicht lieferbar',
          message: blocked.length === 1
            ? `„${blocked[0].name}" ist derzeit nicht lieferbar. Bitte aus dem Warenkorb entfernen.`
            : `${blocked.length} Artikel im Warenkorb sind derzeit nicht lieferbar. Bitte entfernen.`,
          unavailable: blocked.map((b) => ({ id: b.id, name: b.name }))
        });
      }
    }

    const cartItems = validatedCart.map(item => ({
      id: item.id,
      price: item.price,
      quantity: item.quantity
    }));
    const cjCost = calculateCJCost(cartItems, country);
    const cartTotal = validatedCart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    split = calculatePaymentSplit(cartTotal, cjCost);
    
    console.log('💰 Payment Split Berechnung:');
    console.log(`   Gesamt: €${split.total.toFixed(2)}`);
    console.log(`   CJ-Kosten: €${split.cjCost.toFixed(2)}`);
    console.log(`   Dein Gewinn: €${split.yourProfit.toFixed(2)} (${split.profitPercentage}%)`);
    
    // Konvertiere GEPRÜFTE Preise (EUR) parallel in die Zielwährung
    line_items = await Promise.all(validatedCart.map(async (item) => {
      try {
        // Rechne geprüften EUR-Preis in Zielwährung um
        const convertedPrice = await convertPrice(item.price, currency);
        const amountInCents = Math.round(convertedPrice * 100);
        
        return {
          price_data: {
            currency: currency.toLowerCase(),
            product_data: { name: item.name, metadata: cjMetadaten(item) },
            unit_amount: amountInCents,
          },
          quantity: item.quantity,
        };
      } catch (priceError) {
        console.error('❌ Fehler bei Preiskonvertierung für Item:', item.name, priceError.message);
        // Fallback: Verwende EUR-Preis direkt
        const amountInCents = Math.round(item.price * 100);
        return {
          price_data: {
            currency: 'eur',
            product_data: { name: item.name, metadata: cjMetadaten(item) },
            unit_amount: amountInCents,
          },
          quantity: item.quantity,
        };
      }
    }));
  } catch (moduleError) {
    console.error('❌ Fehler beim Laden der Module oder Berechnung:', moduleError.message);
    return res.status(500).json({ 
      error: 'Fehler bei der Preisberechnung',
      details: moduleError.message
    });
  }

  try {
    // Erweiterte Stripe Checkout-Konfiguration für maiosshop.com
    // Zahlarten: Karte immer; Klarna zusaetzlich — aber nur fuer von Klarna
    // unterstuetzte Waehrungen. WICHTIG: Wird eine Zahlart explizit gelistet,
    // deren Session-Waehrung Klarna NICHT unterstuetzt, lehnt Stripe JEDE Session
    // dieser Waehrung ab -> Kasse tot. Darum die Allowlist. Google Pay / Apple Pay
    // laufen automatisch ueber 'card' (Express-Buttons), sobald im Stripe-
    // Dashboard aktiviert — kein eigener Eintrag noetig.
    const KLARNA_CURRENCIES = new Set(['EUR', 'GBP', 'USD', 'DKK', 'SEK', 'NOK', 'CHF', 'PLN', 'CZK', 'AUD', 'CAD', 'NZD']);
    const paymentMethods = ['card'];
    if (KLARNA_CURRENCIES.has(currency)) paymentMethods.push('klarna');

    const sessionConfig = {
      payment_method_types: paymentMethods,

      // Session-Metadaten (rein informativ) – im Webhook auslesbar.
      metadata: {
        ...(deviceTag ? { device: deviceTag } : {}),
        ...(utmTag ? { utm_campaign: utmTag } : {})
      },

      payment_intent_data: {
        description: 'Einkauf bei Maios',
        capture_method: 'automatic',
        // setup_future_usage NICHT global setzen: Klarna & andere Nicht-Karten-
        // Zahlarten unterstuetzen es nicht -> mit gelistetem Klarna waere die
        // Session ungueltig. Deshalb unten karten-spezifisch (payment_method_options.card).
        metadata: {
          order_id: `ORD-${Date.now()}`,
          shop_domain: 'maiosshop.com'
        }
      },
      // HINWEIS: automatic_payment_methods ist ein PaymentIntent-Parameter und
      // in der Checkout-Session-API UNGUELTIG — Stripe lehnte damit JEDE
      // Session ab (500, Checkout unmoeglich). Zahlarten steuern hier
      // payment_method_types bzw. die Dashboard-Einstellungen.
      line_items,
      mode: 'payment',
      // Stripe setzt die ID ein; damit legt /api/receipt/create den Beleg nur zu dieser bezahlten Sitzung an.
      success_url: `${process.env.REPL_URL || 'https://maiosshop.com'}/success.html?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${process.env.REPL_URL || 'https://maiosshop.com'}/cart.html`,
      billing_address_collection: 'required',
      shipping_address_collection: {
        allowed_countries: LIEFERLAENDER
      },
      // Bewusst KEINE Telefonnummer (phone_number_collection): Fuer die
      // Bestellung wird sie nicht gebraucht — CJ fuehrt shippingPhone als
      // optional (createOrderV2, "Required: N"). Was nicht erhoben wird,
      // muss auch nicht geschuetzt, gesichert und beauskunftet werden.
      locale: 'de',
      payment_method_options: {
        card: {
          request_three_d_secure: 'automatic',
          setup_future_usage: 'off_session'
        }
      }
    };
    
    // Hier stand bis zum 23.09. ein "automatischer Transfer an CJ": Stripe
    // sollte die CJ-Kosten an ein verbundenes Konto (CJ_STRIPE_ACCOUNT_ID)
    // ueberweisen, und damit sei die CJ-Bestellung bezahlt. Das konnte nie
    // stimmen. setup-stripe-cj-split.js legte dieses Konto im EIGENEN
    // Stripe-Konto an ("CJ Dropshipping Payments") — CJ hat kein Stripe-Konto,
    // das Geld waere nie bei CJ angekommen, sondern auf einem zweiten eigenen
    // Konto liegen geblieben, das weder Zahlungen noch Auszahlungen durfte.
    // CJ wird ueber das CJ-Wallet bezahlt (cj-bestellung.js, payType 2);
    // aufgeladen wird es per PayPal, Payoneer oder Ueberweisung.
    
    // Füge Kundendaten hinzu wenn vorhanden
    if (customerInfo && customerInfo.email) {
      sessionConfig.customer_email = customerInfo.email;
    }
    
    // Setze Standard-Land basierend auf ausgewähltem Land
    if (country) {
      console.log('🌍 Setze Standard-Land für Stripe:', country);
    }
    
    // Rabatt: NUR der Code aus der Anfrage wird verwendet. Der vom Browser
    // mitgeschickte Prozentsatz wird bewusst ignoriert — Rabatthoehe und
    // Bedingungen kommen aus voucher-validator.js und werden gegen den bereits
    // preis-validierten Warenkorb geprueft (Manipulationsschutz).
    if (discount && discount.code) {
      const { validateVoucher } = require('./voucher-validator');
      const check = validateVoucher(discount.code, validatedCart);

      if (!check.ok) {
        console.warn(`🚫 Gutschein abgelehnt: "${discount.code}" — ${check.reason}` +
          (discount.percent ? ` (Client wollte ${discount.percent}%)` : ''));
      } else if (check.type === 'shipping') {
        // Gratis-Versand wirkt nicht auf den Warenwert -> kein Stripe-Coupon.
        console.log(`🚚 Gutschein ${check.code} akzeptiert (Gratis-Versand, kein Betragsrabatt)`);
      } else {
        if (Number(discount.percent) !== check.percent) {
          console.warn(`⚠️ Client meldete ${discount.percent}% für ${check.code}, ` +
            `serverseitig gültig sind ${check.percent}% — Serverwert wird verwendet.`);
        }
        try {
          console.log('🎫 Erstelle Coupon:', check.code, check.percent + '%');
          const couponId = await createOrGetCoupon(check.percent, check.code);
          sessionConfig.discounts = [{
            coupon: couponId
          }];
          console.log('✅ Coupon erfolgreich hinzugefügt:', couponId);
        } catch (couponError) {
          console.error('❌ Coupon-Fehler:', couponError.message);
          // Fahre ohne Coupon fort, anstatt zu scheitern
          console.log('⚠️ Fahre ohne Rabatt fort');
        }
      }
    }
    
    const session = await stripe.checkout.sessions.create(sessionConfig);
    // Stripe Checkout Link (z.B. für Debugging oder manuelle Weiterleitung)
    console.log('Stripe Checkout Link:', session.url);
    res.json({ id: session.id, url: session.url }); // session.url ist der Stripe-Zahlungslink
  } catch (err) {
    // Stripe gibt oft einen hilfreichen Fehlertext zurück!
    console.error('❌ Stripe Checkout Error:', {
      message: err.message,
      type: err.type,
      code: err.code,
      param: err.param,
      stack: err.stack?.split('\n')[0] // Nur erste Zeile des Stack Trace
    });
    
    // Benutzerfreundliche Fehlermeldungen
    let userMessage = 'Fehler beim Erstellen der Checkout-Session';
    if (err.message.includes('coupon')) {
      userMessage = 'Fehler beim Anwenden des Gutscheins';
    } else if (err.message.includes('currency')) {
      userMessage = 'Währungsfehler - bitte versuche es erneut';
    } else if (err.message.includes('line_items')) {
      userMessage = 'Fehler bei den Produktdaten';
    }
    
    res.status(500).json({
      error: userMessage,
      code: err.code || 'checkout_error'
    });
  }
});

// Stripe Webhook für Zahlungsbestätigung
app.post('/stripe-webhook', express.raw({type: 'application/json'}), async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: 'Payment system not configured' });
  }
  const sig = req.headers['stripe-signature'];
  
  try {
    const event = stripe.webhooks.constructEvent(
      req.body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET
    );

    // Handle Checkout Session (Stripe Checkout)
    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      
      // Hole vollständige Session-Daten mit Line Items
      // 'line_items.data.price.product' statt nur 'line_items': Produkt, Farbe
      // und SKU haengen seit dem 23.09. am Stripe-PRODUKT (product_data.metadata
      // in der Kasse). Ohne diese Erweiterung kaeme nur die Produkt-ID an, nicht
      // das Objekt mit den Metadaten.
      const fullSession = await stripe.checkout.sessions.retrieve(session.id, {
        expand: ['line_items.data.price.product', 'customer']
      });

      // Absicherung gegen gefaelschte Ereignisse: Ab hier zaehlt nur die bei
      // Stripe nachgeladene Sitzung, aus dem Ereignis kommt nur ihre ID. Karte
      // und Klarna melden sofort, echte Kaeufe kommen hier also immer als 'paid'
      // an. Kommt je eine verzoegerte Zahlart dazu (SEPA), braucht es zusaetzlich
      // checkout.session.async_payment_succeeded.
      if (fullSession.payment_status !== 'paid') {
        console.warn(`⚠️ Webhook: Sitzung ${fullSession.id} ist nicht bezahlt (${fullSession.payment_status}) – keine Bestellung angelegt.`);
        return res.status(200).end();
      }

      // Schon verarbeitet? Stellt Stripe dasselbe Ereignis erneut zu, entstuenden
      // sonst eine zweite Beleg-Rechnung mit neuer Rechnungsnummer und die Mail
      // "bitte von Hand bestellen" (CJ lehnt die Bestellnummer als Duplikat ab).
      // Die Marke setzt der Lauf erst ganz am Ende: Bricht er vorher ab, holt die
      // naechste Zustellung alles nach.
      const zahlung = fullSession.payment_intent && await stripe.paymentIntents.retrieve(fullSession.payment_intent);
      if (zahlung?.metadata?.maios_beleg) {
        console.log(`ℹ️ Webhook: Zahlung ${zahlung.id} ist schon verarbeitet (${zahlung.metadata.maios_beleg}) – nichts doppelt angelegt.`);
        return res.status(200).end();
      }

      // Brach ein frueherer Lauf nach dem Speichern ab, geht es unter denselben
      // Nummern weiter. Sonst staende die Bestellung doppelt in der Datenbank.
      const gespeichert = await dbOperations.getOrderByPaymentIntent(fullSession.payment_intent).catch(() => null);

      // Erstelle Bestelldaten aus Stripe Session
      const orderData = {
        order_id: gespeichert?.order_id || generateOrderId(),
        receipt_number: gespeichert?.receipt_number || await nextReceiptNumber(),
        customer_email: fullSession.customer_details.email,
        customer_name: fullSession.customer_details.name,
        customer_phone: fullSession.customer_details.phone || null,
        shipping_address: JSON.stringify(lieferadresseAusSession(fullSession)),
        shipping_name: lieferNameAusSession(fullSession),
        billing_address: JSON.stringify(fullSession.customer_details?.address || {}),
        payment_method: 'card',
        payment_status: 'paid',
        subtotal: fullSession.amount_subtotal / 100, // Stripe gibt Cents zurück
        shipping_cost: (fullSession.total_details?.amount_shipping || 0) / 100,
        tax_amount: enthalteneMwst(fullSession.amount_total / 100),
        total_amount: fullSession.amount_total / 100,
        currency: fullSession.currency.toUpperCase(),
        notes: `Stripe Payment ID: ${fullSession.payment_intent}`,
        payment_intent_id: fullSession.payment_intent || null,
        device: fullSession.metadata?.device || null,
        utm_campaign: fullSession.metadata?.utm_campaign || null,
        items: fullSession.line_items.data.map((item) => {
          // Bis zum 23.09. stand hier `item.price.product` als product_id — das
          // ist die STRIPE-Produktnummer (prod_...), nicht die des Shops. Und
          // SKU und Farbe kamen aus `item.price.metadata`, die nie jemand
          // gesetzt hat. Jetzt aus den Metadaten, die die Kasse mitgibt.
          const produkt = item.price && typeof item.price.product === 'object' ? item.price.product : null;
          const m = (produkt && produkt.metadata) || {};
          return {
            product_id: m.product_id ? Number(m.product_id) : null,
            product_name: item.description,
            product_sku: m.sku || null,
            product_image: null,
            color: m.farbe || null,
            quantity: item.quantity,
            unit_price: item.price.unit_amount / 100,
            total_price: item.amount_total / 100
          };
        }),
        created_at: new Date(fullSession.created * 1000).toISOString()
      };

      // Zuerst speichern: Der Sendungseintrag der CJ-Bestellung (unten) verweist
      // auf die Bestellung. Faellt die Datenbank aus, gehen die Daten per Mail an
      // den Betrieb; Rechnung und CJ-Bestellung laufen trotzdem.
      if (!gespeichert) {
        try {
          await dbOperations.createOrder(orderData);
          await dbOperations.addOrderItems(orderData.order_id, orderData.items);
          console.log(`✅ Bestellung gespeichert: ${orderData.order_id}`);
        } catch (e) {
          console.error('❌ Bestellung nicht gespeichert:', e.message);
          await retteBezahlteBestellung({
            hinweis: 'Es fehlt nur der Eintrag in der Datenbank. Rechnung und CJ-Bestellung laufen weiter. Bei CJ nur von Hand bestellen, wenn dafuer eine eigene Warnmail kommt.',
            customer: { email: orderData.customer_email },
            bestellung: orderData
          }, e);
        }
      }
      // Wer gekauft hat, bekommt keine Warenkorb-Erinnerung mehr.
      await dbOperations.markAbandonedCartConverted(orderData.customer_email)
        .catch((e) => console.warn('⚠️ Warenkorb-Erinnerung nicht abgeschaltet:', e.message));

      // Bestellbestaetigung an den Kunden. Mit ihr kommt der Vertrag zustande (AGB § 2),
      // deshalb vor Rechnung und CJ. Geht sie nicht raus, steht das in der Mail an den Betrieb.
      const bestaetigung = await emailService.sendOrderConfirmation(orderData, { einmalig: true });

      // Erstelle Stripe Invoice
      let rechnung = null;
      try {
        // 1. Kunde erstellen oder abrufen
        let customer;
        if (fullSession.customer) {
          customer = await stripe.customers.retrieve(fullSession.customer);
        } else {
          customer = await stripe.customers.create({
            email: fullSession.customer_details.email,
            name: fullSession.customer_details.name,
            address: fullSession.customer_details.address,
            metadata: {
              order_id: orderData.order_id
            }
          });
        }
        
        const tax_rates = [await stripeSteuersatz(stripe)];
        const steuernummer = receiptGenerator.companyInfo.taxNumber;

        // 2. Erstelle Invoice zuerst
        const invoice = await stripe.invoices.create({
          customer: customer.id,
          auto_advance: false,
          collection_method: 'send_invoice',
          days_until_due: 0,
          description: `Bestellung ${orderData.order_id}`,
          footer: `Vielen Dank für deinen Einkauf!\n\nBestellnummer: ${orderData.order_id}\nRechnungs-Nr: ${orderData.receipt_number}${steuernummer ? `\nSteuernummer: ${steuernummer}` : ''}\n\nDiese Rechnung wurde bereits bezahlt.`,
          metadata: {
            order_id: orderData.order_id,
            receipt_number: orderData.receipt_number,
            payment_intent: fullSession.payment_intent,
            paid: 'true'
          }
        });
        
        // 3. Füge Invoice Items zur Invoice hinzu
        for (const item of orderData.items) {
          await stripe.invoiceItems.create({
            customer: customer.id,
            invoice: invoice.id,
            amount: Math.round(item.total_price * 100), // Gesamtpreis in Cents
            currency: orderData.currency.toLowerCase(),
            tax_rates,
            description: `${item.quantity}x ${artikelName(item)} - je ${item.unit_price.toFixed(2)}€`,
            metadata: {
              product_id: item.product_id,
              product_sku: item.product_sku || '',
              order_id: orderData.order_id,
              quantity: item.quantity.toString()
            }
          });
        }
        
        // 4. Versandkosten hinzufügen (falls vorhanden)
        if (orderData.shipping_cost > 0) {
          await stripe.invoiceItems.create({
            customer: customer.id,
            invoice: invoice.id,
            amount: Math.round(orderData.shipping_cost * 100),
            currency: orderData.currency.toLowerCase(),
            tax_rates,
            description: 'Versandkosten',
            metadata: {
              order_id: orderData.order_id
            }
          });
        }
        
        // 5. Invoice finalisieren
        const finalizedInvoice = await stripe.invoices.finalizeInvoice(invoice.id);

        // 5b. ALS BEZAHLT MARKIEREN — bevor sie rausgeht.
        //
        // Diese Rechnung ist nur ein BELEG: Bezahlt wurde schon in der Kasse.
        // Bis zum 23.09. wurde sie aber mit `send_invoice` und Faelligkeit
        // "heute" angelegt, abgeschlossen und verschickt, ohne je als bezahlt
        // markiert zu werden. Der Fusstext "Diese Rechnung wurde bereits
        // bezahlt" und `metadata.paid = 'true'` liest Stripe nicht. Fuer
        // Stripe war das eine OFFENE Forderung — mit Bezahlknopf fuer Karte,
        // Klarna, PayPal und Revolut. Die erste echte Kundin bekam damit vier
        // Minuten nach ihrer Zahlung eine zweite Zahlungsaufforderung.
        //
        // `paid_out_of_band` sagt Stripe: das Geld ist auf anderem Weg
        // gekommen. Die Rechnung steht dann als "bezahlt" da, ohne Bezahlknopf.
        let alsBezahltMarkiert = false;
        try {
          await stripe.invoices.pay(finalizedInvoice.id, { paid_out_of_band: true });
          alsBezahltMarkiert = true;
        } catch (payError) {
          console.error('❌ Beleg-Rechnung konnte nicht als bezahlt markiert werden:', payError.message);
          // Dann darf sie auf keinen Fall offen stehen bleiben — sonst kann die
          // Kundin sie ein zweites Mal bezahlen. Ungueltig machen.
          try { await stripe.invoices.voidInvoice(finalizedInvoice.id); } catch (_) { /* weiter unten gemeldet */ }
          sendOpsAlert(
            `⚠️ Beleg-Rechnung nicht als bezahlt markiert — ${orderData.customer_email}`,
            `<p>Die Beleg-Rechnung ${finalizedInvoice.number || finalizedInvoice.id} fuer eine BEZAHLTE Bestellung ` +
            `liess sich nicht als bezahlt markieren und wurde deshalb nicht verschickt, sondern ungueltig gemacht.</p>` +
            `<p><b>Fehler:</b> ${String(payError.message).replace(/[<>&]/g, '')}</p>` +
            `<p>Bitte im Stripe-Dashboard pruefen, dass keine offene Rechnung bei der Kundin liegt.</p>`
          );
        }

        // 6. E-Mail senden — NUR, wenn die Rechnung als bezahlt gilt.
        // Eine offene Rechnung zu verschicken hiesse, die Kundin ein zweites Mal
        // zur Kasse zu bitten.
        if (alsBezahltMarkiert) {
          rechnung = finalizedInvoice.hosted_invoice_url;
          try {
            await stripe.invoices.sendInvoice(finalizedInvoice.id);
          } catch (emailError) {
            console.log('⚠️ E-Mail-Versand übersprungen (Testmodus)');
          }
        }
        
        console.log(`✅ Stripe Invoice erstellt: ${finalizedInvoice.number}`);
        console.log(`📄 Invoice URL: ${finalizedInvoice.hosted_invoice_url}`);
        console.log(`📥 PDF Download: ${finalizedInvoice.invoice_pdf}`);
        console.log(`📧 Rechnung per E-Mail an ${orderData.customer_email} gesendet`);
        
      } catch (invoiceError) {
        console.error('❌ Stripe Invoice-Erstellung fehlgeschlagen:', invoiceError);
      }

      // „Neue Bestellung“ an den Betrieb, mit allem, was bis hierher nicht geklappt hat.
      await emailService.sendAdminNotification(orderData, { bestaetigung, rechnung, cj: Boolean(cjAPI) });

      // ==========================================
      // 🚀 NEU: AUTOMATISCHE CJ-BESTELLUNG
      // ==========================================
      try {
        console.log('\n🏭 AUTOMATISCHE CJ-BESTELLUNG STARTEN...');
        
        // Importiere CJ Payment Calculator
        const { calculateCJCost, calculatePaymentSplit } = require('./cj-payment-calculator');
        
        // Berechne CJ-Kosten
        const cartItems = orderData.items.map(item => ({
          id: item.product_id,
          price: item.unit_price,
          quantity: item.quantity
        }));
        
        const country = JSON.parse(orderData.shipping_address).country || 'DE';
        const cjCost = calculateCJCost(cartItems, country);
        const split = calculatePaymentSplit(orderData.total_amount, cjCost);
        
        console.log(`💰 Kunde zahlt: €${split.total.toFixed(2)}`);
        console.log(`🏭 CJ-Kosten: €${split.cjCost.toFixed(2)}`);
        console.log(`✅ Dein Gewinn: €${split.yourProfit.toFixed(2)} (${split.profitPercentage}%)`);
        
        // Hier stand "CJ Sub-Account gefunden - Automatische Zahlung aktiv"
        // und "Zahlung wird automatisch aufgeteilt" — beides war nie wahr
        // (siehe Kommentar in der Kasse). Ob CJ bezahlt ist, meldet jetzt
        // der Block unten: aus dem Wallet bezahlt oder "bitte in CJ BEZAHLEN".
        
        // Erstelle CJ-Bestellung (wenn API verfügbar)
        //
        // Seit dem 23.09. ueber cj-bestellung.js. Der alte Block konnte nie
        // funktionieren — SKU statt Varianten-Nummer, verschachtelte statt
        // flacher Adresse, Versand "aus Deutschland" — und meldete trotzdem
        // Erfolg, weil der Notbetrieb eine Bestellung erfand. Details im Kopf
        // von cj-bestellung.js.
        if (cjAPI && orderData.items.length > 0) {
          console.log('📦 Erstelle CJ-Bestellung...');
          // Aus welchem CJ-Lager kommt jede Position? Steht in products.json
          // ("lager": "DE", seit 04.11.2026); ohne Angabe China. CJ verschickt
          // eine Bestellung nur aus EINEM Land — ein gemischter Warenkorb wird
          // zu je einer CJ-Bestellung pro Lager. Jeder Teil wird fuer sich
          // bestellt, bezahlt und gemeldet: Scheitert einer, laeuft der andere
          // trotzdem, und die Warnmail nennt nur die Positionen, die fehlen.
          const lagerFuer = lagerNachProdukt();
          const gruppen = cjBestellung.nachLager(orderData.items.map((i) => ({
            sku: i.product_sku,
            quantity: i.quantity,
            bezeichnung: i.product_name,
            farbe: i.color,
            preisEur: Number(i.unit_price),
            lager: lagerFuer(i),
          })));
          for (const gruppe of gruppen) {
            const teil = gruppen.length > 1 ? ` (Teil ab Lager ${gruppe.lager})` : '';
            let cjErgebnis = null;
            let vorbereitet = null;
            try {
              vorbereitet = await cjBestellung.bereiteVor(cjAPI, {
                zahlungsId: fullSession.payment_intent,
                bestellId: orderData.order_id,
                adresse: JSON.parse(orderData.shipping_address || '{}'),
                name: orderData.shipping_name || orderData.customer_name,
                email: orderData.customer_email,
                telefon: orderData.customer_phone,
                // Fuer die 150-€-Grenze der IOSS (nur Ware aus China). Nur bei
                // EUR-Bestellungen bekannt; Bestellungen in anderer Waehrung
                // gehen fast immer ausserhalb der EU, wo IOSS ohnehin nicht
                // greift. Bei geteiltem Warenkorb zaehlt der Wert dieses Teils.
                warenwertEur: orderData.currency === 'EUR' ? warenwertTeil(gruppe, orderData.subtotal) : undefined,
                positionen: gruppe.positionen,
                herkunft: gruppe.lager,
                nummerZusatz: gruppen.length > 1 ? `-${gruppe.lager}` : '',
              }, {
                // Entscheidung vom 23.09.: CJs IOSS (3). Aenderbar ohne Deploy.
                iossType: process.env.CJ_IOSS_TYPE || 3,
                iossNumber: process.env.CJ_IOSS_NUMBER || '',
                // Nur wenn das Wallet die Bestellung deckt, wird abgebucht.
                // Je Teil neu gefragt: der erste Teil hat schon abgebucht.
                guthaben: await cjBestellung.walletGuthaben(cjAPI),
              });
              cjErgebnis = await cjBestellung.bestelle(cjAPI, vorbereitet.nutzlast);
              // Ob wirklich abgebucht wurde, sagt nur CJ selbst — payType 2 ist
              // ein Auftrag, keine Bestaetigung (die Steuer kennt man vorher
              // nicht auf den Cent).
              const bezahlt = vorbereitet.payType === 2
                ? await cjBestellung.istBezahlt(cjAPI, cjErgebnis.cjBestellnummer)
                : false;
              console.log(`✅ CJ-Bestellung angelegt${teil}: ${cjErgebnis.cjBestellnummer} (Versand: ${vorbereitet.versand.logisticName}, ${bezahlt === true ? 'aus dem Wallet bezahlt' : bezahlt === false ? 'NICHT bezahlt' : 'Bezahlung unklar'})`);

              // Angelegt, aber nicht bezahlt: CJ verschickt erst nach Bezahlung.
              // Ohne diesen Hinweis laege die Bestellung still im CJ-Konto.
              if (bezahlt !== true) {
                const steuer = cjBestellung.EU_LAGER.has(gruppe.lager) ? 'zzgl. Steuer' : 'zzgl. Einfuhrumsatzsteuer';
                const warum = vorbereitet.payType !== 2
                  ? `Das CJ-Wallet deckte die Bestellung nicht (geschaetzt ${Number(vorbereitet.kosten).toFixed(2)} USD ${steuer}).`
                  : bezahlt === false
                    ? 'Der Automat hat aus dem Wallet bezahlen lassen, CJ hat aber NICHT abgebucht (Guthaben am Ende doch zu knapp?).'
                    : 'Ob CJ abgebucht hat, liess sich nicht pruefen — bitte in CJ nachsehen.';
                sendOpsAlert(
                  `📦 CJ-Bestellung angelegt${teil} — bitte in CJ BEZAHLEN (${cjErgebnis.cjBestellnummer})`,
                  `<h2>Bestellung bei CJ angelegt, aber noch nicht bezahlt</h2>` +
                  `<p>${warum} CJ verschickt erst, wenn sie bezahlt ist.</p>` +
                  `<p><b>CJ-Bestellung:</b> ${cjErgebnis.cjBestellnummer}<br><b>Kunde:</b> ${String(orderData.customer_email).replace(/[<>&]/g, '')}</p>` +
                  `<p>Bitte in CJ unter „Orders" bezahlen — oder das Wallet aufladen (PayPal, Payoneer), ` +
                  `dann laufen kuenftige Bestellungen von selbst durch.</p>`
                );
              } else {
                // Nach dem Abbuchen: Reicht das Wallet noch fuer die naechsten?
                const rest = await cjBestellung.walletGuthaben(cjAPI);
                const grenze = Number(process.env.CJ_WALLET_WARNUNG || 30);
                if (Number.isFinite(rest) && rest < grenze) {
                  sendOpsAlert(
                    `💰 CJ-Wallet fast leer — noch ${rest.toFixed(2)} USD`,
                    `<p>Im CJ-Wallet sind noch <b>${rest.toFixed(2)} USD</b> (Warngrenze ${grenze} USD). ` +
                    `Reicht es fuer eine Bestellung nicht mehr, wird sie nur noch angelegt und muss von Hand bezahlt werden.</p>` +
                    `<p>Aufladen in CJ per PayPal oder Payoneer.</p>`
                  );
                }
              }
            } catch (cjError) {
              console.error(`❌ CJ-Bestellung fehlgeschlagen${teil}:`, cjError.message);
              // Die Mail enthaelt alles, was man zum Nachbestellen von Hand
              // braucht — nur fuer DIESEN Teil, damit nichts doppelt bestellt wird.
              const f = (x) => String(x == null ? '' : x).replace(/[<>&]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;' }[c]));
              const adr = (() => { try { return JSON.parse(orderData.shipping_address || '{}'); } catch (_) { return {}; } })();
              const zeilen = gruppe.positionen.map((i) =>
                `<li>${f(i.quantity)} × ${f(i.bezeichnung)} — SKU <code>${f(i.sku || 'FEHLT')}</code>${i.farbe ? ' — Farbe ' + f(i.farbe) : ''}</li>`
              ).join('');
              sendOpsAlert(
                `⚠️ CJ-Bestellung fehlgeschlagen${teil} — BEZAHLT, bitte von Hand bestellen (${orderData.customer_email})`,
                `<h2>Bezahlte Bestellung konnte nicht bei CJ angelegt werden</h2>` +
                `<p><b>Grund:</b> ${f(cjError.message)}</p>` +
                (gruppen.length > 1 ? `<p><b>Achtung, geteilter Warenkorb:</b> Dieser Teil kommt aus dem Lager ${f(gruppe.lager)}. Die übrigen Teile werden getrennt bestellt und gemeldet.</p>` : '') +
                `<p><b>Stripe-Zahlung:</b> ${f(fullSession.payment_intent)}<br><b>Betrag:</b> ${f(orderData.total_amount)} ${f(orderData.currency)}</p>` +
                `<p><b>Liefern an:</b><br>${f(orderData.shipping_name || orderData.customer_name)}<br>${f(adr.line1)}${adr.line2 ? '<br>' + f(adr.line2) : ''}<br>${f(adr.postal_code)} ${f(adr.city)}<br>${f(adr.country)}<br>${f(orderData.customer_email)}</p>` +
                `<p><b>Positionen${teil}:</b></p><ul>${zeilen}</ul>`
              );
            }
            // Getrennt vom Bestellen: Ein Datenbankfehler hier darf NICHT als
            // "CJ-Bestellung fehlgeschlagen" gemeldet werden. Im alten Block
            // stand beides im selben try — ein toter Datenbankzugriff haette
            // eine erfolgreiche Bestellung als gescheitert gemeldet.
            if (cjErgebnis) {
              try {
                await dbOperations.addTracking({
                  order_id: orderData.order_id,
                  status: 'order_placed',
                  description: `Bestellung an CJ Dropshipping gesendet${teil}`,
                  tracking_number: cjErgebnis.cjBestellnummer,
                  carrier: 'CJ Dropshipping'
                });
              } catch (e) {
                console.warn('⚠️ CJ-Bestellung angelegt, aber nicht in der Datenbank vermerkt:', e.message);
              }
            }
          }
        } else {
          console.log('⚠️  CJ API nicht verfügbar - Bestellung muss manuell erstellt werden');
        }
        
      } catch (autoOrderError) {
        console.error('❌ Automatische CJ-Bestellung Fehler:', autoOrderError.message);
      }

      // Marke "verarbeitet" an der Zahlung (siehe oben). Fehlt sie, wird nur eine
      // erneute Zustellung wieder doppelt angelegt – kein Grund zum Abbruch.
      try {
        await stripe.paymentIntents.update(fullSession.payment_intent, { metadata: { maios_beleg: orderData.receipt_number } });
      } catch (e) {
        console.warn('⚠️ Zahlung nicht als verarbeitet markiert:', e.message);
      }
    }

    // Handle Payment Intent (Direkte Kartenzahlung)
    if (event.type === 'payment_intent.succeeded') {
      const paymentIntent = event.data.object;
      console.log(`✅ Payment Intent erfolgreich: ${paymentIntent.id}`);
      console.log(`⚠️ Hinweis: Für Payment Intent Rechnungen muss noch Logik implementiert werden`);
      // TODO: Hier könnte man auch eine Rechnung erstellen, wenn man die Bestelldaten hat
      // Dann zuerst den PaymentIntent bei Stripe nachladen und status === 'succeeded' pruefen, wie oben bei der Sitzung.
    }
    
    res.status(200).end();
  } catch (err) {
    console.error('Webhook Error:', err.message);
    res.status(400).send(`Webhook Error: ${err.message}`);
  }
});

// ── ENTFERNT: POST /api/create-payment-intent ────────────────────
// War ein aelterer, zweiter Zahlungsweg neben der Stripe-Kasse und wurde von
// KEINER Seite des Shops mehr aufgerufen — stand aber weiterhin offen im Netz.
// Zwei Probleme, beide am 27.07. nachgewiesen:
//
//   1) Er bildete die Summe direkt aus den Preisen der Anfrage, ohne sie gegen
//      products.json zu pruefen. Genau die Absicherung, die der echte
//      Checkout ueber price-validator.js hat, fehlte hier.
//   2) Die Schleife ueber den Warenkorb lag AUSSERHALB des try-Blocks. Eine
//      Anfrage mit leerem Body ({}) liess sie ueber undefined laufen — der
//      Fehler blieb unbehandelt und hat den gesamten Node-Prozess beendet.
//      Ein einzelner Aufruf legte damit den kompletten Shop lahm.
//
// Ersatzlos gestrichen statt repariert: Bestellungen entstehen ausschliesslich
// ueber checkout.session.completed, dieser Weg haette also ohnehin nie zu einer
// Bestellung gefuehrt. Toter Code mit Angriffsflaeche ist schlechter als kein Code.
// Der Webhook-Zweig fuer payment_intent.succeeded bleibt bestehen: Stripe sendet
// dieses Ereignis auch fuer regulaere Kassenvorgaenge.

// Kurze Formularfelder: eine Zeile, begrenzte Laenge. In Mails kommen sie nur durch escHtml.
const eingabe = (wert, laenge) => String(wert ?? '').replace(/\s+/g, ' ').trim().slice(0, laenge);

// Kontaktformular-Endpunkt
app.post('/api/contact', rateLimit('contact', { windowMs: 15 * 60 * 1000, max: 5 }), async (req, res) => {
  try {
    const name = eingabe(req.body?.name, 120);
    const email = eingabe(req.body?.email, 200);
    const message = String(req.body?.message ?? '').trim().slice(0, 5000);
    if (!name || !email || !message) {
      return res.status(400).json({ error: 'Bitte Name, E-Mail und Nachricht angeben.' });
    }
    
    // E-Mail über Resend senden
    const result = await emailService.sendEmail({
      to: 'maioscorporation@gmail.com',
      subject: 'Kontaktanfrage – Maios',
      html: `
        <h2>Neue Kontaktanfrage</h2>
        <p><strong>Von:</strong> ${escHtml(name)}</p>
        <p><strong>E-Mail:</strong> ${escHtml(email)}</p>
        <p><strong>Nachricht:</strong></p>
        <p>${escHtml(message).replace(/\n/g, '<br>')}</p>
      `,
      replyTo: email
    });
    
    if (result.success) {
      res.json({ success: true });
    } else {
      throw new Error(result.error || 'E-Mail konnte nicht gesendet werden');
    }
  } catch (error) {
    console.error('Kontakt-Fehler:', error);
    res.status(500).json({ error: 'Senden fehlgeschlagen' });
  }
});

// ── EU-Widerruf (§ 356a BGB) ─────────────────────────────────────────
// Oeffentlicher Endpunkt hinter infos/widerruf.html. Der Betrieb bekommt die
// Erklaerung, der Kunde sofort die Eingangsbestaetigung mit ihrem Inhalt, Datum
// und Uhrzeit. Kommt die Erklaerung nicht beim Betrieb an, meldet die Seite das
// und bietet den Weg per E-Mail an; ein stiller Erfolg waere ein verlorener Widerruf.
app.post('/api/widerruf', rateLimit('widerruf', { windowMs: 15 * 60 * 1000, max: 5 }), asyncSafe(async (req, res) => {
  const [name, email, orderId, note] = [['name', 120], ['email', 200], ['orderId', 200], ['note', 500]]
    .map(([feld, laenge]) => eingabe(req.body?.[feld], laenge));
  if (!name || !orderId) return res.status(400).json({ error: 'Bitte Name und Bestellnummer angeben.' });
  if (!EMAIL_RE.test(email)) return res.status(400).json({ error: 'Bitte eine gültige E-Mail-Adresse angeben.' });

  // „24. Dezember 2026 um 14:31“
  const eingegangen = new Date().toLocaleString('de-DE', { timeZone: 'Europe/Berlin', dateStyle: 'long', timeStyle: 'short' });
  const erklaerung = felder([
    ['Erklärung', 'Widerruf des Vertrags'],
    ['Bestellung', escHtml(orderId)],
    ['Artikel', note ? escHtml(note) : 'Ganze Bestellung'],
    ['Name', escHtml(name)],
    ['E-Mail', escHtml(email)],
    ['Eingegangen', `${eingegangen} Uhr`]
  ]);

  const anBetrieb = await emailService.sendEmail({
    to: 'maioscorporation@gmail.com',
    subject: `↩️ Widerruf: ${orderId}`,
    replyTo: email,
    html: `<h2>Neuer Widerruf</h2>${erklaerung}
      <p>Bitte prüfe die Bestellung und schicke bei Bedarf ein Retourenlabel. Das Geld muss spätestens 14 Tage nach
      dem Eingang zurück sein; damit warten darfst du nur, bis die Ware oder ein Versandnachweis da ist.</p>
      <p>Eine Antwort auf diese E-Mail geht an den Kunden. Die Eingangsbestätigung bekommt er von selbst.</p>`
  });
  if (!anBetrieb.success) return res.status(502).json({ error: 'Der Widerruf konnte nicht gesendet werden.' });

  // Bestaetigt nur den Eingang: Ob der Widerruf wirksam ist, prueft der Betrieb.
  const anKunde = await emailService.sendEmail({
    to: email,
    subject: `Dein Widerruf ist eingegangen (${orderId})`,
    replyTo: 'maioscorporation@gmail.com',
    html: `<h2>Dein Widerruf ist eingegangen</h2>
      <p>Hallo ${escHtml(name)},<br><br>diese E-Mail bestätigt, dass dein Widerruf bei uns angekommen ist. Das hast du uns geschickt:</p>
      ${erklaerung}
      <p>Wir melden uns mit den nächsten Schritten. Ist die Ware schon bei dir, bekommst du von uns ein kostenloses Retourenlabel.</p>
      <p>Dein Maios Shop Team</p>`
  });
  if (!anKunde.success) {
    await sendOpsAlert(`⚠️ Widerruf ${orderId}: Eingangsbestätigung ging nicht raus`,
      `<p>Der Widerruf ist angekommen, aber die Bestätigung an ${escHtml(email)} ging nicht raus (${escHtml(anKunde.error)}).
      Sie ist Pflicht: Bitte schicke dem Kunden diese Angaben von Hand.</p>${erklaerung}`);
  }

  console.log(`↩️ Widerruf eingegangen: ${orderId}`);
  res.json({ success: true, eingegangen, bestaetigt: anKunde.success });
}));

// Retoure-Anfrage Endpunkt
app.post('/api/return-request', rateLimit('return-request', { windowMs: 15 * 60 * 1000, max: 5 }), async (req, res) => {
  try {
    const { items } = req.body || {};
    const [orderId, email, reason] = [['orderId', 200], ['email', 200], ['reason', 2000]]
      .map(([feld, laenge]) => eingabe(req.body?.[feld], laenge));
    if (!orderId || !email) {
      return res.status(400).json({ error: 'Bitte Bestellnummer und E-Mail angeben.' });
    }
    
    // Validiere Bestellnummer gegen Datenbank
    let orderExists = false;
    let orderDetails = null;
    let autoApproved = false;
    let refundProcessed = false;
    
    try {
      orderDetails = await dbOperations.getOrderByOrderId(orderId);
      orderExists = !!orderDetails;
      
      // Prüfe ob E-Mail zur Bestellung passt
      if (orderExists && orderDetails.customer_email.toLowerCase() !== email.toLowerCase()) {
        return res.status(400).json({ 
          error: 'Die angegebene E-Mail-Adresse stimmt nicht mit der Bestellung überein.' 
        });
      }
      
      // 🚀 AUTOMATISCHE GENEHMIGUNG prüfen
      if (orderExists && orderDetails) {
        const orderAge = Math.floor((Date.now() - new Date(orderDetails.created_at).getTime()) / (1000 * 60 * 60 * 24));
        const autoApproveReasons = ['Produkt defekt', 'Falsche Ware erhalten', 'Beschädigt angekommen'];
        
        console.log(`🔍 Prüfe automatische Genehmigung:`);
        console.log(`   Bestellalter: ${orderAge} Tage`);
        console.log(`   Grund: ${reason}`);
        
        // Automatisch genehmigen wenn:
        // 1. Bestellung < 14 Tage alt
        // 2. Grund ist in Auto-Approve Liste
        // Nur aktiv wenn RETURNS_AUTO_APPROVE=true gesetzt ist (Standard: manuell)
        if (process.env.RETURNS_AUTO_APPROVE === 'true' && orderAge <= 14 && autoApproveReasons.includes(reason)) {
          autoApproved = true;
          console.log('✅ Retoure wird automatisch genehmigt!');
          
          // Automatischer Stripe Refund
          try {
            if (stripe && orderDetails.payment_intent_id) {
              console.log('💳 Erstelle automatischen Stripe Refund...');
              
              const refund = await stripe.refunds.create({
                payment_intent: orderDetails.payment_intent_id,
                reason: 'requested_by_customer',
                metadata: {
                  order_id: orderId,
                  return_reason: reason,
                  auto_approved: 'true'
                }
              });
              
              refundProcessed = true;
              console.log(`✅ Refund erstellt: ${refund.id}`);
              console.log(`   Betrag: €${(refund.amount / 100).toFixed(2)}`);
              
              // Update Order Status
              await dbOperations.updateOrderStatus(orderId, 'refunded');
              
              // 🚀 AUTOMATISCHE CJ-RETOURE
              try {
                console.log('📦 Erstelle automatische CJ-Retoure...');
                
                // Hole CJ Order ID aus Tracking
                const tracking = await dbOperations.getTracking(orderId);
                let cjOrderId = null;
                
                if (tracking && tracking.length > 0) {
                  cjOrderId = tracking.find(t => t.carrier === 'CJ Dropshipping')?.tracking_number;
                }
                
                if (cjOrderId && cjAPI) {
                  const cjReturnData = {
                    orderId: cjOrderId,
                    reason: reason,
                    description: `Customer return request - ${reason}`,
                    refundAmount: orderDetails.total_amount,
                    returnType: 'refund' // oder 'exchange'
                  };
                  
                  const cjReturn = await cjAPI.createReturn(cjReturnData);
                  
                  if (cjReturn && cjReturn.success) {
                    console.log(`✅ CJ-Retoure erstellt: ${cjReturn.returnId || 'ID pending'}`);
                    
                    // Speichere CJ-Retoure ID
                    await dbOperations.addTracking({
                      order_id: orderId,
                      status: 'return_requested',
                      description: 'CJ-Retoure automatisch erstellt',
                      tracking_number: cjReturn.returnId || 'pending',
                      carrier: 'CJ Dropshipping Return'
                    });
                  } else {
                    console.log('⚠️  CJ-Retoure konnte nicht erstellt werden - manuell erforderlich');
                  }
                } else {
                  console.log('⚠️  CJ Order ID nicht gefunden - CJ-Retoure manuell erforderlich');
                }
                
              } catch (cjReturnError) {
                console.error('❌ CJ-Retoure Fehler:', cjReturnError.message);
                console.log('⚠️  CJ-Retoure muss manuell erstellt werden');
              }
              
            } else {
              console.log('⚠️  Stripe Refund nicht möglich - Payment Intent fehlt');
            }
          } catch (refundError) {
            console.error('❌ Automatischer Refund fehlgeschlagen:', refundError.message);
            autoApproved = false; // Fallback zu manuell
          }
        } else {
          console.log('⚠️  Automatische Genehmigung nicht möglich:');
          if (orderAge > 14) console.log(`   - Bestellung zu alt (${orderAge} Tage)`);
          if (!autoApproveReasons.includes(reason)) console.log(`   - Grund nicht in Auto-Approve Liste`);
        }
      }
      
    } catch (dbError) {
      console.warn('⚠️ Datenbank-Validierung fehlgeschlagen:', dbError.message);
      // Fahre fort ohne Validierung (Fallback)
    }

    // Retoure in der DB ablegen, damit sie im Admin-Panel sichtbar ist und
    // dort entschieden werden kann (pending), bzw. bei Auto-Approve als approved.
    try {
      const rec = await dbOperations.createReturnRequest({
        order_id: orderId,
        customer_email: email,
        customer_name: orderDetails?.customer_name || null,
        reason: reason || null,
        items_json: items ? JSON.stringify(items).slice(0, 4000) : null,
        order_total: orderDetails?.total_amount ?? null,
        currency: orderDetails?.currency || 'EUR',
        status: autoApproved ? 'approved' : 'pending',
        refund_status: refundProcessed ? 'refunded' : 'none'
      });
      if (autoApproved) await dbOperations.updateReturnRequest(rec.id, { decided: true });
    } catch (e) {
      console.warn('⚠️ Retoure nicht in DB gespeichert:', e.message);
    }

    // Erstelle professionelle HTML-E-Mail
    const htmlContent = `
<!DOCTYPE html>
<html>
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background-color: #f5f5f5;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px 0;">
        <tr>
            <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="background-color: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
                    
                    <!-- Header -->
                    <tr>
                        <td style="text-align: center; padding: 40px 0; background: linear-gradient(135deg, ${autoApproved ? '#28a745' : '#dc3545'} 0%, ${autoApproved ? '#218838' : '#c82333'} 100%);">
                            <h1 style="margin: 0; color: #ffffff; font-size: 28px; font-weight: 700;">${autoApproved ? '✅ RETOURE AUTOMATISCH GENEHMIGT' : '🔄 RETOURE-ANFRAGE'}</h1>
                            ${autoApproved ? '<p style="margin: 10px 0 0 0; color: #ffffff; font-size: 14px;">Refund wurde automatisch verarbeitet</p>' : ''}
                        </td>
                    </tr>
                    
                    <!-- Hauptinhalt -->
                    <tr>
                        <td style="padding: 40px;">
                            ${autoApproved ? `
                            <div style="background-color: #d4edda; border-left: 4px solid #28a745; padding: 20px; margin: 0 0 30px 0; border-radius: 4px;">
                                <p style="margin: 0; color: #155724; font-size: 14px; font-weight: 600;">✅ RETOURE AUTOMATISCH GENEHMIGT & REFUND VERARBEITET</p>
                                <p style="margin: 10px 0 0 0; color: #155724; font-size: 12px;">Kunde erhält Geld automatisch zurück. CJ-Retoure muss noch geklärt werden.</p>
                            </div>
                            ` : `
                            <div style="background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 20px; margin: 0 0 30px 0; border-radius: 4px;">
                                <p style="margin: 0; color: #856404; font-size: 14px; font-weight: 600;">⚠️ NEUE RETOURE-ANFRAGE - MANUELLE PRÜFUNG ERFORDERLICH</p>
                            </div>
                            `}
                            
                            <!-- Bestellnummer -->
                            <div style="background-color: #f8f9fa; border-left: 4px solid #dc3545; padding: 20px; margin: 0 0 20px 0; border-radius: 4px;">
                                <p style="margin: 0; color: #666666; font-size: 12px; text-transform: uppercase; letter-spacing: 0.5px;">Bestellnummer</p>
                                <p style="margin: 5px 0 0 0; color: #1a1a1a; font-size: 24px; font-weight: 700;">${escHtml(orderId)}</p>
                                ${orderExists ? '<p style="margin: 10px 0 0 0; color: #28a745; font-size: 13px;">✅ Bestellung in Datenbank gefunden</p>' : '<p style="margin: 10px 0 0 0; color: #ffc107; font-size: 13px;">⚠️ Bestellung nicht in Datenbank gefunden</p>'}
                            </div>
                            
                            <!-- Kundendaten -->
                            <table width="100%" cellpadding="0" cellspacing="0" style="margin: 0 0 20px 0;">
                                <tr>
                                    <td style="padding: 15px; background-color: #f8f9fa; border-radius: 8px;">
                                        <p style="margin: 0 0 10px 0; color: #666666; font-size: 12px; text-transform: uppercase;">Kunden-E-Mail</p>
                                        <p style="margin: 0; color: #1a1a1a; font-size: 16px; font-weight: 600;">${escHtml(email)}</p>
                                        ${orderExists && orderDetails ? `<p style="margin: 10px 0 0 0; color: #666666; font-size: 14px;">Kunde: ${escHtml(orderDetails.customer_name || 'Nicht angegeben')}</p>` : ''}
                                    </td>
                                </tr>
                            </table>
                            
                            <!-- Retouren-Grund -->
                            <div style="margin: 0 0 20px 0;">
                                <h2 style="color: #1a1a1a; font-size: 18px; font-weight: 600; margin: 0 0 10px 0;">Grund der Retoure</h2>
                                <div style="background-color: #f8f9fa; border-radius: 8px; padding: 20px;">
                                    <p style="margin: 0; color: #495057; font-size: 15px; line-height: 1.6;">${escHtml(reason) || '<em style="color: #999;">Kein Grund angegeben</em>'}</p>
                                </div>
                            </div>
                            
                            ${orderExists && orderDetails ? `
                            <!-- Bestelldetails -->
                            <div style="margin: 0 0 20px 0;">
                                <h2 style="color: #1a1a1a; font-size: 18px; font-weight: 600; margin: 0 0 10px 0;">Bestelldetails</h2>
                                <div style="background-color: #f8f9fa; border-radius: 8px; padding: 20px;">
                                    <p style="margin: 0 0 8px 0; color: #666666; font-size: 14px;"><strong>Bestelldatum:</strong> ${new Date(orderDetails.created_at).toLocaleDateString('de-DE', { year: 'numeric', month: 'long', day: 'numeric' })}</p>
                                    <p style="margin: 0 0 8px 0; color: #666666; font-size: 14px;"><strong>Gesamtbetrag:</strong> €${orderDetails.total_amount.toFixed(2)}</p>
                                    <p style="margin: 0; color: #666666; font-size: 14px;"><strong>Status:</strong> ${escHtml(orderDetails.order_status || 'Unbekannt')}</p>
                                </div>
                            </div>
                            ` : ''}
                            
                            <!-- Aktionen -->
                            <div style="margin: 30px 0 0 0; padding: 20px; background: linear-gradient(135deg, #e9ecef 0%, #f8f9fa 100%); border-radius: 8px; border: 2px solid #dc3545;">
                                <p style="margin: 0 0 15px 0; color: #1a1a1a; font-size: 16px; font-weight: 600;">📋 Nächste Schritte:</p>
                                <ol style="margin: 0; padding-left: 20px; color: #495057; font-size: 14px; line-height: 1.8;">
                                    <li>Bestellung in Datenbank überprüfen</li>
                                    <li>Retourenlabel erstellen und an Kunden senden</li>
                                    <li>Retoure in System erfassen</li>
                                    <li>Nach Wareneingang: Rückerstattung veranlassen</li>
                                </ol>
                            </div>
                            
                            <p style="margin: 30px 0 0 0; color: #999999; font-size: 13px; text-align: center;">
                                Diese E-Mail wurde automatisch generiert.<br>
                                Antworte direkt auf diese E-Mail, um mit dem Kunden zu kommunizieren.
                            </p>
                        </td>
                    </tr>
                    
                    <!-- Footer -->
                    <tr>
                        <td style="background-color: #1a1a1a; padding: 20px; text-align: center;">
                            <p style="margin: 0; color: #999999; font-size: 13px;">Maios Shop - Retouren-System</p>
                        </td>
                    </tr>
                    
                </table>
            </td>
        </tr>
    </table>
</body>
</html>
    `;
    
    // E-Mail über Resend senden
    const result = await emailService.sendEmail({
      to: 'maioscorporation@gmail.com',
      subject: `🔄 Retoure-Anfrage #${orderId}${orderExists ? ' ✅' : ' ⚠️'}`,
      html: htmlContent,
      replyTo: email
    });
    
    if (result.success) {
      console.log(`✅ Retoure-Anfrage für ${orderId} gesendet (Bestellung ${orderExists ? 'gefunden' : 'nicht gefunden'})`);
      if (autoApproved) {
        console.log(`✅ Retoure automatisch genehmigt und Refund verarbeitet`);
      }
      
      res.json({ 
        success: true, 
        orderFound: orderExists,
        autoApproved: autoApproved,
        refundProcessed: refundProcessed,
        message: autoApproved 
          ? 'Retoure automatisch genehmigt! Rückerstattung wird verarbeitet.' 
          : orderExists 
            ? 'Retoure-Anfrage erfolgreich gesendet. Wir prüfen deine Anfrage.' 
            : 'Retoure-Anfrage gesendet. Bestellung wird manuell geprüft.'
      });
    } else {
      throw new Error(result.error || 'E-Mail konnte nicht gesendet werden');
    }
  } catch (error) {
    console.error('❌ Retoure-Fehler:', error);
    res.status(500).json({ error: 'Senden fehlgeschlagen' });
  }
});

// ── Retouren-Verwaltung (Admin) ──────────────────────────────────────
// Liste aller Retouren + Entscheidung (genehmigen/ablehnen). Geschuetzt durch
// app.use('/a29715347575', requireAdminAuth). PaymentIntent kommt aus der
// orders-Spalte oder (Alt-Bestellungen) aus dem notes-Feld.
function extractPaymentIntent(order) {
  if (!order) return null;
  if (order.payment_intent_id) return order.payment_intent_id;
  const m = /Stripe Payment ID:\s*(pi_[A-Za-z0-9]+)/.exec(order.notes || '');
  return m ? m[1] : null;
}

// Admin-Audit-Log auslesen (letzte 100 Aktionen).
app.get('/a29715347575/api/audit-log', async (req, res) => {
  try {
    const rows = await dbOperations.getAdminAuditLog(100);
    res.json({ ok: true, entries: rows });
  } catch (error) {
    console.error('❌ Audit-Log Fehler:', error.message);
    res.status(500).json({ ok: false, error: 'Audit-Log konnte nicht geladen werden.' });
  }
});

app.get('/a29715347575/api/returns', async (req, res) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : 'all';
    const [rows, counts] = await Promise.all([
      dbOperations.getReturnRequests(status, 200),
      dbOperations.getReturnCounts()
    ]);
    res.json({ ok: true, counts, returns: rows });
  } catch (error) {
    console.error('❌ Retouren-Liste Fehler:', error.message);
    res.status(500).json({ ok: false, error: 'Retouren konnten nicht geladen werden.' });
  }
});

app.post('/a29715347575/api/returns/:id/approve', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const ret = await dbOperations.getReturnRequestById(id);
    if (!ret) return res.status(404).json({ ok: false, error: 'Retoure nicht gefunden.' });
    if (ret.status !== 'pending') return res.status(409).json({ ok: false, error: `Retoure ist bereits „${ret.status}".` });

    const order = await dbOperations.getOrderByOrderId(ret.order_id).catch(() => null);
    const pi = extractPaymentIntent(order);
    let refundStatus = 'manual';
    let refundId = null;

    if (stripe && pi) {
      try {
        const refund = await stripe.refunds.create({
          payment_intent: pi,
          reason: 'requested_by_customer',
          metadata: { order_id: ret.order_id, return_id: String(id), source: 'admin_panel' }
        });
        refundStatus = 'refunded';
        refundId = refund.id;
        await dbOperations.updateOrderStatus(ret.order_id, 'refunded').catch(() => {});
      } catch (e) {
        if (/already been refunded|already_refunded|charge_already_refunded/i.test(e.message)) {
          refundStatus = 'refunded';
        } else {
          console.error('❌ Stripe-Refund fehlgeschlagen:', e.message);
          return res.status(502).json({ ok: false, error: 'Stripe-Rückerstattung fehlgeschlagen: ' + e.message });
        }
      }
    }

    await dbOperations.updateReturnRequest(id, {
      status: 'approved', refund_status: refundStatus, refund_id: refundId, decided: true
    });

    try {
      await emailService.sendReturnDecision({
        to: ret.customer_email, orderId: ret.order_id, approved: true,
        refunded: refundStatus === 'refunded', total: ret.order_total, currency: ret.currency
      });
    } catch (e) { console.warn('⚠️ Kunden-Mail (genehmigt) nicht gesendet:', e.message); }

    await logAdminAction(req, 'return_approved', `Retoure #${id} (${ret.order_id}) genehmigt — Refund: ${refundStatus}`);

    res.json({ ok: true, status: 'approved', refund_status: refundStatus, refund_id: refundId });
  } catch (error) {
    console.error('❌ Retoure-Genehmigung Fehler:', error.message);
    res.status(500).json({ ok: false, error: 'Fehler beim Genehmigen.' });
  }
});

app.post('/a29715347575/api/returns/:id/reject', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const ret = await dbOperations.getReturnRequestById(id);
    if (!ret) return res.status(404).json({ ok: false, error: 'Retoure nicht gefunden.' });
    if (ret.status !== 'pending') return res.status(409).json({ ok: false, error: `Retoure ist bereits „${ret.status}".` });

    const note = typeof (req.body && req.body.note) === 'string' ? req.body.note.slice(0, 500) : null;
    await dbOperations.updateReturnRequest(id, { status: 'rejected', admin_note: note, decided: true });

    try {
      await emailService.sendReturnDecision({
        to: ret.customer_email, orderId: ret.order_id, approved: false, note
      });
    } catch (e) { console.warn('⚠️ Kunden-Mail (abgelehnt) nicht gesendet:', e.message); }

    await logAdminAction(req, 'return_rejected', `Retoure #${id} (${ret.order_id}) abgelehnt${note ? ` — Grund: ${note}` : ''}`);

    res.json({ ok: true, status: 'rejected' });
  } catch (error) {
    console.error('❌ Retoure-Ablehnung Fehler:', error.message);
    res.status(500).json({ ok: false, error: 'Fehler beim Ablehnen.' });
  }
});

// ==========================================
// CJ DROPSHIPPING API ROUTES
// ==========================================

// Get CJ Product List
app.get('/api/cj/products', async (req, res) => {
  try {
    const params = req.query;
    const products = await cjAPI.getProductList(params);
    res.json(products);
  } catch (error) {
    console.error('CJ Products Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Search CJ Products
app.post('/api/cj/products/search', async (req, res) => {
  try {
    const searchParams = req.body;
    const products = await cjAPI.queryProducts(searchParams);
    res.json(products);
  } catch (error) {
    console.error('CJ Product Search Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Get Product Categories
app.get('/api/cj/categories', async (req, res) => {
  try {
    const categories = await cjAPI.getProductCategory();
    res.json(categories);
  } catch (error) {
    console.error('CJ Categories Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Get Product Details by VID
app.get('/api/cj/product/:vid', async (req, res) => {
  try {
    const { vid } = req.params;
    const product = await cjAPI.queryProductByVid(vid);
    res.json(product);
  } catch (error) {
    console.error('CJ Product Details Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Get Product Stock
app.get('/api/cj/product/:vid/stock', async (req, res) => {
  try {
    const { vid } = req.params;
    const stock = await cjAPI.getProductStockByVid(vid);
    res.json(stock);
  } catch (error) {
    console.error('CJ Product Stock Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Funktion zur automatischen Auswahl der Versandmethode
function getShippingMethod(country) {
  // Europa - Standard Versand mit Tracking
  const europeanCountries = ['DE', 'AT', 'CH', 'FR', 'IT', 'ES', 'NL', 'BE', 'GB', 'PL', 'SE', 'DK', 'NO', 'FI'];
  
  if (europeanCountries.includes(country)) {
    return "CJ Packet Registered"; // Mit Tracking für Europa (7-13 Tage)
  }
  
  // USA
  if (country === 'US') {
    return "CJ Packet Ordinary"; // Standard für USA (10-20 Tage)
  }
  
  // Rest der Welt
  return "CJ Packet Ordinary"; // Standard weltweit
}

// Create CJ Order mit automatischer Versandmethoden-Auswahl
app.post('/api/cj/orders/create', async (req, res) => {
  try {
    const orderData = {
      ...req.body,
      // Automatische Versandmethoden-Auswahl basierend auf Zielland
      logisticName: getShippingMethod(req.body.shippingAddress?.country || 'DE'),
      // Versand aus China Warehouse (günstiger und schneller)
      fromCountryCode: "CN"
    };
    
    console.log(`📦 Bestellung erstellt mit Versandmethode: ${orderData.logisticName} nach ${orderData.shippingAddress?.country || 'DE'}`);
    console.log(`🏭 Warehouse: ${orderData.fromCountryCode}`);
    console.log(`📋 Komplette Order-Daten:`, JSON.stringify(orderData, null, 2));
    
    const order = await cjAPI.createOrderV2(orderData);
    res.json(order);
  } catch (error) {
    console.error('CJ Create Order Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Get CJ Orders
app.get('/api/cj/orders', async (req, res) => {
  try {
    const params = req.query;
    const orders = await cjAPI.getShoppingOrderList(params);
    res.json(orders);
  } catch (error) {
    console.error('CJ Orders Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Confirm CJ Order
app.post('/api/cj/orders/:orderId/confirm', async (req, res) => {
  try {
    const { orderId } = req.params;
    const result = await cjAPI.confirmOrder(orderId);
    res.json(result);
  } catch (error) {
    console.error('CJ Confirm Order Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Get Order Details
app.get('/api/cj/orders/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await cjAPI.getOrderDetail(orderId);
    res.json(order);
  } catch (error) {
    console.error('CJ Order Details Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Calculate Shipping Cost
app.post('/api/cj/shipping/calculate', async (req, res) => {
  try {
    const shippingData = req.body;
    const cost = await cjAPI.freightCalculate(shippingData);
    res.json(cost);
  } catch (error) {
    console.error('CJ Shipping Calculate Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Track Package
app.get('/api/cj/track/:trackingNumber', async (req, res) => {
  try {
    const { trackingNumber } = req.params;
    const tracking = await cjAPI.getTrackInfo(trackingNumber);
    res.json(tracking);
  } catch (error) {
    console.error('CJ Tracking Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Get Account Balance
app.get('/api/cj/balance', async (req, res) => {
  try {
    const balance = await cjAPI.getBalance();
    res.json(balance);
  } catch (error) {
    console.error('CJ Balance Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Product Sourcing
app.post('/api/cj/sourcing/create', async (req, res) => {
  try {
    const sourcingData = req.body;
    const result = await cjAPI.createProductSourcing(sourcingData);
    res.json(result);
  } catch (error) {
    console.error('CJ Product Sourcing Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Get Disputes
app.get('/api/cj/disputes', async (req, res) => {
  try {
    const params = req.query;
    const disputes = await cjAPI.getDisputeList(params);
    res.json(disputes);
  } catch (error) {
    console.error('CJ Disputes Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Create Dispute
app.post('/api/cj/disputes/create', async (req, res) => {
  try {
    const disputeData = req.body;
    const dispute = await cjAPI.createDispute(disputeData);
    res.json(dispute);
  } catch (error) {
    console.error('CJ Create Dispute Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Test CJ API Connection
// Verbindungstest MIT Begruendung. Vorher kam bei jedem Problem nur
// "CJ API unavailable" — ohne Statuscode und ohne CJs Meldung liess sich nicht
// unterscheiden, ob das Token abgelaufen ist, das Konto gesperrt oder welche
// Zugangsdaten ueberhaupt verwendet wurden.
app.get('/api/cj/test', async (req, res) => {
  try {
    const result = await cjAPI.testConnection();
    const fehler = cjAPI.lastError || null;
    // Welche Zugangsvariablen kommen im Betrieb ueberhaupt an? Ohne diese
    // Angabe war nicht feststellbar, ob eine im Dashboard geloeschte Variable
    // wirklich weg ist. Bewusst NUR Vorhandensein und Laenge — nie der Wert.
    const zustand = (name) => {
      const v = process.env[name];
      if (v === undefined) return 'nicht vorhanden';
      if (v === '') return 'vorhanden, aber leer';
      return `gesetzt (${v.length} Zeichen)`;
    };
    res.json({
      ok: !fehler,
      ergebnis: result,
      konfiguration: {
        CJ_API_KEY: zustand('CJ_API_KEY'),
        CJ_ACCESS_TOKEN: zustand('CJ_ACCESS_TOKEN'),
        CJ_EMAIL: zustand('CJ_EMAIL'),
        CJ_PASSWORD: zustand('CJ_PASSWORD'),
        tokenSelbstGeholt: cjAPI.runtimeToken ? 'ja' : 'nein'
      },
      // Nur Metadaten — niemals der Schluessel selbst.
      diagnose: fehler ? {
        httpStatus: fehler.status,
        cjMeldung: fehler.message,
        verwendeteZugangsdaten: fehler.verwendet,
        hinweis: fehler.verwendet === 'CJ_ACCESS_TOKEN'
          ? 'CJ_ACCESS_TOKEN hat Vorrang vor CJ_API_KEY. Ist er abgelaufen, muss er in Render geleert werden, damit der API-Key greift.'
          : undefined,
        zeitpunkt: fehler.at
      } : undefined
    });
  } catch (error) {
    console.error('CJ API Test Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Lesender Einblick in einen beliebigen CJ-Endpunkt — zur Fehlersuche.
// Ohne das musste fuer jede Frage an CJ eine Code-Aenderung deployt werden.
// Bewusst eng gefasst: nur GET, nur Pfade unterhalb /api2.0/v1/, keine
// Authentifizierungs-Endpunkte (dort stehen Zugangsdaten im Spiel), und
// ohnehin nur hinter der Admin-Anmeldung erreichbar.
app.get('/a29715347575/api/cj-raw', asyncSafe(async (req, res) => {
  const pfad = typeof req.query.pfad === 'string' ? req.query.pfad : '';
  if (!pfad.startsWith('/api2.0/v1/') || pfad.includes('..') || pfad.includes('/authentication/')) {
    return res.status(400).json({
      ok: false,
      error: 'Nur lesende Pfade unterhalb /api2.0/v1/ (ohne /authentication/)',
      beispiel: '/a29715347575/api/cj-raw?pfad=/api2.0/v1/product/variant/query%3FproductId%3D123'
    });
  }
  const antwort = await cjAPI.makeRequest(pfad, 'GET');
  res.json({ ok: true, pfad, antwort, fehler: cjAPI.lastError || null });
}));

// Get Available CJ API Methods
app.get('/api/cj/methods', (req, res) => {
  try {
    const methods = cjAPI.getAvailableMethods();
    res.json(methods);
  } catch (error) {
    console.error('CJ Methods Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// ==========================================
// KASSENBON SYSTEM API ROUTES
// ==========================================

// Neue Bestellung mit Kassenbon erstellen — nur zu einer BEZAHLTEN Stripe-Sitzung.
//
// Der Browser schickt nach der Rueckleitung von Stripe nur die Sitzungs-ID
// (success_url ?session_id=…, checkout-receipt.js). Positionen, Betraege,
// Zahlstatus und E-Mail kommen aus der bei Stripe nachgeladenen Sitzung, nie
// aus der Anfrage.
// Stand 10.12.2026 bindet success.html checkout-receipt.js noch nicht ein.
//
// shortcut: die Sperre gegen gleichzeitige Doppelaufrufe gilt nur im Prozess; reicht fuer die eine Render-Instanz, bei mehreren Instanzen eindeutigen Index auf orders.payment_intent_id.
const belegeInArbeit = new Set();

app.post('/api/receipt/create', rateLimit('receipt-create', { windowMs: 15 * 60 * 1000, max: 10 }), async (req, res) => {
  if (!stripe) {
    return res.status(503).json({ error: 'Zahlungssystem nicht konfiguriert' });
  }
  const sessionId = req.body && req.body.sessionId;
  if (typeof sessionId !== 'string' || !/^cs_(test|live)_[A-Za-z0-9]{10,250}$/.test(sessionId)) {
    return res.status(400).json({ error: 'Checkout-Sitzung fehlt oder ist ungueltig' });
  }

  let session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch (e) {
    if (e && e.statusCode === 404) {
      return res.status(404).json({ error: 'Checkout-Sitzung nicht gefunden' });
    }
    console.error('❌ Stripe-Sitzung fuer den Beleg nicht abrufbar:', e.message);
    return res.status(502).json({ error: 'Zahlung konnte gerade nicht geprueft werden' });
  }
  // Vor der Rechnungsnummer pruefen, damit fuer eine unbezahlte Sitzung keine verbraucht wird.
  if (session.payment_status !== 'paid') {
    console.warn(`⚠️ Beleg abgelehnt: Sitzung ${session.id} ist nicht bezahlt (${session.payment_status}).`);
    return res.status(402).json({ error: 'Checkout-Sitzung ist nicht bezahlt' });
  }
  if (belegeInArbeit.has(session.id)) {
    return res.status(409).json({ error: 'Bestellung wird bereits verarbeitet' });
  }
  belegeInArbeit.add(session.id);

  let orderData = null;
  try {
    // Eigene Abfrage: ueber expand liefert Stripe nur die ersten 10 Positionen.
    const positionen = await stripe.checkout.sessions.listLineItems(session.id, { limit: 100, expand: ['data.price.product'] });
    if (positionen.has_more) throw new Error(`Sitzung ${session.id} hat mehr als 100 Positionen`);
    const kunde = session.customer_details || {};
    orderData = {
      customer_email: kunde.email,
      customer_name: kunde.name,
      customer_phone: kunde.phone || null,
      shipping_address: JSON.stringify(lieferadresseAusSession(session)),
      shipping_name: lieferNameAusSession(session),
      billing_address: JSON.stringify(kunde.address || {}),
      payment_method: 'card',
      payment_status: 'paid',
      subtotal: session.amount_subtotal / 100, // Stripe rechnet in Cent
      shipping_cost: (session.total_details?.amount_shipping || 0) / 100,
      tax_amount: enthalteneMwst(session.amount_total / 100),
      total_amount: session.amount_total / 100,
      currency: session.currency.toUpperCase(),
      notes: `Stripe-Sitzung: ${session.id}`,
      payment_intent_id: session.payment_intent,
      device: session.metadata?.device || null,
      utm_campaign: session.metadata?.utm_campaign || null,
      // Produkt-ID, SKU und Farbe haengen am Stripe-Produkt (cjMetadaten in der Kasse).
      items: positionen.data.map((item) => {
        const m = (item.price && typeof item.price.product === 'object' && item.price.product.metadata) || {};
        return {
          product_id: m.product_id ? Number(m.product_id) : null,
          product_name: item.description,
          product_sku: m.sku || null,
          product_image: null,
          color: m.farbe || null,
          quantity: item.quantity,
          unit_price: item.price.unit_amount / 100,
          total_price: item.amount_subtotal / 100
        };
      }),
      created_at: new Date().toISOString()
    };

    // Jede Sitzung wird nur einmal zur Bestellung (neu geladene Erfolgsseite,
    // zweiter Aufruf). Die Antwort nennt bewusst keine Bestellnummer.
    const bekannt = await dbOperations.getPaymentIntentIdsSince(
      new Date(session.created * 1000 - 24 * 60 * 60 * 1000).toISOString()
    );
    if (bekannt.has(session.payment_intent)) {
      return res.json({ success: true, bereitsAngelegt: true, message: 'Bestellung ist bereits aufgenommen' });
    }

    // Generiere eindeutige IDs
    const orderId = generateOrderId();
    const receiptNumber = await nextReceiptNumber();
    const receiptId = uuidv4();
    orderData.order_id = orderId;
    orderData.receipt_number = receiptNumber;

    // Speichere Bestellung in Datenbank
    await dbOperations.createOrder(orderData);
    await dbOperations.addOrderItems(orderId, orderData.items);

    // Warenkorb-Abbrecher: nach erfolgreichem Kauf keine Erinnerung mehr (best effort).
    try {
      await dbOperations.markAbandonedCartConverted(orderData.customer_email);
    } catch (e) {
      console.warn('⚠️ Abbrecher-Status nach Kauf nicht aktualisiert:', e.message);
    }

    // Generiere PDF-Kassenbon
    const pdfResult = await receiptGenerator.generateReceipt(orderData);
    
    // Speichere Kassenbon-Info in Datenbank
    await dbOperations.saveReceipt({
      receipt_id: receiptId,
      order_id: orderId,
      receipt_number: receiptNumber,
      pdf_path: pdfResult.filePath
    });
    
    // Generiere HTML-Version für E-Mail
    const receiptHTML = receiptGenerator.generateHTMLReceipt(orderData);
    
    // Sende E-Mails mit EmailJS
    try {
      // Kunde
      await emailService.sendOrderConfirmation(orderData);
      await dbOperations.updateEmailStatus(receiptId, 'customer');
      
      // Admin
      await emailService.sendAdminNotification(orderData);
      await dbOperations.updateEmailStatus(receiptId, 'admin');

      // Revisionssichere Archiv-Kopie (GoBD: 8 Jahre). Renders Dateisystem ist
      // fluechtig -> Beleg-PDF zusaetzlich an die Archiv-Adresse mailen.
      await emailService.sendReceiptArchive(orderData, pdfResult.filePath, receiptHTML);
    } catch (emailError) {
      console.error('E-Mail-Versand Fehler:', emailError);
      // Fahre fort auch wenn E-Mail fehlschlägt
    }
    
    res.json({
      success: true,
      orderId: orderId,
      receiptNumber: receiptNumber,
      receiptUrl: pdfResult.relativePath,
      trackingUrl: `/tracking.html?order=${encodeURIComponent(orderId)}`,
      totalAmount: orderData.total_amount,
      message: 'Bestellung erfolgreich erstellt und Kassenbon generiert'
    });

  } catch (error) {
    console.error('Kassenbon-Erstellung Fehler:', error);

    // An dieser Stelle ist bereits BEZAHLT worden — Stripe fuehrt die Sitzung
    // oben als bezahlt. Die Bestelldaten duerfen deshalb nicht verlorengehen,
    // nur weil die Datenbank gerade nicht kann. Die Anfrage selbst traegt nur
    // die Sitzungs-ID; vollstaendig sind die aus der Sitzung gebauten Daten.
    const rettung = await retteBezahlteBestellung({ sessionId, bestellung: orderData }, error);

    // 500 bleibt bewusst stehen: Es IST ein Serverfehler, und der
    // Fehlerzaehler oben soll ihn sehen und Alarm schlagen.
    //
    // Der Text daneben ist aber neu und wichtiger, als er aussieht. Vorher
    // stand hier nur "Fehler bei der Kassenbon-Erstellung", und der Kunde las
    // auf der Erfolgsseite "Fehler beim Erstellen des Kassenbons" — nach einer
    // erfolgreichen Zahlung. Wer das liest, kauft im Zweifel ein zweites Mal.
    res.status(500).json({
      error: 'Fehler bei der Kassenbon-Erstellung',
      zahlungSicher: true,
      gerettet: rettung.perMail,
      kundenhinweis: 'Deine Zahlung ist eingegangen und die Bestellung ist gesichert. '
        + 'Nur die Beleg-Erstellung hat gerade nicht geklappt. '
        + 'Wir melden uns per E-Mail — bitte NICHT noch einmal bestellen.'
    });
  } finally {
    belegeInArbeit.delete(session.id);
  }
});

// Bestellung abrufen
app.get('/api/receipt/order/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const order = await dbOperations.getOrder(orderId);
    
    if (!order) {
      return res.status(404).json({ error: 'Bestellung nicht gefunden' });
    }
    
    res.json(order);
  } catch (error) {
    console.error('Bestellabruf Fehler:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Alle Bestellungen abrufen (Admin)
app.get('/api/receipt/orders', async (req, res) => {
  try {
    const { limit = 50, offset = 0 } = req.query;
    const orders = await dbOperations.getAllOrders(parseInt(limit), parseInt(offset));
    res.json(orders);
  } catch (error) {
    console.error('Bestellungen abrufen Fehler:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Bestellstatus aktualisieren
app.put('/api/receipt/order/:orderId/status', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status } = req.body;
    
    const result = await dbOperations.updateOrderStatus(orderId, status);
    
    if (result.changes === 0) {
      return res.status(404).json({ error: 'Bestellung nicht gefunden' });
    }
    
    // Tracking hinzufügen
    await dbOperations.addTracking({
      order_id: orderId,
      status: status,
      description: `Status geändert zu: ${status}`,
      tracking_number: null,
      carrier: null
    });

    await logAdminAction(req, 'order_status_changed', `Bestellung ${orderId} → Status „${status}"`);

    res.json({ success: true, message: 'Status aktualisiert' });
  } catch (error) {
    console.error('Status-Update Fehler:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Tracking-Info hinzufügen (Admin). Legt einen Sendungs-Eintrag an, setzt den
// Bestellstatus (Default 'shipped') und benachrichtigt den Kunden per E-Mail
// (Tracking-Nr + Link zur Bestellstatus-Seite). notifyCustomer:false unterdrueckt die Mail.
app.post('/api/receipt/order/:orderId/tracking', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { trackingNumber, carrier, status, description, notifyCustomer } = req.body || {};
    const newStatus = status || 'shipped';

    await dbOperations.addTracking({
      order_id: orderId,
      status: newStatus,
      description: description || 'Sendung wurde verschickt',
      tracking_number: trackingNumber || null,
      carrier: carrier || null
    });

    // Bestellstatus mitziehen + Kundendaten holen (best effort).
    let order = null;
    try {
      await dbOperations.updateOrderStatus(orderId, newStatus);
      order = await dbOperations.getOrder(orderId);
    } catch (e) {
      console.warn('⚠️ Status/Order beim Tracking nicht aktualisierbar:', e.message);
    }

    // Kunden benachrichtigen (best effort, unterdrueckbar).
    let emailed = false;
    if (notifyCustomer !== false && order && order.customer_email) {
      const base = (process.env.SITE_URL || 'https://maiosshop.com').replace(/\/+$/, '');
      const mail = await emailService.sendShippingConfirmation({
        to: order.customer_email,
        customerName: order.customer_name,
        orderId,
        trackingNumber,
        carrier,
        trackingUrl: `${base}/tracking.html?order=${encodeURIComponent(orderId)}`
      }).catch((e) => ({ success: false, error: e.message }));
      emailed = !!(mail && mail.success);
    }

    await logAdminAction(req, 'order_shipped', `Bestellung ${orderId} als versendet markiert${trackingNumber ? ` — ${carrier || ''} ${trackingNumber}`.trim() : ''}`);

    res.json({ success: true, message: 'Tracking hinzugefügt', emailed });
  } catch (error) {
    console.error('Tracking-Update Fehler:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Bestellungen nach E-Mail suchen (nur Admin — s. /api/receipt-Auth oben)
app.get('/api/receipt/orders/email/:email', async (req, res) => {
  try {
    const { email } = req.params;
    const orders = await dbOperations.getOrdersByEmail(email);
    res.json(orders);
  } catch (error) {
    console.error('E-Mail-Suche Fehler:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// ── Kundenseitige Bestellstatus-Abfrage (oeffentlich, aber verifiziert) ──────
// Braucht Bestellnummer UND passende E-Mail. Gibt nur einen minimalen, sicheren
// Ausschnitt zurueck (Status, Datum, Betrag, Artikelnamen, Sendungsverlauf) —
// KEINE Adresse/Telefon. Bei fehlender Uebereinstimmung generische 404 (kein Leak).
app.post('/api/order-status', async (req, res) => {
  try {
    const orderId = String((req.body && req.body.orderId) || '').trim().slice(0, 80);
    const email = String((req.body && req.body.email) || '').trim().toLowerCase().slice(0, 254);
    if (!orderId || !email) {
      return res.status(400).json({ ok: false, error: 'Bitte Bestellnummer und E-Mail-Adresse angeben.' });
    }
    const order = await dbOperations.getOrder(orderId);
    if (!order || String(order.customer_email || '').toLowerCase() !== email) {
      return res.status(404).json({ ok: false, error: 'Keine Bestellung zu dieser Kombination gefunden.' });
    }
    const tracking = await dbOperations.getTracking(orderId).catch(() => []);
    res.json({
      ok: true,
      order: {
        order_id: order.order_id,
        status: order.order_status,
        created_at: order.created_at,
        total_amount: order.total_amount,
        currency: order.currency,
        items: (order.items || []).map((i) => ({ name: i.product_name, quantity: i.quantity }))
      },
      tracking: (tracking || []).map((t) => ({
        status: t.status, description: t.description,
        tracking_number: t.tracking_number, carrier: t.carrier, created_at: t.created_at
      }))
    });
  } catch (error) {
    console.error('⚠️ Bestellstatus-Fehler:', error.message);
    res.status(500).json({ ok: false, error: 'Status konnte gerade nicht geladen werden.' });
  }
});

// Statistiken abrufen
app.get('/api/receipt/statistics', async (req, res) => {
  try {
    const stats = await dbOperations.getStatistics();
    res.json(stats);
  } catch (error) {
    console.error('Statistik-Fehler:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// ── Aufrufe / Besucher-Tracking ──────────────────────────────────────
// Oeffentlicher Endpunkt: Client meldet Seitenaufruf. Keine rohe IP wird
// gespeichert — Land kommt clientseitig (geolocation-tracker.js), Pfad/Referrer
// werden auf sinnvolle Laengen gekuerzt.
app.post('/api/track/view', async (req, res) => {
  try {
    const body = req.body || {};
    const { path: viewPath, referrer, country, session_id } = body;
    if (!viewPath || typeof viewPath !== 'string') {
      return res.status(400).json({ error: 'path erforderlich' });
    }
    // Admin-Bereich nicht mitzaehlen
    if (viewPath.includes('a29715347575')) {
      return res.json({ success: true, skipped: true });
    }
    const trim = (v, n) => (typeof v === 'string' ? v.slice(0, n) : null);
    // Nur die vom Client gemeldete Einwilligung 'all' erlaubt erweiterte Felder.
    const level = body.consent_level === 'all' ? 'all' : 'essential';
    const isAll = level === 'all';
    await dbOperations.addPageView({
      path: trim(viewPath, 512),
      referrer: trim(referrer, 512),
      country: trim(country, 64),
      user_agent: trim(req.headers['user-agent'], 256),
      session_id: trim(session_id, 64),
      consent_level: level,
      // Zusatzdaten nur bei voller Einwilligung speichern:
      device: isAll ? trim(body.device, 32) : null,
      browser: isAll ? trim(body.browser, 32) : null,
      os: isAll ? trim(body.os, 32) : null,
      is_entry: isAll ? body.is_entry === true : false,
      is_returning: isAll ? body.is_returning === true : false,
      client_view_id: isAll ? trim(body.client_view_id, 64) : null
    });
    res.json({ success: true });
  } catch (error) {
    console.error('⚠️ Tracking-Fehler:', error.message);
    // Tracking darf das Frontend nie stoeren — immer 200 zurueck
    res.json({ success: false });
  }
});

// Oeffentlich: Verweildauer zu einem zuvor gesendeten View nachtragen.
app.post('/api/track/duration', async (req, res) => {
  try {
    const { client_view_id, seconds } = req.body || {};
    const id = typeof client_view_id === 'string' ? client_view_id.slice(0, 64) : null;
    const secs = parseInt(seconds, 10);
    if (!id || !Number.isFinite(secs) || secs < 1 || secs > 7200) {
      return res.json({ success: false });
    }
    await dbOperations.updateViewDuration(id, secs);
    res.json({ success: true });
  } catch (error) {
    console.error('⚠️ Verweildauer-Tracking-Fehler:', error.message);
    res.json({ success: false });
  }
});

// Oeffentlich: Banner-Entscheidung protokollieren (fuer die DSGVO-Auswertung).
app.post('/api/track/consent', async (req, res) => {
  try {
    const { level, session_id, path: p } = req.body || {};
    if (level !== 'all' && level !== 'essential') {
      return res.json({ success: false });
    }
    const trim = (v, n) => (typeof v === 'string' ? v.slice(0, n) : null);
    await dbOperations.addConsentEvent({
      level,
      session_id: trim(session_id, 64),
      path: trim(p, 512),
      user_agent: trim(req.headers['user-agent'], 256)
    });
    res.json({ success: true });
  } catch (error) {
    console.error('⚠️ Consent-Tracking-Fehler:', error.message);
    res.json({ success: false });
  }
});

// Oeffentlich: anonyme Suchanfrage protokollieren (Marktforschung). Nur Begriff +
// Trefferzahl, keine PII. Client sendet nur bei vorhandener Einwilligung.
app.post('/api/track/search', async (req, res) => {
  try {
    const body = req.body || {};
    const term = typeof body.term === 'string' ? body.term.trim().slice(0, 120) : '';
    if (!term) return res.json({ success: false });
    const level = body.consent_level === 'all' ? 'all' : 'essential';
    const count = parseInt(body.results_count, 10);
    await dbOperations.addSearchEvent({
      term,
      results_count: Number.isFinite(count) ? count : null,
      consent_level: level,
      session_id: typeof body.session_id === 'string' ? body.session_id.slice(0, 64) : null
    });
    res.json({ success: true });
  } catch (error) {
    console.error('⚠️ Such-Tracking-Fehler:', error.message);
    res.json({ success: false });
  }
});

// ── Produktbewertungen (oeffentlich) ─────────────────────────────────
// GET: Sterne-Aggregat + Liste fuer ein Produkt. POST: neue Bewertung anlegen.
// Faellt ohne DB auf eine leere, gueltige Antwort zurueck -> Widget bleibt nutzbar.
app.get('/api/reviews/:productId', async (req, res) => {
  try {
    const pid = String(req.params.productId).replace(/[^0-9]/g, '').slice(0, 12);
    if (!pid) return res.json({ ok: true, average: 0, count: 0, reviews: [] });
    const [reviews, stats] = await Promise.all([
      dbOperations.getReviewsByProduct(pid),
      dbOperations.getReviewStats(pid)
    ]);
    res.json({
      ok: true,
      average: Math.round((stats.average || 0) * 10) / 10,
      count: stats.count || 0,
      reviews
    });
  } catch (error) {
    console.error('⚠️ Bewertungen laden fehlgeschlagen:', error.message);
    res.json({ ok: true, average: 0, count: 0, reviews: [] });
  }
});

app.post('/api/reviews', rateLimit('reviews', { windowMs: 15 * 60 * 1000, max: 8 }), async (req, res) => {
  try {
    const { productId, name, rating, title, body, website } = req.body || {};
    // Honeypot: Bots fuellen versteckte Felder aus -> als Erfolg quittieren, nichts speichern.
    if (website) return res.status(200).json({ ok: true });

    const pid = String(productId || '').replace(/[^0-9]/g, '').slice(0, 12);
    const author = String(name || '').trim().slice(0, 60);
    const text = String(body || '').trim().slice(0, 2000);
    const r = Number(rating);
    if (!pid || !author || text.length < 3 || !(r >= 1 && r <= 5)) {
      return res.status(400).json({ ok: false, error: 'Name, Bewertung (1–5 Sterne) und ein Text sind erforderlich.' });
    }

    const ip = besucherIp(req);
    try {
      if (await dbOperations.countRecentReviewsByIp(ip, 10) >= 3) {
        return res.status(429).json({ ok: false, error: 'Zu viele Bewertungen in kurzer Zeit. Bitte später erneut.' });
      }
    } catch (_) { /* ohne DB kein Rate-Limit */ }

    const saved = await dbOperations.createReview({
      product_id: pid,
      author_name: author,
      rating: Math.round(r),
      title: String(title || '').trim().slice(0, 120) || null,
      body: text,
      ip
    });
    res.status(201).json({ ok: true, id: saved.id, created_at: saved.created_at });
  } catch (error) {
    console.error('❌ Bewertung speichern fehlgeschlagen:', error.message);
    res.status(503).json({ ok: false, error: 'Bewertung konnte nicht gespeichert werden.' });
  }
});

// ── Newsletter (Double-Opt-In) ───────────────────────────────────────
// Oeffentliche Basis-URL fuer Mail-Links (Render setzt x-forwarded-proto).
function publicBaseUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/+$/, '');
  const proto = (req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  return `${proto}://${req.get('host')}`;
}
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// Oeffentlich: Newsletter-Anmeldung. Speichert 'pending' + schickt Bestaetigungsmail
// (Double-Opt-In). Erst nach Klick auf den Link gilt die Einwilligung (DSGVO/UWG §7).
app.post('/api/newsletter/subscribe', rateLimit('newsletter', { windowMs: 15 * 60 * 1000, max: 5 }), async (req, res) => {
  try {
    const body = req.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : '';
    if (!email || !EMAIL_RE.test(email)) {
      return res.status(400).json({ success: false, error: 'Bitte eine gültige E-Mail-Adresse angeben.' });
    }
    const sub = await dbOperations.upsertNewsletterSubscriber({
      email,
      confirm_token: crypto.randomUUID(),
      unsubscribe_token: crypto.randomUUID(),
      source: typeof body.source === 'string' ? body.source.slice(0, 64) : 'popup',
      consent_ip: besucherIp(req),
      user_agent: (req.headers['user-agent'] || '').slice(0, 256)
    });
    if (sub.status === 'confirmed') {
      // Schon bestaetigt -> keine neue Mail, aber dem Nutzer Erfolg melden.
      return res.json({ success: true, alreadyConfirmed: true, message: 'Du bist bereits angemeldet. Danke!' });
    }
    const confirmUrl = `${publicBaseUrl(req)}/api/newsletter/confirm?token=${encodeURIComponent(sub.confirm_token)}`;
    const mail = await emailService.sendNewsletterConfirmation(email, confirmUrl);
    if (!mail || !mail.success) {
      // Adresse ist als 'pending' gespeichert, aber die Bestaetigungsmail ging nicht raus
      // (z.B. Resend falsch konfiguriert). Ehrliche Rueckmeldung statt falschem Erfolg.
      console.error('⚠️ Newsletter-Bestätigungsmail nicht gesendet:', mail && mail.error);
      return res.status(502).json({ success: false, error: 'Bestätigungsmail konnte gerade nicht gesendet werden. Bitte versuche es später erneut.' });
    }
    res.json({ success: true, message: 'Fast geschafft! Bitte bestätige den Link in deiner E-Mail.' });
  } catch (error) {
    console.error('⚠️ Newsletter-Anmeldung-Fehler:', error.message);
    res.status(500).json({ success: false, error: 'Anmeldung fehlgeschlagen, bitte später erneut versuchen.' });
  }
});

// Kleine, gebrandete Status-Seite fuer Bestaetigung/Abmeldung (kein User-Input im HTML).
function newsletterStatusPage(title, message) {
  return `<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0"><title>${title} · Maios</title>
<style>body{margin:0;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#0d0d0d;color:#fff;
display:flex;min-height:100vh;align-items:center;justify-content:center;text-align:center}
.card{background:#1a1a1a;border:1px solid #2a2a2a;border-radius:16px;padding:40px 36px;max-width:440px;margin:16px}
h1{font-size:22px;margin:0 0 12px}p{color:#bbb;line-height:1.6;margin:0 0 24px}
a{display:inline-block;background:#28a745;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600}
.logo{font-size:20px;font-weight:700;letter-spacing:2px;margin-bottom:18px}</style></head>
<body><div class="card"><div class="logo">MAIOS</div><h1>${title}</h1><p>${message}</p>
<a href="/">Zum Shop</a></div></body></html>`;
}

// Oeffentlich: Bestaetigungslink aus der Mail -> Abo aktivieren.
app.get('/api/newsletter/confirm', async (req, res) => {
  try {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const r = await dbOperations.confirmNewsletterSubscriber(token);
    res.set('Content-Type', 'text/html; charset=utf-8');
    if (r.ok) {
      return res.send(newsletterStatusPage('Anmeldung bestätigt 🎉',
        'Danke! Dein Willkommensrabatt: <strong>WILLKOMMEN10</strong> – 10 % auf deine Bestellung, einfach an der Kasse eingeben. Ab sofort bekommst du unsere Angebote und News, abmelden kannst du dich jederzeit.'));
    }
    return res.send(newsletterStatusPage('Link ungültig oder bereits bestätigt',
      'Dieser Bestätigungslink ist nicht mehr gültig. Falls du dich bereits bestätigt hast, ist alles in Ordnung.'));
  } catch (error) {
    console.error('⚠️ Newsletter-Bestätigung-Fehler:', error.message);
    res.status(500).set('Content-Type', 'text/html; charset=utf-8')
      .send(newsletterStatusPage('Etwas ist schiefgelaufen', 'Bitte versuche es später erneut.'));
  }
});

// Oeffentlich: Abmeldelink aus jeder Kampagnen-Mail.
app.get('/api/newsletter/unsubscribe', async (req, res) => {
  try {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const r = await dbOperations.unsubscribeNewsletter(token);
    res.set('Content-Type', 'text/html; charset=utf-8');
    if (r.ok) {
      return res.send(newsletterStatusPage('Abgemeldet',
        'Du wurdest erfolgreich vom Newsletter abgemeldet und erhältst keine weiteren Werbe-E-Mails.'));
    }
    return res.send(newsletterStatusPage('Bereits abgemeldet',
      'Diese Adresse ist bereits abgemeldet oder der Link ist ungültig.'));
  } catch (error) {
    console.error('⚠️ Newsletter-Abmeldung-Fehler:', error.message);
    res.status(500).set('Content-Type', 'text/html; charset=utf-8')
      .send(newsletterStatusPage('Etwas ist schiefgelaufen', 'Bitte versuche es später erneut.'));
  }
});

// ── "Bescheid geben, wenn wieder lieferbar" ──────────────────────────
// Bewusst OHNE Bestaetigungsmail (anders als beim Newsletter): Es ist keine
// Werbung, sondern eine einzige vom Kunden selbst angeforderte Nachricht zu
// genau einem Produkt. Eine vorgeschaltete Bestaetigungsmail waere hier eine
// zusaetzliche Mail an dieselbe Adresse und wuerde die Funktion praktisch
// unbrauchbar machen (kaum jemand bestaetigt fuer eine Vormerkung).
// Missbrauchsschutz stattdessen ueber: Rate-Limit, nur ein Eintrag pro Adresse
// und Produkt, Abmeldelink in der Nachricht, und der Eintrag wird nach dem
// Versand geloescht — es entsteht keine Adresssammlung.
app.post('/api/stock-notify', rateLimit('stock-notify', { windowMs: 15 * 60 * 1000, max: 10 }), async (req, res) => {
  try {
    if (!process.env.DATABASE_URL) {
      return res.status(503).json({ ok: false, error: 'Vormerkung derzeit nicht möglich.' });
    }
    const email = typeof req.body?.email === 'string' ? req.body.email.trim() : '';
    const productId = Number(req.body?.productId);

    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ ok: false, error: 'Bitte eine gültige E-Mail-Adresse angeben.' });
    }
    const produkte = require('./products.json');
    const produkt = produkte.find((p) => Number(p.id) === productId);
    if (!produkt) {
      return res.status(400).json({ ok: false, error: 'Produkt nicht gefunden.' });
    }
    // Nur vormerken, was tatsaechlich gesperrt ist — sonst kaeme nie eine
    // Nachricht (der Versand haengt am Wechsel "gesperrt -> wieder lieferbar").
    const gesperrt = await getUnavailableIds();
    if (!gesperrt.has(productId)) {
      return res.status(409).json({ ok: false, error: 'Dieser Artikel ist aktuell lieferbar.' });
    }

    const token = crypto.randomBytes(24).toString('hex');
    await dbOperations.addStockNotification(productId, email, token, besucherIp(req));
    console.log(`🔔 Vormerkung: Produkt ${productId} für ${email.replace(/(.).*(@.*)/, '$1***$2')}`);
    res.json({ ok: true, message: 'Wir melden uns, sobald der Artikel wieder da ist.' });
  } catch (error) {
    console.error('⚠️ Vormerkung fehlgeschlagen:', error.message);
    res.status(500).json({ ok: false, error: 'Vormerkung derzeit nicht möglich.' });
  }
});

// Abmeldelink aus der Benachrichtigung.
app.get('/api/stock-notify/cancel', async (req, res) => {
  try {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const weg = await dbOperations.cancelStockNotification(token);
    res.set('Content-Type', 'text/html; charset=utf-8');
    if (weg) {
      return res.send(newsletterStatusPage('Vormerkung gelöscht',
        'Du bekommst zu diesem Artikel keine Benachrichtigung mehr.'));
    }
    return res.send(newsletterStatusPage('Nichts zu löschen',
      'Diese Vormerkung gibt es nicht mehr — vermutlich wurde sie bereits entfernt.'));
  } catch (error) {
    console.error('⚠️ Vormerkung-Abmeldung fehlgeschlagen:', error.message);
    res.status(500).set('Content-Type', 'text/html; charset=utf-8')
      .send(newsletterStatusPage('Etwas ist schiefgelaufen', 'Bitte versuche es später erneut.'));
  }
});

// ── DSGVO-Selbstauskunft & -Loeschung (Art. 15/17) ───────────────────
// Schritt 1: Adresse + Wunsch (Auskunft/Löschung) -> Bestaetigungsmail (Double-
// Opt-In-Prinzip wie beim Newsletter). Schritt 2: Klick auf den Link bestaetigt
// UND fuehrt die Aktion sofort aus. Neutrale Antwort in Schritt 1, unabhaengig
// davon ob die Adresse bekannt ist (keine Auskunft ueber Kundendaten per Enumeration).
app.post('/api/privacy/request', rateLimit('privacy-request', { windowMs: 15 * 60 * 1000, max: 5 }), async (req, res) => {
  try {
    const body = req.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : '';
    const type = body.type === 'delete' ? 'delete' : (body.type === 'access' ? 'access' : '');
    if (!email || !EMAIL_RE.test(email) || !type) {
      return res.status(400).json({ success: false, error: 'Bitte eine gültige E-Mail-Adresse und Anfrageart angeben.' });
    }
    const token = crypto.randomUUID();
    await dbOperations.createPrivacyRequest(email, type, token);
    const confirmUrl = `${publicBaseUrl(req)}/api/privacy/confirm?token=${encodeURIComponent(token)}`;
    const mail = await emailService.sendPrivacyConfirmation(email, confirmUrl, type);
    if (!mail || !mail.success) {
      console.error('⚠️ DSGVO-Bestätigungsmail nicht gesendet:', mail && mail.error);
      // Trotzdem neutrale Erfolgsmeldung -> keine Rueckschluesse auf Mail-Zustellbarkeit/Existenz der Adresse.
    }
    res.json({ success: true, message: 'Falls diese Adresse bei uns hinterlegt ist, hast du gleich eine Bestätigungsmail erhalten.' });
  } catch (error) {
    console.error('⚠️ DSGVO-Anfrage-Fehler:', error.message);
    res.json({ success: true, message: 'Falls diese Adresse bei uns hinterlegt ist, hast du gleich eine Bestätigungsmail erhalten.' });
  }
});

function privacyDataPage(data) {
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const money = (n, c) => n == null ? '–' : betrag(n, c || 'EUR');
  const date = (d) => d ? new Date(d).toLocaleDateString('de-DE') : '–';
  const section = (title, rows) => rows.length
    ? `<h3>${title} (${rows.split('<tr>').length - 1})</h3><table>${rows}</table>`
    : `<h3>${title}</h3><p class="muted">Keine Daten vorhanden.</p>`;

  const ordersRows = data.orders.map((o) =>
    `<tr><td>${esc(o.order_id)}</td><td>${date(o.created_at)}</td><td>${esc(o.order_status)}</td><td>${money(o.total_amount, o.currency)}</td></tr>`
  ).join('');
  const newsletterRows = data.newsletter.map((n) =>
    `<tr><td>${esc(n.status)}</td><td>${esc(n.source || '–')}</td><td>${date(n.created_at)}</td></tr>`
  ).join('');
  const cartRows = data.abandonedCarts.map((c) =>
    `<tr><td>${esc(c.status)}</td><td>${money(c.total, c.currency)}</td><td>${date(c.created_at)}</td></tr>`
  ).join('');
  const returnRows = data.returns.map((r) =>
    `<tr><td>${esc(r.order_id)}</td><td>${esc(r.reason || '–')}</td><td>${esc(r.status)}</td><td>${money(r.order_total, r.currency)}</td></tr>`
  ).join('');
  const produkte = require('./products.json');
  const stockRows = data.stockNotifications.map((s) => {
    const produkt = produkte.find((p) => Number(p.id) === Number(s.product_id));
    return `<tr><td>${esc(produkt ? produkt.name : 'Produkt ' + s.product_id)}</td><td>${date(s.created_at)}</td></tr>`;
  }).join('');

  return `<!DOCTYPE html><html lang="de"><head><meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Deine Daten · Maios</title>
<style>body{margin:0;font-family:-apple-system,Segoe UI,Roboto,Arial,sans-serif;background:#0d0d0d;color:#fff;padding:40px 16px}
.wrap{max-width:720px;margin:0 auto;background:#1a1a1a;border:1px solid #2a2a2a;border-radius:16px;padding:36px}
.logo{font-size:18px;font-weight:700;letter-spacing:2px;margin-bottom:8px;color:#28a745}
h1{font-size:22px;margin:0 0 6px}h3{font-size:15px;margin:26px 0 8px;color:#eee}
p.muted{color:#888;font-size:14px;margin:0}
table{width:100%;border-collapse:collapse;font-size:13.5px}
td{padding:8px 6px;border-bottom:1px solid #2a2a2a;color:#ddd}
.intro{color:#bbb;line-height:1.6;font-size:14.5px}
a.back{display:inline-block;margin-top:28px;background:#28a745;color:#fff;text-decoration:none;padding:12px 28px;border-radius:8px;font-weight:600}
</style></head>
<body><div class="wrap"><div class="logo">MAIOS</div><h1>Deine gespeicherten Daten</h1>
<p class="intro">Das sind die Daten, die in unserer Datenbank zu deiner E-Mail-Adresse stehen (Art.&nbsp;15 DSGVO). Nicht enthalten sind Bewertungen, weil sie sich keiner E-Mail-Adresse zuordnen lassen, sowie Rechnungen und Nachrichten in unserem Postfach. Möchtest du auch dazu Auskunft, schreib uns.</p>
${section('Bestellungen', ordersRows)}
${section('Newsletter', newsletterRows)}
${section('Warenkorb-Erinnerung', cartRows)}
${section('Retouren', returnRows)}
${section('Sag mir Bescheid', stockRows)}
<a class="back" href="/">Zum Shop</a></div></body></html>`;
}

app.get('/api/privacy/confirm', async (req, res) => {
  res.set('Content-Type', 'text/html; charset=utf-8');
  try {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const reqRow = await dbOperations.getPrivacyRequestByToken(token);
    if (!reqRow) {
      return res.send(newsletterStatusPage('Link ungültig', 'Dieser Bestätigungslink ist ungültig oder wurde bereits verwendet.'));
    }
    if (reqRow.status === 'completed') {
      return res.send(newsletterStatusPage('Bereits erledigt', 'Diese Anfrage wurde bereits bearbeitet.'));
    }
    const ageMs = Date.now() - new Date(reqRow.created_at).getTime();
    if (ageMs > 24 * 60 * 60 * 1000) {
      return res.send(newsletterStatusPage('Link abgelaufen', 'Dieser Bestätigungslink ist nach 24 Stunden abgelaufen. Bitte stelle die Anfrage erneut.'));
    }

    if (reqRow.type === 'access') {
      const data = await dbOperations.gatherPersonalData(reqRow.email);
      await dbOperations.markPrivacyRequestCompleted(reqRow.id);
      return res.send(privacyDataPage(data));
    }

    // type === 'delete'
    const result = await dbOperations.eraseOrAnonymizePersonalData(reqRow.email, reqRow.id);
    await dbOperations.markPrivacyRequestCompleted(reqRow.id);
    return res.send(newsletterStatusPage('Daten gelöscht ✅',
      `Erledigt: ${result.newsletterDeleted} Newsletter-Eintrag(e), ${result.abandonedCartsDeleted} Warenkorb-Erinnerung(en) und ` +
      `${result.stockNotificationsDeleted} Vormerkung(en) wurden vollständig gelöscht. ` +
      `${result.ordersAnonymized} Bestellung(en) und ${result.returnsAnonymized} Retoure(n) wurden in unserer Datenbank anonymisiert (Name, E-Mail und Adresse entfernt). ` +
      `Die Rechnungen selbst müssen wir aus gesetzlichen Gründen (§ 147 AO) 8 Jahre unverändert aufbewahren.`));
  } catch (error) {
    console.error('⚠️ DSGVO-Bestätigung-Fehler:', error.message);
    res.status(500).send(newsletterStatusPage('Etwas ist schiefgelaufen', 'Bitte versuche es später erneut oder schreib uns direkt.'));
  }
});

// ── Warenkorb-Abbrecher (opt-in, DSGVO/UWG §7) ───────────────────────
// Erfassung nur bei aktiver Einwilligung. Der VERSAND ist zusaetzlich per ENV
// gated: ABANDONED_CART_ENABLED=true. Ohne das Flag wird nichts verschickt.
const ABANDONED_ENABLED = (process.env.ABANDONED_CART_ENABLED || '').trim() === 'true';
const ABANDONED_STAGE1_MIN = Number(process.env.ABANDONED_CART_STAGE1_MIN || 60);
const ABANDONED_STAGE2_MIN = Number(process.env.ABANDONED_CART_STAGE2_MIN || 1440);

// Speichert/aktualisiert einen offenen Warenkorb, sobald der Kunde die Erinnerung
// aktiv ankreuzt (consent===true). Ohne Einwilligung wird nichts gespeichert.
app.post('/api/cart/remind-optin', rateLimit('cart-optin', { windowMs: 15 * 60 * 1000, max: 20 }), async (req, res) => {
  try {
    const body = req.body || {};
    const email = typeof body.email === 'string' ? body.email.trim().toLowerCase().slice(0, 254) : '';
    const consent = body.consent === true || body.consent === 'true';
    if (!consent) return res.status(400).json({ ok: false, error: 'Einwilligung fehlt.' });
    if (!email || !EMAIL_RE.test(email)) return res.status(400).json({ ok: false, error: 'Ungültige E-Mail-Adresse.' });
    const cartIn = Array.isArray(body.cart) ? body.cart : [];
    if (!cartIn.length) return res.status(400).json({ ok: false, error: 'Warenkorb ist leer.' });
    // Nur die benoetigten Felder uebernehmen und Groessen begrenzen.
    const items = cartIn.slice(0, 50).map((it) => ({
      id: it && it.id,
      name: String((it && it.name) || '').slice(0, 200),
      price: Number((it && it.price) || 0),
      image: String((it && it.image) || '').slice(0, 400),
      quantity: Math.max(1, Math.min(99, Math.round(Number((it && it.quantity) || 1)) || 1))
    }));
    const total = items.reduce((s, it) => s + it.price * it.quantity, 0);
    const currency = typeof body.currency === 'string' ? body.currency.slice(0, 8).toUpperCase() : 'EUR';
    await dbOperations.upsertAbandonedCart({
      email,
      cart_json: JSON.stringify(items),
      currency,
      total,
      unsubscribe_token: crypto.randomUUID(),
      consent_ip: besucherIp(req),
      user_agent: (req.headers['user-agent'] || '').slice(0, 256)
    });
    res.json({ ok: true });
  } catch (error) {
    console.error('⚠️ Warenkorb-Optin-Fehler:', error.message);
    res.status(503).json({ ok: false });
  }
});

// Kunde hakt die Einwilligung wieder ab -> abmelden.
app.post('/api/cart/remind-optout', async (req, res) => {
  try {
    const email = typeof (req.body && req.body.email) === 'string'
      ? req.body.email.trim().toLowerCase().slice(0, 254) : '';
    if (email && EMAIL_RE.test(email)) await dbOperations.optOutAbandonedCart(email);
    res.json({ ok: true });
  } catch (error) {
    res.json({ ok: true });
  }
});

// Abmeldelink aus der Erinnerungs-Mail (gebrandete Statusseite wie beim Newsletter).
app.get('/api/cart/unsubscribe', async (req, res) => {
  try {
    const token = typeof req.query.token === 'string' ? req.query.token : '';
    const r = await dbOperations.unsubscribeAbandonedCartByToken(token);
    res.set('Content-Type', 'text/html; charset=utf-8');
    return res.send(newsletterStatusPage(
      r.found ? 'Abgemeldet' : 'Bereits abgemeldet',
      r.found ? 'Du erhältst keine Warenkorb-Erinnerungen mehr.'
              : 'Diese Adresse ist bereits abgemeldet oder der Link ist ungültig.'));
  } catch (error) {
    console.error('⚠️ Warenkorb-Abmeldung-Fehler:', error.message);
    res.status(500).set('Content-Type', 'text/html; charset=utf-8')
      .send(newsletterStatusPage('Etwas ist schiefgelaufen', 'Bitte versuche es später erneut.'));
  }
});

// Kern: faellige Erinnerungen verschicken. Nur wenn ABANDONED_CART_ENABLED=true.
// Wird intern per Intervall UND ueber einen Admin-Endpoint (manueller Trigger) aufgerufen.
async function runAbandonedCartSweep() {
  if (!ABANDONED_ENABLED) return { skipped: true, reason: 'ABANDONED_CART_ENABLED != true' };
  let sent = 0, failed = 0;
  try {
    const due = await dbOperations.getDueAbandonedCarts(ABANDONED_STAGE1_MIN, ABANDONED_STAGE2_MIN, 50);
    const base = (process.env.SITE_URL || 'https://maiosshop.com').replace(/\/+$/, '');
    for (const row of due) {
      let items = [];
      try { items = JSON.parse(row.cart_json) || []; } catch (_) { items = []; }
      if (!items.length) continue;
      const unsubscribeUrl = `${base}/api/cart/unsubscribe?token=${encodeURIComponent(row.unsubscribe_token || '')}`;
      const mail = await emailService.sendAbandonedCartReminder({
        to: row.email,
        items,
        currency: row.currency || 'EUR',
        total: row.total || 0,
        cartUrl: `${base}/cart.html`,
        unsubscribeUrl,
        stage: (row.reminder_count || 0) + 1
      });
      if (mail && mail.success) { await dbOperations.markAbandonedCartReminded(row.id); sent++; }
      else failed++;
    }
  } catch (error) {
    console.error('⚠️ Abbrecher-Sweep-Fehler:', error.message);
  }
  if (sent || failed) console.log(`📮 Abbrecher-Sweep: ${sent} gesendet, ${failed} fehlgeschlagen`);
  return { sent, failed };
}

// Manueller Trigger fuer Admin/Tests (unter Basic-Auth-Pfad).
app.post('/a29715347575/api/cart/sweep', asyncSafe(async (req, res) => {
  const result = await runAbandonedCartSweep();
  res.json({ ok: true, ...result });
}));

// ── Bewertungs-Anfrage nach Kauf (opt-in per ENV) ────────────────────
// X Tage nach dem Kauf eine Mail mit Direktlinks zum Bewerten. Versand nur bei
// REVIEW_REQUEST_ENABLED=true. Pro Bestellung genau einmal (review_request_sent_at).
const REVIEW_REQUEST_ENABLED = (process.env.REVIEW_REQUEST_ENABLED || '').trim() === 'true';
const REVIEW_REQUEST_DAYS = Number(process.env.REVIEW_REQUEST_DAYS || 7);

// order_items speichern den (Stripe-)Produktnamen, nicht Slug/ID -> Name->Slug
// aufloesen (normalisiert: klein, ohne Farbzusatz in Klammern).
const productSlugByName = (() => {
  const norm = (s) => String(s || '').toLowerCase().replace(/\([^)]*\)/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  try {
    const list = require('./products.json');
    const map = {};
    list.forEach((p) => { if (p && p.slug && p.name) map[norm(p.name)] = p.slug; });
    return { map, norm };
  } catch (e) {
    return { map: {}, norm };
  }
})();
function resolveProductSlugByName(name) {
  const key = productSlugByName.norm(name);
  if (!key) return null;
  if (productSlugByName.map[key]) return productSlugByName.map[key];
  for (const k of Object.keys(productSlugByName.map)) {
    if (k && (key.includes(k) || k.includes(key))) return productSlugByName.map[k];
  }
  return null;
}

async function runReviewRequestSweep() {
  if (!REVIEW_REQUEST_ENABLED) return { skipped: true, reason: 'REVIEW_REQUEST_ENABLED != true' };
  let sent = 0, failed = 0;
  try {
    const base = (process.env.SITE_URL || 'https://maiosshop.com').replace(/\/+$/, '');
    const due = await dbOperations.getOrdersDueForReviewRequest(REVIEW_REQUEST_DAYS, 30);
    for (const o of due) {
      const full = await dbOperations.getOrder(o.order_id).catch(() => null);
      const items = (full && full.items) || [];
      const seen = new Set();
      const products = [];
      for (const it of items) {
        const rawName = it.product_name || '';
        const slug = resolveProductSlugByName(rawName);
        const key = slug || rawName;
        if (!key || seen.has(key)) continue;
        seen.add(key);
        products.push({
          name: rawName.replace(/\s*\([^)]*\)\s*$/, '').trim() || rawName,
          url: slug ? `${base}/produkte/${slug}.html#produktbewertungen` : null
        });
      }
      const mail = await emailService.sendReviewRequest({
        to: o.customer_email, customerName: o.customer_name, products, shopUrl: base
      });
      if (mail && mail.success) { await dbOperations.markReviewRequestSent(o.order_id); sent++; }
      else failed++;
    }
  } catch (error) {
    console.error('⚠️ Bewertungs-Sweep-Fehler:', error.message);
  }
  if (sent || failed) console.log(`⭐ Bewertungs-Anfragen: ${sent} gesendet, ${failed} fehlgeschlagen`);
  return { sent, failed };
}

// Manueller Trigger fuer Admin/Tests.
app.post('/a29715347575/api/reviews/request-sweep', asyncSafe(async (req, res) => {
  const result = await runReviewRequestSweep();
  res.json({ ok: true, ...result });
}));

// Datenbank-Backup manuell auf Knopfdruck ausloesen (unabhaengig vom Zeitplan-Flag).
app.post('/a29715347575/api/backup/run', asyncSafe(async (req, res) => {
  const result = await runDatabaseBackup();
  if (result.success) {
    await logAdminAction(req, 'backup_created', `Manuelles Backup: ${Object.values(result.counts).reduce((s, n) => s + n, 0)} Zeilen, ${result.sizeKb} KB`);
  }
  res.status(result.success ? 200 : 502).json({ ok: result.success, ...result });
}));

// CJ-Preisabgleich manuell auf Knopfdruck ausloesen. Aendert NIE automatisch
// Verkaufspreise -> nur Beobachtung + Mail-Warnung bei Abweichung (s. cj-price-sync.js).
app.post('/a29715347575/api/cj-price-sync/run', asyncSafe(async (req, res) => {
  const result = await runCjPriceSync(cjAPI);
  await logAdminAction(req, 'cj_price_sync',
    `${result.matched} Produkte zugeordnet, ${result.checked} geprüft, ${result.unavailable} CJ-Antwort fehlte, ${result.changes.length} Preisänderung(en)`);
  res.json({ ok: true, ...result });
}));

// CJ-Bestandsabgleich manuell ausloesen. Setzt "nicht lieferbar" nur bei einer
// eindeutigen CJ-Antwort mit Bestand 0 — nie auf Verdacht (siehe cj-stock-sync.js).
app.post('/a29715347575/api/cj-stock-sync/run', asyncSafe(async (req, res) => {
  const result = await runCjStockSync(cjAPI);
  __stockOverrideCache = { at: 0, ids: new Set() }; // Cache sofort verwerfen
  await logAdminAction(req, 'cj_stock_sync',
    `${result.matched} zugeordnet, ${result.checked} geprüft, ${result.unavailable} ohne CJ-Antwort, ` +
    `${result.nowUnavailable.length} neu ausverkauft, ${result.backInStock.length} wieder lieferbar`);
  res.json({ ok: true, ...result });
}));

// CSP-Verstoesse einsehen — die Grundlage, um zu entscheiden, ob scharf
// geschaltet werden kann. Leere Liste nach ein paar Tagen echtem Verkehr = alles
// Noetige ist erlaubt, CSP_ENFORCE=true ist gefahrlos.
app.get('/a29715347575/api/csp-reports', (req, res) => {
  res.json({
    ok: true,
    modus: isEnforcing() ? 'blockierend' : 'nur beobachtend',
    meldungenGesamt: __cspReportCount,
    verschiedene: __cspReports.length,
    reports: __cspReports
  });
});

// Wer wartet worauf? Nuetzlich zum Nachbestellen: viele Vormerkungen auf einem
// Artikel = echte, belegte Nachfrage.
app.get('/a29715347575/api/stock-notifications', async (req, res) => {
  try {
    const zeilen = await dbOperations.getStockNotificationCounts();
    const produkte = require('./products.json');
    res.json({
      ok: true,
      rows: zeilen.map((z) => ({
        ...z,
        name: (produkte.find((p) => Number(p.id) === Number(z.product_id)) || {}).name || `Produkt ${z.product_id}`
      }))
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Aktueller Verfuegbarkeits-Stand fuers Admin-Panel.
app.get('/a29715347575/api/cj-stock', async (req, res) => {
  try {
    res.json({ ok: true, rows: await dbOperations.getCjStockOverview() });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Wann lief welcher zeitgesteuerte Ablauf zuletzt? Ohne diesen Einblick ist
// "es ist nichts passiert" nicht von "es hat nicht funktioniert" zu
// unterscheiden — genau daran lag es vorher jahrelang unbemerkt.
// Rein lesend. faellig_in zeigt, wie lange es noch bis zum naechsten Lauf ist.
app.get('/a29715347575/api/jobs', asyncSafe(async (req, res) => {
  const abstaende = {
    'warenkorb-abbrecher': Math.max(5, Number(process.env.ABANDONED_CART_SWEEP_MIN || 15)) * 60,
    'bewertungs-anfragen': 3600,
    'datenbank-sicherung': 86400,
    'cj-preisabgleich': 7 * 86400,
    'stripe-abgleich': 86400,
    'cj-bestandsabgleich': 86400
  };
  const rows = await dbOperations.listJobRuns();
  res.json({
    ok: true,
    jetzt: new Date().toISOString(),
    laeufe: rows.map((r) => {
      const abstandSek = abstaende[r.job] || null;
      const vergangenSek = Math.round((Date.now() - new Date(r.last_run_at).getTime()) / 1000);
      return {
        ...r,
        abstand_sek: abstandSek,
        faellig_in_sek: abstandSek ? Math.max(0, abstandSek - vergangenSek) : null
      };
    })
  });
}));

// Abgleich "bezahlt, aber keine Bestellung" manuell ausloesen. Rein lesend —
// legt nie automatisch eine Bestellung an (siehe stripe-reconcile.js).
app.post('/a29715347575/api/reconcile/run', asyncSafe(async (req, res) => {
  const days = Math.min(Math.max(parseInt(req.body?.days, 10) || 7, 1), 90);
  const result = await runStripeReconcile(stripe, { days });
  await logAdminAction(req, 'stripe_reconcile',
    result.skipped
      ? `übersprungen: ${result.skipped}`
      : `${result.checked} Zahlungen geprüft, ${result.matched} zugeordnet, ${result.orphans.length} ohne Bestellung`);
  res.json({ ok: true, days, ...result });
}));

// Admin: Kennzahlen fuer die Dashboard-Kacheln
// Routen liegen bewusst UNTER /a29715347575/ (= authentifizierter Pfad-Teilbaum),
// damit der Browser bei fetch() aus dem Dashboard die Basic-Auth-Credentials
// zuverlaessig mitsendet. Geschuetzt durch app.use('/a29715347575', requireAdminAuth).
app.get('/a29715347575/api/views/stats', async (req, res) => {
  try {
    res.json(await dbOperations.getViewStats());
  } catch (error) {
    console.error('Aufruf-Statistik-Fehler:', error.message);
    res.status(500).json({ error: 'Aufruf-Statistik nicht verfuegbar' });
  }
});

// Admin: Aufrufe + eindeutige Besucher fuer den gewaehlten Zeitraum (Kacheln)
app.get('/a29715347575/api/views/totals', async (req, res) => {
  try {
    res.json(await dbOperations.getViewTotals(parseRange(req.query.range)));
  } catch (error) {
    console.error('Aufruf-Summen-Fehler:', error.message);
    res.status(500).json({ error: 'Aufruf-Summen nicht verfuegbar' });
  }
});

// Admin: meistbesuchte Seiten
app.get('/a29715347575/api/views/top-pages', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    res.json(await dbOperations.getTopPages(limit, days));
  } catch (error) {
    console.error('Top-Seiten-Fehler:', error.message);
    res.status(500).json({ error: 'Top-Seiten nicht verfuegbar' });
  }
});

// Admin: Aufrufe nach Land
app.get('/a29715347575/api/views/top-countries', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 10, 50);
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    res.json(await dbOperations.getTopCountries(limit, days));
  } catch (error) {
    console.error('Top-Laender-Fehler:', error.message);
    res.status(500).json({ error: 'Top-Laender nicht verfuegbar' });
  }
});

// Admin: Einwilligungs-Kennzahlen (Cookie-Banner)
app.get('/a29715347575/api/views/consent', async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    res.json(await dbOperations.getConsentStats(days));
  } catch (error) {
    console.error('Consent-Statistik-Fehler:', error.message);
    res.status(500).json({ error: 'Consent-Statistik nicht verfuegbar' });
  }
});

// Admin: Geraeteverteilung
app.get('/a29715347575/api/views/devices', async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    res.json(await dbOperations.getDeviceBreakdown(days));
  } catch (error) {
    console.error('Geraete-Fehler:', error.message);
    res.status(500).json({ error: 'Geraeteverteilung nicht verfuegbar' });
  }
});

// Admin: Browser-Verteilung
app.get('/a29715347575/api/views/browsers', async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    const limit = Math.min(parseInt(req.query.limit) || 8, 50);
    res.json(await dbOperations.getBrowserBreakdown(days, limit));
  } catch (error) {
    console.error('Browser-Fehler:', error.message);
    res.status(500).json({ error: 'Browser-Verteilung nicht verfuegbar' });
  }
});

// Admin: Einstiegsseiten-Funnel
app.get('/a29715347575/api/views/entry-pages', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 8, 50);
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    res.json(await dbOperations.getEntryPages(limit, days));
  } catch (error) {
    console.error('Einstiegsseiten-Fehler:', error.message);
    res.status(500).json({ error: 'Einstiegsseiten nicht verfuegbar' });
  }
});

// Admin: Verweildauer je Seite
app.get('/a29715347575/api/views/time-on-page', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 8, 50);
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    res.json(await dbOperations.getTimeOnPage(limit, days));
  } catch (error) {
    console.error('Verweildauer-Fehler:', error.message);
    res.status(500).json({ error: 'Verweildauer nicht verfuegbar' });
  }
});

// Admin: Wiederkehrende vs. neue Besucher
app.get('/a29715347575/api/views/visitor-types', async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    res.json(await dbOperations.getVisitorTypes(days));
  } catch (error) {
    console.error('Besuchertypen-Fehler:', error.message);
    res.status(500).json({ error: 'Besuchertypen nicht verfuegbar' });
  }
});

// ── Admin: Marktforschung-Insights (aggregiert) ──────────────────────

// Conversion-Funnel: Besucher -> Produktseite -> Warenkorb -> Kauf
app.get('/a29715347575/api/insights/funnel', async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    res.json(await dbOperations.getConversionFunnel(days));
  } catch (error) {
    console.error('Funnel-Fehler:', error.message);
    res.status(500).json({ error: 'Funnel nicht verfuegbar' });
  }
});

// Such-Insights: Top-Begriffe + Null-Treffer-Suchen
app.get('/a29715347575/api/insights/search', async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    const limit = Math.min(parseInt(req.query.limit) || 15, 50);
    res.json(await dbOperations.getSearchInsights(days, limit));
  } catch (error) {
    console.error('Such-Insights-Fehler:', error.message);
    res.status(500).json({ error: 'Such-Insights nicht verfuegbar' });
  }
});

// Referrer/Kanal-Auswertung
app.get('/a29715347575/api/insights/referrers', async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    const limit = Math.min(parseInt(req.query.limit) || 12, 50);
    res.json(await dbOperations.getReferrers(days, limit));
  } catch (error) {
    console.error('Referrer-Fehler:', error.message);
    res.status(500).json({ error: 'Referrer nicht verfuegbar' });
  }
});

// Zeitmuster: Aufrufe + Bestellungen je Stunde
app.get('/a29715347575/api/insights/hourly', async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    res.json(await dbOperations.getHourlyPattern(days));
  } catch (error) {
    console.error('Stundenmuster-Fehler:', error.message);
    res.status(500).json({ error: 'Stundenmuster nicht verfuegbar' });
  }
});

// Tagesmuster: Aufrufe + Bestellungen je Wochentag
app.get('/a29715347575/api/insights/weekday', async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    res.json(await dbOperations.getWeekdayPattern(days));
  } catch (error) {
    console.error('Tagesmuster-Fehler:', error.message);
    res.status(500).json({ error: 'Tagesmuster nicht verfuegbar' });
  }
});

// Ausstiegsseiten: wo Besucher abspringen
app.get('/a29715347575/api/insights/exit-pages', async (req, res) => {
  try {
    const limit = Math.min(parseInt(req.query.limit) || 8, 50);
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    res.json(await dbOperations.getExitPages(limit, days));
  } catch (error) {
    console.error('Ausstiegsseiten-Fehler:', error.message);
    res.status(500).json({ error: 'Ausstiegsseiten nicht verfuegbar' });
  }
});

// Geraete-Conversion: Besucher- vs. Kaeuferanteil je Geraet
app.get('/a29715347575/api/insights/device-conversion', async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    res.json(await dbOperations.getDeviceConversion(days));
  } catch (error) {
    console.error('Geraete-Conversion-Fehler:', error.message);
    res.status(500).json({ error: 'Geraete-Conversion nicht verfuegbar' });
  }
});

// PLZ-Regionen der Kaeufer (aus Bestelladressen)
app.get('/a29715347575/api/insights/regions', async (req, res) => {
  try {
    const days = Math.min(parseInt(req.query.days) || 30, 365);
    const limit = Math.min(parseInt(req.query.limit) || 15, 50);
    res.json(await dbOperations.getPostalRegions(days, limit));
  } catch (error) {
    console.error('PLZ-Regionen-Fehler:', error.message);
    res.status(500).json({ error: 'PLZ-Regionen nicht verfuegbar' });
  }
});

// ══════════════════════════════════════════════════════════════════
// Marketing-Automat (Runde 10) — Dashboard-Routen
//
// Die Abfragen selbst stehen in Marketing/api.js, damit dieser Block
// schlank bleibt und der Shop-Code moeglichst unberuehrt.
//
// Alles hier ist LESEND bis auf die beiden Schalter am Ende. Das Dashboard
// startet keine Prozesse und rendert keine Videos — es zeigt an, was der
// Automat tut, und kann ihn anhalten.
//
// Geschuetzt durch app.use('/a29715347575', requireAdminAuth) weiter oben,
// Schreibzugriffe zusaetzlich durch requireSameOrigin.
// ══════════════════════════════════════════════════════════════════
const marketingApi = require('./Marketing/api');

// Eine Huelle fuer alle Lese-Routen: einheitliche Fehlerbehandlung, ohne
// dass jede Route ihr eigenes try/catch braucht.
function marketingRoute(pfad, holen) {
  app.get(`/a29715347575/api/marketing/${pfad}`, async (req, res) => {
    try {
      res.json(await holen(req));
    } catch (error) {
      console.error(`Marketing-${pfad}-Fehler:`, error.message);
      res.status(500).json({ error: `${pfad} nicht verfuegbar` });
    }
  });
}

const marketingLimit = (req, standard, max) =>
  Math.min(parseInt(req.query.limit) || standard, max);

marketingRoute('ueberblick', () => marketingApi.ueberblick());
marketingRoute('jobs', () => marketingApi.jobs());
marketingRoute('laeufe', (req) => marketingApi.laeufe(marketingLimit(req, 25, 100)));
marketingRoute('trends', (req) => marketingApi.trends(marketingLimit(req, 20, 100)));
marketingRoute('warteschlange', (req) => marketingApi.warteschlange(marketingLimit(req, 25, 100)));
marketingRoute('verworfen', (req) => marketingApi.verworfen(marketingLimit(req, 15, 50)));
marketingRoute('ergebnisse', (req) => marketingApi.ergebnisse(marketingLimit(req, 20, 100)));
marketingRoute('lernstand', () => marketingApi.lernstand());
marketingRoute('kosten', () => marketingApi.kosten());
marketingRoute('protokoll', (req) => marketingApi.protokoll(marketingLimit(req, 40, 200)));
marketingRoute('overrides', () => marketingApi.overrides());
// Beitraege, die auf eine Freigabe warten. Das Arbeitsblatt fuer den Menschen:
// Ohne diese Liste bliebe nur der Alles-oder-Nichts-Trockenlauf.
marketingRoute('freigaben', (req) => marketingApi.offeneFreigaben(marketingLimit(req, 25, 100)));

// Einzelnen Ablauf an-/abschalten. Setzt nur das Flag in der Datenbank —
// der naechste Takt des Automaten liest es und haelt an.
app.post('/a29715347575/api/marketing/schalte', async (req, res) => {
  try {
    const { job, an } = req.body || {};
    if (typeof job !== 'string' || !job) {
      return res.status(400).json({ error: 'job fehlt' });
    }
    const ergebnis = await marketingApi.schalte(job, an === true || an === 'true');
    res.status(ergebnis.ok ? 200 : 400).json(ergebnis);
  } catch (error) {
    console.error('Marketing-Schalter-Fehler:', error.message);
    res.status(500).json({ error: 'Schalter nicht verfuegbar' });
  }
});

// EINEN Beitrag freigeben oder ablehnen.
//
// Bewusst keine Sammelfreigabe: Die waere derselbe Alles-oder-Nichts-Schalter,
// den diese Etappe gerade abschafft — nur mit mehr Klicks. Wer freigibt, wird
// im Audit-Log mitgeschrieben; ein Beitrag auf TikTok laesst sich nicht
// zurueckholen, und dann zaehlt, wer ihn durchgewunken hat.
app.post('/a29715347575/api/marketing/freigabe', async (req, res) => {
  try {
    const { post_id: postId, frei, notiz } = req.body || {};
    const nummer = Number(postId);
    if (!Number.isInteger(nummer) || nummer <= 0) {
      return res.status(400).json({ error: 'post_id fehlt oder ist keine Zahl' });
    }
    if (typeof frei !== 'boolean' && frei !== 'true' && frei !== 'false') {
      // Kein Standardwert. Eine vergessene Angabe darf nicht als Freigabe
      // durchgehen — das ist genau die Richtung, in die ein Fehler hier nicht
      // fallen darf.
      return res.status(400).json({ error: 'frei muss true oder false sein' });
    }
    const ergebnis = await marketingApi.freigeben(nummer, frei === true || frei === 'true', {
      von: req.auth && req.auth.user ? req.auth.user : 'admin',
      notiz: typeof notiz === 'string' ? notiz : null,
    });
    res.status(ergebnis.ok ? 200 : 400).json(ergebnis);
  } catch (error) {
    console.error('Marketing-Freigabe-Fehler:', error.message);
    res.status(500).json({ error: 'Freigabe nicht verfuegbar' });
  }
});

// Notaus fuer alle Ablaeufe auf einmal.
app.post('/a29715347575/api/marketing/notaus', async (req, res) => {
  try {
    const an = (req.body || {}).an === true || (req.body || {}).an === 'true';
    res.json(await marketingApi.schalte_alle(an));
  } catch (error) {
    console.error('Marketing-Notaus-Fehler:', error.message);
    res.status(500).json({ error: 'Notaus nicht verfuegbar' });
  }
});

// Erlaubte Zeitraum-Filter fuer die Dashboard-Diagramme
const TIMESERIES_RANGES = ['today', '7d', '30d', '12m', 'all'];
const parseRange = (q) => (TIMESERIES_RANGES.includes(q) ? q : '30d');

// Admin: Zeitreihe fuer den Chart (Aufrufe/Besucher)
app.get('/a29715347575/api/views/timeseries', async (req, res) => {
  try {
    res.json(await dbOperations.getViewsTimeseries(parseRange(req.query.range)));
  } catch (error) {
    console.error('Zeitreihen-Fehler:', error.message);
    res.status(500).json({ error: 'Zeitreihe nicht verfuegbar' });
  }
});

// Admin: Zeitreihe fuer Bestellungen + Umsatz (treibt das umschaltbare Dashboard-Chart)
app.get('/a29715347575/api/orders/timeseries', async (req, res) => {
  try {
    res.json(await dbOperations.getOrdersTimeseries(parseRange(req.query.range)));
  } catch (error) {
    console.error('Bestell-Zeitreihen-Fehler:', error.message);
    res.status(500).json({ error: 'Zeitreihe nicht verfuegbar' });
  }
});

// Admin: Produkt-Analyse (Verkaeufe + Aufrufe je Produkt) fuer die Bewertungsseite
app.get('/a29715347575/api/products/analysis', async (req, res) => {
  try {
    res.json(await dbOperations.getProductAnalysis(parseRange(req.query.range)));
  } catch (error) {
    console.error('Produkt-Analyse-Fehler:', error.message);
    res.status(500).json({ error: 'Analyse nicht verfuegbar' });
  }
});

// Admin: Newsletter-Abonnenten + Kennzahlen
app.get('/a29715347575/api/newsletter/subscribers', async (req, res) => {
  try {
    const status = req.query.status;
    const [stats, subscribers] = await Promise.all([
      dbOperations.getNewsletterStats(),
      dbOperations.getNewsletterSubscribers({ status, limit: 500 })
    ]);
    res.json({ stats, subscribers });
  } catch (error) {
    console.error('Newsletter-Liste-Fehler:', error.message);
    res.status(500).json({ error: 'Abonnenten nicht verfuegbar' });
  }
});

// Admin: Newsletter-Kampagne an alle bestaetigten Abonnenten senden.
// Jeder Empfaenger bekommt seinen eigenen Abmeldelink (Pflicht). Plain-Text-Eingabe
// wird HTML-escaped + Zeilenumbrueche in Absaetze gewandelt (kein HTML-Injection-Risiko).
app.post('/a29715347575/api/newsletter/broadcast', async (req, res) => {
  try {
    const body = req.body || {};
    const subject = typeof body.subject === 'string' ? body.subject.trim().slice(0, 200) : '';
    const message = typeof body.message === 'string' ? body.message.trim().slice(0, 20000) : '';
    if (!subject || !message) {
      return res.status(400).json({ success: false, error: 'Betreff und Nachricht sind erforderlich.' });
    }
    const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const bodyHtml = message.split(/\n{2,}/).map(
      (para) => `<p style="margin:0 0 16px 0;">${esc(para).replace(/\n/g, '<br>')}</p>`
    ).join('');

    const recipients = await dbOperations.getConfirmedNewsletterRecipients();
    if (!recipients.length) {
      return res.json({ success: true, sent: 0, failed: 0, message: 'Keine bestätigten Abonnenten vorhanden.' });
    }
    const base = publicBaseUrl(req);
    let sent = 0, failed = 0;
    const sentEmails = [];
    for (const r of recipients) {
      const unsubscribeUrl = `${base}/api/newsletter/unsubscribe?token=${encodeURIComponent(r.unsubscribe_token || '')}`;
      const result = await emailService.sendNewsletterCampaign({
        to: r.email, subject, bodyHtml, unsubscribeUrl
      });
      if (result.success) { sent++; sentEmails.push(r.email); } else { failed++; }
    }
    await dbOperations.markNewsletterSent(sentEmails);
    console.log(`📣 Newsletter-Kampagne: ${sent} gesendet, ${failed} fehlgeschlagen`);

    await logAdminAction(req, 'newsletter_broadcast', `„${subject}" an ${sent} Abonnenten gesendet (${failed} fehlgeschlagen)`);

    res.json({ success: true, sent, failed });
  } catch (error) {
    console.error('Newsletter-Broadcast-Fehler:', error.message);
    res.status(500).json({ success: false, error: 'Versand fehlgeschlagen.' });
  }
});

// Admin: mehrere Abonnenten auf einmal loeschen (Mehrfachauswahl im Dashboard)
app.post('/a29715347575/api/newsletter/subscribers/delete-bulk', async (req, res) => {
  try {
    const raw = (req.body && req.body.ids) || [];
    const ids = (Array.isArray(raw) ? raw : [])
      .map((v) => parseInt(v, 10))
      .filter((n) => Number.isInteger(n) && n > 0);
    if (!ids.length) return res.status(400).json({ success: false, error: 'Keine gültigen IDs.' });
    const r = await dbOperations.deleteNewsletterSubscribers(ids);
    res.json({ success: true, deleted: r.deleted });
  } catch (error) {
    console.error('Newsletter-Sammellöschen-Fehler:', error.message);
    res.status(500).json({ success: false, error: 'Löschen fehlgeschlagen.' });
  }
});

// Admin: einzelnen Abonnenten endgueltig loeschen (z.B. auf Wunsch / DSGVO-Loeschung)
app.delete('/a29715347575/api/newsletter/subscribers/:id', async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id) || id < 1) {
      return res.status(400).json({ success: false, error: 'Ungültige ID.' });
    }
    const r = await dbOperations.deleteNewsletterSubscriber(id);
    if (!r.ok) return res.status(404).json({ success: false, error: 'Abonnent nicht gefunden.' });
    res.json({ success: true, email: r.email });
  } catch (error) {
    console.error('Newsletter-Löschen-Fehler:', error.message);
    res.status(500).json({ success: false, error: 'Löschen fehlgeschlagen.' });
  }
});

// Kassenbon erneut senden
app.post('/api/receipt/resend/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;
    const { email } = req.body;
    
    const order = await dbOperations.getOrder(orderId);
    if (!order) {
      return res.status(404).json({ error: 'Bestellung nicht gefunden' });
    }
    
    const ergebnis = await emailService.sendOrderConfirmation({
      ...order,
      customer_email: email || order.customer_email
    });
    if (!ergebnis.success) {
      return res.status(502).json({ error: `Die E-Mail ging nicht raus: ${ergebnis.error}` });
    }

    res.json({ success: true, message: 'Kassenbon erneut gesendet' });
  } catch (error) {
    console.error('Kassenbon erneut senden Fehler:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Test E-Mail-System
app.post('/api/receipt/test-email', async (req, res) => {
  try {
    const { email } = req.body;
    const result = await emailService.sendTestEmail(email);
    res.json(result);
  } catch (error) {
    console.error('Test-E-Mail Fehler:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// ==========================================
// EXCHANGE RATE API ROUTES
// ==========================================

// Hole aktuelle Wechselkurse
app.get('/api/exchange-rates', async (req, res) => {
  try {
    const rates = await exchangeRateService.fetchLiveRates();
    const cacheStatus = exchangeRateService.getCacheStatus();
    
    res.json({
      success: true,
      baseCurrency: 'EUR',
      rates: rates,
      cache: cacheStatus
    });
  } catch (error) {
    console.error('Exchange Rates Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Konvertiere Preis
app.post('/api/exchange-rates/convert', async (req, res) => {
  try {
    const { amount, from, to } = req.body;
    
    if (!amount || !from || !to) {
      return res.status(400).json({ error: 'Amount, from, and to currency required' });
    }
    
    const convertedAmount = await exchangeRateService.convertBetweenCurrencies(
      parseFloat(amount),
      from,
      to
    );
    
    const formatted = exchangeRateService.formatPrice(convertedAmount, to);
    
    res.json({
      success: true,
      original: {
        amount: parseFloat(amount),
        currency: from
      },
      converted: {
        amount: convertedAmount,
        currency: to,
        formatted: formatted
      }
    });
  } catch (error) {
    console.error('Currency Conversion Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Hole unterstützte Währungen
app.get('/api/exchange-rates/currencies', async (req, res) => {
  try {
    const currencies = await exchangeRateService.getSupportedCurrencies();
    res.json({
      success: true,
      count: currencies.length,
      currencies: currencies
    });
  } catch (error) {
    console.error('Currencies Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Cache-Status abrufen
app.get('/api/exchange-rates/cache-status', (req, res) => {
  try {
    const status = exchangeRateService.getCacheStatus();
    res.json({
      success: true,
      cache: status
    });
  } catch (error) {
    console.error('Cache Status Error:', error);
    res.status(500).json({ error: 'Interner Serverfehler.' });
  }
});

// Cache leeren (Admin)
app.post('/api/exchange-rates/clear-cache', requireSameOrigin, requireAdminAuth, (req, res) => {
  try {
    exchangeRateService.clearCache();
    res.json({
      success: true,
      message: 'Exchange rate cache cleared successfully'
    });
  } catch (error) {
    console.error('Clear Cache Error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to clear cache'
    });
  }
});

// ── 404: eigene Seite statt Express-Standard ─────────────────────
// MUSS als LETZTE Route stehen — alles davor hat Vorrang. Vorher lieferte
// Express seine nackte Standardmeldung ("Cannot GET /…", englisch, ohne
// Layout): sieht aus wie ein kaputter Shop und kostet Besucher, die ueber
// alte Links oder Tippfehler kommen.
app.use((req, res) => {
  // API-Aufrufe bekommen weiterhin JSON — eine HTML-Seite wuerde dort nur
  // Parser-Fehler im aufrufenden Code ausloesen.
  if (req.path.startsWith('/api/') || req.path.startsWith('/a29715347575/api/')) {
    return res.status(404).json({ error: 'Nicht gefunden', path: req.path });
  }
  // Nur bei echten Seitenaufrufen die HTML-Seite; fehlende Bilder/Skripte
  // sollen keine 60-KB-HTML-Antwort bekommen.
  const wantsHtml = (req.headers.accept || '').includes('text/html');
  if (!wantsHtml) return res.status(404).type('txt').send('Nicht gefunden');

  // Hier steht erst fest, dass wirklich 404.html ausgeliefert wird. Die
  // Kopfzeile weiter oben kannte den angefragten Pfad nicht (er zeigt auf
  // nichts) und hatte deshalb die laschere Grundfassung gesetzt. Jetzt die
  // Richtlinie DIESER Seite nachtragen, sonst waere ausgerechnet die Seite,
  // die jeder Tippfehler aufruft, die einzige mit 'unsafe-inline'.
  res.setHeader(headerName(), cspFuerPfad('/404.html'));
  res.status(404).sendFile(path.join(__dirname, '404.html'), (err) => {
    if (err && !res.headersSent) res.status(404).type('txt').send('Seite nicht gefunden');
  });
});

// ── Zentrale Fehlerbehandlung ────────────────────────────────────────
// MUSS nach allen Routen stehen. Ohne sie liefert Express bei einem Fehler
// seine Standardseite MIT Stapelspur aus — das verraet Dateipfade und internen
// Aufbau. Vier Parameter sind Pflicht, daran erkennt Express die
// Fehlerbehandlung (deshalb ist `next` hier ungenutzt, aber notwendig).
app.use((err, req, res, next) => {
  console.error(`❌ Unbehandelter Fehler bei ${req.method} ${req.originalUrl}:`, err && err.message);
  if (res.headersSent) return; // Antwort laeuft schon -> nichts mehr moeglich
  const istApi = req.path.startsWith('/api/') || req.path.startsWith('/a29715347575/api/');
  if (istApi) {
    return res.status(500).json({ error: 'Interner Serverfehler' });
  }
  res.status(500).type('txt').send('Es ist ein Fehler aufgetreten. Bitte später erneut versuchen.');
});

const PORT = process.env.PORT || 3000;
const HOST = '0.0.0.0';
app.listen(PORT, HOST, () => {
  console.log('='.repeat(50));
  console.log(`🚀 Server running on http://${HOST}:${PORT}`);
  console.log(`📱 Access URL: ${process.env.REPL_URL || 'https://maiosshop.com'}`);
  console.log(`💻 API-Endpunkte:`);
  console.log(`   ✅ /api/create-checkout-session (Stripe Checkout)`); 
  console.log(`   ✅ /api/exchange-rates (Währungskurse)`);  
  console.log(`   ✅ /stripe-webhook (Stripe Events)`);
  console.log('='.repeat(50));

  // ── Zeitgesteuerte Ablaeufe ──────────────────────────────────────────
  //
  // Frueher hatte jeder Ablauf sein eigenes setInterval. Das hing am
  // laufenden Prozess und begann bei jedem Neustart von vorn — bei rund zwei
  // Deploys taeglich kam ein Tageslauf selten durch und ein Wochenlauf
  // praktisch nie. Jetzt entscheidet der LETZTE LAUF aus der Datenbank ueber
  // die Faelligkeit, nicht die Laufzeit des Prozesses (siehe job-scheduler.js).
  //
  // Die ENV-Schalter bleiben unveraendert: was aus war, bleibt aus. Und die
  // manuellen Ausloeser im Admin-Panel gehen weiterhin immer, unabhaengig
  // davon, ob der Ablauf hier eingeplant ist.
  const planer = createScheduler({
    dbOperations,
    hatDatenbank: !!process.env.DATABASE_URL
  });

  const einplanen = (an, name, abstandMs, fn, hinweisAus) => {
    if (an) planer.registriere(name, abstandMs, fn);
    else console.log(hinweisAus);
  };

  const STUNDE = 60 * 60 * 1000;
  const TAG = 24 * STUNDE;

  einplanen(
    ABANDONED_ENABLED,
    'warenkorb-abbrecher',
    Math.max(5, Number(process.env.ABANDONED_CART_SWEEP_MIN || 15)) * 60 * 1000,
    () => runAbandonedCartSweep(),
    '📮 Warenkorb-Abbrecher-Mails INAKTIV (ABANDONED_CART_ENABLED != true)'
  );

  einplanen(
    REVIEW_REQUEST_ENABLED,
    'bewertungs-anfragen',
    STUNDE,
    () => runReviewRequestSweep(),
    '⭐ Bewertungs-Anfragen INAKTIV (REVIEW_REQUEST_ENABLED != true)'
  );

  einplanen(
    (process.env.DB_BACKUP_ENABLED || '').trim() === 'true',
    'datenbank-sicherung',
    TAG,
    () => runDatabaseBackup(),
    '🗄️ Datenbank-Backup-Zeitplan INAKTIV (DB_BACKUP_ENABLED != true) — manueller Trigger im Admin-Panel funktioniert trotzdem'
  );

  einplanen(
    (process.env.CJ_PRICE_SYNC_ENABLED || '').trim() === 'true',
    'cj-preisabgleich',
    7 * TAG,
    () => runCjPriceSync(cjAPI),
    '💱 CJ-Preisabgleich-Zeitplan INAKTIV (CJ_PRICE_SYNC_ENABLED != true) — manueller Trigger im Admin-Panel funktioniert trotzdem'
  );

  einplanen(
    (process.env.RECONCILE_ENABLED || '').trim() === 'true',
    'stripe-abgleich',
    TAG,
    () => runStripeReconcile(stripe),
    '🧾 Stripe-Abgleich-Zeitplan INAKTIV (RECONCILE_ENABLED != true) — manueller Trigger im Admin-Panel funktioniert trotzdem'
  );

  einplanen(
    (process.env.CJ_STOCK_SYNC_ENABLED || '').trim() === 'true',
    'cj-bestandsabgleich',
    TAG,
    async () => {
      await runCjStockSync(cjAPI);
      // Zwischenspeicher leeren, damit /products.json sofort die neue
      // Verfuegbarkeit zeigt statt bis zum Ablauf die alte.
      __stockOverrideCache = { at: 0, ids: new Set() };
    },
    '📦 CJ-Bestandsabgleich-Zeitplan INAKTIV (CJ_STOCK_SYNC_ENABLED != true) — manueller Trigger im Admin-Panel funktioniert trotzdem'
  );

  // VORRAT DES MARKETING-AUTOMATEN (Punkt 56 in Marketing/VideosVerbessern.html).
  //
  // Ein Kanal schlaeft nicht ein, weil der Zeitplan fehlt, sondern weil der
  // Vorrat leer ist. Das Dashboard zeigt es — aber nur dem, der hinsieht.
  // Deshalb einmal am Tag dieselbe Warnmail wie bei den uebrigen
  // Betriebswarnungen, sobald das Freigegebene keine zwei Wochen mehr traegt.
  //
  // NUR IM ECHTBETRIEB: Im Trockenlauf wird nichts veroeffentlicht; eine
  // taegliche Mail ueber einen hypothetischen Engpass waere Laerm, und Laerm
  // bringt Leute dazu, Warnungen zu ueberlesen. Das Dashboard zeigt den Wert
  // trotzdem — wer vor dem Scharfschalten nachsieht, soll ihn kennen.
  const marketingLive = !marketingApi.trockenlaufAktiv()
    && (process.env.MARKETING_ENABLED || '').trim().toLowerCase() !== 'false';
  einplanen(
    !!process.env.DATABASE_URL && marketingLive,
    'marketing-vorrat',
    TAG,
    async () => {
      const v = await marketingApi.vorrat();
      if (!v.datenbank || !v.warnung) return;
      await sendOpsAlert(
        `⚠️ Marketing: Vorrat reicht nur noch ${v.reicht_tage} Tage`,
        `<p>Freigegeben und eingeplant: <strong>${v.frei}</strong> Beitrag/Beiträge.<br>`
        + `Takt: ${v.pro_tag} am Tag → reicht <strong>${v.reicht_tage} Tage</strong> `
        + `(Grenze: ${v.grenze_tage}).</p>`
        + (v.wartet > 0
          ? `<p>${v.wartet} Beitrag/Beiträge warten auf eine Freigabe — `
            + 'dort liegt der schnellste Hebel: <code>/a29715347575/marketing.html</code>.</p>'
          : '<p>Es wartet auch nichts auf Freigabe — es braucht neue Clips.</p>')
      );
    },
    '📣 Marketing-Vorratswarnung INAKTIV (Trockenlauf oder Notaus) — das Dashboard zeigt den Vorrat trotzdem'
  );

  planer.start();
});
