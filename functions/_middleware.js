/**
 * Markdown for Agents — Cloudflare Pages middleware (Option A, Pages-native).
 *
 * Cloudflare's native "Markdown for Agents" zone toggle is Pro+ only and this zone is
 * Free, so negotiation is done here instead. Hugo already emits a `.md` sibling beside
 * every page (`<dir>/index.md`), and Pages already serves those as `text/markdown`.
 * This middleware only has to route:
 *
 *   Accept: text/markdown  ->  <path>index.md
 *   anything else          ->  the HTML page, unchanged (the default for browsers)
 *
 * Safety contract: if the sibling is missing (stub, brand-new route, asset), fall through
 * to the normal response. This middleware can never 404 a page that would otherwise serve.
 */

const WANTS_MARKDOWN = /text\/markdown/i;
const HAS_EXTENSION = /\.[a-z0-9]+$/i;

export async function onRequest(context) {
  const { request, env, next } = context;

  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return next();
  }

  const url = new URL(request.url);
  const accept = request.headers.get('Accept') || '';

  // Page-style paths only. Anything with an extension (assets, /sw.js, /manifest.json,
  // /api/*, and the .md siblings themselves) passes straight through.
  if (WANTS_MARKDOWN.test(accept) && !HAS_EXTENSION.test(url.pathname)) {
    const base = url.pathname.endsWith('/') ? url.pathname : url.pathname + '/';
    const mdRequest = new Request(new URL(base + 'index.md', url).toString(), {
      method: 'GET',
      headers: { Accept: 'text/markdown' },
    });

    let mdResponse = null;
    try {
      // env.ASSETS is the static-asset binding Pages provides alongside functions.
      mdResponse = env.ASSETS ? await env.ASSETS.fetch(mdRequest) : await fetch(mdRequest);
    } catch (err) {
      mdResponse = null;
    }

    if (mdResponse && mdResponse.ok) {
      const body = await mdResponse.text();
      return new Response(request.method === 'HEAD' ? null : body, {
        status: 200,
        headers: {
          'Content-Type': 'text/markdown; charset=utf-8',
          // Without this a cached HTML hit could be handed to an agent that asked for
          // markdown, and the reverse.
          Vary: 'Accept',
          'Cache-Control': 'public, max-age=300',
          // Rough estimate (chars/4) — useful for budgeting, not authoritative.
          'x-markdown-tokens': String(Math.ceil(body.length / 4)),
          // The HTML page is the canonical surface; the .md is a transcript of it.
          'X-Robots-Tag': 'noindex',
        },
      });
    }
  }

  const response = await next();

  // Caches must key HTML on Accept, or the two variants collide.
  const type = response.headers.get('Content-Type') || '';
  if (type.includes('text/html')) {
    const headers = new Headers(response.headers);
    const vary = headers.get('Vary');
    if (!vary) headers.set('Vary', 'Accept');
    else if (!/accept/i.test(vary)) headers.set('Vary', vary + ', Accept');

    return new Response(request.method === 'HEAD' ? null : response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  }

  return response;
}