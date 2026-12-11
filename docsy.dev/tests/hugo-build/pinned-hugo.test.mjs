// A run with another Hugo must not pass for a run with the pinned one:
// DOCSY_TEST_HUGO_CMD names another command, and the `hugo` script reads it.

import test from 'node:test';
import assert from 'node:assert/strict';

test('tests run with the pinned Hugo', () => {
  assert.equal(
    process.env.DOCSY_TEST_HUGO_CMD ?? '',
    '',
    'DOCSY_TEST_HUGO_CMD is unset',
  );
});
