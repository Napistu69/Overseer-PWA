// Pure WebCrypto helpers for id.overseer.ae (ES256 P-256 JWTs, JWKS, PKCE, DER->P1363, UUIDv7).

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

export function utf8ToBytes(str) {
  return textEncoder.encode(str);
}

export function bytesToUtf8(bytes) {
  return textDecoder.decode(bytes);
}

export function toBase64Url(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let bin = '';
  for (let i = 0; i < arr.length; i++) {
    bin += String.fromCharCode(arr[i]);
  }
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

export function fromBase64Url(str) {
  if (typeof str !== 'string' || !/^[A-Za-z0-9_-]*$/.test(str)) {
    throw new Error('Invalid base64url string');
  }
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const b64 = str.replace(/-/g, '+').replace(/_/g, '/') + pad;
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

export function toHex(bytes) {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  let hex = '';
  for (let i = 0; i < arr.length; i++) {
    hex += arr[i].toString(16).padStart(2, '0');
  }
  return hex;
}

export function fromHex(hex) {
  const clean = hex.startsWith('0x') || hex.startsWith('0X') ? hex.slice(2) : hex;
  if (clean.length % 2 !== 0 || !/^[0-9a-fA-F]*$/.test(clean)) {
    throw new Error('Invalid hex string');
  }
  const out = new Uint8Array(clean.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

export function concatBytes(...arrays) {
  let total = 0;
  for (const a of arrays) total += a.length;
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

export function constantTimeEqual(a, b) {
  const ba = typeof a === 'string' ? utf8ToBytes(a) : a;
  const bb = typeof b === 'string' ? utf8ToBytes(b) : b;
  if (ba.length !== bb.length) return false;
  let diff = 0;
  for (let i = 0; i < ba.length; i++) {
    diff |= ba[i] ^ bb[i];
  }
  return diff === 0;
}

export function randomBase64Url(numBytes = 32) {
  const buf = new Uint8Array(numBytes);
  crypto.getRandomValues(buf);
  return toBase64Url(buf);
}

export async function sha256(data) {
  const bytes = typeof data === 'string' ? utf8ToBytes(data) : data;
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return new Uint8Array(digest);
}

export async function hmacSha256Hex(secret, message) {
  const key = await crypto.subtle.importKey(
    'raw',
    utf8ToBytes(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, utf8ToBytes(message));
  return toHex(new Uint8Array(sig));
}

// RFC 9562 UUIDv7 prefixed with "tt_" for sovereign TekTribe account IDs.
export function generateTribeAccountId(nowMs = Date.now()) {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  const ts = BigInt(Math.floor(nowMs));
  bytes[0] = Number((ts >> 40n) & 0xffn);
  bytes[1] = Number((ts >> 32n) & 0xffn);
  bytes[2] = Number((ts >> 24n) & 0xffn);
  bytes[3] = Number((ts >> 16n) & 0xffn);
  bytes[4] = Number((ts >> 8n) & 0xffn);
  bytes[5] = Number(ts & 0xffn);
  bytes[6] = (bytes[6] & 0x0f) | 0x70; // version 7
  bytes[8] = (bytes[8] & 0x3f) | 0x80; // variant RFC 4122
  const h = toHex(bytes);
  return `tt_${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

// Convert WebAuthn ASN.1 DER ECDSA signature to 64-byte IEEE P1363 (r || s) for WebCrypto.
export function derSignatureToP1363(der, componentSize = 32) {
  if (!(der instanceof Uint8Array) || der.length < 8) {
    throw new Error('Malformed DER signature');
  }
  let offset = 0;
  if (der[offset++] !== 0x30) throw new Error('DER signature must start with SEQUENCE');
  let seqLen = der[offset++];
  if (seqLen & 0x80) {
    const lenBytes = seqLen & 0x7f;
    if (lenBytes === 0 || lenBytes > 2 || offset + lenBytes > der.length) {
      throw new Error('Malformed DER sequence length');
    }
    seqLen = 0;
    for (let i = 0; i < lenBytes; i++) {
      seqLen = (seqLen << 8) | der[offset++];
    }
  }
  if (offset + seqLen !== der.length) {
    throw new Error('DER sequence length mismatch');
  }

  function readInteger() {
    if (offset >= der.length || der[offset++] !== 0x02) {
      throw new Error('DER expected INTEGER');
    }
    if (offset >= der.length) throw new Error('DER truncated INTEGER length');
    const intLen = der[offset++];
    if (intLen === 0 || (intLen & 0x80) || offset + intLen > der.length) {
      throw new Error('DER invalid INTEGER length');
    }
    let slice = der.subarray(offset, offset + intLen);
    offset += intLen;
    // Strip single leading 0x00 sign byte if present
    while (slice.length > 1 && slice[0] === 0x00) {
      slice = slice.subarray(1);
    }
    if (slice.length > componentSize) {
      throw new Error('DER INTEGER exceeds P-256 component size');
    }
    const padded = new Uint8Array(componentSize);
    padded.set(slice, componentSize - slice.length);
    return padded;
  }

  const r = readInteger();
  const s = readInteger();
  if (offset !== der.length) {
    throw new Error('DER trailing bytes after s');
  }
  return concatBytes(r, s);
}

// Convert 64-byte IEEE P1363 (r || s) to ASN.1 DER (used by tests and tooling).
export function p1363SignatureToDer(sig, componentSize = 32) {
  if (!(sig instanceof Uint8Array) || sig.length !== componentSize * 2) {
    throw new Error('Expected 64-byte P1363 signature');
  }
  function encodeInt(part) {
    let i = 0;
    while (i < part.length - 1 && part[i] === 0x00) i++;
    let trimmed = part.subarray(i);
    if (trimmed[0] & 0x80) {
      trimmed = concatBytes(new Uint8Array([0x00]), trimmed);
    }
    return concatBytes(new Uint8Array([0x02, trimmed.length]), trimmed);
  }
  const rEnc = encodeInt(sig.subarray(0, componentSize));
  const sEnc = encodeInt(sig.subarray(componentSize));
  const body = concatBytes(rEnc, sEnc);
  return concatBytes(new Uint8Array([0x30, body.length]), body);
}

export function parseSigningJwk(env) {
  if (!env.JWT_PRIVATE_JWK) {
    throw new Error('JWT_PRIVATE_JWK secret is not configured');
  }
  const jwk = typeof env.JWT_PRIVATE_JWK === 'string'
    ? JSON.parse(env.JWT_PRIVATE_JWK)
    : env.JWT_PRIVATE_JWK;
  if (jwk.kty !== 'EC' || jwk.crv !== 'P-256' || !jwk.x || !jwk.y || !jwk.d) {
    throw new Error('JWT_PRIVATE_JWK must be an ES256 (EC P-256) private JWK');
  }
  const kid = env.JWT_KID || jwk.kid || 'overseer-id-es256-1';
  return { jwk, kid };
}

export function buildPublicJwks(env) {
  const { jwk, kid } = parseSigningJwk(env);
  return {
    keys: [
      {
        kty: 'EC',
        crv: 'P-256',
        use: 'sig',
        alg: 'ES256',
        kid,
        x: jwk.x,
        y: jwk.y,
      },
    ],
  };
}

export async function signEs256Jwt(env, payload) {
  const { jwk, kid } = parseSigningJwk(env);
  const privateKey = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x: jwk.x, y: jwk.y, d: jwk.d },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['sign'],
  );
  const header = { alg: 'ES256', typ: 'JWT', kid };
  const encodedHeader = toBase64Url(utf8ToBytes(JSON.stringify(header)));
  const encodedPayload = toBase64Url(utf8ToBytes(JSON.stringify(payload)));
  const signingInput = `${encodedHeader}.${encodedPayload}`;
  const sig = await crypto.subtle.sign(
    { name: 'ECDSA', hash: 'SHA-256' },
    privateKey,
    utf8ToBytes(signingInput),
  );
  return `${signingInput}.${toBase64Url(new Uint8Array(sig))}`;
}
