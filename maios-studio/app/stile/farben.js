// Farbwelten: je Produkt zwei bis drei passende, dann die übrigen, damit zwei Videos nicht gleich aussehen.
// akz trägt weiße Schrift, hell ist ein heller Verlauf, kraft eine satte Fläche, tief ein dunkler Grund.

const WELTEN = {
  tomate: { akz: '#C23A2B', hell: ['#FCF4EF', '#F1DDD2'], kraft: '#E4573D', tief: '#2A100C', licht: '#FFB199' },
  petrol: { akz: '#0E6A68', hell: ['#EFF6F4', '#D5E7E3'], kraft: '#148F8A', tief: '#07211F', licht: '#8FE3DA' },
  blau: { akz: '#2355C4', hell: ['#F0F4FC', '#D8E3F5'], kraft: '#3A6FE0', tief: '#0B1630', licht: '#A9C4FF' },
  himmel: { akz: '#0B6A92', hell: ['#EEF7FB', '#D2E7F1'], kraft: '#2A9BC9', tief: '#081E2A', licht: '#9FDDF7' },
  gruen: { akz: '#2F7A34', hell: ['#F2F7EE', '#DBE8D3'], kraft: '#4B9E48', tief: '#0E200F', licht: '#B6E3A6' },
  ocker: { akz: '#9A5700', hell: ['#FCF6EA', '#F1E2C4'], kraft: '#E2A03A', tief: '#241804', licht: '#FFD98C' },
  rosa: { akz: '#B4346A', hell: ['#FCF2F5', '#F3DCE5'], kraft: '#D9578C', tief: '#2A0D1A', licht: '#FFB3CF' },
  violett: { akz: '#6A45B4', hell: ['#F6F2FC', '#E3D9F3'], kraft: '#8763D6', tief: '#170E2B', licht: '#CDB6FF' },
  sand: { akz: '#B83A0B', hell: ['#F5F2EC', '#E8E1D5'], kraft: '#D8703F', tief: '#1D1712', licht: '#F2C3A0' }
};

const WAHL = {
  56: ['himmel', 'tomate', 'petrol'], 57: ['petrol', 'rosa', 'sand'], 58: ['sand', 'petrol'], 59: ['petrol', 'violett'], 60: ['ocker', 'sand'], 61: ['blau', 'sand'], 62: ['sand', 'blau'],
  63: ['blau', 'tomate'], 65: ['gruen', 'petrol'], 68: ['blau', 'violett'], 69: ['blau', 'himmel'], 71: ['sand', 'blau'], 76: ['tomate', 'gruen'], 77: ['tomate', 'gruen', 'petrol'],
  78: ['ocker', 'blau'], 80: ['himmel', 'petrol'], 81: ['violett', 'rosa'], 83: ['violett', 'himmel'], 84: ['rosa', 'himmel'], 85: ['ocker', 'gruen'], 86: ['tomate', 'sand'],
  87: ['ocker', 'sand'], 90: ['tomate', 'petrol'], 91: ['himmel', 'violett'], 92: ['rosa', 'sand', 'petrol'], 93: ['tomate', 'himmel'], 95: ['petrol', 'ocker'], 96: ['violett', 'blau'],
  97: ['rosa', 'blau'], 98: ['blau', 'sand'], 99: ['rosa', 'violett'], 100: ['himmel', 'blau'], 101: ['petrol', 'tomate'], 103: ['blau', 'tomate'], 105: ['himmel', 'tomate'],
  106: ['violett', 'rosa'], 107: ['ocker', 'gruen'], 108: ['ocker', 'tomate'], 110: ['ocker', 'blau'], 111: ['petrol', 'blau'], 112: ['ocker', 'tomate'], 113: ['ocker', 'blau'],
  114: ['violett', 'rosa'], 115: ['rosa', 'violett'], 116: ['sand', 'gruen'], 117: ['petrol', 'sand'], 118: ['sand', 'blau'], 119: ['ocker', 'gruen'], 120: ['tomate', 'rosa']
};

