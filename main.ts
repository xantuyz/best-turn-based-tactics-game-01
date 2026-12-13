// Lantern Tide hand-in program: copies game/ and screenshots/ to the output and writes the dossier.
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function countEntries(dir: string): { entries: number; bytes: number } {
  let entries = 0;
  let bytes = 0;
  for (const name of readdirSync(dir).sort()) {
    const path = join(dir, name);
    const info = statSync(path);
    entries++;
    if (info.isDirectory()) {
      const sub = countEntries(path);
      entries += sub.entries;
      bytes += sub.bytes;
    } else {
      bytes += info.size;
    }
  }
  return { entries, bytes };
}

function main(): void {
  const root = dirname(fileURLToPath(import.meta.url));
  const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';
  for (const required of ['game/index.html', 'screenshots']) {
    if (!existsSync(join(root, required))) {
      console.error('Lantern Tide hand-in: missing ' + required + ' in the repository.');
      process.exit(1);
    }
  }
  const shots = readdirSync(join(root, 'screenshots')).filter((n) => !n.startsWith('.')).sort();
  if (shots.length < 3 || shots.length > 4) {
    console.error('Lantern Tide hand-in: screenshots/ must hold 3 or 4 images, found ' + shots.length + '.');
    process.exit(1);
  }
  let dossier: Uint8Array;
  try {
    dossier = buildDossier(root, CAPS);
  } catch (error) {
    if (error instanceof DossierError) {
      console.error('Lantern Tide hand-in: dossier refused (' + error.code + '): ' + error.message);
      process.exit(1);
    }
    throw error;
  }
  mkdirSync(out, { recursive: true });
  for (const name of ['game', 'screenshots']) {
    rmSync(join(out, name), { recursive: true, force: true });
    cpSync(join(root, name), join(out, name), { recursive: true });
  }
  writeFileSync(join(out, 'dossier.json'), dossier);
  const game = countEntries(join(root, 'game'));
  console.log(
    'Lantern Tide handed in: game/ ' + game.entries + ' entries, ' + game.bytes + ' bytes; ' +
    shots.length + ' screenshots; dossier.json ' + dossier.length + ' bytes -> ' + out,
  );
}

main();
