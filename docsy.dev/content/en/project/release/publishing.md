---
title: Publishing a release
description:
  Take a release from its preparation PR to the tags, npm package, docsy.dev
  deploy, and GitHub release, then release the Docsy example.
weight: 20
# prettier-ignore
cSpell:ignore: creatordate
---

To create a **release** from a local copy of the repo, follow the steps below.
They assume the release is:

- **{{% dev-version final %}}**

If not adjust accordingly.

> [!IMPORTANT]
>
> Before creating a release, do a [release-prep audit][] and use it to drive the
> changelog and release-blog updates in steps 2 and 3.

<!-- markdownlint-disable-next-line no-blanks-blockquote -->

> [!TIP]
>
> A release run can span sessions and days. Consider keeping a running copy of
> the numbered steps below as a checklist in your own notes, ticking steps as
> they complete and marking who each pending step is waiting on.

1.  **Change directory** to your local Docsy repo.
    - Expecting final adjustments as you prepare for the release? Create a
      branch to work from. For example:

      ```sh
      git checkout -b release-{{% dev-version final %}}-prep
      # Or, with a local create-branch alias:
      gcb release-{{% dev-version final %}}-prep
      ```

    - Serve the site and continue working through these steps from the served
      version of this page.

2.  **Create or update a [changelog][] entry** for {{% dev-version final %}}.
    - This step is driven by the [release-prep audit][].
    - The section should provide a brief summary of breaking changes using the
      section template at the end of the file.
    - Ensure to remove the UNRELEASED note, if still present.
    - If the release has a report (step 3), add the lead sentence that links it,
      copied from the latest entry that has one (the template has none).
    - If the entry's git-history compare link ends in `...main`, retarget it to
      `...{{% dev-version final %}}`.
    - The next release's section is created after the release ([followup step
      3][followup]).

3.  **Update the release report blog post** for {{% dev-version final %}}, if
    any.
    - Compose the draft ([followup step 4][followup]) from the [release-prep
      audit][]'s working document, as its facts now stand.
    - Retarget the References compare link from `...main` to
      `...{{% dev-version final %}}`, then drop its `TODO(X.Y.Z)` comment and
      the composition-target comment.
    - Remove draft status.
    - Set `date` (or `lastmod` if already published) to today's date.

4.  Run `npm run fix`.

5.  **Update Docsy version** to {{% dev-version final %}} using the following
    from a (bash or zsh) terminal.
    - First set the `VERSION` variable; we use it throughout the steps below.

      ```sh
      VERSION={{% dev-version final %}}
      ```

    - Then run the `set:version` script.

      Docsy is probably already at `{{% dev-version final %}}-dev`, so you can
      run:

      ```sh
      npm run set:version
      ```

      Otherwise, set the version explicitly:

      ```sh
      npm run set:version -- --version $VERSION
      ```

      Both forms update the `version` related fields in [package.json][] and
      [docsy.dev/config][] files.

6.  <a id="ci-test-step">Run `npm run test:full`</a>, which ensures, among other
    things, that vendor assets and [go.mod][] dependencies are up-to-date.

7.  **Submit a PR with your changes**.
    - Set the `BASE` variable to the target branch: `main` if this is a stable
      release, and `release` for patch releases.

      ```sh
      BASE=main
      ```

    - Commit any changes accumulated from the previous steps using this title:

      ```text
      Release {{% param tdVersion.latest %}} preparation
      ```

    - Create a PR using the following command that will open a PR-creation page
      in your browser:

      ```sh
      gh pr create --web --title "Release $VERSION preparation" \
        --base $BASE \
        --body "- Contributes to #<ADD-RELEASE-PREP-ISSUE-HERE>"
      ```

    - Use the web interface to fill in the PR details.
    - Set the PR's milestone to the release's, creating it first under the
      repo's [milestones][] if it doesn't exist, and assign it everything else
      shipping in the release: the other PRs merged since the previous release,
      the issues they resolve, and the [fast-forward restore][] when one is
      needed.
    - Submit the PR.

