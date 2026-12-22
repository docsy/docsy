// llms.txt and the links to it: sites with pages named `docs` but no docs
// section (docsy/docsy#2875), sites without llms.txt, LLMS output on sections,
// and a site's own template.

import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCleanSite, buildSite } from './lib/build-site.mjs';
import { describedbyLinks, frontMatter, llmsOutputs } from './lib/fixtures.mjs';

const leaf = (title, { llmsLink = true } = {}) =>
  frontMatter({ title }) +
  (llmsLink
    ? 'Leaf page; see [{{% _root-llms-txt-path %}}](<{{% _root-llms-txt-path %}}>).\n'
    : 'Leaf page\n');

const build = (name, files, extraConfig) =>
  buildCleanSite(name, { files, extraConfig });

const page = (title, body = title, extra = {}) =>
  frontMatter({ title, ...extra }) + `${body}\n`;

const home = {
  'content/_index.md': page('Home', 'Home body', {
    description: 'Site summary',
  }),
  'content/guides/_index.md': page('Guides', 'Guides landing'),
};
// A nested section named docs, with a subsection of its own (what llms.txt's
// documentation index would list if it mistook it for the docs section).
const nestedDocsSection = {
  'content/guides/docs/_index.md': page('Guides docs', 'Nested'),
  'content/guides/docs/sub/_index.md': page('Sub'),
};
const oneNestedDocs = { ...home, ...nestedDocsSection };
// Plus a nested leaf named docs: two candidates, no `/docs` section.
const twoNestedDocs = {
  ...oneNestedDocs,
  'content/reference/_index.md': page('Reference'),
  'content/reference/docs.md': page('Reference docs', 'Leaf'),
};

test('a site with no /docs section and two pages named docs builds', () => {
  const b = buildCleanSite('llms-two-docs', {
    files: twoNestedDocs,
    extraConfig: llmsOutputs,
  });
  for (const rel of [
    'index.html',
    'guides/docs/index.html',
    'reference/docs/index.html',
    '404.html',
  ]) {
    const html = b.publicFile(rel);
    assert.deepEqual(
      describedbyLinks(html),
      ['<link rel="describedby" href="https://example.org/llms.txt">'],
      `${rel} head links the home's llms.txt as describedby, once`,
    );
    assert.ok(
      html.includes("For AI agents: the site's llms.txt is at /llms.txt"),
      `${rel} directive points at the home's llms.txt`,
    );
  }
  const llms = b.publicFile('llms.txt');
  assert.ok(llms.includes('\n> Site summary\n'), 'llms.txt quotes the home');
  assert.ok(
    !llms.includes('## Documentation index'),
    'llms.txt omits the documentation index without a /docs section',
  );
});

test('a single nested section named docs is left out of the docs section lookup', () => {
  const b = buildCleanSite('llms-one-docs', {
    files: oneNestedDocs,
    extraConfig: llmsOutputs,
  });
  const llms = b.publicFile('llms.txt');
  assert.ok(
    !llms.includes('## Documentation index'),
    'llms.txt omits the documentation index without a /docs section',
  );
  assert.ok(
    !llms.includes('guides/docs/sub'),
    'llms.txt leaves the nested docs section unindexed',
  );
});

test('site without llms.txt omits the Markdown llms.txt link', () => {
  const b = build(
    'llms-md-link-off',
    {
      'content/_index.md': frontMatter({ title: 'Home' }) + 'Home body\n',
      'content/docs/install.md':
        frontMatter({ title: 'Install' }) + 'Leaf page\n',
      'content/docs/described.md':
        frontMatter({ title: 'Described', description: 'A summary' }) +
        'Body\n',
      'content/docs/bare.md': frontMatter({ title: 'Bare' }),
    },
    'outputs:\n  home: [HTML, markdown]\n  page: [HTML, markdown]\n',
  );
  assert.equal(
    b.publicFile('docs/bare/index.md'),
    '# Bare\n',
    'title-only Markdown version ends with one newline',
  );
  const md = b.publicFile('docs/install/index.md');
  assert.doesNotMatch(
    md,
    /llms\.txt/,
    'Markdown version omits the llms.txt link',
  );
  assert.ok(
    md.startsWith('# Install\n\nLeaf page'),
    'title and content stay separated without the link',
  );
  assert.ok(
    b
      .publicFile('docs/described/index.md')
      .startsWith('# Described\n\n> A summary\n\n---\n\nBody'),
    'description and content stay separated without the link',
  );
});

