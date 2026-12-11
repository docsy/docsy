// Which Hugo the tests run: the pinned one, unless DOCSY_TEST_HUGO_CMD names
// another command for a local run. The `hugo` scripts read that variable, as
// do the smoke suite and scripts/make-site.sh.

import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

// Runs the `hugo` script of the repo root ('.') or of a workspace.
const runHugoScript = (folder, args, env = process.env) =>
  spawnSync('npm', ['run', '--silent', 'hugo', '--', ...args], {
    cwd: path.join(repoRoot, folder),
    encoding: 'utf8',
    env,
    shell: process.platform === 'win32',
  });

// A run with another Hugo must not pass for a run with the pinned one.
test('tests run with the pinned Hugo', (t) => {
  const override = process.env.DOCSY_TEST_HUGO_CMD;
  t.diagnostic(
    `Hugo: ${runHugoScript('.', ['version']).stdout.trim()}  (${
      override ? `DOCSY_TEST_HUGO_CMD=${override}` : 'pinned'
    })`,
  );
  assert.equal(override ?? '', '', 'DOCSY_TEST_HUGO_CMD is unset');
});

test('hugo scripts run the command that DOCSY_TEST_HUGO_CMD names', () => {
  // `echo` stands in for another Hugo: it prints its arguments.
  const withStandIn = { ...process.env, DOCSY_TEST_HUGO_CMD: 'echo' };
  for (const folder of ['.', 'docsy.dev']) {
    const scriptRun = runHugoScript(
      folder,
      ['stand-in', 'arguments'],
      withStandIn,
    );
    assert.equal(
      scriptRun.stdout,
      'stand-in arguments\n',
      `hugo script of "${folder}" runs the named command`,
    );
  }
});
