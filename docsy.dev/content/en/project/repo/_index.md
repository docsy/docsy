---
title: Repository-root markdown files
linkTitle: Repo files
description: Repository-root pages for the Docsy project.
cascade:
  - params:
      ui:
        breadcrumb_disable: true
      toc_hide: true
  - target: { kind: page }
    params:
      github_subdir: ''
      path_base_for_github_subdir:
        from: '^(.*)/(\w+\.md)'
        to: $2
---

- [AGENTS.md](AGENTS.md)
- [README.md](README.md)
- [CHANGELOG.md](CHANGELOG.md)
- [CONTRIBUTING.md](CONTRIBUTING.md)
