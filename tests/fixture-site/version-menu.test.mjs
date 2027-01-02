// The version menu (_partials/navbar-version-selector.html) marks as active the
// entries of the site's version and base URL, and no others. With
// `version_menu_pagelinks`, each entry links to the current page in its version.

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

function menuEntries(
  name,
  { extraConfig, baseURL = 'https://example.org/', page = 'docs/index.html' },
) {
  const menu = buildCleanSite(`version-menu-${name}`, {
    files: {
      'content/docs/_index.md': '---\ntitle: Docs\n---\n',
      'content/docs/_index.ja.md': '---\ntitle: Docs\n---\n',
      'base-url.yaml': `baseURL: ${baseURL}\n`,
    },
    extraConfig,
    // Not `--baseURL`: Git Bash on Windows turns a `/` argument into a path.
    args: ['--config', 'hugo.yaml,base-url.yaml'],
  })
    .publicFile(page)
    .match(/<div class="td-version-menu [\s\S]*?<\/ul>/)[0];
  return [
    ...menu.matchAll(/class="dropdown-item([^"]*)"([^>]*)>([^<]*)</g),
  ].map(([, classes, attrs, text]) => ({
    active: /\bactive\b/.test(classes),
    href: attrs.match(/href="([^"]*)"/)?.[1],
    text,
  }));
}

function activeEntries(name, { params = '', baseURL } = {}) {
  const entries = menuEntries(name, {
    extraConfig: `params:\n${params}${versions}`,
    baseURL,
  });
  assert.equal(entries.length, 4, 'number of entries');
  return entries.filter(({ active }) => active).map(({ text }) => text);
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

const pagelinksConfig = `languages:
  en:
    weight: 1
  ja:
    weight: 2
params:
  version_menu_pagelinks: true
  versions:
    - version: v2.0
      url: https://example.org/v2.0/
    - version: v1.0
      url: https://v1.example.org
    - name: Home
      url: https://example.org/v2.0/
      pagelinks: false
`;

for (const [name, baseURL] of Object.entries({
  root: 'https://example.org/',
  'root-relative': '/',
  subdirectory: 'https://example.org/v2.0/',
  'subdirectory-relative': '/v2.0/',
  'subdirectory-escaped': 'https://example.org/a%20b/',
})) {
  for (const [lang, page, path] of [
    ['en', 'docs/index.html', '/docs/'],
    ['ja', 'ja/docs/index.html', '/ja/docs/'],
  ]) {
    test(`page links leave out the site's base path: ${baseURL}, ${lang}`, () => {
      assert.deepEqual(
        menuEntries(`pagelinks-${name}-${lang}`, {
          extraConfig: pagelinksConfig,
          baseURL,
          page,
        }).map(({ href }) => href),
        [
          `https://example.org/v2.0${path}`,
          `https://v1.example.org${path}`,
          'https://example.org/v2.0',
        ],
      );
    });
  }
}
