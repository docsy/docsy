// Checks two rules of the changelog's style guide that a pattern can catch, on
// the newest release section alone: older entries might not follow the guide.

import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const changelog = path.join(
  path.dirname(fileURLToPath(import.meta.url)),
  '../docsy.dev/content/en/project/about/changelog.md',
);

const section = fs
  .readFileSync(changelog, 'utf8')
  .split(/^(?=## )/m)
  .find((text) => /^## v\d/.test(text));
const [release] = section.match(/v[\d.]+/);

// Each entry's source lines: a top-level list item, with what is nested in it.
const entries = section
  .split(/^(?=\S)/m)
  .filter((block) => block.startsWith('- '))
  .map((block) => block.split('\n').filter((line) => line.trim()));

test(`changelog entries for ${release} follow the page's style guide`, () => {
  assert.ok(entries.length > 0, `${release} has entries`);
  for (const lines of entries) {
    assert.ok(
      lines.length <= 4,
      `entry is at most four source lines:\n${lines.join('\n')}`,
    );
    const sentences = lines
      .map((line) => line.trim())
      .join(' ')
      .replace(/`[^`]*`/g, '`…`')
      .split(/(?<=[.?!]) | (?=- )/);
    for (const sentence of sentences) {
      assert.ok(
        (sentence.match(/:(?=\s|\*|$)/g) ?? []).length <= 1,
        `sentence has at most one colon:\n${sentence}`,
      );
    }
  }
});
