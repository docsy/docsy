// docsy.dev as a docs-homed site (scripts/generate-docs-homed.mjs), built in
// both chrome modes.

import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  globSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
} from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { navLinks } from '../../../tests/fixture-site/lib/fixtures.mjs';

const siteDir = fileURLToPath(new URL('../../', import.meta.url));
const tmpDir = join(siteDir, 'tmp');

const topLevelDocs = readdirSync(join(siteDir, 'content/en/docs'))
  .filter((name) => name !== '_index.md')
  .map((name) => name.replace(/\.md$/, ''))
  .sort();

for (const mode of ['full', 'shared']) {
  let dest;
  const read = (file) => readFileSync(join(dest, file), 'utf8');
  const page = (url) => read(`${url}index.html`);

  before(() => {
    mkdirSync(tmpDir, { recursive: true });
    dest = mkdtempSync(join(tmpDir, `docs-homed-${mode}-`));
    const res = spawnSync(`npm run docs-homed -- build -- -d "${dest}"`, {
      cwd: join(siteDir, '..'),
      shell: true,
      encoding: 'utf8',
      env: { ...process.env, HUGO_PARAMS_TD_CHROME: mode },
    });
    assert.equal(res.status, 0, `build exits 0:\n${res.stdout}${res.stderr}`);
  });
  after(() => rmSync(dest, { recursive: true, force: true }));

  test(`${mode} mode: links have no /docs/ prefix`, () => {
    for (const [ext, docsLink] of [
      ['html', /(?:href|src)="(?:http:\/\/localhost)?(?:\/fr)?\/docs[/"#]/],
      ['md', /\]\((?:http:\/\/localhost)?(?:\/fr)?\/docs[/)#]/],
    ]) {
      const files = globSync(`**/*.${ext}`, { cwd: dest });
      assert.ok(files.length > 100, `${ext} files are published`);
      assert.deepEqual(
        files.filter((file) => docsLink.test(read(file))),
        [],
        `${ext} files link to docs pages at the site root`,
      );
    }
  });

  test(`${mode} mode: repo-root pages link to generated pages`, () => {
    for (const [name, link] of [
      ['contributing', '<a href="/contributing/">page source</a>'], // Inline
      ['agents', '<a href="/project/">project</a>'], // By link definition
    ]) {
      assert.ok(
        page(`/project/repo/${name}/`).includes(link),
        `${name} page has ${link}`,
      );
    }
  });

  test(`${mode} mode: docs pages share the home page's sidebar, and project pages have their own`, () => {
    const sidebarRoot = (url) => {
      const h = page(url);
      return h.match(/data-nav-donor="([^"]+)"/)?.[1] ?? navLinks(h)[0];
    };
    for (const home of ['/', '/fr/']) {
      const topLevel = navLinks(page(home))
        .map((url) => url.slice(home.length).split('/'))
        .filter(([name, rest]) => name && !rest)
        .map(([name]) => name);
      assert.deepEqual(topLevel.sort(), topLevelDocs, `sidebar of ${home}`);
      for (const name of topLevelDocs) {
        const url = `${home}${name}/`;
        assert.equal(sidebarRoot(url), home, `sidebar root of ${url}`);
      }
      // A nested section's page: its top-level section's toc_hide decides.
      const url = `${home}project/about/changelog/`;
      assert.equal(
        sidebarRoot(url),
        `${home}project/`,
        `sidebar root of ${url}`,
      );
    }
  });

  test(`${mode} mode: the home page lists the docs pages alone`, () => {
    for (const home of ['/', '/fr/']) {
      const names = (matches) =>
        [...matches].map((m) => m[1].slice(home.length, -1)).sort();
      assert.deepEqual(
        names(
          page(home).matchAll(/<div class="entry">\s*<h5>\s*<a href="(.*?)"/g),
        ),
        topLevelDocs,
        `section index of ${home}`,
      );
      assert.deepEqual(
        names(
          read(`${home}index.md`)
            .split('\nSection pages:\n')[1]
            .matchAll(/^- \[.*?\]\((.*?)\)/gm),
        ),
        topLevelDocs,
        `Markdown version of ${home}`,
      );
    }
  });

  test(`${mode} mode: breadcrumbs start with the home page's crumb`, () => {
    const breadcrumb = (url) =>
      page(url).match(/<nav aria-label="breadcrumb"[\s\S]*?<\/nav>/)[0];
    for (const home of ['/', '/fr/']) {
      assert.match(
        breadcrumb(home),
        /class="td-breadcrumbs td-breadcrumbs--single"/,
        `breadcrumb of ${home} is a single crumb`,
      );
      const topLevel = breadcrumb(`${home}get-started/`);
      assert.match(
        topLevel,
        /class="td-breadcrumbs td-breadcrumbs--home-and-next"/,
        `breadcrumb of ${home}get-started/ is the home crumb and the page`,
      );
      assert.match(
        topLevel,
        new RegExp(`<li class="[^"]*__item--home">\\s*<a href="${home}"`),
        `first crumb of ${home}get-started/ links ${home}`,
      );
    }
  });

  test(`${mode} mode: pages have their title and content`, () => {
    for (const [url, title, headingId] of [
      ['/', 'Welcome to Docsy', 'what-is-docsy'],
      ['/content/adding-content/', 'Adding Content', 'docs-homed-site'],
    ]) {
      const h = page(url);
      assert.ok(h.includes(`<h1>${title}</h1>`), `title of ${url}`);
      assert.ok(h.includes(`<h2 id="${headingId}"`), `section of ${url}`);
    }
  });

  test(`${mode} mode: view-source links name the source files, not the generated copies`, () => {
    for (const [url, file] of [
      ['/', 'docs/_index.md'],
      ['/contributing/', 'docs/contributing.md'],
      ['/content/adding-content/', 'docs/content/adding-content.md'],
      ['/project/about/changelog/', 'project/about/changelog.md'],
      ['/project/repo/', 'project/repo/_index.md'],
    ]) {
      assert.ok(
        page(url).includes(`/tree/main/docsy.dev/content/en/${file}" `),
        `${url} links ${file}`,
      );
    }
  });

  test(`${mode} mode: inline formulas are typeset`, () => {
    // Unlike a `math` code block, an inline formula needs the page's own layout.
    assert.match(
      page('/content/diagrams-and-formulae/'),
      /<annotation encoding="application\/x-tex">a \\ne 0<\/annotation>/,
      'inline formula is typeset',
    );
  });
}
