import test from 'node:test';
import assert from 'node:assert/strict';

import { parsePin } from './pin.mjs';

test('reads a version and an edition, whatever the line ending', () => {
  for (const ending of ['', '\n', '\r\n']) {
    assert.deepEqual(
      parsePin(`v0.166.0/standard${ending}`),
      { version: '0.166.0', edition: 'standard' },
      `pin ending in ${JSON.stringify(ending)} is read`,
    );
  }
  assert.deepEqual(
    parsePin('v0.170.1/extended\n'),
    { version: '0.170.1', edition: 'extended' },
    'extended pin is read',
  );
});

const refused = {
  'no edition': 'v0.166.0\n',
  'no leading v': '0.166.0/standard\n',
  'an unknown edition': 'v0.166.0/extended_withdeploy\n',
  'an edition in another case': 'v0.166.0/Standard\n',
  'an extra segment': 'v0.166.0/standard/x\n',
  'a second line': 'v0.166.0/standard\nv0.165.0/standard\n',
  'a blank line after it': 'v0.166.0/standard\n\n',
  'a leading space': ' v0.166.0/standard\n',
  'a trailing space': 'v0.166.0/standard \n',
  'nothing in it': '',
  'a leading zero': 'v0.0166.0/standard\n',
  'a two-part version': 'v0.166/standard\n',
  'a pre-release': 'v0.166.0-rc1/standard\n',
  'a shell substitution': 'v0.166.0/$(id)\n',
  'an escape sequence': 'v0.166.0/standard\x1b[2J\n',
};

// One fixed message, so a refusal cannot repeat what the file held.
for (const [what, text] of Object.entries(refused)) {
  test(`refuses a pin with ${what}`, () => {
    assert.throws(() => parsePin(text), {
      message: 'expected vX.Y.Z/EDITION, EDITION being standard or extended',
    });
  });
}
