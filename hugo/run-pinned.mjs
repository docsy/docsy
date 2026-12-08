#!/usr/bin/env node
// Usage: run-pinned.mjs [HUGO_ARGS]
//
// Runs Hugo, and only a Hugo of the version pinned in .hvm.

import { spawnSync } from 'node:child_process';

import { findHugo } from './pinned.mjs';

const fail = ({ message }) => {
  console.error(`run-pinned: ${message}`);
  process.exit(1);
};

let hugo;
try {
  hugo = findHugo();
} catch (error) {
  fail(error);
}
const run = spawnSync(hugo, process.argv.slice(2), { stdio: 'inherit' });
if (run.error) fail(run.error);
process.exit(run.status ?? 1);
