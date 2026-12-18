// Proofs of the build-equivalence check (lib/build-equivalence.mjs): what it
// must report, shown on a theme that differs from the checkout's by its 404
// layout alone.

import test from 'node:test';
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { repoRoot } from '../fixture-site/lib/build-site.mjs';
import { compareThemes, differingFiles } from './lib/build-equivalence.mjs';

const theme = path.join(repoRoot, 'theme');
const tmp = path.join(repoRoot, 'tmp/build-equivalence-proofs');

function themeWith404(name, main) {
  const copy = path.join(tmp, name, 'theme');
  rmSync(copy, { recursive: true, force: true });
  cpSync(theme, copy, { recursive: true });
  writeFileSync(
    path.join(copy, 'layouts/404.html'),
    `{{ define "main" }}${main}{{ end }}\n`,
  );
  return copy;
}

function publishedSite(name, files) {
  const dir = path.join(tmp, 'sites', name);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  for (const [file, content] of Object.entries(files)) {
    mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
    writeFileSync(path.join(dir, file), content);
  }
  return dir;
}

const sitemap = (...links) =>
  `<url><loc>/a/</loc>${links
    .map(
      ([lang, href]) =>
        `<xhtml:link rel="alternate" hreflang="${lang}" href="${href}"/>`,
    )
    .join('')}</url>`;
const buildInfo = (seconds) => `t=new Date("2026-12-18T12:00:${seconds}Z");`;

test('comparison: strict, apart from the normalized non-findings', () => {
  const a = publishedSite('a', {
    'index.html': 'same',
    'en/sitemap.xml': sitemap(['en', '/a/'], ['fr', '/fr/a/']),
    'fr/sitemap.xml': sitemap(['en', '/a/'], ['fr', '/fr/a/']),
    'project/index.html': buildInfo('01'),
    'docs/index.html': buildInfo('01'),
  });
  const b = publishedSite('b', {
    'index.html': 'same',
    'en/sitemap.xml': sitemap(['fr', '/fr/a/'], ['en', '/a/']),
    'fr/sitemap.xml': sitemap(['en', '/fr/a/'], ['fr', '/a/']),
    'project/index.html': buildInfo('02'),
    'docs/index.html': buildInfo('02'),
    'added.html': '',
  });
  assert.deepEqual(
    differingFiles(a, b),
    ['added.html', 'docs/index.html', 'fr/sitemap.xml'],
    'hreflang link order and the project page clock are ignored, nothing else',
  );
});

test('theme-only mutation: exactly the pages it touches differ', () => {
  const head = themeWith404('mutation', '<h1>Mutated</h1>');
  const pages = ['404.html', 'fr/404.html'];
  assert.deepEqual(
    compareThemes({
      base: theme,
      head,
      out: path.join(tmp, 'mutation/out'),
    }),
    { full: pages, shared: pages },
    '404 pages differ in both chrome modes, nothing else',
  );
});

// The failure goes into both themes: the two sites then match, and only a
// gate on the builds themselves can fail the check.
for (const [failure, template, gate] of [
  ['exits non-zero', '{{ errorf "injected" }}', /exits with 0/],
  ['logs a WARN', '{{ warnf "injected" }}', /free of WARN and ERROR/],
]) {
  test(`injected failure: a build that ${failure} fails the check`, () => {
    const name = failure.replaceAll(' ', '-');
    const broken = themeWith404(name, template);
    assert.throws(
      () =>
        compareThemes({
          base: broken,
          head: broken,
          out: path.join(tmp, name, 'out'),
        }),
      gate,
    );
  });
}

for (const [shape, files] of [
  ['empty', {}],
  ['homeless', { '404.html': '' }],
]) {
  test(`injected failure: ${shape} sites fail the comparison`, () => {
    const site = publishedSite(shape, files);
    assert.throws(() => differingFiles(site, site), /has an index\.html/);
  });
}
