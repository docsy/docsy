---
title: Hugo versions
description:
  The minimum and officially supported versions, where the repo's npm scripts
  get their Hugo, and how to build with another
---

The repo tracks two distinct Hugo versions, as documented below. Their
declarations, synchronization requirements, and relative-version constraints are
guarded by the [toolchain-versions test][]. Release artifacts tell upgraders to
move to the [officially supported](/project/about/changelog/#official-support)
pin and never frame that move as optional.

Current-state pages (docs and the changelog's official-support section) render
these versions live, via the `hugoMinVersion` site param and the `hugo-version`
shortcode (`hugo.Version`: docsy.dev builds run the pinned Hugo); blog posts
freeze them as page params ([Content placement][]).

## Minimum Hugo version

Docsy declares the minimum Hugo version required to support the features that
Docsy provides and to cover important security fixes.

This version is declared in three places that must agree:

- [theme/hugo.yaml][] `module.hugoVersion.min` (canonical source)
- [theme/theme.toml][] `min_version`
- [docsy.dev/config/_default/hugo.yaml][] `params.hugoMinVersion`, which feeds
  the requirement statements in user-facing docs (via
  `{{%/* param hugoMinVersion */%}}`) and, through the `&hugoMinVersion` anchor,
  docsy.dev's own `module.hugoVersion.min`.

`theme.toml` is Hugo's legacy theme descriptor: its `min_version` is read only
as a fallback when the module config sets none, and the file's sole remaining
external consumer is the [themes showcase][], which ingests it from the theme's
git repo. Hence the npm package omits it ([theme/package.json][] `files`).

Raising the minimum is a breaking change for theme users, only done to support
new features or security fixes. To validate that a Docsy site actually builds
with Hugo pinned to the declared minimum, run [test:smoke][].

## Officially supported Hugo version {#official-hugo-version}

The Hugo version that Docsy [officially supports][] is pinned in the root
`package.json`, as `config.hugo`. For how the repo gets that Hugo, see [Pinned
Hugo][].

To update this version, from the repo root:

1. Review the target [Hugo release][hugo-releases], usually the newest, and its
   notes. Wait until the release is at least `min-release-age` days old
   (`.npmrc`): the hold on npm packages, kept by hand for Hugo. A fix that can't
   wait is the exception.
2. Set `config.hugo`.
3. Run `npm run install:hugo`.

Nothing automates this bump, by design: a new Hugo version takes a maintainer's
review.

## Pinned Hugo

The repo's npm scripts build sites with the `hugo` in `node_modules/.bin`:
Hugo's own binary, of the [pinned version][pin]. `install:safe` puts it there
through the `install:hugo` script, anew at each install, since `npm ci` empties
`node_modules`. For where the binary comes from and how it is checked, see
[hugo-gh-installer][], the dev dependency that gets it. [test:smoke][] also
builds with the minimum Hugo version, which the same command puts in a folder of
its own.

Nothing checks the binary's version when it runs: after a pull or a checkout
that moves the pin, run `npm run install:hugo`.

To build with another Hugo:

- Another version: `npm run _install:hugo --` _`X.Y.Z`_. It takes the place of
  the pinned one, until the next `install:safe`.
- A Hugo of your own: `npm run uninstall:hugo` removes the installed one. The
  `hugo` scripts, `scripts/make-site.sh` and [test:smoke][] then run the `hugo`
  on your `PATH`.

The repo tests and the smoke suite each have a guard test, which reports a Hugo
of another version than the pinned one, loudly: it fails, so that such a run
never passes for a run with the pinned version. If you mean to test with that
Hugo, it is the one failure to disregard. If not, `npm run install:hugo` brings
the pinned Hugo back.

<!-- prettier-ignore-start -->
[Content placement]: /project/content-placement/
[docsy.dev/config/_default/hugo.yaml]: <{{% param github_repo %}}/blob/main/docsy.dev/config/_default/hugo.yaml>
[hugo-gh-installer]: https://github.com/docsy/hugo-gh-installer
[hugo-releases]: https://github.com/gohugoio/hugo/releases
[officially supports]: /project/about/changelog/#official-support
[pin]: #official-hugo-version
[Pinned Hugo]: #pinned-hugo
[test:smoke]: /project/quality/test-suites/#testsmoke
[theme/hugo.yaml]: <{{% param github_repo %}}/blob/main/theme/hugo.yaml>
[theme/package.json]: <{{% param github_repo %}}/blob/main/theme/package.json>
[theme/theme.toml]: <{{% param github_repo %}}/blob/main/theme/theme.toml>
[themes showcase]: https://github.com/gohugoio/hugoThemesSiteBuilder#theme-configuration
[toolchain-versions test]: <{{% param github_repo %}}/blob/main/tests/toolchain-versions.test.mjs>
<!-- prettier-ignore-end -->
