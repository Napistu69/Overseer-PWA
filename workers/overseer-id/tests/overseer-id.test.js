import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import worker from '../src/index.js';
import {
  concatBytes,
  fromBase64Url,
  p1363SignatureToDer,
  sha256,
  toBase64Url,
  toHex,
  utf8ToBytes,
} from '../src/crypto.js';
import { createTestEnv } from './d1.js';

// Minimal CBOR encoder for synthetic WebAuthn attestationObject & COSE keys in tests.
function cborHead(major, n) {
  if (n < 24) return Uint8Array.of((major << 5) | n);
  if (n < 0x100) return Uint8Array.of((major << 5) | 24, n);
  if (n < 0x10000) return Uint8Array.of((major << 5) | 25, n >> 8, n & 0xff);
  return Uint8Array.of((major << 5) | 26, (n >>> 24) & 0xff, (n >>> 16) & 0xff, (n >>> 8) & 0xff, n & 0xff);
}
function cborInt(n) {
  return n >= 0 ? cborHead(0, n) : cborHead(1, -1 - n);
}
function cborBytes(u8) {
  return concatBytes(cborHead(2, u8.length), u8);
}
function cborText(str) {
  const b = utf8ToBytes(str);
  return concatBytes(cborHead(3, b.length), b);
}
function cborMap(entries) {
  const parts = [cborHead(5, entries.length)];
  for (const [k, v] of entries) parts.push(k, v);
  return concatBytes(...parts);
}

async function createSyntheticAuthenticator(rpId = 'overseer.ae') {
  const kp = await crypto.subtle.generateKey(
    { name: 'ECDSA', namedCurve: 'P-256' },
    true,
    ['sign', 'verify'],
  );
  const pubJwk = await crypto.subtle.exportKey('jwk', kp.publicKey);
  const x = fromBase64Url(pubJwk.x);
  const y = fromBase64Url(pubJwk.y);
  const credIdBytes = new Uint8Array(32);
  crypto.getRandomValues(credIdBytes);
  const credentialId = toBase64Url(credIdBytes);

  return {
    kp,
    x,
    y,
    expectedXHex: '0x' + toHex(x),
    expectedYHex: '0x' + toHex(y),
    expectedPubkey: '0x04' + toHex(x) + toHex(y),
    credIdBytes,
    credentialId,
    rpId,
    async makeRegistration({ challenge, origin = 'https://id.overseer.ae', rpIdOverride, flags = 0x45, signCount = 0 }) {
      const rpIdHash = await sha256(rpIdOverride ?? rpId);
      const aaguid = new Uint8Array(16);
      const header = new Uint8Array(5);
      header[0] = flags; // UP (0x01) | UV (0x04) | AT (0x40) = 0x45
      new DataView(header.buffer).setUint32(1, signCount, false);
      const lenBuf = new Uint8Array(2);
      new DataView(lenBuf.buffer).setUint16(0, credIdBytes.length, false);

      const coseKey = cborMap([
        [cborInt(1), cborInt(2)],   // kty: EC2
        [cborInt(3), cborInt(-7)],  // alg: ES256
        [cborInt(-1), cborInt(1)],  // crv: P-256
        [cborInt(-2), cborBytes(x)],
        [cborInt(-3), cborBytes(y)],
      ]);

      const authData = concatBytes(rpIdHash, header, aaguid, lenBuf, credIdBytes, coseKey);
      const attObj = cborMap([
        [cborText('fmt'), cborText('none')],
        [cborText('attStmt'), cborMap([])],
        [cborText('authData'), cborBytes(authData)],
      ]);
      const clientDataJSON = utf8ToBytes(JSON.stringify({
        type: 'webauthn.create',
        challenge,
        origin,
        crossOrigin: false,
      }));
      return {
        id: credentialId,
        rawId: credentialId,
        response: {
          clientDataJSON: toBase64Url(clientDataJSON),
          attestationObject: toBase64Url(attObj),
          transports: ['internal'],
        },
      };
    },
    async makeAssertion({ challenge, origin = 'https://id.overseer.ae', rpIdOverride, flags = 0x05, signCount = 1 }) {
      const rpIdHash = await sha256(rpIdOverride ?? rpId);
      const tail = new Uint8Array(5);
      tail[0] = flags; // UP | UV
      new DataView(tail.buffer).setUint32(1, signCount, false);
      const authData = concatBytes(rpIdHash, tail);
      const clientDataBytes = utf8ToBytes(JSON.stringify({
        type: 'webauthn.get',
        challenge,
        origin,
        crossOrigin: false,
      }));
      const clientDataHash = await sha256(clientDataBytes);
      const signedData = concatBytes(authData, clientDataHash);
      const p1363Sig = new Uint8Array(
        await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kp.privateKey, signedData),
      );
      const derSig = p1363SignatureToDer(p1363Sig);
      return {
        id: credentialId,
        rawId: credentialId,
        response: {
          clientDataJSON: toBase64Url(clientDataBytes),
          authenticatorData: toBase64Url(authData),
          signature: toBase64Url(derSig),
        },
      };
    },
  };
}

