---
title: Test suites
description:
  What the main suites check, which ones to run locally, and how to refresh the
  goldens
---

From the repo root:

| Script                   | Role                                                                                                                                 |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ |
| `test:build-equivalence` | Builds docsy.dev with two versions of the theme and compares what they publish; see [test:build-equivalence](#testbuild-equivalence) |
| `test:lychee`            | Sanity tests of the Lychee link checker itself, not of the site's links or config                                                    |
| `test:repo`              | Fast repo checks, offline but for the npm audit gate. For details, see [`package.json`][package.json]                                |
| `test:site-equivalence`  | Checks that docsy.dev's pages are the same in both [chrome modes][], once the shared build's chrome is restored as in a browser      |
| `test:smoke`             | Builds minimal test sites from the theme package and from GitHub; see [test:smoke](#testsmoke)                                       |
| `test:visual`            | Fixture-site screenshots against goldens ([suite readme][visual-readme]), plus the [script-loading][] browser and vendoring nets     |
| `test:website`           | Full docsy.dev checks: format, links, hugo-build, alt-site, md-output, and favicon tests                                             |

Notes:

- All but `test:build-equivalence`, `test:site-equivalence`, and `test:smoke`
  run in CI.
- To run one `test:repo` suite alone, pass its file(s) to `node --test`, e.g.
  `node --test tests/supply-chain-audit.test.mjs`.

## test:build-equivalence

Run `test:build-equivalence` locally on a PR that changes the theme and is meant
to leave what an ordinary site publishes as it is. _`REF`_ is the PR's base,
`upstream/main` for example:

```sh
npm run test:build-equivalence -- --base REF
```

- Builds docsy.dev in the production environment, in both [chrome modes][],
  under two themes: the one at the merge base of _`REF`_ and `HEAD`, and the
  checkout's, uncommitted changes included. The checkout's theme is built with
  the dependencies it has installed: when its lock has changed, run
  `npm run install:theme-deps` first.
- Builds without minification, so that a change in whitespace alone shows.
- Fails when any published file differs, and names the files. It ignores the two
  differences that two builds of one theme show: the order of a sitemap's
  `hreflang` links, and the build time on the project page.
- Fails when a build exits non-zero, logs a `WARN` or an `ERROR`, or publishes
  no home page.
- Blind to site content: both builds take the checkout's site.
- Leaves the builds and their logs under `tmp/build-equivalence/`.

## test:smoke

Run `test:smoke` locally for `main` or PR-branch validation. Its GitHub-sourced
builds auto-target the current branch's GitHub upstream.

- Slow, network-bound
- Builds a minimal test site from:
  - Theme package: packed tarball, npm registry
  - GitHub: NPM, Hugo module, clone
- Builds with the pinned Hugo; the Hugo-module site also with the declared
  minimum Hugo version

Security:

- The npm-registry install test vets an exact version: the checkout's, when its
  release tag is in the checkout's history, otherwise `latest`'s resolution;
  asserting the installed version against the npm registry's own resolution.
- `DOCSY_THEME_PKG` overrides the target: exact version or dist-tag; a
  non-`-dev` prerelease checkout (an RC, for example) requires it.
- The suite never relaxes local npm hardening on its own. When local hardening
  blocks a run:
  - A local install guard's block names its own override; follow it to allow the
    run.
  - For a release-age gate on a fresh Docsy theme package: set
    `DOCSY_THEME_MIN_RELEASE_AGE=N`, N = the release age in whole days (0 on
    release day; higher still blocks, lower over-relaxes), to relax the cooldown
    for the theme-package install commands only: the theme and the dependencies
    those installs resolve; nothing else in the run.
  - Any other pinned scratch dependency younger than a local age gate fails its
    leg until the pin ages (npm's error names the date cutoff).
  - The make-site scratch sites carry their own baked consumer-simulation
    `.npmrc` (7-day gate), which can differ from your machine's settings.

## Structural guards: one concern per file

`test:repo` includes structural guard files, each owning a single concern. Add a
new invariant to the file that owns its concern, or start a new file; never give
an invariant a second home. Each file's header comment carries its scope and
rationale; this table only routes:

| Guard                               | Owns                                                                                                                              |
| ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `tests/supply-chain-audit.test.mjs` | Install and provenance invariants: locks, `allowScripts`, `.npmrc`, install scripts, engines, CI installs, action pins            |
| `tests/npm-scripts.test.mjs`        | npm script-name posture: lifecycle and hook-shaped script names stay out of every manifest, beyond the pinned reviewed exceptions |
| `tests/npm-audit.test.mjs`          | Online advisory gate over the root lock                                                                                           |
| `tests/runner-lint.test.mjs`        | Package-runner discipline: bare `npx`/`npm exec` and alternate-runner denial (a lint, not a boundary)                             |
| `tests/workflow-lint.test.mjs`      | Check-execution integrity of the workflows: they run the checks they claim to                                                     |
| `tests/test-wiring.test.mjs`        | Suite wiring: every suite glob resolves to test files, so a rename can't empty a suite silently                                   |
| `scripts/suite-anchor.test.mjs`     | Cross-root anchor: the tests-root guards stay wired into `test:repo`                                                              |

## Golden tests

The site's md-output and favicon tests, and the fixture site's markup and
scripts tests, compare built output against committed golden files. When one of
these tests reports intended drift, run `npm run update:goldens` to rebuild the
sites and refresh their goldens, then review the diff and commit it. For the
visual suite's goldens, see its [readme][visual-readme].

## Docs-homed build

- `test:website` also builds docsy.dev as a [docs-homed site][], from a
  generated copy of its content and `hugo.yaml`.
- To view it: `npm run docs-homed -- serve`.
- Commit `docsy.dev/config/docs-homed/hugo.yaml.diff`, which shows how that
  config differs from `_default`'s, when a build changes it. CI fails when it's
  stale.

## Sass deprecation warnings

Hugo builds silence all dependency deprecation warnings
(`theme/layouts/_partials/head-css.html`), and under Hugo's importer everything
but the entry stub is a dependency: Docsy's tree, vendored Bootstrap and Font
Awesome, and a site's own project Sass are all silenced. A quiet build log
therefore does not mean the sources are deprecation-clean. Two probes guard
Docsy's theme sources:

- `docsy.dev/tests/hugo-build/site-build.test.mjs`: the real site build stays
  free of deprecation notices (Hugo API deprecations, and any deprecation
  warning that escapes the silencing).
- `tests/sass-deprecations.test.mjs`: Docsy's own Sass stays clean, via a direct
  dart-sass compile that build-level silencing can't blind. Import-class
  warnings are tolerated until the `@use` refactor ([#2732][]).

<!-- prettier-ignore-start -->
[#2732]: <{{% param github_repo %}}/issues/2732>
[chrome modes]: /docs/deployment/chrome/
[docs-homed site]: /docs/content/adding-content/#docs-homed-site
[package.json]: <{{% param github_repo %}}/blob/main/package.json>
[script-loading]: /project/quality/script-loading/
[visual-readme]: <{{% param github_repo %}}/blob/main/tests/visual/README.md>
<!-- prettier-ignore-end -->
