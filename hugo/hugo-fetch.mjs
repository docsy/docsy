#!/usr/bin/env node
// Usage: hugo-fetch.mjs [X.Y.Z]
//
// Without an argument, prints the Hugo that hugo-pinned.mjs runs, after
// fetching the version pinned in .hvm if it finds none. With one, fetches Hugo
// X.Y.Z, unless it is there already, and prints the binary's path. Fetches into
// the user's cache folder, for macOS, and for Linux and Windows on x64.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

import { cachedHugo, findHugo, isMain, pinnedVersion } from './hugo-pinned.mjs';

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
    // A macOS .pkg holds its files under Payload. On Windows, the system's own
    // tar: it reads zip, and a tar earlier on PATH (Git's) may not.
    const pkg = archive.endsWith('.pkg');
    const unpack = pkg
      ? spawnSync('/usr/sbin/pkgutil', ['--expand-full', archive, 'pkg'], {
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
    fs.renameSync(path.join(tmp, pkg ? 'pkg/Payload' : '', binary), target);
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return target;
}

/** Fetches Hugo `version`, unless it is cached. Returns the binary's path. */
async function fetchHugo(version) {
  const { platform, arch } = process;
  const asset = {
    'darwin-arm64': 'darwin-universal.pkg',
    'darwin-x64': 'darwin-universal.pkg',
    'linux-x64': 'linux-amd64.tar.gz',
    'win32-x64': 'windows-amd64.zip',
  }[`${platform}-${arch}`];
  if (!asset) throw new Error(`nothing to fetch for ${platform} ${arch}`);
  const cached = cachedHugo(version);
  return fetchBinary({
    base: `https://github.com/gohugoio/hugo/releases/download/v${version}`,
    archive: `hugo_${version}_${asset}`,
    checksums: `hugo_${version}_checksums.txt`,
    binary: path.basename(cached),
    dir: path.dirname(cached),
  });
}

if (isMain(import.meta.url)) {
  try {
    const [version] = process.argv.slice(2);
    let hugo;
    if (version) {
      hugo = await fetchHugo(version);
    } else {
      try {
        hugo = findHugo();
      } catch {
        await fetchHugo(pinnedVersion());
        hugo = findHugo();
      }
    }
    console.log(hugo);
  } catch (error) {
    console.error(`hugo-fetch: ${error.message}`);
    process.exitCode = 1;
  }
}
