// Only the version is read. What follows it is hvm's to check.
export function parsePin(text) {
  const version = /^v(\d+\.\d+\.\d+)/.exec(text)?.[1];
  if (!version) throw new Error('expected it to start with a version, vX.Y.Z');
  return version;
}