8.  **Test the PR branch**:
    - **Run-edit-cycle**, after each run sub-step below:
      - Push any adjustments to the PR.
      - Restart this step 8 from the top, if justified.
    - Run the [smoke tests][], which auto-target the PR branch pushed in the
      previous step and include a build at the [minimum Hugo version][]:

      ```sh
      npm run test:smoke
      ```

    - **Test consumer sites**: run the [consumer-site test procedure][] over its
      validation schedule's pre-release site(s); the schedule assigns the other
      install modes their own later validation points.

9.  **Get PR approved and merged**.

10. **Pull the PR** to get the last changes.

11. **Post-merge check from consumer sites.** In each worktree from step 8,
    update the site's Docsy pin from the PR branch tip to merged `main`, then:
    - Build and confirm zero warnings; re-run the site's sanity checks.
    - Re-run the full [test procedure][consumer-site test procedure] only if the
      merge involved a non-trivial conflict or rebase.

12. **Ensure** that you're:
    - On the target `$BASE` branch
    - At the commit that you want to tag as {{% param tdVersion.latest %}}

13. **Create the new tag** for {{% param tdVersion.latest %}}.
    - Set the REL variable to the release version or use the `VERSION` variable
      if you set it in the previous step.

      ```sh
      REL=${VERSION:-{{% param tdVersion.latest %}}}
      REL=v${REL#v} # tags are v-prefixed; normalize to exactly one leading v
      echo "REL=$REL"
      ```

    - Create the new tag.

      ```sh
      git tag $REL
      ```

    - Also create the nested **theme module tag**. Since the theme moved under
      `theme/`, it is its own Go module ([github.com/docsy/docsy/theme][]), and
      Go resolves it via a subdirectory-prefixed tag. This is what consuming
      sites get when they import `…/docsy/theme`:

      ```sh
      git tag theme/$REL
      ```

    - Double check:

      ```sh
      git tag --sort=-creatordate | head -3
      ```

14. **Push the new tags** (the release tag `$REL` and the theme module tag
    `theme/$REL`): either to all remotes at once, or one at a time.

    <details>
    <summary class="h6 text-info">Push to all remotes</summary>

    <!-- Prevent Prettier from gluing the list to this HTML hunk -->
    - List the remotes so you know what you'll be pushing to:

      ```sh
      git remote
      ```

    - Check that the `push-all-remotes` alias is defined, and if not, define it:

      ```sh
      git config --global --list | grep alias.push-all-remotes
      ```

      <details>
      <summary class="h6 text-primary">Define a `push-all-remotes` alias</summary>

      First check if the `push-all-remotes` alias is already defined:

      ```sh
      git config --global --list | grep alias.push-all-remotes
      ```

      If not, define the alias:

      ```sh
      git config --global alias.push-all-remotes \
        '!f() { for r in $(git remote); do (set -x; git push "$r" "$1"); done; }; f'
      ```

      > [!NOTE]
      >
      > You only need to define the alias once. Omit `--global` from the command
      > above to make the alias available only in the current repository rather
      > than all repositories.

      </details>

    - Push the tags to the remotes (the release tag, then the theme module tag):

      ```console
      $ git push-all-remotes $REL
      + git push origin {{% param tdVersion.latest %}}
      * [new tag]         {{% param tdVersion.latest %}} -> {{% param tdVersion.latest %}}
      + git push upstream {{% param tdVersion.latest %}}
      * [new tag]         {{% param tdVersion.latest %}} -> {{% param tdVersion.latest %}}
      ...
      $ git push-all-remotes theme/$REL
      ...
      ```

    - Sanity check over `upstream` for example:

      ```sh
      git ls-remote --tags upstream | grep $REL
      ```

    </details>

    <details>
    <summary class="h6">Push to a single remote</summary>

    <!-- Prevent Prettier from gluing the list to this HTML hunk -->
    - Push to a single remote at a time, such as `upstream`:

    ```sh
    git push upstream $REL
    git push upstream theme/$REL
    ```

    - Sanity check over `upstream` for example:

      ```sh
      git ls-remote --tags upstream | grep $REL
      ```

    </details>

