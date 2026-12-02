/**
 * Tribe Voices intake.
 *
 * POST always stores status=pending and tier=tribe_voices.
 * GET /v1/voices returns approved rows only.
 * Admin routes require Authorization: Bearer <ADMIN_TOKEN>.
 * This worker never writes to GitHub, Hugo, or the Local Oracle.
 */

const ALLOWED_CATEGORIES = new Set(['aphorism', 'string', 'lived_experience']);
const REVIEW_STATUSES = new Set(['approved', 'rejected']);
const RATE_LIMIT = 3;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const MAX_BODY_CHARS = 5000;
const MAX_TITLE_CHARS = 200;
const MAX_HANDLE_CHARS = 80;
const MAX_NOTE_CHARS = 2000;
const MAX_REQUEST_CHARS = 20000;
const PRODUCTION_ORIGIN = 'https://overseer.ae';

export function nowMs(env) {
  return typeof env.NOW === 'number' ? env.NOW : Date.now();
}

export function honeypotTripped(body) {
  if (!body || typeof body !== 'object') return false;
  const value = body.contact_url;
  if (typeof value === 'string') return value.trim() !== '';
  return value != null && value !== '';
}

export function validateSubmission(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'invalid_json' };
  }
  const category = body.category;
  if (!ALLOWED_CATEGORIES.has(category)) {
    return { ok: false, error: 'invalid_category' };
  }
  const title = typeof body.title === 'string' ? body.title.trim() : '';
  if (!title || title.length > MAX_TITLE_CHARS) {
    return { ok: false, error: 'invalid_title' };
  }
  const text = typeof body.body_md === 'string' ? body.body_md.trim() : '';
  if (!text || text.length > MAX_BODY_CHARS) {
    return { ok: false, error: 'invalid_body' };
  }
  let handle = typeof body.author_handle === 'string' ? body.author_handle.trim() : '';
  if (handle.startsWith('@')) handle = handle.slice(1).trim();
  if (handle.length > MAX_HANDLE_CHARS) {
    return { ok: false, error: 'invalid_handle' };
  }
  return {
    ok: true,
    value: {
      category,
      title,
      body_md: text,
      author_handle: handle || null,
    },
  };
}

function allowedOrigin(origin, env) {
  if (!origin) return false;
  if (origin === PRODUCTION_ORIGIN) return true;
  const dev = env && env.DEV_ORIGIN;
  return typeof dev === 'string' && dev.length > 0 && origin === dev;
}

