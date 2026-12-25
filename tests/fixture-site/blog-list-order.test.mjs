// Blog list pages follow the sidebar's order: https://github.com/docsy/docsy/issues/1197

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { buildCleanSite } from './lib/build-site.mjs';
import { frontMatter, navLinks } from './lib/fixtures.mjs';

const post = (title, date, extra = {}) =>
  frontMatter({ title, date, ...extra });

// Year headings and post links of a list page, in document order.
const listed = (site, rel) =>
  [
    ...new JSDOM(site.publicFile(rel)).window.document.querySelectorAll(
      '.td-blog-posts > .h2, .td-blog-posts-list__item h5 a',
    ),
  ].map((el) => el.getAttribute('href') ?? el.textContent);

test('blog list and sidebar order posts alike, across list pages', () => {
  const site = buildCleanSite('blog-list-order', {
    extraConfig: 'pagination:\n  pagerSize: 2\n',
    files: {
      'content/blog/_index.md': frontMatter({ title: 'Blog' }),
      'content/blog/a.md': post('A', '2026-02-02'),
      'content/blog/b.md': post('B', '2026-02-02T09:00:00Z'),
      'content/blog/c.md': post('C', '2026-02-02T09:00:00Z'),
      'content/blog/old.md': post('Old', '2025-01-01'),
      'content/blog/weighted.md': post('Weighted', '2026-01-15', { weight: 1 }),
    },
  });
  assert.deepEqual(
    ['', 'page/2/', 'page/3/'].map((p) => listed(site, `blog/${p}index.html`)),
    [
      ['Posts in 2026', '/blog/weighted/', '/blog/b/'],
      ['Posts in 2026', '/blog/c/', '/blog/a/'],
      ['Posts in 2025', '/blog/old/'],
    ],
    'years run newest first, each in default page order',
  );
  assert.deepEqual(
    navLinks(site.publicFile('blog/index.html')),
    ['', 'weighted/', 'b/', 'c/', 'a/', 'old/'].map((p) => `/blog/${p}`),
    'sidebar has the same order',
  );
});