15. **Verify the npm publish**. Pushing the release tag to `upstream` triggers
    the [publish workflow][], which publishes `@docsy/theme` from the tagged
    commit through npm [trusted publishing][] (OIDC; no npm token involved) once
    a maintainer approves the run (the `npm-publish` environment). The workflow
    only publishes tags on `main`'s or `release`'s history, following the
    [branch model][].

    When copying this procedure into a release-run tracker, give each substep
    its own checkbox.

    1. **Approve** the waiting `npm-publish` deployment. The guards re-verify
       content and npm-registry order mechanically (an out-of-order or
       inconsistent run fails instead of publishing), and the approval prompt
       only appears after the pack job succeeded, so approval owns **intent**.
       Note that on tag pushes the workflow definition itself comes from the
       tagged commit, so for an unexpected tag don't trust the run's green
       checks; the two checks below are the real barrier:
       - the run's commit is the release commit you drove (the tip of `$BASE` at
         tag time; an unrelated merge landing since is fine), and the tag actor
         is the release driver you expect; anything else: reject and ask;
       - the run is `publish.yaml` on `docsy/docsy` (another workflow could
         reference the same environment).

    2. **Check** that the workflow run succeeded and that the npm-registry
       version matches the tag:

       ```sh
       npm view @docsy/theme version dist-tags
       ```

       If the publish step fails with `E404`, the run got no publish token: npm
       reports a failed OIDC token exchange as a 404. Check the package's
       trusted-publisher configuration on npmjs: it must name `docsy/docsy`,
       `publish.yaml` and the `npm-publish` environment, allow `npm publish`,
       and not read **Expired** (npm expires a configuration that hasn't yet
       published 48 hours after creation). Fix or recreate it, then re-run the
       failed job.

    3. **Re-point the `next` dist-tag** at the new stable (dist-tags never move
       on their own, and `next` must stay `>= latest`). OIDC covers only the
       publish itself, so run this inside a narrow auth window (login/logout,
       manual-publish note below), then re-verify the dist-tags:

       ```sh
       npm dist-tag add @docsy/theme@${REL#v} next
       ```

    4. **Vet the published artifact**: run the [smoke tests][] from `$BASE`; the
       npm-registry install test vets exactly the just-published version. (On a
       machine with local npm hardening, the first run fails by design; rerun as
       the failure directs.)

       ```sh
       npm run test:smoke
       ```

    Exceptions to the CI flow:

    - **Manual publishes** (prereleases only): the workflow triggers only on
      stable `vX.Y.Z` tags, so prereleases always publish manually. Publish from
      `theme/` inside a narrow auth window: run `npm login` right before and
      `npm logout` right after, whether or not publishing succeeded; if logout
      fails, revoke the access token from your npm account settings:

      ```sh
      npm publish --ignore-scripts=false --tag next
      ```

      `--ignore-scripts=false` is required: the theme `prepack` must run (it
      materializes the LICENSE), even under a script-disabling npm config. Run
      manual npm commands from within the repo: the root `.npmrc` pins the
      `@docsy` scope registry against local overrides.

      Vet a prerelease publish explicitly, before restoring the dev version
      stamp (while the prerelease version is still in `theme/package.json`, the
      npm-registry install test refuses other targets, a bare run's `latest`
      included), and confirm the run's "expecting" line names the prerelease you
      just published:

      ```sh
      DOCSY_THEME_PKG=@docsy/theme@next npm run test:smoke
      ```

    - **If the CI publish is broken for a stable**, prefer fixing CI over a
      laptop publish: a manual publish carries no provenance attestation. As a
      deliberate exception, mirror the workflow's release choices exactly:

      ```sh
      npm publish --ignore-scripts=false --access public --tag latest
      ```

16. Update the [deploy/prod][] branch from `$BASE`.

    For stable releases from `main`, use:

    ```sh
    git checkout deploy/prod
    git merge --ff-only main
    git push-all-remotes deploy/prod
    ```

    For patch releases from `release`, selectively merge from `release`.

    The branch update will trigger a production deploy of the website.

17. Wait for the production deploy to complete and check that [docsy.dev][] has
    been updated to the new release.

18. **[Draft a new release][]** using GitHub web; fill in the fields as follows:
    - Visit [tags][] to find the new release tag {{% param tdVersion.latest %}}.

    - Select Create a new release from the {{% param tdVersion.latest %}} tag
      dropdown menu

    - **Release title**: use the release version.

      ```text
      {{% param tdVersion.latest %}}
      ```

    - Click **Generate release notes** to get the release details inserted into
      the release notes text area.

    - Add the following text atop the generated release notes:

      ```markdown
      {{% release-summary %}}
      ```

    - Select **Create a discussion for this release**.