function withCors(request, env, response) {
  const headers = new Headers(response.headers);
  headers.set('Vary', 'Origin');
  headers.set('Content-Type', headers.get('Content-Type') || 'application/json; charset=utf-8');
  const origin = request.headers.get('Origin');
  if (allowedOrigin(origin, env)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    headers.set('Access-Control-Max-Age', '86400');
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

function jsonResponse(status, payload, extra) {
  const headers = new Headers(extra || {});
  headers.set('Content-Type', 'application/json; charset=utf-8');
  headers.set('Cache-Control', 'no-store');
  return new Response(JSON.stringify(payload), { status, headers });
}

async function tokenMatches(provided, expected) {
  if (typeof provided !== 'string' || typeof expected !== 'string' || expected.length === 0) return false;
  const enc = new TextEncoder();
  const digest = async (value) => new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(value)));
  const a = await digest(provided);
  const b = await digest(expected);
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function requireAdmin(request, env) {
  const header = request.headers.get('Authorization') || '';
  const match = /^Bearer\s+(\S+)\s*$/.exec(header);
  if (!match) return false;
  return tokenMatches(match[1], env.ADMIN_TOKEN || '');
}

function clientIp(request) {
  return request.headers.get('CF-Connecting-IP')
    || request.headers.get('X-Forwarded-For')?.split(',')[0].trim()
    || 'unknown';
}

async function bumpRate(env, ip, stamp) {
  const windowStart = Math.floor(stamp / RATE_WINDOW_MS);
  const row = await env.DB.prepare(
    `INSERT INTO submission_rates (ip, window_start, hits)
     VALUES (?, ?, 1)
     ON CONFLICT(ip, window_start) DO UPDATE SET hits = hits + 1
     RETURNING hits`
  ).bind(ip, windowStart).first();
  return row ? Number(row.hits) : RATE_LIMIT + 1;
}

function publicVoice(row) {
  return {
    id: row.id,
    category: row.category,
    author_handle: row.author_handle,
    title: row.title,
    body_md: row.body_md,
    tier: 'tribe_voices',
    created_at: row.created_at,
  };
}

async function postSubmission(request, env) {
  const raw = await request.text();
  if (raw.length > MAX_REQUEST_CHARS) {
    return jsonResponse(413, { ok: false, error: 'payload_too_large' });
  }
  let body;
  try {
    body = JSON.parse(raw);
  } catch (_err) {
    return jsonResponse(400, { ok: false, error: 'invalid_json' });
  }

  const validated = validateSubmission(body);
  if (!validated.ok) {
    return jsonResponse(400, { ok: false, error: validated.error });
  }

  const hits = await bumpRate(env, clientIp(request), nowMs(env));
  if (hits > RATE_LIMIT) {
    return jsonResponse(429, { ok: false, error: 'rate_limited' }, { 'Retry-After': '3600' });
  }

  if (honeypotTripped(body)) {
    return jsonResponse(200, { ok: true, queued: false });
  }

  const createdAt = new Date(nowMs(env)).toISOString();
  const value = validated.value;
  // Status and tier are literals. Client fields of the same name are ignored.
  const row = await env.DB.prepare(
    `INSERT INTO submissions (category, author_handle, title, body_md, status, tier, created_at)
     VALUES (?, ?, ?, ?, 'pending', 'tribe_voices', ?)
     RETURNING id, status, tier, created_at`
  ).bind(value.category, value.author_handle, value.title, value.body_md, createdAt).first();

  return jsonResponse(201, {
    ok: true,
    queued: true,
    id: row.id,
    status: row.status,
    tier: row.tier,
  });
}

async function getVoices(env) {
  const queried = await env.DB.prepare(
    `SELECT id, category, author_handle, title, body_md, tier, created_at
     FROM submissions
     WHERE status = 'approved'
     ORDER BY created_at DESC, id DESC`
  ).bind().all();
  const voices = (queried.results || []).map(publicVoice);
  return jsonResponse(200, { tier: 'tribe_voices', voices });
}

async function getAdmin(request, env) {
  if (!(await requireAdmin(request, env))) {
    return jsonResponse(401, { ok: false, error: 'unauthorized' });
  }
  const url = new URL(request.url);
  const status = url.searchParams.get('status');
  let queried;
  if (status && status !== 'all') {
    if (!['pending', 'approved', 'rejected'].includes(status)) {
      return jsonResponse(400, { ok: false, error: 'invalid_status' });
    }
    queried = await env.DB.prepare(
      `SELECT id, category, author_handle, title, body_md, status, tier, created_at, reviewed_at, reviewer_note
       FROM submissions
       WHERE status = ?
       ORDER BY created_at DESC, id DESC`
    ).bind(status).all();
  } else {
    queried = await env.DB.prepare(
      `SELECT id, category, author_handle, title, body_md, status, tier, created_at, reviewed_at, reviewer_note
       FROM submissions
       ORDER BY created_at DESC, id DESC`
    ).bind().all();
  }
  return jsonResponse(200, { submissions: queried.results || [] });
}

async function patchAdmin(request, env, id) {
  if (!(await requireAdmin(request, env))) {
    return jsonResponse(401, { ok: false, error: 'unauthorized' });
  }
  if (!/^\d+$/.test(id)) {
    return jsonResponse(400, { ok: false, error: 'invalid_id' });
  }
  let body;
  try {
    body = await request.json();
  } catch (_err) {
    return jsonResponse(400, { ok: false, error: 'invalid_json' });
  }
  const status = body && body.status;
  if (!REVIEW_STATUSES.has(status)) {
    return jsonResponse(400, { ok: false, error: 'invalid_status' });
  }
  let note = body.reviewer_note == null ? null : String(body.reviewer_note).trim();
  if (note && note.length > MAX_NOTE_CHARS) {
    return jsonResponse(400, { ok: false, error: 'invalid_note' });
  }
  if (note === '') note = null;
  const reviewedAt = new Date(nowMs(env)).toISOString();
  // tier is not writable here. The CHECK constraint would reject anything else.
  const result = await env.DB.prepare(
    `UPDATE submissions
     SET status = ?, reviewer_note = ?, reviewed_at = ?
     WHERE id = ?`
  ).bind(status, note, reviewedAt, Number(id)).run();
  if (!result.meta || !result.meta.changes) {
    return jsonResponse(404, { ok: false, error: 'not_found' });
  }
  const row = await env.DB.prepare(
    `SELECT id, category, author_handle, title, body_md, status, tier, created_at, reviewed_at, reviewer_note
     FROM submissions WHERE id = ?`
  ).bind(Number(id)).first();
  return jsonResponse(200, { ok: true, submission: row });
}

export default {
  async fetch(request, env) {
    const respond = (response) => withCors(request, env, response);
    const url = new URL(request.url);
    const path = url.pathname.replace(/\/$/, '') || '/';

    if (request.method === 'OPTIONS') {
      if (!allowedOrigin(request.headers.get('Origin'), env)) {
        return respond(new Response(null, { status: 403 }));
      }
      return respond(new Response(null, { status: 204 }));
    }

    try {
      if (request.method === 'POST' && path === '/v1/submissions') {
        return respond(await postSubmission(request, env));
      }
      if (request.method === 'GET' && path === '/v1/voices') {
        return respond(await getVoices(env));
      }
      if (request.method === 'GET' && path === '/v1/admin/submissions') {
        return respond(await getAdmin(request, env));
      }
      const patch = /^\/v1\/admin\/submissions\/(\d+)$/.exec(path);
      if (request.method === 'PATCH' && patch) {
        return respond(await patchAdmin(request, env, patch[1]));
      }
      return respond(jsonResponse(404, { ok: false, error: 'not_found' }));
    } catch (_err) {
      return respond(jsonResponse(500, { ok: false, error: 'internal' }));
    }
  },
};
