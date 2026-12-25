// A link in a page's `description` leads where the same link in the page's body
// leads, wherever the theme shows the description.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { buildCleanSite } from './lib/build-site.mjs';
import { frontMatter } from './lib/fixtures.mjs';

const links = '[same page](#options) [relative](../)';
const page = (title, extra = {}) =>
  frontMatter({ title, description: `'${links}'`, ...extra }) + links + '\n';

const hrefs = (site, rel, selector) => {
  const { document } = new JSDOM(site.publicFile(rel)).window;
  const found = [...document.querySelectorAll(`${selector} a`)];
  assert.ok(found.length, `${rel}: ${selector} has links`);
  return found.map((a) => a.getAttribute('href'));
};

test('description links lead where body links do', () => {
  const site = buildCleanSite('description-links', {
    extraConfig: 'outputs: { section: [HTML, print] }\n',
    files: {
      'content/docs/_index.md': frontMatter({ title: 'Docs' }),
      'content/docs/s/_index.md': page('S', { tags: '[t]' }),
      'content/docs/s/leaf.md': page('Leaf'),
      'content/api/_index.md': page('API', { type: 'swagger' }),
      'content/blog/_index.md': page('Blog'),
      'content/blog/post.md': page('Post', { date: '2026-01-01' }),
    },
  });
  for (const rel of [
    'docs/s/index.html',
    'docs/s/leaf/index.html',
    'api/index.html',
    'blog/post/index.html',
    '_print/docs/s/index.html',
    '_print/blog/index.html',
  ]) {
    assert.deepEqual(
      hrefs(site, rel, '.lead'),
      hrefs(site, rel, ':is(.td-content, .content) > p'),
      `${rel}: lead links match body links`,
    );
  }
  const expected = ['/docs/s/#options', '/docs/'];
  assert.deepEqual(
    hrefs(site, 'docs/index.html', '.section-index p'),
    expected,
    'section index links resolve from the listed page',
  );
  assert.deepEqual(
    hrefs(site, 'tags/t/index.html', '.article-teaser > p'),
    expected,
    'tag page links resolve from the listed page',
  );
});

test('a description is Markdown, whatever the format of its page', () => {
  const site = buildCleanSite('description-links-org', {
    extraConfig: "security: { allowContent: ['.*'] }\n",
    files: { 'content/docs/org.org': page('Org') },
  });
  assert.deepEqual(
    hrefs(site, 'docs/org/index.html', '.lead'),
    ['/docs/org/#options', '/'],
    'lead of an Org page has Markdown links',
  );
});
