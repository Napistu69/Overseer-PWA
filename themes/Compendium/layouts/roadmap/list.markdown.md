{{- /* Markdown mirror of /roadmap/. Rows stay in data/roadmap.toml; only public = true renders. */ -}}
{{- $d := site.Data.roadmap -}}
{{- $c := partial "roadmap-counts.html" . -}}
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

{{ strings.TrimSpace .Plain }}

{{ $c.strip }}
{{- range $d.tracks }}

## {{ .name }}

{{ .status }}{{ with .summary }} · {{ . }}{{ end }}
{{ range where .milestones "public" true }}
- {{ if .route }}[{{ .title }}]({{ .route | absURL }}){{ else if .url }}[{{ .title }}]({{ .url }}){{ else }}{{ .title }}{{ end }}
{{- if and .version (not .version_prefix) }} {{ .version }}{{ end }}
{{- if .version_prefix }} — {{ .version_prefix }} {{ .version }}{{ with .date }}, {{ (time.AsTime .).Format "Jan 2, 2006" }}{{ end }}
{{- else if .date }} — {{ (time.AsTime .date).Format "Jan 2, 2006" }}
{{- else if eq .state "coming-soon" }} — Coming soon
{{- else if and .url (eq .state "shipped") }} — live at {{ (urls.Parse .url).Host }}
{{- end }}
{{- end }}
{{- end }}
{{- with where $d.next_up "public" true }}

## Next up
{{ range . }}
- {{ .title }}
{{- end }}
{{- end }}
