import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

const pinned = '0.166.0';

function fail(message) {
  console.error(`hugo-pinned: ${message}`);
  process.exit(1);
}

// While hugo-extended provides Hugo: its binary, since on Windows npm links
// its bin as a .cmd shim, which Node cannot start without a shell.
const provided = path.join(
  import.meta.dirname,
  '../node_modules/hugo-extended/bin',
  process.platform === 'win32' ? 'hugo.exe' : 'hugo',
);
const hugo = existsSync(provided) ? provided : 'hugo';

const probe = spawnSync(hugo, ['version'], { encoding: 'utf8' });
if (probe.error) fail(probe.error.message);
const version = /^hugo v(\d+\.\d+\.\d+)-[0-9a-f]+[+ ]/.exec(probe.stdout)?.[1];
if (version !== pinned) {
  fail(
    `${hugo} is Hugo ${version ?? 'of an unknown version'}, ` +
      `not the pinned ${pinned}`,
  );
}

const run = spawnSync(hugo, process.argv.slice(2), { stdio: 'inherit' });
if (run.error) fail(run.error.message);
process.exit(run.status ?? 1);
