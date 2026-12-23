{{/*

Template design:

- This file generates a title followed by zero or more sections.
- The title, and each section, are designed under the assumption that it is the
  last page element, and so does not add extra trailing newlines.
- Each section, other than the first, shall introduce a separator line.

*/ -}}

# {{ .Title | strings.TrimSpace }}
{{ $needSeparator := false -}}

{{ with .Description | strings.TrimSpace }}
> {{ replace . "\n" "\n> " }}
{{ $needSeparator = true -}}
{{ end -}}

{{ with site.Home.OutputFormats.Get "LLMS" }}
{{- if $needSeparator }}
---
{{ end }}
Site [llms.txt]( {{- .RelPermalink -}} )
{{ $needSeparator = true -}}
{{ end -}}

{{ with .RenderShortcodes | strings.TrimSpace }}
{{- if $needSeparator }}
---
{{ end }}
{{ . }}
{{ $needSeparator = true -}}
{{ end -}}

{{/* The pages that the section index lists: _partials/section-index.html */ -}}
{{ $pages := where .Pages "Params.hide_summary" "!=" true -}}
{{ $tocHidden := where (where $pages "Params.toc_hide" true) "Params.hide_summary" "!=" false -}}
{{ with complement $tocHidden $pages }}
{{- if $needSeparator }}
---
{{ end }}
Section pages:

{{ range . -}}
- [ {{- .Title | strings.TrimSpace -}} ]( {{- .RelPermalink -}} )
  {{- with .Description | strings.TrimSpace -}}
    : {{ . -}}
  {{ end }}
{{ end -}}

{{ end -}}
