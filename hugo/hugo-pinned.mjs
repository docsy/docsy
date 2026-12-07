#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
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

// While hugo-extended provides Hugo: its binary, since on Windows npm links
// its bin as a .cmd shim, which Node cannot start without a shell.
const provided = path.join(
  root,
  'node_modules/hugo-extended/bin',
  process.platform === 'win32' ? 'hugo.exe' : 'hugo',
);
const hugo = existsSync(provided) ? provided : 'hugo';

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
