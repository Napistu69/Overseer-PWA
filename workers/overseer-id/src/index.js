// Sovereign WebAuthn Passkey + Email OTP Identity Service — https://id.overseer.ae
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
  OTP_MAX_ATTEMPTS,
  OTP_MAX_PER_EMAIL,
  OTP_MAX_PER_IP,
  OTP_RATE_WINDOW_MS,
  OTP_TTL_MS,
  constantTimeEqual,
  generateSixDigitOtp,
  hashClientIp,
  hashOtpCode,
  isEmailSenderConfigured,
  normalizeEmail,
  normalizeOtpCode,
  sendOtpEmail,
} from './email.js';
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
    .bind(tokenHash, accountId, credentialId || '', expiresAt, now)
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
    .bind(code, accountId, credentialId || '', oauth.client_id, oauth.redirect_uri, oauth.code_challenge, expiresAt, now)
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

async function handleEmailOtpSend(request, env) {
  const body = await readJsonBody(request);
  if (!body || typeof body !== 'object') {
    return jsonResponse({ error: 'invalid_request' }, 400);
  }

  const purpose = body.purpose === 'link' ? 'link' : body.purpose === undefined || body.purpose === 'login' ? 'login' : null;
  if (!purpose) {
    return jsonResponse({ error: 'invalid_purpose' }, 400);
  }

  const email = normalizeEmail(body.email);
  if (!email) {
    return jsonResponse({ error: 'invalid_email' }, 400);
  }

  let accountId = null;
  if (purpose === 'link') {
    const session = await getActiveSession(request, env);
    if (!session) {
      return jsonResponse({ error: 'unauthorized' }, 401);
    }
    const taken = await env.DB.prepare('SELECT id FROM accounts WHERE email = ?')
      .bind(email)
      .first();
    if (taken && taken.id !== session.account_id) {
      return jsonResponse({ error: 'email_already_in_use' }, 409);
    }
    accountId = session.account_id;
  }

  if (!isEmailSenderConfigured(env)) {
    return jsonResponse({ error: 'email_sender_not_configured' }, 503);
  }

  const now = nowMs(env);
  const windowStart = now - OTP_RATE_WINDOW_MS;
  const retryAfterSec = Math.ceil(OTP_RATE_WINDOW_MS / 1000);

  const emailCount = await env.DB.prepare(
    'SELECT COUNT(*) AS cnt FROM email_otps WHERE email = ? AND created_at > ?',
  )
    .bind(email, windowStart)
    .first();
  if (emailCount && Number(emailCount.cnt) >= OTP_MAX_PER_EMAIL) {
    return jsonResponse(
      { error: 'rate_limited', retry_after: retryAfterSec },
      429,
      { 'Retry-After': String(retryAfterSec) },
    );
  }

  const ipHash = await hashClientIp(env, request);
  if (ipHash) {
    const ipCount = await env.DB.prepare(
      'SELECT COUNT(*) AS cnt FROM email_otps WHERE ip_hash = ? AND created_at > ?',
    )
      .bind(ipHash, windowStart)
      .first();
    if (ipCount && Number(ipCount.cnt) >= OTP_MAX_PER_IP) {
      return jsonResponse(
        { error: 'rate_limited', retry_after: retryAfterSec },
        429,
        { 'Retry-After': String(retryAfterSec) },
      );
    }
  }

  const otpId = randomBase64Url(16);
  const code = generateSixDigitOtp();
  const codeHash = await hashOtpCode(env, email, code);
  const expiresAt = now + OTP_TTL_MS;

  await env.DB.prepare(
    `INSERT INTO email_otps
      (id, email, code_hash, purpose, account_id, attempts, ip_hash, created_at, expires_at, consumed_at)
     VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?, NULL)`,
  )
    .bind(otpId, email, codeHash, purpose, accountId, ipHash, now, expiresAt)
    .run();

  try {
    const sendRes = await sendOtpEmail(env, {
      to: email,
      code,
      ttlMinutes: Math.round(OTP_TTL_MS / 60000),
      purpose,
    });
    if (!sendRes.ok) {
      await env.DB.prepare('DELETE FROM email_otps WHERE id = ?').bind(otpId).run();
      return jsonResponse({ error: sendRes.error || 'email_sender_not_configured' }, 503);
    }
  } catch {
    await env.DB.prepare('DELETE FROM email_otps WHERE id = ?').bind(otpId).run();
    return jsonResponse({ error: 'email_send_failed' }, 502);
  }

  return jsonResponse({
    ok: true,
    expires_in: Math.floor(OTP_TTL_MS / 1000),
  });
}

