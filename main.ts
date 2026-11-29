// main.ts — the entrypoint: hand the game in. It copies game/ and
// screenshots/ from beside this file into /output (or $MAKEFUN_OUTPUT_DIR
// outside the grader) and writes /output/dossier.json with buildDossier
// from the vendored make.fun library. Node 22, standard library only.
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes;
// the rest refuse an entry the scorer would refuse, so a local run fails
// here first, where the message can be read.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, err));
  process.exitCode = 1;
}

/**
 * Every refusal buildDossier would make of the copied tree, one line each.
 * buildDossier stops at its first refusal; this walks the whole tree so a
 * single run lists all of them. It reads only listings and each
 * screenshot's first bytes.
 */
function refusalReport(dir: string, err: Error): string {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  const shotsDir = join(dir, 'screenshots');

  // game/: plain files only, within the file/byte caps, index.html present.
  let entries = 0;
  let bytes = 0;
  const stack = [gameDir];
  let indexBytes = -1;
  while (stack.length > 0) {
    const d = stack.pop()!;
    let listing;
    try {
      listing = readdirSync(d, { withFileTypes: true });
    } catch {
      found.push(`dossier: ${d} cannot be read`);
      continue;
    }
    for (const e of listing) {
      const path = join(d, e.name);
      const rel = path.slice(gameDir.length + 1);
      entries++;
      if (Buffer.byteLength(rel) > 1000) found.push(`dossier cap: game/${rel} is a path over 1000 bytes`);
      const st = lstatSync(path);
      if (st.isDirectory()) stack.push(path);
      else if (st.isFile()) {
        bytes += st.size;
        if (rel === 'index.html') indexBytes = st.size;
      } else {
        found.push(`dossier: game/${rel} is a symbolic link or special file`);
      }
    }
  }
  if (entries > 993) found.push(`dossier cap: game/ has ${entries} files and directories (max 993)`);
  if (bytes > 50331648) found.push(`dossier cap: game/'s files come to ${bytes} bytes (max 50331648)`);
  if (indexBytes < 0) found.push('dossier: game/index.html is missing');
  else if (indexBytes > 1048576) found.push(`dossier cap: game/index.html is ${indexBytes} bytes (max 1048576)`);

  // screenshots/: 1..4 PNG or JPEG files, each within the size cap.
  let shots: string[] = [];
  try {
    shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
  } catch {
    found.push('dossier: screenshots/ is missing or not a directory');
  }
  if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
  if (shots.length > Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES)) {
    found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
  }
  const pngMagic = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  for (const name of shots) {
    if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
      found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
    }
    const size = lstatSync(join(shotsDir, name)).size;
    if (size > Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES)) {
      found.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
    }
    const head = readFileSync(join(shotsDir, name)).subarray(0, 8);
    if (!head.equals(pngMagic) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
      found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }

  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} ${found.length === 1 ? 'reason' : 'reasons'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