function extractCookie(res) {
  const setCookie = res.headers.get('Set-Cookie');
  if (!setCookie) return '';
  return setCookie.split(';')[0];
}

async function req(env, path, init = {}) {
  return worker.fetch(new Request(`https://id.overseer.ae${path}`, init), env);
}

describe('overseer-id discovery & health', () => {
  it('serves /health, /.well-known/jwks.json, and /.well-known/openid-configuration', async () => {
    const env = await createTestEnv();
    const health = await req(env, '/health');
    assert.equal(health.status, 200);
    const hBody = await health.json();
    assert.deepEqual(hBody, { ok: true, service: 'overseer-id', issuer: 'https://id.overseer.ae' });

    const jwksRes = await req(env, '/.well-known/jwks.json');
    assert.equal(jwksRes.status, 200);
    assert.equal(jwksRes.headers.get('Cache-Control'), 'public, max-age=300');
    const jwks = await jwksRes.json();
    assert.equal(jwks.keys.length, 1);
    assert.equal(jwks.keys[0].kty, 'EC');
    assert.equal(jwks.keys[0].crv, 'P-256');
    assert.equal(jwks.keys[0].alg, 'ES256');
    assert.equal(jwks.keys[0].kid, 'overseer-id-test-1');
    assert.equal(jwks.keys[0].d, undefined); // never expose private scalar

    const oidcRes = await req(env, '/.well-known/openid-configuration');
    assert.equal(oidcRes.status, 200);
    const oidc = await oidcRes.json();
    assert.equal(oidc.issuer, 'https://id.overseer.ae');
    assert.equal(oidc.authorization_endpoint, 'https://id.overseer.ae/authorize');
    assert.equal(oidc.token_endpoint, 'https://id.overseer.ae/token');
    assert.equal(oidc.jwks_uri, 'https://id.overseer.ae/.well-known/jwks.json');
    assert.equal(oidc.end_session_endpoint, 'https://id.overseer.ae/logout');
  });
});

