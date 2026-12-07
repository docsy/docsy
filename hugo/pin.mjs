export function parsePin(text) {
  const [version, edition] = text.trim().slice(1).split('/');
  return { version, edition };
}
