---
title: Pinned Hugo
description:
  Where the repo's npm scripts get their Hugo, and what the install downloads
---

The repo's npm scripts build sites with the `hugo` that `install:safe` puts in
`node_modules/.bin`: Hugo's own binary, of the [pinned version][pin].
[hugo-gh-installer][], a dev dependency, gets it. [test:smoke][] also builds
with the minimum Hugo version, which it gets with the same command, in a folder
of its own.

`install:safe` gets that Hugo, through the `install:hugo` script:

- From Hugo's [releases][hugo-releases], checked against the release's SHA-256
  list
- Into `node_modules/.bin`, in place of an earlier one
- Anew at each install, since `npm ci` empties `node_modules`

The `hugo` script of the repo root and of `docsy.dev` runs that binary. Nothing
checks its version when it runs: after a change of the pin, run `install:safe`
or `install:hugo` again.

To build with another Hugo:

- Another version: run `npm run _install:hugo --` with the version, as
  _`X.Y.Z`_. It takes the place of the pinned one, until the next install.
- A Hugo of your own: `npm run _uninstall:hugo` removes the installed one, and
  the `hugo` scripts then run the `hugo` on your `PATH`.
- For one run: set `DOCSY_TEST_HUGO_CMD` to its command, a path or a name on
  your `PATH`. The `hugo` scripts read it, so site builds obey it too, as do
  [test:smoke][] and `scripts/make-site.sh`. The repo tests and the smoke suite
  then report that Hugo and fail one test each.

<!-- prettier-ignore-start -->
[hugo-gh-installer]: https://github.com/docsy/hugo-gh-installer
[hugo-releases]: https://github.com/gohugoio/hugo/releases
[pin]: /project/about/maintainer-notes/#official-hugo-version
[test:smoke]: /project/about/maintainer-notes/#testsmoke
<!-- prettier-ignore-end -->
