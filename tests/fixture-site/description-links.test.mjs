// A link in a page's `description` resolves from that page, wherever the theme
// shows the description.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCleanSite } from './lib/build-site.mjs';
import { frontMatter } from './lib/fixtures.mjs';

const page = (title, extra = {}) =>
  frontMatter({ title, description: "'[link](#x)'", ...extra });

test('description links resolve from the described page', () => {
  const site = buildCleanSite('description-links', {
    extraConfig: 'outputs: { section: [HTML, print] }\n',
    files: {
      'content/docs/_index.md': page('Docs'),
      'content/docs/leaf.md': page('Leaf', { tags: '[t]' }),
      'content/api/_index.md': page('API', { type: 'swagger' }),
      'content/blog/post.md': page('Post', { date: '2026-01-01' }),
    },
  });
  for (const [rel, ...expected] of [
    ['docs/index.html', '/docs/#x', '/docs/leaf/#x'], // lead, section index
    ['docs/leaf/index.html', '/docs/leaf/#x'],
    ['api/index.html', '/api/#x'],
    ['blog/post/index.html', '/blog/post/#x'],
    ['tags/t/index.html', '/docs/leaf/#x'],
    ['_print/docs/index.html', '/docs/#x', '/docs/leaf/#x'],
    ['_print/blog/index.html', '/blog/post/#x'],
  ]) {
    const links = site.publicFile(rel).matchAll(/href="([^"]*#x)"/g);
    assert.deepEqual(
      [...links].map((m) => m[1]),
      expected,
      `${rel}: description links`,
    );
  }
});
