// A guard, not a check of the theme. The tests are meant to run with the pinned
// Hugo: the version that `config.hugo` names in the root package.json, which
// `install:safe` puts in `node_modules/.bin`. This test fails, by design, when
// the `hugo` script runs any other Hugo, so that such a run never passes for a
// run with the pinned one.
//
// Expect the failure after `npm run _install:hugo -- X.Y.Z`, or after
// `npm run uninstall:hugo` with a Hugo of your own on `PATH`. If you mean to
// test with that Hugo, this is the one failure to disregard. If not,
// `npm run install:hugo` brings the pinned one back.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { spawnSync } from 'node:child_process';

test('guard: tests run with the pinned Hugo, and this test fails, by design, with any other', (t) => {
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
