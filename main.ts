// DEEP CURRENT — entry hand-in program (Node 22, standard library only).
//
// The game itself is the static site under game/ (index.html + ES modules,
// fully offline). This program copies game/ and screenshots/ into the output
// directory (/output in the grader, $MAKEFUN_OUTPUT_DIR locally) and writes
// dossier.json with the vendored make.fun library so the judge can read the
// entry. Dotfiles are never copied: a stray .gitkeep or .DS_Store in the
// repo must not end up in the graded output.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Copy a directory tree, skipping every dotfile/dot-directory on the way.
function copyTreeSkippingDotfiles(from: string, to: string): number {
  mkdirSync(to, { recursive: true });
  let copied = 0;
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    if (entry.name.startsWith('.')) continue;
    const src = join(from, entry.name);
    const dst = join(to, entry.name);
    if (entry.isDirectory()) {
      copied += copyTreeSkippingDotfiles(src, dst);
    } else if (entry.isFile()) {
      cpSync(src, dst);
      copied += 1;
    }
  }
  return copied;
}

const gameFiles = copyTreeSkippingDotfiles(join(repoRoot, 'game'), join(outDir, 'game'));
let shotFiles = 0;
if (existsSync(join(repoRoot, 'screenshots'))) {
  shotFiles = copyTreeSkippingDotfiles(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'));
  // Fail loudly here rather than at the gate if a screenshot breaks the caps.
  const names = readdirSync(join(outDir, 'screenshots')).filter((n) => !n.startsWith('.'));
  if (names.length < 3 || names.length > 4) {
    console.error(`screenshots/: expected 3 or 4 images, found ${names.length}`);
    process.exitCode = 1;
  }
  for (const name of names) {
    const bytes = statSync(join(outDir, 'screenshots', name)).size;
    if (bytes > 262144) {
      console.error(`screenshots/${name}: ${bytes} bytes exceeds the 256 KiB cap`);
      process.exitCode = 1;
    }
  }
}

// The scorer's caps: dossier text budget, screenshot count/size, and the
// game/ tree limits. buildDossier refuses anything over them, so an entry
// that runs cleanly here is one the gate will accept.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, 'dossier.json'), dossier);
  const bytes = statSync(join(outDir, 'dossier.json')).size;
  console.log(`DEEP CURRENT handed in: ${gameFiles} game files, ${shotFiles} screenshots, dossier.json ${bytes} bytes.`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
