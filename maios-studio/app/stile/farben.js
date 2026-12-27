// Farbwelten: je Produkt zwei bis drei passende, die Saat wechselt durch, damit zwei Videos nicht gleich aussehen.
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

const farbwelt = (id, saat = 1) => { const w = WAHL[id] || ['sand', 'blau', 'petrol']; return WELTEN[w[(saat - 1) % w.length]]; };

module.exports = { WELTEN, WAHL, farbwelt };
