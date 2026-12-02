{{- /* Markdown for Agents — section/home index as markdown. */ -}}
# {{ .Title }}

{{ .RawContent }}
{{- if .Pages }}

{{ range .Pages }}- [{{ .Title }}]({{ .RelPermalink }})
{{ end }}{{- end }}