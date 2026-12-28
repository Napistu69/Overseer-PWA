// Sovereign WebAuthn Passkey Identity Service — https://id.overseer.ae
// Cloudflare Worker + D1. Zero external dependencies, zero private-key custody.

import {
  buildPublicJwks,
  generateTribeAccountId,
  hmacSha256Hex,
  randomBase64Url,
  signEs256Jwt,
  toBase64Url,
  utf8ToBytes,
} from './crypto.js';
import {
  buildCallbackUrl,
  getAllowedOrigins,
  getIssuer,
  validateAuthorizeParams,
  validateLogoutRedirect,
  validateOAuthPayload,
  verifyPkceS256,
} from './oauth.js';
import { renderAuthPage, renderMePage } from './ui.js';
import { verifyAssertionResponse, verifyRegistrationResponse } from './webauthn.js';

const SESSION_COOKIE = 'overseer_id_session';
const CHALLENGE_TTL_MS = 5 * 60 * 1000;      // 5 minutes
const AUTH_CODE_TTL_MS = 60 * 1000;          // 60 seconds
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
const ID_TOKEN_TTL_SEC = 3600;               // 1 hour

function nowMs(env) {
  return typeof env.NOW === 'number' ? env.NOW : Date.now();
}

function getRpId(env) {
  return env.RP_ID || 'overseer.ae';
}

function getRpName(env) {
  return env.RP_NAME || 'the Tribe · Overseer ID';
}

function securityHeaders(extra = {}) {
  return {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'no-referrer',
    ...extra,
  };
}

function jsonResponse(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: securityHeaders({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...extraHeaders,
    }),
  });
}

function htmlResponse(html, status = 200, extraHeaders = {}) {
  return new Response(html, {
    status,
    headers: securityHeaders({
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      'Content-Security-Policy':
        "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'",
      ...extraHeaders,
    }),
  });
}

function parseCookies(request) {
  const header = request.headers.get('Cookie') || '';
  const out = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) out[k] = v;
  }
  return out;
}

