/**
 * Stil-Menü für Maios-Videos (Marketing/cgi/stilmenue): Jede Karte braucht Konfiguration, Vorlage und Vorschau,
 * sonst steht dort eine schwarze Fläche ohne Fehlermeldung. Und die Seite ist intern, der Shop liefert sie nicht aus.
 */
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const WURZEL = path.join(__dirname, '..');
const CGI = path.join(WURZEL, 'Marketing', 'cgi');
const MENUE = path.join(CGI, 'stilmenue');

function lade(datei) {
    const ctx = { window: {} };
    vm.runInNewContext(fs.readFileSync(path.join(MENUE, datei), 'utf8'), ctx);
    return ctx.window;
}

test('jeder Stil hat Konfiguration, Vorlage, Clip und Standbild', () => {
    const { STILE } = lade('stile.js');
    assert.ok(STILE.length > 0);
    assert.strictEqual(new Set(STILE.map((s) => s.id)).size, STILE.length, 'doppelte id');
    const fehlt = STILE.flatMap((s) => [
        path.join(CGI, s.konfig),
        path.join(CGI, 'spot', s.seite + '.html'),
        path.join(MENUE, 'vorschau', s.id + '.mp4'),
        path.join(MENUE, 'vorschau', s.id + '.jpg')
    ]).filter((p) => !fs.existsSync(p));
    assert.strictEqual(fehlt.join('\n'), '');
});

test('Produktliste stimmt mit products.json überein (sonst: npm run stilmenue)', () => {
    const { PRODUKTE } = lade('produkte.js');
    const daten = require('../products.json');
    const soll = (Array.isArray(daten) ? daten : daten.products)
        .filter((p) => p.inStock !== false).map((p) => `${p.id} ${p.name}`);
    assert.strictEqual(PRODUKTE.map((p) => `${p.id} ${p.name}`).join('\n'), soll.join('\n'));
});

test('empfohlene Produkt-IDs gibt es noch', () => {
    const { STILE } = lade('stile.js');
    const daten = require('../products.json');
    const ids = new Set((Array.isArray(daten) ? daten : daten.products).map((p) => p.id));
    const weg = STILE.flatMap((s) => (Array.isArray(s.passt) ? s.passt : [])).filter((id) => !ids.has(id));
    assert.strictEqual(weg.join('\n'), '');
});

test('jede Stimme auf der Seite hat eine Hörprobe und eine Google-Stimme', () => {
    const seite = fs.readFileSync(path.join(MENUE, 'index.html'), 'utf8');
    const auswahl = seite.match(/<select id="sprecher"[\s\S]*?<\/select>/)[0];
    const werte = [...auswahl.matchAll(/value="([\w-]+)"/g)].map((m) => m[1]);
    assert.ok(werte.includes('frau') && werte.includes('mann'));
    assert.strictEqual(new Set(werte).size, werte.length, 'Stimme doppelt');
    const skript = fs.readFileSync(path.join(CGI, 'lib', 'stimme_google.py'), 'utf8');
    for (const w of werte) {
        assert.ok(fs.existsSync(path.join(MENUE, 'stimme', w + '.mp3')), 'Hörprobe fehlt: ' + w);
        assert.match(skript, new RegExp(`'${w}': '[\\w-]+'`));
    }
});