19. **Publish the release**: click _Publish release_.

20. Test the release with a downstream project and/or the [docsy-example][]
    site, per the [consumer-site test procedure][], which says where to track
    outcomes.

21. If you find issues, determine whether they need to be fixed immediately. If
    so, get fixes submitted, reviewed and approved. Go back to step 1 to publish
    a dot release.

22. **Update the `release` branch** once the release is final.

    For a stable release, fast-forward `release` to the final release commit
    from `main`:

    ```sh
    git checkout release
    git merge --ff-only main
    git push-all-remotes release
    ```

    For patch releases, the release-prep PR should already target `release`, so
    there is no separate `main` to `release` fast-forward.

23. Update the [docs-homed][] branch from [deploy/prod][]:

    ```sh
    git checkout docs-homed
    git merge --ff-only deploy/prod
    npm run docs-homed -- build
    # Optionally take a look at the preview
    npm run docs-homed -- serve
    curl http://localhost:1313/index.md
    git push-all-remotes docs-homed
    ```

    If the fast-forward merge fails, stop and reconcile the branch history. Once
    pushed, wait for the Netlify deploy and check the docs-homed preview.

24. Close the release's milestone, once every item it gathers is closed or moved
    to the next release's milestone (create it if missing).

If all is well, release the Docsy example as detailed next.

## Docsy example release

The steps you follow are similar to the ones above for the Docsy release, but
with the following modifications:

1.  **Update the version** of the example to {{% param version %}}:

    ```sh
    VERSION={{% param version %}}
    npm run set:version:example -- --version $VERSION
    ```

    Then re-pack from the example (`npm run update:docsy:pack`): its version
    stamp feeds the Hugo module's npm metadata, so a stamp after the last pack
    makes the next build warn that npm dependencies are out of sync.

2.  Perform [step 6](#ci-test-step) onwards as above to test, create a PR,
    create a release and publish it with one difference:
    - Once the deploy/prod branch has been updated, wait for the production
      deploy to complete and check that [example.docsy.dev][] has been updated
      to the new release.
    - To create a new release draft, visit [Docsy-example release draft][].

3.  **Verify the [Examples page][]** Starter-templates table shows
    {{% dev-version final %}}: its Docsy cells render the site's
    `tdVersion.latest`, which the Docsy release advanced.

Then do the [post-release followup][followup], before any other change merges
into `main`.

<!-- prettier-ignore-start -->
[branch model]: /project/build/git-repo/#branch-model
[changelog]: /project/about/changelog/
[consumer-site test procedure]: /project/release/consumer-site-test/
[deploy/prod]: <{{% param github_repo %}}/tree/deploy/prod>
[docs-homed]: <{{% param github_repo %}}/tree/docs-homed>
[docsy-example]: <{{% param github_repo %}}-example>
[Docsy-example release draft]: https://github.com/docsy/docsy-example/releases/new
[docsy.dev]: <{{% _param baseURL %}}>
[docsy.dev/config]: <{{% param github_repo %}}/blob/main/docsy.dev/config/>
[Draft a new release]: <{{% param github_repo %}}/releases/new>
[example.docsy.dev]: https://example.docsy.dev
[Examples page]: /examples/
[fast-forward restore]: /project/build/git-repo/#restore-the-fast-forward-path
[followup]: /project/release/followup/
[github.com/docsy/docsy/theme]: <{{% param github_repo %}}/blob/main/theme/>
[go.mod]: <{{% param github_repo %}}/blob/main/theme/go.mod>
[milestones]: <{{% param github_repo %}}/milestones>
[minimum Hugo version]: /project/build/hugo/#minimum-hugo-version
[package.json]: <{{% param github_repo %}}/blob/main/package.json>
[publish workflow]: <{{% param github_repo %}}/actions/workflows/publish.yaml>
[release-prep audit]: /project/release/prep-audit/
[smoke tests]: /project/quality/test-suites/
[tags]: <{{% param github_repo %}}/tags>
[trusted publishing]: https://docs.npmjs.com/trusted-publishers/
<!-- prettier-ignore-end -->
