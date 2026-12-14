---
title: Pinned Hugo
description:
  Where the repo's npm scripts get their Hugo, and what the install downloads
---

The repo's npm scripts build sites with the `hugo` in `node_modules/.bin`:
Hugo's own binary, of the [pinned version][pin]. `install:safe` puts it there
through the `install:hugo` script, anew at each install, since `npm ci` empties
`node_modules`. For where the binary comes from and how it is checked, see
[hugo-gh-installer][], the dev dependency that gets it. [test:smoke][] also
builds with the minimum Hugo version, which the same command puts in a folder of
its own.

Nothing checks the binary's version when it runs: after a change of the pin, run
`npm run install:hugo`.

To build with another Hugo:

- Another version: run `npm run _install:hugo --` with the version, as
  _`X.Y.Z`_. It takes the place of the pinned one, until the next install.
- A Hugo of your own: `npm run uninstall:hugo` removes the installed one. The
  `hugo` scripts, `scripts/make-site.sh` and [test:smoke][] then run the `hugo`
  on your `PATH`.

With a Hugo of another version, one guard test fails in the repo tests and one
in the smoke suite. They fail by design, so that such a run never passes for a
run with the pinned version. To get the pinned Hugo back, run
`npm run install:hugo`.

<!-- prettier-ignore-start -->
[hugo-gh-installer]: https://github.com/docsy/hugo-gh-installer
[pin]: /project/about/maintainer-notes/#official-hugo-version
[test:smoke]: /project/about/maintainer-notes/#testsmoke
<!-- prettier-ignore-end -->
