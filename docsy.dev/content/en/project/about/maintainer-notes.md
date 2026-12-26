---
title: Maintainer notes
description: Release procedures
aliases: [contributing, ../contributing]
# prettier-ignore
cSpell:ignore: creatordate prebuild
---

For our main contributing page covering license agreements, code of conduct and
more, see [Contributing][]. This page is for **maintainers only**.

## Post Docsy-release followup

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
   are composed from the [release-prep audit](#release-prep-audit)'s working
   document, at any time up to release prep.
   - Keep the shipped post's recurring sections as `FIXME` slots, and open the
     draft with a comment naming its composition-target role and linking this
     step.
   - Keep the shipped post's References shape: the changelog link targets the
     new entry (`#vX.Y.Z`); the compare range is the pre-release `vPREV...main`,
     flagged with a `TODO(X.Y.Z)` comment pointing at the release-time retarget
     ([Publishing a release](#publishing-a-release), step 3).
   - Open the next release's working document. Record each change there as a
     fact; the draft is never a fact's home, since prose written there directly
     can't be traced back once a later PR refines or rescinds the change.

5. **Open the next release's tracker issue**, titled `Release X.Y.Z preparation`
   and set to its milestone, modeled on the shipped release's tracker: links to
   the milestone, the [release-prep audit](#release-prep-audit) and
   [Publishing a release](#publishing-a-release) sections, the changelog's
   `#vX.Y.Z` entry and the draft post, with no copied checklist. Set the draft
   post's References tracker link to it. In the shipped release's tracker, edit
   the opening comment's "Next release" line to point at it. The
   release-preparation PR contributes to it.

6. **Submit a PR with your changes**, using a title like:

   ```text
   Set version to {{% param version %}}
   ```

7. **Get PR approved and merged**.

8. **Validate the published release from [docsy-starter][]** (npm package mode),
   per the [consumer-site test procedure](#consumer-site-test). The procedure's
   worktree branch becomes the starter's Docsy-update PR, so validation and
   update land as one PR. Post-tag; doesn't block `main`.

## Consumer-site test procedure {#consumer-site-test}

Each install mode has a known consumer that validates the release at its natural
point in the cycle:

- **Pre-release**, on the release-PR branch
  ([Publishing a release](#publishing-a-release), step 8): [opentelemetry.io][]
  or another large production **git submodule** site.
- **At the [Docsy example release](#docsy-example-release)**: [docsy-example][],
  the **Hugo module** template.
- **Post-tag**, against the published release
  ([post-release followup](#post-docsy-release-followup)): [docsy-starter][],
  the **npm package** mode.

Track run outcomes in the release-prep audit's working doc; report guide gaps as
feedback on the release post (step 3 below doubles as its dry run).

To test a Docsy branch or release from a consumer site, for each site:

1. **Create a dedicated worktree + branch** off the site's default branch; keep
   it for the site's post-release Docsy-update PR.
2. **Point the site at the target Docsy commit**, per install mode:
   - Hugo module: map the theme module to the local checkout (env-only, no repo
     edits):

     ```sh
     export HUGO_MODULE_REPLACEMENTS="github.com/docsy/docsy/theme -> DOCSY_CHECKOUT_PATH/theme"
     ```

   - npm package: `npm install -D file:DOCSY_CHECKOUT_PATH` for sites that npm
     install from GitHub (`docsy/docsy`); append `/theme` for sites that use the
     registry package (`@docsy/theme`).
   - Git submodule:

     ```sh
     cd themes/docsy
     git fetch FORK BRANCH-NAME
     git checkout FETCH_HEAD
     cd ../.. && git add themes/docsy # stage so prebuild targets this SHA
     ```

3. **Apply the release post's upgrade actions**, all of them, before the first
   build: check every applies-if guard against the site, including the companion
   Hugo guide's actions when the release raises the Hugo minimum. This doubles
   as a dry run of the post; report any gap or inaccuracy as feedback on it.
   - For Hugo-module sites, confirm that the replacement is live once the import
     path targets the theme module:

     ```sh
     hugo mod graph | grep 'github.com/docsy/docsy/theme'
     ```

4. **Build**: confirm zero errors and warnings.
5. **Run the site's test suite**:
   - Run `npm test` or the site's canonical test script.
   - Confirm that all checks pass.
   - Run the release post's sanity checks.
6. **Spot-check key pages and output files**, in the build output or a served
   preview:
   - Confirm each **page** renders with intact chrome, styles, and favicons:
     - Home page: also confirm that the `generator` meta element reports the
       expected Hugo version (Docsy's version isn't included)
     - Docs landing page, and a random docs page
     - Blog landing page and a random blog post, when the site has a blog
     - Some other random page
     - The 404 page
   - Confirm the other **output files** look sane:
     - The main CSS and JS files
     - When the site enables LLMS support: `llms.txt`, and the `.md` output of
       the pages above
     - `_redirects`, when present
     - `sitemap.xml`: note that some sites normalize it after the build
7. **A/B diff the generated site**:
   - If the site's `public/` folder is a git repository (a setup worth adopting;
     see docsy.dev's `make:public` npm script), build at the current
     (pre-update) pin and commit the output as the baseline. `git diff` then
     reports the changes directly. Do not remove `public/` if it's a symlink to
     a different directory.
   - Otherwise, build at the current pin, set `public/` aside as a baseline
     directory, rebuild at the new pin, and diff, for example:

     ```sh
     diff -rq --exclude='*.map' BASELINE_DIR/ public/
     ```

   - Confirm at least one difference exists.
   - Assess each difference:
     - Map it to an announced change, or flag it as a potential regression.
     - Investigate issues and report their root causes.
   - Report the results.

## Release helper scripts

- NPM scripts: `set:version` and `set:version:*`; `update:theme-dep`
- `scripts/get-build-id.sh`: Builds `X.Y.Z-dev+…-over-main-…` from the latest
  semver tag on `main`, commit offset, and tip SHA; if **`package.json`**’s
  X.Y.Z core is already **greater** than that git-derived core, keeps the higher
  core (release prep ahead of tagging).
- `scripts/pack-stamp.mjs`: `prepack`/`postpack` helper for `theme/package.json`
  that stamps dev tarballs with the packed commit's SHA (`+g<sha8>`) and
  restores the committed manifest; release and RC versions pack unchanged. An
  interrupted pack can leave the stamp in the working tree; the next pack
  self-heals it, but don't commit the stamped version.
- `scripts/set-package-version/index.mjs`: Low-level version manager. See script
  help for usage.

<!-- prettier-ignore-start -->
[branch model]: /project/build/git-repo/#branch-model
[breaking change]: /project/about/changelog/#breaking-change
[changelog]: /project/about/changelog/
[contributing]: /docs/contributing/
[default script-dependency versions]: /project/build/dependencies/#script-versions
[deploy/prod]: <{{% param github_repo %}}/tree/deploy/prod>
[docs-homed]: <{{% param github_repo %}}/tree/docs-homed>
[docsy-example]: <{{% param github_repo %}}-example>
[docsy-starter]: https://github.com/chalin/docsy-starter
[docsy.dev]: <{{% _param baseURL %}}>
[docsy.dev/config]: <{{% param github_repo %}}/blob/main/docsy.dev/config/>
[Draft a new release]: <{{% param github_repo %}}/releases/new>
[Examples page]: /examples/
[fast-forward restore]: /project/build/git-repo/#restore-the-fast-forward-path
[github.com/docsy/docsy/theme]: <{{% param github_repo %}}/blob/main/theme/>
[go.mod]: <{{% param github_repo %}}/blob/main/theme/go.mod>
[Link checking and the link cache]: /project/quality/link-checking/
[milestones]: <{{% param github_repo %}}/milestones>
[minimum Hugo version]: /project/build/hugo/#minimum-hugo-version
[opentelemetry.io]: https://github.com/open-telemetry/opentelemetry.io
[package.json]: <{{% param github_repo %}}/blob/main/package.json>
[public]: /project/about/changelog/#public
[publish workflow]: <{{% param github_repo %}}/actions/workflows/publish.yaml>
[Release notes]: <{{% param github_repo %}}/releases>
[smoke tests]: /project/quality/test-suites/
[tags]: <{{% param github_repo %}}/tags>
[toolchain-versions test]: /project/quality/test-suites/
[trusted publishing]: https://docs.npmjs.com/trusted-publishers/
<!-- prettier-ignore-end -->
