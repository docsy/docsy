// The root of each page's sidebar tree on a docs-homed site, in both chrome
// build modes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCleanSite } from './lib/build-site.mjs';
import { frontMatter, navLinks } from './lib/fixtures.mjs';

const modes = { full: {}, shared: { HUGO_PARAMS_TD_CHROME: 'shared' } };

const docs = { cascade: '{ type: docs }' };

// `docs` sections and a top-level `docs` page; a section of another type that
// the home page's tree shows, and one that it hides.
const files = {
  'content/_index.md': frontMatter({ title: 'Home', type: 'docs' }),
  'content/get-started/_index.md': frontMatter({
    title: 'Get started',
    ...docs,
  }),
  'content/get-started/install.md': frontMatter({ title: 'Install' }),
  'content/concepts/_index.md': frontMatter({ title: 'Concepts', ...docs }),
  'content/concepts/model.md': frontMatter({ title: 'Model' }),
  'content/faq.md': frontMatter({ title: 'FAQ', type: 'docs' }),
  'content/news/_index.md': frontMatter({
    title: 'News',
    cascade: '{ type: blog }',
  }),
  'content/news/item.md': frontMatter({ title: 'Item' }),
  'content/blog/_index.md': frontMatter({ title: 'Blog', toc_hide: true }),
  'content/blog/post.md': frontMatter({ title: 'Post' }),
};

// Each page with the root of its sidebar tree, and each root with its tree.
const roots = {
  '/': '/',
  '/get-started/': '/',
  '/get-started/install/': '/',
  '/concepts/model/': '/',
  '/faq/': '/',
  '/news/item/': '/',
  '/blog/': '/blog/',
  '/blog/post/': '/blog/',
};
const trees = {
  '/': [
    '/',
    '/get-started/',
    '/get-started/install/',
    '/concepts/',
    '/concepts/model/',
    '/faq/',
    '/news/',
    '/news/item/',
  ],
  '/blog/': ['/blog/', '/blog/post/'],
};

const attr = (name) => (h) => h.match(new RegExp(`${name}="([^"]+)"`))?.[1];
const navDonor = attr('data-nav-donor');
const pageOf = (r) => (url) => r.publicFile(`${url.slice(1)}index.html`);

for (const [mode, env] of Object.entries(modes)) {
  test(`${mode} mode: the home page of a docs-homed site is the root of a page's sidebar tree, unless its tree hides the page's top-level section`, () => {
    const page = pageOf(
      buildCleanSite(`docs-homed-sidebar-root-${mode}`, { files, env }),
    );

    for (const [url, root] of Object.entries(roots)) {
      const h = page(url);
      // A page without a tree of its own names its donor, in shared mode.
      assert.equal(
        navDonor(h) ?? navLinks(h)[0],
        root,
        `sidebar of ${url} is rooted at ${root}`,
      );
      if (mode === 'shared') {
        assert.equal(
          !navDonor(h),
          url === root,
          `only a root keeps its own sidebar (${url})`,
        );
      }
    }
    for (const [root, links] of Object.entries(trees)) {
      assert.deepEqual(
        navLinks(page(root)).sort(),
        [...links].sort(),
        `tree of ${root} holds its pages`,
      );
    }
  });

  // Shared mode's donor stays the home page, which names the narrowed root.
  test(`${mode} mode: sidebar_root_for narrows the root from the home page`, () => {
    const page = pageOf(
      buildCleanSite(`docs-homed-sidebar-root-narrowed-${mode}`, {
        files: {
          ...files,
          'content/concepts/_index.md': frontMatter({
            title: 'Concepts',
            sidebar_root_for: 'self',
            ...docs,
          }),
        },
        extraConfig: 'params:\n  ui:\n    sidebar_root_enabled: true\n',
        env,
      }),
    );
    const narrowed = page('/concepts/model/');
    const other = page('/get-started/install/');
    if (mode === 'full') {
      const rootId = attr('data-sidebar-root-id');
      assert.equal(rootId(narrowed), '/concepts/', 'section is the root');
      assert.equal(rootId(other), '/', 'home page is the root elsewhere');
    } else {
      const navRoot = attr('data-nav-root');
      assert.equal(navDonor(narrowed), '/', 'home page is the donor');
      assert.equal(navRoot(narrowed), '/concepts/', 'section is named as root');
      assert.equal(navRoot(other), undefined, 'no root named elsewhere');
    }
  });
}
