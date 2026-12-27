// Clips für die Karten der neuen Stile: Jeder Stil entsteht einmal als ganzer Film, dann wird er verkleinert und stumm abgelegt.
//   node werkzeug/vorschau.mjs              fehlende Clips
//   node werkzeug/vorschau.mjs impasto      diesen Clip neu
//   Option: --filme <ordner>                fertige Filme von dort nehmen (<ordner>/<stil>.mp4), statt zu rechnen
// Braucht ffmpeg. Unter Linux ohne Bildschirm mit xvfb-run -a starten.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const req = createRequire(import.meta.url), wurzel = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const { STILMENUE } = req(path.join(wurzel, 'app/kern/pfade.js')), ziel = path.join(wurzel, 'app/oberflaeche/vorschau');
globalThis.window = {};
req(path.join(STILMENUE, 'neue-stile.js'));

/** Welches Produkt auf der Karte zu sehen ist, damit nicht überall dasselbe steht. Ohne Eintrag wählt die App selbst. */
const PRODUKT = {
  'rubber-hose': 76, 'pop-art': 80, 'one-line': 71, 'cel-anime-80s': 62, 'urban-sketch': 93, 'spy-titles': 103, 'halftone-dossier': 112, 'thermal-camera': 81, 'paper-lantern': 87,
  blueprint: 110, 'silhouette-rhythm': 114, 'midcentury-toon': 86, 'firefly-pointillism': 113, risograph: 63, 'manga-panels': 56, 'iso-infographic': 96, 'crayon-book': 83, 'swiss-motion': 60,
  'silent-film': 68, 'hologram-hud': 58, 'isometric-picture-book': 116, 'gilded-illumination': 78, 'circuit-board': 69, impasto: 85, 'pictogram-motion': 105, woodcut: 108, 'art-deco': 92,
  'stick-explainer': 105, 'stained-glass': 114, 'flat-space-explainer': 77, engraving: 57, 'ascii-crt': 61, watercolor: 83, 'bauhaus-shapes': 99, 'scratch-film': 78, 'vintage-collage': 107, chalkboard: 91
};

const arg = process.argv.slice(2), o = arg.indexOf('--filme'), filme = o >= 0 ? path.resolve(arg.splice(o, 2)[1]) : null;
const lauf = (befehl, a, env) => { const e = spawnSync(befehl, a, { stdio: ['ignore', 'ignore', 'inherit'], env: { ...process.env, ...env } }); if (e.status !== 0) throw new Error(`${path.basename(befehl)} endete mit ${e.status}`); };
fs.mkdirSync(ziel, { recursive: true });
for (const id of arg.length ? arg : window.NEUE.map((s) => s.id).filter((s) => !fs.existsSync(path.join(ziel, `${s}.mp4`)))) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'maios-vorschau-')), clip = path.join(ziel, `${id}.mp4`);
  let film = filme && path.join(filme, `${id}.mp4`);
  if (!film) {
    fs.writeFileSync(path.join(tmp, 'auftrag.json'), JSON.stringify({ stil: id, produkte: PRODUKT[id] ? [PRODUKT[id]] : [], stimme: 'ohne', saat: 1, liste: path.join(wurzel, '../products.json'), grafik: false }));
    lauf(process.execPath, [path.join(wurzel, 'app/kern/meister.js'), path.join(tmp, 'auftrag.json')], { MAIOS_ELECTRON: req('electron'), MAIOS_SCHALTER: process.platform === 'linux' ? '--no-sandbox' : '' });
    film = path.join(tmp, 'film.mp4');
  }
  lauf('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', film, '-t', '18', '-an', '-vf', 'fps=15,scale=360:640:flags=lanczos', '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '29', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', clip]);
  lauf('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-ss', '2', '-i', clip, '-frames:v', '1', '-q:v', '4', clip.replace(/mp4$/, 'jpg')]);
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log(`✅ ${id} ${Math.round(fs.statSync(clip).size / 1024)} KB`);
}
