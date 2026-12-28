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
      'renderMePage': renderMePage({ account: { id: 'tt_sample', display_name: 'Seeker' }, passkeys }),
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