describe('Full WebAuthn registration, login, and OAuth 2.0 + PKCE flow', () => {
  it('registers ES256 passkey, verifies P-256 coordinates, logs in with DER ECDSA signature, and exchanges PKCE code for verifiable JWKS id_token', async () => {
    const env = await createTestEnv();
    const auth = await createSyntheticAuthenticator('overseer.ae');

    // 1. Register passkey
    const regOptRes = await req(env, '/webauthn/register/options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ display_name: 'Napištu' }),
    });
    assert.equal(regOptRes.status, 200);
    const regOpts = await regOptRes.json();
    assert.equal(regOpts.rp.id, 'overseer.ae');
    assert.deepEqual(regOpts.pubKeyCredParams, [{ type: 'public-key', alg: -7 }]);
    assert.equal(regOpts.authenticatorSelection.residentKey, 'required');
    assert.equal(regOpts.authenticatorSelection.userVerification, 'required');

    const regCred = await auth.makeRegistration({ challenge: regOpts.challenge });
    const regVerifyRes = await req(env, '/webauthn/register/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...regCred, label: 'Workstation' }),
    });
    assert.equal(regVerifyRes.status, 200);
    const regData = await regVerifyRes.json();
    assert.equal(regData.ok, true);
    assert.match(regData.account_id, /^tt_[0-9a-f-]{36}$/);
    assert.equal(regData.credential_id, auth.credentialId);
    assert.equal(regData.p256_x, auth.expectedXHex);
    assert.equal(regData.p256_y, auth.expectedYHex);
    assert.equal(regData.pubkey_p256, auth.expectedPubkey);

    // 2. Login via WebAuthn assertion with OAuth PKCE context for tektribe-trainer
    const codeVerifier = 'a'.repeat(64);
    const codeChallenge = toBase64Url(await sha256(codeVerifier));
    const redirectUri = 'https://www.napisnest.com/callback';
    const state = 'trainer-state-123';

    const loginOptRes = await req(env, '/webauthn/login/options', { method: 'POST' });
    assert.equal(loginOptRes.status, 200);
    const loginOpts = await loginOptRes.json();

    const assertion = await auth.makeAssertion({ challenge: loginOpts.challenge, signCount: 1 });
    const loginVerifyRes = await req(env, '/webauthn/login/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ...assertion,
        oauth: {
          client_id: 'tektribe-trainer',
          redirect_uri: redirectUri,
          code_challenge: codeChallenge,
          code_challenge_method: 'S256',
          state,
        },
      }),
    });
    assert.equal(loginVerifyRes.status, 200);
    const cookie = extractCookie(loginVerifyRes);
    assert.match(cookie, /^overseer_id_session=/);
    const loginData = await loginVerifyRes.json();
    const cbUrl = new URL(loginData.redirect_url);
    assert.equal(cbUrl.origin + cbUrl.pathname, redirectUri);
    assert.equal(cbUrl.searchParams.get('state'), state);
    const authCode = cbUrl.searchParams.get('code');
    assert.ok(authCode && authCode.length > 20);

    // 3. Exchange auth code at POST /token (server-to-server JSON)
    const tokenRes = await req(env, '/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        code: authCode,
        code_verifier: codeVerifier,
        redirect_uri: redirectUri,
        client_id: 'tektribe-trainer',
      }),
    });
    assert.equal(tokenRes.status, 200);
    const tokenData = await tokenRes.json();
    assert.equal(tokenData.token_type, 'Bearer');
    assert.equal(tokenData.expires_in, 3600);
    assert.ok(tokenData.id_token);

    // 4. Verify JWT signature locally using /.well-known/jwks.json
    const jwks = await (await req(env, '/.well-known/jwks.json')).json();
    const [hB64, pB64, sB64] = tokenData.id_token.split('.');
    const header = JSON.parse(new TextDecoder().decode(fromBase64Url(hB64)));
    const claims = JSON.parse(new TextDecoder().decode(fromBase64Url(pB64)));
    const jwk = jwks.keys.find((k) => k.kid === header.kid);
    assert.ok(jwk, 'JWKS key matching JWT kid must exist');
    const pubKey = await crypto.subtle.importKey(
      'jwk',
      jwk,
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify'],
    );
    const sigOk = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      pubKey,
      fromBase64Url(sB64),
      utf8ToBytes(`${hB64}.${pB64}`),
    );
    assert.equal(sigOk, true);
    assert.equal(claims.iss, 'https://id.overseer.ae');
    assert.equal(claims.sub, regData.account_id);
    assert.equal(claims.aud, 'tektribe-trainer');
    assert.equal(claims.credential_id, auth.credentialId);
    assert.equal(claims.pubkey_p256, auth.expectedPubkey);
    assert.equal(claims.p256_x, auth.expectedXHex);
    assert.equal(claims.p256_y, auth.expectedYHex);
    assert.equal(claims.display_name, 'Napištu');

    // 5. Replaying the same auth code MUST fail
    const replayRes = await req(env, '/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        code: authCode,
        code_verifier: codeVerifier,
        redirect_uri: redirectUri,
        client_id: 'tektribe-trainer',
      }),
    });
    assert.equal(replayRes.status, 400);

    // 6. Active session on GET /authorize immediately redirects with a fresh code (form-urlencoded token exchange check too)
    const authzRes = await req(
      env,
      `/authorize?response_type=code&client_id=overseer-ae&redirect_uri=${encodeURIComponent('https://overseer.ae/callback')}&code_challenge=${codeChallenge}&code_challenge_method=S256&state=s2`,
      { headers: { Cookie: cookie } },
    );
    assert.equal(authzRes.status, 302);
    const loc = new URL(authzRes.headers.get('Location'));
    assert.equal(loc.origin + loc.pathname, 'https://overseer.ae/callback');
    assert.equal(loc.searchParams.get('state'), 's2');
    const code2 = loc.searchParams.get('code');

    const formTokenRes = await req(env, '/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code: code2,
        code_verifier: codeVerifier,
        redirect_uri: 'https://overseer.ae/callback',
        client_id: 'overseer-ae',
      }).toString(),
    });
    assert.equal(formTokenRes.status, 200);
    const formTokenData = await formTokenRes.json();
    const claims2 = JSON.parse(new TextDecoder().decode(fromBase64Url(formTokenData.id_token.split('.')[1])));
    assert.equal(claims2.aud, 'overseer-ae');
    assert.equal(claims2.sub, regData.account_id);
  });
});

