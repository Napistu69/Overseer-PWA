{{- /* Markdown mirror of /droid-companions/. Cards stay in data/homepage.toml. */ -}}
# {{ .Title }}

{{ .Description }}

## Published Public Bots

Setup instructions: [tektribe-public-bots]({{ site.Data.homepage.bot_showcase.repo }}).
{{- range site.Data.homepage.bot_platforms }}
{{- $platform := . }}

## {{ .heading }}
{{- range site.Data.homepage.public_bots }}
- [{{ .title }}]({{ index . $platform.id }}) — {{ .scope }}
{{- end }}
{{- end }}
