import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCleanSite } from './lib/build-site.mjs';

test('_param title prints the page title, with no deprecation notice', () => {
  const r = buildCleanSite('param-title', {
    files: {
      'content/docs/_index.md':
        '---\ntitle: Page title\n---\n\nT=[{{% _param title %}}]\n',
    },
    extraConfig: 'params:\n  title: Site param\n',
    args: ['--logLevel', 'info'],
  });
  assert.match(
    r.publicFile('docs/index.html'),
    /T=\[Page title\]/,
    'page title is printed',
  );
  assert.doesNotMatch(
    r.stdout + r.stderr,
    /deprecated/,
    'build log is free of deprecation notices',
  );
});
