{{- /* Homepage markdown mirror. Bot sections are read from data/homepage.toml
       so this file stays aligned with layouts/index.html. Section indexes keep
       using _default/list.markdown.md. */ -}}
# {{ .Title }}

{{ .RawContent }}
## Published Public Bots

Setup instructions: [tektribe-public-bots]({{ site.Data.homepage.bot_showcase.repo }}).
{{- range site.Data.homepage.bot_platforms }}
{{- $platform := . }}

## {{ .heading }}
{{- range site.Data.homepage.public_bots }}
- [{{ .title }}]({{ index . $platform.id }}) — {{ .scope }}
{{- end }}
{{- end }}
{{- if .Pages }}

{{ range .Pages }}- [{{ .Title }}]({{ .RelPermalink }})
{{ end }}{{- end }}
