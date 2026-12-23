// The sidebar's limit on entries per section, `ui.sidebar_menu_truncate`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSite } from './lib/build-site.mjs';
import { frontMatter, navLinks } from './lib/fixtures.mjs';

test('only a section over the limit is truncated, with a warning', () => {
  const r = buildSite('sidebar-truncate', {
    files: {
      'content/docs/_index.md': frontMatter({ title: 'At the limit' }),
      'content/docs/over/_index.md': frontMatter({ title: 'Over' }),
      'content/docs/over/a.md': frontMatter({ title: 'A' }),
      'content/docs/over/b.md': frontMatter({ title: 'B' }),
      'content/docs/over/c.md': frontMatter({ title: 'C' }),
      'content/docs/under/_index.md': frontMatter({ title: 'Under' }),
      'content/docs/under/d.md': frontMatter({ title: 'D' }),
    },
    // Hugo reads a YAML integer as unsigned, unlike a TOML one.
    extraConfig: 'params:\n  ui:\n    sidebar_menu_truncate: 2\n',
  });
  const output = r.stdout + r.stderr;
  assert.equal(r.status, 0, `hugo build succeeds:\n${output}`);
  assert.deepEqual(
    navLinks(r.publicFile('docs/index.html')),
    [
      '/docs/',
      '/docs/over/',
      '/docs/over/a/',
      '/docs/over/b/',
      '/docs/under/',
      '/docs/under/d/',
    ],
    'sidebar leaves out only the entry past the limit',
  );
  assert.deepEqual(
    output.match(/WARN.*/g),
    [
      'WARN  WARNING: 1 sidebar entries have been truncated. To avoid this, increase `params.ui.sidebar_menu_truncate` to at least 3 (from 2) in your config file. Section: /docs/over',
    ],
    'build warns only about the section over the limit',
  );
});