/** Wünschbare Farben: Name, Farbton im OKLCH-Kreis, passende Farbwelt und das Farbfeld im Fenster „Anpassen“. */
const WUNSCH = {
  rot: { name: 'Rot', ton: 27, welt: 'tomate', feld: '#C23A2B' }, orange: { name: 'Orange', ton: 55, welt: 'sand', feld: '#DE6B1F' }, gelb: { name: 'Gelb', ton: 92, welt: 'ocker', feld: '#E3B02C' },
  gruen: { name: 'Grün', ton: 145, welt: 'gruen', feld: '#3E9443' }, tuerkis: { name: 'Türkis', ton: 195, welt: 'petrol', feld: '#148F8A' }, blau: { name: 'Blau', ton: 258, welt: 'blau', feld: '#2F62D9' },
  violett: { name: 'Violett', ton: 298, welt: 'violett', feld: '#7A53CC' }, rosa: { name: 'Rosa', ton: 352, welt: 'rosa', feld: '#D9578C' }
};

/** Farbwelt für die Vorlagen-Stile: erst die, die zum Produkt passen, dann alle anderen. */
function farbwelt(x, id = x.p && x.p.id) {
  const w = WUNSCH[x.wunsch.farbe];
  if (w) return WELTEN[w.welt];
  const eigen = WAHL[id] || ['sand', 'blau', 'petrol'];
  return WELTEN[x.wunsch.farbe === 'original' ? eigen[0] : x.wahl('farbe', [...eigen, ...Object.keys(WELTEN).filter((n) => !eigen.includes(n))])];
}

/**
 * Die gemalten Stile werden im Farbkreis gedreht (kern/farbton.js). leit ist der Farbton, der im Bild den Ton angibt, gemessen an fertigen
 * Bildern; ausser bleibt, wie es ist (Haut, Obst, Fell); karten ersetzt die acht Drehungen, wo der Stil fast grau ist oder nicht alles verträgt.
 */
