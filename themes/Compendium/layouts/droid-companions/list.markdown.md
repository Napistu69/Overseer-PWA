{{- /* Markdown mirror of /droid-companions/. Cards stay in data/homepage.toml. */ -}}
# {{ .Title }}

{{ .Description }}

## TekTribe Companion Collection

Setup instructions: [tektribe-public-bots]({{ site.Data.homepage.bot_showcase.repo }}).
{{- range site.Data.homepage.bot_platforms }}
{{- $platform := . }}

## {{ .heading }}
{{- range site.Data.homepage.public_bots }}
{{- $url := index . $platform.id }}
{{- if $url }}
- [{{ .title }}]({{ $url }}) — {{ .scope }}
{{- end }}
{{- end }}
{{- end }}
