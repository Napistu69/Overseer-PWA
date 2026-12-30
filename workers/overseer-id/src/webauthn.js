// Full WebAuthn Level 2/3 ES256 (P-256 / secp256r1) cryptographic verification.

import { decodeCBOR, decodeCBORFirst } from './cbor.js';
import {
  bytesToUtf8,
  concatBytes,
  constantTimeEqual,
  derSignatureToP1363,
  fromBase64Url,
  fromHex,
  sha256,
  toBase64Url,
  toHex,
} from './crypto.js';

const FLAG_UP = 0x01; // User Present
const FLAG_UV = 0x04; // User Verified
const FLAG_AT = 0x40; // Attested Credential Data included

function parseClientData(clientDataB64u, expectedType, expectedChallenge, allowedOrigins) {
  let clientDataBytes;
  let clientData;
  try {
    clientDataBytes = fromBase64Url(clientDataB64u);
    clientData = JSON.parse(bytesToUtf8(clientDataBytes));
  } catch {
    throw new Error('Malformed clientDataJSON');
  }

  if (clientData.type !== expectedType) {
    throw new Error(`Invalid clientDataJSON.type: expected ${expectedType}`);
  }
  if (typeof clientData.challenge !== 'string' || !constantTimeEqual(clientData.challenge, expectedChallenge)) {
    throw new Error('Challenge mismatch');
  }
  if (typeof clientData.origin !== 'string' || !allowedOrigins.includes(clientData.origin)) {
    throw new Error(`Disallowed origin: ${clientData.origin}`);
  }
  if (clientData.crossOrigin === true) {
    throw new Error('Cross-origin WebAuthn ceremonies are not allowed');
  }

  return { clientDataBytes, clientData };
}

export async function verifyRegistrationResponse({
  credential,
  expectedChallenge,
  expectedRpId,
  allowedOrigins,
}) {
  if (!credential || !credential.response) {
    throw new Error('Missing credential response');
  }
  const { clientDataJSON, attestationObject } = credential.response;
  if (!clientDataJSON || !attestationObject) {
    throw new Error('Missing clientDataJSON or attestationObject');
  }

  parseClientData(clientDataJSON, 'webauthn.create', expectedChallenge, allowedOrigins);

  const attBytes = fromBase64Url(attestationObject);
  const attObj = decodeCBOR(attBytes);
  if (!(attObj instanceof Map)) {
    throw new Error('attestationObject must be a CBOR map');
  }
  const authData = attObj.get('authData');
  if (!(authData instanceof Uint8Array) || authData.length < 55) {
    throw new Error('Invalid or truncated authData in attestationObject');
  }

  const expectedRpIdHash = await sha256(expectedRpId);
  const rpIdHash = authData.subarray(0, 32);
  if (!constantTimeEqual(rpIdHash, expectedRpIdHash)) {
    throw new Error('rpIdHash mismatch');
  }

  const flags = authData[32];
  if ((flags & FLAG_UP) === 0) throw new Error('User Presence (UP) flag not set');
  if ((flags & FLAG_UV) === 0) throw new Error('User Verification (UV) flag not set');
  if ((flags & FLAG_AT) === 0) throw new Error('Attested Credential Data (AT) flag not set');

  const view = new DataView(authData.buffer, authData.byteOffset, authData.byteLength);
  const signCount = view.getUint32(33, false);
  const credIdLen = view.getUint16(53, false);
  if (credIdLen === 0 || 55 + credIdLen >= authData.length) {
    throw new Error('Invalid credentialId length in authData');
  }

  const credIdBytes = authData.subarray(55, 55 + credIdLen);
  const credentialId = toBase64Url(credIdBytes);
  if (credential.id && credential.id !== credentialId) {
    throw new Error('credential.id does not match attested credentialId');
  }
  if (credential.rawId && credential.rawId !== credentialId) {
    throw new Error('credential.rawId does not match attested credentialId');
  }

  const { value: coseKey } = decodeCBORFirst(authData, 55 + credIdLen);
  if (!(coseKey instanceof Map)) {
    throw new Error('COSE public key must be a CBOR map');
  }

  const kty = coseKey.get(1);
  const alg = coseKey.get(3);
  const crv = coseKey.get(-1);
  const x = coseKey.get(-2);
  const y = coseKey.get(-3);

  if (kty !== 2 || alg !== -7 || crv !== 1) {
    throw new Error('Only ES256 (EC2 P-256 / secp256r1, alg -7) passkeys are accepted');
  }
  if (!(x instanceof Uint8Array) || x.length !== 32 || !(y instanceof Uint8Array) || y.length !== 32) {
    throw new Error('Invalid P-256 public key coordinates');
  }

  // Validate that (x, y) is a genuine point on NIST P-256 via WebCrypto import.
  try {
    await crypto.subtle.importKey(
      'jwk',
      { kty: 'EC', crv: 'P-256', x: toBase64Url(x), y: toBase64Url(y) },
      { name: 'ECDSA', namedCurve: 'P-256' },
      false,
      ['verify'],
    );
  } catch {
    throw new Error('P-256 public key point failed WebCrypto validation');
  }

  const xHex = toHex(x);
  const yHex = toHex(y);

  return {
    credentialId,
    p256X: `0x${xHex}`,
    p256Y: `0x${yHex}`,
    pubkeyP256: `0x04${xHex}${yHex}`,
    signCount,
  };
}

