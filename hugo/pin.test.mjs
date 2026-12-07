import test from 'node:test';
import assert from 'node:assert/strict';

import { parsePin } from './pin.mjs';

test('reads the version, whatever follows it', () => {
  const read = {
    "hvm's form": 'v0.166.0/standard\n',
    'no line ending': 'v0.166.0/standard',
    'a CRLF ending': 'v0.166.0/standard\r\n',
    'the version alone': 'v0.166.0\n',
    'another edition': 'v0.166.0/extended_withdeploy\n',
    'anything after it': 'v0.166.0-x/$(id) \x1b[2J\nmore\n',
  };
  for (const [what, text] of Object.entries(read)) {
    assert.equal(parsePin(text), '0.166.0', `pin with ${what} is read`);
  }
});

const refused = {
  'nothing in it': '',
  'no leading v': '0.166.0/standard\n',
  'something before the version': ' v0.166.0/standard\n',
  'a two-part version': 'v0.166/standard\n',
};

// One fixed message, so a refusal cannot repeat what the file held.
for (const [what, text] of Object.entries(refused)) {
  test(`refuses a pin with ${what}`, () => {
    assert.throws(() => parsePin(text), {
      message: 'expected it to start with a version, vX.Y.Z',
    });
  });
}
