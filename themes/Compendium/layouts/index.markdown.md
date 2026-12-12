{{- /* Homepage markdown mirror. The bot, tool, and Shared Value lists live on
       their own pages. Section indexes keep using _default/list.markdown.md
       unless a section provides its own. */ -}}
# {{ .Title }}

{{ .RawContent }}
## Insights from the Archive

Six threads from the archive. The UTC day picks them, so every visitor sees the same set. The `#latest` anchor still opens this section.

## Silicon Companions Collection

Published templates for the public bots. Setup instructions stay with the source.

[Open Silicon Companions](/silicon-companions/)

## TekTools

Small programs from the Tribe, published under open licenses.

[Open TekTools](/tektools/)

## Sharing is Caring

Network addresses for the Tribe's Shared resource wells.

[Open Sharing is Caring](/sharing-is-caring/)
{{- if .Pages }}

{{ range .Pages }}- [{{ .Title }}]({{ .RelPermalink }})
{{ end }}{{- end }}
