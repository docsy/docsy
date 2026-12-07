#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');

function fail(message) {
  console.error(`hugo-pinned: ${message}`);
  process.exit(1);
}

// Only the version is read. What follows it is hvm's to check.
const pinned = /^v(\d+\.\d+\.\d+)/.exec(
  readFileSync(path.join(root, '.hvm'), 'utf8'),
)?.[1];
if (!pinned) fail('.hvm does not start with a version, vX.Y.Z');

// hvm's cached binary for the pin, when it has one; else a hugo on PATH.
// hvm reads .hvm from its working directory only.
const hvm = spawnSync('hvm', ['status', '--printExecPathCached'], {
  cwd: root,
  encoding: 'utf8',
});
const hugo = (hvm.status === 0 && hvm.stdout.trim()) || 'hugo';

const probe = spawnSync(hugo, ['version'], { encoding: 'utf8' });
if (probe.error) fail(probe.error.message);
const version = /^hugo v(\d+\.\d+\.\d+)-[0-9a-f]+[+ ]/.exec(probe.stdout)?.[1];
if (version !== pinned) {
  fail(
    `${hugo} is Hugo ${version ?? 'of an unknown version'}, ` +
      `not the ${pinned} pinned in .hvm`,
  );
}

const run = spawnSync(hugo, process.argv.slice(2), { stdio: 'inherit' });
if (run.error) fail(run.error.message);
process.exit(run.status ?? 1);
