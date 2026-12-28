# Overseer ID (`id.overseer.ae`)

Sovereign WebAuthn passkey identity service for the Tribe's PWAs (`overseer.ae` and TekTribe Trainer on `www.napisnest.com`).

- **Zero private-key custody:** Passkey private keys stay inside the user's device enclave (Windows Hello, Face ID, Touch ID, hardware security keys). D1 stores only `credential_id` and public ES256 (`P-256` / `secp256r1`) coordinates `(p256_x, p256_y)`.
- **Smart-wallet-ready from Day 1:** Enforces discoverable ES256 (`COSE alg -7`) passkeys with `userVerification: "required"` and emits `credential_id`, `pubkey_p256`, `p256_x`, and `p256_y` in signed `id_token` claims so future on-chain passkey smart wallets work without user re-enrollment.
- **Static Hugo isolation:** Lives cleanly in `workers/overseer-id/` with zero root `package.json` or runtime dependencies.

## Endpoints

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/health` | Service liveness check |
| `GET` | `/.well-known/jwks.json` | Public ES256 (P-256) JWKS for stateless `id_token` verification |
| `GET` | `/.well-known/openid-configuration` | Minimal OIDC discovery metadata |
| `GET` | `/authorize` | OAuth 2.0 Authorization Code + PKCE (`S256`) entry point |
| `POST` | `/token` | Server-to-server authorization code + PKCE exchange for ES256 `id_token` |
| `POST` | `/email/otp/send` | Send a 6-digit single-use sign-in or email-link OTP from `id@overseer.ae` |
| `POST` | `/email/otp/verify` | Verify 6-digit OTP (HMAC-hashed, max 5 attempts), create/resume session or link email |
| `POST` | `/webauthn/register/options` | Start passkey registration (new account or backup passkey) |
| `POST` | `/webauthn/register/verify` | Verify CBOR attestation & COSE P-256 key, create account/passkey |
| `POST` | `/webauthn/login/options` | Start discoverable passkey login |
| `POST` | `/webauthn/login/verify` | Verify ECDSA P-256 assertion & monotonic `sign_count` |
| `GET` | `/me` | Passkey management UI (or JSON with `Accept: application/json`) |
| `DELETE` | `/me/passkeys/:id` | Remove a passkey (blocked if it is the account's only sign-in method) |
| `GET` | `/logout?redirect_uri=...` | Clear session cookie & DB session, redirect to allowlisted origin |

## Tests

From the repository root:

```bash
node --test workers/overseer-id/tests/overseer-id.test.js
```

Tests run with zero external dependencies using Node's built-in `node:sqlite` and real `crypto.subtle` ES256 P-256 keypairs.

## Email OTP Sender Configuration

`POST /email/otp/send` sends 6-digit codes from `id@overseer.ae` (`EMAIL_FROM`) using the first configured transport:

1. **Cloudflare Email Service (recommended, sovereign):** Onboard `overseer.ae` under **Compute & AI → Email Service → Email Sending** in the Cloudflare Dashboard, uncomment `[[send_email]] name = "EMAIL"` in `wrangler.toml`, and redeploy.
2. **Resend API (optional fallback):** Set the `RESEND_API_KEY` Worker secret after verifying `overseer.ae` in Resend.

If neither transport is configured, `/email/otp/send` returns HTTP `503 { "error": "email_sender_not_configured" }` without leaking OTP codes.