export async function verifyAssertionResponse({
  credential,
  passkey,
  expectedChallenge,
  expectedRpId,
  allowedOrigins,
}) {
  if (!credential || !credential.response) {
    throw new Error('Missing assertion response');
  }
  const { clientDataJSON, authenticatorData, signature } = credential.response;
  if (!clientDataJSON || !authenticatorData || !signature) {
    throw new Error('Missing clientDataJSON, authenticatorData, or signature');
  }

  const { clientDataBytes } = parseClientData(
    clientDataJSON,
    'webauthn.get',
    expectedChallenge,
    allowedOrigins,
  );

  const authData = fromBase64Url(authenticatorData);
  if (authData.length < 37) {
    throw new Error('Truncated authenticatorData');
  }

  const expectedRpIdHash = await sha256(expectedRpId);
  const rpIdHash = authData.subarray(0, 32);
  if (!constantTimeEqual(rpIdHash, expectedRpIdHash)) {
    throw new Error('rpIdHash mismatch');
  }

  const flags = authData[32];
  if ((flags & FLAG_UP) === 0) throw new Error('User Presence (UP) flag not set');
  if ((flags & FLAG_UV) === 0) throw new Error('User Verification (UV) flag not set');

  const view = new DataView(authData.buffer, authData.byteOffset, authData.byteLength);
  const signCount = view.getUint32(33, false);
  const storedCount = Number(passkey.sign_count || 0);
  if ((storedCount > 0 || signCount > 0) && signCount <= storedCount) {
    throw new Error('Authenticator signCount did not advance');
  }

  const clientDataHash = await sha256(clientDataBytes);
  const signedData = concatBytes(authData, clientDataHash);
  const rawSig = derSignatureToP1363(fromBase64Url(signature), 32);

  const xBytes = fromHex(passkey.p256_x);
  const yBytes = fromHex(passkey.p256_y);
  const pubKey = await crypto.subtle.importKey(
    'jwk',
    { kty: 'EC', crv: 'P-256', x: toBase64Url(xBytes), y: toBase64Url(yBytes) },
    { name: 'ECDSA', namedCurve: 'P-256' },
    false,
    ['verify'],
  );

  const valid = await crypto.subtle.verify(
    { name: 'ECDSA', hash: 'SHA-256' },
    pubKey,
    rawSig,
    signedData,
  );
  if (!valid) {
    throw new Error('Invalid passkey assertion signature');
  }

  return { signCount };
}