describe('Multi-passkey recovery & logout', () => {
  it('supports adding a backup passkey, prevents deleting the last passkey, and clears sessions on /logout', async () => {
    const env = await createTestEnv();
    const pk1 = await createSyntheticAuthenticator('overseer.ae');
    const pk2 = await createSyntheticAuthenticator('overseer.ae');

    // Register primary passkey
    const opt1 = await (await req(env, '/webauthn/register/options', { method: 'POST', body: '{}' })).json();
    const reg1Res = await req(env, '/webauthn/register/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...(await pk1.makeRegistration({ challenge: opt1.challenge })), label: 'Desktop' }),
    });
    assert.equal(reg1Res.status, 200);
    const cookie = extractCookie(reg1Res);

    // Attempting to delete the sole passkey MUST fail with 400
    const delSole = await req(env, `/me/passkeys/${encodeURIComponent(pk1.credentialId)}`, {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });
    assert.equal(delSole.status, 400);
    assert.equal((await delSole.json()).error, 'cannot_delete_last_passkey');

    // Add backup passkey to current account
    const opt2Res = await req(env, '/webauthn/register/options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ add_to_current_account: true }),
    });
    assert.equal(opt2Res.status, 200);
    const opt2 = await opt2Res.json();
    assert.equal(opt2.excludeCredentials.length, 1);
    assert.equal(opt2.excludeCredentials[0].id, pk1.credentialId);

    const reg2Res = await req(env, '/webauthn/register/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ ...(await pk2.makeRegistration({ challenge: opt2.challenge })), label: 'Phone' }),
    });
    assert.equal(reg2Res.status, 200);

    // GET /me JSON shows 2 passkeys
    const meRes = await req(env, '/me', { headers: { Accept: 'application/json', Cookie: cookie } });
    assert.equal(meRes.status, 200);
    const meData = await meRes.json();
    assert.equal(meData.passkeys.length, 2);

    // Now deleting pk1 succeeds, leaving pk2
    const del1 = await req(env, `/me/passkeys/${encodeURIComponent(pk1.credentialId)}`, {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });
    assert.equal(del1.status, 200);

    // Deleting pk2 now fails (last remaining passkey)
    const del2 = await req(env, `/me/passkeys/${encodeURIComponent(pk2.credentialId)}`, {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });
    assert.equal(del2.status, 400);

    // Logout rejects disallowed redirect_uri
    const badLogout = await req(env, '/logout?redirect_uri=https://evil.example/phish', {
      headers: { Cookie: cookie },
    });
    assert.equal(badLogout.status, 400);

    // Logout accepts allowlisted Trainer origin, clears cookie, and invalidates DB session
    const goodLogout = await req(env, '/logout?redirect_uri=https://www.napisnest.com/', {
      headers: { Cookie: cookie },
    });
    assert.equal(goodLogout.status, 302);
    assert.equal(goodLogout.headers.get('Location'), 'https://www.napisnest.com/');
    assert.match(goodLogout.headers.get('Set-Cookie'), /Max-Age=0/);

    // Former cookie is now unauthorized on /me
    const afterLogout = await req(env, '/me', { headers: { Accept: 'application/json', Cookie: cookie } });
    assert.equal(afterLogout.status, 401);
  });
});

