// A working turkey-run-game-01 entry (Node 22, standard library only): the game is this directory's
// game/ folder, plain static files a desktop browser loads offline (game/index.html and its ES
// modules, no library and no network request), and the program hands it in. It copies game/ and
// screenshots/ from beside this file to /output and writes /output/dossier.json, the summary the
// judge reads, with the vendored make.fun library. A starting point, not a winner: Turkey Dodge, a
// plain 2D canvas game where a turkey dodges the carving knives falling at it and catches corn, with a
// title screen, score, lives and levels, game over and restart, flat colours and no sound. Build your
// own turkey escape game (any genre: a runner, stealth, an arcade game; any library you vendor under
// game/, or none), put your 3 or 4 PNG or JPEG screenshots
// in screenshots/ (the first by name is the cover) and run it.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

// Entry notes: The Great Gobble Escape is the game submitted by this hand-in.
// This script copies the playable game/ tree and this entry's three JPG screenshots
// into the output directory, then writes dossier.json from those copied files.
// The screenshots are 1-start.jpg (cover), 2-play.jpg and 3-end.jpg: three of the
// four allowed images, each limited to 256 KiB. The dossier source-text budget is
// 163840 UTF-8 bytes; the complete serialized dossier must fit within 4 MiB.

import { readdirSync, statSync } from 'node:fs';
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps (reference/gate.json): only text_max_bytes shapes the bytes; the others refuse an entry the
// scorer would refuse (more than 4 screenshots or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, in all, or a path under game/ over 1000 bytes: game/ counts beside /output's own 1000-entry cap, its
// screenshots/ and dossier.json).
writeFileSync(
  join(out, 'dossier.json'),
  buildDossier(out, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
    game_path_max_bytes: 1000,
  }),
);

// Verify the three screenshots at their final hand-in paths after writing the dossier.
const handedInScreenshots = readdirSync(join(here, 'screenshots'));
for (const name of handedInScreenshots) {
  const screenshotPath = join(out, 'screenshots', name);
  if (!existsSync(screenshotPath)) throw new Error(`Missing handed-in screenshot: ${name}`);
  const screenshot = statSync(screenshotPath);
  if (!screenshot.isFile() || screenshot.size > 256 * 1024) {
    throw new Error(`Handed-in screenshot must be a file within 256 KiB: ${name}`);
  }
}
console.log(`The Great Gobble Escape: handed in ${handedInScreenshots.length} screenshots (verified within 256 KiB each).`);
