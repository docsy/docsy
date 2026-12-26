---
title: Style guide
description:
  Writing and formatting conventions for Docsy project documentation and PR
  descriptions.
---

This project follows
[Google's developer documentation style guide](https://developers.google.com/style/),
and uses Prettier and Markdownlint to [enforce basic formatting
rules][formatting-and-lint-checks].

## Front matter

- Do not quote string values unless doing so would otherwise cause ambiguity or
  unintended type interpretation.
- Drop `linkTitle` when it is the same as `title`.

## Content

### Alerts

- Prefer Hugo's blockquote [alert syntax][] over the legacy `alert` shortcode
  for new and edited content. Both render similar output, but the blockquote
  form is better supported by tools and agents, and naturally renders as is in
  [Markdown format for AI agents][agent-support].

### Lists

- Use periods when list items are complete sentences (including imperative
  steps).
- Omit periods when list items are fragments, labels, or link-only bullets.
- Keep punctuation consistent within each list. When this isn't possible, ask
  the author how they prefer reworking the list item text: e.g., by making all
  sentences complete.

### Verb tense

- Use [present tense][] for all content, except as noted below.
- For [release][] and [upgrade][] blog posts:
  - Use [present tense][] when referring to the release itself, for example:
    > Docsy 0.14.0 adds ...
  - Use **past tense** only when describing previous releases or pre-release
    behavior, for example:
    > Before Docsy 0.14.0, the navbar was ...
- For the [Changelog][]: use **past tense**; see its [style
  guide][cl-style-guide].

## PR descriptions

Generally speaking, a PR opening comment should be a Markdown list that explains
the “why” behind the changes, and at a very high level what was changed. Start
each item with a verb in the present tense, 3rd person singular.

PR authors are _encouraged_ to flag the **scope of changes** when a PR touches
Docsy's [public customization surface][public] (especially for [breaking
changes][breaking change]) to help reviewers and release-time audits. For
example:

```markdown
- Scope: breaking (removal), user-facing (new)
```

Suggested scope labels (use one or more):

- **breaking**, **user-facing**, **internal-only**, **docs-only**.

Optionally qualify with **kinds** in parentheses, mapping to release-blog and
changelog sections: **new**, **change**, **fix**, **removal**, **deprecation**.

The release-time audit (see [Release-prep audit][]) is the source of truth for
what gets documented; PR-level scope labels are a hint, not a substitute.

<!-- prettier-ignore-start -->
[alert syntax]: /docs/content/adding-content/#alerts
[agent-support]: /docs/content/agent-support/
[breaking change]: /project/about/changelog/#breaking-change
[changelog]: /project/about/changelog/
[cl-style-guide]: /project/about/changelog/#style-guide
[formatting-and-lint-checks]: /project/build/ci-cd/#formatting-and-lint-checks
[present tense]: https://developers.google.com/style/tense
[public]: /project/about/changelog/#public
[release]: <{{% _param baseURL %}}/tags/release/>
[Release-prep audit]: /project/about/maintainer-notes/#release-prep-audit
[upgrade]: <{{% _param baseURL %}}/tags/upgrade/>
<!-- prettier-ignore-end -->
