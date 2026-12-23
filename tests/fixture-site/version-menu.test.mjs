// The active entry of the version menu.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCleanSite } from './lib/build-site.mjs';

const versions = `  versions:
    - name: Heading
    - version: v2
      url: /docs/v2/
    - name: Preview
      url: https://preview.example.com
`;

function activeEntries(name, { params = '', args = [] } = {}) {
  const menu = buildCleanSite(`version-menu-${name}`, {
    files: { 'content/docs/_index.md': '---\ntitle: Docs\n---\n' },
    extraConfig: `params:\n${params}${versions}`,
    args,
  })
    .publicFile('docs/index.html')
    .match(/<div class="td-version-menu [\s\S]*?<\/ul>/)[0];
  const entries = [
    ...menu.matchAll(/class="dropdown-item([^"]*)"[^>]*>([^<]*)</g),
  ];
  assert.equal(entries.length, 3, 'number of entries');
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
    activeEntries('base-url', {
      args: ['--baseURL', 'https://preview.example.com/'],
    }),
    ['Preview'],
  );
});

test('no entry is active on a site with / as its base URL', () => {
  assert.deepEqual(
    activeEntries('root-base-url', { args: ['--baseURL', '/'] }),
    [],
  );
});
