#!/usr/bin/env node
// Fetches the Hugo pinned in .hvm into the user's cache folder, where
// hugo-pinned.mjs looks, unless it is there already, and prints the binary's
// path. Linux and Windows x64 only so far.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/**
 * The Hugo version that .hvm pins, if it starts with one. Only the version is
 * read: what follows it is hvm's to check.
 */
export function pinnedVersion() {
  return /^v(\d+\.\d+\.\d+)/.exec(
    fs.readFileSync(path.join(import.meta.dirname, '../.hvm'), 'utf8'),
  )?.[1];
}

/** Where the fetched Hugo of a version is kept, in the user's cache folder. */
export function cachedHugo(version) {
  const windows = process.platform === 'win32';
  const cache = windows
    ? process.env.LOCALAPPDATA
    : process.env.XDG_CACHE_HOME || path.join(homedir(), '.cache');
  return path.join(
    cache,
    `dev.docsy/hugo/v${version}`,
    windows ? 'hugo.exe' : 'hugo',
  );
}

/**
 * Puts `binary`, unpacked from the release archive at `base`, into `dir`.
 * Returns the binary's path.
 */
export async function fetchBinary({ base, archive, checksums, binary, dir }) {
  const target = path.join(dir, binary);
  if (fs.existsSync(target)) return target;

  const get = async (name) => {
    const response = await fetch(`${base}/${name}`);
    if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
    return Buffer.from(await response.arrayBuffer());
  };
  const [bytes, sums] = await Promise.all([get(archive), get(checksums)]);
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  if (!sums.toString().split('\n').includes(`${sha256}  ${archive}`)) {
    throw new Error(`${archive} does not match its SHA-256`);
  }

  // Unpacked in the folder itself, so that the binary appears there whole or
  // not at all.
  fs.mkdirSync(dir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(dir, 'tmp.'));
  try {
    fs.writeFileSync(path.join(tmp, archive), bytes);
    // On Windows, the system's own tar: it reads zip, and a tar earlier on
    // PATH (Git's) may not.
    const tar = spawnSync(
      process.platform === 'win32'
        ? path.join(process.env.SystemRoot, 'System32/tar.exe')
        : 'tar',
      ['-xf', archive, binary],
      { cwd: tmp },
    );
    if (tar.status !== 0) throw new Error(`tar could not unpack ${archive}`);
    fs.renameSync(path.join(tmp, binary), target);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return target;
}

const isMain =
  Boolean(process.argv[1]) &&
  fs.realpathSync(process.argv[1]) ===
    fs.realpathSync(fileURLToPath(import.meta.url));
if (isMain) {
  const asset = {
    'linux-x64': 'linux-amd64.tar.gz',
    'win32-x64': 'windows-amd64.zip',
  }[`${process.platform}-${process.arch}`];
  if (!asset) {
    console.error(
      `hugo-fetch: nothing to fetch for ${process.platform} ${process.arch} yet`,
    );
  } else {
    try {
      const version = pinnedVersion();
      if (!version) {
        throw new Error('.hvm does not start with a version, vX.Y.Z');
      }
      const cached = cachedHugo(version);
      console.log(
        await fetchBinary({
          base: `https://github.com/gohugoio/hugo/releases/download/v${version}`,
          archive: `hugo_${version}_${asset}`,
          checksums: `hugo_${version}_checksums.txt`,
          binary: path.basename(cached),
          dir: path.dirname(cached),
        }),
      );
    } catch (error) {
      console.error(`hugo-fetch: ${error.message}`);
      process.exitCode = 1;
    }
  }
}