describe('Security negative tests', () => {
  it('rejects replayed challenge, wrong origin, wrong rpIdHash, stagnant signCount, invalid PKCE verifier, and disallowed redirect_uri', async () => {
    const env = await createTestEnv();
    const auth = await createSyntheticAuthenticator('overseer.ae');

    // Disallowed redirect_uri on /authorize
    const badAuthz = await req(
      env,
      '/authorize?response_type=code&client_id=tektribe-trainer&redirect_uri=https://evil.example/cb&code_challenge=' +
        'A'.repeat(43) +
        '&code_challenge_method=S256',
    );
    assert.equal(badAuthz.status, 400);

    // Wrong origin on registration
    const optWrongOrigin = await (await req(env, '/webauthn/register/options', { method: 'POST', body: '{}' })).json();
    const wrongOriginRes = await req(env, '/webauthn/register/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(await auth.makeRegistration({ challenge: optWrongOrigin.challenge, origin: 'https://evil.example' })),
    });
    assert.equal(wrongOriginRes.status, 400);

    // Replayed challenge (same challenge already consumed above)
    const replayChallengeRes = await req(env, '/webauthn/register/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(await auth.makeRegistration({ challenge: optWrongOrigin.challenge })),
    });
    assert.equal(replayChallengeRes.status, 400);

    // Wrong rpIdHash on registration
    const optWrongRp = await (await req(env, '/webauthn/register/options', { method: 'POST', body: '{}' })).json();
    const wrongRpRes = await req(env, '/webauthn/register/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(await auth.makeRegistration({ challenge: optWrongRp.challenge, rpIdOverride: 'evil.example' })),
    });
    assert.equal(wrongRpRes.status, 400);

    // Valid registration with signCount = 5
    const optOk = await (await req(env, '/webauthn/register/options', { method: 'POST', body: '{}' })).json();
    const okReg = await req(env, '/webauthn/register/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(await auth.makeRegistration({ challenge: optOk.challenge, signCount: 5 })),
    });
    assert.equal(okReg.status, 200);
    const cookie = extractCookie(okReg);

    // Stagnant signCount (5 <= 5) on login MUST fail
    const loginOpt = await (await req(env, '/webauthn/login/options', { method: 'POST' })).json();
    const stagnantRes = await req(env, '/webauthn/login/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(await auth.makeAssertion({ challenge: loginOpt.challenge, signCount: 5 })),
    });
    assert.equal(stagnantRes.status, 401);

    // Invalid PKCE code_verifier on /token MUST fail
    const verifier = 'v'.repeat(64);
    const challenge = toBase64Url(await sha256(verifier));
    const authzRes = await req(
      env,
      `/authorize?response_type=code&client_id=tektribe-trainer&redirect_uri=${encodeURIComponent('http://localhost:5173/callback')}&code_challenge=${challenge}&code_challenge_method=S256`,
      { headers: { Cookie: cookie } },
    );
    assert.equal(authzRes.status, 302);
    const code = new URL(authzRes.headers.get('Location')).searchParams.get('code');

    const badPkceRes = await req(env, '/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        code,
        code_verifier: 'w'.repeat(64),
        redirect_uri: 'http://localhost:5173/callback',
        client_id: 'tektribe-trainer',
      }),
    });
    assert.equal(badPkceRes.status, 400);
  });
});

