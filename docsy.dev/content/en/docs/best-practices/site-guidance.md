---
title: Hugo Content Tips
description: Tips for authoring content for your Docsy-themed Hugo site.
---

Docsy is a theme for the [Hugo](https://gohugo.io/) static site generator. If
you're not already familiar with Hugo this page provides some useful tips and
potential gotchas for adding and editing content for your site. Feel free to add
your own!

## Linking

Hugo resolves the destination of a regular Markdown link to a page of your site,
taking a relative path from the page's own file: a link like
`[relative cross-link](../../peer-folder/sub-file.md)` goes to the page built
from that file, as it does on your local file system. Hugo leaves a destination
that matches no page unchanged, without a warning, so a mistyped path gives a
broken link. To have the build fail instead, use one of Hugo's built-in link
shortcodes like [relref](https://gohugo.io/shortcodes/relref/). For example a
`{{</* ref "filename.md" */>}}` link in Hugo will actually find and
automatically link to your file named `filename.md`.

Note, however, that `ref` and `relref` links don't work with `_index` or `index`
files (for example, this site's [content landing page](/docs/content/)): you'll
need to use regular Markdown links to section landing or other index pages.
Specify these links relative to the site's root URL, for example:
`/docs/content/`.

[Learn more about linking](/docs/content/adding-content/#links).
