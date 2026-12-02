# Markdown for Agents — edge negotiation

Serves `Accept: text/markdown` from the `.md` sibling Hugo emits beside every page.

Cloudflare's native "Markdown for Agents" switch is **Pro/Business/Enterprise only**;
this Worker reproduces the behaviour on the **free plan** (100k requests/day).

## What the site already provides

`hugo.toml` declares a `MARKDOWN` output format, so every page is emitted twice:

| Request | Served |
|---|---|
| `/part1/the_continuum/` | `index.html` (default, browsers) |
| `/part1/the_continuum/index.md` | the Markdown transcript |
| `/part1/the_continuum/` + `Accept: text/markdown` | the `.md` via this Worker |

`/llms.txt` (in `static/`) is the discovery file agents read first.

## Deploy (dashboard, no CLI needed)

1. **Workers & Pages → Create → Worker**, name it `markdown-negotiation`.
2. Paste `worker.js` as the Worker's code and deploy.
3. **Settings → Triggers → Add route:** `overseer.ae/*` on zone `overseer.ae`.
   (Worker routes run before the origin, so Cloudflare keeps proxying to Vercel underneath.)

Deploy with Wrangler instead, if preferred:

```bash
npx wrangler deploy edge/markdown-negotiation/worker.js \
  --name markdown-negotiation \
  --route "overseer.ae/*" \
  --zone-id <zone-id>
```

## Verify

```bash
# markdown
curl -s -H "Accept: text/markdown" https://overseer.ae/part1/ | head -5
curl -s -D - -o /dev/null -H "Accept: text/markdown" https://overseer.ae/part1/ | grep -i content-type

# html unchanged for browsers
curl -s -D - -o /dev/null https://overseer.ae/part1/ | grep -i content-type
```

Expected: `text/markdown; charset=utf-8` with `Vary: Accept` for the first,
`text/html; charset=utf-8` for the second.

Then the readiness scan should report
`checks.contentAccessibility.markdownNegotiation.status == "pass"`:

```bash
curl -s -X POST https://isitagentready.com/api/scan \
  -H 'Content-Type: application/json' \
  -d '{"url":"https://overseer.ae"}'
```

## Behaviour notes

- **Falls back, never fails.** If a `.md` sibling is missing (a stub, a brand-new route,
  an asset), the Worker serves the normal HTML response. It cannot turn a working page
  into a 404.
- **Assets pass through untouched.** Any path with a file extension skips negotiation,
  so `/sw.js`, `/manifest.json`, images and the `.md` files themselves are unaffected.
- **`Vary: Accept` on HTML** matters: without it a cached HTML hit could be handed to an
  agent that asked for markdown (and the reverse). This is the bug most "just rewrite the
  URL" implementations miss.
- **`x-markdown-tokens`** is a rough `chars / 4` estimate — useful for budgeting, not
  authoritative.
- **`X-Robots-Tag: noindex`** on the markdown variant: the HTML page is the canonical
  surface, the `.md` is a transcript of it, and we don't want both indexed.
- The service worker does **not** precache `.md` files (its generator only walks
  html/css/js/json/images/fonts), so PWA cache size is unchanged.