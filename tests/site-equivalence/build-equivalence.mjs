// Build-equivalence check: does docsy.dev publish the same files under this
// checkout's theme as under the theme of its merge base with REF?
//
//   npm run test:build-equivalence -- --base REF
//
// Exits non-zero, naming the files, when any differs; the comparison and its
// gates are lib/build-equivalence.mjs. The builds and their logs stay under
// tmp/build-equivalence/.

import { execFileSync, execSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { repoRoot } from '../fixture-site/lib/build-site.mjs';
import { compareThemes } from './lib/build-equivalence.mjs';

const { base } = parseArgs({ options: { base: { type: 'string' } } }).values;
if (!base) {
  console.error('Usage: npm run test:build-equivalence -- --base REF');
  process.exit(2);
}

const out = path.join(repoRoot, 'tmp/build-equivalence');
const mergeBaseTree = path.join(out, 'merge-base');
rmSync(out, { recursive: true, force: true });
mkdirSync(mergeBaseTree, { recursive: true });

const mergeBase = execFileSync('git', ['merge-base', base, 'HEAD'], {
  cwd: repoRoot,
  encoding: 'utf8',
}).trim();
console.log(`Base theme: ${mergeBase}, the merge base of ${base} and HEAD`);
// The theme mounts Bootstrap and Font Awesome from its own node_modules, so
// the merge base's theme gets its own install, by its own script.
const tar = `${mergeBaseTree}.tar`;
execFileSync(
  'git',
  ['archive', '-o', tar, mergeBase, 'theme', 'package.json', '.npmrc'],
  { cwd: repoRoot },
);
execFileSync('tar', ['-xf', tar, '-C', mergeBaseTree]);
execSync('npm run --silent install:theme-deps', {
  cwd: mergeBaseTree,
  stdio: 'inherit',
});

const differing = compareThemes({
  base: path.join(mergeBaseTree, 'theme'),
  head: path.join(repoRoot, 'theme'),
  out,
});
for (const [chrome, files] of Object.entries(differing)) {
  console.log(`${chrome} chrome: ${files.length} differing files`);
  for (const file of files) console.log(`  ${file}`);
  if (files.length) process.exitCode = 1;
}
