{{- /* Markdown mirror of /sharing-is-caring/. Addresses stay in data/wallets.toml. */ -}}
# {{ .Title }}

{{ .Description }}

## Shared Value

Network addresses for the TekTribe Shared Value wallets. Copy the address for that network.
{{- range site.Data.wallets.wallets }}

### {{ .symbol }}

{{ .network }}

`{{ .address }}`
{{- end }}
