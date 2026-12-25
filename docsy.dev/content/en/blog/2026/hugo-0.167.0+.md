---
title: Hugo 0.167.0-0.173.1 upgrade guide
linkTitle: Hugo 0.167+
date: 2026-12-25
draft: true
description: >-
  Security fixes, no more extended edition, render hooks on by default, and
  deprecated names that now fail the build: find the Hugo changes that apply to
  your site, each with its fix, and new features worth adopting.
author: >-
  [Patrice Chalin](https://github.com/chalin) ([CNCF](https://www.cncf.io/)),
  for the [Docsy Steering Committee](/blog/2022/hello/#introducing-the-psc)
body_class: release-highlights
tags: [hugo, upgrade]
params:
  docsyReleaseVers: 0.19.0
  hugoSupportedVers: 0.173.1
cSpell:ignore: avanzado ayuda chromastyles exif GOAUTH linux withdeploy
---

This post is a companion to the [Docsy 0.19 release post][0.19], whose [upgrade
section][0.19-upgrade] names the supported Hugo version.

## Upgrade summary

- **This guide is for you if** you're:
  - [Upgrading to Docsy 0.19][0.19-upgrade] from Hugo 0.166.x or older
  - Upgrading only Hugo, past 0.166.x
- Review the changes, above all the {{% _param BADGE BREAKING warning %}} ones:
  <a id="breaking-changes"></a>
  - [Security](#security-group):
    - {{% _param BREAKING %}} [Security fixes](#security-fixes): templates lose
      access to Hugo's internal types, and themes can't set `security`
    - {{% _param BREAKING %}} [Security hardening](#security-hardening): linked
      packages, Sass and JavaScript imports, shortcode output, themes
  - [Build](#build-group):
    - {{% _param BREAKING %}}
      [Extended edition and LibSass removed](#extended-edition)
    - {{% _param BREAKING %}}
      [Flags, environment variables, base URL, and segments](#build)
  - {{% _param BREAKING %}} [Deprecations](#deprecations): language keys,
    `.Site.Data`, mount options, and more
  - [Output](#output-group):
    - {{% _param BREAKING %}}
      [Link and image render hooks on by default](#render-hooks)
    - {{% _param BREAKING %}} [URL changes](#urls): section `slug`, `#` in
      paths, aliases
    - {{% _param BREAKING %}} [HTML in menu entries escaped](#menu-icons):
      navbar icons set in front matter
    - {{% _param BREAKING %}} [Template and function changes](#templates)
    - [Syntax highlighting and summaries](#output)
- Optionally skim the {{% _param NEW %}} [New features](#new-features): a faster
  minifier, built-in search, translated section URLs, and more
- Where a step sets a [`security`][hugo-security] list, write the whole list:
  Hugo replaces a configured list rather than merging it with the default.
- {{% _param FAS rocket primary %}} Jump to
  [Upgrade to Hugo {{% param hugoSupportedVers %}}](#upgrade) once you're ready.

## Security {#security-group}

These changes close security gaps and tighten what a build can read and write.
They matter most to a site that builds with themes or modules it doesn't
control, or that renders untrusted Markdown.

### {{% _param BREAKING %}} Security fixes (0.173.0-0.173.1) {#security-fixes}

Hugo [0.173.0][hugo-0.173.0] fixes four security advisories, two of them rated
High. Go straight to [0.173.1][hugo-0.173.1], which completes two of the fixes
and restricts what a theme can configure:

- **Internal types** (High): several template values exposed Hugo's internal
  objects and, through them, the host file system to a third-party theme or
  module. Template execution now refuses field and method access on internal,
  file system, exec, template, and reflection types, in translation strings too.
  Docsy's own templates reach none of them.
- **Git metadata** (High): with `enableGitInfo` on, as docsy-example has it, a
  malicious module or module proxy could write arbitrary files. Docsy, taken as
  a Hugo module, requires no other module.
- **`hugo mod get ./...`** (Medium): the command loaded the configuration of
  each nested directory, which could set `module.auth`, run by Go as `GOAUTH`,
  the module proxy, or the location of Go's module cache.
- **Dangerous URLs** (Medium): where `markup.goldmark.renderer.unsafe` is
  `false`, a `javascript:` URL could be assembled across text and shortcodes.
  The check now covers the whole attribute value.
- **Theme configuration** (no advisory): a theme or module could add a language
  to a site that configures none, and with it a `security` policy of its own.
  Hugo now ignores `security` and `newContentEditor` in the configuration of
  themes and modules, and accepts the two keys only at the root of yours.
  Docsy's theme configuration sets neither key and no language.

#### Actions {#security-fixes-actions}

{{% _param BREAKING %}} **Applies if** a template or translation string of yours
reaches an undocumented field or method of a Hugo object. The build stops with
`access to internal type`.

- Call the documented method instead.

{{% _param BREAKING %}} **Applies if** your site configuration sets `security`
or `newContentEditor` under a language. The build fails and names the key.

- Move the key to the root of your configuration.

{{% _param BREAKING %}} **Applies if** your site takes `security` settings from
a theme or module through `_merge`. Hugo drops them without a warning.

- Set them at the root of your project's configuration.

{{% _param BREAKING %}} **Applies if** your site publishes a language that only
a theme or module defines. By default, Hugo drops it without a warning.

- Define the language in your project's configuration.

**Applies if** you run `hugo mod get ./...` over a tree that holds third-party
themes.

- Upgrade Hugo before you run it again.

### {{% _param BREAKING %}} Security hardening (0.167.0-0.171.2) {#security-hardening}

Hugo [0.167.0][hugo-0.167.0] through [0.171.2][hugo-0.171.2] harden the build
further: they confine what a build reads, vendored modules included, and where
raw HTML is off, they escape more of what it writes. Explicit heading IDs are
escaped in the table of contents, a resource named for a role is published for
that role only, and [0.168.0][hugo-0.168.0] brings Go and minifier fixes for
inline JavaScript. Where raw HTML is off, Hugo [0.170.0][hugo-0.170.0] also
HTML-escapes passthrough content that no render hook handles; a browser decodes
it back, so client-side math renders as before.

Some of these changes can ask something of a site:

- **Linked packages**: Hugo 0.171.2 ignores a `node_modules` mount whose package
  is a link that leaves the project, such as one installed by `npm link` or from
  a package store above the site directory. It counts a Windows directory
  junction as a link. A link whose target stays inside the working directory
  mounts.
- **Sass and JavaScript imports**: since 0.167.0, Hugo resolves an import itself
  and refuses a path outside the ones that `security.node.permissions.allowRead`
  allows. Docsy's own imports stay inside its mounts.
- **Shortcode output**: where `markup.goldmark.renderer.unsafe` is `false`,
  Hugo's default, Hugo [0.171.1][hugo-0.171.1] escapes the output of a shortcode
  called with the `{{</* */>}}` notation inside an HTML tag or a link
  destination, as in `[text]({{</* relref "x" */>}})`, and writes a dangerous
  URL as `#ZgotmplZ`. docsy-example sets `unsafe` to `true`.
- **Themes**: Hugo 0.171.1 skips a theme's symlinked configuration file or
  `resources` entry, and 0.168.0 ignores a theme's `module.replacements`. Docsy
  has none of these.

#### Actions {#security-hardening-actions}

{{% _param BREAKING %}} **Applies if** a package that your site mounts from
`node_modules` is a link that leaves your project. Docsy mounts Bootstrap and
Font Awesome this way, so their Sass imports fail and the Font Awesome webfonts
go missing.

- Install real directories, or mount the link's target by an absolute `source`,
  as the Hugo 0.165+ guide's [mount action](hugo-0.165.0+/#security-actions)
  describes.

{{% _param BREAKING %}} **Applies if** your Sass or JavaScript imports a file
from outside your mounted assets, through `includePaths`, a symlink, or a
`node_modules` directory above your site. Hugo refuses the import.

- Mount the directory, or set `security.node.permissions.allowRead` to the whole
  list with the path added, `['.', 'PATH']`, where _`PATH`_ is the directory to
  allow.

{{% _param BREAKING %}} **Applies if** your site leaves
`markup.goldmark.renderer.unsafe` at `false` and your content calls a shortcode
with the `{{</* */>}}` notation inside an HTML tag or a link destination. Hugo
escapes the shortcode's output there.

- Inspect those attributes in the built HTML, and search it for `#ZgotmplZ`.

{{% _param BREAKING %}} **Applies if** your site builds with a theme that has a
symlinked configuration file or `resources` entry. Hugo skips the link.

- Replace each link with a real file.

{{% _param BREAKING %}} **Applies if** a theme that your site builds with sets
`module.replacements`. Hugo ignores them.

- Move the replacements to your project's configuration.

## Build {#build-group}

These changes affect how you install Hugo, and what its flags, environment
variables, and defaults do.

### {{% _param BREAKING %}} Extended edition and LibSass removed (0.170.0) {#extended-edition}

Hugo [0.170.0][hugo-0.170.0] ends the extended edition: one binary has every
feature of the former extended edition except LibSass. Dart Sass, which Docsy's
styles already compile with, is the default and only Sass transpiler. For what
Docsy itself requires of Hugo, see the [Docsy 0.19 release post][0.19].

Two traces of the edition remain:

- **Release archives**: the `hugo_extended_*` name survives only as an alias,
  for the `linux-amd64` (`.tar.gz` and `.deb`), `Linux-64bit`, `linux-arm64`,
  and `windows-amd64` archives. No macOS archive has one, and the
  `extended_withdeploy` builds are gone.
- **`module.hugoVersion.extended`**: the setting has no effect.

#### Actions {#extended-edition-actions}

{{% _param BREAKING %}} **Applies if** your CI or install script downloads a
`hugo_extended_*` release archive. The download fails where the archive has no
alias.

- Download the standard archive: the same name without `extended_`.

{{% _param BREAKING %}} **Applies if** a template of yours compiles Sass with
`transpiler: libsass`. The `css.Sass` call fails.

- Remove the option. For the compiler that Docsy sites already need, see
  [Install Dart Sass][install-dart-sass].

{{% _param CLEANUP %}} **Applies if** your site configuration sets
`module.hugoVersion.extended`, as Docsy's configuration samples did.

- Remove the setting.

{{% _param CLEANUP %}} **Applies if** your README or contributing guide asks for
Hugo's extended edition, as docsy-example's contribution guidelines did.

- Drop the requirement.

### {{% _param BREAKING %}} Flags, environment variables, base URL, and segments (0.167.0-0.173.1) {#build}

Hugo [0.170.0][hugo-0.170.0] gives a command-line flag
[precedence][hugo-precedence] over the matching `HUGO_*` environment variable,
where the variable won. Hugo [0.167.0][hugo-0.167.0] sets the default `baseURL`
to `https://example.org/`, where it was empty.

Hugo [0.173.1][hugo-0.173.1] applies every filter of a [segment][hugo-segments].
Earlier releases could ignore the filters that follow one with several
conditions or a negated pattern.

#### Actions {#build-actions}

{{% _param BREAKING %}} **Applies if** a build sets a `HUGO_*` variable and
passes the matching flag, as in `HUGO_ENVIRONMENT=qa hugo build -e staging`. The
flag wins.

- Keep the one whose value you want.

{{% _param BREAKING %}} **Applies if** a build runs with no `baseURL`, as a test
fixture or a smoke build might. Its URLs start with `https://example.org/`,
where the empty default gave relative ones.

- Set `baseURL` explicitly.

{{% _param BREAKING %}} **Applies if** a build passes `--renderSegments`, and
the segment lists a filter after one with several conditions or a negated
pattern. The set of pages that it renders can change.

- Check which pages the segment renders.

## {{% _param BREAKING %}} Deprecations

Hugo raises a deprecation's log level with its age, from a notice to a warning
to a build error, on its [deprecation timeline][hugo-deprecation]. Docsy 0.19
uses no deprecated names. Docsy 0.18's templates do, and log a warning on each
build.

### Actions {#deprecations-actions}

{{% _param BREAKING %}} **Applies if** your build uses a deprecated name. Hugo
logs each one as an `ERROR`, which fails the build, or as a `WARN` or an `INFO`.

- List the names with Hugo {{% param hugoSupportedVers %}}, run the way your
  site runs it:

  ```sh
  hugo --logLevel info 2>&1 | grep deprecated | sort -u
  ```

- Apply the replacements that Hugo suggests, as necessary.

The following table is a convenient summary, with a note where Hugo's message
leaves something out. Hugo's messages are authoritative. A name marked ⚠️ fails
the build, and a name marked ℹ️ still works but is deprecated, each from the
Hugo release given.

| If your site uses                                                                                  | Effect | From Hugo               | Replace with                                                                                                                                                  |
| -------------------------------------------------------------------------------------------------- | :----: | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `languageCode`                                                                                     |   ⚠️   | [0.173.0][hugo-0.173.0] | `locale`                                                                                                                                                      |
| `languageName`, `languageDirection`                                                                |   ⚠️   | 0.173.0                 | `label`, `direction`                                                                                                                                          |
| `.Site.LanguageCode` and the other language methods                                                |   ⚠️   | 0.173.0                 | The [methods that the Hugo 0.158+ guide lists](hugo-0.158.0+/#language-api-actions)                                                                           |
| `.Site.Data`                                                                                       |   ⚠️   | [0.171.0][hugo-0.171.0] | `hugo.Data`                                                                                                                                                   |
| `.Site.Sites`, `.Page.Sites`                                                                       |   ⚠️   | 0.171.0                 | `hugo.Sites`                                                                                                                                                  |
| `.Site.Languages`                                                                                  |   ⚠️   | 0.171.0                 | `hugo.Sites` for every language; for a page's translations, `.Rotate "language"`, as in [Hugo's note][hugo-0.156-note], with `.Label` for its `.LanguageName` |
| `.Site.AllPages`                                                                                   |   ⚠️   | 0.171.0                 | The `.Pages` of each site in `hugo.Sites`, as in [Hugo's note][hugo-0.156-note]                                                                               |
| `.Site.BuildDrafts`                                                                                |   ⚠️   | 0.171.0                 | `.Draft`, for one page; Hugo has no replacement for the whole build                                                                                           |
| `cascade._target`                                                                                  |   ⚠️   | 0.171.0                 | `cascade.target`                                                                                                                                              |
| An image's `.Exif`                                                                                 |   ⚠️   | [0.170.0][hugo-0.170.0] | [`.Meta`][hugo-image-meta]                                                                                                                                    |
| A mount's `includeFiles`, `excludeFiles`                                                           |   ⚠️   | [0.168.0][hugo-0.168.0] | [`files`][hugo-mount-files]                                                                                                                                   |
| A mount's `lang`                                                                                   |   ⚠️   | 0.168.0                 | [`sites.matrix`][hugo-mount-sites]                                                                                                                            |
| A segment's `lang`                                                                                 |   ⚠️   | 0.168.0                 | [`sites`][hugo-segments]                                                                                                                                      |
| `imaging.exif`                                                                                     |   ℹ️   | 0.173.0                 | [`imaging.meta`][hugo-imaging-meta], whose keys differ: Hugo ignores the old ones there                                                                       |
| `translationKey`                                                                                   |   ℹ️   | 0.173.0                 | [One logical path][hugo-translations] for a page's translations, with `slug` to translate the URL                                                             |
| `.TranslationKey`                                                                                  |   ℹ️   | 0.173.0                 | `.Path`                                                                                                                                                       |
| `disableDefaultLanguageRedirect`                                                                   |   ℹ️   | [0.172.0][hugo-0.172.0] | `disableDefaultSiteRedirect`                                                                                                                                  |
| `hugo.IsExtended`                                                                                  |   ℹ️   | 0.171.0                 | Nothing: it's always `true`                                                                                                                                   |
| `.Params.title`, or another reserved field read through `.Params`, `.Param`, `ByParam`, or `where` |   ℹ️   | [0.169.0][hugo-0.169.0] | The [page method][hugo-fm-fields], such as `.Title`; for `summary`, `.RawSummary`                                                                             |
| `{{%/* param description */%}}`, or another reserved field                                         |   ℹ️   | 0.169.0                 | A shortcode of your own that calls the page method, as in `{{ .Page.Description }}`[^_param]                                                                  |
| `cleanDestinationDir`, at the root of your configuration                                           |   ℹ️   | [0.167.0][hugo-0.167.0] | `build.cleanDestinationDir.enable`                                                                                                                            |
| `resources.PostProcess`                                                                            |   ℹ️   | [0.164.0][hugo-0.164.0] | [`templates.Defer`][hugo-defer]                                                                                                                               |

[^_param]:
    For `description`, Docsy 0.19 also has an experimental shortcode:
    `{{%/* _param description */%}}`.

## Output {#output-group}

These changes can alter the pages and URLs that your site publishes, often
without an error or a warning.

### {{% _param BREAKING %}} Link and image render hooks on by default (0.171.0) {#render-hooks}

Hugo [0.171.0][hugo-0.171.0] turns on its embedded link and image render hooks,
each wherever your project has no hook of that kind. They were on only for
multilingual single-host projects that leave `duplicateResourceFiles` off. The
hooks resolve a Markdown destination to a page or resource of your site, so on a
site new to them, `href` and `src` values change:

- A link to a page takes that page's permalink.
- A relative link resolves from the page's file, not from its URL: on the page
  `/docs/folder/page/`, `[up](../)` leads to `/docs/`, where the browser read it
  as `/docs/folder/`.
- A same-page fragment, such as `#options`, gains its page's path. In a
  section's print view, it leads back to that page.
- An image `src` that points to a page resource becomes root-relative.

A link checker doesn't catch a relative link that now leads to another page that
exists.

Docsy takes Hugo's default: the theme has no link or image hook and sets no
`useEmbedded` value. For how Hugo resolves links, see [Links][ug-links] in the
user guide.

#### Actions {#render-hooks-actions}

{{% _param BREAKING %}} **Applies if** your project lacks a link or an image
render hook for some or all of its pages, and your site configuration has no
`languages` key, gives each language its own `baseURL`, or sets
`duplicateResourceFiles` to `true`. Destinations change without a warning.

- Build your site twice, with and without [`useEmbedded`][hugo-use-embedded] set
  to `never` under both `markup.goldmark.renderHooks.link` and
  `markup.goldmark.renderHooks.image`, except where you already set a value
  other than `auto`, and compare the `href` and `src` values of the two outputs.
- Rewrite each link that moved to the wrong page as a path relative to the
  page's file.
- Or keep plain rendering, by keeping those settings.

{{% _param CLEANUP %}} **Applies if** your project uses a link or an image
render hook of its own. Yours still takes precedence over Hugo's.

- Compare your hook to Hugo's [link hook
  (v{{% param hugoSupportedVers %}})][hugo-link-hook] or [image hook
  (v{{% param hugoSupportedVers %}})][hugo-image-hook]. Drop yours if Hugo's is
  suitable, or port the parts you need.

### {{% _param BREAKING %}} URL changes (0.167.0-0.172.4) {#urls}

Three changes move published URLs or the redirects to them, and a fourth reports
an alias that collides with a page:

- **Section `slug`**: Hugo [0.167.0][hugo-0.167.0] honors `slug` on section,
  taxonomy, and term pages, where it was ignored, and their descendants inherit
  it. `content/help/_index.es.md` with `slug: ayuda` gives `/es/ayuda/` and
  `/es/ayuda/avanzado/`.
- **`#` in paths**: Hugo [0.171.0][hugo-0.171.0] drops a `#` from the published
  path; earlier releases kept it and wrote `%23` in links. Two paths that differ
  only by the `#`, such as the tags `C` and `C#`, now collide: one page
  overwrites the other, and only `--printPathWarnings` reports it.
- **Aliases under a path**: since Hugo [0.172.4][hugo-0.172.4], `.Aliases`
  includes the `baseURL` path, as `RelPermalink` does.
- **Alias collisions**: under `--printPathWarnings`, Hugo 0.171.0 warns of an
  alias that equals another page's URL, where it wrote the redirect and the page
  to one path without a word.

#### Actions {#urls-actions}

{{% _param BREAKING %}} **Applies if** an `_index.md` sets `slug`. The URLs of
that page and its descendants move without a redirect.

- Remove the `slug`, or keep it and give each moved page an alias for its old
  URL.

{{% _param BREAKING %}} **Applies if** a file or folder name, a slug, a taxonomy
term, or a title that your `permalinks` use holds a `#`, as in `C#`. The URL of
that page changes.

- Update the links to it.
- Rename one of two names that differ only by the `#`, and check the build with
  `--printPathWarnings`.

{{% _param BREAKING %}} **Applies if** your site is served under a path, as with
a `baseURL` of `https://example.com/docs/`, and a template builds redirect rules
from `.Aliases`, as docsy-example's `home.redirects` does. Each alias now
carries the path.

- Remove any workaround that added the path, and check the generated rules.

{{% _param CLEANUP %}} **Applies if** your build passes `--printPathWarnings`
and an alias equals another page's URL. The warning fails the update guide's
[no-warnings check][check].

- Fix the alias.

### {{% _param BREAKING %}} HTML in menu entries escaped (0.169.0) {#menu-icons}

Hugo [0.169.0][hugo-0.169.0] escapes the `pre` and `post` values of a menu entry
that a page's front matter defines: front matter is content, which Hugo doesn't
trust with raw HTML by default. Entries defined in the site configuration render
as before. Docsy's navbar renders both values, and the user guide showed the
front-matter form for navbar icons through Docsy 0.18.

#### Actions {#menu-icons-actions}

{{% _param BREAKING %}} **Applies if** a page's front matter gives a menu entry
markup in `pre` or `post`, such as the icon `<i class='fa-solid fa-book'></i>`.
The navbar shows the markup as text, and the build logs
`warning-menu-pre-post-html-escaped`.

- Define the entry in your site configuration instead, as [Adding icons to the
  navbar][ug-navbar-icons] describes.
- Or set `security.allowContent` to the whole list without its `text/html`
  denial, which also admits HTML content files.

### {{% _param BREAKING %}} Template and function changes (0.167.0-0.173.0) {#templates}

Docsy's own templates need none of the actions. These changes reach a project's
own templates, overrides of Docsy's included:

- **Template lookup**: since Hugo [0.171.0][hugo-0.171.0], a template with no
  output format in its name, such as `list.xml`, serves every format with that
  suffix, where it served the first one only. Formats that share a media type
  too, as Docsy's HTML and print do, see no change. Hugo also looks up the
  sitemap, the sitemap index, and `robots.txt` by output format, so a catch-all
  `all.txt` or `all.xml` no longer renders them.
- **`errorf` and `erroridf`**: since Hugo [0.173.0][hugo-0.173.0], the first
  call ends its template and the templates calling it, where they ran on and the
  build failed at its end. An `erroridf` whose ID is in `ignoreLogs` still
  continues.
- **Times**: since Hugo [0.170.0][hugo-0.170.0], times keep their named zone and
  compare by instant.
- **`emojify` and `plainify`**: since Hugo [0.169.0][hugo-0.169.0], both return
  a plain string unless given `template.HTML`.
- **Numeric comparisons**: since Hugo [0.167.0][hugo-0.167.0], `eq`, `in`,
  `where`, `sort`, and the set functions compare numbers exactly, so `eq 1 1.0`
  is `true` and a negative `int` sorts before a `uint`.
- **`append`**: since 0.167.0, appending an empty slice returns the destination
  unchanged, where it widened the destination's type.
- **Table render hook**: since 0.167.0, a project's `render-table.html` also
  renders the tables of output formats other than HTML, where Hugo's embedded
  hook did.

#### Actions {#templates-actions}

{{% _param BREAKING %}} **Applies if** two of your output formats share a suffix
but not a media type, as RSS and a custom Atom format do, or a catch-all
`all.txt` or `all.xml` template stood in for `robots.txt` or the sitemap.

- Name the output format in the template's file name, as Docsy's `all.llms.txt`
  does.

{{% _param BREAKING %}} **Applies if** a template of yours reports several
problems in one build with `errorf` or `erroridf`. Each page reports its first
problem only.

- To report several problems in one build, call `warnf`, as Hugo suggests.
  Unlike `errorf`, it doesn't fail the build.

{{% _param BREAKING %}} **Applies if** a template of yours compares times with
`eq`, `ne`, `in`, `uniq`, or `intersect`, or prints the zone of a parsed time.
Results can change.

- Review those templates for changed results.

{{% _param BREAKING %}} **Applies if** a template of yours relies on `emojify`
or `plainify` returning HTML. Their output is escaped.

- Pipe output that you trust through `safeHTML`.

{{% _param BREAKING %}} **Applies if** a template of yours compares numbers of
different types. Truth values and sort order can change.

- Review those comparisons for changed results.

{{% _param BREAKING %}} **Applies if** a template of yours coerces a slice with
`append slice`, so that an accumulator flattens it. The result nests.

- Drop the coercion where the accumulator holds one element type. For a mixed
  accumulator, `range` over the source and append each item.

{{% _param BREAKING %}} **Applies if** your project has a table render hook,
`render-table.html`, and publishes content in an output format other than HTML.
The hook now renders the tables there.

- Check the tables in those files.

### Syntax highlighting and summaries (0.167.0, 0.173.0) {#output}

Expect differences in built output, and in any committed copy or test golden of
it, such as:

- **Syntax highlighting**: Hugo [0.173.0][hugo-0.173.0] moves to Chroma 3. The
  token classes of some existing languages shift, so a few tokens change color,
  and Astro, MDX, Pkl, and TypeSpec gain lexers. The styles that Docsy provides
  come regenerated with the theme.
- **Summaries**: since Hugo [0.167.0][hugo-0.167.0], an automatic summary runs
  past `summaryLength` to close an open list, blockquote, or other container. On
  a Docsy site, this reaches the meta description of a page that sets no
  `description`, and the item descriptions of RSS feeds.
- **Images**: since Hugo 0.167.0, an image cropped or filled with the `smart`
  anchor, the default of Docsy's cover block, has a new file name.

#### Actions {#output-actions}

{{% _param CLEANUP %}} **Applies if** your project commits a stylesheet
generated by `hugo gen chromastyles`.

- Regenerate it with Hugo {{% param hugoSupportedVers %}} and review the diff.

## {{% _param NEW %}} New features

These features are opt-in: your site builds without them. All of them are in
Hugo {{% param hugoSupportedVers %}}.

- **A faster minifier** ([0.173.0][hugo-0.173.0])
  - To use it, set [`minify.minifier`][hugo-minify] to `myminify`.
  - Why adopt it: `--minify` costs a large site less time. On Hugo's own
    documentation site, that cost drops from about 140 ms to 8 ms, and the
    compressed output is 1.5% larger. Tags and attribute quotes also stay as
    written.
  - A small site gains little: docsy.dev saves about 20 ms a build, and its
    compressed HTML grows by 3%.
- **Built-in search** ([0.172.0][hugo-0.172.0], experimental)
  - To use it, set [`search.enable`][hugo-search]. Hugo then builds a search
    index with your site and provides a [JavaScript client][hugo-search-client]
    to query it.
  - Why adopt it: search needs no external service and no extra build tool, and
    a visitor downloads only the parts of the index that a query needs.
  - Docsy's [search box][ug-search] doesn't use this index, so you bring your
    own search UI.
- **Translated section URLs** ([0.167.0][hugo-0.167.0])
  - To use them, set `slug` in a section's `_index.md`.
  - Why adopt them: one setting per language translates the URLs of a whole
    section, since its descendants inherit the slug. Existing URLs move, as
    [URL changes](#urls) explains.
- **Cascades that survive a move** ([0.173.0][hugo-0.173.0])
  - To use them, start the target `path` of a front-matter
    [cascade][hugo-cascade] with a name rather than a `/`, as in `guides/**`.
    Hugo resolves it from the page that defines the cascade.
  - Why adopt them: you can rename or move the section without touching the
    cascade.
- **Relative partial references** ([0.167.0][hugo-0.167.0])
  - To use them, call a partial from another one by a [path][hugo-partial] that
    starts with `./` or `../`, as in `{{ partial "./item.html" . }}`.
  - Why adopt them: a folder of partials of your own moves as a unit, its calls
    unchanged.
- **Credits in processed images** ([0.171.0][hugo-0.171.0])
  - To use them, pass an image through the [`images.Meta`][hugo-images-meta]
    filter in a template of yours.
  - Why adopt them: Hugo doesn't copy metadata to the images that it resizes or
    converts. The filter writes the copyright, the creator, and more into them.

## {{% _param FAS rocket primary %}} Upgrade to Hugo {{% param hugoSupportedVers %}} {#upgrade}

[Upgrade Hugo][update-hugo] to
[{{% param hugoSupportedVers %}}][hugo-supported-version], addressing the
actions that apply to your site as you do. Beyond its fixes, the upgrade brings:

- Shorter builds on large sites. Hugo [0.166.0][hugo-0.166.0] through
  [0.170.0][hugo-0.170.0] read a partial's template file again at each `return`,
  a cost that grows with page count and that reaches every Docsy site, since the
  theme's partials use `return`.
- Project strings that reliably override the theme's. A module's translations
  could win over a project's `i18n/` files once the module graph held more than
  12 translation files, and Docsy has 31.

Upgrading only Hugo, and can't reach {{% param hugoSupportedVers %}} yet? Stop
no earlier than [0.172.4][hugo-0.172.4]. It lacks the
[security fixes](#security-fixes), and the releases before it carry defects that
later ones repair, such as the link render hook of 0.171.0 through 0.171.2,
which writes a `tel:` or `sms:` link as `#ZgotmplZ`.

### {{% _param FAS square-check primary %}} Sanity checks

Confirm that you've addressed [every action][] that applies to your site. Then:

- Upgrading as part of [Docsy 0.19][0.19]? Continue with its [upgrade
  section][0.19-upgrade].
- Otherwise, finish with the [generic site checks][check].

<!-- prettier-ignore-start -->
[0.19]: <{{% param docsyReleaseVers %}}/>
[0.19-upgrade]: <{{% param docsyReleaseVers %}}/#upgrade>
[check]: /docs/update/#check
[every action]: #upgrade-summary
[hugo-0.156-note]: https://discourse.gohugo.io/t/deprecations-in-v0-156-0/56732
[hugo-0.164.0]: https://github.com/gohugoio/hugo/releases/tag/v0.164.0
[hugo-0.166.0]: https://github.com/gohugoio/hugo/releases/tag/v0.166.0
[hugo-0.167.0]: https://github.com/gohugoio/hugo/releases/tag/v0.167.0
[hugo-0.168.0]: https://github.com/gohugoio/hugo/releases/tag/v0.168.0
[hugo-0.169.0]: https://github.com/gohugoio/hugo/releases/tag/v0.169.0
[hugo-0.170.0]: https://github.com/gohugoio/hugo/releases/tag/v0.170.0
[hugo-0.171.0]: https://github.com/gohugoio/hugo/releases/tag/v0.171.0
[hugo-0.171.1]: https://github.com/gohugoio/hugo/releases/tag/v0.171.1
[hugo-0.171.2]: https://github.com/gohugoio/hugo/releases/tag/v0.171.2
[hugo-0.172.0]: https://github.com/gohugoio/hugo/releases/tag/v0.172.0
[hugo-0.172.4]: https://github.com/gohugoio/hugo/releases/tag/v0.172.4
[hugo-0.173.0]: https://github.com/gohugoio/hugo/releases/tag/v0.173.0
[hugo-0.173.1]: https://github.com/gohugoio/hugo/releases/tag/v0.173.1
[hugo-cascade]: https://gohugo.io/configuration/cascade/#target
[hugo-defer]: https://gohugo.io/functions/templates/defer/
[hugo-deprecation]: https://gohugo.io/troubleshooting/deprecation/
[hugo-fm-fields]: https://gohugo.io/content-management/front-matter/#fields
[hugo-image-hook]: <https://github.com/gohugoio/hugo/blob/v{{% param hugoSupportedVers %}}/tpl/tplimpl/embedded/templates/_markup/render-image.html>
[hugo-image-meta]: https://gohugo.io/methods/resource/meta/
[hugo-images-meta]: https://gohugo.io/functions/images/meta/
[hugo-imaging-meta]: https://gohugo.io/configuration/imaging/#meta
[hugo-link-hook]: <https://github.com/gohugoio/hugo/blob/v{{% param hugoSupportedVers %}}/tpl/tplimpl/embedded/templates/_markup/render-link.html>
[hugo-minify]: https://gohugo.io/configuration/minify/#minifier
[hugo-mount-files]: https://gohugo.io/configuration/module/#files
[hugo-mount-sites]: https://gohugo.io/configuration/module/#sites
[hugo-partial]: https://gohugo.io/functions/partials/include/
[hugo-precedence]: https://gohugo.io/configuration/introduction/#order-of-precedence
[hugo-search]: https://gohugo.io/configuration/search/
[hugo-search-client]: https://gohugo.io/methods/site/searchclient/
[hugo-security]: https://gohugo.io/configuration/security/
[hugo-segments]: https://gohugo.io/configuration/segments/
[hugo-supported-version]: <https://github.com/gohugoio/hugo/releases/tag/v{{% param hugoSupportedVers %}}>
[hugo-translations]: https://gohugo.io/content-management/content-dimensions/#translations
[hugo-use-embedded]: https://gohugo.io/configuration/markup/#renderhookslinkuseembedded
[install-dart-sass]: /docs/get-started/docsy-as-module/installation-prerequisites/#install-dart-sass
[ug-links]: /docs/content/adding-content/#links
[ug-navbar-icons]: /docs/content/navigation/#adding-icons-to-the-navbar
[ug-search]: /docs/content/search/
[update-hugo]: /docs/update/#update-hugo
<!-- prettier-ignore-end -->
