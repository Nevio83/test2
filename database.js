/**
 * database.js — PostgreSQL (pg)
 *
 * Dauerhafte Speicherung von Bestellungen, Positionen, Belegen, Tracking.
 * Verbindung über die ENV-Variable DATABASE_URL (z.B. von Neon — kostenlos & dauerhaft).
 * Lokal: einfach dieselbe DATABASE_URL in die .env eintragen.
 *
 * Exportiert dasselbe Interface wie vorher (dbOperations + pool als `db`),
 * damit server.js unverändert weiterläuft.
 */

const { Pool } = require('pg');

const connectionString = process.env.DATABASE_URL;

// SSL für gehostete DBs (Neon/Supabase) nötig; lokal aus.
const isLocal = !connectionString || /localhost|127\.0\.0\.1/.test(connectionString);
const pool = new Pool({
  connectionString,
  ssl: isLocal ? false : { rejectUnauthorized: false }
});

pool.on('error', (err) => {
  console.error('❌ Postgres Pool-Fehler:', err.message);
});

// ── Schema-Initialisierung ───────────────────────────────────
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS orders (
    id SERIAL PRIMARY KEY,
    order_id TEXT UNIQUE NOT NULL,
    receipt_number TEXT UNIQUE NOT NULL,
    customer_email TEXT NOT NULL,
    customer_name TEXT NOT NULL,
    customer_phone TEXT,
    shipping_address TEXT,
    billing_address TEXT,
    payment_method TEXT,
    payment_status TEXT DEFAULT 'pending',
    order_status TEXT DEFAULT 'processing',
    subtotal REAL NOT NULL,
    shipping_cost REAL DEFAULT 0,
    tax_amount REAL DEFAULT 0,
    total_amount REAL NOT NULL,
    currency TEXT DEFAULT 'EUR',
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS order_items (
    id SERIAL PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES orders(order_id),
    product_id TEXT NOT NULL,
    product_name TEXT NOT NULL,
    product_sku TEXT,
    product_image TEXT,
    color TEXT,
    quantity INTEGER NOT NULL,
    unit_price REAL NOT NULL,
    total_price REAL NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS receipts (
    id SERIAL PRIMARY KEY,
    receipt_id TEXT UNIQUE NOT NULL,
    order_id TEXT NOT NULL REFERENCES orders(order_id),
    receipt_number TEXT NOT NULL,
    pdf_path TEXT,
    email_sent BOOLEAN DEFAULT false,
    email_sent_at TIMESTAMPTZ,
    admin_notified BOOLEAN DEFAULT false,
    admin_notified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS order_tracking (
    id SERIAL PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES orders(order_id),
    status TEXT NOT NULL,
    description TEXT,
    tracking_number TEXT,
    carrier TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE TABLE IF NOT EXISTS page_views (
    id SERIAL PRIMARY KEY,
    path TEXT NOT NULL,
    referrer TEXT,
    country TEXT,
    user_agent TEXT,
    session_id TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  // Erweiterte Tracking-Spalten (nur befuellt bei Consent 'all'). ADD COLUMN IF NOT
  // EXISTS -> idempotent, ersetzt ein Migrationssystem fuer bestehende Installationen.
  `ALTER TABLE page_views ADD COLUMN IF NOT EXISTS device TEXT`,
  `ALTER TABLE page_views ADD COLUMN IF NOT EXISTS browser TEXT`,
  `ALTER TABLE page_views ADD COLUMN IF NOT EXISTS os TEXT`,
  `ALTER TABLE page_views ADD COLUMN IF NOT EXISTS consent_level TEXT`,
  `ALTER TABLE page_views ADD COLUMN IF NOT EXISTS is_entry BOOLEAN DEFAULT false`,
  `ALTER TABLE page_views ADD COLUMN IF NOT EXISTS is_returning BOOLEAN DEFAULT false`,
  `ALTER TABLE page_views ADD COLUMN IF NOT EXISTS time_on_page INTEGER`,
  `ALTER TABLE page_views ADD COLUMN IF NOT EXISTS client_view_id TEXT`,
  // Geraet zur Bestellung (fuer Geraete-Conversion). Rein informativ, optional.
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS device TEXT`,
  // Woher kam diese Bestellung? Traegt die Kampagnen-Kennung des
  // Marketing-Automaten (z.B. "mkt_42"). Ohne diese Spalte laesst sich nicht
  // sagen, welches Video verkauft hat — und das Lernmodul haette dauerhaft
  // einen Deckungsbeitrag von 0, obwohl er mit 40 % in die Bewertung eingeht.
  // Rein informativ, keine personenbezogene Angabe.
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS utm_campaign TEXT`,
  `CREATE INDEX IF NOT EXISTS idx_orders_utm ON orders(utm_campaign)`,
  // Einwilligungs-Log fuer die DSGVO-Auswertung (jede Banner-Entscheidung).
  `CREATE TABLE IF NOT EXISTS user_consent_events (
    id SERIAL PRIMARY KEY,
    level TEXT NOT NULL,
    session_id TEXT,
    path TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  // Suchanfragen (anonyme Marktforschung): nur Begriff + Trefferzahl, keine PII.
  // Null-Treffer-Suchen = unerfuellte Nachfrage -> Produktideen.
  `CREATE TABLE IF NOT EXISTS search_events (
    id SERIAL PRIMARY KEY,
    term TEXT NOT NULL,
    results_count INTEGER,
    consent_level TEXT,
    session_id TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  // Newsletter-Abonnenten (Double-Opt-In, DSGVO + UWG §7). 'pending' bis zur
  // Bestaetigung per E-Mail-Link, 'confirmed' nach Klick, 'unsubscribed' nach Abmeldung.
  // confirm_token/unsubscribe_token = unguessbare UUIDs fuer die Mail-Links.
  // consent_ip/user_agent/created_at dienen als Einwilligungs-Nachweis (DOI).
  `CREATE TABLE IF NOT EXISTS newsletter_subscribers (
    id SERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    confirm_token TEXT,
    unsubscribe_token TEXT,
    source TEXT,
    consent_ip TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    confirmed_at TIMESTAMPTZ,
    unsubscribed_at TIMESTAMPTZ,
    last_sent_at TIMESTAMPTZ
  )`,
  // Produktbewertungen (Sterne + Text). product_id = numerische Produkt-ID als TEXT
  // (passend zu order_items.product_id). status='approved' -> sofort sichtbar; ein
  // Admin kann Eintraege spaeter loeschen. ip nur fuer einfachen Spam-Schutz.
  `CREATE TABLE IF NOT EXISTS product_reviews (
    id SERIAL PRIMARY KEY,
    product_id TEXT NOT NULL,
    author_name TEXT NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    title TEXT,
    body TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'approved',
    ip TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  // Warenkorb-Abbrecher (opt-in, DSGVO/UWG §7). Nur wer aktiv einwilligt, landet
  // hier. status: 'open' (offener Warenkorb) -> 'reminded' (Erinnerung ging raus)
  // -> 'converted' (doch gekauft) | 'unsubscribed' (abgemeldet). Ein Datensatz je
  // E-Mail (UNIQUE), wird bei Warenkorb-Aenderung aktualisiert. unsubscribe_token
  // = unguessbarer Link zum Abmelden. Versand ist zusaetzlich per ENV-Flag gated.
  `CREATE TABLE IF NOT EXISTS abandoned_carts (
    id SERIAL PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    cart_json TEXT NOT NULL,
    currency TEXT DEFAULT 'EUR',
    total REAL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'open',
    reminder_count INTEGER DEFAULT 0,
    unsubscribe_token TEXT,
    consent_ip TEXT,
    user_agent TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    last_activity_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    reminded_at TIMESTAMPTZ
  )`,
  // Retouren-Antraege. Werden bei /api/return-request angelegt (status 'pending')
  // und im Admin-Panel entschieden: 'approved' (mit Stripe-Refund) oder 'rejected'.
  // refund_status: none | refunded | manual (kein payment_intent -> manuell in Stripe).
  `CREATE TABLE IF NOT EXISTS return_requests (
    id SERIAL PRIMARY KEY,
    order_id TEXT NOT NULL,
    customer_email TEXT NOT NULL,
    customer_name TEXT,
    reason TEXT,
    items_json TEXT,
    order_total REAL,
    currency TEXT DEFAULT 'EUR',
    status TEXT NOT NULL DEFAULT 'pending',
    refund_status TEXT DEFAULT 'none',
    refund_id TEXT,
    admin_note TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    decided_at TIMESTAMPTZ
  )`,
  // Stripe PaymentIntent an der Bestellung ablegen (fuer Rueckerstattungen).
  // Fuer Alt-Bestellungen liegt die ID noch im notes-Feld ("Stripe Payment ID: pi_...").
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS payment_intent_id TEXT`,
  // Zeitpunkt der automatischen Bewertungs-Anfrage (NULL = noch nicht gefragt).
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS review_request_sent_at TIMESTAMPTZ`,
  // Admin-Audit-Log: wer hat im Panel welche Aktion mit welcher Wirkung ausgefuehrt
  // (Retoure genehmigt/abgelehnt, Bestellstatus geaendert, Newsletter versendet).
  // Nachvollziehbarkeit, seit das Panel echtes Geld bewegen kann (Refunds).
  `CREATE TABLE IF NOT EXISTS admin_audit_log (
    id SERIAL PRIMARY KEY,
    actor TEXT NOT NULL,
    action TEXT NOT NULL,
    details TEXT,
    ip TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_audit_created ON admin_audit_log(created_at)`,
  // DSGVO-Selbstauskunft/-Loeschung (Art. 15/17). type: 'access' | 'delete'.
  // status: 'pending' (Mail raus, noch nicht bestaetigt) -> 'completed' (Klick auf
  // den Bestaetigungslink hat die Aktion sofort ausgefuehrt). Der Bestaetigungslink
  // ist zugleich der Identitaetsnachweis (nur der Inhaber der Adresse kann klicken).
  `CREATE TABLE IF NOT EXISTS privacy_requests (
    id SERIAL PRIMARY KEY,
    email TEXT NOT NULL,
    type TEXT NOT NULL,
    token TEXT UNIQUE NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    completed_at TIMESTAMPTZ
  )`,
  `CREATE INDEX IF NOT EXISTS idx_privacy_token ON privacy_requests(token)`,
  // CJ-Preis-Beobachtung: merkt sich pro Produkt den zuletzt bei CJ gesehenen
  // Einkaufspreis. Erster Lauf = Baseline (kein Alarm), danach Vergleich bei
  // jedem weiteren Lauf. AENDERT NIE automatisch den Verkaufspreis -> nur
  // Beobachtung + Mail-Warnung, damit ein Mensch entscheidet.
  `CREATE TABLE IF NOT EXISTS cj_price_watch (
    product_id INTEGER PRIMARY KEY,
    cj_pid TEXT NOT NULL,
    last_price REAL NOT NULL,
    last_checked_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    last_alert_at TIMESTAMPTZ
  )`,
  // Verfuegbarkeit aus dem CJ-Lagerbestand. Liegt bewusst in der Datenbank und
  // nicht in products.json: Renders Dateisystem ist fluechtig und wird bei jedem
  // Deploy aus Git neu befuellt — eine zur Laufzeit geschriebene Datei waere
  // beim naechsten Neustart wieder weg.
  `CREATE TABLE IF NOT EXISTS cj_stock_watch (
    product_id INTEGER PRIMARY KEY,
    cj_pid TEXT NOT NULL,
    stock INTEGER,
    available BOOLEAN NOT NULL DEFAULT TRUE,
    last_checked_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    last_alert_at TIMESTAMPTZ
  )`,
  // Vormerkungen "Bescheid geben, wenn wieder lieferbar".
  // Bewusst KEIN Newsletter: eine einzige, vom Kunden selbst angeforderte
  // Nachricht zu genau einem Produkt. Nach dem Versand wird der Eintrag
  // geloescht — es bleibt also keine Adresssammlung zurueck.
  `CREATE TABLE IF NOT EXISTS stock_notifications (
    id SERIAL PRIMARY KEY,
    product_id INTEGER NOT NULL,
    email TEXT NOT NULL,
    cancel_token TEXT NOT NULL,
    ip TEXT,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (product_id, email)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_stock_notif_product ON stock_notifications(product_id)`,
  // Fortlaufende, lueckenlose Rechnungsnummern (§ 14 UStG): eine DB-Sequence
  // statt Timestamp. nextval() ist atomar -> keine Kollisionen, keine Duplikate.
  `CREATE SEQUENCE IF NOT EXISTS receipt_seq START 1`,
  `CREATE INDEX IF NOT EXISTS idx_consent_created ON user_consent_events(created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_search_created ON search_events(created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_page_views_client_view ON page_views(client_view_id)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_order_id ON orders(order_id)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_email ON orders(customer_email)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id)`,
  `CREATE INDEX IF NOT EXISTS idx_receipts_order_id ON receipts(order_id)`,
  `CREATE INDEX IF NOT EXISTS idx_tracking_order_id ON order_tracking(order_id)`,
  `CREATE INDEX IF NOT EXISTS idx_page_views_created ON page_views(created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_page_views_session ON page_views(session_id)`,
  `CREATE INDEX IF NOT EXISTS idx_newsletter_status ON newsletter_subscribers(status)`,
  `CREATE INDEX IF NOT EXISTS idx_newsletter_confirm ON newsletter_subscribers(confirm_token)`,
  `CREATE INDEX IF NOT EXISTS idx_newsletter_unsub ON newsletter_subscribers(unsubscribe_token)`,
  `CREATE INDEX IF NOT EXISTS idx_reviews_product ON product_reviews(product_id)`,
  `CREATE INDEX IF NOT EXISTS idx_reviews_created ON product_reviews(created_at)`,
  `CREATE INDEX IF NOT EXISTS idx_abandoned_status ON abandoned_carts(status)`,
  `CREATE INDEX IF NOT EXISTS idx_abandoned_unsub ON abandoned_carts(unsubscribe_token)`,
  `CREATE INDEX IF NOT EXISTS idx_returns_status ON return_requests(status)`,
  `CREATE INDEX IF NOT EXISTS idx_returns_order ON return_requests(order_id)`,
  // Wann lief welcher zeitgesteuerte Ablauf zuletzt? Ohne diese Tabelle
  // haengen die Ablaeufe an einem Wecker im laufenden Prozess — und der
  // beginnt bei jedem Neustart von vorn. Bei rund zwei Deploys taeglich kam
  // ein Tageslauf damit selten durch und ein Wochenlauf praktisch nie.
  `CREATE TABLE IF NOT EXISTS job_runs (
    job TEXT PRIMARY KEY,
    last_run_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    runs INTEGER NOT NULL DEFAULT 0,
    last_error TEXT,
    last_error_at TIMESTAMPTZ
  )`,

  // ══════════════════════════════════════════════════════════════════
  // MARKETING-SYSTEM (Runde 10) — Praefix mkt_
  //
  // Alles hier gehoert dem Marketing-Automaten (Ordner Marketing/). Der
  // Shop selbst liest keine dieser Tabellen; sie stehen nur deshalb hier,
  // damit es EIN Schema-Management gibt statt zwei. Die Python-Seite legt
  // bewusst nichts an — sie setzt diese Tabellen voraus.
  //
  // Warum Postgres und nicht die bisherige SQLite-Datei: Renders
  // Dateisystem ist fluechtig, eine .db-Datei waere nach jedem Deploy weg.
  // Genau deshalb liegt auch jeder Zeitplan hier und nicht im Prozess.
  // ══════════════════════════════════════════════════════════════════

  // Zeitplan der Marketing-Ablaeufe. Eigene Tabelle statt job_runs, weil
  // hier mehr drinsteht: Ort (requires_local), Ein/Aus-Schalter fuers
  // Dashboard und ein Lease mit Herzschlag, damit ein abgestuerzter Lauf
  // nicht ewig blockiert.
  //
  // naechster_lauf ist die Faelligkeit — NICHT "letzter Lauf + Abstand"
  // zur Laufzeit gerechnet. Dadurch kann der Abstand geaendert werden,
  // ohne dass ein laufender Zeitplan durcheinandergeraet.
  `CREATE TABLE IF NOT EXISTS mkt_jobs (
    job TEXT PRIMARY KEY,
    abstand_sek INTEGER NOT NULL,
    letzter_lauf TIMESTAMPTZ,
    naechster_lauf TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    laeufe INTEGER NOT NULL DEFAULT 0,
    fehler_zaehler INTEGER NOT NULL DEFAULT 0,
    letzter_fehler TEXT,
    letzter_fehler_at TIMESTAMPTZ,
    requires_local BOOLEAN NOT NULL DEFAULT false,
    enabled BOOLEAN NOT NULL DEFAULT true,
    laeuft_seit TIMESTAMPTZ,
    heartbeat_at TIMESTAMPTZ,
    runner_id TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_jobs_faellig ON mkt_jobs(naechster_lauf) WHERE enabled`,

  // Lauf-Protokoll. Getrennt von mkt_jobs, damit die Historie erhalten
  // bleibt, wenn ein Job zurueckgesetzt wird.
  `CREATE TABLE IF NOT EXISTS mkt_job_events (
    id SERIAL PRIMARY KEY,
    job TEXT NOT NULL,
    runner_id TEXT,
    gestartet_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    beendet_at TIMESTAMPTZ,
    dauer_ms INTEGER,
    ergebnis TEXT,
    fehlertext TEXT,
    details JSONB
  )`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_job_events_job ON mkt_job_events(job, gestartet_at DESC)`,

  // Rohtrends je Quelle. rohdaten haelt die Antwort der Quelle fest —
  // ohne die laesst sich spaeter nicht mehr pruefen, ob ein Wert echt
  // gemessen oder unterwegs verrechnet wurde.
  `CREATE TABLE IF NOT EXISTS mkt_trends (
    id SERIAL PRIMARY KEY,
    quelle TEXT NOT NULL,
    keyword TEXT NOT NULL,
    keyword_norm TEXT NOT NULL,
    sprache TEXT,
    volumen REAL,
    wachstum REAL,
    saettigung REAL,
    sentiment REAL,
    rohdaten JSONB,
    erfasst_am TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_trends_norm ON mkt_trends(keyword_norm, erfasst_am DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_trends_erfasst ON mkt_trends(erfasst_am DESC)`,

  // Score getrennt vom Trend, weil derselbe Trend mit geaenderten
  // Gewichten neu bewertet wird. bestandteile haelt fest, WARUM der Score
  // so ausfiel — sonst ist die Auswahl spaeter nicht erklaerbar.
  `CREATE TABLE IF NOT EXISTS mkt_trend_scores (
    id SERIAL PRIMARY KEY,
    trend_id INTEGER NOT NULL REFERENCES mkt_trends(id) ON DELETE CASCADE,
    score REAL NOT NULL,
    bestandteile JSONB NOT NULL,
    gueltig_bis TIMESTAMPTZ,
    berechnet_am TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_scores_trend ON mkt_trend_scores(trend_id)`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_scores_rang ON mkt_trend_scores(score DESC, berechnet_am DESC)`,

  // marge_zum_zeitpunkt wird mitgeschrieben, nicht nachgerechnet: der
  // Preis kann sich spaeter aendern, die Entscheidung von damals soll
  // trotzdem nachvollziehbar bleiben.
  `CREATE TABLE IF NOT EXISTS mkt_matches (
    id SERIAL PRIMARY KEY,
    trend_id INTEGER NOT NULL REFERENCES mkt_trends(id) ON DELETE CASCADE,
    produkt_id INTEGER NOT NULL,
    passungs_score REAL NOT NULL,
    begruendung TEXT,
    marge_zum_zeitpunkt REAL,
    erstellt_am TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_matches_produkt ON mkt_matches(produkt_id, erstellt_am DESC)`,

  // compliance_status: 'offen' | 'ok' | 'blocked'. Bei 'blocked' wird
  // weder gerendert noch gepostet (siehe compliance.py).
  `CREATE TABLE IF NOT EXISTS mkt_briefs (
    id SERIAL PRIMARY KEY,
    match_id INTEGER NOT NULL REFERENCES mkt_matches(id) ON DELETE CASCADE,
    hook_varianten JSONB NOT NULL,
    skript TEXT NOT NULL,
    overlays JSONB,
    cta TEXT,
    hashtags JSONB,
    stil TEXT NOT NULL,
    merkmale JSONB NOT NULL,
    compliance_status TEXT NOT NULL DEFAULT 'offen',
    compliance_grund TEXT,
    erstellt_am TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_briefs_status ON mkt_briefs(compliance_status, erstellt_am DESC)`,

  // Ein Asset ohne Lizenzeintrag darf nicht ins Video (test_lizenz_pflicht).
  // hash verhindert, dass dasselbe Bild unter zwei Pfaden doppelt zaehlt.
  `CREATE TABLE IF NOT EXISTS mkt_assets (
    id SERIAL PRIMARY KEY,
    pfad TEXT NOT NULL,
    typ TEXT NOT NULL,
    quelle TEXT NOT NULL,
    lizenz TEXT,
    lizenz_nachweis_url TEXT,
    produkt_id INTEGER,
    hash TEXT,
    erfasst_am TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (pfad)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_assets_hash ON mkt_assets(hash)`,

  // pruefergebnis kommt aus quality_gate.py: 'ok' | 'verworfen'.
  // 0-Byte-Dateien duerfen damit gar nicht erst in die Warteschlange.
  `CREATE TABLE IF NOT EXISTS mkt_videos (
    id SERIAL PRIMARY KEY,
    brief_id INTEGER NOT NULL REFERENCES mkt_briefs(id) ON DELETE CASCADE,
    stil TEXT NOT NULL,
    pfad TEXT,
    dauer_sek REAL,
    breite INTEGER,
    hoehe INTEGER,
    loudness_lufs REAL,
    renderdauer_sek REAL,
    kosten_cent INTEGER NOT NULL DEFAULT 0,
    pruefergebnis TEXT,
    pruefgrund TEXT,
    erstellt_am TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_videos_pruef ON mkt_videos(pruefergebnis, erstellt_am DESC)`,
  // Stil C (Schnittliste) entsteht NICHT aus einem Briefing, sondern aus einer
  // von Hand gebauten Schnittliste. Deshalb zwei Aenderungen:
  //
  // 1. brief_id darf leer sein. Vorher war die Spalte NOT NULL — ein
  //    handgeschnittenes Video konnte damit gar nicht eingetragen werden, und
  //    genau deshalb lief der erste fertige Clip dieses Projekts an mkt_videos
  //    vorbei: ohne Ausgangspruefung, ohne Lernen, ohne Umsatzzuordnung.
  // 2. Die Schnittliste wird am Video vermerkt. Sie ist die Fassung: Wer
  //    wissen will, warum ein Video so aussieht, liest die Liste — das Video
  //    selbst beantwortet das nicht.
  `ALTER TABLE mkt_videos ALTER COLUMN brief_id DROP NOT NULL`,
  `ALTER TABLE mkt_videos ADD COLUMN IF NOT EXISTS schnittliste TEXT`,
  // Bei Stil A/B haengt das Produkt am Briefing (mkt_briefs -> mkt_matches).
  // Stil C hat kein Briefing, also muss das Produkt direkt am Video stehen —
  // sonst laesst sich der Beitrag keinem Produkt zuordnen, und ohne Produkt
  // gibt es weder Preis noch Shop-Adresse in der Caption.
  `ALTER TABLE mkt_videos ADD COLUMN IF NOT EXISTS produkt_id INTEGER`,
  // Pruefsumme des LISTENINHALTS, nicht des Dateinamens.
  //
  // Erkannt wurde bisher am Namen: Wer eine Fassung korrigierte — zwei
  // Segmente getauscht, ein Text geaendert — musste die Datei umbenennen,
  // sonst wurde sie als "schon gerendert" uebersprungen. Danach hiessen zwei
  // Dateien unterschiedlich, die dieselbe Fassung meinen.
  //
  // Zeilen aus der Zeit davor haben hier NULL und gelten weiter als fertig,
  // damit der Umstellungstag nicht alles neu rendert.
  `ALTER TABLE mkt_videos ADD COLUMN IF NOT EXISTS schnittliste_hash TEXT`,
  // Der Renderbericht: welche Rohclips, welche Musik, welcher Hook, ob der
  // Originalton entfernt wurde, die gemessene Laenge.
  //
  // Er stand bisher nur im Protokoll eines Laufs. Genau das ist aber die
  // Angabe, die das Lernmodul braucht — features.py kann bis heute nicht
  // sagen, welches Material in einem Video steckt, weil es nirgends
  // gespeichert war. Und fuer den Rueckrufweg (ein Creator zieht seine
  // Erlaubnis zurueck) ist es die einzige Spur vom Beitrag zum Rohclip.
  `ALTER TABLE mkt_videos ADD COLUMN IF NOT EXISTS bericht JSONB`,

  // idempotenz_schluessel ist der Schutz gegen Doppel-Posts: Hash aus
  // (video_id, plattform, geplanter Slot). UNIQUE erzwingt, dass ein
  // Wiederholungslauf denselben Post nicht ein zweites Mal absetzt.
  // status: 'geplant' | 'dry_run' | 'gepostet' | 'fehler' | 'uebersprungen'
  `CREATE TABLE IF NOT EXISTS mkt_posts (
    id SERIAL PRIMARY KEY,
    video_id INTEGER NOT NULL REFERENCES mkt_videos(id) ON DELETE CASCADE,
    plattform TEXT NOT NULL,
    externe_post_id TEXT,
    caption TEXT,
    hashtags JSONB,
    geplant_fuer TIMESTAMPTZ NOT NULL,
    gepostet_am TIMESTAMPTZ,
    slot TEXT,
    status TEXT NOT NULL DEFAULT 'geplant',
    fehlertext TEXT,
    idempotenz_schluessel TEXT NOT NULL,
    erstellt_am TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (idempotenz_schluessel)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_posts_faellig ON mkt_posts(status, geplant_fuer)`,
  // ── Freigabe je Beitrag ────────────────────────────────────────────
  //
  // Bis hierher kannte das System nur zwei Stellungen: Trockenlauf an (nichts
  // geht raus) oder Trockenlauf aus (ALLES geht raus, ohne dass ein Mensch
  // den einzelnen Beitrag gesehen hat). Deshalb blieb der Schalter an — zu
  // Recht, denn ein System, das ungeprueft sendet, ist genau der Fehlertyp,
  // den dieses Projekt ueberall abgebaut hat. Nur lernt eine Kette, die nie
  // etwas veroeffentlicht, auch nichts.
  //
  // Die Spalte ist die Stellung dazwischen: DIESER eine Beitrag darf raus.
  //
  // Vorgabe 'offen' — ein Beitrag ist nie von selbst freigegeben. Wer die
  // Spalte neu anlegt, gibt damit auch nichts rueckwirkend frei.
  // Werte: 'offen' | 'frei' | 'abgelehnt'
  `ALTER TABLE mkt_posts ADD COLUMN IF NOT EXISTS freigabe TEXT NOT NULL DEFAULT 'offen'`,
  `ALTER TABLE mkt_posts ADD COLUMN IF NOT EXISTS freigabe_am TIMESTAMPTZ`,
  `ALTER TABLE mkt_posts ADD COLUMN IF NOT EXISTS freigabe_von TEXT`,
  `ALTER TABLE mkt_posts ADD COLUMN IF NOT EXISTS freigabe_notiz TEXT`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_posts_freigabe ON mkt_posts(freigabe, geplant_fuer)`,
  // Ein Video darf je Plattform nur EINEN lebenden Beitrag haben.
  //
  // Der Fingerabdruck allein genuegt dafuer nicht: Er enthaelt den geplanten
  // Sendeplatz, und der verschiebt sich bei jedem Lauf (der vorige Lauf hat
  // den frueheren Platz ja belegt). Zwei Laeufe erzeugten dadurch zwei
  // verschiedene Fingerabdruecke fuer dasselbe Video — beim Nachmessen
  // standen nach zwei Durchgaengen 6 statt 3 Beitraege in der Tabelle.
  //
  // Fehlgeschlagene Beitraege sind ausgenommen: Nach einem Fehler soll ein
  // neuer Versuch moeglich sein.
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_mkt_posts_ein_beitrag_je_video
     ON mkt_posts(video_id, plattform) WHERE status <> 'fehler'`,

  // Ein Post bekommt mehrere Zeilen — eine je Zeitfenster (1h/6h/24h/72h/7d).
  // UNIQUE verhindert Doppelzaehlung beim Wiederholungslauf.
  `CREATE TABLE IF NOT EXISTS mkt_metrics (
    id SERIAL PRIMARY KEY,
    post_id INTEGER NOT NULL REFERENCES mkt_posts(id) ON DELETE CASCADE,
    fenster TEXT NOT NULL,
    views INTEGER,
    retention_3s REAL,
    watchtime_sek REAL,
    likes INTEGER,
    shares INTEGER,
    saves INTEGER,
    kommentare INTEGER,
    profilklicks INTEGER,
    linkklicks INTEGER,
    erfasst_am TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (post_id, fenster)
  )`,

  // Die Bruecke von Reichweite zu echtem Geld: UTM -> Shop-Session -> Bestellung.
  `CREATE TABLE IF NOT EXISTS mkt_attribution (
    id SERIAL PRIMARY KEY,
    post_id INTEGER NOT NULL REFERENCES mkt_posts(id) ON DELETE CASCADE,
    utm_kampagne TEXT NOT NULL,
    shop_sessions INTEGER NOT NULL DEFAULT 0,
    warenkorb_ereignisse INTEGER NOT NULL DEFAULT 0,
    bestellungen INTEGER NOT NULL DEFAULT 0,
    umsatz REAL NOT NULL DEFAULT 0,
    deckungsbeitrag REAL NOT NULL DEFAULT 0,
    berechnet_am TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (post_id)
  )`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_attr_kampagne ON mkt_attribution(utm_kampagne)`,

  // Beta-Posterior je (Dimension, Auspraegung, Kontext). Der Kontext ist
  // Teil des Schluessels — der Bandit lernt "Hook-Typ 3 ist gut FUER
  // Kuechenprodukte aus Google-Trends", nicht "Hook-Typ 3 ist gut".
  `CREATE TABLE IF NOT EXISTS mkt_arms (
    id SERIAL PRIMARY KEY,
    dimension TEXT NOT NULL,
    auspraegung TEXT NOT NULL,
    kontext TEXT NOT NULL DEFAULT '*',
    alpha REAL NOT NULL DEFAULT 1.0,
    beta REAL NOT NULL DEFAULT 1.0,
    versuche INTEGER NOT NULL DEFAULT 0,
    erfolge REAL NOT NULL DEFAULT 0,
    gesperrt_bis TIMESTAMPTZ,
    aktualisiert_am TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (dimension, auspraegung, kontext)
  )`,

  // Vorlaeufiger Reward ab 6 h, finaler erst nach 72 h. Bis dahin wird
  // kein Arm abgeschaltet (test_reward_verzoegert).
  `CREATE TABLE IF NOT EXISTS mkt_rewards (
    id SERIAL PRIMARY KEY,
    post_id INTEGER NOT NULL REFERENCES mkt_posts(id) ON DELETE CASCADE,
    reward_vorlaeufig REAL,
    reward_final REAL,
    bestandteile JSONB,
    berechnet_am TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (post_id)
  )`,

  // Vom Lernmodul angepasste Konfigurationswerte.
  //
  // WARUM NICHT IN DIE KONFIGURATIONSDATEI: Der Hauptbetrieb laeuft in
  // GitHub Actions, und dort ist der Checkout fluechtig — eine dort
  // geschriebene Datei ist beim naechsten Lauf wieder weg. Gelernte Gewichte
  // waeren damit nach 30 Minuten verloren, und das System wuerde ewig bei
  // seinen Startwerten bleiben, ohne dass es jemand merkt. Exakt dieselbe
  // Falle wie beim alten setInterval-Zeitplan (siehe job-scheduler.js).
  //
  // marketing.config.json haelt die Startwerte, diese Tabelle die gelernten
  // Abweichungen. Die Positivliste in guardrails.darf_aendern() entscheidet
  // weiterhin, was ueberhaupt hier landen darf.
  `CREATE TABLE IF NOT EXISTS mkt_config_overrides (
    pfad TEXT PRIMARY KEY,
    wert JSONB NOT NULL,
    gesetzt_von TEXT,
    gesetzt_am TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,

  `CREATE TABLE IF NOT EXISTS mkt_experiments (
    id SERIAL PRIMARY KEY,
    hypothese TEXT NOT NULL,
    arme JSONB NOT NULL,
    min_stichprobe INTEGER NOT NULL DEFAULT 8,
    status TEXT NOT NULL DEFAULT 'laeuft',
    ergebnis JSONB,
    erstellt_am TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    beendet_am TIMESTAMPTZ
  )`,

  // Jeder kostenpflichtige Aufruf landet hier. Der Budgetwaechter summiert
  // diese Tabelle, BEVOR er einen weiteren Aufruf zulaesst.
  `CREATE TABLE IF NOT EXISTS mkt_cost_ledger (
    id SERIAL PRIMARY KEY,
    anbieter TEXT NOT NULL,
    endpunkt TEXT,
    einheiten REAL NOT NULL DEFAULT 0,
    kosten_cent INTEGER NOT NULL DEFAULT 0,
    job TEXT,
    zeitpunkt TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_kosten_zeit ON mkt_cost_ledger(zeitpunkt DESC)`,

  // Nicht optional: ein System, das ohne Aufsicht postet, muss im
  // Nachhinein erklaerbar sein. Jede automatische Entscheidung landet hier
  // — inklusive der Alternativen, die NICHT gewaehlt wurden.
  `CREATE TABLE IF NOT EXISTS mkt_audit_log (
    id SERIAL PRIMARY KEY,
    job TEXT,
    entscheidung TEXT NOT NULL,
    begruendung TEXT,
    alternativen JSONB,
    score REAL,
    vorher JSONB,
    nachher JSONB,
    zeitpunkt TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
  )`,
  `CREATE INDEX IF NOT EXISTS idx_mkt_audit_zeit ON mkt_audit_log(zeitpunkt DESC)`
];

async function initializeDatabase() {
  if (!connectionString) {
    console.warn('⚠️  DATABASE_URL fehlt — Postgres nicht konfiguriert. Bestell-/Beleg-/Tracking-Funktionen sind deaktiviert, der Shop läuft sonst normal.');
    return;
  }
  try {
    for (const sql of SCHEMA) {
      await pool.query(sql);
    }
    console.log('✅ Datenbank initialisiert (Postgres) und Tabellen überprüft.');
  } catch (err) {
    // Nicht hart beenden — Shop/Checkout sollen weiterlaufen, auch wenn die DB hakt.
    console.error('❌ DB-Initialisierung fehlgeschlagen:', err.message);
  }
}
initializeDatabase();

// Zeitraum-Filter fuer die Dashboard-Diagramme.
// Liefert Granularitaet + Start-Ausdruck (konstante SQL-Fragmente bzw. $1 bei 'all').
//   7d / 30d -> Tagesraster, 12m -> Monatsraster.
//   'all' waehlt das Raster nach der tatsaechlichen Datenspanne:
//     <= 92 Tage -> taeglich (sieht bei jungen Shops nicht leer aus), sonst monatlich.
// `table` wird nur fuer den MIN()-Query bei 'all' gebraucht.
async function resolveSeries(range, table) {
  if (range === 'today') return { gran: 'day', start: 'CURRENT_DATE', params: [] };
  if (range === '7d') return { gran: 'day', start: 'CURRENT_DATE - 6', params: [] };
  if (range === '12m') {
    return { gran: 'month', start: "date_trunc('month', CURRENT_DATE) - INTERVAL '11 months'", params: [] };
  }
  if (range === 'all') {
    const r = await pool.query(`SELECT MIN(created_at)::date AS first FROM ${table}`);
    const first = r.rows[0] && r.rows[0].first;
    if (!first) return { gran: 'day', start: 'CURRENT_DATE', params: [] }; // keine Daten
    const spanDays = Math.floor((Date.now() - new Date(first).getTime()) / 86400000);
    return spanDays <= 92
      ? { gran: 'day', start: '$1::date', params: [first] }
      : { gran: 'month', start: "date_trunc('month', $1::date)", params: [first] };
  }
  return { gran: 'day', start: 'CURRENT_DATE - 29', params: [] }; // '30d' (Default)
}

// Zeitraum-Filter (WHERE-Fragment) fuer die Produkt-Analyse. `col` ist konstant
// (kein User-Input), `range` ist validiert -> sichere Konkatenation.
function analysisRangeFilter(range, col) {
  switch (range) {
    case 'today': return `AND ${col} >= CURRENT_DATE`;
    case '7d': return `AND ${col} >= NOW() - INTERVAL '7 days'`;
    case '12m': return `AND ${col} >= NOW() - INTERVAL '1 year'`;
    case 'all': return '';
    case '30d':
    default: return `AND ${col} >= NOW() - INTERVAL '30 days'`;
  }
}

// Baut die lueckenlose Zeitreihen-Query (generate_series) fuer eine Tabelle.
// aggs = Aggregate im Subquery, metrics = Spalten der Aussenabfrage (x = Subquery-Alias).
function buildSeriesSql(gran, start, table, aggs, metrics) {
  const bucket = gran === 'month' ? "date_trunc('month', created_at)::date" : 'created_at::date';
  const group = gran === 'month' ? "date_trunc('month', created_at)" : 'created_at::date';
  const end = gran === 'month' ? "date_trunc('month', CURRENT_DATE)" : 'CURRENT_DATE';
  const step = gran === 'month' ? '1 month' : '1 day';
  const cmp = gran === 'month' ? 'created_at >=' : 'created_at::date >=';
  return `SELECT d::date AS day, ${metrics}
          FROM generate_series(${start}, ${end}, '${step}') AS d
          LEFT JOIN (
            SELECT ${bucket} AS day, ${aggs}
            FROM ${table}
            WHERE ${cmp} (${start})
            GROUP BY ${group}
          ) x ON x.day = d::date
          ORDER BY day ASC`;
}

// Slug -> Produkt-ID (aus products.json, einmal gecacht). Noetig, seit Produktseiten
// sprechende Slug-URLs haben (/produkte/<slug>.html statt produkt-NN.html).
let _slugToId = null;
function getSlugToIdMap() {
  if (_slugToId) return _slugToId;
  _slugToId = {};
  try {
    const list = require('./products.json');
    list.forEach((p) => { if (p && p.slug) _slugToId[String(p.slug).toLowerCase()] = String(p.id); });
  } catch (e) {
    console.warn('⚠️ products.json fuer Slug-Mapping nicht ladbar:', e.message);
  }
  return _slugToId;
}

// ── Operationen (gleiches Interface wie zuvor) ───────────────
const dbOperations = {
  createOrder: async (o) => {
    const sql = `INSERT INTO orders (
      order_id, receipt_number, customer_email, customer_name, customer_phone,
      shipping_address, billing_address, payment_method, subtotal,
      shipping_cost, tax_amount, total_amount, currency, notes, device, payment_intent_id,
      utm_campaign, payment_status
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18) RETURNING id`;
    const r = await pool.query(sql, [
      o.order_id, o.receipt_number, o.customer_email, o.customer_name, o.customer_phone,
      o.shipping_address, o.billing_address, o.payment_method, o.subtotal,
      o.shipping_cost, o.tax_amount, o.total_amount, o.currency, o.notes, o.device || null,
      o.payment_intent_id || null, o.utm_campaign || null,
      // Umsatz und Produkt-Analyse zaehlen nur 'paid'.
      o.payment_status || 'pending'
    ]);
    return { id: r.rows[0].id, order_id: o.order_id };
  },

  addOrderItems: async (order_id, items) => {
    const sql = `INSERT INTO order_items (
      order_id, product_id, product_name, product_sku, product_image,
      color, quantity, unit_price, total_price
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`;
    for (const it of items) {
      await pool.query(sql, [
        order_id, String(it.product_id ?? ''), it.product_name, it.product_sku,
        it.product_image, it.color, it.quantity, it.unit_price, it.total_price
      ]);
    }
    return items.length;
  },

  // ── Produktbewertungen ───────────────────────────────────────
  createReview: async (r) => {
    const sql = `INSERT INTO product_reviews (product_id, author_name, rating, title, body, status, ip)
                 VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id, created_at`;
    const res = await pool.query(sql, [
      String(r.product_id), r.author_name, r.rating,
      r.title || null, r.body, r.status || 'approved', r.ip || null
    ]);
    return { id: res.rows[0].id, created_at: res.rows[0].created_at };
  },

  getReviewsByProduct: async (product_id, limit = 100) => {
    const r = await pool.query(
      `SELECT id, author_name, rating, title, body, created_at
         FROM product_reviews
        WHERE product_id = $1 AND status = 'approved'
        ORDER BY created_at DESC LIMIT $2`,
      [String(product_id), limit]
    );
    return r.rows;
  },

  getReviewStats: async (product_id) => {
    const r = await pool.query(
      `SELECT COUNT(*)::int AS count, COALESCE(AVG(rating), 0)::float AS average
         FROM product_reviews WHERE product_id = $1 AND status = 'approved'`,
      [String(product_id)]
    );
    return r.rows[0];
  },

  // Einfacher Spam-Schutz: wie viele Bewertungen kamen zuletzt von dieser IP?
  countRecentReviewsByIp: async (ip, minutes = 10) => {
    if (!ip) return 0;
    const r = await pool.query(
      `SELECT COUNT(*)::int AS n FROM product_reviews
        WHERE ip = $1 AND created_at > NOW() - ($2 || ' minutes')::interval`,
      [ip, String(minutes)]
    );
    return r.rows[0].n;
  },

  // ── Warenkorb-Abbrecher ──────────────────────────────────────
  // Legt bei aktiver Einwilligung einen offenen Warenkorb an bzw. aktualisiert ihn.
  // Respektiert eine bestehende Abmeldung ('unsubscribed' bleibt bestehen) und
  // behaelt einen einmal vergebenen unsubscribe_token bei.
  upsertAbandonedCart: async (c) => {
    const sql = `
      INSERT INTO abandoned_carts
        (email, cart_json, currency, total, status, reminder_count,
         unsubscribe_token, consent_ip, user_agent, last_activity_at, updated_at)
      VALUES ($1,$2,$3,$4,'open',0,$5,$6,$7,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP)
      ON CONFLICT (email) DO UPDATE SET
        cart_json = EXCLUDED.cart_json,
        currency = EXCLUDED.currency,
        total = EXCLUDED.total,
        -- Abmeldung nie ueberschreiben; sonst zurueck auf 'open' (neue Aktivitaet)
        status = CASE WHEN abandoned_carts.status = 'unsubscribed'
                      THEN 'unsubscribed' ELSE 'open' END,
        reminder_count = CASE WHEN abandoned_carts.status = 'unsubscribed'
                              THEN abandoned_carts.reminder_count ELSE 0 END,
        unsubscribe_token = COALESCE(abandoned_carts.unsubscribe_token, EXCLUDED.unsubscribe_token),
        consent_ip = EXCLUDED.consent_ip,
        user_agent = EXCLUDED.user_agent,
        last_activity_at = CURRENT_TIMESTAMP,
        updated_at = CURRENT_TIMESTAMP
      RETURNING id, status`;
    const r = await pool.query(sql, [
      c.email, c.cart_json, c.currency || 'EUR', c.total || 0,
      c.unsubscribe_token || null, c.consent_ip || null, c.user_agent || null
    ]);
    return r.rows[0];
  },

  // Nutzer hakt die Checkbox wieder ab -> 'declined' (NICHT permanent: ein
  // erneutes Ankreuzen reaktiviert via upsert). Der Abmeldelink aus der Mail
  // setzt dagegen 'unsubscribed' und bleibt bestehen.
  optOutAbandonedCart: async (email) => {
    const r = await pool.query(
      `UPDATE abandoned_carts SET status='declined', updated_at=CURRENT_TIMESTAMP
        WHERE email = $1 AND status <> 'unsubscribed'`, [email]
    );
    return { changes: r.rowCount };
  },

  // Faellige Erinnerungen: Stufe 1 nach stage1Min (noch keine Mail), Stufe 2 nach
  // stage2Min ab der ersten Mail. Max. 2 Erinnerungen.
  getDueAbandonedCarts: async (stage1Min = 60, stage2Min = 1440, limit = 50) => {
    const r = await pool.query(
      `SELECT * FROM abandoned_carts
        WHERE status IN ('open','reminded')
          AND email IS NOT NULL
          AND (
            (reminder_count = 0 AND last_activity_at < NOW() - ($1 || ' minutes')::interval)
            OR (reminder_count = 1 AND reminded_at < NOW() - ($2 || ' minutes')::interval)
          )
        ORDER BY last_activity_at ASC
        LIMIT $3`,
      [String(stage1Min), String(stage2Min), limit]
    );
    return r.rows;
  },

  markAbandonedCartReminded: async (id) => {
    const r = await pool.query(
      `UPDATE abandoned_carts
          SET reminder_count = reminder_count + 1,
              reminded_at = CURRENT_TIMESTAMP,
              status = 'reminded',
              updated_at = CURRENT_TIMESTAMP
        WHERE id = $1`, [id]
    );
    return { changes: r.rowCount };
  },

  // Nach einem Kauf: offene Warenkoerbe dieser Adresse als eingeloest markieren
  // -> keine (weitere) Erinnerung.
  markAbandonedCartConverted: async (email) => {
    if (!email) return { changes: 0 };
    const r = await pool.query(
      `UPDATE abandoned_carts SET status='converted', updated_at=CURRENT_TIMESTAMP
        WHERE lower(email) = lower($1) AND status IN ('open','reminded')`, [email]
    );
    return { changes: r.rowCount };
  },

  unsubscribeAbandonedCartByToken: async (token) => {
    if (!token) return { found: false };
    const r = await pool.query(
      `UPDATE abandoned_carts SET status='unsubscribed', updated_at=CURRENT_TIMESTAMP
        WHERE unsubscribe_token = $1 RETURNING id`, [token]
    );
    return { found: r.rowCount > 0 };
  },

  // ── Retouren ─────────────────────────────────────────────────
  createReturnRequest: async (r) => {
    const sql = `INSERT INTO return_requests
      (order_id, customer_email, customer_name, reason, items_json, order_total,
       currency, status, refund_status)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING id, created_at`;
    const res = await pool.query(sql, [
      r.order_id, r.customer_email, r.customer_name || null, r.reason || null,
      r.items_json || null, r.order_total || null, r.currency || 'EUR',
      r.status || 'pending', r.refund_status || 'none'
    ]);
    return { id: res.rows[0].id, created_at: res.rows[0].created_at };
  },

  getReturnRequests: async (status = null, limit = 200) => {
    if (status && status !== 'all') {
      const r = await pool.query(
        `SELECT * FROM return_requests WHERE status = $1 ORDER BY created_at DESC LIMIT $2`,
        [status, limit]
      );
      return r.rows;
    }
    const r = await pool.query(
      `SELECT * FROM return_requests ORDER BY created_at DESC LIMIT $1`, [limit]
    );
    return r.rows;
  },

  getReturnRequestById: async (id) => {
    const r = await pool.query(`SELECT * FROM return_requests WHERE id = $1`, [id]);
    return r.rows[0] || null;
  },

  getReturnCounts: async () => {
    const r = await pool.query(
      `SELECT status, COUNT(*)::int AS n FROM return_requests GROUP BY status`
    );
    const out = { pending: 0, approved: 0, rejected: 0, total: 0 };
    for (const row of r.rows) { out[row.status] = row.n; out.total += row.n; }
    return out;
  },

  updateReturnRequest: async (id, fields) => {
    const sets = [];
    const vals = [];
    let i = 1;
    for (const k of ['status', 'refund_status', 'refund_id', 'admin_note']) {
      if (fields[k] !== undefined) { sets.push(`${k} = $${i++}`); vals.push(fields[k]); }
    }
    if (fields.decided) sets.push(`decided_at = CURRENT_TIMESTAMP`);
    if (!sets.length) return { changes: 0 };
    vals.push(id);
    const r = await pool.query(
      `UPDATE return_requests SET ${sets.join(', ')} WHERE id = $${i} RETURNING *`, vals
    );
    return { changes: r.rowCount, row: r.rows[0] || null };
  },

  // ── Admin-Audit-Log ──────────────────────────────────────────
  addAdminAuditLog: async (l) => {
    const r = await pool.query(
      `INSERT INTO admin_audit_log (actor, action, details, ip) VALUES ($1,$2,$3,$4) RETURNING id, created_at`,
      [l.actor, l.action, l.details || null, l.ip || null]
    );
    return { id: r.rows[0].id, created_at: r.rows[0].created_at };
  },

  getAdminAuditLog: async (limit = 100) => {
    const r = await pool.query(
      `SELECT * FROM admin_audit_log ORDER BY created_at DESC LIMIT $1`, [limit]
    );
    return r.rows;
  },

  // ── DSGVO-Selbstauskunft & -Loeschung (Art. 15/17) ────────────────
  createPrivacyRequest: async (email, type, token) => {
    const r = await pool.query(
      `INSERT INTO privacy_requests (email, type, token) VALUES ($1,$2,$3) RETURNING id, created_at`,
      [email, type, token]
    );
    return { id: r.rows[0].id, created_at: r.rows[0].created_at };
  },

  getPrivacyRequestByToken: async (token) => {
    const r = await pool.query(`SELECT * FROM privacy_requests WHERE token = $1`, [token]);
    return r.rows[0] || null;
  },

  markPrivacyRequestCompleted: async (id) => {
    await pool.query(
      `UPDATE privacy_requests SET status='completed', completed_at=CURRENT_TIMESTAMP WHERE id = $1`, [id]
    );
  },

  // Read-only Uebersicht fuer die Auskunft (Art. 15). product_reviews sind bewusst
  // ausgenommen -> dort gibt es keine E-Mail-Spalte, eine Bewertung laesst sich
  // nicht zuverlaessig einem Anfragenden zuordnen.
  gatherPersonalData: async (email) => {
    const orders = await pool.query(
      `SELECT order_id, created_at, order_status, total_amount, currency, shipping_address
         FROM orders WHERE lower(customer_email) = lower($1) ORDER BY created_at DESC`,
      [email]
    );
    const newsletter = await pool.query(
      `SELECT status, source, created_at, confirmed_at FROM newsletter_subscribers WHERE lower(email) = lower($1)`,
      [email]
    );
    const abandonedCarts = await pool.query(
      `SELECT status, total, currency, created_at FROM abandoned_carts WHERE lower(email) = lower($1)`,
      [email]
    );
    const returns = await pool.query(
      `SELECT order_id, reason, status, order_total, currency, created_at FROM return_requests WHERE lower(customer_email) = lower($1)`,
      [email]
    );
    const stockNotifications = await pool.query(
      `SELECT product_id, created_at FROM stock_notifications WHERE lower(email) = lower($1)`,
      [email]
    );
    return {
      orders: orders.rows,
      newsletter: newsletter.rows,
      abandonedCarts: abandonedCarts.rows,
      returns: returns.rows,
      stockNotifications: stockNotifications.rows
    };
  },

  // Loeschung (Art. 17) — abgewogen gegen die 8-jaehrige Aufbewahrungspflicht fuer
  // Rechnungen (§ 147 AO/GoBD): Bestellungen werden ANONYMISIERT (Name/E-Mail/
  // Telefon/Adresse entfernt), NICHT geloescht — Beleg-Nummer/Betraege/Datum
  // bleiben fuer die Buchhaltung erhalten. Newsletter, Warenkorb-Erinnerung und
  // "Sag mir Bescheid" haben keine solche Pflicht und werden vollstaendig geloescht.
  eraseOrAnonymizePersonalData: async (email, requestId) => {
    const placeholder = `geloescht-anfrage-${requestId}@anonymisiert.invalid`;
    const orders = await pool.query(
      `UPDATE orders SET
         customer_name = '[Gelöscht auf Kundenanfrage]',
         customer_email = $2,
         customer_phone = NULL,
         shipping_address = '[Gelöscht]',
         billing_address = '[Gelöscht]',
         review_request_sent_at = COALESCE(review_request_sent_at, CURRENT_TIMESTAMP)
       WHERE lower(customer_email) = lower($1)`,
      [email, placeholder]
    );
    const returns = await pool.query(
      `UPDATE return_requests SET
         customer_name = '[Gelöscht auf Kundenanfrage]',
         customer_email = $2
       WHERE lower(customer_email) = lower($1)`,
      [email, placeholder]
    );
    const newsletter = await pool.query(`DELETE FROM newsletter_subscribers WHERE lower(email) = lower($1)`, [email]);
    const abandonedCarts = await pool.query(`DELETE FROM abandoned_carts WHERE lower(email) = lower($1)`, [email]);
    const stockNotifications = await pool.query(`DELETE FROM stock_notifications WHERE lower(email) = lower($1)`, [email]);
    return {
      ordersAnonymized: orders.rowCount,
      returnsAnonymized: returns.rowCount,
      newsletterDeleted: newsletter.rowCount,
      abandonedCartsDeleted: abandonedCarts.rowCount,
      stockNotificationsDeleted: stockNotifications.rowCount
    };
  },

  // ── CJ-Preis-Beobachtung ──────────────────────────────────────
  getCjPriceWatch: async (productId) => {
    const r = await pool.query(`SELECT * FROM cj_price_watch WHERE product_id = $1`, [productId]);
    return r.rows[0] || null;
  },

  upsertCjPriceWatch: async (productId, cjPid, price, markAlerted) => {
    await pool.query(
      `INSERT INTO cj_price_watch (product_id, cj_pid, last_price, last_checked_at, last_alert_at)
       VALUES ($1,$2,$3,CURRENT_TIMESTAMP,${markAlerted ? 'CURRENT_TIMESTAMP' : 'NULL'})
       ON CONFLICT (product_id) DO UPDATE SET
         cj_pid = EXCLUDED.cj_pid, last_price = EXCLUDED.last_price,
         last_checked_at = CURRENT_TIMESTAMP
         ${markAlerted ? ', last_alert_at = CURRENT_TIMESTAMP' : ''}`,
      [productId, cjPid, price]
    );
  },

  // ── Vormerkungen "wieder lieferbar" ──────────────────────────
  /**
   * Vormerkung anlegen. Doppelte Anmeldung (gleiche Adresse, gleiches Produkt)
   * erneuert nur den Zeitstempel — kein zweiter Eintrag, keine zweite Mail.
   * @returns {{neu:boolean, cancelToken:string}}
   */
  addStockNotification: async (productId, email, cancelToken, ip) => {
    const r = await pool.query(
      `INSERT INTO stock_notifications (product_id, email, cancel_token, ip)
       VALUES ($1,$2,$3,$4)
       ON CONFLICT (product_id, email) DO UPDATE SET created_at = CURRENT_TIMESTAMP
       RETURNING cancel_token, (xmax = 0) AS neu`,
      [productId, String(email).trim().toLowerCase(), cancelToken, ip || null]
    );
    return { neu: r.rows[0].neu, cancelToken: r.rows[0].cancel_token };
  },

  /** Alle Vormerkungen zu einem Produkt (fuer den Versand). */
  getStockNotifications: async (productId) => {
    const r = await pool.query(
      `SELECT id, email, cancel_token FROM stock_notifications WHERE product_id = $1`,
      [productId]
    );
    return r.rows;
  },

  /** Nach erfolgreichem Versand entfernen — die Vormerkung ist verbraucht. */
  clearStockNotifications: async (productId) => {
    const r = await pool.query(`DELETE FROM stock_notifications WHERE product_id = $1`, [productId]);
    return r.rowCount;
  },

  /** Abmeldung ueber den Link in der Bestaetigungsmail. */
  cancelStockNotification: async (token) => {
    const r = await pool.query(
      `DELETE FROM stock_notifications WHERE cancel_token = $1 RETURNING product_id`, [token]);
    return r.rows[0] || null;
  },

  /** Anzahl Vormerkungen je Produkt — fuers Admin-Panel. */
  getStockNotificationCounts: async () => {
    const r = await pool.query(
      `SELECT product_id, COUNT(*)::int AS anzahl, MIN(created_at) AS aeltester
       FROM stock_notifications GROUP BY product_id ORDER BY anzahl DESC`);
    return r.rows;
  },

  // ── CJ-Lagerbestand / Verfuegbarkeit ─────────────────────────
  getCjStockWatch: async (productId) => {
    const r = await pool.query(`SELECT * FROM cj_stock_watch WHERE product_id = $1`, [productId]);
    return r.rows[0] || null;
  },

  upsertCjStockWatch: async (productId, cjPid, stock, available, markAlerted) => {
    await pool.query(
      `INSERT INTO cj_stock_watch (product_id, cj_pid, stock, available, last_checked_at, last_alert_at)
       VALUES ($1,$2,$3,$4,CURRENT_TIMESTAMP,${markAlerted ? 'CURRENT_TIMESTAMP' : 'NULL'})
       ON CONFLICT (product_id) DO UPDATE SET
         cj_pid = EXCLUDED.cj_pid, stock = EXCLUDED.stock,
         available = EXCLUDED.available, last_checked_at = CURRENT_TIMESTAMP
         ${markAlerted ? ', last_alert_at = CURRENT_TIMESTAMP' : ''}`,
      [productId, cjPid, stock, available]
    );
  },

  /**
   * Produkt-IDs, die laut CJ-Abgleich NICHT lieferbar sind — als Set.
   * Nur diese Abweichung wird gespeichert; alles andere gilt als verfuegbar.
   */
  getUnavailableProductIds: async () => {
    const r = await pool.query(`SELECT product_id FROM cj_stock_watch WHERE available = FALSE`);
    return new Set(r.rows.map((row) => Number(row.product_id)));
  },

  /** Voller Bestands-Stand fuers Admin-Panel. */
  getCjStockOverview: async () => {
    const r = await pool.query(
      `SELECT * FROM cj_stock_watch ORDER BY available ASC, product_id ASC`);
    return r.rows;
  },

  // ── Bewertungs-Anfrage nach Kauf ─────────────────────────────
  // Bestellungen, die aelter als `days` sind, noch keine Anfrage bekommen haben
  // und nicht storniert/erstattet wurden. Items werden pro Bestellung nachgeladen.
  getOrdersDueForReviewRequest: async (days = 7, limit = 50) => {
    const r = await pool.query(
      `SELECT order_id, customer_email, customer_name, created_at
         FROM orders
        WHERE review_request_sent_at IS NULL
          AND customer_email IS NOT NULL
          AND order_status NOT IN ('cancelled', 'refunded')
          AND created_at < NOW() - ($1 || ' days')::interval
        ORDER BY created_at ASC
        LIMIT $2`,
      [String(days), limit]
    );
    return r.rows;
  },

  markReviewRequestSent: async (order_id) => {
    const r = await pool.query(
      `UPDATE orders SET review_request_sent_at = CURRENT_TIMESTAMP WHERE order_id = $1`,
      [order_id]
    );
    return { changes: r.rowCount };
  },

  // Naechste fortlaufende Rechnungsnummer (Format RE-000001, lueckenlos).
  // Wird beim Anlegen einer Bestellung genau einmal vergeben.
  getNextReceiptNumber: async () => {
    const r = await pool.query(`SELECT nextval('receipt_seq')::bigint AS n`);
    const n = r.rows[0].n;
    return 'RE-' + String(n).padStart(6, '0');
  },

  saveReceipt: async (r) => {
    const sql = `INSERT INTO receipts (receipt_id, order_id, receipt_number, pdf_path)
                 VALUES ($1,$2,$3,$4) RETURNING id`;
    const res = await pool.query(sql, [r.receipt_id, r.order_id, r.receipt_number, r.pdf_path]);
    return { id: res.rows[0].id, receipt_id: r.receipt_id };
  },

  getOrder: async (order_id) => {
    const o = await pool.query(`SELECT * FROM orders WHERE order_id = $1`, [order_id]);
    if (o.rows.length === 0) return null;
    const items = await pool.query(`SELECT * FROM order_items WHERE order_id = $1`, [order_id]);
    return { ...o.rows[0], items: items.rows };
  },

  getOrderByOrderId: (order_id) => dbOperations.getOrder(order_id),

  /** Nummern der schon gespeicherten Bestellung zu einer Stripe-Zahlung, sonst null. */
  getOrderByPaymentIntent: async (payment_intent_id) => {
    const r = await pool.query(
      `SELECT order_id, receipt_number FROM orders WHERE payment_intent_id = $1 ORDER BY id LIMIT 1`,
      [payment_intent_id]
    );
    return r.rows[0] || null;
  },

  /**
   * Alle bekannten Stripe-Payment-Intent-IDs seit einem Zeitpunkt — als Set.
   * Fuer den Abgleich "bezahlt, aber keine Bestellung": eine Abfrage statt
   * einer pro Stripe-Zahlung. Beruecksichtigt auch Altbestellungen, bei denen
   * die ID nur in notes steht ("Stripe Payment ID: pi_...").
   */
  getPaymentIntentIdsSince: async (sinceIso) => {
    const r = await pool.query(
      `SELECT payment_intent_id, notes FROM orders WHERE created_at >= $1`,
      [sinceIso]
    );
    const set = new Set();
    for (const row of r.rows) {
      if (row.payment_intent_id) set.add(row.payment_intent_id);
      const m = typeof row.notes === 'string' && row.notes.match(/\b(pi_[A-Za-z0-9]+)/);
      if (m) set.add(m[1]);
    }
    return set;
  },

  getAllOrders: async (limit = 50, offset = 0) => {
    const r = await pool.query(
      `SELECT * FROM orders ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
      [limit, offset]
    );
    return r.rows;
  },

  updateOrderStatus: async (order_id, status) => {
    const r = await pool.query(
      `UPDATE orders SET order_status = $1, updated_at = CURRENT_TIMESTAMP WHERE order_id = $2`,
      [status, order_id]
    );
    return { changes: r.rowCount };
  },

  updateEmailStatus: async (receipt_id, type = 'customer') => {
    const col = type === 'admin' ? 'admin_notified' : 'email_sent';
    const tcol = type === 'admin' ? 'admin_notified_at' : 'email_sent_at';
    const r = await pool.query(
      `UPDATE receipts SET ${col} = true, ${tcol} = CURRENT_TIMESTAMP WHERE receipt_id = $1`,
      [receipt_id]
    );
    return { changes: r.rowCount };
  },

  addTracking: async (t) => {
    const r = await pool.query(
      `INSERT INTO order_tracking (order_id, status, description, tracking_number, carrier)
       VALUES ($1,$2,$3,$4,$5) RETURNING id`,
      [t.order_id, t.status, t.description, t.tracking_number, t.carrier]
    );
    return { id: r.rows[0].id };
  },

  getTracking: async (order_id) => {
    const r = await pool.query(
      `SELECT * FROM order_tracking WHERE order_id = $1 ORDER BY created_at ASC`,
      [order_id]
    );
    return r.rows;
  },

  getOrdersByEmail: async (email) => {
    const r = await pool.query(
      `SELECT * FROM orders WHERE customer_email = $1 ORDER BY created_at DESC`,
      [email]
    );
    return r.rows;
  },

  getStatistics: async () => {
    const q = (sql) => pool.query(sql).then(r => r.rows[0]);
    const [totalOrders, totalRevenue, todayOrders, todayRevenue, pendingOrders] = await Promise.all([
      q(`SELECT COUNT(*)::int AS count FROM orders`),
      q(`SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE payment_status = 'paid'`),
      q(`SELECT COUNT(*)::int AS count FROM orders WHERE created_at::date = CURRENT_DATE`),
      q(`SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE created_at::date = CURRENT_DATE AND payment_status = 'paid'`),
      q(`SELECT COUNT(*)::int AS count FROM orders WHERE order_status = 'processing'`)
    ]);
    return { totalOrders, totalRevenue, todayOrders, todayRevenue, pendingOrders };
  },

  // ── Aufrufe / Besucher-Tracking ──────────────────────────────
  addPageView: async (v) => {
    const sql = `INSERT INTO page_views
                   (path, referrer, country, user_agent, session_id,
                    consent_level, device, browser, os, is_entry, is_returning, client_view_id)
                 VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`;
    const r = await pool.query(sql, [
      v.path, v.referrer || null, v.country || null,
      v.user_agent || null, v.session_id || null,
      v.consent_level || null, v.device || null, v.browser || null, v.os || null,
      v.is_entry === true, v.is_returning === true, v.client_view_id || null
    ]);
    return { id: r.rows[0].id };
  },

  // Verweildauer (Sekunden) zu einem zuvor gesendeten View nachtragen.
  updateViewDuration: async (clientViewId, seconds) => {
    const r = await pool.query(
      `UPDATE page_views SET time_on_page = $2
       WHERE client_view_id = $1 AND time_on_page IS NULL`,
      [clientViewId, seconds]
    );
    return { changes: r.rowCount };
  },

  // Eine Banner-Entscheidung protokollieren (fuer die DSGVO-Auswertung).
  addConsentEvent: async (c) => {
    const r = await pool.query(
      `INSERT INTO user_consent_events (level, session_id, path, user_agent)
       VALUES ($1,$2,$3,$4) RETURNING id`,
      [c.level, c.session_id || null, c.path || null, c.user_agent || null]
    );
    return { id: r.rows[0].id };
  },

  // Einwilligungs-Kennzahlen: wie oft 'alle' vs. 'nur notwendige' gewaehlt wurde.
  getConsentStats: async (days = 30) => {
    const r = await pool.query(
      `SELECT level, COUNT(*)::int AS count
       FROM user_consent_events
       WHERE created_at > NOW() - ($1 || ' days')::interval
       GROUP BY level`,
      [String(days)]
    );
    let all = 0, essential = 0;
    for (const row of r.rows) {
      if (row.level === 'all') all = row.count;
      else if (row.level === 'essential') essential = row.count;
    }
    const total = all + essential;
    return { all, essential, total, acceptRate: total ? Math.round((all / total) * 100) : 0 };
  },

  // Geraeteverteilung (nur Views mit Consent 'all' liefern device).
  // Gibt zusaetzlich "total" zurueck (ALLE Aufrufe im selben Zeitfenster,
  // auch ohne Einwilligung) -> das Dashboard kann daraus anzeigen, wie viele
  // Besucher in der Aufteilung fehlen, statt sie wie eine vollstaendige
  // Verteilung aussehen zu lassen. Beide Zahlen kommen aus demselben
  // Zeitfenster-Ausdruck, damit sie garantiert zusammenpassen.
  getDeviceBreakdown: async (days = 30) => {
    const [verteilung, gesamt] = await Promise.all([
      pool.query(
        `SELECT COALESCE(NULLIF(device,''),'Unbekannt') AS device,
                COUNT(*)::int AS views,
                COUNT(DISTINCT session_id)::int AS unique_views
         FROM page_views
         WHERE device IS NOT NULL
           AND created_at > NOW() - ($1 || ' days')::interval
         GROUP BY COALESCE(NULLIF(device,''),'Unbekannt')
         ORDER BY views DESC`,
        [String(days)]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS total
         FROM page_views
         WHERE created_at > NOW() - ($1 || ' days')::interval`,
        [String(days)]
      )
    ]);
    return { rows: verteilung.rows, total: gesamt.rows[0].total };
  },

  // Browser-Verteilung (nur Views mit Consent 'all'). "total" siehe
  // getDeviceBreakdown -- dieselbe Begruendung, dasselbe Zeitfenster.
  //
  // "known" zaehlt ALLE Views mit gesetztem Browser, OHNE das LIMIT der
  // angezeigten Zeilen -- sonst waere bei mehr als "limit" verschiedenen
  // Browsern ein Teil der Luecke durch die Kuerzung erklaerbar, nicht nur
  // durch fehlende Einwilligung. Die Kachel soll genau EINEN Grund nennen,
  // und der muss stimmen.
  getBrowserBreakdown: async (days = 30, limit = 8) => {
    const [verteilung, gesamt, bekannt] = await Promise.all([
      pool.query(
        `SELECT COALESCE(NULLIF(browser,''),'Unbekannt') AS browser,
                COUNT(*)::int AS views
         FROM page_views
         WHERE browser IS NOT NULL
           AND created_at > NOW() - ($1 || ' days')::interval
         GROUP BY COALESCE(NULLIF(browser,''),'Unbekannt')
         ORDER BY views DESC
         LIMIT $2`,
        [String(days), limit]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS total
         FROM page_views
         WHERE created_at > NOW() - ($1 || ' days')::interval`,
        [String(days)]
      ),
      pool.query(
        `SELECT COUNT(*)::int AS known
         FROM page_views
         WHERE browser IS NOT NULL
           AND created_at > NOW() - ($1 || ' days')::interval`,
        [String(days)]
      )
    ]);
    return { rows: verteilung.rows, total: gesamt.rows[0].total, known: bekannt.rows[0].known };
  },

  // Einstiegsseiten-Funnel: ueber welche Seite Besucher einsteigen.
  getEntryPages: async (limit = 8, days = 30) => {
    const r = await pool.query(
      `SELECT path, COUNT(*)::int AS entries,
              COUNT(DISTINCT session_id)::int AS unique_entries
       FROM page_views
       WHERE is_entry = true
         AND created_at > NOW() - ($2 || ' days')::interval
       GROUP BY path
       ORDER BY entries DESC
       LIMIT $1`,
      [limit, String(days)]
    );
    return r.rows;
  },

  // Durchschnittliche Verweildauer je Seite (Sekunden).
  getTimeOnPage: async (limit = 8, days = 30) => {
    const r = await pool.query(
      `SELECT path,
              ROUND(AVG(time_on_page))::int AS avg_seconds,
              COUNT(*)::int AS samples
       FROM page_views
       WHERE time_on_page IS NOT NULL
         AND created_at > NOW() - ($2 || ' days')::interval
       GROUP BY path
       HAVING COUNT(*) >= 1
       ORDER BY avg_seconds DESC
       LIMIT $1`,
      [limit, String(days)]
    );
    return r.rows;
  },

  // Wiederkehrende vs. neue Besucher (nur aus Views mit Consent 'all' bestimmbar).
  getVisitorTypes: async (days = 30) => {
    const r = await pool.query(
      `SELECT
         COUNT(DISTINCT session_id) FILTER (WHERE is_returning = true)::int AS returning,
         COUNT(DISTINCT session_id) FILTER (WHERE is_returning = false)::int AS fresh
       FROM page_views
       WHERE consent_level = 'all'
         AND created_at > NOW() - ($1 || ' days')::interval`,
      [String(days)]
    );
    const row = r.rows[0] || { returning: 0, fresh: 0 };
    const total = (row.returning || 0) + (row.fresh || 0);
    return {
      returning: row.returning || 0,
      fresh: row.fresh || 0,
      total,
      returnRate: total ? Math.round((row.returning / total) * 100) : 0
    };
  },

  // ── Marktforschung (aggregiert, DSGVO-konform) ──────────────────────

  // Eine Suchanfrage protokollieren (anonym, nur Begriff + Trefferzahl).
  addSearchEvent: async (s) => {
    const r = await pool.query(
      `INSERT INTO search_events (term, results_count, consent_level, session_id)
       VALUES ($1,$2,$3,$4) RETURNING id`,
      [s.term, Number.isFinite(s.results_count) ? s.results_count : null,
       s.consent_level || null, s.session_id || null]
    );
    return { id: r.rows[0].id };
  },

  // Such-Insights: Top-Begriffe + Null-Treffer-Suchen (= unerfuellte Nachfrage).
  getSearchInsights: async (days = 30, limit = 15) => {
    const interval = [String(days)];
    const [totals, top, noResults] = await Promise.all([
      pool.query(
        `SELECT COUNT(*)::int AS total,
                COUNT(*) FILTER (WHERE results_count = 0)::int AS zero
         FROM search_events WHERE created_at > NOW() - ($1 || ' days')::interval`, interval),
      pool.query(
        `SELECT lower(term) AS term, COUNT(*)::int AS searches,
                ROUND(AVG(results_count))::int AS avg_results,
                COUNT(*) FILTER (WHERE results_count = 0)::int AS zero_hits
         FROM search_events WHERE created_at > NOW() - ($1 || ' days')::interval
         GROUP BY lower(term) ORDER BY searches DESC, term ASC LIMIT $2`, [String(days), limit]),
      pool.query(
        `SELECT lower(term) AS term, COUNT(*)::int AS searches
         FROM search_events
         WHERE results_count = 0 AND created_at > NOW() - ($1 || ' days')::interval
         GROUP BY lower(term) ORDER BY searches DESC, term ASC LIMIT $2`, [String(days), limit])
    ]);
    const t = totals.rows[0] || { total: 0, zero: 0 };
    return { total: t.total, zero: t.zero, top: top.rows, noResults: noResults.rows };
  },

  // Conversion-Funnel (Sessions je Stufe). Kauf = Bestellungen im Zeitraum
  // (Bestellungen sind nicht an Sessions geknuepft -> Kaeufer = Bestellanzahl).
  getConversionFunnel: async (days = 30) => {
    const [stages, buyers] = await Promise.all([
      pool.query(
        `SELECT COUNT(DISTINCT session_id)::int AS visitors,
                COUNT(DISTINCT session_id) FILTER (WHERE path LIKE '/produkte/%')::int AS product_viewers,
                COUNT(DISTINCT session_id) FILTER (WHERE path LIKE '%cart.html%')::int AS cart_reachers
         FROM page_views WHERE created_at > NOW() - ($1 || ' days')::interval`, [String(days)]),
      pool.query(
        `SELECT COUNT(*)::int AS buyers FROM orders
         WHERE created_at > NOW() - ($1 || ' days')::interval`, [String(days)])
    ]);
    const s = stages.rows[0] || { visitors: 0, product_viewers: 0, cart_reachers: 0 };
    return {
      visitors: s.visitors,
      productViewers: s.product_viewers,
      cartReachers: s.cart_reachers,
      buyers: (buyers.rows[0] || {}).buyers || 0
    };
  },

  // Referrer/Kanal-Auswertung: Host des Referrers (Protokoll/Pfad entfernt).
  getReferrers: async (days = 30, limit = 12) => {
    const r = await pool.query(
      `SELECT CASE
                WHEN referrer IS NULL OR referrer = '' THEN 'Direkt / kein Referrer'
                ELSE regexp_replace(regexp_replace(referrer, '^https?://', ''), '/.*$', '')
              END AS source,
              COUNT(*)::int AS views,
              COUNT(DISTINCT session_id)::int AS unique_views
       FROM page_views
       WHERE created_at > NOW() - ($1 || ' days')::interval
       GROUP BY 1 ORDER BY views DESC LIMIT $2`,
      [String(days), limit]
    );
    return r.rows;
  },

  // Zeitmuster: Aufrufe + Bestellungen je Stunde (0-23, Europe/Berlin).
  getHourlyPattern: async (days = 30) => {
    const r = await pool.query(
      `SELECT h AS hour,
              COALESCE(v.views,0)::int AS views,
              COALESCE(o.orders,0)::int AS orders
       FROM generate_series(0,23) AS h
       LEFT JOIN (
         SELECT EXTRACT(HOUR FROM created_at AT TIME ZONE 'Europe/Berlin')::int AS hour, COUNT(*) AS views
         FROM page_views WHERE created_at > NOW() - ($1 || ' days')::interval GROUP BY 1
       ) v ON v.hour = h
       LEFT JOIN (
         SELECT EXTRACT(HOUR FROM created_at AT TIME ZONE 'Europe/Berlin')::int AS hour, COUNT(*) AS orders
         FROM orders WHERE created_at > NOW() - ($1 || ' days')::interval GROUP BY 1
       ) o ON o.hour = h
       ORDER BY h`,
      [String(days)]
    );
    return r.rows;
  },

  // Tagesmuster: Aufrufe + Bestellungen je Wochentag (0=So..6=Sa, Europe/Berlin).
  getWeekdayPattern: async (days = 30) => {
    const r = await pool.query(
      `SELECT d AS dow,
              COALESCE(v.views,0)::int AS views,
              COALESCE(o.orders,0)::int AS orders
       FROM generate_series(0,6) AS d
       LEFT JOIN (
         SELECT EXTRACT(DOW FROM created_at AT TIME ZONE 'Europe/Berlin')::int AS dow, COUNT(*) AS views
         FROM page_views WHERE created_at > NOW() - ($1 || ' days')::interval GROUP BY 1
       ) v ON v.dow = d
       LEFT JOIN (
         SELECT EXTRACT(DOW FROM created_at AT TIME ZONE 'Europe/Berlin')::int AS dow, COUNT(*) AS orders
         FROM orders WHERE created_at > NOW() - ($1 || ' days')::interval GROUP BY 1
       ) o ON o.dow = d
       ORDER BY d`,
      [String(days)]
    );
    return r.rows;
  },

  // Ausstiegsseiten: letzte Seite je Session (wo Besucher abspringen).
  getExitPages: async (limit = 8, days = 30) => {
    const r = await pool.query(
      `SELECT path, COUNT(*)::int AS exits
       FROM (
         SELECT DISTINCT ON (session_id) session_id, path
         FROM page_views
         WHERE session_id IS NOT NULL
           AND created_at > NOW() - ($2 || ' days')::interval
         ORDER BY session_id, created_at DESC
       ) t
       GROUP BY path ORDER BY exits DESC LIMIT $1`,
      [limit, String(days)]
    );
    return r.rows;
  },

  // Geraete-Conversion: Besucher (Sessions je Geraet, nur Consent 'all') vs.
  // Kaeufer (Bestellungen je Geraet). Das Frontend bildet daraus den Anteils-Vergleich
  // (kauft z.B. Mobil unterdurchschnittlich?). Absolutwerte sind wegen Consent-Gate
  // nicht 1:1 vergleichbar -> Anteile sind die belastbare Aussage.
  getDeviceConversion: async (days = 30) => {
    const r = await pool.query(
      `SELECT d.device,
              COALESCE(v.visitors,0)::int AS visitors,
              COALESCE(b.buyers,0)::int AS buyers
       FROM (
         SELECT DISTINCT COALESCE(NULLIF(device,''),'Unbekannt') AS device FROM (
           SELECT device FROM orders
             WHERE device IS NOT NULL AND created_at > NOW() - ($1 || ' days')::interval
           UNION
           SELECT device FROM page_views
             WHERE device IS NOT NULL AND created_at > NOW() - ($1 || ' days')::interval
         ) u
       ) d
       LEFT JOIN (
         SELECT COALESCE(NULLIF(device,''),'Unbekannt') AS device, COUNT(DISTINCT session_id) AS visitors
         FROM page_views WHERE device IS NOT NULL AND created_at > NOW() - ($1 || ' days')::interval
         GROUP BY 1
       ) v ON v.device = d.device
       LEFT JOIN (
         SELECT COALESCE(NULLIF(device,''),'Unbekannt') AS device, COUNT(*) AS buyers
         FROM orders WHERE device IS NOT NULL AND created_at > NOW() - ($1 || ' days')::interval
         GROUP BY 1
       ) b ON b.device = d.device
       ORDER BY buyers DESC, visitors DESC`,
      [String(days)]
    );
    return r.rows;
  },

  // PLZ-Regionen der Kaeufer: aus den Bestelladressen (postal_code/zip), gruppiert
  // nach PLZ-Leitregion (erste 2 Ziffern) + Land. Regex statt JSON-Cast -> robust
  // gegen Alt-/Nicht-JSON-Adressen. Rein aggregiert, keine Einzeladresse.
  getPostalRegions: async (days = 30, limit = 15) => {
    const r = await pool.query(
      `SELECT country, region, COUNT(*)::int AS orders
       FROM (
         SELECT
           COALESCE(
             (regexp_match(billing_address, '"country"\\s*:\\s*"([^"]+)"'))[1],
             (regexp_match(shipping_address, '"country"\\s*:\\s*"([^"]+)"'))[1], '??'
           ) AS country,
           left(COALESCE(
             (regexp_match(billing_address, '"(?:postal_code|zip)"\\s*:\\s*"([^"]+)"'))[1],
             (regexp_match(shipping_address, '"(?:postal_code|zip)"\\s*:\\s*"([^"]+)"'))[1], ''
           ), 2) AS region
         FROM orders
         WHERE created_at > NOW() - ($1 || ' days')::interval
       ) t
       WHERE region <> ''
       GROUP BY country, region
       ORDER BY orders DESC LIMIT $2`,
      [String(days), limit]
    );
    return r.rows;
  },

  getViewStats: async () => {
    const q = (sql) => pool.query(sql).then(r => r.rows[0]);
    const [todayViews, uniqueToday, totalViews, liveNow] = await Promise.all([
      q(`SELECT COUNT(*)::int AS count FROM page_views WHERE created_at::date = CURRENT_DATE`),
      q(`SELECT COUNT(DISTINCT session_id)::int AS count FROM page_views WHERE created_at::date = CURRENT_DATE`),
      q(`SELECT COUNT(*)::int AS count FROM page_views`),
      q(`SELECT COUNT(DISTINCT session_id)::int AS count FROM page_views WHERE created_at > NOW() - INTERVAL '5 minutes'`)
    ]);
    return {
      todayViews: todayViews.count,
      uniqueToday: uniqueToday.count,
      totalViews: totalViews.count,
      liveNow: liveNow.count
    };
  },

  // Aufrufe + eindeutige Besucher fuer einen Zeitraum (7d/30d/12m/all).
  // unique = COUNT(DISTINCT session_id) ueber den ganzen Zeitraum (nicht Summe der
  // Tageswerte) -> korrekt entdoppelt. Treibt die zeitraum-abhaengigen Kacheln.
  getViewTotals: async (range = '30d') => {
    const r = await pool.query(
      `SELECT COUNT(*)::int AS views,
              COUNT(DISTINCT session_id)::int AS unique_views
       FROM page_views WHERE TRUE ${analysisRangeFilter(range, 'created_at')}`
    );
    return r.rows[0] || { views: 0, unique_views: 0 };
  },

  getTopPages: async (limit = 10, days = 30) => {
    const r = await pool.query(
      `SELECT path, COUNT(*)::int AS views, COUNT(DISTINCT session_id)::int AS unique_views
       FROM page_views
       WHERE created_at > NOW() - ($2 || ' days')::interval
       GROUP BY path
       ORDER BY views DESC
       LIMIT $1`,
      [limit, String(days)]
    );
    return r.rows;
  },

  getTopCountries: async (limit = 10, days = 30) => {
    const r = await pool.query(
      `SELECT COALESCE(NULLIF(country, ''), 'Unbekannt') AS country,
              COUNT(*)::int AS views,
              COUNT(DISTINCT session_id)::int AS unique_views
       FROM page_views
       WHERE created_at > NOW() - ($2 || ' days')::interval
       GROUP BY COALESCE(NULLIF(country, ''), 'Unbekannt')
       ORDER BY views DESC
       LIMIT $1`,
      [limit, String(days)]
    );
    return r.rows;
  },

  getViewsTimeseries: async (range = '30d') => {
    const { gran, start, params } = await resolveSeries(range, 'page_views');
    const sql = buildSeriesSql(
      gran, start, 'page_views',
      'COUNT(*) AS views, COUNT(DISTINCT session_id) AS unique_views',
      'COALESCE(x.views,0)::int AS views, COALESCE(x.unique_views,0)::int AS unique_views'
    );
    const r = await pool.query(sql, params);
    return { granularity: gran, rows: r.rows };
  },

  // Zeitreihe fuer Bestellungen + Umsatz pro Tag (lueckenlos via generate_series).
  // orders = alle Bestellungen des Tages, revenue = Summe NUR bezahlter Bestellungen
  // (analog zu getStatistics: Gesamt-Bestellungen zaehlt alles, Umsatz nur 'paid').
  getOrdersTimeseries: async (range = '30d') => {
    const { gran, start, params } = await resolveSeries(range, 'orders');
    const sql = buildSeriesSql(
      gran, start, 'orders',
      "COUNT(*) AS orders, " +
        "COUNT(*) FILTER (WHERE order_status = 'processing') AS pending, " +
        "SUM(CASE WHEN payment_status = 'paid' THEN total_amount ELSE 0 END) AS revenue",
      'COALESCE(x.orders,0)::int AS orders, COALESCE(x.pending,0)::int AS pending, COALESCE(x.revenue,0)::float AS revenue'
    );
    const r = await pool.query(sql, params);
    return { granularity: gran, rows: r.rows };
  },

  // Produkt-Analyse: Verkaeufe je Produkt (aus order_items, nur bezahlte Bestellungen)
  // + Aufrufe der jeweiligen Produktseite (/produkte/produkt-<id>.html). Das Frontend
  // fuehrt beides mit products.json zusammen und bildet daraus die Bewertung.
  getProductAnalysis: async (range = '30d') => {
    const salesSql =
      `SELECT oi.product_id,
              SUM(oi.quantity)::int AS units,
              SUM(oi.total_price)::float AS revenue,
              COUNT(DISTINCT oi.order_id)::int AS orders
       FROM order_items oi
       JOIN orders o ON o.order_id = oi.order_id
       WHERE o.payment_status = 'paid' ${analysisRangeFilter(range, 'o.created_at')}
       GROUP BY oi.product_id`;
    // Aufrufe je Produktseite: Slug-URLs (/produkte/<slug>.html) UND alte
    // produkt-NN.html beruecksichtigen. Letzter Pfad-Teil = Slug bzw. produkt-NN.
    const viewsSql =
      `SELECT lower((regexp_match(path, '/produkte/([^/?#]+)\\.html'))[1]) AS slug,
              COUNT(*)::int AS views,
              COUNT(DISTINCT session_id)::int AS unique_views
       FROM page_views
       WHERE path ~ '/produkte/[^/?#]+\\.html' ${analysisRangeFilter(range, 'created_at')}
       GROUP BY 1`;
    const [sales, viewsRaw] = await Promise.all([pool.query(salesSql), pool.query(viewsSql)]);
    // Slug -> Produkt-ID aufloesen (alte produkt-NN.html direkt aus der Zahl).
    const slugToId = getSlugToIdMap();
    const byId = {};
    for (const row of viewsRaw.rows) {
      const slug = row.slug;
      if (!slug) continue;
      let id = slugToId[slug];
      if (id == null) { const m = slug.match(/^produkt-(\d+)$/); if (m) id = m[1]; }
      if (id == null) continue;
      const cur = byId[id] || { product_id: id, views: 0, unique_views: 0 };
      cur.views += row.views;
      cur.unique_views += row.unique_views;
      byId[id] = cur;
    }
    return { range, sales: sales.rows, views: Object.values(byId) };
  },

  // ── Newsletter (Double-Opt-In) ──────────────────────────────────
  // Anmeldung anlegen/auffrischen. Bei bereits bestaetigter Mail nichts aendern
  // (status bleibt 'confirmed'), sonst auf 'pending' setzen + frische Tokens speichern,
  // damit ein neuer Bestaetigungslink verschickt werden kann.
  upsertNewsletterSubscriber: async (s) => {
    const r = await pool.query(
      `INSERT INTO newsletter_subscribers
         (email, status, confirm_token, unsubscribe_token, source, consent_ip, user_agent)
       VALUES ($1, 'pending', $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO UPDATE SET
         status = CASE WHEN newsletter_subscribers.status = 'confirmed'
                       THEN 'confirmed' ELSE 'pending' END,
         confirm_token = CASE WHEN newsletter_subscribers.status = 'confirmed'
                              THEN newsletter_subscribers.confirm_token ELSE EXCLUDED.confirm_token END,
         unsubscribe_token = COALESCE(newsletter_subscribers.unsubscribe_token, EXCLUDED.unsubscribe_token),
         source = COALESCE(EXCLUDED.source, newsletter_subscribers.source),
         consent_ip = EXCLUDED.consent_ip,
         user_agent = EXCLUDED.user_agent,
         created_at = CASE WHEN newsletter_subscribers.status = 'unsubscribed'
                           THEN CURRENT_TIMESTAMP ELSE newsletter_subscribers.created_at END
       RETURNING status, confirm_token, unsubscribe_token`,
      [s.email, s.confirm_token, s.unsubscribe_token, s.source || null, s.consent_ip || null, s.user_agent || null]
    );
    return r.rows[0];
  },

  // Bestaetigungslink eingeloest: 'pending' -> 'confirmed'. Idempotent: ein bereits
  // bestaetigtes Abo gilt weiterhin als Erfolg (alreadyConfirmed).
  confirmNewsletterSubscriber: async (token) => {
    if (!token) return { ok: false };
    const r = await pool.query(
      `UPDATE newsletter_subscribers
       SET status = 'confirmed', confirmed_at = CURRENT_TIMESTAMP, confirm_token = NULL
       WHERE confirm_token = $1 AND status = 'pending'
       RETURNING email`,
      [token]
    );
    if (r.rows[0]) return { ok: true, email: r.rows[0].email };
    // Kein pending-Treffer -> evtl. schon bestaetigt (Token wurde geleert)?
    return { ok: false };
  },

  // Abmeldung per Link: -> 'unsubscribed'.
  unsubscribeNewsletter: async (token) => {
    if (!token) return { ok: false };
    const r = await pool.query(
      `UPDATE newsletter_subscribers
       SET status = 'unsubscribed', unsubscribed_at = CURRENT_TIMESTAMP
       WHERE unsubscribe_token = $1 AND status <> 'unsubscribed'
       RETURNING email`,
      [token]
    );
    return r.rows[0] ? { ok: true, email: r.rows[0].email } : { ok: false };
  },

  // Admin: Abonnenten-Liste (optional nach Status gefiltert).
  getNewsletterSubscribers: async ({ status, limit = 200, offset = 0 } = {}) => {
    const params = [];
    let where = '';
    if (status && ['pending', 'confirmed', 'unsubscribed'].includes(status)) {
      params.push(status);
      where = `WHERE status = $${params.length}`;
    }
    params.push(Math.min(limit, 1000), offset);
    const r = await pool.query(
      `SELECT id, email, status, source, created_at, confirmed_at, unsubscribed_at, last_sent_at
       FROM newsletter_subscribers ${where}
       ORDER BY created_at DESC
       LIMIT $${params.length - 1} OFFSET $${params.length}`,
      params
    );
    return r.rows;
  },

  // Admin: Kennzahlen (Anzahl je Status).
  getNewsletterStats: async () => {
    const r = await pool.query(
      `SELECT status, COUNT(*)::int AS count FROM newsletter_subscribers GROUP BY status`
    );
    const out = { confirmed: 0, pending: 0, unsubscribed: 0, total: 0 };
    for (const row of r.rows) {
      if (out[row.status] != null) out[row.status] = row.count;
      out.total += row.count;
    }
    return out;
  },

  // Empfaengerliste fuer einen Versand: nur bestaetigte Abos (mit Abmelde-Token).
  getConfirmedNewsletterRecipients: async () => {
    const r = await pool.query(
      `SELECT email, unsubscribe_token FROM newsletter_subscribers WHERE status = 'confirmed'`
    );
    return r.rows;
  },

  // Nach erfolgreichem Versand last_sent_at setzen.
  markNewsletterSent: async (emails) => {
    if (!Array.isArray(emails) || !emails.length) return;
    await pool.query(
      `UPDATE newsletter_subscribers SET last_sent_at = CURRENT_TIMESTAMP WHERE email = ANY($1)`,
      [emails]
    );
  },

  // Admin: Abonnent endgueltig loeschen (per ID).
  deleteNewsletterSubscriber: async (id) => {
    const r = await pool.query(
      `DELETE FROM newsletter_subscribers WHERE id = $1 RETURNING email`,
      [id]
    );
    return r.rows[0] ? { ok: true, email: r.rows[0].email } : { ok: false };
  },

  // Admin: mehrere Abonnenten auf einmal loeschen (per ID-Liste).
  deleteNewsletterSubscribers: async (ids) => {
    if (!Array.isArray(ids) || !ids.length) return { deleted: 0 };
    const r = await pool.query(
      `DELETE FROM newsletter_subscribers WHERE id = ANY($1::int[])`,
      [ids]
    );
    return { deleted: r.rowCount };
  },

  // ── Zeitgesteuerte Ablaeufe ────────────────────────────────────────────
  //
  // Der Kern: EIN Aufruf entscheidet UND belegt den Lauf in einem Schritt.
  // Die Bedingung steckt im UPDATE, nicht in vorgelagertem JavaScript —
  // dadurch kann derselbe Lauf nicht zweimal starten, auch nicht bei zwei
  // Instanzen oder zwei gleichzeitigen Ticks. Wer die Zeile bekommt, laeuft;
  // alle anderen bekommen null und tun nichts.
  //
  // Der erste Eintrag setzt last_run_at bewusst auf JETZT statt auf NULL:
  // sonst waeren beim allerersten Start alle Ablaeufe auf einmal faellig und
  // wuerden gleichzeitig losrennen. So laeuft jeder erstmals nach seinem
  // regulaeren Abstand.
  claimJobRun: async (job, intervalSeconds) => {
    await pool.query(
      `INSERT INTO job_runs (job, last_run_at) VALUES ($1, CURRENT_TIMESTAMP)
       ON CONFLICT (job) DO NOTHING`,
      [job]
    );
    const r = await pool.query(
      `UPDATE job_runs
          SET last_run_at = CURRENT_TIMESTAMP, runs = runs + 1
        WHERE job = $1
          AND last_run_at <= CURRENT_TIMESTAMP - make_interval(secs => $2)
        RETURNING runs`,
      [job, intervalSeconds]
    );
    if (r.rows[0]) return { uebernommen: true, runs: r.rows[0].runs };

    // Nicht faellig: gleich mitliefern, WANN es so weit ist. Der Planer
    // (job-scheduler.js) schweigt bis dahin, statt alle fuenf Minuten erneut zu
    // fragen. Genau dieses Nachfragen hielt die Neon-Rechenleistung rund um die
    // Uhr wach — Neon legt sie erst nach einigen Minuten Ruhe schlafen, und ein
    // Takt von fuenf Minuten liess nie Ruhe aufkommen. Am 22.09. war damit das
    // monatliche Rechenkontingent aufgebraucht und die Datenbank nahm keine
    // Verbindung mehr an.
    //
    // Scheitert nur diese Zusatzabfrage, ist das kein Grund, den ganzen Aufruf
    // scheitern zu lassen: Belegt wurde ja nichts. Dann gibt es eben keine
    // Restzeit, und der Planer faellt auf einen festen Abstand zurueck.
    try {
      const rest = await pool.query(
        `SELECT GREATEST(0, CEIL(EXTRACT(EPOCH FROM
                  ((last_run_at + make_interval(secs => $2)) - CURRENT_TIMESTAMP))))::int AS rest
           FROM job_runs WHERE job = $1`,
        [job, intervalSeconds]
      );
      return { uebernommen: false, restSek: rest.rows[0] ? rest.rows[0].rest : null };
    } catch (e) {
      return { uebernommen: false, restSek: null };
    }
  },

  // Fehlschlag festhalten, damit im Dashboard sichtbar ist, WARUM nichts
  // passiert. Der Zeitpunkt bleibt stehen — ein dauerhaft kaputter Ablauf
  // soll nicht in einer Endlosschleife alle paar Minuten neu starten.
  markJobError: async (job, meldung) => {
    await pool.query(
      `UPDATE job_runs SET last_error = $2, last_error_at = CURRENT_TIMESTAMP WHERE job = $1`,
      [job, String(meldung || '').slice(0, 500)]
    );
  },

  listJobRuns: async () => {
    const r = await pool.query(
      `SELECT job, last_run_at, runs, last_error, last_error_at
         FROM job_runs ORDER BY job`
    );
    return r.rows;
  }
};

module.exports = { db: pool, dbOperations };
