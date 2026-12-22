// Generates docsy.dev as if it had been written as a docs-homed site:
//
// - Content, in tmp/docs-homed/content:
//   - Copies docs/ to the content root, its index page replacing the landing
//     page in every language.
//   - Adds the guide's front matter to each top-level page.
//   - Drops the /docs prefix from links.
// - Config, in config/docs-homed/hugo.yaml: _default's, with the patch beside it
//   applied, which mounts the generated content.
//
// `npm run docs-homed -- SCRIPT`, from the repo root, runs this script, then the
// site script SCRIPT (`build`, `serve`) with TD_BUILD_CTX=docs-homed, so that
// Hugo uses the generated config.
//
// Guide: content/en/docs/content/adding-content.md § Docs-homed site

import { execFileSync } from 'node:child_process';
import {
  cpSync,
  existsSync,
  globSync,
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

// Doesn't match an alias, `[/docs/PAGE]`: it names an old URL.
function dropDocsPrefix(text) {
  return text.replace(/(?<=[\s("])\/docs(?![\w-])\/?/g, '/');
}

function writeConfig() {
  const config = 'config/docs-homed/hugo.yaml';
  cpSync('config/_default/hugo.yaml', config);
  execFileSync('git', ['apply', `${config}.patch`], { stdio: 'inherit' });
}

function edit(file, fn) {
  writeFileSync(file, fn(readFileSync(file, 'utf8')));
}

main();
