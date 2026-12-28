// Der Entwurf zeigt einen Film, bevor er gerechnet wird: Das Fenster „Anpassen“ bekommt daraus das Drehbuch und eine Adresse,
// unter der die Vorlage sofort läuft, im Takt des Bildschirms und ohne Stimme. Sie liegt auf einem eigenen Platz (maios://buehne),
// getrennt von der Oberfläche; das Skript stile/buehne.js stellt dort die Uhr.

const fsp = require('node:fs/promises');
const path = require('node:path');
const { stilDatei, TYPEN } = require('./pfade.js');
const { faerbeDatei } = require('./farbton.js');
const { plane } = require('../stile/plan.js');
const { schreibbar } = require('../stile/schreibauftrag.js');
const { imBild, erzaehlt } = require('../stile/imbild.js');

const BUEHNE = 'maios://buehne', MEHR = 6;                        // so viele Entwürfe bleiben abrufbar
const KOPF = {
  'Content-Security-Policy': "default-src 'self' data: blob: 'unsafe-inline'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors maios://app",
  'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-cache'
};

class Entwurf {
  constructor({ shop }) { this.shop = shop; this.plaene = new Map(); this.nr = 0; }

  /** { stil, produkte, folge, wunsch, stimme } → { adresse, stueck, musik: ob welche läuft, produkte, gefaerbt, texte, schreibbar: [Namen der Texte, die der Texthelfer schreiben darf], bild: was zu sehen ist, erzaehlt: [Sätze, die dazu erzählt werden] } */
  async mache({ stil, produkte, folge, wunsch, stimme }) {
    const plan = await plane({ stil, produkte, folge, wunsch, stimme: !!stimme, sage: async () => null, liste: this.shop.liste(), seite: async (p) => `/studio/seiten/${p.id}` });
    const nr = `${++this.nr}.json`;
    this.plaene.set(nr, JSON.stringify(plan.cfg));
    for (const alt of [...this.plaene.keys()].slice(0, -MEHR)) this.plaene.delete(alt);
    return {
      adresse: `${BUEHNE}${plan.vorlage}${plan.vorlage.includes('?') ? '&' : '?'}cfg=/auftrag/${nr}`, stueck: plan.stueck, musik: !!plan.musik, produkte: plan.produkte, gefaerbt: plan.gefaerbt, texte: plan.texte,
      schreibbar: schreibbar(stil, plan.texte.map((t) => t.name)), bild: imBild(stil, plan.cfg), erzaehlt: erzaehlt(plan.texte)
    };
  }

  /** Antwort auf eine Anfrage an maios://buehne/… */
  async liefere(anfrage) {
    const { pathname: pfad, searchParams } = new URL(anfrage.url), ton = searchParams.get('ton'), plan = /^\/auftrag\/(\d+\.json)$/.exec(pfad);
    const gib = (inhalt, art) => new Response(inhalt, { headers: { ...KOPF, 'Content-Type': TYPEN[art] || 'application/octet-stream' } });
    try {
      if (plan) return gib(this.plaene.get(plan[1]) ?? await Promise.reject(new Error('vergessen')), '.json');
      if (pfad === '/products.json') return gib(JSON.stringify(this.shop.liste()), '.json');
      const datei = stilDatei(pfad, null), art = path.extname(datei).toLowerCase(), roh = await fsp.readFile(datei);
      if (!ton && art !== '.html') return gib(roh, art);
      const text = ton ? faerbeDatei(roh.toString('utf8'), ton, pfad) : roh.toString('utf8');
      return gib(art === '.html' ? text.replace(/<\/body>|$/, '<script src="/studio/buehne.js"></script>$&') : text, art);
    } catch { return new Response(`fehlt: ${pfad}`, { status: 404, headers: KOPF }); }
  }
}

module.exports = { Entwurf, BUEHNE };
