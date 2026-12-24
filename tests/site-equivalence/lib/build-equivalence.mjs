// Build-equivalence control, theme-swap form: does docsy.dev publish the same
// files under two themes? Unminified production builds in both chrome modes,
// every file compared by content hash. One site against two themes, so it is
// blind to site content by design.

import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  mkdirSync,
  readFileSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { hugoEnv, repoRoot } from '../../fixture-site/lib/build-site.mjs';

const site = path.join(repoRoot, 'docsy.dev');

// The only differences that two builds of one site and theme show. Sorting the
// links within their `url` element keeps a changed language-to-URL pairing
// visible.
const nonFindings = [
  [
    // Hugo orders a page's hreflang links nondeterministically.
    /^(en|fr)\/sitemap\.xml$/,
    (xml) =>
      xml.replace(/<url>.*?<\/url>/gs, (url) => {
        const link = /<xhtml:link\b[^>]*\/>/g;
        const sorted = url.match(link)?.sort();
        return url.replace(link, () => sorted.shift());
      }),
  ],
  [
    // The project page's build info bakes in Hugo's clock, to the second.
    /^(fr\/)?(_print\/)?project\/index\.(html|md)$/,
    (page) => page.replace(/new Date\("[^"]*"\)/g, 'new Date("")'),
  ],
];

function inventory(dir) {
  const hashes = new Map();
  for (const entry of readdirSync(dir, {
    recursive: true,
    withFileTypes: true,
  })) {
    if (!entry.isFile()) continue;
    const file = path.relative(dir, path.join(entry.parentPath, entry.name));
    const data = readFileSync(path.join(dir, file));
    const normalize = nonFindings.find(([files]) => files.test(file))?.[1];
    hashes.set(
      file,
      createHash('sha256')
        .update(normalize ? normalize(data.toString()) : data)
        .digest('hex'),
    );
  }
  // Two sites that failed to publish would otherwise compare as identical.
  assert.ok(hashes.has('index.html'), `${dir} has an index.html`);
  return hashes;
}

// The files that differ between two published sites, or that only one has.
function differingFiles(a, b) {
  const [inA, inB] = [a, b].map(inventory);
  return [...new Set([...inA.keys(), ...inB.keys()])]
    .filter((file) => inA.get(file) !== inB.get(file))
    .sort();
}

function build(theme, chrome, dest) {
  rmSync(dest, { recursive: true, force: true });
  mkdirSync(dest, { recursive: true });
  // The theme is bound in an environment cleared of HUGO_*, since a `wt` shell
  // exports HUGO_THEME, and by a `--themesDir` that goes last, after the one
  // the site's build script names. The assertion covers the first binding
  // only: `hugo config mounts` runs without the build script's flags.
  const hugo = (script, ...args) =>
    spawnSync(
      'npm',
      [
        ...['run', '--silent', script, '--', ...args],
        ...['--themesDir', path.dirname(theme)],
      ],
      {
        cwd: site,
        encoding: 'utf8',
        env: {
          ...hugoEnv(),
          HUGO_THEME: path.basename(theme),
          HUGO_PARAMS_TD_CHROME: chrome,
        },
      },
    );
  assert.ok(
    hugo('hugo', 'config', 'mounts').stdout.includes(
      `"dir": ${JSON.stringify(theme + path.sep)}`,
    ),
    `${dest}: Hugo mounts the theme ${theme}`,
  );
  // Minified builds would hide a change in whitespace alone. The flag comes
  // after the script's own `--minify`, and wins.
  const { status, stdout, stderr } = hugo(
    'build:production',
    ...['--minify=false', '--destination', dest],
  );
  const log = stdout + stderr;
  writeFileSync(`${dest}.log`, log);
  assert.equal(status, 0, `${dest}.log: build exits with 0`);
  assert.doesNotMatch(
    log,
    /^(WARN|ERROR)/m,
    `${dest}.log: build is free of WARN and ERROR`,
  );
}

// Builds docsy.dev under the `base` and `head` themes into `out`, and returns
// the differing files per chrome mode.
export function compareThemes({ base, head, out }) {
  const differing = {};
  for (const chrome of ['full', 'shared']) {
    const sites = Object.entries({ base, head }).map(([side, theme]) => {
      const dest = path.join(out, chrome, side);
      build(theme, chrome, dest);
      return dest;
    });
    differing[chrome] = differingFiles(...sites);
  }
  return differing;
}
