import test from 'node:test';
import assert from 'node:assert/strict';

import {
  STABLE_SEMVER,
  declaredDeps,
  planInstall,
  updateDep,
} from './update-dep.mjs';

const deps = ['bootstrap', '@fortawesome/fontawesome-free'];

test('version guard accepts exactly stable X.Y.Z', () => {
  for (const ok of ['0.164.0', '5.3.9', '10.0.1']) {
    assert.match(ok, STABLE_SEMVER, `${ok} is a stable version`);
  }
  for (const bad of [
    'latest',
    '^0.164',
    '0.164',
    '00.164.0',
    '0.0164.0',
    '0.164.0-rc.1',
    'v0.164.0',
    '',
    undefined,
  ]) {
    const plan = planInstall(['bootstrap', bad], { deps });
    assert.equal(typeof plan, 'string', `${bad} is rejected with usage text`);
    assert.match(plan, /^usage:/, 'the rejection is the usage line');
  }
});

test('a declared dependency plans an exact, script-free theme install', () => {
  for (const dep of deps) {
    assert.deepEqual(
      planInstall([dep, '5.3.9'], { deps }),
      [
        'install',
        '-E',
        '--ignore-scripts',
        '--workspace=theme',
        `${dep}@5.3.9`,
      ],
      `${dep} is planned as an exact theme install`,
    );
  }
});

test('anything but PKG X.Y.Z is rejected', () => {
  for (const argv of [
    [],
    ['bootstrap'],
    // The pre-#2747 update:dep contract: the extra token would ride
    // into npm as a bare (latest-floating) package argument.
    ['bootstrap', 'bootstrap', '5.3.9'],
    // 'theme' is a real (dormant) npm package: a bare token must never
    // reach npm, or it installs unreviewed.
    ['bootstrap', '5.3.9', 'theme'],
    // npm takes a key's last assignment: a caller flag would re-enable
    // install scripts.
    ['bootstrap', '5.3.9', '--ignore-scripts=false'],
    ['bootstrap', '--before=2020-01-01', '5.3.9'],
  ]) {
    assert.match(
      String(planInstall(argv, { deps })),
      /^usage:/,
      `argv [${argv}] is rejected with usage text`,
    );
  }
});

test('only declared theme dependencies are accepted', () => {
  // prettier is a root dev dependency: declared, but not the theme's.
  for (const name of ['nosuchdep', 'lodash', 'prettier']) {
    assert.match(
      String(planInstall([name, '1.2.3'], { deps })),
      /^not a declared dependency/,
      `${name} is rejected`,
    );
  }
});

test('the real manifest declares the managed dependencies', () => {
  const actual = declaredDeps();
  for (const name of deps) {
    assert.ok(actual.includes(name), `${name} is a theme dependency`);
  }
});

test('spawns run npm-cli.js under the current node, from the repo root', () => {
  const calls = [];
  const env = { npm_execpath: '/npm/bin/npm-cli.js' };
  const status = updateDep(['bootstrap', '5.3.9'], {
    env,
    spawn: (file, args, options) => {
      calls.push({ file, args, options });
      return { status: 0 };
    },
  });
  assert.equal(status, 0, 'the planned spawn succeeds');
  assert.equal(calls.length, 1, 'the plan is a single install');
  const { file, args, options } = calls[0];
  assert.equal(file, process.execPath, 'the current node runs the CLI');
  assert.equal(args[0], '/npm/bin/npm-cli.js', 'npm_execpath is the CLI');
  assert.deepEqual(
    declaredDeps({ root: options.cwd }),
    declaredDeps(),
    'the spawn cwd is the repo root',
  );
  assert.equal(options.env, env, 'the environment passes through');
  assert.equal(options.stdio, 'inherit', 'output streams to the terminal');
});

test('a missing npm_execpath fails closed without spawning', () => {
  const calls = [];
  const status = updateDep(['bootstrap', '5.3.9'], {
    env: {},
    spawn: (...args) => {
      calls.push(args);
      return { status: 0 };
    },
  });
  assert.equal(status, 1, 'the helper reports failure');
  assert.equal(calls.length, 0, 'nothing is spawned');
});

test('the install status propagates', () => {
  const status = updateDep(['bootstrap', '5.3.9'], {
    env: { npm_execpath: '/npm-cli.js' },
    spawn: () => ({ status: 7 }),
  });
  assert.equal(status, 7, 'the spawn status is the exit status');
});
