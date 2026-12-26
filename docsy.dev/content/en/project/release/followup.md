---
title: Post Docsy-release followup
description:
  Retire temporary measures and set up the next release, with its dev version,
  changelog entry, draft post, and tracker issue.
weight: 30
---

Assuming that both the Docsy and Docsy-example releases {{% param version %}}
have been successfully deployed, and that at least one other project has been
successfully tested with the new release, then perform the following actions
before any further changes are merged into the `main` branch:

1. Update the package version to the next dev version for Docsy and
   Docsy-example (Docsy's build IDs are stamped at pack time, not committed;
   Docsy-example still commits a git-info dev version):

   ```console
   $ npm run -s set:version -- --version 0.14.4-dev
   ✓ Updated docsy.dev/config/_default/params.yaml dev: v0.14.3 → v0.14.4-dev
   ...
   $ npm run -s set:version:example:git-info
   ...
   ```

2. **Retire temporary measures** that the shipped release makes obsolete,
   verifying checks as you go.

   - Remove any temporary ignore rules from `docsy.dev/lychee.toml` and confirm
     that the link check passes.
   - Re-verify the link-cache seeds that the release gated (their comments name
     the release; see [Link checking and the link cache][]), now that their URLs
     are live: set their `"expires"` to `"+0d"`, drop them with
     `npm run link-cache -- -p 0`, then run `npm run fix:link-cache`, which
     checks them live and records them as ordinary entries. A seed that still
     fails points at a release step not yet done, such as the deploy.
   - Search for other release-scoped markers and act on those now that the
     release is shipped, for example:

     ```sh
     git grep -En 'Remove after|TODO\(0\.' -- ':(exclude)*public*'
     ```

   - Leave markers naming a later release in place.

3. In the [Changelog][]:
   - **Create a new entry** for the next release by copying the ENTRY TEMPLATE
     at the end of the file, then add what the template lacks: the git-history
     link to `compare/vPREV...main`, where _`PREV`_ is the release just shipped.
     The heading carries the entry's final anchor (`{#vX.Y.Z}`) from the start,
     so a release shipping under that version needs no anchor retarget.
     Next-cycle changes land their changelog lines in this entry as they merge.

   - **Fix the shipped release's URL**, which ends with `latest?FIXME=...`, so
     that it refers to the actual release, now that it exists.

4. **Create a draft release report post** for the next release
   (`docsy.dev/content/en/blog/YYYY/X.Y.Z.md`, `draft: true`), modeled on the
   shipped release's post. The draft is a **composition target**: its sections
   are composed from the [release-prep audit][]'s working document, at any time
   up to release prep.
   - Keep the shipped post's recurring sections as `FIXME` slots, and open the
     draft with a comment naming its composition-target role and linking this
     step.
   - Keep the shipped post's References shape: the changelog link targets the
     new entry (`#vX.Y.Z`); the compare range is the pre-release `vPREV...main`,
     flagged with a `TODO(X.Y.Z)` comment pointing at the release-time retarget
     ([Publishing a release][], step 3).
   - Open the next release's working document. Record each change there as a
     fact; the draft is never a fact's home, since prose written there directly
     can't be traced back once a later PR refines or rescinds the change.

5. **Open the next release's tracker issue**, titled `Release X.Y.Z preparation`
   and set to its milestone, modeled on the shipped release's tracker: links to
   the milestone, the [release-prep audit][] and [Publishing a release][]
   sections, the changelog's `#vX.Y.Z` entry and the draft post, with no copied
   checklist. Set the draft post's References tracker link to it. In the shipped
   release's tracker, edit the opening comment's "Next release" line to point at
   it. The release-preparation PR contributes to it.

6. **Submit a PR with your changes**, using a title like:

   ```text
   Set version to {{% param version %}}
   ```

7. **Get PR approved and merged**.

8. **Validate the published release from [docsy-starter][]** (npm package mode),
   per the [consumer-site test procedure][]. The procedure's worktree branch
   becomes the starter's Docsy-update PR, so validation and update land as one
   PR. Post-tag; doesn't block `main`.

<!-- prettier-ignore-start -->
[changelog]: /project/about/changelog/
[consumer-site test procedure]: /project/release/consumer-site-test/
[docsy-starter]: https://github.com/chalin/docsy-starter
[Link checking and the link cache]: /project/quality/link-checking/
[Publishing a release]: /project/release/publishing/
[release-prep audit]: /project/release/prep-audit/
<!-- prettier-ignore-end -->
