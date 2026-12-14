// Guard: reports when the Hugo that the `hugo` script runs is not of the pinned
// version, the one that `install:hugo` installs. When to expect a failure, and
// what to do then: https://www.docsy.dev/project/build/hugo/

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

test('guard: the `hugo` script runs the pinned Hugo', (t) => {
  const pinned = JSON.parse(
    fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8'),
  ).config.hugo;
  const versionRun = spawnSync(
    'npm',
    ['run', '--silent', 'hugo', '--', 'version'],
    { encoding: 'utf8', shell: process.platform === 'win32' },
  );
  const hugoInUse = versionRun.stdout.trim();
  t.diagnostic(`Hugo: ${hugoInUse}`);
  assert.match(
    hugoInUse,
    new RegExp(`v${pinned.replaceAll('.', '\\.')}(?!\\d)`),
    `Hugo in use is the pinned v${pinned} (if another Hugo is meant, disregard this guard; if not, run \`npm run install:hugo\`)`,
  );
});
