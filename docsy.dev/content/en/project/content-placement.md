---
title: Content placement
description:
  What belongs in the changelog, release posts, site docs, project docs, and
  code comments, and where pages get version values
---

Keep project content DRY by writing each fact in the artifact whose purpose and
audience it serves. Each artifact links to the more detailed ones rather than
restating them:

- **[Changelog][]**: a lean record of _what changed_, for developers who want a
  quick overview. It describes the release as shipped, not the path there. No
  upgrade advice, implementation detail, or background. Entries link to the
  release report for details and cite a change's key issues; PRs only when there
  is no key issue, such as for contributor credit. Maintainer-facing changes get
  a short **For maintainers** list at the end of the release section.
- **Release and upgrade blog posts**: what's new, what to watch out for, and
  actionable upgrade guidance (the release delta, for upgraders). Link to the
  site docs for current behavior and reference detail. Don't enumerate PRs and
  issues; link an open tracker only where it adds follow-up context. Upgrades
  are a chore, so keep posts maximally actionable yet lean: the release summary
  reads like a selective table of contents (a link per section with a clause of
  guiding glue) and each fact appears in one section, its home. Each post
  targets upgraders coming from the release just before it; a post that assumes
  otherwise says so. Maintainer-facing changes are summarized in a **For
  maintainers** section at the end of the documented changes.
- **Site docs** (`docs/`): Docsy _as it is now_. Minimal historical references
  or links to issues and PRs.
- **[Release notes][] and [milestones][]**: exhaustive records. Generated
  release notes list every PR, PRs link their motivating issues, and the release
  milestone gathers the PRs shipping and the issues they resolve. The release
  notes lead with links to the changelog entry and the release post. Authored
  artifacts link to these rather than reproducing the enumeration.
- **Project docs** (`project/`): architecture, design decisions, quality-net
  rationale, and maintainer procedures, for maintainers and contributors.
  Architecture material lands here, not in code comments; a comment keeps a
  purpose line and links its page.
- **Test and code comments**: local implementation rationale and regression
  background.

**Version values** follow the same ownership rule. An evergreen doc that cites a
pinned or supported version reads it from the pin's source of truth: a config
param (for example, `params.katex.version`), or a repo manifest surfaced through
a data mount and shortcode (`sass-embedded-version` reads the root
`package.json` pin), so the page can't drift from the pin. A dated post freezes
its release-specific versions as page front-matter params; from the 0.18 posts
on they are named `*Vers` (`hugoMinVers`, `katexVers`), a suffix no site param
uses. The suffix matters because `param` falls back to a same-named site param:
a frozen param that shadowed one would silently render the live value if its
declaration went missing, whereas a `*Vers` name fails the build. Earlier posts
keep their `*Version` names except where a site param shares the name. The
[toolchain-versions test][] keeps the two namespaces apart and holds a draft's
frozen values, and those of the release being stamped, to the live pins. The
post delegates install and override mechanics to the docs instead of restating
commands.

<!-- prettier-ignore-start -->
[changelog]: /project/about/changelog/
[milestones]: <{{% param github_repo %}}/milestones>
[Release notes]: <{{% param github_repo %}}/releases>
[toolchain-versions test]: <{{% param github_repo %}}/blob/main/tests/toolchain-versions.test.mjs>
<!-- prettier-ignore-end -->
