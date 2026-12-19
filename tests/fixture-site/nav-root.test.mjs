// Tests for the left-nav root on a docs-homed site
// (_partials/sidebar-args.html): a documentation page
// (_partials/td/is-in-home-sidebar-tree-of-docs-homed-site.html) roots at the
// home, any other page at its own top-level section, in both chrome build
// modes.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildCleanSite, buildSite } from './lib/build-site.mjs';
import { frontMatter, navLinks } from './lib/fixtures.mjs';

const modes = { full: {}, shared: { HUGO_PARAMS_TD_CHROME: 'shared' } };

const docsSection = (title, weight, fields = {}) =>
  frontMatter({ title, weight, cascade: '{ type: docs }', ...fields });

// Fixture A, the plain docs-homed site: sections that declare themselves
// documentation, a documentation page at the root, and content that is not
// documentation.
const fixtureA = {
  'content/_index.md': frontMatter({ title: 'Home', type: 'docs' }),
  'content/get-started/_index.md': docsSection('Get started', 1),
  'content/get-started/install.md': frontMatter({
    title: 'Install',
    tags: '[setup]',
  }),
  'content/concepts/_index.md': docsSection('Concepts', 2),
  'content/concepts/model.md': frontMatter({ title: 'Model', type: 'blog' }),
  'content/faq.md': frontMatter({ title: 'FAQ', weight: 3, type: 'docs' }),
  'content/blog/_index.md': frontMatter({ title: 'Blog', weight: 4 }),
  'content/blog/post.md': frontMatter({ title: 'Post', type: 'docs' }),
  'content/showcase/_index.md': frontMatter({ title: 'Showcase', weight: 5 }),
  'content/showcase/site.md': frontMatter({ title: 'Site' }),
  'content/search.md': frontMatter({ title: 'Search', layout: 'search' }),
  'content/about/index.md': frontMatter({ title: 'About' }),
};

// Fixture B, the mixed bilingual site: its `fr` side has no index files, so a
// config cascade declares the documentation for both languages.
const fixtureB = {
  files: {
    'content/_index.md': frontMatter({ title: 'Home' }),
    'content/get-started/_index.md': frontMatter({ title: 'Get started' }),
    'content/get-started/intro.md': frontMatter({ title: 'Intro' }),
    'content/get-started/intro.fr.md': frontMatter({ title: 'Introduction' }),
    'content/install.md': frontMatter({ title: 'Install' }),
    'content/install.fr.md': frontMatter({ title: 'Installation' }),
    'content/blog/_index.md': frontMatter({ title: 'Blog' }),
    'content/blog/post.md': frontMatter({ title: 'Post' }),
    'content/blog/post.fr.md': frontMatter({ title: 'Billet' }),
  },
  extraConfig: `languages:
  en: { weight: 1 }
  fr: { weight: 2 }
cascade:
  - target: { path: '/' }
    type: docs
  - target: { path: '/get-started{,/**}' }
    type: docs
  - target: { path: '/install' }
    type: docs
`,
};

const navDonor = (h) => h.match(/data-nav-donor="([^"]+)"/)?.[1];

// The page a left nav is rooted at: the root of the page's own tree, or in
// shared mode the donor that a page without a tree takes its left nav from.
const navRoot = (h) => navDonor(h) ?? navLinks(h)[0];

const outputOf = (r) => (url) => r.publicFile(`${url.slice(1)}index.html`);

// `roots` maps a page to the page its left nav is rooted at, and `trees` a root
// to its tree's links, both by URL and the same in each chrome mode.
function testNavRoots(name, site, { roots, trees }) {
  for (const [mode, env] of Object.entries(modes)) {
    test(`fixture ${name}, ${mode} mode: a documentation page roots its left nav at the home, any other at its section`, () => {
      const page = outputOf(
        buildCleanSite(`nav-root-${name}-${mode}`, { ...site, env }),
      );
      for (const [url, root] of Object.entries(roots)) {
        const h = page(url);
        assert.equal(navRoot(h), root, `${url} roots at ${root}`);
        if (mode === 'shared') {
          assert.equal(
            !navDonor(h),
            url === root,
            `only a root keeps its own left nav (${url})`,
          );
        }
      }
      for (const [root, links] of Object.entries(trees)) {
        assert.deepEqual(
          navLinks(page(root)).sort(),
          [...links].sort(),
          `${root} tree holds its own pages only`,
        );
      }
    });
  }
}

testNavRoots(
  'A',
  { files: fixtureA },
  {
    roots: {
      '/': '/',
      '/get-started/': '/',
      '/get-started/install/': '/',
      '/concepts/model/': '/',
      '/faq/': '/',
      '/blog/': '/blog/',
      '/blog/post/': '/blog/',
    },
    trees: {
      '/': [
        '/',
        '/get-started/',
        '/get-started/install/',
        '/concepts/',
        '/concepts/model/',
        '/faq/',
      ],
      '/blog/': ['/blog/', '/blog/post/'],
    },
  },
);

testNavRoots('B', fixtureB, {
  roots: {
    '/get-started/intro/': '/',
    '/install/': '/',
    '/blog/post/': '/blog/',
    '/fr/': '/fr/',
    '/fr/get-started/': '/fr/',
    '/fr/get-started/intro/': '/fr/',
    '/fr/install/': '/fr/',
    '/fr/blog/': '/fr/blog/',
    '/fr/blog/post/': '/fr/blog/',
  },
  trees: {
    '/': ['/', '/get-started/', '/get-started/intro/', '/install/'],
    '/fr/': [
      '/fr/',
      '/fr/get-started/',
      '/fr/get-started/intro/',
      '/fr/install/',
    ],
    '/fr/blog/': ['/fr/blog/', '/fr/blog/post/'],
  },
});

