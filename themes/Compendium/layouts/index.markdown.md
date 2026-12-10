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

## Free Open-Source Software & Apps

Small programs from the TekTribe, published under open licenses.

[Open Tribe Tools](/tribe-tools/)

## Sharing is Caring

Network addresses for the TekTribe Shared Value wallets.

[Open Sharing is Caring](/sharing-is-caring/)
{{- if .Pages }}

{{ range .Pages }}- [{{ .Title }}]({{ .RelPermalink }})
{{ end }}{{- end }}
