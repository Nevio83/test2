// Was die App aus dem Stil-Menü kann. Namen, Texte und Clips kommen aus Marketing/cgi/stilmenue; hier steht, welche Stile gebaut sind
// und wie viele Produkte man für einen aussuchen kann. Jeder Stil geht mit jedem lieferbaren Produkt.

const { STILE } = require('./plan.js');
const { WUNSCH } = require('./farben.js');

module.exports = {
  kann: Object.keys(STILE),
  /** Stile, die mehrere Produkte zeigen, und wie viele man davon selbst bestimmen kann; den Rest sucht die App dazu. Alle anderen zeigen eins. */
  mehrere: { roentgen: 3, katalog: 4, liste: 5, ring: 3, vision: 4, 'transit-map': 4, microgame: 4, 'assembly-line-diagram': 4, 'silkscreen-poster': 4 },
  /** Was sich im Fenster „Anpassen“ einstellen lässt. */
  farben: Object.fromEntries(Object.entries(WUNSCH).map(([k, { name, feld }]) => [k, { name, feld }])),
  musik: require('../oberflaeche/musik/index.json'),
  /** Länge der neuen Stile ohne Stimme in Sekunden, gemessen am Film für die Karte. */
  sek: {
    impasto: 18, watercolor: 18, 'vintage-collage': 17, 'rubber-hose': 17, 'cel-anime-80s': 17, 'urban-sketch': 18, 'gilded-illumination': 18, 'stained-glass': 17, 'pictogram-motion':
    17, 'silent-film': 16, 'crayon-book': 17, 'paper-lantern': 17, 'assembly-line-diagram': 23, microgame: 20, 'transit-map': 20, woodcut: 15, 'scratch-film': 17, chalkboard: 19,
    'thermal-camera': 17, 'circuit-board': 15, 'halftone-dossier': 22, 'flat-space-explainer': 20, 'stick-explainer': 19, 'pop-art': 14, 'one-line': 17, 'spy-titles': 17, blueprint:
    14, 'silhouette-rhythm': 17, 'midcentury-toon': 19, 'firefly-pointillism': 15, risograph: 16, 'manga-panels': 17, 'iso-infographic': 18, 'swiss-motion': 15, 'hologram-hud': 14,
    'isometric-picture-book': 20, 'art-deco': 15, engraving: 14, 'ascii-crt': 15, 'silkscreen-poster': 18, 'bauhaus-shapes': 14
  }
};