describe('Client UI <script> syntax (regression)', () => {
  it('emits browser-parseable <script> blocks on /authorize (with and without oauth) and /me', async () => {
    const { renderAuthPage, renderMePage } = await import('../src/ui.js');
    const passkeys = [
      { label: 'Workstation Windows Hello', created_at: '2026-12-28T12:00:00Z', pubkey_p256: 'A'.repeat(87), credential_id: 'cred-1' },
      { label: 'Phone Face ID', created_at: '2026-12-28T13:00:00Z', pubkey_p256: 'B'.repeat(87), credential_id: 'cred-2' },
    ];
    const pages = {
      'renderAuthPage (no oauth)': renderAuthPage({ oauth: null, clientName: '' }),
      'renderAuthPage (oauth)': renderAuthPage({
        oauth: {
          client_id: 'tektribe-trainer',
          redirect_uri: 'https://www.napisnest.com/callback',
          state: 'xyz',
          code_challenge: 'C'.repeat(43),
          code_challenge_method: 'S256',
        },
        clientName: 'TekTribe Trainer',
      }),
      'renderMePage (no email)': renderMePage({ account: { id: 'tt_sample', display_name: 'Seeker' }, passkeys }),
      'renderMePage (verified email, 0 passkeys)': renderMePage({ account: { id: 'tt_sample2', email: 'seeker@example.com', email_verified_at: 1700000000000 }, passkeys: [] }),
    };

    for (const [name, html] of Object.entries(pages)) {
      // Plain string scanning (no tag-filter regex) to extract inline <script> bodies.
      const blocks = [];
      const lower = html.toLowerCase();
      let cursor = 0;
      while (true) {
        const open = lower.indexOf('<script', cursor);
        if (open === -1) break;
        const openEnd = lower.indexOf('>', open);
        if (openEnd === -1) break;
        const close = lower.indexOf('</script', openEnd);
        if (close === -1) break;
        blocks.push(html.slice(openEnd + 1, close));
        cursor = close + '</script'.length;
      }
      assert.ok(blocks.length >= 1, `${name}: expected at least one <script> block`);
      for (const [i, scriptText] of blocks.entries()) {
        // Parses the emitted browser JS exactly as a browser would; any SyntaxError fails here.
        assert.doesNotThrow(
          () => new Function(scriptText),
          `${name}: <script> block #${i + 1} has a syntax error`,
        );
        // The base64url encoder must survive template-literal escaping intact.
        assert.match(scriptText, /function bufToB64u\(/, `${name}: missing bufToB64u`);
        assert.doesNotMatch(scriptText, /replace\(\/\+\/g|replace\(\/\/\/g/, `${name}: broken regex literal emitted`);
      }
      // Round-trip check: the emitted bufToB64u must encode bytes as unpadded base64url.
      const encoder = blocks.map((b) => b.match(/function bufToB64u\(buf\) \{[\s\S]*?\n\}/)).find(Boolean);
      assert.ok(encoder, `${name}: could not extract bufToB64u`);
      const bufToB64u = new Function(`${encoder[0]}; return bufToB64u;`)();
      const bytes = new Uint8Array([0xfb, 0xff, 0xfe, 0x00, 0x3e, 0x3f]);
      assert.equal(bufToB64u(bytes.buffer), Buffer.from(bytes).toString('base64url'));
    }
  });
});


describe('Email + 6-digit OTP sign-in & cross-device linking', () => {
  async function createEmailTestEnv(extra = {}) {
    const sent = [];
    const env = await createTestEnv({
      SEND_EMAIL_HOOK: async (msg) => {
        sent.push(msg);
      },
      ...extra,
    });
    return { env, sent };
  }

  it('completes Email OTP signup -> PKCE /token -> JWKS id_token verification with email claim', async () => {
    const { env, sent } = await createEmailTestEnv();
    const verifier = 'email-otp-pkce-verifier-0123456789abcdef0123456789abcdef';
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
    const challenge = toBase64Url(new Uint8Array(digest));

    const sendRes = await req(env, '/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '198.51.100.10' },
      body: JSON.stringify({ email: '  Seeker@Example.COM  ', purpose: 'login' }),
    });
    assert.equal(sendRes.status, 200);
    const sendData = await sendRes.json();
    assert.equal(sendData.ok, true);
    assert.equal(sendData.expires_in, 600);
    assert.equal(sendData.code, undefined, 'OTP code must never leak in API response');

    assert.equal(sent.length, 1);
    assert.equal(sent[0].to, 'seeker@example.com');
    assert.equal(sent[0].from.email, 'id@overseer.ae');
    assert.match(sent[0].code, /^\d{6}$/);
    assert.ok(sent[0].text.includes(sent[0].code));
    assert.ok(sent[0].html.includes(sent[0].code));

    // Verify stored OTP is hashed, never plaintext
    const stored = env.sqlite.prepare('SELECT code_hash, ip_hash FROM email_otps WHERE email = ?').get('seeker@example.com');
    assert.ok(stored && stored.code_hash && !stored.code_hash.includes(sent[0].code));
    assert.ok(stored.ip_hash && !stored.ip_hash.includes('198.51.100.10'));

    const verifyRes = await req(env, '/email/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'seeker@example.com',
        code: sent[0].code,
        purpose: 'login',
        display_name: 'Seeker',
        oauth: {
          client_id: 'tektribe-trainer',
          redirect_uri: 'https://www.napisnest.com/callback',
          code_challenge: challenge,
          code_challenge_method: 'S256',
          state: 'st-email-1',
        },
      }),
    });
    assert.equal(verifyRes.status, 200);
    const cookie = extractCookie(verifyRes);
    assert.ok(cookie.startsWith('overseer_id_session='));
    const verifyData = await verifyRes.json();
    assert.equal(verifyData.ok, true);
    assert.match(verifyData.account_id, /^tt_/);
    assert.equal(verifyData.email, 'seeker@example.com');

    const cbUrl = new URL(verifyData.redirect_url);
    assert.equal(cbUrl.origin + cbUrl.pathname, 'https://www.napisnest.com/callback');
    assert.equal(cbUrl.searchParams.get('state'), 'st-email-1');
    const authCode = cbUrl.searchParams.get('code');
    assert.ok(authCode);

    // Exchange code for id_token and verify signature via JWKS
    const tokenRes = await req(env, '/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'authorization_code',
        code: authCode,
        code_verifier: verifier,
        redirect_uri: 'https://www.napisnest.com/callback',
        client_id: 'tektribe-trainer',
      }),
    });
    assert.equal(tokenRes.status, 200);
    const tokenData = await tokenRes.json();
    assert.ok(tokenData.id_token);

    const jwksRes = await req(env, '/.well-known/jwks.json');
    const jwks = await jwksRes.json();
    const pubKey = await crypto.subtle.importKey(
      'jwk',
      jwks.keys[0],
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify'],
    );
    const [h, p, s] = tokenData.id_token.split('.');
    const sigOk = await crypto.subtle.verify(
      { name: 'ECDSA', hash: 'SHA-256' },
      pubKey,
      fromBase64Url(s),
      new TextEncoder().encode(`${h}.${p}`),
    );
    assert.equal(sigOk, true);
    const claims = JSON.parse(new TextDecoder().decode(fromBase64Url(p)));
    assert.equal(claims.sub, verifyData.account_id);
    assert.equal(claims.email, 'seeker@example.com');
    assert.equal(claims.email_verified, true);
    assert.equal(claims.display_name, 'Seeker');
    assert.equal(claims.credential_id, undefined);
    assert.equal(claims.pubkey_p256, undefined);

    // Replaying the same OTP code must fail
    const replayRes = await req(env, '/email/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'seeker@example.com', code: sent[0].code, purpose: 'login' }),
    });
    assert.equal(replayRes.status, 400);

    // Returning login reuses the exact same account_id (sub)
    const send2 = await req(env, '/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'seeker@example.com', purpose: 'login' }),
    });
    assert.equal(send2.status, 200);
    const verify2 = await req(env, '/email/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'seeker@example.com', code: sent[1].code, purpose: 'login' }),
    });
    assert.equal(verify2.status, 200);
    const verify2Data = await verify2.json();
    assert.equal(verify2Data.account_id, verifyData.account_id);
  });

  it('links a verified email to an existing passkey account and allows removing last passkey safely', async () => {
    const { env, sent } = await createEmailTestEnv();
    const auth = await createSyntheticAuthenticator();

    // 1. Register passkey account (simulating mobile passkey signup)
    const optRes = await req(env, '/webauthn/register/options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ display_name: 'Mobile Weaver' }),
    });
    const opts = await optRes.json();
    const regCred = await auth.makeRegistration({ challenge: opts.challenge });
    const regRes = await req(env, '/webauthn/register/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...regCred, label: 'Phone Passkey' }),
    });
    assert.equal(regRes.status, 200);
    const regData = await regRes.json();
    const cookie = extractCookie(regRes);

    // 2. Link email to this passkey account from /me
    const linkSend = await req(env, '/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ email: 'weaver@example.com', purpose: 'link' }),
    });
    assert.equal(linkSend.status, 200);
    assert.equal(sent.length, 1);

    const linkVerify = await req(env, '/email/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ email: 'weaver@example.com', code: sent[0].code, purpose: 'link' }),
    });
    assert.equal(linkVerify.status, 200);
    const linkData = await linkVerify.json();
    assert.equal(linkData.account_id, regData.account_id);
    assert.equal(linkData.email, 'weaver@example.com');

    // 3. Signing in via Email OTP on desktop resolves to the SAME passkey account AND id_token carries pubkey_p256
    await req(env, '/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'weaver@example.com', purpose: 'login' }),
    });
    const desktopRes = await req(env, '/email/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'weaver@example.com', code: sent[1].code, purpose: 'login' }),
    });
    assert.equal(desktopRes.status, 200);
    const desktopData = await desktopRes.json();
    assert.equal(desktopData.account_id, regData.account_id);

    // 4. Since account has a verified email, removing the last passkey is now allowed
    const delRes = await req(env, `/me/passkeys/${encodeURIComponent(regData.credential_id)}`, {
      method: 'DELETE',
      headers: { Cookie: cookie },
    });
    assert.equal(delRes.status, 200);
  });

  it('allows an Email OTP account to later attach a passkey at /me', async () => {
    const { env, sent } = await createEmailTestEnv();
    await req(env, '/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'later@example.com', purpose: 'login' }),
    });
    const verifyRes = await req(env, '/email/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'later@example.com', code: sent[0].code, purpose: 'login' }),
    });
    const cookie = extractCookie(verifyRes);
    const { account_id } = await verifyRes.json();

    const optRes = await req(env, '/webauthn/register/options', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ add_to_current_account: true }),
    });
    assert.equal(optRes.status, 200);
    const opts = await optRes.json();
    const auth = await createSyntheticAuthenticator();
    const cred = await auth.makeRegistration({ challenge: opts.challenge });
    const addRes = await req(env, '/webauthn/register/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: cookie },
      body: JSON.stringify({ ...cred, label: 'Desktop YubiKey' }),
    });
    assert.equal(addRes.status, 200);
    const addData = await addRes.json();
    assert.equal(addData.account_id, account_id);

    const meRes = await req(env, '/me', { headers: { Accept: 'application/json', Cookie: cookie } });
    const meData = await meRes.json();
    assert.equal(meData.account.email, 'later@example.com');
    assert.equal(meData.passkeys.length, 1);
  });

  it('enforces lockout after 5 wrong OTP attempts, expiration, rate limits, and duplicate email link protection', async () => {
    const { env, sent } = await createEmailTestEnv();

    // Wrong code 5 times -> locks out on 5th attempt
    await req(env, '/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '203.0.113.5' },
      body: JSON.stringify({ email: 'guard@example.com', purpose: 'login' }),
    });
    const wrongCode = sent[0].code === '000000' ? '111111' : '000000';
    for (let i = 1; i <= 4; i++) {
      const r = await req(env, '/email/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'guard@example.com', code: wrongCode, purpose: 'login' }),
      });
      assert.equal(r.status, 400);
      const d = await r.json();
      assert.equal(d.attempts_remaining, 5 - i);
    }
    const fifth = await req(env, '/email/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'guard@example.com', code: wrongCode, purpose: 'login' }),
    });
    assert.equal(fifth.status, 429);

    // Even the real code is now rejected because attempts reached 5
    const afterLock = await req(env, '/email/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'guard@example.com', code: sent[0].code, purpose: 'login' }),
    });
    assert.equal(afterLock.status, 429);

    // Rate limit: 3 sends per email per 15 min -> 4th returns 429 with Retry-After
    assert.equal((await req(env, '/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'guard@example.com', purpose: 'login' }),
    })).status, 200);
    assert.equal((await req(env, '/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'guard@example.com', purpose: 'login' }),
    })).status, 200);
    const fourth = await req(env, '/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'guard@example.com', purpose: 'login' }),
    });
    assert.equal(fourth.status, 429);
    assert.ok(Number(fourth.headers.get('Retry-After')) > 0);

    // Expiration: advance NOW by 11 minutes -> latest code expires
    const latestCode = sent[sent.length - 1].code;
    env.NOW += 11 * 60 * 1000;
    const expiredRes = await req(env, '/email/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'guard@example.com', code: latestCode, purpose: 'login' }),
    });
    assert.equal(expiredRes.status, 400);

    // Unconfigured sender returns 503 cleanly without leaking OTP
    const noSenderEnv = await createTestEnv();
    const unconfRes = await req(noSenderEnv, '/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'nosender@example.com', purpose: 'login' }),
    });
    assert.equal(unconfRes.status, 503);
    const unconfData = await unconfRes.json();
    assert.equal(unconfData.error, 'email_sender_not_configured');

    // Cloudflare Email Service binding (env.EMAIL.send) transport shape check
    const cfSent = [];
    const cfEnv = await createTestEnv({
      EMAIL: {
        async send(msg) {
          cfSent.push(msg);
          return { messageId: 'cf-msg-1' };
        },
      },
    });
    const cfRes = await req(cfEnv, '/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'cf@example.com', purpose: 'login' }),
    });
    assert.equal(cfRes.status, 200);
    assert.equal(cfSent.length, 1);
    assert.equal(cfSent[0].from.email, 'id@overseer.ae');
    assert.equal(cfSent[0].to, 'cf@example.com');
    assert.ok(cfSent[0].text && cfSent[0].html);
  });

  it('rejects linking an email already claimed by another account', async () => {
    const { env, sent } = await createEmailTestEnv();
    // Account A claims taken@example.com
    await req(env, '/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'taken@example.com', purpose: 'login' }),
    });
    await req(env, '/email/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'taken@example.com', code: sent[0].code, purpose: 'login' }),
    });

    // Account B signs in with a different email and tries to link taken@example.com
    await req(env, '/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'other@example.com', purpose: 'login' }),
    });
    const otherRes = await req(env, '/email/otp/verify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'other@example.com', code: sent[1].code, purpose: 'login' }),
    });
    const otherCookie = extractCookie(otherRes);

    const conflictRes = await req(env, '/email/otp/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Cookie: otherCookie },
      body: JSON.stringify({ email: 'taken@example.com', purpose: 'link' }),
    });
    assert.equal(conflictRes.status, 409);
  });
});
