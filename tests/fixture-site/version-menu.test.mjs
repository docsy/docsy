// The version menu (_partials/navbar-version-selector.html) marks as active the
// entries of the site's version and base URL, and no others.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCleanSite } from './lib/build-site.mjs';

const versions = `  versions:
    - name: Heading
    - version: v2
      url: /docs/v2/
    - version: v1
      url: /
    - name: Preview
      url: https://preview.example.com
`;

function activeEntries(
  name,
  { params = '', baseURL = 'https://example.org/' } = {},
) {
  const menu = buildCleanSite(`version-menu-${name}`, {
    files: {
      'content/docs/_index.md': '---\ntitle: Docs\n---\n',
      'base-url.yaml': `baseURL: ${baseURL}\n`,
    },
    extraConfig: `params:\n${params}${versions}`,
    // Not `--baseURL`: Git Bash on Windows turns a `/` argument into a path.
    args: ['--config', 'hugo.yaml,base-url.yaml'],
  })
    .publicFile('docs/index.html')
    .match(/<div class="td-version-menu [\s\S]*?<\/ul>/)[0];
  const entries = [
    ...menu.matchAll(/class="dropdown-item([^"]*)"[^>]*>([^<]*)</g),
  ];
  assert.equal(entries.length, 4, 'number of entries');
  return entries.filter(([, c]) => /\bactive\b/.test(c)).map(([, , t]) => t);
}

test('the entry of the site version is active', () => {
  assert.deepEqual(
    activeEntries('site-version', { params: '  version: v2\n' }),
    ['v2'],
  );
});

test('no entry is active on a site without a version', () => {
  assert.deepEqual(activeEntries('no-site-version'), []);
});

test('the entry of the site base URL is active', () => {
  assert.deepEqual(
    activeEntries('base-url', { baseURL: 'https://preview.example.com/' }),
    ['Preview'],
  );
});

test('the entry of the site base URL is active, and no heading, when it is /', () => {
  assert.deepEqual(activeEntries('root-base-url', { baseURL: '/' }), ['v1']);
});
