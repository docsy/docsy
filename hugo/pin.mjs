const number = '(?:0|[1-9]\\d*)';
const pin = new RegExp(
  `^v(${number}\\.${number}\\.${number})/(standard|extended)\\r?\\n?$`,
);

export function parsePin(text) {
  const match = pin.exec(text);
  if (!match) {
    throw new Error(
      'expected vX.Y.Z/EDITION, EDITION being standard or extended',
    );
  }
  return { version: match[1], edition: match[2] };
}
