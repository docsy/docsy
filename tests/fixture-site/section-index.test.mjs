// The section index (_partials/section-index.html) lists a page's direct
// children. Each fixture is a site shape where the list is not what a query
// over the whole site's pages gives.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { buildCleanSite } from './lib/build-site.mjs';
import { frontMatter } from './lib/fixtures.mjs';

const page = (title, extra = {}) => frontMatter({ title, ...extra });

const listed = (site, rel) =>
  [
    ...new JSDOM(site.publicFile(rel)).window.document.querySelectorAll(
      '.section-index .entry a',
    ),
  ].map((a) => a.getAttribute('href'));

// The "Section pages" of a page's Markdown version.
const listedInMarkdown = (site, rel) =>
  [
    ...site
      .publicFile(rel)
      .split('\nSection pages:\n')[1]
      .matchAll(/^- \[.*?\]\((.*?)\)/gm),
  ].map((m) => m[1]);

test('a section without _index.md lists its direct children', () => {
  const site = buildCleanSite('section-index-no-index-file', {
    files: {
      'content/docs/page.md': page('Page'),
      'content/docs/sub/_index.md': page('Sub'),
      'content/docs/sub/deep.md': page('Deep'),
    },
  });
  assert.deepEqual(
    listed(site, 'docs/index.html'),
    ['/docs/page/', '/docs/sub/'],
    'docs lists its page and its subsection, nothing deeper',
  );
});

test('a section lists a child page with build.list: local', () => {
  const site = buildCleanSite('section-index-list-local', {
    files: {
      'content/docs/_index.md': page('Docs'),
      'content/docs/local.md': page('Local', { build: '{ list: local }' }),
      'content/docs/plain.md': page('Plain'),
    },
  });
  assert.deepEqual(
    listed(site, 'docs/index.html'),
    ['/docs/local/', '/docs/plain/'],
    'docs lists both of its pages',
  );
});

// FIXME: throwaway. Shows docsy/docsy#2449 fixed; remove once the issue's
// reporter confirms.
test('a section made by a content adapter lists its own pages only', () => {
  const site = buildCleanSite('section-index-content-adapter', {
    files: {
      'content/docs/_index.md': page('Docs'),
      'content/docs/_content.gotmpl':
        '{{ $.AddPage (dict "path" "a" "kind" "section" "title" "A") }}\n' +
        '{{ $.AddPage (dict "path" "a/one" "title" "One") }}\n' +
        '{{ $.AddPage (dict "path" "b" "kind" "section" "title" "B") }}\n' +
        '{{ $.AddPage (dict "path" "b/two" "title" "Two") }}\n',
    },
  });
  assert.deepEqual(
    listed(site, 'docs/a/index.html'),
    ['/docs/a/one/'],
    'section a lists its own page alone',
  );
});

test('a home layout that calls the partial lists top-level sections', () => {
  const site = buildCleanSite('section-index-home-layout', {
    files: {
      'layouts/home.html':
        '{{ define "main" }}{{ partial "section-index.html" . }}{{ end }}\n',
      'content/_index.md': page('Home'),
      'content/about.md': page('About'),
      'content/docs/_index.md': page('Docs'),
    },
  });
  assert.deepEqual(
    listed(site, 'index.html'),
    ['/about/', '/docs/'],
    'home lists its page and its section',
  );
});

test('a docs-typed home lists every direct child, whatever its type', () => {
  const site = buildCleanSite('section-index-docs-home', {
    files: {
      'content/_index.md': page('Home', { type: 'docs' }),
      'content/blog/_index.md': page('Blog'),
      'content/guides/_index.md': page('Guides', { type: 'docs' }),
      'content/loose.md': page('Loose'),
    },
  });
  assert.deepEqual(
    listed(site, 'index.html'),
    ['/blog/', '/guides/', '/loose/'],
    'home lists its two sections and its page',
  );
});

test('a section leaves out the pages hidden from the sidebar, unless they opt back in', () => {
  const site = buildCleanSite('section-index-toc-hide', {
    extraConfig: 'outputs:\n  section: [HTML, markdown]\n',
    files: {
      'content/docs/_index.md': page('Docs'),
      'content/docs/plain.md': page('Plain'),
      'content/docs/toc-hide.md': page('Hidden', { toc_hide: true }),
      'content/docs/toc-hide-kept.md': page('Kept', {
        toc_hide: true,
        hide_summary: false,
      }),
      'content/docs/hide-summary.md': page('Curated', { hide_summary: true }),
    },
  });
  const expected = ['/docs/toc-hide-kept/', '/docs/plain/'];
  assert.deepEqual(
    listed(site, 'docs/index.html'),
    expected,
    'section index lists the plain page and the one that opts back in',
  );
  assert.deepEqual(
    listedInMarkdown(site, 'docs/index.md'),
    expected,
    'Markdown version lists the same pages',
  );
});
