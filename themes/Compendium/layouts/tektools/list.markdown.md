{{- /* Markdown mirror of /tektools/. Cards stay in data/tools.toml. */ -}}
# {{ .Title }}

{{ .Description }}
{{- with .Params.version }}

Version {{ . }}
{{- end }}
{{- with .Params.changelog }}

## Changes
{{- range . }}
- {{ . }}
{{- end }}
{{- end }}

Small programs from the Tribe, published under open licenses. The source is public. A download is listed when a release exists.
{{- range $cat := site.Data.tools.categories }}
{{- $items := where site.Data.tools.tools "category" $cat.id }}
{{- if $items }}

## {{ $cat.heading }}
{{- range $items }}

### {{ .name }}

{{ .description }}

{{ .license }} · {{ .platform }}.

[View on GitHub]({{ .repo_url }})
{{- if .download_url }}

[Download {{ .name }} for {{ .platform }}]({{ .download_url }})
{{- end }}
{{- if .release_url }}

[Release notes]({{ .release_url }})
{{- end }}
{{- if .download_note }}

{{ .download_note }}
{{- end }}
{{- end }}
{{- end }}
{{- end }}
