// Build-equivalence control, theme-swap form: does docsy.dev publish the same
// files under two themes? Production builds in both chrome modes, every file
// compared by content hash. One site against two themes, so it is blind to
// site content by design.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { hugoEnv, repoRoot } from '../../fixture-site/lib/build-site.mjs';

const site = path.join(repoRoot, 'docsy.dev');

function inventory(dir) {
  const hashes = new Map();
  for (const entry of readdirSync(dir, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath, entry.name);
    hashes.set(
      path.relative(dir, file),
      createHash('sha256').update(readFileSync(file)).digest('hex'),
    );
  }
  return hashes;
}

// The files that differ between two published sites, or that only one has.
export function differingFiles(a, b) {
  const [inA, inB] = [a, b].map(inventory);
  return [...new Set([...inA.keys(), ...inB.keys()])]
    .filter((file) => inA.get(file) !== inB.get(file))
    .sort();
}

function build(chrome, dest, clock) {
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  const { stdout, stderr } = spawnSync(
    'npm',
    [
      'run',
      '--silent',
      'build:production',
      '--',
      ...['--themesDir', repoRoot],
      ...['--destination', dest],
      ...['--clock', clock],
    ],
    {
      cwd: site,
      encoding: 'utf8',
      env: { ...hugoEnv(), HUGO_THEME: 'theme', HUGO_PARAMS_TD_CHROME: chrome },
    },
  );
  writeFileSync(`${dest}.log`, stdout + stderr);
}

// Builds docsy.dev under the `base` and `head` themes into `out`, and returns
// the differing files per chrome mode.
export function compareThemes({ out }) {
  // One clock for every build, set on the minute: Hugo's clock ticks from it,
  // and the project page prints it to the minute.
  const clock = new Date().toISOString().slice(0, 17) + '00Z';
  const differing = {};
  for (const chrome of ['full', 'shared']) {
    const [base, head] = ['base', 'head'].map((side) => {
      const dest = path.join(out, chrome, side);
      build(chrome, dest, clock);
      return dest;
    });
    differing[chrome] = differingFiles(base, head);
  }
  return differing;
}
