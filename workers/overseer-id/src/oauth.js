// OAuth 2.0 Authorization Code + PKCE (S256) client registry and strict redirect validation.

import { sha256, toBase64Url, constantTimeEqual } from './crypto.js';

export const OAUTH_CLIENTS = Object.freeze({
  'tektribe-trainer': {
    name: 'TekTribe Trainer',
    redirectUris: [
      'https://www.napisnest.com/callback',
      'https://napisnest.com/callback',
      'http://localhost:5173/callback',
      'http://localhost:4173/callback',
    ],
    logoutOrigins: [
      'https://www.napisnest.com',
      'https://napisnest.com',
      'http://localhost:5173',
      'http://localhost:4173',
    ],
  },
  'overseer-ae': {
    name: 'overseer.ae',
    redirectUris: [
      'https://overseer.ae/callback',
    ],
    logoutOrigins: [
      'https://overseer.ae',
    ],
  },
});

function stripTrailingSlashes(str) {
  let end = str.length;
  while (end > 0 && str.charCodeAt(end - 1) === 47) end--;
  return str.slice(0, end);
}

export function getIssuer(env) {
  return stripTrailingSlashes(env.ISSUER || 'https://id.overseer.ae');
}

export function getAllowedOrigins(env) {
  const origins = [getIssuer(env)];
  if (env.DEV_ORIGIN && env.DEV_ORIGIN.trim()) {
    origins.push(stripTrailingSlashes(env.DEV_ORIGIN.trim()));
  }
  return origins;
}

export function validateAuthorizeParams(params) {
  const responseType = params.get('response_type');
  const clientId = params.get('client_id');
  const redirectUri = params.get('redirect_uri');
  const codeChallenge = params.get('code_challenge');
  const codeChallengeMethod = params.get('code_challenge_method');
  const state = params.get('state') || '';

  if (responseType !== 'code') {
    return { ok: false, error: 'unsupported_response_type', detail: 'response_type must be code' };
  }
  const client = clientId && Object.prototype.hasOwnProperty.call(OAUTH_CLIENTS, clientId)
    ? OAUTH_CLIENTS[clientId]
    : null;
  if (!client) {
    return { ok: false, error: 'invalid_client', detail: 'Unknown client_id' };
  }
  if (!redirectUri || !client.redirectUris.includes(redirectUri)) {
    return { ok: false, error: 'invalid_redirect_uri', detail: 'redirect_uri is not allowed for this client_id' };
  }
  if (codeChallengeMethod !== 'S256') {
    return { ok: false, error: 'invalid_request', detail: 'code_challenge_method must be S256' };
  }
  if (!codeChallenge || codeChallenge.length < 43 || codeChallenge.length > 128 || !/^[A-Za-z0-9_-]+$/.test(codeChallenge)) {
    return { ok: false, error: 'invalid_request', detail: 'Invalid S256 code_challenge' };
  }
  if (state.length > 512) {
    return { ok: false, error: 'invalid_request', detail: 'state is too long' };
  }

  return {
    ok: true,
    client,
    oauth: {
      client_id: clientId,
      redirect_uri: redirectUri,
      code_challenge: codeChallenge,
      code_challenge_method: 'S256',
      state,
    },
  };
}

export function validateOAuthPayload(obj) {
  if (!obj || typeof obj !== 'object') return { ok: false, error: 'invalid_oauth' };
  const params = new URLSearchParams();
  params.set('response_type', 'code');
  if (obj.client_id) params.set('client_id', String(obj.client_id));
  if (obj.redirect_uri) params.set('redirect_uri', String(obj.redirect_uri));
  if (obj.code_challenge) params.set('code_challenge', String(obj.code_challenge));
  if (obj.code_challenge_method) params.set('code_challenge_method', String(obj.code_challenge_method));
  if (obj.state) params.set('state', String(obj.state));
  return validateAuthorizeParams(params);
}

export async function verifyPkceS256(codeVerifier, expectedChallenge) {
  if (
    typeof codeVerifier !== 'string' ||
    codeVerifier.length < 43 ||
    codeVerifier.length > 128 ||
    !/^[A-Za-z0-9._~-]+$/.test(codeVerifier)
  ) {
    return false;
  }
  const digest = await sha256(codeVerifier);
  const computed = toBase64Url(digest);
  return constantTimeEqual(computed, expectedChallenge);
}

export function buildCallbackUrl(redirectUri, code, state) {
  const url = new URL(redirectUri);
  url.searchParams.set('code', code);
  if (state) url.searchParams.set('state', state);
  return url.toString();
}

export function validateLogoutRedirect(redirectUri, env) {
  if (!redirectUri) {
    return { ok: true, target: '/me' };
  }
  let parsed;
  try {
    parsed = new URL(redirectUri);
  } catch {
    return { ok: false, error: 'invalid_redirect_uri' };
  }
  const allowedOrigins = new Set([getIssuer(env)]);
  if (env.DEV_ORIGIN && env.DEV_ORIGIN.trim()) {
    allowedOrigins.add(stripTrailingSlashes(env.DEV_ORIGIN.trim()));
  }
  for (const client of Object.values(OAUTH_CLIENTS)) {
    for (const origin of client.logoutOrigins) {
      allowedOrigins.add(origin);
    }
  }
  if (!allowedOrigins.has(parsed.origin)) {
    return { ok: false, error: 'invalid_redirect_uri' };
  }
  return { ok: true, target: parsed.toString() };
}
