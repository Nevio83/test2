// ESLint Flat Config (ESLint 9+).
// Fokus: echte Bugs fangen (z. B. doppelte Object-Keys — genau so ein Bug hatte
// einmal die Bestell-Metadaten überschrieben), ohne den Legacy-Code mit Stil-/
// Umgebungs-Rauschen zu überfluten.
const js = require('@eslint/js');

module.exports = [
  {
    ignores: [
      'node_modules/**',
      // Arbeitskopien paralleler Sitzungen. Ohne diese Zeile prueft ESLint den
      // gesamten Shop ein zweites Mal — mitsamt der Ordner, die oben bewusst
      // ausgenommen sind (die Muster dort greifen nur auf oberster Ebene).
      '.claude/**',
      'Marketing/**',
      'graphify-out/**',
      'design_handoff_*/**',
      'Claude design review-handoff/**',
      // Fertig gebaute Fassungen der Windows-Apps
      'maios-studio/bau/**',
      'maios-werkstatt/bau/**',
      'maios-werkstatt/oberflaeche/fertig/**',
      '**/*.min.js'
    ]
  },
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2022,
      // Code läuft teils in Node (Backend), teils im Browser (Frontend) —
      // daher Umgebungs-Checks aus, damit `no-undef` keine Falschmeldungen wirft.
      sourceType: 'commonjs'
    },
    rules: {
      'no-dupe-keys': 'error',
      'no-dupe-args': 'error',
      'no-duplicate-case': 'error',
      'no-unreachable': 'error',
      'no-cond-assign': 'error',
      'no-undef': 'off',
      'no-unused-vars': 'off',
      'no-empty': 'warn',
      'no-constant-condition': ['warn', { checkLoops: false }]
    }
  },
  {
    // .mjs-Skripte (free-claude, ask-free) nutzen import/export. Muss NACH dem
    // Block oben stehen, sonst überschreibt dessen sourceType 'commonjs' das hier.
    files: ['**/*.mjs', 'maios-studio/app/oberflaeche/**/*.js', 'maios-studio/app/stile/leinwand/**/*.js'],
    languageOptions: { sourceType: 'module' }
  },
  {
    files: ['maios-werkstatt/oberflaeche/**/*.{js,jsx}'],
    languageOptions: { sourceType: 'module', parserOptions: { ecmaFeatures: { jsx: true } } }
  }
];
