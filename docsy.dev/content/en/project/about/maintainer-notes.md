---
title: Maintainer notes
description: Release procedures
aliases: [contributing, ../contributing]
# prettier-ignore
cSpell:ignore: creatordate prebuild
---

For our main contributing page covering license agreements, code of conduct and
more, see [Contributing][]. This page is for **maintainers only**.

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
