{{- /* Markdown mirror of /sharing-is-caring/. Addresses stay in data/wallets.toml. */ -}}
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

## Shared Value

{{ .Description }} Copy the address for that network.
{{- range site.Data.wallets.wallets }}

### {{ .symbol }}

{{ .network }}

`{{ .address }}`
{{- end }}
