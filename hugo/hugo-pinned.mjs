#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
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

// hvm's cached binary for the pin, when it has one; else what hugo-fetch.mjs
// keeps for it; else a hugo on PATH. hvm reads .hvm from its working
// directory only.
const hvm = spawnSync('hvm', ['status', '--printExecPathCached'], {
  cwd: root,
  encoding: 'utf8',
});
const fetched = path.join(
  process.env.XDG_CACHE_HOME || path.join(homedir(), '.cache'),
  `dev.docsy/hugo/v${pinned}/hugo`,
);
const hugo =
  (hvm.status === 0 && hvm.stdout.trim()) ||
  (existsSync(fetched) ? fetched : 'hugo');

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
