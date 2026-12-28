// Produktliste: die mitgelieferte products.json, dazu Preis, Bestand und Lieferzeit frisch aus dem Shop.

const fs = require('node:fs');
const { farbenVon } = require('../stile/hilfen.js');

const ADRESSE = 'https://maiosshop.com/products.json';

class Shop {
  /** liste: Pfad der mitgelieferten Liste, inhalte: Texte je Produkt. Nur Produkte mit Texten gibt es im Menü. */
  constructor({ ablage, hole, liste, inhalte }) {
    Object.assign(this, { ablage, hole, inhalte });
    this.grund = JSON.parse(fs.readFileSync(liste, 'utf8'));
  }

  /** Vollständige Liste für den Drehplan. */
  liste() {
    const frisch = (this.ablage.lies().shop || {}).produkte;
    return this.grund.map((p) => {
      if (!frisch) return p;
      const f = frisch[p.id];
      return f ? { ...p, ...f, fehltImShop: false } : { ...p, fehltImShop: true };
    });
  }

  /** Was die Oberfläche braucht: nur Lieferbares, Produkte, die es im Shop noch nicht gibt, sind gekennzeichnet. */
  menue() {
    return this.liste().filter((p) => this.inhalte[p.id] && p.inStock !== false)
      .map((p) => ({ id: p.id, name: p.name, wort: this.inhalte[p.id].wort, art: p.category, farben: farbenVon(p), suche: (p.tags || []).join(' '), fehlt: !!p.fehltImShop }));
  }

  /** Der Shop schläft manchmal, deshalb mit langer Geduld. */
  async frische() {
    const a = await this.hole(ADRESSE, { signal: AbortSignal.timeout(90000) });
    if (!a.ok) throw new Error(`Shop antwortet mit ${a.status}`);
    const roh = await a.json();
    if (!Array.isArray(roh) || roh.length < 5) throw new Error('Unerwartete Antwort vom Shop');
    const produkte = Object.fromEntries(roh.filter((p) => Number(p.price) > 0)
      .map((p) => [p.id, { price: Number(p.price), inStock: p.inStock !== false, ...(typeof p.shippingTime === 'string' ? { shippingTime: p.shippingTime } : {}) }]));
    await this.ablage.schreib({ shop: { stand: new Date().toISOString(), produkte } });
    return this.menue();
  }
}

module.exports = { Shop };