function buildSessionCookie(token, maxAgeSec) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`;
}

function clearSessionCookie() {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;
}

async function hashSessionToken(env, rawToken) {
  const secret = env.SESSION_SECRET || 'dev-session-secret-change-in-production';
  return hmacSha256Hex(secret, rawToken);
}

async function getActiveSession(request, env) {
  const cookies = parseCookies(request);
  const raw = cookies[SESSION_COOKIE];
  if (!raw) return null;
  const tokenHash = await hashSessionToken(env, raw);
  const now = nowMs(env);
  const row = await env.DB.prepare(
    'SELECT token_hash, account_id, credential_id, expires_at FROM sessions WHERE token_hash = ? AND expires_at > ?',
  )
    .bind(tokenHash, now)
    .first();
  return row || null;
}

async function createSession(env, accountId, credentialId) {
  const rawToken = randomBase64Url(32);
  const tokenHash = await hashSessionToken(env, rawToken);
  const now = nowMs(env);
  const expiresAt = now + SESSION_TTL_MS;
  await env.DB.prepare(
    'INSERT INTO sessions (token_hash, account_id, credential_id, expires_at, created_at) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(tokenHash, accountId, credentialId, expiresAt, now)
    .run();
  return { rawToken, cookie: buildSessionCookie(rawToken, Math.floor(SESSION_TTL_MS / 1000)) };
}

async function issueAuthCode(env, { accountId, credentialId, oauth }) {
  const code = randomBase64Url(32);
  const now = nowMs(env);
  const expiresAt = now + AUTH_CODE_TTL_MS;
  await env.DB.prepare(
    `INSERT INTO auth_codes
      (code, account_id, credential_id, client_id, redirect_uri, code_challenge, code_challenge_method, expires_at, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 'S256', ?, ?)`,
  )
    .bind(code, accountId, credentialId, oauth.client_id, oauth.redirect_uri, oauth.code_challenge, expiresAt, now)
    .run();
  return buildCallbackUrl(oauth.redirect_uri, code, oauth.state);
}

async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function sanitizeLabel(val) {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim().slice(0, 64);
  return trimmed || null;
}

async function handleHealth(env) {
  return jsonResponse(
    { ok: true, service: 'overseer-id', issuer: getIssuer(env) },
    200,
    { 'Access-Control-Allow-Origin': '*' },
  );
}

function handleJwks(env) {
  const jwks = buildPublicJwks(env);
  return jsonResponse(jwks, 200, {
    'Cache-Control': 'public, max-age=300',
    'Access-Control-Allow-Origin': '*',
  });
}

function handleOidcConfig(env) {
  const issuer = getIssuer(env);
  return jsonResponse(
    {
      issuer,
      authorization_endpoint: `${issuer}/authorize`,
      token_endpoint: `${issuer}/token`,
      jwks_uri: `${issuer}/.well-known/jwks.json`,
      end_session_endpoint: `${issuer}/logout`,
      response_types_supported: ['code'],
      subject_types_supported: ['public'],
      id_token_signing_alg_values_supported: ['ES256'],
      code_challenge_methods_supported: ['S256'],
      grant_types_supported: ['authorization_code'],
    },
    200,
    {
      'Cache-Control': 'public, max-age=300',
      'Access-Control-Allow-Origin': '*',
    },
  );
}

async function handleAuthorize(request, env, url) {
  const check = validateAuthorizeParams(url.searchParams);
  if (!check.ok) {
    return jsonResponse({ error: check.error, error_description: check.detail }, 400);
  }

  const prompt = url.searchParams.get('prompt');
  if (prompt !== 'login') {
    const session = await getActiveSession(request, env);
    if (session) {
      const redirectUrl = await issueAuthCode(env, {
        accountId: session.account_id,
        credentialId: session.credential_id,
        oauth: check.oauth,
      });
      return new Response(null, {
        status: 302,
        headers: securityHeaders({ Location: redirectUrl, 'Cache-Control': 'no-store' }),
      });
    }
  }

  return htmlResponse(renderAuthPage({ oauth: check.oauth, clientName: check.client.name }), 200);
}

async function handleRegisterOptions(request, env) {
  const body = (await readJsonBody(request)) || {};
  const addToCurrent = Boolean(body.add_to_current_account);
  const now = nowMs(env);
  const challenge = randomBase64Url(32);

  let accountId;
  let displayName;
  let kind;
  let excludeCredentials = [];

  if (addToCurrent) {
    const session = await getActiveSession(request, env);
    if (!session) {
      return jsonResponse({ error: 'unauthorized' }, 401);
    }
    const account = await env.DB.prepare('SELECT id, display_name FROM accounts WHERE id = ?')
      .bind(session.account_id)
      .first();
    if (!account) {
      return jsonResponse({ error: 'account_not_found' }, 404);
    }
    const existing = await env.DB.prepare('SELECT credential_id FROM passkeys WHERE account_id = ?')
      .bind(account.id)
      .all();
    accountId = account.id;
    displayName = account.display_name || 'Tribe Member';
    kind = 'add_passkey';
    excludeCredentials = (existing.results || []).map((r) => ({ type: 'public-key', id: r.credential_id }));
  } else {
    accountId = generateTribeAccountId(now);
    displayName = sanitizeLabel(body.display_name);
    kind = 'register';
  }

  await env.DB.prepare(
    'INSERT INTO challenges (challenge, kind, account_id, display_name, expires_at, created_at) VALUES (?, ?, ?, ?, ?, ?)',
  )
    .bind(challenge, kind, accountId, displayName, now + CHALLENGE_TTL_MS, now)
    .run();

  return jsonResponse({
    challenge,
    rp: { id: getRpId(env), name: getRpName(env) },
    user: {
      id: toBase64Url(utf8ToBytes(accountId)),
      name: displayName || accountId,
      displayName: displayName || 'Tribe Member',
    },
    pubKeyCredParams: [{ type: 'public-key', alg: -7 }],
    authenticatorSelection: {
      residentKey: 'required',
      requireResidentKey: true,
      userVerification: 'required',
    },
    excludeCredentials,
    attestation: 'none',
    timeout: 120000,
  });
}

async function handleRegisterVerify(request, env) {
  const body = await readJsonBody(request);
  if (!body || !body.response || !body.response.clientDataJSON) {
    return jsonResponse({ error: 'invalid_request' }, 400);
  }

  let parsedClientData;
  try {
    const raw = atob(body.response.clientDataJSON.replace(/-/g, '+').replace(/_/g, '/'));
    parsedClientData = JSON.parse(raw);
  } catch {
    return jsonResponse({ error: 'invalid_client_data' }, 400);
  }

  const challengeStr = parsedClientData && parsedClientData.challenge;
  if (typeof challengeStr !== 'string' || !challengeStr) {
    return jsonResponse({ error: 'missing_challenge' }, 400);
  }

  const now = nowMs(env);
  const challengeRow = await env.DB.prepare(
    "SELECT challenge, kind, account_id, display_name, expires_at FROM challenges WHERE challenge = ? AND kind IN ('register', 'add_passkey')",
  )
    .bind(challengeStr)
    .first();

  if (!challengeRow || challengeRow.expires_at <= now) {
    if (challengeRow) {
      await env.DB.prepare('DELETE FROM challenges WHERE challenge = ?').bind(challengeStr).run();
    }
    return jsonResponse({ error: 'invalid_or_expired_challenge' }, 400);
  }

  // Atomically consume the single-use challenge before verification to prevent replay races.
  const delRes = await env.DB.prepare('DELETE FROM challenges WHERE challenge = ?').bind(challengeStr).run();
  if (!delRes.meta || delRes.meta.changes !== 1) {
    return jsonResponse({ error: 'challenge_already_used' }, 400);
  }

  if (challengeRow.kind === 'add_passkey') {
    const session = await getActiveSession(request, env);
    if (!session || session.account_id !== challengeRow.account_id) {
      return jsonResponse({ error: 'unauthorized' }, 401);
    }
  }

  let verified;
  try {
    verified = await verifyRegistrationResponse({
      credential: body,
      expectedChallenge: challengeRow.challenge,
      expectedRpId: getRpId(env),
      allowedOrigins: getAllowedOrigins(env),
    });
  } catch (err) {
    return jsonResponse({ error: 'verification_failed', error_description: err.message }, 400);
  }

  const duplicate = await env.DB.prepare('SELECT credential_id FROM passkeys WHERE credential_id = ?')
    .bind(verified.credentialId)
    .first();
  if (duplicate) {
    return jsonResponse({ error: 'credential_already_registered' }, 409);
  }

  const transports = Array.isArray(body.response.transports)
    ? JSON.stringify(body.response.transports.slice(0, 8))
    : null;
  const label = sanitizeLabel(body.label) || 'Passkey';

  if (challengeRow.kind === 'register') {
    await env.DB.prepare(
      'INSERT INTO accounts (id, display_name, created_at, updated_at) VALUES (?, ?, ?, ?)',
    )
      .bind(challengeRow.account_id, challengeRow.display_name, now, now)
      .run();
  }

  await env.DB.prepare(
    `INSERT INTO passkeys
      (credential_id, account_id, p256_x, p256_y, pubkey_p256, sign_count, transports, label, created_at, last_used_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      verified.credentialId,
      challengeRow.account_id,
      verified.p256X,
      verified.p256Y,
      verified.pubkeyP256,
      verified.signCount,
      transports,
      label,
      now,
      now,
    )
    .run();

  const headers = {};
  if (challengeRow.kind === 'register') {
    const sess = await createSession(env, challengeRow.account_id, verified.credentialId);
    headers['Set-Cookie'] = sess.cookie;
  }

  let redirectUrl = '/me';
  if (body.oauth) {
    const check = validateOAuthPayload(body.oauth);
    if (!check.ok) {
      return jsonResponse({ error: check.error, error_description: check.detail }, 400, headers);
    }
    redirectUrl = await issueAuthCode(env, {
      accountId: challengeRow.account_id,
      credentialId: verified.credentialId,
      oauth: check.oauth,
    });
  }

  return jsonResponse(
    {
      ok: true,
      account_id: challengeRow.account_id,
      credential_id: verified.credentialId,
      pubkey_p256: verified.pubkeyP256,
      p256_x: verified.p256X,
      p256_y: verified.p256Y,
      redirect_url: redirectUrl,
    },
    200,
    headers,
  );
}

