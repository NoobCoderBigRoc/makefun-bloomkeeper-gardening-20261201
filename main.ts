// BLOOMKEEPER — hand-in program for the make.fun gardening bounty.
//
// What this program does, in plain terms:
//   1. mirror the playable garden (game/) into the output folder,
//   2. mirror the maker's screenshots (screenshots/) next to it,
//   3. ask the vendored make.fun library to summarise both into
//      dossier.json, the single file the blind judge reads.
//
// It uses only the Node 22 standard library, touches no network, and
// writes exactly the same bytes on every run, as the grader requires.
// Local check:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputRoot = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's own limits, restated here so a bad entry fails loudly
// on my machine instead of silently inside the grader.
const gateCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTreeIntoOutput(folderName: string): void {
  const from = join(repoRoot, folderName);
  const into = join(outputRoot, folderName);
  mkdirSync(into, { recursive: true });
  if (existsSync(from)) {
    cpSync(from, into, { recursive: true });
  }
}

mkdirSync(outputRoot, { recursive: true });
copyTreeIntoOutput('game');
copyTreeIntoOutput('screenshots');

try {
  const dossierBytes = buildDossier(outputRoot, gateCaps);
  writeFileSync(join(outputRoot, 'dossier.json'), dossierBytes);
  const byteCount = dossierBytes.length.toLocaleString('en-US');
  console.log(`BLOOMKEEPER handed in: dossier.json (${byteCount} bytes) -> ${outputRoot}`);
} catch (problem) {
  if (problem instanceof DossierError) {
    console.error(`BLOOMKEEPER refused by the dossier gate: ${problem.message}`);
    process.exitCode = 1;
  } else {
    throw problem;
  }
}
