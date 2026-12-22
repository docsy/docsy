// Generates docsy.dev as if it had been written as a docs-homed site: its
// content, and the config of the `docs-homed` build environment, derived from
// _default's. Both are ignored by git.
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

process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const out = 'tmp/docs-homed';
const content = `${out}/content/en`;
const docs = 'content/en/docs';

const edit = (file, fn) => writeFileSync(file, fn(readFileSync(file, 'utf8')));
const addFrontMatter = (file, fields) =>
  edit(file, (s) => s.replace('---\n', `---\n${fields}\n`));
const pagesIn = (dir) =>
  readdirSync(dir)
    .flatMap((name) => [name, `${name}/index.md`, `${name}/_index.md`])
    .map((name) => `${dir}/${name}`)
    .filter((file) => file.endsWith('.md') && existsSync(file));
// Skips `aliases`, which name old URLs.
const dropDocsPrefix = (s) => s.replace(/(?<=[\s("])\/docs(?![\w-])\/?/g, '/');

rmSync(out, { recursive: true, force: true });
cpSync('content/en', content, { recursive: true });
rmSync(`${content}/_index.md`);
rmSync(`${content}/docs`, { recursive: true });
for (const file of pagesIn(content)) addFrontMatter(file, 'toc_hide: true');

cpSync(docs, content, { recursive: true });
for (const file of pagesIn(docs))
  addFrontMatter(
    file.replace(docs, content),
    file === `${docs}/_index.md`
      ? // The formats of a section, and the ordinary home page's LLMS.
        'type: docs\noutputs: [HTML, RSS, print, markdown, LLMS]'
      : file.endsWith('/_index.md')
        ? 'cascade: { type: docs }'
        : 'type: docs',
  );

for (const file of globSync(`${content}/**/*.md`)) edit(file, dropDocsPrefix);

mkdirSync('config/docs-homed', { recursive: true });
writeFileSync(
  'config/docs-homed/hugo.yaml',
  dropDocsPrefix(readFileSync('config/_default/hugo.yaml', 'utf8')).replace(
    /(source: .*)content\//g,
    `$1${out}/content/`,
  ) +
    // Layouts scoped to a docs page's path follow the page.
    `    - { source: layouts, target: layouts }
    - { source: layouts/docs/content, target: layouts/docs }
`,
);