async function handleLoginOptions(env) {
  const now = nowMs(env);
  const challenge = randomBase64Url(32);
  await env.DB.prepare(
    "INSERT INTO challenges (challenge, kind, account_id, display_name, expires_at, created_at) VALUES (?, 'login', NULL, NULL, ?, ?)",
  )
    .bind(challenge, now + CHALLENGE_TTL_MS, now)
    .run();

  return jsonResponse({
    challenge,
    rpId: getRpId(env),
    userVerification: 'required',
    timeout: 120000,
  });
}

async function handleLoginVerify(request, env) {
  const body = await readJsonBody(request);
  if (!body || !body.id || !body.response || !body.response.clientDataJSON) {
    return jsonResponse({ error: 'invalid_request' }, 400);
  }

  let parsedClientData;
  try {
    const raw = atob(body.response.clientDataJSON.replace(/-/g, '+').replace(/_/g, '/'));
    parsedClientData = JSON.parse(raw);
  } catch {
    return jsonResponse({ error: 'invalid_client_data' }, 400);
  }

  const challengeStr = parsedClientData && parsedClientData.challenge;
  if (typeof challengeStr !== 'string' || !challengeStr) {
    return jsonResponse({ error: 'missing_challenge' }, 400);
  }

  const now = nowMs(env);
  const challengeRow = await env.DB.prepare(
    "SELECT challenge, expires_at FROM challenges WHERE challenge = ? AND kind = 'login'",
  )
    .bind(challengeStr)
    .first();

  if (!challengeRow || challengeRow.expires_at <= now) {
    if (challengeRow) {
      await env.DB.prepare('DELETE FROM challenges WHERE challenge = ?').bind(challengeStr).run();
    }
    return jsonResponse({ error: 'invalid_or_expired_challenge' }, 400);
  }

  const delRes = await env.DB.prepare('DELETE FROM challenges WHERE challenge = ?').bind(challengeStr).run();
  if (!delRes.meta || delRes.meta.changes !== 1) {
    return jsonResponse({ error: 'challenge_already_used' }, 400);
  }

  const passkey = await env.DB.prepare(
    'SELECT credential_id, account_id, p256_x, p256_y, pubkey_p256, sign_count FROM passkeys WHERE credential_id = ?',
  )
    .bind(body.id)
    .first();
  if (!passkey) {
    return jsonResponse({ error: 'unknown_passkey' }, 401);
  }

  let verified;
  try {
    verified = await verifyAssertionResponse({
      credential: body,
      passkey,
      expectedChallenge: challengeRow.challenge,
      expectedRpId: getRpId(env),
      allowedOrigins: getAllowedOrigins(env),
    });
  } catch (err) {
    return jsonResponse({ error: 'verification_failed', error_description: err.message }, 401);
  }

  await env.DB.prepare('UPDATE passkeys SET sign_count = ?, last_used_at = ? WHERE credential_id = ?')
    .bind(verified.signCount, now, passkey.credential_id)
    .run();

  const sess = await createSession(env, passkey.account_id, passkey.credential_id);
  const headers = { 'Set-Cookie': sess.cookie };

  let redirectUrl = '/me';
  if (body.oauth) {
    const check = validateOAuthPayload(body.oauth);
    if (!check.ok) {
      return jsonResponse({ error: check.error, error_description: check.detail }, 400, headers);
    }
    redirectUrl = await issueAuthCode(env, {
      accountId: passkey.account_id,
      credentialId: passkey.credential_id,
      oauth: check.oauth,
    });
  }

  return jsonResponse(
    {
      ok: true,
      account_id: passkey.account_id,
      credential_id: passkey.credential_id,
      redirect_url: redirectUrl,
    },
    200,
    headers,
  );
}

