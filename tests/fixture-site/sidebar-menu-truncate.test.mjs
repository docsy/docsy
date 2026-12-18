// `params.ui.sidebar_menu_truncate` set in YAML config (#2898). Since Hugo
// 0.152, YAML integers decode as uint64, so the sidebar's truncated-entry count
// must not wrap around when a section has fewer entries than the limit.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCleanSite, buildSite } from './lib/build-site.mjs';
import { frontMatter } from './lib/fixtures.mjs';

const files = {
  'content/docs/_index.md': frontMatter({ title: 'Docs' }) + 'Docs\n',
  'content/docs/a.md': frontMatter({ title: 'A' }) + 'A\n',
  'content/docs/b.md': frontMatter({ title: 'B' }) + 'B\n',
  'content/docs/c.md': frontMatter({ title: 'C' }) + 'C\n',
};

const truncateConfig = (n) =>
  `params:\n  ui:\n    sidebar_menu_truncate: ${n}\n`;

test('a YAML limit above the section size warns of no truncation', () => {
  buildCleanSite('sidebar-menu-truncate-above', {
    files,
    extraConfig: truncateConfig(1000),
  });
});

test('a YAML limit below the section size warns with the real count', () => {
  const r = buildSite('sidebar-menu-truncate-below', {
    files,
    extraConfig: truncateConfig(2),
  });
  const output = r.stdout + r.stderr;
  assert.equal(r.status, 0, `hugo build succeeded:\n${output}`);
  assert.match(
    output,
    /WARNING: 1 sidebar entries have been truncated\. .* at least 3 \(from 2\) .* Section: \/docs\b/,
  );
  const html = r.publicFile('docs/index.html');
  assert.ok(html.includes('id="m-docsb-li"'), 'entries within the limit kept');
  assert.ok(
    !html.includes('id="m-docsc-li"'),
    'the entry past the limit is left out of the sidebar',
  );
});