const KREIS = [0, 45, 90, 135, 180, 225, 270, 315].map((dreh) => ({ dreh }));
const getoent = (...toene) => [{ dreh: 0 }, ...toene.map((t) => ({ toene: t }))];
const HAUT = ['#F2B49E', '#D58F9C', '#94517F', '#A35F86', '#B87392', '#EFE2F6', '#3B57D6', '#7FA3FF'];
const MALFARBE = {
  impasto: { leit: 187, ausser: ['#E8412F', '#8E1626', '#FF9A6E'] }, watercolor: { leit: 277, karten: [0, 330, 30, 300, 60].map((dreh) => ({ dreh })) }, 'vintage-collage': { leit: 87 },
  'rubber-hose': { leit: 92, karten: getoent([75, .05], [255, .045], [150, .035], [15, .04]) }, 'cel-anime-80s': { leit: 287, ausser: HAUT }, 'urban-sketch': { leit: 82 },
  'gilded-illumination': { leit: 267 }, 'stained-glass': { leit: 302 }, 'pictogram-motion': { leit: 265 }, 'silent-film': { leit: 97, karten: getoent([75, .05], [255, .045], [150, .035], [15, .04]) },
  'crayon-book': { leit: 287 }, 'paper-lantern': { leit: 267 }, 'one-line': { leit: 82 }, blueprint: { leit: 257 }, engraving: { leit: 82 }, 'swiss-motion': { leit: 27 }, 'bauhaus-shapes': { leit: 82 },
  'pop-art': { leit: 87 }, 'hologram-hud': { leit: 237 }, 'ascii-crt': { leit: 232 }, 'firefly-pointillism': { leit: 152 }, 'art-deco': { leit: 82 }, risograph: { leit: 95 }, 'manga-panels': { leit: 27 },
  'midcentury-toon': { leit: 70 }, 'spy-titles': { leit: 30 }, 'silhouette-rhythm': { leit: 305 }, 'iso-infographic': { leit: 132 }, 'isometric-picture-book': { leit: 87 }, 'stick-explainer': { leit: 27 },
  'flat-space-explainer': { leit: 277 }, 'halftone-dossier': { leit: 87 }, 'circuit-board': { leit: 150 }, 'thermal-camera': { leit: 297 }, chalkboard: { leit: 167 }, 'scratch-film': { leit: 95 }, woodcut: { leit: 30 },
  'silkscreen-poster': { leit: 82 }, 'transit-map': { leit: 17 }, microgame: { leit: 297 }, 'assembly-line-diagram': { leit: 77 }
};
// Die Vorlagen mit fast schwarzem oder fast weißem Grund: grund tönt ihn, dreh wechselt die Schmuckfarbe. Gold auf Nachtblau, Minze auf Tanne …
const GRUND = [{ dreh: 0 }, { dreh: 0, grund: 262 }, { dreh: 90, grund: 172 }, { dreh: 270, grund: 352 }, { dreh: 0, grund: 150 }, { dreh: 180, grund: 290 }, { dreh: 315, grund: 25 }, { dreh: 120, grund: 215 }];
for (const n of ['ausbruch', 'route', 'knopf', 'edel', 'katalog', 'zerlegt', 'cutaway', 'wasweare', 'vision']) MALFARBE[n] = { leit: 82, karten: GRUND, grund: true };
for (const n of ['liste', 'ring', 'roentgen', 'haus3d', 'anleitung']) MALFARBE[n] = { leit: 40, karten: GRUND, grund: true };
MALFARBE.cutaway.ausser = ['#FF00FF', '#FFF4E6', '#2A2118', '#FFF1DD', '#FFFFFF'];   // damit stellt die Vorlage frei; die Lampen bleiben, sonst färben sie das Produkt
MALFARBE.haus3d.ausser = ['#FFFAF0', '#CBBCA2', '#FFF0DA', '#F3ECE0', '#FFF3E2', '#F3F3F0', '#EAF7FF', '#BFE6FF'];   // Lampen und das weiße Gehäuse des Repeaters, aus demselben Grund
MALFARBE.akte = { leit: 62 };
// Im Pixel-Spiel wechseln Akzent und Tapete; Haut, Haar, Fell, Holz, Stein, Erde, Pflanzen, Himmel, Gold, Rot und die Lebensbalken behalten ihre Farben
MALFARBE.pixelspiel = { leit: 40, ausser: '7A3B2E A85C43 D58B65 F2B68C FFD9B5 E88570 E9969A 1F1417 3A2226 5C3632 87523F B87C55 331C16 4E2C1E 70432A 965F3A BD8350 E0AF78 2A2226 46363A 6A504E 8C6D63 B2917F 8F877C B5AC9E D2C9BA 241A1C 37272A 4C3737 67504B D9CDB4 16302C 25503F 3C7A4C 6BA856 ADD36F 1A2440 2A3D6B 3F62A0 6D94CC A9C8EA 0B0E1C 121830 1C2749 2C3D6C 4A6096 B9C8EA E9F0FF CBD8F5 7CC6E8 C6F0FF 090B14 8E1F1B D63A2C FF4A38 5BEB74 6B4310 A8701A DDA427 FFD554 FFF2B4'.split(' ').map((f) => `#${f}`) };
/** Wie dieses Video umgefärbt wird, oder null für die Farben aus dem Menü. */
function farbton(stil, x) {
  const m = MALFARBE[stil], w = WUNSCH[x.wunsch.farbe];
  if (!m || x.wunsch.farbe === 'original') return null;
  const karten = m.karten || KREIS, grau = karten.some((k) => k.toene);
  const k = w ? (grau ? { toene: [w.ton, .05] } : { dreh: Math.round((w.ton - m.leit + 720) % 360), ...(m.grund && { grund: w.ton }) }) : x.wahl('farbe', karten);
  return k.dreh || k.toene || k.grund ? { ...k, ...(m.ausser && { ausser: m.ausser }) } : null;
}

module.exports = { WELTEN, WAHL, WUNSCH, MALFARBE, farbwelt, farbton };