async function handleToken(request, env) {
  const ct = (request.headers.get('Content-Type') || '').toLowerCase();
  let params;
  if (ct.includes('application/x-www-form-urlencoded')) {
    const text = await request.text();
    const sp = new URLSearchParams(text);
    params = Object.fromEntries(sp.entries());
  } else {
    params = await readJsonBody(request);
  }

  if (!params || typeof params !== 'object') {
    return jsonResponse({ error: 'invalid_request' }, 400);
  }

  const grantType = params.grant_type || 'authorization_code';
  if (grantType !== 'authorization_code') {
    return jsonResponse({ error: 'unsupported_grant_type' }, 400);
  }

  const { code, code_verifier: codeVerifier, redirect_uri: redirectUri, client_id: clientId } = params;
  if (!code || !codeVerifier || !redirectUri) {
    return jsonResponse({ error: 'invalid_request', error_description: 'code, code_verifier, and redirect_uri are required' }, 400);
  }

  const now = nowMs(env);
  const row = await env.DB.prepare(
    'SELECT code, account_id, credential_id, client_id, redirect_uri, code_challenge, expires_at FROM auth_codes WHERE code = ?',
  )
    .bind(code)
    .first();

  if (!row) {
    return jsonResponse({ error: 'invalid_grant' }, 400);
  }

  // Atomically consume the single-use authorization code before any further checks.
  const del = await env.DB.prepare('DELETE FROM auth_codes WHERE code = ?').bind(code).run();
  if (!del.meta || del.meta.changes !== 1) {
    return jsonResponse({ error: 'invalid_grant' }, 400);
  }

  if (row.expires_at <= now) {
    return jsonResponse({ error: 'invalid_grant', error_description: 'Authorization code expired' }, 400);
  }
  if (row.redirect_uri !== redirectUri) {
    return jsonResponse({ error: 'invalid_grant', error_description: 'redirect_uri mismatch' }, 400);
  }
  if (clientId && row.client_id !== clientId) {
    return jsonResponse({ error: 'invalid_client', error_description: 'client_id mismatch' }, 400);
  }

  const pkceOk = await verifyPkceS256(codeVerifier, row.code_challenge);
  if (!pkceOk) {
    return jsonResponse({ error: 'invalid_grant', error_description: 'PKCE verification failed' }, 400);
  }

  const account = await env.DB.prepare('SELECT id, display_name FROM accounts WHERE id = ?')
    .bind(row.account_id)
    .first();
  if (!account) {
    return jsonResponse({ error: 'invalid_grant' }, 400);
  }

  let passkey = await env.DB.prepare(
    'SELECT credential_id, p256_x, p256_y, pubkey_p256 FROM passkeys WHERE credential_id = ? AND account_id = ?',
  )
    .bind(row.credential_id, row.account_id)
    .first();
  if (!passkey) {
    passkey = await env.DB.prepare(
      'SELECT credential_id, p256_x, p256_y, pubkey_p256 FROM passkeys WHERE account_id = ? ORDER BY created_at DESC LIMIT 1',
    )
      .bind(row.account_id)
      .first();
  }
  if (!passkey) {
    return jsonResponse({ error: 'invalid_grant' }, 400);
  }

  const iat = Math.floor(now / 1000);
  const claims = {
    iss: getIssuer(env),
    sub: account.id,
    aud: row.client_id,
    credential_id: passkey.credential_id,
    pubkey_p256: passkey.pubkey_p256,
    p256_x: passkey.p256_x,
    p256_y: passkey.p256_y,
    iat,
    exp: iat + ID_TOKEN_TTL_SEC,
  };
  if (account.display_name) {
    claims.display_name = account.display_name;
  }

  const idToken = await signEs256Jwt(env, claims);
  return jsonResponse({
    id_token: idToken,
    token_type: 'Bearer',
    expires_in: ID_TOKEN_TTL_SEC,
  });
}

