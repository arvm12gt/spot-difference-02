// TWIN ATLAS — Mirror-Mark Hunt: hand-in program (Node 22, stdlib only).
//
// The game itself is the static site under game/ (index.html + ES modules,
// no network, no build step). This program copies game/ and screenshots/
// beside it into /output — or MAKEFUN_OUTPUT_DIR outside the grader — and
// writes /output/dossier.json with the vendored make.fun library, exactly
// as the scorer will rebuild it. Run locally:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The caps the scorer enforces; refusing here, loudly, beats a silent zero.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function handIn(): void {
  mkdirSync(out, { recursive: true });
  cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
  mkdirSync(join(out, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) {
    cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
  }
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`twin-atlas: game/, screenshots/ and dossier.json written to ${out}`);
}

try {
  handIn();
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`twin-atlas: dossier refused — ${err.message}`);
    console.error('Check screenshot count/size (3-4, each at most 256 KiB) and game/ file caps, then re-run.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
