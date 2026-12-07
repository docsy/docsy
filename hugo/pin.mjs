// Only the version is read. What follows the slash is hvm's to check.
const pin = /^v(\d+\.\d+\.\d+)(?:\/.*)?\r?\n?$/;

export function parsePin(text) {
  const version = pin.exec(text)?.[1];
  if (!version) {
    throw new Error('expected vX.Y.Z, optionally followed by /EDITION');
  }
  return version;
}
