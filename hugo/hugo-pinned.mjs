import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';

// While hugo-extended provides Hugo: its binary, since on Windows npm links
// its bin as a .cmd shim, which Node cannot start without a shell.
const provided = path.join(
  import.meta.dirname,
  '../node_modules/hugo-extended/bin',
  process.platform === 'win32' ? 'hugo.exe' : 'hugo',
);
const hugo = existsSync(provided) ? provided : 'hugo';

const run = spawnSync(hugo, process.argv.slice(2), { stdio: 'inherit' });
if (run.error) {
  console.error(`hugo-pinned: ${run.error.message}`);
  process.exit(1);
}
process.exit(run.status ?? 1);