async function handleEmailOtpVerify(request, env) {
  const body = await readJsonBody(request);
  if (!body || typeof body !== 'object') {
    return jsonResponse({ error: 'invalid_request' }, 400);
  }

  const purpose = body.purpose === 'link' ? 'link' : body.purpose === undefined || body.purpose === 'login' ? 'login' : null;
  if (!purpose) {
    return jsonResponse({ error: 'invalid_purpose' }, 400);
  }

  const email = normalizeEmail(body.email);
  if (!email) {
    return jsonResponse({ error: 'invalid_email' }, 400);
  }

  const code = normalizeOtpCode(body.code);
  if (!code) {
    return jsonResponse({ error: 'invalid_code' }, 400);
  }

  let session = null;
  if (purpose === 'link') {
    session = await getActiveSession(request, env);
    if (!session) {
      return jsonResponse({ error: 'unauthorized' }, 401);
    }
  }

  const now = nowMs(env);
  const row = await env.DB.prepare(
    `SELECT id, email, code_hash, purpose, account_id, attempts, expires_at
     FROM email_otps
     WHERE email = ? AND purpose = ? AND consumed_at IS NULL
     ORDER BY created_at DESC LIMIT 1`,
  )
    .bind(email, purpose)
    .first();

  if (!row || row.expires_at <= now) {
    return jsonResponse({ error: 'invalid_or_expired_code' }, 400);
  }

  if (purpose === 'link' && row.account_id !== session.account_id) {
    return jsonResponse({ error: 'unauthorized' }, 401);
  }

  if (Number(row.attempts) >= OTP_MAX_ATTEMPTS) {
    return jsonResponse({ error: 'too_many_attempts' }, 429);
  }

  const expectedHash = await hashOtpCode(env, email, code);
  if (!constantTimeEqual(expectedHash, row.code_hash)) {
    await env.DB.prepare('UPDATE email_otps SET attempts = attempts + 1 WHERE id = ?')
      .bind(row.id)
      .run();
    const nextAttempts = Number(row.attempts) + 1;
    if (nextAttempts >= OTP_MAX_ATTEMPTS) {
      return jsonResponse({ error: 'too_many_attempts' }, 429);
    }
    return jsonResponse(
      { error: 'invalid_code', attempts_remaining: OTP_MAX_ATTEMPTS - nextAttempts },
      400,
    );
  }

  const consumeRes = await env.DB.prepare(
    'UPDATE email_otps SET consumed_at = ? WHERE id = ? AND consumed_at IS NULL AND expires_at > ? AND attempts < ?',
  )
    .bind(now, row.id, now, OTP_MAX_ATTEMPTS)
    .run();
  if (!consumeRes.meta || consumeRes.meta.changes !== 1) {
    return jsonResponse({ error: 'code_already_used' }, 400);
  }

  if (purpose === 'link') {
    const taken = await env.DB.prepare('SELECT id FROM accounts WHERE email = ?')
      .bind(email)
      .first();
    if (taken && taken.id !== session.account_id) {
      return jsonResponse({ error: 'email_already_in_use' }, 409);
    }
    await env.DB.prepare(
      'UPDATE accounts SET email = ?, email_verified_at = ?, updated_at = ? WHERE id = ?',
    )
      .bind(email, now, now, session.account_id)
      .run();
    return jsonResponse({
      ok: true,
      account_id: session.account_id,
      email,
      redirect_url: '/me',
    });
  }

  // purpose === 'login'
  let account = await env.DB.prepare(
    'SELECT id, display_name, email, email_verified_at FROM accounts WHERE email = ?',
  )
    .bind(email)
    .first();

  let accountId;
  if (!account) {
    accountId = generateTribeAccountId(now);
    const displayName = sanitizeLabel(body.display_name);
    await env.DB.prepare(
      'INSERT INTO accounts (id, display_name, email, email_verified_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
      .bind(accountId, displayName, email, now, now, now)
      .run();
  } else {
    accountId = account.id;
    if (!account.email_verified_at) {
      await env.DB.prepare('UPDATE accounts SET email_verified_at = ?, updated_at = ? WHERE id = ?')
        .bind(now, now, accountId)
        .run();
    }
  }

  const sess = await createSession(env, accountId, '');
  const headers = { 'Set-Cookie': sess.cookie };

  let redirectUrl = '/me';
  if (body.oauth) {
    const check = validateOAuthPayload(body.oauth);
    if (!check.ok) {
      return jsonResponse({ error: check.error, error_description: check.detail }, 400, headers);
    }
    redirectUrl = await issueAuthCode(env, {
      accountId,
      credentialId: '',
      oauth: check.oauth,
    });
  }

  return jsonResponse(
    {
      ok: true,
      account_id: accountId,
      email,
      redirect_url: redirectUrl,
    },
    200,
    headers,
  );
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
    const account = await env.DB.prepare('SELECT id, display_name, email FROM accounts WHERE id = ?')
      .bind(session.account_id)
      .first();
    if (!account) {
      return jsonResponse({ error: 'account_not_found' }, 404);
    }
    const existing = await env.DB.prepare('SELECT credential_id FROM passkeys WHERE account_id = ?')
      .bind(account.id)
      .all();
    accountId = account.id;
    displayName = account.display_name || account.email || 'Tribe Member';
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

  const account = await env.DB.prepare('SELECT id, display_name, email, email_verified_at FROM accounts WHERE id = ?')
    .bind(row.account_id)
    .first();
  if (!account) {
    return jsonResponse({ error: 'invalid_grant' }, 400);
  }

  let passkey = null;
  if (row.credential_id) {
    passkey = await env.DB.prepare(
      'SELECT credential_id, p256_x, p256_y, pubkey_p256 FROM passkeys WHERE credential_id = ? AND account_id = ?',
    )
      .bind(row.credential_id, row.account_id)
      .first();
  }
  if (!passkey) {
    passkey = await env.DB.prepare(
      'SELECT credential_id, p256_x, p256_y, pubkey_p256 FROM passkeys WHERE account_id = ? ORDER BY created_at DESC LIMIT 1',
    )
      .bind(row.account_id)
      .first();
  }
  if (!passkey && !account.email) {
    return jsonResponse({ error: 'invalid_grant' }, 400);
  }

  const iat = Math.floor(now / 1000);
  const claims = {
    iss: getIssuer(env),
    sub: account.id,
    aud: row.client_id,
    iat,
    exp: iat + ID_TOKEN_TTL_SEC,
  };
  if (passkey) {
    claims.credential_id = passkey.credential_id;
    claims.pubkey_p256 = passkey.pubkey_p256;
    claims.p256_x = passkey.p256_x;
    claims.p256_y = passkey.p256_y;
  }
  if (account.email) {
    claims.email = account.email;
    claims.email_verified = Boolean(account.email_verified_at);
  }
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

  const account = await env.DB.prepare(
    'SELECT id, display_name, email, email_verified_at, created_at FROM accounts WHERE id = ?',
  )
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

  const [countRow, account] = await Promise.all([
    env.DB.prepare('SELECT COUNT(*) AS cnt FROM passkeys WHERE account_id = ?')
      .bind(session.account_id)
      .first(),
    env.DB.prepare('SELECT email, email_verified_at FROM accounts WHERE id = ?')
      .bind(session.account_id)
      .first(),
  ]);
  const hasVerifiedEmail = Boolean(account && account.email && account.email_verified_at);
  if ((!countRow || Number(countRow.cnt) <= 1) && !hasVerifiedEmail) {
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
    if (method === 'POST' && pathname === '/email/otp/send') {
      return handleEmailOtpSend(request, env);
    }
    if (method === 'POST' && pathname === '/email/otp/verify') {
      return handleEmailOtpVerify(request, env);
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
