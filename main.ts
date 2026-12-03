import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const repository = dirname(fileURLToPath(import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  // Keep the hand-in directory a clean projection of this repository on every run.
  mkdirSync(output, { recursive: true });
  for (const name of ['game', 'screenshots', 'dossier.json']) {
    rmSync(join(output, name), { recursive: true, force: true });
  }
  cpSync(join(repository, 'game'), join(output, 'game'), { recursive: true });
  cpSync(join(repository, 'screenshots'), join(output, 'screenshots'), { recursive: true });
  const dossier = buildDossier(output, caps);
  writeFileSync(join(output, 'dossier.json'), dossier);
  process.stdout.write(`EMBER GRAND PRIX dossier written to ${join(output, 'dossier.json')}\n`);
} catch (error) {
  const reason = error instanceof Error ? error.message : String(error);
  process.stderr.write(`Dossier build refused: ${reason}\n`);
  process.exitCode = 1;
}
