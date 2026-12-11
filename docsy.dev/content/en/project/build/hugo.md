---
title: Pinned Hugo
description:
  Where the repo's npm scripts get their Hugo, and what the install downloads
---

The repo's npm scripts build sites with one Hugo: the one that
[@docsy/get-hugo][], a dev dependency, gets for the repo. The package's version
is the [pinned Hugo version][pin]. [test:smoke][] also builds with the minimum
Hugo version, which it gets through the same package.

`install:safe` gets that Hugo, with the package's `get-hugo` command:

- From Hugo's [releases][hugo-releases]
- Into `node_modules/.cache/@docsy/get-hugo`, one folder per version
- Anew at each install, since `npm ci` empties `node_modules`

The `hugo` script of the repo root and of `docsy.dev` runs it, with the
package's `run-hugo` command, and runs no other Hugo: not one that [hvm][]
manages, and not a `hugo` on your `PATH`. When the repo has no Hugo of the
pinned version, the script stops and gives the command that gets it.

To build with another Hugo, change the `hugo` script to run it, in both the root
`package.json` and `docsy.dev/package.json`. This doesn't reach [test:smoke][]
or `scripts/make-site.sh`, which call `run-hugo` by its path. For a local run of
those with another Hugo, set `DOCSY_TEST_HUGO_CMD` to its command, a path or a
name on your `PATH`; one test of the suite then fails, so that such a run never
passes for one with the pinned Hugo.

To see Hugo's path, use `node node_modules/@docsy/get-hugo/get.mjs`; it gets
Hugo first if the repo has none.

<!-- prettier-ignore-start -->
[@docsy/get-hugo]: https://github.com/docsy/get-hugo
[hugo-releases]: https://github.com/gohugoio/hugo/releases
[hvm]: https://github.com/jmooring/hvm
[pin]: /project/about/maintainer-notes/#official-hugo-version
[test:smoke]: /project/about/maintainer-notes/#testsmoke
<!-- prettier-ignore-end -->
