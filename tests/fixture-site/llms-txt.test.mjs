// llms.txt and what points to it, on sites with and without one: the in-body
// directive (theme/layouts/_partials/llms-directive.html), the head's
// rel="describedby" link, and the Markdown pages' link.

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildSite } from './lib/build-site.mjs';
import { describedbyLinks, llmsOutputs } from './lib/fixtures.mjs';

const files = {
  'content/_index.md': '---\ntitle: Home\n---\nHome body\n',
  'content/docs/_index.md': '---\ntitle: Docs\n---\nDocs landing\n',
  'content/docs/install.md': '---\ntitle: Install\n---\nLeaf page\n',
  'content/blog/_index.md': '---\ntitle: Blog\n---\nBlog landing\n',
  'content/blog/first.md':
    '---\ntitle: First\ndate: 2026-08-01\n---\nPost body\n',
  'content/docs/html-only.md':
    '---\ntitle: HTML only\noutputs: [HTML]\n---\nNo markdown output\n',
};

function build(name, extraConfig, siteFiles = files) {
  const r = buildSite(name, { files: siteFiles, extraConfig });
  assert.equal(
    r.status,
    0,
    `fixture hugo build succeeds:\n${r.stdout}${r.stderr}`,
  );
  return r;
}

test('llms.txt-enabled site carries the directive on every page kind', () => {
  const b = build('llms-txt-on', llmsOutputs);
  for (const page of [
    'index.html',
    'docs/index.html',
    'docs/install/index.html',
    'blog/first/index.html',
  ]) {
    const html = b.publicFile(page);
    const at = html.search(
      /<div class="visually-hidden" aria-hidden="true" data-pagefind-ignore>\s*For AI agents: the site's llms\.txt is at \/llms\.txt\./,
    );
    assert.ok(at > 0, `hidden directive is present in ${page}`);
    const nav = html.indexOf('td-navbar');
    assert.ok(at < nav, `directive precedes the navbar in ${page}`);
  }
});

test('llms.txt-enabled site links its llms.txt as rel="describedby" in every page head', () => {
  const b = build('llms-txt-on', llmsOutputs);
  const link = '<link rel="describedby" href="https://example.org/llms.txt">';
  for (const page of [
    'index.html',
    'docs/index.html',
    'docs/install/index.html',
    'docs/html-only/index.html',
    'blog/first/index.html',
    '404.html',
  ]) {
    assert.deepEqual(
      describedbyLinks(b.publicFile(page)),
      [link],
      `${page} head links llms.txt, once`,
    );
  }
});

test('pages of a second language point at its own llms.txt', () => {
  const b = build(
    'llms-txt-second-language',
    `${llmsOutputs}languages:\n  en: { weight: 1 }\n  fr: { weight: 2 }\n`,
    {
      ...files,
      'content/_index.fr.md': '---\ntitle: Accueil\n---\nAccueil\n',
    },
  );
  const html = b.publicFile('fr/index.html');
  assert.ok(
    html.includes("For AI agents: the site's llms.txt is at /fr/llms.txt"),
    'directive names /fr/llms.txt',
  );
  assert.deepEqual(
    describedbyLinks(html),
    ['<link rel="describedby" href="https://example.org/fr/llms.txt">'],
    'head links /fr/llms.txt, once',
  );
  assert.ok(
    b
      .publicFile('fr/llms.txt')
      .includes('- [Home page](https://example.org/fr/index.md)'),
    '/fr/llms.txt links its own home page',
  );
});

test('directive names the page Markdown alternate when one exists', () => {
  const b = build('llms-txt-on', llmsOutputs);
  assert.ok(
    b
      .publicFile('docs/install/index.html')
      .includes('This page has a Markdown version at /docs/install/index.md'),
    'leaf page directive links its Markdown version',
  );
  const htmlOnly = b.publicFile('docs/html-only/index.html');
  assert.ok(
    htmlOnly.includes('For AI agents'),
    'HTML-only page still carries the directive',
  );
  assert.ok(
    !htmlOnly.includes('Markdown version at'),
    'HTML-only page directive omits the Markdown pointer',
  );
});

test('site without llms.txt emits no directive or describedby link', () => {
  const b = build('llms-txt-off');
  for (const page of ['index.html', 'docs/install/index.html']) {
    const html = b.publicFile(page);
    assert.ok(!html.includes('For AI agents'), `${page} omits the directive`);
    assert.ok(
      !html.includes('rel="describedby"'),
      `${page} omits the describedby link`,
    );
  }
});

test('Markdown pages of a site without llms.txt have no link to it, and keep their separators', () => {
  const b = build(
    'llms-txt-off-markdown',
    'outputs:\n  home: [HTML, markdown]\n  page: [HTML, markdown]\n',
    {
      ...files,
      'content/docs/described.md':
        '---\ntitle: Described\ndescription: A summary\n---\nBody\n',
      'content/docs/bare.md': '---\ntitle: Bare\n---\n',
    },
  );
  for (const [page, markdown] of [
    ['bare', '# Bare\n'],
    ['install', '# Install\n\nLeaf page\n'],
    ['described', '# Described\n\n> A summary\n\n---\n\nBody\n'],
  ]) {
    assert.equal(
      b.publicFile(`docs/${page}/index.md`),
      markdown,
      `Markdown version of ${page}`,
    );
  }
});

// docsy/docsy#2875
test('a site without a /docs section, but with two pages named docs, has no documentation index', () => {
  const b = build('llms-txt-two-docs', llmsOutputs, {
    'content/_index.md': '---\ntitle: Home\n---\nHome body\n',
    'content/guides/_index.md': '---\ntitle: Guides\n---\nGuides landing\n',
    'content/guides/docs/_index.md': '---\ntitle: Guides docs\n---\nNested\n',
    'content/guides/docs/sub/_index.md': '---\ntitle: Sub\n---\nNested\n',
    'content/reference/docs.md': '---\ntitle: Reference docs\n---\nLeaf\n',
  });
  const llms = b.publicFile('llms.txt');
  assert.ok(llms.includes('## Site index'), 'llms.txt has a site index');
  assert.ok(
    !llms.includes('## Documentation index'),
    'llms.txt has no documentation index',
  );
});

test('llms.txt of a docs-homed site indexes its top-level docs pages and sections, in the sidebar or not', () => {
  const b = build('llms-txt-docs-homed', llmsOutputs, {
    'content/_index.md': '---\ntitle: Home\ntype: docs\n---\n',
    'content/api/_index.md':
      '---\ntitle: API\ntoc_hide: true\ncascade: { type: docs }\n---\n',
    'content/blog/_index.md': '---\ntitle: Blog\n---\n',
    'content/guide/_index.md':
      '---\ntitle: Guide\ncascade: { type: docs }\n---\n',
    'content/guide/details.md': '---\ntitle: Details\n---\n',
    'content/install.md': '---\ntitle: Install\ntype: docs\n---\n',
  });
  assert.ok(
    b
      .publicFile('llms.txt')
      .includes(
        '\n## Documentation index\n\n' +
          '- [API](https://example.org/api/index.md)\n' +
          '- [Guide](https://example.org/guide/index.md)\n' +
          '- [Install](https://example.org/install/index.md)\n\n' +
          '## Site locales\n',
      ),
    'documentation index lists API, Guide and Install only',
  );
});
