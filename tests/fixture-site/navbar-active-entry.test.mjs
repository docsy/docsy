// Cases: CCR-03 (navbar), CCR-20 (docs-homed donor page). See the CCR case registry in tests/fixture-site/README.md.
// The active entries of the navbar when the home page has an entry, in both
// chrome build modes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { buildCleanSite } from './lib/build-site.mjs';
import { chrome, frontMatter } from './lib/fixtures.mjs';
import { inlineChrome } from '../site-equivalence/lib/equivalence.mjs';

const docsSection = { cascade: '{ type: docs }' };
const inMenu = { menu: '{ main: {} }' };

const files = (homeFields) => ({
  'content/_index.md': frontMatter({
    title: 'Home',
    menu: '{ main: { identifier: home } }',
    ...homeFields,
  }),
  'content/guide/_index.md': frontMatter({ title: 'Guide', ...docsSection }),
  'content/guide/install.md': frontMatter({ title: 'Install' }),
  'content/reference/_index.md': frontMatter({
    title: 'Reference',
    ...docsSection,
    ...inMenu,
  }),
  'content/reference/api.md': frontMatter({ title: 'API' }),
  'content/blog/_index.md': frontMatter({ title: 'Blog', ...inMenu }),
  // A child of the home page's entry in the menu, and of `blog` in the content.
  'content/blog/post.md': frontMatter({
    title: 'Post',
    menu: '{ main: { parent: home } }',
  }),
});

const activeEntry = {
  '/': '/',
  '/guide/': '/',
  '/guide/install/': '/',
  '/reference/': '/reference/',
  '/reference/api/': '/reference/',
  '/blog/post/': '/blog/',
};

const activeEntries = (h) =>
  [
    ...new JSDOM(h).window.document.querySelectorAll(
      '.td-navbar .nav-link.active',
    ),
  ].map((a) => a.getAttribute('href'));

for (const [site, homeFields, mode] of [
  ['docs-homed site', { type: 'docs' }, 'full'],
  ['docs-homed site', { type: 'docs' }, 'shared'],
  ['ordinary site', {}, 'full'],
]) {
  test(`${site}, ${mode} mode: the home page's entry is active only where no other entry is`, async () => {
    const { publicFile } = buildCleanSite(
      `navbar-active-entry-${site.replace(/\W+/g, '-')}-${mode}`,
      { files: files(homeFields), env: { HUGO_PARAMS_TD_CHROME: mode } },
    );
    const page = (url) => publicFile(`${url.slice(1)}index.html`);

    if (mode === 'shared') {
      assert.ok(
        !chrome.navbar(page('/guide/')),
        'shared-mode page starts without a navbar',
      );
    }
    for (const [url, entry] of Object.entries(activeEntry)) {
      let h = page(url);
      if (mode === 'shared') {
        h = await inlineChrome(h, {
          url: `https://example.org${url}`,
          resolveDonor: page,
        });
      }
      assert.deepEqual(activeEntries(h), [entry], `active entry on ${url}`);
    }
  });
}
