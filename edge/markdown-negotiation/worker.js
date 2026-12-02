/**
 * Markdown for Agents — content negotiation at the edge.
 *
 * overseer.ae is served from Vercel. Cloudflare sits in front. Cloudflare's native
 * "Markdown for Agents" toggle is Pro+ only, so this Worker does the same job on the
 * free plan: when a client asks for `Accept: text/markdown`, serve the `.md` sibling
 * that Hugo already emits beside every page (`<dir>/index.md`), instead of the HTML.
 *
 * Built on the llmstxt.org / Cloudflare "Markdown for Agents" contract:
 *   - `Accept: text/markdown`  -> markdown body, `Content-Type: text/markdown`
 *   - anything else            -> unchanged HTML (the default for browsers)
 *   - `Vary: Accept`           -> HTML responses, so caches keep the two variants apart
 *   - `x-markdown-tokens`      -> rough token estimate
 *
 * Safety: if the `.md` sibling is missing (stub page, new route, asset), it falls back
 * to the normal HTML response. This Worker can never 404 a page that would otherwise serve.
 */

const WANTS_MARKDOWN = /text\/markdown/i;
const HAS_EXTENSION = /\.[a-z0-9]+$/i;

export default {
  async fetch(request) {
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return fetch(request);
    }

    const url = new URL(request.url);
    const accept = request.headers.get('Accept') || '';

    // Only page-style paths negotiate. Anything with a file extension (assets,
    // /sw.js, /manifest.json, and the .md siblings themselves) passes straight through.
    if (WANTS_MARKDOWN.test(accept) && !HAS_EXTENSION.test(url.pathname)) {
      const base = url.pathname.endsWith('/') ? url.pathname : url.pathname + '/';
      const mdUrl = new URL(base + 'index.md', url);

      const mdRes = await fetch(mdUrl.toString(), {
        headers: { Accept: 'text/markdown' },
        cf: { cacheTtl: 300, cacheEverything: true },
      });

      if (mdRes.ok) {
        const body = await mdRes.text();
        return new Response(request.method === 'HEAD' ? null : body, {
          status: 200,
          headers: {
            'Content-Type': 'text/markdown; charset=utf-8',
            Vary: 'Accept',
            'Cache-Control': 'public, max-age=300',
            // Rough estimate (chars/4). Adequate for budgeting, not billing.
            'x-markdown-tokens': String(Math.ceil(body.length / 4)),
            // The HTML page is the canonical surface; the .md is a transcript.
            'X-Robots-Tag': 'noindex',
          },
        });
      }
      // No sibling (or origin error) — fall through to the HTML below.
    }

    const res = await fetch(request);

    // Caches must key HTML on Accept, or a browser's cached HTML could be handed to
    // an agent that asked for markdown (and vice versa).
    const type = res.headers.get('Content-Type') || '';
    if (type.includes('text/html')) {
      const out = new Response(request.method === 'HEAD' ? null : res.body, {
        status: res.status,
        statusText: res.statusText,
        headers: new Headers(res.headers),
      });
      const vary = out.headers.get('Vary');
      if (!vary) out.headers.set('Vary', 'Accept');
      else if (!/accept/i.test(vary)) out.headers.set('Vary', vary + ', Accept');
      return out;
    }

    return res;
  },
};