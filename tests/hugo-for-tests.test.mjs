// Which Hugo the tests run: the pinned one, unless DOCSY_TEST_HUGO_CMD names
// another command for a local run. The `hugo` scripts read that variable, as
// do the smoke suite and scripts/make-site.sh.

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';

// A run with another Hugo must not pass for a run with the pinned one.
test('tests run with the pinned Hugo', (t) => {
  const override = process.env.DOCSY_TEST_HUGO_CMD;
  const versionRun = spawnSync(
    'npm',
    ['run', '--silent', 'hugo', '--', 'version'],
    { encoding: 'utf8', shell: process.platform === 'win32' },
  );
  t.diagnostic(
    `Hugo: ${versionRun.stdout.trim()}  (${
      override ? `DOCSY_TEST_HUGO_CMD=${override}` : 'pinned'
    })`,
  );
  assert.equal(override ?? '', '', 'DOCSY_TEST_HUGO_CMD is unset');
});
