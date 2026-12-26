---
title: Dependencies
description:
  How updates arrive through Renovate, what to check before merging them, and
  which script versions Docsy pins
# prettier-ignore
cSpell:ignore: ETARGET
---

## Dependency updates

Automated updates are configured through Renovate ([`renovate.jsonc`][]).
Settings rationale:

- `ignorePresets`: the preset's 3-day npm cooldown would override this repo's
  7-day `minimumReleaseAge`. Caution: this exclusion silently stops working if
  the preset is renamed upstream. The preset's age exemptions for `pin` and
  `replacement` updates are not restored: with or without them, Renovate raises
  both without waiting for release age; without them, their PRs also show a
  pending `renovate/stability-days` status that never passes. A pin brings no
  new code; a replacement proposes a different package, so review it as a new
  dependency, not a bump.
- `lockFileMaintenance` off: wholesale lock re-resolves would churn the
  committed lockfiles; transitive security fixes arrive alert-driven instead.
- `schedule` and `timezone`: Renovate opens update branches in one all-day
  weekly window, midweek, so new PRs arrive as a single wave with working days
  left to clear it; open PRs keep updating between windows. The zone is explicit
  because, without it, Renovate evaluates the schedule in the zone of the host
  running it.
- Package rules:
  - Patch and minor updates are each grouped into a single PR per wave, to cut
    review overhead; majors stay individual for one-by-one scrutiny, except
    families that Renovate's presets keep in lockstep (the
    [artifact actions](#github-actions-updates), for one).
  - [GitHub Actions updates](#github-actions-updates) stay outside those groups.
  - Bootstrap and Font Awesome are updated deliberately via
    `npm run update:theme-dep -- PKG X.Y.Z` (declared dependencies only, exact
    stable versions; the chain restores `theme/node_modules`, which a
    workspace-targeted install prunes, and ends with the ScrollSpy-patch
    reminder).
  - Renovate skips npm `overrides`: maintainers raise or retire these [reviewed
    security floors][] (`REVIEWED_OVERRIDES`).
- `customManagers`: the custom manager updates the
  [script-dependency pins](#script-versions) in `theme/hugo.yaml`. All other
  detected managers are active, including npm and GitHub Actions.

The Node toolchain is pinned by two `.nvmrc` files holding the same version, a
platform constraint: workflows and nvm read the root file, while Netlify reads
only its base directory's (`docsy.dev/.nvmrc`), with no root fallback. The
toolchain-versions test guards the sync.

The npm config follows the same two-homes pattern: `theme/.npmrc` is a
byte-identical mirror of the root `.npmrc`, because `--prefix`/`-C` npm runs
(`install:theme-deps`, `_sync:theme-lock`) read only the target directory's
file. Edit the two together; the supply-chain audit guards the sync.

### Security updates

Renovate's vulnerability-alert PRs stay on, beside GitHub's config-free
Dependabot security updates; a duplicate PR is accepted. Renovate's alert PRs:

- **Leave disabled dependencies alone**: a dependency that a package rule
  disables gets no alert PR either.
- **Skip Renovate's schedule and cooldown, but not npm's**: lock regeneration
  for a fix younger than `min-release-age` (`.npmrc`) fails with `ETARGET` until
  the release ages.

For a fix that can't wait, exempt its package from npm's cooldown on the command
that bumps the dependency. For example:

- For a theme dependency, such as Bootstrap:

  ```sh
  npm_config_min_release_age_exclude=bootstrap npm run update:theme-dep -- bootstrap X.Y.Z
  ```

- For a dependency in the root `package.json`, such as
  `@docsy/hugo-gh-installer`, set its version there, then update the lockfile:

  ```sh
  npm_config_min_release_age_exclude=@docsy/hugo-gh-installer npm install --package-lock-only --ignore-scripts
  ```

The package's own dependencies stay under the cooldown. If one of them is too
young as well, set `npm_config_min_release_age` instead, to the age in whole
days of the youngest release that you need. A lower value over-relaxes: the
override applies to everything that command resolves.

### GitHub Actions updates

Every `uses:` line pins a SHA with a version comment
(`actions/checkout@SHA # vX.Y.Z`). How the config moves those pins:

- **One PR per bump**, on a branch named for the proposed SHA, so a tag
  re-pointed after the PR opens arrives as a new PR, not as a silent update of
  the one already reviewed. Exception: the artifact actions' majors, which a
  Renovate preset groups on one branch; there, run the checks below on the SHA
  you merge, not the one you first reviewed.
- **Versions from GitHub Releases**, whose publication date GitHub sets. The
  default tag lookup also admits tags with no Release, dated by whoever pushed
  them.
- **Actions and reusable workflows only** (`matchDepTypes`). Runner labels such
  as `ubuntu-24.04` are `github-actions` dependencies too, but not repositories,
  so a Releases lookup would fail on them.

What that asks of the repo:

- **An action added here must publish Releases.** One that only tags silently
  gets no version updates.
- **Every pin comment names a full version** (`# vX.Y.Z`, not `# vX`), so that
  updates within the major arrive as version bumps naming their Release, not as
  opaque digest bumps, and a digest-only PR keeps one meaning: the pinned tag
  moved without a new Release. The supply-chain audit guards the shape.

Before merging an action bump, check the following:

- The Release is at least seven days old.
- The tag still points at the proposed SHA.
- The commit is reachable from the action's default branch or one of its release
  branches.

A digest-only bump arrives without an age wait (its Release already aged) but
with the pending `renovate/stability-days` status that never passes. The last
two checks tell you what moved; a tag moved without a new Release is not
something to merge.

## Default script-dependency versions {#script-versions}

The versions of the script dependencies that Docsy loads from CDNs by default
are pinned in `theme/hugo.yaml`, in one of two shapes:

- `params.`_`PACKAGE`_`.version` for `katex` and `redoc`
- the plugin entry's `version` for `mermaid` and `markmap`
  (`params.docsy.plugins.`_`PLUGIN`_`.version`)

The templates and the [user guide][diagrams] read them live, so bumping the one
yaml value per dependency during the [release-prep audit][] is enough; the
[script-version-pins test][] checks exact pins, their template reads, and their
Renovate manager rows. Renovate proposes routine bumps (see
[Dependency updates](#dependency-updates)), subject to a minimum release age.
For each bump:

- Check the [npm registry][npm-registry] and [OSV][] for advisories affecting
  the target version.
- Verify that a page using the dependency (the diagrams and formulae page, for
  example) renders with the new pin.

Two dependencies need more than the version line:

- `katex`: the pinned assets style markup generated by Hugo's embedded KaTeX
  engine, so check the KaTeX version that the
  [transform.ToMath docs](https://gohugo.io/functions/transform/tomath/) pair
  with the current Hugo, and verify a math-bearing page renders cleanly.
- `redoc` 3.x: Redoc 3's script is an ES module, so with the version bump alone
  the `redoc` shortcode renders blank. Its script tag needs `type="module"`,
  which breaks 2.x. No docsy.dev page uses the shortcode, so a green build
  doesn't test the bump: render a page that does.

An emergency security bump (an advisory landing between releases) is a manual
edit to the same line, shipped as a [patch on `release`][], not with the next
release from `main`. It skips Renovate's minimum release-age gate: vet the fix
version by hand.

<!-- prettier-ignore-start -->
[diagrams]: /docs/content/diagrams-and-formulae/
[npm-registry]: https://registry.npmjs.org
[osv]: https://osv.dev/list?ecosystem=npm
[patch on `release`]: /project/build/git-repo/#patch-on-release
[release-prep audit]: /project/release/prep-audit/
[`renovate.jsonc`]: <{{% param github_repo %}}/blob/main/renovate.jsonc>
[reviewed security floors]: <{{% param github_repo %}}/blob/main/tests/supply-chain-audit.test.mjs>
[script-version-pins test]: <{{% param github_repo %}}/blob/main/tests/script-version-pins.test.mjs>
<!-- prettier-ignore-end -->
