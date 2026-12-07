#!/usr/bin/env node
// Usage: hugo-fetch.mjs [X.Y.Z [DIR]]
//
// Fetches Hugo X.Y.Z, by default the version pinned in .hvm, into DIR/vX.Y.Z,
// unless it is there already, and prints the binary's path. DIR defaults to
// the user's cache folder, where hugo-pinned.mjs looks. For macOS, and for
// Linux and Windows on x64.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Where the fetched Hugo of a version is kept, in the user's cache folder. */
export function cachedHugo(version) {
  const cache = {
    darwin: () => path.join(homedir(), 'Library/Caches'),
    win32: () =>
      process.env.LOCALAPPDATA ?? path.join(homedir(), 'AppData/Local'),
  }[process.platform];
  return path.join(
    cache?.() ?? (process.env.XDG_CACHE_HOME || path.join(homedir(), '.cache')),
    `dev.docsy/hugo/v${version}`,
    process.platform === 'win32' ? 'hugo.exe' : 'hugo',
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
  const listed = sums
    .toString()
    .split('\n')
    .some(
      (line) => line.trim().split(/\s+/).join(' ') === `${sha256} ${archive}`,
    );
  if (!listed) throw new Error(`${archive} does not match its SHA-256`);

  // Unpacked in the folder itself, so that the binary appears there whole or
  // not at all.
  fs.mkdirSync(dir, { recursive: true });
  const tmp = fs.mkdtempSync(path.join(dir, 'tmp.'));
  try {
    fs.writeFileSync(path.join(tmp, archive), bytes);
    // A macOS .pkg holds its files under Payload. On Windows, the system's
    // own tar: it reads zip, and a tar earlier on PATH (Git's) may not.
    const pkg = archive.endsWith('.pkg');
    const unpack = pkg
      ? spawnSync('pkgutil', ['--expand-full', archive, 'expanded'], {
          cwd: tmp,
        })
      : spawnSync(
          process.platform === 'win32'
            ? path.join(process.env.SystemRoot, 'System32/tar.exe')
            : 'tar',
          ['-xf', archive, binary],
          { cwd: tmp },
        );
    if (unpack.status !== 0) throw new Error(`could not unpack ${archive}`);
    fs.renameSync(
      path.join(tmp, pkg ? 'expanded/Payload' : '', binary),
      target,
    );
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
    'darwin-arm64': 'darwin-universal.pkg',
    'darwin-x64': 'darwin-universal.pkg',
    'linux-x64': 'linux-amd64.tar.gz',
    'win32-x64': 'windows-amd64.zip',
  }[`${process.platform}-${process.arch}`];
  if (!asset) {
    console.error(
      `hugo-fetch: nothing to fetch for ${process.platform} ${process.arch} yet`,
    );
  } else {
    try {
      const [given, dir] = process.argv.slice(2);
      const version =
        given ??
        /^v(\d+\.\d+\.\d+)/.exec(
          fs.readFileSync(path.join(import.meta.dirname, '../.hvm'), 'utf8'),
        )?.[1];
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
          dir: dir ? path.resolve(dir, `v${version}`) : path.dirname(cached),
        }),
      );
    } catch (error) {
      console.error(`hugo-fetch: ${error.message}`);
      process.exitCode = 1;
    }
  }
}
