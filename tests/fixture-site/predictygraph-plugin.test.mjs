// Pins the predictygraph plugin offline: the companion (a resources.GetRemote
// of the browser build) is stubbed with a marker wherever a build would reach
// the fetch.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { JSDOM } from 'jsdom';
import { buildSite } from './lib/build-site.mjs';

const files = {
  'content/_index.md': '---\ntitle: Home\n---\nHome body\n',
  'content/docs/_index.md':
    '---\ntitle: Docs\n---\n\n```pdg\napi -> db "read"\n```\n',
};
const stubbed = {
  ...files,
  'layouts/_partials/scripts/plugins/predictygraph.html':
    '<script data-vendor="predictygraph" data-version="{{ .Plugin.version }}" data-options="{{ .Plugin.options | jsonify }}"></script>\n',
};
const enabled = `params:
  docsy:
    plugins:
      predictygraph: { enable: true }
`;
const SCRIPTS = /<script[^>]*predictygraph|predictygraph[^"]*\.js/;
const pluginSrc = (html) =>
  html.match(/<script[^>]*src="\/(js\/plugins\/predictygraph[^"]*\.js)"/)?.[1];

test('predictygraph is off by default and its fence stays a code block', () => {
  const r = buildSite('predictygraph-disabled', { files });
  assert.equal(r.status, 0, `hugo build succeeds:\n${r.stderr}`);
  const html = r.publicFile('docs/index.html');
  assert.doesNotMatch(html, SCRIPTS, 'no predictygraph scripts');
  assert.match(
    html,
    /<code class="language-pdg" data-lang="pdg">/,
    "fence carries Hugo's default code-block markup",
  );
});

test('an enabled predictygraph entry is page-gated', () => {
  const r = buildSite('predictygraph-plugin', {
    files: stubbed,
    extraConfig: enabled,
  });
  assert.equal(r.status, 0, `hugo build succeeds:\n${r.stderr}`);
  assert.doesNotMatch(
    r.publicFile('index.html'),
    SCRIPTS,
    'no predictygraph scripts without a pdg fence',
  );
  const html = r.publicFile('docs/index.html');
  assert.ok(pluginSrc(html), 'plugin script tag is emitted');
  assert.match(
    html,
    /data-vendor="predictygraph" data-version="\d+\.\d+\.\d+"/,
    "companion rides the plugin entry, with the theme's pin",
  );
  assert.ok(
    html.indexOf('data-vendor="predictygraph"') <
      html.indexOf(`/${pluginSrc(html)}`),
    'companion precedes the plugin script',
  );
});

test('options decode to a map for the companion; bad JSON fails the build', () => {
  const ok = buildSite('predictygraph-options', {
    files: stubbed,
    extraConfig: `params:
  docsy:
    plugins:
      predictygraph:
        enable: true
        options: '{"theme": "github-light", "darkTheme": "nord"}'
`,
  });
  assert.equal(ok.status, 0, `hugo build succeeds:\n${ok.stderr}`);
  assert.match(
    ok.publicFile('docs/index.html'),
    /data-options="{&#34;darkTheme&#34;:&#34;nord&#34;,&#34;theme&#34;:&#34;github-light&#34;}"/,
    'decoded options reach the companion',
  );

  const bad = buildSite('predictygraph-options-bad', {
    files: stubbed,
    extraConfig: `params:
  docsy:
    plugins:
      predictygraph: { enable: true, options: "[1, 2]" }
`,
  });
  assert.notEqual(bad.status, 0, 'hugo build fails');
  assert.match(
    bad.stderr,
    /predictygraph\.options must be a JSON object string/,
    'error names the entry field',
  );
});

test('the plugin configures the library and swaps each fence for a diagram holder', () => {
  const r = buildSite('predictygraph-run', {
    files: stubbed,
    extraConfig: `params:
  docsy:
    plugins:
      predictygraph: { enable: true, options: '{"theme": "nord"}' }
`,
  });
  assert.equal(r.status, 0, `hugo build succeeds:\n${r.stderr}`);
  const html = r
    .publicFile('docs/index.html')
    .replace(
      /<script data-vendor="predictygraph"[^>]*><\/script>/,
      '<script type="application/json" data-docsy-plugin="predictygraph">{"theme":"nord"}</script>',
    );
  const { window } = new JSDOM(html, { runScripts: 'outside-only' });
  const calls = [];
  window.pdg = {
    initialize: (o) => calls.push(['initialize', o]),
    run: (o) =>
      calls.push([
        'run',
        o,
        window.document.querySelector('div.pdg')?.textContent,
      ]),
  };
  window.eval(r.publicFile(pluginSrc(html)));
  window.dispatchEvent(new window.Event('load'));
  // Round-trip: objects built in the JSDOM realm have its prototypes.
  assert.deepEqual(JSON.parse(JSON.stringify(calls)), [
    ['initialize', { theme: 'nord', startOnLoad: false }],
    ['run', { selector: 'div.pdg' }, 'api -> db "read"'],
  ]);
  assert.equal(
    window.document.querySelector('code.language-pdg'),
    null,
    'the code listing is replaced',
  );
});
