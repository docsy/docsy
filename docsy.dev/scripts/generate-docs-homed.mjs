// Generates docsy.dev as if it had been written as a docs-homed site. A copy,
// rather than mounts and link hooks over content/, so that a failing test of its
// build points at the theme or the content.
//
// - Content, in tmp/docs-homed/content:
//   - Copies docs/ to the content root, its index page replacing the landing
//     page in every language.
//   - Adds the guide's front matter to each top-level page.
//   - Points the repository links of the docs pages to their source files.
//   - Drops the /docs prefix from links.
// - The Markdown files of the repo root, in tmp/docs-homed: points their links to
//   the generated content.
// - Config, in config/docs-homed/hugo.yaml, from _default's:
//   - Points the content mounts to the generated content, which is how Hugo
//     finds it.
//   - Drops the /docs prefix from links.
//   - Points the repository links of the other pages to their source files.
//   - Mounts the formulas page's layout where Hugo looks for it.
//   - Writes what differs to hugo.yaml.diff, for information.
//
// `npm run docs-homed -- SCRIPT`, from the repo root, runs this script, then the
// site script SCRIPT (`build`, `serve`) with TD_BUILD_CTX=docs-homed, so that
// Hugo uses the generated config.
//
// Guide: content/en/docs/content/adding-content.md § Docs-homed site

import { spawnSync } from 'node:child_process';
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
  copyRepoRootPages();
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
  const source = `path_base_for_github_subdir: { from: ${outContent}, to: ${docs} }`;
  if (page === '_index.md') {
    // The formats of a section, and the ordinary home page's LLMS.
    return `type: docs\noutputs: [HTML, RSS, print, markdown, LLMS]\n${source}`;
  }
  return page.endsWith('/_index.md')
    ? `cascade: { type: docs, ${source} }`
    : `type: docs\n${source}`;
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

// Hugo resolves a link to a content file relative to the linking file.
function copyRepoRootPages() {
  const contentPath = /(?<=\]\(|\]:\s+)docsy\.dev\/content\/en\/(docs\/)?/g;
  for (const file of globSync('*.md', { cwd: '..' })) {
    const text = readFileSync(`../${file}`, 'utf8');
    writeFileSync(`${out}/${file}`, text.replace(contentPath, `${content}/`));
  }
}

function writeConfig() {
  const from = 'config/_default/hugo.yaml';
  const to = 'config/docs-homed/hugo.yaml';
  // The original mount of content/fr holds only the French landing page, which
  // isn't generated. Hugo skips a mount without a folder, and the French site
  // gets its home page from the content/en mount, as it does its other pages.
  const config = dropDocsPrefix(readFileSync(from, 'utf8'))
    .replace(/(source: .*)content\//g, `$1${out}/content/`)
    .replace(/(source: )\.\.\/(?=\w+\.md)/g, `$1${out}/`);
  // The formulas page moves to content/, but its layout goes to layouts/docs/:
  // Hugo looks it up with the page's type, `docs`, in place of its section.
  const layoutMounts = `    - { source: layouts, target: layouts }
    - { source: layouts/docs/content, target: layouts/docs }
`;
  writeFileSync(
    to,
    config
      .replace('  mounts:\n', `$&${layoutMounts}`)
      .replace(/^params:\n/m, `$&  path_base_for_github_subdir: ${out}/\n`),
  );
  writeDiff(from, to);
}

// Drops the line numbers, so that the diff changes only when a difference does.
function writeDiff(from, to) {
  const opts = ['--no-index', '--no-ext-diff', '--no-color', '--unified=1'];
  const args = ['diff', ...opts, from, to];
  const diff = spawnSync('git', args, { encoding: 'utf8' }).stdout;
  const hunks = diff.slice(diff.indexOf('\n@@')).replace(/^@@ .*? @@/gm, '@@');
  writeFileSync(
    `${to}.diff`,
    `For information: how the generated hugo.yaml differs from _default's.
Generated too, by scripts/generate-docs-homed.mjs.
${hunks}`,
  );
}

function edit(file, fn) {
  writeFileSync(file, fn(readFileSync(file, 'utf8')));
}

main();