async function handleMe(request, env) {
  const wantsJson = (request.headers.get('Accept') || '').includes('application/json');
  const session = await getActiveSession(request, env);
  if (!session) {
    if (wantsJson) return jsonResponse({ error: 'unauthorized' }, 401);
    return htmlResponse(renderAuthPage({ oauth: null, clientName: null }), 200);
  }

  const account = await env.DB.prepare('SELECT id, display_name, created_at FROM accounts WHERE id = ?')
    .bind(session.account_id)
    .first();
  if (!account) {
    if (wantsJson) return jsonResponse({ error: 'unauthorized' }, 401);
    return htmlResponse(renderAuthPage({ oauth: null, clientName: null }), 200, {
      'Set-Cookie': clearSessionCookie(),
    });
  }

  const pkRes = await env.DB.prepare(
    'SELECT credential_id, p256_x, p256_y, pubkey_p256, sign_count, transports, label, created_at, last_used_at FROM passkeys WHERE account_id = ? ORDER BY created_at ASC',
  )
    .bind(account.id)
    .all();
  const passkeys = pkRes.results || [];

  if (wantsJson) {
    return jsonResponse({ account, passkeys });
  }
  return htmlResponse(renderMePage({ account, passkeys }), 200);
}

async function handleDeletePasskey(request, env, credentialId) {
  const session = await getActiveSession(request, env);
  if (!session) {
    return jsonResponse({ error: 'unauthorized' }, 401);
  }

  const existing = await env.DB.prepare(
    'SELECT credential_id FROM passkeys WHERE credential_id = ? AND account_id = ?',
  )
    .bind(credentialId, session.account_id)
    .first();
  if (!existing) {
    return jsonResponse({ error: 'not_found' }, 404);
  }

  const countRow = await env.DB.prepare('SELECT COUNT(*) AS cnt FROM passkeys WHERE account_id = ?')
    .bind(session.account_id)
    .first();
  if (!countRow || Number(countRow.cnt) <= 1) {
    return jsonResponse({ error: 'cannot_delete_last_passkey' }, 400);
  }

  await env.DB.prepare('DELETE FROM passkeys WHERE credential_id = ? AND account_id = ?')
    .bind(credentialId, session.account_id)
    .run();

  return jsonResponse({ ok: true, deleted: credentialId });
}

