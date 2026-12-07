import test from 'node:test';
import assert from 'node:assert/strict';

import { parsePin } from './pin.mjs';

test('reads the version, whatever follows its slash', () => {
  const read = {
    "hvm's form": 'v0.166.0/standard\n',
    'no line ending': 'v0.166.0/standard',
    'a CRLF ending': 'v0.166.0/standard\r\n',
    'the version alone': 'v0.166.0\n',
    'another edition': 'v0.166.0/extended_withdeploy\n',
    'anything after the slash': 'v0.166.0/$(id) \x1b[2J/x\n',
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
  'a pre-release': 'v0.166.0-rc1/standard\n',
  'a suffix glued to the version': 'v0.166.0x\n',
  'a second line': 'v0.166.0/standard\nv0.165.0/standard\n',
};

// One fixed message, so a refusal cannot repeat what the file held.
for (const [what, text] of Object.entries(refused)) {
  test(`refuses a pin with ${what}`, () => {
    assert.throws(() => parsePin(text), {
      message: 'expected vX.Y.Z, optionally followed by /EDITION',
    });
  });
}
