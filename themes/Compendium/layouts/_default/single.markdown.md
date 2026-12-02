{{- /* Markdown for Agents — the page as markdown, emitted beside index.html.
       .RawContent is the authored markdown body with frontmatter stripped, so this
       reproduces the source faithfully instead of dumping rendered HTML. */ -}}
# {{ .Title }}

{{ .RawContent }}