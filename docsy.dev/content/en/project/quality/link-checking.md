---
title: Link checking and the link cache
description:
  How to refresh, prune, and seed the committed results that keep docsy.dev's
  link checks fast and offline-friendly
# prettier-ignore
cSpell:ignore: lycheecache
---

`test:website` checks docsy.dev's links with Lychee, caching external-link
results in the committed `docsy.dev/link-cache.jsonc` so checks stay fast and
offline-friendly. Each entry records the `result`, its `when` timestamp, `via`
(the resolver that set it), and, optionally, `expires` ([field
reference][link-cache fields]). Lychee's own `.lycheecache` is derived from that
file per run and gitignored. Config lives in `docsy.dev/lychee.toml`. CI
installs a pinned lychee binary (see `.github/workflows/test.yaml` and
`link-cache-refresh.yaml`); a plain site build doesn't need it. A weekly
workflow re-verifies the oldest entries; for the rotation model, see the
`link-cache-refresh` workflow's header comment.

- **Refresh** after adding or changing external links: `npm run fix:link-cache`
  re-runs the check, adding any missing entries and renormalizing; then commit
  the updated `link-cache.jsonc`.
- **Inspect or prune** with `npm run link-cache` (`-- -s` for a summary,
  `-- -p 10%` to drop the oldest tenth of entries without `expires`,
  `-- -m REGEX` to scope by URL).
- **Seed** a URL that only goes live later by adding an entry with placeholder
  `"result": 206` and `"via": "manual"`. For its `"expires"`, use `"+0d"` when
  the URL goes live within a week, such as a page the PR itself adds; otherwise
  use an exclusive UTC date past the URL's go-live (for a release-gated URL, the
  expected release date plus a buffer), with a one-line `//` comment naming the
  event that makes it live, such as `// Live at the v0.19.0 release.` Then run
  `npm run fix:link-cache`, which dates the seed (resolving `+0d`), and commit.
  Lapsed seeds are dropped by the next prune (`-- -p 0` drops only those) and
  re-verified live by the following check ([link-cache's one rule][]); drop an
  entry early only to force a re-check.

Both scripts work from the repo root or `docsy.dev/`.

<!-- prettier-ignore-start -->
[link-cache fields]: https://github.com/chalin/link-cache/blob/main/docs/cache-format.md#fields
[link-cache's one rule]: https://github.com/chalin/link-cache/blob/main/docs/operating-model.md#one-rule
<!-- prettier-ignore-end -->
