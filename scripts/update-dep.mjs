// Guard under the update:theme-dep script: bumps a declared theme dependency
// to an exact version, script-free. The script owns the follow-up steps.

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
);

// Stable X.Y.Z only, leading zeros rejected: the pinned value is
// exactly the reviewed release.
export const STABLE_SEMVER = /^(0|[1-9]\d*)(\.(0|[1-9]\d*)){2}$/;

const USAGE = 'usage: npm run update:theme-dep -- PKG X.Y.Z';

export function declaredDeps({ root = repoRoot } = {}) {
  const manifest = JSON.parse(
    fs.readFileSync(path.join(root, 'theme/package.json'), 'utf8'),
  );
  return Object.keys(manifest.dependencies ?? {});
}

/**
 * Plan the npm-install invocation that bumps a declared theme dependency to
 * an exact version. argv is `PKG X.Y.Z`, and nothing more: any further token
 * would ride into npm.
 * Returns the argument list, or an error string.
 */
export function planInstall(argv, { deps = declaredDeps() } = {}) {
  const [dep, version, ...extra] = argv;
  if (!dep || extra.length > 0 || !STABLE_SEMVER.test(version ?? '')) {
    return USAGE;
  }
  if (!deps.includes(dep)) return `not a declared dependency: ${dep}`;
  return [
    'install',
    '-E',
    '--ignore-scripts',
    '--workspace=theme',
    `${dep}@${version}`,
  ];
}

export function updateDep(argv, { env = process.env, spawn = spawnSync } = {}) {
  const args = planInstall(argv);
  if (typeof args === 'string') {
    console.error(args);
    return 1;
  }
  // npm's JavaScript CLI directly: no command shell, and no PATH lookup an
  // interposer could intercept.
  const npmExecPath = env.npm_execpath;
  if (!npmExecPath) {
    console.error('npm_execpath is unavailable; run this script through npm');
    return 1;
  }
  const result = spawn(process.execPath, [npmExecPath, ...args], {
    cwd: repoRoot,
    env,
    stdio: 'inherit',
  });
  return result.status ?? 1;
}

const isMain =
  Boolean(process.argv[1]) &&
  fs.realpathSync(process.argv[1]) ===
    fs.realpathSync(fileURLToPath(import.meta.url));
if (isMain) process.exitCode = updateDep(process.argv.slice(2));