async function handleLogout(request, env, url) {
  const redirectParam = url.searchParams.get('redirect_uri') || '';
  const check = validateLogoutRedirect(redirectParam, env);
  if (!check.ok) {
    return jsonResponse({ error: check.error }, 400);
  }

  const cookies = parseCookies(request);
  const raw = cookies[SESSION_COOKIE];
  if (raw) {
    const tokenHash = await hashSessionToken(env, raw);
    await env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
  }

  return new Response(null, {
    status: 302,
    headers: securityHeaders({
      Location: check.target,
      'Set-Cookie': clearSessionCookie(),
      'Cache-Control': 'no-store',
    }),
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const { pathname } = url;
    const method = request.method.toUpperCase();

    if (method === 'GET' && pathname === '/') {
      return new Response(null, { status: 302, headers: securityHeaders({ Location: '/me' }) });
    }
    if (method === 'GET' && pathname === '/health') {
      return handleHealth(env);
    }
    if (method === 'GET' && pathname === '/.well-known/jwks.json') {
      return handleJwks(env);
    }
    if (method === 'GET' && pathname === '/.well-known/openid-configuration') {
      return handleOidcConfig(env);
    }
    if (method === 'GET' && pathname === '/authorize') {
      return handleAuthorize(request, env, url);
    }
    if (method === 'POST' && (pathname === '/token' || pathname === '/oauth/token')) {
      return handleToken(request, env);
    }
    if (method === 'POST' && pathname === '/webauthn/register/options') {
      return handleRegisterOptions(request, env);
    }
    if (method === 'POST' && pathname === '/webauthn/register/verify') {
      return handleRegisterVerify(request, env);
    }
    if (method === 'POST' && pathname === '/webauthn/login/options') {
      return handleLoginOptions(env);
    }
    if (method === 'POST' && pathname === '/webauthn/login/verify') {
      return handleLoginVerify(request, env);
    }
    if (method === 'GET' && pathname === '/me') {
      return handleMe(request, env);
    }
    if (method === 'DELETE' && pathname.startsWith('/me/passkeys/')) {
      const credId = decodeURIComponent(pathname.slice('/me/passkeys/'.length));
      if (!credId) return jsonResponse({ error: 'invalid_request' }, 400);
      return handleDeletePasskey(request, env, credId);
    }
    if (method === 'GET' && pathname === '/logout') {
      return handleLogout(request, env, url);
    }

    return jsonResponse({ error: 'not_found' }, 404);
  },
};
