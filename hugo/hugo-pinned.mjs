import { spawnSync } from 'node:child_process';

const run = spawnSync('hugo', process.argv.slice(2), { stdio: 'inherit' });
if (run.error) {
  console.error(`hugo-pinned: ${run.error.message}`);
  process.exit(1);
}
process.exit(run.status ?? 1);
