#!/usr/bin/env node
// Usage: get-pinned.mjs [X.Y.Z]
//
// Without an argument, prints the Hugo that run-pinned.mjs runs, fetching the
// version pinned in .hvm first when it finds none that it can run. With one,
// fetches Hugo X.Y.Z, unless it is there already, and prints the binary's path.

import { getHugo } from './pinned.mjs';

try {
  console.log(await getHugo(process.argv[2]));
} catch (error) {
  console.error(`get-pinned: ${error.message}`);
  process.exitCode = 1;
}
