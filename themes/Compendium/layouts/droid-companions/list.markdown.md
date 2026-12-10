{{- /* Markdown mirror of /droid-companions/. Cards stay in data/homepage.toml. */ -}}
# {{ .Title }}

{{ .Description }}

Setup instructions: [tektribe-public-bots]({{ site.Data.homepage.bot_showcase.repo }}).
{{- range site.Data.homepage.bot_platforms }}
{{- $platform := . }}

## {{ .heading }}
{{- range site.Data.homepage.public_bots }}
{{- $url := index . $platform.id }}
{{- $hasLink := or .grok .hermes .deepseek }}
{{- if or $url (and (not $hasLink) (eq $platform.id "grok")) }}
- {{ if $url }}[{{ .title }}]({{ $url }}) — {{ else }}{{ .title }} — {{ end }}{{ .scope }}
{{- end }}
{{- end }}
{{- end }}
