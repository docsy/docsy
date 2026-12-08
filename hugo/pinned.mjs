// The Hugo that .hvm pins: its version, finding one to run, and fetching one.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

const root = path.join(import.meta.dirname, '..');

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
function cachedHugo(version) {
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
 * fetched one; else a hugo on PATH. hvm reads .hvm from its working directory
 * only. Throws unless that Hugo runs and is of the pinned version.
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
        `(${probe.error.message}): get-pinned.mjs fetches it`,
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

/**
 * Puts `binary` into `dir`, unless it is there already: unpacked from the
 * release archive at `base`, once the archive matches its line in
 * `checksums`. Returns the binary's path.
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

/**
 * Fetches Hugo `version` into the user's cache folder, unless it is there
 * already: for macOS, and for Linux and Windows on x64. Returns the binary's
 * path.
 */
function fetchHugo(version) {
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

/**
 * The Hugo to use: with a `version`, that version, fetched; without, what
 * findHugo() answers, the pinned version being fetched first when the find
 * fails, for whatever reason.
 */
export async function getHugo(version) {
  if (version) return fetchHugo(version);
  const pinned = pinnedVersion();
  try {
    return findHugo();
  } catch (unfound) {
    try {
      await fetchHugo(pinned);
    } catch (error) {
      throw new Error(`${unfound.message}; then: ${error.message}`);
    }
    return findHugo();
  }
}