test('the _root-llms-txt-path shortcode fails the build on a site without llms.txt', () => {
  const r = buildSite('llms-shortcode-no-llms', {
    files: {
      'content/_index.md': frontMatter({ title: 'Home' }) + 'Home body\n',
      'content/docs/install.md': leaf('Install'),
    },
    extraConfig: 'outputs:\n  home: [HTML, markdown]\n',
  });
  assert.notEqual(r.status, 0, 'build fails');
  assert.match(
    r.stderr,
    /install\.md.*shortcode "_root-llms-txt-path": this site publishes no llms\.txt/,
    'error names the page and the shortcode',
  );
});

const sectionKindFiles = (leafOptions = {}) => ({
  'content/_index.md':
    frontMatter({ title: 'Home', description: 'Site summary' }) + 'Home body\n',
  'content/docs/_index.md':
    frontMatter({ title: 'Docs', description: 'Docs summary' }) +
    'Docs landing\n',
  'content/docs/install.md': leaf('Install', leafOptions),
});

test('a section-kind llms.txt is the site overview, with the home page summary', () => {
  const b = build(
    'llms-section-kind',
    sectionKindFiles(),
    'outputs:\n  home: [HTML, markdown, LLMS]\n  section: [HTML, markdown, LLMS]\n',
  );
  const root = b.publicFile('llms.txt');
  const section = b.publicFile('docs/llms.txt');
  assert.ok(
    root.includes('\n> Site summary\n'),
    'root llms.txt quotes the home',
  );
  assert.equal(section, root, 'section llms.txt matches the root one');
  for (const page of ['docs/index.html', 'docs/install/index.html']) {
    assert.deepEqual(
      describedbyLinks(b.publicFile(page)),
      ['<link rel="describedby" href="https://example.org/llms.txt">'],
      `${page} head links only the root llms.txt as describedby`,
    );
  }
});

test('section-only LLMS publishes section llms.txt but no directive or describedby link', () => {
  const b = build(
    'llms-section-only',
    sectionKindFiles({ llmsLink: false }),
    'outputs:\n  home: [HTML, markdown]\n  section: [HTML, markdown, LLMS]\n',
  );
  assert.ok(
    b.publicFile('docs/llms.txt').startsWith('# llms-section-only fixture\n'),
    'section llms.txt is published',
  );
  for (const page of [
    'index.html',
    'docs/index.html',
    'docs/install/index.html',
  ]) {
    const html = b.publicFile(page);
    assert.ok(
      !html.includes('rel="describedby"'),
      `${page} omits the describedby link`,
    );
    assert.ok(!html.includes('For AI agents'), `${page} omits the directive`);
  }
  assert.doesNotMatch(
    b.publicFile('index.md'),
    /llms\.txt/,
    'root Markdown version omits the llms.txt link',
  );
});

test('section-only LLMS: the _root-llms-txt-path shortcode still fails the build', () => {
  const r = buildSite('llms-section-only-shortcode', {
    files: sectionKindFiles(),
    extraConfig:
      'outputs:\n  home: [HTML, markdown]\n  section: [HTML, markdown, LLMS]\n',
  });
  assert.notEqual(r.status, 0, 'build fails');
  assert.match(
    r.stderr,
    /install\.md.*shortcode "_root-llms-txt-path": this site publishes no llms\.txt/,
    'error names the page and the shortcode',
  );
});

test("a site's layouts/index.llms.txt override still renders the home's llms.txt", () => {
  const b = build(
    'llms-home-override',
    {
      'content/_index.md': frontMatter({ title: 'Home' }) + 'Home body\n',
      'content/docs/install.md':
        frontMatter({ title: 'Install' }) + 'Leaf page\n',
      'layouts/index.llms.txt': 'SITE OVERRIDE for {{ .Site.Title }}\n',
    },
    'outputs:\n  home: [HTML, markdown, LLMS]\n',
  );
  assert.ok(
    b.publicFile('llms.txt').startsWith('SITE OVERRIDE for'),
    'home llms.txt renders from the site override',
  );
});
