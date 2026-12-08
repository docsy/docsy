#!/usr/bin/env node
// Usage: hugo-pinned.mjs [HUGO_ARGS]
//
// Runs Hugo, and only a Hugo of the version pinned in .hvm.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.join(import.meta.dirname, '..');

/** Whether the module at `url` is the script that Node was started with. */
export const isMain = (url) =>
  Boolean(process.argv[1]) &&
  fs.realpathSync(process.argv[1]) === fs.realpathSync(fileURLToPath(url));

/**
 * The Hugo version that .hvm pins. Only the version is read: what follows it
 * is hvm's to check.
 */
export function pinnedVersion() {
  const version = /^v(\d+\.\d+\.\d+)/.exec(
    fs.readFileSync(path.join(root, '.hvm'), 'utf8'),
  )?.[1];
  if (!version) throw new Error('.hvm does not start with a version, vX.Y.Z');
  return version;
}

/** Where the fetched Hugo of a version is kept, in the user's cache folder. */
export function cachedHugo(version) {
  const { platform } = process;
  const cache =
    platform === 'win32'
      ? process.env.LOCALAPPDATA
      : platform === 'darwin'
        ? path.join(homedir(), 'Library/Caches')
        : process.env.XDG_CACHE_HOME || path.join(homedir(), '.cache');
  return path.join(
    cache,
    `dev.docsy/hugo/v${version}`,
    platform === 'win32' ? 'hugo.exe' : 'hugo',
  );
}

/**
 * The Hugo to run: hvm's cached binary for the pin, when it has one; else the
 * one hugo-fetch.mjs keeps for it; else a hugo on PATH. hvm reads .hvm from
 * its working directory only. Throws unless that Hugo runs and is of the
 * pinned version.
 */
export function findHugo() {
  const pinned = pinnedVersion();
  const hvm = spawnSync('hvm', ['status', '--printExecPathCached'], {
    cwd: root,
    encoding: 'utf8',
  });
  const fetched = cachedHugo(pinned);
  const hugo =
    (hvm.status === 0 && hvm.stdout.trim()) ||
    (fs.existsSync(fetched) ? fetched : 'hugo');

  const probe = spawnSync(hugo, ['version'], { encoding: 'utf8' });
  if (probe.error) {
    throw new Error(
      `no Hugo ${pinned}, the version pinned in .hvm ` +
        `(${probe.error.message}): hugo-fetch.mjs fetches it`,
    );
  }
  const version =
    probe.status === 0 &&
    /^hugo v(\d+\.\d+\.\d+)-[0-9a-f]+[+ ]/.exec(probe.stdout)?.[1];
  if (version !== pinned) {
    throw new Error(
      `${hugo} is Hugo ${version || 'of an unknown version'}, ` +
        `not the ${pinned} pinned in .hvm`,
    );
  }
  return hugo;
}

if (isMain(import.meta.url)) {
  const fail = ({ message }) => {
    console.error(`hugo-pinned: ${message}`);
    process.exit(1);
  };
  let hugo;
  try {
    hugo = findHugo();
  } catch (error) {
    fail(error);
  }
  const run = spawnSync(hugo, process.argv.slice(2), { stdio: 'inherit' });
  if (run.error) fail(run.error);
  process.exit(run.status ?? 1);
}