test('fixture A: documentation is the home, its docs-typed sections and its docs-typed root-level pages', () => {
  const r = buildCleanSite('nav-root-membership', {
    files: {
      ...fixtureA,
      'layouts/_partials/hooks/head-end.html':
        '<meta name="in-home-sidebar-tree" content="{{ partial "td/is-in-home-sidebar-tree-of-docs-homed-site.html" . }}">\n',
    },
  });
  const inHomeSidebarTree = (rel) =>
    r
      .publicFile(rel)
      .match(/<meta name="in-home-sidebar-tree" content="(\w+)">/)?.[1];
  for (const rel of [
    'index.html',
    'get-started/index.html',
    'get-started/install/index.html',
    'concepts/model/index.html',
    'faq/index.html',
  ]) {
    assert.equal(inHomeSidebarTree(rel), 'true', `${rel} is documentation`);
  }
  for (const rel of [
    'blog/index.html',
    'blog/post/index.html',
    'showcase/index.html',
    'showcase/site/index.html',
    'search/index.html',
    'about/index.html',
    'tags/index.html',
    'tags/setup/index.html',
    '404.html',
  ]) {
    assert.equal(
      inHomeSidebarTree(rel),
      'false',
      `${rel} is not documentation`,
    );
  }
});

// The non-docs child sorts first: a filter that ran after truncation would
// drop the docs child and warn of a truncated entry.
// FIXME: build with buildCleanSite once #2898 is fixed; until then each
// childless entry logs a truncation warning of its own.
test('home tree is filtered to documentation before sidebar_menu_truncate', () => {
  const r = buildSite('nav-root-truncate', {
    files: {
      'content/_index.md': fixtureA['content/_index.md'],
      'content/blog/_index.md': frontMatter({ title: 'Blog', weight: 1 }),
      'content/guide/_index.md': docsSection('Guide', 2),
    },
    extraConfig: 'params:\n  ui:\n    sidebar_menu_truncate: 1\n',
  });
  assert.equal(r.status, 0, `hugo build succeeds:\n${r.stdout}${r.stderr}`);
  assert.deepEqual(
    navLinks(r.publicFile('index.html')),
    ['/', '/guide/'],
    'home tree holds its one documentation child',
  );
  assert.doesNotMatch(
    r.stdout + r.stderr,
    /truncated\..* Section: \/$/m,
    'home tree is not truncated',
  );
});

for (const [mode, env] of Object.entries(modes)) {
  test(`${mode} mode: sidebar_root_for narrows the root from the home`, () => {
    const page = outputOf(
      buildCleanSite(`nav-root-scoped-${mode}`, {
        files: {
          ...fixtureA,
          'content/concepts/_index.md': docsSection('Concepts', 2, {
            sidebar_root_for: 'self',
          }),
        },
        extraConfig: 'params:\n  ui:\n    sidebar_root_enabled: true\n',
        env,
      }),
    );
    const unscoped = page('/get-started/install/');
    const scoped = page('/concepts/model/');
    if (mode === 'full') {
      const rootId = (h) => h.match(/data-sidebar-root-id="([^"]+)"/)?.[1];
      assert.equal(rootId(unscoped), '/', 'top-level section roots at home');
      assert.equal(rootId(scoped), '/concepts/', 'scoped section is the root');
    } else {
      const navRootHint = (h) => h.match(/data-nav-root="([^"]+)"/)?.[1];
      assert.equal(navDonor(unscoped), '/', 'home is the unscoped donor');
      assert.equal(navRootHint(unscoped), undefined, 'unscoped has no hint');
      assert.equal(navDonor(scoped), '/', 'home is the scoped donor');
      assert.equal(navRootHint(scoped), '/concepts/', 'hint names the scope');
    }
  });

  // The section page alone sets toc_root: it need not cascade the key.
  test(`${mode} mode: a toc_root section is its own root and leaves the home's tree`, () => {
    const page = outputOf(
      buildCleanSite(`nav-root-toc-root-${mode}`, {
        files: {
          ...fixtureA,
          'content/reference/_index.md': frontMatter({
            title: 'Reference',
            toc_root: true,
            cascade: '{ type: docs }',
          }),
          'content/reference/api.md': frontMatter({ title: 'API' }),
        },
        env,
      }),
    );
    for (const url of ['/reference/', '/reference/api/']) {
      assert.equal(navRoot(page(url)), '/reference/', `${url} roots there`);
    }
    const homeTree = navLinks(page('/'));
    assert.ok(homeTree.includes('/get-started/'), 'home tree has its sections');
    assert.ok(
      !homeTree.some((href) => href.startsWith('/reference/')),
      'home tree leaves the toc_root section out',
    );
  });

  test(`${mode} mode: a toc_root: false section of another type joins the home's tree`, () => {
    const page = outputOf(
      buildCleanSite(`nav-root-toc-root-false-${mode}`, {
        files: {
          ...fixtureA,
          'content/blog/_index.md': frontMatter({
            title: 'Blog',
            weight: 4,
            toc_root: false,
          }),
        },
        env,
      }),
    );
    for (const url of ['/blog/', '/blog/post/']) {
      assert.equal(navRoot(page(url)), '/', `${url} roots at the home`);
    }
    assert.ok(
      navLinks(page('/')).includes('/blog/post/'),
      'home tree lists the section and its pages',
    );
  });
}
