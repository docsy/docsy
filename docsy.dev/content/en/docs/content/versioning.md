---
title: Versioning
# date: 2020-02-02
description: >-
  Customize navigation and banners for multiple versions of your docs.
cSpell:ignore: jaegertracing pagelinks Kubeflow
---

<!-- markdownlint-disable blanks-around-headings no-bare-urls single-h1 -->

Depending on your project's releases and versioning, you may want to let your
users access previous versions of your documentation. How you deploy the
previous versions is up to you. This page describes the Docsy features that you
can use to provide navigation between the various versions of your docs and to
display an information banner on the archived sites.

## Adding a version drop-down menu

If you add some `[params.versions]` in `hugo.toml`/`hugo.yaml`/`hugo.json`, the
Docsy theme adds a version selector drop down to the navbar. You specify a URL
and a name for each version you would like to add to the menu, as in the
following example:

<!-- markdownlint-disable no-shortcut-ref-link -->
<!-- prettier-ignore-start -->
{{< tabpane >}}
{{< tab header="Configuration file:" disabled=true />}}
{{< tab header="hugo.toml" lang="toml" >}}
# Add your release versions here
[[params.versions]]
  version = "master"
  url = "https://master.kubeflow.org"

[[params.versions]]
  version = "v0.2"
  url = "https://v0-2.kubeflow.org"

[[params.versions]]
  version = "v0.3"
  url = "https://v0-3.kubeflow.org"
{{< /tab >}}
{{< tab header="hugo.yaml" lang="yaml" >}}
params:
  versions:
    - version: master
      url: 'https://master.kubeflow.org'
    - version: v0.2
      url: 'https://v0-2.kubeflow.org'
    - version: v0.3
      url: 'https://v0-3.kubeflow.org'
{{< /tab >}}
{{< tab header="hugo.json" lang="json" >}}
{
  "params": {
    "versions": [
      {
        "version": "master",
        "url": "https://master.kubeflow.org"
      },
      {
        "version": "v0.2",
        "url": "https://v0-2.kubeflow.org"
      },
      {
        "version": "v0.3",
        "url": "https://v0-3.kubeflow.org"
      }
    ]
  }
}
{{< /tab >}}
{{< /tabpane >}}
<!-- prettier-ignore-end -->
<!-- markdownlint-enable no-shortcut-ref-link -->

Remember to add your current version so that users can navigate back! The menu
marks an entry as active if its `version` is the site parameter `version`, or if
its `url` is your site's base URL.

The version drop-down menu has no title by default. To give it one, set the site
parameter `version_menu` in `hugo.toml`/`hugo.yaml`/`hugo.json`:

<!-- markdownlint-disable no-shortcut-ref-link -->
<!-- prettier-ignore-start -->
{{< tabpane >}}
{{< tab header="Configuration file:" disabled=true />}}
{{< tab header="hugo.toml" lang="toml" >}}
[params]
version_menu = "Releases"
{{< /tab >}}
{{< tab header="hugo.yaml" lang="yaml" >}}
params:
  version_menu: Releases
{{< /tab >}}
{{< tab header="hugo.json" lang="json" >}}
{
  "params": {
    "version_menu": "Releases"
  }
}
{{< /tab >}}
{{< /tabpane >}}
<!-- prettier-ignore-end -->
<!-- markdownlint-enable no-shortcut-ref-link -->

If you set the `version_menu_pagelinks` parameter to `true`, then links in the
version drop-down menu point to the current page in the other version, instead
of the main page. This can be useful if the document doesn't change much between
the different versions. Note that if the current page doesn't exist in the other
version, the link will be broken.

You can also configure individual menu entries:

- Use `name` instead of `version` when the menu label is not a version number.
- Set `name` to `---` to add a menu separator.
- Omit `url` to render a disabled text item, such as a group heading.
- Set `kind` to add a kind-specific class for styling. For details, see
  [Navigation and menus][].
- Set `pagelinks: false` on an entry to link to that version's main URL even
  when the global `version_menu_pagelinks` parameter is `true`.

For example:

```yaml
params:
  version_menu: v1.2
  version_menu_pagelinks: true
  versions:
    - name: '**Versions**'
    - version: v1.3-dev
      kind: next
      url: https://next.example.com
    - version: v1.2
      kind: latest
      url: https://docs.example.com
    - name: ---
    - name: Preview variant
      kind: home
      pagelinks: false
      url: https://preview.example.com
```

To learn more about Docsy menus, see [Navigation and menus][].

