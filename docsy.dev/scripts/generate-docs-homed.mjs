// Generates docsy.dev as if it had been written as a docs-homed site:
//
// - Copies docs/ to the content root.
// - Adds the guide's front matter to each top-level page.
// - Drops the /docs prefix from links.
//
// The content goes under tmp/docs-homed. The config of the `docs-homed` build
// environment, derived from _default's, goes in config/docs-homed.
//
// Usage, from the repo root: npm run docs-homed -- serve
// Guide: content/en/docs/content/adding-content.md § Docs-homed site

import {
  cpSync,
  existsSync,
  globSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { fileURLToPath } from 'node:url';

const siteDir = fileURLToPath(new URL('..', import.meta.url));

// Relative to siteDir
const content = 'content/en';
const docs = `${content}/docs`;
const out = 'tmp/docs-homed';
const outContent = `${out}/${content}`;

function main() {
  process.chdir(siteDir);
  copyContent();
  addFrontMatterToTopLevelPages();
  dropDocsPrefixFromLinks();
  writeConfig();
}

function copyContent() {
  rmSync(out, { recursive: true, force: true });
  cpSync(content, outContent, { recursive: true });
  rmSync(`${outContent}/docs`, { recursive: true });
  cpSync(docs, outContent, { recursive: true });
}

function addFrontMatterToTopLevelPages() {
  const docsPages = topLevelPages(docs);
  for (const page of topLevelPages(outContent)) {
    const fields = docsPages.includes(page)
      ? docsFrontMatter(page)
      : 'toc_hide: true';
    edit(`${outContent}/${page}`, (s) =>
      s.replace('---\n', `---\n${fields}\n`),
    );
  }
}

function docsFrontMatter(page) {
  if (page === '_index.md') {
    // The formats of a section, and the ordinary home page's LLMS.
    return 'type: docs\noutputs: [HTML, RSS, print, markdown, LLMS]';
  }
  return page.endsWith('/_index.md') ? 'cascade: { type: docs }' : 'type: docs';
}

// The files of dir's regular pages and section pages, relative to dir.
function topLevelPages(dir) {
  return readdirSync(dir)
    .flatMap((name) => [name, `${name}/index.md`, `${name}/_index.md`])
    .filter((file) => file.endsWith('.md') && existsSync(`${dir}/${file}`));
}

function dropDocsPrefixFromLinks() {
  for (const file of globSync(`${outContent}/**/*.md`)) {
    edit(file, dropDocsPrefix);
  }
}

// Skips `aliases`, which name old URLs.
function dropDocsPrefix(text) {
  return text.replace(/(?<=[\s("])\/docs(?![\w-])\/?/g, '/');
}

function writeConfig() {
  const config = dropDocsPrefix(
    readFileSync('config/_default/hugo.yaml', 'utf8'),
  ).replace(/(source: .*)content\//g, `$1${out}/content/`);
  // Layouts scoped to a docs page's path follow the page.
  const layoutMounts = `    - { source: layouts, target: layouts }
    - { source: layouts/docs/content, target: layouts/docs }
`;
  mkdirSync('config/docs-homed', { recursive: true });
  writeFileSync(
    'config/docs-homed/hugo.yaml',
    `# Generated from _default's by scripts/generate-docs-homed.mjs: don't edit.

${config}${layoutMounts}`,
  );
}

function edit(file, fn) {
  writeFileSync(file, fn(readFileSync(file, 'utf8')));
}

main();
