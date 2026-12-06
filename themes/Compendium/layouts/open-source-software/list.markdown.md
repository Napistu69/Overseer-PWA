{{- /* Markdown mirror of /open-source-software/. Cards stay in data/tools.toml. */ -}}
# {{ .Title }}

{{ .Description }}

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