[Navigation and menus]: /docs/content/navigation/#version-menu

## Folder-based versioning

To publish several versions of your docs in one site, put each version in its
own folder, such as `content/docs/v1/` and `content/docs/v2/`, with an
`_index.md` file as its landing page. Then add an entry for each version to the
version menu:

```yaml
params:
  version_menu: Versions
  versions:
    - version: v2
      url: /docs/v2/
    - version: v1
      url: /docs/v1/
```

Here, `url` is the URL path of the version's landing page, including the path of
your site's `baseURL`, if it has one. When each version has its own site, as in
the previous examples, `url` is the base URL of that site.

The menu is the same on every page of your site, and its entries link to the
landing pages. Leave out the following site parameters, which are for sites that
hold a single version:

- `version`: marks that version as the active one in the menu, on every page.
- `version_menu_pagelinks`: adds the path of the current page, relative to your
  site's `baseURL`, to each `url`, which breaks the links.
- `archived_version`: applies the [archived-docs banner][] to every version.

The sidebar lists the pages of every version. To limit it to the version being
read, use the experimental [sidebar root][] feature: set the site parameter
`ui.sidebar_root_enabled` to `true`, and add `sidebar_root_for: self` to the
front matter of each version's `_index.md`.

For a site that goes further by overriding Docsy partials, see
[jaegertracing.io][]. Its version menu links to the current page in other
versions.

[archived-docs banner]: #displaying-a-banner-on-archived-doc-sites
[jaegertracing.io]: https://www.jaegertracing.io/docs/
[sidebar root]: /docs/content/navigation/#sidebar-root

## Displaying a banner on archived doc sites

If you create archived snapshots for older versions of your docs, you can add a
note at the top of every page in the archived docs to let readers know that
they’re seeing an unmaintained snapshot and give them a link to the latest
version.

For example, see the archived docs for
[Kubeflow v0.6](https://v0-6.kubeflow.org/docs/):

<figure>
  <img src="/images/version-banner.png"
       alt="A text box explaining that this is an unmaintained snapshot of the docs."
       class="mt-3 mb-3 border border-info rounded" />
  <figcaption>Figure 1. The banner on the archived docs for Kubeflow v0.6
  </figcaption>
</figure>

To add the banner to your doc site, make the following changes in your
`hugo.toml`/`hugo.yaml`/`hugo.json` file:

<!-- markdownlint-disable no-shortcut-ref-link -->
<!-- prettier-ignore-start -->

1. Set the site parameter `archived_version` to `true`:

    {{< tabpane >}}
{{< tab header="Configuration file:" disabled=true />}}
{{< tab header="hugo.toml" lang="toml" >}}
[params]
archived_version = true
{{< /tab >}}
{{< tab header="hugo.yaml" lang="yaml" >}}
params:
  archived_version: true
{{< /tab >}}
{{< tab header="hugo.json" lang="json" >}}
{
  "params": {
    "archived_version": true
  }
}
{{< /tab >}}
    {{< /tabpane >}}

1. Set the site parameter `version` to the version of the archived doc set. For
  example, if the archived docs are for version 0.1:

    {{< tabpane >}}
{{< tab header="Configuration file:" disabled=true />}}
{{< tab header="hugo.toml" lang="toml" >}}
[params]
version = "0.1"
{{< /tab >}}
{{< tab header="hugo.yaml" lang="yaml" >}}
params:
  version: 0.1
{{< /tab >}}
{{< tab header="hugo.json" lang="json" >}}
{
  "params": {
    "version": "0.1"
  }
}
{{< /tab >}}
    {{< /tabpane >}}

1. Make sure that site parameter `url_latest_version` contains the URL of the website that you
  want to point readers to. In most cases, this should be the URL of the latest
  version of your docs:

    {{< tabpane >}}
{{< tab header="Configuration file:" disabled=true />}}
{{< tab header="hugo.toml" lang="toml" >}}
[params]
url_latest_version = "https://your-latest-doc-site.com"
{{< /tab >}}
{{< tab header="hugo.yaml" lang="yaml" >}}
params:
  url_latest_version: https://your-latest-doc-site.com
{{< /tab >}}
{{< tab header="hugo.json" lang="json" >}}
{
  "params": {
    "url_latest_version": "https://your-latest-doc-site.com"
  }
}
{{< /tab >}}
    {{< /tabpane >}}

<!-- prettier-ignore-end -->
<!-- markdownlint-enable no-shortcut-ref-link -->
