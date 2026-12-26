---
title: Release-prep audit
description:
  Classify every change since the last release, check that the changelog and
  release post cover it, and record the findings.
weight: 10
---

Before drafting the changelog entry and release blog post, run a careful audit
of every PR and raw commit in the release range so nothing user-visible slips
through.

For each PR/commit in `git log v<prev>..main`:

1. Inspect the actual diff (not just the title or PR description). Use
   `gh pr view <num>` and `git show <sha>` as needed.
2. Classify the change: **breaking**, **user-facing**, **internal-only**, or
   **docs-only** (see definitions in [Public customization surface][public] and
   [Breaking change][breaking change]).
3. For every **breaking** or **user-facing** item, verify it appears in **both**
   the [changelog][] and the release blog post, with cross-links to the relevant
   user-guide sections where applicable.
4. Be especially alert to: new/renamed params, partials, shortcodes, layouts,
   CSS classes, i18n keys, default-behavior shifts, and changes to the version
   menu, navigation, or other rendered output.

Also check pinned script dependencies for drift: bump the [default
script-dependency versions][] to the latest stable as part of the prep PR.

Capture the audit as a working document and summarize its findings (the
classifications and where each item is covered) in the release-prep PR
description, so reviewers can sanity-check them. The document is created at the
previous release's [post-release followup][] (step 4). It records one fact per
change as it will ship (what changed and why it matters, who it applies to and
what they do, how that was verified), written when the change lands and edited
in place when a later PR refines or rescinds it, along with any draft section
already composed from it.

<!-- prettier-ignore-start -->
[breaking change]: /project/about/changelog/#breaking-change
[changelog]: /project/about/changelog/
[default script-dependency versions]: /project/build/dependencies/#script-versions
[post-release followup]: /project/release/followup/
[public]: /project/about/changelog/#public
<!-- prettier-ignore-end -->
