---
title: Pinned Hugo
description:
  Where the repo's npm scripts get their Hugo, and what the install fetches
cSpell:ignore: LOCALAPPDATA
---

Every npm script runs Hugo through `hugo/run-pinned.mjs`. It takes the first of
these that exists, and stops if that one is not the version [pinned in
`.hvm`][pin]:

1. The binary that [hvm][] has cached for the pinned version
2. The binary that `install:safe` fetched
3. A `hugo` on your `PATH`

`install:safe` fetches a binary only when it finds no Hugo of the pinned
version:

- From Hugo's [releases][hugo-releases], checked against the release's SHA-256
  list
- For macOS, and for Linux and Windows on x64; on another platform, provide the
  pinned Hugo through hvm or your `PATH` first, or the install fails
- Into `dev.docsy/hugo` under your user cache folder, one folder per version:
  - `~/Library/Caches` on macOS
  - `$XDG_CACHE_HOME` or `~/.cache` on Linux
  - `%LOCALAPPDATA%` on Windows

To see which Hugo the npm scripts run, use `node hugo/get-pinned.mjs`. Nothing
prunes the cache: delete a version's folder to free the space or to force a
fresh fetch.

<!-- prettier-ignore-start -->
[hugo-releases]: https://github.com/gohugoio/hugo/releases
[hvm]: https://github.com/jmooring/hvm
[pin]: /project/about/maintainer-notes/#official-hugo-version
<!-- prettier-ignore-end -->
