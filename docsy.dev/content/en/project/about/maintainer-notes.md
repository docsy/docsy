---
title: Maintainer notes
description: Release procedures
aliases: [contributing, ../contributing]
# prettier-ignore
cSpell:ignore: creatordate prebuild
---

For our main contributing page covering license agreements, code of conduct and
more, see [Contributing][]. This page is for **maintainers only**.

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
