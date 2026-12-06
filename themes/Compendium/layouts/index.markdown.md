{{- /* Homepage markdown mirror. Bot sections are read from data/homepage.toml
       so this file stays aligned with layouts/index.html. Section indexes keep
       using _default/list.markdown.md. */ -}}
# {{ .Title }}

{{ .RawContent }}
## Insights from the Archive

Six threads from the archive. The UTC day picks them, so every visitor sees the same set. The `#latest` anchor still opens this section.

## Published Public Bots

Setup instructions: [tektribe-public-bots]({{ site.Data.homepage.bot_showcase.repo }}).
{{- range site.Data.homepage.bot_platforms }}
{{- $platform := . }}

## {{ .heading }}
{{- range site.Data.homepage.public_bots }}
- [{{ .title }}]({{ index . $platform.id }}) — {{ .scope }}
{{- end }}
{{- end }}

## Open Source Tribe Tools

Small programs from the TekTribe, published under open licenses. The source is public. A download is listed when a release exists.
{{- range site.Data.tools.tools }}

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
{{- if .Pages }}

{{ range .Pages }}- [{{ .Title }}]({{ .RelPermalink }})
{{ end }}{{- end }}
