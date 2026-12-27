// Was die App aus dem Stil-Menü kann. Namen, Texte und Clips kommen aus Marketing/cgi/stilmenue; hier steht nur, welche Stile
// schon gebaut sind und wo einer in der App für mehr Produkte geht als im Menü.

const { STILE } = require('./plan.js');
const { HAUS } = require('./geschichte.js');
const { ROENTGEN } = require('./roentgen.js');
const { NUR } = require('./neue/reihe.js');

module.exports = {
  kann: Object.keys(STILE),
  passt: { duell: 'alle', mischen: 'alle', wasweare: 'alle', haus3d: HAUS },
  /** Stile mit mehreren Produkten, bei denen nicht jedes mitmachen kann. */
  nur: { roentgen: ROENTGEN, ...NUR },
  /** Länge der neuen Stile ohne Stimme in Sekunden, gemessen am Film für die Karte. */
  sek: {
    impasto: 18, watercolor: 18, 'vintage-collage': 17, 'rubber-hose': 17, 'cel-anime-80s': 17, 'urban-sketch': 18, 'gilded-illumination': 18, 'stained-glass': 17, 'pictogram-motion':
    17, 'silent-film': 16, 'crayon-book': 17, 'paper-lantern': 17, 'assembly-line-diagram': 23, microgame: 20, 'transit-map': 20, woodcut: 15, 'scratch-film': 17, chalkboard: 19,
    'thermal-camera': 17, 'circuit-board': 15, 'halftone-dossier': 22, 'flat-space-explainer': 20, 'stick-explainer': 19, 'pop-art': 14, 'one-line': 17, 'spy-titles': 17, blueprint:
    14, 'silhouette-rhythm': 17, 'midcentury-toon': 19, 'firefly-pointillism': 15, risograph: 16, 'manga-panels': 17, 'iso-infographic': 18, 'swiss-motion': 15, 'hologram-hud': 14,
    'isometric-picture-book': 20, 'art-deco': 15, engraving: 14, 'ascii-crt': 15, 'silkscreen-poster': 18, 'bauhaus-shapes': 14
  }
};
