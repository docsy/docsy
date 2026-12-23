// Cases: CCR-03 (navbar), CCR-20 (docs-homed donor page). See the CCR case registry in tests/fixture-site/README.md.
// The active entries of the navbar when the home page has an entry, in both
// chrome build modes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { buildCleanSite } from './lib/build-site.mjs';
import { chrome, frontMatter } from './lib/fixtures.mjs';
import { inlineChrome } from '../site-equivalence/lib/equivalence.mjs';

const modes = { full: {}, shared: { HUGO_PARAMS_TD_CHROME: 'shared' } };

const docs = { type: 'docs' };
const docsSection = { cascade: '{ type: docs }' };
const inMenu = { menu: '{ main: {} }' };

const sites = {
  'docs-homed site': { home: docs, sections: inMenu },
  'docs-homed site with no other entry': { home: docs, sections: {} },
  'ordinary site': { home: {}, sections: inMenu },
};

const files = ({ home, sections }) => ({
  'content/_index.md': frontMatter({
    title: 'Home',
    menu: '{ main: { identifier: home } }',
    ...home,
  }),
  'content/guide/_index.md': frontMatter({ title: 'Guide', ...docsSection }),
  'content/guide/install.md': frontMatter({ title: 'Install' }),
  'content/reference/_index.md': frontMatter({
    title: 'Reference',
    ...docsSection,
    ...sections,
  }),
  'content/reference/api.md': frontMatter({ title: 'API' }),
  'content/blog/_index.md': frontMatter({ title: 'Blog', ...sections }),
  // A child of the home page's entry in the menu, and of `blog` in the content.
  'content/blog/post.md': frontMatter({
    title: 'Post',
    menu: '{ main: { parent: home } }',
  }),
});

// Each page with its active entry, when the sections in the menu are
// `reference` and `blog`.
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

for (const [name, site] of Object.entries(sites)) {
  for (const [mode, env] of Object.entries(modes)) {
    test(`${name}, ${mode} mode: the home page's entry is active only where no other entry is`, async () => {
      const { publicFile } = buildCleanSite(
        `navbar-active-entry-${name.replace(/\W+/g, '-')}-${mode}`,
        { files: files(site), env },
      );
      const page = (url) => publicFile(`${url.slice(1)}index.html`);

      for (const [url, entry] of Object.entries(activeEntry)) {
        let h = page(url);
        if (mode === 'shared') {
          assert.equal(
            chrome.placeholder(h, 'navbar', '/'),
            url !== '/',
            `navbar of ${url} is a placeholder, except on the home page`,
          );
          h = await inlineChrome(h, {
            url: `https://example.org${url}`,
            resolveDonor: page,
          });
        }
        assert.deepEqual(
          activeEntries(h),
          [site.sections === inMenu ? entry : '/'],
          `active entry on ${url}`,
        );
      }
    });
  }
}
