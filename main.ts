// NOVA DRIFT — the entry program (Node 22, standard library only).
//
// It hands the game in: it copies this repository's game/ (plain static files a
// desktop browser loads offline — game/index.html and its ES modules, no library and
// no network request) and screenshots/ into the output directory, then writes
// /output/dossier.json with the vendored make.fun library, the summary the judge reads.
//
//   node main.ts                       build into $MAKEFUN_OUTPUT_DIR, or /output
//   node main.ts --check               build into a throwaway directory and report
//                                      every gate problem found, without writing output
//   node main.ts --summary             build, then print the entry's file/byte summary
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const args = new Set(process.argv.slice(2));
const wantCheck = args.has('--check');
const wantSummary = args.has('--summary');
const outDir = wantCheck
  ? mkdtempSync(join(tmpdir(), 'nova-drift-check-'))
  : (process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

// The scorer's own caps (reference/gate.json): game/ is at most 993 entries and
// 48 MiB, screenshots/ at most 4 images of 256 KiB each, and the dossier text at
// most 160 KiB — the caps below refuse an entry the scorer would refuse.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function isPngOrJpeg(path: string): boolean {
  const head = readFileSync(path).subarray(0, 8);
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return head.equals(png) || (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff);
}

/** Walk a directory tree and return every entry's relative path and size. */
function walkTree(root: string): { path: string; bytes: number; isDir: boolean }[] {
  const found: { path: string; bytes: number; isDir: boolean }[] = [];
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop()!;
    const dir = rel === '' ? root : join(root, rel);
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
      const full = join(root, path);
      if (entry.isDirectory()) {
        found.push({ path, bytes: 0, isDir: true });
        stack.push(path);
      } else if (entry.isFile()) {
        found.push({ path, bytes: lstatSync(full).size, isDir: false });
      } else {
        found.push({ path, bytes: 0, isDir: false });
      }
    }
  }
  return found;
}

/**
 * Every problem this entry would fail the gate on, in plain words — the same ground
 * buildDossier checks, plus the checks it leaves to the scorer. Empty means valid.
 */
function findProblems(dir: string): string[] {
  const problems: string[] = [];
  const gameDir = join(dir, 'game');
  if (!existsSync(gameDir) || !statSync(gameDir).isDirectory()) {
    problems.push('game/ is missing or not a directory');
  } else {
    const entries = walkTree(gameDir);
    const files = entries.filter((e) => !e.isDir);
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (entries.length > 993) problems.push(`game/ has ${entries.length} files and directories (max 993)`);
    if (total > 50331648) problems.push(`game/ totals ${total} bytes (max 50331648)`);
    const index = files.find((f) => f.path === 'index.html');
    if (!index) problems.push('game/index.html is missing');
    else if (index.bytes > 1048576) problems.push(`game/index.html is ${index.bytes} bytes (max 1048576)`);
    for (const e of entries) {
      if (Buffer.byteLength(e.path) > 1000) problems.push(`game/${e.path}: path over 1000 bytes`);
    }
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir) || !statSync(shotsDir).isDirectory()) {
    problems.push('screenshots/ is missing or not a directory');
  } else {
    const shots = readdirSync(shotsDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.'))
      .map((e) => e.name)
      .sort();
    if (shots.length < 3 || shots.length > 4) problems.push(`screenshots/ has ${shots.length} images (need 3 or 4)`);
    for (const name of shots) {
      const path = join(shotsDir, name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) problems.push(`screenshots/${name}: bad name`);
      if (statSync(path).size > 262144) problems.push(`screenshots/${name} is over 256 KiB`);
      if (!isPngOrJpeg(path)) problems.push(`screenshots/${name} is neither PNG nor JPEG`);
    }
  }
  return problems;
}

function build(dir: string): boolean {
  mkdirSync(dir, { recursive: true });
  cpSync(join(here, 'game'), join(dir, 'game'), { recursive: true });
  mkdirSync(join(dir, 'screenshots'), { recursive: true });
  if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(dir, 'screenshots'), { recursive: true });
  try {
    writeFileSync(join(dir, 'dossier.json'), buildDossier(dir, caps));
  } catch (err) {
    if (err instanceof DossierError) {
      console.error(`main.ts: no dossier.json written: ${err.message}`);
      return false;
    }
    throw err;
  }
  return true;
}

function summary(dir: string): string {
  const gameEntries = walkTree(join(dir, 'game'));
  const gameFiles = gameEntries.filter((e) => !e.isDir);
  const gameBytes = gameFiles.reduce((sum, f) => sum + f.bytes, 0);
  const shots = readdirSync(join(dir, 'screenshots'), { withFileTypes: true })
    .filter((e) => e.isFile() && !e.name.startsWith('.'))
    .map((e) => e.name)
    .sort();
  const dossierBytes = statSync(join(dir, 'dossier.json')).size;
  return [
    'NOVA DRIFT — entry summary',
    `  game/: ${gameFiles.length} files, ${gameBytes.toLocaleString('en-US')} bytes`,
    `  screenshots/: ${shots.join(', ')}`,
    `  dossier.json: ${dossierBytes.toLocaleString('en-US')} bytes`,
    `  output: ${dir}`,
  ].join('\n');
}

const built = build(outDir);
const problems = built ? findProblems(outDir) : [];
if (wantCheck) {
  if (built && problems.length === 0) console.log(`--check: OK — entry is valid (${outDir})`);
  else {
    for (const p of problems) console.error(`--check: ${p}`);
    if (!built) console.error('--check: FAILED — dossier was not written');
    process.exitCode = 1;
  }
  rmSync(outDir, { recursive: true, force: true });
} else if (!built || problems.length > 0) {
  for (const p of problems) console.error(`main.ts: ${p}`);
  process.exitCode = 1;
} else if (wantSummary) {
  console.log(summary(outDir));
} else {
  console.log(`wrote ${outDir}/dossier.json`);
}
